'use strict';
// Synthetic browser scenarios, run in cloud CI. They do not establish learning
// gains with actual pupils and never access the signed-in production cabinet.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const course = path.join(root, 'trainers', 'oge-basics');
const output = path.join(root, 'artifacts', 'oge-basics-contextual');
const reports = [];
const errors = [];
const widths = [320, 360, 1280];
const contentTypes = {'.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8', '.json':'application/json; charset=utf-8', '.svg':'image/svg+xml'};

// Preserve the complete contextual-course inventory from d3d6365. New public
// page types have their own contracts below; they do not replace an old route.
const contextualRoutes = Object.freeze([
  'arithmetic-route.html',
  'decimal-add-subtract.html',
  'fraction-common-denominator.html',
  'fraction-meaning.html',
  'index.html',
  'multiplication-division.html',
  'multiplication-division/arithmetic-foundations.html',
  'multiplication-division/column-multiplication-one-digit.html',
  'multiplication-division/column-multiplication-two-digit.html',
  'multiplication-division/course-append-zeros.html',
  'multiplication-division/course-bring-digit.html',
  'multiplication-division/course-column-four-by-one.html',
  'multiplication-division/course-column-mixed.html',
  'multiplication-division/course-column-one-digit.html',
  'multiplication-division/course-column-three-by-one.html',
  'multiplication-division/course-column-three-by-three.html',
  'multiplication-division/course-column-three-by-two.html',
  'multiplication-division/course-column-two-by-three.html',
  'multiplication-division/course-column-two-digit.html',
  'multiplication-division/course-column-zeros.html',
  'multiplication-division/course-decimal-divisor.html',
  'multiplication-division/course-decimal-natural.html',
  'multiplication-division/course-digit-choice.html',
  'multiplication-division/course-estimate.html',
  'multiplication-division/course-first-part.html',
  'multiplication-division/course-independent-check.html',
  'multiplication-division/course-mixed-guided.html',
  'multiplication-division/course-multiply-bridge.html',
  'multiplication-division/course-multiply-two-digit.html',
  'multiplication-division/course-remainder.html',
  'multiplication-division/course-simple-check.html',
  'multiplication-division/course-subtract.html',
  'multiplication-division/course-whole-simple.html',
  'multiplication-division/course-whole-two-digit.html',
  'multiplication-division/course-zeros.html',
  'multiplication-division/decimal-division-natural.html',
  'multiplication-division/decimal-divisor-shift.html',
  'multiplication-division/division-append-zeros.html',
  'multiplication-division/division-course.html',
  'multiplication-division/division-diagnostic.html',
  'multiplication-division/division-lab.html',
  'multiplication-division/division-with-remainder.html',
  'multiplication-division/index.html',
  'multiplication-division/long-division-from-simple-to-decimals.html',
  'multiplication-division/long-division-mixed-checkpoint.html',
  'multiplication-division/long-division-one-digit.html',
  'multiplication-division/long-division-quotient-digit.html',
  'multiplication-division/long-division-two-digit.html',
  'multiplication-division/long-division-with-remainder.html',
  'multiplication-division/long-division-zero-in-quotient.html',
  'multiplication-division/multiplication-ladder.html',
  'multiplication-division/multiplication-meaning.html',
  'multiplication-division/multiplication-mixed.html',
  'multiplication-division/multiplication-pythagoras-table.html',
  'multiplication-division/multiplication-tricks.html',
  'multiplication-division/quotient-estimate.html',
  'multiplication-division/tabular-division.html',
  'negative-add-subtract.html',
  'negative-number-line.html',
  'order-of-operations.html',
  'percentages/index.html',
  'percentages/percent-change.html',
  'percentages/percent-choose-question.html',
  'percentages/percent-final-checkpoint.html',
  'percentages/percent-meaning.html',
  'percentages/percent-of-number-and-whole.html',
  'percentages/proportion.html',
  'rounding.html',
  'units-area.html',
  'units-length-time.html'
]);
const supplementalRoutes = Object.freeze({
  divisionRoute: 'multiplication-division/division-path.html',
  independentCheckpoint: 'multiplication-division/division-checkpoint.html',
  arzhenikovMap: 'multiplication-division/arzhenikov-map.html'
});

