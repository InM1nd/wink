import type { L } from '../i18n/lang.ts';
import type { Spice, Stage } from '../../shared/types.ts';

const t = (ru: string, uk: string, en: string): L => ({ ru, uk, en });

export const DATE_QUESTIONS: { prompt: L; options: L[]; stages?: readonly Stage[]; spice?: Spice }[] = [
  {
    prompt: t('Как продолжим этот вечер?', 'Як продовжимо цей вечір?', 'How would you continue this evening?'),
    options: [t('Остаться на десерт', 'Залишитися на десерт', 'Stay for dessert'), t('Прогуляться без маршрута', 'Погуляти без маршруту', 'Wander with no plan'), t('Взять вкусное и устроить кино дома', 'Взяти смаколиків і влаштувати кіно вдома', 'Grab snacks and have a movie night at home')],
  },
  {
    prompt: t('Какое свидание выберешь в следующий раз?', 'Яке побачення обереш наступного разу?', 'Which date would you pick next time?'),
    options: [t('Завтрак без спешки', 'Сніданок без поспіху', 'A slow breakfast'), t('Поездка в незнакомое место', 'Поїздка в незнайоме місце', 'A trip somewhere new'), t('Вечер настолок дома', 'Вечір настолок удома', 'Board games at home')],
  },
  {
    prompt: t('Чем займёмся, если у нас будет ещё час?', 'Чим займемося, якщо в нас буде ще година?', 'What would you do if we had one more hour?'),
    options: [t('Попробовать новый десерт', 'Скуштувати новий десерт', 'Try a new dessert'), t('Зайти в место, где ни разу не были', 'Зайти туди, де ми ще не були', 'Go somewhere we’ve never been'), t('Устроить фотопрогулку', 'Влаштувати фотопрогулянку', 'Go on a photo walk')],
  },
  {
    stages: [2, 3],
    prompt: t('Какой сюрприз завтра тебя бы обрадовал?', 'Який завтрашній сюрприз тебе б порадував?', 'What surprise tomorrow would make you smile?'),
    options: [t('Кофе и что-нибудь вкусное', 'Кава й щось смачненьке', 'Coffee and a treat'), t('Спонтанное приглашение на прогулку', 'Спонтанне запрошення на прогулянку', 'A spur-of-the-moment walk'), t('Плейлист к этому вечеру', 'Плейлист до цього вечора', 'A playlist for tonight')],
  },
  {
    stages: [2, 3],
    prompt: t('Что хочется попробовать вместе?', 'Що хочеться спробувати разом?', 'What would you like to try together?'),
    options: [t('Приготовить блюдо, которого оба боимся', 'Приготувати страву, за яку обоє боїмося братися', 'Cook a dish we’re both scared of'), t('Сходить на занятие по керамике', 'Піти на заняття з кераміки', 'Take a pottery class'), t('Выбрать поезд вслепую и уехать на день', 'Обрати потяг навмання й поїхати на день', 'Pick a random train and go for a day')],
  },
  {
    stages: [3],
    prompt: t('Какой маленький ритуал придумаем для нас?', 'Який маленький ритуал вигадаємо для нас?', 'What little ritual would you invent for us?'),
    options: [t('Один новый рецепт по воскресеньям', 'Один новий рецепт щонеділі', 'A new recipe every Sunday'), t('Фото с каждого свидания', 'Фото з кожного побачення', 'A photo from every date'), t('По очереди придумывать планы на вечер', 'По черзі вигадувати плани на вечір', 'Take turns planning the evening')],
  },
  {
    stages: [1],
    prompt: t('Что скорее понравится на втором свидании?', 'Що більше сподобається на другому побаченні?', 'What would you enjoy on a second date?'),
    options: [t('Кофе и прогулка', 'Кава й прогулянка', 'Coffee and a walk'), t('Выставка или концерт', 'Виставка чи концерт', 'An exhibition or a gig'), t('Что-то активное: каток, боулинг', 'Щось активне: ковзанка, боулінг', 'Something active: skating, bowling')],
  },
  {
    stages: [1, 2],
    prompt: t('О чём интереснее поговорить сегодня?', 'Про що цікавіше поговорити сьогодні?', 'What’s more fun to talk about tonight?'),
    options: [t('Путешествия', 'Подорожі', 'Travel'), t('Смешные истории из детства', 'Смішні історії з дитинства', 'Funny childhood stories'), t('Мечты и планы', 'Мрії та плани', 'Dreams and plans')],
  },
  {
    spice: 2,
    prompt: t('Что сделать, чтобы этот вечер запомнился?', 'Що зробити, щоб цей вечір запам’ятався?', 'What would make tonight unforgettable?'),
    options: [t('Долгая прогулка за руку', 'Довга прогулянка за руку', 'A long walk hand in hand'), t('Танец прямо здесь', 'Танець просто тут', 'A dance right here'), t('Поцелуй под фонарём', 'Поцілунок під ліхтарем', 'A kiss under a streetlight')],
  },
  {
    spice: 2,
    stages: [1, 2],
    prompt: t('Как закончим вечер?', 'Як завершимо вечір?', 'How do we end the night?'),
    options: [t('Провожу до дома', 'Проведу додому', 'I walk you home'), t('Ещё по бокалу', 'Ще по келиху', 'One more drink'), t('Долгий поцелуй на прощание', 'Довгий поцілунок на прощання', 'A long goodbye kiss')],
  },
  {
    spice: 3,
    stages: [2, 3],
    prompt: t('Чего хочется после свидания?', 'Чого хочеться після побачення?', 'What do you want after this date?'),
    options: [t('Продолжить у меня', 'Продовжити в мене', 'Continue at mine'), t('Продолжить у тебя', 'Продовжити в тебе', 'Continue at yours'), t('Сбежать в отель', 'Втекти в готель', 'Escape to a hotel')],
  },
  {
    spice: 3,
    stages: [2, 3],
    prompt: t('Чего сейчас хочется больше всего?', 'Чого зараз хочеться найбільше?', 'What do you want most right now?'),
    options: [t('Поцеловаться', 'Поцілуватися', 'A kiss'), t('Остаться наедине', 'Залишитися наодинці', 'To be alone together'), t('Чтобы вечер не кончался', 'Щоб вечір не закінчувався', 'For tonight to never end')],
  },
  {
    spice: 3,
    stages: [3],
    prompt: t('Какой сюрприз устроим друг другу ночью?', 'Який сюрприз влаштуємо одне одному вночі?', 'What surprise should we plan for tonight?'),
    options: [t('Массаж при свечах', 'Масаж при свічках', 'A candlelit massage'), t('Новое бельё', 'Нова білизна', 'New lingerie'), t('Ванна на двоих', 'Ванна на двох', 'A bath for two')],
  },
];

