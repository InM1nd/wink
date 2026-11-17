import type { Action, PlayerId, RoomState, RoomView } from '../../shared/types.ts';
import { applyAction, createRoom, joinRoom, projectRoom } from '../../shared/room.ts';

export type ConnStatus = 'connecting' | 'online' | 'offline';

export interface TransportState {
  status: ConnStatus;
  view: RoomView | null;
  /** serverNow - localNow, for timers. */
  clockOffset: number;
  error: { code: string; message: string } | null;
  /** Guest only: the host phone is not on the channel right now. */
  waitingForHost: boolean;
}

export interface Transport {
  readonly local: boolean;
  /** Player whose eyes are on the screen right now. */
  viewer(): PlayerId;
  send(action: Action): void;
  subscribe(cb: (s: TransportState) => void): () => void;
  close(): void;
}

export abstract class BaseTransport {
  protected state: TransportState = { status: 'connecting', view: null, clockOffset: 0, error: null, waitingForHost: false };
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

/**
 * Single-phone (pass-and-play) mode: runs the same room reducer in the browser
 * with two local players. `switchViewer` is called after the phone is handed over.
 */
export class LocalTransport extends BaseTransport implements Transport {
  readonly local = true;
  private room: RoomState;
  private current: PlayerId;
  readonly ids: [PlayerId, PlayerId] = ['p1', 'p2'];

  /** `saved` resumes a game (e.g. after the phone killed the tab); `persist` is called after every change. */
  private persist?: (room: RoomState) => void;

  constructor(names: [string, string], opts: { saved?: RoomState; persist?: (room: RoomState) => void } = {}) {
    super();
    const now = Date.now();
    if (opts.saved) this.room = opts.saved;
    else {
      this.room = createRoom('LOCAL', 'p1', names[0], now);
      joinRoom(this.room, 'p2', names[1], now);
    }
    this.persist = opts.persist;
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
    this.persist?.(this.room);
    this.emit({ status: 'online', view: projectRoom(this.room, this.current), clockOffset: 0 });
  }

  send(action: Action) {
    const r = applyAction(this.room, this.current, action, Date.now());
    if (!r.ok && r.code !== 'stale') this.emit({ error: { code: r.code, message: r.message } });
    this.publish();
  }

  close() {}
}