function htmlFiles(folder) {
  return fs.readdirSync(folder, {withFileTypes:true}).flatMap(entry => {
    const file = path.join(folder, entry.name);
    return entry.isDirectory() ? htmlFiles(file) : entry.name.endsWith('.html') ? [file] : [];
  }).sort();
}
function checkInventory() {
  assert.equal(contextualRoutes.length, 70, 'All original contextual course routes remain named');
  const expected = [...contextualRoutes, ...Object.values(supplementalRoutes)].sort();
  assert.equal(new Set(expected).size, expected.length, 'Each route has exactly one contract');
  const actual = htmlFiles(course).map(file => path.relative(course, file).split(path.sep).join('/'));
  assert.deepEqual(actual, expected, 'Every course HTML has an explicit contract; no old route may disappear');
  return {contextualRoutes, supplementalRoutes, total:expected.length};
}
const server = http.createServer((req, res) => {
  try {
    let file = path.resolve(root, '.' + decodeURIComponent(new URL(req.url, 'http://fixture').pathname));
    if (!file.startsWith(root + path.sep)) return res.writeHead(403).end();
    if (fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    res.setHeader('Content-Type', contentTypes[path.extname(file)] || 'application/octet-stream');
    res.end(fs.readFileSync(file));
  } catch (_) { res.writeHead(404).end(); }
});
let origin;

async function open(page, relative) {
  const response = await page.goto(origin + '/trainers/oge-basics/' + relative, {waitUntil:'load'});
  assert.equal(response.status(), 200, relative + ' is available');
}
async function percentPartEntry(page) {
  const relative = 'percentages/percent-of-number-and-whole.html';
  await page.evaluate(() => localStorage.removeItem('ogeBasicsPercentParts.v2'));
  await open(page, relative + '?start=part');
  const model = page.locator('.part-intro-strip');
  await model.waitFor();
  await page.locator('body[data-basics-standalone="percent"]').waitFor();
  assert.equal(await model.locator('.part-intro-quarters span').count(), 4);
  assert.match(await page.locator('#p-q .prompt').innerText(), /80 тетрадей/);
  const input = page.locator('#practice-in');
  const feedback = page.locator('#p-fb');
  for (const control of [input, page.locator('#p-check')]) {
    const box = await control.boundingBox();
    assert(box && box.y >= 0 && box.y + box.height <= 640, 'first action is visible on a short phone');
  }
  for (const [value, expected] of [['25', /четырёх равных частей/], ['60', /три светлые части/]]) {
    await input.fill(value);
    await input.press('Enter');
    assert(await feedback.isVisible());
    assert.match(await feedback.innerText(), expected);
  }
  await noOverflow(page, 'percentage quarter model');
  await input.fill('20');
  await page.locator('#p-check').click();
  assert.match(await feedback.innerText(), /с поддержкой/);
  assert.equal(await page.locator('#s-sup').textContent(), '1');
  assert.equal(await page.locator('#s-ind').textContent(), '0');
  await page.locator('#p-next').click();
  assert.equal(await model.count(), 0);
  assert.equal(await page.locator('#p-badge').textContent(), 'Процент от числа');
  const numbers = (await page.locator('#p-q .prompt b').allTextContents()).map(parseFloat);
  assert.equal(numbers.length, 2);
  await input.fill(String(numbers[0] * numbers[1] / 100).replace('.', ','));
  await input.press('Enter');
  assert.equal(await page.locator('#s-ind').textContent(), '1');
  await page.reload();
  await page.locator('body[data-basics-standalone="percent"]').waitFor();
  assert.equal(await model.count(), 0, 'completed introduction is not replayed for credit');
  assert.equal(await page.locator('#p-badge').textContent(), 'Процент от числа');
  await page.evaluate(() => {
    const key = 'ogeBasicsPercentParts.v2';
    const old = JSON.parse(localStorage.getItem(key));
    delete old.partIntroDone;
    old.streak.part = 2;
    localStorage.setItem(key, JSON.stringify(old));
  });
  await page.reload();
  await page.locator('body[data-basics-standalone="percent"]').waitFor();
  assert.equal(await model.count(), 0, 'an existing series continues with an independent problem');
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('ogeBasicsPercentParts.v2')).streak.part), 2);
  await open(page, relative);
  await page.locator('body[data-basics-standalone="percent"]').waitFor();
  assert.equal(await model.count(), 0);
  assert.equal(await page.locator('html.percent-part-entry').count(), 0);

  await page.route('**/percent-part-entry.js', route => route.abort());
  try {
    await open(page, relative + '?start=part');
    await page.locator('#practice-in').waitFor();
    assert.equal(await model.count(), 0);
    assert.equal(await page.locator('#p-badge').textContent(), 'Процент от числа');
    assert(await page.locator('#p-check').isEnabled(), 'native practice works when the model cannot load');
  } finally { await page.unroute('**/percent-part-entry.js'); }
}

async function noOverflow(page, label) {
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
    label + ': no horizontal page overflow at ' + page.viewportSize().width);
}
async function hitTarget(locator, label) {
  await locator.scrollIntoViewIfNeeded();
  const hit = await locator.evaluate(element => {
    const r = element.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    const top = document.elementFromPoint(x, y);
    return {
      ok: r.width >= 24 && r.height >= 24 && r.left >= -1 && r.right <= innerWidth + 1 &&
        y >= 0 && y <= innerHeight && (top === element || element.contains(top)),
      rect: {left:r.left,top:r.top,right:r.right,bottom:r.bottom,width:r.width,height:r.height},
      viewport: {width:innerWidth,height:innerHeight}, scrollY,
      target: element.outerHTML.slice(0,500),
      interceptor: top ? top.outerHTML.slice(0,500) : null
    };
  });
  if (!hit.ok) {
    const page=locator.page(), name='hit-target-failure-'+page.viewportSize().width;
    fs.writeFileSync(path.join(output,name+'.json'),JSON.stringify({label,url:page.url(),...hit},null,2));
    await page.screenshot({path:path.join(output,name+'.png'),fullPage:false});
  }
  assert(hit.ok, label + ': visible, usable hit target ' + JSON.stringify(hit));
}
async function shot(page, name) {
  await page.screenshot({path:path.join(output, name + '.png'), fullPage:true, animations:'disabled'});
}
function activeFrame(page) { return page.locator('.bh-frame:visible'); }
function helper(page) { return page.locator('.bh-toggle:visible').first(); }


