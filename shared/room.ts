import type {
  Action,
  EveningEntry,
  GameStats,
  Guard,
  MatchMode,
  PlayerId,
  RevealResult,
  RoomState,
  RoomView,
} from './types.ts';

export const MAX_PLAYERS = 2;
const MAX_SECRET_BYTES = 20_000;
const MAX_NAME = 24;
const MAX_LOG = 30;
const MAX_LOG_TEXT = 300;
const MAX_STAT_ROUNDS = 100;
const MAX_STAKE_TEXT = 60;
const STAKE_ID = /^[a-z][a-zA-Z]{1,23}$/;
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function makeRoomCode(rand: () => number = Math.random): string {
  let s = '';
  for (let i = 0; i < 4; i++) s += CODE_ALPHABET[Math.floor(rand() * CODE_ALPHABET.length)];
  return s;
}

export function normalizeCode(code: string): string {
  return code.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
}

export function cleanName(name: string): string {
  const n = String(name ?? '').trim().slice(0, MAX_NAME);
  return n || '?';
}

export function createRoom(code: string, hostId: PlayerId, hostName: string, now: number): RoomState {
  const room: RoomState = {
    code,
    hostId,
    createdAt: now,
    updatedAt: now,
    version: 0,
    players: [],
    private: {},
    settings: { publicMode: false },
    game: { id: null, phase: 'menu', round: 0, seed: 1, data: {} },
    scores: {},
    secrets: {},
    secretModes: {},
    revealed: {},
    timers: {},
    log: [],
  };
  joinRoom(room, hostId, hostName, now);
  return room;
}

export type JoinResult = { ok: true } | { ok: false; code: 'room_full'; message: string };

export function joinRoom(room: RoomState, playerId: PlayerId, name: string, now: number): JoinResult {
  const existing = room.players.find((p) => p.id === playerId);
  if (existing) {
    existing.connected = true;
    if (name) existing.name = cleanName(name);
  } else {
    if (room.players.length >= MAX_PLAYERS) {
      return { ok: false, code: 'room_full', message: 'В комнате уже двое' };
    }
    room.players.push({ id: playerId, name: cleanName(name), connected: true, ageOk: false, boundariesSet: false });
    room.private[playerId] = { blocked: [] };
  }
  touch(room, now);
  return { ok: true };
}

export function setConnected(room: RoomState, playerId: PlayerId, connected: boolean, now: number): void {
  const p = room.players.find((x) => x.id === playerId);
  if (p && p.connected !== connected) {
    p.connected = connected;
    touch(room, now);
  }
}

function touch(room: RoomState, now: number) {
  room.updatedAt = now;
  room.version++;
}

export type ApplyResult = { ok: true } | { ok: false; code: string; message: string };

const fail = (code: string, message: string): ApplyResult => ({ ok: false, code, message });

function checkGuard(room: RoomState, g: Guard | undefined): boolean {
  if (!g) return true;
  if (g.phase !== undefined && room.game.phase !== g.phase) return false;
  if (g.round !== undefined && room.game.round !== g.round) return false;
  if (g.seed !== undefined && room.game.seed !== g.seed) return false;
  if (g.gameId !== undefined && room.game.id !== g.gameId) return false;
  if (g.absent && g.absent.some((k) => k in room.game.data)) return false;
  return true;
}

/**
 * Applies a client action to the room (mutates). Same code runs on the server
 * and in single-phone (local) mode, so behaviour is identical.
 */
export function applyAction(room: RoomState, actor: PlayerId, action: Action, now: number): ApplyResult {
  if (!room.players.some((p) => p.id === actor)) return fail('not_in_room', 'Вы не в комнате');
  if (action.type === 'batch') {
    if (!checkGuard(room, action.if)) return fail('stale', 'Состояние уже изменилось');
    if (!Array.isArray(action.actions)) return fail('bad_action', 'Некорректное действие');
    for (const a of action.actions) {
      if (a.type === 'batch') return fail('bad_action', 'Вложенный batch запрещён');
      const r = applyOne(room, actor, a, now);
      if (!r.ok) return r;
    }
    touch(room, now);
    return { ok: true };
  }
  const r = applyOne(room, actor, action, now);
  if (r.ok) touch(room, now);
  return r;
}

