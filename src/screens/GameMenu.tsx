import { Fragment, useState } from 'react';
import type { GameId, Spice, Stage } from '../../shared/types.ts';
import { effectiveSpice } from '../content/stage.ts';
import { Sheet } from '../components/ui.tsx';
import { GAMES, gameKeys } from '../games/registry.ts';
import { LangSwitch, useT } from '../i18n/I18n.tsx';
import { useGame } from '../games/engine.tsx';
import { EveningBoard } from './EveningBoard.tsx';
import { GameArt, hasGameArt } from '../art/GameArt.tsx';

export function adultReady(players: { ageOk: boolean; boundariesSet: boolean }[]) {
  return players.every((p) => p.ageOk && p.boundariesSet);
}

export function GameMenu({ onAdult, onEditBoundaries, onEvening }: { onAdult: (id: GameId) => void; onEditBoundaries: () => void; onEvening: () => void }) {
  const { room, send } = useGame();
  const { t } = useT();
  const publicMode = room.settings.publicMode;
  const stage = room.settings.stage;
  const [changing, setChanging] = useState<'stage' | 'spice' | null>(null);
  const pick = (s: Stage) => (send({ type: 'setSettings', stage: s }), setChanging(null));
  const pickSpice = (s: Spice) => (send({ type: 'setSettings', spice: s }), setChanging(null));
  const spice = effectiveSpice(room.settings);

  // First visit: ask how well they know each other before showing games, so every deck fits.
  if (!stage)
    return (
      <div className="stack">
        <h2 className="menu-title">{t('stage.title')}</h2>
        <p className="muted">{t('stage.hint')}</p>
        <Picker kind="stage" onPick={pick} />
      </div>
    );

  return (
    <div className="stack">
      <h2 className="menu-title">{t('menu.title')}</h2>
      <div className="chip-row">
        <button className="stage-chip" onClick={() => setChanging('stage')} aria-label={`${t('stage.title')}: ${t(`stage.${stage}`)}`}>
          <span aria-hidden="true">{EMOJI.stage[stage]}</span>
          <b>{t(`stage.${stage}`)}</b>
        </button>
        <button className="stage-chip" onClick={() => setChanging('spice')} aria-label={`${t('spice.title')}: ${t(`spice.${spice}`)}`}>
          <span aria-hidden="true">{EMOJI.spice[spice]}</span>
          <b>{t(`spice.${spice}`)}</b>
        </button>
      </div>
      {changing === 'stage' && (
        <Sheet title={t('stage.title')} onClose={() => setChanging(null)}>
          <Picker kind="stage" value={stage} onPick={pick} />
        </Sheet>
      )}
      {changing === 'spice' && (
        <Sheet title={t('spice.title')} onClose={() => setChanging(null)}>
          <p className="muted">{t('spice.hint')}</p>
          <Picker kind="spice" value={spice} locked={stage === 1 ? 3 : undefined} onPick={pickSpice} />
          {stage === 1 && <p className="muted small-text">{t('spice.locked')}</p>}
        </Sheet>
      )}
      <EveningBoard onEvening={onEvening} />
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
              {hasGameArt(g.id) ? <GameArt id={g.id} className="tile-art" /> : <span className="emoji">{g.emoji}</span>}
              <span>
                <b>
                  {t(gameKeys(g.id).title)} {g.adult && <span className="badge">18+</span>}
                </b>
                <span className="muted">{t(gameKeys(g.id).short)}</span>
              </span>
              {g.scoring && (
                <span className="tile-mark" role="img" aria-label={t(g.scoring === 'crown' ? 'menu.crown' : 'menu.chem')} title={t(g.scoring === 'crown' ? 'menu.crown' : 'menu.chem')}>
                  {g.scoring === 'crown' ? '👑' : '💞'}
                </span>
              )}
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

const EMOJI = { stage: { 1: '🌱', 2: '🌷', 3: '💞' }, spice: { 1: '🍃', 2: '🌶️', 3: '🔥' } } as const;

/** Three big options for the stage or the spice level; `locked` greys one out. */
function Picker<K extends 'stage' | 'spice'>({ kind, value, locked, onPick }: { kind: K; value?: 1 | 2 | 3; locked?: 1 | 2 | 3; onPick: (v: 1 | 2 | 3) => void }) {
  const { t } = useT();
  return (
    <div className="stack" role="radiogroup" aria-label={t(`${kind}.title`)}>
      {([1, 2, 3] as const).map((v) => (
        <button key={v} role="radio" aria-checked={value === v} disabled={locked === v} className={`game-tile${value === v ? ' on' : ''}`} onClick={() => onPick(v)}>
          <span className="emoji">{EMOJI[kind][v]}</span>
          <span>
            <b>{t(`${kind}.${v}`)}</b>
            <span className="muted">{t(`${kind}.${v}sub`)}</span>
          </span>
        </button>
      ))}
    </div>
  );
}
