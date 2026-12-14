export type ServiceStatus = 'Corriendo' | 'En espera' | 'Detenido';

export interface ServerInfo {
  hostname: string;
  os: string;
  kernel: string;
  status: 'Online' | 'Degraded' | 'Offline';
  tailscaleIp: string;
  localIp: string;
  uptimeSeconds: number;
  architecture: string;
}

export interface CpuPoint {
  time: string;
  value: number;
}

export interface HardwareMetrics {
  cpu: {
    usagePercent: number;
    cores: number;
    threads: number;
    model: string;
    loadAvg: [number, number, number];
    history: CpuPoint[];
  };
  ram: {
    usedGb: number;
    totalGb: number;
    cachedGb: number;
    swapUsedGb: number;
    swapTotalGb: number;
  };
  disk: {
    usedGb: number;
    totalGb: number;
    mount: string;
    filesystem: string;
    readMbps: number;
    writeMbps: number;
  };
  temperatures: {
    cpuCelsius: number;
    nvmeCelsius: number;
    fanRpm: number;
  };
  gpu: {
    hasDedicated: boolean;
    title: string;
    renderer: string;
    detail: string;
  };
}

export interface HomelabService {
  id: string;
  name: string;
  subtitle: string;
  category: 'Render' | 'Backend' | 'Database' | 'Bot' | 'Infra';
  status: ServiceStatus;
  gitBranch: string;
  gitCommit: string;
  ramMb: number;
  cpuPercent: number;
  port: string;
  uptime: string;
  logs: string[];
}

export interface RenderJob {
  episode: string;
  title: string;
  currentFrame: number;
  totalFrames: number;
  etaMinutes: number;
  fps: number;
  isRendering: boolean;
  batchTarget: number;
  batchCompleted: number;
}

export interface GeneratedEpisode {
  id: string;
  filename: string;
  title: string;
  sizeMb: number;
  duration: string;
  resolution: string;
  createdAt: string;
  caption: string;
  hashtags: string[];
  accentColor: string;
  scenePreview: string;
  videoUrl?: string;
}

export interface SystemLogEntry {
  id: string;
  timestamp: string;
  source: string;
  level: 'INFO' | 'OK' | 'WARN' | 'ERR';
  message: string;
}

export type FileCategory = 'video' | 'document' | 'image' | 'archive' | 'code';

export interface HomelabFolder {
  id: string;
  name: string;
  parentId: string | null;
  path: string;
  badges: string[];
  accent: string;
}

export interface HomelabFile {
  id: string;
  name: string;
  folderId: string;
  category: FileCategory;
  extension: string;
  sizeLabel: string;
  modifiedAt: string;
  addedBy: string;
  tags: string[];
  path: string;
  previewContent?: string;
}

export interface ProposedCommand {
  id: string;
  command: string;
  description: string;
  risk: 'lectura' | 'cambio' | 'critico';
  status: 'pending' | 'executed' | 'rejected';
  output?: string;
  targetServiceId?: string;
  serviceAction?: 'start' | 'stop' | 'restart' | 'pull';
}

export interface GeminiChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  proposedCommand?: ProposedCommand;
}

export const INITIAL_SERVER_INFO: ServerInfo = {
  hostname: 'homelabr',
  os: 'Ubuntu 26.10',
  kernel: '6.14.0-18-generic',
  status: 'Online',
  tailscaleIp: '100.120.33.124',
  localIp: '192.168.1.178',
  uptimeSeconds: 14 * 86400 + 6 * 3600 + 32 * 60, // 14d 6h 32m
  architecture: 'x86_64',
};

const now = Date.now();
const initialCpuValues = [
  38, 41, 44, 42, 47, 52, 49, 46, 51, 55,
  58, 54, 50, 48, 53, 57, 61, 56, 54, 52,
];

export const INITIAL_HARDWARE_METRICS: HardwareMetrics = {
  cpu: {
    usagePercent: 52.4,
    cores: 8,
    threads: 16,
    model: 'AMD Ryzen 7 · 8 vCPU',
    loadAvg: [1.42, 1.28, 1.15],
    history: initialCpuValues.map((value, idx) => {
      const date = new Date(now - (19 - idx) * 3000);
      const hh = String(date.getHours()).padStart(2, '0');
      const mm = String(date.getMinutes()).padStart(2, '0');
      const ss = String(date.getSeconds()).padStart(2, '0');
      return { time: `${hh}:${mm}:${ss}`, value };
    }),
  },
  ram: {
    usedGb: 6.4,
    totalGb: 16.0,
    cachedGb: 3.1,
    swapUsedGb: 0.4,
    swapTotalGb: 4.0,
  },
  disk: {
    usedGb: 18.5,
    totalGb: 53.2,
    mount: '/',
    filesystem: 'ext4 · NVMe SSD',
    readMbps: 142,
    writeMbps: 68,
  },
  temperatures: {
    cpuCelsius: 54,
    nvmeCelsius: 41,
    fanRpm: 1850,
  },
  gpu: {
    hasDedicated: false,
    title: 'Sin GPU dedicada',
    renderer: 'Render CPU / SwiftShader',
    detail: 'Mesa llvmpipe · WebGL Software Rasterizer',
  },
};