function applyOne(room: RoomState, actor: PlayerId, a: Action, now: number): ApplyResult {
  const me = room.players.find((p) => p.id === actor)!;
  switch (a.type) {
    case 'setProfile': {
      if (a.name !== undefined) me.name = cleanName(a.name);
      if (a.ageOk !== undefined) me.ageOk = !!a.ageOk;
      if (a.blocked !== undefined) {
        if (!Array.isArray(a.blocked)) return fail('bad_action', 'blocked must be array');
        room.private[actor] = { blocked: a.blocked.map(String).slice(0, 50) };
        me.boundariesSet = true;
      }
      return { ok: true };
    }
    case 'setSettings': {
      if (a.publicMode !== undefined) room.settings.publicMode = !!a.publicMode;
      if (a.stage !== undefined) {
        if (a.stage !== 1 && a.stage !== 2 && a.stage !== 3) return { ok: false, code: 'bad_stage', message: 'Неизвестная ступень' };
        room.settings.stage = a.stage;
      }
      if (a.spice !== undefined) {
        if (a.spice !== 1 && a.spice !== 2 && a.spice !== 3) return { ok: false, code: 'bad_spice', message: 'Неизвестная острота' };
        room.settings.spice = a.spice;
      }
      if (a.stake !== undefined) {
        // Ids only (the text lives in src/content/stakes.ts); a client that does not know an id shows nothing.
        if (a.stake === null) delete room.settings.stake;
        else if (typeof a.stake === 'string' && STAKE_ID.test(a.stake)) room.settings.stake = a.stake;
        else return fail('bad_stake', 'Неизвестная ставка');
      }
      if (a.stakeText !== undefined) {
        const text = String(a.stakeText).trim().slice(0, MAX_STAKE_TEXT);
        if (text) room.settings.stakeText = text;
        else delete room.settings.stakeText;
      }
      if (a.coinAt !== undefined) {
        const at = Number(a.coinAt);
        if (!Number.isFinite(at) || at < 0) return fail('bad_action', 'coinAt must be a time');
        room.settings.coinAt = at;
      }
      return { ok: true };
    }
    case 'selectGame': {
      room.game = {
        id: a.gameId,
        phase: a.phase ?? (a.gameId ? 'play' : 'menu'),
        round: 0,
        seed: a.seed ?? Math.floor(Math.random() * 2 ** 31),
        data: a.data ?? {},
      };
      room.scores = a.scores ?? {};
      room.secrets = {};
      room.secretModes = {};
      room.revealed = {};
      room.timers = {};
      return { ok: true };
    }
    case 'patchGame': {
      if (a.phase !== undefined) room.game.phase = String(a.phase);
      if (a.round !== undefined) room.game.round = Number(a.round) || 0;
      if (a.data) Object.assign(room.game.data, a.data);
      return { ok: true };
    }
    case 'submitSecret': {
      const key = String(a.key);
      if (room.revealed[key]) return fail('already_revealed', 'Ответы уже открыты');
      if (JSON.stringify(a.value ?? null).length > MAX_SECRET_BYTES) return fail('too_big', 'Слишком большой ответ');
      if (!room.secretModes[key]) room.secretModes[key] = { reveal: a.reveal ?? 'auto', match: a.match };
      (room.secrets[key] ??= {})[actor] = a.value ?? null;
      const mode = room.secretModes[key];
      if (mode.reveal === 'auto' && room.players.length >= MAX_PLAYERS && room.players.every((p) => p.id in room.secrets[key])) {
        doReveal(room, key);
      }
      return { ok: true };
    }
    case 'reveal': {
      if (!room.secrets[a.key]) return fail('no_secret', 'Нечего открывать');
      doReveal(room, a.key);
      return { ok: true };
    }
    case 'startTimer': {
      const ms = Math.max(0, Math.min(60 * 60 * 1000, Number(a.ms) || 0));
      room.timers[String(a.key)] = { endsAt: now + ms, durationMs: ms };
      return { ok: true };
    }
    case 'logGame': {
      const g = room.game;
      if (!g.id) return fail('no_game', 'Игра не выбрана');
      const log = (room.log ??= []);
      const entry: EveningEntry = { seed: g.seed, gameId: g.id, result: String(a.result ?? '').slice(0, MAX_LOG_TEXT), at: now };
      const stats = cleanStats(room, a.stats);
      if (stats) entry.stats = stats;
      const i = log.findIndex((e) => e.seed === g.seed && e.gameId === g.id);
      if (i >= 0) log[i] = entry;
      else log.push(entry);
      if (log.length > MAX_LOG) log.splice(0, log.length - MAX_LOG);
      return { ok: true };
    }
    case 'addScore': {
      room.scores[a.key] = (room.scores[a.key] ?? 0) + (Number(a.delta) || 0);
      return { ok: true };
    }
    default:
      return fail('bad_action', 'Неизвестное действие');
  }
}