// Keep the real pointer/keyboard scenario below. Traverse all 12 examples in
// the browser as well, deriving common denominators without the trainer API.
async function checkGuidedHints(page) {
  const solved = await page.evaluate(() => {
    const tasks = [
      [7,16,3,8,'+'], [7,8,5,6,'−'], [14,75,13,30,'<'], [17,20,7,25,'+'],
      [25,42,55,147,'−'], [13,55,3,22,'+'], [13,105,17,42,'+'], [17,80,4,56,'−'],
      [21,225,14,375,'+'], [13,750,7,450,'−'], [3,20,1,4,'+'], [5,18,1,6,'−']
    ];
    const host = document.querySelector('#fraction-guided');
    const el = id => host.querySelector('#fg-' + id);
    const put = (id,n) => {
      el(id).value = String(n);
      el(id).dispatchEvent(new Event('input'));
    };
    const check = () => el('check').click();
    const has = (id,fragment) => {
      if (!el(id).textContent.includes(fragment)) throw new Error(fragment + ' missing from ' + el(id).textContent);
    };
    const hint = fragment => {
      if (el('hint').hidden) el('help').click();
      has('hint',fragment);
      el('help').click();
    };
    for (const [i,[a,b,c,d,op]] of tasks.entries()) {
      el('select').value = String(i);
      el('select').dispatchEvent(new Event('change'));
      let m = Math.max(b,d);
      while (m % b || m % d) m++;
      const x = a*m/b, y = c*m/d;
      for (let n of [b,d]) {
        while (n > 1) {
          let k = 2;
          while (n % k) k++;
          hint(String(n));
          put('div',k); check();
          hint('на ' + k + ' даёт ' + n);
          put('quot',n/k); check();
          n /= k;
        }
      }
      for (const old of host.querySelectorAll('[data-pair-side="0"]')) {
        const item = host.querySelector('[data-pair-side="0"][data-pair-index="' + old.dataset.pairIndex + '"]');
        if (item.disabled) continue;
        const match = [...host.querySelectorAll('[data-pair-side="1"]:not(:disabled)')].find(other => other.textContent === item.textContent);
        if (match) {
          hint('обеих строках');
          item.click();
          hint('Выбрано ' + item.textContent);
          host.querySelector('[data-pair-side="1"][data-pair-index="' + match.dataset.pairIndex + '"]').click();
        }
      }
      hint('уже нет'); check();
      for (const chip of host.querySelectorAll('[data-chip]:not(:disabled)')) {
        hint('без пары');
        host.querySelector('[data-chip="' + chip.dataset.chip + '"]').click();
      }
      hint(m === Math.max(b,d) ? 'уже делится' : 'Вычисли');
      put('lcm',m); check();
      hint(m + ' : ' + b);
      put('m',m/b); put('k',0); check();
      has('feedback',m + ' : ' + d);
      put('k',m/d); check();
      hint(m === b ? 'без изменения' : a + ' · ' + m/b);
      put('u',x); put('v',0); check();
      has('feedback','Первая строка верна');
      has('feedback',m === d ? 'без изменения' : c + ' · ' + m/d);
      put('v',y); check();
      if (op === '<') {
        hint(x + ' и ' + y);
        host.querySelector('[data-sign="="]').click();
        has('feedback',x + ' и ' + y);
        host.querySelector('[data-sign="' + (a*d < c*b ? '<' : '>') + '"]').click();
      } else {
        const n = op === '+' ? x+y : x-y;
        hint(x + ' ' + op + ' ' + y);
        put('n',m); check(); has('feedback',x + ' ' + op + ' ' + y);
        put('n',n); check();
        let g = Math.min(n,m);
        while (m % g || n % g) g--;
        if (g > 1) {
          hint(n + ' и ' + m);
          put('rn',n); put('rd',m); check(); has('feedback','Значение верно');
          put('rn',n/g); put('rd',m/g); check();
        }
      }
      if (!host.querySelector('h2').textContent.includes('Пример решён')) throw new Error('Unfinished example ' + (i+1));
    }
    const count = host.querySelector('.fg-count').textContent;
    check();
    return count;
  });
  assert.match(solved,/решено 12/);
  await page.locator('#checkPrompt').waitFor({state:'visible'});
  assert(await page.locator('#fg-help').isHidden());
}

