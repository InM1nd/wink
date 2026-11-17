import { loadJson, saveJson } from '../lib/storage.ts';
import type { Invite, InviteReply } from './invite.ts';
import { fetchInvite, type InviteStore } from './store.ts';

/** Invites sent from this browser, newest first; replies are matched by invite id (= short code when there is one). */
export interface SentInvite {
  invite: Invite;
  sentAt: number;
  /** Short link code: the reply is polled from the server. Absent for long (self-contained) links. */
  code?: string;
  /** Path that was shared, to copy it again. */
  path?: string;
  reply?: InviteReply;
}

const KEY = 'wink:sentInvites';
const MAX = 20;

export const loadSent = () => loadJson<SentInvite[]>(KEY, []);

export function rememberSent(invite: Invite, extra: { code?: string; path?: string } = {}) {
  const list = loadSent().filter((s) => s.invite.id !== invite.id);
  saveJson(KEY, [{ invite, sentAt: Date.now(), ...extra }, ...list].slice(0, MAX));
}

/** Marks the matching sent invite as answered. Returns true if it was ours. */
export function rememberReply(reply: InviteReply): boolean {
  if (!reply.id) return false;
  const list = loadSent();
  const item = list.find((s) => s.invite.id === reply.id);
  if (!item) return false;
  item.reply = reply;
  saveJson(KEY, list);
  return true;
}

/** Pulls replies for short-link invites. The invitee may change their mind, so answered ones are refreshed too. */
export async function refreshSent(store: InviteStore | null): Promise<SentInvite[]> {
  const list = loadSent();
  if (!store) return list;
  let changed = false;
  await Promise.all(
    list
      .filter((s) => s.code)
      .slice(0, 10)
      .map(async (s) => {
        const r = await fetchInvite(store, s.code!);
        if (typeof r === 'object' && r.reply && JSON.stringify(r.reply) !== JSON.stringify(s.reply)) {
          s.reply = { ...r.reply, id: s.invite.id };
          changed = true;
        }
      }),
  );
  if (changed) saveJson(KEY, list);
  return list;
}
