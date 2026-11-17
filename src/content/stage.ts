import type { Stage } from '../../shared/types.ts';

/** A deck item limited to some stages (how well the two know each other). No `stages` = fits every stage. */
export type Staged<T> = T & { stages?: readonly Stage[] };

export const only = <T extends object>(stages: readonly Stage[], item: T): Staged<T> => ({ ...item, stages });

/** Items for this stage. Rooms saved before stages existed have none: they get the middle one. */
export function forStage<T extends { stages?: readonly Stage[] }>(list: readonly T[], stage: Stage | undefined): T[] {
  const s = stage ?? 2;
  return list.filter((i) => !i.stages || i.stages.includes(s));
}
