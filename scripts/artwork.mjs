import { accent, asset, base, dark, label, light, picture, profile, repeat, round, themes } from './design.mjs';
import { symbol } from './badges.mjs';

const icons = {
  platforms: 'M2 4H22V20H2ZM2 9H22M8 9V20M5 6.5h.1',
  approval: 'M2 4H5L8 15H19L22 7H17M9 8L11 10L16 4M10 19a1 1 0 11-2 0a1 1 0 112 0M20 19a1 1 0 11-2 0a1 1 0 112 0',
  learning: 'M2 9L12 4L22 9L12 14ZM6 11V17Q12 21 18 17V11M22 9V16',
  reports: 'M3 3V21H21M7 17V13M12 17V8M17 17V11M4 9L11 3L17 6L21 3'
};
export function work() {
  return profile.work.map(([key, title, text]) => {
    for (const { key: theme, line } of themes) {
      asset(`illustrations/${key}-${theme}`, 24, 24, title, text, symbol(icons[key], line, 0, 0, 24));
    }
    const icon = picture('illustrations/' + key, { platforms: 'Janela de uma aplicação', approval: 'Carrinho com aprovação', learning: 'Capelo', reports: 'Gráfico de barras' }[key], { width: 22, height: 22 });
    return `${icon} **${title}**<br>${text}`;
  }).join('\n\n');
}

// An engraved connector takes the place of GitHub's default heading underline.
export function heading(slug, title) {
  for (const { key, line } of themes) {
    const titleLength = round(title.length * 30);
    const rail = 24 + titleLength;
    asset(`dividers/${slug}-${key}`, 960, 89, title, 'Linhas em paralelo se encontram à direita do título.', `
    ${label(title.toUpperCase(), 0, 70, 74, line, 900, -1, `textLength="${titleLength}" lengthAdjust="spacingAndGlyphs"`)}
    <g stroke="${line}" fill="none">
      ${repeat(7, i => `<path d="M${rail} ${23+i*7}H${rail+46+i*7}L${rail+92+i*7} ${64-i*6}H958" stroke-width="2" opacity="${round(.32+i*.1)}"/>`)}
    </g>`);
  }
  // h3 preserves native heading navigation without GitHub's h2 separator.
  return `<h3>${picture('dividers/' + slug, title)}</h3>`;
}

export function navigation() {
  const actions = [
    ['projects', 'Ver projetos', '#projetos', 'M4 12H20M13 5L20 12L13 19'],
    ['email', 'Contato', 'mailto:' + profile.email, 'M5 19L19 5M5 5H19V19']
  ];
  return actions.map(([id, title, href, path], i) => {
    const width = i ? 112 : 143;
    for (const { key, paper, line } of themes) {
      const color = i ? line : paper;
      asset(`links/${id}-${key}`, width, 44, title, i ? 'Enviar um e-mail a Marcos.' : 'Ir aos projetos públicos deste perfil.', `
  <rect x="1" y="1" width="${width-2}" height="42" stroke="${line}" stroke-width="2" fill="${i ? 'none' : line}"/>
  ${label(title, 13, 27, 16, color, 700, -.2)}
  ${symbol(path, color, width-32, 12, 20)}`);
    }
    return `<a href="${href}">${picture('links/' + id, title, { width, height: 44 })}</a>`;
  }).join(' ');
}

// Curved crop rows and a rising sun. Each parcel uses the same vanishing line.
function fields(ink, paper) {
  return `<g fill="none" stroke="${ink}">
    <circle cx="164" cy="95" r="66" stroke-width="3" />
    ${repeat(11, i => {
      const y = 36 + i * 8;
      const dx = round(Math.sqrt(62 ** 2 - (y - 95) ** 2));
      return `<path d="M${164-dx} ${y}h${2*dx}" stroke-width="${round(1.5 + i*.52)}"/>`;
    })}
    <path d="M4 169Q107 38 365 156L365 300H4Z" stroke="none" fill="${paper}"/>
    ${repeat(11, i => `<path d="M4 ${169+i*11}Q107 ${38+i*8} 365 ${156+i*5}" stroke-width="5"/>`)}
    <path d="M32 255Q135 93 358 91V308H0Z" fill="${paper}" stroke-width="6"/>
    ${repeat(15, i => `<path d="M${46+19*i} 263Q${134+i*13} ${111+i*4} 377 ${99+i*10}" stroke-width="${3 + i*.35}"/>`)}
  </g>`;
}

