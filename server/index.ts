import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve } from 'node:path';
import { WebSocketServer, WebSocket } from 'ws';
import {
  applyAction,
  createRoom,
  joinRoom,
  makeRoomCode,
  normalizeCode,
  projectRoom,
  setConnected,
} from '../shared/room.ts';
import type { ClientMessage, RoomState, ServerMessage } from '../shared/types.ts';

const PORT = Number(process.env.PORT ?? 8787);
const DIST = resolve(process.env.DIST_DIR ?? join(import.meta.dirname, '..', 'dist'));
const ROOM_TTL_MS = 12 * 60 * 60 * 1000;

interface Conn {
  ws: WebSocket;
  code: string | null;
  playerId: string | null;
  alive: boolean;
}

const rooms = new Map<string, RoomState>();
const conns = new Set<Conn>();

function send(ws: WebSocket, msg: ServerMessage) {
  if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(msg));
}

function broadcast(code: string) {
  const room = rooms.get(code);
  if (!room) return;
  const now = Date.now();
  for (const c of conns) {
    if (c.code === code && c.playerId) send(c.ws, { t: 'state', view: projectRoom(room, c.playerId), now });
  }
}

function isPlayerOnline(code: string, playerId: string) {
  for (const c of conns) if (c.code === code && c.playerId === playerId && c.ws.readyState === WebSocket.OPEN) return true;
  return false;
}

function handleMessage(conn: Conn, raw: string) {
  let msg: ClientMessage;
  try {
    msg = JSON.parse(raw);
  } catch {
    return send(conn.ws, { t: 'error', code: 'bad_json', message: 'Некорректное сообщение' });
  }
  const now = Date.now();
  if (msg.t === 'ping') return send(conn.ws, { t: 'pong', now });

  if (msg.t === 'hello') {
    const playerId = String(msg.playerId ?? '').slice(0, 64);
    if (!playerId) return send(conn.ws, { t: 'error', code: 'no_player', message: 'Нет id игрока' });
    let room: RoomState | undefined;
    if (msg.create) {
      let code = makeRoomCode();
      while (rooms.has(code)) code = makeRoomCode();
      room = createRoom(code, playerId, msg.name, now);
      rooms.set(code, room);
    } else {
      const code = normalizeCode(msg.code ?? '');
      room = rooms.get(code);
      if (!room) return send(conn.ws, { t: 'error', code: 'no_room', message: 'Комната не найдена или устарела' });
      const r = joinRoom(room, playerId, msg.name, now);
      if (!r.ok) return send(conn.ws, { t: 'error', code: r.code, message: r.message });
    }
    conn.code = room.code;
    conn.playerId = playerId;
    send(conn.ws, { t: 'welcome', code: room.code, playerId });
    return broadcast(room.code);
  }

  if (msg.t === 'action') {
    if (!conn.code || !conn.playerId) return send(conn.ws, { t: 'error', code: 'no_room', message: 'Сначала войдите в комнату' });
    const room = rooms.get(conn.code);
    if (!room) return send(conn.ws, { t: 'error', code: 'no_room', message: 'Комната не найдена или устарела' });
    const r = applyAction(room, conn.playerId, msg.action, now);
    if (!r.ok) {
      // 'stale' is expected when both phones press "Дальше" at the same time.
      if (r.code !== 'stale') send(conn.ws, { t: 'error', code: r.code, message: r.message });
      return;
    }
    return broadcast(room.code);
  }
}

// ---------- static files (production) ----------
const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.ico': 'image/x-icon',
};

async function serveStatic(req: IncomingMessage, res: ServerResponse) {
  const url = new URL(req.url ?? '/', 'http://x');
  if (url.pathname === '/healthz') {
    res.writeHead(200, { 'content-type': 'text/plain' });
    return res.end(`ok rooms=${rooms.size}`);
  }
  let file = normalize(join(DIST, decodeURIComponent(url.pathname)));
  if (!file.startsWith(DIST)) {
    res.writeHead(403);
    return res.end();
  }
  try {
    const s = await stat(file);
    if (s.isDirectory()) file = join(file, 'index.html');
    await stat(file);
  } catch {
    file = join(DIST, 'index.html'); // SPA fallback, e.g. /r/ABCD
  }
  try {
    const body = await readFile(file);
    const ext = extname(file);
    res.writeHead(200, {
      'content-type': MIME[ext] ?? 'application/octet-stream',
      'cache-control': file.includes('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache',
    });
    res.end(body);
  } catch {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('Клиент не собран. Запустите npm run build.');
  }
}

const server = createServer((req, res) => void serveStatic(req, res));
const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 64 * 1024 });

wss.on('connection', (ws) => {
  const conn: Conn = { ws, code: null, playerId: null, alive: true };
  conns.add(conn);
  ws.on('pong', () => (conn.alive = true));
  ws.on('message', (data) => handleMessage(conn, data.toString()));
  ws.on('close', () => {
    conns.delete(conn);
    if (conn.code && conn.playerId) {
      const room = rooms.get(conn.code);
      if (room && !isPlayerOnline(conn.code, conn.playerId)) {
        setConnected(room, conn.playerId, false, Date.now());
        broadcast(conn.code);
      }
    }
  });
});

// Heartbeat: drop dead sockets so the partner sees "не в сети".
setInterval(() => {
  for (const c of conns) {
    if (!c.alive) {
      c.ws.terminate();
      continue;
    }
    c.alive = false;
    c.ws.ping();
  }
}, 15_000).unref();

// Garbage-collect idle rooms.
setInterval(() => {
  const now = Date.now();
  for (const [code, room] of rooms) {
    if (now - room.updatedAt > ROOM_TTL_MS && ![...conns].some((c) => c.code === code)) rooms.delete(code);
  }
}, 10 * 60_000).unref();

server.listen(PORT, () => {
  console.log(`[couple-games] server on http://localhost:${PORT} (ws: /ws, static: ${DIST})`);
});
