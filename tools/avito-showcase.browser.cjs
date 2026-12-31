'use strict';

// Exercise the actual landing page, its native navigation and the four real
// demo destinations. Contact popups are intercepted; no messages or analytics
// are sent. SHOWCASE_BASE_URL can select the published site after release.
// SHOWCASE_HOME_ONLY=1 reruns only the two homepage entry cases.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const {chromium} = require('playwright');

const root = path.resolve(__dirname, '..');
const artifacts = process.env.SHOWCASE_LANDING_ARTIFACTS;
const homepageOnly = process.env.SHOWCASE_HOME_ONLY === '1';
const widths = [320, 390, 768, 1280];
const demos = [
  {id:'demo-division', route:'/trainers/long-division-stepwise.html#start', ready:'#answer'},
  {id:'demo-graphs', route:'/trainers/oge-task11-graphs-trainer.html?from=lessons', ready:'#m4-graphs svg'},
  {id:'demo-ege', route:'/ege-profil/start/index.html#practice/geo-right/guided', ready:'#answer-form'},
  {id:'demo-cone', route:'/stereo-course/textbook/#ex-main-0346', ready:'[data-main-model] svg'}
];
const examSamples = [
  {route:'/exam-lab/rescue.html', topic:'vectors', prompt:'векторам', fresh:'#fresh'},
  {route:'/exam-lab/profile13.html', topic:'roots', prompt:'отборе корней', fresh:'#freshSheet'}
];
const contacts = ['https://t.me/ladynata3000', 'https://vk.ru/ladynata3000'];
const campaignDrafts = [
  {code:'school56', subject:'Дроби в 5–6 классе',
    body:'Здравствуйте, Наталья Михайловна! Как на полосках показать, зачем при сложении дробей нужен общий знаменатель? Можно разобрать похожий пример на занятии?'},
  {code:'gaps', subject:'Пробелы в вычислениях',
    body:'Здравствуйте, Наталья Михайловна! Почему при делении 4,8 на 0,6 можно перенести обе запятые? Как вы объясняете это на занятии?'},
  {code:'oge', subject:'Подготовка к ОГЭ',
    body:'Здравствуйте, Наталья Михайловна! Как от рисунка на сто клеток перейти к расчёту цены со скидкой? Встречаются ли похожие задачи на ОГЭ?'},
  {code:'base', subject:'Математика на базовом ЕГЭ',
    body:'Здравствуйте! Почему при шансе 3 из 5 зелёный шар за 50 вытягиваний с возвращением не обязательно выпадет ровно 30 раз?'},
  {code:'profile', subject:'Тригонометрия профильного ЕГЭ',
    body:'Здравствуйте, Наталья Михайловна! Как перейти от двух углов с одинаковым синусом к отбору корней на отрезке в № 13 профильного ЕГЭ?'},
  {code:'hard', subject:'Первый ход в сложной задаче',
    body:'Здравствуйте, Наталья Михайловна! Хочу научиться находить первый ход в сложных экзаменационных задачах. Можно обсудить мой уровень и выбрать пример для занятия?'},
  {code:'geometry', subject:'Сечения в стереометрии',
    body:'Здравствуйте, Наталья Михайловна! Как по объёмной модели куба построить шестиугольное сечение на бумаге? Можно разобрать это на занятии?'},
  {code:'format', subject:'Формат занятий',
    body:'Здравствуйте, Наталья Михайловна! Подбираю занятия по математике. Хочу обсудить индивидуальный формат и возможность присоединиться к мини-группе.'}
];
const homeTopics = '/#topic-explanations';
const reviewProfiles = new Map([
  ['https://profi.ru/profile/AlyabevaNM/', /профи\.ру/i],
  ['https://www.avito.ru/brands/b497d42ca3b63662decb1cf108440ec7', /авито/i]
]);
const directions = {school:'demo-division', oge:'demo-graphs', ege:'demo-ege'};
const mime = {'.html':'text/html; charset=utf-8', '.css':'text/css', '.js':'application/javascript',
  '.json':'application/json', '.svg':'image/svg+xml', '.png':'image/png', '.jpg':'image/jpeg',
  '.jpeg':'image/jpeg', '.webp':'image/webp', '.woff2':'font/woff2'};
const report = {widths, homepageWidths:[320,390,1280], cases:[], errors:[], failedRequests:[], unexpectedExternal:[], inheritedFontsIntercepted:[]};
let base;
let server;

