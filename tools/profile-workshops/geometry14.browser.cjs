'use strict';
// The Chromium fixture serves the production workshop, modules and CSS from the tree.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright');
const root = path.resolve(__dirname,'../..');
const origin = 'https://geometry.test';
const methods = ['dihedral','distance','section','skew'];

function fixture(method) {
  return `<!doctype html><html lang="ru"><meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <link rel="stylesheet" href="/assets/atlas-entrance.css">
    <style>*{box-sizing:border-box}body{margin:0 auto;width:min(100%,1100px)}</style>
    <div id="atlas-entrance"><main id="atlas-part-10-11"><section class="pw"></section></main></div>
    <script type="module">
    import * as data from '/assets/profile-workshops/14-${method}.js';
    import {createWorkshop} from '/assets/profile-workshops/workshop.js';
    const view = createWorkshop(data,14,s=>'#'+(s||''),'/ege-profil/');
    document.querySelector('main .pw').append(view.root);
    const show = () => view.show(location.hash.slice(1)||'try');
    window.addEventListener('hashchange',show);
    show();
    </script></html>`;
}

async function serve(route) {
  const url = new URL(route.request().url());
  if (url.origin !== origin) return route.abort();
  const method = url.pathname.slice(1);
  if (methods.includes(method)) return route.fulfill({contentType:'text/html',body:fixture(method)});
  if (!/^\/assets\/(atlas-entrance\.css|profile-workshops\/[a-z0-9-]+\.js)$/.test(url.pathname)) return route.abort();
  return route.fulfill({path:path.join(root,url.pathname)});
}

async function inspect(page) {
  const state = await page.locator('.pw-pad').evaluate(pad => {
    const svg = pad.querySelector('svg');
    const {width,height} = svg.viewBox.baseVal;
    const names = [...svg.querySelectorAll('text')];
    const defects = [];
    for (const [i,t] of names.entries()) {
      const b = t.getBBox();
      if (b.x<0 || b.y<0 || b.x+b.width>width || b.y+b.height>height) defects.push('clipped '+t.textContent);
      for (const other of names.slice(i+1)) {
        const c = other.getBBox();
        if (Math.min(b.x+b.width,c.x+c.width)-Math.max(b.x,c.x)>1 &&
            Math.min(b.y+b.height,c.y+c.height)-Math.max(b.y,c.y)>1) {
          defects.push(t.textContent+' overlaps '+other.textContent);
        }
      }
    }
    if (document.documentElement.scrollWidth > innerWidth || pad.scrollWidth>pad.clientWidth+1) defects.push('overflow');
    if (!svg.getBoundingClientRect().height || svg.getAttribute('role')!=='img' || !svg.getAttribute('aria-label')) {
      defects.push('inaccessible drawing');
    }
    const range = pad.querySelector('[type=range]');
    return {defects,caption:svg.getAttribute('aria-label'),drawing:svg.innerHTML,
      marks:[...svg.querySelectorAll('[data-right-angle]')].map(p => p.dataset.rightAngle),
      value:range?.valueAsNumber,aria:range?.getAttribute('aria-valuetext'),live:pad.querySelector('output')?.innerText};
  });
  assert.deepEqual(state.defects,[],state.caption+' '+state.defects.join(', '));
  if (state.value !== undefined) assert.ok(state.aria && state.live.startsWith(state.aria));
  return state;
}

async function waitForDrawing(page,drawing,same = true) {
  await page.waitForFunction(({drawing,same}) =>
    (document.querySelector('.pw-pad svg').innerHTML === drawing) === same,{drawing,same});
}

async function shiftPyramid(page) {
  const slider = page.locator('[data-shift]'), flat = page.locator('[data-cross]');
  const initial = await inspect(page);
  assert.equal(initial.value,3);
  const views = new Set();
  for (const [i,x] of [-3,0,3,6].entries()) {
    await slider.press(i ? 'ArrowRight' : 'Home');
    const s = await inspect(page);
    assert.equal(s.value,x);
    assert.match(s.live,x<0 ? /за B/ : x===0 ? /совпадает/ : /между/);
    assert.ok(s.marks.includes('AHC') && s.marks.includes(x>0 ? 'SHB' : 'SHC'));
    views.add(s.drawing);
  }
  assert.equal(views.size,4);
  await flat.press('Enter');
  const right = await inspect(page);
  await slider.press('Home');
  const left = await inspect(page);
  assert.notEqual(left.live,right.live);
  assert.equal(left.drawing,right.drawing);
  assert.deepEqual(left.marks,['SAH']);
  await slider.press('ArrowRight');
  await slider.press('ArrowRight');
  await flat.press('Enter');
  assert.equal((await inspect(page)).drawing,initial.drawing);
}

