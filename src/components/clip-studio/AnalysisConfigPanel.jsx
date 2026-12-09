import React, { useState } from 'react';
import { Sliders, Plus, X, Play } from 'lucide-react';

export const EVENT_CATEGORIES = [
  'Gols',
  'Pênaltis',
  'Defesas',
  'Cartões',
  'Expulsões',
  'Polêmicas',
  'Comemorações',
  'Momentos engraçados',
  'Debates',
  'Frases marcantes',
];

export const SUGGESTED_CUSTOM_EXPRESSIONS = [
  'É inacreditável!',
  'Que golaço!',
  'Não acredito!',
  'Foi pênalti!',
  'Que defesa!',
];

const DURATION_PRESETS = [
  { id: '15', label: '15 segundos', value: 15, before: 5, after: 10 },
  { id: '30', label: '30 segundos', value: 30, before: 10, after: 20 },
  { id: '45', label: '45 segundos', value: 45, before: 15, after: 30 },
  { id: '60', label: '60 segundos', value: 60, before: 20, after: 40 },
  { id: 'custom', label: 'Personalizado', value: null, before: 10, after: 15 },
];

export default function AnalysisConfigPanel({
  config,
  onChangeConfig,
  onStartProcessing,
  canStart,
  isRunning,
  capabilities,
}) {
  const [kwInput, setKwInput] = useState('');

  const toggleCategory = (cat) => {
    const exists = config.categories.includes(cat);
    const next = exists
      ? config.categories.filter((c) => c !== cat)
      : [...config.categories, cat];
    onChangeConfig({ ...config, categories: next });
  };

  const addKeyword = (rawKw) => {
    const clean = rawKw.trim();
    if (!clean) return;
    if (config.customKeywords.some((k) => k.toLowerCase() === clean.toLowerCase())) {
      setKwInput('');
      return;
    }
    onChangeConfig({
      ...config,
      customKeywords: [...config.customKeywords, clean],
    });
    setKwInput('');
  };

  const removeKeyword = (kw) => {
    onChangeConfig({
      ...config,
      customKeywords: config.customKeywords.filter((k) => k !== kw),
    });
  };

  const selectDurationPreset = (preset) => {
    onChangeConfig({
      ...config,
      durationPreset: preset.id,
      clipDuration: preset.value,
      marginBefore: preset.before,
      marginAfter: preset.after,
    });
  };

  return (
    <section className="clip-panel-card" aria-label="2. Configuração dos cortes">
      <div className="clip-panel-header">
        <h2 className="clip-panel-title">
          <Sliders size={18} color="var(--purple-600)" />
          <span>2. Configuração da análise</span>
        </h2>
        <span className="badge badge-purple">faster-whisper · pt-BR</span>
      </div>

      <div>
        <label className="form-group-label">Acontecimentos para identificar</label>
        <div className="chip-grid">
          {EVENT_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`chip-option ${config.categories.includes(cat) ? 'selected' : ''}`}
              onClick={() => toggleCategory(cat)}
              disabled={isRunning}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="form-group-label" htmlFor="clip-custom-kw">
          Palavras-chave e expressões personalizadas
        </label>
        <div className="clip-custom-kw-row">
          <input
            id="clip-custom-kw"
            type="text"
            className="input-field"
            value={kwInput}
            onChange={(e) => setKwInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addKeyword(kwInput);
              }
            }}
            placeholder='Ex: "É inacreditável!", "Que golaço!", "Foi pênalti!"'
            disabled={isRunning}
          />
          <button
            type="button"
            className="btn-secondary"
            onClick={() => addKeyword(kwInput)}
            disabled={!kwInput.trim() || isRunning}
          >
            <Plus size={15} />
            <span>Adicionar</span>
          </button>
        </div>

        <div className="chip-grid" style={{ marginTop: 10 }}>
          {SUGGESTED_CUSTOM_EXPRESSIONS.filter(
            (s) => !config.customKeywords.some((k) => k.toLowerCase() === s.toLowerCase())
          ).map((expr) => (
            <button
              key={expr}
              type="button"
              className="chip-option"
              style={{ fontSize: 12, borderStyle: 'dashed' }}
              onClick={() => addKeyword(expr)}
              disabled={isRunning}
            >
              + {expr}
            </button>
          ))}
        </div>

        {config.customKeywords.length > 0 && (
          <div className="chip-grid" style={{ marginTop: 10 }}>
            {config.customKeywords.map((kw) => (
              <span
                key={kw}
                className="chip-option selected"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
              >
                <span>{kw}</span>
                <button
                  type="button"
                  onClick={() => !isRunning && removeKeyword(kw)}
                  aria-label={`Remover ${kw}`}
                  style={{ display: 'inline-flex', color: 'inherit' }}
                >
                  <X size={13} />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      <div>
        <label className="form-group-label">Duração dos cortes</label>
        <div className="chip-grid">
          {DURATION_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className={`chip-option ${config.durationPreset === preset.id ? 'selected' : ''}`}
              onClick={() => selectDurationPreset(preset)}
              disabled={isRunning}
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className="clip-inline-row" style={{ marginTop: 12 }}>
          <div>
            <label className="form-group-label" htmlFor="margin-before-input">
              Margem anterior (seg)
            </label>
            <input
              id="margin-before-input"
              type="number"
              min={0}
              max={120}
              className="input-field"
              value={config.marginBefore}
              onChange={(e) =>
                onChangeConfig({
                  ...config,
                  marginBefore: Math.max(0, Number(e.target.value) || 0),
                })
              }
              disabled={isRunning}
            />
          </div>
          <div>
            <label className="form-group-label" htmlFor="margin-after-input">
              Margem posterior (seg)
            </label>
            <input
              id="margin-after-input"
              type="number"
              min={1}
              max={120}
              className="input-field"
              value={config.marginAfter}
              onChange={(e) =>
                onChangeConfig({
                  ...config,
                  marginAfter: Math.max(1, Number(e.target.value) || 1),
                })
              }
              disabled={isRunning}
            />
          </div>
        </div>
      </div>

      <div className="clip-inline-row">
        <div>
          <label className="form-group-label" htmlFor="whisper-model-select">
            Modelo faster-whisper
          </label>
          <select
            id="whisper-model-select"
            className="select-field"
            value={config.modelSize}
            onChange={(e) => onChangeConfig({ ...config, modelSize: e.target.value })}
            disabled={isRunning}
          >
            <option value="tiny">Tiny (mais rápido)</option>
            <option value="base">Base (equilibrado)</option>
            <option value="small">Small (alta precisão pt-BR)</option>
            <option value="medium">Medium (máxima precisão)</option>
          </select>
        </div>

        <div>
          <label className="form-group-label" htmlFor="compute-device-select">
            Processamento
          </label>
          <select
            id="compute-device-select"
            className="select-field"
            value={config.device}
            onChange={(e) => onChangeConfig({ ...config, device: e.target.value })}
            disabled={isRunning}
          >
            <option value="auto">
              Automático ({capabilities?.cuda_available ? 'GPU CUDA' : 'CPU'})
            </option>
            <option value="cpu">CPU (int8)</option>
            {capabilities?.cuda_available && <option value="cuda">GPU CUDA (float16)</option>}
          </select>
        </div>
      </div>

      <button
        type="button"
        className="btn-primary"
        disabled={!canStart || isRunning}
        onClick={onStartProcessing}
      >
        <Play size={16} />
        <span>{isRunning ? 'Processando vídeo localmente...' : 'Iniciar análise e cortes'}</span>
      </button>
    </section>
  );
}
