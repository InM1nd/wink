import { useEffect, useState } from 'react';
import { INVITE_DRESS, INVITE_NOTES, INVITE_PLANS, INVITE_PLANS_SHOWN } from '../content/invite.ts';
import { INVITE_THEMES, emptyInvite, inviteTheme, whenText, type Invite, type InviteReply } from '../invite/invite.ts';
import { publishInvite } from '../invite/store.ts';
import { loadSent, refreshSent, rememberSent, type SentInvite } from '../invite/sent.ts';
import { getInviteStore } from '../net/config.ts';
import { loadJson, saveJson } from '../lib/storage.ts';
import { randomId } from '../lib/random.ts';
import { shareOrCopy } from '../lib/share.ts';
import { BackLayer } from '../lib/back.ts';
import { Sheet, buzz } from '../components/ui.tsx';
import { InviteCard, ManualCopy } from './InviteView.tsx';
import { useT } from '../i18n/I18n.tsx';

const DRAFT_KEY = 'wink:inviteDraft';
const STEPS = 4;

/** Local calendar date (toISOString would be UTC and flip the day near midnight). */
function isoDay(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function nextWeekday(day: number) {
  const d = new Date();
  d.setDate(d.getDate() + ((day - d.getDay() + 7) % 7));
  return isoDay(d);
}

type Sent = { url: string; short: boolean };

export function InviteBuilder({
  from,
  draft,
  startStep = 0,
  onBack,
  onOpenReply,
}: {
  from: string;
  draft?: Partial<Invite>;
  startStep?: number;
  onBack: () => void;
  onOpenReply: (reply: InviteReply) => void;
}) {
  const { t, tr, when } = useT();
  const [inv, setInv] = useState<Invite>(() => ({ ...emptyInvite(from), ...(draft && Object.keys(draft).length ? draft : loadJson<Partial<Invite>>(DRAFT_KEY, {})) }));
  const [step, setStep] = useState(startStep);
  const [sent, setSent] = useState<Sent | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [manual, setManual] = useState('');
  const [sentList, setSentList] = useState<SentInvite[]>(loadSent);
  const [moreIdeas, setMoreIdeas] = useState(false);
  const set = (patch: Partial<Invite>) => setInv((v) => ({ ...v, ...patch }));
  const ready = !!(inv.from.trim() && inv.plan.trim());

  useEffect(() => saveJson(DRAFT_KEY, inv), [inv]);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [step]);

  // Replies to short-link invites arrive on the server: refresh when the screen opens or comes back.
  useEffect(() => {
    const refresh = () => void getInviteStore().then(refreshSent).then(setSentList);
    refresh();
    const onVis = () => document.visibilityState === 'visible' && refresh();
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  const share = async (url: string) => {
    // The link box with its own Copy button is always shown after sending, so a failed share needs no extra fallback.
    return shareOrCopy({ title: 'Wink', text: t('inv.shareMsg', { from: inv.from }), url });
  };

  const send = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const withId = { ...inv, id: randomId().replace(/-/g, '').slice(0, 8) };
      const pub = await publishInvite(await getInviteStore(), withId);
      const url = location.origin + pub.path;
      const saved = pub.kind === 'short' ? { ...withId, id: pub.code } : withId;
      rememberSent(saved, { code: pub.kind === 'short' ? pub.code : undefined, path: pub.path });
      setSentList(loadSent());
      setSent({ url, short: pub.kind === 'short' });
      saveJson(DRAFT_KEY, {}); // sent: next visit starts fresh
      buzz([20, 40, 20]);
      await share(url);
    } finally {
      setBusy(false);
    }
  };

  const copy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setManual(url);
    }
  };

  const randomIdea = () => {
    const any = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)];
    const p = any(INVITE_PLANS);
    set({ plan: tr(p.label), emoji: p.emoji, dress: tr(any(INVITE_DRESS)), note: tr(any(INVITE_NOTES)) });
    buzz(20);
  };
  const planIndex = INVITE_PLANS.findIndex((p) => tr(p.label) === inv.plan);
  const plans = moreIdeas || planIndex >= INVITE_PLANS_SHOWN ? INVITE_PLANS : INVITE_PLANS.slice(0, INVITE_PLANS_SHOWN);

  const startOver = () => {
    setInv(emptyInvite(inv.from));
    setSent(null);
    setManual('');
    setStep(0);
  };

  const titles = [t('inv.what'), t('inv.whereWhen'), t('inv.details'), t('inv.review')];
  const today = isoDay(new Date());
  const tomorrow = isoDay(new Date(Date.now() + 864e5));
  const quickDates = [
    { label: t('inv.today'), value: today },
    { label: t('inv.tomorrow'), value: tomorrow },
    { label: t('inv.friday'), value: nextWeekday(5) },
    { label: t('inv.saturday'), value: nextWeekday(6) },
  ].filter((d, i, all) => all.findIndex((x) => x.value === d.value) === i);
  const quickTimes = ['18:00', '19:00', '20:00', '21:00'];

  return (
    <div className="screen stack builder">
      {step >= 1 && <BackLayer onBack={() => setStep(0)} />}
      {step >= 2 && <BackLayer onBack={() => setStep(1)} />}
      {step >= 3 && <BackLayer onBack={() => setStep(2)} />}
      <header className="topbar">
        <button className="back-btn" onClick={() => (step > 0 && !sent ? setStep(step - 1) : onBack())}>
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {t('c.back')}
        </button>
        <span className="room-code">{t('inv.title')}</span>
        <span />
      </header>

      {!sent && (
        <div className="steps" aria-label={t('inv.stepOf', { n: step + 1, total: STEPS })}>
          {titles.map((title, i) => (
            <button key={title} className={`step-dot${i === step ? ' on' : i < step ? ' done' : ''}`} disabled={i > step && !ready} onClick={() => setStep(i)}>
              <span>{i + 1}</span>
            </button>
          ))}
        </div>
      )}
      {!sent && (
        <div className="step-head">
          <span className="section-label">{t('inv.stepOf', { n: step + 1, total: STEPS })}</span>
          <h2>{titles[step]}</h2>
        </div>
      )}

      {step < 3 && <MiniPreview inv={inv} />}

      {step === 0 && (
        <div className="stack fade-in" key="s0">
          <div className="pair">
            <label className="field">
              <span>{t('inv.from')}</span>
              <input value={inv.from} onChange={(e) => set({ from: e.target.value })} placeholder={t('inv.fromPh')} maxLength={24} autoComplete="given-name" />
            </label>
            <label className="field">
              <span>{t('inv.to')}</span>
              <input value={inv.to} onChange={(e) => set({ to: e.target.value })} placeholder={t('inv.toPh')} maxLength={24} />
            </label>
          </div>
          <div className="plan-grid">
            {plans.map((p) => (
              <button key={p.emoji} className={`plan-tile${inv.plan === tr(p.label) ? ' on' : ''}`} onClick={() => set({ plan: tr(p.label), emoji: p.emoji })}>
                <span aria-hidden="true">{p.emoji}</span>
                {tr(p.label)}
              </button>
            ))}
          </div>
          <div className="row chips">
            {plans.length < INVITE_PLANS.length && (
              <button className="chip" onClick={() => setMoreIdeas(true)}>
                {t('inv.more')}
              </button>
            )}
            <button className="chip" onClick={randomIdea}>
              {t('inv.random')}
            </button>
          </div>
          <input
            value={planIndex >= 0 ? '' : inv.plan}
            onChange={(e) => set({ plan: e.target.value, emoji: '💌' })}
            placeholder={t('inv.planPh')}
            maxLength={60}
          />
        </div>
      )}

      {step === 1 && (
        <div className="stack fade-in" key="s1">
          <input value={inv.place} onChange={(e) => set({ place: e.target.value })} placeholder={t('inv.placePh')} maxLength={80} />
          <div className="row chips">
            {quickDates.map((d) => (
              <button key={d.value} className={`chip${inv.date === d.value ? ' selected' : ''}`} onClick={() => set({ date: inv.date === d.value ? '' : d.value })}>
                {d.label}
              </button>
            ))}
          </div>
          <label className="field">
            <span>{t('inv.otherDate')}</span>
            <input type="date" value={inv.date} min={today} onChange={(e) => set({ date: e.target.value })} />
          </label>
          <div className="row chips">
            {quickTimes.map((tm) => (
              <button key={tm} className={`chip${inv.time === tm ? ' selected' : ''}`} onClick={() => set({ time: inv.time === tm ? '' : tm })}>
                {tm}
              </button>
            ))}
            <input className="time-input" type="time" value={inv.time} onChange={(e) => set({ time: e.target.value })} aria-label={t('inv.time')} />
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="stack fade-in" key="s2">
          <p className="section-label">{t('inv.dress')}</p>
          <div className="row chips">
            {INVITE_DRESS.map((d) => (
              <button key={d.en} className={`chip${inv.dress === tr(d) ? ' selected' : ''}`} onClick={() => set({ dress: inv.dress === tr(d) ? '' : tr(d) })}>
                {tr(d)}
              </button>
            ))}
          </div>
          <p className="section-label">{t('inv.note')}</p>
          <textarea rows={3} value={inv.note} onChange={(e) => set({ note: e.target.value })} placeholder={t('inv.notePh')} maxLength={240} />
          <div className="row chips">
            {INVITE_NOTES.map((n) => (
              <button key={n.en} className="chip small-chip" onClick={() => set({ note: tr(n) })}>
                {tr(n)}
              </button>
            ))}
          </div>
          <label className="toggle">
            <input type="checkbox" checked={inv.tease === '1'} onChange={(e) => set({ tease: e.target.checked ? '1' : '' })} />
            <span>
              {t('inv.tease')}
              <br />
              <span className="muted small-text">{t('inv.teaseHint')}</span>
            </span>
          </label>
        </div>
      )}

      {step === 3 && (
        <div className="stack fade-in" key="s3">
          {!sent && (
            <div className="theme-row" role="radiogroup" aria-label={t('inv.theme')}>
              {INVITE_THEMES.map((th) => (
                <button key={th} role="radio" aria-checked={inviteTheme(inv) === th} className={`theme-swatch sw-${th}${inviteTheme(inv) === th ? ' on' : ''}`} onClick={() => set({ theme: th === 'classic' ? '' : th })}>
                  <span aria-hidden="true" />
                  {t(`theme.${th}`)}
                </button>
              ))}
            </div>
          )}
          <InviteCard inv={inv} />
          {sent && (
            <div className="link-box">
              <span className="section-label">{t('inv.linkReady', { name: inv.to || t('c.partner') })}</span>
              <div className="link-row">
                <code>{sent.url.replace(/^https?:\/\//, '')}</code>
                <button className="btn small" onClick={() => copy(sent.url)}>
                  {copied ? t('inv.copiedShort') : t('inv.copy')}
                </button>
              </div>
              {!sent.short && <p className="muted small-text">{t('inv.longNote')}</p>}
              {sent.short && <p className="muted small-text">{t('inv.liveHint')}</p>}
            </div>
          )}
          {manual && <ManualCopy text={manual} />}
        </div>
      )}

      <div className="sticky-cta">
        {step < 3 ? (
          <button className="btn" disabled={step === 0 && !ready} onClick={() => setStep(step + 1)}>
            {t('c.next')}
          </button>
        ) : sent ? (
          <>
            <button className="btn" onClick={() => void share(sent.url)}>
              {t('inv.shareAgain')}
            </button>
            <button className="btn ghost small" onClick={startOver}>
              {t('inv.new')}
            </button>
          </>
        ) : (
          <button className="btn" disabled={!ready || busy} onClick={send}>
            {t('inv.send')}
          </button>
        )}
        {step === 0 && !ready && <p className="muted center small-text">{t('inv.fill')}</p>}
      </div>

      {sentList.length > 0 && (step === 0 || sent) && (
        <>
          <p className="section-label">{t('inv.sent')}</p>
          <ul className="sent-list">
            {sentList.map((s) => (
              <li key={s.invite.id}>
                <button className="sent-item" disabled={!s.reply} onClick={() => s.reply && onOpenReply(s.reply)}>
                  <span aria-hidden="true">{s.invite.emoji}</span>
                  <span>
                    <b>{s.invite.plan}</b>
                    <span className="muted">
                      {s.invite.to || t('c.partner')}
                      {whenText(s.invite.date, s.invite.time, when) && ` · ${whenText(s.invite.date, s.invite.time, when)}`}
                    </span>
                  </span>
                  <span className={`sent-status ${s.reply?.answer ?? 'wait'}`}>
                    {!s.reply ? t('inv.wait') : s.reply.answer === 'yes' ? t('inv.yes') : t('inv.later')}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {sentList.some((s) => !s.code) && <p className="muted small-text">{t('inv.sentHint')}</p>}
        </>
      )}
    </div>
  );
}

/** Slim preview bar while filling the steps; the full card opens in a sheet (the review step shows it in full). */
function MiniPreview({ inv }: { inv: Invite }) {
  const { t } = useT();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className="mini-preview" onClick={() => setOpen(true)}>
        <span className="mini-stamp" aria-hidden="true">
          {inv.emoji || '💌'}
        </span>
        <span className="mini-text">
          <b>{inv.plan || '…'}</b>
          <small>{inv.to ? t('card.inviteYouTo', { name: inv.to }) : t('card.inviteYou')}</small>
        </span>
        <span className="mini-cta">{t('inv.peek')}</span>
      </button>
      {open && (
        <Sheet title={t('inv.preview', { name: inv.to || '…' })} onClose={() => setOpen(false)}>
          <InviteCard inv={inv} />
        </Sheet>
      )}
    </>
  );
}
