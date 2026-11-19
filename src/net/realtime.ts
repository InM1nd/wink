import type { Action, BusMessage, PlayerId, PresenceMember, RoomState } from '../../shared/types.ts';
import { applyAction, createRoom, joinRoom, projectRoom, setConnected } from '../../shared/room.ts';
import type { Bus, BusFactory, BusStatus } from './bus.ts';
import { BaseTransport, type Transport } from './transport.ts';

/** Minimal key-value storage (localStorage in the browser, a Map in tests). */
export interface KV {
  get(key: string): string | null;
  set(key: string, value: string): void;
}

export const hostStateKey = (code: string) => `cg:host:${code}`;

/** Does this device host room `code` (state saved earlier by this player)? */
export function loadHostedRoom(kv: KV, code: string, playerId: PlayerId): RoomState | null {
  try {
    const raw = kv.get(hostStateKey(code));
    const room = raw ? (JSON.parse(raw) as RoomState) : null;
    return room && room.hostId === playerId ? room : null;
  } catch {
    return null;
  }
}

/** The slice of `Storage` (localStorage) that pruning needs; a fake in tests. */
export interface KeyedStorage {
  readonly length: number;
  key(index: number): string | null;
  getItem(key: string): string | null;
  removeItem(key: string): void;
}

export const HOSTED_ROOM_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
export const HOSTED_ROOM_MAX_COUNT = 10;

/**
 * Every room this phone hosted stays in storage under `cg:host:<CODE>`. Without cleanup they pile up
 * until localStorage is full, and then `persist()` silently fails and a host reload loses the game.
 * Drops rooms untouched for `maxAgeMs` (and unreadable ones), then keeps only the `maxCount` newest.
 * `keep` (the room being saved right now) is never dropped. Returns the removed codes.
 */
export function pruneHostedRooms(
  storage: KeyedStorage,
  now: number,
  { maxAgeMs = HOSTED_ROOM_MAX_AGE_MS, maxCount = HOSTED_ROOM_MAX_COUNT, keep }: { maxAgeMs?: number; maxCount?: number; keep?: string } = {},
): string[] {
  const prefix = hostStateKey('');
  const rooms: { code: string; at: number }[] = [];
  for (let i = 0; i < storage.length; i++) {
    const k = storage.key(i);
    if (!k?.startsWith(prefix)) continue;
    let at = -Infinity;
    try {
      const r = JSON.parse(storage.getItem(k) ?? '') as Partial<RoomState> | null;
      at = Number(r?.updatedAt ?? r?.createdAt) || -Infinity;
    } catch {
      /* unreadable → oldest */
    }
    rooms.push({ code: k.slice(prefix.length), at });
  }
  rooms.sort((a, b) => b.at - a.at);
  const drop = rooms.filter((r, i) => r.code !== keep && (now - r.at > maxAgeMs || i >= maxCount)).map((r) => r.code);
  for (const code of drop) storage.removeItem(hostStateKey(code));
  return drop;
}

export interface RealtimeOptions {
  role: 'host' | 'guest';
  code: string;
  playerId: PlayerId;
  name: string;
  bus: BusFactory;
  kv: KV;
  /** Guest: how often to re-send hello / unacknowledged actions. */
  resendMs?: number;
}

