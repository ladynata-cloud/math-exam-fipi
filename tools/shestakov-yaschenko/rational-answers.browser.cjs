'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');

module.exports = async function checkRationalAnswers(browser, root) {
 const page = await browser.newPage({viewport: {width: 390, height: 844}});
 const course = 'https://course.test/stereo-course/shestakov-yaschenko-10-11/';
 await page.route('https://course.test/**', async route => {
  const name = new URL(route.request().url()).pathname;
  const file = path.join(root, name.endsWith('/') ? name + 'index.html' : name);
  try {
   const type = {'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json'}[path.extname(file)];
   await route.fulfill({body: await fs.readFile(file), contentType: type || 'application/octet-stream'});
  } catch {
   await route.fulfill({status:404});
  }
 });
 const field = page.locator('#final-answer');
 const status = page.locator('[data-final-feedback]');
 const errors = [];
 page.on('pageerror', error => errors.push(error.message));
 async function open(id) {
  await page.goto('about:blank');
  await page.goto(course + '#' + id);
  await field.waitFor();
 }
 async function check(value, correct) {
  await field.fill(value);
  await page.getByRole('button',{name:'Проверить ответ',exact:true}).click();
  const feedback = await status.textContent();
  assert.equal(/ответ (совпал|уже проверен)/iu.test(feedback), correct, value + ': ' + feedback);
 }
 try {
  await page.goto(course);
  await page.locator('#catalog-search').fill('Опора посередине горки');
  await page.locator('[data-lesson="sy-1-3-a3-a"]').click();
  await field.fill('3/2');
  await page.reload();
  assert.equal(await field.inputValue(), '3/2', 'unsubmitted draft is restored');
  assert.doesNotMatch(await status.textContent(), /решено/iu);
  await check('3/2',true);
  assert.match(await status.textContent(), /Решено самостоятельно/);
  await page.reload();
  assert.equal(await field.inputValue(), '3/2');
  assert.match(await status.textContent(), /Ранее решено самостоятельно/);
  for (const value of ['6 / 4','1,500','1.50','−3/-2']) await check(value,true);
  for (const value of ['2/3','1,5000000000000001','3/0','0/0','1//2','','NaN','Infinity','1e0','1 5','1;5']) {
   await check(value,false);
  }
  await page.reload();
  assert.doesNotMatch(await status.textContent(), /решено/iu);
  await open('sy-1-3-a3-b');
  await check('37/20',true);
  await page.locator('[data-main-help] > summary').click();
  await page.getByRole('button',{name:'Разобрать по шагам',exact:true}).click();
  while (!await page.getByLabel('Высота опоры',{exact:true}).count()) {
   await page.getByRole('button',{name:'Следующий шаг',exact:true}).click();
  }
  const step = page.getByLabel('Высота опоры',{exact:true});
  await step.fill('37/20');
  const stepForm = step.locator('..');
  await stepForm.getByRole('button',{name:'Проверить этот шаг'}).click();
  assert.match(await stepForm.textContent(),/Ответ на этот шаг совпал/);

  await open('sy-2-1-b1-a');
  await check('36/5',false);
  await check('7,20',true);
  await open('sy-1-4-b10-b');
  await check('-0.5',false);
  await check('−2/4',true);
  await open('sy-4-3-b4-b');
  await check('2/28',false);
  await check('1:14',true);
  await open('sy-6-3-c2-b');
  await check('-6/1;2;-2',false);
  await check('-6;2;-2',true);
  await open('sy-2-4-a7-b');
  await check('1.5',false);
  await check('2a/5+b',true);
  await open('sy-1-1-a10-a');
  assert.equal(await field.evaluate(node => node.tagName), 'TEXTAREA');
  await field.fill('3/2');
  await page.getByRole('button',{name:'Сохранить рассуждение'}).click();
  assert.match(await status.textContent(),/нужно обсудить с учителем/);
  assert.deepEqual(errors,[]);
 } finally {
  await page.close();
 }
};
