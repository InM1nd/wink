import type { Params } from '../i18n/lang.ts';
import type { TextKey } from '../i18n/ui.ts';

/** Language-neutral summary: dictionary keys + params, joined with " · " when rendered. */
export type SummaryPart = [TextKey, Params?];

/** Stored in `room.log[].result` as JSON so each phone renders it in its own language. */
export const encodeSummary = (parts: SummaryPart[]) => JSON.stringify(parts);

export function decodeSummary(result: string): SummaryPart[] | null {
  try {
    const v: unknown = JSON.parse(result);
    return Array.isArray(v) && v.every((x) => Array.isArray(x) && typeof x[0] === 'string') ? (v as SummaryPart[]) : null;
  } catch {
    return null; // entries logged before i18n are plain text
  }
}