/** Stats come from a client: keep only a known winner and small whole round counts (hit ≤ of). */
function cleanStats(room: RoomState, s: unknown): GameStats | undefined {
  if (!s || typeof s !== 'object') return undefined;
  const { win, hit, of } = s as Record<string, unknown>;
  const out: GameStats = {};
  if (typeof win === 'string' && room.players.some((p) => p.id === win)) out.win = win;
  const total = Math.floor(Number(of));
  if (Number.isFinite(total) && total > 0 && total <= MAX_STAT_ROUNDS) {
    out.of = total;
    out.hit = Math.max(0, Math.min(total, Math.floor(Number(hit)) || 0));
  }
  return Object.keys(out).length ? out : undefined;
}

function doReveal(room: RoomState, key: string) {
  const values = room.secrets[key] ?? {};
  const mode = room.secretModes[key];
  let result: RevealResult;
  if (mode?.match) {
    result = { kind: 'match', matches: matchAnswers(Object.values(values), mode.match) };
  } else {
    result = { kind: 'all', values: { ...values } };
  }
  room.revealed[key] = result;
  delete room.secrets[key];
}

/**
 * Each value is a map itemId -> 'yes' | 'maybe' | 'no'. Returns only items everyone accepted.
 * strict: all 'yes'. soft: all in {yes, maybe} -> 'yes' if all yes, else 'maybe'.
 */
export function matchAnswers(values: unknown[], mode: MatchMode): Record<string, 'yes' | 'maybe'> {
  const maps = values.filter((v): v is Record<string, unknown> => !!v && typeof v === 'object');
  const out: Record<string, 'yes' | 'maybe'> = {};
  if (maps.length < 2) return out;
  for (const id of Object.keys(maps[0])) {
    const answers = maps.map((m) => m[id]);
    if (answers.every((x) => x === 'yes')) out[id] = 'yes';
    else if (mode === 'soft' && answers.every((x) => x === 'yes' || x === 'maybe')) out[id] = 'maybe';
  }
  return out;
}

export function projectRoom(room: RoomState, viewer: PlayerId): RoomView {
  const submitted: Record<string, PlayerId[]> = {};
  const mine: Record<string, unknown> = {};
  for (const [key, byPlayer] of Object.entries(room.secrets)) {
    submitted[key] = Object.keys(byPlayer);
    if (viewer in byPlayer) mine[key] = byPlayer[viewer];
  }
  const blocked = new Set<string>();
  for (const p of Object.values(room.private)) p.blocked.forEach((t) => blocked.add(t));
  return {
    code: room.code,
    hostId: room.hostId,
    version: room.version,
    players: room.players.map((p) => ({ ...p })),
    settings: { ...room.settings },
    game: structuredClone(room.game),
    scores: { ...room.scores },
    submitted,
    mine: structuredClone(mine),
    revealed: structuredClone(room.revealed),
    timers: structuredClone(room.timers),
    log: structuredClone(room.log ?? []),
    myBlocked: [...(room.private[viewer]?.blocked ?? [])],
    blockedTags: [...blocked].sort(),
  };
}
