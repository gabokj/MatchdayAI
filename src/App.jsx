import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Sidebar from './components/Sidebar';
import TopBar from './components/TopBar';
import {
  SearchModal,
  ProductionSheetModal,
  HelpModal,
  VisualSettingsModal,
  ProfileModal,
  ConfirmDeleteModal,
} from './components/Modals';
import HomePage from './pages/HomePage';
import ChatPage from './pages/ChatPage';
import CreateContentPage from './pages/CreateContentPage';
import ChallengesPage from './pages/ChallengesPage';
import TopicsPage from './pages/TopicsPage';
import SocialPage from './pages/SocialPage';
import LibraryPage from './pages/LibraryPage';
import HistoryPage from './pages/HistoryPage';
import ClipStudioPage from './pages/ClipStudioPage';
import {
  INITIAL_HISTORY,
  INITIAL_LIBRARY_ITEMS,
  INITIAL_TOPICS,
  INITIAL_SOCIAL_POSTS,
} from './data/mockData';
import { generateChatResponse } from './data/aiSimulator';

const STORAGE_KEYS = {
  history: 'matchdayai_history_v2',
  library: 'matchdayai_library_v2',
  topics: 'matchdayai_topics_v2',
  social: 'matchdayai_social_v2',
  prefs: 'matchdayai_prefs_v2',
};

const DEFAULT_PREFS = {
  orbAnimated: true,
  density: 'comfortable',
  defaultStyle: 'Criativo',
  assistantMode: 'criativo',
};

