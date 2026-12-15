const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright');
process.chdir(__dirname);
// Entries hold the exact printed route, page picker, optional redirect and original web practice.
const targets = [
 ["/ege-profil/part-two/#work19/proof/write", "p4", "", ""],
 ["/ege-profil/start/index.html?guide=steps#lesson/geo-angles", "p9", "/ege-profil/start/index.html#practice/geo-angles/guided", "/books/ege/profile.html#try1"],
 ["/ege-profil/start/index.html?guide=steps#lesson/vec-length", "p14", "/ege-profil/start/index.html#practice/vec-length/guided", "/books/ege/profile.html#try2"],
 ["/ege-profil/start/index.html?guide=steps#lesson/stereo-cube", "p19", "/ege-profil/start/index.html#practice/stereo-cube/guided", "/books/ege/profile.html#try3"],
 ["/ege-profil/start/index.html?guide=steps#lesson/prob-count", "p23", "/ege-profil/start/index.html#practice/prob-count/guided", "/books/ege/profile.html#try4"],
 ["/ege-profil/start/index.html?guide=steps#lesson/prob-independent", "p26", "/ege-profil/start/index.html#practice/prob-independent/guided", "/books/ege/profile.html#try5"],
 ["/ege-profil/start/index.html?guide=steps#lesson/algebra-exponential", "p29", "/ege-profil/start/index.html#practice/algebra-exponential/guided", "/books/ege/profile.html#try6"],
 ["/ege-profil/start/index.html?guide=steps#lesson/expr-powers", "p32", "/ege-profil/start/index.html#practice/expr-powers/guided", "/books/ege/profile.html#try7"],
 ["/ege-profil/start/index.html?guide=steps#lesson/calc-tangent", "p35", "/ege-profil/start/index.html#practice/calc-tangent/guided", "/books/ege/profile.html#try8"],
 ["/ege-profil/start/index.html?guide=steps#lesson/applied-formula-limit", "p40", "/ege-profil/start/index.html#practice/applied-formula-limit/guided", "/books/ege/profile.html#try9"],
 ["/ege-profil/start/index.html?guide=steps#lesson/applied-motion", "p43", "/ege-profil/start/index.html#practice/applied-motion/guided", "/books/ege/profile.html#try10"],
 ["/ege-profil/start/index.html?guide=steps#lesson/fn-line", "p46", "/ege-profil/start/index.html#practice/fn-line/guided", "/books/ege/profile.html#try11"],
 ["/ege-profil/start/index.html#practice/fn-parabola/independent", "p46,135", "", ""],
 ["/ege-profil/start/index.html?guide=steps#lesson/calc-extreme", "p52", "/ege-profil/start/index.html#practice/calc-extreme/guided", "/books/ege/profile.html#try12"],
 ["/ege-profil/part-two/index.html#task/p14-circle-selection-1/guided", "p55", "", ""],
 ["/ege-profil/part-two/index.html#lesson/p14-circle-selection", "p57,108", "", "/books/ege/profile.html#try13"],
 ["/ege-profil/part-two/index.html#task/p2-15-projection-1/guided", "p58", "", ""],
 ["/ege-profil/part-two/index.html#task/p16-cancelled-hole-1/guided", "p64", "", ""],
 ["/ege-profil/part-two/index.html#task/h12-two-stage-balance-1/guided", "p68", "", ""],
 ["/ege-profil/part-two/index.html#task/p2-18-altitude-1/guided", "p72", "", ""],
 ["/ege-profil/part-two/index.html#task/param-linear-1/guided", "p77", "", ""],
 ["/ege-profil/part-two/index.html#task/numbers-extremum-1/guided", "p82", "", ""],
 ["/ege-profil/start/index.html?guide=steps#lesson/stereo-box", "p127", "/ege-profil/start/index.html#practice/stereo-box/guided", "/books/ege/profile.html#try3"],
 ["/ege-profil/start/index.html?guide=steps#lesson/expr-roots", "p131", "/ege-profil/start/index.html#practice/expr-roots/guided", "/books/ege/profile.html#try7"],
 ["/ege-profil/start/index.html?guide=steps#lesson/applied-mixture", "p134", "/ege-profil/start/index.html#practice/applied-mixture/guided", "/books/ege/profile.html#try10"],
 ["/ege-profil/start/index.html?guide=steps#lesson/calc-integral", "p132", "/ege-profil/start/index.html#practice/calc-integral/guided", "/books/ege/profile.html#try8"],
 ["/ege-profil/start/index.html?guide=steps#lesson/applied-formula", "p133", "/ege-profil/start/index.html#practice/applied-formula/guided", "/books/ege/profile.html#try9"],
 ["/ege-profil/part-two/index.html#lesson/p2-15-projection", "p138", "", "/books/ege/profile.html#try14"],
 ["/ege-profil/part-two/index.html#lesson/p16-cancelled-hole", "p139", "", "/books/ege/profile.html#try15"],
 ["/ege-profil/part-two/index.html#lesson/p2-18-similarity", "p141", "", "/books/ege/profile.html#try17"],
 ["/ege-profil/part-two/index.html#lesson/param-modules", "p142", "", "/books/ege/profile.html#try18"],
 ["/ege-profil/part-two/index.html#work19/D7/learn/0", "p143,293", "", ""],
 ["/ege-profil/trainers/parameters-18/workshop.html#q2", "p288", "", ""],
 ["/ege-profil/trainers/parameters-18/workshop.html#abs1", "p290", "", ""],
 ["/ege-profil/trainers/parameters-18/workshop.html#start", "p289", "", ""],
 ["/ege-profil/part-two/index.html#work19/A3/learn/2", "p292", "", ""],
 ["/ege-profil/part-two/index.html#work19/A6/learn/2", "p291", "", ""],
 ["/ege-baza/path/index.html#lesson=fractions", "b7,53", "", "/books/ege/base.html#try14"],
 ["/ege-baza/path/index.html?guide=steps#lesson=practice-change", "b8", "", "/books/ege/base.html#try1"],
 ["/ege-baza/path/index.html?guide=steps#lesson=practice-units-match", "b11", "", "/books/ege/base.html#try2"],
 ["/ege-baza/path/index.html?guide=steps#lesson=data", "b13", "", "/books/ege/base.html#try3"],
 ["/ege-baza/path/index.html?guide=steps#lesson=practice-temperature", "b17", "", "/books/ege/base.html#try4"],
 ["/ege-baza/path/index.html?guide=steps#lesson=probability", "b20", "", "/books/ege/base.html#try5"],
 ["/ege-baza/path/index.html?guide=steps#lesson=choice", "b23", "", "/books/ege/base.html#try6"],
 ["/ege-baza/path/index.html?guide=steps#lesson=practice-graph-match", "b26", "", "/books/ege/base.html#try7"],
 ["/ege-baza/path/index.html#lesson=practice-graph-match", "b26", "", "/books/ege/base.html#try7"],
 ["/ege-baza/path/index.html?guide=steps#lesson=practice-logic-order", "b31", "", "/books/ege/base.html#try8"],
 ["/ege-baza/path/index.html?guide=steps#lesson=practice-grid-cut", "b34", "", "/books/ege/base.html#try9"],
 ["/ege-baza/path/index.html?guide=steps#lesson=practical", "b38", "", "/books/ege/base.html#try10"],
 ["/ege-baza/path/index.html?guide=steps#lesson=practice-pour", "b42", "", "/books/ege/base.html#try11"],
 ["/ege-baza/path/index.html?guide=steps#lesson=triangle", "b46,119", "", "/books/ege/base.html#try12"],
 ["/ege-baza/path/index.html?guide=steps#lesson=scale", "b50", "", "/books/ege/base.html#try13"],
 ["/ege-baza/path/index.html?guide=steps#lesson=fractions", "b7,53", "", "/books/ege/base.html#try14"],
 ["/ege-baza/path/index.html?guide=steps#lesson=percent", "b56,87", "", "/books/ege/base.html#try15"],
 ["/ege-baza/path/index.html?guide=steps#lesson=practice-power-rules", "b59", "", "/books/ege/base.html#try16"],
 ["/ege-baza/path/index.html?guide=steps#lesson=equations", "b62", "", "/books/ege/base.html#try17"],
 ["/ege-baza/path/index.html?guide=steps#lesson=practice-number-match", "b65", "", "/books/ege/base.html#try18"],
 ["/ege-baza/path/index.html#lesson=practice-inequality-match", "b68", "", "/books/ege/base.html#try18"],
 ["/ege-baza/path/index.html?guide=steps#lesson=practice-digits-multiple", "b69", "", "/books/ege/base.html#try19"],
 ["/ege-baza/path/index.html?guide=steps#lesson=motion", "b72", "", "/books/ege/base.html#try20"],
 ["/ege-baza/path/index.html?guide=steps#lesson=practice-integer-budget", "b76,128", "", "/books/ege/base.html#try21"],
 ["/ege-baza/path/index.html#lesson=percent", "b56,87", "", "/books/ege/base.html#try15"],
 ["/ege-baza/path/index.html?guide=steps#lesson=round", "b108", "", "/books/ege/base.html#try1"],
 ["/ege-baza/path/index.html?guide=steps#lesson=practice-graph-slope", "b114", "", "/books/ege/base.html#try7"],
 ["/ege-baza/path/index.html?guide=steps#lesson=practice-fraction-expression", "b121", "", "/books/ege/base.html#try14"],
 ["/ege-baza/path/index.html?guide=steps#lesson=practice-displacement", "b118", "", "/books/ege/base.html#try11"],
 ["/ege-baza/path/index.html?guide=steps#lesson=practice-joined-surface", "b120", "", "/books/ege/base.html#try11"],
 ["/ege-baza/path/index.html?guide=steps#lesson=practice-percent-rate", "b122", "", "/books/ege/base.html#try15"],
 ["/ege-baza/path/index.html?guide=steps#lesson=practice-work", "b127", "", "/books/ege/base.html#try20"],
 ["/ege-profil/trainers/expert.html", "p6,57", "", ""],
 ["/ege-profil/trainers/trigonometry.html#g10", "p8", "", ""],
 ["/trainers/rounding-stepwise.html?place=1", "b7", "", ""],
 ["/trainers/rounding-stepwise.html?place=1", "b8", "", ""],
 ["/trainers/rounding-stepwise.html?place=1", "p8", "", ""],
 ["/trainers/rounding-stepwise.html?place=2", "b7", "", ""],
 ["/trainers/rounding-stepwise.html?place=2", "b8", "", ""],
 ["/trainers/rounding-stepwise.html?place=2", "p8", "", ""],
 ["/ege-profil/trainers/vectors-t2.html", "p18", "", ""],
 ["/ege-profil/trainers/derivative-t8.html", "p39", "", ""],
 ["/ege-profil/trainers/functions-t1112.html?topic=extrema", "p52,136", "", ""],
 ["/ege-profil/trainers/inequalities.html", "p67", "", ""],
 ["/ege-profil/trainers/interval-method.html", "p67", "", ""],
 ["/ege-profil/trainers/finance.html", "p71", "", ""],
 ["/ege-profil/trainers/parameters-t18.html", "p81", "", ""],
 ["/trainers/arifmetika.html", "b7", "", ""],
 ["/trainers/negative-numbers.html", "b7", "", ""],
 ["/trainers/rounding-stepwise.html", "b7", "", ""],
 ["/trainers/rounding-stepwise.html", "b8", "", ""],
 ["/trainers/rounding-stepwise.html", "p8", "", ""],
 ["/ege-baza/inequality-match/", "b65", "", ""],
 ["/ege-baza/", "b5,85", "", ""],
 ["/ege-profil/", "p5", "", ""],
 ["/ege-baza/path/index.html#foundation", "b6", "", ""],
 ["/books/ege/profile.html#square", "p8", "", ""],
 ["/books/ege/profile.html#division", "p8", "", ""],
 ["/books/ege/profile-extra.html?m=6#task-text", "p31", "", ""],
 ["/books/ege/profile-extra.html?m=7#task-text", "p34", "", ""],
 ["/books/ege/profile-13.html", "p55,108,137", "", ""],
 ["/books/ege/profile-extra.html?m=13#task-text", "p57", "", ""],
 ["/books/ege/profile-extra.html?m=15#task-text", "p67", "", ""],
 ["/books/ege/profile-extra.html?m=16#task-text", "p71", "", ""],
 ["/books/ege/profile-extra.html?m=18#task-text", "p81", "", ""],
 ["/books/ege/profile-19.html", "p82,85,110,111", "", ""],
 ["/books/ege/profile-extra.html?m=19#task-text", "p85", "", ""],
 ["/books/ege/profile.html#practice-a-1", "p125", "", ""],
 ["/books/ege/profile.html#practice-a-1", "p8", "", ""],
 ["/books/ege/profile.html#practice-a-2", "p126", "", ""],
 ["/books/ege/profile.html#practice-a-2", "p8", "", ""],
 ["/books/ege/profile.html#practice-a-4", "p8", "", ""],
 ["/books/ege/profile.html#practice-a-4", "p128", "", ""],
 ["/books/ege/profile.html#practice-a-5", "p129", "", ""],
 ["/books/ege/profile.html#practice-a-5", "p8", "", ""],
 ["/books/ege/profile.html#practice-a-6", "p8", "", ""],
 ["/books/ege/profile.html#practice-a-6", "p130", "", ""],
 ["/books/ege/profile.html#practice-a-16", "p140", "", ""],
 ["/books/ege/profile.html#practice-a-16", "p8", "", ""],
 ["/books/ege/second-try.html#p5", "p251", "", ""],
 ["/books/ege/second-try.html#p8", "p256", "", ""],
 ["/books/ege/second-try.html#p13", "p261", "", ""],
 ["/books/ege/second-try.html#p14", "p264", "", ""],
 ["/books/ege/second-try.html#p15", "p267", "", ""],
 ["/books/ege/second-try.html#p16", "p270", "", ""],
 ["/books/ege/second-try.html#p17", "p273", "", ""],
 ["/books/ege/second-try.html#p18", "p276", "", ""],
 ["/books/ege/second-try.html#p19", "p279", "", ""],
 ["/books/ege/base.html#division", "b8", "", ""],
 ["/books/ege/base-15.html", "b56,87", "", ""],
 ["/books/ege/base-20.html", "b72,89,90", "", ""],
 ["/books/ege/base.html#practice-a-2", "b109", "", ""],
 ["/books/ege/base.html#practice-a-2", "b8", "", ""],
 ["/books/ege/base.html#practice-a-3", "b110", "", ""],
 ["/books/ege/base.html#practice-a-3", "b8", "", ""],
 ["/books/ege/base.html#practice-a-4", "b8", "", ""],
 ["/books/ege/base.html#practice-a-4", "b111", "", ""],
 ["/books/ege/base.html#practice-a-5", "b8", "", ""],
 ["/books/ege/base.html#practice-a-5", "b112", "", ""],
 ["/books/ege/base.html#practice-a-6", "b8", "", ""],
 ["/books/ege/base.html#practice-a-6", "b113", "", ""],
 ["/books/ege/base.html#practice-a-8", "b115", "", ""],
 ["/books/ege/base.html#practice-a-8", "b8", "", ""],
 ["/books/ege/base.html#practice-a-9", "b8", "", ""],
 ["/books/ege/base.html#practice-a-9", "b116", "", ""],
 ["/books/ege/base.html#practice-a-10", "b8", "", ""],
 ["/books/ege/base.html#practice-a-10", "b117", "", ""],
 ["/books/ege/base.html#practice-a-16", "b123", "", ""],
 ["/books/ege/base.html#practice-a-16", "b8", "", ""],
 ["/books/ege/base.html#angles17", "b8", "", ""],
 ["/books/ege/base.html#angles17", "b124", "", ""],
 ["/books/ege/base.html#practice-a-19", "b126", "", ""],
 ["/books/ege/base.html#practice-a-19", "b8", "", ""],
 ["/books/ege/base.html#match18", "b8", "", ""],
 ["/books/ege/base.html#match18", "b125", "", ""],
 ["/books/ege/second-try.html#b8", "b235", "", ""],
 ["/books/ege/second-try.html#b9", "b240", "", ""],
 ["/books/ege/second-try.html#b14", "b245", "", ""]
]
const roots=[path.join(__dirname,'..')]
const origin='https://mathexam.space'
const find=f=>roots.map(r=>path.join(r,f)).find(s=>s.startsWith(roots[0]+path.sep)&&fs.existsSync(s)&&fs.statSync(s).isFile())
const mime={'.css':'text/css','.js':'application/javascript','.html':'text/html','.json':'application/json','.woff2':'font/woff2','.png':'image/png','.svg':'image/svg+xml'}
const jobs=targets.slice(),checked=[],bad=[]
;(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--disable-background-networking']})
 async function worker(){
  const ctx=await browser.newContext({serviceWorkers:'block',locale:'ru-RU',viewport:{width:390,height:844}})
  const errs=[]
  await ctx.route('**/*',async r=>{
    let url=new URL(r.request().url());if(url.hostname!=='mathexam.space')return r.abort()
    let p=url.pathname;if(p.endsWith('/'))p+='index.html'
    let f=find(p);if(!f)return r.fulfill({status:404,body:'not in local snapshot'})
    await r.fulfill({path:f,contentType:mime[path.extname(f)]||'application/octet-stream'})
  })
  while(jobs.length){
   const [src,fragment,finalRoute,web]=jobs.shift(),page=await ctx.newPage()
   const url=origin+src,href='/books/ege/my-book.html#'+fragment
   page.on('pageerror',e=>errs.push(e.message));errs.length=0; page.setDefaultTimeout(4500)
   try{
    await page.goto(url,{waitUntil:'load'})
    await page.waitForTimeout(75)
    if(src.startsWith('/trainers/')) await page.locator('.reader-routes summary').click()
    const link=page.locator('a[href$="my-book.html#'+fragment+'"]:visible').first()
    assert.equal(await link.evaluate(a=>a.href),origin+href)
    assert(await link.isVisible(),'return link hidden')
    assert.equal(await link.getAttribute('target'),'_blank')
    assert.match(await link.getAttribute('rel'),/\bnoopener\b/)
    assert(await link.evaluate(a=>a.getBoundingClientRect().width<innerWidth+1),'link too wide')
    const final=origin+(finalRoute||src)
    assert.equal(page.url(),final)
    if(web) assert.equal(await page.locator('a[href="'+web+'"]').count(),1,'old book route '+web)
    const popupPromise=ctx.waitForEvent('page',{timeout:3500})
    await link.click()
    const pop=await popupPromise
    await pop.waitForLoadState('domcontentloaded')
    const pages=href.split('#')[1].slice(1).split(',')
    assert.equal(new URL(pop.url()).hash,'#'+href.split('#')[1])
    assert((await pop.locator('#page').innerText()).endsWith(pages.join(', ')))
    assert(await pop.locator('#book').isVisible())
    if(['b120','p4','p143,293','p291','p292','p288','p135','p46,135'].includes(href.split('#')[1])){
      const name=href.includes('#b')?'Baza':'Profil'
      await pop.locator('#book').setInputFiles('../books/MathExam_'+name+'_2027.pdf')
      await pop.locator('#pages a').first().waitFor()
      assert.deepEqual(await pop.locator('#pages a').evaluateAll(links=>links.map(a=>a.hash)),pages.map(n=>'#page='+n))
    }
    await pop.close()
    assert.equal(page.url(),final)
    assert.deepEqual(errs,[])
    checked.push({url,href})
   }catch(e){ console.error(url,e.message,errs);bad.push(url) }
   await page.close()
  }
  await ctx.close()
 }
 try{await Promise.all(Array.from({length:4},worker))}finally{await browser.close()}
 console.log('Verified',checked.length,'of',targets.length,'including separate-tab return and page picker. Failures',bad.length)
 if(bad.length)process.exitCode=1
})().catch(e=>{console.error(e);process.exit(1)})
