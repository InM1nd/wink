# AGENTS.md — rules for AI coding agents (Codex, Claude Code, …)

Mobile web party games for couples ("Wink — игры для двоих"). Two phones join a room via QR code; a single-phone pass-and-play mode also exists. Product spec (written in Russian): [`design/SPEC.md`](design/SPEC.md) — read it before changing game rules.

## Stack
- Client: Vite 8 + React 19 + TypeScript 7 (strict), plain CSS (`src/styles.css`), PWA manifest in `public/`. Static hosting on Vercel (`vercel.json` rewrites everything to `index.html` so `/r/CODE` works).
- Realtime: Supabase Realtime (supabase-js v2) Broadcast + Presence on channel `room:<CODE>`. No own server. One database table, `invites` (short invite links, approved by the owner): see `supabase/migrations/`.
- Authority: the phone that created the room (host) runs `shared/room.ts`; guests send actions, host sends each guest its own projected view.
- Shared: `shared/` must stay free of DOM and Node APIs. Scripts/tests run on Node ≥ 22.18 via native type stripping.
- Runtime deps: `react`, `react-dom`, `@supabase/supabase-js` (lazy-loaded), `qrcode`. That's it.
- Config: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (`.env.example`). Without them only one-phone mode works.

## Folder structure
```
shared/types.ts        protocol + room/state types (RoomState, RoomView, Action, messages)
shared/room.ts         pure room reducer: createRoom, joinRoom, applyAction, projectRoom, matchAnswers
src/net/bus.ts         Bus interface (broadcast + presence) and MemoryHub (in-memory fake for tests)
src/net/supabaseBus.ts Bus over Supabase Realtime
src/net/realtime.ts    RealtimeTransport: host authority / guest client, seq+ack resend, host state persistence
src/net/transport.ts   Transport interface, LocalTransport (one phone)
src/net/config.ts      env config; picks the Bus (test hook window.__CG_TEST_BUS__) and the lazy invite store (__CG_TEST_INVITES__)
src/net/supabaseInvites.ts  invite store over Supabase RPCs (own lazy client)
src/invite/store.ts    short links: publish (short or long fallback), fetch, reply, in-memory fake
supabase/migrations/   SQL the owner runs once in the Supabase SQL editor
src/games/engine.tsx   GameContext/useGame, useTimeLeft; re-exports the pure helpers from secrets.ts
src/games/secrets.ts   pure helpers: hasSubmitted, revealedValues, myValue, guarded (logic.ts files import these, not engine.tsx)
src/games/registry.ts  list of games (GameDef) — the only place a game is registered
src/games/summaries.ts evening-log line (summarize) and evening-score numbers (gameStats) per game
src/games/evening.ts   evening score from the log: 👑 points, 💞 chemistry, verdict, tie-break coin (pure)
src/games/<id>/        one folder per game, main component <Name>Game.tsx
src/content/*.ts       all game texts, every item in ru/uk/en (`L` = {ru, uk, en}); adult items carry a boundary tag
src/i18n/lang.ts       Lang type, DEFAULT_LANG, plurals, fmt (pure)
src/i18n/ui.ts         UI dictionary: `ru` is the source, `uk`/`en` typed against it
src/i18n/I18n.tsx      I18nProvider, useT() (t, tl, tn, tr, terr, when), LangSwitch
src/screens/           Home, Lobby, GameMenu (+ EveningBoard: stake, points, chemistry), EveningCard, AdultSetup
src/art/               hand-drawn inline SVG art, no image files: GameArt (one cover per game), InviteArt (card vignettes by plan emoji, WaxSeal, PostStamp), shapes.ts (pure path helpers)
src/components/ui.tsx  small shared UI pieces (Card, Scores, Countdown, QrCode, WaitingForPartner, HandoffHint, SkipButton)
scripts/two-client-test.ts  offline protocol test: host + guest RealtimeTransport over MemoryHub
scripts/ui-smoke.py    optional browser smoke test (Python Playwright + Chrome, channel relayed by the script)
design/SPEC.md         rules, screens, data model (Russian)
```

