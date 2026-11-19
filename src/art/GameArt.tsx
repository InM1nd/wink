import { useId, type ReactNode } from 'react';
import type { GameId } from '../../shared/types.ts';
import { heart, sparkle, star, svgPrefix } from './shapes.ts';

/**
 * Hand-drawn game covers: one small night-bar scene per game (120×120, no image files).
 * Gradients are referenced through `u('gold')` so every instance gets its own ids.
 * Never put a gradient on a perfectly straight horizontal or vertical stroke: its bounding box is flat and it would vanish.
 * Animated parts (`twinkle`, `flame`) must not carry a transform attribute: the CSS animation would replace it.
 */
type U = (name: string) => string;
interface Scene {
  /** Colour of the glow at the top of the backdrop. */
  glow: string;
  /** Y of the warm halo behind the object. */
  haloY?: number;
  /** Draw a shadow under the object (off for floating things). */
  shadow?: boolean;
  draw: (u: U) => ReactNode;
}

const LIGHT = '#ffe2a8';

const SCENES: Partial<Record<GameId, Scene>> = {
  // Masquerade mask on a stick, with a feather: secret missions.
  spy: {
    glow: '#2f3557',
    shadow: false,
    draw: (u) => (
      <>
        <path d="M86 66L101 98" stroke={u('gold')} strokeWidth="3.5" strokeLinecap="round" />
        <path d="M24 42C13 34 11 23 18 13C23 23 27 32 24 42Z" fill={u('rose')} />
        <path d="M60 52C66 44 82 42 98 40C100 50 96 62 86 68C76 73 68 70 64 66C62 64 58 64 56 66C52 70 44 73 34 68C24 62 20 50 22 40C38 42 54 44 60 52Z" fill={u('gold')} />
        <path d="M27 45C40 46 52 48 60 56C68 48 80 46 93 45" fill="none" stroke="#fff6dc" strokeOpacity=".55" strokeWidth="1.4" strokeLinecap="round" />
        <ellipse cx="44" cy="57" rx="9" ry="5.5" transform="rotate(10 44 57)" fill="#1b0c14" />
        <ellipse cx="76" cy="57" rx="9" ry="5.5" transform="rotate(-10 76 57)" fill="#1b0c14" />
        <circle cx="60" cy="50" r="3.2" fill={u('rose')} />
        <path className="twinkle" d={sparkle(98, 26, 5)} fill={LIGHT} />
      </>
    ),
  },
  // Two glowing circles that meet in a spark: one thought for two.
  sync: {
    glow: '#4c1d44',
    shadow: false,
    draw: (u) => (
      <>
        <circle cx="46" cy="58" r="24" fill={u('rose')} opacity=".9" />
        <circle cx="74" cy="58" r="24" fill={u('gold')} opacity=".85" style={{ mixBlendMode: 'screen' }} />
        <path d="M63 38L52 61H60L55 80L70 55H62L67 38Z" fill="#fffaf1" />
        <path className="twinkle" d="M30 30l4 4M90 30l-4 4M60 21v6" stroke={LIGHT} strokeWidth="2" strokeLinecap="round" />
      </>
    ),
  },
  // Dice and a stack of chips.
  bets: {
    glow: '#56301a',
    draw: (u) => (
      <>
        <g transform="rotate(16 74 50)">
          <rect x="62" y="38" width="24" height="24" rx="6" fill={u('rose')} />
          <circle cx="68" cy="44" r="2.3" fill="#fff4e3" />
          <circle cx="74" cy="50" r="2.3" fill="#fff4e3" />
          <circle cx="80" cy="56" r="2.3" fill="#fff4e3" />
        </g>
        <g transform="rotate(-14 46 64)">
          <rect x="31" y="49" width="30" height="30" rx="7" fill={u('cream')} />
          {[
            [38, 56],
            [54, 56],
            [46, 64],
            [38, 72],
            [54, 72],
          ].map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="2.8" fill="#7d2d43" />
          ))}
        </g>
        {[0, 1, 2].map((i) => {
          const y = 92 - i * 6;
          return (
            <g key={i}>
              <ellipse cx="90" cy={y + 2.6} rx="13" ry="4.6" fill="#87501f" />
              <ellipse cx="90" cy={y} rx="13" ry="4.6" fill={u('gold')} />
              <ellipse cx="90" cy={y} rx="8" ry="2.7" fill="none" stroke="#7d2d43" strokeWidth="1.6" strokeDasharray="2.6 2.2" />
            </g>
          );
        })}
      </>
    ),
  },
  // Spin the bottle between two hearts.
  who: {
    glow: '#4a1838',
    draw: (u) => (
      <>
        <path d="M18.6 47A44 44 0 0 1 45 20.6M101.4 77A44 44 0 0 1 75 103.4" fill="none" stroke="#ffd59a" strokeOpacity=".6" strokeWidth="2.4" strokeLinecap="round" strokeDasharray="0.1 6" />
        <g transform="rotate(-30 66 62)">
          <path d="M42 51H72C78 51 80 58 86 58H95V57H99V67H95V66H86C80 66 78 73 72 73H42C36 73 34 69 34 62C34 55 36 51 42 51Z" fill={u('rose')} />
          <path d="M39 55.5H72" stroke="#fff" strokeOpacity=".4" strokeWidth="2" strokeLinecap="round" />
          <rect x="46" y="56" width="16" height="13" rx="2.5" fill={u('cream')} />
          <path d={heart(54, 62.4, 3)} fill="#b0436a" />
        </g>
        <path d={heart(22, 92, 6)} fill={u('rose')} />
        <path d={heart(100, 26, 5)} fill={u('gold')} />
      </>
    ),
  },
  // Scales: a heart on one side, a star on the other.
  tot: {
    glow: '#382a56',
    draw: (u) => (
      <>
        <path d="M30 44L22 66M30 44L38 66M90 36L82 58M90 36L98 58" stroke="#f0c27e" strokeWidth="1.3" />
        <path d="M28 44.3L92 35.7" stroke={u('gold')} strokeWidth="3.4" strokeLinecap="round" />
        <rect x="58.3" y="36" width="3.4" height="54" rx="1.7" fill={u('gold')} />
        <circle cx="60" cy="34" r="4.2" fill={u('gold')} />
        <path d="M44 95Q60 83 76 95Z" fill={u('gold')} />
        <path d="M19 66Q30 78 41 66Z" fill={u('gold')} />
        <path d="M79 58Q90 70 101 58Z" fill={u('gold')} />
        <path d={heart(30, 59, 6)} fill={u('rose')} />
        <path d={star(90, 50, 7)} fill={u('cream')} />
      </>
    ),
  },
  // A candle for a heart-to-heart.
  closer: {
    glow: '#5c2c10',
    haloY: 40,
    draw: (u) => (
      <>
        <ellipse cx="60" cy="93" rx="24" ry="5.5" fill={u('gold')} />
        <rect x="48" y="54" width="24" height="38" rx="3" fill={u('cream')} />
        <path d="M48 58C48 54 52 54 54 56C55 60 53 66 52 69C51 64 48 62 48 58Z" fill="#fffaf1" />
        <ellipse cx="60" cy="55" rx="12" ry="3" fill="#f6e2c6" />
        <path d="M60 55V49" stroke="#3a1a10" strokeWidth="1.6" strokeLinecap="round" />
        <g className="flame">
          <path d="M60 24C67 33 69 40 66 46C64 50 56 50 54 46C51 40 53 33 60 24Z" fill={u('flame')} />
          <path d="M60 34C63 39 64 42 62.5 45C61.5 47 58.5 47 57.5 45C56 42 57 39 60 34Z" fill="#fffaf1" />
        </g>
        <path className="twinkle" d={sparkle(32, 40, 4)} fill={LIGHT} />
        <path className="twinkle d2" d={sparkle(90, 56, 3)} fill={LIGHT} />
      </>
    ),
  },
  // Satin blindfold with lace and closed eyes.
  wishes: {
    glow: '#5c0f2a',
    shadow: false,
    draw: (u) => (
      <>
        <path d="M24 60C14 64 8 70 4 78M96 56C106 52 112 46 116 38" fill="none" stroke="#b0436a" strokeWidth="4" strokeLinecap="round" />
        <path d="M22 58C22 44 40 40 52 46C56 48 64 48 68 46C80 40 98 44 98 58C98 70 82 76 70 70C65 67 55 67 50 70C38 76 22 70 22 58Z" fill={u('rose')} />
        <path d="M25 58C25 47 40 43 51 49C56 51 64 51 69 49C80 43 95 47 95 58" fill="none" stroke="#fff4e3" strokeOpacity=".75" strokeWidth="1.8" strokeLinecap="round" strokeDasharray="0.1 3.4" />
        <path d="M32 58Q40 64 48 58M72 58Q80 64 88 58" fill="none" stroke={LIGHT} strokeWidth="1.8" strokeLinecap="round" />
        <path d="M35 59.8L33.6 63.4M40 61L40 64.8M45 59.8L46.4 63.4M75 59.8L73.6 63.4M80 61L80 64.8M85 59.8L86.4 63.4" stroke={LIGHT} strokeWidth="1.4" strokeLinecap="round" />
        <path className="twinkle" d={sparkle(60, 26, 6)} fill={LIGHT} />
        <path className="twinkle d2" d={sparkle(30, 30, 3.5)} fill={LIGHT} />
        <path className="twinkle d3" d={sparkle(92, 88, 3.5)} fill={LIGHT} />
      </>
    ),
  },
  // Gavel over the block, and a heart coin.
  auction: {
    glow: '#4d3712',
    draw: (u) => (
      <>
        <rect x="24" y="86" width="48" height="9" rx="4.5" fill={u('gold')} />
        <ellipse cx="48" cy="86.6" rx="22" ry="2.6" fill="#fff0c8" opacity=".5" />
        <g transform="rotate(35 48 64)">
          <rect x="44.5" y="14" width="7" height="44" rx="3.5" fill={u('wood')} />
          <rect x="28" y="54" width="40" height="20" rx="5" fill={u('wood')} />
          <rect x="32" y="53" width="5" height="22" rx="1.5" fill={u('gold')} />
          <rect x="59" y="53" width="5" height="22" rx="1.5" fill={u('gold')} />
        </g>
        <path className="twinkle" d="M77 80l6-3M78 88l7 1" stroke={LIGHT} strokeWidth="2" strokeLinecap="round" />
        <circle cx="96" cy="86" r="11" fill={u('gold')} />
        <circle cx="96" cy="86" r="8" fill="none" stroke="#9a6430" strokeWidth="1" />
        <path d={heart(96, 86.6, 4.2)} fill="#b0436a" />
      </>
    ),
  },
};

