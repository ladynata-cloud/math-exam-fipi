'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const {JSDOM, VirtualConsole} = require('jsdom');
const base = path.resolve(__dirname, '../trainers/oge-basics');
const tick = () => new Promise(resolve => setImmediate(resolve));

async function mount(t, draws = [0,55.5/78,0.75,21.5/89]) {
  const errors = [], virtualConsole = new VirtualConsole();
  virtualConsole.on('jsdomError', error => errors.push(error));
  const html = fs.readFileSync(path.join(base,'multiplication-division/decimal-divisor-shift.html'),'utf8');
  const dom = new JSDOM(html,{url:'https://mathexam.space/trainers/oge-basics/multiplication-division/decimal-divisor-shift.html',runScripts:'outside-only',virtualConsole});
  const {window:w} = dom, d = w.document;
  w.scrollTo = () => {}; w.HTMLElement.prototype.scrollIntoView = () => {};
  const random = draws.slice();
  w.Math.random = () => random.length ? random.shift() : 0.5;
  await new Promise(resolve => w.addEventListener('load',resolve,{once:true}));
  for (const script of d.scripts) if (!script.src && script.textContent.trim()) w.eval(script.textContent);
  for (const file of ['basics-help.js','basics-standalone.js']) w.eval(fs.readFileSync(path.join(base,file),'utf8'));
  await tick();
  t.after(() => { assert.deepEqual(errors,[]); w.close(); });
  const $ = selector => d.querySelector(selector), state = () => w.__trainerDebug.state();
  const answer = async value => { $('#answerArea input').value=value; $('#answerArea button').click(); await tick(); };
  const hint = async () => { $('.bh-toggle').click(); await tick(); const text=$('#hintStack').textContent; $('.bh-close').click(); return text; };
  return {w,d,$,state,answer,hint};
}

test('both original numbers are preserved and conversion results appear only after the corresponding checks',async t => {
  const {$,state,answer,hint} = await mount(t);
  assert.equal($('#taskTitle').textContent,'21,44 : 6,7');
  assert.equal($('#normalizeDividend').textContent,'21,44 × ? = ?');
  assert.equal($('#normalizeDivisor').textContent,'6,7 × ? = ?');
  assert($('#divisionBoard').hidden && $('#partialPanel').hidden && $('#normalizeEquation').hidden);
  assert.match(await hint(),/делителе 6,7/);
  await answer('2'); assert.equal(state().phase,'shiftCount');
  await answer('1'); assert.equal(state().phase,'shiftDividend');
  assert.equal($('#normalizeDividend').textContent,'21,44 × 10 = ?');
  assert.equal($('#normalizeDivisor').textContent,'6,7 × 10 = ?');
  assert.match(await hint(),/21,44.*на 10/);
  await answer('214.4'); assert.equal(state().phase,'shiftDivisor');
  assert.equal($('#normalizeDividend').textContent,'21,44 × 10 = 214,4');
  assert.equal($('#normalizeDivisor').textContent,'6,7 × 10 = ?');
  assert($('#divisionBoard').hidden && $('#partialPanel').hidden);
  assert.match(await hint(),/214,4.*6,7.*10/);
  await answer('6,7'); assert.equal(state().phase,'shiftDivisor'); assert($('#divisionBoard').hidden);
  await answer('67'); assert.equal(state().phase,'digit');
  assert.equal($('#taskTitle').textContent,'21,44 : 6,7');
  assert.equal($('#normalizeEquation').textContent,'21,44 : 6,7 = 214,4 : 67');
  assert.equal($('#dividendDisplay').textContent,'214,4'); assert.equal($('#divisorDisplay').textContent,'67');
  assert(!$('#divisionBoard').hidden && !$('#partialPanel').hidden && !$('#normalizeEquation').hidden);
  $('#multiples').children[3].click(); await tick();
  assert.match(await hint(),/цифру 3 на 67/);
  await answer('201'); assert.match(await hint(),/214.*201/);
  await answer('13'); assert.match(await hint(),/13.*цифру 4.*134/);
  $('#bringBtn').click(); await tick();
  assert.equal($('#quotientDisplay').textContent, '3');
  $('#commaBtn').click(); await tick();
  assert.equal($('#quotientDisplay').textContent, '3,');
  $('#multiples').children[2].click(); await tick();
  assert.equal($('#quotientDisplay').textContent, '3,2');
  await answer('134'); await answer('0');
  assert.equal($('#quotientDisplay').textContent, '3,2');
  assert.equal(state().phase,'done'); assert.equal(state().supported,1); assert.equal(state().independent,0);
  assert.match($('#feedback').textContent,/Ответ: 3,2/);
});

