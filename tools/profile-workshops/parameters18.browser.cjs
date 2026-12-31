'use strict';
// Run with Node 24 and Playwright. The fixture and course pages use local files only.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright');
const {practiceCards,catalog,getProblem,getLesson} = require('../../assets/profile-workshops/catalog.js');
const root = path.resolve(__dirname,'../..');
const origin = 'https://mathexam.space';
const output = process.env.ARTIFACT_DIR;
if (output) fs.mkdirSync(output,{recursive:true});

const lessons = {
  degree:{presets:[0,1,2,3], min:0, max:3, x:[-5,4], y:[-2,4]},
  domain:{presets:[-2,-1,0,2], min:-2.5, max:2.5, x:[-3,3], y:[-3,5]},
  roots:{presets:[-1.5,2,2.5,3], min:-1.5, max:3.5, start:2.5, x:[-4,7], y:[-8,4]},
  symmetry:{presets:[-1.5,-1,-0.5,0], min:-1.5, max:1, x:[-3,3], y:[-2,8]},
};

function fixture(method) {
  return `<!doctype html><html lang="ru"><meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <link rel="stylesheet" href="/assets/atlas-entrance.css">
    <style>* { box-sizing:border-box } body { margin:0 } main { max-width:1100px;margin:auto }</style>
    <div id="atlas-entrance"><main id="atlas-part-10-11"><section class="pw"></section></main></div>
    <script type="module">
    import {createLibrary} from '/assets/profile-workshops/library.js';
    const url = (_,stage,params) => '#'+stage+(params?.card ? '/'+params.card : '');
    const library = createLibrary(url,{href:()=>'/ege-profil/'});
    const show = async () => {
      const [proof,index] = location.hash.slice(1).split('/');
      const params = new URLSearchParams({method:'${method}',proof:proof || 'try',card:index,sheet:index});
      const build = await library.prepare(18,params);
      const root = build();
      document.querySelector('main .pw').replaceChildren(root);
    };
    window.addEventListener('hashchange', show);
    show();
    </script></html>`;
}

async function serve(route) {
  const url = new URL(route.request().url());
  if (url.origin !== origin) return route.abort();
  const method = url.pathname.slice(1);
  if (Object.hasOwn(lessons,method)) return route.fulfill({contentType:'text/html',body:fixture(method)});
  const file = path.resolve(root,'.'+url.pathname);
  if (!file.startsWith(root+path.sep) || !fs.statSync(file,{throwIfNoEntry:false})?.isFile()) return route.abort();
  return route.fulfill({path:file});
}

