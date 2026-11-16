/** Boundary tags for 18+ content. Every adult item has exactly one tag. */
export type AdultTag = 'romance' | 'kiss' | 'touch' | 'roleplay' | 'bold';

export const ADULT_TAGS: { id: AdultTag; label: string; hint: string }[] = [
  { id: 'romance', label: 'Романтика', hint: 'свидания, сюрпризы, признания' },
  { id: 'kiss', label: 'Поцелуи', hint: 'поцелуи и объятия' },
  { id: 'touch', label: 'Массаж и прикосновения', hint: 'массаж, ласка, близость' },
  { id: 'roleplay', label: 'Ролевые игры', hint: 'образы, сценки, переодевания' },
  { id: 'bold', label: 'Смелее', hint: 'самое откровенное (без подробностей)' },
];

export interface AdultItem {
  id: string;
  text: string;
  tag: AdultTag;
}

export function allowedItems<T extends AdultItem>(items: T[], blockedTags: string[]): T[] {
  const blocked = new Set(blockedTags);
  return items.filter((i) => !blocked.has(i.tag));
}
