import type { ComponentType } from 'react';
import type { Action, GameId, RoomView } from '../../shared/types.ts';

export interface GameDef {
  id: GameId;
  /** Title, short line and rules live in the UI dictionary under `g.<id>.*`. */
  emoji: string;
  adult: boolean;
  /** What it adds to the evening score (see `gameStats`): 👑 a winner, 💞 chemistry. Shown as a mark on the menu tile. */
  scoring?: 'crown' | 'chem';
  /** Builds the action that starts the game (selectGame + optional timers). */
  start: (room: RoomView) => Action;
  Component: ComponentType;
}
