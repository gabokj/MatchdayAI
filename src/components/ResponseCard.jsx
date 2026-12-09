import React, { useState } from 'react';
import {
  Copy,
  Check,
  Bookmark,
  RefreshCw,
  FileText,
  Sparkles,
  Clock,
} from 'lucide-react';
import { formatResponseAsText } from '../data/aiSimulator';

export default function ResponseCard({
  data,
  isSaved = false,
  onSave,
  onRegenerate,
  onOpenSheet,
  onCopySuccess,
  showDisclaimer = true,
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    const text = formatResponseAsText(data);
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopied(true);
    if (onCopySuccess) onCopySuccess('Conteúdo copiado para a área de transferência.');
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div>
      <div className="response-card">
        <div className="response-card-header">
          <div>
            {data.kicker && <div className="response-card-kicker">{data.kicker}</div>}
            <h3 className="response-card-title">{data.title}</h3>
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {data.category && <span className="badge badge-purple">{data.category}</span>}
            {data.duration && (
              <span className="badge">
                <Clock size={11} />
                {data.duration}
              </span>
            )}
          </div>
        </div>

        <div className="response-card-body">
          {data.provocation && (
            <div className="response-callout">
              <div className="response-callout-label">Provocação / Gancho</div>
              <p className="response-callout-text">{data.provocation}</p>
            </div>
          )}

          {(data.sections || []).map((section, idx) => (
            <div key={idx}>
              <div className="response-section-title">{section.heading}</div>
              <ul className="response-list">
                {section.items.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
          ))}

          {data.tip && <div className="response-tip">{data.tip}</div>}
        </div>

        <div className="response-actions">
          <button type="button" className="response-action-btn" onClick={handleCopy}>
            {copied ? <Check size={13} color="var(--success)" /> : <Copy size={13} />}
            <span>{copied ? 'Copiado' : 'Copiar'}</span>
          </button>

          {onSave && (
            <button
              type="button"
              className={`response-action-btn ${isSaved ? 'saved' : ''}`}
              onClick={onSave}
            >
              <Bookmark size={13} fill={isSaved ? 'currentColor' : 'none'} />
              <span>{isSaved ? 'Salvo na biblioteca' : 'Salvar na biblioteca'}</span>
            </button>
          )}

          {onRegenerate && (
            <button type="button" className="response-action-btn" onClick={onRegenerate}>
              <RefreshCw size={13} />
              <span>Criar outra versão</span>
            </button>
          )}

          {onOpenSheet && (
            <button type="button" className="response-action-btn" onClick={onOpenSheet}>
              <FileText size={13} />
              <span>Transformar em ficha de produção</span>
            </button>
          )}
        </div>
      </div>

      {showDisclaimer && (
        <div className="demo-disclaimer">
          <Sparkles size={12} color="var(--purple-400)" />
          <span>Resposta demonstrativa — IA simulada nesta versão.</span>
        </div>
      )}
    </div>
  );
}
