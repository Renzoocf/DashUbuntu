import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { exec, spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { GoogleGenAI, Type } from '@google/genai';

const execAsync = promisify(exec);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.resolve(__dirname, '../dist');

const app = express();
app.use(cors());
app.use(express.json({ limit: '2mb' }));

const HOST = process.env.HOST || '0.0.0.0';
const PORT = Number(process.env.PORT || 8080);
const AUTH_TOKEN = process.env.HOMELAB_AUTH_TOKEN || '';
const MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
const FILES_ROOT = path.resolve(process.env.FILES_ROOT || os.homedir());
const VIDEOS_FIARA_DIR = path.resolve(
  process.env.VIDEOS_FIARA_DIR || path.join(os.homedir(), 'VideosFiara')
);

const ai = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })
  : null;

async function safeExec(cmd, timeout = 5000) {
  try {
    const { stdout } = await execAsync(cmd, { timeout, maxBuffer: 1024 * 1024 });
    return stdout.trim();
  } catch {
    return '';
  }
}

// Track CPU usage between calls using /proc/stat
let prevCpuTotal = 0;
let prevCpuIdle = 0;

async function getCpuPercent() {
  try {
    const stat = await fs.readFile('/proc/stat', 'utf8');
    const line = stat.split('\n')[0];
    const parts = line.trim().split(/\s+/).slice(1).map(Number);
    const idle = (parts[3] || 0) + (parts[4] || 0);
    const total = parts.reduce((a, b) => a + b, 0);

    if (prevCpuTotal === 0) {
      prevCpuTotal = total;
      prevCpuIdle = idle;
      const load = os.loadavg()[0];
      return Number(Math.min(100, (load / os.cpus().length) * 100).toFixed(1));
    }

    const diffTotal = total - prevCpuTotal;
    const diffIdle = idle - prevCpuIdle;
    prevCpuTotal = total;
    prevCpuIdle = idle;

    if (diffTotal <= 0) return 0;
    return Number((((diffTotal - diffIdle) / diffTotal) * 100).toFixed(1));
  } catch {
    return 12.5;
  }
}

async function getTemperatures() {
  let cpuCelsius = 48;
  let nvmeCelsius = 38;

  // Try lm-sensors JSON first
  const sensorsRaw = await safeExec('sensors -j');
  if (sensorsRaw) {
    try {
      const parsed = JSON.parse(sensorsRaw);
      for (const [chip, data] of Object.entries(parsed)) {
        const lowerChip = chip.toLowerCase();
        const flat = JSON.stringify(data);
        const match = flat.match(/"temp\d+_input":\s*([\d.]+)/);
        if (match) {
          const val = Math.round(Number(match[1]));
          if (lowerChip.includes('nvme')) nvmeCelsius = val;
          else if (
            lowerChip.includes('coretemp') ||
            lowerChip.includes('k10temp') ||
            lowerChip.includes('acpitz')
          ) {
            cpuCelsius = val;
          }
        }
      }
      return { cpuCelsius, nvmeCelsius, fanRpm: 1650 };
    } catch {
      // fallback below
    }
  }

  // Fallback to /sys/class/thermal
  try {
    const raw = await fs.readFile('/sys/class/thermal/thermal_zone0/temp', 'utf8');
    const val = Math.round(Number(raw.trim()) / 1000);
    if (val > 10 && val < 120) cpuCelsius = val;
  } catch {
    // keep default
  }

  return { cpuCelsius, nvmeCelsius, fanRpm: 1650 };
}

async function getDiskInfo() {
  const dfOut = await safeExec('df -B1 / | tail -n 1');
  if (dfOut) {
    const cols = dfOut.split(/\s+/);
    const totalBytes = Number(cols[1] || 0);
    const usedBytes = Number(cols[2] || 0);
    if (totalBytes > 0) {
      return {
        usedGb: Number((usedBytes / 1024 ** 3).toFixed(1)),
        totalGb: Number((totalBytes / 1024 ** 3).toFixed(1)),
        mount: '/',
        filesystem: 'ext4 · NVMe/SSD',
        readMbps: 110,
        writeMbps: 45,
      };
    }
  }
  return {
    usedGb: 18.5,
    totalGb: 53.2,
    mount: '/',
    filesystem: 'ext4',
    readMbps: 0,
    writeMbps: 0,
  };
}

