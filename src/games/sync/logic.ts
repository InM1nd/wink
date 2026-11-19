import type { Action } from '../../../shared/types.ts';

// Kept out of SyncGame.tsx so the registry can start the game without loading its lazy chunk.
export const SYNC_ROUNDS = 8;
export const COUNTDOWN_MS = 3000;
export const ANSWER_MS = 20000;
export const syncKey = (round: number) => `sync:${round}`;

export function syncStartTimer(round: number): Action {
  return { type: 'startTimer', key: syncKey(round), ms: COUNTDOWN_MS + ANSWER_MS };
}
