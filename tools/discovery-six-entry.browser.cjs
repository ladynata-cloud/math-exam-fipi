'use strict';
// node tools/discovery-six-entry.browser.cjs — all requests stay in the checkout.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright');

const root = path.resolve(__dirname, '..');
const origin = 'https://mathexam.space';
const scenes = ['percent', 'pythagoras', 'graph', 'probability', 'derivative', 'section3d'];
const artifacts = process.env.ARTIFACT_DIR;
const {config} = require('../trainers/discovery-workshop.js');

async function fits(view) {
  const overflow = await view.locator('html').evaluate(el => el.scrollWidth - innerWidth);
  assert(overflow <= 1, 'Horizontal overflow: ' + overflow + 'px');
}

async function checkMode(view, topic, mode) {
  const discovery = mode === 'discovery';
  await view.locator('#choose-' + mode + '[aria-pressed="true"]').waitFor();
  assert.equal(await view.locator('#stage').innerText(), discovery ? '1. Открытие' : '2. По шагам');
  const current = view.locator('#topics [aria-current="page"]');
  assert.equal(await current.evaluate(a => new URL(a.href).searchParams.get('topic')), topic);
  for (const id of ['discovery', 'practice']) {
    const button = view.locator('button#choose-' + id);
    assert(await button.isVisible() && (await button.innerText()).trim(), 'Visible mode: ' + id);
    assert.equal(await button.getAttribute('aria-pressed'), String(id === mode));
    assert.equal(await view.locator('#' + id).isVisible(), id === mode);
  }
  assert(await view.locator('#visual').isVisible());
  assert(await view.locator(discovery ? '#controls' : '#answer').isVisible());
  await fits(view);
}

async function checkDraft(view, topic) {
  const input = view.locator('#answer');
  const task = () => view.locator('#problem, #step-number, #question').allInnerTexts();
  const before = await task();
  assert(before.length === 3 && before.every(text => text.trim()));
  await input.fill('17,25');
  await view.locator('#choose-discovery').press('Space');
  await checkMode(view, topic, 'discovery');
  await view.locator('#choose-practice').press('Enter');
  await checkMode(view, topic, 'practice');
  assert(await input.evaluate(el=>{const rect=el.getBoundingClientRect();
    return document.activeElement===el && rect.top>=0 && rect.bottom<=innerHeight+1;
  }), 'Keyboard focus remains visible after returning');
  assert.deepEqual(await task(), before, 'Return to the same problem and step');
  assert.equal(await input.inputValue(), '17,25', 'Unsubmitted answer survives switching modes');
}

