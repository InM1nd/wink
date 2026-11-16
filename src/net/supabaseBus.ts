import type { RealtimeChannel, SupabaseClient } from '@supabase/supabase-js';
import type { BusMessage, PresenceMember } from '../../shared/types.ts';
import type { BusFactory } from './bus.ts';

let client: Promise<SupabaseClient> | null = null;

function getClient(url: string, key: string): Promise<SupabaseClient> {
  // Lazy import keeps supabase-js out of the initial bundle (one-phone mode does not need it).
  client ??= import('@supabase/supabase-js').then(({ createClient }) =>
    createClient(url, key, { auth: { persistSession: false }, realtime: { params: { eventsPerSecond: 20 } } }),
  );
  return client;
}

/** Supabase Realtime: Broadcast (event "msg") + Presence (key = player id). No database tables. */
export function supabaseBusFactory(url: string, key: string): BusFactory {
  return (channelName, me, h) => {
    let ch: RealtimeChannel | null = null;
    let sb: SupabaseClient | null = null;
    let ready = false;
    let closed = false;
    const queue: BusMessage[] = [];
    h.onStatus('connecting');

    void getClient(url, key).then((c) => {
      if (closed) return;
      sb = c;
      const channel = c.channel(channelName, { config: { broadcast: { self: false }, presence: { key: me.id } } });
      ch = channel;
      channel.on('broadcast', { event: 'msg' }, ({ payload }) => h.onMessage(payload as BusMessage));
      channel.on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState<PresenceMember>();
        const byId = new Map<string, PresenceMember>();
        for (const metas of Object.values(state)) for (const m of metas) byId.set(m.id, { id: m.id, role: m.role });
        h.onPresence([...byId.values()]);
      });
      channel.subscribe((status) => {
        if (closed) return;
        if (status === 'SUBSCRIBED') {
          ready = true;
          h.onStatus('online');
          void channel.track({ id: me.id, role: me.role });
          for (const m of queue.splice(0)) void channel.send({ type: 'broadcast', event: 'msg', payload: m });
        } else {
          ready = false;
          h.onStatus(status === 'CLOSED' ? 'offline' : 'connecting');
        }
      });
    });

    return {
      send: (msg) => {
        if (ch && ready) void ch.send({ type: 'broadcast', event: 'msg', payload: msg });
        else queue.push(msg);
      },
      close: () => {
        closed = true;
        if (ch && sb) void sb.removeChannel(ch);
      },
    };
  };
}
