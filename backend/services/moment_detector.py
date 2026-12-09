import re
import unicodedata
import uuid
from typing import Any, Optional

# Category rulebook with primary expressions, contextual clues, and base weights
CATEGORY_RULES: dict[str, dict[str, Any]] = {
    "Gols": {
        "phrases": [
            ("bola na rede", 3.2),
            ("abriu o placar", 3.2),
            ("virou o jogo", 3.0),
            ("no fundo da rede", 3.0),
            ("no fundo do gol", 3.0),
            ("empate", 2.0),
            ("empatou", 2.6),
            ("marcou", 2.3),
            ("golaco", 3.4),
            ("gol", 2.6),
        ],
        "context_words": ["placar", "rede", "comemora", "torcida", "golaco", "virada", "chute"],
        "suggested_title": "Possível gol identificado",
    },
    "Pênaltis": {
        "phrases": [
            ("na marca da cal", 3.4),
            ("foi dentro da area", 3.0),
            ("penalidade maxima", 3.2),
            ("penalidade", 2.8),
            ("penalti", 3.0),
            ("cobranca de penalti", 3.2),
        ],
        "context_words": ["juiz", "arbitro", "apontou", "marca", "area", "var", "bateu"],
        "suggested_title": "Possível lance de pênalti",
    },
    "Defesas": {
        "phrases": [
            ("que defesa", 3.3),
            ("defesa incrivel", 3.4),
            ("defendeu", 2.8),
            ("espalmou", 2.8),
            ("milagre", 2.7),
            ("pegou", 1.9),
            ("salvou", 2.2),
        ],
        "context_words": ["goleiro", "goleira", "trave", "reflexo", "mao", "espalmada", "bola"],
        "suggested_title": "Possível grande defesa",
    },
    "Cartões": {
        "phrases": [
            ("cartao amarelo", 3.0),
            ("cartao vermelho", 3.4),
            ("amarelo para", 2.4),
            ("levou amarelo", 2.8),
            ("cartao", 2.0),
        ],
        "context_words": ["falta", "arbitro", "juiz", "advertencia", "dura", "entrada"],
        "suggested_title": "Possível lance de cartão",
    },
    "Expulsões": {
        "phrases": [
            ("esta expulso", 3.5),
            ("esta expulsa", 3.5),
            ("foi expulso", 3.5),
            ("foi expulsa", 3.5),
            ("expulsao", 3.2),
            ("chuveiro mais cedo", 3.0),
            ("cartao vermelho", 3.0),
        ],
        "context_words": ["vermelho", "campo", "fora", "arbitro", "menos um"],
        "suggested_title": "Possível expulsão identificada",
    },
    "Polêmicas": {
        "phrases": [
            ("nao foi penalti", 3.3),
            ("foi falta", 2.6),
            ("que absurdo", 2.8),
            ("revisao do var", 3.2),
            ("arbitragem", 2.4),
            ("impedimento", 2.5),
            ("var", 2.4),
            ("erro da arbitragem", 3.4),
            ("polemica", 2.6),
        ],
        "context_words": ["juiz", "lance", "revisao", "linha", "reclama", "tela", "absurdo"],
        "suggested_title": "Possível lance polêmico",
    },
    "Comemorações": {
        "phrases": [
            ("comemoracao", 2.6),
            ("festa na arquibancada", 3.0),
            ("explodiu a torcida", 3.1),
            ("abracos", 2.0),
            ("danca", 2.0),
            ("vibra", 2.3),
        ],
        "context_words": ["torcida", "banco", "estadio", "festa", "camisa", "grito"],
        "suggested_title": "Momento de comemoração",
    },
    "Momentos engraçados": {
        "phrases": [
            ("olha isso", 2.4),
            ("nao e possivel", 2.5),
            ("que loucura", 2.5),
            ("inacreditavel", 2.4),
            ("risada", 2.2),
            ("engracado", 2.6),
            ("perdeu o gol feito", 3.1),
        ],
        "context_words": ["kkkk", "haha", "rindo", "bizarro", "trapalhada", "escorregou"],
        "suggested_title": "Possível momento divertido",
    },
    "Debates": {
        "phrases": [
            ("na minha opiniao", 2.6),
            ("eu discordo", 2.8),
            ("voce concorda", 2.5),
            ("o problema tatico", 2.8),
            ("mudanca tatica", 2.7),
            ("tem que tirar", 2.5),
            ("substituicao", 2.2),
        ],
        "context_words": ["bancada", "tecnico", "esquema", "debate", "concordo", "ponto"],
        "suggested_title": "Trecho de debate na bancada",
    },
    "Frases marcantes": {
        "phrases": [
            ("e inacreditavel", 3.0),
            ("que golaco", 3.0),
            ("nao acredito", 2.7),
            ("que jogada", 2.8),
            ("historico", 2.5),
            ("para a historia", 3.0),
            ("inacreditavel", 2.6),
        ],
        "context_words": ["lindo", "espantoso", "genial", "monstro", "fenomeno", "emocao"],
        "suggested_title": "Frase marcante sugerida",
    },
}


