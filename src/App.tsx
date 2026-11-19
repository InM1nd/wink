import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import type { GameId } from '../shared/types.ts';
import { LocalTransport, type Transport, type TransportState } from './net/transport.ts';
import { RealtimeTransport, hostStateKey, loadHostedRoom, pruneHostedRooms, type KV } from './net/realtime.ts';
import { getBusFactory, isOnlineConfigured } from './net/config.ts';
import { getName, getPlayerId } from './lib/storage.ts';
import { makeRoomCode, normalizeCode } from '../shared/room.ts';
import { Home, type HomeChoice } from './screens/Home.tsx';
import { Lobby } from './screens/Lobby.tsx';
import { GameMenu, adultReady } from './screens/GameMenu.tsx';
import { AdultSetup } from './screens/AdultSetup.tsx';
import { GameContext, type GameCtx } from './games/engine.tsx';
import { gameById } from './games/registry.ts';
import { Card, Sheet } from './components/ui.tsx';
import { decodeInvite, decodeReply, type Invite } from './invite/invite.ts';
import { isShortCode } from './invite/store.ts';
import { gameStats, summarize } from './games/summaries.ts';
import { encodeSummary } from './games/summaryCodec.ts';
import { useT } from './i18n/I18n.tsx';
import { gameKeys } from './games/registry.ts';
import { useBackLayer, useScrollTop } from './lib/back.ts';
import { useWakeLock } from './lib/wakeLock.ts';
import { withViewTransition } from './lib/viewTransition.ts';
import { ShareResult } from './components/ShareResult.tsx';
import { GameArt, hasGameArt } from './art/GameArt.tsx';
import type { RoomState, RoomView } from '../shared/types.ts';

/** Game, phase and round: when this changes the screen is a new "scene" and cross-fades in. */
const sceneOf = (v: RoomView | null) => (v ? `${v.game.id}|${v.game.phase}|${v.game.round}` : '');

// Screens most visits never open load on demand (games are lazy in registry.ts).
const InviteBuilder = lazy(() => import('./screens/InviteBuilder.tsx').then((m) => ({ default: m.InviteBuilder })));
const InviteView = lazy(() => import('./screens/InviteView.tsx').then((m) => ({ default: m.InviteView })));
const InviteByCode = lazy(() => import('./screens/InviteView.tsx').then((m) => ({ default: m.InviteByCode })));
const ReplyView = lazy(() => import('./screens/InviteReply.tsx').then((m) => ({ default: m.ReplyView })));
const EveningCard = lazy(() => import('./screens/EveningCard.tsx').then((m) => ({ default: m.EveningCard })));

/** Shown for the split second a lazy chunk loads. */
function Loading() {
  return <div className="screen" aria-busy="true" />;
}

const browserKV: KV = {
  get: (k) => localStorage.getItem(k),
  set: (k, v) => {
    try {
      localStorage.setItem(k, v);
    } catch {
      // Quota: drop every other saved host room (keep the one being written) and try once more.
      try {
        const keep = k.startsWith(hostStateKey('')) ? k.slice(hostStateKey('').length) : undefined;
        pruneHostedRooms(localStorage, Date.now(), { maxCount: 0, keep });
        localStorage.setItem(k, v);
      } catch {
        /* still full or storage blocked */
      }
    }
  },
};

// Old hosted rooms are useless after a week; clean them up once per page load.
try {
  pruneHostedRooms(localStorage, Date.now());
} catch {
  /* storage blocked */
}

/** One-phone game survives a reload / the phone killing the tab. */
const LOCAL_KEY = 'cg:localRoom';
export function loadLocalRoom(): RoomState | null {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    const room = raw ? (JSON.parse(raw) as RoomState) : null;
    return room && room.code === 'LOCAL' && room.players.length === 2 ? room : null;
  } catch {
    return null;
  }
}
const saveLocalRoom = (room: RoomState) => browserKV.set(LOCAL_KEY, JSON.stringify(room));

function codeFromPath(): string | undefined {
  const m = location.pathname.match(/^\/r\/([A-Za-z0-9]+)/);
  return m ? normalizeCode(m[1]) : undefined;
}

