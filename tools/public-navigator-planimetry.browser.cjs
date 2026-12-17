'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');

// Read-only release evidence from the existing full checkout. A PR job
// checks out GitHub's simulated merge. In a synchronized branch the reviewed
// change and the change to be deployed must have identical stable patch IDs.
function compareMerge() {
  if (process.env.GITHUB_EVENT_NAME!=='pull_request' || !process.env.GITHUB_REF?.endsWith('/merge')) return;
  const git=(args,input)=>execFileSync('git',args,{input,maxBuffer:64*1024*1024});
  const [merge,base,tip]=git(['rev-list','-1','--parents','HEAD']).toString().trim().split(' ');
  if (!tip || !base) return;
  const names=git(['diff','--name-only',base,merge]).toString().split('\n');
  if (!names.includes('assets/assistant/planimetry.js')) return;
  const fork=git(['merge-base',base,tip]).toString().trim();
  const patch=(a,b)=>{
    const diff=git(['diff','--binary','--no-ext-diff','--no-textconv',a,b,'--']);
    const id=git(['patch-id','--stable'],diff).toString().split(' ')[0];
    assert.match(id,/^[a-f0-9]{40}$/);
    return id;
  };
  const reviewed=patch(fork,tip),composed=patch(base,merge);
  console.log('PLANIMETRY_PATCH',JSON.stringify({base,tip,fork,merge,reviewed,composed}));
  if (fork===base) assert.equal(composed,reviewed);
}

module.exports = async (browser,origin,out,pages) => {
  // No external analytics, assistant calls or board connections from synthetic tasks.
  const local = async request => new URL(request.request().url()).origin===origin ? request.continue() : request.abort();
  const isolated = {
    async newContext(options) {
      const c=await browser.newContext(options);
      await c.route('**/*',local);
      c.setDefaultTimeout(9000);
      return c;
    },
    async newPage(options) {
      const p=await browser.newPage(options);
      await p.route('**/*',local);
      p.setDefaultTimeout(9000);
      return p;
    }
  };
  const failures=[];
  async function check(name,fn) {
    try {
      await fn();
      console.log('PLANIMETRY_OK',name);
    } catch(e) {
      console.error('PLANIMETRY_FAILURE',name,e.stack);
      failures.push(name);
    }
  }
  const suites=[
    ['geometry-merzlyak/index.html','books',['planimetry-books']],
    ['geometry-course/textbook/index.html','textbook',[]],
    ['ege-baza/path/index.html','base',['planimetry-base']],
    ['ege-profil/part-two/index.html','profile',['profile-plane-feedback','profile-part2-geometry']],
    ['trainers/oge-task17-quadrilaterals.html','oge',['oge-course-geometry-model-sync']]
  ];
  for (const [entry,name,names] of suites) {
    if (!pages.includes(entry)) continue;
    if (names.length) await check(name+' unit',async()=>{
      execFileSync(process.execPath,['--test',...names.map(n=>path.join(__dirname,n+'.test.cjs'))],{stdio:'inherit'});
    });
    await check(name,()=>require('./planimetry-'+name+'.browser.cjs')(isolated,origin,out));
  }
  if (pages.includes('geometry-course/index.html')) {
    await check('virtual merge',compareMerge);
    await check('navigator',async()=>{
      const {respond}=require('../assets/assistant/navigator-data.js');
      const cases=[
        ['Планиметрия','/geometry-course/#planimetry'],
        ['Планиметрия ОГЭ','/topics/oge-geometriya/#planimetry'],
        ['Трапеция №17 ОГЭ','/trainers/oge-task17-quadrilaterals.html'],
        ['ЕГЭ база планиметрия','/ege-baza/path/index.html#lesson=grid'],
        ['ЕГЭ база №12 трапеция','/ege-baza/path/index.html#lesson=quadrilateral'],
        ['Планиметрия ЕГЭ профиль №17','/ege-profil/part-two/index.html#fipi/2027/17'],
        ['ЕГЭ профиль №1 планиметрия','/ege-profil/start/#fipi/2027/1'],
        ['Площади подобных треугольников','/geometry-course/#podobie'],
        ['Атанасян №659','/geometry-course/textbook/#atanasyan-7-9-main-659-part-1'],
        ['Атанасян 659 б','/geometry-course/textbook/#atanasyan-7-9-main-659-part-2'],
        ['№659 в Атанасян','/geometry-course/textbook/#atanasyan-7-9-main-659-part-3'],
        ['ЕГЭ база планиметрия масштаб','/ege-baza/path/index.html#lesson=practical'],
        ['ЕГЭ база синус угла','/ege-baza/path/index.html#lesson=practice-right-ratio'],
        ['ЕГЭ база катет и гипотенуза','/ege-baza/path/index.html#lesson=practice-right-ratio'],
        ['ЕГЭ база планиметрия треугольники','/ege-baza/path/index.html#lesson=triangle'],
        ['Мерзляк подобие','/geometry-merzlyak/atlas/merzlyak-base-8-13.html'],
        ['Погорелов подобие','/geometry-pogorelov/atlas/pogorelov-base-9-103.html'],
        ['Погорелов 9 класс §103','/geometry-pogorelov/atlas/pogorelov-base-9-103.html'],
        ['Погорелов 8 класс №110','/geometry-pogorelov/'],
        ['Погорелов 9 класс №10','/geometry-pogorelov/'],
        ['Погорелов 11 подобие','/stereo-course/pogorelov-10-11/'],
        ['Погорелов 10–11 подобие','/stereo-course/pogorelov-10-11/']
      ];
      for (const [text,href] of cases) assert.equal(respond({text,pathname:'/'}).links[0]?.url,href,text);
      for(const [topic,level,tail] of [
        ['масштаб','база','#lesson=practical'],['треугольник','база','#lesson=triangle'],
        ['синус угла','база','#lesson=practice-right-ratio'],['доказательство','профиль','#fipi/2027/17']
      ]) {
        const query=respond({text:'ЕГЭ планиметрия '+topic,pathname:'/'});
        const result=respond({text:level,pathname:'/',dialog:query.dialog});
        assert.ok(result.links[0].url.endsWith(tail),topic);
      }
      const trig=respond({text:'ЕГЭ синус',pathname:'/'});
      assert.ok(respond({text:'база',pathname:'/',dialog:trig.dialog}).links[0].url.endsWith('#lesson=practice-right-ratio'));
      const scale=respond({text:'ЕГЭ масштаб',pathname:'/'});
      assert.ok(respond({text:'база',pathname:'/',dialog:scale.dialog}).links[0].url.endsWith('#lesson=practical'));
      const dialog=respond({text:'Планиметрия ЕГЭ',pathname:'/'}).dialog;
      const exam=respond({text:'профиль',pathname:'/',dialog});
      assert.deepEqual(exam.links.slice(0,2).map(link=>link.url),['/ege-profil/start/#fipi/2027/1','/ege-profil/part-two/index.html#fipi/2027/17']);
      assert.equal(respond({text:'Планиметрия ЕГЭ №17',pathname:'/ege-profil/'}).links[0].url,exam.links[1].url);
    });
    for(const width of [320,390,768,1280]) {
      await check('proof '+width,()=>practice(isolated,origin,out,width));
    }
    await check('entrances',()=>entrances(isolated,origin));
  }
  assert.deepEqual(failures,[]);
};

