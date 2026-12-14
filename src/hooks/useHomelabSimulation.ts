import { useCallback, useEffect, useState } from 'react';
import {
  INITIAL_EPISODES,
  INITIAL_HARDWARE_METRICS,
  INITIAL_RENDER_JOB,
  INITIAL_RENDER_LOGS,
  INITIAL_SERVER_INFO,
  INITIAL_SERVICES,
  INITIAL_SYSTEM_LOGS,
} from '../data/mockData';
import type {
  GeneratedEpisode,
  HardwareMetrics,
  HomelabService,
  RenderJob,
  ServerInfo,
  SystemLogEntry,
} from '../data/mockData';

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant: 'success' | 'info' | 'warning' | 'error';
}

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

function formatNowTime(): string {
  const d = new Date();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

export function formatUptime(totalSeconds: number): string {
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  return `${days}d ${hours}h ${mins}m`;
}

export function useHomelabSimulation() {
  const [serverInfo, setServerInfo] = useState<ServerInfo>(INITIAL_SERVER_INFO);
  const [hardware, setHardware] = useState<HardwareMetrics>(INITIAL_HARDWARE_METRICS);
  const [services, setServices] = useState<HomelabService[]>(INITIAL_SERVICES);
  const [renderJob, setRenderJob] = useState<RenderJob>(INITIAL_RENDER_JOB);
  const [renderLogs, setRenderLogs] = useState<string[]>(INITIAL_RENDER_LOGS);
  const [episodes, setEpisodes] = useState<GeneratedEpisode[]>(INITIAL_EPISODES);
  const [systemLogs, setSystemLogs] = useState<SystemLogEntry[]>(INITIAL_SYSTEM_LOGS);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [isLive, setIsLive] = useState<boolean>(true);
  const [backendConnected, setBackendConnected] = useState<boolean>(false);
  const [lastTickAt, setLastTickAt] = useState<string>(formatNowTime());
  const [pulseTick, setPulseTick] = useState<number>(0);

  const pushToast = useCallback(
    (title: string, description?: string, variant: ToastItem['variant'] = 'info') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, title, description, variant }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const appendSystemLog = useCallback(
    (source: string, level: SystemLogEntry['level'], message: string) => {
      const entry: SystemLogEntry = {
        id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: formatNowTime(),
        source,
        level,
        message,
      };
      setSystemLogs((prev) => [entry, ...prev].slice(0, 60));
    },
    []
  );

  // Detect real Ubuntu backend on same origin (/api/health)
  useEffect(() => {
    let active = true;
    fetch('/api/health')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.status === 'ok') {
          setBackendConnected(true);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!isLive) return;

    const fetchRealData = async () => {
      try {
        const [metricsRes, servicesRes, logsRes, fiaraRes] = await Promise.all([
          fetch('/api/metrics'),
          fetch('/api/services'),
          fetch('/api/logs'),
          fetch('/api/videosfiara'),
        ]);
        const nowTime = formatNowTime();
        setLastTickAt(nowTime);
        setPulseTick((t) => t + 1);

        if (metricsRes.ok) {
          const m = await metricsRes.json();
          if (m.serverInfo) setServerInfo(m.serverInfo);
          if (m.hardware) {
            setHardware((prev) => ({
              ...m.hardware,
              cpu: {
                ...m.hardware.cpu,
                history: [
                  ...prev.cpu.history.slice(1),
                  { time: nowTime, value: Math.round(m.hardware.cpu.usagePercent) },
                ],
              },
            }));
          }
        }
        if (servicesRes.ok) {
          const s = await servicesRes.json();
          if (Array.isArray(s.services)) setServices(s.services);
        }
        if (logsRes.ok) {
          const l = await logsRes.json();
          if (Array.isArray(l.logs) && l.logs.length > 0) setSystemLogs(l.logs);
        }
        if (fiaraRes.ok) {
          const f = await fiaraRes.json();
          if (f.renderJob) setRenderJob(f.renderJob);
          if (Array.isArray(f.renderLogs)) setRenderLogs(f.renderLogs);
          if (Array.isArray(f.episodes)) setEpisodes(f.episodes);
        }
      } catch {
        // Ignore transient poll errors
      }
    };

    if (backendConnected) {
      fetchRealData();
    }

    const interval = window.setInterval(() => {
      if (backendConnected) {
        fetchRealData();
        return;
      }
      const nowTime = formatNowTime();
      setLastTickAt(nowTime);
      setPulseTick((t) => t + 1);

      // Uptime +3s
      setServerInfo((prev) => ({
        ...prev,
        uptimeSeconds: prev.uptimeSeconds + 3,
      }));

      // Hardware metrics subtle realistic fluctuation
      setHardware((prev) => {
        const cpuDelta = (Math.random() - 0.48) * 6.5;
        const nextCpu = Number(clamp(prev.cpu.usagePercent + cpuDelta, 18, 92).toFixed(1));
        const nextHistory = [
          ...prev.cpu.history.slice(1),
          { time: nowTime, value: Math.round(nextCpu) },
        ];

        const load1 = Number(
          clamp(prev.cpu.loadAvg[0] + (Math.random() - 0.5) * 0.14, 0.45, 4.8).toFixed(2)
        );
        const load5 = Number(
          clamp(prev.cpu.loadAvg[1] + (Math.random() - 0.5) * 0.05, 0.5, 3.8).toFixed(2)
        );

        const ramDelta = (Math.random() - 0.48) * 0.18;
        const nextRamUsed = Number(
          clamp(prev.ram.usedGb + ramDelta, 4.2, prev.ram.totalGb - 2.2).toFixed(1)
        );

        const cpuTempDelta = nextCpu > 65 ? 1 : nextCpu < 40 ? -1 : Math.random() > 0.65 ? (Math.random() > 0.5 ? 1 : -1) : 0;
        const nextCpuTemp = clamp(prev.temperatures.cpuCelsius + cpuTempDelta, 44, 86);
        const nvmeDelta = Math.random() > 0.78 ? (Math.random() > 0.5 ? 1 : -1) : 0;
        const nextNvmeTemp = clamp(prev.temperatures.nvmeCelsius + nvmeDelta, 35, 76);

        return {
          ...prev,
          cpu: {
            ...prev.cpu,
            usagePercent: nextCpu,
            loadAvg: [load1, load5, prev.cpu.loadAvg[2]],
            history: nextHistory,
          },
          ram: {
            ...prev.ram,
            usedGb: nextRamUsed,
          },
          disk: {
            ...prev.disk,
            readMbps: Math.round(clamp(prev.disk.readMbps + (Math.random() - 0.5) * 30, 40, 320)),
            writeMbps: Math.round(clamp(prev.disk.writeMbps + (Math.random() - 0.5) * 20, 18, 180)),
          },
          temperatures: {
            cpuCelsius: nextCpuTemp,
            nvmeCelsius: nextNvmeTemp,
            fanRpm: Math.round(1450 + nextCpuTemp * 10 + (Math.random() - 0.5) * 40),
          },
        };
      });

      // Slight fluctuation on running services
      setServices((prev) =>
        prev.map((svc) => {
          if (svc.status !== 'Corriendo') return svc;
          const cpuJitter = (Math.random() - 0.5) * (svc.id === 'videos-fiara' ? 4.2 : 0.8);
          const ramJitter = Math.round((Math.random() - 0.5) * 14);
          return {
            ...svc,
            cpuPercent: Number(clamp(svc.cpuPercent + cpuJitter, 0.2, 85).toFixed(1)),
            ramMb: Math.max(48, svc.ramMb + ramJitter),
          };
        })
      );

      // Advance VideosFiara render job
      setRenderJob((prev) => {
        if (!prev.isRendering) return prev;
        const frameStep = Math.floor(11 + Math.random() * 8);
        const nextFrame = prev.currentFrame + frameStep;

        if (nextFrame >= prev.totalFrames) {
          const epNumMatch = prev.episode.match(/ep(\d+)/);
          const currentNum = epNumMatch ? parseInt(epNumMatch[1], 10) : 28;
          const nextNum = currentNum + 1;
          const completedFilename = prev.episode;

          const newEpisode: GeneratedEpisode = {
            id: `ep${currentNum}-${Date.now()}`,
            filename: completedFilename,
            title: prev.title,
            sizeMb: Number((25 + Math.random() * 11).toFixed(1)),
            duration: '01:15',
            resolution: '1080×1920',
            createdAt: `Hoy · ${nowTime.slice(0, 5)}`,
            caption: `Nuevo episodio generado automáticamente por VideosFiara 3D en homelabr (${completedFilename}).`,
            hashtags: ['#homelab', '#videosfiara', '#3drender', '#ubuntu', '#automation'],
            accentColor: 'from-emerald-500/30 via-cyan-500/20 to-zinc-900',
            scenePreview: 'Escena 3D renderizada con Three.js + SwiftShader + FFmpeg',
          };

          setEpisodes((eps) => [newEpisode, ...eps]);
          setRenderLogs((logs) => [
            ...logs.slice(-24),
            `[${nowTime}] [ffmpeg] ${completedFilename} exportado con éxito (${newEpisode.sizeMb} MB)`,
          ]);
          appendSystemLog('videos-fiara', 'OK', `${completedFilename} completado y listo para publicar`);
          pushToast('Render completado', `${completedFilename} añadido a la galería`, 'success');

          const nextCompleted = prev.batchCompleted + 1;
          if (nextCompleted < prev.batchTarget) {
            return {
              ...prev,
              episode: `ep${nextNum}.mp4`,
              title: `Episodio automatizado #${nextNum} · Homelab 3D`,
              currentFrame: 42,
              totalFrames: 2100 + Math.floor(Math.random() * 300),
              etaMinutes: 9,
              batchCompleted: nextCompleted,
              isRendering: true,
            };
          }

          return {
            ...prev,
            currentFrame: prev.totalFrames,
            etaMinutes: 0,
            batchCompleted: prev.batchTarget,
            isRendering: false,
          };
        }

        const pct = Math.round((nextFrame / prev.totalFrames) * 100);
        const remainingFrames = prev.totalFrames - nextFrame;
        const fps = Number((4.4 + Math.random() * 0.9).toFixed(1));
        const etaMinutes = Math.max(1, Math.ceil(remainingFrames / (fps * 60)));

        if (Math.random() > 0.45) {
          setRenderLogs((logs) => [
            ...logs.slice(-24),
            `[${nowTime}] [render] Frame ${nextFrame} / ${prev.totalFrames} (${pct}%) · ${fps} fps · ~${etaMinutes}m`,
          ]);
        }

        return {
          ...prev,
          currentFrame: nextFrame,
          fps,
          etaMinutes,
        };
      });
    }, 3000);

    return () => window.clearInterval(interval);
  }, [isLive, backendConnected, appendSystemLog, pushToast]);

  const handleServiceAction = useCallback(
    (
      serviceId: string,
      action: 'start' | 'stop' | 'restart' | 'pull'
    ) => {
      const target = services.find((s) => s.id === serviceId);
      if (!target) return;

      if (backendConnected && action !== 'pull') {
        fetch(`/api/services/${serviceId}/${action}`, { method: 'POST' })
          .then((res) => res.json())
          .then((data) => {
            if (data.ok) {
              pushToast(target.name, data.message || `Acción ${action} ejecutada`, 'success');
            } else {
              pushToast(target.name, data.error || 'Error al ejecutar acción', 'error');
            }
          })
          .catch(() => {
            pushToast(target.name, 'No se pudo contactar con el servidor', 'error');
          });
        return;
      }

      const nowTime = formatNowTime();

      if (action === 'start') {
        setServices((prev) =>
          prev.map((s) =>
            s.id === serviceId
              ? {
                  ...s,
                  status: 'Corriendo',
                  cpuPercent: s.id === 'videos-fiara' ? 39.4 : 2.4,
                  ramMb: s.ramMb < 100 ? 180 : s.ramMb,
                  uptime: '0d 0h',
                  logs: [...s.logs.slice(-6), `[${nowTime}] Servicio iniciado manualmente`],
                }
              : s
          )
        );
        appendSystemLog(target.id, 'OK', `Servicio ${target.name} iniciado`);
        pushToast(`${target.name} iniciado`, `Estado cambiado a Corriendo (${target.port})`, 'success');
      } else if (action === 'stop') {
        setServices((prev) =>
          prev.map((s) =>
            s.id === serviceId
              ? {
                  ...s,
                  status: 'Detenido',
                  cpuPercent: 0,
                  ramMb: 0,
                  uptime: '—',
                  logs: [...s.logs.slice(-6), `[${nowTime}] SIGTERM recibido · proceso detenido`],
                }
              : s
          )
        );
        appendSystemLog(target.id, 'WARN', `Servicio ${target.name} detenido`);
        pushToast(`${target.name} detenido`, 'Proceso terminado limpiamente (SIGTERM)', 'warning');
      } else if (action === 'restart') {
        setServices((prev) =>
          prev.map((s) =>
            s.id === serviceId
              ? {
                  ...s,
                  status: 'Corriendo',
                  uptime: '0d 0h',
                  logs: [...s.logs.slice(-6), `[${nowTime}] Reinicio completado en 1.2s`],
                }
              : s
          )
        );
        appendSystemLog(target.id, 'INFO', `Servicio ${target.name} reiniciado`);
        pushToast(`${target.name} reiniciado`, 'Contenedor/proceso recargado sin errores', 'info');
      } else if (action === 'pull') {
        const fakeHash = Math.random().toString(16).slice(2, 9);
        setServices((prev) =>
          prev.map((s) =>
            s.id === serviceId
              ? {
                  ...s,
                  gitCommit: fakeHash,
                  logs: [
                    ...s.logs.slice(-6),
                    `[${nowTime}] git pull origin ${s.gitBranch} -> Fast-forward (${fakeHash})`,
                  ],
                }
              : s
          )
        );
        appendSystemLog(target.id, 'OK', `Git pull en ${target.name}: ${target.gitBranch} · ${fakeHash}`);
        pushToast(`Git Pull · ${target.name}`, `Actualizado a ${target.gitBranch} (${fakeHash})`, 'success');
      }
    },
    [services, appendSystemLog, pushToast]
  );

  const handleStartBatch = useCallback(
    (count: 1 | 3 | 5 | 10) => {
      if (backendConnected) {
        fetch('/api/videosfiara/batch', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ count }),
        })
          .then((res) => res.json())
          .then((data) => {
            if (data.ok) {
              pushToast(
                `Lote de ${count} iniciado`,
                `Ejecutando ${data.script} en /home/rennzo/VideosFiara`,
                'success'
              );
            } else {
              pushToast('Error al iniciar lote', data.error || 'No se pudo iniciar', 'error');
            }
          })
          .catch(() => {
            pushToast('Error de red', 'No se pudo contactar /api/videosfiara/batch', 'error');
          });
        return;
      }

      const nowTime = formatNowTime();
      const nextNum = 28 + episodes.length - 3 + 1;
      const episodeName = `ep${nextNum}.mp4`;

      setRenderJob({
        episode: episodeName,
        title: `Lote Automatizado · Episodio #${nextNum}`,
        currentFrame: 24,
        totalFrames: 2246,
        etaMinutes: 8,
        fps: 4.8,
        isRendering: true,
        batchTarget: count,
        batchCompleted: 0,
      });

      setRenderLogs((prev) => [
        ...prev.slice(-20),
        `[${nowTime}] [batch] Nuevo lote iniciado: ${count} episodio(s) en cola`,
        `[${nowTime}] [pipeline] Preparando ${episodeName} (1080x1920 @ 30fps)`,
      ]);

      appendSystemLog('videos-fiara', 'INFO', `Lote de ${count} episodio(s) iniciado`);
      pushToast(
        `Lote de ${count} ${count === 1 ? 'episodio' : 'episodios'} iniciado`,
        `Renderizando ${episodeName} en SwiftShader`,
        'success'
      );
    },
    [episodes.length, backendConnected, appendSystemLog, pushToast]
  );

  const toggleRenderPause = useCallback(() => {
    if (backendConnected) {
      fetch('/api/videosfiara/stop', { method: 'POST' })
        .then(() => pushToast('Proceso detenido', 'Se envió SIGTERM a VideosFiara', 'warning'))
        .catch(() => {});
      return;
    }

    setRenderJob((prev) => {
      const nextState = !prev.isRendering;
      const nowTime = formatNowTime();
      setRenderLogs((logs) => [
        ...logs.slice(-24),
        `[${nowTime}] [pipeline] Render ${nextState ? 'reanudado' : 'pausado por el usuario'}`,
      ]);
      pushToast(
        nextState ? 'Render reanudado' : 'Render pausado',
        `${prev.episode} · frame ${prev.currentFrame}/${prev.totalFrames}`,
        nextState ? 'info' : 'warning'
      );
      return { ...prev, isRendering: nextState };
    });
  }, [backendConnected, pushToast]);

  return {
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
  };
}