function messages(ink, paper) {
  return `<g fill="${paper}" stroke="${ink}" stroke-width="4">
    ${repeat(6, i => `<path transform="translate(${i*11} ${i*10-19})" d="M19 24H195V145H85L45 182V145H19Z"/>`)}
    <path d="M116 108H285V207H257V240L215 207H116Z" stroke-width="6" fill="${ink}"/>
    <path d="M145 140H254M145 160H233M145 180H203" stroke="${paper}" stroke-width="8"/>
  </g>`;
}

function project({ name, repo, illustration, description, stack }) {
  const inverse = illustration === 'messages';
  const [paper, ink, detail] = inverse ? [accent, dark, dark] : [dark, light, accent];
  const art = inverse ? messages : fields;
  const path = 'projects/' + illustration;
  const href = `https://github.com/${profile.login}/${repo}`;
  const tools = stack.join(', ');
  const alt = `${name}. ${description} Tecnologias usadas — ${tools}. Abrir repositório.`;
  for (const compact of [false, true]) {
    const w = compact ? 480 : 960;
    const x = compact ? 20 : 30;
    const max = compact ? 34 : 43;
    const wrap = (s, limit) => s.split(' ').reduce((lines, word) => {
      if (lines.at(-1).length + word.length >= limit) lines.push(word);
      else lines[lines.length - 1] += (lines.at(-1) ? ' ' : '') + word;
      return lines;
    }, ['']);
    const copy = wrap(description, max);
    const tech = compact && tools.length > 35
      ? [stack.slice(0, 3).join(', '), stack.slice(3).join(', ')]
      : wrap(tools, compact ? 36 : 64);
    const y = compact ? 153 : 135;
    const divider = y + (copy.length - 1) * 30 + (compact ? 21 : 26);
    const h = divider + 61 + (tech.length - 1) * 27;
    const titleWidth = Math.min(name.length * (compact ? 26 : 43), compact ? 288 : 564);
    const drawing = compact
      ? (inverse ? 'translate(323 4) scale(.45)' : 'translate(310 -4) scale(.48)')
      : (inverse ? 'translate(689 8) scale(.69)' : 'translate(608 -16) scale(1.02)');
    asset(path + (compact ? '-mobile' : ''), w, h, name, alt, `
  <defs><clipPath id="art"><rect x="0" y="0" width="${w}" height="${compact ? 118 : divider-13}"/></clipPath></defs>
  <rect width="${w}" height="${h}" fill="${paper}"/>
  <g clip-path="url(#art)"><g transform="${drawing}">${art(detail, paper)}</g></g>
  ${label(name.toUpperCase(), x-2, compact ? 84 : 87, compact ? 65 : 88, ink, 900, -1,
    `textLength="${titleWidth}" lengthAdjust="spacingAndGlyphs"`)}
  ${copy.map((s, i) => label(s, x, y + i*30, 24, ink, 500, -.35)).join('\n  ')}
  <path d="M${x} ${divider}H${w-x}" fill="none" stroke="${ink}" stroke-width="2"/>
  ${tech.map((s, i) => label(s, x, divider+38+i*27, 22, detail, 650, -.3)).join('\n  ')}
  ${symbol('M4 20L20 4M4 4H20V20', ink, w-x-32, divider+15, 32)}`);
  }
  return `<a href="${href}">${picture(path, alt, { mobile: true, themed: false })}</a>`;
}
export const projects = () => profile.projects.map(project).join('\n\n');

export function footer() {
  const { email, closing } = profile;
  for (const mobile of [true, false]) {
    const w = mobile ? 480 : 960;
    const h = mobile ? 160 : 146;
    const x = mobile ? 18 : 31;
    asset('footer/contact' + (mobile ? '-mobile' : ''), w, h, 'Contato por e-mail', email, `
  <rect width="${w}" height="${h}" fill="${accent}"/>
  ${label(closing, x, mobile ? 58 : 63, mobile ? 30 : 46, dark, 850, -.7, `textLength="${mobile ? 418 : 786}" lengthAdjust="spacingAndGlyphs"`)}
  ${label(email, x, mobile ? 118 : 112, mobile ? 24 : 30, dark, 550, -.3, mobile ? 'textLength="387" lengthAdjust="spacingAndGlyphs"' : '')}
  ${symbol('M4 20L20 4M4 4H20V20', dark, w-x-(mobile ? 32 : 62), mobile ? 91 : 40, mobile ? 32 : 62)}`);
  }
  return `<a href="mailto:${email}">${picture('footer/contact', closing + ' Envie um e-mail para ' + email, { mobile: true, themed: false })}</a>`;
}
