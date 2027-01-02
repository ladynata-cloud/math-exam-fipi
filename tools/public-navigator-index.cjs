/* Rebuild only the public lesson rows, never crawl private or user-entered links.
   Review the diff after node tools/public-navigator-index.cjs --write.
   Editorial entries and precise anchors always have priority over the generated list. */
'use strict';
const sections = /^\/(?:trainers|courses|school|topics|foundations|grade7|geometry-course\/trainers|stereo-course|equations)\//;
const pathOf = address => address.split(/[?#]/, 1)[0].replace(/\/index\.html$/, '/');
const begin = '    // BEGIN public lesson index';
const end = '    // END public lesson index';
const captions = {
  'motion-782': 'Два мотоциклиста после встречи — разбор задачи №782',
  'ch2-p2-t3-proof-base-angles': 'Почему равны углы при основании равнобедренного треугольника',
  'ch2-p2-t4-three-in-one': 'Биссектриса, медиана и высота равнобедренного треугольника',
  'ch2-p3-t5-quiz': 'Второй признак равенства треугольников · самопроверка',
  'ch2-p4-t5-quiz': 'Третий признак равенства треугольников · самопроверка',
  'ch3-p1-t4-proof-sign': 'Признак параллельности прямых · доказательство',
  'ch3-p1-t5-two-more-signs': 'Ещё два признака параллельности прямых',
  'ch3-p1-t6-practical': 'Параллельные прямые · угольник и линейка',
  'ch3-p1-t7-find-equal': 'Докажи параллельность прямых по углам',
  'ch4-p1-t6-quiz': 'Сумма углов треугольника · самопроверка',
  'ch4-p2-t8-quiz': 'Стороны и углы треугольника · самопроверка',
  'ch4-p1-t5-find-angles': 'Найти углы треугольника',
  'ch4-p1-t2-proof-angle-sum': 'Почему сумма углов треугольника равна 180°',
  'ch4-p3-t5-median-converse': 'Как узнать прямоугольный треугольник по медиане',
  'ege-methods': 'ЕГЭ · метод оценки и примера',
  'turing-trainer-modular-v3': 'Машина Тьюринга · модули',
  'turing-trainer-upgrade': 'Машина Тьюринга · дополнительные задачи',
  'turing-trainer-universal': 'Машина Тьюринга · универсальный тренажёр',
  'long-division-claude': 'Деление уголком · дополнительная тренировка',
  'who-is-stronger': 'Сравнить модули чисел',
  'inequalities-workshop-ege18': 'Неравенства · пошаговая мастерская'
};
function makeRow(url, rawTitle) {
  if (!/^\/[A-Za-z0-9._/-]+$/.test(url) || /\/\/|\.\.|\/(?:auth|private|downloads|admin|drafts|account|login|board)(?:[./]|$)/.test(url))
    throw Error('Review destination ' + url);
  const local = url.replace(/^\/(?:geometry-course\/)?trainers\//, '').replace(/\.html$|\/$/g, '');
  const title = captions[local] || rawTitle.replace(/\s+/g, ' ').trim().replace(/^MathExam\s*[—·|\-]\s*/i, '')
    .replace(/\s*[—·|\-]\s*MathExam.*$/i, '').replace(/\s+MathExam$/i, '').trim();
  if (!title || /[<>]|&\w+;/.test(title) || title.length > 140) throw Error('Review title ' + url);
  const id = 'catalog-' + url.slice(1).replace(/\.html$|\/$/g, '').replace(/[^a-z0-9]+/gi, '-').toLowerCase();
  const category = url.startsWith('/geometry-course/') ? 'Геометрия' :
    url.includes('/oge-basics/') ? 'Основы' :
    /\/(?:school|courses)\//.test(url) ? 'Учебники' : url.startsWith('/topics/') ? 'Разбор' :
    /turing|recursion/.test(url) ? 'Информатика' : 'Практика';
  const tags = category === 'Геометрия' ? ['геометрия', 'Атанасян'] :
    [];
  return [id, title, url, category, tags];
}
function build(sitemap, editorial, titleFor) {
  const covered = new Set(editorial.map(entry => pathOf(entry.url)));
  const paths = Array.from(sitemap.matchAll(/<loc>https:\/\/mathexam\.space(\/[^<>]*)<\/loc>/g), m => m[1]);
  if (!paths.length) throw Error('No public pages found');
  const rows = [];
  for (const url of paths) {
    if (!sections.test(url) || /^\/trainers\/(?:college-|attestaciya)/.test(url) || covered.has(pathOf(url))) continue;
    rows.push(makeRow(url, titleFor(url)));
    covered.add(pathOf(url));
  }
  return rows;
}
function format(rows) {
  return [begin, ...rows.map(row => '    ' + JSON.stringify(row) + ','), end].join('\n');
}

const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
function verify(write = false) {
  const source = path.join(root, 'assets/assistant/navigator-data.js');
  const read = url => fs.readFileSync(path.join(root, pathOf(url).slice(1), pathOf(url).endsWith('/') ? 'index.html' : ''), 'utf8');
  const data = require(source);
  const editorial = data.catalogue.filter(row => !row.id.startsWith('catalog-'));
  const rows = build(read('/sitemap.xml'), editorial, url => {
    const html = read(url);
    const title = html.match(/<title\b[^>]*>([^<]+)<\/title>/i)?.[1];
    if (!title || /<meta[^>]+(?:noindex|http-equiv=["']refresh)/i.test(html)) throw Error('Review ' + url);
    return title;
  });
  const ids = [...editorial.map(row => row.id), ...rows.map(row => row[0])];
  if (new Set(ids).size !== ids.length) throw Error('Non-unique public navigation IDs');
  const current = fs.readFileSync(source, 'utf8');
  const start = current.indexOf(begin), finish = current.indexOf(end);
  if (start === -1 || finish < start || start !== current.lastIndexOf(begin) || finish !== current.lastIndexOf(end))
    throw Error('Unique index markers required');
  const next = current.slice(0, start) + format(rows) + current.slice(finish + end.length);
  if (next !== current) {
    const existing = new Set(data.catalogue.map(x => pathOf(x.url)));
    const added = rows.filter(row => !existing.has(pathOf(row[2]))).map(row => row[2]);
    if (!write) throw Error('Public lesson index differs. Review titles, intent and URLs, then run node tools/public-navigator-index.cjs --write. New pages: ' + added.join(' '));
    fs.writeFileSync(source, next);
  }
  return { editorial: editorial.length, lessons: rows.length };
}
module.exports = { verify, build, makeRow };
if (require.main === module) console.log(verify(process.argv.includes('--write')));
