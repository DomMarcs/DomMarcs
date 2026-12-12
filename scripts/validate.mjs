import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { base, accent, light, dark, profile, readJson, root as rootUrl } from './design.mjs';

const root = fileURLToPath(rootUrl);
const read = path => readFileSync(root + path, 'utf8');
const activity = readJson('data/activity.json');
const markdown = read('README.md').replace(/<!--[\s\S]*?-->/g, '');
const check = (ok, message) => { if (!ok) throw new Error(message); };

// Never print raw input values or URLs in CI failures.
check(/^[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}$/.test(profile.email), 'Invalid contact address');
check(/^[a-zA-Z0-9-]{1,39}$/.test(profile.login ?? ''), 'Invalid GitHub login');
check(!/\b(?:TODO|FIXME|TBD|SEU_USUARIO|seu-usuario|placeholder)\b|\{\{|\$\{|\[(?:LinkedIn|Instagram)\]/i.test(markdown),
  'Unresolved README placeholder');

const count = n => Number.isSafeInteger(n) && n >= 0;
const { from, to, days, total, commits, pullRequests } = activity;
check([total, commits, pullRequests].every(count) && commits + pullRequests <= total,
  'Invalid activity totals');
const start = Date.parse(from + 'T00:00:00Z');
check(Number.isFinite(start) && Array.isArray(days) && days.length === 365, 'Invalid activity period');
days.forEach(({ date, count: value }, i) => {
  const expected = new Date(start + i * 86_400_000).toISOString().slice(0, 10);
  check(date === expected && count(value), 'Invalid activity day at index ' + i);
});
check(days[0].date === from && days.at(-1).date === to &&
  days.reduce((sum, day) => sum + day.count, 0) === total, 'Inconsistent activity snapshot');

const files = new Set(readdirSync(root + 'assets', { recursive: true })
  .filter(path => /\.svg$/i.test(path)).map(path => 'assets/' + path.replaceAll('\\', '/')));
const used = new Set();
const attr = (tag, key) => tag.match(new RegExp('\\s' + key + '\\s*=\\s*(["\'])(.*?)\\1', 'is'))?.[2]?.trim();
for (const [tag, type] of markdown.matchAll(/<(img|source)\b[^>]*>/gi)) {
  const image = type.toLowerCase() === 'img';
  if (image) check(attr(tag, 'alt')?.length, 'Missing image description');
  const path = attr(tag, image ? 'src' : 'srcset')?.replace(/^\.\//, '');
  check(files.has(path), 'Missing or nonlocal image in README');
  used.add(path);
}
check(files.size && used.size === files.size, 'Missing SVG assets or unreferenced files');

const links = [
  ...Array.from(markdown.matchAll(/<a\b(?=[^>]*\bhref\s*=)[^>]*>/gi), ([tag]) => attr(tag, 'href')),
  ...Array.from(markdown.matchAll(/\]\(([^)\s]+)/g), match => match[1]),
];
const email = 'mailto:' + profile.email;
check(links.includes(email), 'Missing contact link');
for (const link of links) {
  check(link === email || (link === '#projetos' && markdown.includes('name="projetos"')) || /^https:\/\/github\.com\/[\w.-]+(?:\/[\w./#-]+)?$/i.test(link),
    'Unexpected link in README');
}

const palette = new Set([base, accent, light, dark]);
check(palette.size === 4 && [...palette].every(value => /^#[\dA-F]{6}$/.test(value)),
  'Expected four distinct sRGB colors');
function luminance(hex) {
  const linear = hex.slice(1).match(/../g).map(byte => {
    const n = parseInt(byte, 16) / 255;
    return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}
const contrast = (bright, dim) => (luminance(bright) + 0.05) / (luminance(dim) + 0.05);
check(contrast(light, dark) >= 4.5 && contrast(light, base) >= 4.5 &&
  contrast(accent, dark) >= 3, 'Insufficient profile contrast');

for (const path of files) {
  const svg = read(path);
  const verify = (test, error) => check(test, path + ' - ' + error);
  verify(!/<!DOCTYPE|<!ENTITY|<\?xml-stylesheet|<script\b|<foreignObject\b|\son\w+\s*=|javascript:|@import/i.test(svg),
    'Unexpected active content');
  verify(!/\bhref\s*=\s*["'](?!#)|\burl\((?!#[\w.-]+\))/i.test(svg), 'External reference');
  for (const tag of ['title', 'desc']) {
    const content = svg.match(new RegExp('<' + tag + '\\b[^>]*>([^<]+)</' + tag + '>'))?.[1];
    verify(content?.trim(), 'Missing ' + tag);
  }
  const viewBox = attr(svg.match(/<svg\b[^>]*>/)?.[0] ?? '', 'viewBox')?.split(/[\s,]+/).map(Number);
  verify(viewBox?.length === 4 && viewBox.every(Number.isFinite) && viewBox[2] > 0 && viewBox[3] > 0,
    'Invalid viewBox');
  const ids = Array.from(svg.matchAll(/\sid=["']([^"']+)["']/g), match => match[1]);
  verify(ids.length === new Set(ids).size, 'Duplicate ID');
  for (const [, id] of svg.matchAll(/(?:url\(#|href=["']#)([\w.-]+)/g)) {
    verify(ids.includes(id), 'Unresolved SVG reference');
  }
  for (const [, paint] of svg.matchAll(/\b(?:fill|stroke|color|stop-color|flood-color)\s*(?:=\s*["']|:\s*)([^\s"'}/;]+)/gi)) {
    verify(palette.has(paint.toUpperCase()) || /^(?:none|transparent|url\(#[\w.-]+\))$/i.test(paint),
      'Paint outside profile palette');
  }
  if (path.endsWith('-still.svg')) verify(!/<style|<animate|<set\b/.test(svg), 'Motion in still file');
  if (/@keyframes|\banimation(?:-name)?:/.test(svg)) {
    verify(used.has(path.replace(/\.svg$/, '-still.svg')), 'Missing static picture source');
    verify(/prefers-reduced-motion\s*:\s*reduce[^}]*animation\s*:\s*none/.test(svg),
      'Missing reduced-motion fallback');
  }
}

// Parse all files in a single process using the platform's standard XML library.
const options = { cwd: root, windowsHide: true, timeout: 30_000, stdio: 'pipe' };
try {
  if (process.platform === 'win32' && !process.env.PYTHON) {
    execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', [
      "$ErrorActionPreference = 'Stop'",
      "Get-ChildItem -LiteralPath assets -Recurse -File -Filter '*.svg' | ForEach-Object {",
      '  $document = [xml][IO.File]::ReadAllText($_.FullName)',
      "  if ($document.DocumentElement.LocalName -cne 'svg' -or $document.DocumentElement.NamespaceURI -cne 'http://www.w3.org/2000/svg') { throw 'Invalid SVG root' }",
      '}',
    ].join('\n')], options);
  } else {
    execFileSync(process.env.PYTHON || 'python3', ['-c', [
      'from pathlib import Path',
      'from xml.etree import ElementTree',
      'for path in Path("assets").rglob("*.svg"):',
      '    if ElementTree.parse(path).getroot().tag != "{http://www.w3.org/2000/svg}svg":',
      '        raise ValueError("Invalid SVG root")',
    ].join('\n')], options);
  }
} catch {
  throw new Error('SVG XML parsing failed. Check the assets and the platform XML runtime.');
}
console.log('Validated', files.size, 'SVGs,', links.length, 'links and', days.length, 'days of activity.');
