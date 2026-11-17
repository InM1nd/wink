import type { Invite, InviteReply } from './invite.ts';
import { cleanInvite, cleanReply, encodeInvite } from './invite.ts';

/** Server side of short invite links (Supabase RPCs in production, in-memory fake in tests). */
export interface InviteStore {
  create(payload: Invite): Promise<string>;
  get(code: string): Promise<{ payload: unknown; reply: unknown } | null>;
  reply(code: string, reply: InviteReply): Promise<boolean>;
}

/** 8 chars, no 0/O/1/I — must match the SQL check. */
export const SHORT_CODE = /^[A-HJ-NP-Z2-9]{8}$/;
export const isShortCode = (s: string) => SHORT_CODE.test(s.toUpperCase());

export function withTimeout<T>(p: Promise<T>, ms = 3000): Promise<T> {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('timeout')), ms);
    p.then((v) => (clearTimeout(t), resolve(v)), (e) => (clearTimeout(t), reject(e)));
  });
}

export type Published = { kind: 'short'; code: string; path: string } | { kind: 'long'; path: string };

/**
 * Short link when the store works, otherwise the self-contained long link.
 * The fallback is the normal path in dev/offline, so this never throws and never hangs.
 */
export async function publishInvite(store: InviteStore | null, inv: Invite): Promise<Published> {
  if (store) {
    try {
      const code = await withTimeout(store.create({ ...inv, id: '' }));
      if (isShortCode(code)) return { kind: 'short', code, path: `/i/${code}` };
    } catch {
      /* fall through to the long link */
    }
  }
  return { kind: 'long', path: `/i/${encodeInvite(inv)}` };
}

/** Server payloads are untrusted (anyone can call create_invite): clean like a link. */
export async function fetchInvite(store: InviteStore | null, code: string): Promise<{ invite: Invite; reply: InviteReply | null } | 'missing' | 'offline'> {
  if (!store) return 'offline';
  try {
    const row = await withTimeout(store.get(code.toUpperCase()), 6000);
    if (!row) return 'missing';
    const invite = cleanInvite(row.payload);
    if (!invite) return 'missing';
    invite.id = code.toUpperCase();
    return { invite, reply: row.reply ? cleanReply(row.reply) : null };
  } catch {
    return 'offline';
  }
}

export async function saveReply(store: InviteStore | null, code: string, reply: InviteReply): Promise<boolean> {
  if (!store) return false;
  try {
    return await withTimeout(store.reply(code.toUpperCase(), reply));
  } catch {
    return false;
  }
}

/** In-memory store for tests (mirrors the SQL functions' contract). */
export function memoryInviteStore(): InviteStore & { rows: Map<string, { payload: unknown; reply: unknown }> } {
  const rows = new Map<string, { payload: unknown; reply: unknown }>();
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return {
    rows,
    async create(payload) {
      let code = '';
      for (let i = 0; i < 8; i++) code += alphabet[Math.floor(Math.random() * 32)];
      rows.set(code, { payload: JSON.parse(JSON.stringify(payload)), reply: null });
      return code;
    },
    async get(code) {
      return rows.get(code) ?? null;
    },
    async reply(code, reply) {
      const row = rows.get(code);
      if (!row) return false;
      row.reply = JSON.parse(JSON.stringify(reply));
      return true;
    },
  };
}
