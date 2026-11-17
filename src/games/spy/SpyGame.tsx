import { useState } from 'react';
import type { PlayerId, RoomView } from '../../../shared/types.ts';
import { MISSIONS, type Mission } from '../../content/spy.ts';
import { forStage } from '../../content/stage.ts';
import { revealedValues, useGame } from '../engine.tsx';
import { Card, HandoffHint, Scores } from '../../components/ui.tsx';
import { useT } from '../../i18n/I18n.tsx';

/**
 * Data keys (game.data):
 *  cur:<pid>        number — current mission number of the player
 *  opts:<pid>:<n>   string[] — 4 mission ids (true + 3 decoys) shown to the guesser
 *  res:<pid>:<n>    MissionResult — set once; mission is closed
 * Secrets: spy:<pid>:<n> = { mission: id } (manual reveal)
 */
type MissionResult = { kind: 'done' } | { kind: 'guess'; pick: string } | { kind: 'skip' };

const POINTS = { done: 2, caught: 3, survived: 1 };
const byId = new Map(MISSIONS.map((m) => [m.id, m]));
const secretKey = (pid: PlayerId, n: number) => `spy:${pid}:${n}`;

function missionOf(room: RoomView, pid: PlayerId, n: number, viewer: PlayerId): Mission | undefined {
  const key = secretKey(pid, n);
  const own = pid === viewer ? (room.mine[key] as { mission: string } | undefined) : undefined;
  const rev = revealedValues<{ mission: string }>(room, key)?.[pid];
  const id = own?.mission ?? rev?.mission;
  return id ? byId.get(id) : undefined;
}

interface HistoryEntry {
  pid: PlayerId;
  n: number;
  res: MissionResult;
  mission?: Mission;
  caught: boolean;
}

export function spyScores(room: RoomView): { scores: Record<PlayerId, number>; history: HistoryEntry[] } {
  const scores: Record<PlayerId, number> = Object.fromEntries(room.players.map((p) => [p.id, 0]));
  const history: HistoryEntry[] = [];
  for (const [k, v] of Object.entries(room.game.data)) {
    if (!k.startsWith('res:')) continue;
    const [, pid, nStr] = k.split(':');
    const n = Number(nStr);
    const res = v as MissionResult;
    const rev = revealedValues<{ mission: string }>(room, secretKey(pid, n))?.[pid];
    const mission = rev ? byId.get(rev.mission) : undefined;
    const guesser = room.players.find((p) => p.id !== pid)?.id;
    let caught = false;
    if (res.kind === 'done') scores[pid] = (scores[pid] ?? 0) + POINTS.done;
    if (res.kind === 'guess' && rev) {
      caught = res.pick === rev.mission;
      if (caught && guesser) scores[guesser] = (scores[guesser] ?? 0) + POINTS.caught;
      if (!caught) scores[pid] = (scores[pid] ?? 0) + POINTS.survived;
    }
    history.push({ pid, n, res, mission, caught });
  }
  history.sort((a, b) => b.n - a.n);
  return { scores, history };
}

function usedMissionIds(room: RoomView): Set<string> {
  const used = new Set<string>();
  for (const [k, v] of Object.entries(room.game.data)) if (k.startsWith('opts:')) (v as string[]).forEach((id) => used.add(id));
  return used;
}

