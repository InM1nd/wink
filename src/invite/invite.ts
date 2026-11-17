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
}

const LIMITS: Record<keyof Invite, number> = { from: 24, to: 24, plan: 60, emoji: 8, place: 80, date: 10, time: 5, dress: 40, note: 240 };
const KEYS = Object.keys(LIMITS) as (keyof Invite)[];

export const emptyInvite = (from = ''): Invite => ({ from, to: '', plan: '', emoji: '💌', place: '', date: '', time: '', dress: '', note: '' });

function toBase64Url(text: string): string {
  const bin = Array.from(new TextEncoder().encode(text), (b) => String.fromCharCode(b)).join('');
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(data: string): string {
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

export function inviteWhen(inv: Invite): string {
  const parts: string[] = [];
  if (inv.date) {
    const d = new Date(`${inv.date}T12:00:00`);
    parts.push(d.toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' }));
  }
  if (inv.time) parts.push(`в ${inv.time}`);
  return parts.join(', ');
}

/** iCalendar file so the partner can add the date to their calendar (2 h, floating local time). */
export function inviteIcs(inv: Invite): string | null {
  if (!inv.date) return null;
  const [h, m] = (inv.time || '19:00').split(':').map(Number);
  const pad = (n: number) => String(n).padStart(2, '0');
  const day = inv.date.replace(/-/g, '');
  const start = `${day}T${pad(h)}${pad(m)}00`;
  const end = `${day}T${pad(Math.min(23, h + 2))}${pad(m)}00`;
  const esc = (s: string) => s.replace(/[\;,]/g, (c) => `\\${c}`).replace(/\n/g, '\\n');
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Wink//Invite//RU', 'BEGIN:VEVENT',
    `UID:${start}-${encodeInvite(inv).slice(0, 16)}@wink`, `DTSTART:${start}`, `DTEND:${end}`,
    `SUMMARY:${esc(`${inv.emoji} ${inv.plan} с ${inv.from}`)}`,
    inv.place ? `LOCATION:${esc(inv.place)}` : '',
    inv.note ? `DESCRIPTION:${esc(inv.note)}` : '',
    'END:VEVENT', 'END:VCALENDAR',
  ].filter(Boolean).join('\r\n');
}