def normalize_text(text: str) -> str:
    """
    Normalizes Portuguese text: removes accents, collapses repeated letters
    (e.g., 'GOOOOOOL!' -> 'gol'), removes punctuation, and lowercases.
    """
    nfkd = unicodedata.normalize("NFKD", text or "")
    no_accents = "".join(ch for ch in nfkd if not unicodedata.combining(ch))
    lowered = no_accents.lower()
    # Collapse 3+ repeated characters ('goooool' -> 'gol', 'naaaaao' -> 'nao')
    collapsed = re.sub(r"([a-z])\1{2,}", r"\1", lowered)
    # Also collapse 'oo' in exaggerated 'goool' -> 'gol'
    collapsed = re.sub(r"g(o){2,}l", "gol", collapsed)
    cleaned = re.sub(r"[^a-z0-9\s]", " ", collapsed)
    return re.sub(r"\s+", " ", cleaned).strip()


def _words_within_proximity(words: list[str], w1: str, w2: str, max_gap: int = 5) -> bool:
    idx1 = [i for i, w in enumerate(words) if w == w1]
    idx2 = [i for i, w in enumerate(words) if w == w2]
    for a in idx1:
        for b in idx2:
            if abs(a - b) <= max_gap:
                return True
    return False


def _score_segment_for_category(
    norm_text: str,
    raw_text: str,
    category: str,
    confidence: float,
) -> tuple[float, list[str]]:
    rule = CATEGORY_RULES.get(category)
    if not rule:
        return 0.0, []

    matched: list[str] = []
    score = 0.0
    words = norm_text.split()

    for phrase, weight in rule["phrases"]:
        # Match whole phrase or word boundary
        pattern = rf"(?<!\w){re.escape(phrase)}(?!\w)"
        occurrences = re.findall(pattern, norm_text)
        if occurrences:
            matched.append(phrase)
            # Repetition bonus capped so one word does not explode artificially
            rep_bonus = min(1.0, (len(occurrences) - 1) * 0.45)
            score += weight + rep_bonus

    if score <= 0:
        return 0.0, []

    # Contextual reinforcement: nearby supporting words increase confidence
    context_hits = 0
    for cw in rule["context_words"]:
        if re.search(rf"(?<!\w){re.escape(cw)}", norm_text):
            context_hits += 1
    if context_hits > 0:
        score += min(1.8, context_hits * 0.55)

    # Proximity bonus for composite clues (e.g. 'bola' near 'rede', 'cartao' near 'juiz')
    if category == "Gols" and _words_within_proximity(words, "bola", "rede", 5):
        score += 1.0
    if category == "Pênaltis" and _words_within_proximity(words, "dentro", "area", 4):
        score += 0.9

    # Exclamation / emotional emphasis in raw transcript
    excl_count = raw_text.count("!")
    if excl_count > 0:
        score += min(0.8, excl_count * 0.3)

    # Factor transcription confidence gently (0.65 .. 1.1)
    conf_multiplier = 0.65 + (max(0.0, min(1.0, confidence)) * 0.45)
    return round(score * conf_multiplier, 3), matched


def _score_custom_keywords(
    norm_text: str,
    raw_text: str,
    custom_keywords: list[str],
    confidence: float,
) -> tuple[float, list[str]]:
    matched: list[str] = []
    score = 0.0
    for kw in custom_keywords:
        n_kw = normalize_text(kw)
        if not n_kw:
            continue
        pattern = rf"(?<!\w){re.escape(n_kw)}(?!\w)"
        if re.search(pattern, norm_text):
            matched.append(kw.strip())
            score += 3.5 if len(n_kw.split()) > 1 else 2.6

    if score <= 0:
        return 0.0, []

    if "!" in raw_text:
        score += 0.35
    conf_multiplier = 0.7 + (max(0.0, min(1.0, confidence)) * 0.4)
    return round(score * conf_multiplier, 3), matched


def _relevance_label(score: float) -> str:
    if score >= 5.5:
        return "Alta relevância"
    if score >= 3.2:
        return "Boa relevância"
    return "Sugestão moderada"