export const DATE_MISSIONS: L[] = [
  t('Подведи разговор к тому, чтобы вы придумали название своему вымышленному бару.', 'Підведи розмову до того, щоб ви придумали назву для вашого уявного бару.', 'Steer the conversation until you two have named your imaginary bar.'),
  t('Устройте мозговой штурм: какой отпуск вы бы спланировали с бюджетом в двадцать евро?', 'Влаштуйте мозковий штурм: яку відпустку ви б спланували з бюджетом у двадцять євро?', 'Brainstorm together: what vacation could you plan on twenty euros?'),
  t('В разговоре придумай абсурдную причину вашего знакомства и добейся, чтобы партнёр добавил одну деталь.', 'Вигадай абсурдну історію вашого знайомства й доможися, щоб партнер додав одну деталь.', 'Invent an absurd story of how you met and get your partner to add one detail.'),
  t('Выясни, какую песню партнёр поставил бы в титрах фильма про этот вечер.', 'Дізнайся, яку пісню партнер поставив би в титри фільму про цей вечір.', 'Find out which song your partner would put in the credits of a movie about tonight.'),
  t('Уговори партнёра придумать название для блюда, которое включало бы самое странное сочетание из ваших любимых продуктов.', 'Умов партнера придумати назву страви з найдивнішого поєднання ваших улюблених продуктів.', 'Get your partner to name a dish made of the weirdest combo of your favorite foods.'),
  t('Сделай так, чтобы партнёр предложил идею для вашего совместного злодейского логова.', 'Зроби так, щоб партнер запропонував ідею для вашого спільного лиходійського лігва.', 'Get your partner to pitch an idea for your shared villain lair.'),
  t('Пусть партнёр предложит совершенно бесполезную суперспособность, которой всё равно захотел бы обладать.', 'Нехай партнер назве цілком марну суперсилу, яку все одно хотів би мати.', 'Get your partner to name a totally useless superpower they’d still want.'),
  t('Придумайте, чем вы бы прославились, если бы вдвоём открыли самую странную лавку в городе.', 'Вигадайте, чим би ви прославилися, якби вдвох відкрили найдивнішу крамничку в місті.', 'Imagine what you’d be famous for if you opened the weirdest shop in town together.'),
  t('Подведи разговор к тому, чтобы партнёр придумал слоган для вашего сегодняшнего вечера.', 'Підведи розмову до того, щоб партнер придумав гасло для вашого вечора.', 'Steer the talk so your partner comes up with a slogan for tonight.'),
  t('Предложи одну безумную деталь для идеального завтрака. Пусть партнёр добавит вторую.', 'Запропонуй одну шалену деталь для ідеального сніданку. Нехай партнер додасть другу.', 'Suggest one crazy detail for the perfect breakfast. Let your partner add another.'),
  t('Добейся, чтобы партнёр описал своё настроение названием вымышленного фильма.', 'Доможися, щоб партнер описав свій настрій назвою вигаданого фільму.', 'Get your partner to describe their mood as the title of a made-up movie.'),
  t('Узнай, какой предмет из сегодняшнего вечера партнёр выставил бы в музее и какую подпись к нему придумал бы.', 'Дізнайся, яку річ із цього вечора партнер виставив би в музеї та який підпис до неї вигадав би.', 'Find out which object from tonight your partner would put in a museum — and what the label would say.'),
];
