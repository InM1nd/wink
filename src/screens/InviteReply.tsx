import { useEffect, useState } from 'react';
import { emptyInvite, inviteIcs, whenText, type Invite, type InviteReply } from '../invite/invite.ts';
import { rememberReply } from '../invite/sent.ts';
import { Burst } from '../components/ui.tsx';
import { InviteArt } from '../art/InviteArt.tsx';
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
      <article className="invite-card card-rise">
        <div className="invite-stamp" aria-hidden="true">
          {yes ? '💖' : '🗓️'}
        </div>
        <p className="invite-kicker">{t('reply.kicker')}</p>
        <h1>{t(yes ? 'reply.yes' : 'reply.later', { name: reply.by })}</h1>
        <InviteArt scene={yes ? 'cheers' : 'letter'} />
        <ul className="invite-rows">
          <li>
            <span className="invite-icon" aria-hidden="true">
              {reply.emoji || '💌'}
            </span>
            <span>
              <small>{reply.plan}</small>
              <b>{when || '—'}</b>
            </span>
          </li>
          {!yes && proposed && (
            <li>
              <span className="invite-icon" aria-hidden="true">
                ✨
              </span>
              <span>
                <small>{t('reply.proposes')}</small>
                <b>{proposed}</b>
              </span>
            </li>
          )}
        </ul>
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
