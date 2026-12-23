import 'dotenv/config';
import express, { Request, Response } from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocket, WebSocketServer } from 'ws';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProd = process.env.NODE_ENV === 'production';

// Dedicated v1beta audio client for Gemini 3.8 TTS (server-side only)
const audioAi = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })
  : null;

// In-memory cache of base64 WAV clips so repeated commentary calls are instant
const ttsCache = new Map<string, string>();
const MAX_CACHE = 90;

const app = express();
app.use(express.json({ limit: '64kb' }));

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    ok: true,
    ttsEnabled: Boolean(audioAi),
  });
});

app.post('/api/commentary-tts', async (req: Request, res: Response) => {
  const rawText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
  const priority = req.body?.priority === 'high' ? 'high' : 'normal';

  if (!rawText || rawText.length > 260) {
    res.status(400).json({ error: 'Invalid commentary text' });
    return;
  }

  if (!audioAi) {
    res.status(503).json({ error: 'TTS service not configured' });
    return;
  }

  const cacheKey = `${priority}:${rawText}`;
  const cached = ttsCache.get(cacheKey);
  if (cached) {
    res.json({ audioBase64: cached, mimeType: 'audio/wav', cached: true });
    return;
  }

  try {
    const style =
      priority === 'high'
        ? 'Extremely passionate, electrifying Gulf Arabic football commentator shouting in a packed stadium, dramatic, fast, heroic energy like Fares Awad'
        : 'Passionate, lively Arabic football TV commentator during an exciting live La Liga match, crisp diction, energetic cadence';

    const interaction = await audioAi.interactions.create({
      model: 'gemini-3.8-flash-lite-tts',
      input: [
        {
          type: 'text',
          text: rawText,
          annotations: [
            {
              type: 'speech_metadata',
              style,
            },
          ],
        },
      ],
      response_format: { type: 'audio' },
      generation_config: {
        speech_config: [
          {
            language: 'ar-EG',
            voice: 'Fenrir',
          },
        ],
      },
      store: false,
    });

    const audio = interaction.output_audio;
    if (!audio?.data) {
      res.status(502).json({ error: 'No audio returned from TTS model' });
      return;
    }

    if (ttsCache.size >= MAX_CACHE) {
      const oldest = ttsCache.keys().next().value;
      if (oldest) ttsCache.delete(oldest);
    }
    ttsCache.set(cacheKey, audio.data);

    res.json({
      audioBase64: audio.data,
      mimeType: audio.mime_type || 'audio/wav',
      cached: false,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'TTS generation failed';
    console.error('[commentary-tts]', msg);
    res.status(502).json({ error: msg });
  }
});

interface RoomPeer {
  ws: WebSocket;
  team: string;
  role: 'host' | 'guest';
}

interface OnlineRoom {
  code: string;
  host: RoomPeer;
  guest: RoomPeer | null;
  createdAt: number;
}

const rooms = new Map<string, OnlineRoom>();
const socketMeta = new WeakMap<WebSocket, { code: string; role: 'host' | 'guest' }>();

function makeRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return rooms.has(code) ? makeRoomCode() : code;
}

function safeSend(ws: WebSocket | null | undefined, payload: unknown) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    try {
      ws.send(JSON.stringify(payload));
    } catch {
      // ignore closed socket error
    }
  }
}

function removeFromRoom(ws: WebSocket) {
  const meta = socketMeta.get(ws);
  if (!meta) return;
  socketMeta.delete(ws);
  const room = rooms.get(meta.code);
  if (!room) return;
  if (meta.role === 'host') {
    safeSend(room.guest?.ws, { type: 'room:opponent_left' });
    if (room.guest) socketMeta.delete(room.guest.ws);
    rooms.delete(meta.code);
  } else {
    room.guest = null;
    safeSend(room.host.ws, { type: 'room:opponent_left' });
  }
}

app.get('/api/rooms/stats', (_req: Request, res: Response) => {
  let waitingPlayers = 0;
  rooms.forEach((r) => {
    if (!r.guest) waitingPlayers += 1;
  });
  res.json({
    activeRooms: rooms.size,
    waitingPlayers,
  });
});