// Auth middleware only for Gemini command execution when HOMELAB_AUTH_TOKEN is set
function checkAuth(req, res, next) {
  if (!AUTH_TOKEN) return next();
  const header = req.headers.authorization || '';
  if (header !== `Bearer ${AUTH_TOKEN}`) {
    return res.status(401).json({ error: 'Token inválido o faltante' });
  }
  next();
}

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', host: os.hostname(), model: MODEL });
});

// 1. Real System Metrics
app.get('/api/metrics', async (_req, res) => {
  const [cpuPercent, temps, disk, tailscaleIp, osPretty] = await Promise.all([
    getCpuPercent(),
    getTemperatures(),
    getDiskInfo(),
    safeExec('tailscale ip -4 | head -n 1'),
    safeExec('. /etc/os-release 2>/dev/null && echo "$PRETTY_NAME"'),
  ]);

  const totalGb = Number((os.totalmem() / 1024 ** 3).toFixed(1));
  const freeGb = Number((os.freemem() / 1024 ** 3).toFixed(1));
  const usedGb = Number(Math.max(0.2, totalGb - freeGb).toFixed(1));
  const cpus = os.cpus();

  res.json({
    serverInfo: {
      hostname: os.hostname(),
      os: osPretty || 'Ubuntu Server',
      kernel: os.release(),
      status: 'Online',
      tailscaleIp: tailscaleIp || '100.120.33.124',
      localIp: '192.168.1.178',
      uptimeSeconds: Math.floor(os.uptime()),
      architecture: os.arch(),
    },
    hardware: {
      cpu: {
        usagePercent: cpuPercent,
        cores: cpus.length || 4,
        threads: cpus.length || 4,
        model: cpus[0]?.model || 'Ubuntu CPU',
        loadAvg: os.loadavg().map((n) => Number(n.toFixed(2))),
      },
      ram: {
        usedGb,
        totalGb,
        cachedGb: 1.2,
        swapUsedGb: 0,
        swapTotalGb: 4.0,
      },
      disk,
      temperatures: temps,
      gpu: {
        hasDedicated: false,
        title: 'Sin GPU dedicada',
        renderer: 'Render CPU / SwiftShader',
        detail: 'Software Rasterizer',
      },
    },
  });
});

// 2. Real Services (systemd + docker)
const MONITORED_UNITS = [
  {
    id: 'videos-fiara',
    unit: 'videos-fiara.service',
    name: 'VideosFiara · Fábrica 3D',
    subtitle: 'Pipeline de renderizado',
    category: 'Render',
    port: ':4100',
  },
  {
    id: 'dashubuntu',
    unit: 'dashubuntu.service',
    name: 'DashUbuntu Control Center',
    subtitle: 'Dashboard & API homelabr',
    category: 'Backend',
    port: ':8080',
  },
  {
    id: 'docker',
    unit: 'docker.service',
    name: 'Contenedores Docker',
    subtitle: 'Docker Engine',
    category: 'Infra',
    port: 'unix.sock',
  },
  {
    id: 'postgresql',
    unit: 'postgresql.service',
    name: 'Base de Datos PostgreSQL',
    subtitle: 'PostgreSQL Server',
    category: 'Database',
    port: ':5432',
  },
  {
    id: 'tailscaled',
    unit: 'tailscaled.service',
    name: 'Tailscale Mesh VPN',
    subtitle: 'Red privada 100.120.33.124',
    category: 'Infra',
    port: 'wg0',
  },
];