async function guidedCommonDenominator(page) {
  await open(page, 'fraction-common-denominator.html');
  await page.locator('#fraction-guided').waitFor({state:'visible'});
  assert.equal(await page.locator('#fraction-guided .fg-expression .fg-frac').count(), 2);
  const check = () => page.locator('#fg-check').click();
  const fill = (name,value) => page.locator('#fg-'+name).fill(String(value));
  await page.locator('#fg-select').selectOption('1'); // 7/8 − 5/6
  await page.locator('[data-prime="3"]').click();
  assert.match(await page.locator('#fg-feedback').innerText(), /не делится/);
  for (const [divisor,quotient] of [[2,4],[2,2],[2,1],[2,3],[3,1]]) {
    await page.locator('[data-prime="'+divisor+'"]').click();
    await fill('quot',quotient);
    await page.locator('#fg-quot').press('Enter');
  }
  await check();
  assert.match(await page.locator('#fg-feedback').innerText(), /остались/);
  await page.locator('[data-pair-side="0"][data-pair-index="0"]').click();
  await page.locator('[data-pair-side="1"][data-pair-index="0"]').click();
  await check();
  await page.locator('[data-chip]:not([disabled])').click();
  await fill('lcm',24); await check();
  await fill('m',3); await fill('k',4); await check();
  await fill('u',21); await fill('v',20); await check();
  await fill('n',1); await check();
  assert.match(await page.locator('#fraction-guided h2').innerText(), /Пример решён/);
  await noOverflow(page,'guided common denominator');
  await page.locator('#fg-toggle').click();
  await page.locator('#practicePrompt').waitFor({state:'visible'});
  assert(await page.locator('#practicePrompt .fg-frac').count()>0);
  const original=page.locator('#practiceAnswer input');
  await original.fill('7/');
  await page.locator('#fg-toggle').click();
  assert(await page.locator('#fraction-guided').isVisible());
  await page.locator('#fg-toggle').click();
  assert.equal(await original.inputValue(),'7/');
  if (page.viewportSize().width === 320) {
    await page.locator('#fg-toggle').click();
    await checkGuidedHints(page);
  }
}

async function fractionControls(page, pointerAction = 'click') {
  const activate = button => pointerAction === 'tap' ? button.tap() : button.click();
  const width = page.viewportSize().width;
  const screenshotSuffix = pointerAction === 'tap' ? width + '-touch' : width;
  await open(page, 'fraction-meaning.html');
  await helper(page).waitFor({state:'visible'});
  await activate(page.locator('.bs-navigation > summary'));
  await activate(page.locator('.bs-navigation [data-route="learn"]'));
  assert.match(await page.locator('#lessonQuestion').innerText(), /на сколько равных частей разделили целое/);
  assert.doesNotMatch(await page.locator('#view-learn').innerText(), /количество всех равных частей/);
  const choices = page.locator('#lessonQuestion .choice');
  const colors = button => button.evaluate(node => {
    const css = getComputedStyle(node);
    return {background:css.backgroundColor,border:css.borderTopColor,color:css.color};
  });
  const plain = await colors(choices.first());
  await hitTarget(choices.first(), 'Fraction wrong choice');
  await activate(choices.first());
  assert.match(await page.locator('#lessonFeedback').getAttribute('class'), /bad/);
  const wrong = await colors(choices.first());
  assert.notDeepEqual(wrong, plain, 'A wrong fraction answer has visible feedback on its button');
  await hitTarget(choices.nth(1), 'Fraction correct choice');
  await activate(choices.nth(1));
  assert.match(await page.locator('#lessonFeedback').getAttribute('class'), /good/);
  assert.equal(await choices.nth(1).getAttribute('aria-pressed'), 'true');
  assert.equal(await page.locator('#lessonNext').isDisabled(), false);
  const correct = await colors(choices.nth(1));
  assert.notDeepEqual(correct, plain, 'A correct fraction answer has visible feedback on its button');
  assert.notDeepEqual(correct, wrong, 'Correct and wrong button colors are distinct');
  await noOverflow(page, 'Fraction lesson');
  await shot(page, 'fraction-denominator-' + screenshotSuffix);
  const lessonAnswers = ['4', '4', '2/5', '5/7'];
  for (const answer of lessonAnswers) {
    await activate(page.locator('#lessonNext'));
    const input = page.locator('#lessonQuestion input');
    if (await input.count()) {
      await input.press('Enter');
      assert.match(await page.locator('#lessonQuestion .feedback').innerText(), /Пустое поле/);
      await input.fill(answer); await input.press('Enter');
    } else {
      const option = page.locator('#lessonQuestion .choice').filter({hasText:new RegExp('^' + answer.replace('/', '\\/') + '$')});
      await hitTarget(option, 'Fraction lesson option ' + answer);
      await activate(option);
    }
    assert.match(await page.locator('#lessonFeedback').getAttribute('class'), /good/);
    assert.equal(await page.locator('#lessonNext').isDisabled(), false);
  }
  await activate(page.locator('#lessonNext'));
  await page.locator('#view-practice').waitFor({state:'visible'});
  // Reach a native choice using normal solves and the visible Next button.
  for (let guard = 0; !await page.locator('#practiceAnswer .choice').count(); guard++) {
    assert(guard < 20, 'A choice exercise must be reachable');
    const value = await page.evaluate(() => window.__trainerDebug.fmtAnswer(window.__trainerDebug.state().current.answer));
    await page.locator('#practiceAnswer input').fill(value);
    await page.locator('#practiceAnswer input').press('Enter');
    await activate(page.locator('#nextTask'));
  }
  const option = page.locator('#practiceAnswer .choice').first();
  const initial = await colors(option);
  const attempts = await page.evaluate(() => window.__trainerDebug.state().attempts);
  await activate(page.locator('#checkTask'));
  assert.match(await page.locator('#practiceFeedback').innerText(), /Сначала выберите/);
  assert.equal(await page.evaluate(() => window.__trainerDebug.state().attempts), attempts);
  await hitTarget(option, 'Fraction practice choice');
  await activate(option);
  assert.equal(await option.getAttribute('aria-pressed'), 'true');
  assert.notDeepEqual(await colors(option), initial, 'Pointer selection must visibly change the practice button');
  const otherOption = page.locator('#practiceAnswer .choice').nth(1);
  const otherInitial = await colors(otherOption);
  await otherOption.press('Space');
  assert.equal(await option.getAttribute('aria-pressed'), 'false');
  assert.equal(await otherOption.getAttribute('aria-pressed'), 'true');
  assert.notDeepEqual(await colors(otherOption), otherInitial, 'Keyboard selection must visibly change the practice button');
  await shot(page, 'fraction-choice-selected-' + screenshotSuffix);
  await page.reload({waitUntil:'load'});
  await helper(page).waitFor({state:'visible'});
  assert.deepEqual(await page.evaluate(() => window.__trainerDebug.state().learnDone), [true,true,true,true,true]);
  reports.push({scenario:'fraction-controls',width,pointerAction,
    fiveLessons:true,visibleSelection:true,wrongCorrectColors:true,pointerAndKeyboard:true,emptyAnswerNoAttempt:true,retainedLessonProgress:true});
}

