import type { L } from '../i18n/lang.ts';

/** «Шпион за столиком»: secret missions for the evening. All safe in a public place. */
export interface Mission {
  id: string;
  text: L;
}

const m = (id: string, ru: string, uk: string, en: string): Mission => ({ id, text: { ru, uk, en } });

export const MISSIONS: Mission[] = [
  m('m01', 'Заставь партнёра сказать слово «банан»', 'Змусь партнера сказати слово «банан»', 'Get your partner to say the word “banana”'),
  m('m02', 'Незаметно коснись руки партнёра 3 раза', 'Непомітно торкнися руки партнера 3 рази', 'Secretly touch your partner’s hand 3 times'),
  m('m03', 'Добейся, чтобы партнёр заказал то же, что и ты', 'Зроби так, щоб партнер замовив те саме, що й ти', 'Get your partner to order the same as you'),
  m('m04', 'Трижды за вечер скажи слово «восхитительно»', 'Тричі за вечір скажи слово «чарівно»', 'Say “delightful” three times tonight'),
  m('m05', 'Заставь партнёра рассказать историю из детства', 'Змусь партнера розповісти історію з дитинства', 'Get your partner to tell a childhood story'),
  m('m06', 'Сделай так, чтобы партнёр посмотрел на часы', 'Зроби так, щоб партнер подивився на годинник', 'Make your partner check the time'),
  m('m07', 'Вставь в разговор название любой страны Африки', 'Встав у розмову назву будь-якої країни Африки', 'Slip the name of an African country into the conversation'),
  m('m08', 'Добейся, чтобы партнёр сказал «я не знаю»', 'Доможися, щоб партнер сказав «я не знаю»', 'Get your partner to say “I don’t know”'),
  m('m09', 'Повтори жест партнёра 3 раза так, чтобы он не заметил', 'Повтори жест партнера 3 рази так, щоб він не помітив', 'Mirror your partner’s gesture 3 times without them noticing'),
  m('m10', 'Заставь партнёра произнести твоё имя 2 раза', 'Змусь партнера вимовити твоє ім’я 2 рази', 'Get your partner to say your name twice'),
  m('m11', 'Сделай партнёру комплимент про его голос', 'Зроби партнерові комплімент про його голос', 'Compliment your partner’s voice'),
  m('m12', 'Уговори партнёра попробовать что-то из твоей тарелки', 'Умов партнера скуштувати щось із твоєї тарілки', 'Get your partner to try something from your plate'),
  m('m13', 'Добейся, чтобы партнёр засмеялся 3 раза подряд за 5 минут', 'Доможися, щоб партнер засміявся 3 рази за 5 хвилин', 'Make your partner laugh 3 times within 5 minutes'),
  m('m14', 'Сделай так, чтобы партнёр назвал свой любимый фильм', 'Зроби так, щоб партнер назвав свій улюблений фільм', 'Get your partner to name their favorite movie'),
  m('m15', 'Используй в разговоре слово «кукуруза»', 'Використай у розмові слово «кукурудза»', 'Use the word “corn” in conversation'),
  m('m16', 'Заставь партнёра поднять бокал или чашку для тоста', 'Змусь партнера підняти келих чи чашку для тосту', 'Get your partner to raise a glass or cup for a toast'),
  m('m17', 'Узнай, кем партнёр мечтал стать в 7 лет, не спрашивая напрямую', 'Дізнайся, ким партнер мріяв стати у 7 років, не питаючи прямо', 'Find out what your partner wanted to be at 7 without asking directly'),
  m('m18', 'Поправь партнёру волосы или воротник', 'Поправ партнерові волосся чи комір', 'Fix your partner’s hair or collar'),
  m('m19', 'Добейся, чтобы партнёр сказал «серьёзно?»', 'Доможися, щоб партнер сказав «серйозно?»', 'Get your partner to say “seriously?”'),
  m('m20', 'Сделай так, чтобы партнёр взял тебя за руку первым', 'Зроби так, щоб партнер першим узяв тебе за руку', 'Get your partner to hold your hand first'),
  m('m21', 'Процитируй строчку из песни так, чтобы это звучало естественно', 'Процитуй рядок із пісні так, щоб це звучало природно', 'Quote a song lyric so it sounds natural'),
  m('m22', 'Заставь партнёра достать телефон и что-то тебе показать', 'Змусь партнера дістати телефон і щось тобі показати', 'Get your partner to take out their phone and show you something'),
  m('m23', 'Трижды ответь на вопрос партнёра вопросом', 'Тричі відповідай на питання партнера питанням', 'Answer your partner’s question with a question three times'),
  m('m24', 'Добейся, чтобы партнёр предложил следующее свидание', 'Доможися, щоб партнер запропонував наступне побачення', 'Get your partner to suggest the next date'),
  m('m25', 'Сделай так, чтобы партнёр подмигнул тебе', 'Зроби так, щоб партнер тобі підморгнув', 'Get your partner to wink at you'),
  m('m26', 'Расскажи выдуманный «факт» и добейся, чтобы партнёр поверил', 'Розкажи вигаданий «факт» і доможися, щоб партнер повірив', 'Tell a made-up “fact” and get your partner to believe it'),
  m('m27', 'Заставь партнёра произнести любое число больше тысячи', 'Змусь партнера назвати будь-яке число більше тисячі', 'Get your partner to say any number over a thousand'),
  m('m28', 'Сделай селфи вдвоём, не говоря, что это задание', 'Зроби селфі вдвох, не кажучи, що це завдання', 'Take a selfie together without saying it’s a mission'),
  m('m29', 'Добейся, чтобы партнёр сказал «ты прав(а)»', 'Доможися, щоб партнер сказав «ти маєш рацію»', 'Get your partner to say “you’re right”'),
  m('m30', 'Упомяни пингвинов хотя бы два раза', 'Згадай пінгвінів хоча б двічі', 'Mention penguins at least twice'),
  m('m31', 'Заставь партнёра пересесть или поменяться местами', 'Змусь партнера пересісти чи помінятися місцями', 'Get your partner to change seats'),
  m('m32', 'Выясни любимое блюдо бабушки партнёра', 'Дізнайся улюблену страву бабусі партнера', 'Find out your partner’s grandma’s favorite dish'),
];
