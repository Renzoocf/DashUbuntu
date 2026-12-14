import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Clapperboard,
  Copy,
  Download,
  Eye,
  Film,
  Pause,
  Play,
  Sparkles,
  Terminal,
} from 'lucide-react';
import type { GeneratedEpisode, RenderJob } from '../data/mockData';

interface VideosFiaraPanelProps {
  renderJob: RenderJob;
  renderLogs: string[];
  episodes: GeneratedEpisode[];
  onStartBatch: (count: 1 | 3 | 5 | 10) => void;
  onTogglePause: () => void;
  onPreviewEpisode: (episode: GeneratedEpisode) => void;
  onDownloadEpisode: (episode: GeneratedEpisode) => void;
}

const BATCH_OPTIONS: Array<1 | 3 | 5 | 10> = [1, 3, 5, 10];

export const VideosFiaraPanel: React.FC<VideosFiaraPanelProps> = ({
  renderJob,
  renderLogs,
  episodes,
  onStartBatch,
  onTogglePause,
  onPreviewEpisode,
  onDownloadEpisode,
}) => {
  const [batchSize, setBatchSize] = useState<1 | 3 | 5 | 10>(3);
  const [logsCopied, setLogsCopied] = useState(false);
  const terminalRef = useRef<HTMLDivElement | null>(null);

  const handleCopyRenderLogs = () => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(renderLogs.join('\n')).catch(() => {});
    }
    setLogsCopied(true);
    window.setTimeout(() => setLogsCopied(false), 1800);
  };

  const progressPct = Math.min(
    100,
    Math.round((renderJob.currentFrame / Math.max(1, renderJob.totalFrames)) * 100)
  );

  useEffect(() => {
    if (terminalRef.current) {
      terminalRef.current.scrollTop = terminalRef.current.scrollHeight;
    }
  }, [renderLogs]);

  return (
    <section aria-labelledby="videosfiara-heading" className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Clapperboard className="h-4 w-4 text-emerald-300/80" />
          <h2
            id="videosfiara-heading"
            className="text-xs font-medium uppercase tracking-wider text-zinc-400"
          >
            VideosFiara · Fábrica 3D
          </h2>
        </div>
        <span className="text-[11px] font-mono text-zinc-500">
          {renderJob.fps} fps · 1080×1920
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left: Render Progress + Batch + Terminal */}
        <div className="lg:col-span-7 space-y-3">
          <div className="rounded-2xl border border-white/[0.07] bg-[#111114] p-4 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                      renderJob.isRendering
                        ? 'border-emerald-400/20 bg-emerald-400/10 text-emerald-300/90'
                        : 'border-amber-400/20 bg-amber-400/10 text-amber-300/90'
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        renderJob.isRendering
                          ? 'bg-emerald-300/90 animate-pulse'
                          : 'bg-amber-300/90'
                      }`}
                    />
                    {renderJob.isRendering ? 'Renderizando' : 'En pausa'}
                  </span>
                  <span className="font-mono text-xs text-zinc-500">
                    Lote {Math.min(renderJob.batchCompleted + 1, renderJob.batchTarget)}/
                    {renderJob.batchTarget}
                  </span>
                </div>

                <h3 className="mt-2 text-sm font-semibold text-zinc-100 truncate">
                  {renderJob.episode}{' '}
                  <span className="font-normal text-zinc-400">
                    · {progressPct}%
                  </span>
                </h3>
              </div>

              <button
                type="button"
                onClick={onTogglePause}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.08] bg-zinc-900 px-3 py-1.5 text-xs text-zinc-300 hover:bg-zinc-800 active:scale-95 transition"
              >
                {renderJob.isRendering ? (
                  <>
                    <Pause className="h-3.5 w-3.5 text-amber-300/80" />
                    Pausar
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5 text-emerald-300/80" />
                    Reanudar
                  </>
                )}
              </button>
            </div>

            {/* Progress Bar */}
            <div className="space-y-1.5">
              <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-800">
                <div
                  className="h-full rounded-full bg-emerald-400/75 transition-all duration-500"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] font-mono text-zinc-500 tabular-nums">
                <span>
                  {renderJob.currentFrame.toLocaleString('es-ES')} /{' '}
                  {renderJob.totalFrames.toLocaleString('es-ES')} frames
                </span>
                <span>
                  {renderJob.etaMinutes > 0
                    ? `~${renderJob.etaMinutes}m restantes`
                    : 'Listo'}
                </span>
              </div>
            </div>

            {/* Batch Controls */}
            <div className="pt-3 border-t border-white/[0.06] flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center justify-between sm:justify-start gap-2">
                <span className="text-xs text-zinc-500">Lote:</span>
                <div className="inline-flex rounded-xl border border-white/[0.07] bg-zinc-950 p-1">
                  {BATCH_OPTIONS.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setBatchSize(opt)}
                      className={`min-h-[36px] min-w-[38px] rounded-lg px-2.5 py-1 text-xs font-mono font-medium transition ${
                        batchSize === opt
                          ? 'bg-zinc-200 text-zinc-950'
                          : 'text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => onStartBatch(batchSize)}
                className="inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center gap-1.5 rounded-xl bg-zinc-100 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-white active:scale-[0.98] transition"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Iniciar lote ({batchSize})
              </button>
            </div>
          </div>

          {/* Live Console */}
          <div className="rounded-2xl border border-white/[0.07] bg-[#0a0a0d] overflow-hidden">
            <div className="flex items-center justify-between border-b border-white/[0.05] bg-zinc-900/50 px-3.5 py-2">
              <div className="flex items-center gap-2 text-xs text-zinc-400">
                <Terminal className="h-3.5 w-3.5 text-emerald-300/75" />
                <span>Logs en vivo</span>
              </div>
              <button
                type="button"
                onClick={handleCopyRenderLogs}
                className="inline-flex items-center gap-1 rounded-lg border border-white/[0.08] bg-zinc-900 px-2 py-1 text-[11px] text-zinc-300 hover:bg-zinc-800 active:scale-95 transition"
              >
                {logsCopied ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-300" />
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

            <div
              ref={terminalRef}
              className="terminal-scroll h-44 overflow-y-auto p-3 font-mono text-[11px] leading-relaxed text-zinc-400 space-y-1"
            >
              {renderLogs.map((line, i) => {
                const isOk = line.includes('éxito') || line.includes('listo');
                return (
                  <div
                    key={`${i}-${line.slice(0, 14)}`}
                    className={isOk ? 'text-emerald-300/90' : 'text-zinc-400'}
                  >
                    {line}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Generated Episodes (Clean, low-clutter list) */}
        <div className="lg:col-span-5 rounded-2xl border border-white/[0.07] bg-[#111114] p-4 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Film className="h-4 w-4 text-sky-300/80" />
              <h3 className="text-sm font-medium text-zinc-200">
                Episodios listos
              </h3>
            </div>
            <span className="font-mono text-[11px] text-zinc-500">
              {episodes.length}
            </span>
          </div>

          <div className="space-y-2.5 overflow-y-auto max-h-[430px] terminal-scroll pr-0.5">
            {episodes.map((ep) => (
              <div
                key={ep.id}
                className="rounded-xl border border-white/[0.06] bg-zinc-950/60 p-3 space-y-2.5 hover:border-white/[0.12] transition"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-md bg-emerald-400/10 px-1.5 py-0.5 font-mono text-[11px] font-medium text-emerald-300/90">
                    {ep.filename}
                  </span>
                  <span className="font-mono text-[11px] text-zinc-500">
                    {ep.sizeMb} MB · {ep.duration}
                  </span>
                </div>

                <h4 className="text-xs font-medium text-zinc-200 line-clamp-1">
                  {ep.title}
                </h4>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onPreviewEpisode(ep)}
                    className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/[0.08] bg-zinc-900 py-1.5 text-xs text-zinc-300 hover:bg-zinc-800 active:scale-95 transition"
                  >
                    <Eye className="h-3.5 w-3.5 text-sky-300/80" />
                    Vista previa
                  </button>
                  <button
                    type="button"
                    onClick={() => onDownloadEpisode(ep)}
                    className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/[0.08] bg-zinc-900 py-1.5 text-xs text-zinc-200 hover:bg-zinc-800 active:scale-95 transition"
                  >
                    <Download className="h-3.5 w-3.5 text-emerald-300/80" />
                    Descargar
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
