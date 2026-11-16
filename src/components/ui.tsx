import { useEffect, useState, type ReactNode } from 'react';
import QRCode from 'qrcode';
import { useGame } from '../games/engine.tsx';

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`card ${className}`}>{children}</div>;
}

/** Shown after I submitted a secret answer and the partner has not yet. */
export function WaitingForPartner({ text }: { text?: string }) {
  const { partner, local } = useGame();
  return (
    <Card className="center">
      <p className="muted">{text ?? `Ответ принят. Ждём, пока ответит ${partner.name}…`}</p>
      {local && <p>Теперь передай телефон кнопкой ниже 👇</p>}
      {!local && !partner.connected && <p className="warn">{partner.name} сейчас не в сети</p>}
    </Card>
  );
}

/** Lets the current player hand the phone over in single-phone mode. */
export function HandoffHint() {
  const { partner, local, handoff } = useGame();
  if (!local) return null;
  return (
    <button className="btn ghost" onClick={handoff}>
      Передать телефон → {partner.name}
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

export function Countdown({ ms, total }: { ms: number; total: number }) {
  const pct = total > 0 ? Math.max(0, Math.min(100, (ms / total) * 100)) : 0;
  return (
    <div className="countdown" aria-label={`Осталось ${Math.ceil(ms / 1000)} сек`}>
      <div className="countdown-bar" style={{ width: `${pct}%` }} />
      <span>{Math.ceil(ms / 1000)}</span>
    </div>
  );
}

export function QrCode({ text, size = 220 }: { text: string; size?: number }) {
  const [src, setSrc] = useState('');
  useEffect(() => {
    QRCode.toDataURL(text, { width: size * 2, margin: 1 }).then(setSrc, () => setSrc(''));
  }, [text, size]);
  return src ? <img className="qr" src={src} width={size} height={size} alt={`QR: ${text}`} /> : <div className="qr" style={{ width: size, height: size }} />;
}

export function SkipButton({ onClick, label = 'Пропустить' }: { onClick: () => void; label?: string }) {
  return (
    <button className="btn ghost small" onClick={onClick}>
      {label} <span className="muted">(без штрафа)</span>
    </button>
  );
}
