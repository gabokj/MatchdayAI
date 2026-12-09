import React, { useState } from 'react';
import {
  Radio,
  RefreshCw,
  LogOut,
  History,
  X,
  AlertTriangle,
  CheckCircle2,
  Link2,
  Server,
} from 'lucide-react';
import YouTubeIcon from './YouTubeIcon';
import { getBackendBaseUrl, setBackendBaseUrl } from '../services/clipStudioApi';

export default function YouTubeLiveBar({
  ytStatus,
  broadcasts,
  history,
  backendOffline,
  loading,
  onConnect,
  onDisconnect,
  onSelectChannel,
  onRefreshBroadcasts,
  onSelectBroadcast,
  onUpdateMatchLabel,
  onEndPollFromHistory,
  onBackendUrlUpdated,
}) {
  const [historyOpen, setHistoryOpen] = useState(false);
  const [matchInput, setMatchInput] = useState(ytStatus?.match_label || '');
  const [editingMatch, setEditingMatch] = useState(false);
  const [serverOpen, setServerOpen] = useState(false);
  const [serverUrl, setServerUrl] = useState(() => getBackendBaseUrl());

  const isConnected = Boolean(ytStatus?.connected);
  const isExpired = ytStatus?.status === 'expired';
  const hasActiveLive = Boolean(ytStatus?.has_active_live);

  const formatTime = (iso) => {
    if (!iso) return '—';
    try {
      return new Date(iso).toLocaleString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return iso;
    }
  };

  return (
    <>
      <section className="yt-live-bar" aria-label="Integração YouTube Live">
        <div className="yt-live-bar-top">
          <div className="yt-live-identity">
            <YouTubeIcon size={20} />
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <strong style={{ fontFamily: 'var(--font-display)', fontSize: 14 }}>
                  YouTube Live · CazéTV
                </strong>
                {backendOffline ? (
                  <span className="badge" style={{ background: 'var(--danger-bg)', color: 'var(--danger)' }}>
                    Backend local offline
                  </span>
                ) : isConnected ? (
                  <span className="badge badge-purple">
                    <span className="yt-dot live" />
                    Conectado{ytStatus.selected_channel_title ? ` · ${ytStatus.selected_channel_title}` : ''}
                  </span>
                ) : isExpired ? (
                  <span className="badge" style={{ background: 'var(--warning-bg)', color: 'var(--warning)' }}>
                    Sessão expirada — reconecte
                  </span>
                ) : (
                  <span className="badge">Não conectado</span>
                )}

                {isConnected && hasActiveLive && (
                  <span className="badge badge-pink">
                    <Radio size={11} />
                    AO VIVO: {ytStatus.selected_broadcast_title}
                  </span>
                )}
              </div>

              {ytStatus?.google_user_email && isConnected && (
                <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 2 }}>
                  Conta autorizada: {ytStatus.google_user_name || ytStatus.google_user_email} ({ytStatus.google_user_email})
                  {ytStatus.match_label ? ` · Partida: ${ytStatus.match_label}` : ''}
                </div>
              )}
            </div>
          </div>

          <div className="yt-live-actions">
            {!backendOffline && (!isConnected || isExpired) && (
              <button
                type="button"
                className="btn-primary"
                style={{ padding: '7px 14px', fontSize: 12.5 }}
                onClick={onConnect}
                disabled={loading}
              >
                <Link2 size={14} />
                <span>{isExpired ? 'Reconectar YouTube' : 'Conectar conta Google / YouTube'}</span>
              </button>
            )}

            {isConnected && (
              <>
                {ytStatus.channels && ytStatus.channels.length > 0 && (
                  <select
                    className="select-field"
                    style={{ width: 'auto', minWidth: 160, padding: '6px 10px', fontSize: 12.5 }}
                    value={ytStatus.selected_channel_id || ''}
                    onChange={(e) => onSelectChannel(e.target.value)}
                    aria-label="Selecionar canal autorizado"
                    disabled={loading}
                  >
                    {ytStatus.channels.map((ch) => (
                      <option key={ch.id} value={ch.id}>
                        Canal: {ch.title}
                      </option>
                    ))}
                  </select>
                )}

                {broadcasts && broadcasts.length > 1 && (
                  <select
                    className="select-field"
                    style={{ width: 'auto', minWidth: 190, padding: '6px 10px', fontSize: 12.5 }}
                    value={ytStatus.selected_broadcast_id || ''}
                    onChange={(e) => {
                      const b = broadcasts.find((item) => item.id === e.target.value);
                      if (b) onSelectBroadcast(b);
                    }}
                    aria-label="Selecionar transmissão ativa"
                    disabled={loading}
                  >
                    {broadcasts.map((b) => (
                      <option key={b.id} value={b.id}>
                        Live: {b.title}
                      </option>
                    ))}
                  </select>
                )}

                <button
                  type="button"
                  className="btn-secondary"
                  style={{ padding: '6px 11px', fontSize: 12.5 }}
                  onClick={() => onRefreshBroadcasts()}
                  disabled={loading}
                  title="Buscar transmissão ao vivo ativa no canal"
                >
                  <RefreshCw size={13} />
                  <span>Atualizar live</span>
                </button>

                <button
                  type="button"
                  className="btn-ghost"
                  style={{ padding: '6px 10px', fontSize: 12.5 }}
                  onClick={() => {
                    setMatchInput(ytStatus.match_label || '');
                    setEditingMatch((v) => !v);
                  }}
                >
                  <span>Partida</span>
                </button>

                <button
                  type="button"
                  className="btn-ghost"
                  style={{ padding: '6px 10px', fontSize: 12.5, color: 'var(--danger)' }}
                  onClick={onDisconnect}
                  disabled={loading}
                  title="Desconectar conta Google/YouTube"
                >
                  <LogOut size={13} />
                  <span>Desconectar</span>
                </button>
              </>
            )}

            <button
              type="button"
              className="btn-secondary"
              style={{ padding: '6px 11px', fontSize: 12.5 }}
              onClick={() => setHistoryOpen(true)}
            >
              <History size={13} />
              <span>Histórico ({history.length})</span>
            </button>

            <button
              type="button"
              className="btn-ghost"
              style={{ padding: '6px 10px', fontSize: 12.5 }}
              onClick={() => setServerOpen((v) => !v)}
              title="Configurar URL do servidor Python"
            >
              <Server size={13} />
              <span>Servidor</span>
            </button>
          </div>
        </div>

        {serverOpen && (
          <form
            style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}
            onSubmit={(e) => {
              e.preventDefault();
              setBackendBaseUrl(serverUrl);
              setServerOpen(false);
              if (onBackendUrlUpdated) onBackendUrlUpdated();
            }}
          >
            <input
              type="url"
              className="input-field"
              style={{ flex: '1 1 240px', padding: '7px 12px', fontSize: 13 }}
              value={serverUrl}
              onChange={(e) => setServerUrl(e.target.value)}
              placeholder="https://seu-backend.onrender.com (ou vazio para local)"
            />
            <button type="submit" className="btn-primary" style={{ padding: '7px 14px', fontSize: 12.5 }}>
              Conectar servidor
            </button>
          </form>
        )}

        {editingMatch && isConnected && (
          <form
            style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}
            onSubmit={(e) => {
              e.preventDefault();
              onUpdateMatchLabel(matchInput);
              setEditingMatch(false);
            }}
          >
            <input
              type="text"
              className="input-field"
              style={{ flex: '1 1 220px', padding: '7px 12px', fontSize: 13 }}
              value={matchInput}
              onChange={(e) => setMatchInput(e.target.value)}
              placeholder="Associar partida do Matchday (ex: Brasil x Argentina · Copa 2027)"
            />
            <button type="submit" className="btn-primary" style={{ padding: '7px 14px', fontSize: 12.5 }}>
              Associar à live
            </button>
          </form>
        )}

        {!backendOffline && ytStatus && !ytStatus.oauth_configured && (
          <div className="yt-inline-notice">
            <AlertTriangle size={14} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>
              Para conectar uma conta real do YouTube, configure <code>YOUTUBE_CLIENT_ID</code> e{' '}
              <code>YOUTUBE_CLIENT_SECRET</code> em <code>backend/.env</code> (consulte{' '}
              <code>docs/YOUTUBE_LIVE_POLLS_SETUP.md</code>).
            </span>
          </div>
        )}

        {!backendOffline && isConnected && !hasActiveLive && (
          <div className="yt-inline-notice warn">
            <AlertTriangle size={14} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>
              {ytStatus.last_error ||
                'Nenhuma transmissão ao vivo ativa com chat disponível foi detectada neste canal. Inicie uma live no YouTube Studio e clique em "Atualizar live".'}
            </span>
          </div>
        )}
      </section>

      {historyOpen && (
        <div className="modal-overlay" onClick={() => setHistoryOpen(false)}>
          <div
            className="modal-card modal-lg"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label="Histórico de enquetes publicadas no YouTube"
          >
            <div className="modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <YouTubeIcon size={18} />
                <h2 className="modal-title">Histórico de enquetes no YouTube Live</h2>
              </div>
              <button
                type="button"
                className="modal-close"
                onClick={() => setHistoryOpen(false)}
                aria-label="Fechar"
              >
                <X size={18} />
              </button>
            </div>

            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {history.length === 0 ? (
                <div className="empty-state" style={{ padding: '32px 18px' }}>
                  <h3>Nenhuma enquete publicada ainda</h3>
                  <p style={{ marginBottom: 0 }}>
                    Toda enquete enviada para o chat ao vivo do YouTube fica registrada aqui com ID da mensagem, canal, transmissão e responsável.
                  </p>
                </div>
              ) : (
                history.map((item) => (
                  <div
                    key={item.id}
                    style={{
                      border: '1px solid var(--border-color)',
                      borderRadius: 'var(--radius-md)',
                      padding: '12px 14px',
                      background: 'var(--bg-secondary)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 6,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                      <strong style={{ fontSize: 13.5 }}>{item.question_text}</strong>
                      <span
                        className={`badge ${
                          item.status === 'published'
                            ? 'badge-purple'
                            : item.status === 'error'
                            ? ''
                            : ''
                        }`}
                        style={
                          item.status === 'error'
                            ? { background: 'var(--danger-bg)', color: 'var(--danger)' }
                            : undefined
                        }
                      >
                        {item.status === 'published' && <CheckCircle2 size={11} />}
                        {item.status === 'published'
                          ? 'Publicada (Ativa)'
                          : item.status === 'closed'
                          ? 'Encerrada'
                          : item.status === 'error'
                          ? 'Erro'
                          : 'Publicando'}
                      </span>
                    </div>

                    <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                      Canal: <strong>{item.channel_title || '—'}</strong> · Live:{' '}
                      <strong>{item.broadcast_title || '—'}</strong> · Operador:{' '}
                      <strong>{item.operator_name}</strong>
                    </div>

                    <div style={{ fontSize: 11.5, color: 'var(--text-muted)', display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                      <span>Publicado em: {formatTime(item.published_at || item.created_at)}</span>
                      {item.closed_at && <span>Encerrado em: {formatTime(item.closed_at)}</span>}
                      {item.youtube_message_id && (
                        <span>ID YouTube: <code>{item.youtube_message_id}</code></span>
                      )}
                    </div>

                    {item.error_message && (
                      <div style={{ fontSize: 12, color: 'var(--danger)' }}>
                        Erro: {item.error_message}
                      </div>
                    )}

                    {item.status === 'published' && item.youtube_message_id && (
                      <div style={{ marginTop: 4 }}>
                        <button
                          type="button"
                          className="btn-secondary"
                          style={{ padding: '5px 10px', fontSize: 12 }}
                          onClick={() => onEndPollFromHistory(item)}
                        >
                          Encerrar enquete no chat
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
