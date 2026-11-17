import { Fragment } from 'react';
import type { GameId } from '../../shared/types.ts';
import { GAMES, gameKeys } from '../games/registry.ts';
import { LangSwitch, useT } from '../i18n/I18n.tsx';
import { useGame } from '../games/engine.tsx';

export function adultReady(players: { ageOk: boolean; boundariesSet: boolean }[]) {
  return players.every((p) => p.ageOk && p.boundariesSet);
}

export function GameMenu({ onAdult, onEditBoundaries, onEvening }: { onAdult: (id: GameId) => void; onEditBoundaries: () => void; onEvening: () => void }) {
  const { room, send } = useGame();
  const { t } = useT();
  const publicMode = room.settings.publicMode;
  return (
    <div className="stack">
      <h2 className="menu-title">{t('menu.title')}</h2>
      {room.log.length > 0 && (
        <button className="btn home-invite" onClick={onEvening}>
          {t('menu.evening', { n: room.log.length })}
        </button>
      )}
      {GAMES.filter((g) => !(g.adult && publicMode)).map((g, i, list) => (
        <Fragment key={g.id}>
          {g.adult && !list[i - 1]?.adult && <p className="section-label">{t('menu.adult')}</p>}
          {g.id === 'date' ? (
            <button className="date-cover date-menu-cover" onClick={() => send(g.start(room))}>
              <span className="date-cover-copy">
                <span className="date-feature-title">{t(gameKeys(g.id).title)}</span>
                <span>{t(gameKeys(g.id).short)}</span>
                <span className="date-feature-action">{t('menu.startEvening')} <span aria-hidden="true">↗</span></span>
              </span>
            </button>
          ) : (
            <button
              className="game-tile"
              onClick={() => (g.adult && !adultReady(room.players) ? onAdult(g.id) : send(g.start(room)))}
            >
              <span className="emoji">{g.emoji}</span>
              <span>
                <b>
                  {t(gameKeys(g.id).title)} {g.adult && <span className="badge">18+</span>}
                </b>
                <span className="muted">{t(gameKeys(g.id).short)}</span>
              </span>
            </button>
          )}
        </Fragment>
      ))}
      {publicMode ? (
        <p className="muted center">{t('menu.publicNote')}</p>
      ) : (
        <button className="btn ghost small" onClick={onEditBoundaries}>
          {t('menu.boundaries')}
        </button>
      )}
      <div className="center-row">
        <LangSwitch />
      </div>
    </div>
  );
}