async function checkScene(page, scene, width) {
  const topic = scene === 'section3d' ? 'section' : scene;
  const cardURL = origin + '/?discovery=' + scene + '#school-discovery';
  const returnURL = origin + '/?discovery=' + scene + '#mx-explore-' + topic;
  const workshop = origin + '/trainers/discovery-workshop.html?topic=' + topic;
  const exploreURL = workshop + '&from=gallery';
  const practiceURL = workshop + '&start=practice';
  const card = page.locator('#mx-discover #' + scene);
  const explore = card.locator('a.mx-explore');
  const practice = card.locator('a.mx-practice');
  const activate = link => width === 390 ? link.tap() : link.press('Enter');
  const shot = async (name, target = page) => {
    if (artifacts) await target.screenshot({
      path: path.join(artifacts, topic + '-' + width + (page.viewportSize().height<700 ? 'x'+page.viewportSize().height : '') + '-' + name + '.png'),
      animations: 'disabled', ...(target === page && name !== 'viewer' ? {fullPage: true} : {})
    });
  };
  await page.goto(cardURL);
  await card.waitFor();
  for (const [link, url] of [[explore, exploreURL], [practice, practiceURL]]) {
    assert(await link.isVisible() && (await link.innerText()).trim(), 'Visible link: ' + url);
    assert.equal(await link.evaluate(a => a.href), url);
  }
  const [left, right] = await card.locator('.mx-paths a[id]').evaluateAll(links=>links.map(link=>{
    const box=link.getBoundingClientRect(), css=getComputedStyle(link);
    return {width:box.width,height:box.height,background:css.backgroundColor,color:css.color,
      font:css.fontWeight,underline:css.textDecorationLine};
  }));
  assert(left.height>=44 && Math.abs(left.width-right.width)<=1,topic+' equal choice sizes');
  assert.deepEqual({...left,width:right.width},right,topic+' equal visual emphasis');
  await fits(page);
  await shot('card', card);
  await activate(explore);
  await page.waitForURL(exploreURL);
  await checkMode(page, topic, 'discovery');
  const control = page.locator('#controls input, #controls button').first();
  assert(await control.evaluate(el=>{
    const b=el.getBoundingClientRect(),y=b.top+b.height/2;
    return b.top>=0 && b.bottom<=innerHeight+1 &&
      [0.1,0.5,0.95].every(x=>el.contains(document.elementFromPoint(b.left+b.width*x,y)));
  }),'First control is on screen and not covered by the assistant');
  await shot('discovery');
  await page.locator('#choose-practice').press('Enter');
  await checkMode(page, topic, 'practice');
  await checkDraft(page, topic);
  const back = page.locator('header [data-mathexam-home-link]');
  assert.equal(await back.evaluate(a => a.href), returnURL);
  await activate(back);
  await page.waitForURL(returnURL);
  await card.waitFor();
  await page.waitForFunction(id=>{
    const el=document.getElementById('mx-explore-'+id), b=el.getBoundingClientRect();
    return el===document.activeElement && b.top>=0 && b.bottom<=innerHeight+1;
  }, topic);
  await page.keyboard.press('Tab');
  assert(await practice.evaluate(el=>el===document.activeElement));

  await activate(practice);
  const iframe = '#home-view-stage iframe';
  const view = page.frameLocator(iframe);
  await checkMode(view, topic, 'practice');
  assert.equal(await page.locator(iframe).evaluate(frame => frame.src), practiceURL);
  await fits(page);
  await shot('viewer');
  await checkDraft(view, topic);
  await activate(page.locator('#home-view-back'));
  await card.waitFor();
  assert(await page.locator(iframe).isHidden());
  assert.equal(page.context().pages().length, 1);

  if (width === 390 || (width === 320 && page.viewportSize().height === 568)) {
    // Observe modified clicks without letting the browser launch an external tab.
    assert.equal(await explore.evaluate(a=>{
      let intercepted;
      a.addEventListener('click',event=>{
        intercepted=event.defaultPrevented;
        event.preventDefault();
      },{once:true});
      a.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,ctrlKey:true}));
      return intercepted;
    }),false);
    await activate(explore);
    await checkMode(view,topic,'discovery');
    assert.equal(await page.locator('#home-view-link').evaluate(a=>a.href),exploreURL);
    assert.equal(await view.locator('#home-link').evaluate(a=>a.href),returnURL);
    await activate(view.locator('#choose-transfer'));
    await view.locator('#result-0').fill('19,5');
    await activate(view.locator('#home-link'));
    await card.waitFor();
    await page.waitForFunction(id=>document.activeElement.id===id,'mx-explore-'+topic);
    await activate(practice);
    await checkMode(view,topic,'practice');
    assert.equal(await view.locator('#answer').inputValue(),'17,25');
    assert.equal(await page.locator('#home-view-link').evaluate(a=>a.href),practiceURL);
    await activate(page.locator('#home-view-back'));
    // The viewer closes on hashchange. Sending Enter to the hidden gallery
    // before focus returns can activate the back link a second time.
    await card.waitFor();
    await page.waitForFunction(id=>document.activeElement.id===id,'mx-practice-'+topic);
    await activate(explore);
    await checkMode(view,topic,'discovery');
    if(width===320){
      await page.goBack();
      await page.waitForFunction(id=>document.activeElement.id===id,'mx-explore-'+topic);
      await page.goForward();
      await checkMode(view,topic,'discovery');
      assert.equal(await page.locator('#home-view-back').evaluate(a=>a.href),returnURL);
    }
    await activate(view.locator('#choose-transfer'));
    assert.equal(await view.locator('#result-0').inputValue(),'19,5');
    await activate(page.locator('#home-view-back'));
    await card.waitFor();
    await page.waitForFunction(id=>document.activeElement.id===id,'mx-explore-'+topic);
  }

  await page.goto(practiceURL);
  await checkMode(page, topic, 'practice');
  assert(await page.locator('#choose-practice').evaluate(el=>{
    const rect=el.getBoundingClientRect();
    return document.activeElement===el && rect.top>=0 && rect.bottom<=innerHeight+1;
  }), 'A direct start keeps keyboard focus on screen without hiding the model');
  await shot('practice');
}

