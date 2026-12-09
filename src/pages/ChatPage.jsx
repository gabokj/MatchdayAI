import React, { useState, useRef, useEffect } from 'react';
import { Plus, ArrowLeft } from 'lucide-react';
import Orb3D from '../components/Orb3D';
import PromptComposer from '../components/PromptComposer';
import ResponseCard from '../components/ResponseCard';

export default function ChatPage({
  conversation,
  isThinking,
  writingStyle,
  onChangeWritingStyle,
  onSendMessage,
  onRegenerateMessage,
  onSaveToLibrary,
  savedTitles,
  onOpenSheet,
  onNewConversation,
  onBackHome,
  onAttachClick,
  onNotify,
  orbAnimated,
}) {
  const [input, setInput] = useState('');
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [conversation?.messages?.length, isThinking]);

  const handleSubmit = () => {
    if (!input.trim() || isThinking) return;
    onSendMessage(input.trim(), writingStyle);
    setInput('');
  };

  if (!conversation) {
    return null;
  }

  return (
    <section className="chat-layout" aria-label="Conversa com o Matchday AI">
      <div className="chat-header-bar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
          <button
            type="button"
            className="btn-ghost"
            onClick={onBackHome}
            aria-label="Voltar para a página inicial"
            style={{ padding: '6px 8px' }}
          >
            <ArrowLeft size={16} />
          </button>
          <h1 className="chat-thread-title" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {conversation.title}
          </h1>
          <span className="badge badge-purple">{conversation.category}</span>
        </div>

        <button type="button" className="btn-secondary" onClick={onNewConversation}>
          <Plus size={14} />
          <span>Nova conversa</span>
        </button>
      </div>

      <div className="chat-messages">
        {conversation.messages.map((msg) => {
          if (msg.role === 'user') {
            return (
              <div key={msg.id} className="chat-msg-user">
                {msg.text}
              </div>
            );
          }

          const isSaved = savedTitles.has(msg.data.title);

          return (
            <div key={msg.id} className="chat-msg-assistant">
              <div style={{ marginTop: 4, flexShrink: 0 }}>
                <Orb3D size="sm" animated={orbAnimated} />
              </div>
              <div className="chat-msg-body">
                <ResponseCard
                  data={msg.data}
                  isSaved={isSaved}
                  onSave={() => onSaveToLibrary(msg.data)}
                  onRegenerate={() => onRegenerateMessage(msg.id)}
                  onOpenSheet={() => onOpenSheet(msg.data)}
                  onCopySuccess={onNotify}
                />
              </div>
            </div>
          );
        })}

        {isThinking && (
          <div className="chat-msg-assistant">
            <div style={{ marginTop: 4, flexShrink: 0 }}>
              <Orb3D size="sm" animated thinking />
            </div>
            <div className="chat-thinking">
              <span>Matchday AI está organizando sua ideia</span>
              <span className="thinking-dots" aria-hidden="true">
                <span />
                <span />
                <span />
              </span>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="chat-composer-sticky">
        <PromptComposer
          value={input}
          onChange={setInput}
          writingStyle={writingStyle}
          onChangeWritingStyle={onChangeWritingStyle}
          onSubmit={handleSubmit}
          onAttachClick={onAttachClick}
          placeholder="Continue a conversa, peça ajustes ou explore outro ângulo..."
          disabled={isThinking}
          compact
        />
      </div>
    </section>
  );
}
