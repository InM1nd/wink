import { useEffect, useRef, useState, type ReactNode } from 'react';
import { inviteIcs, inviteTheme, inviteWhen, makeReply, replyLink, type Invite, type InviteReply, type ReplyAnswer } from '../invite/invite.ts';
import { fetchInvite, saveReply } from '../invite/store.ts';
import { getInviteStore } from '../net/config.ts';
import { getName } from '../lib/storage.ts';
import { useT } from '../i18n/I18n.tsx';
import { shareOrCopy } from '../lib/share.ts';
import { Burst, buzz } from '../components/ui.tsx';
import { InviteArt, PostStamp, WaxSeal, sceneFor } from '../art/InviteArt.tsx';

/** The invitation itself (empty fields show placeholders, for the builder preview). */
export function InviteCard({ inv }: { inv: Invite }) {
  const { t, when: fmtWhen } = useT();
  const when = inviteWhen(inv, fmtWhen);
  const rows: { icon: string; label: string; value: ReactNode }[] = [];
  if (when) rows.push({ icon: '🗓', label: t('card.when'), value: when });
  if (inv.place)
    rows.push({
      icon: '📍',
      label: t('card.where'),
      value: (
        <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(inv.place)}`} target="_blank" rel="noreferrer">
          {inv.place}
        </a>
      ),
    });
  if (inv.dress) rows.push({ icon: '👗', label: t('card.dress'), value: inv.dress });

  return (
    <article className={`invite-card theme-${inviteTheme(inv)}`}>
      <div className="invite-stamp" aria-hidden="true">
        {inv.emoji || '💌'}
      </div>
      <p className="invite-kicker">{t('card.kicker')}</p>
      <p className="invite-to">{inv.to ? t('card.inviteYouTo', { name: inv.to }) : t('card.inviteYou')}</p>
      <h1 className={inv.plan ? '' : 'placeholder'}>{inv.plan || '…'}</h1>
      <InviteArt scene={sceneFor(inv.emoji)} />
      {rows.length > 0 && (
        <ul className="invite-rows">
          {rows.map((r) => (
            <li key={r.label}>
              <span className="invite-icon" aria-hidden="true">
                {r.icon}
              </span>
              <span>
                <small>{r.label}</small>
                <b>{r.value}</b>
              </span>
            </li>
          ))}
        </ul>
      )}
      {inv.note && <p className="invite-note">«{inv.note}»</p>}
      <p className="invite-sign">— {inv.from || '…'}</p>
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

/** `/i/<CODE>`: loads a short-link invite, with loading / not found / offline states. */
export function InviteByCode({ code, onHome }: { code: string; onHome: () => void }) {
  const { t } = useT();
  const [state, setState] = useState<{ invite: Invite; reply: InviteReply | null } | 'loading' | 'missing' | 'offline'>('loading');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let alive = true;
    setState('loading');
    void getInviteStore()
      .then((store) => fetchInvite(store, code))
      .then((r) => {
        if (alive) setState(r);
      });
    return () => {
      alive = false;
    };
  }, [code, attempt]);

  if (typeof state === 'object') return <InviteView inv={state.invite} code={code} previous={state.reply} onHome={onHome} />;
  return (
    <div className="screen stack invite-screen center">
      {state === 'loading' ? (
        <div className="envelope loading" aria-busy="true">
          <span className="envelope-flap" aria-hidden="true" />
          <PostStamp />
          <span className="envelope-seal" aria-hidden="true">
            <WaxSeal />
          </span>
          <span className="envelope-text">
            <span className="muted">{t('env.loading')}</span>
          </span>
        </div>
      ) : (
        <div className="card center stack">
          <p>{t(state === 'missing' ? 'env.missing' : 'env.offline')}</p>
          {state === 'offline' && (
            <button className="btn" onClick={() => setAttempt((a) => a + 1)}>
              {t('env.retry')}
            </button>
          )}
        </div>
      )}
      <button className="link center" onClick={onHome}>
        {t('c.openWink')}
      </button>
    </div>
  );
}

const OPEN_MS = 900;

/**
 * Recipient: sealed envelope → card → answer. With a short code the reply is saved on the
 * server (the sender sees it in Wink); otherwise, or if saving fails, a reply link is shared.
 */
export function InviteView({ inv, code, previous, onHome }: { inv: Invite; code?: string; previous?: InviteReply | null; onHome: () => void }) {
  const { t } = useT();
  const [phase, setPhase] = useState<'closed' | 'opening' | 'open'>('closed');
  const [answer, setAnswer] = useState<ReplyAnswer | null>(null);
  const [by, setBy] = useState(inv.to || getName());
  const [newDate, setNewDate] = useState('');
  const [newTime, setNewTime] = useState('');
  const [note, setNote] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [manual, setManual] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const ics = inviteIcs(inv, t('ics.summary', { emoji: inv.emoji, plan: inv.plan, name: inv.from }));
  const today = new Date().toISOString().slice(0, 10);
  const replyText = () => t(answer === 'yes' ? 'rsvp.textYes' : 'rsvp.textLater', { name: inv.from });

  // A timer, not animationend: with reduced motion (or a background tab) the animation never runs.
  const open = () => {
    if (phase !== 'closed') return;
    buzz(25);
    setPhase('opening');
    timer.current = setTimeout(() => setPhase('open'), OPEN_MS);
  };

  const choose = (a: ReplyAnswer) => {
    setAnswer(a);
    buzz(a === 'yes' ? [20, 40, 20] : 20);
  };

  const shareReplyLink = async (reply: InviteReply) => {
    const url = replyLink(location.origin, reply);
    const text = replyText();
    const r = await shareOrCopy({ title: t('rsvp.title'), text, url });
    if (r === 'cancelled') return false;
    setStatus(r === 'copied' ? t('rsvp.copied') : r === 'shared' ? t('rsvp.shared', { name: inv.from }) : '');
    setManual(r === 'failed' ? `${text} ${url}` : '');
    return true;
  };

  const send = async () => {
    if (!answer || busy) return;
    setBusy(true);
    const reply = makeReply(inv, by.trim(), answer, { newDate, newTime, note: note.trim() });
    try {
      if (code && (await saveReply(await getInviteStore(), code, reply))) {
        setSent(true);
        setStatus(t('rsvp.saved', { name: inv.from }));
        setManual('');
      } else if (await shareReplyLink(reply)) setSent(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="screen stack invite-screen">
      {phase !== 'open' ? (
        <button className={`envelope${phase === 'opening' ? ' opening' : ''}`} onClick={open} aria-label={t('env.open')}>
          <span className="envelope-letter" aria-hidden="true" />
          <span className="envelope-flap" aria-hidden="true" />
          <PostStamp />
          <span className="envelope-seal" aria-hidden="true">
            <WaxSeal />
          </span>
          <span className="envelope-text">
            <span className="date-kicker">{t('env.kicker')}</span>
            <b>{inv.from}</b>
            <span className="muted">{t('env.sub')}</span>
          </span>
        </button>
      ) : (
        <div className="stack card-rise">
          <InviteCard inv={inv} />
          {answer === 'yes' && <Burst />}
          {answer === null ? (
            <>
              {inv.tease === '1' ? (
                <TeaseButtons onYes={() => choose('yes')} onLater={() => choose('later')} />
              ) : (
                <>
                  <button className="btn" onClick={() => choose('yes')}>
                    {t('rsvp.yes')}
                  </button>
                  <button className="btn ghost" onClick={() => choose('later')}>
                    {t('rsvp.later')}
                  </button>
                </>
              )}
              {previous && <p className="muted center small-text">{t(previous.answer === 'yes' ? 'inv.yes' : 'inv.later')}</p>}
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
              <button className="btn" disabled={!by.trim() || busy} onClick={send}>
                {sent ? t('rsvp.again') : t('rsvp.send')}
              </button>
              {!sent && (
                <button className="link center" onClick={() => setAnswer(null)}>
                  {t('rsvp.undo')}
                </button>
              )}
              {status && (
                <p className="ok center" role="status">
                  {status}
                </p>
              )}
              {sent && code && !manual && (
                <button className="btn ghost small" onClick={() => void shareOrCopy({ text: replyText() })}>
                  {t('rsvp.tell', { name: inv.from })}
                </button>
              )}
              {manual && <ManualCopy text={manual} />}
            </div>
          )}
          {answer === 'yes' && ics && (
            <button className="btn ghost" onClick={() => downloadIcs(ics)}>
              {t('c.calendar')}
            </button>
          )}
        </div>
      )}
      <button className="link center" onClick={onHome}>
        {t('c.openWink')}
      </button>
    </div>
  );
}

/** The sender's joke: «No» jumps away from the finger and «Yes» grows. A real way out stays: another day. */
function TeaseButtons({ onYes, onLater }: { onYes: () => void; onLater: () => void }) {
  const { t, tl } = useT();
  const [tries, setTries] = useState(0);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const zone = useRef<HTMLDivElement>(null);
  const last = useRef(0);
  const flee = (e: { preventDefault: () => void }) => {
    e.preventDefault();
    const box = zone.current?.getBoundingClientRect();
    // One tap fires pointerdown + mouseenter + click: count it once.
    if (!box || Date.now() - last.current < 300) return;
    last.current = Date.now();
    buzz(10);
    setTries((n) => n + 1);
    setPos({ left: Math.random() * Math.max(0, box.width - 130), top: Math.random() * Math.max(0, box.height - 52) });
  };
  const noLabels = tl('rsvp.no');
  return (
    <>
      <div className="tease-zone" ref={zone}>
        <button className="btn tease-yes" style={{ transform: `scale(${Math.min(1 + tries * 0.08, 1.45)})` }} onClick={onYes}>
          {t('rsvp.yes')}
        </button>
        <button
          className="btn ghost small tease-no"
          style={pos ? { left: pos.left, top: pos.top } : undefined}
          onPointerDown={flee}
          onMouseEnter={flee}
          onClick={flee}
        >
          {noLabels[Math.min(tries, noLabels.length - 1)]}
        </button>
      </div>
      <button className="link center" onClick={onLater}>
        {t('rsvp.otherDay')}
      </button>
    </>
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