test('full review includes both transformations and keeps the original completion accounting',async t => {
  const {$,state} = await mount(t);
  $('.bh-toggle').click(); await tick(); $('#solution').click(); await tick();
  assert.match($('#hintStack').textContent,/21,44 × 10 = 214,4; 6,7 × 10 = 67/);
  assert.match($('#hintStack').textContent,/21,44 : 6,7 = 214,4 : 67/);
  assert.match($('#hintStack').textContent,/Ответ: 3,2/);
  assert.equal(state().phase,'done'); assert.equal(state().reviewed,1);
  assert.equal(state().independent,0); assert.equal(state().supported,0);
});


test('decimal input requires an exact ordinary number and an empty attempt earns no credit', async t => {
  const {w, state, answer} = await mount(t);
  const matches = (raw, expected) => w.__trainerDebug.finalMatches(raw, {mode:'decimalDivisor', expected});
  for (const [raw, expected] of [['067,00',67],[' 0.000 ',0],['001.020','1,02']])
    assert.equal(matches(raw,expected),true,raw);
  for (const [raw, expected] of [['',0],['  ',0],['1e2',100],['0x10',16],['1 2',12],['.4','0,4'],['1,0000000001',1],['1..2',1.2]])
    assert.equal(matches(raw,expected),false,raw);
  const attempts=state().attempts;
  await answer(' ');
  assert.equal(state().attempts,attempts);
  assert.equal(state().clean,true);
  await answer('0x1');
  assert.equal(state().phase,'shiftCount');
  assert.equal(state().clean,false);
});

test('feedback distinguishes the observed move and lets the pupil retry without giving away the result', async t => {
  const {$,state,answer}=await mount(t);
  async function message(input) {
    await answer(input);
    const text=$('#feedback').textContent;
    assert.doesNotMatch(text,/214[.,]4|3[.,]2|\b67\b/);
    return text;
  }
  assert.match(await message('2'),/после запятой|справа от запятой/);
  await answer('1');
  assert.match(await message('021.440'),/оба|обоих/);
  assert.match(await message('2,144'),/вправо/);
  const far=await message('2144');
  assert.match(far,/далеко|лишн|больше|много/);
  assert.notEqual(await message('21,45'),far);
  assert.equal(state().phase,'shiftDividend');
  await answer('0214.400');
  assert.match(await message('6.700'),/оба|обоих/);
  await answer('067,0');
  assert.equal(state().phase,'digit');
});

test('another generated task gets its own two-place feedback',async t=>{
  const {$,state,answer}=await mount(t,[0.95,0.45,0,0.5]);
  const task=state().task;
  assert.equal(task.shift,2);
  assert.notEqual(task.origDividend,'21,44');
  await answer('2');
  await answer(task.origDividend);
  assert.match($('#feedback').textContent,/оба|обоих/);
  await answer(String(Number(task.origDividend.replace(',','.')) * 10));
  assert.match($('#feedback').textContent,/мало|хват|меньше|ещё|недостаточно/);
  await answer(task.display);
  assert.equal(state().phase,'shiftDivisor');
  await answer(task.d);
  assert.equal(state().phase,'digit');
});
