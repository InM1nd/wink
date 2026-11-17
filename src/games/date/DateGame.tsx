import { useState } from 'react';
import { Burst, HandoffHint } from '../../components/ui.tsx';
import { useT } from '../../i18n/I18n.tsx';
import { DATE_MISSIONS } from '../../content/date.ts';
import { hasSubmitted, myValue, revealedValues, useGame } from '../engine.tsx';
import { dateMissionIndex, dateQuestion, dateSecretKey, revealDateMissions, saveDateSecret } from './logic.ts';

export function DateGame() {
  const { room, me, partner } = useGame();
  const { t } = useT();
  const seed = room.game.seed;
  const subject = room.players[0];
  const subjectTurn = me.id === subject.id;
  const predictor = subjectTurn ? partner : me;

  return (
    <div className="date-game">
      <header className="date-cover">
        <div className="date-cover-copy">
          <p className="date-kicker">{t('date.kicker')}</p>
          <h1>{t('g.date.title')}</h1>
          <p>{t('date.lead')}</p>
        </div>
      </header>
      <MissionCard key={seed} />
      <QuickCard key={seed} subjectName={subject.name} predictorName={predictor.name} subjectTurn={subjectTurn} />
      <HandoffHint />
    </div>
  );
}

function MissionCard() {
  const { room, me, partner, send, local } = useGame();
  const { t, tr } = useT();
  const key = dateSecretKey(room.game.seed, 'mission');
  const values = revealedValues<number | null>(room, key);
  const [showMine, setShowMine] = useState(false);
  const [confirmReveal, setConfirmReveal] = useState(false);
  const mine = myValue<number | null>(room, key, me.id);
  const ownReady = hasSubmitted(room, key, me.id);
  const partnerReady = hasSubmitted(room, key, partner.id);
  const reveal = revealDateMissions(room);
  const save = (value: number | null) => send(saveDateSecret(room, me.id, 'mission', value));

  return (
    <section className="date-card date-mission" aria-labelledby="date-mission-title">
      <p className="date-kicker">{t('date.bg')}</p>
      <h2 id="date-mission-title">{t('date.missions')}</h2>
      {values ? (
        <div className="date-results date-reveal" aria-live="polite">
          {room.players.map((p) => (
            <div key={p.id} className="date-result">
              <span>{p.name}</span>
              <p>{values[p.id] === null ? t('date.noMission') : tr(DATE_MISSIONS[values[p.id] as number])}</p>
            </div>
          ))}
          <p>{t('date.suspect')}</p>
        </div>
      ) : (
        <>
          {!ownReady && (
            <>
              <p>{t('date.missionLead')}</p>
              <button className="date-action" onClick={() => {
                setShowMine(true);
                save(dateMissionIndex(me.id === room.players[0].id));
              }}>{t('date.open')}</button>
              <button className="date-text" onClick={() => save(null)}>{t('date.skipMission')}</button>
            </>
          )}
          {ownReady && (
            <>
              {typeof mine === 'number' ? (
                <>
                  {showMine && <p className="date-envelope">{tr(DATE_MISSIONS[mine])}</p>}
                  <button className="date-text" aria-expanded={showMine} onClick={() => setShowMine(!showMine)}>
                    {showMine ? t('date.hide') : t('date.peek')}
                  </button>
                </>
              ) : <p>{t('date.skipped')}</p>}
              {!partnerReady && (
                <p className="date-note" role="status">
                  {local ? t('date.passSecond') : t('date.partnerNotOpened', { name: partner.name })}
                </p>
              )}
            </>
          )}
          {reveal && (confirmReveal ? (
            <>
              <p>{t('date.revealQ')}</p>
              <button className="date-action" onClick={() => send(reveal)}>{t('date.revealBoth')}</button>
              <button className="date-text" onClick={() => setConfirmReveal(false)}>{t('date.tooEarly')}</button>
            </>
          ) : (
            <button className="date-action date-outline" onClick={() => setConfirmReveal(true)}>{t('date.readyCards')}</button>
          ))}
        </>
      )}
    </section>
  );
}

function QuickCard({ subjectName, predictorName, subjectTurn }: { subjectName: string; predictorName: string; subjectTurn: boolean }) {
  const { room, me, partner, send, local } = useGame();
  const { t, tr } = useT();
  const question = dateQuestion(room.game.seed, room.settings.stage);
  const key = dateSecretKey(room.game.seed, 'quick');
  const values = revealedValues<number>(room, key);
  const submitted = hasSubmitted(room, key, me.id);
  const [expanded, setExpanded] = useState(false);
  const subjectId = subjectTurn ? me.id : partner.id;
  const predictorId = subjectTurn ? partner.id : me.id;
  const hasAnswer = hasSubmitted(room, key, partner.id);

  return (
    <section className="date-card date-quick" aria-labelledby="date-quick-title">
      <p className="date-kicker">{t('date.quickKicker')}</p>
      <h2 id="date-quick-title">{t('date.quickTitle')}</h2>
      {values ? (
        <div className="date-results date-reveal" aria-live="polite">
          {values[subjectId] === values[predictorId] && <Burst />}
          <p className="date-result-title">{values[subjectId] === values[predictorId] ? t('date.bullseye') : t('date.twist')}</p>
          <div className="date-result">
            <span>{t('date.answer', { name: subjectName })}</span>
            <p>{tr(question.options[values[subjectId]])}</p>
          </div>
          <div className="date-result">
            <span>{t('date.guess', { name: predictorName })}</span>
            <p>{tr(question.options[values[predictorId]])}</p>
          </div>
          <p>{t('date.discuss')}</p>
        </div>
      ) : submitted ? (
        <p className="date-note" role="status">{local ? t('date.acceptedLocal') : t('date.accepted')}</p>
      ) : expanded || hasAnswer ? (
        <>
          <p className="date-note">{subjectTurn ? t('date.pickSelf') : t('date.imagine', { name: subjectName })}</p>
          <h3>{tr(question.prompt)}</h3>
          <div className="date-options">
            {question.options.map((option, i) => (
              <button className="date-option" key={i} onClick={() => send(saveDateSecret(room, me.id, 'quick', i))}>{tr(option)}</button>
            ))}
          </div>
          {expanded && !hasAnswer && <button className="date-text" onClick={() => setExpanded(false)}>{t('date.collapse')}</button>}
        </>
      ) : (
        <>
          <p>{t('date.quickLead')}</p>
          <button className="date-action" onClick={() => setExpanded(true)}>{t('date.play')}</button>
        </>
      )}
    </section>
  );
}
