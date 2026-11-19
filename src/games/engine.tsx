import { createContext, useContext, useEffect, useState } from 'react';
import type { Action, Player, PlayerId, RoomView } from '../../shared/types.ts';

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

// ---------- secret answers & reveal (pure, in secrets.ts) ----------

export { guarded, hasSubmitted, myValue, revealedValues } from './secrets.ts';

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