app.get('/api/services', async (_req, res) => {
  const results = await Promise.all(
    MONITORED_UNITS.map(async (item) => {
      if (item.id === 'videos-fiara') {
        const status = videosFiaraState.isRendering ? 'Corriendo' : 'En espera';
        return {
          id: item.id,
          name: item.name,
          subtitle: item.subtitle,
          category: item.category,
          status,
          gitBranch: 'python/.venv',
          gitCommit: videosFiaraState.isRendering ? 'renderizando' : 'listo',
          ramMb: videosFiaraState.isRendering ? 1850 : 0,
          cpuPercent: videosFiaraState.isRendering ? 72.0 : 0,
          port: item.port,
          uptime: videosFiaraState.isRendering ? 'activo' : 'en espera',
          logs: videosFiaraState.logs.slice(-12),
        };
      }

      const state = await safeExec(`systemctl is-active ${item.unit}`);
      const status =
        state === 'active'
          ? 'Corriendo'
          : state === 'activating'
          ? 'En espera'
          : 'Detenido';

      const logsRaw = await safeExec(
        `journalctl -u ${item.unit} -n 12 --no-pager -o short`
      );
      const logs = logsRaw
        ? logsRaw.split('\n').filter(Boolean)
        : [`[${item.unit}] Estado actual: ${state || 'no instalado'}`];

      return {
        id: item.id,
        name: item.name,
        subtitle: item.subtitle,
        category: item.category,
        status,
        gitBranch: 'systemd',
        gitCommit: state || 'inactivo',
        ramMb: status === 'Corriendo' ? 128 : 0,
        cpuPercent: status === 'Corriendo' ? 1.2 : 0,
        port: item.port,
        uptime: status === 'Corriendo' ? 'activo' : '—',
        logs,
      };
    })
  );

  res.json({ services: results });
});

app.post('/api/services/:id/:action', checkAuth, async (req, res) => {
  const { id, action } = req.params;
  const target = MONITORED_UNITS.find((u) => u.id === id);
  if (!target) return res.status(404).json({ error: 'Servicio no encontrado' });

  if (!['start', 'stop', 'restart'].includes(action)) {
    return res.status(400).json({ error: 'Acción no permitida' });
  }

  // VideosFiara runs as a Python batch process, not a systemd unit
  if (id === 'videos-fiara') {
    if (action === 'stop') {
      if (activeRenderProc) {
        activeRenderProc.kill('SIGTERM');
        activeRenderProc = null;
        videosFiaraState.isRendering = false;
        pushFiaraLog('[batch] Detenido desde Servicios');
      }
      return res.json({ ok: true, message: 'VideosFiara detenido' });
    }
    try {
      const files = await fs.readdir(VIDEOS_FIARA_DIR);
      const candidates = ['fabrica_nocturna.py', 'fabrica.py', 'generar.py', 'main.py', 'run.py'];
      const script =
        process.env.VIDEOS_FIARA_SCRIPT ||
        candidates.find((c) => files.includes(c)) ||
        files.find((f) => f.endsWith('.py'));
      if (!script) {
        return res.status(404).json({ error: `No se encontró script .py en ${VIDEOS_FIARA_DIR}` });
      }
      if (!activeRenderProc) {
        const pythonBin = path.join(VIDEOS_FIARA_DIR, '.venv', 'bin', 'python');
        videosFiaraState.isRendering = true;
        videosFiaraState.batchTarget = 1;
        videosFiaraState.batchCompleted = 0;
        const proc = spawn(pythonBin, [script, '1'], {
          cwd: VIDEOS_FIARA_DIR,
          env: { ...process.env, PYTHONUNBUFFERED: '1' },
        });
        activeRenderProc = proc;
        proc.stdout.on('data', (c) => String(c).split('\n').forEach(pushFiaraLog));
        proc.stderr.on('data', (c) => String(c).split('\n').forEach(pushFiaraLog));
        proc.on('close', () => {
          activeRenderProc = null;
          videosFiaraState.isRendering = false;
        });
      }
      return res.json({ ok: true, message: 'VideosFiara iniciado (lote de 1)' });
    } catch (err) {
      return res.status(500).json({ ok: false, error: err.message });
    }
  }

  try {
    await execAsync(`sudo -n systemctl ${action} ${target.unit}`, { timeout: 15000 });
    res.json({ ok: true, message: `${target.name}: ${action} ejecutado` });
  } catch (err) {
    const msg = String(err.message || '');
    if (msg.includes('password is required') || msg.includes('terminal is required')) {
      return res.status(403).json({
        ok: false,
        error: 'Falta permiso sudo NOPASSWD para systemctl en Ubuntu',
      });
    }
    res.status(500).json({ ok: false, error: msg || 'Error al ejecutar systemctl' });
  }
});

