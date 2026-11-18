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
  { emoji: '🎤', label: t('Караоке', 'Караоке', 'Karaoke') },
  { emoji: '⛸️', label: t('Каток', 'Ковзанка', 'Ice skating') },
  { emoji: '🍳', label: t('Готовим вместе', 'Готуємо разом', 'Cooking together') },
  { emoji: '🎮', label: t('Вечер игр', 'Вечір ігор', 'Game night') },
  { emoji: '🌅', label: t('Встретить закат', 'Зустріти захід сонця', 'Catch the sunset') },
  { emoji: '🚲', label: t('Велопрогулка', 'Велопрогулянка', 'Bike ride') },
  { emoji: '🎭', label: t('Театр', 'Театр', 'Theater') },
  { emoji: '🎶', label: t('Концерт', 'Концерт', 'A gig') },
  { emoji: '🛁', label: t('Спа-вечер', 'Спа-вечір', 'Spa night') },
  { emoji: '🔐', label: t('Квест-комната', 'Квест-кімната', 'Escape room') },
  { emoji: '🖼️', label: t('Выставка', 'Виставка', 'Exhibition') },
  { emoji: '🔭', label: t('Смотреть на звёзды', 'Дивитися на зорі', 'Stargazing') },
  { emoji: '🍕', label: t('Пицца и кино дома', 'Піца й кіно вдома', 'Pizza and a movie at home') },
  { emoji: '🍸', label: t('Коктейль-бар', 'Коктейль-бар', 'Cocktail bar') },
];

/** How many plan tiles the builder shows before «More ideas». */
export const INVITE_PLANS_SHOWN = 8;

export const INVITE_DRESS: L[] = [
  t('Как удобно', 'Як зручно', 'Comfy'), t('Нарядно', 'Святково', 'Dressy'), t('Спортивно', 'Спортивно', 'Sporty'),
  t('Что-нибудь красное', 'Щось червоне', 'Something red'), t('Сюрприз', 'Сюрприз', 'Surprise me'),
  t('Всё чёрное', 'Усе чорне', 'All black'), t('В стиле 90-х', 'У стилі 90-х', '90s style'),
  t('Удобная обувь — будем много ходить', 'Зручне взуття — будемо багато ходити', 'Comfy shoes — lots of walking'),
  t('То, в чём ты неотразимо выглядишь', 'Те, у чому ти неперевершено виглядаєш', 'Whatever makes you look irresistible'),
  t('Пижама 😉', 'Піжама 😉', 'Pajamas 😉'),
];

export const INVITE_NOTES: L[] = [
  t('Очень жду встречи с тобой.', 'Дуже чекаю на зустріч із тобою.', 'Can’t wait to see you.'),
  t('Освободи вечер — будет весело.', 'Звільни вечір — буде весело.', 'Keep the evening free — it’ll be fun.'),
  t('Обещаю: скучно не будет.', 'Обіцяю: нудно не буде.', 'I promise it won’t be boring.'),
  t('У меня есть идея на вечер.', 'У мене є ідея на вечір.', 'I’ve planned something special.'),
  t('Скажи «да» — остальное я организую.', 'Скажи «так» — решту я організую.', 'Say yes — I’ll handle the rest.'),
  t('Это будет лучший вечер недели.', 'Це буде найкращий вечір тижня.', 'It’ll be the best night of the week.'),
  t('Предупреждаю: возможны поцелуи 😉', 'Попереджаю: можливі поцілунки 😉', 'Fair warning: kisses may happen 😉'),
  t('Отказы не принимаются, но перенести можно.', 'Відмови не приймаються, але перенести можна.', 'No refusals accepted — but we can reschedule.'),
  t('Скучаю — давай увидимся.', 'Сумую — давай побачимося.', 'I miss you — let’s meet.'),
  t('Ты, я и никаких дел.', 'Ти, я і жодних справ.', 'You, me, and nothing else to do.'),
];