async function retainDraftInHelp(page, {name, route, answer, prompt, practice, prepare}) {
  await open(page, route);
  if (practice) await page.locator(practice).waitFor({state:'visible'});
  await helper(page).waitFor({state:'visible'});
  const verifyAccepted = prepare ? await prepare(page) : null;
  const input = page.locator(answer).filter({visible:true}).first();
  await input.waitFor({state:'visible'});
  const beforePrompt = await page.locator(prompt).first().textContent();
  assert.equal(await helper(page).getAttribute('aria-expanded'), 'false', name + ': help starts closed');
  await noOverflow(page, name);
  await shot(page, name + '-task-' + page.viewportSize().width);
  await input.fill('17');
  await hitTarget(helper(page), name + ' help');
  await helper(page).click();
  assert.equal(await helper(page).getAttribute('aria-expanded'), 'true');
  assert(await page.locator('.bh-panel:visible').count(), name + ': help opens');
  assert.equal(await input.inputValue(), '17', name + ': help preserves main answer');
  assert.equal(await page.locator(prompt).first().textContent(), beforePrompt, name + ': help preserves problem');
  await noOverflow(page, name + ' help');
  await shot(page, name + '-help-' + page.viewportSize().width);
  await helper(page).click();
  assert.equal(await page.locator('.bh-panel:visible').count(), 0);
  await helper(page).click();
  assert.equal(await input.inputValue(), '17', name + ': reopening preserves main answer');
  assert.equal(await page.locator(prompt).first().textContent(), beforePrompt);
  if (verifyAccepted) await verifyAccepted();
  reports.push({scenario:name, width:page.viewportSize().width, retainedMainDraft:true});
  return {input, beforePrompt};
}

async function useQuotientRuler(page) {
  await open(page, 'multiplication-division/long-division-quotient-digit.html');
  await helper(page).waitFor();
  const buttons = page.locator('#multiples button');
  assert.equal(await buttons.count(), 10);
  for (const tick of await buttons.all()) await hitTarget(tick, 'Ruler tick');
  const target = page.locator('#partialValue');
  const targetNumber = Number(await target.innerText());
  const divisor = Number(await page.locator('#divisorDisplay').innerText());
  const digit = Math.floor(targetNumber / divisor);
  const bounds = await Promise.all([target, buttons.nth(0), buttons.nth(9)].map(node => node.boundingBox()));
  const center = rect => rect.x + rect.width / 2;
  const gap = (center(bounds[2]) - center(bounds[1])) / 9;
  assert(Math.abs(center(bounds[0]) - center(bounds[1]) - targetNumber / divisor * gap) < 1);
  await noOverflow(page, 'Quotient ruler');
  await shot(page, 'quotient-ruler-' + page.viewportSize().width);
  const wrong = digit === 9 ? 8 : digit + 1;
  await buttons.nth(wrong).click();
  assert(await page.locator('#feedback.bad').isVisible());
  assert.equal(await page.locator('#quotientDisplay').innerText(), '?');
  await helper(page).click();
  const lastTick = await buttons.last().boundingBox(), helpPanel = await page.locator('.bh-panel:visible').boundingBox();
  assert(helpPanel.y >= lastTick.y + lastTick.height, 'Opening hints leaves the ruler above them');
  await helper(page).click();
  await buttons.nth(digit).press('Enter');
  assert.equal(await page.locator('#quotientDisplay').innerText(), String(digit));
  const answer = page.locator('#answerArea input');
  await answer.fill(String(digit * divisor));
  await answer.press('Enter');
  assert(await page.locator('#writtenProduct').isVisible());
  await answer.fill(String(targetNumber % divisor));
  await answer.press('Enter');
  assert.equal(await page.locator('#writtenRemainder').innerText(), String(targetNumber % divisor));
  assert(await page.locator('#feedback.good').isVisible());
}

