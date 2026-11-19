import { lazy, type ComponentType } from 'react';
import type { GameDef } from './types.ts';
import type { GameId } from '../../shared/types.ts';
import type { ListKey, TextKey } from '../i18n/ui.ts';
import { randomSeed } from '../lib/random.ts';
import { syncStartTimer } from './sync/logic.ts';
import { chipsKey, START_CHIPS } from './bets/logic.ts';
import { budgetKey, START_BUDGET } from './auction/logic.ts';
import { startDate } from './date/logic.ts';

/**
 * Each game's component (with its content deck) is a separate chunk, loaded when the game starts.
 * Only import small `logic.ts` modules statically here, never a `*Game.tsx` file — that would pull it back into the main bundle.
 */
const lazyGame = (load: () => Promise<{ default: ComponentType }>) => lazy(load);

export const GAMES: GameDef[] = [
  {
    id: 'date',
    emoji: '',
    adult: false,
    scoring: 'chem',
    start: () => startDate(),
    Component: lazyGame(() => import('./date/DateGame.tsx').then((m) => ({ default: m.DateGame }))),
  },
  {
    id: 'spy',
    emoji: '🕵️',
    adult: false,
    scoring: 'crown',
    start: () => ({ type: 'selectGame', gameId: 'spy', phase: 'play', seed: randomSeed() }),
    Component: lazyGame(() => import('./spy/SpyGame.tsx').then((m) => ({ default: m.SpyGame }))),
  },
  {
    id: 'sync',
    emoji: '⚡',
    adult: false,
    scoring: 'chem',
    start: () => ({
      type: 'batch',
      actions: [{ type: 'selectGame', gameId: 'sync', phase: 'play', seed: randomSeed(), scores: { team: 0 } }, syncStartTimer(0)],
    }),
    Component: lazyGame(() => import('./sync/SyncGame.tsx').then((m) => ({ default: m.SyncGame }))),
  },
  {
    id: 'bets',
    emoji: '🎲',
    adult: false,
    scoring: 'crown',
    start: (room) => ({
      type: 'selectGame',
      gameId: 'bets',
      phase: 'play',
      seed: randomSeed(),
      scores: Object.fromEntries(room.players.map((p) => [chipsKey(p.id), START_CHIPS])),
    }),
    Component: lazyGame(() => import('./bets/BetsGame.tsx').then((m) => ({ default: m.BetsGame }))),
  },
  {
    id: 'who',
    emoji: '👉',
    adult: false,
    scoring: 'chem',
    start: () => ({ type: 'selectGame', gameId: 'who', phase: 'play', seed: randomSeed(), scores: { team: 0 } }),
    Component: lazyGame(() => import('./who/WhoGame.tsx').then((m) => ({ default: m.WhoGame }))),
  },
  {
    id: 'tot',
    emoji: '⚖️',
    adult: false,
    scoring: 'chem',
    start: () => ({ type: 'selectGame', gameId: 'tot', phase: 'play', seed: randomSeed(), scores: { team: 0 } }),
    Component: lazyGame(() => import('./tot/TotGame.tsx').then((m) => ({ default: m.TotGame }))),
  },
  {
    id: 'closer',
    emoji: '🕯️',
    adult: false,
    start: () => ({ type: 'selectGame', gameId: 'closer', phase: 'play', seed: randomSeed() }),
    Component: lazyGame(() => import('./closer/CloserGame.tsx').then((m) => ({ default: m.CloserGame }))),
  },
  {
    id: 'wishes',
    emoji: '🔥',
    adult: true,
    start: () => ({ type: 'selectGame', gameId: 'wishes', phase: 'setup', seed: randomSeed() }),
    Component: lazyGame(() => import('./wishes/WishesGame.tsx').then((m) => ({ default: m.WishesGame }))),
  },
  {
    id: 'auction',
    emoji: '💰',
    adult: true,
    start: (room) => ({
      type: 'selectGame',
      gameId: 'auction',
      phase: 'bid',
      seed: randomSeed(),
      scores: Object.fromEntries(room.players.map((p) => [budgetKey(p.id), START_BUDGET])),
    }),
    Component: lazyGame(() => import('./auction/AuctionGame.tsx').then((m) => ({ default: m.AuctionGame }))),
  },
];

/** Dictionary keys for a game's title / short line / rules. */
export const gameKeys = (id: GameId) =>
  ({ title: `g.${id}.title`, short: `g.${id}.short`, rules: `g.${id}.rules` }) as unknown as { title: TextKey; short: TextKey; rules: ListKey };

export const gameById = (id: GameId | null) => GAMES.find((g) => g.id === id);
