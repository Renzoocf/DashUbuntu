import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  Check,
  ChevronDown,
  Clock,
  Copy,
  Pause,
  Play,
  Radio,
  Server,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import type { ServerInfo } from '../data/mockData';
import { formatUptime } from '../hooks/useHomelabSimulation';

export type ThemeMode = 'claude' | 'dark' | 'light';

interface StatusHeaderProps {
  serverInfo: ServerInfo;
  isLive: boolean;
  lastTickAt: string;
  pulseTick: number;
  theme: ThemeMode;
  isLogsActive?: boolean;
  onOpenLogs?: () => void;
  onChangeTheme: (theme: ThemeMode) => void;
  onToggleLive: () => void;
  onCopyIp: (ip: string) => void;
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
  isLive,
  lastTickAt,
  pulseTick,
  theme,
  isLogsActive,
  onOpenLogs,
  onChangeTheme,
  onToggleLive,
  onCopyIp,
}) => {
  const [copied, setCopied] = useState(false);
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

  const handleCopy = () => {
    onCopyIp(serverInfo.tailscaleIp);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const activeTheme = THEMES.find((t) => t.id === theme) || THEMES[0];

  return (
    <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-[#09090b]/85 backdrop-blur-xl pt-safe">
      <div className="mx-auto flex max-w-7xl flex-col gap-2.5 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        {/* Left: Hostname + OS + Online Badge */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/[0.08] bg-zinc-900/90">
              <Server className="h-4 w-4 text-emerald-300/80" />
            </div>
            <div className="flex items-center gap-2 min-w-0 flex-wrap">
              <h1 className="truncate text-sm font-semibold tracking-tight text-zinc-100 sm:text-base">
                {serverInfo.hostname}
                <span className="mx-1.5 text-zinc-600">·</span>
                <span className="font-normal text-zinc-400">{serverInfo.os}</span>
              </h1>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-2 py-0.5 text-[11px] font-medium text-emerald-300/90">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-300/90" />
                {serverInfo.status}
              </span>
            </div>
          </div>

          {/* Mobile quick actions: Logs + Live */}
          <div className="flex lg:hidden items-center gap-1.5">
            {onOpenLogs && (
              <button
                type="button"
                onClick={onOpenLogs}
                aria-label="Abrir Logs del Sistema"
                className={`flex h-9 w-9 items-center justify-center rounded-lg border transition active:scale-95 ${
                  isLogsActive
                    ? 'border-emerald-400/30 bg-emerald-400/15 text-emerald-300'
                    : 'border-white/[0.08] bg-zinc-900/80 text-zinc-300'
                }`}
              >
                <Terminal className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onToggleLive}
              aria-label={isLive ? 'Pausar actualización' : 'Reanudar actualización'}
              className="flex h-9 items-center gap-1.5 rounded-lg border border-white/[0.08] bg-zinc-900/80 px-2.5 text-[11px] font-medium text-zinc-300 active:scale-95 transition"
            >
              <Radio
                className={`h-3.5 w-3.5 ${
                  isLive ? 'text-emerald-300/80 animate-pulse' : 'text-zinc-500'
                }`}
              />
              <span>{isLive ? '3s' : 'Pausa'}</span>
            </button>
          </div>
        </div>

        {/* Right: Tailscale IP, Uptime, Live Refresh, Compact Theme Menu */}
        <div className="flex items-center justify-between lg:justify-end gap-1.5 sm:gap-2">
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
            <button
              type="button"
              onClick={handleCopy}
              title="Copiar IP de Tailscale"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/[0.07] bg-zinc-900/70 px-2.5 text-xs text-zinc-300 hover:border-white/15 hover:bg-zinc-800/70 active:scale-95 transition"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-sky-300/75 shrink-0" />
              <span className="font-mono text-zinc-200 tabular-nums truncate">
                {serverInfo.tailscaleIp}
              </span>
              {copied ? (
                <Check className="h-3 w-3 text-emerald-300/90 shrink-0" />
              ) : (
                <Copy className="h-3 w-3 text-zinc-500 shrink-0" />
              )}
            </button>

            <div className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/[0.07] bg-zinc-900/70 px-2.5 text-xs text-zinc-300">
              <Clock className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
              <span className="font-mono text-zinc-200 tabular-nums whitespace-nowrap">
                {formatUptime(serverInfo.uptimeSeconds)}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleLive}
            className="hidden lg:inline-flex items-center gap-2 rounded-lg border border-white/[0.07] bg-zinc-900/70 px-2.5 py-1.5 text-xs text-zinc-300 hover:border-white/15 hover:bg-zinc-800/70 transition"
          >
            <Activity
              key={pulseTick}
              className={`h-3.5 w-3.5 ${
                isLive ? 'text-emerald-300/80' : 'text-zinc-500'
              }`}
            />
            <span>{isLive ? 'En vivo' : 'Pausa'}</span>
            <span className="font-mono text-[11px] text-zinc-500 tabular-nums">
              {lastTickAt}
            </span>
            {isLive ? (
              <Pause className="h-3 w-3 text-zinc-500" />
            ) : (
              <Play className="h-3 w-3 text-emerald-300/80" />
            )}
          </button>

          {/* Compact Swatch Theme Selector */}
          <div className="relative ml-auto lg:ml-0" ref={menuRef}>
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
              <span>{activeTheme.label}</span>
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
                      className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs transition ${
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