async function screenshot(page, name, fullPage = false) {
  if (artifacts) await page.screenshot({path:path.join(artifacts, name + '.png'), fullPage, animations:'disabled'});
}
async function fits(page, label) {
  const size = await page.evaluate(() => ({width:innerWidth, scroll:document.documentElement.scrollWidth}));
  assert(size.scroll <= size.width + 1, `${label}: horizontal overflow (${size.scroll} > ${size.width})`);
}
async function inViewport(page, selector, label, topVisible = false) {
  const box = await page.locator(selector).first().boundingBox();
  assert(box, label + ': rendered');
  const height = await page.evaluate(() => innerHeight);
  assert(box.y < height && box.y + box.height > 0, label + ': reaches the viewport');
  if (topVisible) {
    const inset = await page.evaluate(() => {
      const header = document.querySelector('.showcase-header');
      return getComputedStyle(header).position === 'sticky' ? header.getBoundingClientRect().bottom : 0;
    });
    assert(box.y >= inset - 1, label + ': beginning is not obscured by the header');
  }
}
async function createContext(browser, width, javaScriptEnabled = true, height = 900) {
  const context = await browser.newContext({viewport:{width, height}, isMobile:width < 600,
    hasTouch:width < 600, javaScriptEnabled, reducedMotion:'reduce'});
  await context.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin === new URL(base).origin) return route.continue();
    if (contacts.includes(url.href)) return route.fulfill({contentType:'text/html', body:'<title>Contact destination checked</title><p>QA intercepted this contact link. No message was sent.</p>'});
    if (/^https:\/\/mc\.yandex\.(ru|com)\//.test(url.href)) return route.fulfill({contentType:'application/javascript', body:'/* Analytics intercepted by QA. */'});
    // Google Fonts are an inherited homepage dependency. Keep the standalone
    // showcase dependency guard strict and verify the homepage's font fallback.
    let homepageRequest = false;
    try { homepageRequest = new URL(route.request().frame().url()).pathname === '/'; } catch {}
    if (homepageRequest && ['fonts.googleapis.com', 'fonts.gstatic.com'].includes(url.hostname)) {
      report.inheritedFontsIntercepted.push({width, url:url.href});
      return route.fulfill({contentType:url.hostname === 'fonts.googleapis.com' ? 'text/css' : 'font/woff2', body:''});
    }
    report.unexpectedExternal.push({width, url:url.href});
    return route.fulfill({status:403, body:'Unexpected external request blocked by QA'});
  });
  context.on('page', page => {
    page.setDefaultTimeout(20000);
    page.on('pageerror', error => report.errors.push({width, error:error.message}));
    page.on('response', response => {
      if (new URL(response.url()).origin === new URL(base).origin && response.status() >= 400)
        report.failedRequests.push({width, url:response.url(), status:response.status()});
    });
  });
  return context;
}
async function popup(page, link, expected, ready, inspect) {
  const original = page.url();
  const promised = page.waitForEvent('popup');
  await link.click();
  const tab = await promised;
  await tab.waitForURL(expected);
  await tab.waitForLoadState('load');
  assert.equal(tab.url(), expected, 'the clicked link opens the exact advertised destination');
  if (ready) await tab.locator(ready).first().waitFor();
  assert.equal(page.url(), original, 'the showcase and booking route remain in the original tab');
  assert(!page.isClosed(), 'the original landing tab is still open');
  if (ready) assert.equal(await tab.evaluate(() => window.opener), null, 'the demo has no opener access');
  if (inspect) await inspect(tab);
  await tab.close();
}
async function homeReturns(page, width) {
  const selectors = ['.showcase-header a.brand', '.showcase-nav a[href="/"]', '.showcase-footer a.brand', '#mathexam-home-navigation a'];
  const context = page.context(), opened = [];
  const recordPage = tab => opened.push(tab);
  context.on('page', recordPage);
  try {
    for (const selector of selectors) {
      await page.goto(base + '/lessons/#examples', {waitUntil:'load'});
      const link = page.locator(selector);
      assert.equal(await link.getAttribute('href'), '/');
      await link.click();
      await page.waitForURL(base + '/');
      await page.waitForLoadState('load');
      assert.equal(page.url(), base + '/', selector + ': actual same-tab home navigation');
      assert.deepEqual(opened, [], selector + ': no new tab or popup');
      assert.equal(context.pages().length, 1, selector + ': original tab remains the only tab');
    }
    report.cases.push({page:'lessons-home', width, links:selectors.length, sameTab:true});
  } finally { context.off('page', recordPage); }
}
async function metadataAndLinks(page) {
  assert.equal(await page.locator('h1').count(), 1);
  assert.match(await page.title(), /5–11.*ОГЭ.*ЕГЭ/);
  assert.equal(await page.locator('html').getAttribute('lang'), 'ru');
  assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'), 'https://mathexam.space/lessons/');
  assert.equal(await page.locator('meta[property="og:url"]').getAttribute('content'), 'https://mathexam.space/lessons/');
  assert.match(await page.locator('meta[name="viewport"]').getAttribute('content'), /width=device-width/);
  assert.match(await page.locator('meta[name="description"]').getAttribute('content'), /5–11.*ОГЭ.*ЕГЭ/);
  const links = await page.locator('a[href]').evaluateAll(nodes => nodes.map(a => ({href:a.getAttribute('href'), target:a.target, rel:a.rel})));
  const allowed = new Set(['/', ...demos.map(d => d.route), ...contacts, ...reviewProfiles.keys(), 'mailto:nata4os@bk.ru']);
  for (const draft of campaignDrafts) {
    const selector = '#contact-start-' + draft.code;
    const panel = page.locator(selector);
    const mailto = 'mailto:nata4os@bk.ru?subject=' + encodeURIComponent(draft.subject) + '&body=' + encodeURIComponent(draft.body);
    assert.equal(await panel.locator('strong').textContent(), draft.subject);
    assert.equal(await panel.locator('span').textContent(), draft.body);
    assert.equal(await panel.locator('a').getAttribute('href'), mailto);
    assert.equal(links.filter(link => link.href === mailto).length, 1);
    assert.equal(await page.locator('#start-' + draft.code + ' a[href="' + selector + '"]').count(), 1);
    allowed.add(mailto);
  }
  for (const [topic, label] of [
    ['balance', /весах/], ['pythagoras', /Пифагора/], ['division', /84 на 3/],
    ['proportion', /Пропорция/], ['oge25', /ОГЭ № 25/], ['profile18', /ЕГЭ № 18/]
  ]) {
    const panel = page.locator('#contact-demo-' + topic);
    const subject = await panel.locator('strong').innerText();
    const body = await panel.locator('span').textContent();
    const href = await panel.locator('.draft-email').getAttribute('href');
    const url = new URL(href);
    assert.match(subject, label);
    assert.equal(url.protocol, 'mailto:');
    assert.equal(url.pathname, 'nata4os@bk.ru');
    assert.equal(url.hash, '');
    assert.deepEqual([...url.searchParams], [['subject', subject], ['body', body]]);
    allowed.add(href);
  }
  const studyLinks = [...examSamples.map(sample => sample.route + '?from=lessons'), '/widgets/', '/widgets/play.html?kind=price&variant=a&theme=pine'];
  for (const href of studyLinks) {
    const expectedEntries = href === '/exam-lab/rescue.html?from=lessons' ? 2 : 1;
    assert.equal(links.filter(link => link.href === href).length, expectedEntries, 'reviewed MathExam activity links: ' + href);
    allowed.add(href);
  }
  const winter = '/lessons/january-2027/';
  for (const href of ['/school/peterson5/', '/courses/vilenkin-5/', '/school/peterson5/topics/smeshannye-chisla/', winter]) {
    const section = href === winter ? '#ege #winter-profile' : '#school';
    const selector = section + ' a[href="' + href + '"]';
    assert.equal(links.filter(link => link.href === href).length, 1, 'unique course link: ' + href);
    assert.equal(await page.locator(selector).count(), 1, 'correct teaching direction: ' + href);
    const destination = fs.readFileSync(path.join(root, href, 'index.html'), 'utf8');
    if (href === winter) {
      assert.match(destination, /<meta name="robots" content="noindex,follow">/);
      const open = await page.evaluate(() => Date.now() < Date.parse('2027-01-04T15:00:00+07:00'));
      assert.equal(await page.locator(selector).isVisible(), open, 'seasonal offer deadline');
    } else {
      assert(destination.includes('https://mathexam.space' + href), 'course has its public URL: ' + href);
      assert(await page.locator(selector).isVisible(), 'visible fifth-grade link: ' + href);
    }
    allowed.add(href);
  }
  const entryDemos = ['fractions', 'decimals', 'percent', 'probability', 'trig', 'oge25', 'profile18', 'section', 'equations'];
  for (const topic of entryDemos) allowed.add('/lessons/demos/#' + topic);
  for (const track of ['school', 'oge', 'base', 'profile']) allowed.add('/lessons/diagnostika/?track=' + track);
  allowed.add('/lessons/demos/');
  allowed.add('/lessons/diagnostika/');
  allowed.add('/privacy/');
  assert.equal(await page.locator('footer a[href="/privacy/"]').count(), 1);
  allowed.add('https://www.avito.ru/profile/messenger');
  for (const link of links) {
    if (link.href.startsWith('#')) {
      assert(link.href.length > 1 && await page.locator(link.href).count() === 1, 'native anchor has one real target: ' + link.href);
    } else if (link.href === homeTopics) {
      assert(link.target === '' || link.target === '_self', 'topic links stay in the current tab');
    } else {
      assert(allowed.has(link.href), 'showcase exposes only checked examples, direct contacts and approved review profiles: ' + link.href);
      if (link.href === '/') {
        assert.equal(link.target, '_self', 'the home return stays in the current tab');
      } else if (!link.href.startsWith('mailto:')) {
        assert.equal(link.target, '_blank');
        assert(link.rel.split(/\s+/).includes('noopener'));
        assert(link.rel.split(/\s+/).includes('noreferrer'));
      }
    }
  }
  for (const [href, platform] of reviewProfiles) {
    const review = page.locator('a[href="' + href + '"]');
    assert.equal(await review.count(), 1, 'one review link to the approved teacher profile: ' + href);
    assert(await review.isVisible(), 'review link is visible: ' + href);
    assert.match(await review.innerText(), platform, 'review link names its platform');
  }
  assert.equal(await page.locator('.demo-link').count(), demos.length);
  assert.match(await page.locator('#examples-note').innerText(), /новой вкладке/);
  assert.match(await page.locator('.examples-after').innerText(), /сохранённую работу/);
  // The closed navigator must not add a form to the initial document.
  assert.equal(await page.locator('form').count(), 0);
  const launcher = page.locator('#maxexam-public-assistant .launcher');
  await launcher.press('Enter');
  await page.locator('#maxexam-public-panel').waitFor({state:'visible'});
  // Once opened, only the isolated, endpoint-free search form is allowed.
  assert.deepEqual(await page.locator('form').evaluateAll(forms => forms.map(form => ({
    host: form.getRootNode().host?.id || null,
    action: form.getAttribute('action'),
    method: form.getAttribute('method'),
    fields: [...form.querySelectorAll('input,textarea,select')].map(field => ({
      tag: field.localName, type: field.type, name: field.name
    })),
    submitters: [...form.querySelectorAll('button')].map(button => button.type)
  }))), [{host:'maxexam-public-assistant', action:null, method:null,
    fields:[
      {tag:'textarea', type:'textarea', name:'navigation-question'},
      {tag:'input', type:'checkbox', name:''}
    ], submitters:['button']}],
  'no booking form: only the isolated, endpoint-free navigator search is present');
  await page.keyboard.press('Escape');
  assert.equal(await launcher.getAttribute('aria-expanded'), 'false');
  assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior), 'auto', 'reduced motion is respected');
}
async function nativeDetails(page) {
  for (const selector of ['.faq-list details:first-child', '.message-template']) {
    const detail = page.locator(selector), summary = detail.locator('summary');
    await summary.focus();
    await page.keyboard.press('Enter');
    assert.equal(await detail.getAttribute('open'), '', selector + ': Enter opens native details');
    assert(await detail.locator('p, blockquote').isVisible(), selector + ': content is visible');
    await page.keyboard.press('Space');
    assert.equal(await detail.getAttribute('open'), null, selector + ': Space closes native details');
  }
}
async function checkNewStudentRates(block) {
  assert(await block.isVisible(), 'the price summary is visible');
  const text = (await block.innerText()).replace(/\s+/g, ' ');
  assert.match(text, /Цены для новых учеников за 55 минут/);
  assert.match(text, /Индивидуально — 2 500 ₽/);
  assert.match(text, /Мини-группа до 4 человек — 1 000 ₽ с ученика/);
  assert.match(text, /Прежние договорённости сохраняются/);
  assert.doesNotMatch(text, /(?:1 ?600|800) ₽/);
}
async function responsiveCase(browser, width) {
  const context = await createContext(browser, width);
  const page = await context.newPage();
  try {
    await page.goto(base + '/lessons/', {waitUntil:'load'});
    await fits(page, 'initial ' + width);
    await homeReturns(page, width);
    await page.goto(base + '/lessons/', {waitUntil:'load'});
    await metadataAndLinks(page);
    await page.goto(base + '/lessons/?utm_source=avito&utm_medium=listing&utm_campaign=dec7_math&utm_content=profile#start-profile');
    const profile = page.locator('#start-profile');
    const firstPart = profile.getByRole('link', {name:/Первая часть.*Векторы/});
    assert(await firstPart.isVisible());
    assert.equal(await firstPart.getAttribute('href'), '/exam-lab/rescue.html?from=lessons');
    assert(await profile.getByRole('link', {name:/Вторая часть.*второй угол/}).isVisible());
    assert.equal(await page.locator('#exam-samples').isVisible(), false);
    await checkNewStudentRates(page.locator('.entry-profile'));
    await fits(page, 'profile campaign ' + width);
    await page.goto(base + '/lessons/', {waitUntil:'load'});
    await inViewport(page, '#hero-title', 'initial heading');
    await inViewport(page, '.hero-subjects', 'grades and exam offer');
    await inViewport(page, '.hero .button[href="#contact"]', 'initial booking action');
    assert.equal(await page.locator('.hero .hero-author img').evaluate(img => img.complete && img.naturalWidth > 0), true);
    await checkNewStudentRates(page.locator('.hero-prices'));
    const formats = page.locator('#formats');
    assert.match(await formats.locator('.section-heading').innerText(), /для новых учеников.*остаётся прежней/is);
    const rates = await formats.locator('.lesson-rate').allInnerTexts();
    assert.deepEqual(rates.map(text => text.replace(/\s+/g, ' ')), [
      '2 500 ₽ за 55 минут', '1 000 ₽ с ученика за 55 минут'
    ]);
    assert.equal(await page.locator('.showcase-nav a[href="#exam-samples"]').count(), 1);
    await page.locator('.hero .button[href="#exam-samples"]').click();
    await inViewport(page, '#exam-samples', 'examples by school grade', true);
    for (const [label, fragment] of [['5–6', 'demo-division'], ['7–9', 'demo-graphs'], ['10–11', 'demo-ege']]) {
      const example = page.locator('#exam-samples a[href="#' + fragment + '"]');
      assert(await example.isVisible());
      assert((await example.innerText()).includes(label));
    }
    for (const sample of examSamples) {
      const entrance = sample.route + '?from=lessons';
      await popup(page, page.locator('.exam-sample[href="' + entrance + '"]'), base + entrance, '#condition:not(:empty)', async tab => {
        await tab.locator('#idea').fill('Свой первый ход');
        if (sample.topic === 'vectors') {
          await tab.locator('#answer').fill('5');
          await tab.locator('#check').click();
          assert.match(await tab.locator('#result').innerText(), /Верно/);
        } else {
          await tab.locator('#start').click();
          await tab.locator('#work').waitFor();
        }
        const fresh = new URL(await tab.locator(sample.fresh).getAttribute('href'));
        assert(fresh.searchParams.has('attempt') && !fresh.searchParams.has('from'));
        const target = '#contact-' + sample.topic;
        const back = tab.locator('#family-return a');
        assert.equal(await back.getAttribute('href'), '/lessons/' + target);
        await back.focus();
        await back.press('Enter');
        await tab.waitForURL(base + '/lessons/' + target);
        await inViewport(tab, target, 'sample message', true);
        assert((await tab.locator(target).innerText()).includes(sample.prompt));
        assert.equal(await tab.locator('.sample-message:visible').count(), 1);
        await inViewport(tab, '.contact-buttons a', 'contact after sample');
        await tab.goto(base + sample.route);
        assert.equal(await tab.locator('#family-return').isVisible(), false);
      });
    }
    await page.goto(base + '/lessons/');
    await screenshot(page, `landing-${width}-initial`);
    if (width === 1280 || width === 390) await screenshot(page, `landing-${width}-full`, true);
    await page.locator('.showcase-nav a[href="#directions"]').click();
    await inViewport(page, '#directions', 'directions navigation', true);
    for (const [direction, demo] of Object.entries(directions)) {
      await page.goto(base + '/lessons/#' + direction);
      await inViewport(page, '#' + direction, 'incoming #' + direction, true);
      const link = page.locator('#' + direction + ' .text-link');
      assert.equal(await link.getAttribute('href'), '#' + demo);
      await link.click();
      assert.equal(new URL(page.url()).hash, '#' + demo);
      await inViewport(page, '#' + demo, direction + ' example target', true);
      await fits(page, direction + ' anchor ' + width);
    }
    await page.goto(base + '/lessons/#examples');
    await screenshot(page, `landing-${width}-examples`);
    for (const demo of demos) {
      const link = page.locator('#' + demo.id + ' .demo-link');
      assert.equal(await link.getAttribute('href'), demo.route);
      await popup(page, link, base + demo.route, demo.ready, demo.id === 'demo-graphs' ? async tab => {
        const back = tab.locator('a[href="/lessons/#contact-graphs"]');
        assert.equal(await back.count(), 0, 'graph invitation waits for an actual attempt');
        await tab.locator('#m4-check').click();
        assert.equal(await back.count(), 0, 'incomplete answer leaves the task undisturbed');
        await tab.locator('#m4-answer').fill('123');
        await tab.locator('#m4-check').click();
        assert.equal(await back.count(), 1);
        const downloaded = tab.waitForEvent('download');
        await tab.locator('#dl-html').evaluate(button => button.click());
        const offline = await downloaded;
        const html = fs.readFileSync(await offline.path(), 'utf8');
        assert(!html.includes('/lessons/#contact-graphs'), 'downloaded copy keeps its standalone navigation');
        await back.waitFor();
        await back.focus();
        await back.press('Enter');
        await tab.waitForURL(base + '/lessons/#contact-graphs');
        await inViewport(tab, '#contact-graphs', 'graph contact message', true);
        assert.match(await tab.locator('#contact-graphs').innerText(), /№ 11 ОГЭ/);
      } : undefined);
    }
    const topicLink = page.locator('.examples-after a[href="' + homeTopics + '"]');
    assert.equal(await topicLink.count(), 1, 'one link to the homepage topic collection');
    await topicLink.click();
    await page.waitForURL(base + homeTopics);
    await page.locator('#topic-explanations').waitFor({ state: 'visible' });
    await page.goto(base + '/lessons/');
    await page.locator('.showcase-nav a[href="#contact"]').click();
    assert.equal(new URL(page.url()).hash, '#contact');
    await inViewport(page, '#contact', 'contact anchor', true);
    await inViewport(page, '.contact-buttons a', 'booking button after navigation');
    await fits(page, 'contact ' + width);
    await screenshot(page, `landing-${width}-contact`);
    for (const contact of contacts) await popup(page, page.locator('.contact-buttons a[href="' + contact + '"]'), contact);
    assert.equal(await page.locator('.email-link').getAttribute('href'), 'mailto:nata4os@bk.ru');
    await nativeDetails(page);
    await fits(page, 'expanded content ' + width);
    report.cases.push({width, result:'PASS', demoPopups:demos.length, contactPopups:contacts.length,
      checks:['first screen', 'incoming direction anchors', 'direction-to-demo links', 'real demo tabs', 'booking anchor', 'native details', 'metadata', 'limited link set', 'reduced motion']});
    console.log(`PASS showcase at ${width}px: four real demo tabs, direct booking, all direction anchors`);
  } catch (error) {
    await screenshot(page, `landing-${width}-failure`, true);
    report.cases.push({width, result:'FAIL', error:error.message});
    throw error;
  } finally { await context.close(); }
}
async function mobileCampaignDrafts(browser, javaScriptEnabled) {
  const context = await createContext(browser, 320, javaScriptEnabled, 568);
  const page = await context.newPage();
  try {
    const entry = base + '/lessons/?utm_source=avito';
    for (const draft of campaignDrafts) {
      await page.goto(entry + '#start-' + draft.code);
      const selector = '#contact-start-' + draft.code;
      const actions = page.locator('#start-' + draft.code + ' .actions a');
      for (const action of await actions.all()) {
        const box = await action.boundingBox();
        assert(box && box.y >= 0 && box.y + box.height <= 569, draft.code + ': both actions in first 320×568 viewport');
      }
      await actions.last().focus();
      await page.keyboard.press('Enter');
      await page.waitForURL(entry + selector);
      assert.equal(await page.locator('.sample-message:visible').count(), 1);
      assert.equal(await page.locator(selector).evaluate(node => document.activeElement === node), true);
      await inViewport(page, selector, 'themed draft', true);
      for (const url of contacts) {
        const contact = page.locator('.contact-buttons a[href="' + url + '"]');
        const box = await contact.boundingBox();
        assert(box && box.y >= 0 && box.y + box.height <= 569, draft.code + ': contact visible beside the prepared message');
      }
      await fits(page, 'themed draft at 320px');
      if (javaScriptEnabled && draft.code === 'school56') {
        await context.grantPermissions(['clipboard-read', 'clipboard-write'], {origin:new URL(base).origin});
        const panel = page.locator(selector);
        const copy = panel.getByRole('button', {name:'Скопировать вопрос'});
        await copy.focus();
        await page.keyboard.press('Enter');
        await panel.getByRole('status').getByText(/Скопировано/).waitFor();
        assert.equal(await page.evaluate(() => navigator.clipboard.readText()), draft.body);
        await page.evaluate(() => {
          navigator.clipboard.writeText = async () => { throw new Error('Clipboard access denied'); };
        });
        await copy.click();
        await panel.getByRole('status').getByText(/вручную/).waitFor();
        assert.equal(await page.evaluate(() => window.getSelection().toString()), draft.body);
      }
      await page.locator('.showcase-nav a[href="#contact"]').click();
      assert.equal(await page.locator('.sample-message:visible').count(), 0, 'generic contact clears the previous topic');
    }
    report.cases.push({page:'campaign messages',width:320,height:568,javaScriptEnabled,drafts:campaignDrafts.length});
  } finally { await context.close(); }
}
// Reproduce the first day of the January campaign without sending any messages.
async function januaryContact(browser) {
  const context = await createContext(browser, 320, true, 568);
  try {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'], {origin:new URL(base).origin});
    const page = await context.newPage();
    await page.clock.setFixedTime(new Date('2027-01-08T09:00:00Z'));
    const lesson = base + '/lessons/';
    await page.goto(lesson + 'january-2027/');
    assert(await page.locator('#reply').isHidden());
    assert.equal(await page.locator('.choose:visible').count(), 0);
    const alternative = page.locator('#closed a');
    await inViewport(page, '#closed a', 'ordinary lessons after intake closes');
    assert.equal(await alternative.getAttribute('href'), '/lessons/#contact');
    for (const hash of ['#a', '#b']) {
      await page.goto(lesson + 'january-2027/' + hash);
      await inViewport(page, hash + ' .closed-track a', 'old partner link ' + hash);
    }
    await page.locator('#b .closed-track a').click();
    await page.waitForURL(lesson + '#contact');
    assert(await page.locator('#winter-profile').isHidden());
    const verifyCopy = async (box, textSelector) => {
      const expected = (await box.locator(textSelector).innerText()).trim();
      assert.match(expected, /^Здравствуйте/);
      await box.locator('.draft-copy').press('Enter');
      await box.getByRole('status').getByText(/Скопировано/).waitFor();
      assert.equal(await page.evaluate(() => navigator.clipboard.readText()), expected);
    };
    for (const id of ['contact', 'contact-graphs', 'contact-vectors', 'contact-roots']) {
      await page.goto(lesson + '#' + id);
      const general = id === 'contact';
      assert.equal(await page.locator('.general-question').isVisible(), general);
      const draft = page.locator(general ? '.general-question' : '#' + id);
      for (const link of await page.locator('.contact-buttons a, .email-link').all()) {
        const box = await link.boundingBox();
        assert(box && box.y >= 0 && box.y + box.height <= 569, id + ': all channels in the first viewport');
      }
      await verifyCopy(draft, 'span');
      await fits(page, id);
    }
    await page.locator('.nav-contact').click();
    await page.locator('.message-template summary').click();
    await verifyCopy(page.locator('.message-template'), 'blockquote');
    console.log('PASS January 8: closed intake, two referral links, mobile contacts and five clipboard paths');
  } finally { await context.close(); }
}
async function mobileDemoQuestions(browser) {
  const context = await createContext(browser, 390);
  try {
    const page = await context.newPage();
    const topics = [
      ['fractions', 'start-school56'], ['decimals', 'start-gaps'], ['percent', 'start-oge'],
      ['equations', 'demo-balance'], ['geometry', 'demo-pythagoras'], ['section', 'start-geometry'],
      ['probability', 'start-base'], ['division', 'demo-division'], ['proportion', 'demo-proportion'],
      ['trig', 'start-profile'], ['oge25', 'demo-oge25'], ['profile18', 'demo-profile18']
    ];
    const ask = page.locator('#workbench:visible #ask-topic, .scene:visible .mx-ask');
    for (const [demo, question] of topics) {
      await page.goto(base + '/lessons/demos/#' + demo);
      const target = '#contact-' + question;
      await ask.waitFor();
      assert.equal(await ask.getAttribute('href'), '/lessons/' + target, demo);
      await ask.click();
      await page.waitForURL(base + '/lessons/' + target);
      const draft = page.locator('.sample-message:visible');
      assert.equal(await draft.count(), 1, demo);
      assert.equal(await draft.getAttribute('id'), target.slice(1), demo);
    }
    await page.goto(base + '/lessons/demos/#equations');
    await ask.waitFor();
    await page.locator('#mx-next').press('ArrowRight');
    await ask.click();
    await page.waitForURL(base + '/lessons/#contact-start-school56');
    assert(await page.locator('#contact-start-school56').isVisible(), 'question follows the active slide');
    report.cases.push({page:'demo question to teacher', width:390, topics:topics.length, keyboardSwitch:true});
  } finally { await context.close(); }
}
async function keyboardAndNoJs(browser) {
  for (const javaScriptEnabled of [true, false]) {
    await mobileCampaignDrafts(browser, javaScriptEnabled);
    const context = await createContext(browser, 390, javaScriptEnabled);
    const page = await context.newPage();
    try {
      await page.goto(base + '/lessons/');
      await checkNewStudentRates(page.locator('.hero-prices'));
      await page.keyboard.press('Tab');
      assert.equal(await page.evaluate(() => document.activeElement.className), 'skip-link');
      await inViewport(page, '.skip-link', 'keyboard skip link');
      await page.keyboard.press('Enter');
      await page.waitForURL(base + '/lessons/#main-content');
      assert.equal(new URL(page.url()).hash, '#main-content');
      await page.goto(base + '/lessons/');
      await page.locator('.showcase-nav a[href="#contact"]').focus();
      const focus = await page.locator('.showcase-nav a[href="#contact"]').evaluate(el => ({style:getComputedStyle(el).outlineStyle, width:getComputedStyle(el).outlineWidth}));
      assert.equal(focus.style, 'solid');
      assert.equal(focus.width, '3px');
      await page.keyboard.press('Enter');
      await inViewport(page, '.contact-buttons a', 'keyboard booking button');
      await nativeDetails(page);
      await popup(page, page.locator('.contact-buttons a').first(), contacts[0]);
      await page.goto(base + '/lessons/#school');
      await page.locator('#school .text-link').click();
      await inViewport(page, '#demo-division', 'no-JS-compatible example anchor', true);
      await popup(page, page.locator('#demo-division .demo-link'), base + demos[0].route, javaScriptEnabled ? demos[0].ready : null);
      await fits(page, 'keyboard/no-JS');
      report.cases.push({javaScriptEnabled, result:'PASS', checks:['skip link', 'visible focus', 'keyboard booking', 'native details', 'contact popup', 'native demo link']});
      console.log(`PASS keyboard and native navigation with JavaScript ${javaScriptEnabled ? 'enabled' : 'disabled'}`);
    } finally { await context.close(); }
  }
  // 640 CSS pixels is the reflow viewport of a 1280px desktop at 200% zoom.
  // This checks reflow, not a physical browser zoom control or text-only zoom.
  const context = await createContext(browser, 640, true, 450);
  const page = await context.newPage();
  try {
    await page.goto(base + '/lessons/');
    await fits(page, '200% equivalent desktop reflow');
    await page.goto(base + '/lessons/#contact');
    await fits(page, '200% equivalent booking reflow');
    await page.locator('.contact-buttons a').first().scrollIntoViewIfNeeded();
    await inViewport(page, '.contact-buttons a', 'booking reachable in short viewport');
    await screenshot(page, 'landing-640-short-reflow');
    report.cases.push({width:640, height:450, result:'PASS', checks:['200% equivalent desktop reflow', 'booking reachable by scrolling']});
  } finally { await context.close(); }
}

