'use strict';
const assert = require('node:assert/strict');
const {createServer} = require('node:http');
const {readFile, stat} = require('node:fs/promises');
const path = require('node:path');
const {chromium} = require('playwright');

const root = path.resolve(__dirname, '..');
const server = createServer(async (req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    let file = path.resolve(root, '.' + pathname);
    if (file !== root && !file.startsWith(root + path.sep)) return res.writeHead(403).end();
    if ((await stat(file)).isDirectory()) file = path.join(file, 'index.html');
    const types = {'.html':'text/html', '.css':'text/css', '.js':'text/javascript', '.json':'application/json'};
    res.setHeader('Content-Type',(types[path.extname(file)] || 'application/octet-stream') + '; charset=utf-8');
    res.end(await readFile(file));
  } catch { res.writeHead(404).end(); }
});

const courses = ['/foundations/','/equations/linear-pilot/','/geometry-course/','/courses/','/oge/','/ege-baza/','/ege-profil/'];

async function run(browser, origin, viewport, javaScriptEnabled, entry) {
  const context = await browser.newContext({viewport,hasTouch:true,javaScriptEnabled});
  try {
    await context.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
    const page = await context.newPage();
    page.setDefaultTimeout(5000);
    await page.goto(origin + '/');
    if (entry === '/') {
      assert.equal(await page.locator('#learning-journey').count(), 1);
      for (const href of ['#learning-journey','/trainers/','/foundations/','/school-discovery/']) {
        assert(await page.locator('a[href="'+href+'"]').count(), 'homepage retains '+href);
      }
      if (!javaScriptEnabled) {
        const routes = page.locator('#sj-fallback a:visible');
        assert.deepEqual(await routes.evaluateAll(nodes => nodes.map(a => a.getAttribute('href'))), courses);
      }
      const doors = page.locator('#vybor .mx-doors > a:visible');
      assert.deepEqual(await doors.evaluateAll(items=>items.map(el=>el.getAttribute('href'))),
        ['/catalog/?view=school','/catalog/?view=exam','/pedagogam/'], 'three public starting points');
      const lab = page.locator('#home-title[href="#laboratoriya"]');
      assert(await lab.isVisible(), 'the first screen offers the laboratory');
      await lab.click();
      await page.locator('#laboratoriya').waitFor({state:'visible'});
      assert.equal(await page.locator('.picker-card:visible').count(), 6);
      assert(await page.locator('#mx-discover').isHidden(), 'examples open on demand');
      if (javaScriptEnabled) {
        await page.locator('.picker-card[href="#schet"]').click();
        await page.locator('#schet a[href="/trainers/long-division-stepwise.html"]').click();
        await page.locator('#home-view-stage iframe').waitFor({state:'visible'});
        assert.equal(await page.locator('#home-view-stage iframe').getAttribute('src'), origin + '/trainers/long-division-stepwise.html');
        await page.locator('#home-view-back').click();
        await page.locator('#count-title').waitFor({state:'visible'});
        await page.locator('#schet .picker-back').click();
        await lab.waitFor({state:'visible'});
        await lab.click();
      }
      await page.locator('.examples-link').click();
      assert(await page.locator('.gallery-back').isVisible());
    } else {
      await page.goto(origin + '/school-discovery/');
    }
    if (entry === '/' && javaScriptEnabled) {
      const carousel = page.locator('#mx-discover');
      await carousel.waitFor({state:'visible'});
      assert(await page.locator('#school-discovery .demo').isHidden(), 'legacy model is only a fallback');
      assert.equal(await carousel.locator('.scene').count(),10);
      const visible = () => carousel.locator('.scene:visible');
      const choose = async i => {
        const old=Number(await page.locator('#mx-current').innerText())-1;
        for(let k=0;k<(i-old+10)%10;k++) await page.locator('#mx-next').click();
        assert.equal(await visible().locator('.viz .mx-arrow').count(),2);
        assert.equal(await visible().count(),1);
        assert.equal(await page.locator('#mx-current').innerText(),String(i+1));
        assert(await visible().locator('.mx-practice').isVisible());
        assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'scene fits viewport');
      };
      const click = id => page.locator('#'+id).click();
      const answer = (id, value) => page.locator(`#${id}Choices button[value="${value}"]`);
      const range = async (id,value) => page.locator('#'+id).evaluate((el,v)=>{el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}));},String(value));
      await click('balNext');
      assert.match(await page.locator('#balEq').textContent(), /2x < 11/);
      await click('balOther'); await click('balNext');
      assert.match(await page.locator('#balEq').textContent(), /x = 4/);
      await click('mx-next');
      assert.equal(await page.locator('#mx-current').innerText(),'2');
      await answer('frac',4).tap();
      assert.match(await page.locator('#fracResult').innerText(), /трети.*внутри кусочка/);
      assert(await page.locator('#fracNext').isHidden());
      await answer('frac',6).press('Space');
      assert(await page.locator('#fracNext').evaluate(el=>el===document.activeElement));
      await click('fracNext');
      assert(await page.locator('#fracResult').evaluate(el=>el.classList.contains('done')));
      await click('fracReset');
      assert(await answer('frac',2).isVisible());
      await choose(2); await range('numRange',2);
      await page.locator('#numRange').press('ArrowRight');
      assert.match(await page.locator('#numResult').innerText(), /Приземлились на ноль/);
      assert.equal(await page.locator('#numZero').getAttribute('opacity'), '1');
      await page.locator('#numRange').press('ArrowRight');
      assert.match(await page.locator('#numResult').innerText(), /справа от нуля/);
      await range('numRange',5);
      assert(await page.locator('#numResult').evaluate(el=>el.classList.contains('done')));
      await choose(3); await answer('dec',100).press('Enter');
      assert.match(await page.locator('#decResult').innerText(), /умножили на 100/);
      await answer('dec',10).tap();
      assert.match(await page.locator('#decResult').innerText(), /вправо/);
      await click('decNext');
      assert(await page.locator('#decResult').evaluate(el=>el.classList.contains('done')));
      await choose(4); await answer('pct',200).click();
      assert.match(await page.locator('#pctResult').innerText(), /десять клеток/);
      assert(await page.locator('#pctRange').isHidden());
      await answer('pct',20).click();
      await range('pctRange',25);
      assert.match(await page.locator('#pctResult').textContent(),/25/);
      assert.equal(await page.locator('#pctBoard .pct-cell').count(),100);
      assert.equal(await page.locator('#pctBoard .pct-discount').count(),25);
      assert.equal(await page.locator('#pctBoard .pct-paid').count(),75);
      await click('pctPlus');
      assert.equal(await page.locator('#pctBoard .pct-discount').count(),26);
      assert.match(await page.locator('#pctPrice').textContent(),/1\s*480/);
      await range('pctRange',100);
      assert.equal(await page.locator('#pctBoard .pct-discount').count(),100);
      assert.match(await page.locator('#pctPrice').textContent(),/0 ₽/);
      await click('pctReset');
      assert.equal(await page.locator('#pctBoard .pct-paid').count(),100);
      assert(await answer('pct',20).isVisible());
      await choose(5); await answer('py',24).click();
      assert.match(await page.locator('#pyResult').innerText(), /шестнадцать/);
      await answer('py',25).press('Enter');
      assert.match(await page.locator('#pyResult').textContent(),/9 \+ 16 = 25/);
      assert.equal(await page.locator('#pyTiles rect').count(), 25);
      await choose(6); await range('graphK',-1); await range('graphB',2);
      assert.match(await page.locator('#graphFormula').textContent(),/−x \+ 2/);
      await choose(7); await click('probOne');
      assert.match(await page.locator('#probResult').textContent(),/из 1/);
      await choose(6);
      assert.equal(await page.locator('#graphK').inputValue(), '-1');
      assert.equal(await page.locator('#graphB').inputValue(), '2');
      assert.match(await page.locator('#graphFormula').textContent(), /−x \+ 2/);
      await choose(7);
      assert.match(await page.locator('#probResult').textContent(), /из 1/, 'return preserves the recorded trial');
      await choose(8);
      assert.equal(await page.locator('#derSlopeLabel').textContent(),'Наклон секущей');
      assert.equal(await page.locator('#derSlope').textContent(),'3,50');
      await page.locator('#derStops button[value="-0.5"]').click();
      assert.equal(await page.locator('#derSlope').textContent(),'1,50');
      await page.locator('#derStops button[value="0.5"]').click();
      assert.equal(await page.locator('#derSlope').textContent(),'2,50');
      await page.locator('#derStops button[value="0"]').press('Enter');
      assert.equal(await page.locator('#derSlopeLabel').textContent(),'Наклон касательной');
      assert.equal(await page.locator('#derSlope').textContent(),'2,00');
      assert.equal(await page.locator('#derLine').getAttribute('opacity'),'0');
      assert(await page.locator('#derResult').evaluate(el=>el.classList.contains('done')));
      await choose(9); await click('cubeSix');
      assert.equal(await page.locator('#cubeRange').inputValue(),'0.55','hint does not move the plane');
      await range('cubeRange',1.5);
      assert.equal(await page.locator('#cubeTValue').innerText(),'t = 1,50');
      assert.match(await page.locator('#cubeName').textContent(),/Шестиугольник/);
      assert.equal(await page.locator('#cubeOutline line').count(),6);
      assert.equal(await page.locator('#cubeOutline line[stroke-dasharray="4 3"]').count(),3);
      await range('cubeRange',2);
      assert.match(await page.locator('#cubeName').textContent(),/Треугольник/);
      await click('mx-next');
      assert.equal(await page.locator('#mx-current').innerText(),'1');
      assert.match(await page.locator('#balEq').textContent(),/x = 4/,'state survives changing scenes');
      await click('balReset');
      assert.match(await page.locator('#balEq').textContent(),/2x \+ 3 = 11/);
      await click('balOther');
      assert.match(await page.locator('#balEq').textContent(),/2x \+ 3 > 8/);
      await click('balReset');
      await click('mx-prev');
      assert.equal(await page.locator('#mx-current').innerText(),'10');
      for (const [i, topic] of ['percent','pythagoras','graph','probability','derivative','section'].entries()) {
        await choose(i+4);
        await visible().locator('.mx-practice').click();
        const inside = page.frameLocator('#home-view-stage iframe');
        const question = inside.locator('#question');
        await question.waitFor({state:'visible'});
        assert.equal(await inside.locator('#stage').textContent(), '2. По шагам', topic);
        assert((await question.innerText()).trim(), 'first question is populated: ' + topic);
        await inside.locator('#check').focus();
        await question.click();
        assert(await inside.locator('#answer').evaluate(el => el === document.activeElement), 'clicking the question focuses the answer: ' + topic);
        if (topic === 'percent') {
          await inside.locator('#answer').fill('8');
          await inside.locator('#check').click();
          assert(await inside.locator('#next-step').isVisible(), 'first percent step accepts the answer from the carousel');
        }
        assert.match(await page.locator('#home-view-stage iframe').getAttribute('src'), new RegExp('topic=' + topic + '&start=practice'));
        await page.locator('#home-view-back').click();
        await carousel.waitFor({state:'visible'});
        assert.equal(await page.locator('#mx-current').innerText(), String(i+5), 'return to the same scene');
      }
      await page.locator('.gallery-back').click();
      await page.locator('#home-title').waitFor({state:'visible'});
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'no horizontal overflow');
      return;
    }
    const model = page.locator('#school-discovery'), source = model.locator('#strip2'), target = model.locator('#strip1');
    const result = model.locator('#equals'), toggle = model.locator('#toggle-strips');
    if (!javaScriptEnabled) {
      assert(await source.isDisabled());
      assert(await toggle.isHidden());
      const summary = model.locator('details summary').first();
      await summary.click();
      assert.match(await summary.locator('..').innerText(), /четверти|2\s*\/\s*4/i);
      return;
    }
    assert(await source.isEnabled());
    const difference = async () => (await source.boundingBox()).y - (await target.boundingBox()).y;
    if (entry === '/') {
      const bounds = await toggle.boundingBox();
      assert(bounds && bounds.y >= 0 && bounds.y + bounds.height <= viewport.height,
        'primary action inside the initial viewport at '+viewport.width+'px');
      assert.equal(await page.evaluate(() => scrollY), 0);
      // page.mouse.click deliberately avoids Playwright's automatic scroll-into-view.
      await page.mouse.click(bounds.x + bounds.width/2, bounds.y + bounds.height/2);
      assert.match(await result.innerText(), /Вы совместили/);
      assert(Math.abs(await difference()) < 1);
      assert.equal(await page.evaluate(() => scrollY), 0);
      await toggle.click();
    }
    await source.scrollIntoViewIfNeeded();
    const initial = await difference();
    assert(initial > 20, 'bands start separate');
    assert(Math.abs((await source.boundingBox()).width - (await target.boundingBox()).width) < 1);
    await source.focus();
    await source.press('ArrowUp');
    assert(Math.abs(await difference() - 0.75 * initial) < 1);
    await source.press('ArrowDown');
    assert(Math.abs(await difference() - initial) < 1);
    for (let step = 0; step < 4; step++) await source.press('ArrowUp');
    assert(Math.abs(await difference()) < 1);
    assert.match(await result.innerText(), /Вы совместили/);
    await toggle.click();
    await source.tap();
    assert(Math.abs(await difference()) < 1);
    await toggle.click();
    assert.equal(await toggle.innerText(), 'Наложить полоски');
    await toggle.click();
    assert(Math.abs(await difference()) < 1);
    assert((await result.innerText()).trim());
    assert.equal(await toggle.innerText(), 'Развести полоски');
    await toggle.click();
    assert.equal(await result.innerText(), '');
    assert(Math.abs(await difference() - initial) < 1);
    await source.scrollIntoViewIfNeeded();
    let start = await source.boundingBox(), finish = await target.boundingBox();
    const x = start.x + start.width/2;
    await page.mouse.move(x, start.y + 5); await page.mouse.down();
    await page.mouse.move(x, (start.y + finish.y)/2 + 5, {steps:4}); await page.mouse.up();
    assert.equal(await result.innerText(), '', 'incomplete drag is not a successful click');
    await toggle.click(); // Complete the partial comparison.
    await toggle.click(); // Return to two separate bands.
    await source.scrollIntoViewIfNeeded();
    start = await source.boundingBox(); finish = await target.boundingBox();
    const session = await context.newCDPSession(page);
    await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y:start.y+5}]});
    await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:finish.y+5}]});
    await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    assert.match(await result.innerText(), /Вы совместили/);
    assert(Math.abs(await difference()) < 1);
    assert.equal(new URL(page.url()).pathname, entry, 'alignment does not navigate away');
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  } finally { await context.close(); }
}