async function chooseLegacyQuotientDigit(page) {
  // This family starts with a visible multiples choice, then asks for its
  // product. Read the two displayed numbers and use the normal choice button.
  const partial = Number((await page.locator('#partialValue').innerText()).trim());
  const divisor = Number((await page.locator('#divisorDisplay').innerText()).trim());
  assert(Number.isSafeInteger(partial) && Number.isSafeInteger(divisor) && divisor > 0);
  const digit = Math.floor(partial / divisor);
  assert(digit >= 0 && digit <= 9, 'The displayed partial dividend has a one-digit quotient');
  // Every displayed digit must remain reachable beside the mobile navigator,
  // independent of which random exercise happens to supply the correct digit.
  const choices=page.locator('#multiples button:visible');
  assert.equal(await choices.count(),10);
  for (let i=0;i<10;i++) await hitTarget(choices.nth(i),'Visible quotient choice '+i);
  const choice = page.locator('#multiples button:visible').nth(digit);
  assert.match(await choice.innerText(), new RegExp('^' + digit + ' [·×] ' + divisor));
  await hitTarget(choice, 'Select the quotient digit from the visible multiples');
  await choice.click();
  await page.locator('#answerArea input').waitFor({state:'visible'});
  const accepted = await page.locator('#quotientDisplay').innerText();
  assert.equal(accepted.trim(), String(digit), 'The accepted digit is written immediately');
  return async () => assert.equal(await page.locator('#quotientDisplay').innerText(), accepted,
    'Opening and closing help retains the already written quotient digit');
}

async function deepHelp(page) {
  const original = await retainDraftInHelp(page, {name:'percentages',
    route:'percentages/percent-of-number-and-whole.html',
    answer:'#p-q input:not([type="radio"])', prompt:'#p-q', practice:'#view-practice'});
  // Every selection is a visible prerequisite control; no state injection or
  // direct calls to the runtime help engine are used.
  const chain = ['percent-part', 'divide', 'quotient', 'multiply', 'add', 'count'];
  const drafts = new Map();
  for (let i = 0; i < chain.length; i++) {
    const id = chain[i];
    const child = page.locator('[data-bh-skill="' + id + '"]:visible').first();
    await hitTarget(child, 'Open prerequisite ' + id);
    await child.click();
    const frame = activeFrame(page);
    assert.equal(await frame.getAttribute('data-bh-node'), id);
    const field = frame.locator('.bh-answer');
    await field.fill(String(80 + i));
    drafts.set(id, String(80 + i));
    await noOverflow(page, 'Deep helper ' + id);
    await hitTarget(frame.locator('.bh-check'), 'Check prerequisite ' + id);
  }
  assert.equal(await activeFrame(page).getAttribute('data-bh-node'), 'count');
  const dot = activeFrame(page).getByRole('button', {name:'Отметить точку 1', exact:true});
  await hitTarget(dot, 'Interactive counting model');
  await dot.click();
  assert.equal(await dot.getAttribute('aria-pressed'), 'true');
  await activeFrame(page).locator('.bh-check').click();
  assert.notEqual(await activeFrame(page).getAttribute('data-bh-solved'), 'true', 'Incorrect child answer is rejected');
  await activeFrame(page).locator('.bh-answer').fill('8');
  await activeFrame(page).locator('.bh-check').click();
  assert.equal(await activeFrame(page).getAttribute('data-bh-solved'), 'true', 'The child example can be solved independently');
  drafts.set('count', '8');
  assert.equal(await original.input.inputValue(), '17', 'Child success does not submit or overwrite the main answer');
  await shot(page, 'deep-help-' + page.viewportSize().width);
  await helper(page).click();
  assert.equal(await page.locator('.bh-panel:visible').count(), 0);
  await helper(page).click();
  assert.equal(await activeFrame(page).getAttribute('data-bh-node'), 'count', 'Reopen returns to the deep node');
  assert.equal(await activeFrame(page).locator('.bh-answer').inputValue(), drafts.get('count'));
  assert.equal(await activeFrame(page).getByRole('button', {name:'Отметить точку 1', exact:true}).getAttribute('aria-pressed'), 'true', 'Reopen retains the model state');
  for (let i = chain.length - 2; i >= 0; i--) {
    await page.locator('.bh-back:visible').click();
    assert.equal(await activeFrame(page).getAttribute('data-bh-node'), chain[i]);
    assert.equal(await activeFrame(page).locator('.bh-answer').inputValue(), drafts.get(chain[i]),
      'Back retains prerequisite draft: ' + chain[i]);
  }
  await page.locator('.bh-root:visible').click();
  assert.equal(await original.input.inputValue(), '17', 'Return retains original draft');
  assert.equal(await page.locator('#p-q').textContent(), original.beforePrompt, 'Return retains original problem');
  await noOverflow(page, 'Returned original task');
  await shot(page, 'deep-return-' + page.viewportSize().width);
  reports.push({scenario:'deep-help', width:page.viewportSize().width, levels:chain.length,
    retainedParentDrafts:true, retainedMainDraft:true});
}

