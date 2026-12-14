import React, { useEffect, useRef, useState } from 'react';
import {
  Bot,
  CheckCircle2,
  Play,
  Send,
  Settings2,
  ShieldAlert,
  Sparkles,
  Terminal,
  X,
  XCircle,
  Zap,
} from 'lucide-react';
import type {
  GeminiChatMessage,
  HardwareMetrics,
  HomelabService,
  ProposedCommand,
} from '../data/mockData';

interface GeminiChatProps {
  messages: GeminiChatMessage[];
  hardware: HardwareMetrics;
  services: HomelabService[];
  onSendMessage: (
    text: string,
    autonomousMode: boolean,
    backendUrl: string
  ) => void;
  onApproveCommand: (messageId: string) => void;
  onRejectCommand: (messageId: string) => void;
}

const QUICK_PROMPTS = [
  'Diagnóstico rápido del servidor',
  'Reiniciar VideosFiara',
  'Hacer git pull en API Fiara POS',
  'Revisar espacio en disco (df -h)',
];

export const GeminiChat: React.FC<GeminiChatProps> = ({
  messages,
  onSendMessage,
  onApproveCommand,
  onRejectCommand,
}) => {
  const [input, setInput] = useState('');
  const [autonomousMode, setAutonomousMode] = useState(false);
  const [showConfig, setShowConfig] = useState(false);
  const [backendUrl, setBackendUrl] = useState('');
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;
    onSendMessage(trimmed, autonomousMode, backendUrl.trim());
    setInput('');
  };

  const renderRiskBadge = (risk: ProposedCommand['risk']) => {
    if (risk === 'critico') {
      return (
        <span className="inline-flex items-center gap-1 rounded-md border border-rose-500/30 bg-rose-500/10 px-1.5 py-0.5 text-[10px] font-medium text-rose-400">
          <ShieldAlert className="h-3 w-3" />
          Crítico
        </span>
      );
    }
    if (risk === 'cambio') {
      return (
        <span className="inline-flex items-center gap-1 rounded-md border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-medium text-amber-400">
          Cambio
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-md border border-sky-500/30 bg-sky-500/10 px-1.5 py-0.5 text-[10px] font-medium text-sky-400">
        Lectura
      </span>
    );
  };

  return (
    <section
      aria-labelledby="gemini-heading"
      className="flex flex-col rounded-2xl border border-white/[0.08] bg-[#111114] overflow-hidden h-[calc(100dvh-13.5rem)] min-h-[460px] lg:h-[calc(100vh-8.5rem)]"
    >
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-[#0c0c0f] px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-emerald-400/20 bg-emerald-400/10">
            <Sparkles className="h-4 w-4 text-emerald-300/85" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2
                id="gemini-heading"
                className="text-sm font-medium text-zinc-100"
              >
                Gemini · homelabr
              </h2>
              <span className="rounded-full border border-white/[0.08] bg-zinc-900 px-2 py-0.5 font-mono text-[10px] text-zinc-400">
                {backendUrl.trim() ? 'Backend Real' : 'Simulado'}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Autonomous Mode Toggle */}
          <button
            type="button"
            onClick={() => setAutonomousMode((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-medium transition ${
              autonomousMode
                ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                : 'border-white/10 bg-zinc-900 text-zinc-400 hover:text-zinc-200'
            }`}
            title="Si está activo, ejecuta comandos sin pedir confirmación"
          >
            <Zap className="h-3.5 w-3.5" />
            <span>{autonomousMode ? 'Modo Autónomo' : 'Pedir confirmación'}</span>
          </button>

          {/* Backend URL Config Toggle */}
          <button
            type="button"
            onClick={() => setShowConfig((v) => !v)}
            aria-label="Configurar endpoint de backend"
            className={`rounded-xl border p-1.5 transition ${
              showConfig
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400'
                : 'border-white/10 bg-zinc-900 text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Settings2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Optional Backend URL Config Bar */}
      {showConfig && (
        <div className="border-b border-white/[0.08] bg-zinc-950/90 px-4 py-3 flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="flex-1">
            <label className="block text-[11px] font-medium text-zinc-400 mb-1">
              URL del Agente Backend en tu Ubuntu (opcional, ej.{' '}
              <code className="text-zinc-300">http://100.84.12.9:4500</code>)
            </label>
            <input
              type="url"
              value={backendUrl}
              onChange={(e) => setBackendUrl(e.target.value)}
              placeholder="Vacío = modo simulado local"
              className="w-full rounded-lg border border-white/10 bg-zinc-900 px-3 py-2 font-mono text-base sm:text-xs text-zinc-200 placeholder:text-zinc-600 focus:border-emerald-500/40 focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() => setShowConfig(false)}
            className="self-end rounded-lg bg-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-700"
          >
            Listo
          </button>
        </div>
      )}

      {/* Messages Area */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto terminal-scroll p-4 space-y-4"
      >
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          const cmd = msg.proposedCommand;

          return (
            <div
              key={msg.id}
              className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
            >
              {!isUser && (
                <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-emerald-500/25 bg-emerald-500/10">
                  <Bot className="h-3.5 w-3.5 text-emerald-400" />
                </div>
              )}

              <div
                className={`max-w-[88%] sm:max-w-[78%] space-y-2 ${
                  isUser ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed ${
                    isUser
                      ? 'bg-zinc-100 text-zinc-950 font-medium rounded-tr-sm'
                      : 'border border-white/[0.07] bg-zinc-900/80 text-zinc-200 rounded-tl-sm'
                  }`}
                >
                  <p className="whitespace-pre-wrap">{msg.text}</p>
                </div>

                {/* Proposed Command Execution Card */}
                {cmd && (
                  <div className="rounded-xl border border-white/10 bg-[#09090c] p-3 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-[11px] font-medium text-zinc-300">
                        <Terminal className="h-3.5 w-3.5 text-emerald-400" />
                        <span>{cmd.description}</span>
                      </div>
                      {renderRiskBadge(cmd.risk)}
                    </div>

                    <div className="rounded-lg border border-white/[0.06] bg-black/70 px-3 py-2 font-mono text-xs text-emerald-300/85 overflow-x-auto">
                      $ {cmd.command}
                    </div>

                    {cmd.status === 'pending' && (
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => onApproveCommand(msg.id)}
                          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-zinc-100 px-3 py-2 text-xs font-semibold text-zinc-950 hover:bg-white active:scale-95 transition"
                        >
                          <Play className="h-3.5 w-3.5" />
                          Aprobar y ejecutar
                        </button>
                        <button
                          type="button"
                          onClick={() => onRejectCommand(msg.id)}
                          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-300 hover:bg-zinc-800 active:scale-95 transition"
                        >
                          <X className="h-3.5 w-3.5" />
                          Rechazar
                        </button>
                      </div>
                    )}

                    {cmd.status === 'executed' && (
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-400">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Ejecutado en homelabr</span>
                        </div>
                        {cmd.output && (
                          <pre className="rounded-lg border border-white/[0.05] bg-black/60 p-2.5 font-mono text-[11px] text-zinc-300 whitespace-pre-wrap overflow-x-auto">
                            {cmd.output}
                          </pre>
                        )}
                      </div>
                    )}

                    {cmd.status === 'rejected' && (
                      <div className="flex items-center gap-1.5 text-[11px] text-zinc-500">
                        <XCircle className="h-3.5 w-3.5 text-rose-400" />
                        <span>Ejecución cancelada por el usuario</span>
                      </div>
                    )}
                  </div>
                )}

                <span className="block px-1 font-mono text-[10px] text-zinc-600">
                  {msg.timestamp}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick Prompts + Input */}
      <div className="border-t border-white/[0.08] bg-[#0c0c0f] p-3 space-y-2.5">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {QUICK_PROMPTS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => onSendMessage(q, autonomousMode, backendUrl.trim())}
              className="shrink-0 rounded-full border border-white/[0.08] bg-zinc-900/90 px-3 py-1 text-[11px] text-zinc-300 hover:border-emerald-500/30 hover:text-emerald-300 active:scale-95 transition"
            >
              {q}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Pídele a Gemini que revise o cambie algo..."
            className="flex-1 rounded-xl border border-white/[0.08] bg-zinc-950 px-3.5 py-2.5 text-base sm:text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500/40 focus:outline-none transition"
          />
          <button
            type="submit"
            disabled={!input.trim()}
            aria-label="Enviar mensaje"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-zinc-100 text-zinc-950 hover:bg-white disabled:opacity-35 disabled:pointer-events-none active:scale-95 transition"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    </section>
  );
};
