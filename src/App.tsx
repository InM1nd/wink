import { useEffect, useMemo, useRef, useState } from 'react';
import type { GameId } from '../shared/types.ts';
import { LocalTransport, type Transport, type TransportState } from './net/transport.ts';
import { RealtimeTransport, loadHostedRoom, type KV } from './net/realtime.ts';
import { getBusFactory, isOnlineConfigured } from './net/config.ts';
import { getName, getPlayerId } from './lib/storage.ts';
import { makeRoomCode, normalizeCode } from '../shared/room.ts';
import { Home, type HomeChoice } from './screens/Home.tsx';
import { Lobby } from './screens/Lobby.tsx';
import { GameMenu, adultReady } from './screens/GameMenu.tsx';
import { AdultSetup } from './screens/AdultSetup.tsx';
import { GameContext, type GameCtx } from './games/engine.tsx';
import { gameById } from './games/registry.ts';
import { Card } from './components/ui.tsx';
import { decodeInvite, decodeReply, type Invite } from './invite/invite.ts';
import { InviteBuilder } from './screens/InviteBuilder.tsx';
import { InviteView } from './screens/InviteView.tsx';
import { ReplyView } from './screens/InviteReply.tsx';
import { EveningCard } from './screens/EveningCard.tsx';
import { summarize } from './games/summaries.ts';
import { useBackLayer, useScrollTop } from './lib/back.ts';
import type { RoomState } from '../shared/types.ts';

const browserKV: KV = {
  get: (k) => localStorage.getItem(k),
  set: (k, v) => {
    try {
      localStorage.setItem(k, v);
    } catch {
      /* quota */
    }
  },
};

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

function inviteFromPath() {
  const m = location.pathname.match(/^\/i\/([A-Za-z0-9_-]+)/);
  return m ? decodeInvite(m[1]) : null;
}

export function App() {
  const [transport, setTransport] = useState<Transport | null>(null);
  const [invite, setInvite] = useState(inviteFromPath);
  const [reply, setReply] = useState(replyFromPath);
  const [building, setBuilding] = useState<false | Partial<Invite>>(false);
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
    if (!bus) return setHomeError('Онлайн-режим не настроен. Доступна игра на одном телефоне.');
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
  if (!transport && building) return <InviteBuilder from={getName()} draft={building} onBack={home} />;
  if (!transport && reply)
    return <ReplyView reply={reply} onHome={home} onReinvite={(draft) => (history.replaceState(null, '', '/'), setReply(null), setBuilding(draft))} />;
  if (!transport && invite) return <InviteView inv={invite} onHome={home} />;
  const saved = !transport ? loadLocalRoom() : null;
  if (!transport)
    return <Home resume={saved ? saved.players.map((p) => p.name).join(' & ') : undefined} onInvite={() => setBuilding({})} onChoose={start} presetCode={presetCode} error={homeError} online={isOnlineConfigured()} />;
  return <Room transport={transport} onLeave={leave} />;
}