## Run / test
```bash
npm install
cp .env.example .env # fill Supabase URL + anon key (optional: without it only one-phone mode)
npm run dev          # Vite :5173 (--host, so a phone on the same Wi-Fi can open http://<LAN-IP>:5173)
npm run typecheck    # tsc, no emit
npm run build        # -> dist/ (deployed by Vercel)
npm run preview      # serve dist/ locally
npm run test:e2e     # offline, in-memory fake channel, no Supabase needed
npm run check        # typecheck + build + test:e2e
# optional UI smoke: npm run build && (npx vite preview --port 4173 &) && python3 scripts/ui-smoke.py
```

## Coding conventions
- TypeScript strict; no `any`, no `@ts-ignore`. `erasableSyntaxOnly` is on: no enums, namespaces or constructor parameter properties (tests and scripts run via Node type stripping).
- Relative imports include the `.ts`/`.tsx` extension.
- Small function components; one game = one folder; extract a sub-component once a file passes ~250 lines.
- No new dependencies without a clear reason stated in the commit message (prefer a 20-line helper). Never add a state library, router, CSS framework or realtime SaaS for the MVP.
- Styling stays simple (design pass is done later by a human). Use existing classes in `styles.css`; mobile portrait first, tap targets ≥ 44px.
- All game logic must go through engine actions — no direct socket calls from components.
- Don't change the wire protocol (`BusMessage` in `shared/types.ts`) without updating `realtime.ts`, the e2e test and SPEC.md together.
- Never import `supabaseBus.ts` statically from UI code paths other than `config.ts`; the SDK must stay lazy-loaded.
- Never add a database table or Edge Function unless the owner asks; rooms live on the host phone. The only table is `invites`: RLS on with no policies and no table grants, accessed only via the `create_invite` / `get_invite` / `reply_invite` SECURITY DEFINER RPCs (never add a SELECT policy or Realtime on it — that would let anyone list invites). Treat RPC results as untrusted (`cleanInvite` / `cleanReply`). Invite features must keep working without Supabase (long self-contained link fallback, `src/invite/store.ts`).

## Engine primitives (see `shared/room.ts`)
- `selectGame` — start/reset a game (seed, initial `scores`, `phase`). `gameId: null` returns to menu.
- `patchGame` — set `phase` / `round` / merge flat keys into `game.data` (use keys like `res:<pid>:<n>` so concurrent patches never clobber each other).
- `submitSecret` — hidden answer. `reveal:'auto'` reveals when both answered (simultaneous reveal); `'manual'` waits for `reveal`; `match:'strict'|'soft'` makes the host reveal only matching keys.
- `logGame` — upsert the current game's one-line public summary into `room.log` (the evening log, not reset by `selectGame`). Sent with `selectGame null` on «← Игры»; text comes from `src/games/summaries.ts` (counts and names only), plus `stats` from `gameStats` (winner, matched/compared rounds) that feed the evening score. The host cleans `stats` (`cleanStats`).
- `reveal`, `startTimer` (host-clock `endsAt`; guests correct with `now` from each view), `addScore`.
- `batch` with guard `if: {gameId, phase, round, absent}` — atomic; use the `guarded(room, actions)` helper for every "Дальше" so double taps on two phones apply once.
- Determinism: derive decks/penalties from `room.game.seed` (`shuffled`, `pick` in `src/lib/random.ts`), never from `Math.random()` at render time.
- Privacy model (keep it, and document any change in SPEC.md): `projectRoom` only exposes `submitted` lists and the viewer's own values. The host's own view never goes on the wire. Guest secrets do reach the host phone (host-trust), and any client on the channel can read broadcast traffic — `to` is addressing, not encryption. Don't claim stronger privacy in UI text.

