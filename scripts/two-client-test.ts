/**
 * End-to-end protocol test: starts the real server, connects two WebSocket
 * clients, creates + joins a room and plays a round of every game.
 * Run: npm run test:e2e   (expects nothing else; picks a free port)
 */
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { WebSocket } from 'ws';
import type { Action, ClientMessage, RoomView, ServerMessage } from '../shared/types.ts';

const PORT = 18000 + Math.floor(Math.random() * 1000);
const URL = `ws://localhost:${PORT}/ws`;
let failures = 0;
function check(cond: unknown, label: string) {
  if (cond) console.log(`  ✓ ${label}`);
  else {
    failures++;
    console.log(`  ✗ ${label}`);
  }
}

class Client {
  ws!: WebSocket;
  view: RoomView | null = null;
  errors: string[] = [];
  code = '';
  private waiters: { pred: (v: RoomView) => boolean; resolve: (v: RoomView) => void }[] = [];
  readonly id: string;
  readonly name: string;
  constructor(id: string, name: string) {
    this.id = id;
    this.name = name;
  }

  async connect(hello: Omit<Extract<ClientMessage, { t: 'hello' }>, 't' | 'playerId' | 'name'>) {
    this.ws = new WebSocket(URL);
    this.ws.on('message', (d) => this.onMsg(JSON.parse(d.toString()) as ServerMessage));
    await once(this.ws, 'open');
    this.raw({ t: 'hello', playerId: this.id, name: this.name, ...hello });
  }
  private onMsg(m: ServerMessage) {
    if (m.t === 'welcome') this.code = m.code;
    if (m.t === 'error') this.errors.push(m.code);
    if (m.t === 'state') {
      this.view = m.view;
      this.waiters = this.waiters.filter((w) => (w.pred(m.view) ? (w.resolve(m.view), false) : true));
    }
  }
  raw(m: ClientMessage) {
    this.ws.send(JSON.stringify(m));
  }
  act(a: Action) {
    this.raw({ t: 'action', action: a });
  }
  until(pred: (v: RoomView) => boolean, ms = 3000): Promise<RoomView> {
    if (this.view && pred(this.view)) return Promise.resolve(this.view);
    return new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new Error(`timeout waiting on ${this.name}`)), ms);
      this.waiters.push({ pred, resolve: (v) => (clearTimeout(t), resolve(v)) });
    });
  }
  close() {
    this.ws.close();
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const server = spawn(process.execPath, ['server/index.ts'], { env: { ...process.env, PORT: String(PORT) }, stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise<void>((resolve) => server.stdout!.on('data', (d) => String(d).includes('server on') && resolve()));
  try {
    const a = new Client('pid-alice', 'Алиса');
    const b = new Client('pid-bob', 'Борис');

    console.log('Room');
    await a.connect({ create: true });
    await a.until((v) => v.players.length === 1);
    check(/^[A-Z0-9]{4}$/.test(a.code), `room created with code ${a.code}`);
    await b.connect({ code: a.code.toLowerCase() });
    await a.until((v) => v.players.length === 2);
    const bv = await b.until((v) => v.players.length === 2);
    check(bv.players.map((p) => p.name).join(',') === 'Алиса,Борис', 'second phone joined (code is case-insensitive)');
    const c = new Client('pid-eve', 'Ева');
    await c.connect({ code: a.code });
    await sleep(200);
    check(c.errors.includes('room_full'), 'third player rejected (room_full)');
    c.close();
    const html = await fetch(`http://localhost:${PORT}/r/${a.code}`).then((r) => r.text()).catch(() => '');
    check(html.includes('<div id="root">') || html.includes('npm run build'), 'GET /r/CODE served (SPA fallback)');

    console.log('Синхрон');
    a.act({ type: 'batch', actions: [{ type: 'selectGame', gameId: 'sync', phase: 'play', seed: 42, scores: { team: 0 } }, { type: 'startTimer', key: 'sync:0', ms: 23000 }] });
    await b.until((v) => v.game.id === 'sync' && !!v.timers['sync:0']);
    check(true, 'game selected on both phones, timer synced');
    a.act({ type: 'submitSecret', key: 'sync:0', value: 'Солнце' });
    await b.until((v) => v.submitted['sync:0']?.length === 1);
    check(!('sync:0' in b.view!.mine) && !b.view!.revealed['sync:0'], 'partner sees "submitted" but not the value');
    b.act({ type: 'submitSecret', key: 'sync:0', value: 'солнце' });
    const rv = await a.until((v) => !!v.revealed['sync:0']);
    const vals = rv.revealed['sync:0'];
    check(vals.kind === 'all' && vals.values['pid-bob'] === 'солнце', 'simultaneous reveal after both answered');
    const next: Action = {
      type: 'batch',
      if: { gameId: 'sync', phase: 'play', round: 0 },
      actions: [{ type: 'addScore', key: 'team', delta: 1 }, { type: 'patchGame', round: 1 }, { type: 'startTimer', key: 'sync:1', ms: 23000 }],
    };
    a.act(next);
    b.act(next); // double tap from both phones
    await a.until((v) => v.game.round === 1);
    await sleep(150);
    check(a.view!.scores.team === 1 && a.view!.game.round === 1, 'guarded "next" applied once (team=1, round=1)');

    console.log('Ставки на тебя');
    a.act({ type: 'selectGame', gameId: 'bets', phase: 'play', seed: 7, scores: { 'chips:pid-alice': 10, 'chips:pid-bob': 10 } });
    await b.until((v) => v.game.id === 'bets');
    a.act({ type: 'submitSecret', key: 'bets:0', value: { answer: 2 } });
    b.act({ type: 'submitSecret', key: 'bets:0', value: { guess: 2, bet: 3 } });
    await a.until((v) => !!v.revealed['bets:0']);
    a.act({ type: 'batch', if: { gameId: 'bets', phase: 'play', round: 0 }, actions: [{ type: 'addScore', key: 'chips:pid-bob', delta: 3 }, { type: 'patchGame', round: 1 }] });
    await b.until((v) => v.game.round === 1);
    check(b.view!.scores['chips:pid-bob'] === 13, 'bet won, chips 10 → 13');

    console.log('Желания вслепую (18+)');
    a.act({ type: 'setProfile', ageOk: true, blocked: ['bold'] });
    b.act({ type: 'setProfile', ageOk: true, blocked: [] });
    await a.until((v) => v.players.every((p) => p.ageOk && p.boundariesSet));
    check(a.view!.blockedTags.join() === 'bold' && b.view!.myBlocked.length === 0, 'boundaries: union shared, per-player list private');
    a.act({ type: 'selectGame', gameId: 'wishes', phase: 'answer', seed: 1, data: { soft: true } });
    await b.until((v) => v.game.id === 'wishes');
    a.act({ type: 'submitSecret', key: 'wishes', value: { w01: 'yes', w02: 'no', w03: 'maybe', w04: 'yes' }, match: 'soft' });
    b.act({ type: 'submitSecret', key: 'wishes', value: { w01: 'yes', w02: 'yes', w03: 'yes', w04: 'no' }, match: 'soft' });
    const wv = await b.until((v) => !!v.revealed['wishes']);
    const w = wv.revealed['wishes'];
    check(w.kind === 'match' && JSON.stringify(w.matches) === JSON.stringify({ w01: 'yes', w03: 'maybe' }), 'only mutual yes / yes+maybe revealed');
    check(!JSON.stringify(wv).includes('"no"'), 'partner\'s "нет" never sent to the other phone');

    console.log('Аукцион желаний (18+)');
    a.act({ type: 'selectGame', gameId: 'auction', phase: 'bid', seed: 3, scores: { 'budget:pid-alice': 100, 'budget:pid-bob': 100 } });
    await b.until((v) => v.game.id === 'auction');
    a.act({ type: 'submitSecret', key: 'auction:0', value: { bid: 40 } });
    b.act({ type: 'submitSecret', key: 'auction:0', value: { bid: 25 } });
    await a.until((v) => !!v.revealed['auction:0']);
    a.act({ type: 'batch', if: { gameId: 'auction', phase: 'bid', round: 0 }, actions: [{ type: 'addScore', key: 'budget:pid-alice', delta: -40 }, { type: 'patchGame', data: { 'won:0': { winner: 'pid-alice', price: 40, lot: 'a01' } }, round: 1 }] });
    await b.until((v) => v.game.round === 1);
    check(b.view!.scores['budget:pid-alice'] === 60, 'sealed bids revealed, winner paid 40');

    console.log('Шпион за столиком');
    a.act({ type: 'selectGame', gameId: 'spy', phase: 'play', seed: 5 });
    await b.until((v) => v.game.id === 'spy');
    a.act({ type: 'batch', actions: [{ type: 'submitSecret', key: 'spy:pid-alice:1', value: { mission: 'm01' }, reveal: 'manual' }, { type: 'patchGame', data: { 'cur:pid-alice': 1, 'opts:pid-alice:1': ['m05', 'm01', 'm09', 'm12'] } }] });
    await b.until((v) => v.game.data['cur:pid-alice'] === 1);
    check(a.view!.mine['spy:pid-alice:1'] !== undefined && b.view!.mine['spy:pid-alice:1'] === undefined, 'mission visible only to its owner');
    const guess: Action = { type: 'batch', if: { gameId: 'spy', absent: ['res:pid-alice:1'] }, actions: [{ type: 'reveal', key: 'spy:pid-alice:1' }, { type: 'patchGame', data: { 'res:pid-alice:1': { kind: 'guess', pick: 'm01' } } }] };
    b.act(guess);
    const sv = await a.until((v) => !!v.revealed['spy:pid-alice:1']);
    const sr = sv.revealed['spy:pid-alice:1'];
    check(sr.kind === 'all' && (sr.values['pid-alice'] as { mission: string }).mission === 'm01', 'partner guessed → mission revealed');

    console.log('Reconnect');
    const ver = b.view!.version;
    b.close();
    await a.until((v) => v.players.find((p) => p.id === 'pid-bob')?.connected === false);
    check(true, 'partner shown offline after disconnect');
    const b2 = new Client('pid-bob', 'Борис');
    await b2.connect({ code: a.code });
    const back = await b2.until((v) => v.game.id === 'spy');
    check(back.version > ver && back.players.find((p) => p.id === 'pid-bob')?.connected === true, 'same playerId rejoins and gets full state');
    a.close();
    b2.close();
  } finally {
    server.kill();
  }
  console.log(failures ? `\n${failures} check(s) FAILED` : '\nAll checks passed');
  process.exit(failures ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
