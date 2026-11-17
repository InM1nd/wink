import type { BusFactory } from './bus.ts';
import { supabaseBusFactory } from './supabaseBus.ts';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/** Browser UI tests can inject a fake channel (see scripts/ui-smoke.py). */
function testBus(): BusFactory | undefined {
  return (globalThis as { __CG_TEST_BUS__?: BusFactory }).__CG_TEST_BUS__;
}

/** True when two-phone mode is available (Supabase credentials in the build). */
export function isOnlineConfigured(): boolean {
  return !!testBus() || !!(url && key);
}

export function getBusFactory(): BusFactory | null {
  return testBus() ?? (url && key ? supabaseBusFactory(url, key) : null);
}

/** Short invite links. Lazy: supabase-js loads only when an invite is sent or opened. Tests can inject `__CG_TEST_INVITES__`. */
export async function getInviteStore(): Promise<import('../invite/store.ts').InviteStore | null> {
  const injected = (globalThis as { __CG_TEST_INVITES__?: import('../invite/store.ts').InviteStore }).__CG_TEST_INVITES__;
  if (injected) return injected;
  if (!url || !key) return null;
  const { supabaseInviteStore } = await import('./supabaseInvites.ts');
  return supabaseInviteStore(url, key);
}
