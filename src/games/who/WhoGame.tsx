import type { Action, PlayerId } from '../../../shared/types.ts';
import { WHO_STATEMENTS } from '../../content/who.ts';
import { shuffled } from '../../lib/random.ts';
import { guarded, hasSubmitted, revealedValues, useGame } from '../engine.tsx';
import { WHO_ROUNDS, whoKey, whoTally } from './logic.ts';
import { Burst, Card, HandoffHint, Scores, SkipButton, WaitingForPartner } from '../../components/ui.tsx';

export function WhoGame() {
  const { room, me, partner, send } = useGame();
  const r = room.game.round;
  const key = whoKey(r);
  const team = room.scores.team ?? 0;

  if (room.game.phase === 'results') {
    const tally = whoTally(room);
    const [top] = [...room.players].sort((a, b) => tally[b.id] - tally[a.id]);
    const even = tally[me.id] === tally[partner.id];
    return (
      <Card className="center reveal-in">
        {team >= 7 && <Burst />}
        <h2>
          Согласны в {team} из {WHO_ROUNDS}
        </h2>
        <p>{team >= 7 ? 'Вы видите друг друга насквозь 💞' : team >= 4 ? 'Неплохо знаете друг друга ✨' : 'Есть что обсудить за десертом 😄'}</p>
        <Scores items={room.players.map((p) => ({ label: p.name, value: tally[p.id] }))} />
        <p className="muted">{even ? 'Голоса поделились поровну — идеальный баланс.' : `Чаще всего выбирали: ${top.name}`}</p>
      </Card>
    );
  }

  const statement = shuffled(WHO_STATEMENTS, room.game.seed)[r % WHO_STATEMENTS.length];
  const values = revealedValues<PlayerId>(room, key);
  const submitted = hasSubmitted(room, key, me.id);
  const agreed = values ? values[me.id] === values[partner.id] : false;
  const nameOf = (pid: PlayerId) => room.players.find((p) => p.id === pid)?.name ?? '?';
  const said = (viewer: PlayerId) => (values?.[viewer] === viewer ? 'я' : nameOf(values?.[viewer] ?? ''));

  const next = (skipped = false) => {
    const actions: Action[] = [];
    if (!skipped && agreed) actions.push({ type: 'addScore', key: 'team', delta: 1 });
    actions.push({ type: 'patchGame', data: { [`res:${r}`]: skipped ? 'skip' : agreed } });
    actions.push(r + 1 >= WHO_ROUNDS ? { type: 'patchGame', phase: 'results' } : { type: 'patchGame', round: r + 1 });
    send(guarded(room, actions));
  };

  return (
    <div className="stack">
      <Scores items={[{ label: 'Раунд', value: `${r + 1}/${WHO_ROUNDS}` }, { label: 'Согласны', value: team }]} />
      <Card className="center">
        <p className="muted">Ткни втайне</p>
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
              {p.id === me.id ? 'Я' : p.name}
            </button>
          ))}
        </div>
      )}
      {!values && submitted && <WaitingForPartner />}

      {values && (
        <Card className="center reveal-in">
          {agreed && <Burst key={r} />}
          <div className="pair">
            <div>
              <span className="muted">{me.name} думает</span>
              <b>{said(me.id)}</b>
            </div>
            <div>
              <span className="muted">{partner.name} думает</span>
              <b>{said(partner.id)}</b>
            </div>
          </div>
          <p className={agreed ? 'ok big' : 'warn big'}>{agreed ? `Единогласно: ${nameOf(values[me.id])}! +1` : 'Мнения разошлись — защищайтесь!'}</p>
          <button className="btn" onClick={() => next()}>
            {r + 1 >= WHO_ROUNDS ? 'Итоги' : 'Дальше'}
          </button>
        </Card>
      )}
      {!values && <SkipButton label="Другой вопрос" onClick={() => next(true)} />}
      <HandoffHint />
    </div>
  );
}
