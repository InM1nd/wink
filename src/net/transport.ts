import type { Action, ClientMessage, PlayerId, RoomState, RoomView, ServerMessage } from '../../shared/types.ts';
import { applyAction, createRoom, joinRoom, projectRoom } from '../../shared/room.ts';

export type ConnStatus = 'connecting' | 'online' | 'offline';

export interface TransportState {
  status: ConnStatus;
  view: RoomView | null;
  /** serverNow - localNow, for timers. */
  clockOffset: number;
  error: { code: string; message: string } | null;
}

export interface Transport {
  readonly local: boolean;
  /** Player whose eyes are on the screen right now. */
  viewer(): PlayerId;
  send(action: Action): void;
  subscribe(cb: (s: TransportState) => void): () => void;
  close(): void;
}

abstract class BaseTransport {
  protected state: TransportState = { status: 'connecting', view: null, clockOffset: 0, error: null };
  private subs = new Set<(s: TransportState) => void>();
  subscribe(cb: (s: TransportState) => void) {
    this.subs.add(cb);
    cb(this.state);
    return () => void this.subs.delete(cb);
  }
  protected emit(patch: Partial<TransportState>) {
    this.state = { ...this.state, ...patch };
    this.subs.forEach((cb) => cb(this.state));
  }
}

export function wsUrl(): string {
  const env = import.meta.env.VITE_WS_URL as string | undefined;
  if (env) return env;
  const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${location.host}/ws`;
}

/** Online mode: talks to server/index.ts, reconnects with backoff and re-sends hello. */
export class WsTransport extends BaseTransport implements Transport {
  readonly local = false;
  private ws: WebSocket | null = null;
  private retry = 0;
  private closed = false;
  private code: string | null;
  private create: boolean;
  private pingTimer: number | undefined;
  private queue: Action[] = [];
  private playerId: string;
  private name: string;
  private onCode: (code: string) => void;

  constructor(opts: { playerId: string; name: string; code?: string; create?: boolean; onCode: (code: string) => void }) {
    super();
    this.playerId = opts.playerId;
    this.name = opts.name;
    this.code = opts.code ?? null;
    this.create = !!opts.create;
    this.onCode = opts.onCode;
    this.connect();
    window.addEventListener('online', this.kick);
    document.addEventListener('visibilitychange', this.kick);
  }

  viewer() {
    return this.playerId;
  }

  private kick = () => {
    if (document.visibilityState === 'visible' && (!this.ws || this.ws.readyState > 1)) {
      this.retry = 0;
      this.connect();
    }
  };

  private connect() {
    if (this.closed) return;
    this.ws?.close();
    this.emit({ status: 'connecting' });
    const ws = new WebSocket(wsUrl());
    this.ws = ws;
    ws.onopen = () => {
      this.retry = 0;
      const hello: ClientMessage = this.code
        ? { t: 'hello', code: this.code, playerId: this.playerId, name: this.name }
        : { t: 'hello', create: this.create, playerId: this.playerId, name: this.name };
      ws.send(JSON.stringify(hello));
      clearInterval(this.pingTimer);
      this.pingTimer = window.setInterval(() => this.raw({ t: 'ping' }), 20_000);
    };
    ws.onmessage = (ev) => this.onMessage(JSON.parse(String(ev.data)) as ServerMessage);
    ws.onclose = () => {
      if (this.ws !== ws) return;
      clearInterval(this.pingTimer);
      this.emit({ status: 'offline' });
      if (this.closed) return;
      const delay = Math.min(5000, 400 * 2 ** this.retry++);
      setTimeout(() => this.ws === ws && this.connect(), delay);
    };
  }

  private onMessage(msg: ServerMessage) {
    switch (msg.t) {
      case 'welcome':
        this.code = msg.code;
        this.create = false;
        this.onCode(msg.code);
        this.emit({ status: 'online', error: null });
        for (const a of this.queue.splice(0)) this.send(a);
        break;
      case 'state':
        this.emit({ view: msg.view, clockOffset: msg.now - Date.now(), status: 'online' });
        break;
      case 'error':
        this.emit({ error: { code: msg.code, message: msg.message } });
        if (msg.code === 'no_room' || msg.code === 'room_full') this.close();
        break;
      case 'pong':
        this.emit({ clockOffset: msg.now - Date.now() });
        break;
    }
  }

  private raw(msg: ClientMessage) {
    if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(msg));
  }

  send(action: Action) {
    if (this.state.status === 'online' && this.ws?.readyState === WebSocket.OPEN) this.raw({ t: 'action', action });
    else this.queue.push(action);
  }

  close() {
    this.closed = true;
    clearInterval(this.pingTimer);
    window.removeEventListener('online', this.kick);
    document.removeEventListener('visibilitychange', this.kick);
    this.ws?.close();
  }
}

/**
 * Single-phone (pass-and-play) mode: runs the same room reducer in the browser
 * with two local players. `switchViewer` is called after the phone is handed over.
 */
export class LocalTransport extends BaseTransport implements Transport {
  readonly local = true;
  private room: RoomState;
  private current: PlayerId;
  readonly ids: [PlayerId, PlayerId] = ['p1', 'p2'];

  constructor(names: [string, string]) {
    super();
    const now = Date.now();
    this.room = createRoom('LOCAL', 'p1', names[0], now);
    joinRoom(this.room, 'p2', names[1], now);
    this.current = 'p1';
    this.publish();
  }

  viewer() {
    return this.current;
  }

  switchViewer(to?: PlayerId) {
    this.current = to ?? (this.current === 'p1' ? 'p2' : 'p1');
    this.publish();
  }

  private publish() {
    this.emit({ status: 'online', view: projectRoom(this.room, this.current), clockOffset: 0 });
  }

  send(action: Action) {
    const r = applyAction(this.room, this.current, action, Date.now());
    if (!r.ok && r.code !== 'stale') this.emit({ error: { code: r.code, message: r.message } });
    this.publish();
  }

  close() {}
}
