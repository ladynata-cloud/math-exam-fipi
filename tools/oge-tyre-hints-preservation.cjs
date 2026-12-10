'use strict';

const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const tyrePage = 'trainers/oge-1-5-trainers/practice-1-5-tires.html';
const frozenPage = path.join(__dirname, '../book/oge/2026-10-31/v2', tyrePage);
const renderers = [
  {
    start: 'function renderTask2(){', end: '/* ===== RENDER: TASK 3',
    before: '4e335393bb16cc0cc28b5f76a9b1774ccb33983d872af01cac1910db3fd089a3',
    after: '3b3370862bb0fd3e01ed0fb81623ae12691cb0ffcd57ecad10b954bf9f665487'
  },
  {
    start: 'function renderTask5(){', end: '/* ===== ANIMATION (task 5',
    before: '1cc552f3a33aef025745b0f9595f460164a93b3db54b3f356a3a2d43d72a6ef0',
    after: '5f85dc3cc36bf9b4f30b1d49773705ba043157e32ed37e3162565400fadf3475'
  },
  {
    start: 'function loadProgFor(', end: '/* ===== GENERIC CELL VALIDATION',
    before: '0a56b4543aacc4412df6d340c63ee777d9b2e2b3f2f527a45d9cf67b03d79b9b',
    after: '71b3bc3af1df24ef5142f16587113d073d634726a4aaeb2672de698aabc42f79'
  },
  {
    start: 'function loadVariant(', end: 'function initialVariantIndex(',
    before: '444c4e91ce9fd06012520664d1424ec7e95d432b07f44d231e2d8b44a3dc0527',
    after: '4013504d2bb6ecb5a5c0e789afccc8d249e3e0bceefb520bfb2bd0f3f6e45f88'
  },
  {
    start: '/* ===== INIT ===== */', end: 'if(document.readyState',
    before: '54ec2a8f9e4b1bc2de9e592ed4e1b69475e99ffc250a77c0bfc2010a8e21840e',
    after: '7e92671e6946eec2185443d5f6791706780d436726c5d8a6dbb231567e10982f'
  }
];

function checkedRenderer(source, {start, end}, digest) {
  const first = source.indexOf(start);
  const last = source.indexOf(end);
  assert.ok(first >= 0 && first === source.lastIndexOf(start), 'unique tyre renderer start');
  assert.ok(last > first && last === source.lastIndexOf(end), 'unique tyre renderer end');
  const fragment = source.slice(first, last);
  assert.equal(crypto.createHash('sha256').update(fragment).digest('hex'), digest, 'reviewed tyre renderer');
  return fragment;
}

// Restore only the reviewed teaching and resume blocks before checking earlier whole-page and
// inline-engine identities. The released v2 edition contains their exact bytes.
function restoreTyreHints(file, html) {
  if (file !== tyrePage) return html;
  const published = fs.readFileSync(frozenPage, 'utf8');
  for (const renderer of renderers) {
    const current = checkedRenderer(html, renderer, renderer.after);
    const historical = checkedRenderer(published, renderer, renderer.before);
    html = html.replace(current, () => historical);
  }
  return html;
}

module.exports = {tyrePage, restoreTyreHints};