export const INITIAL_SERVICES: HomelabService[] = [
  {
    id: 'videos-fiara',
    name: 'VideosFiara · Fábrica 3D',
    subtitle: 'Pipeline headless Three.js + FFmpeg',
    category: 'Render',
    status: 'Corriendo',
    gitBranch: 'main',
    gitCommit: 'e8c10f9',
    ramMb: 2140,
    cpuPercent: 41.6,
    port: ':4100',
    uptime: '3d 11h',
    logs: [
      '[14:15:02] Worker #1 activo — escena ep28.mp4 cargada',
      '[14:15:18] SwiftShader WebGL2 context inicializado (1080x1920)',
      '[14:15:44] Frame 1380/2246 exportado (4.8 fps)',
      '[14:16:12] Frame 1420/2246 exportado · buffer limpio',
    ],
  },
  {
    id: 'fiara-pos-api',
    name: 'API Fiara POS',
    subtitle: 'Node.js / Fastify · Facturación & Stock',
    category: 'Backend',
    status: 'Corriendo',
    gitBranch: 'main',
    gitCommit: '4a91c2b',
    ramMb: 412,
    cpuPercent: 3.8,
    port: ':3000',
    uptime: '14d 6h',
    logs: [
      '[14:12:04] GET /api/v1/health 200 OK (2ms)',
      '[14:14:33] POST /api/v1/invoices/sync 201 Created (18ms)',
      '[14:16:01] Webhook inventario procesado · 14 SKUs actualizados',
    ],
  },
  {
    id: 'postgres-db',
    name: 'Base de Datos PostgreSQL',
    subtitle: 'PostgreSQL 16.4 · Pool 20 conexiones',
    category: 'Database',
    status: 'Corriendo',
    gitBranch: 'prod',
    gitCommit: 'v16.4',
    ramMb: 680,
    cpuPercent: 4.5,
    port: ':5432',
    uptime: '14d 6h',
    logs: [
      '[14:00:00] checkpoint starting: time',
      '[14:00:08] checkpoint complete: wrote 142 buffers (0.9%)',
      '[14:15:50] autovacuum: tabla public.sales_ledger optimizada',
    ],
  },
  {
    id: 'telegram-bot',
    name: 'Bot Telegram',
    subtitle: 'Alertas homelab & control remoto',
    category: 'Bot',
    status: 'Corriendo',
    gitBranch: 'main',
    gitCommit: '9f20d1a',
    ramMb: 128,
    cpuPercent: 0.6,
    port: 'webhook',
    uptime: '9d 4h',
    logs: [
      '[14:10:15] Polling OK · latencia 44ms',
      '[14:13:20] Comando /status respondido a @admin',
      '[14:15:55] Heartbeat enviado al canal #homelabr-ops',
    ],
  },
  {
    id: 'docker-containers',
    name: 'Contenedores Docker',
    subtitle: '7 contenedores activos · Compose v2',
    category: 'Infra',
    status: 'Corriendo',
    gitBranch: 'compose',
    gitCommit: '11c8a3e',
    ramMb: 890,
    cpuPercent: 5.1,
    port: 'unix.sock',
    uptime: '14d 6h',
    logs: [
      '[14:11:02] caddy-proxy: TLS cert válido (68d restantes)',
      '[14:14:19] redis-cache: 12.4k keys · hit rate 98.2%',
      '[14:16:05] watchtower: sin nuevas imágenes pendientes',
    ],
  },
  {
    id: 'caddy-tailscale',
    name: 'Tunnel Tailscale Funnel',
    subtitle: 'Exposición segura HTTPS bajo demanda',
    category: 'Infra',
    status: 'En espera',
    gitBranch: 'main',
    gitCommit: '7d31e05',
    ramMb: 64,
    cpuPercent: 0.2,
    port: ':443',
    uptime: '2d 19h',
    logs: [
      '[12:40:10] Funnel en modo standby · esperando tráfico',
      '[14:05:00] Peer mesh 100.84.12.9 verificado (DERP nyc)',
    ],
  },
];

