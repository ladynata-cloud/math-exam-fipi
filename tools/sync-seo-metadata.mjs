#!/usr/bin/env node
/** Run after tools/build-sitemap.py. No dependencies, network, timestamps or HTML reserialization.
 * node tools/sync-seo-metadata.mjs [--check] [--skip-branch=origin/rebuild/v2]
 * The JSON report goes to stdout. All validation happens before writing any pages.
 */
import { readFileSync, writeFileSync, realpathSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { resolve, relative } from 'node:path';
import assert from 'node:assert/strict';

const root = fileURLToPath(new URL('../', import.meta.url));
const site = 'https://mathexam.space';
const read = (file) => readFileSync(resolve(root, file), 'utf8');
const json = (file) => JSON.parse(read(file));
const editorial = json('tools/seo-topics.json');
const starts = json('tools/exam_start_topics.json');
const exams = { oge: 'ОГЭ', 'ege-baza': 'ЕГЭ база', 'ege-profil': 'ЕГЭ профиль' };
const opening = '<!-- mx-catalog-static-index:start -->';
const closing = '<!-- mx-catalog-static-index:end -->';
const clean = (path) => path.replace(/\/index\.html$/, '/');
const fileFor = (path) => decodeURIComponent(path.slice(1)) + (path.endsWith('/') ? 'index.html' : '');
const escape = (text) =>
  text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const entities = {
  quot: '"',
  amp: '&',
  lt: '<',
  gt: '>',
  apos: "'",
  nbsp: '\u00a0',
  ndash: '–',
  mdash: '—',
};
const decode = (text) =>
  text.replace(/&(\w+|#\d+|#x[\da-f]+);/gi, (m, k) =>
    k[0] === '#'
      ? String.fromCodePoint(k[1] === 'x' ? parseInt(k.slice(2), 16) : +k.slice(1))
      : (entities[k] ?? m),
  );
const label = (title) => title.replace(/\s*[·|—]\s*MathExam(?:\.space)?$/i, '');
const urls = new Set(
  [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => {
    const { origin, pathname } = new URL(url);
    assert(origin === site && url === site + clean(pathname) && /(?:\/|\.html)$/.test(pathname), url);
    return pathname;
  }),
);

function skippedFiles(branch) {
  if (branch === undefined) return new Set();
  assert(branch, 'Expected a branch name');
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' });
  const tip = git('rev-parse', '--verify', '--end-of-options', branch + '^{commit}').trim();
  const base = git('merge-base', 'HEAD', tip).trim();
  return new Set(
    git('diff', '--no-renames', '--name-only', '-z', base, tip, '--').split('\0').filter(Boolean),
  );
}

// Source data shared with build_exam_starts.py. Never read a hint or a card to form a snippet.
function examMetadata() {
  const result = {};
  let section, n;
  for (const line of read('tools/exam_starts.txt').split(/\r?\n/)) {
    if (!line || line.startsWith('#')) continue;
    if (line.startsWith('[')) {
      section = line.slice(1, -1);
      n = 0;
      continue;
    }
    const [slug, topic] = line.split('|');
    const path = '/' + section + '/' + ++n + '-' + slug + '/';
    assert(starts[path] && urls.has(path), path);
    const subject = 'Задание ' + n + ' ' + exams[section] + ' 2027 по математике';
    const description =
      subject + '. ' + starts[path] + ' Бесплатный интерактивный тренажёр без регистрации.';
    assert(description.length >= 135 && description.length <= 160, path);
    result[path] = { title: subject + ': ' + topic + ' — разбор и тренажёр | MathExam', description };
  }
  assert.equal(Object.keys(result).length, 65);
  return result;
}
const entrances = examMetadata();

function attributes(tag) {
  return Object.fromEntries(
    [...tag.matchAll(/\s([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)].map(([, key, a, b, c]) => [
      key.toLowerCase(),
      decode(a ?? b ?? c),
    ]),
  );
}

// Match complete raw-text elements before individual tags. Everything outside
// recorded SEO spans stays byte-for-byte identical, including implicit heads.
function inspect(html, path) {
  const fields = new Map(),
    blocks = [];
  const tokens =
    /<!--[\s\S]*?-->|<(script|style|title)\b(?:[^>"']|"[^"]*"|'[^']*')*>([\s\S]*?)<\/\1\s*>|<\/?[\w:-]+(?:[^>"']|"[^"]*"|'[^']*')*>/gi;
  for (const m of html.matchAll(tokens)) {
    const [tag, raw, content] = m;
    if (/^<\/(?:head|html)\b|^<(?:body|main|header|div|section|h1|nav|article|p|form)\b/i.test(tag)) break;
    if (!raw && !/^<(meta|link)\b/i.test(tag)) continue;
    const attr = attributes(tag.slice(0, tag.indexOf('>') + 1));
    const range = { start: m.index, end: m.index + tag.length };
    let key, value;
    if (raw?.toLowerCase() === 'title') {
      key = 'title';
      value = decode(content.trim());
    } else if (raw?.toLowerCase() === 'script' && attr.type?.toLowerCase() === 'application/ld+json') {
      const data = JSON.parse(content);
      blocks.push({ ...range, data, before: JSON.stringify(data), tag });
      continue;
    } else if (/^<link\b/i.test(tag) && attr.rel?.toLowerCase() === 'canonical') {
      key = 'canonical';
      value = attr.href;
    } else if (/^<meta\b/i.test(tag)) {
      key = (attr.property || attr.name)?.toLowerCase();
      value = attr.content;
      assert(!/^(robots|googlebot|yandex)$/.test(key) || !/\b(noindex|none)\b/i.test(value), path);
      assert(attr['http-equiv']?.toLowerCase() !== 'refresh', path);
      if (key !== 'description' && !/^(og|twitter):/.test(key)) continue;
    } else continue;
    assert(!fields.has(key), path + ' duplicate ' + key);
    fields.set(key, { ...range, value });
  }
  assert(fields.has('title'), path + ' missing title');
  return { fields, blocks };
}

const sections = {
  '/oge/': 'ОГЭ',
  '/ege-baza/': 'ЕГЭ база',
  '/ege-profil/': 'ЕГЭ профиль',
  '/geometry-course/': 'Геометрия по Атанасяну',
  '/geometry-merzlyak/': 'Геометрия по Мерзляку',
  '/geometry-pogorelov/': 'Геометрия по Погорелову',
  '/stereo-course/': 'Стереометрия',
  '/grade7/': '7 класс',
  '/courses/': 'Курсы',
  '/exam-lab/': 'Школа решения задач',
  '/praktika/': 'Практикум',
  '/trainers/': 'Тренажёры',
  '/articles/': 'Статьи',
  '/pedagogam/': 'Учителям',
  '/soviet-math/': 'Советская математика',
  '/books/': 'Книги',
  '/topics/': 'Темы',
  '/learning/live-math/': 'Живая математика',
  '/foundations/': 'Основы математики',
  '/azbuka-postroeniy-reviewed/': 'Азбука построений',
  '/catalog/': 'Каталог',
};
function sectionFor(path, title) {
  if (/^\/(oge|ege-profil|ege-baza)\//.test(path)) return '/' + path.split('/')[1] + '/';
  if (/^\/(trainers|exam-lab|learning)\//.test(path) && !/информатик/i.test(title)) {
    if (/\boge[-/]/.test(path) || (title.includes('ОГЭ') && !title.includes('ЕГЭ'))) return '/oge/';
    if (/ege-baza|ЕГЭ база/.test(path + title)) return '/ege-baza/';
    if (/ege-profile|ЕГЭ профиль|профильного ЕГЭ/.test(path + title)) return '/ege-profil/';
  }
  return Object.keys(sections).find((p) => urls.has(p) && path.startsWith(p)) || '/catalog/';
}
const previews = [
  [/процент|пропорци/i, '01-percent'],
  [/парабол/i, '02-parabola'],
  [/Пифагор/i, '03-pythagoras'],
  [/округл/i, '04-rounding'],
  [/умнож/i, '05-multiply'],
  [/дроб/i, '06-fractions'],
  [/общий делитель/i, '07-gcd'],
  [/общее кратное/i, '08-lcm'],
  [/шин[ыа]/i, '09-tires'],
  [/план (участка|квартиры)/i, '10-plan'],
  [/вероятност/i, '11-probability'],
  [/неравенств/i, '13-inequality'],
  [/уравнени/i, '12-equation'],
  [/прогресси/i, '14-progression'],
  [/деление/i, '15-division'],
  [/линейная функция/i, '16-line'],
  [/биссектрис/i, '19-bisector'],
  [/окружност/i, '20-circle'],
  [/стереометри|конус/i, '18-cone'],
  [/треугольник|геометри/i, '17-triangle'],
];
function preview(section, title) {
  const image = previews.find(([pattern]) => pattern.test(title));
  if (image) return site + '/assets/trainer-previews/' + image[1] + '.png';
  const cover = { '/oge/': 'oge', '/ege-baza/': 'ege-base', '/ege-profil/': 'ege-profile' }[section];
  return site + (cover ? '/books/' + cover + '-cover.webp' : '/assets/atlas-formulas.png');
}
function breadcrumbs(path, section, title) {
  const parts = [['/', 'Главная']];
  if (section !== path) parts.push([section, sections[section]]);
  parts.push([path, label(title)]);
  return {
    '@type': 'BreadcrumbList',
    itemListElement: parts.map(([url, name], i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name,
      item: site + url,
    })),
  };
}
function structuredData(blocks, path, section, title, description, image) {
  const nodes = blocks.flatMap(({ data }) => (Array.isArray(data) ? data : (data['@graph'] ?? [data])));
  const additions = [];
  if (!nodes.some((n) => n['@type'] === 'BreadcrumbList'))
    additions.push(breadcrumbs(path, section, title));
  // Preserve individual lessons on multi-resource course pages and the
  // original Article, Course, FAQ and Service entities.
  const resources = nodes.filter((n) => n['@type'] === 'LearningResource');
  const practice = !/^\/(?:privacy|partners|novinki|articles|kollegam|pedagogam)\//.test(path);
  if (practice) {
    const resource =
      resources.find((n) => n.url === site + path) ?? (resources.length === 1 ? resources[0] : null);
    const values = {
      '@type': 'LearningResource',
      name: path.startsWith('/trainers/oge-1-5-trainers/') ? title : label(title),
      description,
      url: site + path,
      image,
      inLanguage: 'ru',
      isAccessibleForFree: true,
      learningResourceType: 'practice',
    };
    if (resource) Object.assign(resource, values);
    else additions.push(values);
  }
  if (!additions.length) return '';
  return (
    '<script type="application/ld+json">' +
    stringify({ '@context': 'https://schema.org', '@graph': additions }) +
    '</script>'
  );
}
const stringify = (data) => JSON.stringify(data).replaceAll('<', '\\u003c');
function tag(key, value) {
  const v = escape(value);
  if (key === 'title') return '<title>' + v + '</title>';
  if (key === 'canonical') return '<link rel="canonical" href="' + v + '">';
  return '<meta ' + (key.startsWith('og:') ? 'property' : 'name') + '="' + key + '" content="' + v + '">';
}

export function enrich(path, html) {
  const { fields, blocks } = inspect(html, path);
  const get = (k) => fields.get(k)?.value;
  const copy = entrances[path] ?? editorial[path];
  const title = copy?.title ?? get('title'),
    description = copy?.description ?? get('description');
  assert(title && description, path + ' missing text');
  const canonical = site + path;
  if (path === '/') {
    assert.equal(get('canonical'), canonical);
    assert.equal(get('og:url'), canonical);
    return { html, title, description };
  }
  const section = sectionFor(path, title);
  const image = get('og:image') || preview(section, title);
  const wanted = {
    title,
    description,
    canonical,
    'og:title': title,
    'og:description': description,
    'og:url': canonical,
    'og:type': get('og:type') || 'website',
    'og:site_name': 'MathExam',
    'og:locale': 'ru_RU',
    'og:image': image,
    'twitter:card': get('twitter:card') || 'summary_large_image',
    'twitter:title': title,
    'twitter:description': description,
    'twitter:image': image,
  };
  const edits = [],
    missing = [];
  for (const [key, value] of Object.entries(wanted)) {
    const existing = fields.get(key);
    if (!existing) missing.push(tag(key, value));
    else if (existing.value !== value) edits.push({ ...existing, text: tag(key, value) });
  }
  const extra = structuredData(blocks, path, section, title, description, image);
  for (const block of blocks) {
    if (JSON.stringify(block.data) !== block.before)
      edits.push({
        ...block,
        text: block.tag.slice(0, block.tag.indexOf('>') + 1) + stringify(block.data) + '</script>',
      });
  }
  // Insert next to the original title. This is also inside the head of HTML
  // documents which legitimately omit <head>, </head> or <body>.
  const pos = fields.get('title').end;
  if (extra && blocks.length) {
    // Preserve the first graph read by course templates.
    const end = blocks.at(-1).end;
    edits.push({ start: end, end, text: '\n' + extra });
  } else if (extra) missing.push(extra);
  if (missing.length) {
    const indent = html.slice(0, fields.get('title').start).match(/(?:^|\n)([ \t]*)$/)?.[1] ?? '';
    const newline = '\n' + indent;
    edits.push({
      start: pos,
      end: pos + Number(html.startsWith('\r\n', pos)),
      text: newline + missing.join(newline),
    });
  }
  for (const { start, end, text } of edits.sort((a, b) => b.start - a.start))
    html = html.slice(0, start) + text + html.slice(end);
  return { html, title, description, edits };
}

function catalogIndex(pages, report) {
  const paths = new Set([...Object.keys(entrances), ...json('tools/seo-public-pages.json').backfill_paths]);
  // Preserve the distinct destinations of the themed practice routes, even
  // when an exam card currently opens a general-purpose practice launcher.
  for (const path of urls) {
    if (/^\/(trainers\/oge-1-5-trainers\/|ege-profil\/trainers\/(parameters|racionalizaciya))/.test(path))
      paths.add(path);
  }
  const cards = json('catalog/catalog.json');
  const source = new Set();
  for (const card of cards) {
    const url = new URL(card.url, site);
    if (url.origin !== site) continue;
    let path = clean(url.pathname);
    if (path === '/trainers/oge-1-5-trainers/') path += 'practice-1-5-map.html';
    if (urls.has(path)) {
      paths.add(path);
      source.add(path);
    } else report.excluded.add(path);
  }
  // A new canonical card must be reviewed and added to the sitemap first.
  for (const path of report.excluded) {
    if (path.endsWith('.pdf')) continue;
    const html = read(fileFor(path));
    assert(/<meta\b[^>]*(?:noindex|http-equiv=["']refresh)/i.test(html), path + ' not in the sitemap');
  }
  const groups = new Map();
  const compare = new Intl.Collator('ru', { numeric: true });
  for (const path of paths) {
    const { title } = pages.get(path);
    const exam = exams[path.split('/')[1]];
    const name = entrances[path] ? exam + ' · задания по номерам' : sections[sectionFor(path, title)];
    if (!groups.has(name)) groups.set(name, []);
    groups.get(name).push({ path, title: label(title) });
  }
  report.cards = cards.length;
  report.canonicalCards = source.size;
  report.links = paths.size;
  const out = [
    opening,
    '<details class="mx-catalog-static-index">',
    '  <summary>Указатель заданий, курсов и тренажёров</summary>',
  ];
  for (const name of [...groups.keys()].sort(compare.compare)) {
    const links = groups.get(name).sort((a, b) => compare.compare(a.title, b.title));
    out.push(
      '  <details>',
      '    <summary>' + escape(name) + ' (' + links.length + ')</summary>',
      '    <ul>',
    );
    for (const { path, title } of links)
      out.push('      <li><a href="' + escape(path) + '">' + escape(title) + '</a></li>');
    out.push('    </ul>', '  </details>');
  }
  out.push('</details>', closing);
  return out.join('\n');
}

function withIndex(html, block) {
  const end = html.indexOf('</main>');
  assert(end > html.indexOf('</head>') && end === html.lastIndexOf('</main>'));
  if (!html.includes(opening) && !html.includes(closing))
    return html.slice(0, end) + block + '\n' + html.slice(end);
  const a = html.indexOf(opening),
    b = html.indexOf(closing);
  assert(
    a > html.indexOf('<main') &&
      b > a &&
      b < end &&
      a === html.lastIndexOf(opening) &&
      b === html.lastIndexOf(closing),
  );
  return html.slice(0, a) + block + html.slice(b + closing.length);
}
function directLinks(pages) {
  const result = {};
  for (const path of Object.keys(entrances)) {
    if (!/^\/(?:oge\/[1-5]|ege-profil\/(?:15|18))-/.test(path)) continue;
    const content = pages.get(path).html.replace(/<!--[\s\S]*?-->|<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
    const links = [...content.matchAll(/<a\b[^>]*>/gi)]
      .map(([tag]) => attributes(tag).href)
      .filter(Boolean);
    result[path] = links.filter((href) =>
      /practice-1-5-|racionalizaciya|parameters|interval-method/.test(href),
    );
  }
  return result;
}

function main() {
  const { values } = parseArgs({
    options: {
      check: { type: 'boolean' },
      'skip-branch': { type: 'string' },
      'render-json': { type: 'boolean' },
    },
  });
  if (values['render-json']) {
    // Batch interface for the source generators. No local HTML writes.
    const docs = JSON.parse(readFileSync(0, 'utf8'));
    for (const path of Object.keys(docs)) if (urls.has(path)) docs[path] = enrich(path, docs[path]).html;
    process.stdout.write(JSON.stringify(docs));
    return;
  }
  const branch = values['skip-branch'];
  const omitted = skippedFiles(branch);
  const report = { pages: urls.size, branch, skipped: [], excluded: new Set() };
  const pages = new Map(),
    titles = new Map(),
    descriptions = new Map();
  for (const path of urls) {
    const file = fileFor(path);
    assert.equal(relative(root, realpathSync(resolve(root, file))), file);
    const input = read(file);
    const page = enrich(path, input);
    for (const [text, map] of [
      [page.title, titles],
      [page.description, descriptions],
    ]) {
      const key = text.toLowerCase().replace(/\s+/g, ' ').trim();
      assert(!map.has(key), 'Duplicate metadata ' + path + ' and ' + map.get(key));
      map.set(key, path);
    }
    pages.set(path, { file, input, ...page });
  }
  const catalog = pages.get('/catalog/');
  catalog.html = withIndex(catalog.html, catalogIndex(pages, report));
  report.excluded = [...report.excluded].sort();
  report.directLinks = directLinks(pages);
  report.changed = 0;
  for (const { file, input, html } of pages.values()) {
    if (omitted.has(file)) {
      report.skipped.push(file);
      continue;
    }
    if (html === input) continue;
    assert(file !== 'index.html');
    if (!values.check) writeFileSync(resolve(root, file), html);
    report.changed++;
  }
  console.log(JSON.stringify(report, null, 2));
  if (values.check && report.changed) process.exitCode = 1;
}
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) main();
