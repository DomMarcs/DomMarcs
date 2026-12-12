import { asset, label, period, picture, readJson, round, themes } from './design.mjs';

const monthNames = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const formatDate = date => date.split('-').reverse().join('/');
const center = 'text-anchor="middle"';
const style = `
   .sweep { animation: sweep ${period} linear infinite }
   @keyframes sweep { from { transform: translateX(-120px) } to { transform: translateX(1080px) } }`;

// Keep partial first and last months distinct even when both are December.
export function activity() {
  const { from, to, days, total, commits, pullRequests } = readJson('data/activity.json');
  const totals = new Map();
  for (const { date, count } of days) {
    const month = date.slice(0, 7);
    totals.set(month, (totals.get(month) ?? 0) + count);
  }
  const months = Array.from(totals, ([key, value]) => ({
    name: monthNames[Number(key.slice(-2)) - 1], year: key.slice(0, 4), value
  }));
  const max = Math.max(1, ...totals.values());
  const stats = [[total, 'Contribuições'], [commits, 'Commits'], [pullRequests, 'Pull requests']];
  const date = `De ${formatDate(from)} a ${formatDate(to)}`;
  const alt = stats.map(([n, text]) => n + ' ' + text.toLowerCase()).join(', ') + '.';
  const chartAlt = 'Contribuições por mês. ' + months.map(m => `${m.name}/${m.year} — ${m.value}`).join(', ') + '.';
  for (const { key, ink, paper, line } of themes) {
    for (const compact of [true, false]) {
      const w = compact ? 480 : 960;
      const suffix = (compact ? '-mobile-' : '-') + key;
      const h = compact ? 218 : 136;
      const slot = w / 3;
      const top = 76;
      const body = stats.map(([num, text], i) => {
        if (compact) {
          const y = 58 + i * 66;
          return label(num, 26, y, 57, line, 900, -1) +
            label(text, 161, y - 6, 32, ink, 650, -.4);
        }
        const x = round(slot * (i + .5));
        return `${i ? `<path d="M${slot*i} 10V${h-10}" stroke="${line}" stroke-width="2" opacity=".55"/>` : ''}
    ${label(num, x, top, 80, line, 900, -1, center)}
    ${label(text, x, h - 18, 25, ink, 650, -.3, center)}`;
      }).join('\n    ');
      asset('statistics/public' + suffix, w, h, 'Atividade pública', date + '. ' + alt,
        `<rect width="${w}" height="${h}" fill="${paper}"/>\n    ${body}`);
      const padding = compact ? 14 : 0;
      const step = (w - 2 * padding) / months.length;
      const width = round(step * .58);
      const bottom = compact ? 132 : 144;
      const shapes = [];
      const bars = months.map(({ name, value }, i) => {
        const x = round(padding + step * (i + .5));
        const height = round((bottom - 37) * value / max);
        const tick = !compact || i % 3 === 0 || (months.length === 12 && i === 11);
        const rect = height ? `<rect x="${round(x-width/2)}" y="${round(bottom-height)}" width="${width}" height="${height}"/>` : '';
        if (rect) shapes.push(rect);
        return `${rect ? `<g fill="${line}">${rect}</g>` : ''}
    ${value ? label(value, x, round(bottom-height-9), compact ? 28 : 22, ink, 700, 0, center) : ''}
    ${tick ? label(name, x, bottom+31, compact ? 27 : 22, ink, 600, 0, center) : ''}`;
      }).join('\n    ');
      const graphic = `<rect width="${w}" height="${bottom+47}" fill="${paper}"/>
    <defs><clipPath id="columns">${shapes.join('')}</clipPath></defs>
    <g>${bars}</g>
    <g clip-path="url(#columns)" opacity=".46">
      <g transform="scale(${w / 960} 1)">
        <path class="motion sweep" transform="translate(-120 0)" d="M42 0H102L60 ${bottom}H0Z" fill="${paper}"/>
      </g>
    </g>
    <path d="M0 ${bottom}H${w}" stroke="${line}" stroke-width="2"/>
    <g transform="translate(0 ${bottom}) scale(${w / 960} 1)">
      <path class="motion sweep" transform="translate(-120 0)" d="M0 0H110" stroke="${ink}" stroke-width="5"/>
    </g>`;
      asset('contributions/months' + suffix, w, bottom+47, 'Contribuições por mês', chartAlt, graphic, style);
    }
  }
  return `${date}. Apenas contribuições públicas.\n\n${picture('statistics/public', alt, { mobile: true })}<br>${picture('contributions/months', chartAlt, { mobile: true })}`;
}