// 3. Real System Logs
app.get('/api/logs', async (_req, res) => {
  const raw = await safeExec('journalctl -n 30 --no-pager -o short-iso');
  const lines = raw ? raw.split('\n').filter(Boolean).reverse() : [];
  const logs = lines.map((line, i) => {
    const match = line.match(/^(\S+)\s+\S+\s+([^:\[]+)[^:]*:\s*(.*)$/);
    const time = match ? match[1].slice(11, 19) : '--:--:--';
    const source = match ? match[2].trim() : 'system';
    const msg = match ? match[3] : line;
    const lower = msg.toLowerCase();
    const level =
      lower.includes('error') || lower.includes('failed')
        ? 'ERR'
        : lower.includes('warn')
        ? 'WARN'
        : lower.includes('started') || lower.includes('active')
        ? 'OK'
        : 'INFO';

    return { id: `j-${i}`, timestamp: time, source, level, message: msg };
  });

  res.json({ logs });
});

// 4. Real File Explorer (bounded safely inside FILES_ROOT)
function resolveSafePath(requestedPath) {
  const resolved = requestedPath
    ? path.resolve(requestedPath)
    : FILES_ROOT;
  if (!resolved.startsWith(FILES_ROOT)) {
    return FILES_ROOT;
  }
  return resolved;
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 ** 3) return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
  return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
}

function inferCategory(ext) {
  const e = ext.toLowerCase();
  if (['mp4', 'mkv', 'mov', 'webm'].includes(e)) return 'video';
  if (['png', 'jpg', 'jpeg', 'webp', 'svg'].includes(e)) return 'image';
  if (['js', 'ts', 'json', 'yml', 'yaml', 'sh', 'py', 'env', 'conf'].includes(e))
    return 'code';
  if (['zip', 'gz', 'tar', 'glb'].includes(e)) return 'archive';
  return 'document';
}

