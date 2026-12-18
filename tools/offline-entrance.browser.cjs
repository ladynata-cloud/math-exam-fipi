'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
const manifest = require('../downloads/trainers-manifest.json');
const root = path.resolve(__dirname,'..');
const slugs = ['long-division-stepwise','rounding-stepwise','simple-equations-stepwise'];
const disk = href => path.join(root,href.slice(1));
const guide = fs.readFileSync(path.join(root,'pedagogam/kak-skachat-i-adaptirovat-trenazher/index.html'),'utf8');
const extract = [
  'import sys, zipfile, pathlib',
  'archive, standalone, target = map(pathlib.Path, sys.argv[1:])',
  'with zipfile.ZipFile(archive) as z:',
  '    assert z.testzip() is None, archive',
  '    names = [i.filename for i in z.infolist() if not i.is_dir() and pathlib.PurePosixPath(i.filename).name == standalone.name]',
  '    assert len(names) == 1, (archive,names)',
  '    data = z.read(names[0])',
  '    assert data == standalone.read_bytes(), archive',
  '    target.write_bytes(data)'
].join('\n');

// Build in a disposable workspace using the canonical source and manifest.
// The builder resolves its inputs relative to its process working directory.
function verifyRoundingBuild(dir) {
  const entry = manifest.trainers.find(item => item.slug === 'rounding-stepwise');
  const local = href => path.join(dir, href.slice(1));
  for (const href of ['/downloads/trainers-manifest.json', entry.sourceHtml]) {
    fs.mkdirSync(path.dirname(local(href)), {recursive:true});
    fs.copyFileSync(disk(href), local(href));
  }
  execFileSync(process.execPath, [path.join(root,'scripts/build-trainer-downloads.mjs'), '--only=rounding-stepwise'], {cwd:dir});
  for (const href of [entry.sourceHtml, entry.downloadHtml, entry.prompt]) {
    assert.deepEqual(fs.readFileSync(local(href)), fs.readFileSync(disk(href)), href);
  }
  execFileSync('python3', ['-c', [
    'import sys, pathlib, zipfile',
    'html, prompt, *archives = map(pathlib.Path, sys.argv[1:])',
    'for archive in archives:',
    '    with zipfile.ZipFile(archive) as z:',
    '        assert z.testzip() is None, archive',
    '        assert sorted(z.namelist()) == sorted([html.name, prompt.name]), archive',
    '        for item in (html, prompt): assert z.read(item.name) == item.read_bytes(), item'
  ].join('\n'), disk(entry.downloadHtml), disk(entry.prompt), disk(entry.package), local(entry.package)]);
  console.log('ROUNDING_BUILD_OK: page preserved, standalone and both ZIP members match');
}

