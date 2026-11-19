import { useId, type ReactNode } from 'react';
import { blob, heart, sparkle, star, svgPrefix } from './shapes.ts';

/**
 * Engraving-style vignettes for the invitation card (240×96). Colours come from CSS variables
 * (`--art-line`, `--art-accent`, `--art-soft`, `--art-paper`, `--art-gold`), so every card theme recolours them.
 * SVG presentation attributes can't read var(): colour goes through the `ia-*` classes in styles.css.
 */
export type InviteScene = 'cheers' | 'tickets' | 'coffee' | 'night' | 'sunset' | 'music' | 'confetti' | 'gift' | 'letter' | 'candles';

const BY_EMOJI: Record<string, InviteScene> = {
  '🍷': 'cheers', '🍸': 'cheers', '🍳': 'cheers', '🍕': 'cheers', '🧺': 'cheers',
  '🎬': 'tickets', '🎭': 'tickets', '🖼️': 'tickets',
  '☕': 'coffee',
  '🌙': 'night', '🔭': 'night', '⛸️': 'night',
  '🌅': 'sunset',
  '🎤': 'music', '🎶': 'music',
  '🎳': 'confetti', '🎨': 'confetti', '🎮': 'confetti', '🔐': 'confetti', '🚲': 'confetti',
  '🎁': 'gift',
  '🛁': 'candles',
};

/** The vignette for a plan emoji; a typed plan of your own gets the love letter. */
export const sceneFor = (emoji: string): InviteScene => BY_EMOJI[emoji] ?? 'letter';

// Ticket outline centred on 0,0 with a half-circle notch on each side.
const TICKET = 'M-28 -17H28V-6A6 6 0 0 0 28 6V17H-28V6A6 6 0 0 0 -28 -6Z';
const GLASS = (
  <>
    <path className="ia-acc" d="M-12.6 9C-11.6 19 -7 24.6 0 24.6C7 24.6 11.6 19 12.6 9Z" opacity=".85" />
    <path className="ia-line" d="M-14 0C-14 18 -8 26 0 26C8 26 14 18 14 0Z" />
    <path className="ia-line" d="M0 26V48M-11 50.5Q0 46.5 11 50.5" />
  </>
);
const FLAME = 'M0 -12C4 -6 5 -2 3 2C2 4.5 -2 4.5 -3 2C-5 -2 -4 -6 0 -12Z';
const CUP = (
  <>
    <path className="ia-line" d="M16 6C26 6 26 18 14 18" />
    <path className="ia-paper" d="M-16 0H16V8C16 20 8 26 0 26C-8 26 -16 20 -16 8Z" />
    <ellipse className="ia-acc" cx="0" cy="2.4" rx="13" ry="2.2" opacity=".7" />
    <path className="ia-line" d="M-21 30Q0 35 21 30" />
  </>
);

