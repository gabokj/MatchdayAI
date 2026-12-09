import React, { useState, useMemo } from 'react';
import {
  Bookmark,
  Search,
  Star,
  Copy,
  Trash2,
  X,
  FileText,
  Sparkles,
} from 'lucide-react';
import { formatResponseAsText } from '../data/aiSimulator';

const LIB_CATEGORIES = ['Todos', 'Desafio', 'Debate', 'Quiz', 'Conteúdo social', 'Pauta criativa'];

export default function LibraryPage({
  items,
  onToggleFavorite,
  onRequestDelete,
  onOpenSheet,
  onNavigateCreate,
  onNotify,
}) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('Todos');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (onlyFavorites && !item.favorite) return false;
      if (category !== 'Todos' && item.category !== category) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        (item.provocation || '').toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [items, search, category, onlyFavorites]);

  const handleCopy = (item) => {
    const text = formatResponseAsText(item);
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    onNotify('Item da biblioteca copiado.');
  };

  return (
    <div className="page-wrapper">
      <header className="page-header">
        <div>
          <div className="page-eyebrow">
            <Bookmark size={13} />
            <span>Acervo Pessoal</span>
          </div>
          <h1 className="page-title">Biblioteca de ideias</h1>
          <p className="page-subtitle">
            Suas criações organizadas em um só lugar.
          </p>
        </div>

        <button type="button" className="btn-primary" onClick={onNavigateCreate}>
          <Sparkles size={15} />
          <span>Criar nova ideia</span>
        </button>
      </header>

      <div className="toolbar-row">
        <div className="search-input-wrap">
          <Search size={16} />
          <input
            type="text"
            className="input-field"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por título, tema ou categoria..."
          />
        </div>

        <button
          type="button"
          className={`pill ${onlyFavorites ? 'active' : ''}`}
          onClick={() => setOnlyFavorites((v) => !v)}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
        >
          <Star size={14} fill={onlyFavorites ? 'currentColor' : 'none'} />
          <span>Favoritos</span>
        </button>
      </div>

      <div className="filter-pills">
        {LIB_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            className={`pill ${category === cat ? 'active' : ''}`}
            onClick={() => setCategory(cat)}
          >
            {cat}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state" style={{ marginTop: 24 }}>
          <div className="empty-state-icon">
            <Bookmark size={22} />
          </div>
          <h3>Nenhum conteúdo encontrado</h3>
          <p>
            Ajuste os filtros ou salve novas ideias geradas no assistente para montar sua biblioteca da Copa 2027.
          </p>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              setSearch('');
              setCategory('Todos');
              setOnlyFavorites(false);
            }}
          >
            Limpar filtros
          </button>
        </div>
      ) : (
        <div className="library-grid">
          {filtered.map((item) => (
            <article key={item.id} className="library-card">
              <div className="library-card-top">
                <span className="badge badge-purple">{item.category}</span>
                <button
                  type="button"
                  className={`fav-btn ${item.favorite ? 'active' : ''}`}
                  onClick={() => onToggleFavorite(item.id)}
                  aria-label={item.favorite ? 'Remover dos favoritos' : 'Favoritar'}
                >
                  <Star size={16} fill={item.favorite ? 'currentColor' : 'none'} />
                </button>
              </div>

              <h3 className="library-card-title" onClick={() => setSelectedItem(item)}>
                {item.title}
              </h3>

              <p className="library-card-preview">{item.provocation || item.tip}</p>

              <div className="library-card-footer">
                <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{item.date}</span>
                <div style={{ display: 'flex', gap: 4 }}>
                  <button
                    type="button"
                    className="btn-ghost"
                    style={{ padding: '5px 8px' }}
                    onClick={() => handleCopy(item)}
                    title="Copiar"
                  >
                    <Copy size={14} />
                  </button>
                  <button
                    type="button"
                    className="btn-ghost"
                    style={{ padding: '5px 8px', color: 'var(--danger)' }}
                    onClick={() => onRequestDelete({ type: 'library', id: item.id, title: item.title })}
                    title="Excluir"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Detail Modal */}
      {selectedItem && (
        <div className="modal-overlay" onClick={() => setSelectedItem(null)}>
          <div
            className="modal-card modal-lg"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label={selectedItem.title}
          >
            <div className="modal-header">
              <div>
                <div style={{ display: 'flex', gap: 6, marginBottom: 6 }}>
                  <span className="badge badge-purple">{selectedItem.category}</span>
                  {selectedItem.duration && <span className="badge">{selectedItem.duration}</span>}
                </div>
                <h2 className="modal-title">{selectedItem.title}</h2>
              </div>
              <button
                type="button"
                className="modal-close"
                onClick={() => setSelectedItem(null)}
                aria-label="Fechar"
              >
                <X size={18} />
              </button>
            </div>

            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {selectedItem.provocation && (
                <div className="response-callout">
                  <div className="response-callout-label">Destaque</div>
                  <p className="response-callout-text">{selectedItem.provocation}</p>
                </div>
              )}

              {(selectedItem.sections || []).map((sec, idx) => (
                <div key={idx}>
                  <div className="response-section-title">{sec.heading}</div>
                  <ul className="response-list">
                    {sec.items.map((line, i) => (
                      <li key={i}>{line}</li>
                    ))}
                  </ul>
                </div>
              ))}

              {selectedItem.tip && <div className="response-tip">{selectedItem.tip}</div>}
            </div>

            <div className="modal-footer" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn-ghost"
                onClick={() => {
                  onOpenSheet(selectedItem);
                  setSelectedItem(null);
                }}
              >
                <FileText size={14} />
                <span>Ver ficha de produção</span>
              </button>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => handleCopy(selectedItem)}
                >
                  <Copy size={14} />
                  <span>Copiar</span>
                </button>
                <button
                  type="button"
                  className="btn-danger"
                  onClick={() => {
                    onRequestDelete({
                      type: 'library',
                      id: selectedItem.id,
                      title: selectedItem.title,
                    });
                    setSelectedItem(null);
                  }}
                >
                  <Trash2 size={14} />
                  <span>Excluir</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
