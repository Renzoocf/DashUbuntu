import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Clock,
  Server,
  Terminal,
} from 'lucide-react';
import type { ServerInfo } from '../data/mockData';
import { formatUptime } from '../hooks/useHomelabSimulation';

export type ThemeMode = 'claude' | 'dark' | 'light';

interface StatusHeaderProps {
  serverInfo: ServerInfo;
  theme: ThemeMode;
  isLogsActive?: boolean;
  onOpenLogs?: () => void;
  onChangeTheme: (theme: ThemeMode) => void;
}

const THEMES: Array<{
  id: ThemeMode;
  label: string;
  dotColor: string;
}> = [
  { id: 'claude', label: 'Claude', dotColor: '#d97757' },
  { id: 'dark', label: 'Oscuro', dotColor: '#3f3f46' },
  { id: 'light', label: 'Claro', dotColor: '#e4e4e7' },
];

export const StatusHeader: React.FC<StatusHeaderProps> = ({
  serverInfo,
  theme,
  isLogsActive,
  onOpenLogs,
  onChangeTheme,
}) => {
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!themeMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setThemeMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [themeMenuOpen]);

  const activeTheme = THEMES.find((t) => t.id === theme) || THEMES[0];

  return (
    <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-[#09090b]/85 backdrop-blur-xl pt-safe">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-2.5 sm:px-6">
        {/* Left: Hostname + OS + Online */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/[0.08] bg-zinc-900/90">
            <Server className="h-4 w-4 text-emerald-300/80" />
          </div>
          <div className="flex items-center gap-2 min-w-0">
            <h1 className="truncate text-sm font-semibold tracking-tight text-zinc-100 sm:text-base">
              {serverInfo.hostname}
              <span className="hidden sm:inline font-normal text-zinc-400">
                {' '}
                · {serverInfo.os}
              </span>
            </h1>
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-2 py-0.5 text-[11px] font-medium text-emerald-300/90">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-300/90" />
              {serverInfo.status}
            </span>
          </div>
        </div>

        {/* Right: Uptime + Theme Switcher (+ Mobile Logs shortcut) */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <div className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/[0.07] bg-zinc-900/70 px-2.5 text-xs text-zinc-300">
            <Clock className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
            <span className="font-mono text-zinc-200 tabular-nums whitespace-nowrap">
              {formatUptime(serverInfo.uptimeSeconds)}
            </span>
          </div>

          {onOpenLogs && (
            <button
              type="button"
              onClick={onOpenLogs}
              aria-label="Abrir Logs del Sistema"
              className={`flex lg:hidden h-9 w-9 items-center justify-center rounded-lg border transition active:scale-95 ${
                isLogsActive
                  ? 'border-emerald-400/30 bg-emerald-400/15 text-emerald-300'
                  : 'border-white/[0.07] bg-zinc-900/70 text-zinc-300'
              }`}
            >
              <Terminal className="h-4 w-4" />
            </button>
          )}

          {/* Compact Swatch Theme Selector */}
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setThemeMenuOpen((o) => !o)}
              aria-label="Cambiar paleta de colores"
              aria-expanded={themeMenuOpen}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/[0.07] bg-zinc-900/70 px-2.5 text-xs text-zinc-300 hover:border-white/15 active:scale-95 transition"
            >
              <span
                className="h-2.5 w-2.5 rounded-full border border-white/20 shrink-0"
                style={{ backgroundColor: activeTheme.dotColor }}
              />
              <span className="hidden sm:inline">{activeTheme.label}</span>
              <ChevronDown className="h-3 w-3 text-zinc-500" />
            </button>

            {themeMenuOpen && (
              <div className="absolute right-0 mt-1.5 w-36 rounded-xl border border-white/[0.08] bg-[#111114] p-1 shadow-xl z-50">
                {THEMES.map((t) => {
                  const selected = t.id === theme;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        onChangeTheme(t.id);
                        setThemeMenuOpen(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs transition ${
                        selected
                          ? 'bg-zinc-800/80 text-zinc-100 font-medium'
                          : 'text-zinc-400 hover:bg-zinc-900/70 hover:text-zinc-200'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 rounded-full border border-white/20"
                          style={{ backgroundColor: t.dotColor }}
                        />
                        {t.label}
                      </span>
                      {selected && (
                        <Check className="h-3 w-3 text-emerald-300/90" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