async function minimize(page,thorough) {
  const slider = page.locator('[data-distance-slider]'), flat = page.locator('[data-view-mode]');
  const initial = await inspect(page);
  assert.equal(initial.value,5);
  for (const front of [false,true]) {
    if (front) await flat.press('Enter');
    for (const i of thorough ? Array.from({length:31},(_,i) => i+10) : [10,18,40]) {
      const ak = i/5;
      await slider.evaluate((el,v) => { el.value = v; el.dispatchEvent(new Event('input',{bubbles:true})); },ak);
      const s = await inspect(page);
      assert.equal(s.value,ak);
      const dk = Number(/DK [=≈] ([0-9]+(?:,[0-9]+)?)/.exec(s.live)[1].replace(',','.'));
      assert.ok(Math.abs(dk-Math.sqrt(36+ak*ak-7.2*ak))<.00051,s.live);
      assert.equal(dk===4.8,ak===3.6);
      assert.equal(s.marks.includes('DKD₁'),ak===3.6);
      assert.equal(s.caption.includes('Грань'),front);
    }
    await slider.press('Home');
    for (let i=0;i<8;i++) await slider.press('ArrowRight');
    assert.match((await inspect(page)).live,/DK = 4,8.+прямой угол/);
  }
  await flat.press('Enter');
  await page.locator('[data-middle]').press('Enter');
  assert.equal((await inspect(page)).drawing,initial.drawing);
}

async function slice(page) {
  const slider = page.locator('[data-section-ratio]'), flat = page.locator('[data-plate]');
  const start = await inspect(page);
  assert.equal(start.value,.4);
  for (const front of [false,true]) {
    if (front) await flat.press('Enter');
    let best = 0, at, previous;
    for (let i=4;i<=16;i++) {
      await slider.press(i===4 ? 'Home' : 'ArrowRight');
      const s = await inspect(page), t = i/20;
      assert.equal(s.value,t);
      assert.notEqual(s.drawing,previous);
      previous = s.drawing;
      assert.ok(s.marks.includes(front ? 'MNP' : 'NMQ'));
      const area = Number(/Площадь ([0-9]+(?:,[0-9]+)?)/.exec(s.live)[1].replace(',','.'));
      assert.ok(Math.abs(area-216*t*(1-t))<1e-8);
      if (area>best) { best=area; at=t; }
    }
    assert.equal(best,54);
    assert.equal(at,.5);
  }
  await flat.press('Enter');
  for (const t of [.5,.6,.4]) {
    const preset = page.locator('[data-ratio="'+t+'"]');
    await preset.press('Enter');
    assert.equal((await inspect(page)).value,t);
    assert.equal(await preset.getAttribute('aria-pressed'),'true');
  }
  assert.equal((await inspect(page)).drawing,start.drawing);
}

async function translate(page) {
  const slider = page.locator('[data-skew-height]'), flat = page.locator('[data-translate]');
  const start = await inspect(page);
  assert.equal(start.value,4);
  for (const front of [false,true]) {
    if (front) await flat.press('Enter');
    let previous;
    for (let h=2;h<=11;h++) {
      await slider.press(h===2 ? 'Home' : 'ArrowRight');
      const s = await inspect(page);
      assert.equal(s.value,h);
      assert.notEqual(s.drawing,previous);
      previous = s.drawing;
      assert.equal(s.marks.includes('BPE'),front && h===9);
      const display = [...s.live.matchAll(/([0-9]+(?:,[0-9]+)?)°/g)].map(m=>Number(m[1].replace(',','.')));
      const theta = Math.acos((36-4*h)/(Math.hypot(6,4)*Math.hypot(6,h)))*180/Math.PI;
      assert.equal(display.length,front ? 2 : 1);
      if (front) assert.ok(Math.abs(display[0]-theta)<.051);
      assert.ok(Math.abs(display.at(-1)-Math.min(theta,180-theta))<.051);
    }
  }
  await flat.press('Enter');
  await page.locator('[data-skew-reset]').press('Enter');
  assert.equal((await inspect(page)).drawing,start.drawing);
}

