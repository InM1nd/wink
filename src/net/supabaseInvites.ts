import type { SupabaseClient } from '@supabase/supabase-js';
import type { InviteStore } from '../invite/store.ts';

/**
 * Invite store over Supabase RPCs (see supabase/migrations/*_invites.sql).
 * Own lazy client, separate from supabaseBus.ts: invites live outside rooms, and keeping
 * them apart preserves the two-client trick in scripts/live-supabase-test.ts.
 */
export function supabaseInviteStore(url: string, key: string): InviteStore {
  let client: Promise<SupabaseClient> | null = null;
  const sb = () =>
    (client ??= import('@supabase/supabase-js').then(({ createClient }) => createClient(url, key, { auth: { persistSession: false } })));
  const call = async <T>(fn: string, args: Record<string, unknown>): Promise<T> => {
    const { data, error } = await (await sb()).rpc(fn, args);
    if (error) throw new Error(error.message);
    return data as T;
  };
  return {
    create: (payload) => call<string>('create_invite', { payload }),
    get: (code) => call<{ payload: unknown; reply: unknown } | null>('get_invite', { code }),
    reply: (code, reply) => call<boolean>('reply_invite', { code, reply }),
  };
}
