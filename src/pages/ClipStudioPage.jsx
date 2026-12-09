import React, { useState, useEffect, useCallback } from 'react';
import { Scissors, RefreshCw, Server } from 'lucide-react';
import {
  clipStudioApi,
  getBackendBaseUrl,
  isRemoteHostWithoutBackend,
  setBackendBaseUrl,
} from '../services/clipStudioApi';
import ImportPanel from '../components/clip-studio/ImportPanel';
import AnalysisConfigPanel from '../components/clip-studio/AnalysisConfigPanel';
import ProcessingStatusPanel from '../components/clip-studio/ProcessingStatusPanel';
import TranscriptPanel from '../components/clip-studio/TranscriptPanel';
import MomentsPanel from '../components/clip-studio/MomentsPanel';
import ClipLibraryPanel from '../components/clip-studio/ClipLibraryPanel';
import ClipEditorModal from '../components/clip-studio/ClipEditorModal';
import ExportModal from '../components/clip-studio/ExportModal';
import { ConfirmDeleteModal } from '../components/Modals';

export default function ClipStudioPage({ onNotify }) {
  const [health, setHealth] = useState(null);
  const [backendOffline, setBackendOffline] = useState(false);
  const [backendUrlInput, setBackendUrlInput] = useState(() => getBackendBaseUrl());
  const [showServerConfig, setShowServerConfig] = useState(() => isRemoteHostWithoutBackend());

  const [videos, setVideos] = useState([]);
  const [selectedVideo, setSelectedVideo] = useState(null);

  const [config, setConfig] = useState({
    categories: ['Gols', 'Pênaltis', 'Defesas', 'Polêmicas', 'Frases marcantes'],
    customKeywords: ['É inacreditável!', 'Que golaço!'],
    durationPreset: '30',
    clipDuration: 30,
    marginBefore: 10,
    marginAfter: 20,
    modelSize: 'base',
    device: 'auto',
  });

  const [activeJobId, setActiveJobId] = useState(null);
  const [job, setJob] = useState(null);
  const [transcript, setTranscript] = useState([]);
  const [jobClips, setJobClips] = useState([]);

  // Library state
  const [libraryClips, setLibraryClips] = useState([]);
  const [libCategory, setLibCategory] = useState('Todos');
  const [libSearch, setLibSearch] = useState('');
  const [libSort, setLibSort] = useState('newest');

  // Interactive modals
  const [playingMomentClipId, setPlayingMomentClipId] = useState(null);
  const [editingClip, setEditingClip] = useState(null);
  const [exportingClip, setExportingClip] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadLibrary = useCallback(async () => {
    try {
      const res = await clipStudioApi.listClips({
        category: libCategory,
        search: libSearch,
        sort: libSort,
      });
      setLibraryClips(res.clips || []);
    } catch {}
  }, [libCategory, libSearch, libSort]);

  const loadInitialData = useCallback(async () => {
    try {
      const h = await clipStudioApi.getHealth();
      setHealth(h);
      setBackendOffline(false);

      const vRes = await clipStudioApi.listVideos();
      const list = vRes.videos || [];
      setVideos(list);
      if (list.length > 0 && !selectedVideo) {
        setSelectedVideo(list[0]);
        if (list[0].latest_job_id) {
          setActiveJobId(list[0].latest_job_id);
        }
      }
      await loadLibrary();
    } catch {
      setBackendOffline(true);
    }
  }, [loadLibrary, selectedVideo]);

  useEffect(() => {
    loadInitialData();
  }, []);

  useEffect(() => {
    if (!backendOffline) {
      loadLibrary();
    }
  }, [backendOffline, loadLibrary]);

  // Poll active job cleanly while processing
  useEffect(() => {
    if (!activeJobId || backendOffline) return;
    let cancelled = false;
    let timer = null;

    const fetchJobState = async () => {
      try {
        const res = await clipStudioApi.getJob(activeJobId);
        if (cancelled) return;
        setJob(res.job);
        setTranscript(res.transcript || []);
        setJobClips(res.clips || []);

        const st = res.job?.status;
        if (st && !['completed', 'error', 'cancelled'].includes(st)) {
          timer = setTimeout(fetchJobState, 800);
        } else if (st === 'completed') {
          loadLibrary();
        }
      } catch {}
    };

    fetchJobState();
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [activeJobId, backendOffline, loadLibrary]);

  const isRunning =
    Boolean(job) && !['completed', 'error', 'cancelled'].includes(job.status);

  const handleSelectVideo = (video) => {
    setSelectedVideo(video);
    setPlayingMomentClipId(null);
    if (video?.latest_job_id) {
      setActiveJobId(video.latest_job_id);
    } else {
      setActiveJobId(null);
      setJob(null);
      setTranscript([]);
      setJobClips([]);
    }
  };

  const handleVideoAdded = (video) => {
    setVideos((prev) => [video, ...prev.filter((v) => v.id !== video.id)]);
    setSelectedVideo(video);
    setActiveJobId(null);
    setJob(null);
    setTranscript([]);
    setJobClips([]);
  };

  const handleVideoRemoved = async (video) => {
    try {
      await clipStudioApi.deleteVideo(video.id);
      const remaining = videos.filter((v) => v.id !== video.id);
      setVideos(remaining);
      setSelectedVideo(remaining[0] || null);
      setActiveJobId(remaining[0]?.latest_job_id || null);
      if (!remaining[0]) {
        setJob(null);
        setTranscript([]);
        setJobClips([]);
      }
      await loadLibrary();
      onNotify('Vídeo removido do armazenamento local.');
    } catch (err) {
      onNotify(err.message || 'Erro ao remover vídeo.');
    }
  };

  const handleStartProcessing = async () => {
    if (!selectedVideo || isRunning) return;
    try {
      const res = await clipStudioApi.startJob({
        video_id: selectedVideo.id,
        categories: config.categories,
        custom_keywords: config.customKeywords,
        clip_duration: config.clipDuration,
        margin_before: config.marginBefore,
        margin_after: config.marginAfter,
        model_size: config.modelSize,
        device: config.device,
      });
      setJob(res.job);
      setTranscript([]);
      setJobClips([]);
      setActiveJobId(res.job.id);
      onNotify('Processamento local iniciado.');
    } catch (err) {
      onNotify(err.message || 'Não foi possível iniciar o processamento.');
    }
  };

  const handleCancelJob = async () => {
    if (!activeJobId) return;
    try {
      const res = await clipStudioApi.cancelJob(activeJobId);
      setJob(res.job);
      onNotify('Cancelamento solicitado com segurança.');
    } catch (err) {
      onNotify(err.message || 'Erro ao cancelar processamento.');
    }
  };

  const handleCreateManualClip = async (payload) => {
    try {
      const res = await clipStudioApi.createManualClip(payload);
      setJobClips((prev) => [...prev, res.clip]);
      await loadLibrary();
      onNotify('Corte manual gerado e salvo na biblioteca.');
    } catch (err) {
      onNotify(err.message || 'Erro ao gerar corte manual.');
    }
  };

  const handleUpdateClip = async (clipId, payload) => {
    try {
      const res = await clipStudioApi.updateClip(clipId, payload);
      setJobClips((prev) => prev.map((c) => (c.id === clipId ? res.clip : c)));
      await loadLibrary();
      onNotify('Corte atualizado com sucesso.');
    } catch (err) {
      onNotify(err.message || 'Erro ao atualizar corte.');
    }
  };

  const handleConfirmDeleteClip = async () => {
    if (!deleteTarget) return;
    try {
      await clipStudioApi.deleteClip(deleteTarget.id);
      setJobClips((prev) => prev.filter((c) => c.id !== deleteTarget.id));
      await loadLibrary();
      onNotify('Corte removido da biblioteca.');
    } catch (err) {
      onNotify(err.message || 'Erro ao excluir corte.');
    } finally {
      setDeleteTarget(null);
    }
  };

  const caps = health?.capabilities;

  return (
    <div className="page-wrapper">
      <header className="page-header">
        <div>
          <div className="page-eyebrow">
            <Scissors size={13} />
            <span>Clip Studio</span>
          </div>
          <h1 className="page-title">Cortes Inteligentes</h1>
          <p className="page-subtitle">
            Transcreva localmente em português, identifique momentos por palavras-chave e gere cortes MP4 sem APIs externas.
          </p>
        </div>

        <button
          type="button"
          className="btn-secondary"
          onClick={() => setShowServerConfig((v) => !v)}
        >
          <Server size={15} />
          <span>Servidor Python</span>
        </button>
      </header>

      <div className="clip-studio-stack">
        {/* Local or Remote Processing Service Banner */}
        <div className={`clip-engine-banner ${backendOffline ? 'offline' : ''}`}>
          <div className="clip-engine-info">
            <span className="clip-engine-dot" />
            {backendOffline ? (
              <span>
                <strong>Motor Python desconectado.</strong>{' '}
                {isRemoteHostWithoutBackend() ? (
                  <>Informe abaixo a URL do servidor Python (Render, Railway ou Túnel Cloudflare) para cortar de qualquer lugar.</>
                ) : (
                  <>Inicie o serviço com <code>uvicorn main:app --port 8000</code> na pasta <code>backend/</code> ou conecte um servidor remoto.</>
                )}
              </span>
            ) : (
              <span>
                <strong>Motor ativo{getBackendBaseUrl() ? ` (${getBackendBaseUrl()})` : ' (local)'}:</strong> FFmpeg{' '}
                {caps?.ffmpeg_available ? 'OK' : 'ausente'} · faster-whisper{' '}
                {caps?.faster_whisper_available ? 'OK' : 'ausente'} ·{' '}
                {caps?.cuda_available ? 'GPU CUDA disponível' : 'CPU pronta'} · Live Mode pronto na arquitetura
              </span>
            )}
          </div>

          <button type="button" className="btn-secondary" onClick={loadInitialData} style={{ padding: '6px 12px', fontSize: 12.5 }}>
            <RefreshCw size={13} />
            <span>Verificar conexão</span>
          </button>
        </div>

        {showServerConfig && (
          <div className="clip-panel-card" style={{ padding: 16 }}>
            <label className="form-group-label" htmlFor="clip-backend-url-input">
              URL do motor Python (Render, Railway, VPS, Túnel Cloudflare ou vazio para proxy local)
            </label>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <input
                id="clip-backend-url-input"
                type="url"
                className="input-field"
                style={{ flex: '1 1 260px' }}
                value={backendUrlInput}
                onChange={(e) => setBackendUrlInput(e.target.value)}
                placeholder="https://seu-backend.onrender.com"
              />
              <button
                type="button"
                className="btn-primary"
                onClick={() => {
                  setBackendBaseUrl(backendUrlInput);
                  setShowServerConfig(false);
                  loadInitialData();
                  onNotify('Endereço do serviço atualizado.');
                }}
              >
                Salvar endereço
              </button>
            </div>
          </div>
        )}

        {/* 1. Importação + 2. Configuração */}
        <div className="clip-top-grid">
          <ImportPanel
            videos={videos}
            selectedVideo={selectedVideo}
            onSelectVideo={handleSelectVideo}
            onVideoAdded={handleVideoAdded}
            onVideoRemoved={handleVideoRemoved}
            onNotify={onNotify}
            disabled={isRunning || backendOffline}
          />

          <AnalysisConfigPanel
            config={config}
            onChangeConfig={setConfig}
            onStartProcessing={handleStartProcessing}
            canStart={Boolean(selectedVideo) && !backendOffline}
            isRunning={isRunning}
            capabilities={caps}
          />
        </div>

        {/* 3. Processamento e transcrição */}
        <ProcessingStatusPanel
          job={job}
          hasSelectedVideo={Boolean(selectedVideo)}
          onCancel={handleCancelJob}
        />

        {/* Transcrição visual + Player */}
        <TranscriptPanel
          video={selectedVideo}
          jobId={job?.id}
          segments={transcript}
          onCreateManualClip={handleCreateManualClip}
        />

        {/* 4. Momentos identificados */}
        <MomentsPanel
          clips={jobClips}
          playingClipId={playingMomentClipId}
          onPlayClip={setPlayingMomentClipId}
          onEditClip={setEditingClip}
          onExportClip={setExportingClip}
          onDeleteClip={(clip) =>
            setDeleteTarget({ id: clip.id, title: clip.title })
          }
          jobStatus={job?.status}
        />

        {/* 5. Minha Biblioteca */}
        <ClipLibraryPanel
          clips={libraryClips}
          category={libCategory}
          onChangeCategory={setLibCategory}
          search={libSearch}
          onChangeSearch={setLibSearch}
          sort={libSort}
          onChangeSort={setLibSort}
          onRenameClip={(clipId, newTitle) =>
            handleUpdateClip(clipId, { title: newTitle })
          }
          onEditClip={setEditingClip}
          onExportClip={setExportingClip}
          onDeleteClip={(clip) =>
            setDeleteTarget({ id: clip.id, title: clip.title })
          }
        />
      </div>

      {/* Modals */}
      <ClipEditorModal
        clip={editingClip}
        sourceVideo={
          videos.find((v) => v.id === editingClip?.video_id) || selectedVideo
        }
        onClose={() => setEditingClip(null)}
        onSave={handleUpdateClip}
      />

      <ExportModal
        clip={exportingClip}
        onClose={() => setExportingClip(null)}
        onNotify={onNotify}
      />

      <ConfirmDeleteModal
        target={deleteTarget}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDeleteClip}
      />
    </div>
  );
}