async function checkDirectLessons(browser, origin) {
  const page = await browser.newPage({viewport: {width: 320, height: 640}});
  await page.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
  try {
    for (const [topic, task] of [['drobi', '#fs-parts'], ['procenty', '.part-intro-strip']]) {
      await page.goto(origin + '/#' + topic);
      const lesson = page.locator('#' + topic + ' [data-open-page]');
      const address = await lesson.getAttribute('href');
      const oldPosition = await lesson.evaluate(node => [...document.querySelectorAll('[data-home-view], .picker-lesson, .mx-practice')].indexOf(node) + 1);
      await lesson.focus();
      await lesson.press('Enter');
      await page.waitForURL(origin + address);
      await page.locator(task).waitFor({state: 'visible'});
      await page.goBack();
      assert.equal(new URL(page.url()).hash, '#' + topic);
      await page.goto(origin + '/#otkryt-' + oldPosition);
      await page.waitForURL(origin + address);
      await page.locator(task).waitFor({state: 'visible'});
    }
  } finally { await page.close(); }
}

async function runWorkshopExperiments(browser, origin) {
  const page = await browser.newPage({viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'});
  try {
    await page.goto(origin + '/trainers/discovery-workshop.html?topic=probability');
    for (const n of [20,200,2000]) await page.getByRole('button',{name:n+' опытов',exact:true}).tap();
    for (const [i,n] of [20,200,2000].entries()) {
      const label = await page.locator('.sample-results li').nth(i).innerText();
      const count = Number(label.match(/: (\d+) /)?.[1]);
      assert(label.startsWith(n+' опытов:') && count >= 0 && count <= n, label);
    }
    await page.getByRole('button',{name:'Заново',exact:true}).press('Enter');
    assert.equal(await page.locator('.sample-results').count(),0);

    await page.goto(origin + '/trainers/discovery-workshop.html?topic=section');
    await page.getByRole('button',{name:'Параллельно грани'}).tap();
    assert.match(await page.locator('#observation').innerText(),/Квадрат/);
    await page.getByRole('button',{name:'По диагонали'}).press('Enter');
    assert.match(await page.locator('#observation').innerText(),/Прямоугольник/);
    const t = page.locator('#controls input');
    assert(await t.isHidden() && await t.isDisabled(), 'fixed plane has no adjustable parameter');
    assert.match(await page.locator('#visual .legend').innerText(),/x = y/);
    const previous = await t.inputValue();
    await page.getByRole('button',{name:'Вернуть наклонную плоскость'}).press('Enter');
    assert(await t.isVisible() && await t.isEnabled());
    assert.equal(await t.inputValue(),previous);
    await t.press('ArrowRight');
    assert(Number(await t.inputValue()) > Number(previous));
    assert.match(await page.locator('#visual .legend').innerText(),/x \+ y \+ z/);

    await page.goto(origin + '/trainers/discovery-workshop.html?topic=percent&start=practice');
    const answer = page.locator('#answer');
    const model = page.locator('#visual');
    const next = page.locator('#next-step');
    const submit = async value => { await answer.fill(String(value)); await answer.press('Enter'); };
    const solve = async value => {
      await submit(value);
      assert(await answer.isDisabled(), 'accepted answer is locked');
      await next.press('Enter');
    };
    const expectScore = async (independent, assisted) => {
      const text = await page.locator('#summary-text').innerText();
      assert.match(text, new RegExp('\\b' + independent + ' разных шагов самостоятельно с первой числовой попытки'));
      assert.match(text, new RegExp('\\b' + assisted + ' разных шагов с моделью, подсказкой или исправлением'));
    };
    assert(await model.isVisible(), 'the guided example starts with its model');
    for (const value of [8,120,85]) await solve(value);
    for (const [value,diagnosis] of [[120,/сумма скидки/],[800,/цена до скидки/],[15,/в процентах/]]) {
      await submit(value);
      assert.match(await page.locator('#feedback').innerText(),diagnosis);
      assert.equal(await answer.inputValue(),String(value));
    }
    await solve(680);
    await expectScore(0,4);

    await page.locator('#next-example').tap();
    assert.match(await page.locator('#problem').innerText(),/1500 ₽/);
    assert(await model.isHidden(), 'the new example starts unaided');
    for (const value of [15,600,60]) await solve(value);
    await submit(600);
    assert.match(await page.locator('#feedback').innerText(),/сумма скидки/);
    await solve(900);
    await expectScore(3,5);

    await page.locator('#retry').tap();
    for (const value of [15,600,60,900]) await solve(value);
    await expectScore(3,5); // A clean replay cannot reclassify a credited step.

    await page.locator('#next-example').tap();
    assert.match(await page.locator('#problem').innerText(),/2400 ₽/);
    assert(await model.isHidden());
    await page.locator('#hint').tap();
    assert.match(await page.locator('#feedback').innerText(), /2400/);
    await solve(24);
    await solve(840); // The preceding step's hint does not carry over.
    await page.locator('#show-model').tap();
    assert(await model.isVisible());
    await solve(65);
    assert(await model.isVisible(), 'an opened model remains available on the next step');
    await solve(1560);
    await expectScore(4,8);
  } finally { await page.close(); }
}

// The URL is the saved bookmark, with no previously selected scene. Test
// each real child document, including both non-text experiments.
async function checkBookmarks(browser, origin, width) {
  const destinations=[
    '/equations/linear-pilot/#balance-lab',
    '/foundations/fraction-studio.html#ribbon-play',
    '/trainers/negative-numbers-line.html',
    '/trainers/long-division-stepwise.html#decimalDivisor',
    ...['percent','pythagoras','graph','probability','derivative','section']
      .map(topic=>'/trainers/discovery-workshop.html?topic='+topic+'&start=practice')
  ];
  const scenes=['balance','fractions','negative','decimal','percent','pythagoras','graph','probability','derivative','section3d'];
  for(const [index,destination] of destinations.entries()){
    const page=await browser.newPage({viewport:{width,height:width===320?640:900},hasTouch:true,reducedMotion:'reduce'});
    try{
      const errors=[];
      page.on('pageerror',error=>errors.push(error.message));
      await page.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
      page.setDefaultTimeout(6000);
      const address=origin+'/#otkryt-'+(25+index);
      await page.goto(address);
      const child=page.frameLocator('#home-view-stage iframe');
      const find=selector=>child.locator(selector);
      const check=async()=>{
        if(index===0)assert.equal(await find('#balance-equation').textContent(),'3x < 11');
        else if(index===1)assert(await find('#ribbon-next').isVisible());
        else if(index===2)assert.equal(await find('#svg .pt.start').count(),1);
        else assert.equal(await find('#answer').inputValue(),'17');
      };
      assert.equal(await page.locator('#home-view-stage iframe').getAttribute('src'),origin+destination);
      if(index===0)await find('#balance-left').press('Enter');
      else if(index===1)await find('#ribbon-handle').press('ArrowLeft');
      else if(index===2){
        assert(await find('#mode').evaluate(group=>group.scrollWidth<=group.clientWidth+1));
        await find('#mode [data-v=mix]').tap();
        assert(await find('#mode [data-v=mix].active').isVisible());
        const from=Number(await find('#expr span').first().innerText());
        await find('#svg .pt').nth(from+10).locator('circle').last().tap();
      }else await find('#answer').fill('17');
      await check();
      assert(await find('body').evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      await page.locator('#home-view-back').press('Enter');
      const action=page.locator('#mx-discover #'+scenes[index]+' .mx-practice');
      await action.waitFor({state:'visible'});
      await page.waitForFunction(()=>document.activeElement.matches('.scene:not([hidden]) .mx-practice'));
      assert.equal(await page.locator('#mx-current').innerText(),String(index+1));
      assert.equal(await action.getAttribute('href'),destination);
      await page.keyboard.press('Enter');
      await page.waitForURL(address);
      await page.locator('#home-viewer').waitFor();
      await check();
      if(index===2){
        // Solve from the printed expression, not from the app's answer key.
        const calculate=text=>{
          const parts=text.replaceAll('−','-').match(/^(-?\d+) ([+-]) \(?(-?\d+)\)?/);
          assert(parts,text);
          return Number(parts[1])+(parts[2]==='+'?1:-1)*Number(parts[3]);
        };
        const end=calculate(await find('#expr').textContent());
        await find('#svg .pt').nth(end+10).locator('circle').last().tap();
        await find('#ans').fill(String(end));
        await find('#ans').press('Enter');
        const next=find('.line-transfer');
        await next.waitFor();
        const answer=calculate(await next.locator('span').textContent());
        await next.locator('input').fill(String(answer));
        await next.locator('input').press('Enter');
        assert.match(await next.locator('[role=status]').innerText(),/Верно/);
      }
      await page.goBack();
      await action.waitFor({state:'visible'});
      await page.locator('.gallery-back').click();
      await page.locator('#home-view-stage iframe').waitFor({state:'detached'});
      assert.equal(await page.locator('#home-view-stage iframe').count(),0,'leaving the gallery releases the draft');
      assert.deepEqual(errors,[],destination);
      console.log('PASS bookmark, return, resume and exit',width,scenes[index]);
    }finally{await page.close();}
  }
}

(async () => {
  await new Promise((resolve, reject) => { server.once('error',reject); server.listen(0,'127.0.0.1',resolve); });
  let browser;
  try {
    browser = await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH, headless:true});
    const origin = 'http://127.0.0.1:' + server.address().port;
    for (const [width,height] of [[320,740],[390,844],[1280,900]]) {
      for (const enabled of [true,false]) {
        for (const entry of ['/','/school-discovery/']) await run(browser,origin,{width,height},enabled,entry);
      }
    }
    for(const width of [320,1280])await checkBookmarks(browser,origin,width);
    await checkDirectLessons(browser, origin);
    await runWorkshopExperiments(browser,origin);
    console.log('SCHOOL_DISCOVERY_BROWSER_OK: ten homepage discoveries at 320/390/1280, preserved state, standalone workshop keyboard/touch, no-JS explanation and seven course links');
  } finally { await browser?.close(); await new Promise(resolve => server.close(resolve)); }
})().catch(error => { console.error(error); process.exitCode=1; });
