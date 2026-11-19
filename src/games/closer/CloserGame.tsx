import { CLOSER } from '../../content/closer.ts';
import { deckFor } from '../../content/stage.ts';
import { shuffled } from '../../lib/random.ts';
import { guarded, useGame } from '../engine.tsx';
import { useT } from '../../i18n/I18n.tsx';
import { Card } from '../../components/ui.tsx';

/** «Ближе»: one shared question card at a time, no points. Light cards come first, bolder ones later. */
export function CloserGame() {
  const { room, send } = useGame();
  const { t, tr } = useT();
  const r = room.game.round;
  const deck = deckFor(CLOSER, room.settings);
  // Shuffle within each spice level, then light → bold, so the talk warms up.
  const ordered = [1, 2, 3].flatMap((lvl) => shuffled(deck.filter((c) => (c.spice ?? 1) === lvl), room.game.seed + lvl));

  if (room.game.phase === 'results' || r >= ordered.length) {
    return (
      <Card className="center reveal-in final">
        <h2>{t('closer.final', { n: r })}</h2>
        <p className="muted">{t('closer.finalSub')}</p>
      </Card>
    );
  }

  const next = () => send(guarded(room, [{ type: 'patchGame', round: r + 1 }]));
  const finish = () => send(guarded(room, [{ type: 'patchGame', phase: 'results' }]));

  return (
    <div className="stack">
      <p className="muted center">{t('closer.hint')}</p>
      <Card className="center closer-card stage">
        <span className="date-kicker">{t('closer.n', { n: r + 1 })}</span>
        <h2 className="who-statement" key={r}>
          {tr(ordered[r])}
        </h2>
      </Card>
      <button className="btn" onClick={next}>
        {t('closer.next')}
      </button>
      <button className="btn ghost small" onClick={finish}>
        {t('closer.done')}
      </button>
    </div>
  );
}