async function open(page,stage) {
  if (await page.locator('.pw-plan[aria-expanded=false]').isVisible()) await page.locator('.pw-plan').press('Enter');
  await page.locator('.pw-stages a[href="#'+stage+'"]').press('Enter');
  await page.locator('[data-stage="'+stage+'"]').waitFor();
}

async function answer(page,task,right) {
  const index = right ? task.correct : (task.correct+1)%3;
  await page.locator('.pw-choices button').nth(index).press('Enter');
  assert.ok((await page.locator('.pw-feedback').innerText()).includes(task.feedback[index]));
  assert.equal(await page.locator('.pw-right').count(),Number(right));
}

async function guide(page,task) {
  await open(page,'steps');
  const start = await inspect(page);
  const nav = page.locator('.pw-steps button');
  await nav.last().press('Enter');
  await answer(page,task.steps.at(-1),true);
  assert.equal((await inspect(page)).drawing,start.drawing);
  await nav.first().press('Enter');
  await answer(page,task.steps[0],false);
  await page.locator('.pw-tip summary').press('Enter');
  assert.equal(await page.locator('.pw-tip p').innerText(),task.steps[0].hint);
  for (const [i,q] of task.steps.entries()) {
    if (i) await page.locator('.pw-forward').press('Enter');
    await answer(page,q,true);
    await inspect(page);
  }
  assert.equal(await page.locator('.pw-done').count(),task.steps.length);
  const solved = await inspect(page);
  assert.notEqual(start.drawing,solved.drawing);
  await nav.first().press('Enter');
  await answer(page,task.steps[0],false);
  assert.equal((await inspect(page)).drawing,start.drawing);
  await page.locator('.pw-critique > summary').press('Enter');
  await page.locator('.pw-critique details summary').press('Enter');
  assert.equal(await page.locator('.pw-critique details p').innerText(),task.critique[2]);
  await page.locator('.pw-model summary').press('Enter');
  await waitForDrawing(page,solved.drawing);
  assert.equal((await inspect(page)).drawing,solved.drawing);
}

async function written(page,stage,task) {
  await open(page,stage);
  const start = await inspect(page);
  const input = page.locator('input[type=text]');
  const [wrong,message] = Object.entries(task.mistakes)[0];
  await input.fill(wrong);
  await input.press('Enter');
  assert.equal(await page.locator('.pw-feedback').innerText(),message);
  await page.locator('.pw-hints summary').first().press('Enter');
  assert.equal((await inspect(page)).drawing,start.drawing);
  await input.fill(task.answer);
  await input.press('Enter');
  await page.locator('.pw-right').waitFor();
  assert.equal((await inspect(page)).drawing,start.drawing);
  await page.locator('.pw-model summary').press('Enter');
  await waitForDrawing(page,start.drawing,false);
  assert.notEqual((await inspect(page)).drawing,start.drawing);
  await page.locator('.pw-retry').press('Enter');
  await waitForDrawing(page,start.drawing);
  assert.equal(await input.inputValue(),'');
  assert.equal((await inspect(page)).drawing,start.drawing);
}

async function run(browser,width) {
  const page = await browser.newPage({viewport:{width,height:800},reducedMotion:'reduce',serviceWorkers:'block'});
  const errors = [];
  page.on('pageerror',err => errors.push(err.message));
  page.setDefaultTimeout(5000);
  await page.route('**/*',serve);
  try {
    for (const method of methods) {
      const {lesson} = require('../../assets/profile-workshops/14-'+method+'.js');
      await page.goto(origin+'/'+method);
      if (method === 'dihedral') await shiftPyramid(page);
      else if (method === 'distance') await minimize(page,width === 260);
      else if (method === 'section') await slice(page);
      else await translate(page);
      await answer(page,lesson.experiment,false);
      await answer(page,lesson.experiment,true);
      await guide(page,lesson.guided);
      await written(page,'solve',lesson.independent);
      await written(page,'again',lesson.transfer);
    }
    assert.deepEqual(errors,[]);
    console.log('PASS №14',width);
  } finally {await page.close();}
}

(async () => {
  const executablePath = process.env.CHROMIUM_PATH || (fs.existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined);
  const browser = await chromium.launch({executablePath});
  try {for (const width of [260,320,360,768,1280]) await run(browser,width);}
  finally {await browser.close();}
})().catch(err => {console.error(err); process.exitCode = 1;});
