/** Language core: pure (no DOM/React), so content modules and the Node e2e test can use it. */
export type Lang = 'ru' | 'uk' | 'en';
/** A text in every supported language. Content items carry all three so decks stay index-aligned across phones. */
export type L = Record<Lang, string>;

export const LANGS: { id: Lang; short: string; label: string }[] = [
  { id: 'uk', short: 'UA', label: 'Українська' },
  { id: 'ru', short: 'RU', label: 'Русский' },
  { id: 'en', short: 'EN', label: 'English' },
];

export const LOCALE: Record<Lang, string> = { ru: 'ru-RU', uk: 'uk-UA', en: 'en-GB' };

export const isLang = (x: unknown): x is Lang => x === 'ru' || x === 'uk' || x === 'en';

/** Browser languages → app language: Ukrainian, Russian (also be/kk), else English. */
export function detectLang(prefs: readonly string[]): Lang {
  for (const p of prefs) {
    const base = p.toLowerCase().split('-')[0];
    if (base === 'uk') return 'uk';
    if (base === 'ru' || base === 'be' || base === 'kk') return 'ru';
    if (base === 'en') return 'en';
  }
  return 'en';
}

/** Plural form index: 0 = one, 1 = few, 2 = many/other (English uses 0 and 2). */
export function pluralIndex(lang: Lang, n: number): 0 | 1 | 2 {
  const c = new Intl.PluralRules(LOCALE[lang]).select(n);
  return c === 'one' ? 0 : c === 'few' ? 1 : 2;
}

export type Params = Record<string, string | number>;

/** "{name} won" + {name: 'Аня'} → "Аня won". Unknown placeholders stay as is. */
export const fmt = (s: string, p?: Params) => (p ? s.replace(/\{(\w+)\}/g, (m, k: string) => (k in p ? String(p[k]) : m)) : s);
