import assert from 'node:assert/strict';
import {test} from 'node:test';
import {geometryCatalog, standaloneLinks} from '../scripts/trainer-download-links.mjs';

test('Move only static anchors and retain query encoding, hashes and unrelated markup', () => {
  const keep = [
    '<script>const hint = \'<a href="lesson.html">hint</a>\';</script>',
    '<!-- <a href="hidden.html"> -->',
    '<style>a[href="index.html"] { display:flex }</style>',
    '<textarea><a href="demo.html"></textarea>',
    '<a data-href="../index.html" href="#step">',
    '<a href="?mode=exam">', '<a href="/oge/">', '<a href="//example.org">',
    '<a href="https://example.org/">', '<a href="mailto:test@example.org">',
    '<a title=\'Go > href="demo.html"\' href="#local">', '<img src="chart.png">'
  ].join('\n');
  const markup = keep + '\n<A href = "../start/index.html#calm/2"><a href=\'./x?trainer=%2Fa%23map&amp;i=2\'><a href=next.html>';
  const converted = standaloneLinks(markup, '/ege-profil/trainers/vectors-t2.html');
  assert.equal(converted, keep + '\n<A href = "https://mathexam.space/ege-profil/start/index.html#calm/2">' +
    '<a href=\'https://mathexam.space/ege-profil/trainers/x?trainer=%2Fa%23map&amp;i=2\'>' +
    '<a href="https://mathexam.space/ege-profil/trainers/next.html">');
  assert.equal(standaloneLinks(converted, '/ege-profil/trainers/vectors-t2.html'), converted);
});

test('Same href resolves against each teaching page, independent of the export directory', () => {
  for (const section of ['', 'ege-baza/', 'ege-profil/']) {
    assert.equal(standaloneLinks('<a href="../index.html">', '/' + section + 'trainers/x.html'),
      '<a href="https://mathexam.space/' + section + 'index.html">');
  }
  assert.equal(standaloneLinks('<a href="../index.html">К списку тренажёров</a>', '/trainers/oge13-inequalities-series.html'),
    '<a href="https://mathexam.space/trainers/">К списку тренажёров</a>');
  const catalog = '<a href="atlas/pythagoras.html">Теорема Пифагора</a><a href="#course">';
  assert.equal(geometryCatalog(catalog, '/geometry-course/index.html'),
    '<a href="https://mathexam.space/geometry-course/atlas/pythagoras.html">Теорема Пифагора</a><a href="#course">');
});

test('Both geometry catalogues explain how to open the separately downloaded archive', () => {
  for (const text of ['Скачать курс (ZIP)', 'Скачать весь комплект (ZIP)']) {
    const link = '<a href="/downloads/trainers/geometry-course/geometry-course-package.zip">';
    assert.equal(geometryCatalog(link + text + '</a>', '/geometry-course/index.html'),
      link + 'Скачать ZIP для работы без интернета · распакуйте и откройте index.html</a>');
  }
});
