import { useState } from 'react';
import { inviteIcs, inviteWhen, makeReply, replyLink, type Invite, type ReplyAnswer } from '../invite/invite.ts';
import { getName } from '../lib/storage.ts';
import { useT } from '../i18n/I18n.tsx';
import { shareOrCopy } from '../lib/share.ts';
import { Burst, buzz } from '../components/ui.tsx';

export function InviteCard({ inv }: { inv: Invite }) {
  const { t, when: fmtWhen } = useT();
  const when = inviteWhen(inv, fmtWhen);
  return (
    <article className="invite-card">
      <p className="date-kicker">{t('card.kicker')}</p>
      <div className="invite-emoji" aria-hidden="true">{inv.emoji}</div>
      <h1>{inv.plan}</h1>
      <p className="invite-to">{inv.to ? t('card.inviteYouTo', { name: inv.to }) : t('card.inviteYou')}</p>
      <dl className="invite-facts">
        {when && (<><dt>{t('card.when')}</dt><dd>{when}</dd></>)}
        {inv.place && (
          <>
            <dt>{t('card.where')}</dt>
            <dd>
              <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(inv.place)}`} target="_blank" rel="noreferrer">{inv.place}</a>
            </dd>
          </>
        )}
        {inv.dress && (<><dt>{t('card.dress')}</dt><dd>{inv.dress}</dd></>)}
      </dl>
      {inv.note && <p className="invite-note">«{inv.note}»</p>}
      <p className="invite-sign">— {inv.from}</p>
    </article>
  );
}

export function downloadIcs(ics: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
  a.download = 'wink-date.ics';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export function InviteView({ inv, onHome }: { inv: Invite; onHome: () => void }) {
  const { t } = useT();
  const [open, setOpen] = useState(false);
  const [answer, setAnswer] = useState<ReplyAnswer | null>(null);
  const [by, setBy] = useState(inv.to || getName());
  const [newDate, setNewDate] = useState('');
  const [newTime, setNewTime] = useState('');
  const [note, setNote] = useState('');
  const [sent, setSent] = useState(false);
  const [status, setStatus] = useState('');
  const [manual, setManual] = useState('');
  const ics = inviteIcs(inv, t('ics.summary', { emoji: inv.emoji, plan: inv.plan, name: inv.from }));
  const today = new Date().toISOString().slice(0, 10);

  const choose = (a: ReplyAnswer) => {
    setAnswer(a);
    buzz(a === 'yes' ? [20, 40, 20] : 20);
  };

  const send = async () => {
    if (!answer) return;
    const reply = makeReply(inv, by.trim(), answer, { newDate, newTime, note: note.trim() });
    const url = replyLink(location.origin, reply);
    const text = t(answer === 'yes' ? 'rsvp.textYes' : 'rsvp.textLater', { name: inv.from });
    const r = await shareOrCopy({ title: t('rsvp.title'), text, url });
    if (r === 'cancelled') return;
    setSent(true);
    setStatus(r === 'copied' ? t('rsvp.copied') : r === 'shared' ? t('rsvp.shared', { name: inv.from }) : '');
    setManual(r === 'failed' ? `${text} ${url}` : '');
  };

  return (
    <div className="screen stack invite-screen">
      {!open ? (
        <button className="envelope" onClick={() => (setOpen(true), buzz(25))} aria-label={t('env.open')}>
          <span className="envelope-flap" aria-hidden="true" />
          <span className="envelope-seal" aria-hidden="true">W</span>
          <span className="envelope-text">
            <span className="date-kicker">{t('env.kicker')}</span>
            <b>{inv.from}</b>
            <span className="muted">{t('env.sub')}</span>
          </span>
        </button>
      ) : (
        <div className="stack reveal-in">
          <InviteCard inv={inv} />
          {answer === 'yes' && <Burst />}
          {answer === null ? (
            <>
              <button className="btn" onClick={() => choose('yes')}>{t('rsvp.yes')}</button>
              <button className="btn ghost" onClick={() => choose('later')}>{t('rsvp.later')}</button>
            </>
          ) : (
            <div className="card stack fade-in">
              <h3 className="center">{answer === 'yes' ? t('rsvp.yay') : t('rsvp.propose')}</h3>
              {!inv.to && (
                <label className="field">
                  <span>{t('rsvp.yourName')}</span>
                  <input value={by} onChange={(e) => setBy(e.target.value)} placeholder={t('home.namePh')} maxLength={24} />
                </label>
              )}
              {answer === 'later' && (
                <div className="pair">
                  <input type="date" value={newDate} min={today} onChange={(e) => setNewDate(e.target.value)} aria-label={t('rsvp.newDate')} />
                  <input type="time" value={newTime} onChange={(e) => setNewTime(e.target.value)} aria-label={t('rsvp.newTime')} />
                </div>
              )}
              <textarea
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={140}
                placeholder={answer === 'yes' ? t('rsvp.notePhYes') : t('rsvp.notePhLater')}
              />
              <button className="btn" disabled={!by.trim()} onClick={send}>
                {sent ? t('rsvp.again') : t('rsvp.send')}
              </button>
              {!sent && (
                <button className="link center" onClick={() => setAnswer(null)}>
                  {t('rsvp.undo')}
                </button>
              )}
              {status && <p className="ok center" role="status">{status}</p>}
              {manual && <ManualCopy text={manual} />}
            </div>
          )}
          {answer === 'yes' && ics && <button className="btn ghost" onClick={() => downloadIcs(ics)}>{t('c.calendar')}</button>}
        </div>
      )}
      <button className="link center" onClick={onHome}>{t('c.openWink')}</button>
    </div>
  );
}

/** Fallback when neither share sheet nor clipboard is available. */
export function ManualCopy({ text }: { text: string }) {
  const { t } = useT();
  return (
    <label className="field">
      <span>{t('c.copyManual')}</span>
      <textarea readOnly rows={3} value={text} onFocus={(e) => e.currentTarget.select()} />
    </label>
  );
}
