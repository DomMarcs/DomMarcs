import { readFileSync } from 'node:fs';

export const root = new URL('../', import.meta.url);
export const readJson = path => JSON.parse(readFileSync(new URL(path, root), 'utf8'));
export const profile = readJson('profile.json');

// Four colors sampled from the original orchid banner. The golden section
// controls the layout independently of the palette.
export const dark = '#1B0D30';
export const base = '#6628B8';
export const accent = '#BC8BFB';
export const light = '#FBF5FF';
export const major = (Math.sqrt(5) - 1) / 2;
export const themes = [
  { key: 'light', ink: dark, paper: light, line: base },
  { key: 'dark', ink: light, paper: dark, line: accent }
];

export const esc = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&apos;');
export const round = v => Number(v.toFixed(2));
export const repeat = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('\n');
export const type = '-apple-system, BlinkMacSystemFont, Segoe UI, Helvetica, Arial, sans-serif';
export const period = '12s';
// GitHub puts the sidebar back at 768px, leaving only 383px for the
// article on small tablets. Test the two narrow viewport ranges separately.
const compactRanges = ['(max-width: 635px)', '(min-width: 768px) and (max-width: 959px)'];
export const files = new Map();

export function label(value, x, y, size, color, weight = 700, tracking = 0, extra = '') {
  return `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" letter-spacing="${tracking}" fill="${color}" ${extra}>${esc(value)}</text>`;
}

export function asset(name, w, h, title, desc, body, motion = '') {
  if (files.has(name) || !/^[a-z0-9-]+\/[a-z0-9-]+$/.test(name)) throw new Error('Invalid asset: ' + name);
  // Some browsers do not pass the outer page's media emulation to an
  // embedded SVG. Give picture a truly static file for those clients.
  if (motion) asset(name + '-still', w, h, title, desc, body);
  const css = motion ? `<style>
    @media (prefers-reduced-motion: no-preference) { ${motion} }
    @media (prefers-reduced-motion: reduce) { .motion { animation: none !important } }
  </style>` : '';
  files.set(name, `<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="title desc" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" font-family="${type}">
  <title id="title">${esc(title)}</title>
  <desc id="desc">${esc(desc)}</desc>
  ${css}
  ${body}
</svg>\n`);
}

// Include a complete fallback for clients without picture or media query support.
export function picture(name, alt, { mobile = false, themed = true, width = '100%', height } = {}) {
  const source = (query, suffix) => `<source media="${query}" srcset="assets/${name}${suffix}.svg">`;
  const night = '(prefers-color-scheme: dark)';
  const quiet = '(prefers-reduced-motion: reduce)';
  const fallback = themed ? '-light' : '';
  const sources = [];
  for (const still of [true, false]) {
    if (still && !files.has(name + fallback + '-still')) continue;
    for (const compact of mobile ? [true, false] : [false]) {
      for (const useDark of themed ? [true, false] : [false]) {
        if (!still && !compact && !useDark) continue;
        const media = (compact ? compactRanges : ['']).map(range =>
          [range, useDark && night, still && quiet].filter(Boolean).join(' and ')
        ).join(', ');
        const suffix = (compact ? '-mobile' : '') + (useDark ? '-dark' : fallback) + (still ? '-still' : '');
        sources.push(source(media, suffix));
      }
    }
  }
  return [
    '<picture>', ...sources,
    `<img src="assets/${name}${fallback}.svg" alt="${esc(alt)}" width="${width}"${height ? ` height="${height}"` : ''}>`,
    '</picture>'
  ].filter(Boolean).join('');
}