// A direct #otkryt-N entry can arrive before the lazy gallery has opened.
// Exercise the real Tab/Enter sequence rather than focusing each answer in code.
async function bookmark(context, scene, index) {
  const page=await context.newPage();
  page.setDefaultTimeout(5000);
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  try {
    const topic=scene==='section3d'?'section':scene;
    const view=page.frameLocator('#home-view-stage iframe');
    const answer=view.locator('#answer');
    const practice=page.locator('#mx-practice-'+topic);
    const enter=()=>page.keyboard.press('Enter');
    const focus=async id=>{
      const el=view.locator('#'+id);
      assert(await el.evaluate(e=>{
        const b=e.getBoundingClientRect();
        return document.activeElement===e && b.top>=-1 && b.bottom<=innerHeight+1;
      }),topic+' · visible focus on '+id);
    };
    await page.goto(origin+'/#otkryt-'+(index+29));
    await answer.waitFor();
    assert.equal(await view.locator('html').evaluate(el=>el.ownerDocument.URL),
      origin+'/trainers/discovery-workshop.html?topic='+topic+'&start=practice');
    const prompt=await view.locator('#problem').innerText();
    await answer.fill('17,25');
    await page.locator('#home-view-back').press('Enter');
    await page.waitForFunction(id=>{
      const el=document.getElementById(id),b=el.getBoundingClientRect();
      return el===document.activeElement && b.top>=-1 && b.bottom<=innerHeight+1;
    },'mx-practice-'+topic);
    assert(await practice.isVisible());
    await enter();
    await answer.waitFor();
    assert.equal(await answer.inputValue(),'17,25');
    assert.equal(await view.locator('#problem').innerText(),prompt);
    await view.locator('#choose-practice').focus();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    const cfg=config[topic];
    for (const step of cfg.steps(cfg.cases[1])) {
      await focus('answer');
      await page.keyboard.press('Control+a');
      await page.keyboard.type(String(step.a));
      await enter();
      await focus('next-step');
      await enter();
    }
    await focus('summary-title');
    const summary=await view.locator('#summary-text').innerText();
    assert.match(summary,/0 разных шагов.*4 разных шагов/);
    await view.locator('#again').press('Enter');
    await view.locator('#choose-practice').press('Enter');
    assert(await view.locator('#summary').isVisible());
    assert.equal(await view.locator('#summary-text').innerText(),summary);
    if(topic==='pythagoras'){
      // Move to an arrow in the same event turn as the return. Delaying
      // this test by a frame would miss an intermittent second focus().
      for(const [from,arrow,to] of [['pythagoras','mx-prev','percent'],['percent','mx-next','pythagoras']]){
        await page.evaluate(id=>{
          window.addEventListener('hashchange',()=>document.getElementById(id).focus(),{once:true});
        },arrow);
        await page.locator('#home-view-back').press('Enter');
        await page.waitForFunction(id=>location.hash==='#mx-practice-'+id,from);
        assert.equal(await page.evaluate(async()=>{
          await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
          return document.activeElement.id;
        }),arrow,'gallery return stole arrow focus');
        await enter();
        const link=page.locator('#mx-practice-'+to);
        await link.waitFor();await link.press('Enter');
        await answer.waitFor();
        await checkMode(view,to,'practice');
        assert.equal(await answer.inputValue(),'','the previous topic must not supply a draft');
        await answer.fill('17,25');
      }
    }
    if(topic==='percent'){
      const next=view.locator('#topics a[href="?topic=graph"]');
      const expected=await next.evaluate(a=>a.href);
      await next.press('Enter');
      await page.waitForFunction(url=>document.getElementById('home-view-link').href===url,expected);
      assert.equal(await page.locator('#home-view-link').getAttribute('target'),'_blank');
    }
    assert.deepEqual(errors,[]);
  } finally { await page.close(); }
}

async function verify(browser, width, height, bookmarksOnly=false) {
  const context = await browser.newContext({
    viewport: {width, height}, hasTouch: width < 760, reducedMotion: 'reduce', serviceWorkers: 'block'
  });
  try {
    const errors = [];
    await context.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.origin !== origin) return route.abort();
      const file = path.resolve(root, '.' + decodeURIComponent(url.pathname), url.pathname.endsWith('/') ? 'index.html' : '');
      if (!file.startsWith(root + path.sep) || !fs.statSync(file, {throwIfNoEntry: false})?.isFile()) {
        if (['script', 'stylesheet', 'document'].includes(route.request().resourceType())) errors.push(url.pathname);
        return route.abort();
      }
      return route.fulfill({path: file});
    });
    if (height<=640) {
      for (const [i,scene] of scenes.entries()) await bookmark(context,scene,i);
      assert.deepEqual(errors,[]);
      console.log('BOOKMARKS OK',width,'x',height,'6 direct links, draft, keyboard steps, result and topic change');
    }
    if (bookmarksOnly) return;
    const page = await context.newPage();
    page.setDefaultTimeout(6500);
    page.on('pageerror', error => errors.push(error.message));
    for (const scene of scenes) {
      try {
        await checkScene(page, scene, width);
        assert.deepEqual(errors, []);
      } catch (error) {
        console.error(width, scene, page.url(), errors);
        throw error;
      }
    }
    console.log('PASS', width, 'x', height, 'px: six gallery returns, viewers, drafts and direct practice links');
  } finally { await context.close(); }
}

(async () => {
  const executablePath = process.env.CHROMIUM_PATH || (fs.existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined);
  const browser = await chromium.launch({executablePath});
  try {
    await verify(browser,568,320,true);
    for (const [width, height] of [[320, 568], [360, 640], [320, 740], [360, 800], [390, 844], [1280, 900]]) await verify(browser, width, height);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
