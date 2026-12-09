const BASE_STORAGE_KEY = 'matchdayai_clip_backend_url';

export function getBackendBaseUrl() {
  try {
    const params = new URLSearchParams(window.location.search);
    const fromQuery = params.get('backend');
    if (fromQuery && fromQuery.trim()) {
      const normalized = fromQuery.trim().replace(/\/+$/, '');
      localStorage.setItem(BASE_STORAGE_KEY, normalized);
      return normalized;
    }
    const saved = localStorage.getItem(BASE_STORAGE_KEY);
    if (saved && saved.trim()) {
      return saved.trim().replace(/\/+$/, '');
    }
  } catch {}
  const envUrl = import.meta.env.VITE_CLIP_STUDIO_API;
  return envUrl ? String(envUrl).trim().replace(/\/+$/, '') : '';
}

export function isRemoteHostWithoutBackend() {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname;
  const isLocal = host === 'localhost' || host === '127.0.0.1';
  return !isLocal && !getBackendBaseUrl();
}

export function setBackendBaseUrl(url) {
  try {
    if (!url || !url.trim()) {
      localStorage.removeItem(BASE_STORAGE_KEY);
    } else {
      localStorage.setItem(BASE_STORAGE_KEY, url.trim().replace(/\/+$/, ''));
    }
  } catch {}
}

export function resolveMediaUrl(path) {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  const base = getBackendBaseUrl();
  return `${base}${path}`;
}

async function request(path, options = {}) {
  if (isRemoteHostWithoutBackend()) {
    throw new Error(
      'URL do servidor Python remoto não configurada. Clique em "Serviço Python local" e informe a URL do seu backend (Render, Railway ou Túnel).'
    );
  }
  const base = getBackendBaseUrl();
  const res = await fetch(`${base}${path}`, options);
  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : null;
  if (!res.ok) {
    const detail = data?.detail || `Erro na requisição (${res.status}).`;
    throw new Error(detail);
  }
  if (!contentType.includes('application/json') && !res.headers.get('content-type')?.includes('video/')) {
    throw new Error('Servidor Python indisponível ou URL incorreta.');
  }
  return data;
}

export const clipStudioApi = {
  getHealth: () => request('/api/clip-studio/health'),
  listVideos: () => request('/api/clip-studio/videos'),
  uploadVideo: (file) => {
    const fd = new FormData();
    fd.append('file', file);
    return request('/api/clip-studio/videos/upload', {
      method: 'POST',
      body: fd,
    });
  },
  inspectYouTube: (url) =>
    request('/api/clip-studio/videos/youtube/inspect', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
    }),
  importYouTube: (url) =>
    request('/api/clip-studio/videos/youtube/import', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
    }),
  deleteVideo: (videoId) =>
    request(`/api/clip-studio/videos/${encodeURIComponent(videoId)}`, {
      method: 'DELETE',
    }),
  startJob: (payload) =>
    request('/api/clip-studio/jobs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  getJob: (jobId) => request(`/api/clip-studio/jobs/${encodeURIComponent(jobId)}`),
  cancelJob: (jobId) =>
    request(`/api/clip-studio/jobs/${encodeURIComponent(jobId)}/cancel`, {
      method: 'POST',
    }),
  createManualClip: (payload) =>
    request('/api/clip-studio/clips/manual', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  listClips: ({ category = 'Todos', search = '', sort = 'newest', jobId = '' } = {}) => {
    const params = new URLSearchParams();
    if (category && category !== 'Todos') params.set('category', category);
    if (search.trim()) params.set('search', search.trim());
    if (sort) params.set('sort', sort);
    if (jobId) params.set('job_id', jobId);
    const qs = params.toString();
    return request(`/api/clip-studio/clips${qs ? `?${qs}` : ''}`);
  },
  updateClip: (clipId, payload) =>
    request(`/api/clip-studio/clips/${encodeURIComponent(clipId)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  deleteClip: (clipId) =>
    request(`/api/clip-studio/clips/${encodeURIComponent(clipId)}`, {
      method: 'DELETE',
    }),
  exportClip: (clipId, payload) =>
    request(`/api/clip-studio/clips/${encodeURIComponent(clipId)}/export`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  listExports: (clipId) =>
    request(`/api/clip-studio/clips/${encodeURIComponent(clipId)}/exports`),
  getDownloadUrl: (clipId) =>
    `${getBackendBaseUrl()}/api/clip-studio/clips/${encodeURIComponent(clipId)}/download`,
};

export function formatSeconds(sec) {
  const total = Math.max(0, Math.floor(Number(sec) || 0));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return h > 0 ? `${pad(h)}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

export function formatBytes(bytes) {
  const b = Number(bytes) || 0;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  if (b < 1024 * 1024 * 1024) return `${(b / (1024 * 1024)).toFixed(1)} MB`;
  return `${(b / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}
