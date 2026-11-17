import { useState } from 'react';
import { inviteIcs, inviteWhen, type Invite } from '../invite/invite.ts';
import { shareOrCopy } from '../lib/share.ts';
import { Burst, buzz } from '../components/ui.tsx';

export function InviteCard({ inv }: { inv: Invite }) {
  const when = inviteWhen(inv);
  return (
    <article className="invite-card">
      <p className="date-kicker">Приглашение на свидание</p>
      <div className="invite-emoji" aria-hidden="true">{inv.emoji}</div>
      <h1>{inv.plan}</h1>
      <p className="invite-to">{inv.to ? `${inv.to}, ` : ''}приглашаю тебя</p>
      <dl className="invite-facts">
        {when && (<><dt>Когда</dt><dd>{when}</dd></>)}
        {inv.place && (
          <>
            <dt>Где</dt>
            <dd>
              <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(inv.place)}`} target="_blank" rel="noreferrer">{inv.place}</a>
            </dd>
          </>
        )}
        {inv.dress && (<><dt>Дресс-код</dt><dd>{inv.dress}</dd></>)}
      </dl>
      {inv.note && <p className="invite-note">«{inv.note}»</p>}
      <p className="invite-sign">— {inv.from}</p>
    </article>
  );
}

type Answer = 'yes' | 'later' | null;

export function InviteView({ inv, onHome }: { inv: Invite; onHome: () => void }) {
  const [open, setOpen] = useState(false);
  const [answer, setAnswer] = useState<Answer>(null);
  const [status, setStatus] = useState('');
  const [manual, setManual] = useState('');
  const ics = inviteIcs(inv);

  const reply = async (a: Exclude<Answer, null>) => {
    setAnswer(a);
    const text = a === 'yes'
      ? `${inv.from}, я согласен(на)! 💖 ${inv.emoji} ${inv.plan}${inviteWhen(inv) ? ' — ' + inviteWhen(inv) : ''}. Уже жду!`
      : `${inv.from}, спасибо за приглашение 💌 Очень хочу, но давай в другой день?`;
    const r = await shareOrCopy({ text });
    setStatus(r === 'copied' ? 'Ответ скопирован — отправь его в чат' : '');
    setManual(r === 'failed' ? text : '');
  };

  const addToCalendar = () => {
    if (!ics) return;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
    a.download = 'wink-date.ics';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  return (
    <div className="screen stack invite-screen">
      {!open ? (
        <button className="envelope" onClick={() => (setOpen(true), buzz(25))} aria-label="Открыть конверт">
          <span className="envelope-flap" aria-hidden="true" />
          <span className="envelope-seal" aria-hidden="true">W</span>
          <span className="envelope-text">
            <span className="date-kicker">Тебе письмо</span>
            <b>{inv.from}</b>
            <span className="muted">приглашает тебя · нажми, чтобы открыть</span>
          </span>
        </button>
      ) : (
        <div className="stack reveal-in">
          <InviteCard inv={inv} />
          {answer === 'yes' && <Burst />}
          {answer === null && (
            <>
              <button className="btn" onClick={() => reply('yes')}>Да, я в деле! 💖</button>
              <button className="btn ghost" onClick={() => reply('later')}>Давай в другой день</button>
            </>
          )}
          {answer === 'yes' && <p className="ok center big">Ура! Свидание назначено</p>}
          {answer === 'later' && <p className="muted center">Ответ готов — {inv.from} предложит другой день 🙂</p>}
          {answer !== null && (
            <button className="btn ghost small" onClick={() => reply(answer)}>Отправить ответ ещё раз</button>
          )}
          {answer === 'yes' && ics && <button className="btn ghost" onClick={addToCalendar}>📅 Добавить в календарь</button>}
          {status && <p className="ok center" role="status">{status}</p>}
          {manual && <ManualCopy text={manual} />}
        </div>
      )}
      <button className="link center" onClick={onHome}>Открыть Wink — игры для двоих →</button>
    </div>
  );
}

/** Fallback when neither share sheet nor clipboard is available. */
export function ManualCopy({ text }: { text: string }) {
  return (
    <label className="field">
      <span>Скопируй и отправь в чат</span>
      <textarea readOnly rows={3} value={text} onFocus={(e) => e.currentTarget.select()} />
    </label>
  );
}
