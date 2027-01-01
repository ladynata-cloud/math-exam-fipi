// The original no-script reader stays available alongside the new course map.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname,'..');
function reader() {
  require('../ege-baza/quick-lessons.js');
  const old = fs.readFileSync(path.join(root,'ege-baza/path/index.html'),'utf8');
  const start = '<!-- base-fallback:start -->', end = '<!-- base-fallback:end -->';
  assert(old.includes(start) && old.indexOf(start) < old.indexOf(end));
  const esc = s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const blocks = window.BaseQuickLessons.map(l=>
    `<section itemscope itemtype="https://schema.org/LearningResource"><h2 itemprop="name">№${l.number}. ${esc(l.title)}</h2><p itemprop="description">${esc(l.question)}</p><details><summary>Разбор</summary><p>${esc(l.explain)}</p></details><p>${esc(l.variants[0].question)}</p><details><summary>Проверить решение</summary><p>${esc(l.variants[0].solution)}</p></details></section>`
  );
  assert.equal(blocks.length,15);
  const content = '<noscript><h1>Базовый ЕГЭ. Проверь догадку</h1>\n' +
    blocks.join('\n') + '\n<a href="../">Все темы курса</a></noscript>';
  return old.slice(0, old.indexOf(start)) + start + '\n' + content + '\n' + old.slice(old.indexOf(end));
}

module.exports = {reader};
// Preserve the original standalone build and --check commands. The catalogue
// has one generator and both entry points validate the same two files.
if (require.main === module) {
  const args = ['tools/build-course-entrances.py','--base-only'];
  if (process.argv.includes('--check')) args.push('--check');
  require('node:child_process').execFileSync('python3',args,{cwd:root,stdio:'inherit'});
}
