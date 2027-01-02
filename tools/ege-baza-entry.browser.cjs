// Check the running site or the same routes from a local static server.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const home=(process.argv[2]||'http://127.0.0.1:3777')+'/ege-baza/';
const save=process.env.ENTRY_SHOTS;
(async()=>{
 const browser=await chromium.launch();
 try {
  const p=await browser.newPage({viewport:{width:390,height:700},reducedMotion:'reduce'});
  const shot=name=>save&&p.screenshot({path:save+'/'+name+'.png'});
  p.setDefaultTimeout(9000);
  const errors=[];
  p.on('pageerror',err=>errors.push(err.message));
  const el=s=>p.locator(s), go=s=>p.goto(home+s), fit=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),p.url());
  for(const [width,height] of [[1280,900],[320,700],[390,866],[390,700]]) {
    await p.setViewportSize({width,height});await go('');
    await el('[data-exam-position="21"]').waitFor(); await fit();
    for(const s of ['h1','.exam-actions a:last-child','.top-links [data-nav=teacher]']){
      const box=await el(s).boundingBox();assert(box&&box.y+box.height<height,s);
    }
    assert(await p.getByRole('heading',{name:'Все задания №1–21',exact:true}).isVisible());
    assert.equal(await el('[data-topic-list] a').count(),113);
    assert.equal(await el('.resume-course').count(),0);
  }
  await shot('home');
  await el('.top-links [data-nav=teacher]').click();
  await el('.top-links [data-cabinet]').waitFor(); await fit();
  assert.equal(await el('.top-links [data-cabinet]').getAttribute('href'),'https://mathexam-board-ladynata.msk1.amvera.tech/learning/');
  await el('.base-home').click();
  await el('.top-links [data-nav=teacher]').waitFor();
  await el('[data-exam-position="21"]').waitFor();
  await el('[data-diagnose]').click();assert.equal(await el('dialog a').count(),3);
  await p.keyboard.press('Escape');
  await el('.exam-actions [data-kim]').click();await el('.kim-sheet').waitFor();
  await p.keyboard.press('Escape');
  await el('[href="#catalogue"]').click();
  await el('[data-filter=geometry]').click();assert.equal(await el('.exam-card:visible').count(),5);
  await el('[data-filter=all]').click();
  await el('[type=search]').first().fill('землекопы');
  assert.equal(await el('.exam-card:visible').count(),2);
  await el('[data-filter=all]').click();
  await el('[type=search]').first().fill('№17');
  assert.equal(await el('.exam-card:visible').count(),1);
  await el('#task-17 .topic-fold a').first().waitFor();
  await go('path/index.html#lesson=practice-cone-area');
  await el('#answer').fill('123');
  await el('[href*="discovery/13/"]').first().click();await el('dialog article').first().waitFor();
  await p.getByText('Вернуться к условию',{exact:true}).first().click();
  assert.equal(await el('#answer').inputValue(),'123');
  await el('#taskHelp summary').first().click();
  await p.getByText('Выбрать формулу',{exact:true}).click();
  await el('.kim-sheet .ks-body button').first().click();
  await p.keyboard.press('Escape');
  await go('proportions/?pair=2');await fit();await shot('salary');
  await p.keyboard.type('26100');await p.keyboard.press('Enter');await p.keyboard.type('39324');await el('#check').click();
  assert.match(await el('article small').last().innerText(),/после удержания/i);
  await shot('salary-error');
  await el('#help').click();await p.keyboard.press('Escape');
  for(let i=0;i<5;i++)await p.keyboard.press('Backspace');
  await p.keyboard.type('40000');await el('#check').click();assert.match(await el('#result').innerText(),/с помощью/);
  await go('');await el('.resume-course').waitFor();
  await el('[data-filter=review]').click();assert.equal(await el('[data-exam-position="15"]').isVisible(),true);
  const before=await p.evaluate(()=>JSON.stringify(localStorage));
  for (const option of ['mode=class','clean=1']) {
    await go('?'+option);await el('[data-exam-position="1"]').waitFor();
    assert.equal(await el('.resume-course').count(),0);
    assert.equal(await el('#mx-site-return:visible').count(),0);
    const link=el('[data-more-pos="1"] a').first();
    assert.match(await link.getAttribute('href'),/mode=class/);
    await el('[data-diagnose]').click();assert.match(await el('dialog a').first().getAttribute('href'),/mode=class/);
    await p.keyboard.press('Escape');
  }
  await go('proportions/?mode=class&exercise=pairs&pair=3');
  await p.setViewportSize({width:320,height:700});await el('#classTools button').first().click();await fit();
  await el('#classTools button').last().click();await el('dialog svg').waitFor();await fit();
  assert.equal(await p.evaluate(()=>EgeClassroom.link('/ege-baza/path/index.html#lesson=round')),
    'https://mathexam.space/ege-baza/path/?mode=class#lesson=round');
  await go('path/?mode=class#lesson=round');await el('#answer').fill('22');await el('#answer').press('Enter');
  await go('');await el('.resume-course').waitFor();
  assert.equal(await p.evaluate(()=>JSON.stringify(localStorage)),before);
  for(const [width,height,mode] of [[320,568,'base'],[360,640,'grade5']]) {
    await p.setViewportSize({width,height});
    await go('diagnostics/?mode='+mode);
    await el('#pad button').first().click();
    await el('#pad [aria-label="Очистить ответ"]').click();
    assert.equal(await el('#response').innerText(),'');
    await el('#maxexam-public-assistant .launcher').click();
    await el('#maxexam-public-assistant .panel').waitFor();
    await p.keyboard.press('Escape');
    await fit();
  }
  // Zoom changes the usable column width independently of the viewport.
  await p.setViewportSize({width:320,height:850});
  for(const url of ['', 'path/index.html#lesson=round', 'diagnostics/', 'diagnostics/?mode=base',
    'proportions/', 'discovery/12/', 'kim/', 'contrast-7/?mode=match']) {
    await go(url);
    await p.evaluate(()=>{document.body.style.zoom='2'});
    await fit();
    if (url === '') {
      // Wider fallback fonts must not push the progress and teacher links off screen.
      const wide = await p.addStyleTag({content:'.top {font-family: "DejaVu Sans", monospace; letter-spacing: .04em}'});
      await fit();
      for (const link of ['#mx-shell a.logo[href="/"]:visible, .brand:visible','.base-home','.top-links [data-nav=progress]','.top-links [data-nav=teacher]']) {
        const box = await el(link).boundingBox();
        assert(box && box.x >= 0 && box.width > 0 && box.x + box.width <= 321,link);
      }
      await wide.evaluate(node=>node.remove());
    }
  }
  assert.deepEqual(errors,[]);
  console.log('Course, picker, sheet, search, in-place model, retries, teacher and return OK');
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
