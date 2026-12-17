'use strict';
const {chromium}=require('playwright'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 const opts=process.env.LOCAL_CHROMIUM?{executablePath:process.env.LOCAL_CHROMIUM,args:['--no-sandbox','--disable-dev-shm-usage']}:{};
 const browser=await chromium.launch(opts);
 try{
 const errors=[];
 for(const width of [320,1220]){
 const pg=await browser.newPage({viewport:{width,height:850}});
 pg.on('pageerror',e=>{errors.push(e.message);console.log('ERROR',e.message)});
 await pg.goto(pathToFileURL(path.resolve(process.argv[2]||path.join(__dirname,'../ege-profil/space-methods/index.html'))).href);
 const stats=await pg.evaluate(async()=>{
   const stat={routes:0,steps:0,solo:0,labs:0,overflows:new Set()};
   const $=s=>document.querySelector(s);
   function overflow(){
     if(document.body.innerText.includes("[["))throw Error("unrendered vector notation "+location.hash);
     if(document.documentElement.scrollWidth>innerWidth+1)stat.overflows.add(location.hash);
   }
   function need(b,msg=''){if(!b) throw new Error(location.hash+' -- '+msg+' '+($('#fb')?.innerText||''))}
   function click(s){need($(s),s);$(s).click();}
   function put(el,v){need(el,'field');el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}));}
   async function go(h){await new Promise(resolve=>{window.addEventListener('hashchange',resolve,{once:true});location.hash=h;});need($('main h1'),'title');stat.routes++;overflow();}
   function solve(q){
     need(q,'missing prompt');
     if(q.options)click('.opt[data-index="'+q.options.indexOf(q.a)+'"]');
     else if(q.type==='points'){
       for(const k of q.a){const b=[...document.querySelectorAll('.letters button')].find(b=>b.textContent===k);need(b,'point '+k);b.click();}
     }else{
       const answers=q.type==='tuple'?q.a:[q.a];
       answers.forEach((v,i)=>put($('#step input[name="n'+i+'"]'),v));
     }
     click('#submit [type=submit]');overflow();
   }
   const home=$('[data-mathexam-home-link]'),bb=home.getBoundingClientRect();
   need(bb.left>=0&&bb.top>=0&&bb.right<=innerWidth+1&&bb.height>=44&&home.target==='_self','home link hit region');
   need($('.lead').offsetWidth>150,'start text width');
   for(const h of ['vectors','coordinates','methods','bank','bank/vectors','bank/coordinates','lab']){
     await go(h);
     if(h.startsWith('bank')){const tag=$('#tag').value;need(document.querySelectorAll('.item').length===MEBank.filter(t=>!tag||t.tags.includes(tag)).length,'filters');}
   }
   for(const [i,v,a] of [[0,-1,-2],[1,9,'2/3'],[2,2,-6]]){
    click('[data-vl="'+i+'"]');put($('input[type=range]'),v);click('[data-vl=try]');need(!$('.vl-rule').hidden,'rule');
    put($('.vl-check input'),a);click('.vl-check [type=submit]');need($('.vl-note.ok'),'lab');stat.labs++;overflow();
   }
   const lessons=[...MEVectorLessons,...MECoordinateLessons,...MEChallenges];
   for(const x of [...lessons,...MEBank]){
     for(const kind of (x.final?['solo']:['transfer','later'])){
       await go(x.id+'/'+kind);
       solve(kind==='solo'?x.final:x[kind]);need($('.good'),'solo');stat.solo++;
     }
     await go(x.id);
     for(const q of x.steps){solve(q);need($('#fb.ok'),q.q);click('#submit [data-act=next]');stat.steps++;overflow();}
     need($('.good'),'completion');
   }
   await go('progress');need($('.stats .card:nth-child(2) b').innerText===String(stat.solo),'credit');
   stat.diagnostics=0;
   const samples={'b2605':'1024*sqrt(10)/3','b2503':'5/11','b2301':'4*sqrt(6)','b2303':'8/3','b2305':'9*sqrt(19)','b2306':'14','b1903':'54'};
   for(const x of MEBank){
     await go(x.id+'/solo');click('[data-act=retry]');
     const wrong=samples[x.id]||Object.keys(x.steps.at(-1).errors||{})[0];
     need(wrong,'missing incorrect example');
     put($('#step input'),wrong);click('#submit [type=submit]');
     need($('#fb strong')&& !$('#fb.ok')&&!$('#fb').innerText.includes(x.steps[0].hint),'targeted feedback');
     if(x.id==='b2603')need($('#fb').innerText.includes('нормал'),'distance along the vertical');
     stat.diagnostics++;overflow();
   }
   return {...stat,overflows:[...stat.overflows]};
 });
 console.log(width,stats);if(stats.overflows.length||stats.steps!==329||stats.solo!==89)errors.push(width+' size or counts');
 // Resume both incomplete and finished attempts from the original five-step lesson.
 await pg.evaluate(()=>{location.hash='v1'});
 for(const step of [2,3,4,5]){
   await pg.evaluate(step=>{
     const learn={step,note:'Обоснование',draft:step===2?['+3']:['5','0','0']};
     if(step===5)learn.done=123;
     localStorage.setItem('me.space14.v1.v1',JSON.stringify({modes:{learn}}));
   },step);
   await pg.reload();
   if(await pg.locator('#note').inputValue()!=='Обоснование')throw Error('lost note');
   if(step===2 && await pg.locator('#step input').inputValue()!=='')throw Error('old draft in a new question');
   if(step===5 ? !(await pg.locator('.good').count()) : (await pg.locator('#activity .kicker').textContent())!=='Шаг '+(step===2?3:step+3)+' из 7')throw Error('resume '+step);
 }
 await pg.close();
 }
 if(errors.length)throw Error(errors.join(' | '));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
