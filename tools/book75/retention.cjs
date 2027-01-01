'use strict';
// Time-separated, real-profile checks on synthetic work only. Launch under flock.
// Browser is closed between observations. Never start a user browser or send HTTP.
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'), {createHash}=require('node:crypto');
const {chromium}=require('playwright-core'), {setTimeout:delay}=require('node:timers/promises');
const [file,directory,mode]=process.argv.slice(2);
assert(['--once','--watch','--quick'].includes(mode));
const root=fs.realpathSync(directory), source=fs.realpathSync(file);
assert(!(fs.statSync(root).mode&0o077),'private test dir required');
const sha=createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const uri=pathToFileURL(source).href;
const cfg=path.join(root,'session.json'), profile=path.join(root,'test-chromium');
const end=Date.parse('2026-12-12T02:37:00Z');
const intervals=[0,5,45,90,135,180]; // real minutes since the seed, never accelerated in --watch
const widths=[390,320,1280,390,768,320];
const simulated=mode==='--quick';
function atomic(name,data){
  fs.writeFileSync(name+'.part',JSON.stringify(data),{mode:0o600});
  fs.renameSync(name+'.part',name);
}
if(!fs.existsSync(cfg)){
  assert.deepEqual(fs.readdirSync(root),[],'new dedicated test directory required');
  fs.mkdirSync(profile,{mode:0o700});
  atomic(cfg,{sha,uri,start:Date.now(),simulated,completed:[]});
}
const session=JSON.parse(fs.readFileSync(cfg));
assert.deepEqual([session.sha,session.uri,session.simulated],[sha,uri,simulated]);
assert.equal(fs.realpathSync(profile),profile);
async function step(i){
  const ctx=await chromium.launchPersistentContext(profile,{headless:true,executablePath:process.env.CHROME75,
    serviceWorkers:'block',viewport:{width:widths[i],height:760}});
  const net=[],errors=[];
  try{
    await ctx.route('**/*',r=>{
      if(r.request().url()===uri)return r.continue();
      net.push(r.request().resourceType());
      return r.abort();
    });
    const page=ctx.pages()[0]||await ctx.newPage();
    page.on('pageerror',e=>errors.push(e.name));
    await page.goto(uri);
    const totals=await page.evaluate(i=>{
      const get=id=>document.getElementById(id);
      const cards=JSON.parse(get('bank').textContent);
      const check=(ok,c,msg)=>{if(!ok)throw new Error(c.key+' '+msg);};
      const enter=number=>{get('answer').value=number;get('form').requestSubmit();};
      let changed=0;
      for(const c of cards){
        get('choose').click();
        document.querySelector('[data-key="'+c.key+'"]').click();
        check(get('title').textContent===c.title,c,'selection');
        const [a,b,d]=c.problems;
        const step=n=>get('step').textContent==='Задание '+n+' из 3';
        const guided=()=>get('feedback').textContent.includes('после тренировки');
        const independent=()=>get('feedback').textContent.includes('первой попытки');
        if(i===0){
          check(step(1),c,'unexpected initial progress');
          if(!get('tip').textContent){enter(a.wrong);changed++;}
          check(get('tip').textContent===c.cue && !get('proof').textContent,c,'incorrect cue');
        }else if(i===1){
          check(step(1) && get('tip').textContent===c.cue && !get('proof').textContent,c,'lost hint');
        }else if(i===2){
          check(step(1),c,'first step');
          if(!guided()){
            check(get('tip').textContent===c.cue,c,'lost error before correction');
            enter(a.answer);changed++;
          }
          check(guided(),c,'assisted work marked solo');
        }else if(i===3){
          if(step(1)){check(guided(),c,'lost guided');get('next').click();}
          check(step(2),c,'second step');
          if(!independent()){enter(b.answer);changed++;}
          check(independent(),c,'lost fresh attempt');
        }else if(i===4){
          if(step(2)){check(independent(),c,'lost solo');get('next').click();}
          check(step(3),c,'third step');
          if(!guided()){get('help').click();enter(d.answer);changed++;}
          check(guided(),c,'help counted as solo');
        }
        if(i>=4)check(!get('summary').hidden && get('summary').textContent.includes('1 из 3'),c,'score');
        check(get('storage').textContent==='',c,'storage unavailable');
      }
      return {cards:cards.length,changed,progress:get('overall').textContent};
    },i);
    assert.equal(totals.cards,75);
    assert.equal(totals.progress,'Самостоятельно '+(i>=3?75:0)+' из 225');
    assert.deepEqual(net,[]);
    assert.deepEqual(errors,[]);
    return totals;
  }finally{await ctx.close();}
}
(async()=>{
  console.log(JSON.stringify({pid:process.pid,sha,mode,start:new Date(session.start),completed:session.completed.length}));
  for(let i=session.completed.length;i<intervals.length;i++){
    const due=session.start+intervals[i]*60000;
    if(!simulated){
      if(due>=end || Date.now()>=end){console.log('window closed');break;}
      if(due>Date.now() && mode==='--once')break;
      if(due>Date.now())await delay(due-Date.now());
      if(Date.now()>=end)break;
    }
    const result=await step(i);
    const event={index:i,pid:process.pid,width:widths[i],finished:new Date().toISOString(),
      ageSeconds:Math.floor((Date.now()-session.start)/1000),...result};
    session.completed.push(event);
    atomic(cfg,session);
    console.log(JSON.stringify(event));
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
