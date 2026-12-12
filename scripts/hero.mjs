import { accent, asset, base, dark, label, light, major, period, picture, profile, repeat, round } from './design.mjs';

// One folded line. Its first two turns form the M and the return forms the D.
const monogram = 'M15 194 52 24 119 125 220 24 183 194H258C380 194 402 24 291 24H262';
const orbit = 'M-40 115C-40 -53 384 -69 405 79C432 259 30 315 -34 166Q-40 142 -40 115Z';
const signature = `
<g fill="none" stroke-linejoin="bevel" stroke-linecap="square">
  <path d="${monogram}" stroke="${dark}" stroke-width="58"/>
  <path d="${monogram}" stroke="${accent}" stroke-width="40"/>
  <path d="${monogram}" stroke="${dark}" stroke-width="3"/>
  <path class="motion trace" d="${monogram}" stroke="${light}" pathLength="1000" stroke-width="4" stroke-dasharray="76 924" stroke-dashoffset="-455"/>
</g>`;

// Nested curves fan out at the edges and converge around the signature.
function ribbons() {
  const lines = repeat(25, i => {
    const t = i / 24;
    const alpha = round(0.18 + 0.4 * Math.sin(Math.PI * t));
    return `<path opacity="${alpha}" transform="rotate(${round(-48 + 88 * t)} 182 110) scale(1 ${round(.9 + .2 * t)})" d="${orbit}"/>`;
  });
  return `<g fill="none" stroke="${accent}" stroke-width="1.6">${lines}</g>`;
}

function engrave() {
  return `<g fill="none" stroke="${accent}" stroke-width="1.1">
    ${repeat(28, i => {
      const y = round(485 - i * 5.25);
      return `<path opacity="${round(.14 + i * .01)}" d="M-40 ${y}C192 ${y - 40} 298 ${272 + i * 7} 492 ${236 + i * 6}S734 ${120 - i * 8} 853 ${96 - i * 6}S1090 ${179 - i * 6} 1240 89"/>`;
    })}
    </g>`;
}

const motion = `
  .emblem { transform-origin: 182px 109px; animation: turn ${period} ease-in-out infinite }
  @keyframes turn { 0%,100% { transform: rotate(-5deg) } 50% { transform: rotate(4deg) } }
  .trace { animation: follow ${period} linear infinite }
  @keyframes follow { from { stroke-dashoffset: -455 } to { stroke-dashoffset: -1455 } }`;

export function hero() {
  const {name, role, tagline} = profile;
  const title = name.join(' ') + ' — ' + role;
  const desc = tagline + ' Um traço percorre o monograma MD entre linhas que convergem.';
  for (const mobile of [false, true]) {
    const [w, h] = mobile ? [480, 488] : [1080, 430];
    const x = mobile ? 24 : 38;
    const top = mobile ? 246 : 138;
    const transform = mobile ? 'translate(136 26) scale(.57)' : 'translate(707 116) scale(.86)';
    const wash = mobile ? 'x2="0" y2="1"' : 'x2="1" y2="0"';
    const titleWidth = mobile ? 429 : Math.round(w * major) - x - 12;
    const display = (value, y, size, color) => label(value.toUpperCase(), x - 3, y, size, color, 900, -size * .012,
      `textLength="${titleWidth}" lengthAdjust="spacingAndGlyphs" stroke="${color}" stroke-width="${size * .012}"`);
    const detail = mobile ? 30 : 29;
    asset('hero/identity' + (mobile ? '-mobile' : ''), w, h, title, desc, `
  <defs>
    <linearGradient id="tint" ${wash}>
      <stop stop-color="${dark}" stop-opacity="${mobile ? 0 : 1}"/>
      <stop offset="${mobile ? .3 : .45}" stop-color="${dark}" stop-opacity="${mobile ? .38 : .95}"/>
      <stop offset="${mobile ? .46 : round(major)}" stop-color="${dark}" stop-opacity="${mobile ? 1 : 0}"/>
    </linearGradient>
    <radialGradient id="ground" cx="${mobile ? '50%' : '80%'}" cy="${mobile ? '13%' : '40%'}" r="60%">
      <stop stop-color="${base}"/><stop offset="1" stop-color="${dark}"/>
    </radialGradient>
    <clipPath id="edge"><rect width="${w}" height="${h}"/></clipPath>
  </defs>
  <g clip-path="url(#edge)">
    <rect width="${w}" height="${h}" fill="url(#ground)"/>
    <g transform="${mobile ? 'translate(-350 -130) scale(.78)' : 'translate(0 24)'}">${engrave()}</g>
    <g transform="${transform}">${ribbons()}</g>
    <rect width="${w}" height="${h}" fill="url(#tint)"/>
    <g transform="${transform}"><g class="motion emblem">${signature}</g></g>
    ${display(name[0], top, mobile ? 89 : 136, light)}
    ${display(name[1], top + (mobile ? 72 : 110), mobile ? 92 : 142, accent)}
    ${label(role, x, mobile ? 383 : 331, detail + 6, light, 750, -.7)}
    ${label(tagline, x, mobile ? 433 : 377, detail, accent, 500, -.3, mobile ? 'textLength="422" lengthAdjust="spacingAndGlyphs"' : '')}
    <path d="M${x} ${h-17}H${w-x}" stroke="${accent}" stroke-width="2" opacity=".26"/>
    <path d="M${x} ${h-17}h32m5 0h12m5 0h5" stroke="${accent}" stroke-width="5"/>
  </g>`, motion);
  }
  return picture('hero/identity', title + '. ' + desc, { mobile: true, themed: false });
}
