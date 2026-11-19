import type { EveningEntry, PlayerId, Settings } from '../../shared/types.ts';

/**
 * The evening score, from the log only: 👑 evening points (one per competitive game won)
 * and 💞 chemistry (matched rounds out of compared rounds, across games). Pure: no language here.
 */
export interface EveningScore {
  crowns: Record<PlayerId, number>;
  hit: number;
  of: number;
  /** 0–100, or null before any matching game was played. */
  chemistry: number | null;
  /** More crowns; null on a tie (including 0 : 0). */
  leader: PlayerId | null;
  /** Games in the log. */
  games: number;
}

export function eveningScore(players: readonly { id: PlayerId }[], log: readonly EveningEntry[]): EveningScore {
  const crowns: Record<PlayerId, number> = Object.fromEntries(players.map((p) => [p.id, 0]));
  let hit = 0;
  let of = 0;
  for (const e of log) {
    const s = e.stats;
    if (!s) continue;
    if (s.win && s.win in crowns) crowns[s.win]++;
    if (s.of) {
      of += s.of;
      hit += Math.min(s.hit ?? 0, s.of);
    }
  }
  const [a, b] = players;
  const leader = a && b && crowns[a.id] !== crowns[b.id] ? (crowns[a.id] > crowns[b.id] ? a.id : b.id) : null;
  return { crowns, hit, of, chemistry: of ? Math.round((hit / of) * 100) : null, leader, games: log.length };
}

/** 1 opposites attract · 2 a spark · 3 same wavelength · 4 telepaths. */
export function chemistryTier(pct: number): 1 | 2 | 3 | 4 {
  return pct >= 85 ? 4 : pct >= 65 ? 3 : pct >= 40 ? 2 : 1;
}

/** Time of the newest log entry: it identifies "this state of the evening" for the coin. */
export const lastLogAt = (log: readonly EveningEntry[]) => log.reduce((m, e) => Math.max(m, e.at), 0);

/** Small stable string hash (FNV-1a). */
function hash(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/**
 * Who loses a tie: derived from the room code and the moment of the evening, so both phones get
 * the same answer and the player who taps "flip" cannot pick it.
 */
export function coinLoser(code: string, coinAt: number, players: readonly { id: PlayerId }[]): PlayerId {
  const ids = players.map((p) => p.id).sort();
  return ids[hash(`${code}:${coinAt}`) % ids.length];
}

export type Verdict =
  | { kind: 'none' }
  | { kind: 'winner'; winner: PlayerId; loser: PlayerId }
  /** Tied; `loser` is set once the coin was flipped for the current state of the evening. */
  | { kind: 'tie'; loser: PlayerId | null };

export function verdictOf(code: string, players: readonly { id: PlayerId }[], log: readonly EveningEntry[], settings: Pick<Settings, 'coinAt'>): Verdict {
  const [a, b] = players;
  if (!a || !b || !log.length) return { kind: 'none' };
  const { leader } = eveningScore(players, log);
  if (leader) return { kind: 'winner', winner: leader, loser: leader === a.id ? b.id : a.id };
  const at = lastLogAt(log);
  return { kind: 'tie', loser: settings.coinAt === at ? coinLoser(code, at, players) : null };
}
