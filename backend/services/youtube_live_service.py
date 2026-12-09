import logging
import re
import secrets
import threading
import unicodedata
import uuid
from datetime import datetime, timedelta, timezone
from typing import Any, Optional
from urllib.parse import urlencode

import requests

from config import YOUTUBE_OAUTH_SCOPES, get_youtube_oauth_config
from database import (
    delete_youtube_connection,
    find_published_poll_for_broadcast,
    get_active_poll_for_chat,
    get_youtube_connection,
    insert_youtube_poll_record,
    save_youtube_connection,
    update_youtube_connection,
    update_youtube_poll_record,
    utc_now,
)

logger = logging.getLogger("matchday.youtube_live")

GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth"
GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token"
GOOGLE_REVOKE_URL = "https://oauth2.googleapis.com/revoke"
GOOGLE_USERINFO_URL = "https://www.googleapis.com/oauth2/v2/userinfo"
YOUTUBE_API_BASE = "https://www.googleapis.com/youtube/v3"

MAX_QUESTION_LEN = 100
MAX_OPTION_LEN = 35
MIN_OPTIONS = 2
MAX_OPTIONS = 4

_STATE_LOCK = threading.Lock()
_OAUTH_STATES: dict[str, dict[str, Any]] = {}

_PUBLISH_LOCK = threading.Lock()
_INFLIGHT_POLLS: set[str] = set()


class YouTubeIntegrationError(Exception):
    def __init__(
        self,
        message: str,
        *,
        status_code: int = 400,
        code: str = "YOUTUBE_ERROR",
        details: Optional[dict[str, Any]] = None,
    ) -> None:
        super().__init__(message)
        self.message = message
        self.status_code = status_code
        self.code = code
        self.details = details or {}


# =========================================================
# 1. Poll Validation & Smart Text Adaptation
# =========================================================

def _norm_key(text: str) -> str:
    nfkd = unicodedata.normalize("NFKD", text or "")
    stripped = "".join(ch for ch in nfkd if not unicodedata.combining(ch))
    return re.sub(r"\s+", " ", stripped).strip().lower()


def _smart_shorten(text: str, limit: int, preserve_question_mark: bool = False) -> str:
    clean = re.sub(r"\s+", " ", (text or "").replace("\n", " ")).strip()
    if len(clean) <= limit:
        return clean

    is_question = preserve_question_mark and clean.endswith("?")

    # Remove common verbose AI intro fillers without altering core meaning
    fillers = [
        r"^na sua opini[aã]o,\s*",
        r"^se voc[eê] pudesse escolher[^:]*:\s*",
        r"^conte para a gente:\s*",
        r"^valendo[^:]*:\s*",
    ]
    reduced = clean
    for pat in fillers:
        candidate = re.sub(pat, "", reduced, flags=re.IGNORECASE).strip()
        if candidate:
            reduced = candidate[0].upper() + candidate[1:]
        if len(reduced) <= limit:
            return reduced

    # If text has "Prefixo: pergunta...", try keeping the core question after ":"
    if ":" in reduced:
        after_colon = reduced.split(":", 1)[1].strip()
        if len(after_colon) >= 18 and len(after_colon) <= limit:
            return after_colon[0].upper() + after_colon[1:]

    # Word-boundary truncation preserving trailing "?" when appropriate
    reserve = 2 if is_question else 1  # space for "?" or "…"
    cutoff = limit - reserve
    words = reduced.split(" ")
    built = ""
    for w in words:
        candidate = f"{built} {w}".strip() if built else w
        if len(candidate) <= cutoff:
            built = candidate
        else:
            break

    if not built:
        built = reduced[:cutoff].rstrip()

    if is_question:
        built = built.rstrip(".,;:!? ") + "?"
    else:
        built = built.rstrip(".,;: ")
        if len(built) + 1 <= limit:
            built = f"{built}…"

    return built[:limit].strip()


