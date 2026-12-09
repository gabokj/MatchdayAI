import React, { useMemo, useRef, useState } from 'react';
import { Search, Scissors, FileText, Play } from 'lucide-react';
import { formatSeconds, resolveMediaUrl } from '../../services/clipStudioApi';
import { EVENT_CATEGORIES } from './AnalysisConfigPanel';

export default function TranscriptPanel({
  video,
  jobId,
  segments,
  onCreateManualClip,
}) {
  const videoRef = useRef(null);
  const [search, setSearch] = useState('');
  const [currentTime, setCurrentTime] = useState(0);

  const [manualStart, setManualStart] = useState(0);
  const [manualEnd, setManualEnd] = useState(15);
  const [manualTitle, setManualTitle] = useState('');
  const [manualCategory, setManualCategory] = useState('Frases marcantes');
  const [manualExcerpt, setManualExcerpt] = useState('');
  const [creating, setCreating] = useState(false);

  const filteredSegments = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return segments;
    return segments.filter((s) => s.text.toLowerCase().includes(q));
  }, [segments, search]);

  const seekAndPlay = (sec) => {
    const el = videoRef.current;
    if (!el) return;
    el.currentTime = Math.max(0, Number(sec) || 0);
    el.play().catch(() => {});
  };

  const handleSelectSegment = (seg) => {
    seekAndPlay(seg.start_time);
    const maxDur = Number(video?.duration) || seg.end_time + 15;
    setManualStart(Math.max(0, Math.round(Math.max(0, seg.start_time - 5) * 10) / 10));
    setManualEnd(Math.min(maxDur, Math.round((seg.end_time + 10) * 10) / 10));
    setManualExcerpt(seg.text);
    if (!manualTitle.trim()) {
      setManualTitle(seg.text.slice(0, 46));
    }
  };

  const handleManualSubmit = async (e) => {
    e.preventDefault();
    if (!video || creating) return;
    setCreating(true);
    try {
      await onCreateManualClip({
        video_id: video.id,
        job_id: jobId || null,
        title: manualTitle.trim() || 'Corte manual da transcrição',
        category: manualCategory,
        start_time: Number(manualStart),
        end_time: Number(manualEnd),
        transcript_excerpt: manualExcerpt,
      });
      setManualTitle('');
    } finally {
      setCreating(false);
    }
  };

  if (!video) return null;

  return (
    <section className="clip-panel-card" aria-label="Player e transcrição visual">
      <div className="clip-panel-header">
        <h2 className="clip-panel-title">
          <FileText size={18} color="var(--purple-600)" />
          <span>Transcrição visual e recorte manual</span>
        </h2>
        <span className="badge">{segments.length} segmentos</span>
      </div>

      <div className="clip-workspace-grid">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="clip-video-player-wrap">
            <video
              ref={videoRef}
              src={resolveMediaUrl(video.media_url)}
              controls
              preload="metadata"
              onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
            />
          </div>

          <form className="transcript-manual-bar" onSubmit={handleManualSubmit}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <span className="form-group-label" style={{ marginBottom: 0 }}>
                Gerar corte manual pelo player ou frase
              </span>
              <button
                type="button"
                className="btn-ghost"
                style={{ fontSize: 12 }}
                onClick={() => {
                  const cur = Math.round(currentTime * 10) / 10;
                  setManualStart(cur);
                  if (manualEnd <= cur) {
                    setManualEnd(Math.min(video.duration, cur + 15));
                  }
                }}
              >
                <Play size={12} /> Marcar início ({formatSeconds(currentTime)})
              </button>
            </div>

            <div className="clip-inline-row">
              <div>
                <label className="form-group-label" htmlFor="manual-start-sec">
                  Início (seg)
                </label>
                <input
                  id="manual-start-sec"
                  type="number"
                  step="0.01"
                  min={0}
                  max={video.duration}
                  className="input-field"
                  value={manualStart}
                  onChange={(e) => setManualStart(Number(e.target.value) || 0)}
                />
              </div>
              <div>
                <label className="form-group-label" htmlFor="manual-end-sec">
                  Fim (seg)
                </label>
                <input
                  id="manual-end-sec"
                  type="number"
                  step="0.01"
                  min={0.5}
                  max={video.duration}
                  className="input-field"
                  value={manualEnd}
                  onChange={(e) => setManualEnd(Number(e.target.value) || 0.5)}
                />
              </div>
            </div>

            <div className="clip-inline-row">
              <input
                type="text"
                className="input-field"
                value={manualTitle}
                onChange={(e) => setManualTitle(e.target.value)}
                placeholder="Título do corte manual"
              />
              <select
                className="select-field"
                value={manualCategory}
                onChange={(e) => setManualCategory(e.target.value)}
                aria-label="Categoria do corte manual"
              >
                {EVENT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <button type="submit" className="btn-secondary" disabled={creating || manualEnd <= manualStart}>
              <Scissors size={14} color="var(--purple-600)" />
              <span>{creating ? 'Gerando corte com FFmpeg...' : 'Criar corte manual'}</span>
            </button>
          </form>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="search-input-wrap">
            <Search size={16} />
            <input
              type="text"
              className="input-field"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar palavra ou frase na transcrição..."
            />
          </div>

          {segments.length === 0 ? (
            <div className="empty-state" style={{ padding: '32px 18px' }}>
              <h3>Transcrição indisponível</h3>
              <p style={{ marginBottom: 0 }}>
                Inicie a análise do vídeo para gerar os segmentos em português com timestamps clicáveis.
              </p>
            </div>
          ) : filteredSegments.length === 0 ? (
            <div className="empty-state" style={{ padding: '28px 18px' }}>
              <h3>Nenhum trecho encontrado</h3>
              <p style={{ marginBottom: 0 }}>Nenhuma fala corresponde a “{search}”.</p>
            </div>
          ) : (
            <div className="transcript-list">
              {filteredSegments.map((seg) => {
                const isActive =
                  currentTime >= seg.start_time && currentTime <= seg.end_time;
                return (
                  <div
                    key={seg.id}
                    className={`transcript-row ${isActive ? 'active' : ''}`}
                    onClick={() => handleSelectSegment(seg)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleSelectSegment(seg);
                      }
                    }}
                  >
                    <span className="transcript-ts">{formatSeconds(seg.start_time)}</span>
                    <span className="transcript-text">{seg.text}</span>
                    <span className="badge" title="Confiança do reconhecimento">
                      {Math.round((seg.confidence || 0) * 100)}%
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
