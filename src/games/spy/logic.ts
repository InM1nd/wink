import type { PlayerId, RoomView } from '../../../shared/types.ts';
import { revealedValues } from '../engine.tsx';

/**
 * Data keys (game.data):
 *  cur:<pid>        number — current mission number of the player
 *  opts:<pid>:<n>   string[] — 4 mission ids (true + 3 decoys) shown to the guesser
 *  res:<pid>:<n>    MissionResult — set once; mission is closed
 * Secrets: spy:<pid>:<n> = { mission: id } (manual reveal)
 *
 * Scoring lives here, not in SpyGame.tsx, so summaries don't pull in the game's lazy chunk.
 */
export type MissionResult = { kind: 'done' } | { kind: 'guess'; pick: string } | { kind: 'skip' };

export const POINTS = { done: 2, caught: 3, survived: 1 };
export const secretKey = (pid: PlayerId, n: number) => `spy:${pid}:${n}`;

export interface HistoryEntry {
  pid: PlayerId;
  n: number;
  res: MissionResult;
  /** Set once the mission was revealed. */
  missionId?: string;
  caught: boolean;
}

export function spyScores(room: RoomView): { scores: Record<PlayerId, number>; history: HistoryEntry[] } {
  const scores: Record<PlayerId, number> = Object.fromEntries(room.players.map((p) => [p.id, 0]));
  const history: HistoryEntry[] = [];
  for (const [k, v] of Object.entries(room.game.data)) {
    if (!k.startsWith('res:')) continue;
    const [, pid, nStr] = k.split(':');
    const n = Number(nStr);
    const res = v as MissionResult;
    const rev = revealedValues<{ mission: string }>(room, secretKey(pid, n))?.[pid];
    const guesser = room.players.find((p) => p.id !== pid)?.id;
    let caught = false;
    if (res.kind === 'done') scores[pid] = (scores[pid] ?? 0) + POINTS.done;
    if (res.kind === 'guess' && rev) {
      caught = res.pick === rev.mission;
      if (caught && guesser) scores[guesser] = (scores[guesser] ?? 0) + POINTS.caught;
      if (!caught) scores[pid] = (scores[pid] ?? 0) + POINTS.survived;
    }
    history.push({ pid, n, res, missionId: rev?.mission, caught });
  }
  history.sort((a, b) => b.n - a.n);
  return { scores, history };
}
