'use strict';

// Playwright against the downloadable HTML, served course or a local preview.
// The second pass restores completed study records, never personal work.
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const { resolve } = require('node:path');
const { chromium } = require('playwright');
const course = require('../stereo-course/sections/data/course.json');
const url = process.env.SECTIONS_CONTOUR_URL || pathToFileURL(resolve(__dirname,
  '../stereo-course/sections/download/Sections_From_Zero.html')).href;

async function series(browser,width) {
  const page = await browser.newPage({ viewport:{width,height:800} });
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(7000);
  try {
    await page.goto(url);
    const dialog = page.locator('.contour-dialog');
    const launch = () => page.locator('[data-contour-launch]').click();
    const choose = name => dialog.locator('[data-contour-point="'+name+'"]').press('Enter');
    const feedback = () => dialog.locator('.contour-status').innerText();
    const current = () => page.evaluate(()=>window.SECTIONS_APP.getState());
    const before=await current();
    await launch();
    assert.equal(await dialog.locator('[data-segment],[data-section-polygon],[data-active-plane]').count(),0);
    await dialog.locator('[data-pick-point="P"]').click();
    await choose('R');
    assert.match(await feedback(),/диагональ/);
    assert.equal(await dialog.locator('[data-segment]').count(),0);
    await choose('Q');
    await dialog.locator('[data-plane-choice="ABCD"]').click();
    assert.match(await feedback(),/нет точек P и Q/);
    assert.equal(await dialog.locator('[data-segment]').count(),0);
    await dialog.locator('[data-contour-hint]').click();
    assert.match(await feedback(),/AA₁B₁B/);
    await page.keyboard.press('Escape');
    await dialog.waitFor({state:'detached'});
    await page.reload();
    await launch();
    await dialog.locator('[data-plane-choice="AA1B1B"]').press('Enter');
    assert.equal(await dialog.locator('[data-segment]').count(),1);
    await choose('P');
    assert.match(await feedback(),/Остались точки/);
    await choose('R');
    await dialog.locator('[data-contour-back]').click();
    for (const name of ['R','T','P']) await choose(name);
    assert.match(await feedback(),/Четырёхугольник/);
    assert.match(await dialog.innerText(),/С подсказкой/);
    const remaining = await page.evaluate(()=>[
      ['tetra-oblique', .35],['cube-weighted', 3.5],['pyramid-vertical', -.35],['cube-sum', 1.5]
    ].map(([id,t])=>SECTION_ACTIVITIES.makeLab(id,t).polygon));
    assert.deepEqual(remaining.map(p=>p.length),[4,5,4,6]);
    for (const [index,poly] of [null,...remaining].entries()) {
      if(poly){
        await dialog.locator('[data-contour-next]').click();
        assert.equal(await dialog.locator('[data-segment],[data-section-polygon]').count(),0);
        const reverse=[...poly].reverse();
        for (const [k,name] of [...reverse,reverse[0]].entries()) {
          await choose(name);
          if (k===1) {
            await dialog.locator('[data-contour-hint]').click();
            const id=await dialog.locator('[data-active-plane]').getAttribute('data-active-plane');
            await dialog.locator('[data-plane-choice="'+id+'"]').click();
          }
        }
      }
      assert.equal(await dialog.locator('[data-section-polygon]').count(),1);
      await dialog.locator('[data-contour-flat]').click();
      assert.equal(await dialog.locator('.model-svg.plane-view [data-section-polygon]').count(),1);
      assert(await dialog.evaluate(d=>d.scrollWidth<=d.clientWidth+1),'overflow on '+index);
      await dialog.locator('[data-contour-flat]').click();
    }
    assert.deepEqual(await current(),before,'series changes neither lesson nor evidence');
    await dialog.locator('[data-contour-lesson="auth-core-02"]').click();
    assert.equal((await current()).current,'auth-core-02');
    assert.equal((await current()).tasks['auth-core-02'].revealed,0);
    assert.deepEqual(errors,[]);
  } finally { await page.close(); }
}

