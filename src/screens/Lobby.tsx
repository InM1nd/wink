import { useState } from 'react';
import type { RoomView } from '../../shared/types.ts';
import { Card, QrCode } from '../components/ui.tsx';
import { shareOrCopy } from '../lib/share.ts';
import { useT } from '../i18n/I18n.tsx';

export function roomLink(code: string) {
  return `${location.origin}/r/${code}`;
}

export function Lobby({ room }: { room: RoomView }) {
  const link = roomLink(room.code);
  const [copied, setCopied] = useState(false);
  const { t } = useT();
  const share = async () => setCopied((await shareOrCopy({ title: 'Wink', text: t('lobby.shareText'), url: link })) === 'copied');
  return (
    <div className="stack center">
      <Card className="center">
        <p className="muted">{t('lobby.show')}</p>
        <QrCode text={link} />
        <p className="code">{room.code}</p>
        <button className="btn ghost small" onClick={share}>
          {copied ? t('lobby.copied') : t('lobby.share')}
        </button>
      </Card>
      <p className="muted">{t('lobby.wait')}</p>
    </div>
  );
}