def validate_and_adapt_poll(
    question_text: str,
    raw_options: list[str],
) -> dict[str, Any]:
    """
    Validates & adapts an existing AI-generated poll to YouTube Live Chat constraints:
    - questionText: 1..100 chars
    - options: 2..4 unique options, each 1..35 chars
    Never invents a different poll; preserves original meaning.
    """
    original_q = re.sub(r"\s+", " ", (question_text or "").replace("\n", " ")).strip()
    if not original_q:
        raise YouTubeIntegrationError(
            "A enquete não possui uma pergunta válida.",
            status_code=400,
            code="INVALID_POLL_QUESTION",
        )

    adapted_q = _smart_shorten(original_q, MAX_QUESTION_LEN, preserve_question_mark=True)
    question_adapted = adapted_q != original_q

    cleaned_options: list[str] = []
    seen_keys: set[str] = set()
    options_adapted = False

    for raw in raw_options or []:
        opt = re.sub(r"\s+", " ", (raw or "").replace("\n", " ")).strip()
        # Strip leading list prefixes like "A) " or "1. " if any
        opt = re.sub(r"^(?:[A-Da-d][\)\.]|\d+[\)\.])\s+", "", opt).strip()
        if not opt:
            continue

        shortened = _smart_shorten(opt, MAX_OPTION_LEN, preserve_question_mark=False)
        if shortened != opt:
            options_adapted = True

        key = _norm_key(shortened)
        if key in seen_keys:
            options_adapted = True
            continue

        seen_keys.add(key)
        cleaned_options.append(shortened)
        if len(cleaned_options) == MAX_OPTIONS:
            if len(raw_options) > MAX_OPTIONS:
                options_adapted = True
            break

    if len(cleaned_options) < MIN_OPTIONS:
        raise YouTubeIntegrationError(
            "A enquete precisa ter entre 2 e 4 alternativas distintas para publicar no YouTube Live.",
            status_code=400,
            code="INVALID_POLL_OPTIONS",
        )

    return {
        "question_text": adapted_q,
        "options": cleaned_options,
        "was_adapted": question_adapted or options_adapted,
        "original_question": original_q,
    }


# =========================================================
# 2. OAuth 2.0 Flow & Token Lifecycle
# =========================================================

def build_oauth_authorization_url(
    operator_name: str = "Operador Matchday",
    frontend_url: Optional[str] = None,
    redirect_uri: Optional[str] = None,
) -> str:
    cfg = get_youtube_oauth_config()
    if not cfg["configured"]:
        raise YouTubeIntegrationError(
            "Credenciais OAuth do Google/YouTube não configuradas no backend (.env). "
            "Defina YOUTUBE_CLIENT_ID e YOUTUBE_CLIENT_SECRET.",
            status_code=400,
            code="OAUTH_NOT_CONFIGURED",
        )

    effective_redirect = redirect_uri or cfg["redirect_uri"]
    effective_frontend = frontend_url or cfg["frontend_url"]

    state = secrets.token_urlsafe(24)
    with _STATE_LOCK:
        # Clean up stale states older than 15 minutes
        now_ts = datetime.now(timezone.utc).timestamp()
        expired = [k for k, v in _OAUTH_STATES.items() if now_ts - v["ts"] > 900]
        for k in expired:
            _OAUTH_STATES.pop(k, None)
        _OAUTH_STATES[state] = {
            "ts": now_ts,
            "operator_name": operator_name,
            "frontend_url": effective_frontend,
            "redirect_uri": effective_redirect,
        }

    params = {
        "client_id": cfg["client_id"],
        "redirect_uri": effective_redirect,
        "response_type": "code",
        "scope": " ".join(YOUTUBE_OAUTH_SCOPES),
        "access_type": "offline",
        "include_granted_scopes": "true",
        "prompt": "consent",
        "state": state,
    }
    return f"{GOOGLE_AUTH_URL}?{urlencode(params)}"


def _fetch_google_userinfo(access_token: str) -> dict[str, Any]:
    try:
        resp = requests.get(
            GOOGLE_USERINFO_URL,
            headers={"Authorization": f"Bearer {access_token}"},
            timeout=15,
        )
        if resp.ok:
            return resp.json()
    except Exception as exc:
        logger.warning("Could not fetch Google userinfo: %s", exc)
    return {}


