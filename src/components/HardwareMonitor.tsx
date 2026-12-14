import React from 'react';
import {
  Cpu,
  HardDrive,
  MemoryStick,
  MonitorOff,
  Thermometer,
} from 'lucide-react';
import type { CpuPoint, HardwareMetrics } from '../data/mockData';

interface HardwareMonitorProps {
  hardware: HardwareMetrics;
}

function getTempStyle(temp: number) {
  if (temp > 82) {
    return {
      text: 'text-rose-300/90',
      badge: 'border-rose-400/25 bg-rose-400/10 text-rose-300/90',
      label: 'Crítica',
    };
  }
  if (temp > 70) {
    return {
      text: 'text-amber-300/90',
      badge: 'border-amber-400/25 bg-amber-400/10 text-amber-300/90',
      label: 'Elevada',
    };
  }
  return {
    text: 'text-emerald-300/90',
    badge: 'border-emerald-400/20 bg-emerald-400/10 text-emerald-300/90',
    label: 'Normal',
  };
}

const CpuSparkline: React.FC<{ data: CpuPoint[] }> = ({ data }) => {
  const width = 220;
  const height = 48;
  const padY = 5;

  const points = data.map((pt, index) => {
    const x = (index / Math.max(1, data.length - 1)) * width;
    const y = height - padY - (pt.value / 100) * (height - padY * 2);
    return { x, y };
  });

  const linePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const areaPath = `${linePath} L ${width} ${height} L 0 ${height} Z`;
  const last = points[points.length - 1];

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-12 w-full overflow-visible"
      preserveAspectRatio="none"
      aria-label="Uso de CPU"
    >
      <defs>
        <linearGradient id="cpuAreaSoft" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#6ee7b7" stopOpacity="0.20" />
          <stop offset="100%" stopColor="#6ee7b7" stopOpacity="0.0" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill="url(#cpuAreaSoft)" />
      <path
        d={linePath}
        fill="none"
        stroke="rgba(110, 231, 183, 0.75)"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {last && (
        <circle
          cx={last.x}
          cy={last.y}
          r="2.8"
          fill="#6ee7b7"
          stroke="#111114"
          strokeWidth="1.5"
        />
      )}
    </svg>
  );
};

