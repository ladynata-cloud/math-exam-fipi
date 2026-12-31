'use strict';
// Local fixture with the production workshop, styles and course links. No HTTP server.
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../..');
const origin = 'https://mathexam.space';
const methods = {
  circle: [/равнобедренная трапеция/i, /высота AH опущена на продолжение/i],
  secant: [/касательная PT и секущая/i, /Докажи, что △PBC ∼ △PDA/],
  median: [/найти длину медианы AM/i, /площадь равна 84/i],
  tangents: [/сколько общих касательных у двух/i, /прямая через A параллельна OP/i]
};

function fixture(method) {
  return `<!doctype html><html lang="ru"><meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <link rel="stylesheet" href="/assets/atlas-entrance.css">
    <style>*{box-sizing:border-box}body{margin:0}main{max-width:1100px;margin:auto}</style>
    <div id="atlas-entrance"><main id="atlas-part-10-11"><section class="pw"></section></main></div>
    <script type="module">
      import {createWorkshop} from '/assets/profile-workshops/workshop.js';
      import * as data from '/assets/profile-workshops/17-${method}.js';
      const view = createWorkshop(data, 17, s => '#'+s, '/ege-profil/part-two/#fipi/2027/17');
      document.querySelector('main .pw').append(view.root);
      const show = () => view.show(location.hash.slice(1) || 'try');
      window.addEventListener('hashchange', show);
      show();
    </script></html>`;
}

async function serve(route) {
  const url = new URL(route.request().url());
  if (url.origin !== origin) return route.abort();
  const method = url.pathname.slice(1);
  if (Object.hasOwn(methods, method)) return route.fulfill({contentType:'text/html', body:fixture(method)});
  const file = path.resolve(root, '.' + url.pathname + (url.pathname.endsWith('/') ? 'index.html' : ''));
  if (!file.startsWith(root+path.sep) || !fs.statSync(file,{throwIfNoEntry:false})?.isFile()) return route.abort();
  return route.fulfill({path:file});
}

async function inspect(page) {
  const state = await page.locator('.pw-pad svg').evaluate(svg => {
    const {width,height} = svg.viewBox.baseVal;
    const defects = [];
    if (!svg.getAttribute('aria-label') || svg.getAttribute('role') !== 'img') defects.push('Accessible name');
    if (document.documentElement.scrollWidth > innerWidth+1) defects.push('Page overflow');
    const boxes = [];
    for (const label of svg.querySelectorAll('text')) {
      const t = label.getBBox();
      if (t.x < 0 || t.y < 0 || t.x+t.width > width || t.y+t.height > height) defects.push([label.textContent, t.x, t.y, t.width, t.height, width, height]);
      for (const b of boxes) {
        if (b.x < t.x+t.width && t.x < b.x+b.width && b.y < t.y+t.height && t.y < b.y+b.height)
          defects.push('Overlapping labels at ' + label.textContent);
      }
      boxes.push(t);
    }
    const points = Object.fromEntries([...svg.querySelectorAll('[data-point]')].map(e =>
      [e.dataset.point,[e.cx.baseVal.value,e.cy.baseVal.value]]));
    const ring = svg.querySelector('[data-ring]');
    const angles = [...svg.querySelectorAll('[data-right-angle]')].map(e => e.dataset.rightAngle);
    return {points, defects, angles, ring:ring && [ring.cx.baseVal.value,ring.cy.baseVal.value,ring.r.baseVal.value]};
  });
  assert.deepEqual(state.defects, []);
  return state;
}

const near = (a,b) => assert.ok(Math.abs(a-b) < .001, a+' ≠ '+b);
const dist = (a,b) => Math.hypot(a[0]-b[0], a[1]-b[1]);
async function checkMedian(page,tap) {
  const slider = page.getByRole('slider');
  const toggle = page.locator('[data-reflect]');
  const output = page.locator('.pw-pad output');
  const initial = await output.innerText();
  assert.equal((await inspect(page)).points.D,undefined);
  if (tap) await toggle.tap(); else await toggle.press('Enter');
  assert.equal(await toggle.getAttribute('aria-pressed'),'true');
  await slider.press('Home');
  for (let n=9;n<=13;n++) {
    assert.equal(await slider.inputValue(),String(n));
    const text = 'BM = '+n+', MC = '+(22-n)+'.';
    assert.equal(await slider.getAttribute('aria-valuetext'),text);
    assert.ok((await output.innerText()).startsWith(text));
    const {points:{A,B,C,M,D},angles} = await inspect(page);
    assert.deepEqual(angles,[]);
    const k = dist(B,C)/22;
    near(dist(A,B)/k,10); near(dist(B,M)/k,n); near(dist(M,C)/k,22-n);
    near(dist(A,M),dist(M,D)); near(dist(A,D),2*dist(A,M));
    assert.equal(Math.abs(dist(A,B)-dist(D,C)) < .001, n===11);
    assert.equal(Math.abs(dist(A,C)-dist(D,B)) < .001, n===11);
    assert.equal((await output.innerText()).includes('DC = 10'), n===11);
    if(n<13) await slider.press('ArrowRight');
  }
  await page.locator('[data-middle]').press('Space');
  assert.equal(await slider.inputValue(),'11');
  await page.locator('[data-reset]').press('Enter');
  assert.equal(await slider.inputValue(),'9');
  assert.equal(await output.innerText(),initial);
  assert.equal(await toggle.getAttribute('aria-pressed'),'false');
  assert.equal((await inspect(page)).points.D,undefined);
}

