import { useEffect, useState } from 'react';
import type { Action } from '../../../shared/types.ts';
import { SYNC_PENALTIES, SYNC_WORDS } from '../../content/sync.ts';
import { pick, shuffled } from '../../lib/random.ts';
import { normalizeWord } from '../../lib/text.ts';
import { guarded, hasSubmitted, revealedValues, useGame, useTimeLeft } from '../engine.tsx';
import { Burst, Card, Countdown, HandoffHint, Scores, SkipButton, WaitingForPartner } from '../../components/ui.tsx';

export const SYNC_ROUNDS = 8;
export const COUNTDOWN_MS = 3000;
export const ANSWER_MS = 20000;
export const syncKey = (round: number) => `sync:${round}`;

export function syncStartTimer(round: number): Action {
  return { type: 'startTimer', key: syncKey(round), ms: COUNTDOWN_MS + ANSWER_MS };
}

export function SyncGame() {
  const { room, me, partner, send, local } = useGame();
  const r = room.game.round;
  const key = syncKey(r);
  const word = shuffled(SYNC_WORDS, room.game.seed)[r % SYNC_WORDS.length];
  // One phone: the shared timer would eat the second player's time, so each player starts their own.
  const timerKey = local ? `${key}:${me.id}` : key;
  const left = useTimeLeft(timerKey);
  const timer = room.timers[timerKey];
  const [text, setText] = useState('');
  const submitted = hasSubmitted(room, key, me.id);
  const answers = revealedValues<string>(room, key);
  const team = room.scores.team ?? 0;

  useEffect(() => setText(''), [r]);

  const submit = (value: string) => send({ type: 'submitSecret', key, value: value.trim() || '—' });

  // Time is up: send whatever is typed (online only — on one phone the second player answers after handoff).
  useEffect(() => {
    if (!local && timer && left === 0 && !submitted && !answers && room.game.phase === 'play') submit(text);
  }, [left === 0, timer, submitted, answers]);

  if (room.game.phase === 'results') {
    return (
      <Card className="center">
        <h2>Синхрон: {team} из {SYNC_ROUNDS}</h2>
        <p>{team >= 6 ? 'Вы читаете мысли друг друга 🔮' : team >= 3 ? 'Неплохо! Есть контакт ✨' : 'Зато сколько штрафов было весело делать 😄'}</p>
      </Card>
    );
  }

  const match = answers ? normalizeWord(answers[me.id] ?? '') === normalizeWord(answers[partner.id] ?? '') : false;
  const accepted = match || room.game.data[`ok:${r}`] === true;
  const penalty = pick(SYNC_PENALTIES, room.game.seed, r);

  const next = (skipped = false) => {
    const last = r + 1 >= SYNC_ROUNDS;
    const actions: Action[] = [];
    if (!skipped && accepted) actions.push({ type: 'addScore', key: 'team', delta: 1 });
    actions.push({ type: 'patchGame', data: { [`res:${r}`]: skipped ? 'skip' : accepted } });
    if (last) actions.push({ type: 'patchGame', phase: 'results' });
    else actions.push({ type: 'patchGame', round: r + 1 }, syncStartTimer(r + 1));
    send(guarded(room, actions));
  };

  const inCountdown = timer && left > ANSWER_MS;

  return (
    <div className="stack">
      <Scores items={[{ label: 'Раунд', value: `${r + 1}/${SYNC_ROUNDS}` }, { label: 'Совпадений', value: team }]} />
      <Card className="center">
        {!timer && !answers ? (
          <p className="muted">Слово появится после отсчёта</p>
        ) : inCountdown ? (
          <div className="big-count" key={Math.ceil((left - ANSWER_MS) / 1000)}>{Math.ceil((left - ANSWER_MS) / 1000)}</div>
        ) : (
          <>
            <p className="muted">Ассоциация к слову</p>
            <h1 className="word">{word}</h1>
          </>
        )}
      </Card>

      {!answers && !timer && !submitted && (
        <button className="btn" onClick={() => send({ type: 'startTimer', key: timerKey, ms: COUNTDOWN_MS + ANSWER_MS })}>
          {me.name}, готов(а)? Запустить 3-2-1
        </button>
      )}
      {!answers && timer && !inCountdown && !submitted && (
        <Card>
          <Countdown ms={left} total={ANSWER_MS} />
          <form
            className="row"
            onSubmit={(e) => {
              e.preventDefault();
              submit(text);
            }}
          >
            <input autoFocus value={text} onChange={(e) => setText(e.target.value)} placeholder="Одно слово" maxLength={40} />
            <button className="btn" type="submit">
              Готово
            </button>
          </form>
        </Card>
      )}
      {!answers && submitted && <WaitingForPartner />}

      {answers && (
        <Card className="center reveal-in">
          {accepted && <Burst key={r} />}
          <div className="pair">
            <div>
              <span className="muted">{me.name}</span>
              <b>{answers[me.id]}</b>
            </div>
            <div>
              <span className="muted">{partner.name}</span>
              <b>{answers[partner.id]}</b>
            </div>
          </div>
          {accepted ? (
            <p className="ok big">Синхрон! +1 🎉</p>
          ) : (
            <>
              <p className="warn">Не совпало. Штраф:</p>
              <p className="task">{penalty}</p>
              <button className="btn ghost small" onClick={() => send({ type: 'patchGame', data: { [`ok:${r}`]: true } })}>
                Это же одно и то же! Засчитать
              </button>
            </>
          )}
          <button className="btn" onClick={() => next()}>
            {r + 1 >= SYNC_ROUNDS ? 'Итоги' : 'Следующее слово'}
          </button>
        </Card>
      )}
      {!answers && <SkipButton label="Пропустить слово" onClick={() => next(true)} />}
      <HandoffHint />
    </div>
  );
}
