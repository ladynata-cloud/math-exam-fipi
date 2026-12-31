// node tests/likbez-practice-sessions.browser.cjs — use local files only.
'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const {chromium} = require('playwright');
const root = path.resolve(__dirname, '..');
const origin = 'https://mathexam.space';
const signs = 'otricatelnye-chisla', table = 'tablica-umnozheniya', fractions = 'obyknovennye-drobi';

// Solve from the visible expressions and canonical sign pairs, independently of trainer state.
function solve({topic, count, blind, help, pairs}) {
  const $ = s => document.querySelector(s);
  const check = (value, context) => {
    if (!value) throw Error(context + ' · ' + $('#session').innerText);
  };
  const fits = () => {
    check(document.documentElement.scrollWidth <= innerWidth + 1, 'horizontal scroll');
    if (innerWidth === 390) check($('#practice').getBoundingClientRect().bottom <= innerHeight, 'below fold');
    check(!/undefined|NaN/.test($('#practice').innerText), 'invalid values');
  };
  const click = selector => {
    const button = $(selector);
    check(button?.offsetWidth && !button.disabled, 'missing control ' + selector);
    button.click();
  };
  const enter = n => {
    for (const digit of String(n)) click('[data-key="' + digit + '"]');
    click('[data-key="ok"]');
  };
  const inspect = () => {
    check($('#feedback').innerText.length >= 18, 'missing hint');
    fits();
  };
  function answer(n, wrong = 999) {
    if (help) {
      click('#hint');
      inspect();
      enter(wrong);
      check($('#feedback.correction strong'), 'wrong answer accepted');
      inspect();
    }
    enter(n);
    check(!$('#feedback').textContent, 'right answer rejected ' + n);
    fits();
  }
  function choice(i) {
    if (help) {
      click('#hint');
      inspect();
      click('[data-option="' + (i === 0 ? 1 : 0) + '"]');
      check($('#feedback.correction strong'), 'wrong choice');
      inspect();
    }
    click('[data-option="' + i + '"]');
    check(!$('#feedback').textContent, 'right choice rejected');
    fits();
  }
  function signTask([result, rule]) {
    choice(result === 0 ? 2 : result > 0 ? 0 : 1);
    if (!result) return;
    if (rule !== undefined) {
      check($('.rule'), 'missing rule');
      choice(rule);
    }
    answer(Math.abs(result));
  }
  function tableTask() {
    for (let i = 0; i < (blind ? 1 : 3); i++) {
      const expr = $('.formula').innerText;
      const [a,b] = expr.match(/\d+/g).map(Number);
      const v = expr.includes(':') ? a/b : expr.includes('? =') ? b/a : a*b;
      if (!blind && i === 0 && help) {
        click('#hint');
        check($('.rectangle'), 'missing split rectangle');
      }
      answer(v,v+1);
    }
  }
  function fractionTask() {
    const read = f => [...f.children].map(block => +block.innerText);
    const [[a,b],[c,d]] = [...document.querySelectorAll('.formula .frac')].map(read);
    const op = $('.formula').innerText.match(/[−+·]/)[0];
    let n,den;
    const divisor = (a,b) => {
      let i = Math.min(a,b);
      while (a%i || b%i) i--;
      return i;
    };
    if (op === '·') {
      const g = divisor(a,d), h = divisor(c,b);
      check(g>1 && h>1, 'no cancellation');
      answer(g,1); answer(h,1);
      n = a*c/g/h; den = b*d/g/h;
      answer(n); answer(den);
    } else {
      const g = divisor(b,d);
      let l = Math.max(b,d);
      while (l%b || l%d) l++;
      check(g > 1, 'no common factor');
      answer(g,1); answer(l,b*d);
      const u = a*l/b, v = c*l/d;
      answer(u,a); answer(v,c);
      n = op === '+' ? u+v : u-v;
      check(n>0, 'non-positive result');
      answer(n);
      const k = divisor(n,l);
      if (k>1) answer(k);
      n /= k; den = l/k;
    }
    const display = read([...document.querySelectorAll('.solved .frac')].at(-1));
    check(display[0] === n && display[1] === den && divisor(n,den) === 1, 'final fraction');
  }
  for (let i = 0; i < count; i++) {
    fits();
    if (topic === 'signs') {
      for (const card of pairs[i]) {
        check($('#next').hidden, 'skipped unfinished pair');
        signTask(card);
      }
    } else if (topic === 'table') tableTask();
    else fractionTask();
    check($('.solved'), 'missing worked example');
    click('#next');
  }
  check(!$('#summary').hidden, 'missing summary');
  return $('#score').textContent;
}

