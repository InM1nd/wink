import { useState } from 'react';
import type { RoomView } from '../../shared/types.ts';
import { Card, QrCode } from '../components/ui.tsx';

export function roomLink(code: string) {
  return `${location.origin}/r/${code}`;
}

export function Lobby({ room }: { room: RoomView }) {
  const link = roomLink(room.code);
  const [copied, setCopied] = useState(false);
  const share = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Игры для двоих', text: 'Присоединяйся к игре', url: link });
        return;
      } catch {
        /* cancelled */
      }
    }
    await navigator.clipboard?.writeText(link);
    setCopied(true);
  };
  return (
    <div className="stack center">
      <Card className="center">
        <p className="muted">Покажи QR партнёру — пусть отсканирует камерой</p>
        <QrCode text={link} />
        <p className="code">{room.code}</p>
        <button className="btn ghost small" onClick={share}>
          {copied ? 'Ссылка скопирована' : 'Поделиться ссылкой'}
        </button>
      </Card>
      <p className="muted">Ждём второго игрока…</p>
    </div>
  );
}
