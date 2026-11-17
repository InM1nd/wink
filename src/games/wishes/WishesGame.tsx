import { useEffect, useMemo, useState } from 'react';
import { WISHES } from '../../content/wishes.ts';
import { allowedItems } from '../../content/types.ts';
import { loadJson, saveJson } from '../../lib/storage.ts';
import { shuffled, randomSeed } from '../../lib/random.ts';
import { hasSubmitted, useGame } from '../engine.tsx';
import { Card, HandoffHint, WaitingForPartner, Burst } from '../../components/ui.tsx';

export const WISHES_KEY = 'wishes';
type Answer = 'yes' | 'maybe' | 'no' | 'skip';

export function WishesGame() {
  const { room, me, send } = useGame();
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
        <h3>Как показывать совпадения?</h3>
        <label className="toggle">
          <input type="checkbox" checked={soft} onChange={(e) => send({ type: 'patchGame', data: { soft: e.target.checked } })} />
          Показывать также «да + может»
        </label>
        <p className="muted">
          Каждый отмечает пункты втайне. Партнёр увидит только то, чего хотите вы оба — ваши «нет» и «может» не увидит никто.
        </p>
        <p className="muted">Пунктов в колоде с учётом ваших границ: {items.length}</p>
        <button className="btn" onClick={() => send({ type: 'patchGame', phase: 'answer' })}>
          Начать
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
        <Card className="center reveal-in">
          {matched.length > 0 && <Burst />}
          <h2>Совпадений: {matched.length}</h2>
          {matched.length === 0 && <p className="muted">В этот раз без совпадений — попробуйте с «да + может» 🙂</p>}
        </Card>
        {yes.length > 0 && (
          <Card>
            <h3>🔥 Вы оба хотите</h3>
            <ul className="list">{yes.map((i) => <li key={i.id}>{i.text}</li>)}</ul>
          </Card>
        )}
        {maybe.length > 0 && (
          <Card>
            <h3>✨ Оба не против попробовать</h3>
            <ul className="list">{maybe.map((i) => <li key={i.id}>{i.text}</li>)}</ul>
          </Card>
        )}
        <button className="btn ghost" onClick={() => send({ type: 'selectGame', gameId: 'wishes', phase: 'setup', seed: randomSeed() })}>
          Пройти заново
        </button>
      </div>
    );
  }

  if (submitted)
    return (
      <div className="stack">
        <WaitingForPartner text="Ответы отправлены. Совпадения откроются, когда ответит партнёр." />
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
        {Math.min(idx + 1, items.length)} / {items.length} · партнёр не видит твои ответы
      </p>
      {!done ? (
        <Card className="center">
          <h2 className="wish">{item.text}</h2>
          <div className="answers">
            <button className="btn yes" onClick={() => set('yes')}>Да</button>
            <button className="btn maybe" onClick={() => set('maybe')}>Может</button>
            <button className="btn no" onClick={() => set('no')}>Нет</button>
          </div>
          <button className="btn ghost small" onClick={() => set('skip')}>Пропустить</button>
          {idx > 0 && (
            <button className="btn ghost small" onClick={() => setIdx((i) => i - 1)}>
              ← Назад
            </button>
          )}
        </Card>
      ) : (
        <Card className="center">
          <p>Готово! Отправить ответы?</p>
          <button className="btn" onClick={submit}>Отправить</button>
          <button className="btn ghost small" onClick={() => setIdx(0)}>Пересмотреть</button>
        </Card>
      )}
      <HandoffHint />
    </div>
  );
}
