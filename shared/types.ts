export type PlayerId = string;

export type GameId = 'spy' | 'sync' | 'bets' | 'who' | 'wishes' | 'auction' | 'date' | 'tot' | 'closer';

export interface Player {
  id: PlayerId;
  name: string;
  connected: boolean;
  /** Player confirmed they are 18+ (needed for adult games). */
  ageOk: boolean;
  /** Player has saved their boundaries (which content tags to exclude). */
  boundariesSet: boolean;
}

export interface GameState {
  id: GameId | null;
  phase: string;
  round: number;
  seed: number;
  /** Public game data. Flat keys (e.g. `cur:<pid>`) so concurrent patches do not clobber each other. */
  data: Record<string, unknown>;
}

/** Numbers a game adds to the evening score: no answers, no texts. */
export interface GameStats {
  /** Winner of a competitive game (one evening point, 👑). Absent on a tie or in a cooperative game. */
  win?: PlayerId;
  /** Rounds where the two matched, out of `of` compared rounds: the evening's "chemistry" (💞). */
  hit?: number;
  of?: number;
}

/** One finished (or left) game in the evening log. Survives `selectGame`. */
export interface EveningEntry {
  seed: number;
  gameId: GameId;
  /** Short public summary, e.g. "6 совпадений из 8". */
  result: string;
  at: number;
  /** Optional: entries logged before the evening score existed lack it. */
  stats?: GameStats;
}

export interface Timer {
  endsAt: number;
  durationMs: number;
}

export type MatchMode = 'strict' | 'soft';

export interface SecretMode {
  /** auto: reveal as soon as every player submitted; manual: only via `reveal` action. */
  reveal: 'auto' | 'manual';
  /** If set, the server never reveals raw values, only the keys both players accepted. */
  match?: MatchMode;
}

export type RevealResult =
  | { kind: 'all'; values: Record<PlayerId, unknown> }
  /** itemId -> 'yes' (both yes) | 'maybe' (soft mode: yes+maybe or maybe+maybe) */
  | { kind: 'match'; matches: Record<string, 'yes' | 'maybe'> };

/** How well the two already know each other: 1 just met (1–2 dates), 2 getting to know (3–10), 3 a couple. Picks the content. */
export type Stage = 1 | 2 | 3;
/** How bold the cards are: 1 light, 2 flirty, 3 spicy (spicy needs stage 2+). Not the 18+ games — those have their own setup. */
export type Spice = 1 | 2 | 3;
/** `stage` is optional: rooms saved before it existed lack it, and the menu asks for it first. */
export interface Settings {
  publicMode: boolean;
  stage?: Stage;
  spice?: Spice;
  /** What the loser of the evening does: a stake id from `src/content/stakes.ts`, or 'custom' (then `stakeText`). */
  stake?: string;
  /** A stake typed by a player; shown as is on both phones, like an invite note. */
  stakeText?: string;
  /** Tie broken by a coin: the `at` of the last log entry when it was flipped. The result is derived from it, nobody picks it. */
  coinAt?: number;
}

export interface RoomState {
  code: string;
  hostId: PlayerId;
  createdAt: number;
  updatedAt: number;
  version: number;
  players: Player[];
  /** Server-only per-player data. */
  private: Record<PlayerId, { blocked: string[] }>;
  settings: Settings;
  game: GameState;
  scores: Record<string, number>;
  /** Server-only: key -> playerId -> value. */
  secrets: Record<string, Record<PlayerId, unknown>>;
  secretModes: Record<string, SecretMode>;
  revealed: Record<string, RevealResult>;
  timers: Record<string, Timer>;
  /** Evening log; optional because rooms saved before it existed lack it. */
  log?: EveningEntry[];
}

/** What a single player is allowed to see. */
export interface RoomView {
  code: string;
  hostId: PlayerId;
  version: number;
  players: Player[];
  settings: Settings;
  game: GameState;
  scores: Record<string, number>;
  /** key -> players that already submitted (values hidden). */
  submitted: Record<string, PlayerId[]>;
  /** My own submitted secret values. */
  mine: Record<string, unknown>;
  revealed: Record<string, RevealResult>;
  timers: Record<string, Timer>;
  log: EveningEntry[];
  myBlocked: string[];
  /** Union of everyone's blocked tags (who blocked what stays hidden). */
  blockedTags: string[];
}

export interface Guard {
  phase?: string;
  round?: number;
  seed?: number;
  gameId?: GameId | null;
  /** game.data keys that must NOT exist yet. */
  absent?: string[];
}

export type Action =
  | { type: 'setProfile'; name?: string; ageOk?: boolean; blocked?: string[] }
  | { type: 'setSettings'; publicMode?: boolean; stage?: Stage; spice?: Spice; stake?: string | null; stakeText?: string; coinAt?: number }
  | {
      type: 'selectGame';
      gameId: GameId | null;
      phase?: string;
      seed?: number;
      data?: Record<string, unknown>;
      scores?: Record<string, number>;
    }
  | { type: 'patchGame'; phase?: string; round?: number; data?: Record<string, unknown> }
  | { type: 'submitSecret'; key: string; value: unknown; reveal?: 'auto' | 'manual'; match?: MatchMode }
  | { type: 'reveal'; key: string }
  | { type: 'startTimer'; key: string; ms: number }
  | { type: 'addScore'; key: string; delta: number }
  /** Upserts the current game's summary into the evening log (keyed by game seed). */
  | { type: 'logGame'; result: string; stats?: GameStats }
  | { type: 'batch'; if?: Guard; actions: Action[] };

/**
 * Messages on the Supabase Realtime broadcast channel `room:<CODE>` (event "msg").
 * The host phone is the authority; guests send hello/action, the host answers with
 * per-recipient views. Every client on the channel can technically see every message,
 * so `to` is addressing, not encryption.
 */
export type BusMessage =
  | { t: 'hello'; from: PlayerId; session: string; name: string }
  | { t: 'action'; from: PlayerId; session: string; seq: number; action: Action }
  | { t: 'view'; to: PlayerId; session: string; ack: number; view: RoomView; now: number }
  | { t: 'error'; to: PlayerId; code: string; message: string };

export interface PresenceMember {
  id: PlayerId;
  role: 'host' | 'guest';
}
