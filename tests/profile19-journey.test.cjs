'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const fs=require('node:fs');
const {JSDOM}=require('jsdom');
const dir=path.join(__dirname,'../ege-profil/part-two');
const source=file=>fs.readFileSync(path.join(dir,file),'utf8');
const steps=[
 [1,[2,5,6,5],0,25],[null,[15],2,25],
 [2,[15,18,6,15,30,240],1,41],[null,[130],0,41],
 [0,[5,13,5],2,29],[null,[8],1,29],
 [1,[12,3,5],0,31],[null,[12],2,31]
];
function fixture(t){
 const dom=new JSDOM('<main/>',{url:'https://mathexam.space/ege-profil/part-two/',runScripts:'outside-only'});
 t.after(()=>dom.window.close());
 const w=dom.window,m=w.document.querySelector('main');
 for(const f of ['coach','route'])w.eval(source('numbers-'+f+'.js'));
 const open=n=>w.Profile19Route.render(m,['bridge',String(n)]);
 const q=sel=>m.querySelector(sel);
 const submit=value=>{
  const input=q('input');input.value=value;
  input.dispatchEvent(new w.Event('input'));q('form').requestSubmit();
 };
 return {w,m,open,q,submit,choose:n=>q('[data-choice="'+n+'"]').click()};
}
test('Plans and independent tasks, all transitions and the missing fourth token',t=>{
 const {w,m,open,q,submit,choose}=fixture(t);
 steps.forEach(([plan,values,why,sheet],i)=>{
  open(i+1);
  if(plan!==null)choose(plan);
  else{assert.ok(q('input'));assert.equal(q('details'),null);assert.equal(q('.r19-plan'),null);}
  for(const n of values)submit(String(2*n)+'/2');
  choose(why);
  assert.ok(q('a[href="#work19/proof/write/'+sheet+'"]'));
  if(i===6)assert.match(m.textContent,/Ответ нет/);
 });
 assert.equal(w.Profile19Route.progress().done,8);
 assert.equal(w.Profile19Route.progress().solo,4);
 assert.equal(w.Profile19Route.progress().next,'#work19/proof/write');
});
test('Blank, malformed, two errors, help, refresh and manual correction are distinguished',t=>{
 const {w,open,q,submit,choose}=fixture(t);
 open(2);
 for(const bad of ['','1+14','15.00000000001','15/0'])submit(bad);
 assert.equal(w.Profile19Route.progress().done,0);
 submit('14');const first=q('[role=status]').textContent;
 open(2);assert.equal(q('input').value,'14');
 submit('14');assert.notEqual(first,q('[role=status]').textContent);assert.ok(!q('.r19-guide').hidden);
 submit('15,0');choose(2);
 assert.match(q('h2').textContent,/помощью/);
 assert.equal(w.Profile19Route.progress().solo,0);
 open(4);submit('110');submit('130');choose(0);
 assert.match(q('h2').textContent,/исправления/);
 assert.equal(w.Profile19Route.progress().solo,0);
 open(8);q('[data-tip]').click();submit('12');choose(2);
 assert.equal(w.Profile19Route.progress().solo,0);
 open(6);submit('');submit('8');choose(1);
 assert.equal(w.Profile19Route.progress().solo,1);
});
test('Unattainable multiples of nine: all nine gaps and their neighbours',()=>{
 const text=source('../trainers/numbers-t19.html');
 const generator=text.slice(text.indexOf('function dDigits()'),text.indexOf('var GENS ='));
 const sum=n=>[...String(n)].reduce((a,d)=>a+Number(d),0);
 const possible=new Set(Array.from({length:5000},(_,i)=>i+1-sum(i+1)));
 for(let k=1;k<=9;k++){
  const random=[.8,.1];
  const sample=require('node:vm').runInNewContext(generator+';dDigits()',{digitSum:sum,Math:{random:()=>random.shift()},rnd:()=>k});
  assert.equal(sample.p.M,99*k-9);assert.equal(sample.answer,false);
  assert(!possible.has(sample.p.M));
  assert(possible.has(sample.p.M+9)&&possible.has(sample.p.M-9));
 }
});
test('Source and standalone delivery at phone and desktop widths',{
 skip:!(process.env.CI||process.env.TEST_CHROMIUM_PATH),timeout:90000
},async t=>{
 const browser=await require('playwright').chromium.launch({executablePath:process.env.TEST_CHROMIUM_PATH||undefined});
 t.after(()=>browser.close());
 const errors=[];
 for(const file of ['index.html','../../downloads/trainers/ege-profil-part-two/ege-profil-part-two.html']){
  for(const width of [320,1200]){
   const page=await browser.newPage({viewport:{width,height:820},offline:true,serviceWorkers:'block'});
   page.on('pageerror',e=>errors.push(e.message));
   page.setDefaultTimeout(5000);
   const url=pathToFileURL(path.resolve(dir,file)).href;
   const fit=async()=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),page.url());
   await page.goto(url+'#fipi/2027/19');
   await page.locator('.r19-path').waitFor();
   assert.equal(await page.locator('.r19-path li').count(),5);
   assert.equal(await page.locator('.n19-start a').first().getAttribute('href'),'#lesson/numbers-invariant/model');
   await fit();
   if(process.env.PATH_SHOTS)await page.screenshot({path:path.join(process.env.PATH_SHOTS,'route'+width+'.png')});
   await page.locator('.r19-path a[href="#work19/bridge"]').click();
   await page.locator('.r19-list').waitFor();await fit();
   for(let id=1;id<=8;id++){
    await page.goto(url+'#work19/bridge/'+id);
    const [plan,numbers,reason,sheet]=steps[id-1];
    const click=n=>page.locator('[data-choice="'+n+'"]').click();
    await page.locator('[data-run]').waitFor();await fit();
    if(plan!==null)await click(plan);
    for(const n of numbers){
     await page.locator('[data-run] input').fill(String(n));
     await page.locator('[data-run] input').press('Enter');
    }
    await click(reason);await fit();
    await page.locator('[data-run] a[href="#work19/proof/write/'+sheet+'"]').waitFor();
   }
   await page.reload();await page.locator('[data-run] .actions').waitFor();
   assert.equal(await page.evaluate(()=>Profile19Route.progress().solo),4);
   await page.evaluate(()=>{
    localStorage.setItem('mathExam.nineteen.notebook.v1.written.v1.25',JSON.stringify({attempts:[{time:Date.now()-4*86400000,text:'Моё решение'}]}));
   });
   await page.goto(url+'#fipi/2027/19');
   await page.locator('.r19-path').waitFor();
   assert.equal(await page.locator('.n19-start a').first().getAttribute('href'),'#work19/proof/write/26');
   await page.close();
  }
 }
 assert.deepEqual(errors,[]);
});

