import { useState } from 'react';
import { CUSTOM_STAKE, currentStake, stakesFor } from '../content/stakes.ts';
import { chemistryTier, eveningScore } from '../games/evening.ts';
import { useGame } from '../games/engine.tsx';
import { useT } from '../i18n/I18n.tsx';
import { Sheet } from '../components/ui.tsx';

/** The stake as one line in the viewer's language (a typed stake is shown as typed). */
export function useStakeText() {
  const { room } = useGame();
  const { tr } = useT();
  const stake = currentStake(room.settings);
  return stake ? { emoji: stake.emoji, what: typeof stake.text === 'string' ? stake.text : tr(stake.text) } : null;
}

/** Top of the game menu: what's at stake, evening points (👑) and chemistry (💞) so far. */
export function EveningBoard({ onEvening }: { onEvening: () => void }) {
  const { room } = useGame();
  const { t } = useT();
  const [picking, setPicking] = useState(false);
  const stake = useStakeText();
  const score = eveningScore(room.players, room.log);
  const [a, b] = room.players;

  return (
    <section className="board" aria-label={t('stake.kicker')}>
      <div className="board-stake">
        <span className="board-kicker">{t('stake.kicker')}</span>
        {stake ? (
          <p className="board-stake-text">
            <span className="board-stake-emoji" aria-hidden="true">
              {stake.emoji}
            </span>
            {t('stake.loserDoes', { what: stake.what })}
          </p>
        ) : (
          <p className="muted">{t('stake.empty')}</p>
        )}
        <button className={stake ? 'link board-change' : 'btn small board-pick'} onClick={() => setPicking(true)}>
          {stake ? t('stake.change') : `🎯 ${t('stake.pick')}`}
        </button>
      </div>

      {score.games > 0 && a && b && (
        <>
          <div className="board-score" role="group" aria-label={t('board.points')}>
            <span className={`board-side${score.leader === a.id ? ' lead' : ''}`}>
              <span className="board-name">{a.name}</span>
              <b>👑 {score.crowns[a.id]}</b>
            </span>
            <span className="board-vs" aria-hidden="true">
              :
            </span>
            <span className={`board-side right${score.leader === b.id ? ' lead' : ''}`}>
              <b>{score.crowns[b.id]} 👑</b>
              <span className="board-name">{b.name}</span>
            </span>
          </div>
          <div className="board-chem">
            <span className="board-chem-label">💞 {t('board.chem')}</span>
            {score.chemistry === null ? (
              <span className="muted small-text">{t('board.chemLater')}</span>
            ) : (
              <>
                <span className="chem-track" aria-hidden="true">
                  <span className="chem-bar" style={{ transform: `scaleX(${score.chemistry / 100})` }} />
                </span>
                <b className="chem-pct">{score.chemistry}%</b>
              </>
            )}
          </div>
          {score.chemistry !== null && <p className="board-tier">{t(`chem.${chemistryTier(score.chemistry)}`)}</p>}
          <button className="btn home-invite" onClick={onEvening}>
            {t('board.finish')} · {score.games}
          </button>
        </>
      )}
      {picking && <StakeSheet onClose={() => setPicking(false)} />}
    </section>
  );
}

/** List of stakes that fit the evening, plus a stake of your own. */
function StakeSheet({ onClose }: { onClose: () => void }) {
  const { room, send } = useGame();
  const { t, tr } = useT();
  const current = room.settings.stake;
  const [custom, setCustom] = useState(current === CUSTOM_STAKE ? (room.settings.stakeText ?? '') : '');
  const pick = (stake: string | null) => {
    send({ type: 'setSettings', stake });
    onClose();
  };

  return (
    <Sheet title={t('stake.title')} onClose={onClose}>
      <p className="muted">{t('stake.hint')}</p>
      <div className="stake-list" role="radiogroup" aria-label={t('stake.title')}>
        {stakesFor(room.settings).map((s) => (
          <button key={s.id} role="radio" aria-checked={current === s.id} className={`stake-option${current === s.id ? ' on' : ''}`} onClick={() => pick(s.id)}>
            <span aria-hidden="true">{s.emoji}</span>
            {tr(s.text)}
          </button>
        ))}
      </div>
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault();
          const text = custom.trim();
          if (!text) return;
          send({ type: 'setSettings', stake: CUSTOM_STAKE, stakeText: text });
          onClose();
        }}
      >
        <input value={custom} onChange={(e) => setCustom(e.target.value)} placeholder={t('stake.customPh')} maxLength={60} aria-label={t('stake.custom')} />
        <button className="btn" type="submit" disabled={!custom.trim()}>
          {t('stake.save')}
        </button>
      </form>
      {current && (
        <button className="btn ghost small" onClick={() => pick(null)}>
          {t('stake.none')}
        </button>
      )}
    </Sheet>
  );
}
