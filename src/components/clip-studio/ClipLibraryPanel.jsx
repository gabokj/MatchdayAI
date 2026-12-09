import React, { useState } from 'react';
import {
  Bookmark,
  Search,
  Play,
  Sliders,
  Share2,
  Trash2,
  Download,
  Edit3,
  Check,
  X,
} from 'lucide-react';
import {
  clipStudioApi,
  formatSeconds,
  resolveMediaUrl,
} from '../../services/clipStudioApi';
import { EVENT_CATEGORIES } from './AnalysisConfigPanel';

const LIBRARY_CATS = ['Todos', ...EVENT_CATEGORIES];

export default function ClipLibraryPanel({
  clips,
  category,
  onChangeCategory,
  search,
  onChangeSearch,
  sort,
  onChangeSort,
  onRenameClip,
  onEditClip,
  onExportClip,
  onDeleteClip,
}) {
  const [playingId, setPlayingId] = useState(null);
  const [renamingId, setRenamingId] = useState(null);
  const [renameValue, setRenameValue] = useState('');

  const startRename = (clip) => {
    setRenamingId(clip.id);
    setRenameValue(clip.title);
  };

  const commitRename = async (clipId) => {
    if (renameValue.trim()) {
      await onRenameClip(clipId, renameValue.trim());
    }
    setRenamingId(null);
  };

  return (
    <section className="clip-panel-card" aria-label="5. Minha Biblioteca de cortes">
      <div className="clip-panel-header">
        <div>
          <h2 className="clip-panel-title">
            <Bookmark size={18} color="var(--purple-600)" />
            <span>5. Minha Biblioteca</span>
          </h2>
          <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 4 }}>
            Cortes salvos localmente com referência ao vídeo original e à transcrição.
          </p>
        </div>
        <span className="badge badge-purple">{clips.length} cortes salvos</span>
      </div>

      <div className="toolbar-row" style={{ marginBottom: 0 }}>
        <div className="search-input-wrap">
          <Search size={16} />
          <input
            type="text"
            className="input-field"
            value={search}
            onChange={(e) => onChangeSearch(e.target.value)}
            placeholder="Pesquisar cortes por título ou trecho..."
          />
        </div>

        <select
          className="select-field"
          style={{ width: 'auto', minWidth: 168 }}
          value={sort}
          onChange={(e) => onChangeSort(e.target.value)}
          aria-label="Ordenar cortes por data"
        >
          <option value="newest">Mais recentes</option>
          <option value="oldest">Mais antigos</option>
        </select>
      </div>

      <div className="filter-pills">
        {LIBRARY_CATS.map((cat) => (
          <button
            key={cat}
            type="button"
            className={`pill ${category === cat ? 'active' : ''}`}
            onClick={() => onChangeCategory(cat)}
          >
            {cat}
          </button>
        ))}
      </div>

      {clips.length === 0 ? (
        <div className="empty-state" style={{ padding: '36px 20px' }}>
          <div className="empty-state-icon">
            <Bookmark size={20} />
          </div>
          <h3>Nenhum corte salvo na biblioteca</h3>
          <p style={{ marginBottom: 0 }}>
            Os cortes automáticos ou manuais gerados no Clip Studio ficam armazenados aqui com SQLite e arquivos MP4 locais.
          </p>
        </div>
      ) : (
        <div className="clip-results-grid">
          {clips.map((clip) => {
            const isPlaying = playingId === clip.id;
            const isRenaming = renamingId === clip.id;

            return (
              <article key={clip.id} className="clip-moment-card">
                <div className="clip-moment-media">
                  {isPlaying ? (
                    <video src={resolveMediaUrl(clip.media_url)} controls autoPlay />
                  ) : clip.thumbnail_url ? (
                    <img src={resolveMediaUrl(clip.thumbnail_url)} alt={clip.title} />
                  ) : (
                    <video src={resolveMediaUrl(clip.media_url)} preload="metadata" />
                  )}
                  <span className="clip-duration-tag">
                    {formatSeconds(clip.start_time)} – {formatSeconds(clip.end_time)} ({Math.round(clip.duration)}s)
                  </span>
                </div>

                <div className="clip-moment-body">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                    <span className="badge badge-purple">{clip.category}</span>
                    {clip.video_title && (
                      <span
                        style={{
                          fontSize: 11.5,
                          color: 'var(--text-muted)',
                          maxWidth: 180,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                        title={clip.video_title}
                      >
                        Origem: {clip.video_title}
                      </span>
                    )}
                  </div>

                  {isRenaming ? (
                    <div style={{ display: 'flex', gap: 6 }}>
                      <input
                        type="text"
                        className="input-field"
                        value={renameValue}
                        onChange={(e) => setRenameValue(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') commitRename(clip.id);
                          if (e.key === 'Escape') setRenamingId(null);
                        }}
                        autoFocus
                      />
                      <button
                        type="button"
                        className="btn-primary"
                        style={{ padding: '6px 10px' }}
                        onClick={() => commitRename(clip.id)}
                        aria-label="Salvar novo título"
                      >
                        <Check size={14} />
                      </button>
                      <button
                        type="button"
                        className="btn-secondary"
                        style={{ padding: '6px 10px' }}
                        onClick={() => setRenamingId(null)}
                        aria-label="Cancelar renomeação"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                      <h3 className="clip-moment-title">{clip.title}</h3>
                      <button
                        type="button"
                        className="btn-ghost"
                        style={{ padding: '4px 6px' }}
                        onClick={() => startRename(clip)}
                        title="Renomear corte"
                        aria-label={`Renomear ${clip.title}`}
                      >
                        <Edit3 size={13} />
                      </button>
                    </div>
                  )}

                  {clip.transcript_excerpt && (
                    <p className="clip-moment-excerpt">“{clip.transcript_excerpt}”</p>
                  )}
                </div>

                <div className="clip-moment-actions">
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ padding: '6px 10px', fontSize: 12 }}
                      onClick={() => setPlayingId(isPlaying ? null : clip.id)}
                    >
                      <Play size={13} />
                      <span>{isPlaying ? 'Fechar' : 'Reproduzir'}</span>
                    </button>
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ padding: '6px 10px', fontSize: 12 }}
                      onClick={() => onEditClip(clip)}
                    >
                      <Sliders size={13} />
                      <span>Editar</span>
                    </button>
                    <button
                      type="button"
                      className="btn-primary"
                      style={{ padding: '6px 10px', fontSize: 12 }}
                      onClick={() => onExportClip(clip)}
                    >
                      <Share2 size={13} />
                      <span>Exportar</span>
                    </button>
                  </div>

                  <div style={{ display: 'flex', gap: 4 }}>
                    <a
                      href={clipStudioApi.getDownloadUrl(clip.id)}
                      className="btn-ghost"
                      style={{ padding: '6px 8px' }}
                      title="Baixar MP4"
                      aria-label={`Baixar ${clip.title}`}
                    >
                      <Download size={14} />
                    </a>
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
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
