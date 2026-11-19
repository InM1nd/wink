import type { L } from '../i18n/lang.ts';
import type { Settings } from '../../shared/types.ts';
import { effectiveSpice, hot, only, type Staged } from './stage.ts';

/**
 * «Ставка вечора»: what the loser of the evening does. The text is a verb phrase without a subject,
 * so it reads both as "Loser — buys dessert" and "Max buys dessert". Ids go into room settings, never the text.
 */
export interface Stake {
  id: string;
  emoji: string;
  text: L;
}

const s = (id: string, emoji: string, ru: string, uk: string, en: string): Stake => ({ id, emoji, text: { ru, uk, en } });

export const CUSTOM_STAKE = 'custom';

export const STAKES: Staged<Stake>[] = [
  s('dessert', '🍰', 'угощает десертом', 'пригощає десертом', 'buys dessert'),
  s('drinks', '🍸', 'платит за следующий коктейль', 'платить за наступний коктейль', 'pays for the next round of drinks'),
  s('taxi', '🚕', 'оплачивает такси домой', 'оплачує таксі додому', 'pays for the ride home'),
  s('nextDate', '🗺️', 'придумывает следующее свидание', 'вигадує наступне побачення', 'plans the next date'),
  s('film', '🎬', 'смотрит фильм, который выберет победитель', 'дивиться фільм, який обере переможець', 'watches a film the winner picks'),
  s('dance', '💃', 'танцует под песню, которую выберет победитель', 'танцює під пісню, яку обере переможець', 'dances to a song the winner picks'),
  s('photo', '📸', 'фотографирует победителя, пока не выйдет идеальный кадр', 'фотографує переможця, поки не вийде ідеальний кадр', 'takes photos of the winner until one is perfect'),
  s('compliments', '💌', 'говорит победителю три искренних комплимента', 'каже переможцю три щирі компліменти', 'gives the winner three honest compliments'),
  s('playlist', '🎧', 'неделю слушает плейлист победителя', 'тиждень слухає плейлист переможця', 'listens to the winner’s playlist for a week'),
  s('wish', '✨', 'исполняет одно желание победителя (в рамках приличного)', 'виконує одне бажання переможця (у межах пристойного)', 'grants the winner one wish (within reason)'),
  only([2, 3], s('story', '🤳', 'выкладывает общее фото в сторис', 'викладає спільне фото в сторіс', 'posts a photo of you two in their stories')),
  only([3], s('breakfast', '🥐', 'готовит завтрак в постель', 'готує сніданок у ліжко', 'makes breakfast in bed')),
  only([3], s('dishes', '🍽️', 'неделю моет посуду', 'тиждень миє посуд', 'does the dishes for a week')),
  hot(2, only([2, 3], s('massage', '💆', 'делает массаж — 10 минут', 'робить масаж — 10 хвилин', 'gives a 10-minute massage'))),
  hot(2, s('kiss', '💋', 'целует победителя, когда тот попросит', 'цілує переможця, коли той попросить', 'kisses the winner whenever they ask')),
];

/** Stakes that fit how well they know each other and how bold the evening is (flirty ones only from "flirty"). */
export function stakesFor(settings: Pick<Settings, 'stage' | 'spice'>): Stake[] {
  const stage = settings.stage ?? 2;
  const top = effectiveSpice(settings);
  return STAKES.filter((i) => (!i.stages || i.stages.includes(stage)) && (i.spice ?? 1) <= top);
}

/** The stake chosen in this room: emoji + text, the typed one for 'custom', or null when none or unknown. */
export function currentStake(settings: Pick<Settings, 'stake' | 'stakeText'>): { emoji: string; text: L | string } | null {
  if (!settings.stake) return null;
  if (settings.stake === CUSTOM_STAKE) return settings.stakeText ? { emoji: '✍️', text: settings.stakeText } : null;
  const item = STAKES.find((i) => i.id === settings.stake);
  return item ? { emoji: item.emoji, text: item.text } : null;
}