export const INITIAL_RENDER_JOB: RenderJob = {
  episode: 'ep28.mp4',
  title: 'Top 5 Trucos de Terminal que Ahorran Horas',
  currentFrame: 1420,
  totalFrames: 2246,
  etaMinutes: 6,
  fps: 4.8,
  isRendering: true,
  batchTarget: 3,
  batchCompleted: 1,
};

export const INITIAL_RENDER_LOGS: string[] = [
  '[14:14:50] [pipeline] Iniciando lote 2/3 -> ep28.mp4 (1080x1920 @ 30fps)',
  '[14:14:52] [threejs] Cargando escena 3D: neon_terminal_rig.glb',
  '[14:14:53] [swiftshader] Software WebGL2 listo · 8 threads asignados',
  '[14:15:15] [render] Frame 1260 / 2246 (56%) · 4.7 fps',
  '[14:15:38] [render] Frame 1340 / 2246 (60%) · 4.9 fps',
  '[14:16:01] [audio] Mezclando voz TTS + soundtrack lo-fi (-14 LUFS)',
  '[14:16:24] [render] Frame 1420 / 2246 (63%) · ~6m restantes',
];

export const INITIAL_EPISODES: GeneratedEpisode[] = [
  {
    id: 'ep27',
    filename: 'ep27.mp4',
    title: 'Por qué tu servidor Ubuntu consume menos RAM de lo que crees',
    sizeMb: 28.4,
    duration: '01:14',
    resolution: '1080×1920',
    createdAt: 'Hoy · 13:42',
    caption:
      '¿Tu Linux dice que tiene la RAM llena? Tranquilo, es caché de disco haciendo su trabajo. Te lo explico en 60 segundos con visuales 3D.',
    hashtags: ['#linux', '#ubuntu', '#homelab', '#devops', '#sysadmin'],
    accentColor: 'from-emerald-500/30 via-teal-500/20 to-zinc-900',
    scenePreview: 'Visualización 3D de bloques de memoria RAM vs Page Cache',
  },
  {
    id: 'ep26',
    filename: 'ep26.mp4',
    title: 'Tailscale vs Port Forwarding: Acceso seguro a tu Homelab',
    sizeMb: 34.1,
    duration: '01:28',
    resolution: '1080×1920',
    createdAt: 'Hoy · 11:15',
    caption:
      'Deja de abrir puertos en tu router. Con una red mesh WireGuard puedes conectarte a tu servidor desde el iPhone en segundos.',
    hashtags: ['#tailscale', '#homelab', '#networking', '#wireguard', '#tech'],
    accentColor: 'from-sky-500/30 via-indigo-500/20 to-zinc-900',
    scenePreview: 'Topología animada de nodos WireGuard encriptados',
  },
  {
    id: 'ep25',
    filename: 'ep25.mp4',
    title: 'Cómo automatizo renders 3D sin GPU dedicada en Ubuntu',
    sizeMb: 24.9,
    duration: '01:05',
    resolution: '1080×1920',
    createdAt: 'Ayer · 22:08',
    caption:
      'No necesitas una RTX 4090 para crear contenido 3D automatizado. Así corre SwiftShader + FFmpeg en un mini servidor.',
    hashtags: ['#threejs', '#ffmpeg', '#automatizacion', '#3d', '#coding'],
    accentColor: 'from-violet-500/30 via-fuchsia-500/20 to-zinc-900',
    scenePreview: 'Cámara orbital sobre escena Three.js en modo headless',
  },
];

export const INITIAL_SYSTEM_LOGS: SystemLogEntry[] = [
  {
    id: 'log-1',
    timestamp: '14:16:24',
    source: 'videos-fiara',
    level: 'INFO',
    message: 'Renderizando ep28.mp4 · frame 1420/2246 (63%) · 4.8 fps',
  },
  {
    id: 'log-2',
    timestamp: '14:16:05',
    source: 'dockerd',
    level: 'OK',
    message: 'Contenedor fiara-pos-api saludable (uptime 14d 6h)',
  },
  {
    id: 'log-3',
    timestamp: '14:15:55',
    source: 'telegram-bot',
    level: 'INFO',
    message: 'Heartbeat enviado al canal #homelabr-ops sin errores',
  },
  {
    id: 'log-4',
    timestamp: '14:15:50',
    source: 'postgres',
    level: 'OK',
    message: 'autovacuum completado en public.sales_ledger (12ms)',
  },
  {
    id: 'log-5',
    timestamp: '14:14:12',
    source: 'kernel',
    level: 'WARN',
    message: 'Sin GPU física detectada; usando SwiftShader software rasterizer',
  },
  {
    id: 'log-6',
    timestamp: '14:12:04',
    source: 'tailscaled',
    level: 'OK',
    message: 'Nodo 100.84.12.9 sincronizado con coordinación Tailscale',
  },
];


