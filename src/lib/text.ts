/** Normalise a free-text answer for comparison: case, ё/е, punctuation, spaces. */
export function normalizeWord(s: string): string {
  return s
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}
