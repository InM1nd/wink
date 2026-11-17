/**
 * Live check against a real Supabase project (two separate clients = two phones).
 * Run: VITE_SUPABASE_URL=... VITE_SUPABASE_ANON_KEY=... node scripts/live-supabase-test.ts
 */
import { RealtimeTransport, type KV } from '../src/net/realtime.ts';
import type { TransportState } from '../src/net/transport.ts';
import type { BusFactory } from '../src/net/bus.ts';

const url = process.env.VITE_SUPABASE_URL!, key = process.env.VITE_SUPABASE_ANON_KEY!;
if (!url || !key) throw new Error('set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY');
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const kv = (): KV => { const m = new Map<string, string>(); return { get: (k) => m.get(k) ?? null, set: (k, v) => void m.set(k, v) }; };
// separate module instances => separate supabase clients (like two phones)
// URL specifier: tsc can't resolve `?a` query imports, Node can.
type BusModule = typeof import('../src/net/supabaseBus.ts');
const loadBus = (tag: string) => import(new URL(`../src/net/supabaseBus.ts?${tag}`, import.meta.url).href) as Promise<BusModule>;
const fA: BusFactory = (await loadBus('a')).supabaseBusFactory(url, key);
const fB: BusFactory = (await loadBus('b')).supabaseBusFactory(url, key);
const CODE = 'T' + Math.random().toString(36).slice(2, 6).toUpperCase();
function phone(role: 'host' | 'guest', id: string, name: string, bus: BusFactory) {
  const t = new RealtimeTransport({ role, code: CODE, playerId: id, name, bus, kv: kv() });
  const p = { t, st: null as TransportState | null };
  t.subscribe((s) => (p.st = s));
  return p;
}
async function until(p: { st: TransportState | null }, pred: (s: TransportState) => boolean, label: string, ms = 15000) {
  const end = Date.now() + ms;
  while (Date.now() < end) { if (p.st && pred(p.st)) { console.log('  ✓', label); return; } await sleep(50); }
  console.log('  ✗', label, JSON.stringify(p.st?.error ?? p.st?.status)); process.exit(1);
}
const t0 = Date.now();
const a = phone('host', 'pid-a', 'Алиса', fA);
const b = phone('guest', 'pid-b', 'Борис', fB);
await until(b, (s) => (s.view?.players.length ?? 0) === 2, `guest joined room ${CODE} via Supabase`);
await until(a, (s) => !!s.view?.players[1]?.connected, 'host sees guest online');
console.log(`  join took ${Date.now() - t0} ms`);
const t1 = Date.now();
b.t.send({ type: 'selectGame', gameId: 'sync', phase: 'play', seed: 1, scores: { team: 0 } });
await until(a, (s) => s.view?.game.id === 'sync', 'guest action reached host');
await until(b, (s) => s.view?.game.id === 'sync', 'host state came back to guest');
console.log(`  round trip ${Date.now() - t1} ms`);
a.t.close(); b.t.close();
await sleep(500);

// Short invite links (needs supabase/migrations/*_invites.sql applied).
const { supabaseInviteStore } = await import('../src/net/supabaseInvites.ts');
const { publishInvite, fetchInvite, saveReply } = await import('../src/invite/store.ts');
const { emptyInvite, makeReply } = await import('../src/invite/invite.ts');
const ok = (cond: unknown, label: string) => { console.log(cond ? '  ✓' : '  ✗', label); if (!cond) process.exit(1); };
const store = supabaseInviteStore(url, key);
const inv = { ...emptyInvite('Live test'), to: 'Макс', plan: 'Ужин вдвоём', emoji: '🍷', date: '2026-12-31', time: '20:00' };
const pub = await publishInvite(store, inv);
ok(pub.kind === 'short', `create_invite → ${pub.path}${pub.kind === 'long' ? ' (migration not applied?)' : ''}`);
const code = pub.kind === 'short' ? pub.code : '';
const got = await fetchInvite(store, code);
ok(typeof got === 'object' && got.invite.plan === inv.plan && got.reply === null, 'get_invite returns the invite');
ok(await saveReply(store, code, makeReply({ ...inv, id: code }, 'Макс', 'yes')), 'reply_invite saved');
const again = await fetchInvite(store, code);
ok(typeof again === 'object' && again.reply?.answer === 'yes', 'reply visible to the sender');
const rest = await fetch(`${url}/rest/v1/invites?select=*`, { headers: { apikey: key, Authorization: `Bearer ${key}` } });
const body = await rest.text();
ok(!rest.ok || body.trim() === '[]', `anon cannot list invites via REST (HTTP ${rest.status})`);

console.log('LIVE OK');
process.exit(0);