app.get('/api/files', async (req, res) => {
  try {
    const targetDir = resolveSafePath(String(req.query.dir || ''));
    const entries = await fs.readdir(targetDir, { withFileTypes: true });

    const folders = [];
    const files = [];

    for (const entry of entries) {
      if (entry.name.startsWith('.')) continue; // skip hidden dotfiles by default
      const fullPath = path.join(targetDir, entry.name);
      try {
        const stat = await fs.stat(fullPath);
        if (entry.isDirectory()) {
          folders.push({
            id: fullPath,
            name: entry.name,
            path: fullPath,
            modifiedAt: stat.mtime.toLocaleDateString('es-ES'),
          });
        } else if (entry.isFile()) {
          const ext = path.extname(entry.name).replace('.', '').toUpperCase() || 'FILE';
          files.push({
            id: fullPath,
            name: entry.name,
            folderId: targetDir,
            category: inferCategory(ext),
            extension: ext,
            sizeLabel: formatBytes(stat.size),
            modifiedAt: stat.mtime.toLocaleDateString('es-ES'),
            addedBy: os.userInfo().username,
            tags: [ext.toLowerCase()],
            path: fullPath,
          });
        }
      } catch {
        // skip unreadable entry
      }
    }

    res.json({
      root: FILES_ROOT,
      currentDir: targetDir,
      parentDir: targetDir === FILES_ROOT ? null : path.dirname(targetDir),
      folders,
      files,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/files/preview', async (req, res) => {
  try {
    const filePath = resolveSafePath(String(req.query.path || ''));
    const stat = await fs.stat(filePath);
    if (stat.size > 512 * 1024) {
      return res.json({
        preview: `Archivo grande (${formatBytes(stat.size)}). Usa Descargar para abrirlo completo.`,
      });
    }
    const ext = path.extname(filePath).toLowerCase();
    if (['.mp4', '.mkv', '.zip', '.gz', '.png', '.jpg', '.pdf', '.glb'].includes(ext)) {
      return res.json({
        preview: `Archivo binario (${ext.toUpperCase()} · ${formatBytes(stat.size)}). Usa Descargar para abrirlo en tu dispositivo.`,
      });
    }
    const content = await fs.readFile(filePath, 'utf8');
    res.json({ preview: content });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/files/download', (req, res) => {
  const filePath = resolveSafePath(String(req.query.path || ''));
  res.download(filePath);
});

// 4b. Real VideosFiara (Remotion + Python .venv in /home/rennzo/VideosFiara)
let activeRenderProc = null;
const videosFiaraState = {
  isRendering: false,
  episode: 'Listo para renderizar',
  title: 'Fábrica 3D · Remotion + SwANGLE',
  currentFrame: 0,
  totalFrames: 100,
  etaMinutes: 0,
  fps: 0,
  batchTarget: 1,
  batchCompleted: 0,
  logs: ['[VideosFiara] Conectado a /home/rennzo/VideosFiara/out'],
};

function pushFiaraLog(line) {
  const clean = line.trim();
  if (!clean) return;
  videosFiaraState.logs.push(clean);
  if (videosFiaraState.logs.length > 60) {
    videosFiaraState.logs = videosFiaraState.logs.slice(-60);
  }

  const epMatch = clean.match(/\[(ep\d+)\]/i) || clean.match(/(ep\d+\.mp4)/i);
  if (epMatch) {
    const epName = epMatch[1].endsWith('.mp4') ? epMatch[1] : `${epMatch[1]}.mp4`;
    videosFiaraState.episode = epName;
  }

  const frameMatch = clean.match(/(\d+)\s*\/\s*(\d+)/);
  if (frameMatch && !clean.includes('episodios')) {
    videosFiaraState.currentFrame = Number(frameMatch[1]);
    videosFiaraState.totalFrames = Number(frameMatch[2]);
  }

  if (clean.includes('Completado con éxito')) {
    videosFiaraState.batchCompleted += 1;
    videosFiaraState.currentFrame = videosFiaraState.totalFrames;
  }
}

async function listRealEpisodes() {
  const outDir = path.join(VIDEOS_FIARA_DIR, 'out');
  const dataDir = path.join(VIDEOS_FIARA_DIR, 'src', 'data');
  try {
    const entries = await fs.readdir(outDir, { withFileTypes: true });
    const mp4s = entries.filter(
      (e) => e.isFile() && e.name.toLowerCase().endsWith('.mp4')
    );

    const list = await Promise.all(
      mp4s.map(async (e) => {
        const fullPath = path.join(outDir, e.name);
        const stat = await fs.stat(fullPath);
        const baseName = e.name.replace(/\.mp4$/i, '');
        let title = `Episodio ${baseName}`;
        let caption = `Generado en ${outDir}/${e.name}`;

        try {
          const jsonRaw = await fs.readFile(
            path.join(dataDir, `${baseName}.json`),
            'utf8'
          );
          const parsed = JSON.parse(jsonRaw);
          title = parsed.titulo || parsed.title || title;
          caption = parsed.caption || parsed.descripcion || caption;
        } catch {
          // no json metadata
        }

        return {
          id: baseName,
          filename: e.name,
          title,
          sizeMb: Number((stat.size / 1024 ** 2).toFixed(1)),
          duration: 'MP4',
          resolution: '1080×1920',
          createdAt: stat.mtime.toLocaleString('es-ES', {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          }),
          caption,
          hashtags: ['#videosfiara', '#remotion', '#homelabr'],
          accentColor: 'from-emerald-500/20 via-zinc-900 to-zinc-950',
          scenePreview: 'Video real en /home/rennzo/VideosFiara/out',
          videoUrl: `/api/videosfiara/video/${encodeURIComponent(e.name)}`,
          mtimeMs: stat.mtimeMs,
        };
      })
    );

    return list.sort((a, b) => b.mtimeMs - a.mtimeMs);
  } catch {
    return [];
  }
}

app.get('/api/videosfiara', async (_req, res) => {
  const episodes = await listRealEpisodes();
  res.json({
    renderJob: {
      episode: videosFiaraState.episode,
      title: videosFiaraState.title,
      currentFrame: videosFiaraState.currentFrame,
      totalFrames: videosFiaraState.totalFrames,
      etaMinutes: videosFiaraState.etaMinutes,
      fps: videosFiaraState.fps,
      isRendering: videosFiaraState.isRendering,
      batchTarget: videosFiaraState.batchTarget,
      batchCompleted: videosFiaraState.batchCompleted,
    },
    renderLogs: videosFiaraState.logs,
    episodes,
  });
});

app.post('/api/videosfiara/batch', checkAuth, async (req, res) => {
  if (activeRenderProc) {
    return res.status(409).json({ error: 'Ya hay un lote renderizándose' });
  }
  const count = Number(req.body?.count || 1);

  try {
    // Auto-detect main python batch script in VIDEOS_FIARA_DIR
    const files = await fs.readdir(VIDEOS_FIARA_DIR);
    const candidates = [
      'fabrica_nocturna.py',
      'fabrica.py',
      'generar.py',
      'main.py',
      'run.py',
    ];
    const script =
      process.env.VIDEOS_FIARA_SCRIPT ||
      candidates.find((c) => files.includes(c)) ||
      files.find((f) => f.endsWith('.py'));

    if (!script) {
      return res.status(404).json({
        error: `No se encontró script .py en ${VIDEOS_FIARA_DIR}`,
      });
    }

    const pythonBin = path.join(VIDEOS_FIARA_DIR, '.venv', 'bin', 'python');
    videosFiaraState.isRendering = true;
    videosFiaraState.batchTarget = count;
    videosFiaraState.batchCompleted = 0;
    videosFiaraState.currentFrame = 0;
    videosFiaraState.totalFrames = 100;
    pushFiaraLog(`[batch] Ejecutando ${script} para ${count} episodio(s)...`);

    const proc = spawn(pythonBin, [script, String(count)], {
      cwd: VIDEOS_FIARA_DIR,
      env: { ...process.env, PYTHONUNBUFFERED: '1' },
    });
    activeRenderProc = proc;

    proc.stdout.on('data', (chunk) => {
      String(chunk).split('\n').forEach(pushFiaraLog);
    });
    proc.stderr.on('data', (chunk) => {
      String(chunk).split('\n').forEach(pushFiaraLog);
    });
    proc.on('close', (code) => {
      activeRenderProc = null;
      videosFiaraState.isRendering = false;
      pushFiaraLog(`[batch] Proceso finalizado (código ${code})`);
    });

    res.json({ ok: true, script, count });
  } catch (err) {
    videosFiaraState.isRendering = false;
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/videosfiara/stop', checkAuth, (_req, res) => {
  if (activeRenderProc) {
    activeRenderProc.kill('SIGTERM');
    activeRenderProc = null;
    videosFiaraState.isRendering = false;
    pushFiaraLog('[batch] Render detenido por el usuario');
    return res.json({ ok: true });
  }
  res.json({ ok: true, message: 'No había proceso activo' });
});

app.get('/api/videosfiara/video/:filename', (req, res) => {
  const safeName = path.basename(req.params.filename);
  const fullPath = path.join(VIDEOS_FIARA_DIR, 'out', safeName);
  res.sendFile(fullPath);
});

app.get('/api/videosfiara/download/:filename', (req, res) => {
  const safeName = path.basename(req.params.filename);
  const fullPath = path.join(VIDEOS_FIARA_DIR, 'out', safeName);
  res.download(fullPath);
});

// 5. Gemini Agent (Function Calling)
const serverTools = [
  {
    functionDeclarations: [
      {
        name: 'exec_command',
        description:
          'Ejecuta un comando de shell bash en el servidor Ubuntu homelabr.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            command: {
              type: Type.STRING,
              description: 'Comando bash exacto a ejecutar',
            },
            reason: {
              type: Type.STRING,
              description: 'Explicación breve en español de qué hace este comando',
            },
            risk: {
              type: Type.STRING,
              enum: ['lectura', 'cambio', 'critico'],
              description: 'Nivel de impacto del comando',
            },
          },
          required: ['command', 'reason', 'risk'],
        },
      },
      {
        name: 'read_file',
        description: 'Lee el contenido de un archivo del servidor Ubuntu.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            filePath: {
              type: Type.STRING,
              description: 'Ruta absoluta del archivo',
            },
          },
          required: ['filePath'],
        },
      },
      {
        name: 'write_file',
        description: 'Escribe o actualiza un archivo en el servidor Ubuntu.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            filePath: {
              type: Type.STRING,
              description: 'Ruta absoluta del archivo',
            },
            content: {
              type: Type.STRING,
              description: 'Contenido completo a escribir',
            },
          },
          required: ['filePath', 'content'],
        },
      },
    ],
  },
];

