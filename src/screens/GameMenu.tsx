import type { GameId } from '../../shared/types.ts';
import { GAMES } from '../games/registry.ts';
import { useGame } from '../games/engine.tsx';

export function adultReady(players: { ageOk: boolean; boundariesSet: boolean }[]) {
  return players.every((p) => p.ageOk && p.boundariesSet);
}

export function GameMenu({ onAdult, onEditBoundaries }: { onAdult: (id: GameId) => void; onEditBoundaries: () => void }) {
  const { room, send } = useGame();
  const publicMode = room.settings.publicMode;
  return (
    <div className="stack">
      <h2>Во что играем?</h2>
      {GAMES.filter((g) => !(g.adult && publicMode)).map((g) => (
        g.id === 'date' ? (
          <button key={g.id} className="date-cover date-menu-cover" onClick={() => send(g.start(room))}>
            <span className="date-cover-copy">
              <span className="date-feature-title">{g.title}</span>
              <span>{g.short}</span>
              <span className="date-feature-action">Начать вечер <span aria-hidden="true">↗</span></span>
            </span>
          </button>
        ) : (
        <button
          key={g.id}
          className="game-tile"
          onClick={() => (g.adult && !adultReady(room.players) ? onAdult(g.id) : send(g.start(room)))}
        >
          <span className="emoji">{g.emoji}</span>
          <span>
            <b>
              {g.title} {g.adult && <span className="badge">18+</span>}
            </b>
            <span className="muted">{g.short}</span>
          </span>
        </button>
        )
      ))}
      {publicMode ? (
        <p className="muted center">Режим «на людях»: игры 18+ скрыты.</p>
      ) : (
        <button className="btn ghost small" onClick={onEditBoundaries}>
          Мои границы 18+
        </button>
      )}
    </div>
  );
}
