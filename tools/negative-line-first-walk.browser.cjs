'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {createServer} = require('node:http');
const {spawnSync} = require('node:child_process');

const root = path.resolve(process.argv[2] || '.');
const viewports = {keyboard:320,touch:390,mouse:1280,oral:390};
const route = '/trainers/negative-numbers-line.html?seed=fable-a-baseline';
const clean = text => text.replace(/[−–]/g,'-').replace(/\s+/g,' ').trim();
function serve() {
  const types={'.js':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json'};
  const server=createServer((req,res)=>{
    const relative=decodeURIComponent(new URL(req.url,'http://local').pathname).slice(1), filename=path.resolve(root,relative);
    if(!filename.startsWith(root+path.sep)||!fs.existsSync(filename)||!fs.statSync(filename).isFile())return res.writeHead(404).end();
    res.writeHead(200,{'Content-Type':(types[path.extname(filename)]||'application/octet-stream')+'; charset=utf-8'});fs.createReadStream(filename).pipe(res);
  });
  return new Promise(resolve=>server.listen(0,'127.0.0.1',()=>resolve({server,origin:'http://127.0.0.1:'+server.address().port})));
}
// Small-memory local execution uses the same assertions and native browser input.
async function launchCompact(opts) {
  const {spawn}=require('node:child_process'), os=require('node:os');
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'walk-qa-'));
  const proc=spawn(opts.executablePath,['--no-sandbox','--single-process','--no-zygote','--disable-gpu','--disable-software-rasterizer','--js-flags=--max-old-space-size=72','--remote-debugging-port=0','--user-data-dir='+dir,'about:blank'],{stdio:['ignore','ignore','pipe']});
  const ws=await new Promise((resolve,reject)=>{proc.once('exit',(c,s)=>reject(Error('Chromium exited '+s)));proc.stderr.on('data',chunk=>{const m=String(chunk).match(/DevTools listening on (ws:\/\/\S+)/);if(m)resolve(m[1]);});});
  const list=await (await fetch(ws.replace('ws:','http:').split('/devtools/')[0]+'/json/list')).json();
  const socket=new WebSocket(list[0].webSocketDebuggerUrl);await new Promise((r,j)=>{socket.onopen=r;socket.onerror=j;});
  let seq=0;const pending=new Map(), callbacks=new Map();
  function call(method,params={}){return new Promise((resolve,reject)=>{if(socket.readyState!==1)return reject(Error('Chromium CDP closed'));const id=++seq;pending.set(id,{resolve,reject});socket.send(JSON.stringify({id,method,params}));});}
  socket.onmessage=event=>{const x=JSON.parse(event.data);if(x.id){const p=pending.get(x.id);if(p){pending.delete(x.id);if(x.error)p.reject(Error(x.error.message));else p.resolve(x.result);}}
    else if(x.method==='Runtime.exceptionThrown') callbacks.get('pageerror')?.(Error(x.params.exceptionDetails.exception?.description||x.params.exceptionDetails.text));
    else if(x.method==='Network.requestWillBeSent')callbacks.get('request')?.({url:()=>x.params.request.url});};
  socket.onclose=()=>{for(const p of pending.values())p.reject(Error('Chromium CDP disconnected'));pending.clear();};
  async function evalJS(expression){const result=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(result.exceptionDetails)throw Error(result.exceptionDetails.exception?.description||result.exceptionDetails.text);return result.result.value;}
  const delay=ms=>new Promise(r=>setTimeout(r,ms));
  await call('Runtime.enable');await call('Network.enable');await call('Page.enable');
  async function key(k){const info={Enter:[13,'Enter'],Space:[32,'Space'],Tab:[9,'Tab'],ArrowLeft:[37,'ArrowLeft'],ArrowRight:[39,'ArrowRight']}[k];assert(info);
    for(const type of ['keyDown','keyUp'])await call('Input.dispatchKeyEvent',{type,key:k==='Space'?' ':k,code:info[1],windowsVirtualKeyCode:info[0],nativeVirtualKeyCode:info[0],...(type==='keyDown'&&['Enter','Space'].includes(k)?{text:k==='Enter'?'\r':' ',unmodifiedText:k==='Enter'?'\r':' '}: {})});}
  function locator(selector,i=0){
    const visible=selector.includes(':visible');const sel=selector.replace(/:visible/g,'');
    const es='Array.from(document.querySelectorAll('+JSON.stringify(sel)+'))'+(visible?'.filter(e=>e.getClientRects().length)':'');
    const e='('+es+')['+i+']', op=expr=>evalJS('(()=>{const e='+e+';return '+expr+'})()');
    const box=()=>op("(()=>{if(!e||!e.getClientRects().length)return null;e.scrollIntoView({block:'center',inline:'nearest'});const r=e.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height}})()");
    async function click(touch){const r=await box();assert(r,'Missing action '+sel);const x=r.x+r.width/2,y=r.y+r.height/2;
      if(touch){await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
      else {await call('Input.dispatchMouseEvent',{type:'mousePressed',x,y,button:'left',clickCount:1});await call('Input.dispatchMouseEvent',{type:'mouseReleased',x,y,button:'left',clickCount:1});}}
    return {locator:more=>locator(sel+' '+more),nth:n=>locator(sel,n),count:()=>evalJS(es+'.length'),isVisible:()=>op('!!(e&&e.getClientRects().length)'),isEnabled:()=>op('!!e&&!e.disabled'),isEditable:()=>op('!!e&&!e.disabled&&!e.readOnly'),getAttribute:a=>op('e.getAttribute('+JSON.stringify(a)+')'),innerText:()=>op('e.innerText||e.textContent'),inputValue:()=>op('e.value'),evaluate:fn=>op('('+fn.toString()+')(e)'),boundingBox:box,click:()=>click(false),tap:()=>click(true),press:async k=>{await op('e.focus()');await key(k);},
      fill:async v=>{await op('(()=>{e.focus();e.select()})()');if(v)await call('Input.insertText',{text:String(v)});else await op("(()=>{e.value='';e.dispatchEvent(new Event('input',{bubbles:true}))})()");},
      dispatchEvent:type=>op('e.dispatchEvent(new Event('+JSON.stringify(type)+',{bubbles:true,cancelable:true}))')};
  }
  async function navigate(url){await evalJS("document.documentElement.dataset.beforeWalkQa='outgoing'");await call(url?'Page.navigate':'Page.reload',url?{url}:{});for(let i=0;i<140;i++){try{if(await evalJS("document.readyState==='complete'&&!document.documentElement.dataset.beforeWalkQa&&typeof window.getBoardTrainerState==='function'"))return;}catch{}await delay(25);}throw Error('Navigation timed out');}
  const listen=(name,fn)=>callbacks.set(name,fn);
  const page={locator,evaluate:fn=>evalJS('('+fn.toString()+')()'),on:listen,setDefaultTimeout:()=>{},keyboard:{press:key},goto:navigate,reload:()=>navigate(null)};
  return {newContext:async o=>{await call('Emulation.setDeviceMetricsOverride',{width:o.viewport.width,height:o.viewport.height,deviceScaleFactor:1,mobile:false});await call('Emulation.setTouchEmulationEnabled',{enabled:o.hasTouch});return {newPage:async()=>page,on:listen};},
    close:async()=>{socket.close();proc.kill();await new Promise(r=>{if(proc.exitCode!==null||proc.signalCode!==null)r();else proc.once('exit',r);});fs.rmSync(dir,{recursive:true,force:true});}};
}
async function scenario(device) {
  const local=await serve();
  let browser;
  try {
  const chromium = process.env.WALK_QA_CDP ? {launch: launchCompact} : require('playwright').chromium;
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:process.env.WALK_QA_SMALL?['--disable-gpu','--no-zygote','--single-process','--disable-software-rasterizer','--js-flags=--max-old-space-size=96']:['--disable-gpu']});
    const ctx=await browser.newContext({viewport:{width:viewports[device]||390,height:830},hasTouch:['touch','baseline','oral'].includes(device),reducedMotion:'reduce',serviceWorkers:'block'});
    const page=await ctx.newPage();page.setDefaultTimeout(5000);
    const errors=[],external=[];
    page.on('pageerror',e=>errors.push(e.message));ctx.on('request',r=>{const u=r.url();if(/^https?:/.test(u)&&new URL(u).origin!==local.origin)external.push(u);});
    await page.goto(local.origin+route);
    const native=()=>page.evaluate(()=>getBoardTrainerState());
    const rows=()=>page.evaluate(()=>[document.querySelector('#sTotal').textContent,document.querySelector('#sRight').textContent,document.querySelector('#history').textContent]);
    const current=await native();assert.equal(current.phase,'start');
    assert.equal(await page.locator('#svg g.pt').count(),21);
    const oldPoint=n=>page.locator('#svg g.pt').nth(n+10);
    await oldPoint(current.task.a).click();await oldPoint(current.task.res).click();
    await page.locator('#ans').fill(String(current.task.res));await page.locator('#check').click();
    const saved=await rows();assert.deepEqual(saved.slice(0,2),['1','1']);
    assert.equal((await native()).phase,'done');
    if(device==='baseline'){assert.equal(await page.locator('#walk-start').count(),0);console.log(JSON.stringify({original:current.task,nativePoints:21,nativeRight:1,walkStart:false}));return;}
    const panel=page.locator('#walk-lesson'), launch=page.locator('#walk-start');
    const q=sel=>panel.locator(sel);
    const at=n=>q('[data-walk-number="'+n+'"]');
    const right=q('[data-walk-right]'), left=q('[data-walk-left]'), next=q('[data-walk-next]');
    const feedback=q('[data-walk-feedback]'), position=q('[data-walk-position]'), form=q('[data-walk-form]'), field=form.locator('input');
    const tally=q('[data-walk-tally]'), hint=q('[data-walk-hint]');
    const act=async l=>{
      assert(await l.isVisible(),await l.evaluate(e=>JSON.stringify({element:e?.outerHTML.slice(0,160),hidden:e?.closest('[hidden]')?.id,display:e?getComputedStyle(e).display:null,active:document.activeElement?.id,root:document.querySelector('#walk-lesson').hidden,launched:document.querySelector('#walk-start').getAttribute('aria-expanded')})));
      if(device==='touch'||device==='oral')await l.tap();
      else if(device==='mouse')await l.click();
      else{
        for(let i=0;i<170&&!await l.evaluate(x=>x===document.activeElement);i++)await page.keyboard.press('Tab');
        assert(await l.evaluate(x=>x===document.activeElement),'Control not reachable with Tab');
        await page.keyboard.press('Enter');
      }
    };
    const say=async l=>clean(await l.innerText());
    const here=async n=>assert.match(await say(position),new RegExp('(?:^|[^\\d-])'+n+'(?:[^\\d]|$)'),'Actual coordinate '+n);
    const counts=async(a,b)=>{
      const t=await say(tally);
      for(const [name,value] of [['Самостоятельно',a],['С помощью',b]]){
        const m=t.match(new RegExp(name+'\\s*[:–—-]?\\s*(\\d+)','iu'));
        assert(m&&Number(m[1])===value,name+' expected '+value+' in '+t);
      }
    };
    const submit=async value=>{
      await field.fill(value);
      if(device==='keyboard')await field.press('Enter');else await act(q('[data-walk-check]'));
    };
    const open=async()=>{if(!await panel.isVisible())await act(launch);};
    const initialBoard=await native();
    await open();
    assert.equal(await next.isVisible()&&await next.isEnabled(),false);
    for(const n of [-1,0,1])assert.equal(await at(n).getAttribute('data-walk-visited'),'false');
    await act(at(-3));await here(-3);
    await act(left);await here(-4);
    assert.match(await say(feedback),/лев|направ|верни|возврат|прибав/i);
    assert.equal(await next.isVisible()&&await next.isEnabled(),false);
    await act(right);await here(-3);
    for(const n of [-2,-1,0,1,2]){await act(right);await here(n);}
    for(const n of [-1,0,1]){assert(await at(n).isVisible());assert.equal(await at(n).getAttribute('data-walk-visited'),'true','Visited point has no mark '+n);}
    const tickCenters=[];
    for(const n of [-2,-1,0,1,2]){const box=await at(n).boundingBox();assert(box&&box.width>0&&box.height>0);tickCenters.push(box.x+box.width/2);}
    for(let i=1;i<tickCenters.length;i++)assert(tickCenters[i]>tickCenters[i-1], 'Coordinates do not increase to the right');
    await counts(0,1);await act(next);
    assert(await form.isVisible());assert.equal(await field.inputValue(),'');
    const prompt=await say(form);assert.match(prompt,/-\s*4/);assert.match(prompt,/7/);
    assert.doesNotMatch(prompt,/(?:=|ответ\s*[:—-])\s*3(?:\D|$)/iu);assert.equal(await q('[data-walk-number]:visible').count(),0);
    await submit('');await counts(0,1);
    if(device==='touch'){
      await submit('-11');
      const text=await say(form);assert.doesNotMatch(text,/(?:=|ответ\s*[:—-])\s*3(?:\D|$)/iu);assert(await field.isEditable());await counts(0,1);
      await field.fill('1');
      assert.deepEqual(await native(),initialBoard);
      await page.reload();await open();assert(await form.isVisible());assert.equal(await field.inputValue(),'1');
    }else if(device==='mouse'){
      await act(hint);assert(await field.isEditable());await counts(0,1);
    }
    if(device==='oral') {
      const oral=q('[data-walk-oral]'), reveal=q('[data-walk-oral-reveal]');
      await act(oral);
      assert.match(await say(panel),/назови|скажи|произнеси|вслух/iu);
      assert.doesNotMatch(await say(form),/(?:ответ\s*[:—-]|=)\s*3(?:\D|$)/iu);
      await counts(0,1);
      await act(reveal);
      const after=await say(panel);assert.match(after,/(?:ответ|=|получается|получится|будет)\s*[:—-]?\s*3(?:\D|$)/iu);
      assert.match(after,/самопровер|устн/iu);
      const raw=await say(tally);assert.match(raw,/Самостоятельно\s*[:–—-]?\s*0/iu);
      const savedTally=await say(tally);
      if(await reveal.isVisible()&&await reveal.isEnabled())await act(reveal);
      assert.equal(await say(tally),savedTally);
      await page.reload();await open();assert.equal(await say(tally),savedTally);assert.deepEqual(await rows(),saved);
      console.log(JSON.stringify({device,width:viewports[device],selfCheck:'oral prediction then explicit reveal',tally:savedTally,reload:true}));return;
    }
    await submit(device==='keyboard'?'6/2':'3');
    const finished=device==='keyboard'?[1,1]:[0,2];
    await counts(...finished);await form.dispatchEvent('submit');await counts(...finished);assert.deepEqual(await rows(),saved);
    if(device!=='touch')assert.deepEqual(await native(),initialBoard);
    await page.reload();await open();await counts(...finished);assert.deepEqual(await rows(),saved);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    if(device==='keyboard'){
      await page.goto(local.origin+route+'&groupLesson=1');
      assert.equal(await launch.isVisible(),false,'Optional scene is active in the group room');
      assert.equal(await panel.isVisible(),false);
      assert.equal((await native()).phase,'start');assert.equal(await page.locator('#sTotal').innerText(),'0');
      await page.goto(local.origin+route);await open();await counts(...finished);assert.deepEqual(await rows(),saved);
    }
    assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
    console.log(JSON.stringify({device,width:viewports[device],walk:[-3,-4,-3,-2,-1,0,1,2],transfer:'-4+7=3',tally:finished,reload:true,nativeStats:saved.slice(0,2)}));
  }finally{if(browser)await browser.close();await new Promise(r=>local.server.close(r));}
}
(async()=>{
 if(process.env.WALK_QA_MODE){await scenario(process.env.WALK_QA_MODE);return;}
 for(const device of Object.keys(viewports)){
   const p=spawnSync(process.execPath,[__filename,root],{env:{...process.env,WALK_QA_MODE:device},stdio:'inherit',timeout:30000});
   if(p.status!==0)throw new Error(device+' failed: '+(p.signal||p.status));
 }
})().catch(e=>{console.error(e.stack||e);process.exitCode=1;});
