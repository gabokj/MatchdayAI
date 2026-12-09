import React, { useState, useEffect } from 'react';
import { X, Download, Share2, CheckCircle2 } from 'lucide-react';
import { clipStudioApi, resolveMediaUrl } from '../../services/clipStudioApi';

export default function ExportModal({ clip, onClose, onNotify }) {
  const [aspectRatio, setAspectRatio] = useState('9:16');
  const [resolution, setResolution] = useState('1080p');
  const [cropX, setCropX] = useState(0.5);
  const [cropY, setCropY] = useState(0.5);
  const [keepAudio, setKeepAudio] = useState(true);
  const [withSubtitles, setWithSubtitles] = useState(true);
  const [subtitlesText, setSubtitlesText] = useState('');
  const [exporting, setExporting] = useState(false);
  const [exportedResult, setExportedResult] = useState(null);

  useEffect(() => {
    if (!clip) return;
    setSubtitlesText(clip.transcript_excerpt || '');
    setExportedResult(null);
  }, [clip]);

  if (!clip) return null;

  const handleExport = async (e) => {
    e.preventDefault();
    if (exporting) return;
    setExporting(true);
    setExportedResult(null);
    try {
      const res = await clipStudioApi.exportClip(clip.id, {
        aspect_ratio: aspectRatio,
        resolution,
        crop_x: Number(cropX),
        crop_y: Number(cropY),
        keep_audio: keepAudio,
        with_subtitles: withSubtitles,
        subtitles_text: subtitlesText,
      });
      setExportedResult(res.export);
      onNotify(`Exportação ${aspectRatio} concluída em MP4 (H.264 + AAC).`);
    } catch (err) {
      onNotify(err.message || 'Falha ao exportar vídeo.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-card modal-lg"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Exportar para redes sociais"
      >
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="badge badge-purple">
              <Share2 size={12} /> Exportar MP4 · H.264 + AAC
            </span>
            <h2 className="modal-title">{clip.title}</h2>
          </div>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Fechar">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleExport} style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden', flex: 1 }}>
          <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="clip-inline-row" style={{ alignItems: 'start' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div>
                  <label className="form-group-label">Formato de proporção</label>
                  <div className="chip-grid">
                    <button
                      type="button"
                      className={`chip-option ${aspectRatio === '16:9' ? 'selected' : ''}`}
                      onClick={() => setAspectRatio('16:9')}
                    >
                      16:9 — Horizontal
                    </button>
                    <button
                      type="button"
                      className={`chip-option ${aspectRatio === '9:16' ? 'selected' : ''}`}
                      onClick={() => setAspectRatio('9:16')}
                    >
                      9:16 — Vertical
                    </button>
                  </div>
                </div>

                <div>
                  <label className="form-group-label" htmlFor="export-resolution-select">
                    Resolução
                  </label>
                  <select
                    id="export-resolution-select"
                    className="select-field"
                    value={resolution}
                    onChange={(e) => setResolution(e.target.value)}
                  >
                    <option value="1080p">
                      {aspectRatio === '9:16' ? '1080 × 1920 (Full HD)' : '1920 × 1080 (Full HD)'}
                    </option>
                    <option value="720p">
                      {aspectRatio === '9:16' ? '720 × 1280 (HD)' : '1280 × 720 (HD)'}
                    </option>
                  </select>
                </div>

                <div>
                  <label className="form-group-label" htmlFor="crop-x-slider">
                    Enquadramento horizontal ({Math.round(cropX * 100)}%)
                  </label>
                  <input
                    id="crop-x-slider"
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={cropX}
                    onChange={(e) => setCropX(Number(e.target.value))}
                    style={{ width: '100%', accentColor: 'var(--purple-600)' }}
                  />
                </div>

                <div>
                  <label className="form-group-label" htmlFor="crop-y-slider">
                    Enquadramento vertical ({Math.round(cropY * 100)}%)
                  </label>
                  <input
                    id="crop-y-slider"
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={cropY}
                    onChange={(e) => setCropY(Number(e.target.value))}
                    style={{ width: '100%', accentColor: 'var(--purple-600)' }}
                  />
                </div>

                <div className="filter-pills">
                  <button
                    type="button"
                    className={`pill ${keepAudio ? 'active' : ''}`}
                    onClick={() => setKeepAudio((v) => !v)}
                  >
                    {keepAudio ? 'Áudio original: Ativo' : 'Sem áudio'}
                  </button>
                  <button
                    type="button"
                    className={`pill ${withSubtitles ? 'active' : ''}`}
                    onClick={() => setWithSubtitles((v) => !v)}
                  >
                    {withSubtitles ? 'Com legendas' : 'Sem legendas'}
                  </button>
                </div>
              </div>

              <div className="export-framing-stage">
                <div
                  className={`export-framing-frame ${
                    aspectRatio === '9:16' ? 'ratio-9-16' : 'ratio-16-9'
                  }`}
                >
                  <video
                    src={resolveMediaUrl(clip.media_url)}
                    controls
                    muted={!keepAudio}
                    style={{
                      objectPosition: `${Math.round(cropX * 100)}% ${Math.round(cropY * 100)}%`,
                    }}
                  />
                  {withSubtitles && subtitlesText.trim() && (
                    <div className="export-sub-preview">
                      {subtitlesText.trim().slice(0, 90)}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {withSubtitles && (
              <div>
                <label className="form-group-label" htmlFor="export-subtitles-textarea">
                  Legendas revisáveis (texto ou formato SRT)
                </label>
                <textarea
                  id="export-subtitles-textarea"
                  className="textarea-field"
                  style={{ minHeight: 74 }}
                  value={subtitlesText}
                  onChange={(e) => setSubtitlesText(e.target.value)}
                  placeholder="Revise o texto da legenda que será gravada no vídeo..."
                />
              </div>
            )}

            {exportedResult && (
              <div className="yt-compat-alert ok" style={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <CheckCircle2 size={16} />
                  <span>
                    Arquivo pronto ({exportedResult.aspect_ratio} · {exportedResult.resolution})
                  </span>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <a
                    href={resolveMediaUrl(exportedResult.media_url)}
                    download
                    className="btn-primary"
                    style={{ padding: '6px 12px', fontSize: 12 }}
                  >
                    <Download size={13} />
                    <span>Baixar MP4</span>
                  </a>
                  {exportedResult.srt_url && (
                    <a
                      href={resolveMediaUrl(exportedResult.srt_url)}
                      download
                      className="btn-secondary"
                      style={{ padding: '6px 12px', fontSize: 12 }}
                    >
                      <Download size={13} />
                      <span>Baixar SRT</span>
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="modal-footer">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Fechar
            </button>
            <button type="submit" className="btn-primary" disabled={exporting}>
              <Share2 size={15} />
              <span>{exporting ? 'Renderizando exportação...' : `Exportar ${aspectRatio}`}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
