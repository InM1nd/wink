/** Date invite packed into the link itself (`/i/<data>`): no server, no room. */
export interface Invite {
  from: string;
  to: string;
  plan: string;
  emoji: string;
  place: string;
  /** YYYY-MM-DD or '' */
  date: string;
  /** HH:MM or '' */
  time: string;
  dress: string;
  note: string;
  /** Short random id so the sender can match a reply to what they sent. '' in links made before replies existed. */
  id: string;
  /** Card look: one of INVITE_THEMES; '' = classic. */
  theme: string;
  /** '1' = the joke runaway «No» button on the recipient's side. */
  tease: string;
}

export const INVITE_THEMES = ['classic', 'neon', 'ticket', 'minimal'] as const;
export type InviteTheme = (typeof INVITE_THEMES)[number];
export const inviteTheme = (inv: Pick<Invite, 'theme'>): InviteTheme => ((INVITE_THEMES as readonly string[]).includes(inv.theme) ? (inv.theme as InviteTheme) : 'classic');

// Order matters (positional link format): only ever append new keys.
const LIMITS: Record<keyof Invite, number> = { from: 24, to: 24, plan: 60, emoji: 8, place: 80, date: 10, time: 5, dress: 40, note: 240, id: 12, theme: 10, tease: 1 };
const KEYS = Object.keys(LIMITS) as (keyof Invite)[];

export const emptyInvite = (from = ''): Invite => ({ from, to: '', plan: '', emoji: '💌', place: '', date: '', time: '', dress: '', note: '', id: '', theme: '', tease: '' });

export function toBase64Url(text: string): string {
  const bin = Array.from(new TextEncoder().encode(text), (b) => String.fromCharCode(b)).join('');
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function fromBase64Url(data: string): string {
  const bin = atob(data.replace(/-/g, '+').replace(/_/g, '/'));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

export function cleanInvite(raw: unknown): Invite | null {
  if (!raw || typeof raw !== 'object') return null;
  const src = raw as Record<string, unknown>;
  const out = emptyInvite();
  for (const k of KEYS) out[k] = typeof src[k] === 'string' ? (src[k] as string).trim().slice(0, LIMITS[k]) : '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(out.date)) out.date = '';
  if (!/^\d{2}:\d{2}$/.test(out.time)) out.time = '';
  if (!/^[A-Za-z0-9-]*$/.test(out.id)) out.id = '';
  out.theme = inviteTheme(out) === 'classic' ? '' : out.theme;
  if (out.tease !== '1') out.tease = '';
  return out.from && out.plan ? out : null;
}

export function encodeInvite(inv: Invite): string {
  // Positional array keeps the link short.
  return toBase64Url(JSON.stringify(KEYS.map((k) => inv[k])));
}

export function decodeInvite(data: string): Invite | null {
  try {
    const arr: unknown = JSON.parse(fromBase64Url(data));
    if (!Array.isArray(arr)) return null;
    return cleanInvite(Object.fromEntries(KEYS.map((k, i) => [k, arr[i]])));
  } catch {
    return null;
  }
}

export const inviteLink = (origin: string, inv: Invite) => `${origin}/i/${encodeInvite(inv)}`;

/** How to print a date/time: the viewer's locale and their word for "at {time}". Kept as a parameter so this module stays language-free. */
export interface WhenFormat {
  locale: string;
  at: (time: string) => string;
}

export function inviteWhen(inv: Pick<Invite, 'date' | 'time'>, f: WhenFormat): string {
  const parts: string[] = [];
  if (inv.date) {
    const d = new Date(`${inv.date}T12:00:00`);
    parts.push(d.toLocaleDateString(f.locale, { weekday: 'long', day: 'numeric', month: 'long' }));
  }
  if (inv.time) parts.push(f.at(inv.time));
  return parts.join(', ');
}

/** iCalendar file so the partner can add the date to their calendar (2 h, floating local time). */
export function inviteIcs(inv: Invite, summary = `${inv.emoji} ${inv.plan} — ${inv.from}`): string | null {
  if (!inv.date) return null;
  const [h, m] = (inv.time || '19:00').split(':').map(Number);
  const pad = (n: number) => String(n).padStart(2, '0');
  const day = inv.date.replace(/-/g, '');
  const start = `${day}T${pad(h)}${pad(m)}00`;
  const end = `${day}T${pad(Math.min(23, h + 2))}${pad(m)}00`;
  const esc = (s: string) => s.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\n/g, '\\n');
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Wink//Invite//EN', 'BEGIN:VEVENT',
    `UID:${start}-${encodeInvite(inv).slice(0, 16)}@wink`, `DTSTART:${start}`, `DTEND:${end}`,
    `SUMMARY:${esc(summary)}`,
    inv.place ? `LOCATION:${esc(inv.place)}` : '',
    inv.note ? `DESCRIPTION:${esc(inv.note)}` : '',
    'END:VEVENT', 'END:VCALENDAR',
  ].filter(Boolean).join('\r\n');
}