async function homepageEntry(browser, width) {
  const context = await createContext(browser, width);
  const page = await context.newPage();
  const entries = [
    {route:'/lessons/', target:'#hero-title', name:'showcase'},
    {route:'/lessons/#examples', target:'#examples', name:'examples'},
    {route:'/lessons/#contact', target:'#contact', name:'contact'}
  ];
  try {
    await page.goto(base + '/', {waitUntil:'load'});
    await fits(page, 'homepage ' + width);
    await checkNewStudentRates(page.locator('.lesson-entry'));
    assert.match(await page.locator('.home-picker .picker-kicker').innerText(), /5–11 классы.*Бесплатно/i);
    assert.equal(await page.locator('.home-directions article').count(),8);
    // The school header introduced in #1099 collapses its course links on
    // phones. The actual direction cards must remain visible even before opening it.
    const menu = page.locator('header .mx-menu-toggle');
    for (const href of ['/foundations/','/courses/','/oge/','/ege-baza/','/ege-profil/','/geometry-course/']) {
      const direction = page.locator('.home-directions h3 a[href="'+href+'"]');
      assert.equal(await direction.count(),1,'one homepage course heading '+href);
      assert(await direction.isVisible(),'direct route with the menu closed '+href);
    }
    if(width<=760){
      assert.equal(await menu.getAttribute('aria-expanded'),'false');
      assert(await page.locator('header a[href="/trainers/"]').isVisible());
      await menu.click();
      assert.equal(await menu.getAttribute('aria-expanded'),'true');
    }
    assert(await page.locator('header a[href="/trainers/"]').isVisible());
    for (const [index,links] of [[0,['/foundations/','/courses/']],[1,['/oge/','/ege-baza/','/ege-profil/']]]) {
      const toggle=page.locator('header [aria-controls="atlas-section-'+index+'"]');
      await toggle.click();
      for(const href of links){
        assert(await page.locator('header nav a[href="'+href+'"]').isVisible(),'menu direction '+href);
      }
      await toggle.press('Escape');
      assert.equal(await toggle.getAttribute('aria-expanded'),'false');
    }
    assert(await page.locator('.home-directions h3 a[href="/geometry-course/"]').isVisible());
    if(width<=760){
      await menu.press('Escape');
      assert.equal(await menu.getAttribute('aria-expanded'),'false');
    }
    const vprCard = page.locator('.home-directions article').filter({has:page.locator('h3 a[href="/vpr/"]')});
    assert.equal(await vprCard.count(), 1, 'one new VPR direction alongside all previous directions');
    assert.equal(await vprCard.locator('h3').innerText(), 'Подготовка к ВПР');
    assert.equal(await vprCard.locator('a.go[href="/vpr/"]').count(), 1);
    assert(await vprCard.locator('a.go[href="/vpr/"]').isVisible(), 'the VPR course catalogue is reachable from its card');
    const mckoLink = page.locator('.home-directions article:has(a[href="/vpr/"]) + article h3 a.go[href="/mcko/"]');
    assert.equal(await mckoLink.innerText(), 'Подготовка к МЦКО');
    assert(await mckoLink.isVisible(), 'MCKO remains visible next to VPR');
    assert.equal(await page.locator('script[src*="oge-home"],script[src*="three.min.js"]').count(),0);
    await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
    await inViewport(page, '#atlas-part-5-6 .at-meta', 'homepage mathematics offer');
    await inViewport(page, '#atlas-part-5-6 h2', 'homepage task heading');
    await inViewport(page, '#atlas-part-5-6 .at-main', 'homepage mathematics task');
    assert(await page.locator('#home-title').isVisible(),'topic picker remains reachable below');
    assert.deepEqual(await page.locator('.lesson-entry .actions a').evaluateAll(links => links.map(a => a.getAttribute('href'))), entries.map(entry => entry.route));
    await screenshot(page, `homepage-${width}-initial`);
    for (const entry of entries) {
      await page.goto(base + '/', {waitUntil:'load'});
      await page.locator('.lesson-entry .actions a[href="' + entry.route + '"]').click();
      await page.waitForURL(base + entry.route);
      await page.locator(entry.target).waitFor();
      await inViewport(page, entry.target, 'homepage CTA reaches ' + entry.name, true);
      await fits(page, 'homepage destination ' + entry.name + ' at ' + width);
      if (entry.name === 'contact') await inViewport(page, '.contact-buttons a', 'homepage CTA reaches visible booking button');
      await screenshot(page, `homepage-${width}-to-${entry.name}`);
    }
    report.cases.push({page:'homepage', width, result:'PASS', destinations:entries.map(entry => entry.route),
      checks:['general mathematics hero and retained lesson entrances', 'no horizontal overflow', 'three actual CTA navigations', 'rendered destination targets'], fonts:'inherited Google Fonts intercepted; system fallback rendered'});
    console.log(`PASS homepage at ${width}px: mathematics home and three retained real showcase entry paths`);
  } catch (error) {
    await screenshot(page, `homepage-${width}-failure`, true);
    report.cases.push({page:'homepage', width, result:'FAIL', error:error.message});
    throw error;
  } finally { await context.close(); }
}

