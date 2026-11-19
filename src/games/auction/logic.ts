import type { PlayerId } from '../../../shared/types.ts';

// Kept out of AuctionGame.tsx so the registry can start the game without loading its lazy chunk.
export const START_BUDGET = 100;
export const budgetKey = (pid: PlayerId) => `budget:${pid}`;
