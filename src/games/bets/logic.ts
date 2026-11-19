import type { PlayerId } from '../../../shared/types.ts';

// Kept out of BetsGame.tsx so the registry and summaries don't pull in its lazy chunk.
export const START_CHIPS = 10;
export const chipsKey = (pid: PlayerId) => `chips:${pid}`;
