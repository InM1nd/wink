/**
 * Offline end-to-end test of the two-phone protocol.
 * Uses the real RealtimeTransport (host authority + guest) on top of MemoryHub,
 * an in-memory fake of the Supabase Realtime channel. No network needed.
 * Run: npm run test:e2e
 */
import { MemoryHub } from '../src/net/bus.ts';
import { RealtimeTransport, hostStateKey, pruneHostedRooms, type KV } from '../src/net/realtime.ts';
import type { TransportState } from '../src/net/transport.ts';
import type { Action, RoomView } from '../shared/types.ts';
import { LocalTransport } from '../src/net/transport.ts';
import { whoTally } from '../src/games/who/logic.ts';
import { fetchInvite, isShortCode, memoryInviteStore, publishInvite, saveReply, type InviteStore } from '../src/invite/store.ts';
import { decodeSummary, encodeSummary } from '../src/games/summaryCodec.ts';
import { DICTS } from '../src/i18n/ui.ts';
import { DEFAULT_LANG, fmt, pluralIndex, type L } from '../src/i18n/lang.ts';
import { SYNC_PENALTIES, SYNC_WORDS } from '../src/content/sync.ts';
import { MISSIONS } from '../src/content/spy.ts';
import { WHO_STATEMENTS } from '../src/content/who.ts';
import { BET_QUESTIONS, FORFEITS } from '../src/content/bets.ts';
import { DATE_MISSIONS, DATE_QUESTIONS } from '../src/content/date.ts';
import { WISHES } from '../src/content/wishes.ts';
import { SERVICES } from '../src/content/auction.ts';
import { ADULT_TAGS } from '../src/content/types.ts';
import { INVITE_DRESS, INVITE_NOTES, INVITE_PLANS } from '../src/content/invite.ts';
import { decodeInvite, decodeReply, emptyInvite, encodeInvite, encodeReply, inviteIcs, makeReply, toBase64Url } from '../src/invite/invite.ts';
import { deckFor, effectiveSpice } from '../src/content/stage.ts';
import { CHOICES } from '../src/content/thisorthat.ts';
import { CLOSER } from '../src/content/closer.ts';
import { applyAction, createRoom, joinRoom, projectRoom } from '../shared/room.ts';
import { CUSTOM_STAKE, STAKES, currentStake, stakesFor } from '../src/content/stakes.ts';
import { chemistryTier, coinLoser, eveningScore, lastLogAt, verdictOf } from '../src/games/evening.ts';
import { gameStats } from '../src/games/summaries.ts';
import { dateMissionIndex, dateSecretKey, revealDateMissions, saveDateSecret, startDate } from '../src/games/date/logic.ts';

let failures = 0;
function check(cond: unknown, label: string) {
  if (cond) console.log(`  ✓ ${label}`);
  else {
    failures++;
    console.log(`  ✗ ${label}`);
  }
}
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function memKV(): KV & { map: Map<string, string> } {
  const map = new Map<string, string>();
  return { map, get: (k) => map.get(k) ?? null, set: (k, v) => void map.set(k, v) };
}

class Phone {
  t: RealtimeTransport;
  st!: TransportState;
  constructor(t: RealtimeTransport) {
    this.t = t;
    t.subscribe((s) => (this.st = s));
  }
  get view(): RoomView {
    return this.st.view!;
  }
  act(a: Action) {
    this.t.send(a);
  }
  async until(pred: (s: TransportState) => boolean, label: string, ms = 3000) {
    const end = Date.now() + ms;
    while (Date.now() < end) {
      if (pred(this.st)) return this.st;
      await sleep(5);
    }
    throw new Error(`timeout: ${label}`);
  }
  untilView(pred: (v: RoomView) => boolean, label: string, ms?: number) {
    return this.until((s) => !!s.view && pred(s.view), label, ms);
  }
}

