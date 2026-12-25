'use strict';
// Run from the repository root. No accounts, network, or student records.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {chromium}=require('playwright');
const origin='https://mathexam.space';
const paths=['/oge/','/trainers/oge-course/'];
const prefix='mathexam.oge.quick.v1.';
const items={
 order:['4','7',36-4*(2+5),'28','вычти','вычесть'],
 division:['13','14',210/14,'10','группы','только сотни'],
 decimals:['2,75','4,25',(560+48)/100,'5,08','целых','последние'],
 fractions:['15','12',40*3/5,'8','три','числитель'],
 denominator:['5/6','3/4',1/3+1/6,'2/9','доли','Сложить'],
 negative:['4','2',-5+6,'-1','вправо','влево'],
 rounding:['3,5','6,2',Math.round(896/10)/10,'8,9','десятых','отбросить'],
 units:['90','75',2.75*60,'45','часов','запятую'],
 area:['10 000','20000',3*100**2,'300','рядов','на 100'],
 percent:['30','40',260/10,'2,6','десять','Вычесть'],
 equations:['3','9',18-7,'25','вместо','левую'],
 geometry:['В','С','CAB'[1],'C','начинается','последнюю']
};
const card=(p,k)=>p.locator('[data-oge-foundation="'+k+'"]');
const submit=async(c,x)=>{
 const input=c.locator('.qp-answer');
 await input.fill(String(x));
 await input.press('Enter');
};
async function setup(ctx,width) {
 const page=await ctx.newPage();
 await page.setViewportSize({width,height:760});
 page.setDefaultTimeout(6000);
 page.on('pageerror',e=>{throw e;});
 await page.route('**/*',r=>{
  const u=new URL(r.request().url());
  if(u.origin!==origin)return r.abort();
  const file='.'+u.pathname+(u.pathname.endsWith('/')?'index.html':'');
  if(!fs.existsSync(file)||!fs.statSync(file).isFile())return r.abort();
  return r.fulfill({path:file});
 });
 return page;
}
const open=(p,route)=>p.goto(origin+route+'#math-literacy');
async function journeys(browser,width,route){
 const ctx=await browser.newContext(),p=await setup(ctx,width);
 try{
  await open(p,route);
  assert.equal(await p.locator('.qp-card').count(),12);
  for(const [key,[first,second,third,wrong,clue,trap]] of Object.entries(items)){
   const c=card(p,key);
   const normalize=x=>key==='geometry'?x.replace('В','B').replace('С','C'):
    String(x).replace(' ','').replace(',','.').split('/').map(Number).reduce((a,b)=>a/b);
   assert.equal(new Set([first,second,third].map(normalize)).size,3);
   await submit(c,first);
   assert.match(await c.locator('.qp-feedback').innerText(),/без подсказки/);
   await c.getByText('Ещё пример',{exact:true}).press('Enter');
   await submit(c,second);
   await c.getByText('Закрепить на новых данных',{exact:true}).press('Enter');
   assert.equal(await c.locator('.qp-answer').inputValue(),'');
   assert(await c.locator('.qp-answer').evaluate(e=>e===document.activeElement));
   assert(!await c.locator('details').evaluate(e=>e.open));
   await submit(c,wrong);
   assert((await c.locator('.qp-feedback').innerText()).includes(clue),key);
   await c.getByText('Выбрать способ',{exact:true}).press('Enter');
   await c.locator('.qp-method').filter({hasText:trap}).press('Enter');
   const why=await c.locator('.qp-aid:visible p').innerText();
   assert(why.length>=20 && !why.startsWith('Подходит'),key);
   assert(await c.evaluate(e=>e.scrollWidth<=e.clientWidth+1&&document.documentElement.scrollWidth<=innerWidth+1),key);
   await c.locator('.qp-method').filter({hasNotText:trap}).press('Enter');
   assert.match(await c.locator('.qp-aid:visible p').innerText(),/^Подходит/);
  }
  await p.reload();
  for(const [key,[,,,wrong,clue]] of Object.entries(items)){
   const c=card(p,key);
   assert.equal(await c.locator('.qp-answer').inputValue(),wrong);
   assert((await c.locator('.qp-feedback').innerText()).includes(clue));
   assert.match(await c.locator('.qp-aid:visible p').innerText(),/^Подходит/);
   await c.getByText('Подсказка',{exact:true}).press('Enter');
   if(key==='geometry'){
    assert.equal(await c.locator('svg text').allTextContents().then(x=>x.join('')),'CAB');
    assert.match(await c.locator('.qp-angle').getAttribute('aria-label'),/AC и AB/);
   }
   if(key==='denominator'){
    assert.equal(await c.locator('.qp-strip span').count(),6);
    assert.equal(await c.locator('.qp-fill,.qp-extra').count(),3);
   }
   assert(await c.evaluate(e=>e.scrollWidth<=e.clientWidth+1&&document.documentElement.scrollWidth<=innerWidth+1),key);
  }
  await open(p,paths.find(s=>s!==route));
  for(const key of Object.keys(items)){
   const c=card(p,key);
   assert(await c.locator('.qp-aid').first().isVisible());
   await c.locator('summary').press('Enter');
   await c.locator('details[open] p').waitFor();
   await c.locator('.qp-answer').fill(String(items[key][2]));
   assert.equal(await c.locator('.qp-feedback').innerText(),'');
  }
  await p.reload();
  for(const [key,[,,answer]] of Object.entries(items)){
   const c=card(p,key);
   assert(await c.locator('details[open] p').isVisible(),key);
   assert.equal(await c.locator('.qp-answer').inputValue(),String(answer));
   assert.equal(await c.locator('.qp-answer').getAttribute('aria-invalid'),null);
   await c.locator('summary').press('Enter');
   await c.locator('.qp-answer').press('Enter');
   assert.match(await c.locator('.qp-feedback').innerText(),/после просмотра решения/);
  }
  await p.reload();
  await submit(card(p,'order'),'4');
  assert.match(await card(p,'order').locator('.qp-feedback').innerText(),/Знакомый пример/);
 }finally{await ctx.close();}
}
async function drafts(browser){
 const ctx=await browser.newContext();
 try{
  const a=await setup(ctx,320),b=await setup(ctx,320);
  await open(a,paths[0]);await open(b,paths[1]);
  const x=card(a,'order'),y=card(b,'order');
  await submit(x,'4');
  await a.reload();
  await x.getByText('Ещё пример',{exact:true}).press('Enter');
  await submit(x,'18');
  await x.getByText('Подсказка',{exact:true}).press('Enter');
  await x.locator('input').fill('7');
  await submit(y,'4');
  assert(!await y.locator('.qp-right').count());
  await y.getByText('Открыть сохранённое задание',{exact:true}).press('Enter');
  assert.equal(await y.locator('input').inputValue(),'7');
  await b.reload();
  assert.equal(await y.locator('input').inputValue(),'7');
  assert(await y.locator('.qp-aid').first().isVisible());
  await y.locator('input').press('Enter');
  assert.match(await y.locator('.qp-feedback').innerText(),/после исправления/);
  await b.evaluate(k=>localStorage.setItem(k,'{broken'),prefix+'geometry');
  await b.reload();
  await submit(card(b,'geometry'),'B');
  assert.equal(await b.evaluate(k=>localStorage.getItem(k),prefix+'geometry'),'{broken');
  const z=card(b,'division');
  await z.getByText('Подсказка',{exact:true}).press('Enter');
  await b.reload();await submit(z,'13');
  assert.match(await z.locator('.qp-feedback').innerText(),/с помощью/);
  const t=card(b,'denominator');
  await submit(t,'1/0');await b.reload();
  assert.equal(await t.locator('input').getAttribute('aria-invalid'),'true');
  await submit(t,'5/6');
  assert.match(await t.locator('.qp-feedback').innerText(),/без подсказки/);
  const a2=card(b,'area');
  await a2.locator('input').fill('bad input');
  assert.equal(await b.evaluate(k=>JSON.parse(localStorage[k]).draft,prefix+'area'),'');
  await open(b,paths[0]+'?exam=1');
  assert.equal(await b.locator('.qp-card').count(),0);
  await open(b,paths[1]);
  await b.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw Error('disabled')}}));
  await b.reload();await submit(y,'4');
  assert(await y.locator('.qp-right').isVisible());
  assert.match(await y.locator('.qp-note').innerText(),/только на этой странице/);
 }finally{await ctx.close();}
}
(async()=>{
 const browser=await chromium.launch();
 try{
  for(const route of paths)for(const width of [320,1280])await journeys(browser,width,route);
  await drafts(browser);
  console.log('OGE_SHORT_RETURN_OK 2 routes, 12 skills, 36 questions, 320/1280, drafts and two tabs');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
