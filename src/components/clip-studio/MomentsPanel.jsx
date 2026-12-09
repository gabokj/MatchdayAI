import React from 'react';
import {
  Play,
  Sliders,
  Share2,
  Trash2,
  Sparkles,
  Clock,
  Tag,
} from 'lucide-react';
import { formatSeconds, resolveMediaUrl } from '../../services/clipStudioApi';

function relevanceText(score) {
  if (score >= 5.5) return 'Alta sugestão';
  if (score >= 3.2) return 'Boa sugestão';
  return 'Sugestão moderada';
}

export default function MomentsPanel({
  clips,
  playingClipId,
  onPlayClip,
  onEditClip,
  onExportClip,
  onDeleteClip,
  jobStatus,
}) {
  return (
    <section className="clip-panel-card" aria-label="4. Momentos identificados">
      <div className="clip-panel-header">
        <div>
          <h2 className="clip-panel-title">
            <Sparkles size={18} color="var(--purple-600)" />
            <span>4. Momentos identificados</span>
          </h2>
          <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 4 }}>
            Sugestões automáticas baseadas em palavras-chave e contexto — revise e ajuste antes de exportar.
          </p>
        </div>
        <span className="badge badge-purple">{clips.length} cortes gerados</span>
      </div>

      {clips.length === 0 ? (
        <div className="empty-state" style={{ padding: '36px 20px' }}>
          <div className="empty-state-icon">
            <Sparkles size={20} />
          </div>
          <h3>
            {jobStatus === 'completed'
              ? 'Nenhum momento automático correspondeu às palavras escolhidas'
              : 'Os momentos sugeridos aparecerão aqui'}
          </h3>
          <p style={{ marginBottom: 0 }}>
            {jobStatus === 'completed'
              ? 'Você pode ajustar as palavras-chave ou usar a transcrição visual acima para criar cortes manuais.'
              : 'Envie ou importe um vídeo e clique em "Iniciar análise e cortes".'}
          </p>
        </div>
      ) : (
        <div className="clip-results-grid">
          {clips.map((clip) => {
            const isPlaying = playingClipId === clip.id;
            return (
              <article key={clip.id} className="clip-moment-card">
                <div className="clip-moment-media">
                  {isPlaying ? (
                    <video
                      src={resolveMediaUrl(clip.media_url)}
                      controls
                      autoPlay
                    />
                  ) : clip.thumbnail_url ? (
                    <img src={resolveMediaUrl(clip.thumbnail_url)} alt={clip.title} />
                  ) : (
                    <video src={resolveMediaUrl(clip.media_url)} preload="metadata" />
                  )}
                  <span className="clip-duration-tag">
                    {formatSeconds(clip.start_time)} · {Math.round(clip.duration)}s
                  </span>
                </div>

                <div className="clip-moment-body">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                    <span className="badge badge-purple">{clip.category}</span>
                    <span className="badge" title={`Pontuação ${clip.relevance_score}`}>
                      {relevanceText(clip.relevance_score)} ({clip.relevance_score})
                    </span>
                  </div>

                  <h3 className="clip-moment-title">{clip.title}</h3>

                  {clip.transcript_excerpt && (
                    <p className="clip-moment-excerpt">“{clip.transcript_excerpt}”</p>
                  )}

                  {clip.keywords && clip.keywords.length > 0 && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <Tag size={12} color="var(--text-muted)" />
                      {clip.keywords.map((kw, i) => (
                        <span key={i} className="badge">
                          {kw}
                        </span>
                      ))}
                    </div>
                  )}

                  <div style={{ fontSize: 12, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Clock size={12} />
                    <span>
                      Janela: {formatSeconds(clip.start_time)} → {formatSeconds(clip.end_time)} ({clip.duration}s)
                    </span>
                  </div>
                </div>

                <div className="clip-moment-actions">
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ padding: '6px 10px', fontSize: 12 }}
                      onClick={() => onPlayClip(isPlaying ? null : clip.id)}
                    >
                      <Play size={13} />
                      <span>{isPlaying ? 'Fechar player' : 'Reproduzir'}</span>
                    </button>
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ padding: '6px 10px', fontSize: 12 }}
                      onClick={() => onEditClip(clip)}
                    >
                      <Sliders size={13} />
                      <span>Editar corte</span>
                    </button>
                    <button
                      type="button"
                      className="btn-primary"
                      style={{ padding: '6px 12px', fontSize: 12 }}
                      onClick={() => onExportClip(clip)}
                    >
                      <Share2 size={13} />
                      <span>Exportar</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    className="btn-ghost"
                    style={{ padding: '6px 8px', color: 'var(--danger)' }}
                    onClick={() => onDeleteClip(clip)}
                    title="Excluir corte"
                    aria-label={`Excluir ${clip.title}`}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