export const INITIAL_FOLDERS: HomelabFolder[] = [
  {
    id: 'root',
    name: 'homelabr Drive',
    parentId: null,
    path: '/srv/homelabr',
    badges: ['SRV', 'EXT4'],
    accent: 'text-emerald-400',
  },
  {
    id: 'videos-fiara-dir',
    name: 'VideosFiara',
    parentId: 'root',
    path: '/srv/homelabr/videos-fiara',
    badges: ['MP4', '3D'],
    accent: 'text-emerald-400',
  },
  {
    id: 'renders-mp4',
    name: 'Renders MP4',
    parentId: 'videos-fiara-dir',
    path: '/srv/homelabr/videos-fiara/renders',
    badges: ['MP4', '1080p'],
    accent: 'text-sky-400',
  },
  {
    id: 'escenas-3d',
    name: 'Escenas 3D',
    parentId: 'videos-fiara-dir',
    path: '/srv/homelabr/videos-fiara/scenes',
    badges: ['GLB', 'JS'],
    accent: 'text-violet-400',
  },
  {
    id: 'documentos',
    name: 'Documentos',
    parentId: 'root',
    path: '/srv/homelabr/documentos',
    badges: ['PDF', 'DOC'],
    accent: 'text-amber-400',
  },
  {
    id: 'backups-db',
    name: 'Backups & DB',
    parentId: 'root',
    path: '/srv/homelabr/backups',
    badges: ['SQL', 'GZ'],
    accent: 'text-rose-400',
  },
  {
    id: 'configs',
    name: 'Configs & Docker',
    parentId: 'root',
    path: '/srv/homelabr/configs',
    badges: ['YML', 'ENV'],
    accent: 'text-cyan-400',
  },
];

