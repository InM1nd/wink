/** Path builders shared by the hand-drawn SVG art (pure: no DOM, no React). */

const f = (n: number) => Math.round(n * 10) / 10;

/** Heart centred on (cx, cy), about 2·s wide. */
export function heart(cx: number, cy: number, s: number): string {
  return (
    `M${f(cx)} ${f(cy + s * 0.9)}` +
    `C${f(cx - s * 1.5)} ${f(cy - s * 0.05)} ${f(cx - s * 0.75)} ${f(cy - s * 1.15)} ${f(cx)} ${f(cy - s * 0.4)}` +
    `C${f(cx + s * 0.75)} ${f(cy - s * 1.15)} ${f(cx + s * 1.5)} ${f(cy - s * 0.05)} ${f(cx)} ${f(cy + s * 0.9)}Z`
  );
}

/** Five-pointed star with outer radius r. */
export function star(cx: number, cy: number, r: number, inner = 0.45): string {
  let d = '';
  for (let i = 0; i < 10; i++) {
    const a = (Math.PI / 5) * i - Math.PI / 2;
    const rr = i % 2 ? r * inner : r;
    d += `${i ? 'L' : 'M'}${f(cx + rr * Math.cos(a))} ${f(cy + rr * Math.sin(a))}`;
  }
  return `${d}Z`;
}

/** Four-pointed sparkle (✦). */
export function sparkle(cx: number, cy: number, r: number): string {
  const k = r * 0.2;
  return (
    `M${f(cx)} ${f(cy - r)}Q${f(cx + k)} ${f(cy - k)} ${f(cx + r)} ${f(cy)}` +
    `Q${f(cx + k)} ${f(cy + k)} ${f(cx)} ${f(cy + r)}Q${f(cx - k)} ${f(cy + k)} ${f(cx - r)} ${f(cy)}` +
    `Q${f(cx - k)} ${f(cy - k)} ${f(cx)} ${f(cy - r)}Z`
  );
}

/** Circle with a bumpy edge, like pressed wax. */
export function blob(cx: number, cy: number, r: number, bumps = 12, depth = 0.16): string {
  const step = (2 * Math.PI) / bumps;
  const rc = r * (1 + depth);
  let d = `M${f(cx + r)} ${f(cy)}`;
  for (let j = 0; j < bumps; j++) {
    const mid = step * (j + 0.5);
    const end = step * (j + 1);
    d += `Q${f(cx + rc * Math.cos(mid))} ${f(cy + rc * Math.sin(mid))} ${f(cx + r * Math.cos(end))} ${f(cy + r * Math.sin(end))}`;
  }
  return `${d}Z`;
}

/** React's useId() contains characters that break `url(#…)`; keep letters and digits only. */
export const svgPrefix = (raw: string, tag: string) => tag + raw.replace(/[^a-zA-Z0-9]/g, '');
