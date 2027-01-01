// Browser acceptance of the teacher site-building course and local starter kit.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const {pathToFileURL}=require('node:url');
async function verifyTeacherSiteBuilding(browser,artifactDir){
  const origin='http://127.0.0.1:8765', route='/pedagogam/site-building/';
  const out=path.join(artifactDir,'site-building');fs.mkdirSync(out,{recursive:true});
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'mathexam-site-starter-'));
  const context=await browser.newContext({acceptDownloads:true});
  const errors=[],external=[];let assertions=0;
  const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
  function check(ok,message){assert.ok(ok,message);assertions++}
  const samples=[
    ['/pedagogam/site-building/starter-index.txt','index.html'],
    ['/downloads/trainers/rounding-stepwise/rounding-stepwise.html','rounding-stepwise.html'],
    ['/downloads/trainers/simple-equations-stepwise/simple-equations-stepwise.html','simple-equations-stepwise.html']
  ];
  try{
    await context.route('**/*',async r=>{const u=new URL(r.request().url());if(u.origin===origin)return r.continue();if(page.url().startsWith(origin+route))external.push(u.origin);return r.abort()});
    for(const width of [320,390,1280]){
      await page.setViewportSize({width,height:900});
      const resp=await page.goto(origin+route);check(resp&&resp.ok(),'Course HTTP '+width);
      check(await page.locator('details.lesson').count()===6,'Six lessons');
      check(await page.locator('details.lesson textarea').count()===6,'Six course prompts (excluding the shared navigator)');
      for(let i=1;i<=6;i++)check(await page.locator('#lesson-'+i+' textarea#prompt-'+i).count()===1,'Exactly one labelled course prompt '+i);
      for(let i=1;i<=6;i++){
        await page.locator('a[href="#lesson-'+i+'"]').click();
        await page.waitForFunction(i=>document.getElementById('lesson-'+i).open,i);
        check(await page.locator('#lesson-'+i+' textarea').isVisible(),'Prompt visible '+i);
      }
      check(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Expanded layout '+width);
      await page.screenshot({path:path.join(out,'course-'+width+'.png')});
    }
    for(const [href,name] of samples){
      const locator=page.locator('a[href="'+href+'"][download]').first();
      const [download]=await Promise.all([page.waitForEvent('download'),locator.click()]);
      check(await download.failure()===null,'Download '+name);
      check(download.suggestedFilename()===name,'Filename '+name);
      await download.saveAs(path.join(tmp,name));
      check(fs.readFileSync(path.join(tmp,name)).equals(fs.readFileSync(href.slice(1))),'Downloaded bytes '+name);
    }
    check(await page.locator('a[data-mathexam-home-link][href="/"]').count()===1,'Standard home');
    for(const href of await page.locator('a[href^="/"]').evaluateAll(a=>[...new Set(a.map(x=>x.getAttribute('href')))])){
      const response=await page.request.get(origin+href);check(response.ok(),'Internal link '+href);
    }
    check(external.length===0,'No external requests in course');
    check(errors.length===0,'No page errors: '+errors.join(','));
    await page.goto(origin+'/pedagogam/');
    await page.locator('#library-creator > summary').click();
    const entry=page.locator('a[href="'+route+'"]').first();check(await entry.isVisible(),'Visible teacher entry');
    await entry.click();await page.waitForURL(origin+route);check(await page.locator('h1').isVisible(),'Entry opens course');
    const offline=await browser.newContext({offline:true});
    try{
      const local=await offline.newPage();
      await local.goto(pathToFileURL(path.join(tmp,'index.html')).href);
      check(await local.locator('article').count()===2,'Local catalog contains two trainers');
      for(const name of samples.slice(1).map(x=>x[1])){
        await local.locator('a[href="'+name+'"]').click();
        await local.waitForURL(pathToFileURL(path.join(tmp,name)).href);
        check((await local.title()).length>0,'Offline trainer loaded '+name);
        check(await local.locator('body').innerText()!=='' ,'Offline trainer nonempty '+name);
        await local.goBack();
      }
    }finally{await offline.close()}
  }finally{await context.close();fs.rmSync(tmp,{recursive:true,force:true})}
  console.log('TEACHER_SITE_BUILDING_BROWSER '+JSON.stringify({result:'PASS',assertions,widths:[320,390,1280],externalHosting:'not tested'}));
}
module.exports={verifyTeacherSiteBuilding};