async function checkGraph(page,method,a) {
  const {x:[left,right],y:[bottom,top],presets} = lessons[method];
  const state = await page.locator('.pw-pad').evaluate(pad => {
    const svg = pad.querySelector('svg');
    const {width,height} = svg.viewBox.baseVal;
    const texts = [...svg.querySelectorAll('text')];
    const defects = [];
    for (const [i,text] of texts.entries()) {
      const t = text.getBBox();
      if (t.x < 0 || t.y < 0 || t.x+t.width > width || t.y+t.height > height) defects.push(text.textContent);
      for (const other of texts.slice(i+1)) {
        const q = other.getBBox();
        if (Math.min(t.x+t.width,q.x+q.width)-Math.max(t.x,q.x) > 1 &&
            Math.min(t.y+t.height,q.y+q.height)-Math.max(t.y,q.y) > 1) {
          defects.push(text.textContent+' overlaps '+other.textContent);
        }
      }
    }
    const selected = [...pad.querySelectorAll('[aria-pressed=true]')].map(e => Number(e.dataset.a));
    const points = [...svg.querySelectorAll('[data-point]')].map(e =>
      [e.dataset.point, e.cx.baseVal.value, e.cy.baseVal.value]);
    const curves = [...svg.querySelectorAll('[clip-path] path')].map(e =>
      e.getAttribute('d').match(/-?[\d.]+/g).map(Number));
    const slider = pad.querySelector('input');
    const text = pad.querySelector('output').innerText;
    return {defects,selected,points,curves,value:slider.valueAsNumber,aria:slider.getAttribute('aria-valuetext'),
      role:svg.getAttribute('role'),caption:svg.getAttribute('aria-label'),text};
  });
  assert.deepEqual(state.defects,[],method+' a='+a+': '+state.defects.join(', '));
  assert.deepEqual(state.selected,presets.filter(n => n === a));
  assert.equal(state.value,a);
  assert.equal(state.aria,String(a).replace('-','−').replace('.',','));
  assert.equal(state.role,'img');
  assert.ok(state.caption.includes(state.text) && state.text.includes('a = '+state.aria));
  const X = p => left+(p-36)*(right-left)/246;
  const Y = p => top-(p-46)*(top-bottom)/192;
  const near = (x,y) => assert.ok(Math.abs(x-y)<1e-5,method+' a='+a+' '+x+' ≠ '+y);
  if (method === 'roots' || method === 'symmetry') {
    const symmetric = method === 'symmetry';
    const count = symmetric ? a < -1 ? 0 : a === 0 ? 3 : a > -1 && a < 0 ? 4 : 2 :
      a === -1 || a === 2 ? 1 : a < -1 || a > 2 ? 2 : 0;
    assert.equal(state.points.length,count);
    assert.equal(new Set(state.points.map(p => p[1])).size,count);
    const [line,curve] = state.curves;
    const [x0,y0,xc,yc,x1,y1] = curve;
    const f = symmetric ? x => x*x : x => x*x-2*a*x+a+2;
    const at = (p,c,q,t) => (1-t)**2*p + 2*t*(1-t)*c + t*t*q;
    for (const t of [0,.25,.5,.75,1]) {
      near(Y(at(y0,yc,y1,t)),f(X(at(x0,xc,x1,t))));
    }
    if (symmetric) {
      // The symmetry axis is the first path, followed by the parabola and the two rays.
      const rays = state.curves[2];
      near(X(line[0]),0);
      for (let i=0; i<rays.length; i+=2) near(Y(rays[i+1]),2*Math.abs(X(rays[i]))+a);
      assert.match(state.text,[/Общих точек нет/,null,/Две общие/,/Три общие/,/Четыре общие/][count]);
    } else {
      near(X(line[0]),1);
      const right = state.points.filter(([,cx]) => X(cx)>1+1e-5).length;
      assert.match(state.text,[/Корней нет/,/Один корень/,/Два разных корня/][count]);
      if (count === 2) assert.match(state.text,[/Оба левее 1/,/Только один правее 1/,/Оба правее 1/][right]);
    }
    for (const [type,cx,cy] of state.points) {
      const x = X(cx), y = Y(cy);
      assert.equal(type,'root');
      assert.ok(x>left && x<right && y>bottom && y<top);
      near(y,f(x));
      near(y,symmetric ? 2*Math.abs(x)+a : 0);
    }
    return;
  }
  const degree = method === 'degree';
  const f = degree ? x => (a-1)*x*x-2*x+1 : x => x*x-2;
  const curves = degree ? a === 1 ? [f] : [x => 1-2*x,f] : [f,() => a];
  assert.equal(state.curves.length,curves.length);
  for (const [i,curve] of curves.entries()) {
    const [x0,y0,xc,yc,x1,y1] = state.curves[i];
    for (const t of [0,.25,.5,.75,1]) {
      const at = (p,c,q) => (1-t)**2*p + 2*t*(1-t)*c + t*t*q;
      near(Y(at(y0,yc,y1)),curve(X(at(x0,xc,x1))));
    }
  }
  const holes = state.points.filter(p => p[0] === 'hole');
  const roots = state.points.filter(p => p[0] === 'root');
  assert.equal(holes.length,degree ? 0 : 1);
  for (const [,cx,cy] of holes) {
    near(X(cx),a);
    near(Y(cy),f(a));
  }
  const count = degree ? a > 2 ? 0 : [1,2].includes(a) ? 1 : 2 :
    a < -2 ? 0 : [-2,-1,2].includes(a) ? 1 : 2;
  assert.equal(roots.length,count);
  assert.equal(new Set(roots.map(p => p[1])).size,count);
  for (const [,cx,cy] of roots) {
    const x = X(cx), y = Y(cy);
    assert.ok(left < x && x < right);
    near(y,f(x));
    near(y,degree ? 0 : a);
    if (!degree) assert.ok(Math.abs(x-a)>1e-5);
  }
  assert.match(state.text,[/Корней нет/,/один корень/i,/Два разных корня|Оба корня допустимы/][count]);
}

