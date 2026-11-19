import { useEffect, useMemo, useState } from 'react';
import { WISHES } from '../../content/wishes.ts';
import { allowedItems } from '../../content/types.ts';
import { loadJson, saveJson } from '../../lib/storage.ts';
import { shuffled, randomSeed } from '../../lib/random.ts';
import { hasSubmitted, useGame } from '../engine.tsx';
import { useT } from '../../i18n/I18n.tsx';
import { Card, HandoffHint, WaitingForPartner, Burst } from '../../components/ui.tsx';
import { WISHES_KEY } from './logic.ts';
type Answer = 'yes' | 'maybe' | 'no' | 'skip';

export function WishesGame() {
  const { room, me, send } = useGame();
  const { t, tr } = useT();
  const soft = room.game.data.soft === true;
  const items = useMemo(() => shuffled(allowedItems(WISHES, room.blockedTags), room.game.seed), [room.blockedTags, room.game.seed]);
  const storeKey = `cg:wishes:${room.code}:${me.id}:${room.game.seed}`;
  const [answers, setAnswers] = useState<Record<string, Answer>>(() => loadJson(storeKey, {}));
  const [idx, setIdx] = useState(0);
  useEffect(() => {
    setAnswers(loadJson(storeKey, {}));
    setIdx(0);
  }, [storeKey]);
  useEffect(() => saveJson(storeKey, answers), [storeKey, answers]);

  const result = room.revealed[WISHES_KEY];
  const submitted = hasSubmitted(room, WISHES_KEY, me.id) || !!result;

  if (room.game.phase === 'setup') {
    return (
      <Card>
        <h3>{t('wishes.how')}</h3>
        <label className="toggle">
          <input type="checkbox" checked={soft} onChange={(e) => send({ type: 'patchGame', data: { soft: e.target.checked } })} />
          {t('wishes.soft')}
        </label>
        <p className="muted">{t('wishes.explain')}</p>
        <p className="muted">{t('wishes.count', { n: items.length })}</p>
        <button className="btn" onClick={() => send({ type: 'patchGame', phase: 'answer' })}>
          {t('c.start')}
        </button>
      </Card>
    );
  }

  if (result && result.kind === 'match') {
    const matched = items.filter((i) => result.matches[i.id]);
    const yes = matched.filter((i) => result.matches[i.id] === 'yes');
    const maybe = matched.filter((i) => result.matches[i.id] === 'maybe');
    return (
      <div className="stack">
        <Card className="center reveal-in final">
          {matched.length > 0 && <Burst />}
          <h2>{t('wishes.matches', { n: matched.length })}</h2>
          {matched.length === 0 && <p className="muted">{t('wishes.none')}</p>}
        </Card>
        {yes.length > 0 && (
          <Card>
            <h3>{t('wishes.both')}</h3>
            <ul className="list">{yes.map((i) => <li key={i.id}>{tr(i.text)}</li>)}</ul>
          </Card>
        )}
        {maybe.length > 0 && (
          <Card>
            <h3>{t('wishes.maybe')}</h3>
            <ul className="list">{maybe.map((i) => <li key={i.id}>{tr(i.text)}</li>)}</ul>
          </Card>
        )}
        <button className="btn ghost" onClick={() => send({ type: 'selectGame', gameId: 'wishes', phase: 'setup', seed: randomSeed() })}>
          {t('wishes.again')}
        </button>
      </div>
    );
  }

  if (submitted)
    return (
      <div className="stack">
        <WaitingForPartner text={t('wishes.sent')} />
        <HandoffHint />
      </div>
    );

  const done = idx >= items.length;
  const item = items[idx];
  const set = (a: Answer) => {
    setAnswers((prev) => ({ ...prev, [item.id]: a }));
    setIdx((i) => i + 1);
  };
  const submit = () => {
    const value: Record<string, Answer> = {};
    for (const i of items) value[i.id] = answers[i.id] ?? 'skip';
    send({ type: 'submitSecret', key: WISHES_KEY, value, match: soft ? 'soft' : 'strict' });
  };

  return (
    <div className="stack">
      <p className="muted center">
        {t('wishes.progress', { i: Math.min(idx + 1, items.length), n: items.length })}
      </p>
      {!done ? (
        <Card className="center stage">
          <h2 className="wish">{tr(item.text)}</h2>
          <div className="answers">
            <button className="btn yes" onClick={() => set('yes')}>{t('wishes.yes')}</button>
            <button className="btn maybe" onClick={() => set('maybe')}>{t('wishes.maybeBtn')}</button>
            <button className="btn no" onClick={() => set('no')}>{t('wishes.no')}</button>
          </div>
          <button className="btn ghost small" onClick={() => set('skip')}>{t('c.skip')}</button>
          {idx > 0 && (
            <button className="btn ghost small" onClick={() => setIdx((i) => i - 1)}>
              {t('wishes.prev')}
            </button>
          )}
        </Card>
      ) : (
        <Card className="center stage">
          <p>{t('wishes.doneQ')}</p>
          <button className="btn" onClick={submit}>{t('c.send')}</button>
          <button className="btn ghost small" onClick={() => setIdx(0)}>{t('wishes.review')}</button>
        </Card>
      )}
      <HandoffHint />
    </div>
  );
}
