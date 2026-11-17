import { useEffect, useState } from 'react';
import { emptyInvite, inviteIcs, whenText, type Invite, type InviteReply } from '../invite/invite.ts';
import { rememberReply } from '../invite/sent.ts';
import { Burst } from '../components/ui.tsx';
import { downloadIcs } from './InviteView.tsx';
import { useT } from '../i18n/I18n.tsx';

/** Sender opens the reply link: renders from the link alone (works in any browser / in-app webview). */
export function ReplyView({ reply, onHome, onReinvite }: { reply: InviteReply; onHome: () => void; onReinvite: (draft: Partial<Invite>) => void }) {
  const { t, when: fmtWhen } = useT();
  const [known, setKnown] = useState(false);
  useEffect(() => setKnown(rememberReply(reply)), [reply]);
  const yes = reply.answer === 'yes';
  const when = whenText(reply.date, reply.time, fmtWhen);
  const proposed = whenText(reply.newDate, reply.newTime, fmtWhen);
  const ics = yes ? inviteIcs({ ...emptyInvite(reply.by), plan: reply.plan, emoji: reply.emoji, place: reply.place, date: reply.date, time: reply.time }, t('ics.summary', { emoji: reply.emoji, plan: reply.plan, name: reply.by })) : null;

  return (
    <div className="screen stack invite-screen">
      {yes && <Burst count={34} />}
      <article className="invite-card reveal-in">
        <p className="date-kicker">{t('reply.kicker')}</p>
        <div className="invite-emoji" aria-hidden="true">{yes ? '💖' : '🗓️'}</div>
        <h1>{t(yes ? 'reply.yes' : 'reply.later', { name: reply.by })}</h1>
        <p className="invite-to">
          {reply.emoji} {reply.plan}
          {when && ` · ${when}`}
        </p>
        {!yes && proposed && (
          <dl className="invite-facts">
            <dt>{t('reply.proposes')}</dt>
            <dd>{proposed}</dd>
          </dl>
        )}
        {reply.note && <p className="invite-note">«{reply.note}»</p>}
        <p className="invite-sign">— {reply.by}</p>
      </article>
      {yes && ics && (
        <button className="btn" onClick={() => downloadIcs(ics)}>
          {t('c.calendar')}
        </button>
      )}
      {!yes && (
        <button
          className="btn"
          onClick={() => onReinvite({ to: reply.by, from: reply.to, plan: reply.plan, emoji: reply.emoji, place: reply.place, date: reply.newDate, time: reply.newTime })}
        >
          {proposed ? t('reply.reinviteDay') : t('reply.reinvite')}
        </button>
      )}
      {known && <p className="muted center small-text">{t('reply.marked')}</p>}
      <button className="link center" onClick={onHome}>
        {t('c.openWink')}
      </button>
    </div>
  );
}
