import React, { useRef, useEffect } from 'react';
import { Paperclip, Sparkles, ChevronDown, ArrowUp } from 'lucide-react';
import { WRITING_STYLES } from '../data/mockData';

export default function PromptComposer({
  value,
  onChange,
  writingStyle,
  onChangeWritingStyle,
  onSubmit,
  onAttachClick,
  placeholder = 'Peça ao Matchday AI para criar uma pauta, desafio ou ideia para a Copa...',
  disabled = false,
  compact = false,
  autoFocus = false,
}) {
  const textareaRef = useRef(null);

  useEffect(() => {
    if (autoFocus && textareaRef.current) {
      textareaRef.current.focus();
    }
  }, [autoFocus]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  }, [value]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (value.trim() && !disabled) {
        onSubmit();
      }
    }
  };

  return (
    <form
      className="composer-card"
      onSubmit={(e) => {
        e.preventDefault();
        if (value.trim() && !disabled) {
          onSubmit();
        }
      }}
    >
      <textarea
        ref={textareaRef}
        id="bolalab-prompt-input"
        name="prompt"
        className="composer-textarea"
        style={compact ? { minHeight: '40px' } : undefined}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        rows={compact ? 1 : 2}
        disabled={disabled}
        aria-label="Mensagem para o Matchday AI"
      />

      <div className="composer-footer">
        <div className="composer-tools-left">
          <button
            type="button"
            className="composer-tool-btn"
            onClick={onAttachClick}
            title="Anexar referência (visual nesta versão)"
          >
            <Paperclip size={14} />
            <span>Anexar</span>
          </button>

          <div className="style-select-wrap">
            <Sparkles size={13} className="style-select-icon-left" />
            <select
              id="bolalab-writing-style"
              name="writingStyle"
              className="style-select"
              value={writingStyle}
              onChange={(e) => onChangeWritingStyle(e.target.value)}
              aria-label="Estilo de escrita"
            >
              {WRITING_STYLES.map((style) => (
                <option key={style} value={style}>
                  Estilo: {style}
                </option>
              ))}
            </select>
            <ChevronDown size={13} className="style-select-icon-right" />
          </div>
        </div>

        <div className="composer-tools-right">
          <span className="assistant-status">
            <span className="status-dot" />
            <span>Matchday AI ativo</span>
          </span>

          <button
            type="submit"
            className="composer-send-btn"
            disabled={!value.trim() || disabled}
            aria-label="Enviar solicitação"
          >
            <ArrowUp size={18} strokeWidth={2.3} />
          </button>
        </div>
      </div>
    </form>
  );
}
