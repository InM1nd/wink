import type { Settings, Spice, Stage } from '../../shared/types.ts';

/** A deck item limited to some stages and/or marked bolder. No `stages` = every stage; no `spice` = light (1). */
export type Staged<T> = T & { stages?: readonly Stage[]; spice?: Spice };

export const only = <T extends object>(stages: readonly Stage[], item: T): Staged<T> => ({ ...item, stages });
/** Marks an item flirty (2) or spicy (3). */
export const hot = <T extends object>(spice: Spice, item: T): Staged<T> => ({ ...item, spice });

/** Spicy cards are for people who already know each other: on a first date the switch tops out at flirty. */
export const effectiveSpice = (s: Pick<Settings, 'stage' | 'spice'>): Spice => (s.stage === 1 ? (Math.min(s.spice ?? 1, 2) as Spice) : (s.spice ?? 1));

/**
 * Cards for this room: the stage fits, and the boldness is the chosen level or one below
 * (light = only light; flirty = light + flirty; spicy = flirty + spicy), so a spicy evening stays spicy.
 * Rooms saved before stages existed get the middle stage.
 */
export function deckFor<T extends { stages?: readonly Stage[]; spice?: Spice }>(list: readonly T[], s: Pick<Settings, 'stage' | 'spice'>): T[] {
  const stage = s.stage ?? 2;
  const top = effectiveSpice(s);
  return list.filter((i) => (!i.stages || i.stages.includes(stage)) && (i.spice ?? 1) <= top && (i.spice ?? 1) >= top - 1);
}