def _fetch_authorized_channels(access_token: str) -> list[dict[str, Any]]:
    resp = requests.get(
        f"{YOUTUBE_API_BASE}/channels",
        params={"part": "id,snippet,contentDetails", "mine": "true", "maxResults": 25},
        headers={"Authorization": f"Bearer {access_token}"},
        timeout=20,
    )
    if resp.status_code == 401:
        raise YouTubeIntegrationError(
            "Sessão OAuth expirada. Reconecte sua conta Google/YouTube.",
            status_code=401,
            code="OAUTH_EXPIRED",
        )
    if not resp.ok:
        err = _extract_google_error(resp)
        raise YouTubeIntegrationError(
            f"Erro ao listar canais do YouTube: {err}",
            status_code=resp.status_code,
            code="YOUTUBE_CHANNELS_ERROR",
        )

    items = resp.json().get("items") or []
    channels = []
    for item in items:
        snippet = item.get("snippet") or {}
        thumbs = snippet.get("thumbnails") or {}
        thumb_url = (thumbs.get("default") or thumbs.get("medium") or {}).get("url")
        channels.append(
            {
                "id": item.get("id"),
                "title": snippet.get("title") or "Canal sem nome",
                "custom_url": snippet.get("customUrl") or "",
                "thumbnail": thumb_url,
            }
        )
    return channels


def complete_oauth_callback(code: str, state: str) -> dict[str, Any]:
    with _STATE_LOCK:
        state_entry = _OAUTH_STATES.pop(state, None)
    if not state_entry:
        raise YouTubeIntegrationError(
            "Estado OAuth inválido ou expirado. Inicie a conexão novamente.",
            status_code=400,
            code="INVALID_OAUTH_STATE",
        )

    cfg = get_youtube_oauth_config()
    if not cfg["configured"]:
        raise YouTubeIntegrationError(
            "Credenciais OAuth não configuradas no backend.",
            status_code=500,
            code="OAUTH_NOT_CONFIGURED",
        )

    effective_redirect = state_entry.get("redirect_uri") or cfg["redirect_uri"]
    effective_frontend = state_entry.get("frontend_url") or cfg["frontend_url"]

    token_resp = requests.post(
        GOOGLE_TOKEN_URL,
        data={
            "code": code,
            "client_id": cfg["client_id"],
            "client_secret": cfg["client_secret"],
            "redirect_uri": effective_redirect,
            "grant_type": "authorization_code",
        },
        timeout=20,
    )
    if not token_resp.ok:
        err = _extract_google_error(token_resp)
        raise YouTubeIntegrationError(
            f"Falha ao trocar código OAuth com o Google: {err}",
            status_code=400,
            code="OAUTH_EXCHANGE_FAILED",
        )

    token_data = token_resp.json()
    access_token = token_data.get("access_token")
    if not access_token:
        raise YouTubeIntegrationError(
            "Google não retornou access_token.",
            status_code=400,
            code="OAUTH_NO_TOKEN",
        )

    refresh_token = token_data.get("refresh_token")
    expires_in = int(token_data.get("expires_in") or 3600)
    expires_at = (
        datetime.now(timezone.utc) + timedelta(seconds=expires_in)
    ).isoformat()

    userinfo = _fetch_google_userinfo(access_token)
    channels = _fetch_authorized_channels(access_token)
    if not channels:
        raise YouTubeIntegrationError(
            "Esta conta Google não possui canais do YouTube autorizados.",
            status_code=403,
            code="NO_YOUTUBE_CHANNEL",
        )

    selected_channel = channels[0]
    conn = save_youtube_connection(
        {
            "id": f"yt-{uuid.uuid4().hex[:12]}",
            "google_user_email": userinfo.get("email"),
            "google_user_name": userinfo.get("name") or state_entry.get("operator_name"),
            "access_token": access_token,
            "refresh_token": refresh_token,
            "token_type": token_data.get("token_type", "Bearer"),
            "scopes": token_data.get("scope", " ".join(YOUTUBE_OAUTH_SCOPES)),
            "expires_at": expires_at,
            "channels": channels,
            "selected_channel_id": selected_channel["id"],
            "selected_channel_title": selected_channel["title"],
            "status": "connected",
            "last_error": None,
        }
    )

    # Auto-discover active live broadcast immediately
    try:
        refresh_active_broadcasts()
    except Exception as exc:
        logger.info("Initial broadcast discovery notice: %s", exc)

    status_public = get_public_youtube_status()
    status_public["frontend_url"] = effective_frontend
    return status_public


