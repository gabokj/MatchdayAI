import React, { useState, useMemo } from 'react';
import {
  MessageSquareQuote,
  Plus,
  X,
  Copy,
  Bookmark,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { TOPIC_CATEGORIES } from '../data/mockData';

export default function TopicsPage({
  topics,
  onAddTopic,
  onSaveToLibrary,
  savedTitles,
  onStartChatWithPrompt,
  onNotify,
}) {
  const [activeCategory, setActiveCategory] = useState('Todos');
  const [selectedTopic, setSelectedTopic] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);

  // New topic form state
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState('Pré-jogo');
  const [newContext, setNewContext] = useState('');
  const [newMainQ, setNewMainQ] = useState('');

  const filteredTopics = useMemo(() => {
    if (activeCategory === 'Todos') return topics;
    return topics.filter((t) => t.category === activeCategory);
  }, [topics, activeCategory]);

  const handleCopyTopic = (topic) => {
    const text = [
      topic.title,
      `Categoria: ${topic.category}`,
      '',
      `Contexto: ${topic.context}`,
      `Pergunta principal: ${topic.mainQuestion}`,
      '',
      'Perguntas complementares:',
      ...topic.followUpQuestions.map((q) => `- ${q}`),
      '',
      'Possíveis contrapontos:',
      ...topic.counterpoints.map((c) => `- ${c}`),
    ].join('\n');
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    onNotify('Pauta copiada para a área de transferência.');
  };

  const handleSaveTopic = (topic) => {
    onSaveToLibrary({
      title: topic.title,
      category: 'Debate',
      tone: 'Jornalístico',
      duration: '5 a 7 minutos',
      provocation: topic.mainQuestion,
      sections: [
        { heading: 'Contexto', items: [topic.context] },
        { heading: 'Perguntas complementares', items: topic.followUpQuestions },
        { heading: 'Possíveis contrapontos', items: topic.counterpoints },
      ],
      tip: `Categoria editorial: ${topic.category}`,
    });
  };

  const handleCreateTopic = (e) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const created = {
      id: `top-${Date.now()}`,
      category: newCategory,
      title: newTitle.trim(),
      context:
        newContext.trim() ||
        'Pauta estruturada no Matchday AI para enriquecer a cobertura da Copa do Mundo Feminina 2027.',
      mainQuestion:
        newMainQ.trim() ||
        `Qual é o ângulo mais surpreendente sobre "${newTitle.trim()}" para debater ao vivo?`,
      followUpQuestions: [
        'Qual dado ou história recente sustenta essa visão?',
        'Como a torcida tende a reagir a esse debate durante a transmissão?',
      ],
      counterpoints: [
        'Olhar técnico focado no desempenho coletivo em campo.',
        'Olhar emocional voltado ao impacto da atmosfera de Copa no Brasil.',
      ],
    };
    onAddTopic(created);
    setNewTitle('');
    setNewContext('');
    setNewMainQ('');
    setCreateOpen(false);
    setSelectedTopic(created);
    onNotify('Nova pauta adicionada com sucesso.');
  };

  return (
    <div className="page-wrapper">
      <header className="page-header">
        <div>
          <div className="page-eyebrow">
            <MessageSquareQuote size={13} />
            <span>Mesa Editorial</span>
          </div>
          <h1 className="page-title">Pautas e debates</h1>
          <p className="page-subtitle">
            Encontre novos ângulos para conversar sobre o jogo.
          </p>
        </div>

        <button type="button" className="btn-primary" onClick={() => setCreateOpen(true)}>
          <Plus size={16} />
          <span>Criar nova pauta</span>
        </button>
      </header>

      <div className="filter-pills" role="tablist" aria-label="Categorias de pautas">
        {TOPIC_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            className={`pill ${activeCategory === cat ? 'active' : ''}`}
            onClick={() => setActiveCategory(cat)}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="topics-grid">
        {filteredTopics.map((topic) => (
          <button
            key={topic.id}
            type="button"
            className="topic-card"
            onClick={() => setSelectedTopic(topic)}
          >
            <span className="badge badge-purple" style={{ alignSelf: 'flex-start' }}>
              {topic.category}
            </span>
            <h3 className="topic-card-title">{topic.title}</h3>
            <p className="topic-card-question">{topic.mainQuestion}</p>
            <div className="topic-card-footer">
              <span>Ver perguntas e contrapontos</span>
              <ArrowRight size={14} />
            </div>
          </button>
        ))}
      </div>

      {/* Topic Detail Modal */}
      {selectedTopic && (
        <div className="modal-overlay" onClick={() => setSelectedTopic(null)}>
          <div
            className="modal-card modal-lg"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label={selectedTopic.title}
          >
            <div className="modal-header">
              <div>
                <span className="badge badge-purple" style={{ marginBottom: 6 }}>
                  {selectedTopic.category}
                </span>
                <h2 className="modal-title">{selectedTopic.title}</h2>
              </div>
              <button
                type="button"
                className="modal-close"
                onClick={() => setSelectedTopic(null)}
                aria-label="Fechar"
              >
                <X size={18} />
              </button>
            </div>

            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <div className="response-section-title">Contexto</div>
                <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                  {selectedTopic.context}
                </p>
              </div>

              <div className="response-callout">
                <div className="response-callout-label">Pergunta principal</div>
                <p className="response-callout-text">{selectedTopic.mainQuestion}</p>
              </div>

              <div>
                <div className="response-section-title">Perguntas complementares</div>
                <ul className="response-list">
                  {selectedTopic.followUpQuestions.map((q, idx) => (
                    <li key={idx}>{q}</li>
                  ))}
                </ul>
              </div>

              <div>
                <div className="response-section-title">Possíveis contrapontos</div>
                <ul className="response-list">
                  {selectedTopic.counterpoints.map((c, idx) => (
                    <li key={idx}>{c}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="modal-footer" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn-ghost"
                onClick={() => {
                  const prompt = `Desenvolva um roteiro de debate para a pauta: "${selectedTopic.title}". Pergunta principal: ${selectedTopic.mainQuestion}`;
                  setSelectedTopic(null);
                  onStartChatWithPrompt(prompt, 'Debate');
                }}
              >
                <Sparkles size={14} color="var(--purple-500)" />
                <span>Expandir no assistente</span>
              </button>

              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => handleCopyTopic(selectedTopic)}
                >
                  <Copy size={14} />
                  <span>Copiar</span>
                </button>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => handleSaveTopic(selectedTopic)}
                >
                  <Bookmark
                    size={14}
                    fill={savedTitles.has(selectedTopic.title) ? 'currentColor' : 'none'}
                  />
                  <span>
                    {savedTitles.has(selectedTopic.title) ? 'Salvo na biblioteca' : 'Salvar pauta'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create New Topic Modal */}
      {createOpen && (
        <div className="modal-overlay" onClick={() => setCreateOpen(false)}>
          <div
            className="modal-card"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label="Criar nova pauta"
          >
            <div className="modal-header">
              <h2 className="modal-title">Criar nova pauta</h2>
              <button
                type="button"
                className="modal-close"
                onClick={() => setCreateOpen(false)}
                aria-label="Fechar"
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleCreateTopic}>
              <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div>
                  <label className="form-group-label" htmlFor="new-topic-title">
                    Título da pauta
                  </label>
                  <input
                    id="new-topic-title"
                    type="text"
                    className="input-field"
                    required
                    placeholder="Ex: Como o calor das sedes pode mudar a estratégia das seleções"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                  />
                </div>

                <div>
                  <label className="form-group-label" htmlFor="new-topic-cat">
                    Categoria
                  </label>
                  <select
                    id="new-topic-cat"
                    className="select-field"
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                  >
                    {TOPIC_CATEGORIES.filter((c) => c !== 'Todos').map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="form-group-label" htmlFor="new-topic-ctx">
                    Contexto
                  </label>
                  <textarea
                    id="new-topic-ctx"
                    className="textarea-field"
                    placeholder="Resuma o cenário esportivo que origina este debate..."
                    value={newContext}
                    onChange={(e) => setNewContext(e.target.value)}
                  />
                </div>

                <div>
                  <label className="form-group-label" htmlFor="new-topic-q">
                    Pergunta principal
                  </label>
                  <input
                    id="new-topic-q"
                    type="text"
                    className="input-field"
                    placeholder="Qual pergunta vai abrir o debate na bancada?"
                    value={newMainQ}
                    onChange={(e) => setNewMainQ(e.target.value)}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn-secondary" onClick={() => setCreateOpen(false)}>
                  Cancelar
                </button>
                <button type="submit" className="btn-primary">
                  <Plus size={15} />
                  <span>Adicionar pauta</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
