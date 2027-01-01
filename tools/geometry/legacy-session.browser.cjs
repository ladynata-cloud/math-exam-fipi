// Run from the checkout after build_site.py. Playwright + local Chromium.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');

const root=path.resolve(__dirname,'../..');
const trainers=fs.readdirSync(path.join(root,'geometry-course/trainers')).filter(n=>/^ch.*\.html$/.test(n));
const server=http.createServer((req,res)=>{
  const file=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);
  if(!file.startsWith(root+path.sep))return res.writeHead(403).end();
  fs.readFile(file,(err,data)=>{
    if(err)return res.writeHead(404).end();
    const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json'};
    res.setHeader('Content-Type',(mime[path.extname(file)]||'application/octet-stream')+'; charset=UTF-8');
    res.end(data);
  });
});
async function test(browser){
  const origin='http://127.0.0.1:'+server.address().port;
  const base=origin+'/geometry-course/';
  const errors=[];
  const page=await browser.newPage({viewport:{width:390,height:700}});
  page.on('pageerror',err=>errors.push(page.url()+': '+err.message));
  await page.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
  await page.addInitScript(()=>{
    window.clipped={};
    const original=CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText=function(text,x,y,maxWidth){
      const width=Math.min(maxWidth||Infinity,this.measureText(text).width);
      const left=x-({center:width/2,right:width,end:width}[this.textAlign]||0);
      if(left<11.99||left+width>this.canvas.width-11.99)window.clipped[text]=[left,left+width];
      return original.apply(this,arguments);
    };
  });
  const visit=async key=>{
    const file=trainers.find(t=>t.startsWith(key));
    assert.ok(file,key);
    await page.goto(base+'trainers/'+file,{waitUntil:'domcontentloaded'});
  };
  assert.equal(trainers.length,70);
  for(const [i,file] of trainers.entries()){
    await visit(file);
    if((i+1)%10===0)console.log(i+1, 'of',trainers.length);
    const info=await page.evaluate(()=>({
      width:document.body.scrollWidth,
      lesson:document.querySelector('a.back[data-lesson]')?.pathname,
      first:Math.min(...Array.from(document.querySelectorAll('.app button:enabled,.app input:enabled'))
        .map(b=>b.getBoundingClientRect()).filter(r=>r.height).map(r=>r.bottom)),
      clipped:window.clipped
    }));
    assert.ok(info.lesson&&fs.existsSync(path.join(root,info.lesson)),file+' lesson: '+info.lesson);
    assert.ok(info.width<=390&&info.first<=690,file+' '+JSON.stringify(info));
    assert.deepEqual(info.clipped,{},file+' '+JSON.stringify(info.clipped));
  }
  console.log('70 trainers, mobile controls, canvas labels and lesson links OK');
  for(const key of ['ch4-p1-t6','ch4-p2-t8','ch4-p3-t9']){
    await visit(key);
    for(const success of [false,true]){
      const state=await page.evaluate(({success,last})=>{
        if(success)restart();
        for(let i=0;i<(last?TOTAL:NQ);i++){
          const q=last?quiz[idx]:cur;
          if((last?q.type:q.kind)==='num'){
            const submit=last?gradeNum:checkNum;
            submit(success?q.answer:-123);
            if(!success){
              if(results.length!==i)throw Error('No numeric retry');
              submit(-123);
            }
          }else{
            const correct=b=>last?b.textContent===q.correct:q.opts.some(o=>o.ok&&o.t===b.textContent);
            const buttons=Array.from(document.querySelectorAll('#opts button'));
            const selected=buttons.find(b=>correct(b)===success);
            selected.click();
            if(!success){
              if(!selected.disabled||buttons.filter(b=>b.disabled).length!==1||results.length!==i||
                document.querySelector('.correct-reveal,#opts .correct')||
                document.querySelector(last?'#solve':'#solbox').style.display!=='none')throw Error('First wrong choice revealed solution');
              // A binary question has only the assisted answer left.
              (buttons.find(b=>!b.disabled&&!correct(b))||buttons.find(correct)).click();
            }
          }
          if(results.length!==i+1)throw Error('Missing score');
          if(last)nextQ();else nextTask();
        }
        return lS();
      },{success,last:key==='ch4-p3-t9'});
      assert.equal(state.completed,true,key);
      assert.equal(state.passed,success,key);
      assert.equal(state.green,success?state.total:0,key);
    }
  }
  await visit('ch4-p3-t8');
  const generator=await page.evaluate(()=>{
    for(let i=0;i<TOTAL;i++){showSolution();nextProblem();}
    return lS();
  });
  assert.equal(generator.completed,true);
  assert.equal(generator.passed,false);
  assert.equal(generator.green,0);
  console.log('Failed, passed and revealed runs OK');
  const reverse=[
    ['ch2-constr-perp-bisector',()=>{tryArc(ptByName('B'),180,true);tryArc(ptByName('A'),0,false);tryLine('Q','P');return [perpBisectorOK(),mistakes];}],
    ['ch2-constr-angle-bisector',()=>{tryArc(ptByName('O'),95,true);tryArc(ptByName('B'),95,true);tryArc(ptByName('A'),0,false);tryLine('C','O');return [bisectorOK(),mistakes];}],
    ['ch2-constr-perpendicular-point',()=>{tryArc(ptByName('P'),182,true);tryArc(ptByName('B'),145,true);tryArc(ptByName('A'),0,false);tryLine('P','Q');return [perpOK(),mistakes];}],
    ['ch2-constr-copy-angle',()=>{tryArc(ptByName('O2'),90,true);tryArc(ptByName('O'),0,false);takeSpan('B','A');tryArc(ptByName('C'),0,false);tryLine('D','O2');return [copyAngleOK(),mistakes];}],
    ['ch4-p4-t3',()=>{analyzeOk();tryArc(ptByName('B'),L2);tryArc(ptByName('A'),L3);tryLine('C','B');tryLine('A','C');return [triangleOK(),mistakes];}],
    ['ch4-p4-t4',()=>{
      analyzeOk();selectTool('compass');tryArc(ptByName('O'),88,true);tryArc(ptByName('A'),0,false);
      takeSpan('D','E');tryArc(ptByName('F'),0,false);tryLine('A','G');
      takeSpan('P2','Q2');tryArc(ptByName('A'),0,false);takeSpan('P1','Q1');tryArc(ptByName('A'),0,false);
      tryLine('B','C');return [triangleOK(),mistakes];
    }]
  ];
  for(const [key,build] of reverse){
    await visit(key);
    assert.deepEqual(await page.evaluate(build),[true,0],key);
  }
  console.log('Six constructions in reverse order OK');
  const fields={givens:'Дано',reasons:'<b>Мой ход решения</b>',conclusion:'Что и требовалось доказать.'};
  for(const [key,value] of Object.entries(fields))await page.fill('#geometry7-'+key,value);
  await page.reload();
  for(const [key,value] of Object.entries(fields))assert.equal(await page.inputValue('#geometry7-'+key),value);
  await page.goto(base+'legacy7.html');
  const code=await page.evaluate(()=>makeCode('Иван <b>',Array.from({length:70},(_,i)=>i<2?i+1:0)));
  await page.goto(base+'teacher-atlas.html');
  const data=await page.evaluate(()=>{
    const d=GeoStore.open(CATALOG.map(c=>c.id)).export();
    d.units[CATALOG[0].id]={written:'Доказательство в Атласе',attempts:1};
    return d;
  });
  assert.deepEqual(data.legacy['ch4-p4-t4-construct-two-sides-angle'].written,fields);
  await page.locator('#report-files').setInputFiles({name:'geometry-progress.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});
  await page.waitForFunction(()=>document.querySelector('#reports').textContent||document.querySelector('#report-error').textContent);
  assert.equal(await page.textContent('#report-error'),'');
  assert.match(await page.textContent('#reports'),/Доказательство в Атласе/);
  assert.match(await page.textContent('#reports'),/<b>Мой ход решения<\/b>/);
  await page.locator('details:has(#codes) summary').click();
  await page.fill('#codes',code);
  await page.click('#add-codes');
  assert.equal(await page.textContent('#report-error'),'');
  const reports=await page.textContent('#reports');
  assert.match(reports,/Иван <b>/);
  assert.match(reports,/Где класс буксует/);
  assert.match(reports,/зачтено 1 из 70/);
  const oldReport={geoReport:1,name:'Софья',journal:data.legacy};
  await page.locator('#report-files').setInputFiles({name:'otchet.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(oldReport))});
  await page.waitForFunction(()=>document.querySelector('#reports').textContent.includes('Софья'));
  assert.equal(await page.textContent('#report-error'),'');
  await page.fill('#codes','GEO1.70.broken.code');
  await page.click('#add-codes');
  assert.ok(await page.textContent('#report-error'));
  await page.click('#clear-reports');
  assert.equal(await page.textContent('#reports'),'');
  assert.deepEqual(errors,[]);
  console.log('Proof persistence, GeoStore JSON and GEO1 teacher reports OK');
}
server.listen(0,'127.0.0.1',async()=>{
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.GEOMETRY_CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']});
    await test(browser);
  }catch(err){console.error(err);process.exitCode=1;}
  finally{await browser?.close();server.close();}
});
