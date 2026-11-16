import type { BusMessage, PresenceMember } from '../../shared/types.ts';

export type BusStatus = 'connecting' | 'online' | 'offline';

export interface BusHandlers {
  onMessage: (msg: BusMessage) => void;
  /** Full list of members currently present on the channel (including me). */
  onPresence: (members: PresenceMember[]) => void;
  onStatus: (status: BusStatus) => void;
}

/** A broadcast channel with presence. Implemented by Supabase Realtime and by an in-memory fake for tests. */
export interface Bus {
  send: (msg: BusMessage) => void;
  close: () => void;
}

export type BusFactory = (channel: string, me: PresenceMember, handlers: BusHandlers) => Bus;

interface MemoryMember {
  me: PresenceMember;
  h: BusHandlers;
}

/**
 * In-memory fake of a Realtime channel: async delivery to all *other* members
 * (like Supabase `broadcast.self = false`) and presence sync on join/leave.
 * `log` records all traffic; `drop` lets tests simulate lost messages.
 */
export class MemoryHub {
  private channels = new Map<string, Set<MemoryMember>>();
  readonly log: { channel: string; from: string; msg: BusMessage }[] = [];
  drop: ((msg: BusMessage) => boolean) | null = null;

  private presence(channel: string) {
    const set = this.channels.get(channel);
    if (!set) return;
    const members = [...set].map((m) => m.me);
    for (const m of set) setTimeout(() => m.h.onPresence(members), 0);
  }

  factory: BusFactory = (channel, me, h) => {
    const member: MemoryMember = { me, h };
    let closed = false;
    h.onStatus('connecting');
    setTimeout(() => {
      if (closed) return;
      if (!this.channels.has(channel)) this.channels.set(channel, new Set());
      this.channels.get(channel)!.add(member);
      h.onStatus('online');
      this.presence(channel);
    }, 0);
    return {
      send: (msg) => {
        if (closed) return;
        this.log.push({ channel, from: me.id, msg });
        if (this.drop?.(msg)) return;
        for (const m of this.channels.get(channel) ?? []) {
          if (m !== member) setTimeout(() => m.h.onMessage(structuredClone(msg)), 0);
        }
      },
      close: () => {
        closed = true;
        this.channels.get(channel)?.delete(member);
        this.presence(channel);
      },
    };
  };
}
