import React, { useEffect, useState } from 'react';
import {
  Clapperboard,
  Cpu,
  FolderOpen,
  LayoutDashboard,
  Layers,
  Sparkles,
  Terminal,
} from 'lucide-react';
import { FileExplorer } from './components/FileExplorer';
import { GeminiChat } from './components/GeminiChat';
import { HardwareMonitor } from './components/HardwareMonitor';
import { LogsView } from './components/LogsView';
import {
  EpisodePreviewModal,
  FilePreviewModal,
  ServiceLogsModal,
} from './components/Modals';
import { ServicesGrid } from './components/ServicesGrid';
import { StatusHeader } from './components/StatusHeader';
import type { ThemeMode } from './components/StatusHeader';
import { ToastContainer } from './components/ToastContainer';
import { VideosFiaraPanel } from './components/VideosFiaraPanel';
import {
  INITIAL_CHAT_MESSAGES,
  INITIAL_FILES,
  INITIAL_FOLDERS,
} from './data/mockData';
import type {
  GeminiChatMessage,
  GeneratedEpisode,
  HomelabFile,
  HomelabService,
  ProposedCommand,
} from './data/mockData';
import { useHomelabSimulation } from './hooks/useHomelabSimulation';

type NavTab =
  | 'resumen'
  | 'servicios'
  | 'videosfiara'
  | 'archivos'
  | 'gemini'
  | 'logs';

const NAV_ITEMS: Array<{
  id: NavTab;
  label: string;
  desktopLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'resumen',
    label: 'Resumen',
    desktopLabel: 'Vista Unificada',
    icon: LayoutDashboard,
  },
  {
    id: 'servicios',
    label: 'Servicios',
    desktopLabel: 'Servicios',
    icon: Layers,
  },
  {
    id: 'videosfiara',
    label: 'Videos',
    desktopLabel: 'VideosFiara 3D',
    icon: Clapperboard,
  },
  {
    id: 'archivos',
    label: 'Archivos',
    desktopLabel: 'Archivos',
    icon: FolderOpen,
  },
  {
    id: 'gemini',
    label: 'Gemini',
    desktopLabel: 'Gemini IA',
    icon: Sparkles,
  },
  {
    id: 'logs',
    label: 'Logs',
    desktopLabel: 'Logs del Sistema',
    icon: Terminal,
  },
];