export const INITIAL_FILES: HomelabFile[] = [
  {
    id: 'f-1',
    name: 'ep27.mp4',
    folderId: 'renders-mp4',
    category: 'video',
    extension: 'MP4',
    sizeLabel: '28.4 MB',
    modifiedAt: 'Hoy · 13:42',
    addedBy: 'videos-fiara',
    tags: ['mp4', 'reels', '3d'],
    path: '/srv/homelabr/videos-fiara/renders/ep27.mp4',
    previewContent: 'Video vertical 1080×1920 · 30fps · H.264 + AAC (-14 LUFS)',
  },
  {
    id: 'f-2',
    name: 'ep26.mp4',
    folderId: 'renders-mp4',
    category: 'video',
    extension: 'MP4',
    sizeLabel: '34.1 MB',
    modifiedAt: 'Hoy · 11:15',
    addedBy: 'videos-fiara',
    tags: ['mp4', 'tailscale', 'reels'],
    path: '/srv/homelabr/videos-fiara/renders/ep26.mp4',
    previewContent: 'Video vertical 1080×1920 · 30fps · Topología WireGuard 3D',
  },
  {
    id: 'f-3',
    name: 'ep25.mp4',
    folderId: 'renders-mp4',
    category: 'video',
    extension: 'MP4',
    sizeLabel: '24.9 MB',
    modifiedAt: 'Ayer · 22:08',
    addedBy: 'videos-fiara',
    tags: ['mp4', 'threejs', '3d'],
    path: '/srv/homelabr/videos-fiara/renders/ep25.mp4',
    previewContent: 'Video vertical 1080×1920 · Render headless SwiftShader',
  },
  {
    id: 'f-4',
    name: 'neon_terminal_rig.glb',
    folderId: 'escenas-3d',
    category: 'archive',
    extension: 'GLB',
    sizeLabel: '14.8 MB',
    modifiedAt: 'Hace 2 días',
    addedBy: 'admin@homelabr',
    tags: ['3d', 'threejs'],
    path: '/srv/homelabr/videos-fiara/scenes/neon_terminal_rig.glb',
    previewContent: 'Escena glTF binaria · 42,180 vértices · Materiales PBR oscuros',
  },
  {
    id: 'f-5',
    name: 'Arquitectura-Homelab-2026.pdf',
    folderId: 'documentos',
    category: 'document',
    extension: 'PDF',
    sizeLabel: '2.4 MB',
    modifiedAt: 'Hoy · 09:20',
    addedBy: 'admin@homelabr',
    tags: ['pdf', 'docs', 'infra'],
    path: '/srv/homelabr/documentos/Arquitectura-Homelab-2026.pdf',
    previewContent:
      'Documento técnico de topología de red Tailscale (100.84.12.9), servicios Docker Compose, políticas de backup automático de PostgreSQL 16.4 y pipeline de renderizado VideosFiara.',
  },
  {
    id: 'f-6',
    name: 'Manual-API-Fiara-POS.md',
    folderId: 'documentos',
    category: 'document',
    extension: 'MD',
    sizeLabel: '48 KB',
    modifiedAt: 'Ayer · 18:10',
    addedBy: 'fiara-pos',
    tags: ['docs', 'fiara-pos'],
    path: '/srv/homelabr/documentos/Manual-API-Fiara-POS.md',
    previewContent:
      '# API Fiara POS v1\n\n- GET /api/v1/health -> Estado del servicio\n- POST /api/v1/invoices/sync -> Sincronización de facturas\n- Puerto interno: 3000 (protegido por Caddy + Tailscale)',
  },
  {
    id: 'f-7',
    name: 'Reporte-Ventas-Diciembre.xlsx',
    folderId: 'documentos',
    category: 'document',
    extension: 'XLSX',
    sizeLabel: '890 KB',
    modifiedAt: 'Hoy · 08:00',
    addedBy: 'fiara-pos',
    tags: ['docs', 'fiara-pos'],
    path: '/srv/homelabr/documentos/Reporte-Ventas-Diciembre.xlsx',
    previewContent: 'Hoja de cálculo exportada automáticamente por Fiara POS Cron.',
  },
  {
    id: 'f-8',
    name: 'fiara_pos_prod_20261214.sql.gz',
    folderId: 'backups-db',
    category: 'archive',
    extension: 'GZ',
    sizeLabel: '142.6 MB',
    modifiedAt: 'Hoy · 03:00',
    addedBy: 'pg_dump',
    tags: ['backup', 'postgres'],
    path: '/srv/homelabr/backups/fiara_pos_prod_20261214.sql.gz',
    previewContent: 'Snapshot comprimido pg_dump --format=custom · PostgreSQL 16.4',
  },
  {
    id: 'f-9',
    name: 'docker-compose.yml',
    folderId: 'configs',
    category: 'code',
    extension: 'YML',
    sizeLabel: '4.2 KB',
    modifiedAt: 'Hace 3 días',
    addedBy: 'admin@homelabr',
    tags: ['config', 'docker'],
    path: '/srv/homelabr/configs/docker-compose.yml',
    previewContent: `services:\n  fiara-pos-api:\n    image: homelabr/fiara-pos:latest\n    restart: unless-stopped\n    ports:\n      - "3000:3000"\n  postgres:\n    image: postgres:16.4-alpine\n    volumes:\n      - pgdata:/var/lib/postgresql/data`,
  },
  {
    id: 'f-10',
    name: 'Caddyfile',
    folderId: 'configs',
    category: 'code',
    extension: 'CONF',
    sizeLabel: '1.1 KB',
    modifiedAt: 'Hace 5 días',
    addedBy: 'admin@homelabr',
    tags: ['config', 'tailscale'],
    path: '/srv/homelabr/configs/Caddyfile',
    previewContent: `homelabr.tailnet.ts.net {\n  reverse_proxy /api/* localhost:3000\n  reverse_proxy /videos/* localhost:4100\n}`,
  },
  {
    id: 'f-11',
    name: 'thumbnail-ep28-draft.png',
    folderId: 'videos-fiara-dir',
    category: 'image',
    extension: 'PNG',
    sizeLabel: '1.9 MB',
    modifiedAt: 'Hoy · 14:05',
    addedBy: 'videos-fiara',
    tags: ['image', '3d'],
    path: '/srv/homelabr/videos-fiara/thumbnail-ep28-draft.png',
    previewContent: 'Miniatura 1080×1920 generada para ep28.mp4',
  },
];


export const INITIAL_CHAT_MESSAGES: GeminiChatMessage[] = [
  {
    id: 'msg-1',
    role: 'assistant',
    timestamp: '14:35',
    text: 'Hola, estoy conectado al contexto de **homelabr (Ubuntu 26.10)**. Puedo revisar métricas, inspeccionar logs, editar configuraciones o reiniciar servicios. ¿Qué necesitas hacer en tu servidor?',
  },
];
