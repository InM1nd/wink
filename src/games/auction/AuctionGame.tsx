import { useEffect, useMemo, useState } from 'react';
import type { Action, PlayerId } from '../../../shared/types.ts';
import { SERVICES } from '../../content/auction.ts';
import { allowedItems } from '../../content/types.ts';
import { shuffled } from '../../lib/random.ts';
import { guarded, hasSubmitted, revealedValues, useGame } from '../engine.tsx';
import { useT } from '../../i18n/I18n.tsx';
import { Card, HandoffHint, Scores, SkipButton, WaitingForPartner } from '../../components/ui.tsx';

export const AUCTION_LOTS = 8;
export const START_BUDGET = 100;
export const budgetKey = (pid: PlayerId) => `budget:${pid}`;
const lotKey = (r: number) => `auction:${r}`;

type Won = { winner: PlayerId | 'tie' | 'none' | 'skip'; price: number; lot: string };
const serviceById = new Map(SERVICES.map((s) => [s.id, s]));

export function AuctionGame() {
  const { room, me, partner, send } = useGame();
  const { t, tr } = useT();
  const r = room.game.round;
  const deck = useMemo(() => shuffled(allowedItems(SERVICES, room.blockedTags), room.game.seed), [room.blockedTags, room.game.seed]);
  const lots = Math.min(AUCTION_LOTS, deck.length);
  const lot = deck[r];
  const key = lotKey(r);
  const myBudget = room.scores[budgetKey(me.id)] ?? 0;
  const [bid, setBid] = useState(0);
  useEffect(() => setBid(0), [r]);
  const values = revealedValues<{ bid: number }>(room, key);
  const submitted = hasSubmitted(room, key, me.id);
  const name = (pid: PlayerId) => room.players.find((p) => p.id === pid)?.name ?? '?';

  const scoreItems = [
    { label: `${me.name} 💰`, value: myBudget },
    { label: `${partner.name} 💰`, value: room.scores[budgetKey(partner.id)] ?? 0 },
  ];

  if (room.game.phase === 'results' || !lot) {
    const rows = Object.entries(room.game.data)
      .filter(([k]) => k.startsWith('won:'))
      .map(([k, v]) => ({ r: Number(k.slice(4)), won: v as Won }))
      .sort((a, b) => a.r - b.r);
    const forPid = (pid: PlayerId) => rows.filter((x) => x.won.winner === pid || x.won.winner === 'tie');
    return (
      <div className="stack">
        <Scores items={scoreItems} />
        {[me.id, partner.id].map((pid) => (
          <Card key={pid}>
            <h3>{t('auc.gets', { name: name(pid) })}</h3>
            {forPid(pid).length === 0 ? (
              <p className="muted">{t('auc.nothing')}</p>
            ) : (
              <ul className="list">
                {forPid(pid).map((x) => (
                  <li key={x.r}>
                    {tr(serviceById.get(x.won.lot)?.text ?? { ru: '', uk: '', en: '' })} <span className="muted">{t('auc.from', { name: name(pid === me.id ? partner.id : me.id), n: x.won.price })}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        ))}
        <p className="muted center">{t('auc.stop')}</p>
      </div>
    );
  }

  const next = (skipped = false) => {
    const actions: Action[] = [];
    let won: Won = { winner: 'skip', price: 0, lot: lot.id };
    if (!skipped && values) {
      const a = values[me.id]?.bid ?? 0;
      const b = values[partner.id]?.bid ?? 0;
      if (a === 0 && b === 0) won = { winner: 'none', price: 0, lot: lot.id };
      else if (a === b) {
        won = { winner: 'tie', price: a, lot: lot.id };
        actions.push({ type: 'addScore', key: budgetKey(me.id), delta: -a }, { type: 'addScore', key: budgetKey(partner.id), delta: -b });
      } else {
        const winner = a > b ? me.id : partner.id;
        won = { winner, price: Math.max(a, b), lot: lot.id };
        actions.push({ type: 'addScore', key: budgetKey(winner), delta: -won.price });
      }
    }
    actions.push({ type: 'patchGame', data: { [`won:${r}`]: won } });
    actions.push(r + 1 >= lots ? { type: 'patchGame', phase: 'results' } : { type: 'patchGame', round: r + 1 });
    send(guarded(room, actions));
  };

  let body;
  if (values) {
    const a = values[me.id]?.bid ?? 0;
    const b = values[partner.id]?.bid ?? 0;
    const text =
      a === 0 && b === 0
        ? t('auc.none')
        : a === b
          ? t('auc.tie', { n: a })
          : t('auc.wins', { name: a > b ? me.name : partner.name, n: Math.max(a, b) });
    body = (
      <Card className="center">
        <div className="pair">
          <div>
            <span className="muted">{me.name}</span>
            <b>{a} 💰</b>
          </div>
          <div>
            <span className="muted">{partner.name}</span>
            <b>{b} 💰</b>
          </div>
        </div>
        <p className="ok big">{text}</p>
        <button className="btn" onClick={() => next()}>
          {r + 1 >= lots ? t('c.results') : t('auc.nextLot')}
        </button>
      </Card>
    );
  } else if (submitted) {
    body = <WaitingForPartner />;
  } else {
    body = (
      <Card>
        <p className="muted">{t('auc.secret', { name: partner.name })}</p>
        <div className="bid">
          <input type="range" min={0} max={myBudget} value={bid} onChange={(e) => setBid(Number(e.target.value))} />
          <b>{bid} 💰</b>
        </div>
        <button className="btn" onClick={() => send({ type: 'submitSecret', key, value: { bid: Math.min(bid, myBudget) } })}>
          {t('auc.bid')}
        </button>
      </Card>
    );
  }

  return (
    <div className="stack">
      <Scores items={[...scoreItems, { label: t('auc.lot'), value: `${r + 1}/${lots}` }]} />
      <Card className="center">
        <p className="muted">{t('auc.lotN', { n: r + 1 })}</p>
        <h2>{tr(lot.text)}</h2>
      </Card>
      {body}
      {!values && <SkipButton label={t('auc.skip')} onClick={() => next(true)} />}
      <HandoffHint />
    </div>
  );
}
