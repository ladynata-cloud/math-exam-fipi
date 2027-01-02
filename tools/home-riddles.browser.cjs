'use strict';
// node tools/home-riddles.browser.cjs. Load the public entry and its real resources from the checkout.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const origin = 'https://mathexam.space';

async function verify(width) {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try {
    const page = await browser.newPage({
      viewport:{width,height:844}, reducedMotion:'reduce', hasTouch:width < 760, serviceWorkers:'block'
    });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.setDefaultTimeout(6000);
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.origin !== origin) return route.abort();
      const file = path.resolve(root, '.' + (url.pathname === '/' ? '/index.html' : url.pathname));
      if (!file.startsWith(root + path.sep) || !fs.statSync(file,{throwIfNoEntry:false})?.isFile()) {
        errors.push(url.pathname);
        return route.abort();
      }
      return route.fulfill({path:file});
    });
    await page.goto(origin + '/');
    const lab = page.locator('#home-title[href="#laboratoriya"]');
    const home = page.locator('#laboratoriya .mx-lab-heading a[href="#vybor"]');
    const activity = id => page.locator('#laboratoriya .picker-more a[href="#'+id+'"]');
    const openLab = async () => {
      await lab.click();
      await page.locator('#laboratoriya').waitFor();
      assert(await activity('7-9').isVisible() && await activity('teacher').isVisible());
    };
    await openLab();
    const byId = id => page.locator('#mxq-' + id);
    const click = id => byId(id).click();
    const choose = (key, index) => byId('play').locator('[data-' + key + '="' + index + '"]').click();
    const fits = async () => {
      const issues = await page.evaluate(() => {
        const bad = [...document.querySelectorAll('.mx-home-puzzles button, .mx-home-puzzles input, .mx-home-puzzles p, .mx-home-puzzles a')]
          .filter(el => el.clientWidth && el.scrollWidth > el.clientWidth + 2)
          .map(el => el.outerHTML.slice(0,90));
        if (document.documentElement.scrollWidth > innerWidth + 1) bad.push('page overflow');
        return bad;
      });
      assert.deepEqual(issues, []);
    };
    const set = (id, value) => byId(id).evaluate((el, n) => {
      el.value = n;
      el.dispatchEvent(new Event('input',{bubbles:true}));
    }, value);
    assert.match(await byId('play').innerText(), /Кто впереди после шести шагов/);
    assert.equal(await page.locator('#mx-discover .scene').count(), 10);
    assert.equal(await page.locator('#mx-school-query').count(), 1);
    assert.equal(await page.locator('#vybor .choices a').count(), 6);
    assert.equal(await page.locator('[data-home-view], .picker-lesson, .mx-practice').nth(20).getAttribute('href'), '/trainers/oge-task6-fractions.html');
    assert.equal(await byId('practice').getAttribute('href'),origin + '/trainers/oge-task14-progressions.html');
    if (width <= 760) assert((await byId('riddle').boundingBox()).y < (await page.locator('#vybor .choices').boundingBox()).y);
    await fits();
    if(width<=760){
      const launcher=page.locator('header #maxexam-public-assistant .launcher');
      assert.equal(await launcher.evaluate(el=>getComputedStyle(el).position),'static');
      await launcher.click();
      const chat=page.locator('#maxexam-public-assistant textarea');
      await chat.waitFor();
      await chat.press('Escape');
      assert(!await chat.isVisible());
    }
    const age = id => page.locator('#atlas-tab-'+id);
    const panel = id => page.locator('#atlas-part-'+id);
    await home.click();
    await age('5-6').press('ArrowRight');
    assert(await panel('oge-graph').isVisible());
    await openLab();
    await activity('7-9').press('Enter');
    await panel('7-9').waitFor();
    assert(await panel('7-9').isVisible());
    const area=panel('7-9');
    const week='a[href="/trainers/oge-1-5-trainers/practice-1-5-map.html#week"]';
    await area.locator('.mx-related > summary').click();
    assert(await area.locator(week).isVisible());
    await area.locator('.at-toggle').click();
    assert.match(await area.locator('svg').getAttribute('aria-label'),/12 м на 6 м/);
    const classGrid=area.locator('a[href="/school-discovery/class-set.html?topic=grid"]');
    for(const [answer, expected] of [['36',/Как ты получил 36/],['72',/Верно/]]){
      await area.locator('input').fill(answer);
      await area.locator('.at-main').click();
      assert.match(await area.locator('.at-note').innerText(),expected);
      assert.equal(await classGrid.isVisible(),answer==='72');
    }
    await age('10-11').click();
    const tangent=panel('10-11');
    await tangent.locator('.mx-related > summary').click();
    for(const name of ['derivative','section3d']){
      assert(await tangent.locator('.at-aside a[href="/?discovery='+name+'#school-discovery"]').isVisible());
    }
    await tangent.locator('[type=range]').press('Home');
    assert.match(await tangent.locator('.ap-work svg[role=img]').getAttribute('aria-label'),/касательная/);
    await tangent.locator('[name=guess]').fill('2');
    await tangent.locator('.at-main').click();
    assert.match(await tangent.locator('.at-note').innerText(),/Верно/);
    await openLab();
    await activity('teacher').press('Enter');
    await panel('teacher').waitFor();
    assert(await panel('teacher').locator(week).isVisible());
    const teacher=panel('teacher');
    assert.deepEqual(await teacher.locator('a:visible').evaluateAll(items=>items.map(a=>a.getAttribute('href'))),[
      '/pedagogam/', '/school-discovery/class-set.html',
      '/trainers/oge-1-5-trainers/practice-1-5-map.html#week',
      '/downloads/pedagogam/grid-sheet.pdf', '/pedagogam/deepseek/', '/downloads/pedagogam/MathExam-Web.zip'
    ]);
    const drawing=teacher.locator('.at-four svg');
    const values=()=>drawing.locator('text').allTextContents();
    assert.deepEqual(await values(),['8','12','7','?','P']);
    await teacher.locator('.at-toggle').click();
    assert.match(await drawing.getAttribute('aria-label'),/высоты/);
    assert(await teacher.locator('.at-clue').isVisible());
    assert.deepEqual(await values(),['8','12','7','?','P']);
    await teacher.locator('summary').press('Enter');
    await page.waitForFunction(()=>document.querySelector('.at-four svg').getAttribute('aria-label').includes('справа 13'));
    assert.match(await teacher.locator('.at-equality').innerText(),/8 . 12 . 7 = 13 см²/);
    for (const expected of [[13,7,7,13],[13,7,12,8],[6,14,14,6]]) {
      await teacher.locator('[data-shift]').press('Enter');
      assert.deepEqual((await values()).slice(0,4).map(Number),expected);
    }
    await teacher.locator('[data-reset]').click();
    assert.deepEqual(await values(),['8','12','7','?','P']);
    assert(!await teacher.locator('.at-equality').isVisible());
    assert(!await teacher.locator('.at-clue').isVisible());
    assert(await panel('teacher').locator('a[href="/school-discovery/class-set.html"]').isVisible());
    for (const file of ['grid-sheet.pdf','MathExam-Web.zip']) {
      const link=teacher.locator('a[download][href="/downloads/pedagogam/'+file+'"]');
      assert(await link.isVisible());
      const downloaded=await link.evaluate(async a=>{
        const response=await fetch(a.href);
        const bytes=new Uint8Array(await response.arrayBuffer());
        return [response.status,bytes.length,String.fromCharCode(...bytes.subarray(0,4))];
      });
      const size=fs.statSync(path.join(root,'downloads/pedagogam',file)).size;
      assert.deepEqual(downloaded,[200,size,file.endsWith('.pdf')?'%PDF':'PK\x03\x04']);
    }
    assert(!await page.locator('#jan-ege-2027').isVisible());
    await fits();
    await page.reload();
    assert(await panel('teacher').isVisible());
    await age('5-6').click();
    await openLab();
    const visualOnly = async () => {
      assert.equal(await byId('riddle').locator('form,textarea,input:not([type=range])').count(),0);
      assert.doesNotMatch(await byId('riddle').innerText(),/Верни прежнюю цену|Проверить|Нужна подсказка/);
      await fits();
    };
    const race=async(a,b)=>{
      const widths=await byId('bars').locator('.bar i').evaluateAll(nodes=>nodes.map(el=>el.getBoundingClientRect().width/el.parentElement.getBoundingClientRect().width));
      assert(Math.abs(widths[0]-a/64)<.001 && Math.abs(widths[1]-b/64)<.001);
      assert.equal(await byId('raceA').textContent(),String(a));
      assert.equal(await byId('raceB').textContent(),String(b));
    };
    const money=async(a,b)=>{
      for(const [shop,price] of [['A',a],['B',b]]){
        assert.equal(await byId('pay'+shop).textContent(),price+' ₽');
        assert.equal(await byId('save'+shop).textContent(),(100-price)+' ₽');
        const group=byId('coins').locator('[data-shop="'+shop+'"]');
        assert.equal(await group.locator('use.mxq-stash').count(),100-price);
        assert.equal(await group.locator('use:not(.mxq-stash)').count(),price);
      }
    };
    for(const [i,guess] of [0,2,2,0,1,2,1,2,0,0].entries()){
      assert.match(await byId('pick').innerText(),new RegExp('Загадка '+(i+1)+' из 10'));
      assert.equal(await byId('schoolPercent').isVisible(),i===2);
      await visualOnly();
      await choose('try',guess);
      await visualOnly();
      if(i===0){
        assert.equal(await byId('racePlay').innerText(),'Пуск');
        for(let turn=0;turn<6;turn++)await click('raceStep');
        await race(61,64);
        assert.match(await byId('lead').innerText(),/61 < 64/);
        await visualOnly();
        await click('raceBack');
        await race(51,32);
        for(const [start,finish] of [[2,5],[3,4],[4,4],[5,3],[1,6]]){
          await choose('race-start',start);
          await race(start,start);
          assert(await byId('raceBets').isVisible());
          assert(!await byId('raceControls').isVisible());
          await choose('race-guess',start===5?4:finish);
          for(let k=1;k<=finish;k++){
            await click('raceStep');
            await race(start+10*k,start*2**k);
            assert.equal(await byId('raceStep').isDisabled(),k===finish);
          }
          assert.match(await byId('lead').innerText(),start===5?/раньше/:/Точно!/);
        }
      } else if(i===1){
        await set('weight',80);
        assert.match(await byId('portions').innerText(),/Поровну/);
        await set('weight',60);
        assert.match(await byId('portions').innerText(),/У Ани на 10/);
        assert.equal(await byId('practice').getAttribute('href'),origin+'/trainers/oge-basics/fraction-meaning.html?from=chocolate');
      } else if(i===2){
        assert.equal(await byId('practice').getAttribute('href'),origin+'/trainers/oge-basics/percentages/percent-change.html#two-changes');
        assert.match(await byId('practice').innerText(),/ОГЭ/);
        assert.equal(await byId('schoolPercent').getAttribute('href'),'/topics/procenty/#change');
        assert.match(await byId('receipt').innerText(),/Оба раза/);
        await money(60,80);
        assert(!await byId('discount').isVisible());
        await choose('base',100);
        await money(60,80);
        assert.match(await byId('receipt').innerText(),/до первой скидки.*ценник Б/);
        assert.doesNotMatch(await byId('play').innerText(),/64|16\s₽/);
        await visualOnly();
        await choose('base',80);
        await money(60,64);
        assert(await byId('discount').isVisible());
        assert.equal(await byId('discount').getAttribute('href'),'/school-discovery/percent-check.html#skidki');
        assert.match(await byId('receipt').innerText(),/20\s% от 80\s₽.*16\s₽/);
        assert.equal(await byId('coins').locator('[data-shop="A"] .mxq-four.mxq-stash').count(),4);
        assert.equal(await byId('coins').locator('[data-shop="B"] .mxq-four:not(.mxq-stash)').count(),4);
        await visualOnly();
        await click('undo');
        await money(60,80);
        assert(await byId('base').isVisible());
        assert(!await byId('discount').isVisible());
        await click('undo');
        await money(100,100);
        await click('cut');
        await money(60,80);
        for(const choice of [1,0]){
          await click('again');
          await choose('try',choice);
          await choose('base',80);
          await money(60,64);
          if(choice===0)assert.match(await byId('play').innerText(),/Верно!.*4\s₽/);
          await click('cut');
          await money(100,100);
        }
      } else if(i===4){
        const power=n=>byId('powers').locator('[data-power="'+n+'"]').click();
        const results=()=>byId('powerWork').locator('.mx-power-result').allTextContents();
        assert.deepEqual(await results(),['−9','+9']);
        await power(3);
        assert.deepEqual(await results(),['−27','−27']);
        await visualOnly();
        await power(4);
        assert.deepEqual(await results(),['−81','+81']);
        assert.equal(await byId('powerWork').locator('.mx-power-plus').count(),2);
        await click('pairSigns');
        assert.equal(await byId('powerWork').locator('.mx-power-single').count(),4);
        await click('pairSigns');
        assert.equal(await byId('powerWork').locator('.mx-power-plus').count(),2);
        await power(2);
        assert.deepEqual(await results(),['−9','+9']);
        assert((await byId('practice').getAttribute('href')).endsWith('/school/makarychev7/#lesson/p18/2'));
      } else if(i===3) {
        assert.match(await byId('rootNote').innerText(),/x\s=\s0/);
        await click('divideRoot');
        assert.match(await byId('rootPlot').textContent(),/x ≠ 0/);
        assert.match(await byId('rootNote').innerText(),/ноль исключён/);
        await visualOnly();
        await click('divideRoot');
        assert.doesNotMatch(await byId('rootPlot').textContent(),/x ≠ 0/);
      } else if(i===5){
        for(const [time,angle] of [[30,'75°'],[0,'90°'],[15,'7,5°'],[50,'175°'],[60,'120°']]){
          await set('adjust',time);
          assert((await byId('exhibit').textContent()).endsWith(angle));
        }
      } else if(i===6){
        for(const n of [1,2,3,4]){
          await set('adjust',n);
          assert.equal(await byId('exhibit').locator('.mxq-bloom').count(),n*(8-n));
        }
      } else if(i===7){
        for(let n=5;n<=9;n++){
          await set('adjust',n);
          assert.equal(await byId('exhibit').locator('.mxq-cord').count(),n*(n-1)/2);
        }
      } else if(i===8){
        for(const n of [3,4,5]){
          await choose('paint-size',n);
          assert.equal(await byId('paintCount').textContent(),String((n-2)**3));
          assert.equal(await byId('paintStage').locator('.mx-paint-core').count(),(n-2)**3);
          assert.equal(await byId('paintStage').locator('.mx-paint-skin').count(),n**3-(n-2)**3);
          await click('paintToggle');
          assert(!await byId('paintStage').evaluate(el=>el.classList.contains('mx-paint-open')));
          await click('paintToggle');
        }
      } else {
        for(let day=16;day<=20;day++){
          await set('adjust',day);
          assert.equal(await byId('exhibit').locator('.mxq-leaf').count(),2**(day-16));
        }
      }
      await visualOnly();
      await click('next');
    }
    assert.match(await byId('play').innerText(), /Кто впереди после шести шагов/);
    await click('pick');
    await page.keyboard.press('Escape');
    assert.equal(await byId('pick').getAttribute('aria-expanded'), 'false');
    await click('next');
    assert.match(await byId('play').innerText(), /шоколада/);
    await click('pick');
    assert.equal(await byId('topicsList').locator('button').count(),10);
    await byId('topicsList').locator('button').last().click();
    assert.match(await byId('play').innerText(),/кувшинками/);
    await click('pick');
    await byId('topicsList').locator('button').first().click();
    assert.match(await byId('play').innerText(), /Кто впереди после шести шагов/);

    for (let n = 1; n <= 10; n++) {
      await set('size', n);
      assert((await byId('corner').innerText()).endsWith([n-1,1,n-1].join(' + ')+' = '+(2*n-1)));
      assert.equal(await byId('squares').locator('rect').count(), n*n);
      assert.equal(await byId('squares').locator('rect[fill="#ffb353"]').count(), 2*n-1);
    }
    await click('grow');
    assert.equal(await byId('size').inputValue(), '1');
    for (const a of [36, 90, 112, 168]) {
      await set('alpha', a);
      await click('moveC');
      await byId('circle').press('ArrowRight');
      assert((await byId('angles').innerText()).endsWith(a/2 + '°'));
      assert.equal(await byId('circle').locator('path[d="M169 96 L160 105 L151 96"]').count(), Number(a===90));
    }
    // The intercepted arc is always the arc that does not contain C.
    await set('alpha',90);
    await click('minorArc');
    await click('moveC');
    assert.match(await byId('angles').innerText(), /135°$/);
    await click('majorArc');
    assert.match(await byId('angles').innerText(), /45°$/);
    assert.equal(await byId('wavePart').isVisible(),true);
    await click('toCube');
    for (const level of [20,100,101,120,150,180,199,200,280]) {
      await set('level',level);
      const triangle = level <= 100 || level >= 200;
      assert.equal((await byId('vertices').innerText()).includes('Треугольник'),triangle);
      assert.equal((await byId('vertices').innerText()).includes('Правильный'),level===150);
      assert.equal(await byId('cube').locator('path[stroke="#ac1045"]').count(),!triangle&&level!==150?3:0);
      assert.equal(await byId('cube').locator('circle[stroke="#ac1045"]').count(),level>=100&&level<=200&&level!==150?3:0);
    }
    await click('toWave');
    assert(await byId('guessSign').isVisible());
    await byId('guessSign').locator('button').nth(1).click();
    assert.match(await byId('prediction').innerText(), /Верно/);
    assert.equal(await byId('spin').innerText(),'Пуск');
    assert.match(await byId('sine').innerText(), /225°.*≈ −0,707/);
    for(const [angle,expected] of [[0,'0'],[90,'1'],[180,'0'],[270,'−1'],[360,'0']]){
      await set('turn',angle);
      assert((await byId('sine').innerText()).endsWith(' = '+expected));
    }
    await click('mode');
    await set('turn', 270);
    assert.match(await byId('sine').innerText(), /3π\/2.*−1/);
    await click('spin');
    await page.waitForFunction(() => Number(document.getElementById('mxq-turn').value) > 270);
    await click('spin');
    await fits();
    await click('toCube');
    await page.locator('#sample-action').click();
    const sixths = page.locator('.mx-sixths');
    for (const [index, result] of [[1,/короче/],[3,/середину/],[2,/совпали/]]) {
      await sixths.locator('button').nth(index).click();
      assert.match(await sixths.locator('[role=status]').innerText(), result);
    }
    assert((await sixths.locator('a').getAttribute('href')).endsWith('fraction-studio.html#ribbon-play'));
    assert.equal(await page.locator('.mx-revisit').count(),0);
    const sheet=await page.locator('.mx-puzzle-guide a.mxq-sheet').getAttribute('href');
    assert.equal(sheet,'/school-discovery/riddles-practice.html');
    const later=page.locator('.mx-puzzle-guide .percent-practice + a');
    assert.equal(await later.getAttribute('href'),'/school-discovery/percent-check.html#week');
    assert.match(await later.textContent(),/Через 5–7 дней/);
    await home.click();
    await page.locator('#mx-school-query').fill('ОГЭ 9 уравнения');
    await page.locator('#mx-school-query').press('Enter');
    await page.locator('.mx-find a[href*="oge-task9-equations"]').first().waitFor();
    await openLab();
    assert.match(await byId('play').innerText(),/Кто впереди после шести шагов/);
    await checkChocolate(page,width);
    await checkPractice(page,sheet);
    await page.emulateMedia({media:'screen'});
    await page.goto(origin+'/#two-shops');
    assert.match(await byId('play').innerText(),/Какой магазин выгоднее/);
    await page.waitForFunction(()=> {
      const box=document.getElementById('mxq-riddle').getBoundingClientRect();
      return box.top>=0 && box.bottom<=innerHeight;
    });
    await byId('play').locator('[data-try="2"]').press('Enter');
    await byId('play').locator('[data-base="80"]').press('Enter');
    await money(60,64);
    await click('next');
    await page.goto(origin+'/#vybor');
    await openLab();
    assert.match(await byId('play').innerText(),/корн/);
    await page.goto(origin+'/#two-shops');
    await byId('play').locator('[data-try="2"]').waitFor();
    assert.match(await byId('play').innerText(),/Какой магазин выгоднее/);
    assert.deepEqual(errors, []);
    console.log('PASS puzzles, transfer, discoveries, old fractions', width);
  } finally {
    await browser.close();
  }
}
async function checkPractice(page,sheet){
  await page.goto(origin+sheet);
  const submit=async(id,value,message)=>{
    const field=page.locator('#'+id);
    await field.fill(value);
    await field.press('Enter');
    const note=field.locator('xpath=ancestor::form').locator('.feedback');
    if(message)assert.match(await note.innerText(),message);
    else assert(await note.evaluate(el=>el.classList.contains('right')));
  };
  await submit('starter1','',/Введи/);
  await submit('starter1','100',/Вычти/);
  await submit('starter1','80 ₽');
  await submit('answer1','20',/20\s% от цены/);
  assert(await page.locator('#returnBase').isVisible());
  await submit('returnBase','80');
  await submit('answer1','25 %');
  assert(!await page.locator('#returnBase').isVisible());
  await submit('answer2','45',/три четверти/);
  await submit('answer2','15',/одна четверть/);
  await submit('answer2','60 г');
  await page.locator('#answer3 [data-sign="<"]').click();
  assert.match(await page.locator('#answer3 .feedback').innerText(),/знак у произведения/);
  await page.locator('#answer3 [data-sign="="]').click();
  assert(await page.locator('#answer3 .right').isVisible());
  await submit('starter4','7',/На 7 делить можно/);
  await submit('starter4','0');
  await submit('answer4','0',/x\s−\s2\s=\s0/);
  await submit('answer4','9',/остался после деления/);
  await submit('answer4','2');
  await page.locator('#task5 .hint > summary').click();
  assert.doesNotMatch(await page.locator('#task5').innerText(),/12/);
  await page.locator('#task5 .hint details summary').click();
  assert.match(await page.locator('#task5').innerText(),/12/);
  await submit('answer5','6',/шаг раньше/);
  await submit('answer5','4',/Сделай ещё шаг/);
  await submit('answer5','5');
  assert.equal(await page.locator('#revisit details:not([open])').count(),5);
  await page.locator('#revisit summary').nth(3).click();
  assert.match(await page.locator('#revisit details[open]').innerText(),/−3 и 2/);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await page.emulateMedia({media:'print'});
  assert.equal(await page.locator('input:visible,.feedback:visible,details:visible').count(),0);
}

