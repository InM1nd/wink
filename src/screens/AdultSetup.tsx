import { useState } from 'react';
import { ADULT_TAGS } from '../content/types.ts';
import { useGame } from '../games/engine.tsx';
import { Card, HandoffHint } from '../components/ui.tsx';
import { adultReady } from './GameMenu.tsx';

/** Age confirmation + personal boundaries. Boundaries are private: the partner only sees "ready". */
export function AdultSetup({ onDone, onCancel }: { onDone: () => void; onCancel: () => void }) {
  const { room, me, partner, send } = useGame();
  const [age, setAge] = useState(me.ageOk);
  const [blocked, setBlocked] = useState<string[]>(room.myBlocked);
  const toggle = (id: string) => setBlocked((b) => (b.includes(id) ? b.filter((x) => x !== id) : [...b, id]));
  const meReady = me.ageOk && me.boundariesSet;
  const bothReady = adultReady(room.players);

  return (
    <div className="stack">
      <Card>
        <h3>Игры 18+</h3>
        <label className="toggle">
          <input type="checkbox" checked={age} onChange={(e) => setAge(e.target.checked)} />
          Мне есть 18 лет
        </label>
      </Card>
      <Card>
        <h3>Мои границы</h3>
        <p className="muted">Сними галочку с того, что не хочешь видеть. Партнёр не узнает, что именно ты выключил(а).</p>
        {ADULT_TAGS.map((t) => (
          <label key={t.id} className="toggle">
            <input type="checkbox" checked={!blocked.includes(t.id)} onChange={() => toggle(t.id)} />
            <span>
              {t.label} <span className="muted">— {t.hint}</span>
            </span>
          </label>
        ))}
        <p className="muted">В любой игре есть «Пропустить» без штрафа, а слово «стоп» всегда главнее правил.</p>
      </Card>
      <button className="btn" disabled={!age} onClick={() => send({ type: 'setProfile', ageOk: age, blocked })}>
        {meReady ? 'Обновить' : 'Сохранить'}
      </button>
      <Card className="center">
        <p>
          {me.name}: {meReady ? '✅ готов(а)' : '⏳'} · {partner.name}: {partner.ageOk && partner.boundariesSet ? '✅ готов(а)' : '⏳'}
        </p>
        {bothReady ? (
          <button className="btn" onClick={onDone}>
            Продолжить
          </button>
        ) : (
          meReady && <HandoffHint />
        )}
      </Card>
      <button className="btn ghost small" onClick={onCancel}>
        Назад
      </button>
    </div>
  );
}
