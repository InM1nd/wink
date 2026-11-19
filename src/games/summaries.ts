import type { GameStats, PlayerId, RoomView } from '../../shared/types.ts';
import type { SummaryPart } from './summaryCodec.ts';
import { chipsKey } from './bets/logic.ts';
import { spyScores } from './spy/logic.ts';
import { WISHES_KEY } from './wishes/logic.ts';
import { dateSecretKey } from './date/logic.ts';
import { whoTally } from './who/logic.ts';

/** Played rounds = flat `res:<r>` keys that are not skips. */
function playedRounds(room: RoomView): { played: number; skipped: number } {
  let played = 0;
  let skipped = 0;
  for (const [k, v] of Object.entries(room.game.data)) {
    if (!/^res:\d+$/.test(k)) continue;
    if (v === 'skip') skipped++;
    else played++;
  }
  return { played, skipped };
}

/**
 * Short public summary for the evening card. Never includes secret answers or
 * adult item texts — only counts and names. `null` = nothing happened yet.
 */
export function summarize(room: RoomView): SummaryPart[] | null {
  const [a, b] = room.players;
  const name = (pid: PlayerId) => room.players.find((p) => p.id === pid)?.name ?? '?';
  const team = room.scores.team ?? 0;
  switch (room.game.id) {
    case 'sync': {
      const { played } = playedRounds(room);
      return played ? [['sum.sync', { n: team, total: played }]] : null;
    }
    case 'who': {
      const { played } = playedRounds(room);
      if (!played) return null;
      const t = whoTally(room);
      if (t[a.id] === t[b.id]) return [['sum.whoEven', { n: team, total: played }]];
      return [['sum.who', { n: team, total: played, name: name(t[a.id] > t[b.id] ? a.id : b.id) }]];
    }
    case 'tot': {
      const { played } = playedRounds(room);
      return played ? [['sum.tot', { n: team, total: played }]] : null;
    }
    case 'closer':
      return room.game.round ? [['sum.closer', { n: room.game.round }]] : null;
    case 'bets': {
      if (room.game.round === 0 && room.game.phase !== 'results') return null;
      const ca = room.scores[chipsKey(a.id)] ?? 0;
      const cb = room.scores[chipsKey(b.id)] ?? 0;
      return ca === cb ? [['sum.betsTie', { a: ca, b: cb }]] : [['sum.bets', { name: name(ca > cb ? a.id : b.id), a: ca, b: cb }]];
    }
    case 'spy': {
      const { scores, history } = spyScores(room);
      if (!history.length) return null;
      const sa = scores[a.id] ?? 0;
      const sb = scores[b.id] ?? 0;
      const caught = history.filter((h) => h.caught).length;
      const head: SummaryPart = sa === sb ? ['sum.spyTie', { a: sa, b: sb }] : ['sum.spy', { name: name(sa > sb ? a.id : b.id), a: Math.max(sa, sb), b: Math.min(sa, sb) }];
      return caught ? [head, ['sum.spyCaught', { n: caught }]] : [head];
    }
    case 'wishes': {
      const r = room.revealed[WISHES_KEY];
      if (!r || r.kind !== 'match') return null;
      const n = Object.keys(r.matches).length;
      return n ? [['sum.wishes', { n }]] : [['sum.wishesNone']];
    }
    case 'auction': {
      const won: Record<string, number> = {};
      let lots = 0;
      for (const [k, v] of Object.entries(room.game.data)) {
        if (!k.startsWith('won:')) continue;
        const w = (v as { winner: string }).winner;
        if (w === 'skip' || w === 'none') continue;
        lots++;
        if (w === 'tie') [a.id, b.id].forEach((pid) => (won[pid] = (won[pid] ?? 0) + 1));
        else won[w] = (won[w] ?? 0) + 1;
      }
      return lots ? [['sum.auction', { n: lots, a: name(a.id), x: won[a.id] ?? 0, b: name(b.id), y: won[b.id] ?? 0 }]] : null;
    }
    case 'date': {
      const parts: SummaryPart[] = [];
      const quick = room.revealed[dateSecretKey(room.game.seed, 'quick')];
      if (quick?.kind === 'all') {
        const v = Object.values(quick.values);
        parts.push([v[0] === v[1] ? 'sum.dateHit' : 'sum.dateMiss']);
      }
      if (room.revealed[dateSecretKey(room.game.seed, 'mission')]) parts.push(['sum.dateMissions']);
      return parts.length ? parts : null;
    }
    default:
      return null;
  }
}

/** Higher of two scores, or no winner on a tie. */
const winnerOf = (scores: Record<PlayerId, number>, a: PlayerId, b: PlayerId): PlayerId | undefined =>
  (scores[a] ?? 0) === (scores[b] ?? 0) ? undefined : (scores[a] ?? 0) > (scores[b] ?? 0) ? a : b;

/**
 * What this game adds to the evening score: a winner for competitive games (👑),
 * matched / compared rounds for the "chemistry" (💞). 18+ games add nothing. `null` = nothing to add.
 */
export function gameStats(room: RoomView): GameStats | null {
  const [a, b] = room.players;
  if (!a || !b) return null;
  const team = room.scores.team ?? 0;
  switch (room.game.id) {
    case 'sync':
    case 'who':
    case 'tot': {
      const { played } = playedRounds(room);
      return played ? { hit: Math.min(team, played), of: played } : null;
    }
    case 'bets': {
      if (room.game.round === 0 && room.game.phase !== 'results') return null;
      const res = Object.entries(room.game.data).filter(([k, v]) => /^res:\d+$/.test(k) && (v === 'hit' || v === 'miss'));
      const out: GameStats = {};
      const win = winnerOf({ [a.id]: room.scores[chipsKey(a.id)] ?? 0, [b.id]: room.scores[chipsKey(b.id)] ?? 0 }, a.id, b.id);
      if (win) out.win = win;
      if (res.length) Object.assign(out, { hit: res.filter(([, v]) => v === 'hit').length, of: res.length });
      return Object.keys(out).length ? out : null;
    }
    case 'spy': {
      const { scores, history } = spyScores(room);
      if (!history.length) return null;
      const win = winnerOf(scores, a.id, b.id);
      return win ? { win } : null;
    }
    case 'date': {
      const quick = room.revealed[dateSecretKey(room.game.seed, 'quick')];
      if (quick?.kind !== 'all') return null;
      const v = Object.values(quick.values);
      return { hit: v[0] === v[1] ? 1 : 0, of: 1 };
    }
    default:
      return null;
  }
}