async function diagnosticWithoutHelp(page) {
  await open(page, 'multiplication-division/division-diagnostic.html');
  await page.locator('[data-do="start"]').click();
  await page.locator('#question-title').waitFor();
  assert.equal(await page.locator('.bh-toggle,.bh-panel').count(), 0,
    'Diagnostic never mounts instructional help');
  await hitTarget(page.locator('[data-do="skip"]'), 'Diagnostic skip');
  await noOverflow(page, 'Diagnostic');
  await shot(page, 'diagnostic-' + page.viewportSize().width);
  reports.push({scenario:'diagnostic-no-help', width:page.viewportSize().width});
}

async function miniCheckWithoutHelp(page) {
  await open(page, 'order-of-operations.html');
  await helper(page).waitFor();
  await page.locator('details.bs-navigation > summary').click();
  await page.locator('[data-route="check"]:visible').first().click();
  await page.locator('#view-check').waitFor({state:'visible'});
  assert.equal(await page.locator('.bh-toggle:visible,.bh-panel:visible').count(), 0,
    'Mini-check has no visible instructional help');
  await noOverflow(page, 'Mini-check');
  reports.push({scenario:'mini-check-no-help', width:page.viewportSize().width});
}

async function supplementalDivisionContracts(page) {
  // These are a route map and an independent answer check, not contextual
  // lesson pages. Dedicated division suites cover their complete journeys.
  await open(page, supplementalRoutes.arzhenikovMap + '#transfer');
  assert.equal(await page.locator('#skills a').count(), 8);
  assert.equal(await page.locator('#skills a[aria-current]').getAttribute('href'), '#transfer');
  assert.equal(await page.getByRole('button', {name:'Подсказка', exact:true}).count(), 0);
  await hitTarget(page.getByRole('button', {name:'Проверить', exact:true}), 'Independent skill check');
  await noOverflow(page, 'Arzhenikov transfer');

  await open(page, supplementalRoutes.divisionRoute);
  await page.locator('#continue-division').waitFor({state:'visible'});
  const topics = ['start','oneDigit','zero','remainder','twoDigit','decimalNatural','appendZeros','decimalDivisor'];
  assert.deepEqual(await page.locator('.path-step').evaluateAll(items => items.map(item => item.dataset.topic)), topics,
    'Division route exposes all eight ordered skills');
  assert.deepEqual(await page.locator('a[data-guided]').evaluateAll(links => links.map(link => {
    const url = new URL(link.href);
    return {topic:link.dataset.guided, path:url.pathname, hash:url.hash};
  })), topics.map(topic => ({topic, path:'/trainers/long-division-stepwise.html', hash:'#' + topic})),
  'Each route stage enters its exact guided skill');
  assert.equal(await page.locator('a[href="/trainers/long-division-claude.html"]').count(), 1,
    'The alternate Claude trainer remains reachable');
  const checkpointLink = page.locator('.checkpoint a.button');
  assert.equal(await checkpointLink.getAttribute('href'), 'division-checkpoint.html');
  await hitTarget(page.locator('#continue-division'), 'Continue from the division route');
  await hitTarget(checkpointLink, 'Open the independent division check');
  await noOverflow(page, 'Division route');
  reports.push({route:supplementalRoutes.divisionRoute, contract:'ordered-division-route',
    status:200, width:page.viewportSize().width, stages:topics.length});

  await open(page, supplementalRoutes.independentCheckpoint);
  await page.locator('#checkpoint-form').waitFor({state:'visible'});
  assert.equal((await page.locator('#checkpoint-count').innerText()).trim(), 'Пример 1 из 8');
  assert.equal(await page.locator('#checkpoint-progress').getAttribute('max'), '8');
  assert.equal(await page.locator('.bh-toggle,.bh-panel').count(), 0,
    'The independent checkpoint does not mount contextual answer help');
  assert(await page.locator('#checkpoint-review').isHidden(), 'Solution is hidden before submission');
  assert.equal(await page.locator('#checkpoint-correct-answer').textContent(), '', 'No answer is revealed in advance');
  const problem = await page.locator('#checkpoint-problem').textContent();
  await hitTarget(page.locator('#checkpoint-submit'), 'Check the independent answer');
  await page.locator('#checkpoint-submit').click();
  assert.match(await page.locator('#checkpoint-feedback').innerText(), /Сначала введи ответ/);
  assert.equal((await page.locator('#checkpoint-count').innerText()).trim(), 'Пример 1 из 8',
    'Blank input does not consume the single attempt');
  assert(await page.locator('#checkpoint-review').isHidden());
  await page.locator('#checkpoint-answer').fill('17');
  await page.reload({waitUntil:'load'});
  assert.equal(await page.locator('#checkpoint-answer').inputValue(), '17', 'Checkpoint draft survives reload');
  assert.equal(await page.locator('#checkpoint-problem').textContent(), problem, 'Checkpoint problem survives reload');
  assert(await page.locator('#checkpoint-review').isHidden(), 'Saving a draft does not submit an answer');
  const detour = new URL(await page.locator('#checkpoint-help').getAttribute('href'), page.url());
  assert.equal(detour.pathname, '/trainers/long-division-stepwise.html');
  assert.equal(detour.hash, '#start');
  assert.equal(detour.searchParams.get('skillReturn'), '/trainers/oge-basics/' + supplementalRoutes.independentCheckpoint,
    'Practice links carry a return to this independent check');
  await hitTarget(page.locator('#checkpoint-help'), 'Practice before returning to the checkpoint');
  await noOverflow(page, 'Independent division checkpoint');
  reports.push({route:supplementalRoutes.independentCheckpoint, contract:'independent-answer-check',
    status:200, width:page.viewportSize().width, retainedDraft:true, unrevealedAnswer:true});
}