async function rounding(page) {
  const home = page.getByRole('link', { name: 'На главную' });
  assert(await home.isVisible(), 'visible home link in the standalone trainer');
  assert.equal(await home.getAttribute('href'), 'https://mathexam.space/');
  assert.equal(await page.locator('script[src], link[rel="stylesheet"]').count(), 0);
  await page.locator('#rounding-options summary').click();
  await page.locator('#place').selectOption('1');
  const prompt = await page.locator('#prompt').innerText();
  const match = /^Округли число (\d+) до десятков$/.exec(prompt);
  assert(match,prompt);
  const n = Number(match[1]), answer = Math.floor((n+5)/10)*10;
  const digits = page.locator('#digits button[data-i]');
  const target = digits.filter({has:page.locator('small',{hasText:/^десятки$/})});
  const right = digits.filter({has:page.locator('small',{hasText:/^единицы$/})});
  assert.equal(await target.count(),1);
  assert.equal(await right.count(),1);
  await target.click();
  await right.click();
  await page.locator(n%10>=5?'#up':'#keep').click();
  await page.locator('#ans').fill(String(answer+10));
  await page.locator('#check').click();
  assert(await page.locator('#fb.err').isVisible());
  assert.equal(await page.locator('#total').textContent(),'0');
  await page.locator('#ans').fill(String(answer));
  await page.locator('#check').click();
  assert(await page.locator('#fb.ok').isVisible());
  assert.equal(await page.locator('#total').textContent(),'1');
  assert.equal(await page.locator('#right').textContent(),'0');
}
async function equations(page) {
  const eq = (await page.locator('#eq').innerText()).trim();
  let m, answer, op;
  if ((m=/^x \+ (\d+) = (-?\d+)$/.exec(eq))) {op='Minus';answer=Number(m[2])-Number(m[1]);}
  else if ((m=/^x − (\d+) = (-?\d+)$/.exec(eq))) {op='Plus';answer=Number(m[2])+Number(m[1]);}
  else if ((m=/^(\d+) · x = (-?\d+)$/.exec(eq))) {op='Divide';answer=Number(m[2])/Number(m[1]);}
  else if ((m=/^x : (\d+) = (-?\d+)$/.exec(eq))) {op='Multiply';answer=Number(m[1])*Number(m[2]);}
  else throw Error('Unexpected equation: '+eq);
  assert(Number.isInteger(answer));
  assert(await page.locator('#ans').isDisabled());
  await page.locator('#op'+op).click();
  await page.locator('#ans').fill(String(answer));
  await page.locator('#check').click();
  assert.match(await page.locator('#fb').innerText(),/Верно самостоятельно/);
  assert.equal(await page.locator('#right').textContent(),'1');
}
async function division(page) {
  assert.equal((await page.locator('#problem').innerText()).trim(),'48 : 2');
  const plan=await page.evaluate(()=>DivisionGuided.plan(DivisionGuided.make('start',0)));
  assert.equal(Number(plan.quotient),24);
  assert(plan.actions.length>5);
  assert.equal(plan.actions[0].answer,'4');
  await page.locator('#answer').fill('999');
  await page.locator('#primary').click();
  assert(await page.locator('#feedback.error').isVisible());
  for(const [i,action] of plan.actions.entries()){
    assert.match(await page.locator('#step-counter').innerText(),new RegExp('Шаг '+(i+1)+' из '+plan.actions.length));
    if(action.options)await page.locator('#answer-options button[data-option='+JSON.stringify(action.answer)+']').click();
    else await page.locator('#answer').fill(action.answer);
    await page.locator('#primary').click();
  }
  await page.locator('#completion').waitFor({state:'visible'});
  assert.match(await page.locator('#completion-text').innerText(),/Ответ: 24(?:\.|$)/);
  assert(!/без ошибок и подсказок/.test(await page.locator('#completion-text').innerText()));
}
const scenarios={'rounding-stepwise':rounding,'simple-equations-stepwise':equations,'long-division-stepwise':division};
(async()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'math-offline-entrance-'));
  let browser;
  try {
    verifyRoundingBuild(path.join(dir,'rounding-build'));
    browser=await chromium.launch({headless:true});
    for(const slug of slugs){
      const entry=manifest.trainers.find(e=>e.slug===slug);
      assert(entry?.public && entry.mode==='single' && !entry.adaptation,slug);
      const section = guide.match(/<h3>Бесплатные тренажёры по математике без интернета<\/h3>[\s\S]*?<ul>([\s\S]*?)<\/ul>/);
      assert(section,'Dedicated legacy download list');
      const legacyRows = [...section[1].matchAll(/<li>([\s\S]*?)<\/li>/g)].map(row=>row[1]);
      assert.equal(legacyRows.length,slugs.length);
      const row = legacyRows.filter(html=>html.includes('href="'+entry.package+'"'));
      assert.equal(row.length,1,entry.package);
      for(const href of [entry.sourceHtml,entry.package]){
        assert.equal(row[0].split('href="'+href+'"').length,2,href);
        assert(fs.statSync(disk(href)).size>0,href);
      }
      const extracted=path.join(dir,slug+'.html');
      execFileSync('python3',['-c',extract,disk(entry.package),disk(entry.downloadHtml),extracted]);
      for(const file of [disk(entry.downloadHtml),extracted]){
        for(const width of [320,1280]){
          const context=await browser.newContext({offline:true,viewport:{width,height:900},reducedMotion:'reduce'});
          try{
            const page=await context.newPage(),errors=[],network=[];
            page.on('pageerror',e=>errors.push(e.message));
            page.on('request',req=>{if(/^https?:/.test(req.url()))network.push(req.url())});
            await context.route(/^https?:\/\//,route=>route.abort());
            await page.goto(pathToFileURL(file).href);
            assert.equal(new URL(page.url()).protocol,'file:');
            await scenarios[slug](page);
            assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),slug+' overflow '+width);
            assert.deepEqual(errors,[],slug+' runtime errors');
            assert.deepEqual(network,[],slug+' network requests while offline');
          }finally{await context.close();}
        }
      }
      console.log('PASS '+slug+' standalone + exact ZIP HTML, 320/1280, actual exercise, no network');
    }
    console.log('OFFLINE_ENTRANCE_OK: three legacy ZIPs, six paths, twelve real offline exercises');
    const richerGuide = '/pedagogam/50-trenazherov/';
    assert.equal(guide.split('href="'+richerGuide+'"').length,2);
    const richer = fs.readFileSync(path.join(disk(richerGuide),'index.html'),'utf8');
    const downloads = [...richer.matchAll(/href="(\/downloads\/trainer-practice-50\/[^"]+)" download/g)].map(m=>m[1]);
    assert.equal(downloads.length,57);
    assert.equal(new Set(downloads).size,downloads.length);
    const prompts = downloads.filter(href=>href.endsWith('-deepseek-prompt.md'));
    assert.equal(prompts.length,50);
    const shared = manifest.trainers.find(entry=>entry.slug==='oge-1-5-trainers').package;
    assert.equal(richer.split('href="'+shared+'" download').length,2);
    const members = [...richer.matchAll(/В ZIP: <code>([\w.-]+\.html)<\/code>/g)].map(match=>match[1]);
    assert.equal(members.length,11);
    assert.equal(new Set(members).size,11);
    const zipMembers = JSON.parse(execFileSync('python3',['-c','import json,sys,zipfile; z=zipfile.ZipFile(sys.argv[1]); assert z.testzip() is None; print(json.dumps(z.namelist()))',disk(shared)],{encoding:'utf8'}));
    for(const member of members) assert.equal(zipMembers.filter(name=>path.posix.basename(name)===member).length,1,member);
    const htmls = downloads.filter(href=>href.endsWith('.html'));
    assert.equal(htmls.length,7);
    const examples = prompts.map(href=>{
      const source=fs.readFileSync(disk(href),'utf8');
      assert(source.includes('{{класс и что уже получается}}'),href);
      const example=source.match(/^Пример правки: (.+)$/m);
      assert(example,href);
      return example[1];
    });
    assert.equal(new Set(examples).size,50);
    for (const href of htmls) {
      for (const width of [390,1280]) {
        const context=await browser.newContext({offline:true,viewport:{width,height:850}});
        try {
          const page=await context.newPage(),errors=[],network=[];
          page.on('pageerror',e=>errors.push(e.message));
          page.on('request',req=>{if(/^https?:\/\//.test(req.url()))network.push(req.url());});
          await context.route(/^https?:\/\//,route=>route.abort());
          await page.goto(pathToFileURL(disk(href)).href);
          assert(await page.locator('h1').first().isVisible(),href+' title');
          assert(await page.locator('button:visible, input:visible, select:visible').count()>0,href+' practice controls');
          assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),href+' overflow at '+width);
          assert.deepEqual(errors,[],href+' runtime errors');
          assert.deepEqual(network,[],href+' network requests while offline');
        }finally{await context.close();}
      }
    }
    console.log('PRACTICE50_OK: 50 distinct prompts; 7 standalone pages opened offline at 390/1280');

  } finally {await browser?.close();fs.rmSync(dir,{recursive:true,force:true});}
})().catch(error=>{console.error(error);process.exitCode=1;});