async function practice(browser, origin, out, width) {
  const context=await browser.newContext({viewport:{width,height:850},reducedMotion:'reduce'});
  const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const panel=page.locator('#planimetry');
  const find=s=>panel.locator(s);
  const click=s=>find(s).click({timeout:6000});
  const answer=async s=>{
    await find('.answer input').fill(s);
    await find('.answer input').press('Enter');
    return find('.message').innerText();
  };
  async function capture(tag,loc) {
    const filename='plane-'+tag+'-'+width;
    await loc.screenshot({path:path.join(out,filename+'.png'),animations:'disabled'});
  }
  try {
    await page.goto(origin+'/geometry-course/#planimetry',{waitUntil:'load'});
    await find('.map h2').waitFor();
    const fits=async()=>assert(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+2),'No horizontal overflow at '+width);
    await fits();
    await capture('entrance',find('.map'));
    await find('.map .begin a').first().focus();
    await page.keyboard.press('Enter');
    await find('.practice h2').waitFor();
    assert.equal(await find('svg [stroke-width="2.5"]').count(),0);
    assert.equal(await find('.sample').textContent(),'');
    assert.match(await answer('4/0'),/ненулевым/);
    assert.equal(await find('[data-review]').isVisible(),false);
    await find('textarea').fill('Сравню углы при пересечении диагоналей.');
    await capture('initial',find('.practice'));
    assert.match(await answer('10,8'),/отношение площадей/);
    for (let i=1;i<=3;i++) {
      await click('[data-aid]');
      assert.match(await find('.hint').innerText(),new RegExp('Шаг '+i));
      assert.doesNotMatch(await find('.hint').innerText(),/18 см/);
      assert.equal(await find('svg [stroke-width="2.5"]').count(),i===1?2:6);
    }
    await fits();
    assert.match(await answer('36/2'),/верна после помощи/);
    await click('[data-critique]');
    await find('.critique button').first().click();
    assert.doesNotMatch(await find('.critique p').innerText(),/Да,/);
    await find('.critique button').last().click();
    assert.match(await find('.critique p').innerText(),/Да,/);
    await click('[data-review]');
    for (const box of await find('.review input').all()) await box.check();
    assert.match(await find('.review p[role]').innerText(),/самопроверки/);
    await click('[data-sample]');
    assert.match(await find('.sample').innerText(),/18 см/);
    await fits();
    if(width===1280) {
      await click('.for-teacher summary');
      const file=page.waitForEvent('download');
      await click('.paper a');
      const download=await file;
      const html=fs.readFileSync(await download.path(),'utf8');
      assert.doesNotMatch(html,/Сравню углы|<script|<textarea|<input|18 см|10 см|9 см|<button|<iframe/i);
      const copy=await context.newPage();
      await copy.setContent(html);
      assert.equal(await copy.locator('svg').count(),3);
      assert.equal(await copy.locator('section').count(),3);
      assert.equal(await copy.locator('svg [stroke-width="2.5"]').count(),0);
      const pdf=await copy.pdf({preferCSSPageSize:true,path:path.join(out,'planimetry-A4.pdf')});
      assert.equal((pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)||[]).length,1,'One clean A4 page');
      await copy.close();
    }
    await click('[data-next] a[href="#podobie-sam"]');
    await find('#question-1').waitFor();
    assert.equal(await find('textarea').inputValue(),'');
    assert.equal(await find('.hint').isVisible(),false);
    assert.match(await answer('21'),/всю сторону/);
    assert.match(await answer('9,0'),/после исправления/);
    await click('.switch [href="#podobie"]');
    await find('#question-0').waitFor();
    assert.match(await find('textarea').inputValue(),/диагоналей/);
    assert.equal(await find('.review input:checked').count(),3);
    await click('.switch [href="#podobie-krug"]');
    await find('#question-2').waitFor();
    assert.equal(await find('.sample').isVisible(),false);
    assert.match(await answer('10/0'),/ненулевым/);
    assert.match(await answer('20:2'),/с первой попытки/);
    await click('[data-aid]');
    await click('[data-aid]');
    await capture('circle',find('.practice'));
    await fits();
    await page.goto(origin+'/geometry-course/#podobie-krug');
    await page.reload();
    await find('#question-2').waitFor();
    assert.equal(await find('.answer input').inputValue(),'');
    assert.equal(await find('.hint').isVisible(),false);
    assert.deepEqual(errors,[]);
  } finally { await context.close(); }
}

