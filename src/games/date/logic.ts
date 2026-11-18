import type { Action, PlayerId, RoomView, Settings } from '../../../shared/types.ts';
import { DATE_MISSIONS, DATE_QUESTIONS } from '../../content/date.ts';
import { deckFor } from '../../content/stage.ts';
import { pick, randomSeed } from '../../lib/random.ts';

export type DateSecret = 'quick' | 'mission';

export function startDate(seed = randomSeed()): Action {
  return {
    type: 'batch',
    if: { gameId: null },
    actions: [{ type: 'selectGame', gameId: 'date', phase: 'evening', seed }],
  };
}

export const dateSecretKey = (seed: number, secret: DateSecret) => `date:${seed}:${secret}`;

export function dateQuestion(seed: number, settings: Settings) {
  return pick(deckFor(DATE_QUESTIONS, settings), seed, 0);
}

export function dateMissionIndex(firstPlayer: boolean, privateSeed = randomSeed()): number {
  // Alternate deck positions so the two players always get different missions.
  const choices = DATE_MISSIONS.map((_, index) => index).filter((index) => index % 2 === (firstPlayer ? 0 : 1));
  return pick(choices, privateSeed, 1);
}

export function saveDateSecret(room: RoomView, playerId: PlayerId, secret: DateSecret, value: number | null): Action {
  const key = dateSecretKey(room.game.seed, secret);
  const lock = `${key}:${playerId}:saved`;
  return {
    type: 'batch',
    if: { gameId: 'date', seed: room.game.seed, absent: [lock] },
    actions: [
      { type: 'submitSecret', key, value, reveal: secret === 'quick' ? 'auto' : 'manual' },
      { type: 'patchGame', data: { [lock]: true } },
    ],
  };
}

export function revealDateMissions(room: RoomView): Action | null {
  const key = dateSecretKey(room.game.seed, 'mission');
  if (room.players.length !== 2 || !room.players.every((p) => room.submitted[key]?.includes(p.id))) return null;
  const lock = `${key}:opened`;
  return {
    type: 'batch',
    if: { gameId: 'date', seed: room.game.seed, absent: [lock] },
    actions: [{ type: 'reveal', key }, { type: 'patchGame', data: { [lock]: true } }],
  };
}
