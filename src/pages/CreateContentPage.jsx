import React, { useState } from 'react';
import { Sparkles, Wand2 } from 'lucide-react';
import Orb3D from '../components/Orb3D';
import ResponseCard from '../components/ResponseCard';
import { generateStructuredContent } from '../data/aiSimulator';

const CONTEXT_OPTIONS = [
  'Copa do Mundo Feminina 2027',
  'Seleção brasileira',
  'Outra seleção',
  'Partida ilustrativa',
  'Futebol feminino em geral',
  'Tema livre',
];

const FORMAT_OPTIONS = [
  'Desafio',
  'Quiz',
  'Debate',
  'Pauta pré-jogo',
  'Pauta pós-jogo',
  'Enquete',
  'Conteúdo social',
];

const OBJECTIVE_OPTIONS = [
  'Entreter',
  'Informar',
  'Provocar debate',
  'Gerar interação',
  'Testar conhecimento',
];

const TONE_OPTIONS = [
  'Divertido',
  'Provocativo',
  'Informativo',
  'Competitivo',
  'Descontraído',
];

export default function CreateContentPage({
  onSaveToLibrary,
  savedTitles,
  onOpenSheet,
  onNotify,
  orbAnimated,
}) {
  const [context, setContext] = useState(CONTEXT_OPTIONS[0]);
  const [format, setFormat] = useState(FORMAT_OPTIONS[0]);
  const [objective, setObjective] = useState(OBJECTIVE_OPTIONS[0]);
  const [tone, setTone] = useState(TONE_OPTIONS[0]);
  const [instructions, setInstructions] = useState('');
  const [loading, setLoading] = useState(false);
  const [variant, setVariant] = useState(0);
  const [result, setResult] = useState(null);

  const runGeneration = (nextVariant = 0) => {
    setLoading(true);
    setTimeout(() => {
      const generated = generateStructuredContent({
        context,
        format,
        objective,
        tone,
        instructions,
        variant: nextVariant,
      });
      setResult(generated);
      setVariant(nextVariant);
      setLoading(false);
    }, 520);
  };

  return (
    <div className="page-wrapper">
      <header className="page-header">
        <div>
          <div className="page-eyebrow">
            <Sparkles size={13} />
            <span>Estúdio de Criação</span>
          </div>
          <h1 className="page-title">Vamos desenvolver uma ideia?</h1>
          <p className="page-subtitle">
            Configure o contexto e deixe o Matchday AI organizar sua criação.
          </p>
        </div>
      </header>

      <div className="create-grid">
        <form
          className="form-card"
          onSubmit={(e) => {
            e.preventDefault();
            runGeneration(0);
          }}
        >
          <div>
            <label className="form-group-label">Contexto</label>
            <div className="chip-grid">
              {CONTEXT_OPTIONS.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  className={`chip-option ${context === opt ? 'selected' : ''}`}
                  onClick={() => setContext(opt)}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="form-group-label">Formato</label>
            <div className="chip-grid">
              {FORMAT_OPTIONS.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  className={`chip-option ${format === opt ? 'selected' : ''}`}
                  onClick={() => setFormat(opt)}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="form-group-label">Objetivo</label>
            <div className="chip-grid">
              {OBJECTIVE_OPTIONS.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  className={`chip-option ${objective === opt ? 'selected' : ''}`}
                  onClick={() => setObjective(opt)}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="form-group-label">Tom</label>
            <div className="chip-grid">
              {TONE_OPTIONS.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  className={`chip-option ${tone === opt ? 'selected' : ''}`}
                  onClick={() => setTone(opt)}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="form-group-label" htmlFor="producer-instructions">
              Instruções adicionais (opcional)
            </label>
            <textarea
              id="producer-instructions"
              className="textarea-field"
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="Descreva sua ideia, o momento da transmissão ou algum detalhe que o Matchday AI deve destacar..."
            />
          </div>

          <button type="submit" className="btn-primary" disabled={loading}>
            <Wand2 size={16} />
            <span>{loading ? 'Preparando conteúdo...' : 'Preparar conteúdo'}</span>
          </button>
        </form>

        <div>
          {loading ? (
            <div className="result-panel-empty">
              <Orb3D size="md" animated thinking />
              <h3>Estruturando sua ideia...</h3>
              <p>Combinando {format.toLowerCase()} com tom {tone.toLowerCase()} para {context}.</p>
            </div>
          ) : result ? (
            <ResponseCard
              data={result}
              isSaved={savedTitles.has(result.title)}
              onSave={() => onSaveToLibrary(result)}
              onRegenerate={() => runGeneration(variant + 1)}
              onOpenSheet={() => onOpenSheet(result)}
              onCopySuccess={onNotify}
            />
          ) : (
            <div className="result-panel-empty">
              <Orb3D size="md" animated={orbAnimated} interactive />
              <h3>Sua criação aparecerá aqui</h3>
              <p>
                Escolha os parâmetros ao lado e clique em <strong>Preparar conteúdo</strong> para gerar uma estrutura pronta para estúdio ou redes.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