def _refresh_access_token(conn: dict[str, Any]) -> str:
    refresh_token = conn.get("refresh_token")
    cfg = get_youtube_oauth_config()
    if not refresh_token or not cfg["configured"]:
        update_youtube_connection(
            status="expired",
            last_error="Sessão expirada e sem refresh_token válido. Reconecte a conta.",
        )
        raise YouTubeIntegrationError(
            "Sessão do YouTube expirada. Clique em Reconectar conta Google/YouTube.",
            status_code=401,
            code="OAUTH_EXPIRED",
        )

    resp = requests.post(
        GOOGLE_TOKEN_URL,
        data={
            "client_id": cfg["client_id"],
            "client_secret": cfg["client_secret"],
            "refresh_token": refresh_token,
            "grant_type": "refresh_token",
        },
        timeout=20,
    )
    if not resp.ok:
        err = _extract_google_error(resp)
        update_youtube_connection(
            status="expired",
            last_error=f"Falha ao renovar token OAuth: {err}",
        )
        raise YouTubeIntegrationError(
            "Permissão do YouTube expirada ou revogada. Reconecte sua conta.",
            status_code=401,
            code="OAUTH_REFRESH_FAILED",
        )

    data = resp.json()
    new_access = data.get("access_token")
    if not new_access:
        raise YouTubeIntegrationError(
            "Falha ao renovar access_token.",
            status_code=401,
            code="OAUTH_REFRESH_FAILED",
        )
    expires_in = int(data.get("expires_in") or 3600)
    expires_at = (
        datetime.now(timezone.utc) + timedelta(seconds=expires_in)
    ).isoformat()
    update_youtube_connection(
        access_token=new_access,
        expires_at=expires_at,
        status="connected",
        last_error=None,
    )
    return new_access


def _get_valid_access_token() -> tuple[str, dict[str, Any]]:
    conn = get_youtube_connection()
    if not conn or conn.get("status") == "disconnected":
        raise YouTubeIntegrationError(
            "Nenhuma conta Google/YouTube conectada.",
            status_code=401,
            code="NOT_CONNECTED",
        )

    expires_at_raw = conn.get("expires_at")
    needs_refresh = False
    if expires_at_raw:
        try:
            exp_dt = datetime.fromisoformat(expires_at_raw)
            if exp_dt.tzinfo is None:
                exp_dt = exp_dt.replace(tzinfo=timezone.utc)
            if datetime.now(timezone.utc) >= exp_dt - timedelta(seconds=60):
                needs_refresh = True
        except Exception:
            needs_refresh = True

    if needs_refresh or conn.get("status") == "expired":
        token = _refresh_access_token(conn)
        conn = get_youtube_connection() or conn
        return token, conn

    return conn["access_token"], conn


def _youtube_request(
    method: str,
    path: str,
    *,
    params: Optional[dict[str, Any]] = None,
    json_body: Optional[dict[str, Any]] = None,
) -> dict[str, Any]:
    token, conn = _get_valid_access_token()
    url = f"{YOUTUBE_API_BASE}{path}"
    resp = requests.request(
        method,
        url,
        params=params,
        json=json_body,
        headers={"Authorization": f"Bearer {token}"},
        timeout=20,
    )

    # Retry once if token expired mid-flight
    if resp.status_code == 401:
        token = _refresh_access_token(conn)
        resp = requests.request(
            method,
            url,
            params=params,
            json=json_body,
            headers={"Authorization": f"Bearer {token}"},
            timeout=20,
        )

    if not resp.ok:
        err_msg = _extract_google_error(resp)
        if resp.status_code == 401:
            update_youtube_connection(status="expired", last_error=err_msg)
            raise YouTubeIntegrationError(
                "Sessão expirada no YouTube. Reconecte sua conta.",
                status_code=401,
                code="OAUTH_EXPIRED",
            )
        if resp.status_code == 403:
            raise YouTubeIntegrationError(
                f"Permissão insuficiente ou chat desativado no YouTube: {err_msg}",
                status_code=403,
                code="YOUTUBE_FORBIDDEN",
            )
        if resp.status_code == 404:
            raise YouTubeIntegrationError(
                f"Transmissão ou chat ao vivo não encontrado / já encerrado: {err_msg}",
                status_code=404,
                code="YOUTUBE_NOT_FOUND",
            )
        raise YouTubeIntegrationError(
            f"Erro na API do YouTube ({resp.status_code}): {err_msg}",
            status_code=resp.status_code,
            code="YOUTUBE_API_ERROR",
        )

    if not resp.content:
        return {}
    return resp.json()