(async () => {
  const browser = await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE});
  const errors = [];
  try {
    const p = await browser.newPage({viewport:{width:390,height:700}});
    p.on('pageerror', e => errors.push(e.message));
    await p.route('**/*', r => {
      const u = new URL(r.request().url());
      const target = path.resolve(root, '.' + u.pathname);
      if (u.origin !== origin || !target.startsWith(root + path.sep)) return r.abort();
      return r.fulfill({path:target}).catch(() => r.abort());
    });
    const open = (name,args) => p.goto(origin + '/trainers/' + name + '-trainer.html?' + args);
    const record = () => p.evaluate(() => JSON.parse(localStorage.mathexam_likbez_v1).skills);
    const pairs = [
      [[-13,0],[40]], [[7,1],[-60]], [[4,1],[-16,0]], [[-8,1],[8,1]],
      [[16],[-16]], [[-8],[8]], [[0],[-18,0]], [[-30],[-10,0]]
    ];
    await open(signs,'trap=mix&mode=pairs&seed=42&count=8&from=oge-8');
    assert.match(await p.evaluate(solve,{topic:'signs',count:8,pairs,help:true}), /^0 из 16 /);
    assert.match(await p.locator('#return').getAttribute('href'), /oge-task8/);
    const beforeRetry = await record();
    assert.equal(beforeRetry.neg_shift.total,8);
    assert.equal(beforeRetry.neg_powers.total,4);
    assert.equal(beforeRetry.neg_brackets.total,4);
    assert.equal(beforeRetry.neg_powers.errors.length,2);
    await p.locator('#retry').click();
    await p.evaluate(solve,{topic:'signs',count:16,pairs:pairs.flat().map(item=>[item]),help:true});
    assert.deepEqual(await record(),beforeRetry);

    await open(signs,'trap=powers&mode=pairs&seed=42&count=3');
    await p.evaluate(solve,{topic:'signs', count:3,pairs:[pairs[4],pairs[5],[[-12],[36]]]});
    assert.equal((await record()).neg_powers.status,'mastered');
    await open(signs,'trap=minus-minus&seed=42&count=3');
    // The first four correct responses fold the rule step away.
    await p.evaluate(solve,{topic:'signs',count:3,pairs:[pairs[0],pairs[6],[[-30],[-10]]]});
    await open(signs,'trap=powers&mode=blind&seed=77&count=6&scaffold=off');
    assert.equal(await p.locator('.formula').count(),1);
    assert(await p.locator('sup').count());
    const first = await p.locator('.formula').innerHTML();
    await p.reload();
    assert.equal(await p.locator('.formula').innerHTML(),first);

    await open(table,'trap=heavy-nodes&count=15&seed=42&from=oge-6');
    await p.locator('#timer').click();
    assert.equal(await p.locator('#timer').getAttribute('aria-pressed'),'true');
    await p.locator('#board').click();
    await p.locator('#showKeys').click();
    assert(await p.locator('#keypad').isVisible());
    await p.locator('#board').click();
    await p.locator('#share').click();
    assert(await p.locator('dialog svg').isVisible());
    const qr = new URL(await p.locator('dialog input').inputValue());
    assert.equal(qr.searchParams.get('seed'),'42');
    assert.equal(qr.searchParams.get('timer'),'1');
    assert(!qr.searchParams.has('from'));
    await p.keyboard.press('Escape');
    await p.evaluate(solve,{topic:'table',count:15,help:true});
    assert.equal((await record()).mult_table.correct,0);
    await open(table,'count=16&seed=1&mode=blind');
    await p.evaluate(solve,{topic:'table',count:16,blind:true});
    assert.equal((await record()).mult_table.correct,16);

    for (const trap of ['lcm-denom','cancel']) {
      for (const width of [390,320]) {
        await p.setViewportSize({width,height:700});
        await open(fractions,'trap='+trap+'&count=16&seed='+width);
        await p.evaluate(solve,{topic:'fractions',count:16,help:width===390});
      }
    }
    const skills = await record();
    for (const key of ['frac_lcm','frac_cancel']) assert.equal(skills[key].correct,16);

    // Keyboard input, blocked storage, a safe fallback for unknown source and mode.
    await p.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw Error('blocked');}}));
    await open(signs,'trap=same-sign&mode=unknown&count=1&seed=42&from=//example.org');
    assert.equal(await p.locator('#back').getAttribute('href'),'/likbez/');
    await p.keyboard.press('-');
    await p.locator('.rule').first().click();
    await p.keyboard.type('19');
    await p.keyboard.press('Backspace');
    await p.keyboard.type('3');
    await p.keyboard.press('Enter');
    await p.keyboard.type('+40');
    await p.keyboard.press('Enter');
    await p.keyboard.press('Enter');
    assert.match(await p.locator('#result').innerText(),/не разрешил/);
    assert.deepEqual(errors,[]);
    console.log('LIKBEZ_PRACTICE_SESSIONS_OK');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