// ---------- reply (`/a/<data>`): travels back through the chat, renders on its own ----------

export type ReplyAnswer = 'yes' | 'later';

export interface InviteReply {
  /** Invite id ('' for old invites). */
  id: string;
  answer: ReplyAnswer;
  /** Who answers (the invitee). */
  by: string;
  /** Who invited. */
  to: string;
  plan: string;
  emoji: string;
  place: string;
  date: string;
  time: string;
  /** "Давай в другой день": optional proposed date/time. */
  newDate: string;
  newTime: string;
  note: string;
}

const REPLY_LIMITS: Record<keyof InviteReply, number> = {
  id: 12, answer: 5, by: 24, to: 24, plan: 60, emoji: 8, place: 80, date: 10, time: 5, newDate: 10, newTime: 5, note: 140,
};
const REPLY_KEYS = Object.keys(REPLY_LIMITS) as (keyof InviteReply)[];
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^\d{2}:\d{2}$/;

export function makeReply(inv: Invite, by: string, answer: ReplyAnswer, extra: { newDate?: string; newTime?: string; note?: string } = {}): InviteReply {
  return {
    id: inv.id, answer, by: by || inv.to || '?', to: inv.from, plan: inv.plan, emoji: inv.emoji, place: inv.place,
    date: inv.date, time: inv.time,
    newDate: answer === 'later' ? (extra.newDate ?? '') : '', newTime: answer === 'later' ? (extra.newTime ?? '') : '',
    note: extra.note ?? '',
  };
}

export function cleanReply(raw: unknown): InviteReply | null {
  if (!raw || typeof raw !== 'object') return null;
  const src = raw as Record<string, unknown>;
  const out = {} as InviteReply;
  for (const k of REPLY_KEYS) (out as unknown as Record<string, string>)[k] = typeof src[k] === 'string' ? (src[k] as string).trim().slice(0, REPLY_LIMITS[k]) : '';
  if (out.answer !== 'yes' && out.answer !== 'later') return null;
  for (const k of ['date', 'newDate'] as const) if (!DATE_RE.test(out[k])) out[k] = '';
  for (const k of ['time', 'newTime'] as const) if (!TIME_RE.test(out[k])) out[k] = '';
  if (!/^[A-Za-z0-9-]*$/.test(out.id)) out.id = '';
  return out.by && out.plan ? out : null;
}

export const encodeReply = (r: InviteReply) => toBase64Url(JSON.stringify(REPLY_KEYS.map((k) => r[k])));

export function decodeReply(data: string): InviteReply | null {
  try {
    const arr: unknown = JSON.parse(fromBase64Url(data));
    if (!Array.isArray(arr)) return null;
    return cleanReply(Object.fromEntries(REPLY_KEYS.map((k, i) => [k, arr[i]])));
  } catch {
    return null;
  }
}

export const replyLink = (origin: string, r: InviteReply) => `${origin}/a/${encodeReply(r)}`;

/** Same formatting as inviteWhen for an arbitrary date/time. */
export const whenText = (date: string, time: string, f: WhenFormat) => inviteWhen({ date, time }, f);
