import React from 'react';
import { Activity, Check, AlertCircle, XCircle, Square } from 'lucide-react';

const PIPELINE_STEPS = [
  { key: 'awaiting_video', label: 'Aguardando vídeo' },
  { key: 'validating', label: 'Validando arquivo' },
  { key: 'extracting_audio', label: 'Extraindo áudio' },
  { key: 'transcribing', label: 'Transcrevendo' },
  { key: 'analyzing_keywords', label: 'Analisando palavras-chave' },
  { key: 'identifying_moments', label: 'Identificando momentos' },
  { key: 'generating_clips', label: 'Gerando cortes' },
  { key: 'completed', label: 'Finalizado' },
];

const ORDER_MAP = {
  awaiting_video: 0,
  validating: 1,
  extracting_audio: 2,
  transcribing: 3,
  analyzing_keywords: 4,
  identifying_moments: 5,
  generating_clips: 6,
  completed: 7,
};

export default function ProcessingStatusPanel({ job, hasSelectedVideo, onCancel }) {
  const status = job ? job.status : hasSelectedVideo ? 'awaiting_video' : 'awaiting_video';
  const isError = status === 'error';
  const isCancelled = status === 'cancelled';
  const isActive =
    job &&
    !['completed', 'error', 'cancelled', 'awaiting_video'].includes(status);

  const currentIdx = ORDER_MAP[status] ?? 0;
  const hasNumericProgress =
    job && job.progress !== null && job.progress !== undefined && !job.progress_indeterminate;

  return (
    <section className="clip-pipeline-card" aria-label="3. Processamento e transcrição">
      <div className="clip-panel-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <h2 className="clip-panel-title">
            <Activity size={18} color="var(--purple-600)" />
            <span>3. Processamento e transcrição</span>
          </h2>
          {job && (
            <span className={`badge ${isError || isCancelled ? '' : 'badge-purple'}`}>
              {job.step_label}
              {hasNumericProgress ? ` · ${job.progress}%` : ''}
            </span>
          )}
          {!job && (
            <span className="badge">
              {hasSelectedVideo ? 'Pronto para iniciar' : 'Aguardando vídeo'}
            </span>
          )}
        </div>

        {isActive && (
          <button type="button" className="btn-secondary" onClick={onCancel}>
            <Square size={13} />
            <span>Cancelar processamento</span>
          </button>
        )}
      </div>

      <div className="clip-steps-grid">
        {PIPELINE_STEPS.map((step, idx) => {
          let cls = 'clip-step-pill';
          if (isError && idx === currentIdx) {
            cls += ' error';
          } else if (status === 'completed' || (job && idx < currentIdx)) {
            cls += ' done';
          } else if (job && idx === currentIdx) {
            cls += ' current';
          } else if (!job && idx === 0) {
            cls += hasSelectedVideo ? ' done' : ' current';
          }

          return (
            <div key={step.key} className={cls}>
              {cls.includes('done') ? (
                <Check size={13} />
              ) : cls.includes('error') ? (
                <AlertCircle size={13} />
              ) : (
                <span
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: '50%',
                    background: 'currentColor',
                    opacity: 0.75,
                    flexShrink: 0,
                  }}
                />
              )}
              <span>{step.label}</span>
            </div>
          );
        })}
      </div>

      {isActive && (
        <div>
          <div className="clip-progress-track">
            {hasNumericProgress ? (
              <div
                className="clip-progress-fill"
                style={{ width: `${Math.max(2, Math.min(100, job.progress))}%` }}
              />
            ) : (
              <div className="clip-progress-indeterminate" />
            )}
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 6 }}>
            {hasNumericProgress
              ? `Progresso real desta etapa: ${job.progress}% (modelo ${job.model_size} em ${job.device.toUpperCase()})`
              : `Executando "${job.step_label}" localmente sem bloquear a interface...`}
          </div>
        </div>
      )}

      {(isError || isCancelled) && job?.error_message && (
        <div className="yt-compat-alert blocked">
          {isCancelled ? (
            <XCircle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
          ) : (
            <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
          )}
          <span>{job.error_message}</span>
        </div>
      )}
    </section>
  );
}