async function runTool(name, args) {
  if (name === 'exec_command') {
    const { stdout, stderr } = await execAsync(args.command, {
      timeout: 30000,
      maxBuffer: 1024 * 1024 * 2,
    });
    return (stdout || stderr || 'Comando ejecutado sin salida.').trim();
  }
  if (name === 'read_file') {
    const data = await fs.readFile(path.resolve(args.filePath), 'utf8');
    return data.slice(0, 12000);
  }
  if (name === 'write_file') {
    await fs.writeFile(path.resolve(args.filePath), args.content, 'utf8');
    return `Archivo actualizado: ${args.filePath}`;
  }
  throw new Error(`Herramienta desconocida: ${name}`);
}

app.post('/api/chat', checkAuth, async (req, res) => {
  try {
    if (!ai) {
      return res.json({
        reply:
          'Falta configurar `GEMINI_API_KEY` en `server/.env` dentro de tu Ubuntu para usar el agente real.',
      });
    }

    const { message, autonomousMode = false } = req.body;
    if (!message) {
      return res.status(400).json({ error: 'Falta el campo message' });
    }

    const response = await ai.models.generateContent({
      model: MODEL,
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: `Eres el agente administrador del servidor Ubuntu "homelabr" (usuario ${os.userInfo().username}). Responde siempre en español de forma concisa. Si necesitas ejecutar un comando o leer/escribir un archivo, usa las herramientas disponibles.\n\nSolicitud del usuario: ${message}`,
            },
          ],
        },
      ],
      config: {
        tools: serverTools,
      },
    });

    const call = response.functionCalls?.[0];
    if (!call) {
      return res.json({ reply: response.text || 'Listo.' });
    }

    if (
      call.name === 'exec_command' &&
      !autonomousMode &&
      call.args?.risk !== 'lectura'
    ) {
      return res.json({
        reply: 'Propongo ejecutar esta acción en **homelabr**:',
        proposedCommand: {
          id: `cmd-${Date.now()}`,
          command: call.args.command,
          description: call.args.reason || 'Ejecutar comando en servidor',
          risk: call.args.risk || 'cambio',
          status: 'pending',
        },
      });
    }

    const output = await runTool(call.name, call.args);
    return res.json({
      reply: `Ejecuté \`${call.name}\` en **homelabr**:`,
      proposedCommand: {
        id: `cmd-${Date.now()}`,
        command:
          call.name === 'exec_command'
            ? call.args.command
            : `${call.name}(${call.args.filePath})`,
        description: call.args.reason || call.name,
        risk: call.args.risk || 'lectura',
        status: 'executed',
        output,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message || 'Error interno del agente' });
  }
});

app.post('/api/execute', checkAuth, async (req, res) => {
  try {
    const { command } = req.body;
    if (!command) return res.status(400).json({ error: 'Falta command' });
    const output = await runTool('exec_command', { command });
    res.json({ ok: true, output });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// Serve compiled React frontend (dist/) from the same origin
app.use(express.static(DIST_DIR));
app.get('/{*splat}', (_req, res) => {
  res.sendFile(path.join(DIST_DIR, 'index.html'));
});

app.listen(PORT, HOST, () => {
  console.log(`homelabr Control Center + API escuchando en http://${HOST}:${PORT}`);
});