function Room({ transport, onLeave }: { transport: Transport; onLeave: (error?: string) => void }) {
  const [state, setState] = useState<TransportState>({ status: 'connecting', view: null, clockOffset: 0, error: null, waitingForHost: false });
  const [handoffTo, setHandoffTo] = useState<string | null>(null);
  const [adultFor, setAdultFor] = useState<GameId | 'edit' | null>(null);
  const [showRules, setShowRules] = useState(true);
  const [evening, setEvening] = useState(false);
  useEffect(() => transport.subscribe(setState), [transport]);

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
          setHandoffTo(transport.viewer());
        }
      },
    };
  }, [room, me, partner, state.clockOffset, transport]);

  if (state.error && (state.error.code === 'room_full' || state.error.code === 'code_taken')) {
    return (
      <div className="screen stack center">
        <p className="warn">{state.error.message}</p>
        <button className="btn" onClick={() => onLeave()}>
          На главную
        </button>
      </div>
    );
  }
  if (!room || !me)
    return (
      <div className="screen stack center">
        <p className="muted">Подключаемся к комнате {transport instanceof RealtimeTransport ? transport.code : ''}…</p>
        {state.waitingForHost && (
          <p className="muted">Создатель комнаты пока не в сети. Попроси его открыть игру — подключение произойдёт само.</p>
        )}
        <button className="btn ghost small" onClick={() => onLeave()}>
          На главную
        </button>
      </div>
    );

  if (handoffTo) {
    const name = room.players.find((p) => p.id === handoffTo)?.name;
    return (
      <div className="screen handoff">
        <p>Передай телефон</p>
        <h1>{name}</h1>
        <button className="btn" onClick={() => setHandoffTo(null)}>
          Я — {name}, показать
        </button>
      </div>
    );
  }

  const game = gameById(room.game.id);
  // Leaving a game writes its summary to the evening log (same batch, so it lands once).
  const exitGame = () => {
    const result = summarize(room);
    send({ type: 'batch', actions: [...(result ? [{ type: 'logGame' as const, result }] : []), { type: 'selectGame', gameId: null }] });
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
    content = <EveningCard room={room} onBack={() => setEvening(false)} />;
  } else if (!game) {
    content = <GameMenu onAdult={(id) => setAdultFor(id)} onEditBoundaries={() => setAdultFor('edit')} onEvening={() => setEvening(true)} />;
  } else if (game.adult && publicMode) {
    content = (
      <Card className="center">
        <p>🙈 Включён режим «на людях» — игра скрыта.</p>
        <button className="btn" onClick={() => send({ type: 'setSettings', publicMode: false })}>
          Показать снова
        </button>
      </Card>
    );
  } else if (game.adult && !adultReady(room.players)) {
    content = (
      <Card className="center">
        <p>Для этой игры оба должны подтвердить 18+ и выбрать границы.</p>
        <button className="btn" onClick={() => setAdultFor(game.id)}>
          Настроить
        </button>
      </Card>
    );
  } else if (game.id === 'date') {
    content = <game.Component />;
  } else {
    content = (
      <>
        <div className="game-head">
          <h2>
            {game.emoji} {game.title}
          </h2>
          <button className="btn ghost small" onClick={() => setShowRules((s) => !s)}>
            {showRules ? 'Скрыть правила' : 'Правила'}
          </button>
        </div>
        {showRules && (
          <Card className="rules">
            <ul>{game.rules.map((r) => <li key={r}>{r}</li>)}</ul>
          </Card>
        )}
        <game.Component />
      </>
    );
  }

  return (
    <div className="screen">
      <header className="topbar">
        <button className="back-btn" onClick={() => (adultFor ? setAdultFor(null) : game ? exitGame() : evening ? setEvening(false) : onLeave())}>
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {game || evening || adultFor ? 'Игры' : 'Выйти'}
        </button>
        <span className="room-code">
          {transport.local ? (
            <>
              <span className="muted">смотрит</span> {me.name}
            </>
          ) : (
            <>
              {room.code}
              <i className={`dot ${state.status}`} aria-label={state.status === 'online' ? 'на связи' : 'нет связи'} />
            </>
          )}
        </span>
        <button
          className={`public-toggle${publicMode ? ' on' : ''}`}
          aria-pressed={publicMode}
          aria-label="Режим «на людях»: скрыть игры 18+"
          onClick={() => send({ type: 'setSettings', publicMode: !publicMode })}
        >
          🙈
        </button>
      </header>
      {state.status !== 'online' && !transport.local && <p className="banner">Нет связи, переподключаемся…</p>}
      {state.waitingForHost && <p className="banner">{partner?.name ?? 'Создатель комнаты'} не в сети — ждём, игра продолжится сама</p>}
      {!state.waitingForHost && partner && !partner.connected && !transport.local && <p className="banner">{partner.name} не в сети</p>}
      {state.error && state.error.message && <p className="banner">{state.error.message}</p>}
      <main className="stack fade-in" key={gameId ?? 'menu'}>{ctx ? <GameContext.Provider value={ctx}>{content}</GameContext.Provider> : content}</main>
    </div>
  );
}