function randomSession(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

/**
 * Two-phone mode over a broadcast channel without a server.
 *
 * Host: owns the RoomState (shared/room.ts), applies its own and guests' actions,
 * persists the state to KV, sends each guest only that guest's projected view.
 * The host's own view never leaves the device.
 *
 * Guest: sends hello + numbered actions; keeps unacknowledged actions and re-sends
 * them until a view with `ack >= seq` arrives (broadcast is at-most-once).
 */
export class RealtimeTransport extends BaseTransport implements Transport {
  readonly local = false;
  readonly role: 'host' | 'guest';
  readonly code: string;
  private opts: RealtimeOptions;
  private bus: Bus;
  private closed = false;
  // host
  private room: RoomState | null = null;
  private guests = new Map<PlayerId, { session: string; lastSeq: number }>();
  // guest
  private session = randomSession();
  private seq = 0;
  private pending: { seq: number; action: Action }[] = [];
  private hostPresent = false;
  private gotView = false;
  private timer: ReturnType<typeof setInterval> | undefined;

  constructor(opts: RealtimeOptions) {
    super();
    this.opts = opts;
    this.role = opts.role;
    this.code = opts.code;
    const me: PresenceMember = { id: opts.playerId, role: opts.role };
    if (this.role === 'host') {
      const now = Date.now();
      const saved = loadHostedRoom(opts.kv, opts.code, opts.playerId);
      if (saved) {
        this.room = saved;
        for (const p of saved.players) if (p.id !== opts.playerId) setConnected(saved, p.id, false, now);
        joinRoom(saved, opts.playerId, opts.name, now);
      } else {
        this.room = createRoom(opts.code, opts.playerId, opts.name, now);
      }
      this.persist();
      this.emit({ status: 'connecting', view: projectRoom(this.room, opts.playerId), clockOffset: 0 });
    } else {
      this.emit({ status: 'connecting', waitingForHost: true });
      this.timer = setInterval(() => this.guestTick(), opts.resendMs ?? 2000);
    }
    this.bus = opts.bus(`room:${opts.code}`, me, {
      onMessage: (m) => (this.role === 'host' ? this.hostOnMessage(m) : this.guestOnMessage(m)),
      onPresence: (members) => (this.role === 'host' ? this.hostOnPresence(members) : this.guestOnPresence(members)),
      onStatus: (s) => this.onBusStatus(s),
    });
  }

  viewer() {
    return this.opts.playerId;
  }

  private onBusStatus(s: BusStatus) {
    if (this.role === 'host') this.emit({ status: s });
    else if (s !== 'online') this.emit({ status: s });
    else if (this.gotView && this.hostPresent) this.emit({ status: 'online' });
    if (s === 'online' && this.role === 'guest') this.hello();
  }

  // ---------------- host ----------------

  private persist() {
    if (this.room) this.opts.kv.set(hostStateKey(this.code), JSON.stringify(this.room));
  }

  private sendView(pid: PlayerId) {
    const g = this.guests.get(pid);
    if (!g || !this.room) return;
    this.bus.send({ t: 'view', to: pid, session: g.session, ack: g.lastSeq, view: projectRoom(this.room, pid), now: Date.now() });
  }

  private changed() {
    if (!this.room) return;
    this.persist();
    this.emit({ view: projectRoom(this.room, this.opts.playerId) });
    for (const pid of this.guests.keys()) this.sendView(pid);
  }

  private hostOnMessage(m: BusMessage) {
    const room = this.room!;
    if (m.t === 'hello') {
      const r = joinRoom(room, m.from, m.name, Date.now());
      if (!r.ok) return this.bus.send({ t: 'error', to: m.from, code: r.code, message: r.message });
      const g = this.guests.get(m.from);
      if (!g || g.session !== m.session) this.guests.set(m.from, { session: m.session, lastSeq: 0 });
      return this.changed();
    }
    if (m.t === 'action') {
      const g = this.guests.get(m.from);
      // unknown session (e.g. host reloaded or presence flickered): ask the guest to say hello again
      if (!g || g.session !== m.session) return this.bus.send({ t: 'error', to: m.from, code: 'rehello', message: '' });
      if (m.seq === g.lastSeq + 1) {
        g.lastSeq = m.seq;
        const r = applyAction(room, m.from, m.action, Date.now());
        if (!r.ok && r.code !== 'stale') this.bus.send({ t: 'error', to: m.from, code: r.code, message: r.message });
        if (r.ok) return this.changed();
      }
      // duplicate, gap or no-op: re-send view so the guest gets the current ack
      return this.sendView(m.from);
    }
  }

  private hostOnPresence(members: PresenceMember[]) {
    const room = this.room!;
    if (members.some((m) => m.role === 'host' && m.id !== this.opts.playerId)) {
      this.emit({ error: { code: 'code_taken', message: 'Этот код уже занят другой комнатой — создай новую' } });
    }
    const ids = new Set(members.map((m) => m.id));
    let dirty = false;
    for (const p of room.players) {
      if (p.id === this.opts.playerId) continue;
      const online = ids.has(p.id);
      if (p.connected !== online) {
        setConnected(room, p.id, online, Date.now());
        dirty = true;
      }
      if (!online) this.guests.delete(p.id);
    }
    if (dirty) this.changed();
  }

  // ---------------- guest ----------------

  private hello() {
    if (!this.closed) this.bus.send({ t: 'hello', from: this.opts.playerId, session: this.session, name: this.opts.name });
  }

  private guestTick() {
    if (!this.hostPresent) return;
    if (!this.gotView) return this.hello();
    for (const p of this.pending) this.bus.send({ t: 'action', from: this.opts.playerId, session: this.session, seq: p.seq, action: p.action });
  }

  private guestOnPresence(members: PresenceMember[]) {
    const present = members.some((m) => m.role === 'host');
    if (present && !this.hostPresent) {
      this.gotView = false; // host (re)appeared: re-handshake
      this.hello();
    }
    this.hostPresent = present;
    this.emit({ waitingForHost: !present, status: present && this.gotView ? 'online' : 'connecting' });
  }

  private guestOnMessage(m: BusMessage) {
    if (m.t === 'error' && m.to === this.opts.playerId) {
      if (m.code === 'rehello') {
        this.gotView = false;
        return this.hello();
      }
      this.emit({ error: { code: m.code, message: m.message } });
      if (m.code === 'room_full') this.close();
      return;
    }
    if (m.t !== 'view' || m.to !== this.opts.playerId || m.session !== this.session) return;
    this.gotView = true;
    const firstPending = this.pending[0]?.seq ?? this.seq + 1;
    if (m.ack < firstPending - 1) {
      // Host lost our counter (new session after host reload): re-number what is still pending.
      this.seq = m.ack;
      this.pending = this.pending.map((p) => ({ seq: ++this.seq, action: p.action }));
    } else {
      this.pending = this.pending.filter((p) => p.seq > m.ack);
    }
    this.emit({ view: m.view, clockOffset: m.now - Date.now(), status: 'online', waitingForHost: false, error: null });
    this.guestTick();
  }

  // ---------------- common ----------------

  send(action: Action) {
    if (this.closed) return;
    if (this.role === 'host') {
      const r = applyAction(this.room!, this.opts.playerId, action, Date.now());
      if (!r.ok && r.code !== 'stale') this.emit({ error: { code: r.code, message: r.message } });
      if (r.ok) this.changed();
      return;
    }
    const item = { seq: ++this.seq, action };
    this.pending.push(item);
    if (this.hostPresent && this.gotView) {
      this.bus.send({ t: 'action', from: this.opts.playerId, session: this.session, seq: item.seq, action });
    }
  }

  close() {
    this.closed = true;
    clearInterval(this.timer);
    this.bus.close();
  }
}
