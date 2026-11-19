import { useState } from 'react';
import type { RoomView } from '../../shared/types.ts';
import { gameById, gameKeys } from '../games/registry.ts';
import { summarize } from '../games/summaries.ts';
import { useT } from '../i18n/I18n.tsx';

/** "Share" on a game's results screen: the one-line summary as text (native share sheet, else clipboard). */
export function ShareResult({ room }: { room: RoomView }) {
  const { t } = useT();
  const [status, setStatus] = useState('');
  const game = gameById(room.game.id);
  const parts = summarize(room);
  // Adult games never leave the phone as text.
  if (!game || game.adult || !parts) return null;
  const text = t('share.text', {
    emoji: game.emoji,
    game: t(gameKeys(game.id).title),
    result: parts.map(([k, p]) => t(k, p)).join(' · '),
    url: location.origin,
  });

  const share = async () => {
    setStatus('');
    try {
      if (navigator.share) await navigator.share({ text });
      else {
        await navigator.clipboard.writeText(text);
        setStatus(t('share.copied'));
      }
    } catch (e) {
      if (!(e instanceof DOMException && e.name === 'AbortError')) setStatus(t('share.failed'));
    }
  };

  return (
    <div className="stack center share-result">
      <button className="btn ghost" onClick={share}>
        {t('c.share')}
      </button>
      {status && <p className="muted small-text" role="status">{status}</p>}
    </div>
  );
}
