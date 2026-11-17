import type { PlayerId, RoomView } from '../../../shared/types.ts';

export const WHO_ROUNDS = 10;
export const whoKey = (round: number) => `who:${round}`;

/** How many times each player was picked across revealed rounds. */
export function whoTally(room: RoomView): Record<PlayerId, number> {
  const tally: Record<PlayerId, number> = Object.fromEntries(room.players.map((p) => [p.id, 0]));
  for (let r = 0; r < WHO_ROUNDS; r++) {
    const res = room.revealed[whoKey(r)];
    if (res?.kind === 'all') for (const pid of Object.values(res.values)) if (typeof pid === 'string' && pid in tally) tally[pid]++;
  }
  return tally;
}