def _extract_google_error(resp: requests.Response) -> str:
    try:
        payload = resp.json()
        if isinstance(payload, dict):
            if "error_description" in payload:
                return str(payload["error_description"])
            err = payload.get("error")
            if isinstance(err, dict):
                return str(err.get("message") or err.get("status") or resp.text)
            if isinstance(err, str):
                return err
    except Exception:
        pass
    return (resp.text or f"HTTP {resp.status_code}")[:280]


def disconnect_youtube() -> dict[str, Any]:
    conn = get_youtube_connection()
    if conn and conn.get("access_token"):
        try:
            requests.post(
                GOOGLE_REVOKE_URL,
                params={"token": conn["access_token"]},
                timeout=8,
            )
        except Exception:
            pass
    delete_youtube_connection()
    status_public = get_public_youtube_status()
    status_public["frontend_url"] = effective_frontend
    return status_public


# =========================================================
# 3. Channels & Automatic Active Live Broadcast Discovery
# =========================================================

def select_authorized_channel(channel_id: str) -> dict[str, Any]:
    conn = get_youtube_connection()
    if not conn:
        raise YouTubeIntegrationError("Nenhuma conta conectada.", status_code=401)
    channels = conn.get("channels") or []
    match = next((c for c in channels if c.get("id") == channel_id), None)
    if not match:
        raise YouTubeIntegrationError("Canal selecionado não está autorizado.", status_code=403)

    update_youtube_connection(
        selected_channel_id=match["id"],
        selected_channel_title=match["title"],
        selected_broadcast_id=None,
        selected_broadcast_title=None,
        selected_live_chat_id=None,
    )
    return refresh_active_broadcasts()


