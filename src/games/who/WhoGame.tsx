import type { Action, PlayerId } from '../../../shared/types.ts';
import { WHO_STATEMENTS } from '../../content/who.ts';
import { deckFor } from '../../content/stage.ts';
import { shuffled } from '../../lib/random.ts';
import { guarded, hasSubmitted, revealedValues, useGame } from '../engine.tsx';
import { WHO_ROUNDS, whoKey, whoTally } from './logic.ts';
import { useT } from '../../i18n/I18n.tsx';
import { Burst, Card, HandoffHint, Scores, SkipButton, WaitingForPartner } from '../../components/ui.tsx';

export function WhoGame() {
  const { room, me, partner, send } = useGame();
  const { t, tr } = useT();
  const r = room.game.round;
  const key = whoKey(r);
  const team = room.scores.team ?? 0;

  if (room.game.phase === 'results') {
    const tally = whoTally(room);
    const [top] = [...room.players].sort((a, b) => tally[b.id] - tally[a.id]);
    const even = tally[me.id] === tally[partner.id];
    return (
      <Card className="center reveal-in final">
        {team >= 7 && <Burst />}
        <h2>{t('who.agree', { n: team, total: WHO_ROUNDS })}</h2>
        <p>{t(team >= 7 ? 'who.great' : team >= 4 ? 'who.ok' : 'who.low')}</p>
        <Scores items={room.players.map((p) => ({ label: p.name, value: tally[p.id] }))} />
        <p className="muted">{even ? t('who.even') : t('who.top', { name: top.name })}</p>
      </Card>
    );
  }

  const deck = deckFor(WHO_STATEMENTS, room.settings);
  const statement = tr(shuffled(deck, room.game.seed)[r % deck.length]);
  const values = revealedValues<PlayerId>(room, key);
  const submitted = hasSubmitted(room, key, me.id);
  const agreed = values ? values[me.id] === values[partner.id] : false;
  const nameOf = (pid: PlayerId) => room.players.find((p) => p.id === pid)?.name ?? '?';
  const said = (viewer: PlayerId) => (values?.[viewer] === viewer ? t('who.self') : nameOf(values?.[viewer] ?? ''));

  const next = (skipped = false) => {
    const actions: Action[] = [];
    if (!skipped && agreed) actions.push({ type: 'addScore', key: 'team', delta: 1 });
    actions.push({ type: 'patchGame', data: { [`res:${r}`]: skipped ? 'skip' : agreed } });
    actions.push(r + 1 >= WHO_ROUNDS ? { type: 'patchGame', phase: 'results' } : { type: 'patchGame', round: r + 1 });
    send(guarded(room, actions));
  };

  return (
    <div className="stack">
      <Scores items={[{ label: t('c.round'), value: `${r + 1}/${WHO_ROUNDS}` }, { label: t('who.agreed'), value: team }]} />
      <Card className="center stage">
        <p className="muted">{t('who.tap')}</p>
        <h2 className="who-statement" key={r}>
          {statement}
        </h2>
      </Card>

      {!values && !submitted && (
        <div className="pair">
          {[me, partner].map((p) => (
            <button key={p.id} className="btn option who-btn" onClick={() => send({ type: 'submitSecret', key, value: p.id })}>
              <span className="who-avatar" aria-hidden="true">
                {p.name.slice(0, 1).toUpperCase()}
              </span>
              {p.id === me.id ? t('c.me') : p.name}
            </button>
          ))}
        </div>
      )}
      {!values && submitted && <WaitingForPartner />}

      {values && (
        <Card className={`center reveal-in${agreed ? ' match' : ''}`}>
          {agreed && <Burst key={r} />}
          <div className="pair">
            <div>
              <span className="muted">{t('who.thinks', { name: me.name })}</span>
              <b>{said(me.id)}</b>
            </div>
            <div>
              <span className="muted">{t('who.thinks', { name: partner.name })}</span>
              <b>{said(partner.id)}</b>
            </div>
          </div>
          <p className={agreed ? 'ok big' : 'warn big'}>{agreed ? t('who.unanimous', { name: nameOf(values[me.id]) }) : t('who.split')}</p>
          <button className="btn" onClick={() => next()}>
            {r + 1 >= WHO_ROUNDS ? t('c.results') : t('c.next')}
          </button>
        </Card>
      )}
      {!values && <SkipButton label={t('who.other')} onClick={() => next(true)} />}
      <HandoffHint />
    </div>
  );
}
