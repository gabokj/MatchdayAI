import React, { useState, useMemo } from 'react';
import {
  X,
  Search,
  Copy,
  Check,
  Bookmark,
  FileText,
  Sparkles,
  RotateCcw,
  Trash2,
  MessageSquare,
  Flame,
  ArrowRight,
} from 'lucide-react';
import { WRITING_STYLES } from '../data/mockData';
import { formatResponseAsText } from '../data/aiSimulator';

/* ===== GLOBAL SEARCH MODAL ===== */
export function SearchModal({
  open,
  onClose,
  history,
  library,
  topics,
  onOpenConversation,
  onNavigate,
}) {
  const [query, setQuery] = useState('');

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = [];

    history.forEach((h) => {
      if (!q || h.title.toLowerCase().includes(q) || h.preview.toLowerCase().includes(q)) {
        list.push({
          type: 'Histórico',
          title: h.title,
          subtitle: h.preview,
          action: () => {
            onOpenConversation(h.id);
            onClose();
          },
        });
      }
    });

    library.forEach((item) => {
      if (!q || item.title.toLowerCase().includes(q) || item.category.toLowerCase().includes(q)) {
        list.push({
          type: 'Biblioteca',
          title: item.title,
          subtitle: `${item.category} · ${item.date}`,
          action: () => {
            onNavigate('library');
            onClose();
          },
        });
      }
    });

    topics.forEach((t) => {
      if (!q || t.title.toLowerCase().includes(q) || t.category.toLowerCase().includes(q)) {
        list.push({
          type: 'Pauta',
          title: t.title,
          subtitle: t.category,
          action: () => {
            onNavigate('topics');
            onClose();
          },
        });
      }
    });

    return list.slice(0, 8);
  }, [query, history, library, topics, onOpenConversation, onNavigate, onClose]);

  if (!open) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Busca rápida">
        <div className="modal-header" style={{ padding: '14px 18px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1 }}>
            <Search size={17} color="var(--purple-500)" />
            <input
              autoFocus
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar conversas, pautas, desafios ou itens da biblioteca..."
              style={{
                border: 'none',
                outline: 'none',
                width: '100%',
                fontSize: 14.5,
                background: 'transparent',
              }}
            />
          </div>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Fechar busca">
            <X size={17} />
          </button>
        </div>
        <div className="modal-body" style={{ padding: '12px 14px' }}>
          {results.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '28px 12px', color: 'var(--text-secondary)' }}>
              Nenhum resultado encontrado para “{query}”.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {results.map((r, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={r.action}
                  style={{
                    width: '100%',
                    textAlign: 'left',
                    padding: '10px 12px',
                    borderRadius: 'var(--radius-md)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--bg-secondary)')}
                  onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span className="badge badge-purple">{r.type}</span>
                      <span style={{ fontWeight: 600, fontSize: 13.5, color: 'var(--text-primary)' }}>
                        {r.title}
                      </span>
                    </div>
                    <div
                      style={{
                        fontSize: 12,
                        color: 'var(--text-secondary)',
                        marginTop: 3,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {r.subtitle}
                    </div>
                  </div>
                  <ArrowRight size={14} color="var(--text-muted)" />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ===== PRODUCTION SHEET MODAL ===== */
export function ProductionSheetModal({ sheet, onClose, onSaveToLibrary, onNotify }) {
  const [copied, setCopied] = useState(false);

  if (!sheet) return null;

  const handleCopy = () => {
    const text = `FICHA DE PRODUÇÃO — MATCHDAY AI\n${formatResponseAsText(sheet)}`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopied(true);
    if (onNotify) onNotify('Ficha de produção copiada.');
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card modal-lg" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Ficha de produção">
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span className="badge badge-purple">
              <FileText size={12} /> Ficha de Produção
            </span>
            <h2 className="modal-title">{sheet.title}</h2>
          </div>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Fechar">
            <X size={18} />
          </button>
        </div>

        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
              gap: 10,
            }}
          >
            <div style={{ padding: 12, background: 'var(--bg-secondary)', borderRadius: 10, border: '1px solid var(--border-color)' }}>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>Formato</div>
              <div style={{ fontWeight: 600, marginTop: 2 }}>{sheet.category || 'Entretenimento'}</div>
            </div>
            <div style={{ padding: 12, background: 'var(--bg-secondary)', borderRadius: 10, border: '1px solid var(--border-color)' }}>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>Tempo em tela</div>
              <div style={{ fontWeight: 600, marginTop: 2 }}>{sheet.duration || '3 minutos'}</div>
            </div>
            <div style={{ padding: 12, background: 'var(--bg-secondary)', borderRadius: 10, border: '1px solid var(--border-color)' }}>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>Tom editorial</div>
              <div style={{ fontWeight: 600, marginTop: 2 }}>{sheet.tone || 'Criativo'}</div>
            </div>
          </div>

          {sheet.provocation && (
            <div className="response-callout">
              <div className="response-callout-label">Texto de abertura para o apresentador</div>
              <p className="response-callout-text">{sheet.provocation}</p>
            </div>
          )}

          {(sheet.sections || []).map((sec, idx) => (
            <div key={idx}>
              <div className="response-section-title">{sec.heading}</div>
              <ul className="response-list">
                {sec.items.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
          ))}

          <div className="response-tip">
            <strong>GC / Tarja sugerida:</strong> {sheet.title} · Copa Feminina 2027
            {sheet.tip ? ` — ${sheet.tip}` : ''}
          </div>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn-secondary" onClick={handleCopy}>
            {copied ? <Check size={14} color="var(--success)" /> : <Copy size={14} />}
            <span>{copied ? 'Copiado' : 'Copiar ficha'}</span>
          </button>
          {onSaveToLibrary && (
            <button
              type="button"
              className="btn-primary"
              onClick={() => {
                onSaveToLibrary(sheet);
                onClose();
              }}
            >
              <Bookmark size={14} />
              <span>Salvar na biblioteca</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/* ===== HELP MODAL ===== */
export function HelpModal({ open, onClose }) {
  if (!open) return null;
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card modal-sm" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Ajuda do Matchday AI">
        <div className="modal-header">
          <h2 className="modal-title">Sobre o Matchday AI</h2>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Fechar">
            <X size={18} />
          </button>
        </div>
        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
            O <strong>Matchday AI</strong> é o laboratório criativo de inteligência artificial pensado para a{' '}
            <strong>Copa do Mundo Feminina 2027, no Brasil</strong>. Transforme ideias em desafios de bancada,
            pautas de debate, quizzes e conteúdos para torcedores em segundos.
          </p>
          <div style={{ background: 'var(--bg-secondary)', padding: 14, borderRadius: 12, border: '1px solid var(--border-color)' }}>
            <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 8, color: 'var(--text-primary)' }}>
              Atalhos úteis
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 6 }}>
              <span style={{ color: 'var(--text-secondary)' }}>Busca rápida</span>
              <span className="topbar-search-kbd">Ctrl + K</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5 }}>
              <span style={{ color: 'var(--text-secondary)' }}>Enviar mensagem no chat</span>
              <span className="topbar-search-kbd">Enter</span>
            </div>
          </div>
          <div className="demo-disclaimer" style={{ marginTop: 0 }}>
            <Sparkles size={13} color="var(--purple-500)" />
            <span>Versão demonstrativa — respostas locais sem conexão externa.</span>
          </div>
        </div>
        <div className="modal-footer">
          <button type="button" className="btn-primary" onClick={onClose}>
            Entendi
          </button>
        </div>
      </div>
    </div>
  );
}

/* ===== VISUAL SETTINGS MODAL ===== */
export function VisualSettingsModal({
  open,
  onClose,
  prefs,
  onUpdatePrefs,
  onResetDemo,
}) {
  if (!open) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card modal-sm" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Configurações visuais">
        <div className="modal-header">
          <h2 className="modal-title">Configurações visuais</h2>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Fechar">
            <X size={18} />
          </button>
        </div>

        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <div>
              <div style={{ fontWeight: 600, fontSize: 13.5 }}>Animação do mascote</div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Flutuação e brilho suave na Home</div>
            </div>
            <button
              type="button"
              className={`pill ${prefs.orbAnimated ? 'active' : ''}`}
              onClick={() => onUpdatePrefs({ orbAnimated: !prefs.orbAnimated })}
            >
              {prefs.orbAnimated ? 'Ativa' : 'Pausada'}
            </button>
          </div>

          <div>
            <label className="form-group-label">Densidade da interface</label>
            <div className="filter-pills">
              {[
                { id: 'comfortable', label: 'Confortável' },
                { id: 'compact', label: 'Compacta' },
              ].map((d) => (
                <button
                  key={d.id}
                  type="button"
                  className={`pill ${prefs.density === d.id ? 'active' : ''}`}
                  onClick={() => onUpdatePrefs({ density: d.id })}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="form-group-label" htmlFor="default-style-select">
              Estilo de escrita padrão
            </label>
            <select
              id="default-style-select"
              className="select-field"
              value={prefs.defaultStyle}
              onChange={(e) => onUpdatePrefs({ defaultStyle: e.target.value })}
            >
              {WRITING_STYLES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: 14 }}>
            <button
              type="button"
              className="btn-secondary"
              style={{ width: '100%' }}
              onClick={() => {
                onResetDemo();
                onClose();
              }}
            >
              <RotateCcw size={14} />
              <span>Restaurar dados demonstrativos</span>
            </button>
          </div>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn-primary" onClick={onClose}>
            Concluir
          </button>
        </div>
      </div>
    </div>
  );
}

/* ===== PROFILE MODAL ===== */
export function ProfileModal({ open, onClose, libraryCount, historyCount }) {
  if (!open) return null;
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card modal-sm" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Perfil ilustrativo">
        <div className="modal-header">
          <h2 className="modal-title">Espaço do Produtor</h2>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Fechar">
            <X size={18} />
          </button>
        </div>
        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: '50%',
                background: 'var(--gradient-brand)',
                color: '#fff',
                fontFamily: 'var(--font-display)',
                fontWeight: 700,
                fontSize: 16,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              PR
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 15 }}>Produtor Criativo</div>
              <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                Mesa Editorial · Copa Feminina 2027
              </div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div style={{ padding: 12, background: 'var(--bg-secondary)', borderRadius: 12, border: '1px solid var(--border-color)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--purple-600)', fontSize: 12, fontWeight: 600 }}>
                <Bookmark size={13} /> Biblioteca
              </div>
              <div style={{ fontSize: 22, fontWeight: 700, fontFamily: 'var(--font-display)', marginTop: 4 }}>
                {libraryCount}
              </div>
            </div>
            <div style={{ padding: 12, background: 'var(--bg-secondary)', borderRadius: 12, border: '1px solid var(--border-color)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--pink-500)', fontSize: 12, fontWeight: 600 }}>
                <MessageSquare size={13} /> Conversas
              </div>
              <div style={{ fontSize: 22, fontWeight: 700, fontFamily: 'var(--font-display)', marginTop: 4 }}>
                {historyCount}
              </div>
            </div>
          </div>

          <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            Perfil ilustrativo local — nenhuma conta ou autenticação é necessária nesta versão.
          </p>
        </div>
        <div className="modal-footer">
          <button type="button" className="btn-secondary" onClick={onClose}>
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}

/* ===== CONFIRM DELETE MODAL ===== */
export function ConfirmDeleteModal({ target, onCancel, onConfirm }) {
  if (!target) return null;
  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div className="modal-card modal-sm" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Confirmar exclusão">
        <div className="modal-header">
          <h2 className="modal-title">Excluir item?</h2>
          <button type="button" className="modal-close" onClick={onCancel} aria-label="Cancelar">
            <X size={18} />
          </button>
        </div>
        <div className="modal-body">
          <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.55 }}>
            Tem certeza que deseja remover <strong>“{target.title}”</strong>? Esta ação remove o item do armazenamento local.
          </p>
        </div>
        <div className="modal-footer">
          <button type="button" className="btn-secondary" onClick={onCancel}>
            Cancelar
          </button>
          <button type="button" className="btn-danger" onClick={onConfirm}>
            <Trash2 size={14} />
            <span>Excluir</span>
          </button>
        </div>
      </div>
    </div>
  );
}
