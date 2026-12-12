import { accent, asset, base, dark, label, light, picture, profile, themes } from './design.mjs';

// Original single-weight glyphs, drawn on a shared 24-unit grid.
const glyphs = {
  typescript: 'M2 6H11M6.5 6V18M21 7Q14 3 14 9C14 13 22 10 22 15Q22 20 14 17',
  'oracle-sql-pl-sql': 'M6 6H18A6 6 0 0118 18H6A6 6 0 016 6Z',
  python: 'M5 12H15Q18 12 18 9V6Q18 3 15 3H9Q6 3 6 6V8H3Q1 8 1 12Q1 16 4 16M19 12H9Q6 12 6 15V18Q6 21 9 21H15Q18 21 18 18V16H21Q23 16 23 12Q23 8 20 8M10 6h.2M14 18h.2',
  php: 'M2 6H22L19 18H1ZM12 9L10 15M7 10L5 12L6 14M16 10L17 12L15 14',
  react: 'M12 11a1 1 0 100 2a1 1 0 100-2M1 12a11 4 0 1022 0a11 4 0 10-22 0M6.5 2.47a11 4 60 1011 19.06a11 4 60 10-11-19.06M6.5 21.53a11 4 -60 1011-19.06a11 4 -60 10-11 19.06',
  'next-js-app-router': 'M3 12a9 9 0 1018 0a9 9 0 10-18 0M8 16V8L18 20M15.5 8V12',
  'tailwind-css': 'M3 10Q7 3 13 8Q17 11 21 6M3 17Q7 10 13 15Q17 18 21 13',
  'node-js': 'M12 2L21 7V17L12 22L3 17V7ZM9 15V9L15 15V9',
  nestjs: 'M4 18Q1 9 11 6L9 3Q15 2 17 8L21 7Q23 17 14 21L15 16L9 20L10 14L6 12ZM8 10h.1',
  fastapi: 'M3 12a9 9 0 1018 0a9 9 0 10-18 0M14 5L8 13H12L10 19L16 11H12Z',
  django: 'M12 3V16H9A4 4 0 019 8H12M17 8V17Q17 21 13 21M17 3V4',
  'spring-boot': 'M4 19C3 6 17 9 20 3C23 16 17 23 6 19L3 22M5 20L16 12',
  prisma: 'M3 16L13 2L21 18L9 22ZM9 22L13 2',
  postgresql: 'M11 16Q5 20 3 11Q0 0 12 4Q26 0 20 14L22 16L17 17V19Q13 24 12 18V12Q6 7 11 4M17 8h.2M10 9h.2M12 13Q18 11 17 17',
  'sql-server': 'M5 3Q22 6 16 11T19 21Q2 18 8 13T5 3ZM7 7L17 9M7 15L17 17M5 3L19 21',
  mysql: 'M3 5Q12 2 15 9L21 11L17 12Q16 16 21 19L15 17L12 14L8 15L9 12Q4 11 3 5ZM8 8h.2',
  mongodb: 'M12 2C3 10 5 15 12 20C19 15 21 10 12 2ZM12 10V22',
  redis: 'M2 8L12 3L22 8L12 13ZM2 12L12 17L22 12M2 16L12 21L22 16',
  docker: 'M2 12H18L22 10Q21 19 11 19Q4 19 2 12ZM4 12V8H15V12M8 12V8M12 12V4H15V8',
  linux: 'M4 6L10 12L4 18M12 18H20',
  'gitlab-ci-cd': 'M3 12L6 3L9 11H15L18 3L21 12L12 21ZM3 12L9 11L12 21L15 11L21 12'
};

export function symbol(path, color, x, y, size) {
  return `<path d="${path}" transform="translate(${x} ${y}) scale(${size / 24})" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`;
}

function measure(value) {
  return [...value].reduce((w, c) => w + (/[ilIj.() ']/.test(c) ? 4.6 : /[trf/]/.test(c) ? 5.8 :
    /[MWmw]/.test(c) ? 13 : /[A-Z]/.test(c) ? 10.8 : 8.6), 0);
}

function badge(tech, primary) {
  const slug = tech.normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const name = 'badges/' + slug;
  const width = Math.ceil(measure(tech)) + 52;
  const description = primary ? 'Tecnologia principal' : 'Tecnologia complementar';
  for (const { key, ink, paper } of themes) {
    const fill = key === 'light' ? base : accent;
    const color = primary ? (key === 'light' ? light : dark) : ink;
    const bg = primary ? fill : paper;
    const icon = glyphs[slug] || 'M8 6L2 12L8 18M16 6L22 12L16 18M14 4L10 20';
    asset(`${name}-${key}`, width, 38, tech, description + ' da minha stack.', `
  <rect x=".5" y="2.5" width="${width - 1}" height="33" rx="2" fill="${bg}" fill-opacity="${primary ? 1 : .1}" stroke="${fill}" stroke-opacity="${primary ? 1 : .8}"/>
  ${symbol(icon, color, 10, 9, 20)}
  ${label(tech, 37, 24, 15, color, primary ? 700 : 600, -.2)}`);
  }
  return picture(name, tech + ' (' + description.toLowerCase() + ')', { width, height: 38 });
}

export function stack() {
  return profile.stack.map(({ name, primary, secondary }) => {
    const items = [...primary.map(t => badge(t, true)), ...secondary.map(t => badge(t, false))];
    return `**${name}**<br>${items.join(' ')}`;
  }).join('\n\n');
}