def refresh_active_broadcasts(match_label: Optional[str] = None) -> dict[str, Any]:
    conn = get_youtube_connection()
    if not conn or conn.get("status") == "disconnected":
        return {"broadcasts": [], "status": get_public_youtube_status()}

    selected_channel_id = conn.get("selected_channel_id")

    # Fetch currently active live broadcasts for the authorized account
    data = _youtube_request(
        "GET",
        "/liveBroadcasts",
        params={
            "part": "id,snippet,status,contentDetails",
            "broadcastStatus": "active",
            "broadcastType": "all",
            "maxResults": 15,
        },
    )
    items = data.get("items") or []

    # Filter strictly to the selected channel when channelId is present on snippet
    matching_active = []
    for item in items:
        sn = item.get("snippet") or {}
        st = item.get("status") or {}
        b_channel_id = sn.get("channelId")
        if selected_channel_id and b_channel_id and b_channel_id != selected_channel_id:
            continue
        live_chat_id = sn.get("liveChatId")
        matching_active.append(
            {
                "id": item.get("id"),
                "title": sn.get("title") or "Transmissão ao vivo",
                "channel_id": b_channel_id,
                "live_chat_id": live_chat_id,
                "life_cycle_status": st.get("lifeCycleStatus") or "live",
                "privacy_status": st.get("privacyStatus") or "",
                "actual_start_time": sn.get("actualStartTime"),
            }
        )

    if matching_active:
        # Preserve operator's chosen broadcast if still active; otherwise pick the first active one
        current_bid = conn.get("selected_broadcast_id")
        chosen = next((b for b in matching_active if b["id"] == current_bid), matching_active[0])
        update_fields: dict[str, Any] = {
            "selected_broadcast_id": chosen["id"],
            "selected_broadcast_title": chosen["title"],
            "selected_live_chat_id": chosen["live_chat_id"],
            "status": "connected",
            "last_error": (
                None
                if chosen.get("live_chat_id")
                else "Transmissão ativa localizada, porém o chat ao vivo está desativado."
            ),
        }
        if match_label is not None:
            update_fields["match_label"] = match_label
        update_youtube_connection(**update_fields)
    else:
        # Check if there are upcoming/testing broadcasts (not yet live) to inform operator clearly
        notice = "Nenhuma transmissão ao vivo ativa encontrada para o canal selecionado."
        try:
            upcoming_data = _youtube_request(
                "GET",
                "/liveBroadcasts",
                params={"part": "id,snippet,status", "mine": "true", "maxResults": 5},
            )
            upcoming_items = upcoming_data.get("items") or []
            testing_or_ready = [
                u
                for u in upcoming_items
                if (u.get("status") or {}).get("lifeCycleStatus") in ("testing", "ready", "created")
            ]
            if testing_or_ready:
                t_title = (testing_or_ready[0].get("snippet") or {}).get("title") or "Transmissão"
                t_state = (testing_or_ready[0].get("status") or {}).get("lifeCycleStatus")
                notice = (
                    f"Nenhuma live ativa no momento. Encontrada transmissão '{t_title}' "
                    f"em estado '{t_state}' (inicie o Go Live no YouTube para liberar o chat)."
                )
        except Exception:
            pass

        update_fields = {
            "selected_broadcast_id": None,
            "selected_broadcast_title": None,
            "selected_live_chat_id": None,
            "last_error": notice,
        }
        if match_label is not None:
            update_fields["match_label"] = match_label
        update_youtube_connection(**update_fields)

    return {
        "broadcasts": matching_active,
        "status": get_public_youtube_status(),
    }


def select_broadcast(
    broadcast_id: str,
    broadcast_title: str,
    live_chat_id: str,
    match_label: Optional[str] = None,
) -> dict[str, Any]:
    conn = get_youtube_connection()
    if not conn:
        raise YouTubeIntegrationError("Nenhuma conta conectada.", status_code=401)
    fields: dict[str, Any] = {
        "selected_broadcast_id": broadcast_id,
        "selected_broadcast_title": broadcast_title,
        "selected_live_chat_id": live_chat_id,
        "last_error": None,
    }
    if match_label is not None:
        fields["match_label"] = match_label
    update_youtube_connection(**fields)
    status_public = get_public_youtube_status()
    status_public["frontend_url"] = effective_frontend
    return status_public


def update_match_association(match_label: str) -> dict[str, Any]:
    conn = get_youtube_connection()
    if not conn:
        raise YouTubeIntegrationError("Nenhuma conta conectada.", status_code=401)
    update_youtube_connection(match_label=match_label.strip())
    status_public = get_public_youtube_status()
    status_public["frontend_url"] = effective_frontend
    return status_public


def get_public_youtube_status() -> dict[str, Any]:
    """Never exposes access_token, refresh_token, or client_secret to frontend."""
    cfg = get_youtube_oauth_config()
    conn = get_youtube_connection()

    if not conn:
        return {
            "oauth_configured": cfg["configured"],
            "connected": False,
            "status": "disconnected",
            "google_user_email": None,
            "google_user_name": None,
            "channels": [],
            "selected_channel_id": None,
            "selected_channel_title": None,
            "selected_broadcast_id": None,
            "selected_broadcast_title": None,
            "selected_live_chat_id": None,
            "has_active_live": False,
            "match_label": "",
            "last_error": None,
            "active_poll": None,
        }

    live_chat_id = conn.get("selected_live_chat_id")
    active_poll = get_active_poll_for_chat(live_chat_id) if live_chat_id else None

    return {
        "oauth_configured": cfg["configured"],
        "connected": conn.get("status") == "connected",
        "status": conn.get("status", "disconnected"),
        "google_user_email": conn.get("google_user_email"),
        "google_user_name": conn.get("google_user_name"),
        "channels": conn.get("channels") or [],
        "selected_channel_id": conn.get("selected_channel_id"),
        "selected_channel_title": conn.get("selected_channel_title"),
        "selected_broadcast_id": conn.get("selected_broadcast_id"),
        "selected_broadcast_title": conn.get("selected_broadcast_title"),
        "selected_live_chat_id": live_chat_id,
        "has_active_live": bool(conn.get("selected_broadcast_id") and live_chat_id),
        "match_label": conn.get("match_label") or "",
        "last_error": conn.get("last_error"),
        "active_poll": active_poll,
    }


