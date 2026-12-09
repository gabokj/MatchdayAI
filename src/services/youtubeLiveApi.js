import { getBackendBaseUrl } from './clipStudioApi';

export class YouTubeApiError extends Error {
  constructor(message, { status = 400, code = 'YOUTUBE_ERROR', activePoll = null } = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.activePoll = activePoll;
  }
}

async function ytRequest(path, options = {}) {
  const base = getBackendBaseUrl();
  let res;
  try {
    res = await fetch(`${base}${path}`, options);
  } catch {
    throw new YouTubeApiError(
      'Serviço local do Matchday AI desconectado. Inicie o backend Python na porta 8000.',
      { status: 503, code: 'BACKEND_OFFLINE' }
    );
  }

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : null;

  if (!res.ok) {
    throw new YouTubeApiError(
      data?.detail || `Erro na integração YouTube (${res.status}).`,
      {
        status: res.status,
        code: data?.code || 'YOUTUBE_ERROR',
        activePoll: data?.active_poll || null,
      }
    );
  }
  return data;
}

export const youtubeLiveApi = {
  getStatus: () => ytRequest('/api/youtube/status'),
  startOAuth: (operatorName = 'Operador Matchday') =>
    ytRequest(`/api/youtube/oauth/start?operator_name=${encodeURIComponent(operatorName)}`),
  disconnect: () =>
    ytRequest('/api/youtube/disconnect', { method: 'POST' }),
  selectChannel: (channelId) =>
    ytRequest('/api/youtube/channels/select', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ channel_id: channelId }),
    }),
  refreshBroadcasts: (matchLabel = null) =>
    ytRequest('/api/youtube/broadcasts/refresh', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(matchLabel !== null ? { match_label: matchLabel } : {}),
    }),
  selectBroadcast: (payload) =>
    ytRequest('/api/youtube/broadcasts/select', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  updateMatchLabel: (matchLabel) =>
    ytRequest('/api/youtube/match', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ match_label: matchLabel }),
    }),
  validatePoll: (questionText, options) =>
    ytRequest('/api/youtube/polls/validate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question_text: questionText, options }),
    }),
  publishPoll: (payload) =>
    ytRequest('/api/youtube/polls/publish', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  transitionPoll: (youtubeMessageId, recordId = null) =>
    ytRequest('/api/youtube/polls/transition', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        youtube_message_id: youtubeMessageId,
        record_id: recordId,
      }),
    }),
  getHistory: () => ytRequest('/api/youtube/polls/history'),
};