def identify_candidate_moments(
    segments: list[dict[str, Any]],
    *,
    selected_categories: list[str],
    custom_keywords: list[str],
    video_duration: float,
    margin_before: float = 10.0,
    margin_after: float = 15.0,
    target_duration: Optional[float] = None,
    merge_window_seconds: float = 16.0,
) -> list[dict[str, Any]]:
    """
    Analyzes transcript segments, scores category expressions + context + custom keywords,
    and merges overlapping/nearby hits into a single non-duplicated candidate moment.
    """
    active_categories = [c for c in selected_categories if c in CATEGORY_RULES]
    raw_hits: list[dict[str, Any]] = []

    for seg in segments:
        raw_text = seg.get("text") or ""
        norm_text = normalize_text(raw_text)
        if not norm_text:
            continue
        confidence = float(seg.get("confidence") or 0.7)

        best_category = None
        best_score = 0.0
        all_matched: list[str] = []

        for cat in active_categories:
            cat_score, cat_matches = _score_segment_for_category(
                norm_text, raw_text, cat, confidence
            )
            if cat_score > 0:
                all_matched.extend(cat_matches)
                if cat_score > best_score:
                    best_score = cat_score
                    best_category = cat

        custom_score, custom_matches = _score_custom_keywords(
            norm_text, raw_text, custom_keywords, confidence
        )
        if custom_score > 0:
            all_matched.extend(custom_matches)
            best_score += custom_score
            if not best_category:
                best_category = "Frases marcantes"

        # Require meaningful threshold so isolated weak noise is filtered out
        if best_score < 2.0 or not best_category:
            continue

        # Deduplicate matched terms preserving order
        seen = set()
        unique_keywords = []
        for k in all_matched:
            kl = k.lower()
            if kl not in seen:
                seen.add(kl)
                unique_keywords.append(k)

        raw_hits.append(
            {
                "segment_id": seg["id"],
                "start_time": float(seg["start_time"]),
                "end_time": float(seg["end_time"]),
                "text": raw_text,
                "confidence": confidence,
                "category": best_category,
                "score": round(best_score, 3),
                "keywords": unique_keywords,
            }
        )

    if not raw_hits:
        return []

    # Group temporally close occurrences into one moment to prevent duplicates
    # e.g., "É gol! Que golaço! Inacreditável!" in consecutive or same seconds -> 1 moment
    clusters: list[list[dict[str, Any]]] = []
    for hit in raw_hits:
        if not clusters:
            clusters.append([hit])
            continue
        last_cluster = clusters[-1]
        last_end = max(h["end_time"] for h in last_cluster)
        if hit["start_time"] - last_end <= merge_window_seconds:
            last_cluster.append(hit)
        else:
            clusters.append([hit])

    moments: list[dict[str, Any]] = []
    for cluster in clusters:
        # Pick highest-scoring hit as the anchor event inside the cluster
        anchor = max(cluster, key=lambda h: h["score"])
        anchor_ts = anchor["start_time"]

        # Combine score with bonus for multi-hit corroboration (capped)
        total_score = round(
            min(10.0, anchor["score"] + max(0, len(cluster) - 1) * 0.85), 2
        )

        # Merge unique keywords and transcript excerpts
        merged_kws: list[str] = []
        seen_kw = set()
        excerpts: list[str] = []
        for h in cluster:
            excerpts.append(h["text"])
            for kw in h["keywords"]:
                if kw.lower() not in seen_kw:
                    seen_kw.add(kw.lower())
                    merged_kws.append(kw)

        # Calculate cut window using margins or target_duration
        if target_duration and target_duration > 0:
            # Distribute according to before/after ratio if provided, else center-biased
            ratio_sum = max(1.0, margin_before + margin_after)
            eff_before = target_duration * (margin_before / ratio_sum)
            eff_after = target_duration * (margin_after / ratio_sum)
        else:
            eff_before = margin_before
            eff_after = margin_after

        start_cut = max(0.0, round(anchor_ts - eff_before, 2))
        end_cut = min(float(video_duration), round(anchor_ts + eff_after, 2))

        # Ensure minimum 4s clip when possible within video bounds
        if end_cut - start_cut < 4.0 and video_duration >= 4.0:
            end_cut = min(float(video_duration), start_cut + 4.0)
            if end_cut - start_cut < 4.0:
                start_cut = max(0.0, end_cut - 4.0)

        duration = round(max(0.5, end_cut - start_cut), 2)
        rule_meta = CATEGORY_RULES.get(anchor["category"], {})
        suggested_title = rule_meta.get("suggested_title") or "Momento sugerido"

        moments.append(
            {
                "id": f"mom-{uuid.uuid4().hex[:12]}",
                "title": suggested_title,
                "category": anchor["category"],
                "original_timestamp": round(anchor_ts, 2),
                "start_time": start_cut,
                "end_time": end_cut,
                "duration": duration,
                "transcript_excerpt": " ".join(excerpts),
                "keywords": merged_kws[:8],
                "relevance_score": total_score,
                "relevance_label": _relevance_label(total_score),
                "segment_id": anchor["segment_id"],
            }
        )

    return moments
