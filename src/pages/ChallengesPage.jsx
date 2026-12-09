import React, { useState } from 'react';
import {
  Flame,
  Sparkles,
  Trophy,
  Zap,
  Clock,
  X,
  Copy,
  Bookmark,
  FileText,
  Wand2,
} from 'lucide-react';
import { CHALLENGE_FORMATS, READY_PRODUCTION_SHEETS } from '../data/mockData';
import { generateChallengeResult } from '../data/aiSimulator';
import ResponseCard from '../components/ResponseCard';

const ICON_MAP = { Flame, Sparkles, Trophy, Zap };

export default function ChallengesPage({
  onSaveToLibrary,
  savedTitles,
  onOpenSheet,
  onNotify,
}) {
  const [selectedFormat, setSelectedFormat] = useState(null);
  const [fieldValues, setFieldValues] = useState({});
  const [generated, setGenerated] = useState(null);

  const openCreator = (fmt) => {
    setSelectedFormat(fmt);
    setFieldValues({});
    setGenerated(null);
  };

  const handleGenerate = (e) => {
    e.preventDefault();
    if (!selectedFormat) return;
    setGenerated(generateChallengeResult(selectedFormat, fieldValues));
  };

  const convertSheetToCardData = (sheet) => ({
    kicker: sheet.code,
    title: sheet.title,
    category: 'Desafio',
    tone: 'Divertido',
    duration: sheet.duration,
    provocation: sheet.provocation,
    sections: [{ heading: 'Regras e dinâmica', items: sheet.rules }],
    tip: sheet.productionNote,
  });

  const handleCopySheet = (sheet) => {
    const text = `${sheet.title}\n${sheet.provocation}\n\nRegras:\n${sheet.rules
      .map((r) => `- ${r}`)
      .join('\n')}\n\nProdução: ${sheet.productionNote}`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    onNotify('Ficha de desafio copiada.');
  };

  return (
    <div className="page-wrapper">
      <header className="page-header">
        <div>
          <div className="page-eyebrow">
            <Flame size={13} />
            <span>Entretenimento de Bancada</span>
          </div>
          <h1 className="page-title">Desafios e brincadeiras</h1>
          <p className="page-subtitle">
            Ideias para transformar o futebol em entretenimento.
          </p>
        </div>
      </header>

      <div className="challenges-grid">
        {CHALLENGE_FORMATS.map((fmt) => {
          const Icon = ICON_MAP[fmt.icon] || Flame;
          return (
            <div key={fmt.id} className="challenge-format-card">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span className="challenge-icon-box">
                  <Icon size={20} strokeWidth={1.9} />
                </span>
                <span className="badge">
                  <Clock size={11} />
                  {fmt.duration}
                </span>
              </div>
              <h3>{fmt.name}</h3>
              <p>{fmt.description}</p>
              <button
                type="button"
                className="btn-secondary"
                style={{ width: '100%' }}
                onClick={() => openCreator(fmt)}
              >
                <Wand2 size={14} color="var(--purple-500)" />
                <span>Criar desafio</span>
              </button>
            </div>
          );
        })}
      </div>

      <h2 className="section-heading">
        <FileText size={18} color="var(--purple-500)" />
        <span>Fichas de produção prontas</span>
      </h2>

      <div className="sheets-grid">
        {READY_PRODUCTION_SHEETS.map((sheet) => {
          const dataObj = convertSheetToCardData(sheet);
          const isSaved = savedTitles.has(sheet.title);
          return (
            <article key={sheet.id} className="production-sheet-card">
              <div className="sheet-top-bar">
                <span className="sheet-code">{sheet.code}</span>
                <span className="badge">
                  <Clock size={11} /> {sheet.duration}
                </span>
              </div>
              <div className="sheet-body">
                <h4>{sheet.title}</h4>
                <div className="response-callout">
                  <div className="response-callout-label">Provocação</div>
                  <p className="response-callout-text" style={{ fontSize: 13.5 }}>
                    {sheet.provocation}
                  </p>
                </div>
                <ul className="response-list">
                  {sheet.rules.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
                <div className="response-tip">{sheet.productionNote}</div>
              </div>
              <div className="sheet-footer">
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    className="btn-ghost"
                    onClick={() => handleCopySheet(sheet)}
                  >
                    <Copy size={13} />
                    <span>Copiar</span>
                  </button>
                  <button
                    type="button"
                    className="btn-ghost"
                    onClick={() => onSaveToLibrary(dataObj)}
                    style={isSaved ? { color: 'var(--success)' } : undefined}
                  >
                    <Bookmark size={13} fill={isSaved ? 'currentColor' : 'none'} />
                    <span>{isSaved ? 'Salvo' : 'Salvar'}</span>
                  </button>
                </div>
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ padding: '6px 12px', fontSize: 12.5 }}
                  onClick={() => onOpenSheet(dataObj)}
                >
                  Abrir ficha
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Challenge Creator Modal */}
      {selectedFormat && (
        <div className="modal-overlay" onClick={() => setSelectedFormat(null)}>
          <div
            className="modal-card modal-lg"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label={`Criar desafio ${selectedFormat.name}`}
          >
            <div className="modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span className="badge badge-purple">{selectedFormat.duration}</span>
                <h2 className="modal-title">Criar desafio: {selectedFormat.name}</h2>
              </div>
              <button
                type="button"
                className="modal-close"
                onClick={() => setSelectedFormat(null)}
                aria-label="Fechar"
              >
                <X size={18} />
              </button>
            </div>

            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              <form onSubmit={handleGenerate} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {selectedFormat.fields.map((field) => (
                  <div key={field.key}>
                    <label className="form-group-label" htmlFor={`chal-${field.key}`}>
                      {field.label}
                    </label>
                    <input
                      id={`chal-${field.key}`}
                      type="text"
                      className="input-field"
                      placeholder={field.placeholder}
                      value={fieldValues[field.key] || ''}
                      onChange={(e) =>
                        setFieldValues((prev) => ({ ...prev, [field.key]: e.target.value }))
                      }
                    />
                  </div>
                ))}

                <div>
                  <button type="submit" className="btn-primary">
                    <Sparkles size={15} />
                    <span>Gerar ficha do desafio</span>
                  </button>
                </div>
              </form>

              {generated && (
                <ResponseCard
                  data={generated}
                  isSaved={savedTitles.has(generated.title)}
                  onSave={() => onSaveToLibrary(generated)}
                  onRegenerate={() =>
                    setGenerated(
                      generateChallengeResult(selectedFormat, {
                        ...fieldValues,
                        ritmo: 'Versão turbinada com rodada relâmpago final',
                      })
                    )
                  }
                  onOpenSheet={() => {
                    onOpenSheet(generated);
                    setSelectedFormat(null);
                  }}
                  onCopySuccess={onNotify}
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