async function checkHidden(page,width) {
  const cards = practiceCards(18);
  for (const {card,method,stage} of cards) {
    const {lesson} = await getLesson(18,method);
    const [,topic,,firstSignal] = catalog[18].topics.find(([id]) => id === method);
    const task = stage === 'challenge' ? await getProblem(18,method) : stage === 'solve' ? lesson.independent : lesson.transfer;
    await page.goto(origin+'/'+(method||'roots')+'#mix/'+card);
    await page.locator('.pw-anonymous h2').filter({hasText:'Задача '+card+' из 15'}).waitFor();
    await page.locator('.pw-anonymous [data-stage='+stage+']').waitFor();
    assert.equal(await page.locator('.pw h2').innerText(),'№ 18 · Задача '+card+' из 15');
    assert.equal(await page.locator('.pw-source svg:visible,.pw details[open]').count(),0);
    const text = await page.locator('.pw').innerText();
    for (const line of [...task.problem,task.label]) assert.ok(text.includes(line),line);
    const signal = task.signal || lesson.signal || firstSignal;
    for (const line of [lesson.title,topic,signal,task.solution[0]]) {
      assert.ok(!text.includes(line),'Premature clue: '+line);
    }
    await page.locator('.pw-signal summary').press('Enter');
    assert.equal(await page.locator('.pw-signal p').innerText(),signal);
  }
  for (const sheet of [1,2,3]) {
    const stage = ['solve','again','challenge'][sheet-1];
    const group = cards.filter(c => c.stage === stage);
    await page.goto(origin+'/roots#sheet/'+sheet);
    // A hash change keeps the previous answer key mounted until the new sheet is ready.
    await page.locator('.pw-paper-label').filter({hasText:'№ 18 · Лист '+sheet}).waitFor();
    assert.equal(await page.locator('.pw-answers,.pw-sample').count(),0);
    assert.equal(await page.locator('.pw-problem').count(),5);
    assert.equal(await page.locator('.pw-problem svg').count(),0);
    await page.locator('.pw-sheet-tools button').nth(1).press('Enter');
    for (const [i,{method}] of group.entries()) {
      const drawing = page.locator('.pw-problem').nth(i).locator('.pw-pad');
      await drawing.waitFor();
      const svg = drawing.locator('svg');
      assert.ok(await svg.getAttribute('aria-label'));
      const failed = await svg.evaluate(el => {
        const frame = el.getBoundingClientRect();
        const errors = [];
        const labels = [...el.querySelectorAll('text')];
        for (const [i,text] of labels.entries()) {
          const t = text.getBoundingClientRect();
          if (t.left<frame.left-1 || t.right>frame.right+1 || t.top<frame.top-1 || t.bottom>frame.bottom+1) {
            errors.push(text.textContent);
          }
          for (const other of labels.slice(i+1)) {
            const q = other.getBoundingClientRect();
            if (Math.min(t.right,q.right)-Math.max(t.left,q.left)>2 &&
                Math.min(t.bottom,q.bottom)-Math.max(t.top,q.top)>2) {
              errors.push(text.textContent+' overlaps '+other.textContent);
            }
          }
        }
        return errors;
      });
      if (output && [260,1280].includes(width)) {
        await drawing.screenshot({path:path.join(output,'p18-'+method+'-'+stage+'-'+width+'.png')});
      }
      assert.deepEqual(failed,[],method+' '+stage+' '+failed.join(', '));
    }
  }
}

