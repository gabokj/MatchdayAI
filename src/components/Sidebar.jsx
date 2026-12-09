import React from 'react';
import {
  Home,
  Sparkles,
  Flame,
  MessageSquareQuote,
  Share2,
  Bookmark,
  History,
  Scissors,
  HelpCircle,
  SlidersHorizontal,
} from 'lucide-react';
import BolaLabLogo from './BolaLabLogo';

const NAV_ITEMS = [
  { id: 'home', label: 'Início', icon: Home },
  { id: 'create', label: 'Criar conteúdo', icon: Sparkles },
  { id: 'challenges', label: 'Desafios', icon: Flame },
  { id: 'topics', label: 'Pautas e debates', icon: MessageSquareQuote },
  { id: 'social', label: 'Conteúdo social', icon: Share2 },
  { id: 'clip-studio', label: 'Cortes Inteligentes', icon: Scissors },
  { id: 'library', label: 'Biblioteca', icon: Bookmark },
  { id: 'history', label: 'Histórico', icon: History },
];

export default function Sidebar({
  activeRoute,
  onNavigate,
  mobileOpen,
  onCloseMobile,
  onOpenHelp,
  onOpenSettings,
  onOpenProfile,
}) {
  const handleSelect = (id) => {
    onNavigate(id);
    onCloseMobile();
  };

  return (
    <>
      {mobileOpen && (
        <div className="sidebar-backdrop" onClick={onCloseMobile} aria-hidden="true" />
      )}
      <aside className={`sidebar ${mobileOpen ? 'mobile-open' : ''}`} aria-label="Navegação principal">
        <div className="sidebar-group">
          <button
            type="button"
            className="sidebar-logo-btn"
            onClick={() => handleSelect('home')}
            aria-label="Ir para o início do Matchday AI"
          >
            <BolaLabLogo size={30} />
            <span className="sidebar-mobile-label" style={{ fontWeight: 700, fontFamily: 'var(--font-display)' }}>
              Matchday AI
            </span>
            <span className="sidebar-tooltip">Matchday AI</span>
          </button>

          <div className="sidebar-divider" />

          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              activeRoute === item.id || (activeRoute === 'chat' && item.id === 'home');
            return (
              <button
                key={item.id}
                type="button"
                className={`sidebar-item ${isActive ? 'active' : ''}`}
                onClick={() => handleSelect(item.id)}
                aria-label={item.label}
                aria-current={isActive ? 'page' : undefined}
              >
                <Icon size={19} strokeWidth={1.85} />
                <span className="sidebar-mobile-label">{item.label}</span>
                <span className="sidebar-tooltip">{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="sidebar-group">
          <div className="sidebar-divider" />

          <button
            type="button"
            className="sidebar-item"
            onClick={() => {
              onOpenHelp();
              onCloseMobile();
            }}
            aria-label="Ajuda"
          >
            <HelpCircle size={19} strokeWidth={1.85} />
            <span className="sidebar-mobile-label">Ajuda</span>
            <span className="sidebar-tooltip">Ajuda</span>
          </button>

          <button
            type="button"
            className="sidebar-item"
            onClick={() => {
              onOpenSettings();
              onCloseMobile();
            }}
            aria-label="Configurações visuais"
          >
            <SlidersHorizontal size={19} strokeWidth={1.85} />
            <span className="sidebar-mobile-label">Configurações visuais</span>
            <span className="sidebar-tooltip">Configurações visuais</span>
          </button>

          <button
            type="button"
            className="sidebar-avatar-btn"
            onClick={() => {
              onOpenProfile();
              onCloseMobile();
            }}
            aria-label="Perfil ilustrativo"
          >
            <span>PR</span>
            <span className="sidebar-mobile-label">Produtor Criativo</span>
            <span className="sidebar-tooltip">Produtor · Copa 2027</span>
          </button>
        </div>
      </aside>
    </>
  );
}
