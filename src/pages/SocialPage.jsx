import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  Share2,
  Copy,
  Check,
  Bookmark,
  Wand2,
  Heart,
  MessageCircle,
  Send,
  CheckCircle2,
  AlertCircle,
  Loader2,
  X,
  StopCircle,
  Radio,
} from 'lucide-react';
import { SOCIAL_FORMATS } from '../data/mockData';
import { youtubeLiveApi } from '../services/youtubeLiveApi';
import YouTubeIcon from '../components/YouTubeIcon';
import YouTubeLiveBar from '../components/YouTubeLiveBar';

function formatPublishedHour(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export default function SocialPage({
  posts,
  onAddPost,
  onSaveToLibrary,
  savedTitles,
  onNotify,
}) {
  const [activeFormat, setActiveFormat] = useState('Todos');
  const [themeInput, setThemeInput] = useState('');
  const [genFormat, setGenFormat] = useState('Enquetes');
  const [pollVotes, setPollVotes] = useState({});
  const [quizAnswers, setQuizAnswers] = useState({});
  const [copiedId, setCopiedId] = useState(null);

  // YouTube Live Integration State
  const [ytStatus, setYtStatus] = useState(null);
  const [ytBroadcasts, setYtBroadcasts] = useState([]);
  const [ytHistory, setYtHistory] = useState([]);
  const [ytBackendOffline, setYtBackendOffline] = useState(false);
  const [ytLoading, setYtLoading] = useState(false);

  // Per-poll publishing states: { [pollId]: { status: 'idle'|'publishing'|'published'|'closed'|'error', record, error } }
  const [pollStates, setPollStates] = useState({});
  const [conflictModal, setConflictModal] = useState(null); // { post, activePoll }
  const [endConfirmModal, setEndConfirmModal] = useState(null); // { postId, youtubeMessageId, recordId, questionText }

  const syncStatesFromHistory = useCallback((historyList, statusObj) => {
    const activeBroadcastId = statusObj?.selected_broadcast_id;
    const next = {};
    // historyList is ordered newest first; pick most relevant latest entry per poll_id
    (historyList || []).forEach((item) => {
      if (!next[item.poll_id]) {
        if (!activeBroadcastId || item.broadcast_id === activeBroadcastId || item.status === 'published') {
          next[item.poll_id] = {
            status: item.status,
            record: item,
            error: item.error_message || '',
          };
        }
      }
    });
    setPollStates(next);
  }, []);

  const loadYouTubeStatus = useCallback(async () => {
    try {
      const res = await youtubeLiveApi.getStatus();
      setYtStatus(res.status);
      setYtHistory(res.history || []);
      setYtBackendOffline(false);
      syncStatesFromHistory(res.history || [], res.status);

      if (res.status?.connected) {
        try {
          const bRes = await youtubeLiveApi.refreshBroadcasts();
          setYtBroadcasts(bRes.broadcasts || []);
          setYtStatus(bRes.status);
        } catch {}
      }
    } catch (err) {
      if (err.code === 'BACKEND_OFFLINE') {
        setYtBackendOffline(true);
      }
    }
  }, [syncStatesFromHistory]);

  useEffect(() => {
    loadYouTubeStatus();
  }, [loadYouTubeStatus]);

  // Listen for OAuth popup completion
  useEffect(() => {
    const onMessage = (event) => {
      if (event.data && event.data.type === 'MATCHDAY_YT_OAUTH') {
        if (event.data.success) {
          onNotify('Conta Google/YouTube conectada com sucesso!');
          loadYouTubeStatus();
        } else {
          onNotify(event.data.error || 'Autorização do YouTube cancelada.');
        }
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [loadYouTubeStatus, onNotify]);

  const filteredPosts = useMemo(() => {
    if (activeFormat === 'Todos') return posts;
    return posts.filter((p) => p.format === activeFormat);
  }, [posts, activeFormat]);

  const handleCopy = (post) => {
    const text = post.copyText || post.text;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopiedId(post.id);
    onNotify('Texto social copiado.');
    setTimeout(() => setCopiedId(null), 1600);
  };

  const handleGenerateSocial = (e) => {
    e.preventDefault();
    const tema = themeInput.trim() || 'Brasil x França · Copa 2027';
    const id = `soc-${Date.now()}`;

    let newPost;
    if (genFormat === 'Enquetes') {
      const q = `${tema}: qual vai ser o destaque do jogo?`;
      newPost = {
        id,
        format: 'Enquetes',
        handle: '@matchdayai',
        tag: 'Gerado agora · Enquete',
        text: q,
        options: [
          { label: 'Gol no início do jogo', votes: 48 },
          { label: 'Defesa decisiva da goleira', votes: 29 },
          { label: 'Festa total da torcida', votes: 23 },
        ],
        copyText: `${q}\nA) Gol no início do jogo\nB) Defesa decisiva da goleira\nC) Festa total da torcida`,
      };
    } else if (genFormat === 'Quiz Stories') {
      newPost = {
        id,
        format: 'Quiz Stories',
        handle: '@matchdayai',
        tag: 'Gerado agora · Stories',
        text: `QUIZ MATCHDAY AI — ${tema}: qual será o número de seleções disputando a Copa do Mundo Feminina 2027?`,
        quizOptions: [
          { label: '24 seleções', correct: false },
          { label: '32 seleções', correct: true },
          { label: '36 seleções', correct: false },
        ],
        explanation: 'A Copa Feminina 2027 no Brasil reunirá 32 seleções na disputa pelo título.',
        copyText: `QUIZ MATCHDAY AI — ${tema}: quantas seleções disputam a Copa Feminina 2027?\nA) 24\nB) 32 (Correta)\nC) 36`,
      };
    } else {
      newPost = {
        id,
        format: genFormat,
        handle: '@matchdayai',
        tag: `Gerado agora · ${genFormat}`,
        text: `${tema} ✨⚽\n\nQual é o seu palpite mais ousado para esse capítulo da Copa do Mundo Feminina 2027 no Brasil? Comenta aqui que as melhores respostas entram no nosso esquenta!`,
        copyText: `${tema}\n\nQual é o seu palpite mais ousado para esse capítulo da Copa do Mundo Feminina 2027 no Brasil? Comenta aqui que as melhores respostas entram no nosso esquenta!`,
      };
    }

    onAddPost(newPost);
    setThemeInput('');
    setActiveFormat('Todos');
    onNotify('Nova prévia social criada.');
  };

  // YouTube Actions
  const handleConnectYouTube = async () => {
    setYtLoading(true);
    try {
      const res = await youtubeLiveApi.startOAuth('Operador Matchday');
      const popup = window.open(
        res.auth_url,
        'matchday_yt_oauth',
        'width=540,height=680,menubar=no,toolbar=no'
      );
      if (!popup) {
        window.location.href = res.auth_url;
      }
    } catch (err) {
      onNotify(err.message || 'Não foi possível iniciar conexão OAuth com o YouTube.');
    } finally {
      setYtLoading(false);
    }
  };

  const handleDisconnectYouTube = async () => {
    setYtLoading(true);
    try {
      const res = await youtubeLiveApi.disconnect();
      setYtStatus(res.status);
      setYtBroadcasts([]);
      onNotify('Conta do YouTube desconectada.');
    } catch (err) {
      onNotify(err.message || 'Erro ao desconectar conta.');
    } finally {
      setYtLoading(false);
    }
  };

  const handleSelectChannel = async (channelId) => {
    setYtLoading(true);
    try {
      const res = await youtubeLiveApi.selectChannel(channelId);
      setYtBroadcasts(res.broadcasts || []);
      setYtStatus(res.status);
      onNotify('Canal atualizado.');
    } catch (err) {
      onNotify(err.message || 'Erro ao selecionar canal.');
    } finally {
      setYtLoading(false);
    }
  };

  const handleRefreshBroadcasts = async () => {
    setYtLoading(true);
    try {
      const res = await youtubeLiveApi.refreshBroadcasts();
      setYtBroadcasts(res.broadcasts || []);
      setYtStatus(res.status);
      if (res.status?.has_active_live) {
        onNotify(`Live identificada: ${res.status.selected_broadcast_title}`);
      } else {
        onNotify(res.status?.last_error || 'Nenhuma transmissão ativa no momento.');
      }
    } catch (err) {
      onNotify(err.message || 'Erro ao atualizar transmissões.');
    } finally {
      setYtLoading(false);
    }
  };

  const handleSelectBroadcast = async (b) => {
    setYtLoading(true);
    try {
      const res = await youtubeLiveApi.selectBroadcast({
        broadcast_id: b.id,
        broadcast_title: b.title,
        live_chat_id: b.live_chat_id,
      });
      setYtStatus(res.status);
      onNotify(`Live vinculada: ${b.title}`);
    } catch (err) {
      onNotify(err.message || 'Erro ao vincular transmissão.');
    } finally {
      setYtLoading(false);
    }
  };

  const handleUpdateMatchLabel = async (label) => {
    try {
      const res = await youtubeLiveApi.updateMatchLabel(label);
      setYtStatus(res.status);
      onNotify('Partida associada à transmissão.');
    } catch (err) {
      onNotify(err.message || 'Erro ao associar partida.');
    }
  };

  const executePublishPoll = async (post, closeActiveFirst = false) => {
    if (!post?.options) return;
    // Prevent duplicate concurrent requests
    if (pollStates[post.id]?.status === 'publishing') return;

    setPollStates((prev) => ({
      ...prev,
      [post.id]: { status: 'publishing', record: prev[post.id]?.record || null, error: '' },
    }));

    try {
      const res = await youtubeLiveApi.publishPoll({
        poll_id: post.id,
        question_text: post.text,
        options: post.options.map((o) => o.label),
        operator_name: ytStatus?.google_user_name || 'Operador Matchday',
        broadcast_id: ytStatus?.selected_broadcast_id || null,
        live_chat_id: ytStatus?.selected_live_chat_id || null,
        close_active_first: closeActiveFirst,
      });

      setYtStatus(res.status);
      setYtHistory(res.history || []);
      syncStatesFromHistory(res.history || [], res.status);
      onNotify(
        res.validated?.was_adapted
          ? 'Enquete adaptada aos limites do YouTube e publicada no chat!'
          : 'Enquete publicada no chat do YouTube Live!'
      );
    } catch (err) {
      if (err.code === 'ACTIVE_POLL_EXISTS') {
        setPollStates((prev) => ({
          ...prev,
          [post.id]: { status: 'idle', record: prev[post.id]?.record || null, error: '' },
        }));
        setConflictModal({ post, activePoll: err.activePoll });
        return;
      }

      setPollStates((prev) => ({
        ...prev,
        [post.id]: {
          status: 'error',
          record: prev[post.id]?.record || null,
          error: err.message,
        },
      }));
      onNotify(err.message || 'Falha ao publicar enquete no YouTube.');
      // Reload history/status so error log is reflected
      try {
        const st = await youtubeLiveApi.getStatus();
        setYtStatus(st.status);
        setYtHistory(st.history || []);
      } catch {}
    }
  };

  const executeEndPoll = async ({ postId, youtubeMessageId, recordId }) => {
    try {
      const res = await youtubeLiveApi.transitionPoll(youtubeMessageId, recordId);
      setYtStatus(res.status);
      setYtHistory(res.history || []);
      syncStatesFromHistory(res.history || [], res.status);
      if (postId) {
        setPollStates((prev) => ({
          ...prev,
          [postId]: {
            ...prev[postId],
            status: 'closed',
          },
        }));
      }
      onNotify('Enquete encerrada no chat do YouTube.');
    } catch (err) {
      onNotify(err.message || 'Não foi possível encerrar a enquete.');
    } finally {
      setEndConfirmModal(null);
    }
  };

  return (
    <div className="page-wrapper">
      <header className="page-header">
        <div>
          <div className="page-eyebrow">
            <Share2 size={13} />
            <span>Estúdio de Comunidade</span>
          </div>
          <h1 className="page-title">Conecte o jogo com a torcida.</h1>
          <p className="page-subtitle">
            Estruture enquetes, perguntas, legendas e stories com prévia instantânea.
          </p>
        </div>
      </header>

      <YouTubeLiveBar
        ytStatus={ytStatus}
        broadcasts={ytBroadcasts}
        history={ytHistory}
        backendOffline={ytBackendOffline}
        loading={ytLoading}
        onConnect={handleConnectYouTube}
        onDisconnect={handleDisconnectYouTube}
        onSelectChannel={handleSelectChannel}
        onRefreshBroadcasts={handleRefreshBroadcasts}
        onSelectBroadcast={handleSelectBroadcast}
        onUpdateMatchLabel={handleUpdateMatchLabel}
        onBackendUrlUpdated={() => {
          onNotify('Servidor atualizado. Verificando YouTube Live...');
          loadYouTubeStatus();
        }}
        onEndPollFromHistory={(item) =>
          setEndConfirmModal({
            postId: item.poll_id,
            youtubeMessageId: item.youtube_message_id,
            recordId: item.id,
            questionText: item.question_text,
          })
        }
      />

      <form className="social-studio-bar" onSubmit={handleGenerateSocial}>
        <input
          type="text"
          className="input-field"
          style={{ flex: '1 1 260px' }}
          value={themeInput}
          onChange={(e) => setThemeInput(e.target.value)}
          placeholder="Digite um tema ou partida (ex: Estreia do Brasil no Maracanã)..."
        />
        <select
          className="select-field"
          style={{ width: 'auto', minWidth: 180 }}
          value={genFormat}
          onChange={(e) => setGenFormat(e.target.value)}
          aria-label="Formato social"
        >
          {SOCIAL_FORMATS.map((f) => (
            <option key={f.id} value={f.id}>
              {f.label}
            </option>
          ))}
        </select>
        <button type="submit" className="btn-primary">
          <Wand2 size={15} />
          <span>Gerar prévia</span>
        </button>
      </form>

      <div className="filter-pills">
        <button
          type="button"
          className={`pill ${activeFormat === 'Todos' ? 'active' : ''}`}
          onClick={() => setActiveFormat('Todos')}
        >
          Todos
        </button>
        {SOCIAL_FORMATS.map((fmt) => (
          <button
            key={fmt.id}
            type="button"
            className={`pill ${activeFormat === fmt.id ? 'active' : ''}`}
            onClick={() => setActiveFormat(fmt.id)}
          >
            {fmt.label}
          </button>
        ))}
      </div>

      <div className="social-grid">
        {filteredPosts.map((post) => {
          const votedIndex = pollVotes[post.id];
          const answeredIndex = quizAnswers[post.id];
          const isSaved = savedTitles.has(post.text.slice(0, 60));
          const isPollCard = post.format === 'Enquetes' && Array.isArray(post.options);

          const pState = pollStates[post.id] || { status: 'idle', record: null, error: '' };
          const ytPubStatus = pState.status; // 'idle' | 'publishing' | 'published' | 'closed' | 'error'
          const ytRecord = pState.record;

          const questionOverLimit = isPollCard && post.text.length > 100;
          const optionsOverLimit =
            isPollCard && post.options.some((o) => o.label.length > 35);

          return (
            <article key={post.id} className="social-preview-card">
              <div className="social-card-top">
                <div className="social-profile">
                  <div className="social-avatar">MD</div>
                  <div>
                    <span className="social-handle">{post.handle}</span>
                    <span className="social-meta">{post.tag}</span>
                  </div>
                </div>
                <span className="badge badge-purple">{post.format}</span>
              </div>

              <div className="social-card-content">
                {post.format === 'Quiz Stories' && post.quizOptions ? (
                  <div className="story-preview-box">
                    <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', opacity: 0.85 }}>
                      QUIZ INTERATIVO · STORIES
                    </div>
                    <p style={{ fontSize: 15, fontWeight: 600, lineHeight: 1.4 }}>{post.text}</p>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                      {post.quizOptions.map((opt, idx) => {
                        let cls = 'story-quiz-opt';
                        if (answeredIndex !== undefined) {
                          if (opt.correct) cls += ' correct';
                          else if (answeredIndex === idx) cls += ' wrong';
                        }
                        return (
                          <button
                            key={idx}
                            type="button"
                            className={cls}
                            onClick={() => setQuizAnswers((prev) => ({ ...prev, [post.id]: idx }))}
                          >
                            <span>{opt.label}</span>
                            {answeredIndex !== undefined && opt.correct && <Check size={14} />}
                          </button>
                        );
                      })}
                    </div>
                    {answeredIndex !== undefined && post.explanation && (
                      <div style={{ fontSize: 12, opacity: 0.92, paddingTop: 4 }}>
                        {post.explanation}
                      </div>
                    )}
                  </div>
                ) : (
                  <>
                    <p className="social-post-text">{post.text}</p>

                    {post.options && (
                      <div className="social-poll-list">
                        {post.options.map((opt, idx) => {
                          const total = post.options.reduce(
                            (acc, o, i) => acc + o.votes + (votedIndex === i ? 8 : 0),
                            0
                          );
                          const votes = opt.votes + (votedIndex === idx ? 8 : 0);
                          const pct = Math.round((votes / total) * 100);
                          return (
                            <button
                              key={idx}
                              type="button"
                              className={`social-poll-opt ${votedIndex === idx ? 'voted' : ''}`}
                              onClick={() => setPollVotes((prev) => ({ ...prev, [post.id]: idx }))}
                            >
                              <span
                                className="social-poll-bar"
                                style={{ width: votedIndex !== undefined ? `${pct}%` : '0%' }}
                              />
                              <span className="social-poll-label">{opt.label}</span>
                              {votedIndex !== undefined && (
                                <span className="social-poll-pct">{pct}%</span>
                              )}
                            </button>
                          );
                        })}
                        <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                          {votedIndex !== undefined
                            ? 'Voto demonstrativo registrado na prévia.'
                            : 'Clique em uma opção para simular o resultado da enquete.'}
                        </span>
                      </div>
                    )}

                    {/* YouTube Live Publication Status Strip (only on Poll cards) */}
                    {isPollCard && (
                      <div className="yt-poll-strip">
                        <div className="yt-poll-strip-row">
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 600 }}>
                            <YouTubeIcon size={15} />
                            <span>YouTube Live</span>
                            <span
                              className={`yt-dot ${ytStatus?.connected && ytStatus?.has_active_live ? 'live' : ''}`}
                              title={ytStatus?.connected ? 'Canal conectado' : 'Desconectado'}
                            />
                          </span>

                          {ytPubStatus === 'publishing' ? (
                            <span className="badge badge-purple">
                              <Loader2 size={11} style={{ animation: 'orbSpin 1s linear infinite' }} />
                              Publicando
                            </span>
                          ) : ytPubStatus === 'published' ? (
                            <span className="badge badge-purple">
                              <CheckCircle2 size={11} />
                              Publicada {ytRecord?.published_at ? `às ${formatPublishedHour(ytRecord.published_at)}` : ''}
                            </span>
                          ) : ytPubStatus === 'closed' ? (
                            <span className="badge">Encerrada</span>
                          ) : ytPubStatus === 'error' ? (
                            <span className="badge" style={{ background: 'var(--danger-bg)', color: 'var(--danger)' }}>
                              <AlertCircle size={11} />
                              Erro
                            </span>
                          ) : (
                            <span className="badge">Pendente</span>
                          )}
                        </div>

                        <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          {ytRecord?.broadcast_title ? (
                            <>
                              <Radio size={11} color="var(--purple-600)" />
                              <span>Destino: <strong>{ytRecord.broadcast_title}</strong></span>
                            </>
                          ) : ytStatus?.has_active_live ? (
                            <>
                              <Radio size={11} color="var(--purple-600)" />
                              <span>Live alvo: <strong>{ytStatus.selected_broadcast_title}</strong></span>
                            </>
                          ) : ytStatus?.connected ? (
                            <span>Aguardando transmissão ao vivo ativa no canal.</span>
                          ) : (
                            <span>Conecte uma conta do YouTube acima para publicar ao vivo.</span>
                          )}
                        </div>

                        {(questionOverLimit || optionsOverLimit) && ytPubStatus !== 'published' && (
                          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                            Validação YouTube (100/35 chars): texto será adaptado automaticamente preservando o sentido ao publicar.
                          </div>
                        )}

                        {ytPubStatus === 'error' && pState.error && (
                          <div style={{ fontSize: 11.5, color: 'var(--danger)' }}>
                            {pState.error}
                          </div>
                        )}
                      </div>
                    )}

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 16,
                        paddingTop: 6,
                        color: 'var(--text-muted)',
                        fontSize: 12,
                      }}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        <Heart size={14} /> 1,2 mil
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        <MessageCircle size={14} /> 184
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        <Send size={14} /> 92
                      </span>
                    </div>
                  </>
                )}
              </div>

              <div className="social-card-footer">
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="response-action-btn"
                    onClick={() => handleCopy(post)}
                  >
                    {copiedId === post.id ? (
                      <Check size={13} color="var(--success)" />
                    ) : (
                      <Copy size={13} />
                    )}
                    <span>{copiedId === post.id ? 'Copiado' : 'Copiar texto'}</span>
                  </button>

                  <button
                    type="button"
                    className={`response-action-btn ${isSaved ? 'saved' : ''}`}
                    onClick={() =>
                      onSaveToLibrary({
                        title: post.text.slice(0, 60),
                        category: 'Conteúdo social',
                        tone: 'Descontraído',
                        duration: post.format,
                        provocation: post.text,
                        sections: post.options
                          ? [{ heading: 'Opções da enquete', items: post.options.map((o) => o.label) }]
                          : post.quizOptions
                          ? [{ heading: 'Alternativas do quiz', items: post.quizOptions.map((o) => o.label) }]
                          : [],
                        tip: `Formato social: ${post.format}`,
                      })
                    }
                  >
                    <Bookmark size={13} fill={isSaved ? 'currentColor' : 'none'} />
                    <span>{isSaved ? 'Salvo' : 'Salvar'}</span>
                  </button>
                </div>

                {isPollCard && (
                  ytPubStatus === 'published' && ytRecord?.youtube_message_id ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span className="badge badge-purple">
                        <CheckCircle2 size={12} />
                        No ar no chat
                      </span>
                      <button
                        type="button"
                        className="btn-secondary"
                        style={{ padding: '6px 11px', fontSize: 12 }}
                        onClick={() =>
                          setEndConfirmModal({
                            postId: post.id,
                            youtubeMessageId: ytRecord.youtube_message_id,
                            recordId: ytRecord.id,
                            questionText: ytRecord.question_text,
                          })
                        }
                      >
                        <StopCircle size={13} color="var(--danger)" />
                        <span>Encerrar enquete</span>
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      className="btn-youtube"
                      disabled={ytPubStatus === 'publishing' || ytBackendOffline}
                      onClick={() => executePublishPoll(post, false)}
                    >
                      {ytPubStatus === 'publishing' ? (
                        <Loader2 size={14} style={{ animation: 'orbSpin 1s linear infinite' }} />
                      ) : (
                        <YouTubeIcon size={16} />
                      )}
                      <span>
                        {ytPubStatus === 'publishing'
                          ? 'Publicando...'
                          : 'Publicar no YouTube'}
                      </span>
                    </button>
                  )
                )}
              </div>
            </article>
          );
        })}
      </div>

      {/* Modal: Active Poll Conflict Confirmation */}
      {conflictModal && (
        <div className="modal-overlay" onClick={() => setConflictModal(null)}>
          <div
            className="modal-card modal-sm"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label="Enquete ativa já existente no chat"
          >
            <div className="modal-header">
              <h2 className="modal-title">Já existe uma enquete ativa</h2>
              <button
                type="button"
                className="modal-close"
                onClick={() => setConflictModal(null)}
                aria-label="Fechar"
              >
                <X size={18} />
              </button>
            </div>
            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                O YouTube Live permite apenas <strong>uma enquete ativa por chat</strong>. A enquete abaixo está aberta no momento:
              </p>
              <div className="response-callout">
                <div className="response-callout-label">Enquete ativa no chat</div>
                <p className="response-callout-text" style={{ fontSize: 13.5 }}>
                  {conflictModal.activePoll?.question_text || 'Enquete em andamento'}
                </p>
              </div>
              <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                Deseja encerrar a enquete anterior e publicar esta nova enquete imediatamente?
              </p>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn-secondary" onClick={() => setConflictModal(null)}>
                Cancelar
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={() => {
                  const targetPost = conflictModal.post;
                  setConflictModal(null);
                  executePublishPoll(targetPost, true);
                }}
              >
                Encerrar anterior e publicar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Confirm End Poll */}
      {endConfirmModal && (
        <div className="modal-overlay" onClick={() => setEndConfirmModal(null)}>
          <div
            className="modal-card modal-sm"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label="Confirmar encerramento da enquete"
          >
            <div className="modal-header">
              <h2 className="modal-title">Encerrar enquete no YouTube?</h2>
              <button
                type="button"
                className="modal-close"
                onClick={() => setEndConfirmModal(null)}
                aria-label="Cancelar"
              >
                <X size={18} />
              </button>
            </div>
            <div className="modal-body">
              <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                Confirmar o encerramento da enquete <strong>“{endConfirmModal.questionText}”</strong> no chat da transmissão ao vivo?
              </p>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn-secondary" onClick={() => setEndConfirmModal(null)}>
                Voltar
              </button>
              <button
                type="button"
                className="btn-danger"
                onClick={() => executeEndPoll(endConfirmModal)}
              >
                Encerrar enquete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
