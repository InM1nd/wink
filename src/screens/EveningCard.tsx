import { useEffect, useState } from 'react';
import type { EveningEntry, PlayerId, RoomView } from '../../shared/types.ts';
import { gameById, gameKeys } from '../games/registry.ts';
import { decodeSummary } from '../games/summaryCodec.ts';
import { chemistryTier, eveningScore, lastLogAt, verdictOf } from '../games/evening.ts';
import { useGame } from '../games/engine.tsx';
import { useT, type I18n } from '../i18n/I18n.tsx';
import { Burst, buzz } from '../components/ui.tsx';
import { useStakeText } from './EveningBoard.tsx';

const COIN_MS = 1600;

/** The coin result shows only after the spin, on both phones (the one that did not tap spins too). */
function useCoinReveal(loser: PlayerId | null) {
  const [shown, setShown] = useState(loser);
  const [spinning, setSpinning] = useState(false);
  useEffect(() => {
    if (loser === shown) return;
    if (!loser) {
      setShown(null);
      return;
    }
    setSpinning(true);
    const id = setTimeout(() => {
      setSpinning(false);
      setShown(loser);
      buzz([20, 40, 20]);
    }, COIN_MS);
    return () => clearTimeout(id);
  }, [loser, shown]);
  return { shown, spinning };
}

interface Line {
  emoji: string;
  title: string;
  result: string;
}

function linesOf(room: RoomView, withAdult: boolean, i: I18n): Line[] {
  return room.log
    .map((e: EveningEntry) => ({ e, g: gameById(e.gameId) }))
    .filter(({ g }) => g && (withAdult || !g.adult))
    .map(({ e, g }) => {
      const parts = decodeSummary(e.result);
      return {
        emoji: g!.emoji || '🥂',
        title: i.t(gameKeys(g!.id).title),
        result: parts ? parts.map(([k, p]) => i.t(k, p)).join(' · ') : e.result,
      };
    });
}

export function EveningCard({ room, onBack }: { room: RoomView; onBack: () => void }) {
  const i18n = useT();
  const { t, tn, locale } = i18n;
  const today = () => new Date().toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' });
  const hasAdult = room.log.some((e) => gameById(e.gameId)?.adult);
  const [withAdult, setWithAdult] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const games = linesOf(room, withAdult && !room.settings.publicMode, i18n);
  const names = room.players.map((p) => p.name).join(' & ');
  const labels = { kicker: t('eve.kicker').toUpperCase(), tagline: t('home.kicker').toLowerCase() };

  // Verdict and chemistry lead the card (and the stories picture).
  const { send } = useGame();
  const stake = useStakeText();
  const score = eveningScore(room.players, room.log);
  const verdict = verdictOf(room.code, room.players, room.log, room.settings);
  const coin = useCoinReveal(verdict.kind === 'tie' ? verdict.loser : null);
  const name = (pid: PlayerId) => room.players.find((p) => p.id === pid)?.name ?? '?';
  const head: Line[] = [];
  if (verdict.kind === 'winner') {
    head.push({ emoji: '👑', title: t('verdict.lineTitle'), result: stake ? t('verdict.owes', { name: name(verdict.loser), what: stake.what }) : name(verdict.winner) });
    if (stake) head[0].title = `${t('verdict.lineTitle')}: ${name(verdict.winner)}`;
  } else if (verdict.kind === 'tie' && stake && coin.shown) {
    head.push({ emoji: '🪙', title: t('verdict.coinPicked', { name: name(coin.shown) }), result: t('verdict.owes', { name: name(coin.shown), what: stake.what }) });
  }
  if (score.chemistry !== null) head.push({ emoji: '💞', title: `${t('board.chem')} ${score.chemistry}%`, result: t(`chem.${chemistryTier(score.chemistry)}`) });
  const lines = [...head, ...games];

  const save = async () => {
    setBusy(true);
    setStatus('');
    try {
      const blob = await renderStory(names, today(), lines, labels);
      const file = new File([blob], 'wink-evening.png', { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: t('eve.shareTitle') });
      } else {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = file.name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
        setStatus(t('eve.saved'));
      }
      buzz(20);
    } catch (e) {
      if (!(e instanceof DOMException && e.name === 'AbortError')) setStatus(t('eve.failed'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="stack fade-in">
      <div className="game-head">
        <h2>{t('eve.title')}</h2>
        <button className="btn ghost small" onClick={onBack}>
          {t('eve.toGames')}
        </button>
      </div>
      {verdict.kind !== 'none' && (
        <section className="card final verdict center" aria-live="polite">
          <span className="date-kicker">{t('verdict.kicker')}</span>
          {verdict.kind === 'winner' ? (
            <>
              <Burst />
              <h2>👑 {t('verdict.winner', { name: name(verdict.winner) })}</h2>
              <p className="muted">{t('verdict.score', { a: score.crowns[verdict.winner], b: score.crowns[verdict.loser] })}</p>
              {stake ? (
                <p className="verdict-owes">
                  <span aria-hidden="true">{stake.emoji}</span> {t('verdict.owes', { name: name(verdict.loser), what: stake.what })}
                </p>
              ) : (
                <p className="muted">{t('verdict.ownWin')}</p>
              )}
            </>
          ) : (
            <>
              <h2>{t('verdict.tie', { a: score.crowns[room.players[0].id], b: score.crowns[room.players[1].id] })}</h2>
              {!stake ? (
                <p className="muted">{t('verdict.tieFree')}</p>
              ) : coin.spinning ? (
                <span className="coin spinning" aria-hidden="true">🪙</span>
              ) : coin.shown ? (
                <>
                  <Burst count={18} />
                  <span className="coin" aria-hidden="true">🪙</span>
                  <p className="muted">{t('verdict.coinPicked', { name: name(coin.shown) })}</p>
                  <p className="verdict-owes">
                    <span aria-hidden="true">{stake.emoji}</span> {t('verdict.owes', { name: name(coin.shown), what: stake.what })}
                  </p>
                </>
              ) : (
                <>
                  <p className="muted">{t('verdict.coinHint')}</p>
                  <button className="btn" onClick={() => send({ type: 'setSettings', coinAt: lastLogAt(room.log) })}>
                    🪙 {t('verdict.flip')}
                  </button>
                </>
              )}
            </>
          )}
        </section>
      )}
      <article className="story">
        <div className="story-cover">
          <span className="date-kicker">{t('eve.kicker')}</span>
          <h1>{names}</h1>
          <span className="story-date">{today()}</span>
        </div>
        <ol className="story-list">
          {lines.map((l, i) => (
            <li key={i} style={{ animationDelay: `${i * 90}ms` }}>
              <span className="story-emoji" aria-hidden="true">
                {l.emoji}
              </span>
              <span>
                <b>{l.title}</b>
                <span>{l.result}</span>
              </span>
            </li>
          ))}
          {lines.length === 0 && <li className="story-empty">{t('eve.empty')}</li>}
        </ol>
        <p className="story-foot">
          {games.length} {tn('eve.games', games.length)} · wink
        </p>
      </article>
      {hasAdult && !room.settings.publicMode && (
        <label className="toggle">
          <input type="checkbox" checked={withAdult} onChange={(e) => setWithAdult(e.target.checked)} />
          <span>{t('eve.adult')}</span>
        </label>
      )}
      <button className="btn" disabled={busy || lines.length === 0} onClick={save}>
        {busy ? t('eve.drawing') : t('eve.save')}
      </button>
      {status && (
        <p className="ok center" role="status">
          {status}
        </p>
      )}
    </div>
  );
}

// ---------- PNG for stories (1080×1920), drawn by hand: no extra dependency ----------

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const out: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > maxWidth && line) {
      out.push(line);
      line = word;
    } else line = next;
  }
  if (line) out.push(line);
  return out;
}

