'use strict';
// Run from the repository root with the locked Playwright from video-worker.
// BOOKS_ORIGIN exercises the deployed site. All inputs belong to a temporary context.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const engines=require('playwright');
const root=process.cwd();
const engine=process.env.BOOKS_ENGINE||'chromium';
assert(['chromium','webkit','firefox'].includes(engine));
const origin=new URL(process.env.BOOKS_ORIGIN||'https://math.test').origin;
const base=origin+'/soviet-math/courses/';
const errors=[];

async function review(browser){
  const context=await browser.newContext({viewport:{width:375,height:812},locale:'ru-RU',reducedMotion:'reduce'});
  context.setDefaultTimeout(12000);
  context.on('page',p=>p.on('pageerror',e=>errors.push(p.url()+' '+e.message)));
  if(!process.env.BOOKS_ORIGIN)await context.route('**/*',r=>{
    const u=new URL(r.request().url());
    const file=path.resolve(root,'.'+u.pathname+(u.pathname.endsWith('/')?'index.html':''));
    return u.origin===origin && file.startsWith(root+path.sep) && fs.existsSync(file)?
      r.fulfill({path:file}):r.abort();
  });
  try{
    const p=await context.newPage(),source=await context.newPage();
    // Copy only generated samples and require a real paste event on the exercise.
    await source.setContent('<textarea aria-label="Test sample"></textarea>');
    const sample=source.locator('textarea');
    const modifier=process.platform==='darwin'?'Meta':'Control';
    async function paste(box,text){
      await source.bringToFront();
      await sample.fill(text);
      await sample.selectText();
      assert(await sample.evaluate(el=>el.selectionStart===0 && el.selectionEnd===el.value.length));
      await source.keyboard.press(modifier+'+c');
      await p.bringToFront();
      const input=box.locator('input');
      await input.focus();
      await input.selectText();
      await input.evaluate(el=>{
        el.testPaste=false;
        el.addEventListener('paste',e=>{el.testPaste=e.isTrusted;},{once:true});
      });
      await p.keyboard.press(modifier+'+v');
      assert(await input.evaluate(el=>el.testPaste),'Native paste was not delivered');
      assert.equal(await input.inputValue(),text,'Edited text was truncated or replaced');
    }
    async function visit(id){
      const url=base+'#week-'+id;
      const response=await p.goto(url,{waitUntil:'domcontentloaded'});
      if(response)assert.equal(response.status(),200);
      assert.equal(p.url(),url);
      const box=p.locator('#week-'+id+' .task');
      await box.locator('form').waitFor();
      return box;
    }
    async function status(box,done,independent=false,pending=false){
      assert.deepEqual(await box.evaluate(b=>[
        b.classList.contains('solved'),b.querySelector('input').readOnly,
        b.classList.contains('independent'),b.classList.contains('needs-repeat')
      ]),[done,done,independent,pending]);
    }
    async function reload(box,text){
      await p.reload({waitUntil:'domcontentloaded'});
      await box.locator('form').waitFor();
      assert.equal(await box.locator('input').inputValue(),text);
    }
    async function submit(box,text){
      await paste(box,text);
      await box.locator('input').press('Enter');
    }
    async function independent(box,text,accepted=text){
      await submit(box,text);
      await status(box,true,true);
      await reload(box,accepted);
      await status(box,true,true);
      assert.equal(await box.locator('.feedback').innerText(),'Верно с первой попытки!');
    }
    const first=await visit('algebra-6');
    await independent(first,'9/2');
    await independent(await visit('geometry-5'),'9 1/3');
    // A 49th digit changes the value. Native truncation to 48 must never earn credit.
    for(const [id,start] of [['series-1','10'],['shift-6','−12']]){
      const box=await visit(id);
      const exact=(start+',').padEnd(48,'0');
      // Retain a previous draft when an oversized replacement is discarded.
      await paste(box,'3/4');
      for(const excessive of [exact+'1',exact+'000001',start.padEnd(48,' ')+'1']){
        await paste(box,excessive);
        assert.match(await box.locator('.feedback').innerText(),/48/);
        await box.locator('input').press('Enter');
        assert.match(await box.locator('.feedback').innerText(),/48/);
        await status(box,false);
        assert(!await box.locator('.answer').isVisible());
      }
      await reload(box,'3/4');
      await status(box,false);
      await independent(box,exact);
    }
    // Browser history must leave the enlarged picture and the keyboard in the same week.
    const previous=await visit('sections-3');
    await previous.locator('input').fill('33');
    await p.locator('#week-sections-3 nav a[href="#week-sections-4"]').press('Enter');
    const zoom=p.locator('#week-sections-4 .week-zoom');
    const dialog=p.locator('.week-picture[open]');
    async function enlarge(){
      // The fragment changes before hashchange opens the target week. An
      // immediate press on a still hidden button can deliver Enter to body.
      await atTarget('#week-sections-4','#week-sections-4[open]>summary');
      await zoom.press('Enter');
      await dialog.waitFor();
    }
    async function atTarget(hash,selector){
      await p.waitForURL(base+hash);
      await dialog.waitFor({state:'hidden'});
      await p.locator(selector+':focus').waitFor();
    }
    await enlarge();
    await p.goBack();
    await atTarget('#week-sections-3','#week-sections-3>summary');
    await p.keyboard.press('Tab');
    assert(await previous.evaluate(b=>b.closest('.week').contains(document.activeElement)));
    assert.equal(await previous.locator('input').inputValue(),'33');
    await p.goForward();
    await atTarget('#week-sections-4','#week-sections-4>summary');
    await enlarge();
    await p.keyboard.press('Escape');
    await atTarget('#week-sections-4','#week-sections-4 .week-zoom');
    // Back to the stage heading must not send Tab to the previous answer.
    await p.goto(base+'#weeks-2');
    await visit('sections-4');
    await enlarge();
    await p.goBack();
    await atTarget('#weeks-2','#weeks-2');
    await p.keyboard.press('Tab');
    await p.locator('#plan-series>summary:focus').waitFor();
    assert.equal(await p.locator('#weeks-2').getAttribute('tabindex'),null);
    const volume=await visit('sections-4');
    await independent(volume,'2\u202f688,00','2688,00');
    const material=await visit('sections-6'),feedback=material.locator('.feedback');
    await submit(material,'14 00,00');
    await status(material,false);
    assert(!await material.locator('.answer').isVisible());
    assert((await feedback.innerText()).length>0);
    await submit(material,'1 386,0');
    await status(material,false);
    const specific=await material.locator('.specific').textContent();
    assert.match(specific,/90 %/);
    assert.equal(await feedback.innerText(),specific);
    await reload(material,'1 386,0');
    assert.equal(await feedback.innerText(),specific);
    await material.locator('.hint summary').click();
    assert(await material.locator('.hint p').isVisible());
    await submit(material,'1 400.0');
    await status(material,true,false,true);
    await reload(material,'1400.0');
    await status(material,true,false,true);
    await material.locator('.redo').click();
    assert.equal(await material.locator('input').inputValue(),'');
    // A rejected paste in a repeat must not replace the accepted first answer.
    await submit(material,'1 400,'.padEnd(48,'0')+'1');
    assert.match(await feedback.innerText(),/48/);
    assert(await material.locator('input').isEditable());
    await reload(material,'1400.0');
    await status(material,true,false,true);
    await material.locator('.redo').click();
    await submit(material,'1 400,00');
    await status(material,true);
    await reload(material,'1400.0');
    await status(material,true);
    assert.equal(await feedback.innerText(),'Повторено самостоятельно.');
    await visit('algebra-6');
    await status(first,true,true);
    assert.equal(await first.locator('input').inputValue(),'9/2');
    // Put the controls at the bottom without depending on the OS font metrics.
    // Use the keyboard so Playwright never scrolls a hidden result into view.
    await p.setViewportSize({width:1280,height:720});
    const test=await visit('sections-3');
    const field=test.locator('input');
    async function fromBottom(value,onButton,expected){
      await field.fill(value);
      if(onButton)await test.locator('form button').focus();
      await test.locator('form').evaluate(f=>f.scrollIntoView({block:'end'}));
      await p.keyboard.press('Enter');
      await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
      const message=test.locator('.feedback');
      assert.match(await message.innerText(),expected);
      const view=await test.evaluate((box,viaButton)=>{
        const visible=el=>{
          const r=el.getBoundingClientRect();
          return r.height>0 && r.top>=-1 && r.bottom<=innerHeight+1;
        };
        const input=box.querySelector('input'),result=box.querySelector('.feedback'),redo=box.querySelector('.redo');
        return [visible(input),visible(result),redo.hidden||visible(redo),
          document.activeElement===(input.readOnly && viaButton?result:input)];
      },onButton);
      assert.deepEqual(view,[true,true,true,true],'Field, message, retry and expected keyboard focus');
    }
    await fromBottom('1/0',false,/Знаменатель/);
    await fromBottom('10',true,/./);
    assert.equal(await test.locator('.feedback').innerText(),await test.locator('.specific').textContent());
    await fromBottom('6',true,/верно/i);
    await status(test,true,false,true);
    await test.locator('.redo').press('Enter');
    await fromBottom('6',false,/Повторено самостоятельно/);
    await status(test,true);
    assert.deepEqual(errors,[]);
  }finally{await context.close();}
}

(async()=>{
  const browser=await engines[engine].launch(engine==='chromium'?
    {executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH||undefined}:{executablePath:engines[engine].executablePath()});
  try{
    await review(browser);
    console.log('SOVIET_WEEK_ENTRY_OK',engine,process.env.BOOKS_ORIGIN||'local',
      'history with enlarged drawings, grouped decimals, native paste, 48-character boundary, feedback, reload and independent retry');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