function loadState(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export default function App() {
  const [route, setRoute] = useState('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Persisted demo data
  const [prefs, setPrefs] = useState(() => loadState(STORAGE_KEYS.prefs, DEFAULT_PREFS));
  const [history, setHistory] = useState(() => loadState(STORAGE_KEYS.history, INITIAL_HISTORY));
  const [library, setLibrary] = useState(() => loadState(STORAGE_KEYS.library, INITIAL_LIBRARY_ITEMS));
  const [topics, setTopics] = useState(() => loadState(STORAGE_KEYS.topics, INITIAL_TOPICS));
  const [socialPosts, setSocialPosts] = useState(() =>
    loadState(STORAGE_KEYS.social, INITIAL_SOCIAL_POSTS)
  );

  // Chat state
  const [activeConvId, setActiveConvId] = useState(null);
  const [isThinking, setIsThinking] = useState(false);
  const [writingStyle, setWritingStyle] = useState(prefs.defaultStyle || 'Criativo');

  // Modals & Toasts
  const [searchOpen, setSearchOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [sheetModalData, setSheetModalData] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [toasts, setToasts] = useState([]);

  // Sync LocalStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.prefs, JSON.stringify(prefs));
      document.documentElement.setAttribute('data-density', prefs.density || 'comfortable');
    } catch {}
  }, [prefs]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(history));
    } catch {}
  }, [history]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.library, JSON.stringify(library));
    } catch {}
  }, [library]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.topics, JSON.stringify(topics));
    } catch {}
  }, [topics]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.social, JSON.stringify(socialPosts));
    } catch {}
  }, [socialPosts]);

  // Global Ctrl+K shortcut for quick search
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const notify = useCallback((message) => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2800);
  }, []);

  const savedTitles = useMemo(() => new Set(library.map((item) => item.title)), [library]);

  const activeConversation = useMemo(
    () => history.find((c) => c.id === activeConvId) || null,
    [history, activeConvId]
  );

  const handleSaveToLibrary = useCallback(
    (data) => {
      if (savedTitles.has(data.title)) {
        notify('Este conteúdo já está salvo na Biblioteca.');
        return;
      }
      const newItem = {
        id: `lib-${Date.now()}`,
        title: data.title,
        category: data.category || 'Pauta criativa',
        date: 'Agora mesmo',
        favorite: false,
        tone: data.tone || writingStyle,
        duration: data.duration || '3 minutos',
        provocation: data.provocation || '',
        sections: data.sections || [],
        tip: data.tip || '',
      };
      setLibrary((prev) => [newItem, ...prev]);
      notify('Salvo na Biblioteca de ideias.');
    },
    [savedTitles, writingStyle, notify]
  );

  const handleStartConversation = useCallback(
    (promptText, style = writingStyle, forcedCategory) => {
      const convId = `conv-${Date.now()}`;
      const userMsgId = `m-${Date.now()}`;
      const shortTitle =
        promptText.length > 48 ? `${promptText.slice(0, 48).trim()}...` : promptText;

      const initialConv = {
        id: convId,
        title: shortTitle,
        date: 'Agora mesmo',
        category: forcedCategory || 'Assistente IA',
        preview: promptText,
        messages: [{ id: userMsgId, role: 'user', text: promptText }],
      };

      setHistory((prev) => [initialConv, ...prev]);
      setActiveConvId(convId);
      setRoute('chat');
      setIsThinking(true);

      setTimeout(() => {
        const aiData = generateChatResponse(promptText, style, 0);
        const aiMsg = {
          id: `m-ai-${Date.now()}`,
          role: 'assistant',
          prompt: promptText,
          style,
          variant: 0,
          data: aiData,
        };
        setHistory((prev) =>
          prev.map((c) =>
            c.id === convId
              ? {
                  ...c,
                  category: forcedCategory || aiData.category || c.category,
                  messages: [...c.messages, aiMsg],
                }
              : c
          )
        );
        setIsThinking(false);
      }, 650);
    },
    [writingStyle]
  );

  const handleSendMessageInChat = useCallback(
    (promptText, style = writingStyle) => {
      if (!activeConvId) {
        handleStartConversation(promptText, style);
        return;
      }

      const userMsg = { id: `m-${Date.now()}`, role: 'user', text: promptText };
      setHistory((prev) =>
        prev.map((c) =>
          c.id === activeConvId
            ? { ...c, preview: promptText, date: 'Agora mesmo', messages: [...c.messages, userMsg] }
            : c
        )
      );
      setIsThinking(true);

      setTimeout(() => {
        const aiData = generateChatResponse(promptText, style, 0);
        const aiMsg = {
          id: `m-ai-${Date.now()}`,
          role: 'assistant',
          prompt: promptText,
          style,
          variant: 0,
          data: aiData,
        };
        setHistory((prev) =>
          prev.map((c) =>
            c.id === activeConvId ? { ...c, messages: [...c.messages, aiMsg] } : c
          )
        );
        setIsThinking(false);
      }, 620);
    },
    [activeConvId, writingStyle, handleStartConversation]
  );

  const handleRegenerateMessage = useCallback(
    (messageId) => {
      if (!activeConvId) return;
      setHistory((prev) =>
        prev.map((c) => {
          if (c.id !== activeConvId) return c;
          return {
            ...c,
            messages: c.messages.map((m) => {
              if (m.id !== messageId) return m;
              const nextVariant = (m.variant || 0) + 1;
              const promptSource = m.prompt || c.preview;
              return {
                ...m,
                variant: nextVariant,
                data: generateChatResponse(promptSource, m.style || writingStyle, nextVariant),
              };
            }),
          };
        })
      );
      notify('Nova versão criada.');
    },
    [activeConvId, writingStyle, notify]
  );

  const handleOpenConversation = useCallback((convId) => {
    setActiveConvId(convId);
    setRoute('chat');
  }, []);

  const handleNewConversation = useCallback(() => {
    setActiveConvId(null);
    setRoute('home');
  }, []);

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    if (deleteTarget.type === 'library') {
      setLibrary((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      notify('Item removido da Biblioteca.');
    } else if (deleteTarget.type === 'history') {
      setHistory((prev) => prev.filter((c) => c.id !== deleteTarget.id));
      if (activeConvId === deleteTarget.id) {
        setActiveConvId(null);
        setRoute('history');
      }
      notify('Conversa removida do histórico.');
    }
    setDeleteTarget(null);
  };

  const handleResetDemo = () => {
    setPrefs(DEFAULT_PREFS);
    setWritingStyle(DEFAULT_PREFS.defaultStyle);
    setHistory(INITIAL_HISTORY);
    setLibrary(INITIAL_LIBRARY_ITEMS);
    setTopics(INITIAL_TOPICS);
    setSocialPosts(INITIAL_SOCIAL_POSTS);
    setActiveConvId(null);
    setRoute('home');
    notify('Dados demonstrativos restaurados.');
  };

  return (
    <div className="app-shell">
      <Sidebar
        activeRoute={route}
        onNavigate={(nextRoute) => {
          if (nextRoute === 'home') {
            setActiveConvId(null);
          }
          setRoute(nextRoute);
        }}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onOpenHelp={() => setHelpOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenProfile={() => setProfileOpen(true)}
      />

      <div className="app-main">
        <TopBar
          assistantMode={prefs.assistantMode}
          onChangeMode={(modeId) => {
            setPrefs((p) => ({ ...p, assistantMode: modeId }));
            notify('Modo do Matchday AI atualizado.');
          }}
          onOpenSearch={() => setSearchOpen(true)}
          onOpenHistory={() => setRoute('history')}
          onNewConversation={handleNewConversation}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <main className="page-content">
          {route === 'home' && (
            <HomePage
              writingStyle={writingStyle}
              onChangeWritingStyle={setWritingStyle}
              onStartConversation={handleStartConversation}
              onAttachClick={() =>
                notify('Anexo visual demonstrativo — envio de arquivos disponível em futuras versões.')
              }
              orbAnimated={prefs.orbAnimated}
            />
          )}

          {route === 'chat' && (
            <ChatPage
              conversation={activeConversation}
              isThinking={isThinking}
              writingStyle={writingStyle}
              onChangeWritingStyle={setWritingStyle}
              onSendMessage={handleSendMessageInChat}
              onRegenerateMessage={handleRegenerateMessage}
              onSaveToLibrary={handleSaveToLibrary}
              savedTitles={savedTitles}
              onOpenSheet={setSheetModalData}
              onNewConversation={handleNewConversation}
              onBackHome={handleNewConversation}
              onAttachClick={() =>
                notify('Anexo visual demonstrativo — envio de arquivos disponível em futuras versões.')
              }
              onNotify={notify}
              orbAnimated={prefs.orbAnimated}
            />
          )}

          {route === 'create' && (
            <CreateContentPage
              onSaveToLibrary={handleSaveToLibrary}
              savedTitles={savedTitles}
              onOpenSheet={setSheetModalData}
              onNotify={notify}
              orbAnimated={prefs.orbAnimated}
            />
          )}

          {route === 'challenges' && (
            <ChallengesPage
              onSaveToLibrary={handleSaveToLibrary}
              savedTitles={savedTitles}
              onOpenSheet={setSheetModalData}
              onNotify={notify}
            />
          )}

          {route === 'topics' && (
            <TopicsPage
              topics={topics}
              onAddTopic={(newT) => setTopics((prev) => [newT, ...prev])}
              onSaveToLibrary={handleSaveToLibrary}
              savedTitles={savedTitles}
              onStartChatWithPrompt={(prompt, cat) =>
                handleStartConversation(prompt, writingStyle, cat)
              }
              onNotify={notify}
            />
          )}

          {route === 'social' && (
            <SocialPage
              posts={socialPosts}
              onAddPost={(post) => setSocialPosts((prev) => [post, ...prev])}
              onSaveToLibrary={handleSaveToLibrary}
              savedTitles={savedTitles}
              onNotify={notify}
            />
          )}

          {route === 'library' && (
            <LibraryPage
              items={library}
              onToggleFavorite={(id) =>
                setLibrary((prev) =>
                  prev.map((item) =>
                    item.id === id ? { ...item, favorite: !item.favorite } : item
                  )
                )
              }
              onRequestDelete={setDeleteTarget}
              onOpenSheet={setSheetModalData}
              onNavigateCreate={() => setRoute('create')}
              onNotify={notify}
            />
          )}

          {route === 'history' && (
            <HistoryPage
              conversations={history}
              onOpenConversation={handleOpenConversation}
              onNewConversation={handleNewConversation}
              onRequestDelete={setDeleteTarget}
            />
          )}

          {route === 'clip-studio' && (
            <ClipStudioPage onNotify={notify} />
          )}
        </main>
      </div>

      {/* Global Modals */}
      <SearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        history={history}
        library={library}
        topics={topics}
        onOpenConversation={handleOpenConversation}
        onNavigate={setRoute}
      />

      <ProductionSheetModal
        sheet={sheetModalData}
        onClose={() => setSheetModalData(null)}
        onSaveToLibrary={handleSaveToLibrary}
        onNotify={notify}
      />

      <HelpModal open={helpOpen} onClose={() => setHelpOpen(false)} />

      <VisualSettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        prefs={prefs}
        onUpdatePrefs={(patch) => {
          setPrefs((prev) => ({ ...prev, ...patch }));
          if (patch.defaultStyle) setWritingStyle(patch.defaultStyle);
        }}
        onResetDemo={handleResetDemo}
      />

      <ProfileModal
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
        libraryCount={library.length}
        historyCount={history.length}
      />

      <ConfirmDeleteModal
        target={deleteTarget}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />

      {/* Toast Notifications */}
      {toasts.length > 0 && (
        <div className="toast-container" role="status" aria-live="polite">
          {toasts.map((t) => (
            <div key={t.id} className="toast">
              <span className="toast-dot" />
              <span>{t.message}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