# =========================================================
# 4. Active Poll Detection, Publication & Transition
# =========================================================

def _detect_remote_active_poll(live_chat_id: str) -> Optional[dict[str, Any]]:
    """
    Checks recent messages in YouTube live chat for an active pollEvent,
    complementing the local Matchday DB tracker.
    """
    local_active = get_active_poll_for_chat(live_chat_id)
    if local_active:
        return local_active

    try:
        resp = _youtube_request(
            "GET",
            "/liveChat/messages",
            params={
                "liveChatId": live_chat_id,
                "part": "id,snippet",
                "maxResults": 50,
            },
        )
        items = resp.get("items") or []
        for item in reversed(items):
            sn = item.get("snippet") or {}
            if sn.get("type") == "pollEvent":
                poll_details = sn.get("pollDetails") or {}
                meta = poll_details.get("metadata") or {}
                poll_status = str(poll_details.get("status") or meta.get("status") or "active").lower()
                if poll_status != "closed":
                    return {
                        "id": None,
                        "youtube_message_id": item.get("id"),
                        "question_text": meta.get("questionText") or "Enquete ativa no chat",
                        "live_chat_id": live_chat_id,
                        "status": "published",
                    }
    except Exception as exc:
        logger.warning("Could not inspect remote liveChat messages: %s", exc)
    return None


def end_youtube_poll(
    *,
    youtube_message_id: str,
    record_id: Optional[str] = None,
) -> dict[str, Any]:
    if not youtube_message_id:
        raise YouTubeIntegrationError(
            "ID da mensagem da enquete no YouTube não informado.",
            status_code=400,
            code="MISSING_MESSAGE_ID",
        )

    try:
        _youtube_request(
            "POST",
            "/liveChat/messages/transition",
            params={
                "id": youtube_message_id,
                "status": "closed",
                "part": "snippet",
            },
        )
    except YouTubeIntegrationError as exc:
        # If YouTube indicates it's already closed or not found, reflect closure locally
        if exc.status_code in (400, 404) and "closed" in exc.message.lower():
            if record_id:
                update_youtube_poll_record(record_id, status="closed", closed_at=utc_now())
            return {"closed": True, "already_closed": True}
        raise

    closed_at = utc_now()
    if record_id:
        update_youtube_poll_record(record_id, status="closed", closed_at=closed_at)
    else:
        # Update matching active record by youtube_message_id if present
        conn = get_youtube_connection()
        if conn and conn.get("selected_live_chat_id"):
            active = get_active_poll_for_chat(conn["selected_live_chat_id"])
            if active and active.get("youtube_message_id") == youtube_message_id:
                update_youtube_poll_record(active["id"], status="closed", closed_at=closed_at)

    return {"closed": True, "closed_at": closed_at}


