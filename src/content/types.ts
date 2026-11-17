import type { L } from '../i18n/lang.ts';

/** Boundary tags for 18+ content. Every adult item has exactly one tag. */
export type AdultTag = 'romance' | 'kiss' | 'touch' | 'roleplay' | 'bold';

export const ADULT_TAGS: { id: AdultTag; label: L; hint: L }[] = [
  { id: 'romance', label: { ru: 'Романтика', uk: 'Романтика', en: 'Romance' }, hint: { ru: 'свидания, сюрпризы, признания', uk: 'побачення, сюрпризи, зізнання', en: 'dates, surprises, confessions' } },
  { id: 'kiss', label: { ru: 'Поцелуи', uk: 'Поцілунки', en: 'Kisses' }, hint: { ru: 'поцелуи и объятия', uk: 'поцілунки й обійми', en: 'kisses and hugs' } },
  { id: 'touch', label: { ru: 'Массаж и прикосновения', uk: 'Масаж і дотики', en: 'Massage and touch' }, hint: { ru: 'массаж, ласка, близость', uk: 'масаж, ласка, близькість', en: 'massage, caresses, closeness' } },
  { id: 'roleplay', label: { ru: 'Ролевые игры', uk: 'Рольові ігри', en: 'Roleplay' }, hint: { ru: 'образы, сценки, переодевания', uk: 'образи, сценки, перевдягання', en: 'characters, scenes, dress-up' } },
  { id: 'bold', label: { ru: 'Смелее', uk: 'Сміливіше', en: 'Bolder' }, hint: { ru: 'самое откровенное (без подробностей)', uk: 'найвідвертіше (без подробиць)', en: 'the most daring (no details)' } },
];

export interface AdultItem {
  id: string;
  text: L;
  tag: AdultTag;
}

export function allowedItems<T extends AdultItem>(items: T[], blockedTags: string[]): T[] {
  const blocked = new Set(blockedTags);
  return items.filter((i) => !blocked.has(i.tag));
}

export const adult = (id: string, tag: AdultTag, ru: string, uk: string, en: string): AdultItem => ({ id, tag, text: { ru, uk, en } });
