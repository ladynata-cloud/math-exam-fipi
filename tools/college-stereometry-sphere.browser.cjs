'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),catalog='/trainers/college-stereometry/',sphere=catalog+'sphere/';
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'};
// Independently calculated expectations, not extracted from the lesson's key.
const answers=[[['c',1],['c',1],['n',9],['n',14]],[['n',4],['n',12],['n',6],['n',9]],[['c',1],['c',2],['c',1],['n',9]],[['n',36],['n',100],['n',7],['n',9]],[['n',36],['n',288],['n',9],['n',8]],[['n',49],['n',100],['n',15],['n',1728]]];
// Specific next actions independently reviewed for the wrong attempts below.
const actionCues=[["плоская фигура","вне шара","диаметра 18","два радиуса"],["5²","13²","8²","5² − 4²"],["больше радиуса","секущей плоскости","не лежит","точку касания"],["3 в квадрат","диаметр 10","196 на 4","3R"],["3³","диаметр 12","972","2R"],["круг радиуса 7","круга 25","17²","удвой радиус 6"]];
const hintCues=[["точках на поверхности","OM и радиус","двух радиусов","D = 2R"],["центром сечения H","гипотенуза","катет OH","радиус круга сечения"],["d и R","расстояния до самой плоскости","основание перпендикуляра","длине перпендикуляра"],["4πR²","найди радиус","196 на 4","в квадрат"],["4πR³","D / 2","вырази R³","в третьей степени"],["большой круг","в 4 раза","прямоугольный треугольник","диаметру шара"]];
const server=http.createServer((req,res)=>{
  try{
    let f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname));
    if(f!==root&&!f.startsWith(root+path.sep)){res.writeHead(403).end();return;}
    if(fs.statSync(f).isDirectory())f=path.join(f,'index.html');
    const bytes=fs.readFileSync(f);res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);
  }catch{if(!res.headersSent)res.writeHead(404);res.end();}
});
async function run(){
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
  const base='http://127.0.0.1:'+server.address().port;
  let browser;
  try{
    browser=await chromium.launch({headless:true});
    for(const width of [360,768,1280]){
      const context=await browser.newContext({viewport:{width,height:800},reducedMotion:'reduce'});
      const page=await context.newPage(),errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      const el=s=>page.locator(s);
      const progress=async n=>assert.equal(await el('#progressText').textContent(),'Выполнено '+n+' из 24 заданий');
      const layout=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),'horizontal overflow at '+width);
      const choose=async(kind,v)=>{
        if(kind==='c'){await el('[data-choice="'+v+'"]').click();await el('#check').click();}
        else{await el('#ans').fill(String(v));await el('#ans').press('Enter');}
      };
      try{
        assert.equal((await page.goto(base+catalog)).status(),200);
        assert.equal(await el('.course-list .course-card').count(),9);
        assert.match(await el('#vector-practicum + a').textContent(),/90 пошаговых задач[\s\S]*18 на площади, высоты и объёмы[\s\S]*9 задач в зачёте[\s\S]*18 для работы в тетради/);
        await el('.course-list a[href="sphere/"]').click();
        assert.equal(new URL(page.url()).pathname,sphere);
        await progress(0);await layout();assert.equal(await el('#nav button').count(),6);
        const home=el('a[data-mathexam-home-link]');
        assert.equal(await home.getAttribute('href'),'/');
        const size=await home.boundingBox();assert.ok(size&&size.width>=44&&size.height>=44,'home target');
        const labelsApart=async()=>assert.deepEqual(await el('#stage svg text').evaluateAll(nodes=>{
          const collisions=[];
          nodes.forEach((node,i)=>{
            const a=node.getBoundingClientRect();
            for(const other of nodes.slice(i+1)){
              const b=other.getBoundingClientRect();
              if(Math.min(a.right,b.right)>Math.max(a.left,b.left)&&Math.min(a.bottom,b.bottom)>Math.max(a.top,b.top))
                collisions.push([node.textContent,other.textContent]);
            }
          });
          return collisions;
        }),[],'separate diagram labels');
        await el('[data-m="1"]').click();assert.match(await el('#labResult').textContent(),/√16 = 4/);
        await el('#distance').press('Home');assert.match(await el('#observation').textContent(),/большой круг/);
        await el('#distance').press('End');assert.match(await el('#observation').textContent(),/точку/);
        await el('#rad').press('End');await el('#distance').press('End');await el('#distance').press('ArrowLeft');
        await labelsApart();assert.match(await el('#labResult').textContent(),/√23 ≈ 4,796/);
        assert.doesNotMatch(await el('#viz').textContent(),/r = 4,796/);
        await el('#distance').press('Home');await el('#distance').press('ArrowRight');await labelsApart();
        await el('[data-m="2"]').click();await el('#distance').press('End');
        assert.match(await el('#labResult').textContent(),/Общих точек нет/);
        assert.match(await el('#stage .legend').textContent(),/след плоскости/);
        assert.equal(await el('svg [data-right-angle="distance"]').count(),1);
        await labelsApart();
        await el('#distance').press('ArrowLeft');await el('#distance').press('ArrowLeft');
        assert.match(await el('#labResult').textContent(),/касание/);
        assert.equal(await el('svg [data-right-angle="tangent"]').count(),1);
        await el('#practiceBtn').click();let solved=0;
        for(let m=0;m<answers.length;m++){
          await el('[data-m="'+m+'"]').click();
          for(let q=0;q<answers[m].length;q++){
            const [kind,v]=answers[m][q];
            assert.match(await el('#stage .label').textContent(),new RegExp('Задание '+(q+1)+' из 4'));
            await labelsApart();
            if(m===0&&q===0){await el('#check').click();assert.match(await el('#feedback').textContent(),/Выбери или введи/);}
            if(m===0&&q===2){await el('#ans').fill('1e2');await el('#check').click();assert.match(await el('#feedback').textContent(),/Выбери или введи/);await choose('n',18);assert.match(await el('#feedback').textContent(),/18 см — это диаметр, не радиус/);}
            if(m===5&&q===0){await choose('n',196);assert.match(await el('#feedback').textContent(),/для поверхности сферы/);}
            await choose(kind,kind==='c'?(v+1)%3:v+1);
            assert.match(await el('#feedback').textContent(),/Пока неверно/);assert.ok((await el('#feedback').textContent()).includes(actionCues[m][q]),'contextual wrong-answer feedback '+m+'/'+q);await progress(solved);
            await el('#hint').click();assert.match(await el('#feedback').getAttribute('class'),/hint/);
            assert.ok((await el('#feedback').textContent()).trim());
            assert.ok((await el('#feedback').textContent()).includes(hintCues[m][q]),'contextual first hint '+m+'/'+q);
            if(m===2&&q===2){
              assert.equal(await el('svg [data-right-angle="tangent"]').count(),0,'practice must not reveal the answer');
              await el('#solution').click();assert.match(await el('#stage .formula').textContent(),/перпендикулярен/);
              await el('#solution').click();
            }
            await choose(kind,v);assert.match(await el('#feedback').textContent(),/Верно!/);
            assert.equal(await el('#check').isDisabled(),true);await progress(++solved);await layout();
            if(m===0&&q===0){await page.reload();await progress(1);assert.equal(await el('#check').isDisabled(),true);}
            if(q<3){
              await el('#next').click();
              if(m===0&&q===0){await el('#prev').click();assert.equal(await el('#check').isDisabled(),true);await el('#next').click();}
            }else if(m<5){await el('#next').click();assert.match(await el('#stage .label').textContent(),/Задание 1 из 4/);}
          }
        }
        await progress(24);assert.equal(await el('#next').isDisabled(),true);
        await el('[data-m="0"]').click();await el('[data-task="0"]').click();
        await el('#repeat').click();await progress(23);await choose('c',1);await progress(24);
        await el('header a[href="../"]').click();assert.equal(new URL(page.url()).pathname,catalog);
        await el('.course-list a[href="sphere/"]').click();await progress(24);
        page.once('dialog',d=>d.dismiss());await el('#reset').click();await progress(24);
        page.once('dialog',d=>d.accept());await el('#reset').click();await progress(0);
        assert.equal(errors.length,0,errors.join('\n'));
        console.log('PASS '+width+'px: 24 wrong/hint/correct attempts, tangent, central section, persistence, navigation, reset and layout.');
      }finally{await context.close();}
    }
  }finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
