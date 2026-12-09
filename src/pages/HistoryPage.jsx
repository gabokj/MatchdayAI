import React, { useState, useMemo } from 'react';
import { History, Plus, Search, Trash2, ArrowRight, MessageSquare } from 'lucide-react';

export default function HistoryPage({
  conversations,
  onOpenConversation,
  onNewConversation,
  onRequestDelete,
}) {
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.preview.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q)
    );
  }, [conversations, search]);

  return (
    <div className="page-wrapper">
      <header className="page-header">
        <div>
          <div className="page-eyebrow">
            <History size={13} />
            <span>Conversas Anteriores</span>
          </div>
          <h1 className="page-title">Histórico</h1>
          <p className="page-subtitle">
            Retome criações recentes ou inicie uma nova linha de ideias com o Matchday AI.
          </p>
        </div>

        <button type="button" className="btn-primary" onClick={onNewConversation}>
          <Plus size={16} />
          <span>Nova conversa</span>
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
            placeholder="Filtrar conversas anteriores..."
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">
            <MessageSquare size={22} />
          </div>
          <h3>Nenhuma conversa encontrada</h3>
          <p>Comece uma nova conversa na tela inicial para ver suas threads organizadas aqui.</p>
          <button type="button" className="btn-primary" onClick={onNewConversation}>
            <Plus size={15} />
            <span>Nova conversa</span>
          </button>
        </div>
      ) : (
        <div className="history-list">
          {filtered.map((conv) => (
            <div
              key={conv.id}
              className="history-row"
              onClick={() => onOpenConversation(conv.id)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onOpenConversation(conv.id);
                }
              }}
            >
              <div className="history-row-main">
                <div className="history-row-title">{conv.title}</div>
                <div className="history-row-preview">{conv.preview}</div>
              </div>

              <div className="history-row-meta">
                <span className="badge badge-purple">{conv.category}</span>
                <span style={{ fontSize: 12, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                  {conv.date}
                </span>
                <button
                  type="button"
                  className="btn-ghost"
                  style={{ padding: '6px 8px', color: 'var(--text-muted)' }}
                  onClick={(e) => {
                    e.stopPropagation();
                    onRequestDelete({ type: 'history', id: conv.id, title: conv.title });
                  }}
                  aria-label={`Excluir conversa ${conv.title}`}
                  title="Excluir conversa"
                >
                  <Trash2 size={14} />
                </button>
                <ArrowRight size={15} color="var(--purple-500)" />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