(async () => {
  const inventory = checkInventory();
  if (process.argv.includes('--inventory-only')) {
    console.log('OGE_BASICS_CONTEXTUAL_INVENTORY_OK: 70 unchanged routes + division route, independent checkpoint and Arzhenikov map; no missing or unclassified HTML.');
    return;
  }
  const {chromium} = require('playwright');
  fs.mkdirSync(output, {recursive:true});
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  origin = 'http://127.0.0.1:' + server.address().port;
  let browser;
  try {
    browser = await chromium.launch({headless:true,
      ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ? {executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE} : {})});
    await require('./fraction-strips.browser.cjs').checkFractionStripRoutes(browser);
    const routePage = await browser.newPage({viewport:{width:1280,height:900}});
    routePage.on('pageerror', error => errors.push({route:routePage.url(),message:error.message}));
    for (const relative of contextualRoutes) {
      await open(routePage, relative);
      await routePage.locator('main:visible,section:visible').first().waitFor();
      assert((await routePage.title()).trim(), relative + ': descriptive page title');
      assert((await routePage.locator('body').innerText()).trim().length > 30, relative + ': rendered content');
      assert.equal(await routePage.getByText('Тренажёр не загрузился.', {exact:false}).count(), 0, relative + ': no bootstrap failure');
      await noOverflow(routePage, relative);
      reports.push({route:relative, status:200});
    }
    await routePage.close();
    for (const width of widths) {
      const context = await browser.newContext({viewport:{width,height:900}});
      const page = await context.newPage();
      page.on('pageerror', error => errors.push({width,route:page.url(),message:error.message}));
      try {
        await fractionControls(page);
        await guidedCommonDenominator(page);
        await retainDraftInHelp(page, {name:'order', route:'order-of-operations.html',
          answer:'#practiceAnswer input', prompt:'#practicePrompt', practice:'#view-practice'});
        await deepHelp(page);
        await percentPartEntry(page);
        await useQuotientRuler(page);
        await retainDraftInHelp(page, {name:'legacy-division', route:'multiplication-division/long-division-one-digit.html',
          answer:'#answerArea input', prompt:'#taskTitle', practice:'#view-practice', prepare:chooseLegacyQuotientDigit});
        await retainDraftInHelp(page, {name:'managed-public', route:'multiplication-division/course-first-part.html',
          answer:'#lm-answer', prompt:'#learning-remediation-root .lm-card .lm-prompt', practice:'#learning-remediation-root'});
        await retainDraftInHelp(page, {name:'foundations', route:'multiplication-division/arithmetic-foundations.html',
          answer:'#answer', prompt:'#question', practice:'#exercise'});
        await retainDraftInHelp(page, {name:'estimate', route:'multiplication-division/quotient-estimate.html',
          answer:'#estimate-answer', prompt:'#estimate-task', practice:'#view-practice'});
        await retainDraftInHelp(page, {name:'guided-division', route:'multiplication-division/long-division-from-simple-to-decimals.html',
          answer:'#answer', prompt:'#problem', practice:'#guided-division'});
        await retainDraftInHelp(page, {name:'division-lab', route:'multiplication-division/division-lab.html',
          answer:'#answer', prompt:'#problem', practice:'#workspace'});
        await miniCheckWithoutHelp(page);
        await diagnosticWithoutHelp(page);
        await supplementalDivisionContracts(page);
      } finally { await context.close(); }
    }
    for (const width of [320, 390]) {
      const context = await browser.newContext({viewport:{width,height:900},isMobile:true,hasTouch:true});
      const page = await context.newPage();
      page.on('pageerror', error => errors.push({width,route:page.url(),message:error.message}));
      try {
        await fractionControls(page, 'tap');
      } finally { await context.close(); }
    }
    reports.push(...await require('./oge-basics-stale-tabs.browser.cjs').checkStaleTabs(browser, origin));
    reports.push(...await require('./oge-basics-ladder-return.browser.cjs').checkLadderReturns(browser, origin));
    assert.deepEqual(errors, [], 'No browser runtime errors');
    fs.writeFileSync(path.join(output, 'report.json'), JSON.stringify({routes:inventory.total,
      contextualRoutes:inventory.contextualRoutes, supplementalRoutes:inventory.supplementalRoutes,
      widths, reports, errors}, null, 2));
    console.log('OGE_BASICS_CONTEXTUAL_BROWSER_OK: all original 70 routes + division route, independent checkpoint and Arzhenikov map; 320/360/1280; fraction touch at 320/390; deep help, draft retention, diagnostic boundaries and hit targets.');
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
})().catch(error => {
  fs.mkdirSync(output, {recursive:true});
  fs.writeFileSync(path.join(output, 'failure.json'), JSON.stringify({message:String(error),reports,errors}, null, 2));
  console.error(error);
  process.exitCode = 1;
});
