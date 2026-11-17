import { useEffect, useState } from 'react';
import type { Action } from '../../../shared/types.ts';
import { SYNC_PENALTIES, SYNC_WORDS } from '../../content/sync.ts';
import { forStage } from '../../content/stage.ts';
import { pick, shuffled } from '../../lib/random.ts';
import { normalizeWord } from '../../lib/text.ts';
import { guarded, hasSubmitted, revealedValues, useGame, useTimeLeft } from '../engine.tsx';
import { useT } from '../../i18n/I18n.tsx';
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
  const { t, tr } = useT();
  const r = room.game.round;
  const key = syncKey(r);
  const word = tr(shuffled(SYNC_WORDS, room.game.seed)[r % SYNC_WORDS.length]);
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
        <h2>{t('sync.final', { n: team, total: SYNC_ROUNDS })}</h2>
        <p>{t(team >= 6 ? 'sync.great' : team >= 3 ? 'sync.ok' : 'sync.low')}</p>
      </Card>
    );
  }

  const match = answers ? normalizeWord(answers[me.id] ?? '') === normalizeWord(answers[partner.id] ?? '') : false;
  const accepted = match || room.game.data[`ok:${r}`] === true;
  const penalty = tr(pick(forStage(SYNC_PENALTIES, room.settings.stage), room.game.seed, r));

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
      <Scores items={[{ label: t('c.round'), value: `${r + 1}/${SYNC_ROUNDS}` }, { label: t('sync.matches'), value: team }]} />
      <Card className="center">
        {!timer && !answers ? (
          <p className="muted">{t('sync.wordAfter')}</p>
        ) : inCountdown ? (
          <div className="big-count" key={Math.ceil((left - ANSWER_MS) / 1000)}>{Math.ceil((left - ANSWER_MS) / 1000)}</div>
        ) : (
          <>
            <p className="muted">{t('sync.assoc')}</p>
            <h1 className="word">{word}</h1>
          </>
        )}
      </Card>

      {!answers && !timer && !submitted && (
        <button className="btn" onClick={() => send({ type: 'startTimer', key: timerKey, ms: COUNTDOWN_MS + ANSWER_MS })}>
          {t('sync.ready', { name: me.name })}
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
            <input autoFocus value={text} onChange={(e) => setText(e.target.value)} placeholder={t('sync.ph')} maxLength={40} />
            <button className="btn" type="submit">
              {t('sync.done')}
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
            <p className="ok big">{t('sync.hit')}</p>
          ) : (
            <>
              <p className="warn">{t('sync.miss')}</p>
              <p className="task">{penalty}</p>
              <button className="btn ghost small" onClick={() => send({ type: 'patchGame', data: { [`ok:${r}`]: true } })}>
                {t('sync.same')}
              </button>
            </>
          )}
          <button className="btn" onClick={() => next()}>
            {r + 1 >= SYNC_ROUNDS ? t('c.results') : t('sync.nextWord')}
          </button>
        </Card>
      )}
      {!answers && <SkipButton label={t('sync.skip')} onClick={() => next(true)} />}
      <HandoffHint />
    </div>
  );
}
