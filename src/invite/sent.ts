import { loadJson, saveJson } from '../lib/storage.ts';
import type { Invite, InviteReply } from './invite.ts';

/** Invites sent from this browser, newest first; replies are matched by invite id. */
export interface SentInvite {
  invite: Invite;
  sentAt: number;
  reply?: InviteReply;
}

const KEY = 'wink:sentInvites';
const MAX = 20;

export const loadSent = () => loadJson<SentInvite[]>(KEY, []);

export function rememberSent(invite: Invite) {
  const list = loadSent().filter((s) => s.invite.id !== invite.id);
  saveJson(KEY, [{ invite, sentAt: Date.now() }, ...list].slice(0, MAX));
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
