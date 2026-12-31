'use strict';
// node sketch-test.cjs [directory containing sketch.js and sketch.css]
// Requires Playwright + Chromium. Exercises the module in an isolated local form.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright');
const base=path.resolve(process.argv[2] || path.join(__dirname,'../../ege-profil/masterskaya'));
const source=fs.readFileSync(path.join(base,'sketch.js'),'utf8');
const skin=path.resolve(process.env.SK_STYLE_DIR || base);
const stylesheet=fs.readFileSync(path.join(base,'sketch.css'),'utf8');
const theme=fs.existsSync(path.join(skin,'studio.css'))
  ? fs.readFileSync(path.join(skin,'studio.css'),'utf8').replace(/url\(['"]?(fonts\/[\w.-]+)['"]?\)/g,
      (_,file)=>'url(data:font/woff2;base64,'+fs.readFileSync(path.join(skin,file)).toString('base64')+')') : '';

async function fixture(browser,width) {
  const page=await browser.newPage({
    viewport:{width:width+24,height:980},deviceScaleFactor:width===300?2:1,
    hasTouch:true,reducedMotion:'reduce',acceptDownloads:true
  });
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>{errors.push(route.request().url()); return route.abort();});
  await page.setContent('<!doctype html><html lang="ru"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;padding:12px;font:16px system-ui;color:#172e40;background:#fffefa}body *{box-sizing:border-box}form{width:100%}</style><div class="pw"><form class="pw-action"><div id="root"></div><textarea aria-label="Решение"></textarea></form></div></html>');
  await page.addStyleTag({content:theme+'\n'+stylesheet});
  await page.addScriptTag({type:'module',content:source+`
    window.state={changes:0,submits:0};
    const form=document.querySelector('form');
    form.addEventListener('submit',e=>{e.preventDefault();window.state.submits++;});
    form.addEventListener('sketchchange',()=>{window.state.changes++;});
    window.sheetAPI=mountSketch(document.querySelector('#root'));
  `});
  await page.waitForFunction(()=>!!window.sheetAPI);
  await page.evaluate(()=>document.fonts.ready);
  return {page,errors};
}
async function assertPixels(page,expected) {
  const pixels=await page.evaluate(async list=>{
    const img=new Image();
    img.src=window.sheetAPI.snapshot();
    await img.decode();
    const c=document.createElement('canvas');
    c.width=img.width; c.height=img.height;
    const ctx=c.getContext('2d');
    ctx.drawImage(img,0,0);
    return list.map(([x,y])=>[...ctx.getImageData(Math.floor(x*c.width),Math.floor(y*c.height),1,1).data]);
  },expected);
  for(const [i,[x,y,rgba]] of expected.entries()) {
    assert.ok(rgba.every((v,j)=>Math.abs(v-pixels[i][j])<3),JSON.stringify({x,y,rgba,actual:pixels[i]}));
  }
}
async function test(browser,width) {
  const {page,errors}=await fixture(browser,width);
  const el=s=>page.locator(s);
  const canvas=el('canvas');
  const snap=()=>page.evaluate(()=>window.sheetAPI.snapshot());
  const changes=()=>page.evaluate(()=>window.state.changes);
  const control=s=>el('[data-sk-'+s+']');
  const mode=k=>control('mode="'+k+'"');
  const color=i=>control('color="'+i+'"');
  const pause=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  assert.equal(await snap(),'');
  assert.equal(await canvas.isVisible(),false);
  await page.keyboard.press('Tab');
  assert.ok(await el('summary').evaluate(s=>s===document.activeElement));
  await page.keyboard.press('Enter');
  await page.waitForFunction(()=>document.querySelector('canvas').width===1152);
  await pause();
  assert.equal(await el('summary').innerText(),'Сделать набросок');
  assert.equal(await control('down').isDisabled(),true);
  assert.equal(await control('undo').isDisabled(),true);
  const layout = await page.evaluate(()=>({
    overflow:document.documentElement.scrollWidth>innerWidth+1,
    invalid:[...document.querySelectorAll('button')].some(b=>{
      const r=b.getBoundingClientRect();return r.left<0||r.right>innerWidth+1||r.width<30||r.height<30;
    })
  }));
  assert.deepEqual(layout,{overflow:false,invalid:false});
  const box=await canvas.boundingBox();
  const pos=(x,y)=>[box.x+box.width*x,box.y+box.height*y];
  const drawLine=async(x1,y1,x2,y2)=>{
    await page.mouse.move(...pos(x1,y1)); await page.mouse.down();
    await page.mouse.move(...pos(x2,y2),{steps:9}); await page.mouse.up();
  };
  await drawLine(.1,.25,.9,.25);
  assert.equal(await changes(),1);
  const a=await snap();
  assert.match(a,/^data:image\/png;base64,iVBOR/);
  assert.ok(a.length<=160000);
  await assertPixels(page,[[.5,.25,[23,46,64,255]],[.5,.5,[200,221,218,255]],[.52,.52,[255,254,250,255]]]);
  await mode('line').click();
  await color(1).tap();
  await page.touchscreen.tap(...pos(.12,.5));
  assert.equal(await snap(),a); // No tentative line in a saved sketch.
  assert.equal(await changes(),1);
  await page.touchscreen.tap(...pos(.88,.5));
  const b=await snap();
  assert.notEqual(a,b);
  assert.equal(await changes(),2);
  await assertPixels(page,[[.5,.5,[0,102,95,255]]]);
  await color(2).tap();
  await drawLine(.1,.75,.9,.75);
  const c=await snap();
  assert.equal(await changes(),3);
  await assertPixels(page,[[.5,.75,[178,71,22,255]]]);
  await control('undo').click();
  assert.equal(await snap(),b);
  await control('redo').click();
  assert.equal(await snap(),c);
  await control('clear').tap();
  assert.equal(await snap(),'');
  await control('undo').tap();
  assert.equal(await snap(),c);
  assert.equal(await changes(),7);

  // Start a two-click line, move the preview and cancel it.
  await page.mouse.click(...pos(.18,.18));
  await page.mouse.move(...pos(.35,.43));
  assert.equal(await snap(),c);
  await page.keyboard.press('Escape');
  assert.equal(await snap(),c);
  assert.equal(await changes(),7);
  await page.mouse.click(...pos(.52,.1));
  await page.mouse.click(...pos(.52,.9));
  const d=await snap();
  assert.notEqual(c,d);
  await el('summary').click();
  await page.waitForFunction(()=>document.querySelector('canvas').width===1);
  assert.equal(await snap(),d);
  await el('summary').click();
  await page.waitForFunction(()=>document.querySelector('canvas').width===1152);

  await color(2).focus();
  await page.keyboard.press('Tab');
  assert.ok(await canvas.evaluate(c=>c===document.activeElement && c.matches(':focus-visible')));
  await page.keyboard.press('Control+z');
  assert.equal(await snap(),c);
  await page.keyboard.press('Control+Shift+z');
  assert.equal(await snap(),d);
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Shift+ArrowUp');
  await page.keyboard.press('Enter');
  assert.notEqual(await snap(),d);
  await page.keyboard.press('Control+z');
  assert.equal(await snap(),d);
  assert.ok(await control('redo').isEnabled());
  await mode('pen').click();
  await canvas.focus();
  await page.keyboard.press('Space');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Space');
  assert.ok(await control('redo').isDisabled());
  assert.notEqual(await snap(),d);

  const [file]=await Promise.all([page.waitForEvent('download'),control('down').click()]);
  assert.ok(file.suggestedFilename().endsWith('.png'));
  const chunks=[];
  for await(const data of await file.createReadStream()) chunks.push(data);
  const bytes=Buffer.concat(chunks);
  assert.equal(bytes.subarray(1,4).toString(),'PNG');
  assert.equal(bytes.readUInt32BE(16),1152);
  assert.equal(bytes.readUInt32BE(20),768);
  await file.delete();

  await page.evaluate(()=>window.sheetAPI.clear());
  assert.equal(await snap(),'');
  assert.ok(await control('undo').isDisabled());
  assert.ok(await control('redo').isDisabled());
  // Real touch drag through the test browser. Move beyond an edge.
  const input=await page.context().newCDPSession(page);
  const touch=(type,x,y)=>input.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y,id:1}]});
  await touch('touchStart',...pos(.08,.2));
  await touch('touchMove',...pos(.36,.8));
  await touch('touchMove',...pos(.72,.3));
  await touch('touchMove',...pos(1.01,.33));
  await touch('touchEnd');
  assert.notEqual(await snap(),'');
  await page.evaluate(()=>window.sheetAPI.clear());
  await drawLine(.07,.05,1.01,.05);
  const edge=await page.evaluate(async()=>{
    const img=new Image();
    img.src=window.sheetAPI.snapshot(); await img.decode();
    const c=document.createElement('canvas'); c.width=img.width;c.height=img.height;
    const ctx=c.getContext('2d');ctx.drawImage(img,0,0);
    const p=ctx.getImageData(c.width-1,0,1,c.height).data;
    return Array.from(p).every((v,i)=>i%4===3 || v>=190);
  });
  assert.ok(edge,'stroke clipped at edge');
  if(width===300) {
    // Dense ink exercises the reduced export sizes.
    const size=await page.evaluate(()=>{
      const canvas=document.querySelector('canvas');
      canvas.focus();
      let seed=13;
      const rand=()=>{seed=(seed*16807)%2147483647; return seed;};
      const send=key=>canvas.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true}));
      for(let i=0;i<90;i++) {
        if(i%5===0) document.querySelector('[data-sk-color="'+(i%3)+'"]').click();
        canvas.focus();
        send('Enter');
        for(let k=0;k<38;k++) send(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'][rand()%4]);
        send('Enter');
      }
      return window.sheetAPI.snapshot().length;
    });
    assert.ok(size>100 && size<=160000);
    console.log('Dense sketch data URL length',size);
  }
  assert.equal(await page.evaluate(()=>window.state.submits),0);
  assert.deepEqual(errors,[]);
  console.log('PASS',width,'px, touch, mouse, keyboard, undo, redo, reset, PNG, compact export');
  await page.close();
}
(async()=>{
  const executablePath=process.env.CHROMIUM_PATH||(fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined);
  const browser=await chromium.launch({executablePath,headless:true});
  try {
    if(process.env.VIEW) {
      const {page}=await fixture(browser,Number(process.env.VIEW));
      await page.locator('summary').click();
      await page.waitForFunction(()=>document.querySelector('canvas').width===1152);
      const r=await page.locator('canvas').boundingBox();
      const pos=(x,y)=>[r.x+x*r.width,r.y+y*r.height];
      await page.locator('[data-sk-mode="line"]').click();
      const pts=[[.13,.75],[.42,.2],[.65,.2],[.88,.75],[.13,.75]];
      for(const [i,p] of pts.slice(1).entries()) {
        await page.mouse.click(...pos(...pts[i])); await page.mouse.click(...pos(...p));
      }
      await page.locator('[data-sk-color="1"]').click();
      for(const [i,j] of [[0,2],[1,3]]) {
        await page.mouse.click(...pos(...pts[i])); await page.mouse.click(...pos(...pts[j]));
      }
      await page.locator('[data-sk-color="2"]').click();
      await page.mouse.click(...pos(.352,.3291)); await page.mouse.click(...pos(.704,.3291));
      process.stdout.write((await page.locator('.sk-sheet').screenshot()).toString('base64'));
    } else {
      for(const width of [300,320,360,700]) await test(browser,width);
    }
  } finally {await browser.close();}
})().catch(e=>{console.error(e); process.exitCode=1;});