test('Only fresh eligible lessons are recommended. Early repeats remain optional.',t=>{
 const {w,m,q}=fixture(t);
 const ids=['invariant','counterexample','remainders','digits','diophantine','extremum'];
 const group=ids.map(name=>({id:'numbers-'+name,tasks:[1,2,3,4,5,6].map(n=>({id:name+'-'+n}))}));
 const store={read:id=>({drafts:{final:[],proof:'',steps:[]},helped:id.startsWith('invariant-')})};
 w.Profile19First={progress:()=>({done:16,total:16})};
 w.Profile19Route.boardDone();
 function mount(){
  m.innerHTML='<section class="n19-start"><div><p class="eyebrow"></p><h2></h2><p></p><a></a></div></section><div class="grid"></div>';
  w.Profile19Route.mount(m,group,store);
  return q('.n19-start a').hash;
 }
 assert.equal(mount(),'#lesson/numbers-counterexample/model');
 assert.match(q('.r19-path').textContent,/0 из 6/);
 store.read=()=>({helped:true});
 assert.equal(mount(),'#work19/bridge/1');
 for(let n=1;n<=8;n++){
  const [plan,values]=steps[n-1];
  w.localStorage.setItem('mathExam.nineteen.route.v1.unit.'+n,JSON.stringify({index:values.length+(plan===null?1:2)}));
 }
 w.Profile19Papers={25:{},26:{},27:{},28:{}};
 const paper=(n,age)=>w.localStorage.setItem('mathExam.nineteen.notebook.v1.written.v1.'+n,
   JSON.stringify({attempts:[{time:Date.now()-age*86400000,text:'Проверить'}]}));
 paper(25,1);assert.equal(mount(),'#work19/proof/write/27');
 paper(27,1);assert.equal(mount(),'#work19/proof/write');
 paper(25,4);assert.equal(mount(),'#work19/proof/write/26');
 w.localStorage.setItem('mathExam.nineteen.notebook.v1.written.v1.28',JSON.stringify({parts:['Новый черновик']}));
 assert.equal(mount(),'#work19/proof/write/28');
});
