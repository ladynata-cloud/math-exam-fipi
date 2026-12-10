'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium}=require('playwright');
const {resolveEntries,directEntries,loadEntries,renderEntry,renderIndex}=require('./oge-book-entry-pilot.cjs');
const root=path.resolve(__dirname,'..');
const rows=loadEntries(root),record=JSON.parse(fs.readFileSync(path.join(root,'docs/reports/oge-published-20261118-links.json'))),manifest=JSON.parse(fs.readFileSync(path.join(root,'book/oge/2026-10-31/v2/manifest.json')));
const copy=x=>JSON.parse(JSON.stringify(x));
const bad=copy(record);bad.rows.find(r=>r.id==='05').recommended='https://mathexam.space/ege-profil/';
assert.throws(()=>resolveEntries(bad,manifest));
const swapped=copy(record);swapped.rows.find(r=>r.id==='05').expectedFrozen=record.rows.find(r=>r.id==='14').expectedFrozen;
assert.throws(()=>resolveEntries(swapped,manifest));
const duplicate=copy(record);duplicate.rows.push(duplicate.rows.find(r=>r.id==='01'));
assert.throws(()=>resolveEntries(duplicate,manifest));
for(const e of rows){
 const changed=copy(record);changed.rows.find(r=>r.id===e.id).recommended='https://mathexam.space/ege-baza/';
 assert.throws(()=>resolveEntries(changed,manifest),'Reject wrong topic '+e.id);
}
const wrongDirect=copy(record);wrongDirect.rows.find(r=>r.printed.endsWith('?place=1')).recommended='https://mathexam.space/trainers/rounding-stepwise.html?place=2';
assert.throws(()=>directEntries(wrongDirect));
const direct=directEntries(record);
assert.equal(rows.length,65);assert.equal(direct.length,10);
const pages=new Map(rows.map(e=>['/books/oge-live/'+e.id+'/',renderEntry(e)]));
pages.set('/books/oge-live/',renderIndex(rows,direct));
for(const e of rows)pages.set(e.printed,renderEntry(e));
for(const [url,html] of pages){
 assert.equal(fs.readFileSync(path.join(root,url.slice(1),'index.html'),'utf8'),html,'Generated preview '+url);
}
const targets=new Set(rows.flatMap(e=>[e.current,e.archived]));
(async()=>{
 // Only the routing screen is tested here. Destination fixtures deliberately
 // do not substitute for a mathematical/interactive test of the real trainers.
 const server=http.createServer((req,res)=>{
  const pathname=(req.url||'/').split('?')[0],html=pages.get(pathname);
  if(html){res.writeHead(200,{'Content-Type':'text/html;charset=utf-8'});return res.end(html);}
  if(targets.has(pathname)){res.writeHead(200,{'Content-Type':'text/html;charset=utf-8'});return res.end('<!doctype html><title>Routing fixture</title><p id="target">Routing fixture</p>');}
  res.writeHead(404);res.end();
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 let browser,checks=0;
 try{
  browser=await chromium.launch({headless:true});
  const origin='http://127.0.0.1:'+server.address().port;
  for(const width of [320,390,1280])for(const e of rows){
   const page=await browser.newPage({viewport:{width,height:850}});
   const errors=[];page.on('pageerror',err=>errors.push(err.message));
   const preview=origin+e.printed;
   await page.goto(preview);
   assert.equal(await page.locator('h1').textContent(),e.title);
   assert.equal(await page.locator('#practice').getAttribute('href'),e.current);
   assert.equal(await page.locator('#archive').getAttribute('href'),e.archived);
   assert((await page.locator('#practice').boundingBox()).y<850);
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   await page.locator('#practice').click();await page.waitForURL(origin+e.current);
   await page.goto(preview);
   await page.locator('#archive').click();await page.waitForURL(origin+e.archived);
   for(const suffix of ['?mode=old&task=7#step-2','#part','?next=https%3A%2F%2Fexample.org']){
    await page.goto(preview+suffix);await page.waitForURL(origin+e.archived+suffix);
    assert.equal(page.url(),origin+e.archived+suffix);
   }
   assert.deepEqual(errors,[]);checks++;await page.close();
  }
  const nojs=await browser.newContext({javaScriptEnabled:false,viewport:{width:320,height:850}});
  for(const e of rows){
   const page=await nojs.newPage();await page.goto(origin+e.printed);
   assert(await page.locator('#practice').isVisible());assert(await page.locator('#archive').isVisible());
   assert.equal(await page.locator('#practice').getAttribute('href'),e.current);
   assert.equal(await page.locator('#archive').getAttribute('href'),e.archived);await page.close();
  }
  await nojs.close();
  assert.equal(checks,195);
  console.log('BOOK_ENTRY_PREVIEW_OK — '+checks+' entry/viewport scenarios, 65 no-JS screens, original alias/archive hashes verified; target interaction NOT tested.');
  const index=await browser.newPage({viewport:{width:320,height:850}});
  await index.goto(origin+'/books/oge-live/');
  assert.equal(await index.locator('ol li').count(),75);
  await index.close();
 }finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
})().catch(e=>{console.error(e);process.exitCode=1;});