function draw(scene: InviteScene, p: string): ReactNode {
  switch (scene) {
    case 'cheers':
      return (
        <>
          <ellipse className="ia-soft" cx="120" cy="52" rx="58" ry="30" />
          <g transform="translate(104 24) rotate(14)">{GLASS}</g>
          <g transform="translate(136 24) rotate(-14)">{GLASS}</g>
          <path className="ia-gold twinkle" d={sparkle(120, 13, 6)} />
          <path className="ia-line" d="M110 10l-3-4M130 10l3-4" />
          <path className="ia-thin" d="M76 80H164" />
        </>
      );
    case 'tickets':
      return (
        <>
          <g transform="rotate(-6 120 46)">
            <rect className="ia-soft" x="36" y="33" width="168" height="26" rx="2" />
            <path className="ia-thin" d="M36 33H204M36 59H204" />
            <path className="ia-holes" d="M40 38.5H200M40 53.5H200" />
          </g>
          <g transform="translate(134 42) rotate(9)">
            <path className="ia-paper" d={TICKET} />
            <path className="ia-gold" d={star(-6, 0, 7)} />
            <path className="ia-dash" d="M14 -12V12" />
          </g>
          <g transform="translate(110 52) rotate(-8)">
            <path className="ia-paper" d={TICKET} />
            <path className="ia-acc" d={heart(-6, 0.5, 6)} />
            <path className="ia-dash" d="M14 -12V12" />
          </g>
        </>
      );
    case 'coffee':
      return (
        <>
          <ellipse className="ia-soft" cx="122" cy="58" rx="60" ry="26" />
          <path className="ia-line" d="M100 40C94 32 106 28 100 21M144 40C150 32 138 28 144 21" />
          <g transform="translate(100 46) scale(-1 1)">{CUP}</g>
          <g transform="translate(144 46)">{CUP}</g>
          <path className="ia-acc twinkle" d={heart(122, 19, 7)} />
        </>
      );
    case 'night':
      return (
        <>
          <mask id={`${p}moon`}>
            <rect width="240" height="96" fill="#fff" />
            <circle cx="129" cy="31" r="15" fill="#000" />
          </mask>
          <ellipse className="ia-soft" cx="120" cy="48" rx="62" ry="32" />
          <circle className="ia-acc" cx="120" cy="38" r="18" mask={`url(#${p}moon)`} />
          <path className="ia-line" d="M24 84C56 70 84 72 112 80C140 88 176 68 216 80" />
          <path className="ia-gold twinkle" d={star(66, 28, 5)} />
          <path className="ia-gold twinkle d2" d={star(176, 22, 6)} />
          <path className="ia-gold" d={star(196, 52, 3.5)} />
          <path className="ia-gold twinkle d3" d={star(48, 56, 3.2)} />
          <path className="ia-thin" d="M150 22L170 14" />
          <path className="ia-acc" d={heart(152, 62, 4)} />
        </>
      );
    case 'sunset':
      return (
        <>
          <ellipse className="ia-soft" cx="120" cy="56" rx="64" ry="28" />
          <path className="ia-acc" d="M94 72A26 26 0 0 1 146 72Z" />
          <path className="ia-line" d="M120 36V28M98 44l-6-6M142 44l6-6M88 60h-8M152 60h8" />
          <path className="ia-line" d="M40 72H200" />
          <path className="ia-thin" d="M100 79H140M108 85H132M114 91H126" />
          <path className="ia-line" d="M58 40q5-5 10 0q5-5 10 0M164 32q4-4 8 0q4-4 8 0" />
        </>
      );
    case 'music':
      return (
        <>
          <ellipse className="ia-soft" cx="120" cy="52" rx="62" ry="30" />
          <circle className="ia-fill" cx="120" cy="48" r="30" />
          <circle className="ia-groove" cx="120" cy="48" r="24.5" />
          <circle className="ia-groove" cx="120" cy="48" r="19.5" />
          <circle className="ia-groove" cx="120" cy="48" r="15" />
          <path className="ia-shine" d="M99 33A26 26 0 0 1 114 23.6" />
          <circle className="ia-acc" cx="120" cy="48" r="10" />
          <circle className="ia-pfill" cx="120" cy="48" r="2" />
          <ellipse className="ia-fill" cx="64" cy="62" rx="6" ry="4.4" transform="rotate(-20 64 62)" />
          <path className="ia-line" d="M69.4 60V34C76 37 80 41 77 49" />
          <ellipse className="ia-fill" cx="166" cy="62" rx="6" ry="4.4" transform="rotate(-20 166 62)" />
          <ellipse className="ia-fill" cx="184" cy="56" rx="6" ry="4.4" transform="rotate(-20 184 56)" />
          <path className="ia-line" d="M171.4 60V38M189.4 54V32" />
          <path className="ia-fill" d="M170.5 37.5L190.3 31V36.4L170.5 42.9Z" />
        </>
      );
    case 'confetti':
      return (
        <>
          <ellipse className="ia-soft" cx="120" cy="48" rx="56" ry="30" />
          <path className="ia-acc" d={sparkle(120, 46, 22)} />
          <path className="ia-line" d={sparkle(120, 46, 22)} />
          <circle className="ia-pfill" cx="120" cy="46" r="3" />
          <rect className="ia-gold" x="70" y="22" width="9" height="4" rx="1" transform="rotate(-30 74 24)" />
          <rect className="ia-acc" x="160" y="20" width="9" height="4" rx="1" transform="rotate(25 164 22)" />
          <rect className="ia-fill" x="82" y="70" width="8" height="4" rx="1" transform="rotate(40 86 72)" />
          <rect className="ia-gold" x="152" y="72" width="9" height="4" rx="1" transform="rotate(-20 156 74)" />
          <circle className="ia-acc" cx="96" cy="16" r="2.5" />
          <circle className="ia-gold" cx="146" cy="12" r="2" />
          <circle className="ia-fill" cx="68" cy="50" r="2.4" />
          <circle className="ia-acc" cx="176" cy="50" r="2.6" />
          <circle className="ia-gold" cx="100" cy="84" r="2" />
          <circle className="ia-acc" cx="140" cy="84" r="2.2" />
          <path className="ia-line" d="M50 32c4-4 8 4 12 0M178 34c4-4 8 4 12 0M58 74c4 4 8-4 12 0M170 72c4 4 8-4 12 0" />
        </>
      );
    case 'gift':
      return (
        <>
          <ellipse className="ia-soft" cx="120" cy="56" rx="58" ry="28" />
          <rect className="ia-paper" x="96" y="44" width="48" height="36" rx="3" />
          <rect className="ia-accl" x="116" y="44" width="8" height="36" />
          <rect className="ia-paper" x="92" y="34" width="56" height="12" rx="3" />
          <rect className="ia-accl" x="116" y="34" width="8" height="12" />
          <path className="ia-accl" d="M120 34C110 20 97 23 103 31C107 36 115 35 120 34Z" />
          <path className="ia-accl" d="M120 34C130 20 143 23 137 31C133 36 125 35 120 34Z" />
          <path className="ia-gold twinkle" d={sparkle(80, 30, 5)} />
          <path className="ia-gold twinkle d2" d={sparkle(164, 26, 6)} />
          <path className="ia-gold" d={sparkle(170, 66, 3.5)} />
          <path className="ia-gold twinkle d3" d={sparkle(72, 64, 3.5)} />
        </>
      );
    case 'candles':
      return (
        <>
          <ellipse className="ia-soft" cx="122" cy="52" rx="58" ry="30" />
          <rect className="ia-paper" x="103" y="44" width="14" height="36" rx="2" />
          <rect className="ia-paper" x="127" y="54" width="14" height="26" rx="2" />
          <path className="ia-line" d="M110 44V40M134 54V50" />
          {/* The animated path sits inside a positioned group: a CSS transform would replace its own transform attribute. */}
          <g transform="translate(110 34)">
            <path className="ia-acc flame" d={FLAME} />
          </g>
          <g transform="translate(134 44)">
            <path className="ia-acc flame d2" d={FLAME} />
          </g>
          <path className="ia-line" d="M84 80H160" />
          <ellipse className="ia-acc" cx="80" cy="74" rx="5" ry="2.6" transform="rotate(-25 80 74)" opacity=".6" />
          <ellipse className="ia-acc" cx="168" cy="72" rx="5" ry="2.6" transform="rotate(30 168 72)" opacity=".6" />
          <path className="ia-acc" d={heart(158, 34, 4)} opacity=".8" />
          <path className="ia-gold twinkle" d={sparkle(84, 36, 4)} />
        </>
      );
    case 'letter':
      return (
        <>
          <ellipse className="ia-soft" cx="120" cy="50" rx="58" ry="30" />
          <path className="ia-dots" d="M150 28C160 18 174 22 180 12" />
          <rect className="ia-paper" x="92" y="30" width="56" height="38" rx="3" />
          <path className="ia-line" d="M93 32L120 52L147 32M93 66L111 46M147 66L129 46" />
          <path className="ia-acc" d={heart(120, 51, 6)} />
          <path className="ia-acc twinkle" d={heart(184, 14, 4)} />
          <path className="ia-acc" d={heart(76, 30, 4)} opacity=".6" />
          <path className="ia-gold" d={heart(168, 60, 3)} />
          <path className="ia-gold twinkle d2" d={sparkle(68, 60, 4)} />
        </>
      );
  }
}