async function renderStory(names: string, date: string, lines: Line[], labels: { kicker: string; tagline: string }): Promise<Blob> {
  const W = 1080;
  const H = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  await document.fonts?.ready;
  const serif = "'Playfair Display', Georgia, serif";
  const sans = "'Onest', system-ui, sans-serif";

  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#2a0f1a');
  bg.addColorStop(1, '#120709');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const coverH = 760;
  const img = await loadImage('/wink-date-cover.webp');
  if (img) {
    const scale = Math.max(W / img.width, coverH / img.height);
    const w = img.width * scale;
    const h = img.height * scale;
    ctx.drawImage(img, (W - w) / 2, (coverH - h) / 2, w, h);
  }
  const fade = ctx.createLinearGradient(0, 200, 0, coverH);
  fade.addColorStop(0, '#2a0f1a00');
  fade.addColorStop(1, '#2a0f1a');
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, W, coverH + 2);

  const pad = 90;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#e8b878';
  ctx.font = `700 30px ${sans}`;
  ctx.fillText(labels.kicker, pad, 560);
  ctx.fillStyle = '#fff4e3';
  ctx.font = `italic 600 96px ${serif}`;
  ctx.fillText(names, pad, 670, W - pad * 2);
  ctx.fillStyle = '#c4a9a4';
  ctx.font = `500 34px ${sans}`;
  ctx.fillText(date, pad, 730);

  // Cream card with the list
  const cardY = 800;
  const cardH = H - cardY - 190;
  ctx.fillStyle = '#fff4e3';
  ctx.beginPath();
  ctx.roundRect(pad - 30, cardY, W - (pad - 30) * 2, cardH, 40);
  ctx.fill();

  let y = cardY + 110;
  const textX = pad + 110;
  const maxW = W - textX - pad - 10;
  for (const l of lines) {
    if (y > cardY + cardH - 90) break;
    ctx.font = `64px ${sans}`;
    ctx.fillText(l.emoji, pad + 10, y + 6);
    ctx.fillStyle = '#7d2d43';
    ctx.font = `600 50px ${serif}`;
    ctx.fillText(l.title, textX, y, maxW);
    ctx.fillStyle = '#331c23';
    ctx.font = `500 36px ${sans}`;
    for (const part of wrap(ctx, l.result, maxW).slice(0, 2)) {
      y += 50;
      ctx.fillText(part, textX, y);
    }
    y += 100;
    ctx.fillStyle = '#331c23';
  }

  ctx.fillStyle = '#fff4e3';
  ctx.font = `italic 600 64px ${serif}`;
  ctx.textAlign = 'center';
  ctx.fillText('Wink', W / 2, H - 90);
  ctx.fillStyle = '#c4a9a4';
  ctx.font = `500 28px ${sans}`;
  ctx.fillText(labels.tagline, W / 2, H - 48);

  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob'))), 'image/png'));
}
