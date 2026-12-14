import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { exec } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import { GoogleGenAI, Type } from '@google/genai';

const execAsync = promisify(exec);

const app = express();
app.use(cors());
app.use(express.json({ limit: '2mb' }));

const HOST = process.env.HOST || '127.0.0.1';
const PORT = Number(process.env.PORT || 4500);
const AUTH_TOKEN = process.env.HOMELAB_AUTH_TOKEN || '';
const MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// Middleware opcional de autenticación por Bearer Token
app.use('/api', (req, res, next) => {
  if (!AUTH_TOKEN) return next();
  const header = req.headers.authorization || '';
  if (header !== `Bearer ${AUTH_TOKEN}`) {
    return res.status(401).json({ error: 'No autorizado' });
  }
  next();
});

// Definición de herramientas que Gemini puede invocar en Ubuntu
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

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', host: 'homelabr', model: MODEL });
});

app.post('/api/chat', async (req, res) => {
  try {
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
              text: `Eres el agente administrador del servidor Ubuntu "homelabr". Responde siempre en español de forma concisa. Si necesitas ejecutar un comando o leer/escribir un archivo, usa las herramientas disponibles.\n\nSolicitud del usuario: ${message}`,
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

    // Si es un comando de bash y NO está en modo autónomo (y es cambio/crítico), pedir aprobación en la UI
    if (
      call.name === 'exec_command' &&
      !autonomousMode &&
      call.args?.risk !== 'lectura'
    ) {
      return res.json({
        reply: `Propongo ejecutar esta acción en **homelabr**:`,
        proposedCommand: {
          id: `cmd-${Date.now()}`,
          command: call.args.command,
          description: call.args.reason || 'Ejecutar comando en servidor',
          risk: call.args.risk || 'cambio',
          status: 'pending',
        },
      });
    }

    // Ejecutar directamente (lectura o modo autónomo)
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

app.post('/api/execute', async (req, res) => {
  try {
    const { command } = req.body;
    if (!command) return res.status(400).json({ error: 'Falta command' });
    const output = await runTool('exec_command', { command });
    res.json({ ok: true, output });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.listen(PORT, HOST, () => {
  console.log(`homelabr Gemini Agent escuchando en http://${HOST}:${PORT}`);
});