export const hasGameArt = (id: GameId) => id in SCENES;

/** Decorative cover for a game; renders nothing for a game without one (the caller shows its emoji). */
export function GameArt({ id, className = '' }: { id: GameId; className?: string }) {
  const p = svgPrefix(useId(), 'ga');
  const scene = SCENES[id];
  if (!scene) return null;
  const u: U = (name) => `url(#${p}${name})`;
  return (
    <svg className={`art game-art ${className}`} viewBox="0 0 120 120" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id={`${p}bg`} cx="50%" cy="30%" r="85%">
          <stop offset="0" stopColor={scene.glow} />
          <stop offset="1" stopColor="#12070c" />
        </radialGradient>
        <radialGradient id={`${p}halo`}>
          <stop offset="0" stopColor="#ffd59a" stopOpacity=".42" />
          <stop offset="1" stopColor="#ffd59a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${p}gold`} x1="0" y1="0" x2=".4" y2="1">
          <stop offset="0" stopColor="#fff0c8" />
          <stop offset=".45" stopColor="#f0c27e" />
          <stop offset="1" stopColor="#b9773e" />
        </linearGradient>
        <linearGradient id={`${p}rose`} x1="0" y1="0" x2=".3" y2="1">
          <stop offset="0" stopColor="#ff9db0" />
          <stop offset=".5" stopColor="#e0526f" />
          <stop offset="1" stopColor="#8e2643" />
        </linearGradient>
        <linearGradient id={`${p}cream`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fffaf1" />
          <stop offset="1" stopColor="#ecd3b4" />
        </linearGradient>
        <linearGradient id={`${p}wood`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#d88a55" />
          <stop offset="1" stopColor="#7a3420" />
        </linearGradient>
        <linearGradient id={`${p}flame`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ff7a52" />
          <stop offset=".55" stopColor="#ffc56b" />
          <stop offset="1" stopColor="#fff3cf" />
        </linearGradient>
      </defs>
      <rect width="120" height="120" rx="30" fill={u('bg')} />
      <circle cx="60" cy={scene.haloY ?? 54} r="48" fill={u('halo')} />
      <circle className="twinkle d3" cx="17" cy="21" r="2.2" fill="#ffd59a" opacity=".5" />
      <circle className="twinkle d2" cx="104" cy="15" r="1.6" fill="#ffd59a" opacity=".6" />
      <circle cx="98" cy="104" r="3.4" fill="#e0526f" opacity=".2" />
      <circle cx="13" cy="92" r="4" fill="#ffd59a" opacity=".1" />
      {scene.shadow !== false && <ellipse cx="60" cy="100" rx="34" ry="5" fill="#000" opacity=".35" />}
      <g className="art-obj">{scene.draw(u)}</g>
      <rect x=".5" y=".5" width="119" height="119" rx="29.5" fill="none" stroke="#ffe7c9" strokeOpacity=".14" />
    </svg>
  );
}
