import { createContext, useContext, useEffect, useState } from 'react';
import type { Action, Player, PlayerId, RevealResult, RoomView } from '../../shared/types.ts';

/** Everything a game component needs. Games never talk to the network directly. */
export interface GameCtx {
  room: RoomView;
  me: Player;
  partner: Player;
  send: (a: Action) => void;
  /** Server-synced clock (ms). */
  now: () => number;
  /** Single-phone mode: hand the phone to the partner. */
  local: boolean;
  handoff: () => void;
}

export const GameContext = createContext<GameCtx | null>(null);

export function useGame(): GameCtx {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame outside GameContext');
  return ctx;
}

// ---------- secret answers & reveal ----------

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

// ---------- timers ----------

/** Re-renders every `tickMs` and returns ms left on the timer (0 if none/expired). */
export function useTimeLeft(key: string, tickMs = 250): number {
  const { room, now } = useGame();
  const timer = room.timers[key];
  const [, setTick] = useState(0);
  useEffect(() => {
    if (!timer) return;
    const id = setInterval(() => setTick((t) => t + 1), tickMs);
    return () => clearInterval(id);
  }, [timer, tickMs]);
  return timer ? Math.max(0, timer.endsAt - now()) : 0;
}

export function partnerOf(room: RoomView, pid: PlayerId): Player | undefined {
  return room.players.find((p) => p.id !== pid);
}
