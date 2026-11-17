import type { GameDef } from './types.ts';
import type { GameId } from '../../shared/types.ts';
import { randomSeed } from '../lib/random.ts';
import { SpyGame } from './spy/SpyGame.tsx';
import { SyncGame, syncStartTimer } from './sync/SyncGame.tsx';
import { BetsGame, chipsKey, MAX_BET, START_CHIPS } from './bets/BetsGame.tsx';
import { WishesGame } from './wishes/WishesGame.tsx';
import { AuctionGame, budgetKey, START_BUDGET } from './auction/AuctionGame.tsx';
import { DateGame } from './date/DateGame.tsx';
import { WhoGame } from './who/WhoGame.tsx';
import { WHO_ROUNDS } from './who/logic.ts';
import { startDate } from './date/logic.ts';

export const GAMES: GameDef[] = [
  {
    id: 'date',
    title: 'Вечер на двоих',
    emoji: '',
    short: 'Быстрый раунд и тайные миссии',
    adult: false,
    rules: [],
    start: () => startDate(),
    Component: DateGame,
  },
  {
    id: 'spy',
    title: 'Шпион за столиком',
    emoji: '🕵️',
    short: 'Тайные миссии на весь вечер',
    adult: false,
    rules: [
      'Каждый получает тайную миссию: например, заставить партнёра сказать «банан».',
      'Выполнил(а) незаметно — жми «Выполнено» (+2).',
      'Заподозрил(а) партнёра — жми «Я знаю твою миссию!» и выбери из 4 вариантов. Угадал(а) — +3, ошибся(лась) — +1 шпиону.',
      'Игра идёт фоном весь вечер, миссии можно менять без штрафа.',
    ],
    start: () => ({ type: 'selectGame', gameId: 'spy', phase: 'play', seed: randomSeed() }),
    Component: SpyGame,
  },
  {
    id: 'sync',
    title: 'Синхрон',
    emoji: '⚡',
    short: 'Одна ассоциация на двоих',
    adult: false,
    rules: [
      'Появляется слово. После отсчёта 3-2-1 у каждого 20 секунд, чтобы написать ассоциацию.',
      'Совпали — очко команде. Не совпали — маленький штраф для вас двоих.',
      'Если ответы по смыслу одинаковые, совпадение можно засчитать вручную.',
    ],
    start: () => ({
      type: 'batch',
      actions: [{ type: 'selectGame', gameId: 'sync', phase: 'play', seed: randomSeed(), scores: { team: 0 } }, syncStartTimer(0)],
    }),
    Component: SyncGame,
  },
  {
    id: 'bets',
    title: 'Ставки на тебя',
    emoji: '🎲',
    short: 'Угадай, что ответит партнёр',
    adult: false,
    rules: [
      'Вопрос про одного из вас. Он(а) отвечает честно и втайне.',
      `Второй угадывает ответ и ставит 1–${MAX_BET} фишки. У каждого ${START_CHIPS} фишек.`,
      'Угадал(а) — забираешь ставку, и фант делает партнёр. Ошибся(лась) — теряешь ставку и делаешь фант сам(а).',
    ],
    start: (room) => ({
      type: 'selectGame',
      gameId: 'bets',
      phase: 'play',
      seed: randomSeed(),
      scores: Object.fromEntries(room.players.map((p) => [chipsKey(p.id), START_CHIPS])),
    }),
    Component: BetsGame,
  },
  {
    id: 'who',
    title: 'Кто из нас?',
    emoji: '👉',
    short: 'Ткните друг в друга втайне',
    adult: false,
    rules: [
      'Появляется вопрос: «Кто из нас первым уснёт на фильме?»',
      'Каждый втайне выбирает: я или партнёр. Ответы откроются одновременно.',
      `Совпали — +1 команде. Разошлись — защищайте свою версию. ${WHO_ROUNDS} вопросов.`,
    ],
    start: () => ({ type: 'selectGame', gameId: 'who', phase: 'play', seed: randomSeed(), scores: { team: 0 } }),
    Component: WhoGame,
  },
  {
    id: 'wishes',
    title: 'Желания вслепую',
    emoji: '🔥',
    short: 'Видны только общие «да»',
    adult: true,
    rules: [
      'Каждый втайне отмечает «да», «может» или «нет» по списку.',
      'Показываются только совпадения. Чужие «нет» не увидит никто.',
      'Пункты вне ваших границ в колоду не попадают.',
    ],
    start: () => ({ type: 'selectGame', gameId: 'wishes', phase: 'setup', seed: randomSeed() }),
    Component: WishesGame,
  },
  {
    id: 'auction',
    title: 'Аукцион желаний',
    emoji: '💰',
    short: 'Выкупи «услуги» партнёра',
    adult: true,
    rules: [
      `У каждого по ${START_BUDGET} монет. Лоты — «услуги», которые партнёр выполнит для победителя.`,
      'Ставки делаются втайне. Больше ставка — лот твой. Ничья — получаете оба.',
      'Любой лот можно пропустить без объяснений.',
    ],
    start: (room) => ({
      type: 'selectGame',
      gameId: 'auction',
      phase: 'bid',
      seed: randomSeed(),
      scores: Object.fromEntries(room.players.map((p) => [budgetKey(p.id), START_BUDGET])),
    }),
    Component: AuctionGame,
  },
];


export const gameById = (id: GameId | null) => GAMES.find((g) => g.id === id);
