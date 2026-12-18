'use strict';
// Chromium on an isolated snapshot. No web server, cookies, credentials or live requests.
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const {execFileSync} = require('node:child_process'), assert = require('node:assert/strict');
const {chromium} = require('playwright-core');
const [site, dest, suite = 'current'] = process.argv.slice(2);
const root = fs.realpathSync(site), out = path.resolve(dest);
const origin = 'https://mathexam.invalid';
const sizes = {current:[390,320,360,768,1280], archive:[320,1280], legacy:[390], plain:[320], back:[390]};
assert(Object.hasOwn(sizes,suite));
const sha = 'a39d026a464919dddc87fa199415171bcf670b82';
const git = (...args) => execFileSync('git',['-C',root,...args],{encoding:'utf8'}).trim();
assert.equal(git('rev-parse','HEAD'),sha);
assert.equal(git('status','--porcelain','--untracked-files=normal'),'');
const rows = JSON.parse(execFileSync('python',['-c',
  'import json,sys;sys.path.insert(0,sys.argv[1]);import contract;print(json.dumps(contract.entries(sys.argv[2])))',
  __dirname,root],{encoding:'utf8'}));
const digest = crypto.createHash('sha256').update(fs.readFileSync(__filename)).digest('hex');
fs.mkdirSync(out,{recursive:true,mode:0o700});
assert(!fs.realpathSync(out).startsWith(root+'/') && fs.realpathSync(out)!==root);
const mime = {html:'text/html; charset=utf-8',js:'text/javascript',mjs:'text/javascript',
  css:'text/css',json:'application/json',svg:'image/svg+xml',webp:'image/webp',png:'image/png',
  jpg:'image/jpeg',jpeg:'image/jpeg',pdf:'application/pdf',gif:'image/gif',woff2:'font/woff2',
  ico:'image/x-icon',woff:'font/woff',ttf:'font/ttf',wasm:'application/wasm',avif:'image/avif'};
