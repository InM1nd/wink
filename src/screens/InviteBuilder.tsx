import { useState } from 'react';
import { INVITE_DRESS, INVITE_NOTES, INVITE_PLANS } from '../content/invite.ts';
import { emptyInvite, inviteLink, whenText, type Invite } from '../invite/invite.ts';
import { loadSent, rememberSent } from '../invite/sent.ts';
import { randomId } from '../lib/random.ts';
import { shareOrCopy } from '../lib/share.ts';
import { InviteCard, ManualCopy } from './InviteView.tsx';

export function InviteBuilder({ from, draft, onBack }: { from: string; draft?: Partial<Invite>; onBack: () => void }) {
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
    const r = await shareOrCopy({ title: 'Wink', text: `${inv.to ? inv.to + ', у' : 'У'} меня для тебя приглашение 💌`, url });
    if (r !== 'cancelled') {
      rememberSent(sent);
      setSentList(loadSent());
    }
    setManual(r === 'failed' ? url : '');
    setStatus(r === 'copied' ? 'Ссылка скопирована — отправь её в любом мессенджере' : r === 'shared' ? 'Отправлено! Ждём ответа 💌' : '');
  };

  return (
    <div className="screen stack fade-in">
      <header className="topbar">
        <button className="back-btn" onClick={onBack}>
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Назад
        </button>
        <span className="room-code">Приглашение</span>
        <span />
      </header>
      <h2 className="menu-title">Пригласи на свидание</h2>
      <p className="muted">Собери приглашение — партнёр получит его ссылкой и откроет конверт.</p>

      <div className="pair">
        <label className="field">
          <span>От кого</span>
          <input value={inv.from} onChange={(e) => set({ from: e.target.value })} placeholder="Твоё имя" maxLength={24} />
        </label>
        <label className="field">
          <span>Кому</span>
          <input value={inv.to} onChange={(e) => set({ to: e.target.value })} placeholder="Имя" maxLength={24} />
        </label>
      </div>

      <p className="section-label">Что делаем</p>
      <div className="row chips">
        {INVITE_PLANS.map((p) => (
          <button key={p.label} className={`chip${inv.plan === p.label ? ' selected' : ''}`} onClick={() => set({ plan: p.label, emoji: p.emoji })}>
            {p.emoji} {p.label}
          </button>
        ))}
      </div>
      <input value={inv.plan} onChange={(e) => set({ plan: e.target.value, emoji: '💌' })} placeholder="…или своё: «Ужин на крыше»" maxLength={60} />

      <p className="section-label">Где и когда</p>
      <input value={inv.place} onChange={(e) => set({ place: e.target.value })} placeholder="Место или адрес" maxLength={80} />
      <div className="pair">
        <input type="date" value={inv.date} min={today} onChange={(e) => set({ date: e.target.value })} aria-label="Дата" />
        <input type="time" value={inv.time} onChange={(e) => set({ time: e.target.value })} aria-label="Время" />
      </div>

      <p className="section-label">Дресс-код</p>
      <div className="row chips">
        {INVITE_DRESS.map((d) => (
          <button key={d} className={`chip${inv.dress === d ? ' selected' : ''}`} onClick={() => set({ dress: inv.dress === d ? '' : d })}>
            {d}
          </button>
        ))}
      </div>

      <p className="section-label">Записка</p>
      <textarea rows={3} value={inv.note} onChange={(e) => set({ note: e.target.value })} placeholder="Пара тёплых слов" maxLength={240} />
      <div className="row chips">
        {INVITE_NOTES.map((n) => (
          <button key={n} className="chip small-chip" onClick={() => set({ note: n })}>{n}</button>
        ))}
      </div>

      {ready && (
        <>
          <p className="section-label">Так увидит {inv.to.trim() || 'партнёр'}</p>
          <InviteCard inv={inv} />
        </>
      )}
      <div className="sticky-cta">
        {status && <p className="ok center" role="status">{status}</p>}
        <button className="btn" disabled={!ready} onClick={send}>Отправить приглашение 💌</button>
        {!ready && <p className="muted center small-text">Заполни имя и что делаем</p>}
      </div>
      {manual && <ManualCopy text={manual} />}

      {sentList.length > 0 && (
        <>
          <p className="section-label">Отправленные</p>
          <ul className="sent-list">
            {sentList.map((s) => (
              <li key={s.invite.id}>
                <span aria-hidden="true">{s.invite.emoji}</span>
                <span>
                  <b>{s.invite.plan}</b>
                  <span className="muted">
                    {s.invite.to || 'Партнёр'}
                    {whenText(s.invite.date, s.invite.time) && ` · ${whenText(s.invite.date, s.invite.time)}`}
                  </span>
                </span>
                <span className={`sent-status ${s.reply?.answer ?? 'wait'}`}>
                  {!s.reply ? 'ждём' : s.reply.answer === 'yes' ? 'да 💖' : 'другой день'}
                </span>
              </li>
            ))}
          </ul>
          <p className="muted small-text">Статус обновится, когда откроешь ссылку с ответом на этом устройстве.</p>
        </>
      )}
    </div>
  );
}
