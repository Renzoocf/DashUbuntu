import React, { useState } from 'react';
import {
  Bot,
  Box,
  Database,
  Film,
  GitBranch,
  GitPullRequest,
  Layers,
  Play,
  RotateCw,
  ScrollText,
  Square,
} from 'lucide-react';
import type { HomelabService, ServiceStatus } from '../data/mockData';

interface ServicesGridProps {
  services: HomelabService[];
  onAction: (
    serviceId: string,
    action: 'start' | 'stop' | 'restart' | 'pull'
  ) => void;
  onViewLogs: (service: HomelabService) => void;
}

const STATUS_FILTERS: Array<'Todos' | ServiceStatus> = [
  'Todos',
  'Corriendo',
  'En espera',
  'Detenido',
];

function getStatusBadge(status: ServiceStatus) {
  switch (status) {
    case 'Corriendo':
      return {
        pill: 'border-emerald-400/20 bg-emerald-400/10 text-emerald-300/90',
        dot: 'bg-emerald-300/90',
      };
    case 'En espera':
      return {
        pill: 'border-amber-400/20 bg-amber-400/10 text-amber-300/90',
        dot: 'bg-amber-300/90',
      };
    case 'Detenido':
      return {
        pill: 'border-rose-400/20 bg-rose-400/10 text-rose-300/90',
        dot: 'bg-rose-300/90',
      };
  }
}

function getCategoryIcon(category: HomelabService['category']) {
  switch (category) {
    case 'Render':
      return <Film className="h-4 w-4 text-emerald-300/80" />;
    case 'Backend':
      return <Layers className="h-4 w-4 text-sky-300/80" />;
    case 'Database':
      return <Database className="h-4 w-4 text-violet-300/80" />;
    case 'Bot':
      return <Bot className="h-4 w-4 text-amber-300/80" />;
    case 'Infra':
      return <Box className="h-4 w-4 text-zinc-400" />;
  }
}

export const ServicesGrid: React.FC<ServicesGridProps> = ({
  services,
  onAction,
  onViewLogs,
}) => {
  const [filter, setFilter] = useState<'Todos' | ServiceStatus>('Todos');

  const filtered =
    filter === 'Todos'
      ? services
      : services.filter((s) => s.status === filter);

  return (
    <section aria-labelledby="services-heading" className="space-y-3">
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <h2
            id="services-heading"
            className="text-xs font-medium uppercase tracking-wider text-zinc-400"
          >
            Servicios
          </h2>
          <span className="rounded-full bg-zinc-900 px-2 py-0.5 text-[11px] font-mono text-zinc-400">
            {services.filter((s) => s.status === 'Corriendo').length}/{services.length}
          </span>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                filter === f
                  ? 'bg-zinc-200 text-zinc-950'
                  : 'border border-white/[0.06] bg-zinc-900/60 text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map((svc) => {
          const badge = getStatusBadge(svc.status);
          const isRunning = svc.status === 'Corriendo';

          return (
            <article
              key={svc.id}
              className="rounded-2xl border border-white/[0.07] bg-[#111114] p-4 flex flex-col justify-between gap-3.5 hover:border-white/[0.12] transition"
            >
              <div className="space-y-3">
                {/* Header */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/[0.07] bg-zinc-900/80">
                      {getCategoryIcon(svc.category)}
                    </div>
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-medium text-zinc-100">
                        {svc.name}
                      </h3>
                      <p className="truncate text-[11px] font-mono text-zinc-500">
                        <GitBranch className="inline h-3 w-3 mr-1 -mt-0.5" />
                        {svc.gitBranch} · {svc.gitCommit}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium ${badge.pill}`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${badge.dot}`} />
                    {svc.status}
                  </span>
                </div>

                {/* Compact Metrics Row */}
                <div className="flex items-center justify-between rounded-xl bg-zinc-900/50 px-3 py-2 text-xs font-mono text-zinc-400 tabular-nums">
                  <span>CPU {svc.cpuPercent.toFixed(1)}%</span>
                  <span>RAM {svc.ramMb} MB</span>
                  <span className="text-zinc-500">{svc.port}</span>
                </div>
              </div>

              {/* Action Buttons (44px touch targets, zero truncation) */}
              <div className="grid grid-cols-[1.25fr_auto_1fr_1fr] gap-1.5 pt-2 border-t border-white/[0.05]">
                {!isRunning ? (
                  <button
                    type="button"
                    onClick={() => onAction(svc.id, 'start')}
                    className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-emerald-400/20 bg-emerald-400/10 px-2.5 text-xs font-medium text-emerald-200/90 hover:bg-emerald-400/15 active:scale-95 transition whitespace-nowrap"
                  >
                    <Play className="h-3.5 w-3.5 shrink-0" />
                    <span>Iniciar</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onAction(svc.id, 'stop')}
                    className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-rose-400/20 bg-rose-400/10 px-2.5 text-xs font-medium text-rose-200/90 hover:bg-rose-400/15 active:scale-95 transition whitespace-nowrap"
                  >
                    <Square className="h-3 w-3 shrink-0" />
                    <span>Detener</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => onAction(svc.id, 'restart')}
                  className="inline-flex min-h-[42px] min-w-[42px] items-center justify-center rounded-xl border border-white/[0.07] bg-zinc-900/80 px-2.5 text-xs text-zinc-300 hover:bg-zinc-800 active:scale-95 transition"
                  title="Reiniciar"
                  aria-label="Reiniciar"
                >
                  <RotateCw className="h-3.5 w-3.5 shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() => onAction(svc.id, 'pull')}
                  className="inline-flex min-h-[42px] items-center justify-center gap-1 rounded-xl border border-white/[0.07] bg-zinc-900/80 px-2 text-xs text-zinc-300 hover:bg-zinc-800 active:scale-95 transition whitespace-nowrap"
                  title="Git Pull"
                >
                  <GitPullRequest className="h-3.5 w-3.5 shrink-0 text-sky-300/80" />
                  <span>Pull</span>
                </button>

                <button
                  type="button"
                  onClick={() => onViewLogs(svc)}
                  className="inline-flex min-h-[42px] items-center justify-center gap-1 rounded-xl border border-white/[0.07] bg-zinc-900/80 px-2 text-xs text-zinc-300 hover:bg-zinc-800 active:scale-95 transition whitespace-nowrap"
                  title="Ver Logs"
                >
                  <ScrollText className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                  <span>Logs</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