export function SpyGame() {
  const { room, me, partner, send } = useGame();
  const { t, tr } = useT();
  const [showMine, setShowMine] = useState(false);
  const [guessing, setGuessing] = useState(false);

  const myN = (room.game.data[`cur:${me.id}`] as number | undefined) ?? 0;
  const myRes = room.game.data[`res:${me.id}:${myN}`] as MissionResult | undefined;
  const myMission = myN ? missionOf(room, me.id, myN, me.id) : undefined;
  const pN = (room.game.data[`cur:${partner.id}`] as number | undefined) ?? 0;
  const pRes = room.game.data[`res:${partner.id}:${pN}`] as MissionResult | undefined;
  const pOpts = (room.game.data[`opts:${partner.id}:${pN}`] as string[] | undefined) ?? [];
  const { scores, history } = spyScores(room);

  function drawMission() {
    const used = usedMissionIds(room);
    const deck = forStage(MISSIONS, room.settings.stage);
    const pool = deck.filter((m) => !used.has(m.id));
    const source = pool.length >= 4 ? pool : deck;
    const shuffledPool = [...source].sort(() => Math.random() - 0.5);
    const mission = shuffledPool[0];
    const decoys = shuffledPool.slice(1, 4).map((m) => m.id);
    const opts = [mission.id, ...decoys].sort(() => Math.random() - 0.5);
    const n = myN + 1;
    send({
      type: 'batch',
      if: { gameId: 'spy', absent: [`cur:${me.id}:${n}:lock`] },
      actions: [
        { type: 'submitSecret', key: secretKey(me.id, n), value: { mission: mission.id }, reveal: 'manual' },
        { type: 'patchGame', data: { [`cur:${me.id}`]: n, [`opts:${me.id}:${n}`]: opts, [`cur:${me.id}:${n}:lock`]: true } },
      ],
    });
    setShowMine(true);
  }

  function closeMine(kind: 'done' | 'skip') {
    const resKey = `res:${me.id}:${myN}`;
    send({
      type: 'batch',
      if: { gameId: 'spy', absent: [resKey] },
      actions: [
        ...(kind === 'done' ? [{ type: 'reveal' as const, key: secretKey(me.id, myN) }] : []),
        { type: 'patchGame', data: { [resKey]: { kind } } },
      ],
    });
  }

  function guess(pick: string) {
    const resKey = `res:${partner.id}:${pN}`;
    send({
      type: 'batch',
      if: { gameId: 'spy', absent: [resKey] },
      actions: [
        { type: 'reveal', key: secretKey(partner.id, pN) },
        { type: 'patchGame', data: { [resKey]: { kind: 'guess', pick } } },
      ],
    });
    setGuessing(false);
  }

  const myActive = myN > 0 && !myRes;
  const partnerActive = pN > 0 && !pRes;

  return (
    <div className="stack">
      <Scores items={[{ label: me.name, value: scores[me.id] ?? 0 }, { label: partner.name, value: scores[partner.id] ?? 0 }]} />

      <Card>
        <h3>{t('spy.mine')}</h3>
        {myActive && myMission ? (
          <>
            <button className={`secret ${showMine ? 'open' : ''}`} onClick={() => setShowMine((s) => !s)}>
              {showMine ? tr(myMission.text) : t('spy.tap')}
            </button>
            <div className="row">
              <button className="btn" onClick={() => closeMine('done')}>
                {t('spy.done', { n: POINTS.done })}
              </button>
              <button className="btn ghost small" onClick={() => closeMine('skip')}>
                {t('spy.change')}
              </button>
            </div>
          </>
        ) : (
          <>
            {myRes && <MyResultNote res={myRes} room={room} n={myN} />}
            <button className="btn" onClick={drawMission}>
              {myN === 0 ? t('spy.get') : t('spy.new')}
            </button>
          </>
        )}
      </Card>

      <Card>
        <h3>{t('spy.catch', { name: partner.name })}</h3>
        {!partnerActive && <p className="muted">{t('spy.noActive', { name: partner.name })}</p>}
        {partnerActive && !guessing && (
          <>
            <p className="muted">{t('spy.suspect', { name: partner.name, caught: POINTS.caught, survived: POINTS.survived })}</p>
            <button className="btn" onClick={() => setGuessing(true)}>
              {t('spy.iKnow')}
            </button>
          </>
        )}
        {partnerActive && guessing && (
          <div className="stack">
            {pOpts.map((id) => (
              <button key={id} className="btn option" onClick={() => guess(id)}>
                {tr(byId.get(id)?.text ?? { ru: '', uk: '', en: '' })}
              </button>
            ))}
            <button className="btn ghost small" onClick={() => setGuessing(false)}>
              {t('c.cancel')}
            </button>
          </div>
        )}
      </Card>

      {history.length > 0 && (
        <Card>
          <h3>{t('spy.history')}</h3>
          <ul className="list">
            {history.map((h) => {
              const who = room.players.find((p) => p.id === h.pid)?.name ?? '?';
              const m = h.mission ? tr(h.mission.text) : '…';
              let label = '';
              if (h.res.kind === 'done') label = t('spy.hDone', { name: who, m });
              if (h.res.kind === 'skip') label = t('spy.hSkip', { name: who });
              if (h.res.kind === 'guess') label = t(h.caught ? 'spy.hCaught' : 'spy.hSurvived', { name: who, m });
              return <li key={`${h.pid}:${h.n}`}>{label}</li>;
            })}
          </ul>
        </Card>
      )}
      <HandoffHint />
    </div>
  );
}

function MyResultNote({ res, room, n }: { res: MissionResult; room: RoomView; n: number }) {
  const { me } = useGame();
  const { t } = useT();
  if (res.kind === 'done') return <p className="ok">{t('spy.counted', { n: POINTS.done })}</p>;
  if (res.kind === 'skip') return <p className="muted">{t('spy.changed')}</p>;
  const rev = revealedValues<{ mission: string }>(room, secretKey(me.id, n))?.[me.id];
  const caught = rev?.mission === res.pick;
  return caught ? <p className="warn">{t('spy.caught')}</p> : <p className="ok">{t('spy.survived', { n: POINTS.survived })}</p>;
}
