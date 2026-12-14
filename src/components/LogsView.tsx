import React, { useState } from 'react';
import { Terminal } from 'lucide-react';
import type { SystemLogEntry } from '../data/mockData';

interface LogsViewProps {
  logs: SystemLogEntry[];
}

const LEVELS: Array<'ALL' | SystemLogEntry['level']> = [
  'ALL',
  'INFO',
  'OK',
  'WARN',
  'ERR',
];

export const LogsView: React.FC<LogsViewProps> = ({ logs }) => {
  const [levelFilter, setLevelFilter] = useState<'ALL' | SystemLogEntry['level']>('ALL');

  const visibleLogs =
    levelFilter === 'ALL'
      ? logs
      : logs.filter((l) => l.level === levelFilter);

  return (
    <section aria-labelledby="logs-heading" className="space-y-3">
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Terminal className="h-4 w-4 text-emerald-400" />
          <h2
            id="logs-heading"
            className="text-xs font-semibold uppercase tracking-wider text-zinc-400"
          >
            Registro del Sistema (journald + Docker)
          </h2>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto">
          {LEVELS.map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setLevelFilter(lvl)}
              className={`rounded-lg px-2.5 py-1 text-xs font-mono font-medium transition ${
                levelFilter === lvl
                  ? 'bg-zinc-100 text-zinc-950'
                  : 'border border-white/[0.08] bg-zinc-900/70 text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {lvl}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-white/[0.08] bg-[#0a0a0d] overflow-hidden">
        <div className="terminal-scroll max-h-[520px] overflow-y-auto divide-y divide-white/[0.04] font-mono text-xs">
          {visibleLogs.map((log) => {
            const levelColor =
              log.level === 'OK'
                ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
                : log.level === 'WARN'
                ? 'text-amber-400 bg-amber-500/10 border-amber-500/20'
                : log.level === 'ERR'
                ? 'text-rose-400 bg-rose-500/10 border-rose-500/20'
                : 'text-sky-400 bg-sky-500/10 border-sky-500/20';

            return (
              <div
                key={log.id}
                className="flex flex-col gap-1 px-4 py-2.5 sm:flex-row sm:items-center sm:gap-3 hover:bg-white/[0.02]"
              >
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-zinc-500 tabular-nums">
                    {log.timestamp}
                  </span>
                  <span
                    className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${levelColor}`}
                  >
                    {log.level}
                  </span>
                  <span className="text-zinc-400 min-w-[96px]">
                    [{log.source}]
                  </span>
                </div>
                <span className="text-zinc-200 break-words">{log.message}</span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