async function checkTangents(page,tap) {
  const slider = page.getByRole('slider');
  const offset = page.locator('[data-offset]');
  const output = page.locator('.pw-pad output');
  const initial = await output.innerText();
  assert.deepEqual((await inspect(page)).angles,['OAB','ABP']);
  await offset.press('Enter');
  assert.equal(await offset.getAttribute('aria-pressed'),'true');
  for (const sign of [1,-1]) {
    const side = page.locator(sign===1 ? '[data-side="outer"]' : '[data-side="inner"]');
    if (tap) await side.tap(); else await side.press('Space');
    assert.equal(await side.getAttribute('aria-pressed'),'true');
    assert.equal(await page.locator('[data-side][aria-pressed="true"]').count(),1);
    await slider.press('Home');
    for (let r=3;r<=5;r+=.5) {
      assert.equal(await slider.inputValue(),String(r));
      assert.equal(await slider.getAttribute('aria-valuetext'),'Радиус '+r.toLocaleString('ru-RU'));
      const {points:{A,B,O,P,H},angles} = await inspect(page);
      assert.deepEqual(angles,['OAB','ABP','OHP','BPH']);
      const k = dist(O,P)/17, oh = 7-sign*r;
      near(dist(O,A)/k,7); near(dist(P,B)/k,r); near(dist(O,H)/k,oh);
      near(dist(H,A)/k,r); near(dist(P,H),dist(A,B));
      near(dist(A,B)/k,Math.sqrt(17**2-oh**2));
      assert.ok((await output.innerText()).includes('OH = '+oh.toLocaleString('ru-RU')+'.'));
      if(r<5) await slider.press('ArrowRight');
    }
  }
  await page.locator('[data-reset]').press('Enter');
  assert.equal(await output.innerText(),initial);
  assert.equal(await offset.getAttribute('aria-pressed'),'false');
  assert.equal(await slider.inputValue(),'4');
  assert.equal(await page.locator('[data-side="outer"]').getAttribute('aria-pressed'),'true');
  assert.equal((await inspect(page)).points.H,undefined);
}

async function experiment(page, method, tap) {
  if (method === 'median') return checkMedian(page,tap);
  if (method === 'tangents') return checkTangents(page,tap);
  const slider = page.getByRole('slider');
  const status = page.locator('.pw-pad output');
  const toggle = page.locator(method === 'circle' ? '[data-show-ring]' : '[data-compare]');
  const initial = await status.innerText();
  await toggle.press('Enter');
  assert.equal(await toggle.getAttribute('aria-pressed'),'true');
  await slider.press('Home');
  const stop = Number(await slider.getAttribute('max'));
  let previous;
  for (let i=Number(await slider.getAttribute('min')); i<=stop; i++) {
    assert.equal(await slider.inputValue(), String(i));
    assert.ok(await slider.getAttribute('aria-valuetext'));
    const {points,angles,ring} = await inspect(page);
    const {A,B,C,D,E,P,T} = points;
    const [x,y,r] = ring;
    assert.notDeepEqual(A,previous);
    previous = A;
    if (method === 'circle') {
      assert.deepEqual(angles,['BDC','BEC']);
      for (const pt of [B,C,D,E]) near(dist(pt,[x,y]),r);
      near(2*r,dist(B,C));
      const shift = page.locator('[data-shift]');
      if (tap) await shift.tap(); else await shift.press('Space');
      const moved = await inspect(page);
      assert.deepEqual(moved.angles,['BDC']);
      assert.ok(dist(moved.points.E,[x,y]) > r);
      assert.match(await status.innerText(),/E снаружи/);
      await shift.press('Space');
    } else {
      for (const pt of [A,B,T]) near(dist(pt,[x,y]),r);
      const scale = dist(P,T)/15;
      near(dist(P,A)*dist(P,B)/scale**2,225);
      near(dist(P,A)+dist(A,B),dist(P,B));
      near((P[0]-T[0])*(x-T[0]) + (P[1]-T[1])*(y-T[1]),0);
      assert.match(await status.innerText(), /PA · PB = 225/);
    }
    if (i < stop) await slider.press('ArrowRight');
  }
  await page.locator('[data-reset]').press('Enter');
  assert.equal(await status.innerText(), initial);
  assert.equal(await toggle.getAttribute('aria-pressed'),'false');
}

