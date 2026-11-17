import { useRef, useState, type FormEvent } from 'react';
import { getName, setName } from '../lib/storage.ts';
import { normalizeCode } from '../../shared/room.ts';
import { buzz } from '../components/ui.tsx';
import { LangSwitch, useT } from '../i18n/I18n.tsx';

export type HomeChoice =
  | { kind: 'create'; name: string }
  | { kind: 'join'; name: string; code: string }
  | { kind: 'local'; names: [string, string] }
  | { kind: 'resume' };

export function Home({
  onChoose,
  presetCode,
  error,
  online,
  onInvite,
  resume,
}: {
  onChoose: (c: HomeChoice) => void;
  onInvite: () => void;
  presetCode?: string;
  error?: string;
  online: boolean;
  /** Saved one-phone game, e.g. "Аня & Макс". */
  resume?: string;
}) {
  const { t } = useT();
  const [name, setNameState] = useState(getName());
  const [code, setCode] = useState(presetCode ?? '');
  const [mode, setMode] = useState<'main' | 'join' | 'local'>(presetCode ? 'join' : 'main');
  const [second, setSecond] = useState('');
  const [nameHint, setNameHint] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const n = name.trim();

  /** Runs `fn` with the name, or points at the empty name field instead of disabling buttons. */
  const withName = (fn: (n: string) => void) => () => {
    if (!n) {
      setNameHint(true);
      buzz(40);
      nameRef.current?.focus();
      return;
    }
    setName(n);
    fn(n);
  };
  const submit = (fn: () => void) => (e: FormEvent) => (e.preventDefault(), fn());

  return (
    <div className="screen stack home">
      <header className="hero">
        <div className="hero-lang">
          <LangSwitch />
        </div>
        <span className="logo">{t('home.kicker')}</span>
        <h1>Wink</h1>
        <p>{t('home.tagline')}</p>
      </header>
      {error && <p className="banner">{error}</p>}

      {resume && mode === 'main' && (
        <button className="resume" onClick={() => onChoose({ kind: 'resume' })}>
          <span className="resume-icon" aria-hidden="true">▶</span>
          <span>
            <b>{t('home.resume')}</b>
            <span className="muted">{t('home.resumeSub', { names: resume })}</span>
          </span>
        </button>
      )}

      <label className={`field${nameHint && !n ? ' field-error' : ''}`}>
        <span>{t('home.name')}</span>
        <input
          ref={nameRef}
          value={name}
          onChange={(e) => (setNameState(e.target.value), setNameHint(false))}
          placeholder={t('home.namePh')}
          maxLength={24}
          autoComplete="given-name"
          enterKeyHint="done"
        />
        {nameHint && !n && <small role="alert">{t('home.nameHint')}</small>}
      </label>

      {mode === 'main' && (
        <>
          {online ? (
            <>
              <button className="btn" onClick={withName((n) => onChoose({ kind: 'create', name: n }))}>
                {t('home.create')}
              </button>
              <button className="btn ghost" onClick={withName(() => setMode('join'))}>
                {t('home.join')}
              </button>
            </>
          ) : (
            <p className="muted small-text center">{t('home.offline')}</p>
          )}
          <button className={`btn ${online ? 'ghost' : ''}`} onClick={withName(() => setMode('local'))}>
            {t('home.local')}
          </button>
          <div className="divider" role="separator">
            <span>{t('home.or')}</span>
          </div>
          <button className="btn home-invite" onClick={() => (n && setName(n), onInvite())}>
            {t('home.invite')}
          </button>
        </>
      )}

      {mode === 'join' && (
        <form className="stack" onSubmit={submit(withName((n) => code.length >= 4 && onChoose({ kind: 'join', name: n, code })))}>
          <label className="field">
            <span>{t('home.code')}</span>
            <input
              className="code-input"
              value={code}
              onChange={(e) => setCode(normalizeCode(e.target.value))}
              placeholder="K7QX"
              autoCapitalize="characters"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="go"
              maxLength={8}
            />
          </label>
          <button className="btn" type="submit" disabled={code.length < 4 || !online}>
            {t('home.enter')}
          </button>
          {!presetCode && (
            <button type="button" className="btn ghost small" onClick={() => setMode('main')}>
              {t('c.back')}
            </button>
          )}
        </form>
      )}

      {mode === 'local' && (
        <form className="stack" onSubmit={submit(withName((n) => second.trim() && onChoose({ kind: 'local', names: [n, second.trim()] })))}>
          <label className="field">
            <span>{t('home.partnerName')}</span>
            <input value={second} onChange={(e) => setSecond(e.target.value)} placeholder={t('home.namePh')} maxLength={24} enterKeyHint="go" autoFocus />
          </label>
          <p className="muted small-text">{t('home.localHint')}</p>
          <button className="btn" type="submit" disabled={!second.trim()}>
            {t('c.start')}
          </button>
          <button type="button" className="btn ghost small" onClick={() => setMode('main')}>
            {t('c.back')}
          </button>
        </form>
      )}
    </div>
  );
}
