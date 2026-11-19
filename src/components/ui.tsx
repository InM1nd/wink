import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useGame } from '../games/engine.tsx';
import { useT } from '../i18n/I18n.tsx';
import { useBackLayer } from '../lib/back.ts';
import { buzz } from '../lib/haptics.ts';

export { buzz };

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`card ${className}`}>{children}</div>;
}

const initial = (name: string) => ([...name.trim()][0] ?? '?').toUpperCase();

/** Round initial with a state badge: answered (✓), thinking (…), offline. */
export function Avatar({ name, state }: { name: string; state: 'done' | 'thinking' | 'off' }) {
  return (
    <span className={`avatar ${state}`}>
      <span className="avatar-face" aria-hidden="true">
        {initial(name)}
      </span>
      <span className="avatar-badge" aria-hidden="true">
        {state === 'done' ? '✓' : state === 'thinking' ? <i /> : '•'}
      </span>
      <span className="avatar-name">{name}</span>
    </span>
  );
}

/** Shown after I submitted a secret answer and the partner has not yet: who is ready, who is still thinking. */
export function WaitingForPartner({ text }: { text?: string }) {
  const { me, partner, local } = useGame();
  const { t } = useT();
  const offline = !local && !partner.connected;
  return (
    <Card className="center waiting">
      <div className="duo">
        <Avatar name={me.name} state="done" />
        <span className="duo-link" aria-hidden="true" />
        <Avatar name={partner.name} state={offline ? 'off' : 'thinking'} />
      </div>
      <p className="muted">{text ?? t('ui.waiting', { name: partner.name })}</p>
      {local && <p>{t('ui.passNow')}</p>}
      {offline && <p className="warn">{t('ui.partnerOffline', { name: partner.name })}</p>}
    </Card>
  );
}

/** Lets the current player hand the phone over in single-phone mode. */
export function HandoffHint() {
  const { partner, local, handoff } = useGame();
  const { t } = useT();
  if (!local) return null;
  return (
    <button className="btn ghost" onClick={handoff}>
      {t('ui.handoff', { name: partner.name })}
    </button>
  );
}

export function Scores({ items }: { items: { label: string; value: number | string }[] }) {
  return (
    <div className="scores">
      {items.map((i) => (
        <div key={i.label} className="score">
          <span className="score-label">{i.label}</span>
          <span className="score-value">{i.value}</span>
        </div>
      ))}
    </div>
  );
}

/** Shrinking bar that turns from gold to red; the last seconds tick on the phone. */
export function Countdown({ ms, total }: { ms: number; total: number }) {
  const { t } = useT();
  const pct = total > 0 ? Math.max(0, Math.min(100, (ms / total) * 100)) : 0;
  const secs = Math.ceil(ms / 1000);
  useEffect(() => {
    if (secs > 0 && secs <= 3) buzz(15);
  }, [secs]);
  const tone = ms > 0 && ms <= 5000 ? ' hurry' : pct < 50 ? ' low' : '';
  return (
    <div className={`countdown${tone}`} role="timer" aria-label={t('ui.secondsLeft', { n: secs })}>
      <div className="countdown-track">
        <div className="countdown-bar" style={{ transform: `scaleX(${pct / 100})` }} />
      </div>
      <span key={secs <= 5 ? secs : 'n'}>{secs}</span>
    </div>
  );
}

export function QrCode({ text, size = 220 }: { text: string; size?: number }) {
  const [src, setSrc] = useState('');
  useEffect(() => {
    let live = true;
    // Lazy: the QR encoder is only needed in the lobby, keep it out of the main bundle.
    import('qrcode')
      .then(({ default: QRCode }) => QRCode.toDataURL(text, { width: size * 2, margin: 1 }))
      .then(
        (url) => live && setSrc(url),
        () => live && setSrc(''),
      );
    return () => {
      live = false;
    };
  }, [text, size]);
  return src ? <img className="qr" src={src} width={size} height={size} alt={`QR: ${text}`} /> : <div className="qr" style={{ width: size, height: size }} />;
}

export function SkipButton({ onClick, label }: { onClick: () => void; label?: string }) {
  const { t } = useT();
  return (
    <button className="btn ghost small" onClick={onClick}>
      {label ?? t('c.skip')} <span className="muted">{t('c.noPenalty')}</span>
    </button>
  );
}

const BURST_GLYPHS = ['❤️', '✨', '💖', '🥂', '💫', '💋'];

/** Hearts and sparks fly out once when mounted (e.g. on a match). Remount with a new `key` to replay. */
export function Burst({ count = 26 }: { count?: number }) {
  const [parts] = useState(() =>
    Array.from({ length: count }, (_, i) => {
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5;
      const dist = 140 + Math.random() * 180;
      return {
        g: BURST_GLYPHS[i % BURST_GLYPHS.length],
        style: {
          '--x': `${Math.cos(angle) * dist}px`,
          '--y': `${Math.sin(angle) * dist - 80}px`,
          '--r': `${Math.random() * 120 - 60}deg`,
          '--s': `${18 + Math.random() * 18}px`,
          '--d': `${Math.random() * 160}ms`,
        } as CSSProperties,
      };
    }),
  );
  const [done, setDone] = useState(false);
  useEffect(() => {
    buzz([20, 40, 20]);
    const t = setTimeout(() => setDone(true), 1700);
    return () => clearTimeout(t);
  }, []);
  if (done) return null;
  // Portal: an animated (transformed) ancestor would otherwise trap the fixed overlay inside itself.
  return createPortal(
    <div className="burst" aria-hidden="true">
      {parts.map((p, i) => (
        <i key={i} style={p.style}>
          {p.g}
        </i>
      ))}
    </div>,
    document.body,
  );
}

/** Bottom sheet over the screen (rules, details). Back button and backdrop tap close it. */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useBackLayer(true, onClose);
  return createPortal(
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <span className="sheet-grip" aria-hidden="true" />
        <h3>{title}</h3>
        {children}
      </div>
    </div>,
    document.body,
  );
}