async function main() {
  const hub = new MemoryHub();
  const CODE = 'K7QX';
  const kvA = memKV();
  const mk = (role: 'host' | 'guest', id: string, name: string, kv: KV) =>
    new Phone(new RealtimeTransport({ role, code: CODE, playerId: id, name, bus: hub.factory, kv, resendMs: 50 }));

  console.log('Room');
  let a = mk('host', 'pid-alice', 'Алиса', kvA);
  let b = mk('guest', 'pid-bob', 'Борис', memKV());
  await b.untilView((v) => v.players.length === 2, 'guest joined');
  await a.untilView((v) => v.players.length === 2 && v.players[1].connected, 'host sees guest');
  check(b.view.players.map((p) => p.name).join(',') === 'Алиса,Борис', 'guest joined the host room');
  const c = mk('guest', 'pid-eve', 'Ева', memKV());
  await c.until((s) => s.error?.code === 'room_full', 'third rejected');
  check(true, 'third player rejected (room_full)');
  c.t.close();

  console.log('Синхрон');
  a.act({ type: 'batch', actions: [{ type: 'selectGame', gameId: 'sync', phase: 'play', seed: 42, scores: { team: 0 } }, { type: 'startTimer', key: 'sync:0', ms: 23000 }] });
  await b.untilView((v) => v.game.id === 'sync' && !!v.timers['sync:0'], 'sync started');
  check(Math.abs(b.st.clockOffset) < 1000, 'game selected on both phones, timer + clock offset synced');
  a.act({ type: 'submitSecret', key: 'sync:0', value: 'Солнце' });
  await b.untilView((v) => v.submitted['sync:0']?.length === 1, 'submitted');
  check(!JSON.stringify(b.view).includes('Солнце'), 'guest sees "submitted" but not the host value');
  b.act({ type: 'submitSecret', key: 'sync:0', value: 'солнце' });
  await a.untilView((v) => !!v.revealed['sync:0'], 'reveal on host');
  const rv = (await b.untilView((v) => !!v.revealed['sync:0'], 'reveal on guest')).view!.revealed['sync:0'];
  check(rv.kind === 'all' && rv.values['pid-alice'] === 'Солнце' && rv.values['pid-bob'] === 'солнце', 'simultaneous reveal after both answered');
  const next: Action = {
    type: 'batch',
    if: { gameId: 'sync', phase: 'play', round: 0 },
    actions: [{ type: 'addScore', key: 'team', delta: 1 }, { type: 'patchGame', round: 1 }, { type: 'startTimer', key: 'sync:1', ms: 23000 }],
  };
  a.act(next);
  b.act(next);
  await b.untilView((v) => v.game.round === 1, 'round 1');
  await sleep(100);
  check(a.view.scores.team === 1 && b.view.scores.team === 1, 'guarded "next" from both phones applied once (team=1)');

  console.log('Ставки на тебя');
  b.act({ type: 'selectGame', gameId: 'bets', phase: 'play', seed: 7, scores: { 'chips:pid-alice': 10, 'chips:pid-bob': 10 } });
  await a.untilView((v) => v.game.id === 'bets', 'bets');
  a.act({ type: 'submitSecret', key: 'bets:0', value: { answer: 2 } });
  b.act({ type: 'submitSecret', key: 'bets:0', value: { guess: 2, bet: 3 } });
  await b.untilView((v) => !!v.revealed['bets:0'], 'bets reveal');
  b.act({ type: 'batch', if: { gameId: 'bets', phase: 'play', round: 0 }, actions: [{ type: 'addScore', key: 'chips:pid-bob', delta: 3 }, { type: 'patchGame', round: 1 }] });
  await a.untilView((v) => v.game.round === 1, 'bets r1');
  check(a.view.scores['chips:pid-bob'] === 13, 'guest action applied by host: chips 10 → 13');

  console.log('Кто из нас?');
  a.act({ type: 'selectGame', gameId: 'who', phase: 'play', seed: 3, scores: { team: 0 } });
  await b.untilView((v) => v.game.id === 'who', 'who started');
  b.act({ type: 'submitSecret', key: 'who:0', value: 'pid-alice' });
  await a.untilView((v) => v.submitted['who:0']?.length === 1, 'who submitted');
  check(!JSON.stringify(a.view.mine).includes('who:0') && !a.view.revealed['who:0'], 'pick stays hidden until both answer');
  a.act({ type: 'submitSecret', key: 'who:0', value: 'pid-alice' });
  await b.untilView((v) => !!v.revealed['who:0'], 'who reveal');
  const whoNext: Action = { type: 'batch', if: { gameId: 'who', phase: 'play', round: 0 }, actions: [{ type: 'addScore', key: 'team', delta: 1 }, { type: 'patchGame', round: 1 }] };
  a.act(whoNext);
  b.act(whoNext);
  await b.untilView((v) => v.game.round === 1, 'who r1');
  await sleep(100);
  check(b.view.scores.team === 1 && whoTally(b.view)['pid-alice'] === 2, 'agreement scored once from both phones, tally counts picks');

  console.log('Итоги вечера');
  b.act({ type: 'logGame', result: 'Согласны в 1 из 1' });
  b.act({ type: 'logGame', result: 'Согласны в 2 из 2' });
  b.act({ type: 'selectGame', gameId: null });
  await a.untilView((v) => v.game.id === null && v.log.length === 1, 'log after exit');
  check(a.view.log[0].gameId === 'who' && a.view.log[0].result === 'Согласны в 2 из 2', 'leaving a game logs it once (same game updates its line)');
  b.act({ type: 'logGame', result: 'nothing selected' });
  await sleep(100);
  check(b.view.log.length === 1, 'logGame without an active game is ignored');
  a.act({ type: 'selectGame', gameId: 'who', phase: 'play', seed: 4, scores: { team: 0 } });
  a.act({ type: 'logGame', result: 'x'.repeat(800) });
  a.act({ type: 'selectGame', gameId: null });
  await b.untilView((v) => v.log.length === 2 && v.game.id === null, 'second log');
  check(b.view.log[1].result.length === 300, 'evening log survives game switches, entries capped');

  console.log('Желания вслепую (18+)');
  a.act({ type: 'setProfile', ageOk: true, blocked: ['bold'] });
  b.act({ type: 'setProfile', ageOk: true, blocked: [] });
  await b.untilView((v) => v.players.every((p) => p.ageOk && p.boundariesSet), 'adult ready');
  check(b.view.blockedTags.join() === 'bold' && b.view.myBlocked.length === 0, 'boundaries: union shared, per-player list private');
  a.act({ type: 'selectGame', gameId: 'wishes', phase: 'answer', seed: 1, data: { soft: true } });
  await b.untilView((v) => v.game.id === 'wishes', 'wishes');
  const logStart = hub.log.length;
  a.act({ type: 'submitSecret', key: 'wishes', value: { w01: 'yes', w02: 'no', w03: 'maybe', w04: 'yes' }, match: 'soft' });
  b.act({ type: 'submitSecret', key: 'wishes', value: { w01: 'yes', w02: 'yes', w03: 'yes', w04: 'no' }, match: 'soft' });
  const wv = await b.untilView((v) => !!v.revealed['wishes'], 'wishes reveal');
  const w = wv.view!.revealed['wishes'];
  check(w.kind === 'match' && JSON.stringify(w.matches) === JSON.stringify({ w01: 'yes', w03: 'maybe' }), 'only mutual yes / yes+maybe revealed');
  const hostTraffic = hub.log.slice(logStart).filter((x) => x.from === 'pid-alice');
  check(hostTraffic.length > 0 && !hostTraffic.some((x) => JSON.stringify(x.msg).includes('"no"')), 'host answers never broadcast (only matches go out)');
  const guestAnswersToHostOnly = hub.log.slice(logStart).filter((x) => x.from === 'pid-bob' && JSON.stringify(x.msg).includes('w04'));
  check(guestAnswersToHostOnly.every((x) => x.msg.t === 'action'), 'guest answers sent only as an action to the host (documented host-trust)');

  console.log('Аукцион желаний (18+)');
  a.act({ type: 'selectGame', gameId: 'auction', phase: 'bid', seed: 3, scores: { 'budget:pid-alice': 100, 'budget:pid-bob': 100 } });
  await b.untilView((v) => v.game.id === 'auction', 'auction');
  a.act({ type: 'submitSecret', key: 'auction:0', value: { bid: 40 } });
  b.act({ type: 'submitSecret', key: 'auction:0', value: { bid: 25 } });
  await b.untilView((v) => !!v.revealed['auction:0'], 'auction reveal');
  check(true, 'sealed bids revealed on both phones');

  console.log('Шпион за столиком');
  a.act({ type: 'selectGame', gameId: 'spy', phase: 'play', seed: 5 });
  await b.untilView((v) => v.game.id === 'spy', 'spy');
  a.act({ type: 'batch', actions: [{ type: 'submitSecret', key: 'spy:pid-alice:1', value: { mission: 'm01' }, reveal: 'manual' }, { type: 'patchGame', data: { 'cur:pid-alice': 1, 'opts:pid-alice:1': ['m05', 'm01', 'm09', 'm12'] } }] });
  await b.untilView((v) => v.game.data['cur:pid-alice'] === 1, 'mission drawn');
  check(a.view.mine['spy:pid-alice:1'] !== undefined && b.view.mine['spy:pid-alice:1'] === undefined && !JSON.stringify(b.view.revealed).includes('m01'), 'mission visible only to its owner');
  b.act({ type: 'batch', if: { gameId: 'spy', absent: ['res:pid-alice:1'] }, actions: [{ type: 'reveal', key: 'spy:pid-alice:1' }, { type: 'patchGame', data: { 'res:pid-alice:1': { kind: 'guess', pick: 'm01' } } }] });
  await a.untilView((v) => !!v.revealed['spy:pid-alice:1'], 'spy reveal');
  check(true, 'partner guessed → mission revealed');

  console.log('Lost messages');
  let dropped = 0;
  hub.drop = (m) => m.t === 'action' && dropped++ < 2; // lose the next two guest actions
  b.act({ type: 'patchGame', data: { lost1: true } });
  b.act({ type: 'patchGame', data: { lost2: true } });
  await a.untilView((v) => v.game.data.lost1 === true && v.game.data.lost2 === true, 'resent');
  hub.drop = null;
  check(dropped >= 2, 'dropped guest actions re-sent until acknowledged, applied in order');

  console.log('Guest reconnect');
  b.t.close();
  await a.untilView((v) => v.players[1].connected === false, 'guest offline');
  check(true, 'host sees guest offline');
  b = mk('guest', 'pid-bob', 'Борис', memKV());
  await b.untilView((v) => v.game.id === 'spy' && v.game.data.lost2 === true, 'guest back');
  check(a.view.players[1].connected, 'same playerId rejoins with full state');

  console.log('Host leaves and returns');
  a.t.close();
  await b.until((s) => s.waitingForHost, 'guest waits');
  check(true, 'guest shows "waiting for host"');
  b.act({ type: 'patchGame', data: { whileHostAway: true } });
  await sleep(100);
  a = mk('host', 'pid-alice', 'Алиса', kvA); // same phone storage → resumes
  await b.untilView((v) => v.game.data.whileHostAway === true, 'queued action applied after host return', 3000);
  check(a.view.game.id === 'spy' && a.view.revealed['spy:pid-alice:1'] !== undefined, 'host resumed saved state from storage');
  check(!b.st.waitingForHost && b.st.status === 'online', 'guest action queued while host away was applied after return');

  console.log('Вечер на двоих');
  a.act({ type: 'selectGame', gameId: null });
  const dateSeed = 101;
  a.act(startDate(dateSeed));
  await b.untilView((v) => v.game.id === 'date', 'date started');
  const missionKey = dateSecretKey(dateSeed, 'mission');
  const quickKey = dateSecretKey(dateSeed, 'quick');
  const alice = a.t.viewer();
  const bob = b.t.viewer();
  const aliceMission = dateMissionIndex(true, 7);
  const bobMission = dateMissionIndex(false, 7);
  a.act(saveDateSecret(a.view, alice, 'mission', aliceMission));
  await b.untilView((v) => v.submitted[missionKey]?.includes(alice), 'host mission sealed');
  check(aliceMission !== bobMission && !b.view.mine[missionKey] && !b.view.revealed[missionKey], 'guest cannot see the host mission before reveal');
  check(revealDateMissions(b.view) === null, 'both players must open or skip before revealing');
  b.act(saveDateSecret(b.view, bob, 'quick', 2));
  await a.untilView((v) => v.submitted[quickKey]?.includes(bob), 'prediction sealed');
  check(!a.view.revealed[quickKey] && !(quickKey in a.view.mine), 'prediction stays hidden until both answer');
  a.act(saveDateSecret(a.view, alice, 'quick', 1));
  await b.untilView((v) => v.revealed[quickKey]?.kind === 'all', 'quick reveal');
  check(b.view.revealed[quickKey].kind === 'all' && b.view.revealed[quickKey].values[alice] === 1
    && b.view.revealed[quickKey].values[bob] === 2 && !b.view.revealed[missionKey], 'quick reveal preserves the sealed mission');
  b.act(saveDateSecret(b.view, bob, 'mission', bobMission));
  await a.untilView((v) => v.submitted[missionKey]?.includes(bob), 'second mission sealed');
  check(a.view.mine[missionKey] === aliceMission && !a.view.revealed[missionKey], 'host screen keeps its own mission separate');
  a.act(revealDateMissions(a.view)!);
  await b.untilView((v) => v.revealed[missionKey]?.kind === 'all', 'missions revealed');
  check(b.view.revealed[missionKey].kind === 'all' && b.view.revealed[missionKey].values[alice] === aliceMission
    && b.view.revealed[missionKey].values[bob] === bobMission, 'both mission cards appear together');

  const local = new LocalTransport(['Алиса', 'Борис']);
  let localView!: RoomView;
  local.subscribe((state) => { localView = state.view!; });
  local.send(startDate(dateSeed));
  local.send(saveDateSecret(localView, local.viewer(), 'mission', aliceMission));
  const staleChoice = saveDateSecret(localView, local.viewer(), 'quick', 0);
  local.switchViewer();
  check(!(missionKey in localView.mine), 'passing the phone hides the first player’s mission');
  local.send(saveDateSecret(localView, local.viewer(), 'mission', null));
  local.send(revealDateMissions(localView)!);
  check(localView.revealed[missionKey]?.kind === 'all' && localView.revealed[missionKey].values.p2 === null, 'skipping a mission allows the other mission to be revealed');
  local.send({ type: 'selectGame', gameId: null });
  local.send(startDate(dateSeed + 1));
  local.send(staleChoice);
  check(!(quickKey in localView.mine) && !(quickKey in localView.submitted), 'a choice from an earlier session cannot alter the new game');

  console.log('Приглашение на свидание');
  const inv = { ...emptyInvite('Аня'), to: 'Макс', plan: 'Ужин вдвоём', emoji: '🍷', place: 'Кафе «Ёлка», ул. Мира 1', date: '2026-11-21', time: '19:30', note: 'Жду 💖' };
  const data = encodeInvite(inv);
  check(/^[A-Za-z0-9_-]+$/.test(data), 'invite packs into a URL-safe token');
  check(JSON.stringify(decodeInvite(data)) === JSON.stringify(inv), 'invite survives the link round trip (Cyrillic, emoji, quotes)');
  check(decodeInvite('%%%') === null && decodeInvite(encodeInvite({ ...inv, plan: '' })) === null, 'broken or empty invites are rejected');
  const tampered = decodeInvite(encodeInvite({ ...inv, note: 'x'.repeat(5000), date: 'tomorrow' }))!;
  check(tampered.note.length === 240 && tampered.date === '', 'oversized or malformed fields are trimmed');
  const oldLink = toBase64Url(JSON.stringify(['Аня', 'Макс', 'Кино', '🎬', '', '', '', '', '']));
  check(decodeInvite(oldLink)?.plan === 'Кино' && decodeInvite(oldLink)?.id === '', 'invite links from before ids still open');
  const withId = { ...inv, id: 'a1b2c3d4' };
  const later = makeReply(withId, 'Макс', 'later', { newDate: '2026-11-22', newTime: '18:00', note: 'В субботу не могу — давай в воскресенье «Ёлка»?' });
  const back = decodeReply(encodeReply(later));
  check(JSON.stringify(back) === JSON.stringify(later) && back?.id === 'a1b2c3d4' && back.to === 'Аня', 'reply round trip keeps proposal, note and invite id');
  check(makeReply(withId, 'Макс', 'yes', { newDate: '2026-11-22' }).newDate === '', '"yes" reply carries no proposed date');
  check(decodeReply(encodeReply({ ...later, answer: 'maybe' as 'yes' })) === null && decodeReply('%%') === null, 'unknown answer or broken reply link is rejected');
  check(inviteIcs(inv)?.includes('DTSTART:20261121T193000') === true && inviteIcs({ ...inv, date: '' }) === null, 'calendar file uses the invite date and time');

  console.log('Короткие ссылки на приглашения');
  const store = memoryInviteStore();
  const shortPub = await publishInvite(store, { ...inv, id: 'local123' });
  check(shortPub.kind === 'short' && /^\/i\/[A-HJ-NP-Z2-9]{8}$/.test(shortPub.path), `short link when the store works (${shortPub.path})`);
  const code = shortPub.kind === 'short' ? shortPub.code : '';
  check(isShortCode(code) && !isShortCode(encodeInvite(inv)) && !isShortCode('ABCDEF01'), 'short codes and long tokens are told apart (no 0/O/1/I)');
  const broken: InviteStore = { create: () => Promise.reject(new Error('down')), get: () => Promise.reject(new Error('down')), reply: () => Promise.reject(new Error('down')) };
  const hanging: InviteStore = { create: () => new Promise(() => {}), get: () => new Promise(() => {}), reply: () => new Promise(() => {}) };
  const fb1 = await publishInvite(broken, inv);
  const fb2 = await publishInvite(null, inv);
  check(fb1.kind === 'long' && fb2.kind === 'long' && decodeInvite(fb1.path.slice(3))?.plan === inv.plan, 'store down or not configured → self-contained long link');
  const t0 = Date.now();
  const fb3 = await publishInvite(hanging, inv);
  check(fb3.kind === 'long' && Date.now() - t0 < 4000, 'a hanging store times out into the long link (send never hangs)');
  const loaded = await fetchInvite(store, code.toLowerCase());
  check(typeof loaded === 'object' && loaded.invite.plan === inv.plan && loaded.invite.id === code && loaded.reply === null, 'invite loads by code (case-insensitive), id = code');
  store.rows.set('ZZZZZZZZ', { payload: { from: 'X'.repeat(500), plan: 'Hack', date: 'DROP TABLE', note: 7 }, reply: { answer: 'pwned' } });
  const evil = await fetchInvite(store, 'ZZZZZZZZ');
  check(typeof evil === 'object' && evil.invite.from.length === 24 && evil.invite.date === '' && evil.invite.note === '' && evil.reply === null, 'tampered server payload is cleaned like a link');
  check((await fetchInvite(store, 'QQQQQQQQ')) === 'missing' && (await fetchInvite(null, code)) === 'offline' && (await fetchInvite(broken, code)) === 'offline', 'missing vs offline');
  const yes = makeReply({ ...inv, id: code }, 'Макс', 'yes', { note: 'Ура!' });
  check((await saveReply(store, code, yes)) && !(await saveReply(store, 'QQQQQQQQ', yes)) && !(await saveReply(broken, code, yes)), 'reply saved for a real code only');
  const after = await fetchInvite(store, code);
  check(typeof after === 'object' && after.reply?.answer === 'yes' && after.reply.note === 'Ура!', 'sender sees the reply on the next fetch');

  console.log('Языки / Мови / Languages');
  const texts: L[] = [
    ...SYNC_WORDS, ...SYNC_PENALTIES, ...WHO_STATEMENTS, ...FORFEITS, ...DATE_MISSIONS,
    ...MISSIONS.map((m) => m.text), ...WISHES.map((w) => w.text), ...SERVICES.map((s) => s.text),
    ...BET_QUESTIONS.flatMap((q) => [q.q, ...q.options]), ...CHOICES.flatMap((c) => [c.a, c.b]), ...CLOSER, ...DATE_QUESTIONS.flatMap((q) => [q.prompt, ...q.options]),
    ...ADULT_TAGS.flatMap((t) => [t.label, t.hint]), ...INVITE_PLANS.map((p) => p.label), ...INVITE_DRESS, ...INVITE_NOTES,
  ];
  const missing = texts.filter((t) => !t.ru.trim() || !t.uk.trim() || !t.en.trim());
  check(missing.length === 0, `every content card has ru/uk/en text (${texts.length} texts)`);
  check(texts.every((t) => !/[А-Яа-яЁёІіЇїЄєҐґ]/.test(t.en)), 'English content has no Cyrillic left over');
  const keys = Object.keys(DICTS.ru);
  const emptyUi = (['uk', 'en'] as const).flatMap((l) => keys.filter((k) => {
    const v = DICTS[l][k as keyof typeof DICTS.ru];
    return typeof v === 'string' ? !v.trim() : v.some((x) => !x.trim());
  }));
  check(emptyUi.length === 0, `UI dictionary complete in all languages (${keys.length} keys)`);
  const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join();
  const badParams = keys.filter((k) => {
    const v = DICTS.ru[k as keyof typeof DICTS.ru];
    return typeof v === 'string' && (['uk', 'en'] as const).some((l) => placeholders(DICTS[l][k as keyof typeof DICTS.ru] as string) !== placeholders(v));
  });
  check(badParams.length === 0, `translations keep the same {placeholders}${badParams.length ? ': ' + badParams.join(', ') : ''}`);
  check([1, 2, 5, 21].map((n) => pluralIndex('ru', n)).join() === '0,1,2,0' && [1, 3, 11].map((n) => pluralIndex('uk', n)).join() === '0,1,2' && [1, 2].map((n) => pluralIndex('en', n)).join() === '0,2', 'plural forms per language');
  check(DEFAULT_LANG === 'uk', 'Ukrainian is the default language');
  check(fmt('{a} & {b}', { a: 'Аня', b: 'Max' }) === 'Аня & Max', 'message params');
  const parts = encodeSummary([['sum.who', { n: 3, total: 5, name: 'Аня' }]]);
  check(decodeSummary(parts)?.[0][0] === 'sum.who' && decodeSummary('Старая запись') === null, 'evening log stores keys (each phone translates), old plain text still readable');
  const wire = JSON.stringify({ data: a.view.game.data, log: a.view.log.map((e) => e.result).filter((r) => decodeSummary(r)) });
  check(!/Согласны|Agreed|Згодні|Победа|Winner/.test(wire), 'no translated UI text in shared room state');


  console.log('Сохранённые комнаты хоста');
  {
    const DAY = 24 * 60 * 60 * 1000;
    const NOW = 100 * DAY;
    const fake = (rooms: Record<string, number | string>) => {
      const m = new Map<string, string>(Object.entries(rooms).map(([code, at]) => [hostStateKey(code), typeof at === 'number' ? JSON.stringify({ code, updatedAt: at }) : at]));
      m.set('cg:name', 'Аня');
      return {
        m,
        get length() {
          return m.size;
        },
        key: (i: number) => [...m.keys()][i] ?? null,
        getItem: (k: string) => m.get(k) ?? null,
        removeItem: (k: string) => void m.delete(k),
      };
    };
    const s1 = fake({ NEW1: NOW - DAY, OLD1: NOW - 8 * DAY, BAD1: '{oops' });
    const dropped = pruneHostedRooms(s1, NOW);
    check(dropped.sort().join() === 'BAD1,OLD1' && s1.m.has(hostStateKey('NEW1')) && s1.m.get('cg:name') === 'Аня', 'rooms older than a week and unreadable ones are removed, other keys untouched');
    const many = fake(Object.fromEntries(Array.from({ length: 14 }, (_, i) => [`R${i}`, NOW - i * 1000])));
    pruneHostedRooms(many, NOW);
    check(many.m.size === 11 && many.m.has(hostStateKey('R0')) && !many.m.has(hostStateKey('R10')), 'only the 10 newest rooms are kept');
    const quota = fake({ CUR: NOW - 9 * DAY, A: NOW, B: NOW });
    pruneHostedRooms(quota, NOW, { maxCount: 0, keep: 'CUR' });
    check(quota.m.has(hostStateKey('CUR')) && quota.m.size === 2, 'on quota error every other room goes, the one being saved stays');
  }

  console.log('Ступень знакомства и острота');
  {
    const combos = [[1, 1], [1, 2], [2, 1], [2, 2], [2, 3], [3, 1], [3, 2], [3, 3]] as const;
    const short = combos.flatMap(([stage, spice]) => {
      const st = { stage, spice } as const;
      return ([
        ['who', deckFor(WHO_STATEMENTS, st).length, 10],
        ['bets', deckFor(BET_QUESTIONS, st).length, 10],
        ['forfeits', deckFor(FORFEITS, st).length, 8],
        ['sync penalties', deckFor(SYNC_PENALTIES, st).length, 8],
        ['spy', deckFor(MISSIONS, st).length, 10],
        ['date questions', deckFor(DATE_QUESTIONS, st).length, 3],
        ['this or that', deckFor(CHOICES, st).length, 10],
        ['closer', deckFor(CLOSER, st).length, 12],
      ] as [string, number, number][]).filter(([, n, min]) => n < min).map(([k, n]) => `${k} s${stage}/sp${spice}=${n}`);
    });
    check(short.length === 0, `every stage × spice has enough cards${short.length ? ': ' + short.join(', ') : ''}`);
    const firstDate = JSON.stringify([...deckFor(WHO_STATEMENTS, { stage: 1, spice: 2 }), ...deckFor(BET_QUESTIONS, { stage: 1, spice: 2 })]);
    check(!/люблю|любви|годовщин|ссор|постел/i.test(firstDate), 'first-date decks skip "I love you", anniversaries, fights and bed talk');
    check(effectiveSpice({ stage: 1, spice: 3 }) === 2 && effectiveSpice({ stage: 2, spice: 3 }) === 3 && effectiveSpice({}) === 1, 'spicy tops out at flirty on a first date; default is light');
    check(deckFor(WHO_STATEMENTS, { stage: 2, spice: 1 }).every((i) => (i.spice ?? 1) === 1), 'light = only light cards');
    check(deckFor(WHO_STATEMENTS, { stage: 3, spice: 3 }).every((i) => (i.spice ?? 1) >= 2), 'spicy = flirty and spicy cards only');
    check(deckFor(WHO_STATEMENTS, {}).length === deckFor(WHO_STATEMENTS, { stage: 2 }).length, 'old rooms without a stage get the middle one');
    const room = createRoom('STGE', 'p1', 'Аня', 0);
    check(applyAction(room, 'p1', { type: 'setSettings', stage: 3, spice: 2 }, 1).ok && room.settings.stage === 3 && room.settings.spice === 2, 'stage and spice stored in room settings');
    check(!applyAction(room, 'p1', { type: 'setSettings', stage: 7 as never }, 2).ok && !applyAction(room, 'p1', { type: 'setSettings', spice: 0 as never }, 3).ok, 'unknown stage / spice rejected');
    const themed = decodeInvite(encodeInvite({ ...emptyInvite('Аня'), plan: 'Каток', theme: 'neon', tease: '1' }));
    check(themed?.theme === 'neon' && themed?.tease === '1', 'invite keeps its card style and the runaway-No flag');
    const odd = decodeInvite(encodeInvite({ ...emptyInvite('Аня'), plan: 'Каток', theme: '<script>', tease: 'yes' }));
    check(odd?.theme === '' && odd?.tease === '', 'unknown style / flag values are dropped');
  }

  console.log('Ставка вечера и химия');
  {
    const ids = STAKES.map((s) => s.id);
    check(new Set(ids).size === ids.length && ids.every((id) => /^[a-z][a-zA-Z]{1,23}$/.test(id)) && !ids.includes(CUSTOM_STAKE), 'stake ids unique and storable');
    check(STAKES.every((s) => s.text.ru && s.text.uk && s.text.en && !/[А-Яа-яІіЇїЄєҐґ]/.test(s.text.en)), 'every stake in ru/uk/en');
    const firstLight = stakesFor({ stage: 1, spice: 1 }).map((s) => s.id);
    const coupleFlirty = stakesFor({ stage: 3, spice: 2 }).map((s) => s.id);
    check(firstLight.length >= 8 && !firstLight.includes('breakfast') && !firstLight.includes('kiss') && coupleFlirty.includes('massage') && coupleFlirty.includes('dessert'), 'stakes fit the stage; flirty ones only on a flirty evening');

    const room = createRoom('STAK', 'p1', 'Аня', 0);
    joinRoom(room, 'p2', 'Макс', 0);
    check(applyAction(room, 'p2', { type: 'setSettings', stake: 'dessert' }, 1).ok && room.settings.stake === 'dessert', 'either player sets the stake (stored as an id)');
    check(!applyAction(room, 'p1', { type: 'setSettings', stake: 'Угощает!' }, 2).ok && room.settings.stake === 'dessert', 'stake that is not an id rejected');
    applyAction(room, 'p1', { type: 'setSettings', stake: CUSTOM_STAKE, stakeText: `  ${'я'.repeat(90)}  ` }, 3);
    check(room.settings.stake === CUSTOM_STAKE && room.settings.stakeText?.length === 60, 'own stake text trimmed and capped');
    check(currentStake(room.settings)?.text === room.settings.stakeText && currentStake({ stake: 'nope' }) === null && currentStake({ stake: 'taxi' })?.emoji === '🚕', 'current stake resolves ids, own text, unknown ids');
    applyAction(room, 'p1', { type: 'setSettings', stake: null }, 4);
    check(room.settings.stake === undefined, 'stake can be cleared');
    check(!applyAction(room, 'p1', { type: 'setSettings', coinAt: -5 }, 5).ok, 'bad coin time rejected');

    applyAction(room, 'p1', { type: 'selectGame', gameId: 'sync', seed: 11 }, 10);
    applyAction(room, 'p1', { type: 'logGame', result: '[]', stats: { win: 'p1', hit: 9, of: 4 } }, 11);
    applyAction(room, 'p1', { type: 'selectGame', gameId: 'tot', seed: 12 }, 12);
    applyAction(room, 'p1', { type: 'logGame', result: '[]', stats: { win: 'intruder', hit: 1, of: 999 } as never }, 13);
    const [e1, e2] = room.log ?? [];
    check(e1.stats?.win === 'p1' && e1.stats.hit === 4 && e1.stats.of === 4 && e2.stats === undefined, 'game stats cleaned: hit ≤ of, unknown winner and huge counts dropped');

    const log = [
      { seed: 1, gameId: 'bets' as const, result: '', at: 100, stats: { win: 'p2', hit: 3, of: 5 } },
      { seed: 2, gameId: 'sync' as const, result: '', at: 200, stats: { hit: 6, of: 8 } },
      { seed: 3, gameId: 'spy' as const, result: '', at: 300, stats: { win: 'p1' } },
      { seed: 4, gameId: 'closer' as const, result: '', at: 400 },
    ];
    const players = [{ id: 'p1' }, { id: 'p2' }];
    const sc = eveningScore(players, log);
    check(sc.crowns.p1 === 1 && sc.crowns.p2 === 1 && sc.leader === null && sc.chemistry === 69 && sc.games === 4, 'evening score: crowns per winner, chemistry = matched / compared rounds');
    check(eveningScore(players, log.slice(0, 2)).leader === 'p2' && eveningScore(players, []).chemistry === null, 'leader with more crowns; no chemistry before matching games');
    check(chemistryTier(30) === 1 && chemistryTier(50) === 2 && chemistryTier(69) === 3 && chemistryTier(90) === 4, 'chemistry tiers');
    const tie = verdictOf('STAK', players, log, {});
    const flipped = verdictOf('STAK', players, log, { coinAt: lastLogAt(log) });
    const otherOrder = verdictOf('STAK', [...players].reverse(), log, { coinAt: 400 });
    check(tie.kind === 'tie' && tie.loser === null && flipped.kind === 'tie' && !!flipped.loser && otherOrder.kind === 'tie' && otherOrder.loser === flipped.loser, 'tie waits for the coin; the coin gives the same loser on both phones');
    check(verdictOf('STAK', players, [...log, { seed: 5, gameId: 'spy', result: '', at: 500, stats: { win: 'p1' } }], { coinAt: 400 }).kind === 'winner', 'a new win after the coin settles it normally');
    const losers = new Set(Array.from({ length: 40 }, (_, i) => coinLoser('STAK', i * 1000, players)));
    check(losers.size === 2, 'the coin can land on either player');

    const syncRoom = createRoom('SYNC', 'p1', 'Аня', 0);
    joinRoom(syncRoom, 'p2', 'Макс', 0);
    applyAction(syncRoom, 'p1', { type: 'selectGame', gameId: 'sync', seed: 5, scores: { team: 2 }, data: { 'res:0': true, 'res:1': true, 'res:2': false, 'res:3': 'skip' } }, 1);
    const betsRoom = createRoom('BETS', 'p1', 'Аня', 0);
    joinRoom(betsRoom, 'p2', 'Макс', 0);
    applyAction(betsRoom, 'p1', { type: 'selectGame', gameId: 'bets', phase: 'results', seed: 6, scores: { 'chips:p1': 4, 'chips:p2': 13 }, data: { 'res:0': 'hit', 'res:1': 'miss', 'res:2': 'hit' } }, 1);
    const ss = gameStats(projectRoom(syncRoom, 'p1'));
    const bs = gameStats(projectRoom(betsRoom, 'p1'));
    check(ss?.hit === 2 && ss.of === 3 && ss.win === undefined, 'Синхрон adds chemistry (skips not counted), no winner');
    check(bs?.win === 'p2' && bs.hit === 2 && bs.of === 3, 'Ставки: more chips wins the evening point, guesses count toward chemistry');

    b.act({ type: 'setSettings', stake: 'taxi' });
    await a.untilView((v) => v.settings.stake === 'taxi', 'stake from guest');
    await b.untilView((v) => v.settings.stake === 'taxi', 'stake back on guest');
    check(true, 'stake set on one phone shows on both');
  }

  a.t.close();
  b.t.close();
  console.log(failures ? `\n${failures} check(s) FAILED` : '\nAll checks passed');
  process.exit(failures ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
