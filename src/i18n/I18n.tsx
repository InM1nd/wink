import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { DICTS, type ListKey, type TextKey } from './ui.ts';
import type { WhenFormat } from '../invite/invite.ts';
import { LANGS, LOCALE, detectLang, fmt, isLang, pluralIndex, type L, type Lang, type Params } from './lang.ts';

const KEY = 'cg:lang';

function initialLang(): Lang {
  try {
    const saved = localStorage.getItem(KEY);
    if (isLang(saved)) return saved;
  } catch {
    /* storage blocked */
  }
  return detectLang(navigator.languages?.length ? navigator.languages : [navigator.language]);
}

export interface I18n {
  lang: Lang;
  locale: string;
  setLang: (l: Lang) => void;
  /** UI message with {params}. */
  t: (key: TextKey, p?: Params) => string;
  /** List message (rules). */
  tl: (key: ListKey) => readonly string[];
  /** Plural word for n, from a [one, few, many] list. */
  tn: (key: ListKey, n: number) => string;
  /** Content text in the current language. */
  tr: (text: L) => string;
  /** Localized error text by engine error code, falling back to the server message. */
  terr: (e: { code: string; message: string }) => string;
  /** Date/time format for invites in the viewer's language. */
  when: WhenFormat;
}

function make(lang: Lang, setLang: (l: Lang) => void): I18n {
  const d = DICTS[lang];
  return {
    lang,
    locale: LOCALE[lang],
    setLang,
    t: (key, p) => fmt(d[key], p),
    tl: (key) => d[key],
    tn: (key, n) => d[key][pluralIndex(lang, n)] ?? d[key][d[key].length - 1],
    tr: (text) => text[lang] || text.ru,
    when: { locale: LOCALE[lang], at: (time) => fmt(d['card.at'], { time }) },
    terr: (e) => {
      const k = `err.${e.code}` as TextKey;
      return k in d ? d[k] : e.message;
    },
  };
}

const Ctx = createContext<I18n>(make('ru', () => {}));

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initialLang);
  const setLang = (l: Lang) => {
    setLangState(l);
    try {
      localStorage.setItem(KEY, l);
    } catch {
      /* ignore */
    }
  };
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  const value = useMemo(() => make(lang, setLang), [lang]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useT = () => useContext(Ctx);

/** Compact segmented language switcher (UA · RU · EN). */
export function LangSwitch() {
  const { lang, setLang, t } = useT();
  return (
    <div className="lang-switch" role="radiogroup" aria-label={t('c.lang')}>
      {LANGS.map((l) => (
        <button
          key={l.id}
          role="radio"
          aria-checked={lang === l.id}
          aria-label={l.label}
          className={lang === l.id ? 'on' : ''}
          onClick={() => setLang(l.id)}
        >
          {l.short}
        </button>
      ))}
    </div>
  );
}
