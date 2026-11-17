import { useState } from 'react';
import { getName, setName } from '../lib/storage.ts';
import { normalizeCode } from '../../shared/room.ts';

export type HomeChoice =
  | { kind: 'create'; name: string }
  | { kind: 'join'; name: string; code: string }
  | { kind: 'local'; names: [string, string] };

export function Home({
  onChoose,
  presetCode,
  error,
  online,
  onInvite,
}: {
  onChoose: (c: HomeChoice) => void;
  onInvite: () => void;
  presetCode?: string;
  error?: string;
  online: boolean;
}) {
  const [name, setNameState] = useState(getName());
  const [code, setCode] = useState(presetCode ?? '');
  const [mode, setMode] = useState<'main' | 'join' | 'local'>(presetCode ? 'join' : 'main');
  const [second, setSecond] = useState('');
  const n = name.trim();
  const remember = () => setName(n);

  return (
    <div className="screen stack">
      <header className="hero">
        <span className="logo">Игры для двоих</span>
        <h1>Wink</h1>
        <p>Свидание станет веселее: два телефона, один QR-код.</p>
      </header>
      {error && <p className="warn center">{error}</p>}
      {!online && (
        <p className="banner">
          Сейчас можно играть на одном телефоне.
        </p>
      )}
      <label className="field">
        <span>Как тебя зовут?</span>
        <input value={name} onChange={(e) => setNameState(e.target.value)} placeholder="Имя" maxLength={24} />
      </label>

      {mode === 'main' && (
        <>
          <button className="btn" disabled={!n || !online} onClick={() => (remember(), onChoose({ kind: 'create', name: n }))}>
            Создать комнату
          </button>
          <button className="btn ghost" disabled={!n || !online} onClick={() => setMode('join')}>
            Войти по коду
          </button>
          <button className="btn ghost" disabled={!n} onClick={() => setMode('local')}>
            Играть на одном телефоне
          </button>
          <p className="section-label">Или</p>
          <button className="btn home-invite" onClick={() => (n && remember(), onInvite())}>
            💌 Пригласить на свидание
          </button>
        </>
      )}

      {mode === 'join' && (
        <>
          <label className="field">
            <span>Код комнаты</span>
            <input
              value={code}
              onChange={(e) => setCode(normalizeCode(e.target.value))}
              placeholder="Например, K7QX"
              autoCapitalize="characters"
              maxLength={8}
            />
          </label>
          <button
            className="btn"
            disabled={!n || code.length < 4 || !online}
            onClick={() => (remember(), onChoose({ kind: 'join', name: n, code }))}
          >
            Войти
          </button>
          {!presetCode && (
            <button className="btn ghost small" onClick={() => setMode('main')}>
              Назад
            </button>
          )}
        </>
      )}

      {mode === 'local' && (
        <>
          <label className="field">
            <span>Имя партнёра</span>
            <input value={second} onChange={(e) => setSecond(e.target.value)} placeholder="Имя" maxLength={24} />
          </label>
          <p className="muted">Один телефон на двоих: в тайных раундах приложение попросит передать телефон.</p>
          <button
            className="btn"
            disabled={!n || !second.trim()}
            onClick={() => (remember(), onChoose({ kind: 'local', names: [n, second.trim()] }))}
          >
            Начать
          </button>
          <button className="btn ghost small" onClick={() => setMode('main')}>
            Назад
          </button>
        </>
      )}
    </div>
  );
}
