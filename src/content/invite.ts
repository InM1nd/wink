import type { L } from '../i18n/lang.ts';

/** «Приглашение на свидание»: presets for the builder (the chosen text goes into the link as typed). */
const t = (ru: string, uk: string, en: string): L => ({ ru, uk, en });

export const INVITE_PLANS: { emoji: string; label: L }[] = [
  { emoji: '🍷', label: t('Ужин вдвоём', 'Вечеря удвох', 'Dinner for two') },
  { emoji: '🎬', label: t('Кино', 'Кіно', 'Movies') },
  { emoji: '☕', label: t('Кофе и болтовня', 'Кава й балачки', 'Coffee and chat') },
  { emoji: '🌙', label: t('Вечерняя прогулка', 'Вечірня прогулянка', 'Evening walk') },
  { emoji: '🎳', label: t('Боулинг', 'Боулінг', 'Bowling') },
  { emoji: '🎨', label: t('Мастер-класс', 'Майстер-клас', 'Workshop') },
  { emoji: '🧺', label: t('Пикник', 'Пікнік', 'Picnic') },
  { emoji: '🎁', label: t('Сюрприз', 'Сюрприз', 'Surprise') },
];

export const INVITE_DRESS: L[] = [
  t('Как удобно', 'Як зручно', 'Comfy'), t('Нарядно', 'Святково', 'Dressy'), t('Спортивно', 'Спортивно', 'Sporty'),
  t('Что-нибудь красное', 'Щось червоне', 'Something red'), t('Сюрприз', 'Сюрприз', 'Surprise me'),
];

export const INVITE_NOTES: L[] = [
  t('Очень жду встречи с тобой.', 'Дуже чекаю на зустріч із тобою.', 'Can’t wait to see you.'),
  t('Освободи вечер — будет весело.', 'Звільни вечір — буде весело.', 'Keep the evening free — it’ll be fun.'),
  t('Обещаю: скучно не будет.', 'Обіцяю: нудно не буде.', 'I promise it won’t be boring.'),
  t('Придумал(а) кое-что особенное.', 'Я придумав(ла) дещо особливе.', 'I’ve planned something special.'),
];