export function App() {
  const {
    serverInfo,
    hardware,
    services,
    renderJob,
    renderLogs,
    episodes,
    systemLogs,
    toasts,
    isLive,
    backendConnected,
    lastTickAt,
    pulseTick,
    setIsLive,
    pushToast,
    dismissToast,
    handleServiceAction,
    handleStartBatch,
    toggleRenderPause,
  } = useHomelabSimulation();

  const [activeTab, setActiveTab] = useState<NavTab>('resumen');
  const [theme, setTheme] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem('homelabr-theme');
    return saved === 'dark' || saved === 'light' || saved === 'claude'
      ? saved
      : 'claude';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('homelabr-theme', theme);
  }, [theme]);
  const [previewEpisode, setPreviewEpisode] = useState<GeneratedEpisode | null>(
    null
  );
  const [previewFile, setPreviewFile] = useState<HomelabFile | null>(null);
  const [logsService, setLogsService] = useState<HomelabService | null>(null);
  const [chatMessages, setChatMessages] = useState<GeminiChatMessage[]>(
    INITIAL_CHAT_MESSAGES
  );

  const handleCopyIp = (ip: string) => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(ip).catch(() => {});
    }
    pushToast('IP copiada', `${ip} copiada al portapapeles`, 'info');
  };

  const triggerDownload = (url: string, filename: string) => {
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDownloadEpisode = (episode: GeneratedEpisode) => {
    if (backendConnected && episode.videoUrl) {
      triggerDownload(
        `/api/videosfiara/download/${encodeURIComponent(episode.filename)}`,
        episode.filename
      );
      pushToast(`Descargando ${episode.filename}`, `${episode.sizeMb} MB`, 'success');
      return;
    }
    pushToast(
      `Descargando ${episode.filename}`,
      `Archivo MP4 (${episode.sizeMb} MB) · transferencia simulada`,
      'success'
    );
  };

  const handleCopyCaption = (text: string) => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    pushToast('Caption copiado', 'Texto y hashtags listos para pegar', 'info');
  };

  const executeProposedCommand = (cmd: ProposedCommand): string => {
    if (cmd.targetServiceId && cmd.serviceAction) {
      handleServiceAction(cmd.targetServiceId, cmd.serviceAction);
    }
    return cmd.output || `Comando ejecutado correctamente en homelabr.`;
  };

  const handleSendChat = async (
    text: string,
    autonomousMode: boolean,
    backendUrl: string
  ) => {
    const nowTime = new Date().toTimeString().slice(0, 5);
    const userMsg: GeminiChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text,
      timestamp: nowTime,
    };

    setChatMessages((prev) => [...prev, userMsg]);

    const effectiveBackend =
      backendUrl || (backendConnected ? window.location.origin : '');

    if (effectiveBackend) {
      try {
        const res = await fetch(`${effectiveBackend.replace(/\/$/, '')}/api/chat`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: text, autonomousMode }),
        });
        if (res.ok) {
          const data = await res.json();
          const botMsg: GeminiChatMessage = {
            id: `a-${Date.now()}`,
            role: 'assistant',
            text: data.reply || 'Respuesta recibida del servidor.',
            timestamp: nowTime,
            proposedCommand: data.proposedCommand,
          };
          setChatMessages((prev) => [...prev, botMsg]);
          return;
        }
      } catch {
        pushToast(
          'Backend no alcanzable',
          'Usando simulación local como respaldo',
          'warning'
        );
      }
    }

    // Smart local simulation based on prompt intent
    const lower = text.toLowerCase();
    let reply = '';
    let proposedCommand: ProposedCommand | undefined;

    if (lower.includes('reiniciar') || lower.includes('videosfiara')) {
      proposedCommand = {
        id: `cmd-${Date.now()}`,
        command: 'sudo systemctl restart videos-fiara.service',
        description: 'Reiniciar el servicio VideosFiara · Fábrica 3D',
        risk: 'cambio',
        status: autonomousMode ? 'executed' : 'pending',
        targetServiceId: 'videos-fiara',
        serviceAction: 'restart',
        output:
          '● videos-fiara.service - VideosFiara 3D Render Pipeline\n   Active: active (running) since just now; 120ms ago\n   Memory: 1.9G · SwiftShader WebGL2 ready',
      };
      reply = autonomousMode
        ? 'He reiniciado **VideosFiara · Fábrica 3D** automáticamente en `homelabr`.'
        : 'Puedo reiniciar el servicio **VideosFiara · Fábrica 3D** ahora mismo. Confirma el comando para aplicarlo en `homelabr`:';
    } else if (lower.includes('git') || lower.includes('pull') || lower.includes('pos')) {
      proposedCommand = {
        id: `cmd-${Date.now()}`,
        command: 'cd /srv/homelabr/fiara-pos && git pull origin main && docker compose up -d --build',
        description: 'Actualizar API Fiara POS desde Git',
        risk: 'cambio',
        status: autonomousMode ? 'executed' : 'pending',
        targetServiceId: 'fiara-pos-api',
        serviceAction: 'pull',
        output:
          'Updating 4a91c2b..c73e91a\nFast-forward\n 3 files changed, 42 insertions(+), 8 deletions(-)\nContainer fiara-pos-api Recreated & Healthy',
      };
      reply = autonomousMode
        ? 'Actualicé **API Fiara POS** con `git pull` y recargué el contenedor.'
        : 'Tengo listo el comando para hacer `git pull` en **API Fiara POS** y reconstruir el contenedor. ¿Lo ejecuto?';
    } else if (lower.includes('disco') || lower.includes('df')) {
      proposedCommand = {
        id: `cmd-${Date.now()}`,
        command: 'df -h / && du -sh /srv/homelabr/*',
        description: 'Consultar uso real de disco NVMe',
        risk: 'lectura',
        status: autonomousMode ? 'executed' : 'pending',
        output: `Filesystem      Size  Used Avail Use% Mounted on\n/dev/nvme0n1p2   53G   ${hardware.disk.usedGb.toFixed(1)}G   ${(hardware.disk.totalGb - hardware.disk.usedGb).toFixed(1)}G  35% /\n1.4G  /srv/homelabr/videos-fiara\n143M  /srv/homelabr/backups`,
      };
      reply = autonomousMode
        ? 'Aquí tienes el uso actual del disco NVMe en `homelabr`:'
        : 'Voy a inspeccionar el espacio en disco de `/` y `/srv/homelabr`. Aprueba la lectura:';
    } else {
      proposedCommand = {
        id: `cmd-${Date.now()}`,
        command: 'uptime && free -h && sensors | head -n 6',
        description: 'Diagnóstico rápido de CPU, RAM y temperaturas',
        risk: 'lectura',
        status: autonomousMode ? 'executed' : 'pending',
        output: `load average: ${hardware.cpu.loadAvg.join(', ')}\nMem: ${hardware.ram.totalGb}Gi total, ${hardware.ram.usedGb.toFixed(1)}Gi used, ${hardware.ram.cachedGb}Gi buff/cache\nCPU Package: +${hardware.temperatures.cpuCelsius}.0°C | NVMe: +${hardware.temperatures.nvmeCelsius}.0°C`,
      };
      reply = autonomousMode
        ? `Diagnóstico ejecutado: CPU al **${hardware.cpu.usagePercent.toFixed(1)}%**, RAM **${hardware.ram.usedGb.toFixed(1)}/${hardware.ram.totalGb} GB** y temperatura CPU en **${hardware.temperatures.cpuCelsius}°C**. Todo estable.`
        : 'Puedo correr un diagnóstico rápido de carga, memoria y sensores térmicos en `homelabr`.';
    }

    if (autonomousMode && proposedCommand) {
      executeProposedCommand(proposedCommand);
    }

    window.setTimeout(() => {
      setChatMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: reply,
          timestamp: nowTime,
          proposedCommand,
        },
      ]);
    }, 320);
  };

  const handleApproveCommand = async (messageId: string) => {
    const msg = chatMessages.find((m) => m.id === messageId);
    if (!msg?.proposedCommand) return;

    if (backendConnected) {
      try {
        const res = await fetch('/api/execute', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ command: msg.proposedCommand.command }),
        });
        const data = await res.json();
        setChatMessages((prev) =>
          prev.map((m) =>
            m.id === messageId && m.proposedCommand
              ? {
                  ...m,
                  proposedCommand: {
                    ...m.proposedCommand,
                    status: 'executed',
                    output: data.output || data.error || 'Ejecutado.',
                  },
                }
              : m
          )
        );
        return;
      } catch {
        pushToast('Error al ejecutar', 'No se pudo conectar con /api/execute', 'error');
      }
    }

    setChatMessages((prev) =>
      prev.map((m) => {
        if (m.id !== messageId || !m.proposedCommand) return m;
        executeProposedCommand(m.proposedCommand);
        return {
          ...m,
          proposedCommand: { ...m.proposedCommand, status: 'executed' },
        };
      })
    );
  };

  const handleRejectCommand = (messageId: string) => {
    setChatMessages((prev) =>
      prev.map((m) => {
        if (m.id !== messageId || !m.proposedCommand) return m;
        return {
          ...m,
          proposedCommand: { ...m.proposedCommand, status: 'rejected' },
        };
      })
    );
    pushToast('Comando rechazado', 'No se aplicaron cambios en el servidor', 'info');
  };

  const runningCount = services.filter((s) => s.status === 'Corriendo').length;
  const renderPct = Math.min(
    100,
    Math.round((renderJob.currentFrame / Math.max(1, renderJob.totalFrames)) * 100)
  );

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100 flex flex-col">
      <StatusHeader
        serverInfo={serverInfo}
        isLive={isLive}
        lastTickAt={lastTickAt}
        pulseTick={pulseTick}
        theme={theme}
        isLogsActive={activeTab === 'logs'}
        onOpenLogs={() => {
          setActiveTab((prev) => (prev === 'logs' ? 'resumen' : 'logs'));
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onChangeTheme={setTheme}
        onToggleLive={() => setIsLive((v) => !v)}
        onCopyIp={handleCopyIp}
      />

      <div className="mx-auto flex w-full max-w-7xl flex-1">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex lg:w-56 lg:shrink-0 lg:flex-col lg:justify-between border-r border-white/[0.06] px-3 py-5">
          <div className="space-y-5">
            <nav aria-label="Navegación principal" className="space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition ${
                      isActive
                        ? 'bg-zinc-900 text-zinc-100 border border-white/[0.08]'
                        : 'text-zinc-400 hover:bg-zinc-900/40 hover:text-zinc-200 border border-transparent'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon
                        className={`h-4 w-4 ${
                          isActive ? 'text-emerald-300/85' : 'text-zinc-500'
                        }`}
                      />
                      {item.desktopLabel}
                    </span>
                    {item.id === 'servicios' && (
                      <span className="rounded-md bg-zinc-800/80 px-1.5 py-0.5 font-mono text-[10px] text-zinc-400">
                        {runningCount}
                      </span>
                    )}
                    {item.id === 'videosfiara' && renderJob.isRendering && (
                      <span className="rounded-md bg-emerald-400/10 px-1.5 py-0.5 font-mono text-[10px] text-emerald-300/85">
                        {renderPct}%
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Quick Sidebar Summary */}
            <div className="rounded-2xl border border-white/[0.06] bg-[#111114] p-3.5 space-y-2">
              <div className="flex items-center gap-2 text-[11px] font-medium text-zinc-400">
                <Cpu className="h-3.5 w-3.5 text-emerald-300/80" />
                <span>Resumen rápido</span>
              </div>
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-zinc-500">CPU</span>
                  <span className="font-mono text-zinc-200 tabular-nums">
                    {hardware.cpu.usagePercent.toFixed(1)}%
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500">RAM</span>
                  <span className="font-mono text-zinc-200 tabular-nums">
                    {hardware.ram.usedGb.toFixed(1)}/{hardware.ram.totalGb} GB
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500">Temp</span>
                  <span className="font-mono text-emerald-300/85 tabular-nums">
                    {hardware.temperatures.cpuCelsius}°C
                  </span>
                </div>
              </div>
            </div>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 min-w-0 px-4 py-5 pb-24 sm:px-6 lg:pb-8 space-y-7">
          {/* Mobile: Tab-scoped views; Desktop: Unified on 'resumen' or focused tab */}
          {activeTab === 'resumen' && (
            <>
              <HardwareMonitor hardware={hardware} />

              {/* On desktop unified view, show both VideosFiara & Services; on mobile, show compact quick jump or full sections */}
              <div className="space-y-7">
                <VideosFiaraPanel
                  renderJob={renderJob}
                  renderLogs={renderLogs}
                  episodes={episodes}
                  onStartBatch={handleStartBatch}
                  onTogglePause={toggleRenderPause}
                  onPreviewEpisode={setPreviewEpisode}
                  onDownloadEpisode={handleDownloadEpisode}
                />

                <ServicesGrid
                  services={services}
                  onAction={handleServiceAction}
                  onViewLogs={setLogsService}
                />
              </div>
            </>
          )}

          {activeTab === 'servicios' && (
            <ServicesGrid
              services={services}
              onAction={handleServiceAction}
              onViewLogs={setLogsService}
            />
          )}

          {activeTab === 'videosfiara' && (
            <VideosFiaraPanel
              renderJob={renderJob}
              renderLogs={renderLogs}
              episodes={episodes}
              onStartBatch={handleStartBatch}
              onTogglePause={toggleRenderPause}
              onPreviewEpisode={setPreviewEpisode}
              onDownloadEpisode={handleDownloadEpisode}
            />
          )}

          {activeTab === 'archivos' && (
            <FileExplorer
              folders={INITIAL_FOLDERS}
              files={INITIAL_FILES}
              backendConnected={backendConnected}
              onPreviewFile={async (file) => {
                if (backendConnected) {
                  try {
                    const res = await fetch(
                      `/api/files/preview?path=${encodeURIComponent(file.path)}`
                    );
                    const data = await res.json();
                    setPreviewFile({ ...file, previewContent: data.preview });
                    return;
                  } catch {
                    // fallback
                  }
                }
                setPreviewFile(file);
              }}
              onDownloadFile={(file) => {
                if (backendConnected) {
                  triggerDownload(
                    `/api/files/download?path=${encodeURIComponent(file.path)}`,
                    file.name
                  );
                  pushToast(`Descargando ${file.name}`, file.sizeLabel, 'success');
                } else {
                  pushToast(
                    `Descargando ${file.name}`,
                    `${file.sizeLabel} · transferencia simulada desde ${file.path}`,
                    'success'
                  );
                }
              }}
              onSimulateUpload={(folderName) =>
                pushToast(
                  'Subida simulada',
                  `Selecciona archivos para subir a "${folderName}" (requiere API backend)`,
                  'info'
                )
              }
              onSimulateNewFolder={(parentName) =>
                pushToast(
                  'Nueva carpeta',
                  `Carpeta creada en "${parentName}" (simulación)`,
                  'info'
                )
              }
            />
          )}

          {activeTab === 'gemini' && (
            <GeminiChat
              messages={chatMessages}
              hardware={hardware}
              services={services}
              onSendMessage={handleSendChat}
              onApproveCommand={handleApproveCommand}
              onRejectCommand={handleRejectCommand}
            />
          )}

          {activeTab === 'logs' && <LogsView logs={systemLogs} />}
        </main>
      </div>

      {/* Mobile Bottom Native-style Tab Bar (iPhone 13 5-tab ergonomics) */}
      <nav
        aria-label="Navegación móvil"
        className="fixed bottom-0 inset-x-0 z-40 lg:hidden border-t border-white/[0.08] bg-[#09090b]/90 backdrop-blur-xl pb-safe"
      >
        <div className="grid grid-cols-5 px-1.5 pt-1.5">
          {NAV_ITEMS.filter((item) => item.id !== 'logs').map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`relative flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-xl py-1 text-[11px] font-medium transition active:scale-95 ${
                  isActive ? 'text-emerald-300/90' : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span>{item.label}</span>
                {item.id === 'videosfiara' && renderJob.isRendering && (
                  <span className="absolute top-1.5 right-4 h-1.5 w-1.5 rounded-full bg-emerald-300/80 animate-pulse" />
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Modals & Toasts */}
      <EpisodePreviewModal
        episode={previewEpisode}
        onClose={() => setPreviewEpisode(null)}
        onDownload={handleDownloadEpisode}
        onCopyCaption={handleCopyCaption}
      />

      <FilePreviewModal
        file={previewFile}
        onClose={() => setPreviewFile(null)}
        onDownload={(file) => {
          if (backendConnected) {
            triggerDownload(
              `/api/files/download?path=${encodeURIComponent(file.path)}`,
              file.name
            );
            pushToast(`Descargando ${file.name}`, file.sizeLabel, 'success');
          } else {
            pushToast(
              `Descargando ${file.name}`,
              `${file.sizeLabel} · transferencia simulada`,
              'success'
            );
          }
        }}
      />

      <ServiceLogsModal
        service={logsService}
        onClose={() => setLogsService(null)}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default App;
