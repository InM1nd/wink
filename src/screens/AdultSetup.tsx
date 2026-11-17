import { useState } from 'react';
import { ADULT_TAGS } from '../content/types.ts';
import { useGame } from '../games/engine.tsx';
import { Card, HandoffHint } from '../components/ui.tsx';
import { adultReady } from './GameMenu.tsx';
import { useT } from '../i18n/I18n.tsx';

/** Age confirmation + personal boundaries. Boundaries are private: the partner only sees "ready". */
export function AdultSetup({ onDone, onCancel }: { onDone: () => void; onCancel: () => void }) {
  const { room, me, partner, send } = useGame();
  const { t, tr } = useT();
  const [age, setAge] = useState(me.ageOk);
  const [blocked, setBlocked] = useState<string[]>(room.myBlocked);
  const toggle = (id: string) => setBlocked((b) => (b.includes(id) ? b.filter((x) => x !== id) : [...b, id]));
  const meReady = me.ageOk && me.boundariesSet;
  const bothReady = adultReady(room.players);

  return (
    <div className="stack">
      <Card>
        <h3>{t('adult.title')}</h3>
        <label className="toggle">
          <input type="checkbox" checked={age} onChange={(e) => setAge(e.target.checked)} />
          {t('adult.age')}
        </label>
      </Card>
      <Card>
        <h3>{t('adult.bounds')}</h3>
        <p className="muted">{t('adult.boundsHint')}</p>
        {ADULT_TAGS.map((tag) => (
          <label key={tag.id} className="toggle">
            <input type="checkbox" checked={!blocked.includes(tag.id)} onChange={() => toggle(tag.id)} />
            <span>
              {tr(tag.label)} <span className="muted">— {tr(tag.hint)}</span>
            </span>
          </label>
        ))}
        <p className="muted">{t('adult.stop')}</p>
      </Card>
      <button className="btn" disabled={!age} onClick={() => send({ type: 'setProfile', ageOk: age, blocked })}>
        {meReady ? t('adult.update') : t('adult.save')}
      </button>
      <Card className="center">
        <p>
          {me.name}: {meReady ? t('adult.ready') : '⏳'} · {partner.name}: {partner.ageOk && partner.boundariesSet ? t('adult.ready') : '⏳'}
        </p>
        {bothReady ? (
          <button className="btn" onClick={onDone}>
            {t('c.continue')}
          </button>
        ) : (
          meReady && <HandoffHint />
        )}
      </Card>
      <button className="btn ghost small" onClick={onCancel}>
        {t('c.back')}
      </button>
    </div>
  );
}