/** A vignette in the middle of the invitation card. */
export function InviteArt({ scene }: { scene: InviteScene }) {
  const p = svgPrefix(useId(), 'ia');
  return (
    <svg className="art invite-art" viewBox="0 0 240 96" aria-hidden="true" focusable="false">
      <path className="ia-gold" d={sparkle(30, 30, 4)} opacity=".8" />
      <path className="ia-gold" d={sparkle(212, 40, 4.5)} opacity=".8" />
      <circle className="ia-fill" cx="42" cy="58" r="1.6" opacity=".45" />
      <circle className="ia-fill" cx="200" cy="66" r="1.8" opacity=".45" />
      {draw(scene, p)}
    </svg>
  );
}

/** Pressed-wax seal with a heart, for the closed envelope. */
export function WaxSeal() {
  const p = svgPrefix(useId(), 'ws');
  return (
    <svg className="art wax-seal" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id={`${p}wax`} cx="35%" cy="30%" r="75%">
          <stop offset="0" stopColor="#d24d6b" />
          <stop offset=".6" stopColor="#8e2643" />
          <stop offset="1" stopColor="#5e1529" />
        </radialGradient>
      </defs>
      <path d={blob(32, 32, 28, 11, 0.14)} fill={`url(#${p}wax)`} />
      <circle cx="32" cy="32" r="20" fill="none" stroke="#ffffff" strokeOpacity=".22" strokeWidth="1.6" />
      <circle cx="32" cy="32" r="16.5" fill="none" stroke="#3a0a18" strokeOpacity=".35" strokeWidth="1" />
      <path d={heart(32, 32.6, 8)} fill="#5e1529" opacity=".55" transform="translate(.6 .8)" />
      <path d={heart(32, 32.6, 8)} fill="#e6758e" />
      <path d="M17 22A18 18 0 0 1 28 14" fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/** Postage stamp for the envelope corner: a moon and a heart behind a wavy postmark. */
export function PostStamp() {
  return (
    <svg className="art post-stamp" viewBox="0 0 52 62" aria-hidden="true" focusable="false">
      <rect x="2" y="2" width="48" height="58" fill="#fff9ef" stroke="#fff9ef" strokeWidth="4" strokeDasharray="0.1 5.6" strokeLinecap="round" />
      <rect x="6" y="6" width="40" height="50" rx="1" fill="#7d2d43" />
      <circle cx="26" cy="24" r="10" fill="#e8b878" />
      <circle cx="31" cy="20" r="8.5" fill="#7d2d43" />
      <path d={heart(22, 40, 6)} fill="#e0526f" />
      <path d={star(36, 36, 3)} fill="#e8b878" />
      <path d="M-4 30q6-5 12 0t12 0t12 0t12 0t12 0M-4 38q6-5 12 0t12 0t12 0t12 0t12 0" fill="none" stroke="#2a0f1a" strokeOpacity=".45" strokeWidth="1.4" />
    </svg>
  );
}
