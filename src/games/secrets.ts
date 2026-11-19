import type { Action, PlayerId, RevealResult, RoomView } from '../../shared/types.ts';

// Pure helpers over the room view (no React), so `*/logic.ts`, summaries and the Node e2e test can use them.
// engine.tsx re-exports them for game components.

export function hasSubmitted(room: RoomView, key: string, pid: PlayerId): boolean {
  if (room.submitted[key]?.includes(pid)) return true;
  const r = room.revealed[key];
  return !!r && r.kind === 'all' && pid in r.values;
}

export function revealedValues<T>(room: RoomView, key: string): Record<PlayerId, T> | null {
  const r: RevealResult | undefined = room.revealed[key];
  return r && r.kind === 'all' ? (r.values as Record<PlayerId, T>) : null;
}

export function myValue<T>(room: RoomView, key: string, pid: PlayerId): T | undefined {
  if (key in room.mine) return room.mine[key] as T;
  return revealedValues<T>(room, key)?.[pid];
}

/** "Дальше"-style transitions: guarded so a double tap on two phones applies only once. */
export function guarded(room: RoomView, actions: Action[]): Action {
  return { type: 'batch', if: { gameId: room.game.id, phase: room.game.phase, round: room.game.round }, actions };
}