function replyFromPath() {
  const m = location.pathname.match(/^\/a\/([A-Za-z0-9_-]+)/);
  return m ? decodeReply(m[1]) : null;
}

/** `/i/<CODE>` = short link (loaded from the server), `/i/<long token>` = self-contained invite. */
function inviteFromPath(): { code: string } | { invite: Invite } | null {
  const m = location.pathname.match(/^\/i\/([A-Za-z0-9_-]+)/);
  if (!m) return null;
  if (isShortCode(m[1])) return { code: m[1].toUpperCase() };
  const invite = decodeInvite(m[1]);
  return invite ? { invite } : null;
}

export function App() {
  const { t } = useT();
  const [transport, setTransport] = useState<Transport | null>(null);
  const [invite, setInvite] = useState(inviteFromPath);
  const [reply, setReply] = useState(replyFromPath);
  const [building, setBuilding] = useState<false | { draft?: Partial<Invite>; step?: number }>(false);
  const [homeError, setHomeError] = useState<string>();
  const presetCode = codeFromPath();

  // Opening /r/CODE with a known name joins straight away.
  useEffect(() => {
    if (presetCode && getName() && !transport && isOnlineConfigured()) start({ kind: 'join', name: getName(), code: presetCode });
  }, []);

  function start(c: HomeChoice) {
    setHomeError(undefined);
    if (c.kind === 'local') return setTransport(new LocalTransport(c.names, { persist: saveLocalRoom }));
    if (c.kind === 'resume') {
      const saved = loadLocalRoom();
      return saved && setTransport(new LocalTransport(['', ''], { saved, persist: saveLocalRoom }));
    }
    const bus = getBusFactory();
    if (!bus) return setHomeError(t('err.offline'));
    const playerId = getPlayerId();
    const code = c.kind === 'join' ? c.code : makeRoomCode();
    // Re-opening a room I host (state saved on this phone) makes me the host again.
    const role = c.kind === 'create' || loadHostedRoom(browserKV, code, playerId) ? 'host' : 'guest';
    if (location.pathname !== `/r/${code}`) history.replaceState(null, '', `/r/${code}`);
    setTransport(new RealtimeTransport({ role, code, playerId, name: c.name, bus, kv: browserKV }));
  }

  function leave(error?: string) {
    transport?.close();
    setTransport(null);
    setHomeError(error);
    if (transport instanceof RealtimeTransport) history.replaceState(null, '', '/');
  }

  const home = () => (history.replaceState(null, '', '/'), setInvite(null), setReply(null), setBuilding(false));
  useBackLayer(!!transport, () => leave());
  useBackLayer(!transport && building !== false, () => setBuilding(false));
  useScrollTop(`${!!transport}${building !== false}${!!invite}${!!reply}`);
  if (!transport && building)
    return (
      <Suspense fallback={<Loading />}>
        <InviteBuilder
          from={getName()}
          draft={building.draft}
          startStep={building.step}
          onBack={home}
          onOpenReply={(r) => (setBuilding(false), setReply(r))}
        />
      </Suspense>
    );
  if (!transport && reply)
    return (
      <Suspense fallback={<Loading />}>
        <ReplyView reply={reply} onHome={home} onReinvite={(draft) => (history.replaceState(null, '', '/'), setReply(null), setBuilding({ draft, step: 3 }))} />
      </Suspense>
    );
  if (!transport && invite)
    return (
      <Suspense fallback={<Loading />}>
        {'code' in invite ? <InviteByCode code={invite.code} onHome={home} /> : <InviteView inv={invite.invite} onHome={home} />}
      </Suspense>
    );
  const saved = !transport ? loadLocalRoom() : null;
  if (!transport)
    return <Home resume={saved ? saved.players.map((p) => p.name).join(' & ') : undefined} onInvite={() => setBuilding({})} onChoose={start} presetCode={presetCode} error={homeError} online={isOnlineConfigured()} />;
  return <Room transport={transport} onLeave={leave} />;
}

