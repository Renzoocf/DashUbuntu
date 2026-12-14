import React, { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileText,
  Film,
  Pause,
  Play,
  Terminal,
  X,
} from 'lucide-react';
import type {
  GeneratedEpisode,
  HomelabFile,
  HomelabService,
} from '../data/mockData';

interface EpisodePreviewModalProps {
  episode: GeneratedEpisode | null;
  onClose: () => void;
  onDownload: (episode: GeneratedEpisode) => void;
  onCopyCaption: (text: string) => void;
}

export const EpisodePreviewModal: React.FC<EpisodePreviewModalProps> = ({
  episode,
  onClose,
  onDownload,
  onCopyCaption,
}) => {
  const [isPlaying, setIsPlaying] = useState(true);
  const [copied, setCopied] = useState(false);

  if (!episode) return null;

  const fullCaption = `${episode.caption}\n\n${episode.hashtags.join(' ')}`;

  const handleCopy = () => {
    onCopyCaption(fullCaption);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Vista previa de ${episode.filename}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-white/10 bg-[#111114] p-4 sm:p-5 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <Film className="h-4 w-4 text-emerald-400 shrink-0" />
            <h3 className="truncate text-sm font-semibold text-zinc-100">
              {episode.filename} · {episode.resolution}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar vista previa"
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-zinc-100 transition"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Real MP4 Video Player or Simulated 9:16 Preview */}
        {episode.videoUrl ? (
          <div className="mx-auto aspect-[9/16] max-h-[380px] w-full max-w-[230px] overflow-hidden rounded-2xl border border-white/15 bg-black">
            <video
              src={episode.videoUrl}
              controls
              playsInline
              autoPlay
              className="h-full w-full object-contain"
            />
          </div>
        ) : (
          <div
            className={`relative mx-auto aspect-[9/14] max-h-[340px] w-full max-w-[230px] overflow-hidden rounded-2xl border border-white/15 bg-gradient-to-br ${episode.accentColor} flex flex-col justify-between p-4`}
          >
            <div className="flex items-center justify-between text-[10px] font-mono text-zinc-200/90">
              <span className="rounded bg-black/50 px-1.5 py-0.5 backdrop-blur">
                3D RENDER · 30FPS
              </span>
              <span className="rounded bg-black/50 px-1.5 py-0.5 backdrop-blur">
                {episode.duration}
              </span>
            </div>

            <div className="my-auto text-center space-y-2">
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-white/25 bg-black/50 text-white backdrop-blur hover:scale-105 active:scale-95 transition"
                aria-label={isPlaying ? 'Pausar vista previa' : 'Reproducir vista previa'}
              >
                {isPlaying ? (
                  <Pause className="h-5 w-5" />
                ) : (
                  <Play className="h-5 w-5 ml-0.5" />
                )}
              </button>
              <p className="text-[11px] font-medium text-zinc-200 px-2">
                {episode.scenePreview}
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="h-1 w-full overflow-hidden rounded-full bg-white/20">
                <div
                  className={`h-full rounded-full bg-emerald-400 ${
                    isPlaying ? 'w-2/3 animate-pulse' : 'w-1/2'
                  }`}
                />
              </div>
              <p className="text-[10px] text-zinc-300 truncate">
                {episode.title}
              </p>
            </div>
          </div>
        )}

        {/* Caption & Hashtags */}
        <div className="rounded-xl border border-white/[0.08] bg-zinc-950 p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-zinc-400">
              Caption para TikTok / Reels
            </span>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-zinc-900 px-2 py-1 text-[11px] text-zinc-300 hover:bg-zinc-800 transition"
            >
              {copied ? (
                <>
                  <Check className="h-3 w-3 text-emerald-400" />
                  Copiado
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  Copiar
                </>
              )}
            </button>
          </div>
          <p className="text-xs text-zinc-200 leading-relaxed">
            {episode.caption}
          </p>
          <p className="text-[11px] font-mono text-sky-400">
            {episode.hashtags.join(' ')}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-xl border border-white/10 bg-zinc-900 py-2.5 text-xs font-medium text-zinc-300 hover:bg-zinc-800 transition"
          >
            Cerrar
          </button>
          <button
            type="button"
            onClick={() => onDownload(episode)}
            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-zinc-100 py-2.5 text-xs font-semibold text-zinc-950 hover:bg-white transition"
          >
            <Download className="h-3.5 w-3.5" />
            Descargar ({episode.sizeMb} MB)
          </button>
        </div>
      </div>
    </div>
  );
};

interface ServiceLogsModalProps {
  service: HomelabService | null;
  onClose: () => void;
}

export const ServiceLogsModal: React.FC<ServiceLogsModalProps> = ({
  service,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);

  if (!service) return null;

  const handleCopyLogs = () => {
    const text = service.logs.join('\n');
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Logs de ${service.name}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-2xl border border-white/10 bg-[#0d0d10] p-4 sm:p-5 shadow-2xl space-y-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Terminal className="h-4 w-4 text-emerald-400 shrink-0" />
            <h3 className="truncate text-sm font-semibold text-zinc-100">
              Logs · {service.name}
            </h3>
            <span className="hidden sm:inline rounded-md bg-zinc-800 px-2 py-0.5 font-mono text-[11px] text-zinc-400">
              {service.gitBranch} · {service.gitCommit}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-zinc-100 transition"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="terminal-scroll max-h-72 overflow-y-auto rounded-xl border border-white/[0.07] bg-black/70 p-3.5 font-mono text-xs leading-relaxed text-zinc-300 space-y-1.5">
          {service.logs.map((line, idx) => (
            <div key={idx} className="break-all">
              {line}
            </div>
          ))}
        </div>

        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={handleCopyLogs}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-white/10 bg-zinc-900 px-3.5 py-2 text-xs font-medium text-zinc-200 hover:bg-zinc-800 active:scale-95 transition"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-300" />
                Copiado
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copiar logs
              </>
            )}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] rounded-xl bg-zinc-100 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-white transition"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};


interface FilePreviewModalProps {
  file: HomelabFile | null;
  onClose: () => void;
  onDownload: (file: HomelabFile) => void;
}

export const FilePreviewModal: React.FC<FilePreviewModalProps> = ({
  file,
  onClose,
  onDownload,
}) => {
  if (!file) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Vista previa de ${file.name}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-2xl border border-white/10 bg-[#111114] p-4 sm:p-5 shadow-2xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <FileText className="h-4 w-4 text-emerald-400 shrink-0" />
            <h3 className="truncate text-sm font-semibold text-zinc-100">
              {file.name}
            </h3>
            <span className="rounded bg-zinc-800 px-1.5 py-0.5 font-mono text-[10px] text-zinc-300">
              {file.extension}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar vista previa"
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-zinc-100 transition"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="rounded-xl border border-white/[0.06] bg-zinc-950 px-3 py-2 font-mono text-[11px] text-zinc-400 flex flex-wrap items-center justify-between gap-2">
          <span className="truncate">{file.path}</span>
          <span>
            {file.sizeLabel} · {file.modifiedAt}
          </span>
        </div>

        <div className="rounded-xl border border-white/[0.08] bg-black/60 p-4 font-mono text-xs text-zinc-200 leading-relaxed whitespace-pre-wrap max-h-64 overflow-y-auto terminal-scroll">
          {file.previewContent ||
            `Vista previa simulada para ${file.name} (${file.sizeLabel}).`}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-xl border border-white/10 bg-zinc-900 py-2.5 text-xs font-medium text-zinc-300 hover:bg-zinc-800 transition"
          >
            Cerrar
          </button>
          <button
            type="button"
            onClick={() => onDownload(file)}
            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-zinc-100 py-2.5 text-xs font-semibold text-zinc-950 hover:bg-white transition"
          >
            <Download className="h-3.5 w-3.5" />
            Descargar ({file.sizeLabel})
          </button>
        </div>
      </div>
    </div>
  );
};
