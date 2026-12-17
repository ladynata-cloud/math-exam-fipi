'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');
const { openLocal } = require('./trainer-quality/screen.cjs');

async function exercise(count) {
  const $ = s => document.querySelector(s);
  const all = s => Array.from(document.querySelectorAll(s));
  const check = (ok,message) => { if (!ok) throw Error(message); };
  const click = s => $(s).click();
  const filter = s => {
    $('#search').value = s;
    $('#search').dispatchEvent(new Event('input'));
  };
  const fits = () => check(document.documentElement.scrollWidth <= innerWidth, 'overflow at '+innerWidth);
  const links = () => all('.task-link').map(a => a.href);
  const full = links();
  check(new Set(full).size === count && full.length === count, 'card count');
  fits();
  for (const a of all('.task-link')) {
    const url = new URL(a.href);
    check(url.host === (count === 52 ? 'ege.fipi.ru' : 'math-ege.sdamgia.ru'), 'host');
    check(url.searchParams.get(count === 52 ? 'qid' : 'id') === a.textContent.slice(2), 'id');
  }
  check($('a[download]').href === location.href.replace('.html','.pdf'), 'PDF link');

  // Only intercept the requested export and new tabs inside the isolated context.
  const opened = [];
  let deny = false, copied = '';
  window.open = url => opened.push(url);
  Object.defineProperty(navigator, 'clipboard', {value:{writeText:async text => {
    if (deny) throw Error('Permission denied');
    copied = text;
  }}});
  const copy = async () => {
    click('#copyVisible');
    await new Promise(resolve => setTimeout(resolve, 0));
  };
  await copy();
  const rows = copied.split('\n');
  check(rows.length === count && rows.every((row,i) => row.endsWith(full[i])), 'full copy');
  if (count === 312) {
    const ids = all('.chip').slice(1).map(el => el.dataset.theme);
    check(ids.length === 11, 'theme count');
    for (const id of ids) {
      click('[data-theme="'+id+'"]');
      check($('.chip.is-active').dataset.theme === id, 'active filter');
      check(all('.topic-card').length === 1 && links().length === +$('.chip.is-active').textContent.split(' · ').at(-1), 'theme size');
      click('#randomTask');
      check(links().includes(opened.at(-1)), 'random task within theme');
      fits();
    }
    click('#reset');
  }
  filter($('.task-link').textContent.slice(2).toLowerCase());
  check(links().length === 1 && links()[0] === full[0], 'search');
  click('#randomTask');
  check(opened.at(-1) === full[0], 'random task within search');
  await copy();
  check(copied.endsWith(full[0]) && !copied.includes('\n'), 'filtered copy');
  deny = true;
  await copy();
  const field = $('#copyFallback textarea');
  check(field.readOnly && field.value === copied && field.selectionEnd === copied.length, 'fallback');
  fits();
  filter('0000000000000000');
  check(!links().length && $('#copyVisible').disabled && $('#randomTask').disabled && !$('#copyFallback'), 'empty state');
  click('#reset');
  check(links().length === count && !$('#copyVisible').disabled && !$('#randomTask').disabled && document.activeElement === $('#search'), 'reset');
  await copy();
  check($('#copyFallback textarea').value.split('\n').length === count, 'full fallback');
  fits();
}

(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH || undefined});
  const lists = [['ege-profile-task1-planimetry-fipi-catalog',52], ['ege-profile-task3-stereometry-catalog',312]];
  try {
    for (const width of [320,360,390,1280]) for (const [name,count] of lists) {
      const {page,issues} = await openLocal(browser,path.resolve(__dirname,'..'),'trainers/'+name+'.html');
      await page.setViewportSize({width,height:780});
      await page.waitForSelector('.task-link',{timeout:4000});
      await page.evaluate(exercise, count);
      assert.deepEqual([...issues], []);
      await page.context().close();
      console.log('OK',width,name,count);
    }
  } finally { await browser.close(); }
})().catch(e => {console.error(e); process.exitCode=1;});
