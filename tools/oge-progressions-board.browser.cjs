'use strict';
// Local-only test of the existing board entry and its JSON bank.
const {chromium}=require('playwright');
const assert=require('node:assert/strict'), path=require('node:path'), fs=require('node:fs');
const root=path.resolve(__dirname,'..'), origin='https://mathexam.space';
const url='/trainers/trainers/task14-progressions-trainer.html';
const bank='/data/task14-progressions-2022-2025.json';
const tasks=JSON.parse(fs.readFileSync(path.join(root,bank))).tasks;
assert.equal(tasks.length,44);
// Compute the keys directly from the conditions, independently of the bank answers.
function firstBelow(height,ratio,limit){
  let n=1;
  while(height>=limit){height/=ratio;n++;}
  return n;
}
function minutes(limit){
  let n=0,points=0;
  while(points<limit)points+=2**(++n);
  return n;
}
function successes(total,first,penalty){
  while(penalty>0){total--;penalty-=first;first+=0.5;}
  assert.equal(penalty,0);
  return total;
}
const keys=[
  25+7*3,20+9*3,640/2**6,13*3**3,160-160/2**5,240/2**4,120*121,90*91,
  2+2*16,2+2*25,-7-6*4,8-5*7,firstBelow(360,3,15),firstBelow(560,2,20),
  5*(9+2*10),7*(11+3*12),Math.ceil((5*(10+50)+5*60)/130),Math.ceil((6*(6+31)+4*36)/110),
  62000+(69070-62000)*3/7,42900+(51810-42900)*8/11,550-(2415-2205)/10.5,550+(2205-1890)/10.5,
  20*24/(21-11),60*17/(22-7),12*13/2,15*16/2,320/2**6,480/2**5,1+(75-15)/6,1+(80-10)/10,
  minutes(30000),minutes(10000),1064+(1064-999)*13/5,516+(516-444)*7/4,57*2/9.5,
  6+5*(270*2/12-2*6)/11,8*0.5,7*0.6,159+55*80/10,99+50*120/20,
  570/15,20+6*(972*2/18-2*20)/17,successes(20,2,11),successes(30,1,13.5)
];
for(const t of tasks)assert.equal(t.answer.canonical,String(keys[t.id-1]),'Key '+t.id);
assert(require('../trainers/board-picker-data.json').entries.some(e=>e.href===url));
async function test(browser,width){
  const context=await browser.newContext({viewport:{width,height:820},hasTouch:true,serviceWorkers:'block'});
  try {
    const page=await context.newPage(),errors=[];
    let fail=true,requests=0;
    page.on('pageerror',e=>errors.push(e.message));
    page.setDefaultTimeout(8000);
    await context.route('**/*',route=>{
      const {origin:host,pathname:file}=new URL(route.request().url());
      if(host!==origin)return route.abort();
      if(file===bank){
        requests++;
        if(fail)return route.fulfill({status:503,body:'Unavailable'});
      }
      if(file==='/api/trainer-registry')return route.fulfill({json:{schemaVersion:1,digest:'a'.repeat(64),trainers:[]}});
      const target=path.join(root,file);
      if(!fs.existsSync(target)||!fs.statSync(target).isFile()){
        if(file.includes('task14'))errors.push(file);
        return route.fulfill({status:404,body:''});
      }
      return route.fulfill({path:target});
    });
    await page.goto(origin+url);
    await page.getByRole('button',{name:'Повторить загрузку'}).waitFor();
    assert(await page.isDisabled('#checkBtn'));
    fail=false;
    await page.locator('#newBtn').tap();
    await page.waitForFunction(()=>window.TASK14_BANK?.tasks?.length);
    assert.equal(requests,2);
    const images=await page.evaluate(async tasks=>{
      const $=id=>document.getElementById(id);
      // One typical incorrect result and one condition-specific anchor per task ID.
      const wrong=[49,50,20,117,5,30,7260,4095,64,100,24,35,3,5,49,83,600,366,1010,810,570,520,
        2,4,66,105,10,30,10,7,15,14,13,18,6,22.5,0.5,0.6,440,300,570,54,4,6];
      const anchors=[25,20,640,13,160,240,120,90,16,25,'−7',8,360,560,9,11,130,110,69070,51810,
        2415,1890,20,60,12,15,320,480,75,80,30000,10000,1064,516,'9,5',270,'0,5','0,6',159,99,15,972,11,'13,5'];
      const mode=value=>{
        $('modeSelect').value=value;
        $('modeSelect').dispatchEvent(new Event('change'));
      };
      const seen=new Set();
      let count=0;
      for(let i=0;i<tasks.length;i++){
        const t=tasks.find(t=>t.text===$('taskText').textContent);
        if(!t||seen.has(t.id))throw Error('Missing or repeated task '+t?.id);
        seen.add(t.id);
        if(t.image){
          await $('taskImg').decode();
          if($('taskImg').getAttribute('src')!=='/'+t.image)throw Error(t.image);
          count++;
        }
        if(!$('taskMeta').textContent.includes(t.topic)||$('hintsBox').open)throw Error('Stale state '+t.id);
        $('hintsBox').open=true;
        for(let step=1;step<=3;step++){
          const lines=$('hintList').querySelectorAll('.hintLine');
          if(lines.length!==step || lines[step-1].textContent.length<20 || /undefined|NaN/.test(lines[step-1].textContent))
            throw Error('Invalid hint '+t.id+' step '+step);
          if(step<3)$('hintList').querySelector('button').click();
        }
        if(!$('hintList').textContent.includes(anchors[t.id-1]) || $('hintList').querySelector('button') ||
           document.documentElement.scrollWidth>innerWidth+1)throw Error('Layout or hints '+t.id);
        for(const input of ['', '2/3', '999999', t.answer.canonical+'.0.0', '+-'+t.answer.canonical]){
          $('answerInput').value=input;$('checkBtn').click();
          if($('status').classList.contains('ok'))throw Error('Incorrect acceptance '+t.id);
        }
        const checkWrong=()=>{
          $('answerInput').value=String(wrong[t.id-1]).replace('.',',');
          $('checkBtn').click();
          if(!$('status').classList.contains('bad'))throw Error('Wrong result accepted '+t.id);
          return $('status').textContent;
        };
        const message=checkWrong();
        if(message.length<20 || $('hintList').textContent.includes(message))throw Error('Missing correction '+t.id);
        mode('standard');
        if($('hintList').children.length || $('hintsBox').offsetWidth || $('taskMeta').textContent.includes(t.topic) ||
           checkWrong()!=='Ответ пока не совпал. Попробуй ещё раз.')throw Error('Hint in independent mode '+t.id);
        const decimal=t.answer.canonical;
        $('answerInput').value=decimal+(decimal.includes('.')?'0':',00');
        $('checkBtn').click();
        if(!$('status').classList.contains('ok'))throw Error('Equivalent decimal rejected '+t.id);
        mode('learn');
        $('answerInput').value=t.answer.canonical.replace('.',',').replace('-','−');
        $('checkBtn').click();
        if(!$('status').classList.contains('ok'))throw Error('Bad key '+t.id);
        $('newBtn').click();
      }
      return count;
    },tasks);
    assert.equal(images,6);
    for(const topic of new Set(tasks.map(t=>t.topic))){
      await page.selectOption('#topicSelect',topic);
      assert((await page.innerText('#taskMeta')).includes(topic));
    }
    await page.selectOption('#modeSelect','standard');
    assert(await page.isHidden('#hintsBox'));
    await page.locator('#resetBtn').tap();
    assert(await page.isVisible('#hintsBox'));
    await page.goto(origin+'/trainers/trainer-board.html?trainer='+encodeURIComponent(url));
    const frame=page.frameLocator('#trainerFrame');
    await frame.locator('#taskMeta').filter({hasText:'из 44'}).waitFor();
    const text=await frame.locator('#taskText').textContent();
    await frame.locator('#answerInput').fill(tasks.find(t=>t.text===text).answer.canonical);
    await frame.locator('#answerInput').press('Enter');
    assert(await frame.locator('#status.ok').isVisible());
    assert.deepEqual(errors,[]);
    console.log('PASS',width,'px, 44 tasks, 132 hints, 44 corrections, 6 illustrated, both topics, modes, retry and embedded answer');
  }finally{await context.close();}
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH || process.env.BROWSER_EXECUTABLE_PATH,headless:true});
 try {for(const width of [320,1280])await test(browser,width);}
 finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
