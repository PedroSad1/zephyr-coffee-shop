import type { Roast } from '@coffee/contracts';

const ROAST_COLORS: Record<Roast, { bean: string; background: string }> = {
  light: { bean: '#b7793f', background: '#f6ead8' },
  medium: { bean: '#7a4a24', background: '#efe1cf' },
  dark: { bean: '#3b2314', background: '#e6d6c4' },
};

/**
 * Builds a small self-contained SVG illustration (a coffee bean) as a data URI,
 * so the catalog has artwork without external image hosting.
 */
export function coffeeArt(roast: Roast): string {
  const { bean, background } = ROAST_COLORS[roast];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120"><rect width="160" height="120" fill="${background}"/><g transform="rotate(-25 80 60)"><ellipse cx="80" cy="60" rx="34" ry="46" fill="${bean}"/><path d="M80 16 C64 44 96 76 80 104" stroke="${background}" stroke-width="5" fill="none" stroke-linecap="round"/></g></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
