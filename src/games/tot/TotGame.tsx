import type { Action } from '../../../shared/types.ts';
import { CHOICES } from '../../content/thisorthat.ts';
import { deckFor } from '../../content/stage.ts';
import { shuffled } from '../../lib/random.ts';
import { guarded, hasSubmitted, revealedValues, useGame } from '../engine.tsx';
import { TOT_ROUNDS, totKey } from './logic.ts';
import { useT } from '../../i18n/I18n.tsx';
import { Burst, Card, HandoffHint, Scores, SkipButton, WaitingForPartner } from '../../components/ui.tsx';

/** «Это или то»: both pick a side in secret; matching picks score for the team. */
export function TotGame() {
  const { room, me, partner, send } = useGame();
  const { t, tr } = useT();
  const r = room.game.round;
  const key = totKey(r);
  const team = room.scores.team ?? 0;

  if (room.game.phase === 'results') {
    const pct = Math.round((team / TOT_ROUNDS) * 100);
    return (
      <Card className="center reveal-in final">
        {pct >= 70 && <Burst />}
        <h2>{t('tot.final', { n: team, total: TOT_ROUNDS })}</h2>
        <p className="big">{pct}%</p>
        <p>{t(pct >= 70 ? 'tot.great' : pct >= 40 ? 'tot.ok' : 'tot.low')}</p>
      </Card>
    );
  }

  const deck = deckFor(CHOICES, room.settings);
  const choice = shuffled(deck, room.game.seed)[r % deck.length];
  const sides = [tr(choice.a), tr(choice.b)];
  const values = revealedValues<number>(room, key);
  const submitted = hasSubmitted(room, key, me.id);
  const match = values ? values[me.id] === values[partner.id] : false;

  const next = (skipped = false) => {
    const actions: Action[] = [];
    if (!skipped && match) actions.push({ type: 'addScore', key: 'team', delta: 1 });
    actions.push({ type: 'patchGame', data: { [`res:${r}`]: skipped ? 'skip' : match } });
    actions.push(r + 1 >= TOT_ROUNDS ? { type: 'patchGame', phase: 'results' } : { type: 'patchGame', round: r + 1 });
    send(guarded(room, actions));
  };

  return (
    <div className="stack">
      <Scores items={[{ label: t('c.round'), value: `${r + 1}/${TOT_ROUNDS}` }, { label: t('tot.matches'), value: team }]} />
      {!values && !submitted && (
        <div className="tot" key={r}>
          <p className="muted center">{t('tot.pick')}</p>
          <button className="tot-side" onClick={() => send({ type: 'submitSecret', key, value: 0 })}>
            {sides[0]}
          </button>
          <span className="tot-or" aria-hidden="true">
            {t('tot.or')}
          </span>
          <button className="tot-side alt" onClick={() => send({ type: 'submitSecret', key, value: 1 })}>
            {sides[1]}
          </button>
        </div>
      )}
      {!values && submitted && <WaitingForPartner />}
      {values && (
        <Card className={`center reveal-in${match ? ' match' : ''}`}>
          {match && <Burst key={r} />}
          <div className="pair">
            {[me, partner].map((p) => (
              <div key={p.id}>
                <span className="muted">{p.name}</span>
                <b>{sides[values[p.id]] ?? '—'}</b>
              </div>
            ))}
          </div>
          <p className={match ? 'ok big' : 'warn big'}>{match ? t('tot.match') : t('tot.differ')}</p>
          <button className="btn" onClick={() => next()}>
            {r + 1 >= TOT_ROUNDS ? t('c.results') : t('c.next')}
          </button>
        </Card>
      )}
      {!values && <SkipButton label={t('who.other')} onClick={() => next(true)} />}
      <HandoffHint />
    </div>
  );
}
