import { randomId } from './random.ts';

const PID = 'cg:playerId';
const NAME = 'cg:name';

export function getPlayerId(): string {
  let id = localStorage.getItem(PID);
  if (!id) {
    id = randomId();
    localStorage.setItem(PID, id);
  }
  return id;
}

export const getName = () => localStorage.getItem(NAME) ?? '';
export const setName = (n: string) => localStorage.setItem(NAME, n);

export function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function saveJson(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* quota — ignore */
  }
}
