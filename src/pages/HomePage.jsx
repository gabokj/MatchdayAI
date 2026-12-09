import React, { useState } from 'react';
import {
  Flame,
  MessageSquareQuote,
  HelpCircle,
  BarChart3,
} from 'lucide-react';
import Orb3D from '../components/Orb3D';
import PromptComposer from '../components/PromptComposer';
import { HOME_SUGGESTIONS } from '../data/mockData';

const ICON_MAP = {
  Flame,
  MessageSquareQuote,
  HelpCircle,
  BarChart3,
};

function getDynamicGreeting() {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return 'Bom dia!';
  if (hour >= 12 && hour < 18) return 'Boa tarde!';
  return 'Boa noite!';
}

export default function HomePage({
  writingStyle,
  onChangeWritingStyle,
  onStartConversation,
  onAttachClick,
  orbAnimated,
}) {
  const [input, setInput] = useState('');
  const greeting = getDynamicGreeting();

  const handleSubmit = () => {
    if (!input.trim()) return;
    onStartConversation(input.trim(), writingStyle);
    setInput('');
  };

  return (
    <section className="home-stage" aria-label="Assistente Matchday AI">
      <div className="home-center">
        <Orb3D
          size="lg"
          animated={orbAnimated}
          attentive={input.trim().length > 0}
          interactive
        />

        <div className="home-greeting">
          <h1 className="home-greeting-sub">{greeting}</h1>
          <p className="home-greeting-main">
            O que vamos <span className="gradient-text">criar hoje</span>?
          </p>
        </div>

        <PromptComposer
          value={input}
          onChange={setInput}
          writingStyle={writingStyle}
          onChangeWritingStyle={onChangeWritingStyle}
          onSubmit={handleSubmit}
          onAttachClick={onAttachClick}
          autoFocus
        />

        <div className="suggestions-section">
          <div className="suggestions-label">COMECE COM UMA IDEIA</div>
          <div className="suggestions-grid">
            {HOME_SUGGESTIONS.map((item) => {
              const Icon = ICON_MAP[item.icon] || Flame;
              return (
                <button
                  key={item.id}
                  type="button"
                  className="suggestion-card"
                  onClick={() => onStartConversation(item.prompt, writingStyle, item.category)}
                >
                  <span className="suggestion-icon">
                    <Icon size={17} strokeWidth={1.9} />
                  </span>
                  <span className="suggestion-title">{item.title}</span>
                  <span className="suggestion-desc">{item.description}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
