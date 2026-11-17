import { useState } from 'react';
import type { RoomView } from '../../shared/types.ts';
import { Card, QrCode } from '../components/ui.tsx';
import { shareOrCopy } from '../lib/share.ts';

export function roomLink(code: string) {
  return `${location.origin}/r/${code}`;
}

export function Lobby({ room }: { room: RoomView }) {
  const link = roomLink(room.code);
  const [copied, setCopied] = useState(false);
  const share = async () => setCopied((await shareOrCopy({ title: 'Wink', text: 'Присоединяйся к игре', url: link })) === 'copied');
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
