import React, { useRef, useState } from 'react';
import {
  Upload,
  Link2,
  Film,
  RefreshCw,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  Loader2,
} from 'lucide-react';
import {
  clipStudioApi,
  formatBytes,
  formatSeconds,
  resolveMediaUrl,
} from '../../services/clipStudioApi';

export default function ImportPanel({
  videos,
  selectedVideo,
  onSelectVideo,
  onVideoAdded,
  onVideoRemoved,
  onNotify,
  disabled,
}) {
  const [sourceTab, setSourceTab] = useState('file'); // 'file' | 'youtube'
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [ytUrl, setYtUrl] = useState('');
  const [ytInspecting, setYtInspecting] = useState(false);
  const [ytImporting, setYtImporting] = useState(false);
  const [ytPreview, setYtPreview] = useState(null);
  const [ytError, setYtError] = useState('');

  const fileInputRef = useRef(null);

  const handleFileUpload = async (file) => {
    if (!file || disabled) return;
    setUploading(true);
    try {
      const res = await clipStudioApi.uploadVideo(file);
      onVideoAdded(res.video);
      onNotify(`Vídeo "${res.video.title}" validado e pronto para análise.`);
    } catch (err) {
      onNotify(err.message || 'Não foi possível enviar o vídeo.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleInspectYouTube = async (e) => {
    e.preventDefault();
    if (!ytUrl.trim()) return;
    setYtInspecting(true);
    setYtError('');
    setYtPreview(null);
    try {
      const info = await clipStudioApi.inspectYouTube(ytUrl.trim());
      setYtPreview(info);
    } catch (err) {
      setYtError(err.message || 'Não foi possível validar o link do YouTube.');
    } finally {
      setYtInspecting(false);
    }
  };

  const handleImportYouTube = async () => {
    if (!ytUrl.trim() || !ytPreview?.compatible) return;
    setYtImporting(true);
    setYtError('');
    try {
      const res = await clipStudioApi.importYouTube(ytUrl.trim());
      onVideoAdded(res.video);
      setYtPreview(null);
      setYtUrl('');
      onNotify(`Vídeo "${res.video.title}" importado com sucesso.`);
    } catch (err) {
      setYtError(err.message || 'Falha ao importar o vídeo autorizado.');
    } finally {
      setYtImporting(false);
    }
  };

  return (
    <section className="clip-panel-card" aria-label="1. Importação de vídeo">
      <div className="clip-panel-header">
        <h2 className="clip-panel-title">
          <Film size={18} color="var(--purple-600)" />
          <span>1. Importação de vídeo</span>
        </h2>

        <div className="filter-pills">
          <button
            type="button"
            className={`pill ${sourceTab === 'file' ? 'active' : ''}`}
            onClick={() => setSourceTab('file')}
          >
            Enviar arquivo
          </button>
          <button
            type="button"
            className={`pill ${sourceTab === 'youtube' ? 'active' : ''}`}
            onClick={() => setSourceTab('youtube')}
          >
            Importar do YouTube
          </button>
        </div>
      </div>

      {sourceTab === 'file' ? (
        <>
          <input
            ref={fileInputRef}
            id="clip-studio-file-input"
            type="file"
            accept=".mp4,.mov,.mkv,.avi,.webm,.m4v,.ts,video/*"
            style={{ display: 'none' }}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFileUpload(f);
            }}
          />

          {!selectedVideo ? (
            <div
              className={`clip-dropzone ${dragging ? 'dragging' : ''}`}
              role="button"
              tabIndex={0}
              onClick={() => !uploading && !disabled && fileInputRef.current?.click()}
              onKeyDown={(e) => {
                if ((e.key === 'Enter' || e.key === ' ') && !uploading && !disabled) {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                const f = e.dataTransfer.files?.[0];
                if (f) handleFileUpload(f);
              }}
            >
              <div className="clip-dropzone-icon">
                {uploading ? (
                  <Loader2 size={20} style={{ animation: 'orbSpin 1s linear infinite' }} />
                ) : (
                  <Upload size={20} />
                )}
              </div>
              <h3>{uploading ? 'Validando vídeo com FFprobe...' : 'Envie um vídeo esportivo autorizado'}</h3>
              <p>Arraste aqui ou clique para selecionar MP4, MOV, MKV ou outros formatos compatíveis com FFmpeg.</p>
            </div>
          ) : (
            <div className="clip-selected-video">
              <div className="clip-thumb-box">
                {selectedVideo.thumbnail_url ? (
                  <img src={resolveMediaUrl(selectedVideo.thumbnail_url)} alt={selectedVideo.title} />
                ) : (
                  <Film size={22} />
                )}
              </div>
              <div className="clip-video-meta">
                <div className="clip-video-name">{selectedVideo.filename || selectedVideo.title}</div>
                <div className="clip-video-sub">
                  <span>{formatBytes(selectedVideo.size_bytes)}</span>
                  <span>·</span>
                  <span>Duração: {formatSeconds(selectedVideo.duration)}</span>
                  {selectedVideo.width > 0 && (
                    <>
                      <span>·</span>
                      <span>
                        {selectedVideo.width}×{selectedVideo.height}
                      </span>
                    </>
                  )}
                </div>
                <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ padding: '6px 11px', fontSize: 12 }}
                    disabled={uploading || disabled}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <RefreshCw size={13} />
                    <span>{uploading ? 'Enviando...' : 'Substituir'}</span>
                  </button>
                  <button
                    type="button"
                    className="btn-ghost"
                    style={{ padding: '6px 10px', fontSize: 12, color: 'var(--danger)' }}
                    disabled={disabled}
                    onClick={() => onVideoRemoved(selectedVideo)}
                  >
                    <Trash2 size={13} />
                    <span>Remover</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <form onSubmit={handleInspectYouTube} style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <div className="search-input-wrap" style={{ flex: '1 1 240px' }}>
              <Link2 size={16} />
              <input
                id="yt-url-input"
                type="url"
                className="input-field"
                value={ytUrl}
                onChange={(e) => setYtUrl(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=..."
                disabled={ytInspecting || ytImporting || disabled}
              />
            </div>
            <button
              type="submit"
              className="btn-secondary"
              disabled={!ytUrl.trim() || ytInspecting || ytImporting || disabled}
            >
              {ytInspecting ? 'Verificando...' : 'Verificar link'}
            </button>
          </form>

          {ytError && (
            <div className="yt-compat-alert blocked">
              <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>{ytError}</span>
            </div>
          )}

          {ytPreview && (
            <div className="yt-preview-box">
              <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                {ytPreview.thumbnail && (
                  <div className="clip-thumb-box">
                    <img src={ytPreview.thumbnail} alt={ytPreview.title} />
                  </div>
                )}
                <div className="clip-video-meta">
                  <div className="clip-video-name">{ytPreview.title}</div>
                  <div className="clip-video-sub">
                    {ytPreview.channel && <span>{ytPreview.channel}</span>}
                    {ytPreview.duration > 0 && <span>· {formatSeconds(ytPreview.duration)}</span>}
                  </div>
                </div>
              </div>

              <div className={`yt-compat-alert ${ytPreview.compatible ? 'ok' : 'blocked'}`}>
                {ytPreview.compatible ? (
                  <CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: 1 }} />
                ) : (
                  <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
                )}
                <span>{ytPreview.reason}</span>
              </div>

              {ytPreview.compatible && (
                <button
                  type="button"
                  className="btn-primary"
                  disabled={ytImporting || disabled}
                  onClick={handleImportYouTube}
                >
                  {ytImporting ? 'Baixando vídeo autorizado...' : 'Importar para análise'}
                </button>
              )}
            </div>
          )}

          <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            Aceita vídeos de transmissões esportivas e programas com autorização de uso. Fontes com DRM ou restrição exigem envio de arquivo local.
          </p>
        </div>
      )}

      {videos.length > 0 && (
        <div>
          <label className="form-group-label">Vídeos recentes no servidor local ({videos.length})</label>
          <div className="clip-saved-videos">
            {videos.slice(0, 4).map((v) => (
              <div
                key={v.id}
                className={`clip-saved-video-row ${selectedVideo?.id === v.id ? 'active' : ''}`}
                onClick={() => !disabled && onSelectVideo(v)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if ((e.key === 'Enter' || e.key === ' ') && !disabled) {
                    e.preventDefault();
                    onSelectVideo(v);
                  }
                }}
              >
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {v.title}
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                    {formatSeconds(v.duration)} · {formatBytes(v.size_bytes)}
                  </div>
                </div>
                <span className={`badge ${selectedVideo?.id === v.id ? 'badge-purple' : ''}`}>
                  {selectedVideo?.id === v.id ? 'Selecionado' : 'Usar'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
