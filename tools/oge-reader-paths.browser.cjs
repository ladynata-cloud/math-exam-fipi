'use strict';
// Exercise actual current lessons. A short URL deliberately still belongs to the fixed edition.
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const data=require('../docs/reports/oge-published-20261118-links.json').rows;
const origin='https://mathexam.space';
const paths=data.filter(row=>row.kind==='fixed-alias');
const more=[
  ['40',31,'oge-task7-number-line'],['02',49,'oge-task15-triangles'],['d02',51,'oge-task16-circle'],
  ['d03',63,'oge-task24-proofs'],['d01',65,'oge-task25-geometry']
].map(([id,p,name])=>({id,pages:[p],recommended:origin+'/trainers/'+name+'.html'}));
const extra=new Set(['01','52']);
async function inspect(page,row,width){
  const {recommended:url,id,pages}=row;
  const label=url+' '+width;
  await page.goto(url);
  await page.waitForTimeout(265);
  const course=page.getByRole('link',{name:'Весь курс ОГЭ — 25 заданий',exact:true});
  const box=await course.boundingBox();
  assert(box && box.y>=0 && box.y+box.height<=740 && box.height>=44,label+' course in view '+JSON.stringify(box));
  assert.equal(new URL(await course.getAttribute('href'),page.url()).hash,'#all-topics',label);
  const fits=async()=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),label+' overflow');
  await fits();
  if(extra.has(id)){
    assert.equal(await page.locator('#all-topics [data-oge-topic]').count(),25);
    assert(await page.locator('a[href*="/books/oge-links.html"]').first().isVisible());
    return;
  }
  const pathMenu=page.locator('[data-oge-reader-path="'+id+'"]');
  const open=pathMenu.locator('button');
  assert.equal(await open.getAttribute('aria-expanded'),'false');
  await open.press('Enter');
  assert.equal(await open.getAttribute('aria-expanded'),'true');
  assert((await pathMenu.locator('p').first().innerText()).length>30);
  await fits();
  for(const p of pages){
    const action=pathMenu.locator('a[href="/books/oge-practice/?edition=75&t='+id+'&p='+p+'"]');
    assert(await action.isVisible(),label+' practice '+p);
    assert(await pathMenu.locator('a[href="/books/oge-links.html?edition=75&p='+p+'#find-topic"]').isVisible());
    assert((await action.boundingBox()).height>=44);
  }
  await open.press('Escape');
  assert.equal(await open.getAttribute('aria-expanded'),'false');
  if(width===390){
    for (const p of pages) {
      await open.press('Enter');
      await pathMenu.locator('a[href="/books/oge-practice/?edition=75&t='+id+'&p='+p+'"]').press('Enter');
      await page.locator('#task h1').waitFor();
      assert.equal(new URL(page.url()).searchParams.get('p'),String(p));
      if(id==='40' && p===31) assert.match(await page.locator('#problem').innerText(),/√/);
      await page.locator('#back').click();
      await page.locator('#book-query').waitFor();
      assert.equal(await page.locator('#book-query').inputValue(),String(p));
      await page.goto(url);
    }
  }
  if(width===320){
    for(const mode of ['board','learning']){
      await page.goto(url+'?'+mode+'=1');
      assert.equal(await pathMenu.count(),0,label+' '+mode);
    }
  }
}
(async()=>{
  assert.equal(paths.length,65);
  const browser=await chromium.launch(), errors=[], cases=[];
  for(const width of [320,390,1280])for(const row of [...paths,...more])cases.push({row,width});
  const total=cases.length;
  async function worker(){
    const page=await browser.newPage({serviceWorkers:'block'});
    page.on('pageerror',e=>errors.push([page.url(),e.message]));
    page.setDefaultTimeout(25000);
    await page.route('**/*',route=>{
      const u=new URL(route.request().url());
      if(u.origin!==origin)return route.abort();
      const f=path.join(root,u.pathname,u.pathname.endsWith('/')?'index.html':'');
      if(!fs.existsSync(f)){
        if(['document','script','stylesheet'].includes(route.request().resourceType()))errors.push(u.pathname);
        return route.fulfill({status:404});
      }
      return route.fulfill({path:f});
    });
    while(cases.length){
      const {row,width}=cases.shift();
      await page.setViewportSize({width,height:740});
      try {await inspect(page,row,width);} catch(e){errors.push([row.id,width,e.message.slice(0,270)]);}
    }
    await page.close();
  }
  try {await Promise.all(Array.from({length:3},worker));}
  finally {await browser.close();}
  if(errors.length)console.log(errors.slice(0,15));
  assert.equal(errors.length,0);
  console.log('OGE_READER_PATHS_OK',total,'views, 68 lessons, 136 embedded states');
})().catch(e=>{console.error(e);process.exitCode=1;});
