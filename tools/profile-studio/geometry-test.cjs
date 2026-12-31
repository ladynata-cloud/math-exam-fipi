'use strict';
// node geometry-test.cjs [directory containing geometry.js and geometry.css]
// Set MATH_ONLY=1 for the pure Node checks. UI checks need Playwright + Chromium.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const base = path.resolve(process.argv[2] || path.join(__dirname,'../../ege-profil/masterskaya'));
const javascript = fs.readFileSync(path.join(base,'geometry.js'),'utf8');
const stylesheet = fs.readFileSync(path.join(base,'geometry.css'),'utf8');
const close = (actual,wanted) => assert.ok(Math.abs(actual-wanted)<1e-8,actual+' ≠ '+wanted);
const subtract = (a,b) => a.map((x,i)=>x-b[i]);
const dist = (a,b) => Math.hypot(...subtract(a,b));
const dot = (a,b) => a.reduce((s,x,i)=>s+x*b[i],0);
const cross = (a,b) => a[0]*b[1]-a[1]*b[0];
const area = (a,b,c) => Math.abs(cross(subtract(b,a),subtract(c,a)))/2;
const value = s => { const [n,d=1] = s.split('/').map(Number); return n/d; };
const faces = ['ABCD','ABB₁A₁','ADD₁A₁'];
function mathChecks({boxModel,trapezoidModel}) {
  let boxes=0, traps=0;
  for(let a=3;a<=12;a++) for(let b=3;b<=12;b++) for(let h=3;h<=12;h++) {
    for (const [i,face] of faces.entries()) {
      const v = boxModel(a,b,h,face), p = v.points, foot=p[v.foot], U=p['C₁'];
      assert.ok(v.plane.includes(v.foot));
      assert.equal(v.foot,['C','B₁','D₁'][i]);
      for (const point of v.plane) close(dot(subtract(foot,U),subtract(foot,p[point])),0);
      close(Math.sqrt(v.run2),dist(p.A,foot));
      close(v.rise,[h,b,a][i]);
      close(v.diag2,a*a+b*b+h*h);
      close(Math.sin(v.angle),[h,b,a][i]/Math.hypot(a,b,h));
      const [q,r,s] = v.given.map(k=>p[k]);
      close(dot(subtract(q,r),subtract(s,r)),0);
      boxes++;
    }
  }
  for(let m=4;m<=8;m++) for(let b=10;b<=24;b++) for(let h=5;h<=12;h++) {
    for(let shift=-5;shift<=5;shift+=.5) {
      const v = trapezoidModel(m,b,h,shift);
      const {M,N,B,C,P,O,Q} = v.points;
      close(area(M,O,C),0); close(area(N,O,B),0);
      close(area(M,P,B),0); close(area(N,Q,C),0);
      close(P[1],Q[1]); close(O[1],Q[1]);
      close(dist(P,O),dist(O,Q)); close(dist(P,O),value(v.half)); close(dist(P,Q),value(v.section));
      close(dist(M,P)/dist(M,B),value(v.side));
      assert.ok(value(v.midline)>value(v.section));
      const expected = [area(M,N,O), area(M,B,O), area(N,C,O), area(B,C,O)];
      v.areas.forEach((s,i)=>close(value(s),expected[i]));
      close(expected[0]/expected[3], value(v.squaredRatio));
      close(expected[0]/expected[1], value(v.ratio));
      close(expected[1]*expected[2],expected[0]*expected[3]);
      close(value(v.total),expected.reduce((sum,n)=>sum+n));
      close(value(v.common),area(M,N,B));
      close(value(v.common),area(M,N,C));
      traps++;
    }
  }
  assert.deepEqual(trapezoidModel(8,12,5,-1).areas,['8','12','12','18']);
  assert.deepEqual(trapezoidModel(6,10,8,0).areas,['9','15','15','25']);
  assert.equal(trapezoidModel(8,24,12,-4).section,'12');
  console.log('PASS geometry calculations:',boxes,'box/face configurations,',traps,'trapezoids');
}
async function fixture(browser,width,n) {
  const page=await browser.newPage({viewport:{width,height:1180},hasTouch:true,reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',error=>errors.push(error));
  await page.route('**/*',route=>{errors.push(route.request().url()); return route.abort();});
  let fonts = '';
  for(const subset of ['cyrillic','latin']) {
    const filename = path.join(process.env.GX_STYLE_DIR || base,'fonts','manrope-'+subset+'-wght-normal.woff2');
    if(fs.existsSync(filename)) fonts+='@font-face{font-family:manrope;font-weight:200 800;src:url(data:font/woff2;base64,'+fs.readFileSync(filename).toString('base64')+') format("woff2");unicode-range:'+(subset==='cyrillic'?'U+0400-045F':'U+0000-00FF')+'}';
  }
  await page.setContent('<!doctype html><html lang="ru"><meta name="viewport" content="width=device-width,initial-scale=1"><style>'+fonts+'body{margin:0;padding:20px;background:#fcfaf4;font:500 16px manrope,system-ui,sans-serif}main{max-width:900px;margin:auto}</style><main></main></html>');
  await page.addStyleTag({content:stylesheet});
  await page.addScriptTag({type:'module',content:javascript+'\nmountGeometry(document.querySelector("main"),'+n+');'});
  await page.locator('.gx-lab').waitFor({state:'visible', timeout:3500});
  await page.evaluate(()=>document.fonts.ready);
  return {page,errors};
}
async function inspect(page) {
  const problems = await page.evaluate(()=>{
    const checks = [];
    const lab = document.querySelector('.gx-lab'), svg = lab.querySelector('.gx-svg');
    if (document.documentElement.scrollWidth>innerWidth) checks.push('horizontal overflow');
    if (/NaN|undefined|Infinity/.test(lab.innerHTML)) checks.push('invalid value');
    for(const el of lab.querySelectorAll('button, input, summary')) {
      const box = el.getBoundingClientRect();
      if(box.width && (box.left<0 || box.right>innerWidth || box.height<24)) checks.push(el.outerHTML.slice(0,95));
    }
    const corner = [...svg.querySelectorAll('[data-gx-angle]')].find(el=>/^A (C|B₁|D₁) C₁$/.test(el.dataset.gxAngle));
    if(corner) {
      const coords = el => ['cx','cy'].map(k=>Number(el.getAttribute(k)));
      const [a,c]=[...svg.querySelectorAll('circle[fill="#c45222"]')].map(coords);
      const f = coords(svg.querySelector('circle[fill="#00665f"]'));
      const [x1,y1,x2,y2,x3,y3] = corner.getAttribute('d').match(/-?[.0-9]+/g).map(Number);
      // A projected square is a parallelogram. Recover its missing corner.
      if(Math.hypot(x1+x3-x2-f[0],y1+y3-y2-f[1])>.04) checks.push('misplaced marker');
      for(const [x,y,p] of [[x1,y1,a],[x3,y3,c]]) {
        const vx=p[0]-f[0], vy=p[1]-f[1], dx=x-f[0], dy=y-f[1];
        const distance=Math.abs(vx*dy-vy*dx)/Math.hypot(vx,vy);
        if(distance>.04 || vx*dx+vy*dy<=0 || Math.hypot(dx,dy)>=Math.hypot(vx,vy)) checks.push('marker off ray');
      }
    }
    for (const detail of lab.querySelectorAll('[data-gx-detail]')) {
      const names = detail.dataset.gxDetail;
      if (!svg.querySelector('[data-gx-angle="'+names+'"]')) checks.push('unrevealed corner '+names);
      const letters = [...detail.querySelectorAll('text')].map(t=>t.textContent).join(' ');
      if (letters!==names || detail.getBoundingClientRect().width<50) checks.push('unreadable detail '+names);
    }
    const labels = [...svg.querySelectorAll('text')];
    for (const [i,label] of labels.entries()) {
      const {x,y,width:w,height:h}=label.getBBox();
      if(x<0 || y<0 || x+w>420 || y+h>320) checks.push('off-canvas '+label.textContent);
      for(const other of labels.slice(i+1)) {
        const r=other.getBBox();
        if (Math.min(x+w,r.x+r.width)-Math.max(x,r.x)>3 &&
          Math.min(y+h,r.y+r.height)-Math.max(y,r.y)>5) checks.push('collision '+label.textContent+' '+other.textContent);
      }
    }
    return checks;
  });
  assert.deepEqual(problems,[]);
}
async function checkStaticCorners(browser) {
  const {workedFigure}=require(path.join(base,'figures.js'));
  const {miniature}=require(path.join(base,'cover.js'));
  const page=await browser.newPage();
  // On each ray, walk the same model distance before projecting the two inner sides.
  for(const [svg,vertex,first,second,side] of [
    [workedFigure(14),[118,34],[-70,122,Math.hypot(10,8)],[180,0,18],1.5],
    [miniature(0),[163,52],[-126,12,Math.hypot(6,4)],[0,-26,5],1.2]
  ]) {
    await page.setContent(svg);
    const offset=ray=>ray.slice(0,2).map(d=>side*d/ray[2]);
    const add=(p,q)=>p.map((x,i)=>x+q[i]);
    const start=add(vertex,offset(first)),end=add(vertex,offset(second)),bend=add(start,offset(second));
    const found=await page.locator('path').evaluateAll((paths,[s,m,e])=>paths.some(path=>{
      const near=(p,[x,y])=>Math.hypot(p.x-x,p.y-y)<.02;
      return near(path.getPointAtLength(0),s) && near(path.getPointAtLength(path.getTotalLength()),e) &&
        near(path.getPointAtLength(Math.hypot(s[0]-m[0],s[1]-m[1])),m);
    }),[start,bend,end]);
    assert.ok(found,'missing projected right-angle marker at '+vertex);
  }
  await page.close();
  console.log('PASS projected corners in the worked solution and miniature');
}
async function testUI(browser,width,n) {
  const {page,errors} = await fixture(browser,width,n);
  const el = s=>page.locator(s);
  const hidden = async()=> {
    assert.equal(await el('.gx-result').textContent(),'');
    assert.equal(await el('.gx-proof').textContent(),'');
    assert.ok(await el('.gx-details').isHidden());
  };
  await inspect(page); await hidden();
  await page.keyboard.press('Tab');
  assert.ok(await el('[data-gx-mode="0"]').evaluate(e=>e.matches(':focus-visible')));
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  assert.equal(await el('[data-gx-mode="1"]').getAttribute('aria-pressed'),'true');
  const slider = el('input').first();
  await slider.focus();
  const before = Number(await slider.inputValue());
  await page.keyboard.press('ArrowRight');
  assert.equal(Number(await slider.inputValue()),before+(n===14?1:.5));
  const rect = await el('.gx-svg').boundingBox();
  await page.mouse.move(rect.x+rect.width*.45,rect.y+rect.height*.45);
  await page.mouse.down();
  await page.mouse.move(rect.x+rect.width*.69,rect.y+rect.height*.49,{steps:5});
  await page.mouse.up();
  assert.ok(Number(await slider.inputValue())>before+1);
  await el('.gx-reset').tap();
  assert.equal(Number(await slider.inputValue()),before);
  assert.equal(await el('[data-gx-mode="0"]').getAttribute('aria-pressed'),'true');
  if (n===14) {
    assert.equal(await el('[data-gx-angle]').count(),1);
    await el('.gx-show').tap();
    for (let i=0;i<3;i++) {
      await el('[data-gx-mode="'+i+'"]').tap();
      const f = ['C','B₁','D₁'][i];
      assert.ok((await el('.gx-result').innerText()).includes(['12/13','3/13','4/13'][i]));
      assert.equal(await el('[data-gx-angle="A '+f+' C₁"]').count(),1);
      await inspect(page);
      await el('.gx-compare').tap();
      assert.equal(await el('[data-gx-angle="A '+f+' C₁"]').count(),1);
      assert.ok(await slider.isDisabled());
      await inspect(page);
      await el('.gx-compare').tap();
      await el('summary').tap();
      await el('[data-gx-angle]').nth(3).waitFor({timeout:2000});
      await inspect(page);
      await el('summary').tap();
    }
    await el('.gx-example').tap();
    for(let i=0;i<3;i++) {
      await el('[data-gx-mode="'+i+'"]').tap();
      assert.match(await el('.gx-result').innerText(),/6\/√108/);
    }
    await el('.gx-show').tap();
    await hidden();
  } else {
    await el('.gx-show').tap();
    assert.match(await el('.gx-result').innerText(),/S\(MBO\) = 12/);
    assert.match(await el('.gx-result').innerText(),/S\(MNCB\) = 50/);
    await el('.gx-compare').tap();
    assert.match(await el('.gx-result').innerText(),/S\(MNB\) = 20/);
    await inspect(page);
    await el('[data-gx-mode="1"]').tap();
    await hidden();
    await el('.gx-example').tap();
    await el('.gx-compare').tap();
    await el('.gx-show').tap();
    assert.match(await el('.gx-result').innerText(),/PQ = 12/);
    assert.match(await el('.gx-result').innerText(),/средняя линия — 16/);
    await el('summary').tap();
    assert.match(await el('.gx-proof').innerText(),/MP\/MB = 1\/4/);
    await inspect(page);
  }
  if(width===320) {
    const controls=el('.gx-settings input');
    if(n===14) {
      await el('.gx-reset').click();
      await controls.evaluateAll(els=>els.forEach((e,i)=>{
        e.value=[20,12,12,3][i]; e.dispatchEvent(new Event('input',{bubbles:true}));
      }));
      const details=el('[data-gx-detail]');
      assert.deepEqual(await details.evaluateAll(xs=>xs.map(x=>x.dataset.gxDetail)),['A B C']);
      await el('[data-gx-mode="1"]').click();
      assert.equal(await details.count(),0);
      await el('.gx-show').click();
      assert.equal(await el('[data-gx-detail="A B₁ C₁"]').count(),1);
      await el('summary').click();
      await el('[data-gx-detail="A₁ B₁ C₁"]').waitFor({timeout:2000});
      await inspect(page);
      await el('.gx-compare').click();
      assert.equal(await details.count(),0);
      await el('.gx-reset').click();
      assert.equal(await details.count(),0);
    }
    const settings = n===14
      ? [[20,12,3,3],[70,3,12,12],[38,10,3,9],[29,7,3,8],[51,7,7,5]]
      : [[-5,4,24,5],[5,8,10,5],[0,6,10,8],[4,8,24,12]];
    for(const values of settings) {
      await controls.evaluateAll((els,values)=>els.forEach((e,i)=>{
        e.value=values[i]; e.dispatchEvent(new Event('input',{bubbles:true}));
      }),values);
      for(const mode of n===14 ? [0,1,2] : [0,1]) {
        await el('[data-gx-mode="'+mode+'"]').click();
        if(await el('.gx-show').getAttribute('aria-expanded')==='false') await el('.gx-show').click();
        await inspect(page);
        await el('.gx-compare').click();
        await inspect(page);
        await el('.gx-compare').click();
      }
    }
  }
  await el('.gx-reset').tap();
  await hidden();
  await inspect(page);
  assert.deepEqual(errors,[]);
  console.log('PASS',width,'px, №',n,'touch/keyboard/drag/reset/reduced motion');
  await page.close();
}
async function run() {
  const encoded = 'data:text/javascript;base64,'+Buffer.from(javascript).toString('base64');
  if(!process.env.VIEW) mathChecks(await import(encoded));
  if(process.env.MATH_ONLY) return;
  const {chromium} = require('playwright');
  const executablePath = process.env.CHROMIUM_PATH || (fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined);
  const browser = await chromium.launch({headless:true,executablePath});
  try {
    if(process.env.VIEW) {
      const [width,n,actions] = process.env.VIEW.split(':');
      const {page}=await fixture(browser,Number(width),Number(n));
      for (const k of actions || '') {
        const selector = ({s:'.gx-show',c:'.gx-compare',e:'.gx-example',p:'summary'})[k] || '[data-gx-mode="'+k+'"]';
        await page.locator(selector).click();
      }
      process.stdout.write((await page.locator('.gx-lab').screenshot()).toString('base64'));
    } else {
      await checkStaticCorners(browser);
      for(const width of [320,360,768,1280]) for(const n of [14,17]) await testUI(browser,width,n);
    }
  } finally { await browser.close(); }
}
run().catch(e=>{ console.error(e); process.exitCode=1; });
