import React, { useState, useRef, useEffect } from 'react';
import {
  Menu,
  ChevronDown,
  Search,
  History,
  Plus,
  Check,
} from 'lucide-react';
import { ASSISTANT_MODES } from '../data/mockData';

export default function TopBar({
  assistantMode,
  onChangeMode,
  onOpenSearch,
  onOpenHistory,
  onNewConversation,
  onOpenMobileMenu,
}) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  const currentMode =
    ASSISTANT_MODES.find((m) => m.id === assistantMode) || ASSISTANT_MODES[0];

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          type="button"
          className="mobile-menu-btn"
          onClick={onOpenMobileMenu}
          aria-label="Abrir menu"
        >
          <Menu size={20} />
        </button>

        <div className="brand-selector-wrap" ref={dropdownRef}>
          <button
            type="button"
            className="brand-selector"
            onClick={() => setDropdownOpen((o) => !o)}
            aria-expanded={dropdownOpen}
          >
            <span>Matchday AI</span>
            <span className="brand-selector-badge">{currentMode.badge}</span>
            <ChevronDown size={14} color="var(--text-muted)" />
          </button>

          {dropdownOpen && (
            <div className="brand-dropdown" role="menu">
              {ASSISTANT_MODES.map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  className={`brand-dropdown-item ${mode.id === assistantMode ? 'selected' : ''}`}
                  onClick={() => {
                    onChangeMode(mode.id);
                    setDropdownOpen(false);
                  }}
                >
                  <div>
                    <span className="brand-dropdown-title">
                      {mode.label} · {mode.badge}
                    </span>
                    <span className="brand-dropdown-desc">{mode.description}</span>
                  </div>
                  {mode.id === assistantMode && (
                    <Check size={15} color="var(--purple-600)" style={{ flexShrink: 0, marginTop: 2 }} />
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="topbar-right">
        <button
          type="button"
          className="topbar-icon-btn"
          onClick={onOpenSearch}
          aria-label="Buscar no Matchday AI"
        >
          <Search size={15} />
          <span className="topbar-search-text">Buscar</span>
          <span className="topbar-search-kbd">Ctrl K</span>
        </button>

        <button
          type="button"
          className="topbar-icon-btn"
          onClick={onOpenHistory}
          aria-label="Ver histórico de conversas"
        >
          <History size={15} />
          <span className="topbar-history-text">Histórico</span>
        </button>

        <button
          type="button"
          className="btn-new-chat"
          onClick={onNewConversation}
        >
          <Plus size={15} />
          <span>Nova conversa</span>
        </button>
      </div>
    </header>
  );
}