async function walkthrough(page, method) {
  const {lesson} = require('../../assets/profile-workshops/17-'+method+'.js');
  const $ = sel => page.locator(sel);
  const stage = async name => {
    if (await page.locator('.pw-plan[aria-expanded=false]').isVisible()) await page.locator('.pw-plan').press('Enter');
    await $('.pw-stages a[href="#'+name+'"]').press('Enter');
    await $('[data-stage="'+name+'"]').waitFor();
    await inspect(page);
  };
  const reveal = {
    circle:'svg [data-ring]', secant:'svg [data-right-angle="AHO"]',
    median:'svg [data-line="BDC"]', tangents:'svg [data-right-angle="OHP"]'
  }[method];
  const step = i => $('.pw-steps button').nth(i).press('Enter');
  const choose = i => $('.pw-choices button').nth(i).press('Enter');
  await choose(lesson.experiment.correct);
  await stage('steps');
  assert.equal(await $(reveal).count(),0);
  await step(1);
  await choose(lesson.guided.steps[1].correct);
  assert.equal(await $(reveal).count(),0);
  await step(0);
  await choose(lesson.guided.steps[0].correct);
  assert.equal(await $(reveal).count(),1);
  await choose((lesson.guided.steps[0].correct+1)%3);
  assert.equal(await $(reveal).count(),0);
  for (const [i,q] of lesson.guided.steps.entries()) {
    await step(i);
    for (const j of q.options.keys()) {
      if (j === q.correct) continue;
      await choose(j);
      assert.ok((await $('.pw-feedback').innerText()).includes(q.feedback[j]));
    }
    await $('.pw-tip summary').press('Enter');
    assert.equal(await $('.pw-tip p').innerText(),q.hint);
    await choose(q.correct);
    assert.equal(await $('.pw-right').count(),1);
    assert.ok((await $('.pw-right').innerText()).includes(q.feedback[q.correct]));
    await inspect(page);
  }
  assert.equal(await $('.pw-done').count(),lesson.guided.steps.length);
  for (const selector of ['.pw-recall summary','.pw-critique > summary','.pw-critique details summary']) {
    await $(selector).press('Enter');
  }
  assert.equal(await $('.pw-critique details p').innerText(), lesson.guided.critique[2]);
  for (const [name,task] of [['solve',lesson.independent],['again',lesson.transfer]]) {
    await stage(name);
    const svg = $('.pw-pad svg');
    const plain = await svg.innerHTML();
    const [wrong,tip] = Object.entries(task.mistakes)[0];
    const input = $('form input');
    await input.fill(wrong); await input.press('Enter');
    assert.equal(await $('.pw-feedback').innerText(),tip);
    for (const el of await $('.pw-hints summary').all()) await el.press('Enter');
    assert.equal(await svg.innerHTML(), plain);
    await input.fill(task.answer); await input.press('Enter');
    assert.equal(await $('.pw-right').count(),1);
    await $('.pw-model summary').press('Enter');
    await page.waitForFunction(html => document.querySelector('.pw-pad svg').innerHTML !== html,plain);
    await inspect(page);
    await $('.pw-model summary').press('Enter');
    await page.waitForFunction(html => document.querySelector('.pw-pad svg').innerHTML === html,plain);
  }
}

async function main() {
  const executablePath = process.env.CHROMIUM_PATH || process.env.CHROMIUM_EXECUTABLE_PATH ||
    (fs.existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined);
  const browser = await chromium.launch({executablePath});
  try {
    for (const method of Object.keys(methods)) {
      const page = await browser.newPage({viewport:{width:320,height:900},reducedMotion:'reduce',hasTouch:true,serviceWorkers:'block'});
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      page.setDefaultTimeout(5000);
      await page.route('**/*',serve);
      await page.goto(origin+'/'+method);
      await page.locator('.pw-pad svg').waitFor();
      for (const width of [260,320,360,768,1280]) {
        await page.setViewportSize({width,height:900});
        await experiment(page,method,width===320);
        if (width === 260) {
          for (const stage of ['steps','solve','again']) {
            if (await page.locator('.pw-plan[aria-expanded=false]').isVisible()) await page.locator('.pw-plan').press('Enter');
            await page.locator('.pw-stages a[href="#'+stage+'"]').press('Enter');
            await page.locator('[data-stage="'+stage+'"]').waitFor();
            await inspect(page);
            const plain = await page.locator('.pw-pad svg').innerHTML();
            await page.locator('.pw-model summary').press('Enter');
            await page.waitForFunction(html => document.querySelector('.pw-pad svg').innerHTML !== html,plain);
            await inspect(page);
          }
          await page.goto(origin+'/'+method);
          await page.reload();
        }
        if (width===320 || width===1280) {
          await walkthrough(page,method);
          await page.goto(origin+'/'+method);
          await page.reload();
        }
      }
      const links = await page.locator('.pw-links a').evaluateAll(as => as.map(a => a.href));
      for (const [i,pattern] of methods[method].entries()) {
        await page.goto(links[i]);
        await page.getByText(pattern).first().waitFor();
      }
      await page.close();
      assert.deepEqual(errors,[]);
      console.log('№17 '+method+' — diagrams, controls, proofs and links passed');
    }
  } finally { await browser.close(); }
}

main().catch(e => { console.error(e); process.exitCode = 1; });
