'use strict';
// Synthetic personal practice records, no pupil accounts or test-mode routes.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),dir=root+'/courses/vilenkin-6-part-1';
require(dir+'/math.js');
const lessons=[1,2,3,4,5].flatMap(n=>require(dir+'/data/lessons-'+n+'.json')).sort((a,b)=>a.id-b.id);
const src=fs.readFileSync(dir+'/app.js','utf8');
const skills=JSON.parse(src.split('of [\n')[1].split('\n]){')[0].replace(/^/,'[')+']');
const bank=new Map();
const value=x=>{const a=CourseMath.parse(x);return a&&Number(a.n)/Number(a.d);};
const gcd=(a,b)=>b?gcd(b,a%b):a,lcm=(a,b)=>a*b/gcd(a,b);
const original=[
 [24/6+3*5,(24/6+3)*5,4.7+.85,8-2.36,1.2*.3,4.8/.6,0,'Да',1,18/24,.375,5/.25,18*7],
 [(6+14)/2,15/3,24/4,7.2/3,7*5,12*4-8-11-14,64/4,16.5/3,20/5,180/3,20/4,48/(2+1),120/3],
 [.07,35,.25*80,.12*250,18/.3,15/60*100,.4*30,.85*2000,1.1*400,18/24*100,360/.45,.08*600,1.2*50],
 [360/2,360/4,360*.1,360*.35,72/3.6,270/3.6,360*10/40,60*120/360,200*.15,100-40-35,360-140-80,5000*54/360,(360-144-108)/3.6],
 ['Остроугольный','Прямоугольный','Тупоугольный','Равносторонний','Равнобедренный','Разносторонний','Остроугольный',180-48-72,'Тупоугольный','Нет',24+10,3*3.5,32-22],
 [3,1,'Натуральные числа между 1 и 2','Да','{2, 4}','{3, 5}',4,0,new Set('мама').size,14+10-6,18+12-5,30-18-14+7,15-4],
 [1,17,'Составное',2,'2 · 3 · 3',45/9,3,'2 · 2 · 5 · 5','Нет',3],
 [gcd(12,18),gcd(15,25),gcd(14,21),gcd(16,40),gcd(28,42),gcd(48,72),'Да','Нет',gcd(9,45),gcd(30,42)],
 [lcm(3,4),lcm(4,6),lcm(5,10),lcm(8,12),lcm(9,15),lcm(7,9),lcm(10,14),lcm(6,18),'Нет',lcm(6,10),'11 и 13',1+2+4+7+14,8],
 [lcm(4,8),12*2/3,20*3/5,lcm(3,7),lcm(12,18),20/4,30*3/10,'Нет',lcm(lcm(4,6),8),lcm(2,4),'Квадрат',360/6],
 [1/4+1/8,5/6-1/3,2/5+1/3,7/8-1/4,5/12+1/18,11/15-1/6,'>','<','=',1/4+3/8,5/6-2/9,1-5/12-1/8,2/3-(5/12-1/6)],
 [3+1/3+1/6,3+3/4+5/8,5+2/5+4/5,2+5/6-1/3,4+1/4-3/4,2+7/8-1/4,4-3/5,4+1/6-5/12,'3 [[1/5]] = 2 [[6/5]]',3.5+2.75,2+1/3-1.5,5.5-1.25,(17.5-12.5)/2],
 [1.5*3,(2+1/3)*3/7,1.25*1.6,(2+2/3)*2.25,2.2*5/11,(1+1/6)*(1+2/7),2.25*4/3,3.25*.4,'Нет',1.5*4,2*2.25+9/3,2.5*3.2*140,(1.25+5/6)*2.4],
 [40*.6,32*7/8,35*.6,12*5/4,3/7*(2+1/3),.18*250,28*3/7,.75*2400,80*5/8,150*.6/3,'Пятиугольная','Треугольники',4,16/2],
 [12*(1/3+1/4),20*(3/5-1/4),5/8*16,7/12*12,6*(3+2/3),99*4/9,2/7+3/7,1-5/12,17,24*10,7+1,4+1,7*2],
 [7/4,1/1.4,0,.6/.9,4/(2/3),(2+2/3)/(1+1/3),0,'Нельзя',7.5/1.25,1.5/.3,'7 ≥ 7',4,3,5,1],
 [18*3/2,35*8/5,26/.4,45/.15,21*4/7,.9/.6,48*8/3,180/.4,42/.7,2700/.75],
 [24/6,12/4,30/10,.75/(3/8),(5/6-1/3)/.75,3/1.5,2/.5,'Нет',(3+2*6)/5,360/5,2,'Прямоугольники','2 треугольника и 3 прямоугольника',6+2,3*2,6*3,'Пирамида'],
 [12/4,4/12,'Больше 1',.6/1.5,8/3,12/3,150/6,80/200,18/30*100,2/5,72*3/9,20/80*100],
 ['Да','Нет','2 и 21',4*9/6,5*14/10,3*24/8,1.2*10/3,.5*6/2,300*6/4,540*5/2,6*2/3-1,1.5*(2+1/3)/7],
 ['Увеличится в 3 раза','Уменьшится в 4 раза','Прямая','Ни прямая, ни обратная',210/3*5,600/8*12,150/2.5*4,300/75,4*6/8,7*6],
 [100/100,50000/100,'Увеличено в 4 раза',7*100000/1e5,6*200/100,2.5*4e5/1e5,80000/10000,600/50,15/3,35/5,'Меньшая : большая = большая : весь отрезок',20*.618,5/8-.618,6*20/30],
 ['В саму себя',5,180,4,2,3,1,3,2*2.5,7.2,'Бесконечно много','Нет','Нет'],
 [7*2,18/2,'Сфера',3.14*6,3.14*7,3.14*9,3.14*25,3.14*4,3.14*4,62.8/3.14,3.14*4,3.14*4+8,3.14*36/4,3.14*9*.2,Math.sqrt(50.24/3.14),.4*3.14*75],
 [1800*.85,4000*.9*.8,5000*1.08,1000*1.1**2,210/1000*100,1000*1.1*.9,1000*1.05**2,90+240+160,90+160+160,490*.95-410],
 [1/4,1/6+1/3,12/5,180/3*5,300/2*7,900/3*5,7/12,7/12-.5,24/3,1200/(600/200+600/300),2*(9+3),2*(2*(5+1)+1)],
 [16*3.14,14*22/7,25*3.14,40/2,2400-400*3.14,2**2,.7*22/7*10,24/8*15,18/9*3,250*.12]
];
const numeric={
  '0-01':36/4+2*7,
  '0-02':(30/5+2)*4,
  '0-03':5.8+.47,
  '0-04':9-3.42,
  '0-05':1.4*.6,
  '0-06':6.3/.7,
  '0-07':6,
  '0-09':3,
  '0-10':30/15,
  '0-12':6/.4,
  '0-13':23*8,
  '1-01':(0+7+14)/3,
  '1-05':6*9,
  '1-06':11*3-7-12,
  '1-10':(12+2*18)/4,
  '2-01':18/100,
  '2-02':.62*100,
  '2-03':150*.16,
  '2-05':24/.15,
  '2-06':18/40*100,
  '2-08':600*.85,
  '2-09':900*1.2,
  '2-12':400*.05,
  '3-01':360*.15,
  '3-05':162/360*100,
  '3-08':800*135/360,
  '3-10':(360-72-144)/360*100,
  '3-11':360-110-85,
  '4-08':180-47-65,
  '4-11':8+8+9,
  '4-13':40-2*13,
  '5-01':4,
  '5-03':0,
  '5-06':2,
  '5-07':12+12-5,
  '5-12':17-8,
  '6-01':23,
  '6-04':5,
  '6-05':84/12,
  '7-01':20,
  '8-01':60,
  '8-11':2,
  '8-12':1+2+3,
  '9-01':42,
  '9-02':3*35/7,
  '9-06':36/9,
  '10-01':1/6+3/8,
  '10-02':2/3-1/4,
  '10-12':1-(5/8-1/4),
  '11-01':3+2/3+2+5/6,
  '11-04':7+5/6-3-1/3,
  '11-05':8+1/5-3-7/10,
  '11-13':(16.5-10.5)/2,
  '12-01':(2+1/4)*6,
  '12-03':(2+1/2)*(1+1/2),
  '12-11':(1+1/2+1/4)*4,
  '12-12':3.5*4*120,
  '13-01':42*5/6,
  '13-09':90*(1-1/3)/4,
  '13-16':6+1,
  '13-19':18/2,
  '14-01':24*(1/6+3/8),
  '14-03':3/7*(26-5),
  '14-07':1-2/5,
  '14-17':7+1,
  '14-18':5+5,
  '15-01':1/(5/8),
  '15-09':(5+1/4)/(3/4),
  '15-16':9-3,
  '16-01':36*7/4,
  '16-09':640/.8,
  '17-01':(6+4*3)/(8-5),
  '17-04':(1/4+1/2)/(1/5),
  '17-10':(200+450)/5,
  '17-16':5+2,
  '17-20':4*3,
  '18-01':12/8,
  '18-05':12/5,
  '18-07':510/3*4,
  '18-08':75/300,
  '18-10':42/7*5,
  '18-17':(78-60)/60*100,
  '19-03':3*8,
  '19-04':9*4/3,
  '20-08':3*8/4,
  '20-10':5*9,
  '21-01':7*500/100,
  '21-03':27/3,
  '21-07':300000/50000,
  '21-16':.618*50,
  '21-18':3/4-.618,
  '21-19':9*20/30,
  '22-01':2*4,
  '22-04':3+3,
  '22-10':4.6,
  '23-01':26/2,
  '23-04':3.14*10,
  '23-06':3.14*16,
  '23-10':28.26/3.14,
  '23-16':3.14*5+10,
  '23-18':3.14*64/4,
  '23-20':6,
  '23-21':50*3.14*20/100,
  '24-02':2000*1.2*.8,
  '24-08':2*65+2*40,
  '24-10':800*.85-655,
  '25-02':1/6+1/4,
  '25-03':1/(2/7),
  '25-06':600/(5-2)*(5+2),
  '25-07':5/8,
  '25-09':24/4,
  '25-16':(10+4)*2,
  '26-04':24/2,
  '26-05':20*30-3.14*10*10,
  '26-06':3*3,
  '26-08':30*8/12,
  '0-11':625/125,
  '18-06':15/3,
  '13-17':1+2,
  '9-12':360/8,
  '25-01':1/7,
  '6-07':4,
  '8-13':5,
  '22-03':180/90,
  '2-13':80*1.25,
  '15-04':3.5/(7/8),
  '11-09':1+6,
  '16-05':30/5*3
};
const named={
  '0-08':'нет',
  '4-01':'прямоугольный',
  '4-02':'тупоугольный',
  '4-04':'равнобедренный',
  '4-05':'разносторонний',
  '4-10':'да',
  '5-05':'{1, 5}',
  '7-07':'нет',
  '7-08':'да',
  '8-09':'да',
  '9-11':'равносторонний',
  '10-07':'=',
  '10-09':'>',
  '15-07':'да',
  '17-08':'да',
  '17-22':'куб',
  '19-01':'нет',
  '19-02':'да',
  '20-01':'обратная',
  '22-17':'да',
  '22-18':'да',
  '5-04':'нет',
  '23-03':'шар',
  '6-09':'да',
  '12-09':'да'
};
for(const [ids,action,check,prompt,answer,solution,options]of skills){
 const key=ids[0];
 assert(action&&check&&prompt&&solution&&check!==action);
 if(key in numeric)assert(Math.abs(value(answer)-numeric[key])<1e-8,key);
 else assert.equal(named[key],answer,key);
 if(options)assert.equal(options.filter(o=>CourseMath.equivalent(o,answer)).length,1);
 for(const id of ids){assert(!bank.has(id));bank.set(id,{key,prompt,answer,options,action,check});}
}
assert.equal(bank.size,340);
assert.equal(new Set(skills.map(s=>s[3])).size,153);
for(const l of lessons){
 const tasks=l.tasks.slice(0,-5);
 assert.equal(tasks.length,original[l.id].length);
 for(const [i,t]of tasks.entries()){
  const x=original[l.id][i],s=bank.get(t.id);
  if(typeof x==='string')assert.equal(t.answer,x,t.id);
  else assert(Math.abs(value(t.answer)-x)<1e-8,t.id);
  assert(!CourseMath.equivalent(t.answer,s.answer)&&t.prompt!==s.prompt,t.id);
 }
}
console.log('TOPIC_MATH_OK',bank.size,skills.length);
const origin='https://local.invalid';
async function handle(route){
 const u=new URL(route.request().url()),file=path.resolve(root,'.'+decodeURIComponent(u.pathname));
 if(u.origin!==origin||!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return route.abort();
 return route.fulfill({path:file});
}
async function run(b,width,offline=false){
 const c=await b.newContext({viewport:{width,height:820}});
 const errors=[],seen=new Set();
 if(offline)await c.setOffline(true);
 else await c.route('**/*',handle);
 const url=offline?require('node:url').pathToFileURL(dir+'/offline.html').href:origin+'/courses/vilenkin-6-part-1/index.html?legacy=1';
 const page=async()=>{
  const p=await c.newPage();p.setDefaultNavigationTimeout(120000);p.setDefaultTimeout(6000);
  p.on('pageerror',e=>errors.push(e.message));return p;
 };
 const p=await page(),key='mathexam-vilenkin6-v1';
 const goto=async(p,id,i)=>{
  await p.goto(url+'#lesson/'+id+'/practice/'+i);
  await p.locator('#hint').waitFor();
  await p.waitForFunction(([key,id,i])=>{
   const s=JSON.parse(localStorage.getItem(key));return s.last.id===id&&s.lessons[id].practice===i;
  },[key,id,i]);
 };
 const reload=async()=>{await p.reload();await p.locator('#hint').waitFor();};
 const press=sel=>p.press(sel,'Enter');
 const submit=async(sel,v)=>{await p.fill(sel,v);await press(sel);};
 const fit=async id=>{
  const result=await p.evaluate(()=>{
   const w=document.documentElement.clientWidth;
   return [document.documentElement.scrollWidth-w,...[...document.querySelectorAll('#lessonBody input,#lessonBody button')].filter(n=>{
    const r=n.getBoundingClientRect();return r.width&&(r.left< -1||r.right>w+1);
   }).map(n=>n.id||n.textContent)];
  });
  assert.deepEqual(result,[0],id+' '+JSON.stringify(result));
 };
 let count=0;
 for(const l of lessons){
  for(const [i,t]of l.tasks.slice(0,-5).entries()){
   const s=bank.get(t.id),known=seen.has(s.key);
   await goto(p,l.id,i);
   assert.equal(await p.locator('#openTrial').count(),0,t.id);
   assert.equal(await p.textContent('#solution'),'');
   assert.equal(await p.textContent('#feedback'),'');
   const echo=({'0-10':['18/24','6 / 8','0.75'],'0-11':['0,375','375/1000'],'2-01':['7/100']})[t.id];
   if(echo){
    if(t.id==='0-10'){
     await submit('#answer','1/0');
     assert.doesNotMatch(await p.textContent('.panel'),/3 *\/ *4|0,75/);
    }
    for(const v of echo){
     await submit('#answer',v);
     assert.match(await p.textContent('#feedback'),/Значение верно/);
     assert.equal(await p.locator('.feedback.good').count(),0);
    }
    await reload();assert.match(await p.textContent('#feedback'),/Значение верно/);
   }
   const sample={
    '0-01':'35','0-02':'19','0-03':'13,2','1-01':'20','1-03':'8','1-10':'55','1-12':'18','1-13':'60',
    '2-08':'300','2-09':'40','2-12':'552','3-05':'72','5-10':'24','7-01':'36','8-02':'24','9-02':'4',
    '10-01':'2/12','11-05':'4 1/2','11-13':'5','13-08':'600','13-09':'30','13-10':'50','16-01':'12',
    '18-10':'2/3','22-09':'2,5','23-17':'12,56','24-06':'1000'
   }[t.id];
   const wrong=sample||'999983';
   const old=t.id==='1-01'?await page():null;
   if(old)await goto(old,1,0);
   if(t.options)await press('[data-option="'+t.options.findIndex(x=>!CourseMath.equivalent(x,t.answer))+'"]');
   else await submit('#answer',wrong);
   const feedback=await p.textContent('#feedback');
   assert.match(feedback,/Пока не совпало/,t.id);
   assert(!feedback.includes('Проверь вычисления.'),t.id);
   if(sample)assert(!feedback.includes(s.action),t.id);
   if(t.id==='1-01')assert.match(feedback,/сумму двух чисел/);
   if(t.id==='11-05')assert.match(feedback,/Размени/);
   if(!i){
    await reload();assert.equal(await p.textContent('#feedback'),feedback,t.id);
    if(!t.options)assert.equal(await p.inputValue('#answer'),wrong,t.id);
   }
   await press('#hint');
   assert((await p.textContent('#feedback')).length>feedback.length,t.id);
   if(t.id==='9-08')assert.doesNotMatch(await p.textContent('#feedback'),/Значение дроби изменится/);
   if(t.id==='21-16')assert.doesNotMatch(await p.textContent('#feedback'),/меньшей к большей/);
   await fit(t.id);await press('#showSolution');
   assert.match(await p.textContent('#solution'),/Разбор/);await fit(t.id);
   await press('#openTrial');
   assert.equal(await p.evaluate(()=>document.activeElement.id),known?'trialFeedback':'trialPrompt');
   if(known){
    assert.match(await p.textContent('#trialMemory'),/Знакомое/);
    await press('#trialAgain');
    assert.equal(await p.evaluate(()=>document.activeElement.id),'trialPrompt');
   }
   assert.equal(await p.locator('#trialWhy').count(),0);
   assert.equal(await p.locator('#trialReveal').count(),0);
   const opt=s.options;
   const good=()=>opt?press('[data-trial="'+opt.indexOf(s.answer)+'"]'):submit('#trialAnswer',s.answer);
   if(t.id==='2-01'){
    await submit('#trialAnswer','18/100');
    assert.match(await p.textContent('#trialFeedback'),/Значение верно/);
   }
   if(opt)await press('[data-trial="'+opt.findIndex(x=>x!==s.answer)+'"]');
   else await submit('#trialAnswer',CourseMath.parse(s.answer)&&!CourseMath.parse(t.answer)?'9989':t.answer);
   assert.match(await p.textContent('#trialFeedback'),/Пока не совпало/,t.id);
   await fit(t.id);
   await press('#trialReveal');await fit(t.id);
   if(!i){
    if(!opt)await p.fill('#trialAnswer','234');
    await reload();
    assert.equal(await p.locator('#trialWhy').count(),1,t.id);
    if(!opt)assert.equal(await p.inputValue('#trialAnswer'),'234');
    assert.match(await p.textContent('#solution'),/Разбор/);
   }
   await press('#trialBack');
   assert.equal(await p.evaluate(()=>document.activeElement.id||document.activeElement.getAttribute('data-option')),t.options?'0':'answer');
   if(!t.options)assert.equal(await p.inputValue('#answer'),wrong);
   await press('#openTrial');await good();
   assert.match(await p.textContent('#trialFeedback'),known?/знакомый повтор/:/с помощью/,t.id);
   await press('#trialBack');
   if(t.options)await press('[data-option="'+t.options.indexOf(t.answer)+'"]');
   else await submit('#answer',t.answer);
   assert.equal(await p.locator('.badge.assisted').count(),1,t.id);
   if(old){
    await old.press('#hint','Enter');
    assert.match(await old.textContent('#saveWarning'),/другой вкладке/);
    await reload();assert.equal(await p.locator('.badge.assisted').count(),1);await old.close();
   }
   seen.add(s.key);count++;
  }
  console.log('LESSON',width,offline,l.id,count);
 }
 assert.equal(count,340);assert.equal(seen.size,153);assert.deepEqual(errors,[]);
 // Before this release a correct value earned credit even with the wrong form.
 // Preserve that saved record. This context contains synthetic training only.
 await p.evaluate(key=>{
  const data=JSON.parse(localStorage.getItem(key));
  const task=data.lessons[0].tasks['0-10'];
  Object.assign(task,{draft:'18/24',attempts:1,result:'independent',help:0});
  localStorage.setItem(key,JSON.stringify(data));
 },key);
 await reload();await goto(p,0,9);
 assert.equal(await p.locator('.badge.independent').count(),1);
 assert.equal(await p.evaluate(key=>JSON.parse(localStorage.getItem(key)).lessons[0].tasks['0-10'].draft,key),'18/24');
 await c.close();console.log('TOPIC_BROWSER_OK',width,offline,count,seen.size);
}
async function edge(b){
 const c=await b.newContext({viewport:{width:320,height:680}});
 await c.route('**/*',handle);
 await c.addInitScript(()=>{Storage.prototype.setItem=()=>{throw new Error('test quota');};});
 const p=await c.newPage();
 await p.goto(origin+'/courses/vilenkin-6-part-1/index.html?legacy=1#lesson/1/practice/0');
 await p.fill('#answer','20');await p.press('#answer','Enter');await p.press('#openTrial','Enter');
 await p.fill('#trialAnswer','7');await p.press('#trialAnswer','Enter');
 assert.match(await p.textContent('#trialFeedback'),/самостоятельно/);
 await p.press('#trialReveal','Enter');assert.match(await p.textContent('#trialFeedback'),/самостоятельно/);
 await p.press('#trialAgain','Enter');await p.fill('#trialAnswer','7');await p.press('#trialAnswer','Enter');
 assert.match(await p.textContent('#trialFeedback'),/знакомый повтор/);
 assert.equal(await p.isVisible('#saveWarning'),true);
 await c.close();console.log('TOPIC_QUOTA_OK');
}
(async()=>{const b=await chromium.launch();
 try{await edge(b);for(const w of [320,1280])await run(b,w);await run(b,320,true);}
 finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
