import type { L } from '../i18n/lang.ts';
import { hot, only, type Staged } from './stage.ts';

/** «Это или то»: both pick one side in secret, then compare. Sides are index-aligned across languages. */
export interface Choice {
  a: L;
  b: L;
}

const t = (ru: string, uk: string, en: string): L => ({ ru, uk, en });
const c = (a: L, b: L): Choice => ({ a, b });

export const CHOICES: Staged<Choice>[] = [
  c(t('Горы', 'Гори', 'Mountains'), t('Море', 'Море', 'Sea')),
  c(t('Кофе', 'Кава', 'Coffee'), t('Чай', 'Чай', 'Tea')),
  c(t('Сова', 'Сова', 'Night owl'), t('Жаворонок', 'Жайворонок', 'Early bird')),
  c(t('Кино дома', 'Кіно вдома', 'Movie at home'), t('Кинотеатр', 'Кінотеатр', 'Movie theater')),
  c(t('Книга', 'Книжка', 'A book'), t('Сериал', 'Серіал', 'A series')),
  c(t('Собаки', 'Собаки', 'Dogs'), t('Кошки', 'Коти', 'Cats')),
  c(t('Сладкое', 'Солодке', 'Sweet'), t('Солёное', 'Солоне', 'Salty')),
  c(t('Лето', 'Літо', 'Summer'), t('Зима', 'Зима', 'Winter')),
  c(t('Поездка по плану', 'Поїздка за планом', 'Trip with a plan'), t('Спонтанно', 'Спонтанно', 'Spontaneous')),
  c(t('Завтрак в постели', 'Сніданок у ліжку', 'Breakfast in bed'), t('Завтрак в кафе', 'Сніданок у кафе', 'Breakfast at a café')),
  c(t('Танцевать', 'Танцювати', 'Dancing'), t('Караоке', 'Караоке', 'Karaoke')),
  c(t('Город', 'Місто', 'City'), t('Природа', 'Природа', 'Nature')),
  c(t('Звонок', 'Дзвінок', 'A call'), t('Сообщение', 'Повідомлення', 'A text')),
  c(t('Пицца', 'Піца', 'Pizza'), t('Суши', 'Суші', 'Sushi')),
  c(t('Вечеринка', 'Вечірка', 'A party'), t('Тихий вечер', 'Тихий вечір', 'A quiet night')),
  c(t('Настолки', 'Настолки', 'Board games'), t('Видеоигры', 'Відеоігри', 'Video games')),
  c(t('Рассвет', 'Світанок', 'Sunrise'), t('Закат', 'Захід сонця', 'Sunset')),
  only([1, 2], c(t('Второе свидание: ужин', 'Друге побачення: вечеря', 'Second date: dinner'), t('Второе свидание: прогулка', 'Друге побачення: прогулянка', 'Second date: a walk'))),
  hot(2, c(t('Объятия', 'Обійми', 'Hugs'), t('Поцелуи', 'Поцілунки', 'Kisses'))),
  hot(2, c(t('Комплимент', 'Комплімент', 'A compliment'), t('Подарок', 'Подарунок', 'A gift'))),
  hot(2, c(t('Романтика', 'Романтика', 'Romance'), t('Юмор', 'Гумор', 'Humor'))),
  hot(2, c(t('Свидание дома', 'Побачення вдома', 'Date at home'), t('Свидание в ресторане', 'Побачення в ресторані', 'Date at a restaurant'))),
  hot(2, c(t('Держаться за руки', 'Триматися за руки', 'Holding hands'), t('Идти в обнимку', 'Іти в обіймах', 'Arm in arm'))),
  hot(2, c(t('Медленный танец', 'Повільний танець', 'Slow dance'), t('Зажигательный танец', 'Запальний танець', 'Wild dance'))),
  hot(2, c(t('Записка на зеркале', 'Записка на дзеркалі', 'A note on the mirror'), t('Сообщение в обед', 'Повідомлення в обід', 'A text at lunch'))),
  hot(2, c(t('Свечи', 'Свічки', 'Candles'), t('Гирлянды', 'Гірлянди', 'Fairy lights'))),
  hot(2, c(t('Первый шаг делаю я', 'Перший крок роблю я', 'I make the first move'), t('Первый шаг делаешь ты', 'Перший крок робиш ти', 'You make the first move'))),
  hot(2, c(t('Поцелуй в щёку', 'Поцілунок у щоку', 'A kiss on the cheek'), t('Поцелуй в губы', 'Поцілунок у губи', 'A kiss on the lips'))),
  hot(3, only([2, 3], c(t('Близость утром', 'Близькість уранці', 'Intimacy in the morning'), t('Близость ночью', 'Близькість уночі', 'Intimacy at night')))),
  hot(3, only([2, 3], c(t('Свет включён', 'Світло увімкнене', 'Lights on'), t('Свет выключен', 'Світло вимкнене', 'Lights off')))),
  hot(3, only([2, 3], c(t('Нежно', 'Ніжно', 'Gentle'), t('Страстно', 'Пристрасно', 'Passionate')))),
  hot(3, only([2, 3], c(t('Шёпот на ухо', 'Шепіт на вухо', 'A whisper in the ear'), t('Взгляд через комнату', 'Погляд через кімнату', 'A look across the room')))),
  hot(3, only([2, 3], c(t('Не спеша', 'Не поспішаючи', 'Slow'), t('Внезапно', 'Раптово', 'Sudden')))),
  hot(3, only([2, 3], c(t('Ванна вдвоём', 'Ванна вдвох', 'A bath together'), t('Душ вдвоём', 'Душ удвох', 'A shower together')))),
  hot(3, only([3], c(t('Красивое бельё', 'Гарна білизна', 'Pretty lingerie'), t('Без него', 'Без неї', 'None at all')))),
  hot(3, only([2, 3], c(t('Поцелуи в шею', 'Поцілунки в шию', 'Kisses on the neck'), t('Поцелуи в губы', 'Поцілунки в губи', 'Kisses on the lips')))),
  hot(3, only([2, 3], c(t('Выходные дома вдвоём', 'Вихідні вдома вдвох', 'A weekend in, just us'), t('Сбежать в отель', 'Втекти в готель', 'Escape to a hotel')))),
  hot(3, only([2, 3], c(t('Откровенное сообщение', 'Відверте повідомлення', 'A spicy text'), t('Откровенное фото', 'Відверте фото', 'A spicy photo')))),
  hot(3, only([3], c(t('Массаж', 'Масаж', 'A massage'), t('Танец только для меня', 'Танець тільки для мене', 'A dance just for me')))),
];
