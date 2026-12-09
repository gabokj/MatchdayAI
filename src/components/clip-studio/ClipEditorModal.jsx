import React, { useState, useRef, useEffect } from 'react';
import { X, Save, Play, Scissors } from 'lucide-react';
import { formatSeconds, resolveMediaUrl } from '../../services/clipStudioApi';
import { EVENT_CATEGORIES } from './AnalysisConfigPanel';

export default function ClipEditorModal({
  clip,
  sourceVideo,
  onClose,
  onSave,
}) {
  const videoRef = useRef(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Gols');
  const [startTime, setStartTime] = useState(0);
  const [endTime, setEndTime] = useState(15);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!clip) return;
    setTitle(clip.title || '');
    setCategory(clip.category || 'Gols');
    setStartTime(Number(clip.start_time) || 0);
    setEndTime(Number(clip.end_time) || 15);
  }, [clip]);

  if (!clip) return null;

  const maxDuration = Math.max(
    Number(sourceVideo?.duration) || Number(clip.video_duration) || Number(clip.end_time) + 10,
    1
  );

  const previewVideoUrl = sourceVideo?.media_url
    ? resolveMediaUrl(sourceVideo.media_url)
    : resolveMediaUrl(clip.media_url);

  const leftPct = Math.min(100, Math.max(0, (startTime / maxDuration) * 100));
  const widthPct = Math.min(100 - leftPct, Math.max(1, ((endTime - startTime) / maxDuration) * 100));

  const seekTo = (sec) => {
    const el = videoRef.current;
    if (!el) return;
    el.currentTime = Math.max(0, sec);
    el.play().catch(() => {});
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving || endTime - startTime < 0.5) return;
    setSaving(true);
    try {
      await onSave(clip.id, {
        title: title.trim() || clip.title,
        category,
        start_time: Number(startTime),
        end_time: Number(endTime),
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-card modal-lg"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Editar corte"
      >
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="badge badge-purple">
              <Scissors size={12} /> Editor de corte
            </span>
            <h2 className="modal-title">{clip.title}</h2>
          </div>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Fechar">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden', flex: 1 }}>
          <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="clip-video-player-wrap">
              <video ref={videoRef} src={previewVideoUrl} controls preload="metadata" />
            </div>

            <div className="clip-inline-row">
              <div>
                <label className="form-group-label" htmlFor="edit-clip-title">
                  Título do corte
                </label>
                <input
                  id="edit-clip-title"
                  type="text"
                  className="input-field"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>

              <div>
                <label className="form-group-label" htmlFor="edit-clip-category">
                  Categoria
                </label>
                <select
                  id="edit-clip-category"
                  className="select-field"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  {EVENT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="clip-timeline-box">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 12.5 }}>
                <strong>Timeline visual do vídeo ({formatSeconds(maxDuration)})</strong>
                <span className="badge badge-purple">
                  Duração do corte: {Math.max(0, endTime - startTime).toFixed(1)}s
                </span>
              </div>

              <div className="clip-timeline-track" aria-hidden="true">
                <div
                  className="clip-timeline-window"
                  style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                />
              </div>

              <div className="clip-inline-row">
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                    <label className="form-group-label" htmlFor="edit-start-range" style={{ marginBottom: 0 }}>
                      Início: {formatSeconds(startTime)}
                    </label>
                    <button
                      type="button"
                      className="btn-ghost"
                      style={{ padding: '2px 6px', fontSize: 11.5 }}
                      onClick={() => seekTo(startTime)}
                    >
                      <Play size={11} /> Ver início
                    </button>
                  </div>
                  <input
                    id="edit-start-range"
                    type="range"
                    min={0}
                    max={Math.max(0, endTime - 0.5)}
                    step={0.5}
                    value={startTime}
                    onChange={(e) => setStartTime(Number(e.target.value))}
                    style={{ width: '100%', accentColor: 'var(--purple-600)' }}
                  />
                  <input
                    type="number"
                    step="0.01"
                    min={0}
                    max={Math.max(0, endTime - 0.5)}
                    className="input-field"
                    style={{ marginTop: 6 }}
                    value={startTime}
                    onChange={(e) => setStartTime(Math.min(endTime - 0.5, Math.max(0, Number(e.target.value) || 0)))}
                  />
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                    <label className="form-group-label" htmlFor="edit-end-range" style={{ marginBottom: 0 }}>
                      Fim: {formatSeconds(endTime)}
                    </label>
                    <button
                      type="button"
                      className="btn-ghost"
                      style={{ padding: '2px 6px', fontSize: 11.5 }}
                      onClick={() => seekTo(Math.max(0, endTime - 2))}
                    >
                      <Play size={11} /> Ver fim
                    </button>
                  </div>
                  <input
                    id="edit-end-range"
                    type="range"
                    min={Math.min(maxDuration, startTime + 0.5)}
                    max={maxDuration}
                    step={0.5}
                    value={endTime}
                    onChange={(e) => setEndTime(Number(e.target.value))}
                    style={{ width: '100%', accentColor: 'var(--purple-600)' }}
                  />
                  <input
                    type="number"
                    step="0.01"
                    min={startTime + 0.5}
                    max={maxDuration}
                    className="input-field"
                    style={{ marginTop: 6 }}
                    value={endTime}
                    onChange={(e) => setEndTime(Math.max(startTime + 0.5, Math.min(maxDuration, Number(e.target.value) || 0.5)))}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancelar
            </button>
            <button type="submit" className="btn-primary" disabled={saving || endTime - startTime < 0.5}>
              <Save size={15} />
              <span>{saving ? 'Recortando com FFmpeg...' : 'Salvar e atualizar corte'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