def publish_poll_to_youtube(
    *,
    poll_id: str,
    question_text: str,
    options: list[str],
    operator_name: str = "Operador Matchday",
    broadcast_id: Optional[str] = None,
    live_chat_id: Optional[str] = None,
    close_active_first: bool = False,
) -> dict[str, Any]:
    # 1. Validate & adapt poll payload without creating a different poll
    validated = validate_and_adapt_poll(question_text, options)

    # 2. Prevent double-click / concurrent duplicate publish
    with _PUBLISH_LOCK:
        if poll_id in _INFLIGHT_POLLS:
            raise YouTubeIntegrationError(
                "Esta enquete já está sendo publicada. Aguarde a confirmação.",
                status_code=409,
                code="PUBLISH_IN_PROGRESS",
            )
        _INFLIGHT_POLLS.add(poll_id)

    try:
        # 3. Verify connected account & active broadcast
        _, conn = _get_valid_access_token()
        target_broadcast_id = broadcast_id or conn.get("selected_broadcast_id")
        target_live_chat_id = live_chat_id or conn.get("selected_live_chat_id")
        target_broadcast_title = conn.get("selected_broadcast_title") or "Transmissão ao vivo"
        target_channel_id = conn.get("selected_channel_id")
        target_channel_title = conn.get("selected_channel_title") or "Canal conectado"

        if not target_broadcast_id or not target_live_chat_id:
            # Try refreshing active broadcasts once before failing
            refresh_result = refresh_active_broadcasts()
            updated_status = refresh_result["status"]
            target_broadcast_id = updated_status.get("selected_broadcast_id")
            target_live_chat_id = updated_status.get("selected_live_chat_id")
            target_broadcast_title = updated_status.get("selected_broadcast_title") or target_broadcast_title

        if not target_broadcast_id or not target_live_chat_id:
            raise YouTubeIntegrationError(
                "Nenhuma transmissão ao vivo ativa com chat disponível foi encontrada no canal conectado.",
                status_code=400,
                code="NO_ACTIVE_BROADCAST",
            )

        # 4. Prevent duplicate publication of the same poll in the same broadcast
        existing = find_published_poll_for_broadcast(poll_id, target_broadcast_id)
        if existing:
            raise YouTubeIntegrationError(
                "Esta enquete já foi publicada nesta transmissão.",
                status_code=409,
                code="DUPLICATE_POLL",
                details={"record": existing},
            )

        # 5. Enforce YouTube rule: only 1 active poll per chat
        active_poll = _detect_remote_active_poll(target_live_chat_id)
        if active_poll:
            if close_active_first and active_poll.get("youtube_message_id"):
                end_youtube_poll(
                    youtube_message_id=active_poll["youtube_message_id"],
                    record_id=active_poll.get("id"),
                )
            else:
                raise YouTubeIntegrationError(
                    "Já existe uma enquete ativa no chat desta transmissão. "
                    "Deseja encerrar a enquete anterior antes de publicar esta?",
                    status_code=409,
                    code="ACTIVE_POLL_EXISTS",
                    details={"active_poll": active_poll},
                )

        # 6. Insert audit record & call YouTube Data API v3 liveChatMessages.insert
        now = utc_now()
        record_id = f"ytpoll-{uuid.uuid4().hex[:12]}"
        insert_youtube_poll_record(
            {
                "id": record_id,
                "poll_id": poll_id,
                "youtube_message_id": None,
                "channel_id": target_channel_id,
                "channel_title": target_channel_title,
                "broadcast_id": target_broadcast_id,
                "broadcast_title": target_broadcast_title,
                "live_chat_id": target_live_chat_id,
                "question_text": validated["question_text"],
                "options": validated["options"],
                "operator_name": operator_name or conn.get("google_user_name") or "Operador Matchday",
                "status": "publishing",
                "error_message": None,
                "published_at": None,
                "closed_at": None,
                "created_at": now,
            }
        )

        payload = {
            "snippet": {
                "liveChatId": target_live_chat_id,
                "type": "pollEvent",
                "pollDetails": {
                    "metadata": {
                        "questionText": validated["question_text"],
                        "options": [{"optionText": opt} for opt in validated["options"]],
                    }
                },
            }
        }

        try:
            yt_resp = _youtube_request(
                "POST",
                "/liveChat/messages",
                params={"part": "snippet"},
                json_body=payload,
            )
        except YouTubeIntegrationError as exc:
            update_youtube_poll_record(
                record_id,
                status="error",
                error_message=exc.message,
            )
            raise

        youtube_msg_id = yt_resp.get("id")
        published_at = utc_now()
        updated_record = update_youtube_poll_record(
            record_id,
            youtube_message_id=youtube_msg_id,
            status="published",
            published_at=published_at,
            error_message=None,
        )
        return {
            "record": updated_record,
            "validated": validated,
            "youtube_response_id": youtube_msg_id,
        }
    finally:
        with _PUBLISH_LOCK:
            _INFLIGHT_POLLS.discard(poll_id)
