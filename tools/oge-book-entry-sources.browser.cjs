'use strict';
// Actual source pages served from the checkout. No synthetic destination fixture.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium}=require('playwright');
const {isActive,loadEntries,directEntries}=require('./oge-book-entry-pilot.cjs');
const root=path.resolve(__dirname,'..');
const record=JSON.parse(fs.readFileSync(path.join(root,'docs/reports/oge-published-20261118-links.json')));
const active=isActive(root),aliases=loadEntries(root),direct=directEntries(record);
const directRules=[["радиус|касательная",null],["вписанный угол",null],["признака|трёх элементов",null],["огэ по математике",null],["округляем и прикидываем","#estimate-answer"],["графики функций",null],["уравнения",null],["округление чисел","#place"],["округление чисел","#place","1"],["округление чисел","#place","2"]];
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.pdf':'application/pdf','.gif':'image/gif','.woff2':'font/woff2'};
(async()=>{
 const server=http.createServer((req,res)=>{
  try{
   const url=new URL(req.url,'http://localhost');
   let name=decodeURIComponent(url.pathname).replace(/^\/+/,'');
   if(name.split('/').some(p=>p==='..'||p.startsWith('.'))){res.writeHead(403);return res.end();}
   let file=path.join(root,name);
   if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,'index.html');
   if(!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end();}
   res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});fs.createReadStream(file).pipe(res);
  }catch(err){res.writeHead(500);res.end();}
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin='http://127.0.0.1:'+server.address().port;
 const jobs=[...aliases.map(e=>({e,width:390})),...direct.flatMap((e,i)=>[320,390,1280].map(width=>({e,width,rule:directRules[i]})))];
 const results=[];
 let browser,cursor=0;
 try{
  browser=await chromium.launch({headless:true});
  async function worker(){
   while(cursor<jobs.length){
    const {e,width,rule}=jobs[cursor++];
    const context=await browser.newContext({viewport:{width,height:850}});
    await context.route('**/*',route=>{const url=route.request().url();return url.startsWith(origin+'/')||/^(data|blob):/.test(url)?route.continue():route.abort();});
    const page=await context.newPage(),errors=[],missing=[];
    page.on('pageerror',err=>errors.push(err.message));
    page.on('response',response=>{if(response.url().startsWith(origin+'/')&&response.status()>=400)missing.push({url:response.url().replace(origin,''),status:response.status(),type:response.request().resourceType()});});
    const result={id:e.id??null,expected:e.current,width,bookTitle:e.title,pass:false};
    const documents=[];
    page.on('request',req=>{
     if(req.isNavigationRequest() && req.frame()===page.mainFrame())documents.push(req.url());
    });
    try{
     const response=await page.goto(origin+(e.id?e.printed:e.current),{waitUntil:'domcontentloaded',timeout:15000});
     assert(response&&response.ok(),'Entry HTTP');
     if(e.id&&!active){
      const frozen=e.id==='56'?'/book/oge/2026-10-31/v2/trainers/oge13-inequalities-series.html':
       e.archived+(['06','12'].includes(e.id)?'?v=1':'');
      await page.waitForURL(origin+frozen);
      await page.waitForFunction(()=>window.MathExamBookEdition && document.querySelector('.book-edition-note'));
      assert.deepEqual(documents,[origin+e.printed,origin+e.archived,...(e.id==='56'?[origin+frozen]:[])],'Exact redirect chain');
      assert.equal(page.url(),origin+frozen,'Restored archive');
      assert((await page.title()).trim(),'Empty archive title');
      result.restored=frozen;
      const current=await page.goto(origin+e.current,{waitUntil:'domcontentloaded',timeout:15000});
      assert(current&&current.ok(),'Current exercise HTTP');
     }else if(e.id){
      assert.equal(await page.locator('h1').textContent(),e.title);
      assert.equal(await page.locator('#practice').getAttribute('href'),e.current);
      assert.equal(await page.locator('#archive').getAttribute('href'),e.archived);
      await page.locator('#practice').click();
      await page.waitForURL(origin+e.current+((e.id==='06'||e.id==='12')?'?v=1':''));
     }
     await page.waitForFunction(()=>document.body&&document.body.innerText.trim().length>=50,{},{timeout:10000});
     const actual=new URL(page.url());
     assert.equal(actual.origin,origin);
     // These two trainers intentionally choose their first variant in the URL.
     // This is an exact per-entry allowlist, not a generic query exception.
     const expectedFinal=(e.id==='06'||e.id==='12')?e.current+'?v=1':e.current;
     assert.equal(actual.pathname+actual.search+actual.hash,expectedFinal,'Unexpected destination');
     result.title=await page.title();
     result.heading=await page.locator('h1:visible').first().count()?await page.locator('h1:visible').first().textContent():null;
     assert(result.title.trim()&&!/404|not found/i.test(result.title),'Missing title');
     if(rule){
      assert(new RegExp(rule[0],'iu').test(result.title+' '+(result.heading??'')),'Wrong direct topic');
      if(rule[1]==='#place'){
       // First exercise, not the collapsed options menu, is the useful screen.
       assert(await page.locator('#prompt').isVisible());
       assert(await page.locator('#ans').isVisible());
       assert(await page.locator('#digits button[data-i]').count()>=2);
       if(rule[2]){
        assert.equal(await page.locator('#place').inputValue(),rule[2]);
        assert.match(await page.locator('#prompt').textContent(),rule[2]==='1'?/до десятков$/:/до сотен$/);
       }
       await page.locator('#rounding-options summary').click();
       assert(await page.locator('#place').isVisible());
       if(!rule[2]){
        await page.locator('#place').selectOption('2');
        assert.match(await page.locator('#prompt').textContent(),/до сотен$/);
       }
       await page.locator('#rounding-options summary').click();
       async function solveRounding({mistake=false,hint=false}={}){
        const prompt=await page.locator('#prompt').textContent();
        const m=prompt.match(/^Округли число (\d+) до (десятков|сотен)$/);
        assert(m,'Unexpected rounding exercise');
        const p=m[2]==='десятков'?1:2,n=Number(m[1]),at=m[1].length-1-p;
        const digit=i=>page.locator('#digits button[data-i="'+i+'"]');
        if(mistake){
         await digit(at+1).click();
         assert.match(await page.locator('#fb').textContent(),/Нужна цифра/);
        }
        if(hint){
         await page.locator('#hint').click();
         assert.match(await page.locator('#fb').textContent(),/Нажми на синюю цифру/);
        }
        await digit(at).click();await digit(at+1).click();
        await page.locator(Number(m[1][at+1])>=5?'#up':'#keep').click();
        const expected=Math.floor((n+10**p/2)/10**p)*10**p;
        if(mistake){
         await page.locator('#ans').fill(String(expected+1));
         await page.locator('#check').click();
         assert.match(await page.locator('#fb').textContent(),/Пока не получилось/);
        }
        await page.locator('#ans').fill(String(expected));
        await page.locator('#check').click();
        assert.match(await page.locator('#fb').textContent(),/Верно/);
        if(hint&&!mistake)assert.match(await page.locator('#fb').textContent(),/Решено с подсказкой/);
        await page.locator('#next').click();
        assert.notEqual(await page.locator('#prompt').textContent(),prompt);
       }
       await solveRounding({mistake:true,hint:true});
       await solveRounding({hint:true});
       assert.equal(await page.locator('#total').textContent(),'2');
       assert.equal(await page.locator('#right').textContent(),'0','Hints do not count as independent success');
       await solveRounding();
       assert.equal(await page.locator('#right').textContent(),'1','Unassisted success is counted on the next example');
       await page.reload({waitUntil:'domcontentloaded'});
       assert.equal(await page.locator('#total').textContent(),'3','Retained progress');
       assert.equal(await page.locator('#right').textContent(),'1','Retained independent progress');
       if(rule[2])assert.equal(await page.locator('#place').inputValue(),rule[2]);
       result.interaction='wrong digit and answer, hint-only success, independent success, next, retained progress';
      }else if(rule[1])assert(await page.locator(rule[1]).isVisible(),'Missing direct control');
     }
     // Preserve evidence of script/network problems; don't silently call them PASS.
     assert.deepEqual(errors,[],'Page errors');
     assert.deepEqual(missing.filter(x=>['document','script','stylesheet'].includes(x.type)),[],'Missing core resources');
     result.pass=true;
    }catch(err){result.error=String(err.message??err);}
    finally{result.errors=errors;result.missing=missing;result.actual=page.url().replace(origin,'');results.push(result);await context.close();}
   }
  }
  await Promise.all(Array.from({length:4},worker));
 }finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
 const out=path.join(root,'artifacts','oge-book-entry-sources');
 fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({scope:'Actual source first-screen smoke, not complete exercise interaction; external services blocked',entries:75,scenarios:jobs.length,passed:results.filter(r=>r.pass).length,results},null,2));
 const failed=results.filter(r=>!r.pass);console.log(JSON.stringify({status:failed.length?'FAIL':'PASS',scenarios:results.length,failed:failed.length,examples:failed.slice(0,15)}));
 if(failed.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});