(async () => {
  if (artifacts) fs.mkdirSync(artifacts, {recursive:true});
  if (process.env.SHOWCASE_BASE_URL) base = process.env.SHOWCASE_BASE_URL.replace(/\/$/, '');
  else {
    server = http.createServer((req, res) => {
      try {
        const pathname = decodeURIComponent(new URL(req.url, 'http://local').pathname);
        if (pathname === '/favicon.ico') return res.writeHead(204).end();
        let file = path.resolve(root, '.' + pathname);
        if (file !== root && !file.startsWith(root + path.sep)) return res.writeHead(403).end();
        if (fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
        res.setHeader('Content-Type', mime[path.extname(file)] || 'application/octet-stream');
        fs.createReadStream(file).pipe(res);
      } catch { res.writeHead(404).end(); }
    });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    base = 'http://127.0.0.1:' + server.address().port;
  }
  let browser;
  try {
    browser = await chromium.launch({headless:true,
      ...(process.env.CHROMIUM_EXECUTABLE_PATH ? {executablePath:process.env.CHROMIUM_EXECUTABLE_PATH} : {})});
    report.browser = browser.version();
    report.source = process.env.SHOWCASE_BASE_URL ? 'published origin' : 'local worktree';
    report.suite = homepageOnly ? 'homepage entry only' : 'homepage and landing';
    for (const width of report.homepageWidths) await homepageEntry(browser, width);
    if (!homepageOnly) {
      for (const width of widths) await responsiveCase(browser, width);
      await januaryContact(browser);
      await mobileDemoQuestions(browser);
      await keyboardAndNoJs(browser);
    }
    assert.deepEqual(report.errors, []);
    assert.deepEqual(report.failedRequests, []);
    assert.deepEqual(report.unexpectedExternal, []);
    console.log(homepageOnly ? 'AVITO_SHOWCASE_HOME_BROWSER_OK: homepage hero and all three entry paths at 390/1280; no live messages or analytics.' : 'AVITO_SHOWCASE_BROWSER_OK: homepage entry at 390/1280; responsive landing at 320/390/768/1280, real demo tabs, booking, native anchors/details, keyboard and no-JS fallback; no live messages or analytics.');
  } finally {
    if (browser) await browser.close();
    if (server) await new Promise(resolve => server.close(resolve));
    if (artifacts) fs.writeFileSync(path.join(artifacts, homepageOnly ? 'homepage-results.json' : 'results.json'), JSON.stringify(report, null, 2) + '\n');
  }
})().catch(error => {console.error(error); process.exitCode = 1;});
