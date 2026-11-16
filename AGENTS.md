# AGENTS.md — rules for AI coding agents (Codex, Claude Code, …)

Mobile web party games for couples ("Игры для двоих"). Two phones join a room via QR code; a single-phone pass-and-play mode also exists. Product spec (Russian): [`design/SPEC.md`](design/SPEC.md) — read it before changing game rules.

## Stack
- Client: Vite 8 + React 19 + TypeScript 7 (strict), plain CSS (`src/styles.css`), PWA manifest in `public/`.
- Server: Node ≥ 22.18 running `.ts` directly (native type stripping, no build step) + `ws`. Rooms live in memory.
- Shared: `shared/` is imported by both client and server — keep it free of DOM and Node APIs.
- Runtime deps: `react`, `react-dom`, `ws`, `qrcode`. That's it.

## Folder structure
```
shared/types.ts        protocol + room/state types (RoomState, RoomView, Action, messages)
shared/room.ts         pure room reducer: createRoom, joinRoom, applyAction, projectRoom, matchAnswers
server/index.ts        HTTP (serves dist/, SPA fallback, /healthz) + WebSocket /ws
src/net/transport.ts   WsTransport (online, reconnect, queue) and LocalTransport (one phone)
src/games/engine.tsx   GameContext/useGame + helpers: hasSubmitted, revealedValues, guarded, useTimeLeft
src/games/registry.ts  list of games (GameDef) — the only place a game is registered
src/games/<id>/        one folder per game, main component <Name>Game.tsx
src/content/*.ts       all game texts (Russian), adult items carry a boundary tag
src/screens/           Home, Lobby, GameMenu, AdultSetup
src/components/ui.tsx  small shared UI pieces (Card, Scores, Countdown, QrCode, WaitingForPartner, HandoffHint, SkipButton)
scripts/two-client-test.ts  end-to-end protocol test (real server + 2 ws clients)
scripts/ui-smoke.py    optional browser smoke test (Python Playwright + Chrome)
design/SPEC.md         rules, screens, data model (Russian)
```

## Run / test
```bash
npm install
npm run dev          # server :8787 (watch) + Vite :5173 (proxies /ws), open on phone via LAN IP
npm run typecheck    # tsc, no emit
npm run build        # client -> dist/
npm start            # production: one process serves dist/ + /ws on $PORT (default 8787)
npm run test:e2e     # spins up its own server on a random port
npm run check        # typecheck + build + test:e2e
# optional UI smoke: npm run build && PORT=8799 npm start & python3 scripts/ui-smoke.py
```

## Coding conventions
- TypeScript strict; no `any`, no `@ts-ignore`. `erasableSyntaxOnly` is on: no enums, namespaces or constructor parameter properties (the server runs via type stripping).
- Relative imports include the `.ts`/`.tsx` extension.
- Small function components; one game = one folder; extract a sub-component once a file passes ~250 lines.
- No new dependencies without a clear reason stated in the commit message (prefer a 20-line helper). Never add a state library, router, CSS framework or realtime SaaS for the MVP.
- Styling stays simple (design pass is done later by a human). Use existing classes in `styles.css`; mobile portrait first, tap targets ≥ 44px.
- All game logic must go through engine actions — no direct socket calls from components.
- Don't change the wire protocol (`shared/types.ts`) without updating `server/`, `LocalTransport`, the e2e test and SPEC.md together.

## Engine primitives (see `shared/room.ts`)
- `selectGame` — start/reset a game (seed, initial `scores`, `phase`). `gameId: null` returns to menu.
- `patchGame` — set `phase` / `round` / merge flat keys into `game.data` (use keys like `res:<pid>:<n>` so concurrent patches never clobber each other).
- `submitSecret` — hidden answer. `reveal:'auto'` reveals when both answered (simultaneous reveal); `'manual'` waits for `reveal`; `match:'strict'|'soft'` makes the server reveal only matching keys.
- `reveal`, `startTimer` (server-clock `endsAt`), `addScore`.
- `batch` with guard `if: {gameId, phase, round, absent}` — atomic; use the `guarded(room, actions)` helper for every "Дальше" so double taps on two phones apply once.
- Determinism: derive decks/penalties from `room.game.seed` (`shuffled`, `pick` in `src/lib/random.ts`), never from `Math.random()` at render time.
- Secrets never leave the server unrevealed: `projectRoom` only sends `submitted` lists and the viewer's own values. Keep it that way.

## How to add a new game
1. Add the id to `GameId` in `shared/types.ts`.
2. Put texts in `src/content/<game>.ts` (Russian, ≥ 20 items; adult items use `AdultItem` with a tag).
3. Create `src/games/<id>/<Name>Game.tsx` using `useGame()`; render a results phase; include `SkipButton` and `HandoffHint` (and `WaitingForPartner` after submitting).
4. Register it in `src/games/registry.ts` with `title`, `emoji`, `short`, `rules` (Russian), `adult`, `start(room)`.
5. Document rules/phases/data keys in `design/SPEC.md`.
6. Extend `scripts/two-client-test.ts` with at least one full round of the new game.

## Language & content
- All user-facing text is **Russian**, informal «ты», gender-neutral forms like «готов(а)» when the gender is unknown. Code, identifiers and comments are English.
- Content lives only in `src/content/`; don't hardcode game texts in components (UI labels are fine).

## 18+ content rules
- Tasteful and non-explicit: no anatomy, no graphic descriptions; every card must be OK to read aloud. Suggest, don't describe.
- Adult games require both players to confirm 18+ and save boundaries (`AdultSetup`); never bypass `adultReady`.
- Every adult item has exactly one tag from `ADULT_TAGS`; filter with `allowedItems(items, room.blockedTags)`. Never reveal which player blocked a tag.
- Every adult screen needs a skip action with no penalty and no explanation required.
- Public mode (`settings.publicMode`, 🙈) must hide all adult games from the menu and cover an active adult game.
- Blind-matching games must use `match` secrets so a partner's "нет" never reaches the other phone.

## Definition of done
- `npm run typecheck` and `npm run build` pass with zero errors.
- `npm run test:e2e` passes (two clients: create → join → round completes), extended for new behaviour.
- Manually (or via `scripts/ui-smoke.py`) checked on a ~412×915 portrait viewport, both online and one-phone mode.
- SPEC.md updated if rules, phases or data keys changed. No new deps without justification. Nothing pushed or deployed unless the owner asked.
