import { useState } from 'react';
import { Burst, HandoffHint } from '../../components/ui.tsx';
import { DATE_MISSIONS } from '../../content/date.ts';
import { hasSubmitted, myValue, revealedValues, useGame } from '../engine.tsx';
import { dateMissionIndex, dateQuestion, dateSecretKey, revealDateMissions, saveDateSecret } from './logic.ts';

export function DateGame() {
  const { room, me, partner } = useGame();
  const seed = room.game.seed;
  const subject = room.players[0];
  const subjectTurn = me.id === subject.id;
  const predictor = subjectTurn ? partner : me;

  return (
    <div className="date-game">
      <header className="date-cover">
        <div className="date-cover-copy">
          <p className="date-kicker">Wink · Игра для двоих</p>
          <h1>Вечер на двоих</h1>
          <p>Угадайте ответ друг друга или возьмите по тайной миссии.</p>
        </div>
      </header>
      <MissionCard key={seed} />
      <QuickCard key={seed} subjectName={subject.name} predictorName={predictor.name} subjectTurn={subjectTurn} />
      <HandoffHint />
    </div>
  );
}

function MissionCard() {
  const { room, me, partner, send, local } = useGame();
  const key = dateSecretKey(room.game.seed, 'mission');
  const values = revealedValues<number | null>(room, key);
  const [showMine, setShowMine] = useState(false);
  const [confirmReveal, setConfirmReveal] = useState(false);
  const mine = myValue<number | null>(room, key, me.id);
  const ownReady = hasSubmitted(room, key, me.id);
  const partnerReady = hasSubmitted(room, key, partner.id);
  const reveal = revealDateMissions(room);
  const save = (value: number | null) => send(saveDateSecret(room, me.id, 'mission', value));

  return (
    <section className="date-card date-mission" aria-labelledby="date-mission-title">
      <p className="date-kicker">Фоном весь вечер</p>
      <h2 id="date-mission-title">Тайные миссии</h2>
      {values ? (
        <div className="date-results date-reveal" aria-live="polite">
          {room.players.map((p) => (
            <div key={p.id} className="date-result">
              <span>{p.name}</span>
              <p>{values[p.id] === null ? 'Без миссии в этот раз' : DATE_MISSIONS[values[p.id] as number]}</p>
            </div>
          ))}
          <p>В какой момент ты начал(а) что-то подозревать?</p>
        </div>
      ) : (
        <>
          {!ownReady && (
            <>
              <p>Получите по заданию и продолжайте свидание. Раскройте конверты, когда захотите узнать, кто что задумал.</p>
              <button className="date-action" onClick={() => {
                setShowMine(true);
                save(dateMissionIndex(me.id === room.players[0].id));
              }}>Открыть мой конверт</button>
              <button className="date-text" onClick={() => save(null)}>Я пропущу миссию</button>
            </>
          )}
          {ownReady && (
            <>
              {typeof mine === 'number' ? (
                <>
                  {showMine && <p className="date-envelope">{DATE_MISSIONS[mine]}</p>}
                  <button className="date-text" aria-expanded={showMine} onClick={() => setShowMine(!showMine)}>
                    {showMine ? 'Спрятать мою миссию' : 'Подсмотреть мою миссию'}
                  </button>
                </>
              ) : <p>Ты пропустил(а) миссию в этот раз.</p>}
              {!partnerReady && (
                <p className="date-note" role="status">
                  {local ? 'Передай телефон, чтобы открыть второй конверт.' : `${partner.name} ещё не открыл(а) свой конверт.`}
                </p>
              )}
            </>
          )}
          {reveal && (confirmReveal ? (
            <>
              <p>Готовы? Обе миссии откроются сразу.</p>
              <button className="date-action" onClick={() => send(reveal)}>Раскрыть обе миссии</button>
              <button className="date-text" onClick={() => setConfirmReveal(false)}>Ещё рано</button>
            </>
          ) : (
            <button className="date-action date-outline" onClick={() => setConfirmReveal(true)}>Готовы открыть карты?</button>
          ))}
        </>
      )}
    </section>
  );
}

function QuickCard({ subjectName, predictorName, subjectTurn }: { subjectName: string; predictorName: string; subjectTurn: boolean }) {
  const { room, me, partner, send, local } = useGame();
  const question = dateQuestion(room.game.seed);
  const key = dateSecretKey(room.game.seed, 'quick');
  const values = revealedValues<number>(room, key);
  const submitted = hasSubmitted(room, key, me.id);
  const [expanded, setExpanded] = useState(false);
  const subjectId = subjectTurn ? me.id : partner.id;
  const predictorId = subjectTurn ? partner.id : me.id;
  const hasAnswer = hasSubmitted(room, key, partner.id);

  return (
    <section className="date-card date-quick" aria-labelledby="date-quick-title">
      <p className="date-kicker">Быстрый раунд · 1 вопрос</p>
      <h2 id="date-quick-title">Угадай за меня</h2>
      {values ? (
        <div className="date-results date-reveal" aria-live="polite">
          {values[subjectId] === values[predictorId] && <Burst />}
          <p className="date-result-title">{values[subjectId] === values[predictorId] ? 'Прямо в точку!' : 'Вот это поворот.'}</p>
          <div className="date-result">
            <span>Ответ · {subjectName}</span>
            <p>{question.options[values[subjectId]]}</p>
          </div>
          <div className="date-result">
            <span>Прогноз · {predictorName}</span>
            <p>{question.options[values[predictorId]]}</p>
          </div>
          <p>Обсудите, почему выбрали именно это.</p>
        </div>
      ) : submitted ? (
        <p className="date-note" role="status">{local ? 'Ответ принят. Передай телефон, чтобы закончить раунд.' : 'Ответ принят. Карты откроются, когда вы оба ответите.'}</p>
      ) : expanded || hasAnswer ? (
        <>
          <p className="date-note">{subjectTurn ? 'Выбери ответ за себя.' : `Представь, какой вариант выберет ${subjectName}.`}</p>
          <h3>{question.prompt}</h3>
          <div className="date-options">
            {question.options.map((option, i) => (
              <button className="date-option" key={option} onClick={() => send(saveDateSecret(room, me.id, 'quick', i))}>{option}</button>
            ))}
          </div>
          {expanded && !hasAnswer && <button className="date-text" onClick={() => setExpanded(false)}>Свернуть раунд</button>}
        </>
      ) : (
        <>
          <p>Один отвечает за себя, второй угадывает его ответ. Карты откроются вместе.</p>
          <button className="date-action" onClick={() => setExpanded(true)}>Сыграть быстрый раунд</button>
        </>
      )}
    </section>
  );
}
