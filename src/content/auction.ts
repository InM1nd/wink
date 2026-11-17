import { adult as a, type AdultItem } from './types.ts';

/**
 * «Аукцион желаний» (18+): "services" the lot winner gets from the partner.
 * Always within both players' boundaries; any lot can be skipped without penalty.
 */
export const SERVICES: AdultItem[] = [
  a('a01', 'romance', 'Завтрак в постель', 'Сніданок у ліжко', 'Breakfast in bed'),
  a('a02', 'romance', 'Партнёр готовит ужин, ты только отдыхаешь', 'Партнер готує вечерю, ти лише відпочиваєш', 'Your partner cooks dinner, you just relax'),
  a('a03', 'romance', 'Ты выбираешь фильм — без споров', 'Ти обираєш фільм — без суперечок', 'You pick the movie — no arguing'),
  a('a04', 'romance', 'Свидание по твоему сценарию', 'Побачення за твоїм сценарієм', 'A date following your script'),
  a('a05', 'romance', 'Любовное письмо от руки', 'Любовний лист від руки', 'A handwritten love letter'),
  a('a06', 'romance', 'Целый день без бытовых дел для тебя', 'Цілий день без побутових справ для тебе', 'A whole day off chores for you'),
  a('a07', 'romance', 'Песня или стих, посвящённые тебе', 'Пісня чи вірш, присвячені тобі', 'A song or poem dedicated to you'),
  a('a08', 'kiss', 'Поцелуй на 30 секунд — когда скажешь', 'Поцілунок на 30 секунд — коли скажеш', 'A 30-second kiss — whenever you say'),
  a('a09', 'kiss', '10 поцелуев туда, куда покажешь (в рамках приличий)', '10 поцілунків туди, куди покажеш (у межах пристойності)', '10 kisses wherever you point (keep it decent)'),
  a('a10', 'kiss', 'Объятия по первому требованию весь вечер', 'Обійми на першу вимогу весь вечір', 'Hugs on demand all evening'),
  a('a11', 'kiss', 'Утро с поцелуями вместо будильника', 'Ранок із поцілунками замість будильника', 'Waking up to kisses instead of an alarm'),
  a('a12', 'kiss', 'Медленный танец с поцелуем в конце', 'Повільний танець із поцілунком наприкінці', 'A slow dance ending with a kiss'),
  a('a13', 'touch', 'Массаж плеч 10 минут', 'Масаж плечей 10 хвилин', 'A 10-minute shoulder massage'),
  a('a14', 'touch', 'Массаж стоп', 'Масаж стоп', 'A foot massage'),
  a('a15', 'touch', 'Массаж всего тела с маслом', 'Масаж усього тіла з олією', 'A full-body massage with oil'),
  a('a16', 'touch', 'Почесать спинку, пока не скажешь «хватит»', 'Почухати спинку, доки не скажеш «досить»', 'Back scratches until you say “enough”'),
  a('a17', 'touch', 'Расслабляющая ванна, которую готовит партнёр', 'Розслаблююча ванна, яку готує партнер', 'A relaxing bath prepared by your partner'),
  a('a18', 'touch', 'Повязка на глаза и 5 минут сюрпризов', 'Пов’язка на очі й 5 хвилин сюрпризів', 'A blindfold and 5 minutes of surprises'),
  a('a19', 'roleplay', 'Партнёр в образе на твой выбор', 'Партнер в образі на твій вибір', 'Your partner in a character of your choice'),
  a('a20', 'roleplay', 'Вечер «ты — звезда, я — фанат»', 'Вечір «ти — зірка, я — фанат»', 'An evening of “you’re the star, I’m the fan”'),
  a('a21', 'roleplay', 'Сценка знакомства заново', 'Сценка знайомства заново', 'Act out meeting for the first time'),
  a('a22', 'roleplay', 'Партнёр выполняет 3 твоих просьбы (в рамках границ)', 'Партнер виконує 3 твої прохання (у межах кордонів)', 'Your partner grants 3 requests (within boundaries)'),
  a('a23', 'roleplay', 'Ты ведёшь — партнёр следует весь вечер', 'Ти ведеш — партнер слідує весь вечір', 'You lead, your partner follows all evening'),
  a('a24', 'bold', 'Танец только для тебя', 'Танець тільки для тебе', 'A dance just for you'),
  a('a25', 'bold', 'Смелое фото только для тебя', 'Сміливе фото тільки для тебе', 'A daring photo just for you'),
  a('a26', 'bold', 'Ты выбираешь, что партнёр наденет вечером', 'Ти обираєш, що партнер вдягне ввечері', 'You choose what your partner wears tonight'),
  a('a27', 'bold', 'Право на одно желание без объяснений (можно отказаться)', 'Право на одне бажання без пояснень (можна відмовитися)', 'One wish, no explanations (can be declined)'),
  a('a28', 'bold', 'Партнёр рассказывает свою фантазию', 'Партнер розповідає свою фантазію', 'Your partner shares a fantasy'),
  a('a29', 'bold', 'Вечер по твоим правилам', 'Вечір за твоїми правилами', 'An evening by your rules'),
  a('a30', 'bold', 'Совместный душ', 'Спільний душ', 'A shower together'),
];
