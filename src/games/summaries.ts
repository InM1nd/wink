import type { PlayerId, RoomView } from '../../shared/types.ts';
import { chipsKey } from './bets/BetsGame.tsx';
import { spyScores } from './spy/SpyGame.tsx';
import { WISHES_KEY } from './wishes/WishesGame.tsx';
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

function plural(n: number, one: string, few: string, many: string): string {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
}

/**
 * Short public line for the evening card. Never includes secret answers or
 * adult item texts — only counts and names. `null` = nothing happened yet.
 */
export function summarize(room: RoomView): string | null {
  const [a, b] = room.players;
  const name = (pid: PlayerId) => room.players.find((p) => p.id === pid)?.name ?? '?';
  const team = room.scores.team ?? 0;
  switch (room.game.id) {
    case 'sync': {
      const { played } = playedRounds(room);
      return played ? `${team} ${plural(team, 'совпадение', 'совпадения', 'совпадений')} из ${played}` : null;
    }
    case 'who': {
      const { played } = playedRounds(room);
      if (!played) return null;
      const t = whoTally(room);
      const lead = t[a.id] === t[b.id] ? 'выбирали поровну' : `чаще выбирали: ${name(t[a.id] > t[b.id] ? a.id : b.id)}`;
      return `Согласны в ${team} из ${played} · ${lead}`;
    }
    case 'bets': {
      if (room.game.round === 0 && room.game.phase !== 'results') return null;
      const ca = room.scores[chipsKey(a.id)] ?? 0;
      const cb = room.scores[chipsKey(b.id)] ?? 0;
      const head = ca === cb ? 'Ничья' : `Победа: ${name(ca > cb ? a.id : b.id)}`;
      return `${head} · ${ca} : ${cb} 🪙`;
    }
    case 'spy': {
      const { scores, history } = spyScores(room);
      if (!history.length) return null;
      const sa = scores[a.id] ?? 0;
      const sb = scores[b.id] ?? 0;
      const caught = history.filter((h) => h.caught).length;
      const head = sa === sb ? `Ничья ${sa} : ${sb}` : `Лучший шпион: ${name(sa > sb ? a.id : b.id)} (${Math.max(sa, sb)} : ${Math.min(sa, sb)})`;
      return caught ? `${head} · раскрыто миссий: ${caught}` : head;
    }
    case 'wishes': {
      const r = room.revealed[WISHES_KEY];
      if (!r || r.kind !== 'match') return null;
      const n = Object.keys(r.matches).length;
      return n ? `${n} ${plural(n, 'общее желание', 'общих желания', 'общих желаний')}` : 'Без совпадений — в этот раз';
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
      return lots ? `${lots} ${plural(lots, 'лот', 'лота', 'лотов')} · ${name(a.id)} ${won[a.id] ?? 0}, ${name(b.id)} ${won[b.id] ?? 0}` : null;
    }
    case 'date': {
      const parts: string[] = [];
      const quick = room.revealed[dateSecretKey(room.game.seed, 'quick')];
      if (quick?.kind === 'all') {
        const v = Object.values(quick.values);
        parts.push(v[0] === v[1] ? 'угадали друг друга' : 'быстрый раунд: мимо');
      }
      if (room.revealed[dateSecretKey(room.game.seed, 'mission')]) parts.push('тайные миссии раскрыты');
      return parts.length ? parts.join(' · ') : null;
    }
    default:
      return null;
  }
}
