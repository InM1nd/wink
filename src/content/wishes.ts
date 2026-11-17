import { adult as a, type AdultItem } from './types.ts';

/**
 * «Желания вслепую» (18+). Wording is deliberately tasteful and non-explicit in every language.
 * Each item has exactly one tag — players set boundaries by tags.
 */
export const WISHES: AdultItem[] = [
  a('w01', 'romance', 'Свидание-сюрприз, которое полностью планирует партнёр', 'Побачення-сюрприз, яке повністю планує партнер', 'A surprise date fully planned by your partner'),
  a('w02', 'romance', 'Завтрак в постель', 'Сніданок у ліжко', 'Breakfast in bed'),
  a('w03', 'romance', 'Медленный танец дома под «нашу» песню', 'Повільний танець удома під «нашу» пісню', 'A slow dance at home to “our” song'),
  a('w04', 'romance', 'Вечер без телефонов, только мы вдвоём', 'Вечір без телефонів, тільки ми вдвох', 'A phone-free evening, just the two of us'),
  a('w05', 'romance', 'Написать друг другу письма и прочитать вслух', 'Написати одне одному листи й прочитати вголос', 'Writing each other letters and reading them aloud'),
  a('w06', 'romance', 'Ночная прогулка с пледом и звёздами', 'Нічна прогулянка з пледом і зірками', 'A night walk with a blanket and stars'),
  a('w07', 'romance', 'Совместная ванна со свечами', 'Спільна ванна зі свічками', 'A candlelit bath together'),
  a('w08', 'romance', 'Спонтанная поездка на выходные', 'Спонтанна поїздка на вихідні', 'A spontaneous weekend getaway'),
  a('w09', 'kiss', 'Долгий поцелуй без повода посреди дня', 'Довгий поцілунок без приводу посеред дня', 'A long kiss for no reason in the middle of the day'),
  a('w10', 'kiss', 'Поцелуи в неожиданных местах (не на людях)', 'Поцілунки в несподіваних місцях (не на людях)', 'Kisses in unexpected places (not in public)'),
  a('w11', 'kiss', 'Поцелуи с закрытыми глазами — угадать, куда будет следующий', 'Поцілунки із заплющеними очима — вгадай, куди буде наступний', 'Kisses with eyes closed — guess where the next one lands'),
  a('w12', 'kiss', 'Целоваться под дождём', 'Цілуватися під дощем', 'Kissing in the rain'),
  a('w13', 'kiss', 'Утро, которое начинается с объятий и никуда не спешит', 'Неквапливий ранок, що починається з обіймів', 'A slow morning that starts with cuddles'),
  a('w14', 'kiss', '«Тайный» поцелуй в людном месте', '«Таємний» поцілунок у людному місці', 'A “secret” kiss in a crowded place'),
  a('w15', 'touch', 'Массаж с ароматным маслом', 'Масаж з ароматичною олією', 'A massage with scented oil'),
  a('w16', 'touch', 'Массаж стоп после долгого дня', 'Масаж стоп після довгого дня', 'A foot massage after a long day'),
  a('w17', 'touch', 'Повязка на глаза и только прикосновения', 'Пов’язка на очі й лише дотики', 'A blindfold and nothing but touch'),
  a('w18', 'touch', 'Принять душ вместе', 'Прийняти душ разом', 'Showering together'),
  a('w19', 'touch', 'Вечер, когда один полностью балует другого', 'Вечір, коли один повністю розпещує іншого', 'An evening where one of you pampers the other'),
  a('w20', 'touch', 'Рисовать пальцем на спине — угадать слово', 'Писати пальцем слова на спині — і вгадувати', 'Writing words on each other’s back with a fingertip — and guessing them'),
  a('w21', 'touch', 'Уснуть, не разжимая объятий', 'Заснути, не розмикаючи обіймів', 'Falling asleep in each other’s arms'),
  a('w22', 'roleplay', 'Сценка «незнакомцы знакомятся в баре»', 'Рольова гра «незнайомці знайомляться в барі»', 'Roleplay: strangers meeting at a bar'),
  a('w23', 'roleplay', 'Нарядиться друг для друга по заказу партнёра', 'Вбратися одне для одного — на вибір партнера', 'Dressing up for each other, partner’s pick'),
  a('w24', 'roleplay', 'Игра в «первое свидание» заново', 'Відтворити ваше «перше побачення»', 'Recreating your “first date”'),
  a('w25', 'roleplay', 'Один вечер — один ведёт, другой слушается', 'Вечір, коли один веде, а інший слухається', 'An evening where one leads and the other follows'),
  a('w26', 'roleplay', 'Образы из любимого фильма или сериала', 'Образи з улюбленого фільму чи серіалу', 'Characters from a favorite movie or show'),
  a('w27', 'roleplay', 'Фотосессия только для нас двоих', 'Фотосесія тільки для нас двох', 'A photoshoot just for the two of us'),
  a('w28', 'bold', 'Попробовать что-то новое, о чём давно думали', 'Спробувати щось нове, про що давно мріяли', 'Trying something new you’ve both been curious about'),
  a('w29', 'bold', 'Красивое бельё как сюрприз', 'Гарна білизна як сюрприз', 'Beautiful lingerie as a surprise'),
  a('w30', 'bold', 'Смелые сообщения друг другу в течение дня', 'Сміливі повідомлення одне одному впродовж дня', 'Flirty texts all day long'),
  a('w31', 'bold', 'Новое место дома (не спальня)', 'Нове місце вдома (не спальня)', 'A new spot at home (not the bedroom)'),
  a('w32', 'bold', 'Рассказать друг другу одну тайную фантазию', 'Розповісти одне одному одну таємну фантазію', 'Sharing one secret fantasy'),
  a('w33', 'bold', 'Игра на раздевание (по правилам и с правом «стоп»)', 'Гра на роздягання (за правилами й з правом «стоп»)', 'A strip game (with rules and a “stop” word)'),
  a('w34', 'bold', 'Ночь в отеле только ради нас двоих', 'Ніч у готелі тільки заради нас двох', 'A hotel night just for the two of us'),
  a('w35', 'bold', 'Партнёр выбирает «правила вечера»', 'Партнер обирає «правила вечора»', 'Your partner sets the “rules of the night”'),
];