async function run(browser,width) {
  const page = await browser.newPage({viewport:{width,height:960},reducedMotion:'reduce',
    serviceWorkers:'block',hasTouch:width<760});
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**/*',serve);
  const pad = page.locator('.pw-pad');
  const fit = async () => assert.deepEqual(await page.locator('.pw').evaluate(root => [
    ...(document.documentElement.scrollWidth > innerWidth+1 ? ['page'] : []),
    ...[...root.querySelectorAll('button,label,p,h2,h3,summary,.pw-pad,output')].filter(el =>
      el.clientWidth && el.scrollWidth > el.clientWidth+1).map(el => el.textContent.slice(0,30))
  ]),[]);
  const capture = async name => {
    if (output && [260,320,1280].includes(width)) {
      await pad.screenshot({path:path.join(output,'p18-'+name+'-'+width+'.png')});
    }
  };
  try {
    for (const [method,{presets,min,max,start = 0}] of Object.entries(lessons)) {
      const {lesson} = require('../../assets/profile-workshops/18-'+method+'.js');
      await page.goto(origin+'/'+method);
      await pad.waitFor();
      await checkGraph(page,method,start);
      await capture(method+'-start');
      const slider = pad.getByRole('slider',{name:'Параметр a'});
      for (const a of presets.filter(a => a !== start)) {
        const button = pad.locator('[data-a="'+a+'"]');
        if (width === 320) await button.tap();
        else await button.press(a === 2 ? 'Space' : 'Enter');
        await checkGraph(page,method,a);
        await fit();
        await capture(method+'-case'+a);
      }
      for (let a = min; a <= max; a += 0.5) {
        await slider.press(a === min ? 'Home' : 'ArrowRight');
        await checkGraph(page,method,a);
        assert.ok(await slider.evaluate(input => input.matches(':focus-visible')));
        await fit();
      }
      await pad.locator('[data-a="'+start+'"]').press('Enter');
      await checkGraph(page,method,start);
      if (await page.locator('.pw-plan[aria-expanded=false]').isVisible()) await page.locator('.pw-plan').press('Enter');
      await page.locator('.pw-stages a[href="#steps"]').press('Enter');
      await page.locator('[data-stage=steps]').waitFor();
      await fit();
      await capture(method+'-guided');
      if (width === 320) {
        // Keyboard access to hints and solutions. Re-check the actual message after a wrong choice.
        for (const [i,q] of lesson.guided.steps.entries()) {
          await page.locator('.pw-steps button').nth(i).press('Enter');
          const wrong = (q.correct+1)%q.options.length;
          const choices = page.locator('.pw-choices button');
          await choices.nth(wrong).press('Space');
          assert.ok((await page.locator('.pw-feedback').innerText()).includes(q.feedback[wrong]));
          await page.locator('.pw-tip summary').press('Enter');
          assert.equal(await page.locator('.pw-tip p').innerText(),q.hint);
          await fit();
          await choices.nth(q.correct).press('Enter');
          assert.ok(await page.locator('.pw-right').isVisible());
        }
        for (const [stage,task] of [['solve',lesson.independent],['again',lesson.transfer]]) {
          if (await page.locator('.pw-plan[aria-expanded=false]').isVisible()) await page.locator('.pw-plan').press('Enter');
          await page.locator('.pw-stages a[href="#'+stage+'"]').press('Enter');
          const input = page.locator('.pw input[type=text]');
          await input.fill(Object.keys(task.mistakes)[0]);
          await input.press('Enter');
          assert.equal(await page.locator('.pw-feedback').innerText(),Object.values(task.mistakes)[0]);
          await page.locator('.pw-signal summary').press('Enter');
          assert.equal(await page.locator('.pw-signal p').innerText(),task.signal || lesson.signal);
          await input.fill(task.answer.replace(/[{}]/g,''));
          await input.press('Enter');
          assert.ok(await page.locator('.pw-right').isVisible());
          await page.locator('.pw-model summary').press('Enter');
          assert.equal(await page.locator('.pw-model p').last().innerText(),task.solution.at(-1));
          await fit();
        }
      }
      if (width === 1280) {
        for (const link of lesson.links) {
          await page.goto(origin+link.href);
          assert.equal(page.url(),origin+link.href);
          if (link.href.includes('workshop.html#')) await page.locator('#beginSteps').press('Enter');
          const title = link.href.includes('#learn/') ? link.label.replace(' на коэффициент','') : link.label;
          await page.locator('main h1').filter({hasText:title}).waitFor();
          assert.ok(await page.locator('main button:visible').count());
        }
      }
    }
    if ([260,320,1280].includes(width)) await checkHidden(page,width);
    assert.deepEqual(errors,[]);
    console.log('PASS №18',width);
  } finally {await page.close();}
}

(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try {for (const width of [260,320,360,768,1280]) await run(browser,width);}
  finally {await browser.close();}
})().catch(err => {console.error(err); process.exitCode = 1;});
