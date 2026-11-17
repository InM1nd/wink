import type { L } from '../i18n/lang.ts';
import { only, type Staged } from './stage.ts';

/** «Шпион за столиком»: secret missions for the evening. All safe in a public place. */
export interface Mission {
  id: string;
  text: L;
}

const m = (id: string, ru: string, uk: string, en: string): Mission => ({ id, text: { ru, uk, en } });

export const MISSIONS: Staged<Mission>[] = [
  m('m01', 'Заставь партнёра сказать слово «банан»', 'Змусь партнера сказати слово «банан»', 'Get your partner to say the word “banana”'),
  only([2, 3], m('m02', 'Незаметно коснись руки партнёра 3 раза', 'Непомітно торкнися руки партнера 3 рази', 'Secretly touch your partner’s hand 3 times')),
  m('m03', 'Добейся, чтобы партнёр заказал то же, что и ты', 'Зроби так, щоб партнер замовив те саме, що й ти', 'Get your partner to order the same as you'),
  m('m04', 'Трижды за вечер скажи слово «восхитительно»', 'Тричі за вечір скажи слово «чарівно»', 'Say “delightful” three times tonight'),
  m('m05', 'Заставь партнёра рассказать историю из детства', 'Розговори партнера на історію з дитинства', 'Get your partner to tell a childhood story'),
  m('m06', 'Сделай так, чтобы партнёр посмотрел на часы', 'Зроби так, щоб партнер подивився на годинник', 'Make your partner check the time'),
  m('m07', 'Вставь в разговор название любой страны Африки', 'Вплети в розмову назву будь-якої африканської країни', 'Slip an African country into the conversation'),
  m('m08', 'Добейся, чтобы партнёр сказал «я не знаю»', 'Доможися, щоб партнер сказав «я не знаю»', 'Get your partner to say “I don’t know”'),
  m('m09', 'Повтори жест партнёра 3 раза так, чтобы он не заметил', 'Тричі непомітно повтори жест партнера', 'Mirror your partner’s gesture 3 times without them noticing'),
  m('m10', 'Заставь партнёра произнести твоё имя 2 раза', 'Зроби так, щоб партнер двічі назвав тебе на ім’я', 'Get your partner to say your name twice'),
  m('m11', 'Сделай партнёру комплимент про его голос', 'Похвали голос партнера', 'Compliment your partner’s voice'),
  m('m12', 'Уговори партнёра попробовать что-то из твоей тарелки', 'Умов партнера скуштувати щось із твоєї тарілки', 'Get your partner to try something from your plate'),
  m('m13', 'Добейся, чтобы партнёр засмеялся 3 раза подряд за 5 минут', 'Розсміши партнера тричі за 5 хвилин', 'Make your partner laugh 3 times within 5 minutes'),
  m('m14', 'Сделай так, чтобы партнёр назвал свой любимый фильм', 'Зроби так, щоб партнер назвав свій улюблений фільм', 'Get your partner to name their favorite movie'),
  m('m15', 'Используй в разговоре слово «кукуруза»', 'Встав у розмову слово «кукурудза»', 'Work the word “corn” into the conversation'),
  m('m16', 'Заставь партнёра поднять бокал или чашку для тоста', 'Зроби так, щоб партнер підняв келих чи чашку за тост', 'Get your partner to raise a glass or cup for a toast'),
  m('m17', 'Узнай, кем партнёр мечтал стать в 7 лет, не спрашивая напрямую', 'Дізнайся, ким партнер мріяв стати у 7 років, не питаючи прямо', 'Find out what your partner wanted to be at 7 without asking directly'),
  only([2, 3], m('m18', 'Поправь партнёру волосы или воротник', 'Поправ партнерові волосся чи комір', 'Fix your partner’s hair or collar')),
  m('m19', 'Добейся, чтобы партнёр сказал «серьёзно?»', 'Доможися, щоб партнер сказав «серйозно?»', 'Get your partner to say “seriously?”'),
  only([2, 3], m('m20', 'Сделай так, чтобы партнёр взял тебя за руку первым', 'Зроби так, щоб партнер першим узяв тебе за руку', 'Get your partner to hold your hand first')),
  m('m21', 'Процитируй строчку из песни так, чтобы это звучало естественно', 'Процитуй рядок із пісні так, щоб це прозвучало природно', 'Quote a song lyric so smoothly it sounds natural'),
  m('m22', 'Заставь партнёра достать телефон и что-то тебе показать', 'Зроби так, щоб партнер дістав телефон і щось тобі показав', 'Get your partner to take out their phone and show you something'),
  m('m23', 'Трижды ответь на вопрос партнёра вопросом', 'Тричі відповідай на питання партнера зустрічним питанням', 'Answer three of your partner’s questions with a question'),
  only([1, 2], m('m24', 'Добейся, чтобы партнёр предложил следующее свидание', 'Доможися, щоб партнер запропонував наступне побачення', 'Get your partner to suggest the next date')),
  m('m25', 'Сделай так, чтобы партнёр подмигнул тебе', 'Зроби так, щоб партнер тобі підморгнув', 'Get your partner to wink at you'),
  m('m26', 'Расскажи выдуманный «факт» и добейся, чтобы партнёр поверил', 'Розкажи вигаданий «факт» і доможися, щоб партнер повірив', 'Tell a made-up “fact” and get your partner to believe it'),
  m('m27', 'Заставь партнёра произнести любое число больше тысячи', 'Зроби так, щоб партнер назвав число понад тисячу', 'Get your partner to say a number bigger than a thousand'),
  m('m28', 'Сделай селфи вдвоём, не говоря, что это задание', 'Зроби селфі вдвох, не кажучи, що це завдання', 'Take a selfie together without saying it’s a mission'),
  m('m29', 'Добейся, чтобы партнёр признал: «ты прав»', 'Доможися, щоб партнер визнав: «ти маєш рацію»', 'Get your partner to say “you’re right”'),
  m('m30', 'Упомяни пингвинов хотя бы два раза', 'Згадай пінгвінів хоча б двічі', 'Mention penguins at least twice'),
  m('m31', 'Заставь партнёра пересесть или поменяться местами', 'Зроби так, щоб партнер пересів', 'Get your partner to switch seats'),
  m('m32', 'Выясни любимое блюдо бабушки партнёра', 'Дізнайся фірмову страву бабусі партнера', 'Find out your partner’s grandma’s signature dish'),
  only([1, 2], m('m33', 'Выясни, как партнёр обычно проводит воскресенье', 'З’ясуй, як партнер зазвичай проводить неділю', 'Find out how your partner usually spends Sundays')),
  only([1, 2], m('m34', 'Узнай, как звали первого питомца партнёра', 'Дізнайся, як звали першого улюбленця партнера', 'Find out the name of your partner’s first pet')),
  only([1, 2], m('m35', 'Узнай любимое место партнёра в городе, не спрашивая напрямую', 'Дізнайся улюблене місце партнера в місті, не питаючи прямо', 'Find out your partner’s favorite spot in town without asking directly')),
  only([3], m('m36', 'Вспомни ваше первое свидание и добейся, чтобы партнёр добавил деталь', 'Згадай ваше перше побачення й домовся, щоб партнер додав деталь', 'Bring up your first date and get your partner to add a detail')),
  only([3], m('m37', 'Добейся, чтобы партнёр назвал тебя ласковым прозвищем', 'Домовся, щоб партнер назвав тебе лагідним прізвиськом', 'Get your partner to call you by a pet name')),
];
