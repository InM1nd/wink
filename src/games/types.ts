import type { ComponentType } from 'react';
import type { Action, GameId, RoomView } from '../../shared/types.ts';

export interface GameDef {
  id: GameId;
  title: string;
  emoji: string;
  short: string;
  /** Rules shown before the game. */
  rules: string[];
  adult: boolean;
  /** Builds the action that starts the game (selectGame + optional timers). */
  start: (room: RoomView) => Action;
  Component: ComponentType;
}