async function serve(route) {
  const req = route.request(), url = new URL(req.url());
  if(url.origin!==origin || req.method()!=='GET') return route.abort();
  try {
    const parts = decodeURIComponent(url.pathname).split('/').filter(Boolean);
    if(parts.some(p=>p.startsWith('.') || p.includes('\\'))) return route.abort();
    let file = path.join(root,...parts);
    if(fs.statSync(file).isDirectory()) file=path.join(file,'index.html');
    const type = mime[path.extname(file).slice(1)];
    if(!type || !fs.realpathSync(file).startsWith(root+'/')) return route.abort();
    return route.fulfill({contentType:type,body:fs.readFileSync(file)});
  } catch {
    return route.fulfill({status:404,body:'Missing file'});
  }
}
function observe() {
  const txt = s=>String(s||'').replace(/\s+/g,' ').trim();
  const visible = n=>n.checkVisibility({opacityProperty:true,visibilityProperty:true})
    && n.getBoundingClientRect().width>0 && n.getBoundingClientRect().height>0;
  const nodes = [...document.querySelectorAll('button,input:not([type=hidden]),select,textarea,summary,a[href],[role=button]')]
    .filter(n=>visible(n) && !n.matches(':disabled,[aria-disabled=true]'));
  const buttons=nodes.map(n=>{
    const r=n.getBoundingClientRect();
    return {tag:n.tagName, text:txt(n.innerText||n.getAttribute('aria-label')||n.placeholder||n.title).slice(0,80),
      y:Math.round(r.top), above:r.bottom<=innerHeight && r.top>=0 && r.left>=0 && r.right<=innerWidth,
      narrow:Math.min(r.height,r.width)<24};
  });
  const action=buttons.filter(b=>b.tag!=='A');
  const text=txt((document.querySelector('main')||document.body).innerText);
  return {title:txt(document.title).slice(0,160), heading:txt([...document.querySelectorAll('h1')].find(visible)?.innerText).slice(0,160),
    overflow:Math.max(0,document.documentElement.scrollWidth-innerWidth), controls:action.length,
    firstScreen:action.filter(b=>b.above).length, links:buttons.length-action.length,
    small:action.filter(b=>b.narrow).length, example:action.slice(0,8), start:text.slice(0,640),
    ege:/(?:^|[^А-ЯЁа-яё])ЕГЭ(?:$|[^А-ЯЁа-яё])/iu.test(text)};
}
async function check(browser,row,width) {
  const {key,printed,current,archive}=row;
  const file=path.join(out,[suite,key,width].join('-')+'.json');
  if(fs.existsSync(file)){
    const old=JSON.parse(fs.readFileSync(file));
    assert.deepEqual([old.sha,old.digest,old.key,old.width,old.suite],[sha,digest,key,width,suite]);
    return old;
  }
  const ctx=await browser.newContext({viewport:{width,height:width<768?760:900},serviceWorkers:'block',
    javaScriptEnabled:suite!=='plain',locale:'ru-RU'});
  const result={sha,digest,key,width,suite,errors:[],missing:[],pass:false};
  await ctx.route('**/*',serve);
  await ctx.routeWebSocket('**/*',ws=>ws.close());
  const page=await ctx.newPage();
  page.setDefaultTimeout(6500);
  page.on('pageerror',err=>result.errors.push(err.name));
  page.on('response',r=>{
    if(r.status()>=400 && ['document','stylesheet','script'].includes(r.request().resourceType()))
      result.missing.push(new URL(r.url()).pathname);
  });
  const tail='?src=book&a=1&a=2&label=%D0%BE%D0%B3%D1%8D#unit-2';
  const variant=['06','12'].includes(key)?'?v=1':'';
  try {
    const response=await page.goto(origin+printed+(suite==='legacy'?tail:''),{waitUntil:'domcontentloaded',timeout:12000});
    assert(response?.ok(),'entry');
    if(archive && suite!=='legacy'){
      assert.equal(await page.locator('h1').textContent(),row.title);
      for(const [id,href] of [['practice',current],['archive',archive]]){
        const link=page.locator('#'+id);
        assert.equal(await link.getAttribute('href'),href);
        const r=await link.boundingBox();
        assert(r && r.x>=0 && r.x+r.width<=width+1 && r.height>=44,'landing control');
      }
      if(suite!=='plain') await page.locator(suite==='archive'?'#archive':'#practice').click();
    }
    const target=({plain:printed,legacy:archive+tail,archive})[suite] || current+variant;
    await page.waitForURL(u=>u.href===origin+target,{waitUntil:'domcontentloaded'});
    await page.waitForLoadState('load');
    if(suite!=='plain') await page.evaluate(async()=>{await document.fonts.ready; await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});
    result.actual=page.url().slice(origin.length);
    result.view=await page.evaluate(observe);
    assert.equal(page.url(),origin+target);
    assert(result.view.title && !/404|not found/i.test(result.view.title) && result.view.start.length>=25,'empty or error');
    if(suite==='back'){
      await page.goBack({waitUntil:'domcontentloaded'});
      assert.equal(page.url(),origin+printed);
      assert(await page.locator('#practice').isVisible(),'back');
    }
    assert.deepEqual(result.errors,[],'pageerror');
    assert.deepEqual(result.missing,[],'missing core resource');
    result.pass=true;
  }catch(e){
    result.actual=page.url().slice(origin.length);
    result.failure=e.name+': '+e.message.split('\n')[0].slice(0,160);
  }finally{await ctx.close();}
  fs.writeFileSync(file+'.part',JSON.stringify(result),{mode:0o600});
  fs.renameSync(file+'.part',file);
  return result;
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME75,headless:true});
  const jobs=sizes[suite].flatMap(w=>rows.filter(r=>suite==='current'||r.archive).map(r=>[r,w]));
  console.log(JSON.stringify({suite,pid:process.pid,version:browser.version(),jobs:jobs.length,sha,digest}));
  const done=[];
  let next=0;
  try{
    await Promise.all(Array.from({length:3},async()=>{
      while(next<jobs.length){
        const result=await check(browser,...jobs[next++]);
        done.push(result);
        if(done.length%25===0)console.log(suite,done.length,'checked',done.filter(r=>!r.pass).length,'failed');
      }
    }));
  }finally{await browser.close();}
  const failed=done.filter(r=>!r.pass);
  console.log(JSON.stringify({suite,checked:done.length,failed:failed.length,overflow:done.filter(r=>r.view?.overflow>1).length,
    examples:failed.slice(0,4).map(r=>[r.key,r.width,r.actual,r.failure])}));
  if(failed.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=2;});
