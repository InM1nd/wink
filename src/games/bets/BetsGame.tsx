import { useEffect, useState } from 'react';
import type { Action, PlayerId } from '../../../shared/types.ts';
import { BET_QUESTIONS, FORFEITS } from '../../content/bets.ts';
import { deckFor } from '../../content/stage.ts';
import { pick, shuffled } from '../../lib/random.ts';
import { guarded, hasSubmitted, revealedValues, useGame } from '../engine.tsx';
import { useT } from '../../i18n/I18n.tsx';
import { Card, HandoffHint, Scores, SkipButton, WaitingForPartner, Burst } from '../../components/ui.tsx';
import { chipsKey } from './logic.ts';

export const BET_ROUNDS = 10;
export const MAX_BET = 3;
const betKey = (r: number) => `bets:${r}`;

type SubjectAnswer = { answer: number };
type Prediction = { guess: number; bet: number };

export function BetsGame() {
  const { room, me, partner, send } = useGame();
  const { t, tr } = useT();
  const r = room.game.round;
  const key = betKey(r);
  const subjectId = room.players[r % 2].id;
  const subject = room.players.find((p) => p.id === subjectId)!;
  const iAmSubject = subjectId === me.id;
  const deck = deckFor(BET_QUESTIONS, room.settings);
  const q = shuffled(deck, room.game.seed)[r % deck.length];
  const myChips = room.scores[chipsKey(me.id)] ?? 0;
  const [choice, setChoice] = useState<number | null>(null);
  const [bet, setBet] = useState(1);
  useEffect(() => {
    setChoice(null);
    setBet(1);
  }, [r]);

  const submitted = hasSubmitted(room, key, me.id);
  const values = revealedValues<SubjectAnswer | Prediction>(room, key);

  const scoreItems = [
    { label: `${me.name} 🪙`, value: myChips },
    { label: `${partner.name} 🪙`, value: room.scores[chipsKey(partner.id)] ?? 0 },
  ];

  if (room.game.phase === 'results') {
    const mine = room.scores[chipsKey(me.id)] ?? 0;
    const theirs = room.scores[chipsKey(partner.id)] ?? 0;
    return (
      <div className="stack">
        <Scores items={scoreItems} />
        <Card className="center final">
          <h2>{mine === theirs ? t('bets.tie') : t('bets.win', { name: mine > theirs ? me.name : partner.name })}</h2>
          <p>{t('bets.taxi')}</p>
        </Card>
      </div>
    );
  }

  const next = (skipped = false) => {
    const actions: Action[] = [];
    // 'hit' / 'miss' (not just "done") so the evening chemistry can count how well they guess each other.
    let outcome: 'skip' | 'hit' | 'miss' = 'skip';
    if (!skipped && values) {
      const ans = values[subjectId] as SubjectAnswer;
      const pred = values[subjectId === me.id ? partner.id : me.id] as Prediction;
      const predictorId = subjectId === me.id ? partner.id : me.id;
      const right = ans.answer === pred.guess;
      outcome = right ? 'hit' : 'miss';
      actions.push({ type: 'addScore', key: chipsKey(predictorId), delta: right ? pred.bet : -pred.bet });
    }
    const chipsAfter = (pid: PlayerId) => {
      let c = room.scores[chipsKey(pid)] ?? 0;
      for (const a of actions) if (a.type === 'addScore' && a.key === chipsKey(pid)) c += a.delta;
      return c;
    };
    const over = r + 1 >= BET_ROUNDS || room.players.some((p) => chipsAfter(p.id) <= 0);
    actions.push({ type: 'patchGame', data: { [`res:${r}`]: outcome } });
    actions.push(over ? { type: 'patchGame', phase: 'results' } : { type: 'patchGame', round: r + 1 });
    send(guarded(room, actions));
  };

  let body;
  if (values) {
    const ans = values[subjectId] as SubjectAnswer;
    const predictorId = room.players.find((p) => p.id !== subjectId)!.id;
    const pred = values[predictorId] as Prediction;
    const right = ans.answer === pred.guess;
    const loserId = right ? subjectId : predictorId;
    const loser = room.players.find((p) => p.id === loserId)!;
    const predictor = room.players.find((p) => p.id === predictorId)!;
    body = (
      <Card className={`center reveal-in${right ? ' match' : ''}`}>
        {right && <Burst key={r} />}
        <p>
          {t('bets.answered', { name: subject.name })} <b>{tr(q.options[ans.answer])}</b>
        </p>
        <p>
          {t('bets.bet', { name: predictor.name, n: pred.bet })} <b>{tr(q.options[pred.guess])}</b>
        </p>
        <p className={right ? 'ok big' : 'warn big'}>{t(right ? 'bets.right' : 'bets.wrong', { n: pred.bet })}</p>
        <p className="muted">{t('bets.forfeitFor', { name: loser.name })}</p>
        <p className="task">{tr(pick(deckFor(FORFEITS, room.settings), room.game.seed, r))}</p>
        <button className="btn" onClick={() => next()}>
          {t('c.next')}
        </button>
        <SkipButton label={t('bets.skipForfeit')} onClick={() => next()} />
      </Card>
    );
  } else if (submitted) {
    body = <WaitingForPartner />;
  } else if (iAmSubject) {
    body = (
      <Card>
        <p className="muted">{t('bets.honest', { name: partner.name })}</p>
        <div className="stack">
          {q.options.map((o, i) => (
            <button key={i} className={`btn option ${choice === i ? 'selected' : ''}`} onClick={() => setChoice(i)}>
              {tr(o)}
            </button>
          ))}
        </div>
        <button className="btn" disabled={choice === null} onClick={() => send({ type: 'submitSecret', key, value: { answer: choice } })}>
          {t('bets.answer')}
        </button>
      </Card>
    );
  } else {
    const maxBet = Math.max(1, Math.min(MAX_BET, myChips));
    body = (
      <Card>
        <p className="muted">{t('bets.guess', { name: subject.name })}</p>
        <div className="stack">
          {q.options.map((o, i) => (
            <button key={i} className={`btn option ${choice === i ? 'selected' : ''}`} onClick={() => setChoice(i)}>
              {tr(o)}
            </button>
          ))}
        </div>
        <div className="row bet">
          <span>{t('bets.stake')}</span>
          {Array.from({ length: maxBet }, (_, i) => i + 1).map((b) => (
            <button key={b} className={`chip ${bet === b ? 'selected' : ''}`} onClick={() => setBet(b)}>
              {b} 🪙
            </button>
          ))}
        </div>
        <button
          className="btn"
          disabled={choice === null}
          onClick={() => send({ type: 'submitSecret', key, value: { guess: choice, bet: Math.min(bet, maxBet) } })}
        >
          {t('bets.place')}
        </button>
      </Card>
    );
  }

  return (
    <div className="stack">
      <Scores items={[...scoreItems, { label: t('c.round'), value: `${r + 1}/${BET_ROUNDS}` }]} />
      <Card className="center stage">
        <p className="muted">{iAmSubject ? t('bets.aboutYou') : t('bets.about', { name: subject.name })}</p>
        <h2>{tr(q.q)}</h2>
      </Card>
      {body}
      {!values && <SkipButton label={t('bets.skipQ')} onClick={() => next(true)} />}
      <HandoffHint />
    </div>
  );
}