async function checkChocolate(page,width){
  const url=origin+'/trainers/oge-basics/fraction-meaning.html';
  if(width===390) await page.route('**/trainer-lesson-choice.css*',r=>r.abort());
  if(width===320) await page.route('**/oge-wayfinding.css*',r=>r.abort());
  await page.goto(url+'?from=chocolate');
  const warm=page.locator('#bs-chocolate');
  await warm.waitFor();
  const native=page.locator('#practicePrompt');
  const original=await native.textContent();
  assert(!await native.isVisible());
  assert.equal(await page.locator('#view-practice').evaluate(el=>getComputedStyle(el).opacity),'1');
  for(const selector of ['nav.oge-wayfinding','nav.trainer-entry-links']){
    const nav=page.locator(selector);
    assert.equal(await nav.evaluate(el=>getComputedStyle(el).display),'flex');
    assert(await nav.evaluate(el=>parseFloat(getComputedStyle(el).columnGap)>0));
  }
  for(const name of ['Поровну','Аня'])await warm.getByRole('button',{name,exact:true}).click();
  const grams=warm.locator('input');
  for(const value of ['','40','20']){
    await grams.fill(value);
    await grams.press('Enter');
  }
  assert.match(await warm.innerText(),/Разница составляет 20 г/);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await warm.getByRole('button',{name:/К тренировке/}).click();
  assert(await native.isVisible());
  assert.equal(await native.textContent(),original);
  assert(await page.locator('#checkTask').isVisible());
  await page.goto(url);
  await page.locator('body.bs-practice').waitFor();
  assert.equal(await warm.count(),0);
  assert(await native.isVisible());
  if(width===390){
    await page.goto(url+'?from=chocolate&board=1');
    assert.equal(await warm.count(),0);
  }
}

(async () => {
  for (const width of [320,390,768,1280]) await verify(width);
})().catch(error => {console.error(error);process.exitCode=1;});