async function entrances(browser,origin) {
  const context=await browser.newContext({viewport:{width:375,height:820}});
  const page=await context.newPage();
  try {
    const panel=page.locator('#planimetry');
    for (const url of ['/geometry-course/','/geometry-pogorelov/','/geometry-merzlyak/','/oge/','/topics/oge-geometriya/','/ege-baza/','/ege-profil/']) {
      console.log('PLANIMETRY_VISIT',url);
      await page.goto(origin+url+(url==='/ege-baza/'?'':'#planimetry'),{waitUntil:'load'});
      await panel.waitFor();
      const links=await panel.locator('a').evaluateAll(anchors=>anchors.map(a=>a.href));
      assert.ok(links.length>=4,url);
      for (const href of links) {
        const u=new URL(href);
        assert.equal(u.origin,origin);
        assert.ok(fs.existsSync(path.join(process.cwd(),u.pathname,u.pathname.endsWith('/')?'index.html':'')),href);
      }
      if (url==='/topics/oge-geometriya/') {
        const label=await panel.locator('details.exam').innerText();
        for (const n of [15,16,17,18,19,23,24,25]) assert.ok(label.includes('№'+n+' ·'),String(n));
      }
      if (url.startsWith('/geometry-')) {
        await panel.locator('.steps a').nth(2).click();
        await page.locator('#planimetry .mini').waitFor();
        const back=page.locator('#mx-school-return a');
        await back.waitFor();
        assert.ok((await back.innerText()).includes('К планиметрии'));
        await back.click();
        await page.waitForURL(origin+url+'#planimetry');
      }
    }
    await page.goto(origin+'/geometry-merzlyak/?grade=8#podobie');
    await panel.locator('#question-0').waitFor();
    await panel.locator('.switch [href="#podobie-sam"]').click();
    await panel.locator('#question-1').waitFor();
    assert.equal(new URL(page.url()).search,'?grade=8');
    async function vectors() {
      await page.getByRole('link',{name:/^2\. Векторы/}).click();
      await page.locator('[data-vector-basics-entry]').waitFor();
      await page.waitForLoadState('load');
      assert.equal(await page.locator('#mx-school-return').count(),0,'No second header outside the geometry panel');
    }
    for(const [from,endpoint] of [
      ['/ege-profil/','/ege-profil/part-two/index.html#fipi/2027/17'],
      ['/oge/','/trainers/oge-task17-quadrilaterals.html']
    ]) {
      await page.goto(origin+from+'#planimetry',{waitUntil:'load'});
      await panel.locator('a[href="'+endpoint+'"]').click();
      await page.waitForURL(origin+endpoint);
      const back=page.locator('#mx-school-return a');
      await back.waitFor();
      assert.match(await back.innerText(),/К планиметрии/);
      await back.click();
      await page.waitForURL(origin+from+'#planimetry');
      await panel.locator('details[open]').waitFor();
      if (from==='/ege-profil/') await vectors();
    }
    await page.goto(origin+'/ege-profil/');
    await vectors();
    for(const extra of ['?board=1','?teacher=1','?room=test','?embed=1','?print=1']) {
      await page.goto(origin+'/geometry-course/'+extra,{waitUntil:'load'});
      assert.equal(await page.locator('#mx-planimetry-script').count(),0);
    }
  } finally { await context.close(); }
}