export const HardwareMonitor: React.FC<HardwareMonitorProps> = ({ hardware }) => {
  const ramPct = Math.round((hardware.ram.usedGb / hardware.ram.totalGb) * 100);
  const diskPct = Math.round((hardware.disk.usedGb / hardware.disk.totalGb) * 100);
  const cpuTempStyle = getTempStyle(hardware.temperatures.cpuCelsius);
  const nvmeTempStyle = getTempStyle(hardware.temperatures.nvmeCelsius);

  return (
    <section aria-labelledby="hardware-heading" className="space-y-3">
      <div className="flex items-center justify-between">
        <h2
          id="hardware-heading"
          className="text-xs font-medium uppercase tracking-wider text-zinc-400"
        >
          Hardware
        </h2>
        <span className="text-[11px] text-zinc-500 font-mono">
          {hardware.cpu.cores} cores · {hardware.ram.totalGb} GB RAM
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {/* CPU */}
        <div className="sm:col-span-2 lg:col-span-1 rounded-2xl border border-white/[0.07] bg-[#111114] p-4 flex flex-col justify-between gap-3">
          <div className="flex items-start justify-between">
            <div>
              <span className="flex items-center gap-1.5 text-xs text-zinc-400">
                <Cpu className="h-3.5 w-3.5 text-emerald-300/80" />
                CPU
              </span>
              <p className="mt-1 text-2xl font-semibold tracking-tight text-zinc-100 tabular-nums">
                {hardware.cpu.usagePercent.toFixed(1)}%
              </p>
            </div>
            <span className="font-mono text-[11px] text-zinc-500 tabular-nums">
              {hardware.cpu.loadAvg[0]} load
            </span>
          </div>
          <CpuSparkline data={hardware.cpu.history} />
        </div>

        {/* RAM */}
        <div className="rounded-2xl border border-white/[0.07] bg-[#111114] p-4 flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs text-zinc-400">
                <MemoryStick className="h-3.5 w-3.5 text-sky-300/80" />
                RAM
              </span>
              <span className="font-mono text-xs text-sky-300/85 tabular-nums">
                {ramPct}%
              </span>
            </div>
            <p className="mt-1 text-2xl font-semibold tracking-tight text-zinc-100 tabular-nums">
              {hardware.ram.usedGb.toFixed(1)}{' '}
              <span className="text-sm font-normal text-zinc-500">
                / {hardware.ram.totalGb} GB
              </span>
            </p>
          </div>
          <div className="space-y-1.5">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
              <div
                className="h-full rounded-full bg-sky-400/70 transition-all duration-500"
                style={{ width: `${ramPct}%` }}
              />
            </div>
            <p className="text-[11px] text-zinc-500 font-mono">
              Caché {hardware.ram.cachedGb} GB
            </p>
          </div>
        </div>

        {/* Disco */}
        <div className="rounded-2xl border border-white/[0.07] bg-[#111114] p-4 flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs text-zinc-400">
                <HardDrive className="h-3.5 w-3.5 text-violet-300/80" />
                Disco NVMe
              </span>
              <span className="font-mono text-xs text-violet-300/85 tabular-nums">
                {diskPct}%
              </span>
            </div>
            <p className="mt-1 text-2xl font-semibold tracking-tight text-zinc-100 tabular-nums">
              {hardware.disk.usedGb.toFixed(1)}{' '}
              <span className="text-sm font-normal text-zinc-500">
                / {hardware.disk.totalGb} GB
              </span>
            </p>
          </div>
          <div className="space-y-1.5">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
              <div
                className="h-full rounded-full bg-violet-400/70 transition-all duration-500"
                style={{ width: `${diskPct}%` }}
              />
            </div>
            <p className="text-[11px] text-zinc-500 font-mono">
              {(hardware.disk.totalGb - hardware.disk.usedGb).toFixed(1)} GB libres
            </p>
          </div>
        </div>

        {/* Temperaturas */}
        <div className="rounded-2xl border border-white/[0.07] bg-[#111114] p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs text-zinc-400">
              <Thermometer className={`h-3.5 w-3.5 ${cpuTempStyle.text}`} />
              Temperaturas
            </span>
            <span
              className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${cpuTempStyle.badge}`}
            >
              {cpuTempStyle.label}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-xl bg-zinc-900/70 px-3 py-2">
              <span className="text-[11px] text-zinc-500 block">CPU</span>
              <span
                className={`text-lg font-semibold tabular-nums ${cpuTempStyle.text}`}
              >
                {hardware.temperatures.cpuCelsius}°C
              </span>
            </div>
            <div className="rounded-xl bg-zinc-900/70 px-3 py-2">
              <span className="text-[11px] text-zinc-500 block">NVMe</span>
              <span
                className={`text-lg font-semibold tabular-nums ${nvmeTempStyle.text}`}
              >
                {hardware.temperatures.nvmeCelsius}°C
              </span>
            </div>
          </div>
        </div>

        {/* GPU */}
        <div className="rounded-2xl border border-white/[0.07] bg-[#111114] p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs text-zinc-400">
              <MonitorOff className="h-3.5 w-3.5 text-zinc-400" />
              GPU
            </span>
            <span className="rounded-full border border-white/[0.08] bg-zinc-900 px-2 py-0.5 text-[10px] text-zinc-400">
              Software
            </span>
          </div>
          <div>
            <p className="text-sm font-medium text-zinc-100">
              {hardware.gpu.title}
            </p>
            <p className="mt-1 text-xs text-emerald-300/75 font-mono">
              {hardware.gpu.renderer}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