function Room({ transport, onLeave }: { transport: Transport; onLeave: (error?: string) => void }) {
  const [state, setState] = useState<TransportState>({ status: 'connecting', view: null, clockOffset: 0, error: null, waitingForHost: false });
  const [handoffTo, setHandoffTo] = useState<string | null>(null);
  const [adultFor, setAdultFor] = useState<GameId | 'edit' | null>(null);
  const [showRules, setShowRules] = useState(false);
  const [evening, setEvening] = useState(false);
  const { t, tl, terr } = useT();
  const sceneRef = useRef<string | null>(null);
  useEffect(
    () =>
      transport.subscribe((s) => {
        const scene = sceneOf(s.view);
        const changed = sceneRef.current !== null && scene !== sceneRef.current;
        sceneRef.current = scene;
        if (changed) withViewTransition(() => setState(s));
        else setState(s);
      }),
    [transport],
  );
  // Screen stays on in a room: a locked host phone freezes the game for both.
  useWakeLock(true);

  const room = state.view;
  const viewer = transport.viewer();
  const me = room?.players.find((p) => p.id === viewer);
  const partner = room?.players.find((p) => p.id !== viewer);
  const send = transport.send.bind(transport);
  const gameId = room?.game.id ?? null;
  // Rules open the first time a game is played on this phone, collapsed afterwards.
  useEffect(() => {
    if (!gameId) return;
    const key = `cg:rulesSeen:${gameId}`;
    setShowRules(!localStorage.getItem(key));
    browserKV.set(key, '1');
  }, [gameId]);
  useScrollTop(`${gameId}${evening}${adultFor}${handoffTo}`);
  // Phone back: close the inner screen (18+ setup, evening card, game) before leaving the room.
  useBackLayer(!!gameId || evening || !!adultFor, () => {
    if (adultFor) setAdultFor(null);
    else if (evening) setEvening(false);
    else if (room?.game.id) exitGameRef.current();
  });
  const exitGameRef = useRef(() => {});

  const ctx: GameCtx | null = useMemo(() => {
    if (!room || !me || !partner) return null;
    return {
      room,
      me,
      partner,
      send,
      now: () => Date.now() + state.clockOffset,
      local: transport.local,
      handoff: () => {
        if (transport instanceof LocalTransport) {
          transport.switchViewer();
          withViewTransition(() => setHandoffTo(transport.viewer()));
        }
      },
    };
  }, [room, me, partner, state.clockOffset, transport]);

  if (state.error && (state.error.code === 'room_full' || state.error.code === 'code_taken')) {
    return (
      <div className="screen stack center">
        <p className="warn">{terr(state.error)}</p>
        <button className="btn" onClick={() => onLeave()}>
          {t('c.home')}
        </button>
      </div>
    );
  }
  if (!room || !me)
    return (
      <div className="screen stack center">
        <p className="muted">{t('room.connecting', { code: transport instanceof RealtimeTransport ? transport.code : '' })}</p>
        {state.waitingForHost && <p className="muted">{t('room.hostAway')}</p>}
        <button className="btn ghost small" onClick={() => onLeave()}>
          {t('c.home')}
        </button>
      </div>
    );

  if (handoffTo) {
    const name = room.players.find((p) => p.id === handoffTo)?.name;
    return (
      <div className="screen handoff">
        <p>{t('room.passPhone')}</p>
        <h1>{name}</h1>
        <button className="btn" onClick={() => withViewTransition(() => setHandoffTo(null))}>
          {t('room.iAm', { name: name ?? '' })}
        </button>
      </div>
    );
  }

  const game = gameById(room.game.id);
  // Leaving a game writes its summary to the evening log (same batch, so it lands once).
  const exitGame = () => {
    const parts = summarize(room);
    const stats = gameStats(room) ?? undefined;
    send({ type: 'batch', actions: [...(parts ? [{ type: 'logGame' as const, result: encodeSummary(parts), stats }] : []), { type: 'selectGame', gameId: null }] });
  };
  exitGameRef.current = exitGame;
  const publicMode = room.settings.publicMode;
  let content;
  if (!ctx) content = <Lobby room={room} />;
  else if (adultFor) {
    content = (
      <AdultSetup
        onCancel={() => setAdultFor(null)}
        onDone={() => {
          const g = adultFor !== 'edit' ? gameById(adultFor) : undefined;
          setAdultFor(null);
          if (g) send(g.start(room));
        }}
      />
    );
  } else if (!game && evening) {
    content = <EveningCard room={room} onBack={() => withViewTransition(() => setEvening(false))} />;
  } else if (!game) {
    content = (
      <GameMenu
        onAdult={(id) => withViewTransition(() => setAdultFor(id))}
        onEditBoundaries={() => withViewTransition(() => setAdultFor('edit'))}
        onEvening={() => withViewTransition(() => setEvening(true))}
      />
    );
  } else if (game.adult && publicMode) {
    content = (
      <Card className="center">
        <p>{t('room.publicHidden')}</p>
        <button className="btn" onClick={() => send({ type: 'setSettings', publicMode: false })}>
          {t('room.showAgain')}
        </button>
      </Card>
    );
  } else if (game.adult && !adultReady(room.players)) {
    content = (
      <Card className="center">
        <p>{t('room.adultNeeded')}</p>
        <button className="btn" onClick={() => setAdultFor(game.id)}>
          {t('room.setup')}
        </button>
      </Card>
    );
  } else if (game.id === 'date') {
    content = <game.Component />;
  } else {
    content = (
      <>
        <div className="game-head">
          <h2 className="game-title">
            {hasGameArt(game.id) ? <GameArt id={game.id} className="head-art" /> : game.emoji} {t(gameKeys(game.id).title)}
          </h2>
          <button className="icon-btn" onClick={() => setShowRules(true)} aria-label={t('c.rules')}>
            ?
          </button>
        </div>
        {showRules && (
          <Sheet title={t('c.rules')} onClose={() => setShowRules(false)}>
            <GameArt id={game.id} className="sheet-art" />
            <ul className="rules">{tl(gameKeys(game.id).rules).map((r) => <li key={r}>{r}</li>)}</ul>
            <button className="btn" onClick={() => setShowRules(false)}>
              {t('c.gotIt')}
            </button>
          </Sheet>
        )}
        <div className="game-body">
          <game.Component />
        </div>
        {room.game.phase === 'results' && <ShareResult room={room} />}
      </>
    );
  }

  return (
    <div className={`screen room${game ? ' in-game' : ''}`}>
      <header className="topbar">
        <button className="back-btn" onClick={() => (adultFor ? setAdultFor(null) : game ? exitGame() : evening ? setEvening(false) : onLeave())}>
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {game || evening || adultFor ? t('c.games') : t('c.exit')}
        </button>
        <span className="room-code">
          {transport.local ? (
            <>
              <span className="muted">{t('room.watching')}</span> {me.name}
            </>
          ) : (
            <>
              {room.code}
              <i className={`dot ${state.status}`} aria-label={state.status === 'online' ? t('room.online') : t('room.offline')} />
            </>
          )}
        </span>
        <button
          className={`public-toggle${publicMode ? ' on' : ''}`}
          aria-pressed={publicMode}
          aria-label={t('room.publicToggle')}
          onClick={() => send({ type: 'setSettings', publicMode: !publicMode })}
        >
          🙈
        </button>
      </header>
      {state.status !== 'online' && !transport.local && <p className="banner">{t('room.reconnecting')}</p>}
      {state.waitingForHost && <p className="banner">{t('room.waitHost', { name: partner?.name ?? t('room.host') })}</p>}
      {!state.waitingForHost && partner && !partner.connected && !transport.local && <p className="banner">{t('room.partnerOffline', { name: partner.name })}</p>}
      {state.error && state.error.message && <p className="banner">{terr(state.error)}</p>}
      <main className="stack fade-in" key={gameId ?? 'menu'}>
        <Suspense fallback={<p className="muted center" aria-busy="true">…</p>}>
          {ctx ? <GameContext.Provider value={ctx}>{content}</GameContext.Provider> : content}
        </Suspense>
      </main>
    </div>
  );
}