## How to add a new game
1. Add the id to `GameId` in `shared/types.ts`.
2. Put texts in `src/content/<game>.ts` (≥ 20 items, each with ru/uk/en; adult items use `AdultItem` with a tag).
3. Create `src/games/<id>/<Name>Game.tsx` using `useGame()`; render a results phase; include `SkipButton` and `HandoffHint` (and `WaitingForPartner` after submitting). Give the card the round is about `className="stage"` (it fills the spare height, so buttons sit under the thumb), the results card `final`, and a matching reveal card `match`.
4. Register it in `src/games/registry.ts` with `emoji`, `adult`, `scoring` (`'crown'` if it has a winner, `'chem'` if it counts matches; never for 18+), `start(room)` and a lazy `Component` (`lazyGame(() => import(...))`); add `g.<id>.title`, `g.<id>.short`, `g.<id>.rules` to all three dictionaries in `src/i18n/ui.ts`. Each game is its own chunk: anything the registry or `summaries.ts` needs (keys, start constants, scoring) goes in `src/games/<id>/logic.ts` — never import a `*Game.tsx` statically.
5. Add the game to `summarize` and, if it has a winner or matching rounds, to `gameStats` in `src/games/summaries.ts`. Document rules/phases/data keys in `design/SPEC.md`.
6. Draw its cover in `SCENES` in `src/art/GameArt.tsx` (120×120, use the shared gradients through `u('gold')` etc.; without a cover the tile falls back to the emoji). A new invite plan emoji goes into `BY_EMOJI` in `src/art/InviteArt.tsx`, or it gets the love-letter vignette. Invite art is coloured only through the `ia-*` classes, so card themes recolour it.
6. Extend `scripts/two-client-test.ts` with at least one full round of the new game.

## Language & content
- The app speaks **Ukrainian, Russian and English**; the player picks the language (Home and the game menu), default Ukrainian (`DEFAULT_LANG`). Code, identifiers and comments are English.
- UI labels go through `useT().t('key')` (dictionary in `src/i18n/ui.ts`); never hardcode user-facing strings in components. tsc fails if a key is missing in `uk`/`en`; the e2e test also checks placeholders match.
- Content lives only in `src/content/`, every item as `{ ru, uk, en }` in the same order, rendered with `tr()`. Decks are picked by seed + index, so two phones in different languages stay in sync.
- **Never put translated text into shared room state.** Store ids, indices and dictionary keys + params (see `summaryCodec.ts` for the evening log); each phone renders in its own language. Engine errors are mapped by `code` on the client.
- Informal «ти/ты», gender-neutral forms like «готов(а)» / «готовий(а)» when the gender is unknown; plain friendly English.
- Pure modules (`shared/`, `src/content/`, `*/logic.ts`, `src/invite/invite.ts`) must not read the current language — pass locale/labels in as parameters.

## 18+ content rules
- Tasteful and non-explicit: no anatomy, no graphic descriptions; every card must be OK to read aloud. Suggest, don't describe.
- Adult games require both players to confirm 18+ and save boundaries (`AdultSetup`); never bypass `adultReady`.
- Every adult item has exactly one tag from `ADULT_TAGS`; filter with `allowedItems(items, room.blockedTags)`. Never reveal which player blocked a tag.
- Every adult screen needs a skip action with no penalty and no explanation required.
- Public mode (`settings.publicMode`, 🙈) must hide all adult games from the menu and cover an active adult game.
- Blind-matching games must use `match` secrets so only matches are sent to the guest and the host's answers never leave the host phone.

## Definition of done
- `npm run typecheck` and `npm run build` pass with zero errors.
- `npm run test:e2e` passes (host + guest over the in-memory channel: create → join → round completes, reconnects), extended for new behaviour.
- Manually (or via `scripts/ui-smoke.py`) checked on a ~412×915 portrait viewport, both online and one-phone mode.
- SPEC.md updated if rules, phases or data keys changed. No new deps without justification. Nothing pushed or deployed unless the owner asked.