async function start() {
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.use((_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const httpServer = http.createServer(app);
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

  wss.on('connection', (ws) => {
    ws.on('message', (raw) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(raw));
      } catch {
        return;
      }
      const type = String(msg.type || '');

      if (type === 'chat:ping') {
        safeSend(ws, { type: 'chat:pong', t: msg.t });
        return;
      }

      if (type === 'room:create') {
        removeFromRoom(ws);
        const code = makeRoomCode();
        const team = typeof msg.team === 'string' && msg.team.trim() ? msg.team.trim() : 'Real Madrid';
        rooms.set(code, {
          code,
          host: { ws, team, role: 'host' },
          guest: null,
          createdAt: Date.now(),
        });
        socketMeta.set(ws, { code, role: 'host' });
        safeSend(ws, { type: 'room:created', code, role: 'host', team });
        return;
      }

      if (type === 'room:join') {
        const code = typeof msg.code === 'string' ? msg.code.trim().toUpperCase() : '';
        const team = typeof msg.team === 'string' && msg.team.trim() ? msg.team.trim() : 'Barcelona';
        const room = rooms.get(code);
        if (!room) {
          safeSend(ws, { type: 'room:error', message: 'الغرفة غير موجودة. تأكد من الكود.' });
          return;
        }
        if (room.guest) {
          safeSend(ws, { type: 'room:error', message: 'الغرفة ممتلئة حالياً.' });
          return;
        }
        removeFromRoom(ws);
        room.guest = { ws, team, role: 'guest' };
        socketMeta.set(ws, { code, role: 'guest' });
        safeSend(room.host.ws, {
          type: 'room:ready',
          code,
          role: 'host',
          hostTeam: room.host.team,
          guestTeam: team,
        });
        safeSend(ws, {
          type: 'room:ready',
          code,
          role: 'guest',
          hostTeam: room.host.team,
          guestTeam: team,
        });
        return;
      }

      if (type === 'room:quick') {
        const team = typeof msg.team === 'string' && msg.team.trim() ? msg.team.trim() : 'Real Madrid';
        let openRoom: OnlineRoom | null = null;
        for (const r of rooms.values()) {
          if (!r.guest && r.host.ws !== ws) {
            openRoom = r;
            break;
          }
        }
        if (openRoom) {
          removeFromRoom(ws);
          openRoom.guest = { ws, team, role: 'guest' };
          socketMeta.set(ws, { code: openRoom.code, role: 'guest' });
          safeSend(openRoom.host.ws, {
            type: 'room:ready',
            code: openRoom.code,
            role: 'host',
            hostTeam: openRoom.host.team,
            guestTeam: team,
          });
          safeSend(ws, {
            type: 'room:ready',
            code: openRoom.code,
            role: 'guest',
            hostTeam: openRoom.host.team,
            guestTeam: team,
          });
        } else {
          removeFromRoom(ws);
          const code = makeRoomCode();
          rooms.set(code, {
            code,
            host: { ws, team, role: 'host' },
            guest: null,
            createdAt: Date.now(),
          });
          socketMeta.set(ws, { code, role: 'host' });
          safeSend(ws, { type: 'room:created', code, role: 'host', team, waitingQuick: true });
        }
        return;
      }

      if (type === 'room:leave') {
        removeFromRoom(ws);
        return;
      }

      if (type === 'match:input') {
        const meta = socketMeta.get(ws);
        if (!meta) return;
        const room = rooms.get(meta.code);
        if (!room) return;
        if (meta.role === 'guest') {
          safeSend(room.host.ws, {
            type: 'match:input',
            x: Number(msg.x) || 0,
            y: Number(msg.y) || 0,
            action: typeof msg.action === 'string' ? msg.action : undefined,
          });
        }
        return;
      }

      if (type === 'match:state') {
        const meta = socketMeta.get(ws);
        if (!meta || meta.role !== 'host') return;
        const room = rooms.get(meta.code);
        if (!room?.guest) return;
        safeSend(room.guest.ws, {
          type: 'match:state',
          snapshot: msg.snapshot,
        });
      }
    });

    ws.on('close', () => removeFromRoom(ws));
    ws.on('error', () => removeFromRoom(ws));
  });

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Trible Football 3D server + WS running on http://localhost:${PORT}`);
  });
}

start().catch((e) => {
  console.error(e);
  process.exit(1);
});
