import type { GameDef } from './types.ts';
import type { GameId } from '../../shared/types.ts';
import type { ListKey, TextKey } from '../i18n/ui.ts';
import { randomSeed } from '../lib/random.ts';
import { SpyGame } from './spy/SpyGame.tsx';
import { SyncGame, syncStartTimer } from './sync/SyncGame.tsx';
import { BetsGame, chipsKey, START_CHIPS } from './bets/BetsGame.tsx';
import { WishesGame } from './wishes/WishesGame.tsx';
import { AuctionGame, budgetKey, START_BUDGET } from './auction/AuctionGame.tsx';
import { DateGame } from './date/DateGame.tsx';
import { WhoGame } from './who/WhoGame.tsx';
import { startDate } from './date/logic.ts';
import { TotGame } from './tot/TotGame.tsx';
import { CloserGame } from './closer/CloserGame.tsx';

export const GAMES: GameDef[] = [
  {
    id: 'date',
    emoji: '',
    adult: false,
    start: () => startDate(),
    Component: DateGame,
  },
  {
    id: 'spy',
    emoji: '🕵️',
    adult: false,
    start: () => ({ type: 'selectGame', gameId: 'spy', phase: 'play', seed: randomSeed() }),
    Component: SpyGame,
  },
  {
    id: 'sync',
    emoji: '⚡',
    adult: false,
    start: () => ({
      type: 'batch',
      actions: [{ type: 'selectGame', gameId: 'sync', phase: 'play', seed: randomSeed(), scores: { team: 0 } }, syncStartTimer(0)],
    }),
    Component: SyncGame,
  },
  {
    id: 'bets',
    emoji: '🎲',
    adult: false,
    start: (room) => ({
      type: 'selectGame',
      gameId: 'bets',
      phase: 'play',
      seed: randomSeed(),
      scores: Object.fromEntries(room.players.map((p) => [chipsKey(p.id), START_CHIPS])),
    }),
    Component: BetsGame,
  },
  {
    id: 'who',
    emoji: '👉',
    adult: false,
    start: () => ({ type: 'selectGame', gameId: 'who', phase: 'play', seed: randomSeed(), scores: { team: 0 } }),
    Component: WhoGame,
  },
  {
    id: 'tot',
    emoji: '⚖️',
    adult: false,
    start: () => ({ type: 'selectGame', gameId: 'tot', phase: 'play', seed: randomSeed(), scores: { team: 0 } }),
    Component: TotGame,
  },
  {
    id: 'closer',
    emoji: '🕯️',
    adult: false,
    start: () => ({ type: 'selectGame', gameId: 'closer', phase: 'play', seed: randomSeed() }),
    Component: CloserGame,
  },
  {
    id: 'wishes',
    emoji: '🔥',
    adult: true,
    start: () => ({ type: 'selectGame', gameId: 'wishes', phase: 'setup', seed: randomSeed() }),
    Component: WishesGame,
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
    Component: AuctionGame,
  },
];


/** Dictionary keys for a game's title / short line / rules. */
export const gameKeys = (id: GameId) =>
  ({ title: `g.${id}.title`, short: `g.${id}.short`, rules: `g.${id}.rules` }) as unknown as { title: TextKey; short: TextKey; rules: ListKey };

export const gameById = (id: GameId | null) => GAMES.find((g) => g.id === id);