async function restoredPolygons(browser) {
  const page=await browser.newPage({viewport:{width:390,height:820}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  try {
    const lessons=course.lessons.filter(l=>l.result?.polygon?.length);
    assert.equal(lessons.length,123);
    const tasks=Object.fromEntries(lessons.map(l=>[l.id,{mode:'study',viewCount:l.steps.length,
      revealed:l.steps.length,workedSeen:true,justBuilt:true}]));
    await page.goto(url);
    await page.evaluate(([key,tasks])=>localStorage.setItem(key,JSON.stringify({version:1,tasks})),[course.storageKey,tasks]);
    await page.reload();
    // Use an independent 3D incidence test to find every valid supporting face.
    const metrics=await page.evaluate(()=>{
      const minus=(a,b)=>a.map((v,i)=>v-b[i]);
      const triple=([x,y,z],[u,v,w],[p,q,r])=>x*(v*r-w*q)-y*(u*r-w*p)+z*(u*q-v*p);
      const results={walks:0,shared:0,sideCount:0,diagonals:0};
      for (const l of COURSE.lessons.filter(l=>l.result?.polygon?.length)) {
        SECTIONS_MASTER.openLesson(l.id);
        const before=JSON.stringify(SECTIONS_APP.getState().tasks[l.id]);
        const expect=(ok,why)=>{if(!ok)throw Error(l.id+' '+why);};
        const find=(selector,root=document)=>{const node=root.querySelector(selector);expect(node,selector);return node;};
        const poly=l.result.polygon;
        for (const offset of [0,1]) {
          const walk=offset===0 ? poly : [poly[1],poly[0],...poly.slice(2).reverse()];
          find('[data-contour-repeat]').click();
          const d=find('.contour-dialog');
          const press=selector=>find(selector,d).click();
          const choose=n=>press('[data-contour-point="'+n+'"]');
          if(offset)press('[data-contour-again]');
          expect(!d.querySelector('[data-section-polygon],[data-segment]'),'answer disclosed');
          expect(d.querySelectorAll('[data-pick-point]').length===poly.length,'point targets');
          choose(walk[0]);
          if (walk.length>3) {
            choose(walk[2]);
            expect(find('.contour-status',d).textContent.includes('диагональ'),'skipping a vertex');
            expect(!d.querySelector('[data-segment]'),'wrong segment drawn');
            results.diagonals++;
          }
          choose(walk[1]);
          const pts=l.model.points;
          const valid=l.model.faces.filter(f=>{
            const [a,b,c]=f.vertices.map(n=>pts[n]);
            return walk.slice(0,2).every(n=>Math.abs(triple(minus(b,a),minus(c,a),minus(pts[n],a)))<1e-6);
          });
          expect(valid.length,'no common face');
          if(valid.length>1)results.shared++;
          press('[data-plane-choice="'+valid[offset%valid.length].id+'"]');
          expect(d.querySelectorAll('[data-segment]').length===1,'first segment');
          for(const n of [...walk.slice(2),walk[0]])choose(n);
          expect(d.querySelectorAll('[data-segment]').length===walk.length,'side count');
          expect(d.querySelectorAll('[data-section-polygon]').length===1,'polygon');
          expect(d.scrollWidth<=d.clientWidth+1,'horizontal overflow');
          press('[data-contour-flat]');
          expect(d.querySelectorAll('.plane-view [data-given][data-label]').length===walk.length,'flat vertices');
          expect(JSON.stringify(SECTIONS_APP.getState().tasks[l.id])===before,'study record changed');
          results.walks++;
          results.sideCount+=walk.length;
          // Reopen using the same controls, retaining the last result.
          press('[data-contour-exit]');
          expect(!d.isConnected,'close did not release the exercise');
        }
      }
      return results;
    });
    assert.equal(metrics.walks,246);
    assert(metrics.shared>0 && metrics.diagonals===176);
    assert.deepEqual(errors,[]);
    console.log(metrics);
  } finally { await page.close(); }
}

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
  try {
    for(const w of [320,1280])await series(browser,w);
    await restoredPolygons(browser);
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
