import { useState } from 'react';
import { INVITE_DRESS, INVITE_NOTES, INVITE_PLANS } from '../content/invite.ts';
import { emptyInvite, inviteLink, whenText, type Invite } from '../invite/invite.ts';
import { loadSent, rememberSent } from '../invite/sent.ts';
import { randomId } from '../lib/random.ts';
import { shareOrCopy } from '../lib/share.ts';
import { InviteCard, ManualCopy } from './InviteView.tsx';
import { useT } from '../i18n/I18n.tsx';

export function InviteBuilder({ from, draft, onBack }: { from: string; draft?: Partial<Invite>; onBack: () => void }) {
  const { t, tr, when } = useT();
  const [inv, setInv] = useState<Invite>(() => ({ ...emptyInvite(from), ...draft }));
  const [sentList, setSentList] = useState(loadSent);
  const [status, setStatus] = useState('');
  const [manual, setManual] = useState('');
  const set = (patch: Partial<Invite>) => (setInv((v) => ({ ...v, ...patch })), setStatus(''));
  const ready = inv.from.trim() && inv.plan.trim();
  const today = new Date().toISOString().slice(0, 10);

  const send = async () => {
    // New id per send, so a reply always points at what was actually sent.
    const sent = { ...inv, id: randomId().replace(/-/g, '').slice(0, 8) };
    const url = inviteLink(location.origin, sent);
    const r = await shareOrCopy({ title: 'Wink', text: inv.to ? t('inv.shareTextTo', { name: inv.to }) : t('inv.shareText'), url });
    if (r !== 'cancelled') {
      rememberSent(sent);
      setSentList(loadSent());
    }
    setManual(r === 'failed' ? url : '');
    setStatus(r === 'copied' ? t('inv.copied') : r === 'shared' ? t('inv.shared') : '');
  };

  return (
    <div className="screen stack fade-in">
      <header className="topbar">
        <button className="back-btn" onClick={onBack}>
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {t('c.back')}
        </button>
        <span className="room-code">{t('inv.title')}</span>
        <span />
      </header>
      <h2 className="menu-title">{t('inv.heading')}</h2>
      <p className="muted">{t('inv.lead')}</p>

      <div className="pair">
        <label className="field">
          <span>{t('inv.from')}</span>
          <input value={inv.from} onChange={(e) => set({ from: e.target.value })} placeholder={t('inv.fromPh')} maxLength={24} />
        </label>
        <label className="field">
          <span>{t('inv.to')}</span>
          <input value={inv.to} onChange={(e) => set({ to: e.target.value })} placeholder={t('inv.toPh')} maxLength={24} />
        </label>
      </div>

      <p className="section-label">{t('inv.what')}</p>
      <div className="row chips">
        {INVITE_PLANS.map((p) => (
          <button key={p.emoji} className={`chip${inv.plan === tr(p.label) ? ' selected' : ''}`} onClick={() => set({ plan: tr(p.label), emoji: p.emoji })}>
            {p.emoji} {tr(p.label)}
          </button>
        ))}
      </div>
      <input value={inv.plan} onChange={(e) => set({ plan: e.target.value, emoji: '💌' })} placeholder={t('inv.ownPh')} maxLength={60} />

      <p className="section-label">{t('inv.whereWhen')}</p>
      <input value={inv.place} onChange={(e) => set({ place: e.target.value })} placeholder={t('inv.placePh')} maxLength={80} />
      <div className="pair">
        <input type="date" value={inv.date} min={today} onChange={(e) => set({ date: e.target.value })} aria-label={t('inv.date')} />
        <input type="time" value={inv.time} onChange={(e) => set({ time: e.target.value })} aria-label={t('inv.time')} />
      </div>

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
          <button key={n.en} className="chip small-chip" onClick={() => set({ note: tr(n) })}>{tr(n)}</button>
        ))}
      </div>

      {ready && (
        <>
          <p className="section-label">{t('inv.preview', { name: inv.to.trim() || t('c.partner') })}</p>
          <InviteCard inv={inv} />
        </>
      )}
      <div className="sticky-cta">
        {status && <p className="ok center" role="status">{status}</p>}
        <button className="btn" disabled={!ready} onClick={send}>{t('inv.send')}</button>
        {!ready && <p className="muted center small-text">{t('inv.fill')}</p>}
      </div>
      {manual && <ManualCopy text={manual} />}

      {sentList.length > 0 && (
        <>
          <p className="section-label">{t('inv.sent')}</p>
          <ul className="sent-list">
            {sentList.map((s) => (
              <li key={s.invite.id}>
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
              </li>
            ))}
          </ul>
          <p className="muted small-text">{t('inv.sentHint')}</p>
        </>
      )}
    </div>
  );
}
