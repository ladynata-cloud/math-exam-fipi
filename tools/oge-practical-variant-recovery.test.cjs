'use strict';
// Solve both stages without granting native credit or changing a pupil’s draft.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {execFileSync} = require('node:child_process');
const path = require('node:path');
const { JSDOM, ResourceLoader, VirtualConsole } = require('jsdom');
const root = path.resolve(__dirname, '..');
const directory = path.join(root, 'trainers/oge-1-5-trainers');
const stories = ['roads-grid', 'roads-schema', 'apartments', 'land-plots', 'stoves', 'tariffs', 'paper-sheets'];
const settle = () => new Promise(resolve => setTimeout(resolve, 20));

const archive = path.join(root,'downloads/trainers/oge-1-5-trainers/oge-1-5-trainers-package.zip');
const member = name => execFileSync('unzip',['-p',archive,name]);
class Local extends ResourceLoader {
  constructor(packed){ super(); this.packed=packed; }
  fetch(url) {
    const parsed = new URL(url);
    if (parsed.origin !== 'https://mathexam.space') return null;
    if (this.packed) {
      const name = parsed.pathname.replace('/trainers/oge-1-5-trainers/','');
      return /^(?:_shared\/)?[\w.-]+\.(js|css)$/.test(name) ? Promise.resolve(member(name)) : null;
    }
    const filename = path.join(root, parsed.pathname);
    return fs.existsSync(filename) && fs.statSync(filename).isFile()
      ? Promise.resolve(fs.readFileSync(filename)) : null;
  }
}
async function open(story, shared = false, packed = false) {
  const errors = [];
  const console = new VirtualConsole();
  console.on('jsdomError', error => {
    if (!/scrollTo|navigation|HTMLCanvasElement.prototype.getContext/.test(error.message)) errors.push(error.message);
  });
  const file='practice-1-5-'+story+'.html';
  const source = packed ? member(file).toString('utf8') : fs.readFileSync(path.join(directory,file),'utf8');
  const dom = new JSDOM(source, {
    url: 'https://mathexam.space/trainers/oge-1-5-trainers/practice-1-5-' + story + '.html' + (shared ? '?board=1' : ''),
    runScripts: 'dangerously', resources: new Local(packed), pretendToBeVisual: true, virtualConsole: console,
    beforeParse(window) {
      window.scrollTo = () => {};
      window.confirm = () => true;
      window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
      window.localStorage.setItem('unrelated-pupil-draft', '{"value":"keep"}');
    }
  });
  await new Promise(resolve => dom.window.addEventListener('load', resolve, { once: true }));
  await settle();
  assert.deepEqual(errors, [], story + ': page loads');
  assert.equal(dom.window.document.documentElement.dataset.practicalVariant, 'ready');
  return { dom, window: dom.window, document: dom.window.document, errors };
}
function stored(window) {
  return ['localStorage', 'sessionStorage'].map(name => [
    name, Object.keys(window[name]).sort().map(key => [key, window[name].getItem(key)])
  ]);
}
function edit(context, field, value) {
  field.value = value;
  field.dispatchEvent(new context.window.Event(field.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
}
async function submit(context, card) {
  card.querySelector('form').dispatchEvent(new context.window.Event('submit', { bubbles: true, cancelable: true }));
  await Promise.resolve();
}
// The arithmetic below is independent of the renderer. Each stage also has a
// common wrong value and a fragment that must identify the source of the error.
const cases=[
 ['roadMap','roads-grid',1,'map','',2,732,3,'начало',327,'маршрут'],
 ['road','roads-grid',2,'route','',3+4,(3+4)*2,5,'прямой',7,'клеток'],
 ['direct','roads-schema',3,3,'',6**2+8**2,Math.hypot(6,8),14,'шоссе',100,'км²'],
 ['time','roads-schema',4,4,'',12/48*60,12/48*60+5/30*60,.25,'часах',10,'второй'],
 ['basket','roads-grid',5,'purchase','',3*50+2*80,3*40+2*100,130,'батон',310,'первого'],
 ['fuel','roads-schema',5,5,'',50-20,(50-20)*6/15,15,'грунтовая',3,'равенство'],
 ['apartment','apartments',1,'№1','',8,248,2,'ванна',428,'прихожая'],
 ['land','land',1,'match','',3,153,5,'внутри',135,'огород'],
 ['packs','land',3,'tiles','',3*12,Math.ceil(38/12),12,'одной',3,'36'],
 ['area','land',2,'geom','Площадь',.5**2,12*.5**2,.5,'длина',6,'площадь'],
 ['length','land',2,'geom','Расстояние',3,7*3,9,'площадь',7,'клеток'],
 ['perimeter','land',2,'geom','Периметр',2*(3+4),2*(3+4)*2,12,'внутри',14,'сторон'],
 ['percent','apartments',4,'№4.1','',8,(12-8)/8*100,12,'кухня',150,'прирост'],
 ['share','land',4,'percent','Сколько процентов',80,12/80*100,12,'сад',.15,'доля'],
 ['compare','apartments',5,'№5.1','',2,10000+600,1,'ширину',10000,'доставку'],
 ['paint','land',5,'econ','краска',21*.5,Math.ceil(21*.5/5)*900+200,10,'20 м²',2700,'доставку'],
 ['payback','land',5,'econ','отопление',20-8,2400/(20-8),8,'новая',300,'экономию'],
 ['chart','tariffs',1,'match','',11,1137,9,'сентября',3711,'календарю'],
 ['bill','tariffs',2,'bill','',215-200,400+(215-200)*3,215,'все минуты',45,'доплата'],
 ['count','tariffs',3,'count','',1,2,3,'не меньше',3,'200'],
 ['rise','tariffs',4,'percent','выросла',400-320,(400-320)/320*100,400,'новая',20,'новую'],
 ['inverseRise','tariffs',4,'percent','Сколько рублей в 2018',100+20,480/1.2,20,'прибавка',384,'скидке'],
 ['annual','tariffs',5,'switch','',300*12+100*2,300,3600,'доплат',3800,'годовые'],
 ['sheets','paper-sheets',1,'match','',2,231,1,'короткий',132,'меньшего'],
 ['cutting','paper-sheets',2,'count','',4-1,2**(4-1),4,'формата',6,'удвой'],
 ['paperArea','paper-sheets',3,'area','',100**2,100**2/2**3,100,'стороны',2500,'А2'],
 ['ratio','paper-sheets',4,'ratio','',297,Math.round(210/297*10)/10,210,'делимое',1.4,'большей'],
 ['diagonal','paper-sheets',4,'diag','',Math.hypot(12,16),Math.hypot(12,16)/16,28,'двум',.8,'диагональ'],
 ['mass','paper-sheets',5,'mass','',80*.25,80*.25*200/1000,80,'целый',4000,'граммах'],
 ['stove','stoves',1,'масса','',2,1,1,'дешевле',2,'легче'],
 ['capacity','stoves',1,'наибольший объём','',Math.floor(16.5),Math.ceil(10.5),17,'больше',10,'меньше'],
 ['volume','stoves',2,'объём','',3*2,3*2*2.5,15,'высота',6,'площадь'],
 ['floor','stoves',2,'площадь пола','',300/100,300/100*2.5,300,'сантиметрах',15,'объём'],
 ['walls','stoves',2,'без двери, площадь стен','',2*(4+3),2*(4+3)*2.5-2,12,'площадь пола',35,'вместе с дверью'],
 ['purchase','stoves',3,'доставка','',14000+3000,14000+3000-15500,14000,'установки',15500,'дровяной'],
 ['discount','stoves',4,'скидка на печь','',100-15,12000*.85,15,'сняли',1800,'скидки'],
 ['inverse','stoves',4,'цена в прошлом году','',100-20,640/.8,20,'часть',768,'повышения'],
 ['doubleDiscount','stoves',4,'скидка на товар и доставку','',10000*.9,10000*.9+1000*.7,1000,'скидки',10000,'без скидки'],
 ['radius','stoves',5,'центр в основании','',24/2,Math.hypot(24/2,5),24,'основание',17,'сумма'],
 ['arch','stoves',5,'через стрелку','',12/2,(6**2+2**2)/(2*2),12,'хорда',8,'хорды']
];

function solve(context, card, recipe) {
  const box = card.querySelector('.pv-recovery');
  const { window } = context;
  const initial = stored(window);
  const grade = card.dataset.result;
  const drafts = [...card.querySelectorAll('[data-pv-field]')].map(field => field.value);
  assert.equal(box.dataset.example, recipe[0]);
  box.open = true;
  const button = box.querySelector('.pv-micro button');
  const field = box.querySelector('input');
  const prompt = box.querySelector('label span');
  const status = box.querySelector('.pv-micro-status');
  let previous;
  for (let step = 0; step < 2; step++) {
    assert.match(prompt.textContent, new RegExp('Шаг ' + (step + 1) + ' из 2'));
    assert.equal(field.value, '');
    assert.equal(box.querySelectorAll('.pv-micro-results p').length, step);
    const svg = box.querySelector('.pv-example-drawing svg');
    if (['direct','diagonal','radius','arch'].includes(recipe[0])) {
      assert.ok(svg.getAttribute('aria-label').length > 24);
      assert.equal(svg.querySelector('.pv-right-angle').getAttribute('fill'),'none');
      assert.notEqual(svg.outerHTML, previous);
      previous = svg.outerHTML;
    }
    button.click();
    assert.match(status.textContent, /число/);
    assert.equal(field.getAttribute('aria-invalid'), 'true');
    const hint = box.querySelector('.pv-micro-hint');
    const worked = box.querySelector('.pv-micro-worked');
    assert.ok(!hint.hidden && worked.hidden);
    hint.click();
    assert.ok(status.textContent.trim().length > 12);
    assert.doesNotMatch(status.textContent,/результат шага/);
    edit(context, field, String(recipe[7 + step * 2]).replace('.', ','));
    button.click();
    assert.ok(status.textContent.includes(recipe[8 + step * 2]), recipe[0] + ' step ' + step + ' — ' + status.textContent);
    assert.equal(box.querySelectorAll('.pv-micro-results p').length, step);
    assert.equal(box.dataset.done, undefined);
    edit(context, field, '99999');
    button.click();
    assert.doesNotMatch(status.textContent, /результат шага/);
    assert.ok(hint.hidden && !worked.hidden);
    worked.click();
    assert.match(status.textContent, /результат шага/);
    edit(context, field, String(recipe[5 + step]).replace('.', ','));
    button.click();
  }
  assert.equal(box.dataset.done, 'true');
  assert.match(box.textContent, /после разбора/);
  assert.equal(box.querySelectorAll('.pv-micro-results p').length, 2);
  assert.equal(box.querySelector('input'), null);
  assert.deepEqual(stored(window), initial, 'a related example cannot earn native credit');
  assert.equal(card.dataset.result, grade);
  assert.deepEqual([...card.querySelectorAll('[data-pv-field]')].map(field => field.value), drafts);
}

test('40 related problems have two distinct typed stages and 80 specific error checks', () => {
  const dom = new JSDOM('<main></main>', {url:'https://mathexam.space', runScripts:'outside-only'});
  const { window } = dom;
  try {
    window.eval(fs.readFileSync(path.join(directory,'practical-variant.js'),'utf8'));
    assert.equal(new Set(cases.map(row => row[0])).size,40);
    for (const recipe of cases) {
      const [id,page,number,helpType,condition] = recipe;
      const card = window.PracticalVariant.question({ id,page,number,helpType,condition,
        fields:[{key:'answer',label:'Ответ',value:'73'}], status:{ok:false,locked:true} });
      window.document.querySelector('main').replaceChildren(card);
      solve({window},card,recipe);
    }
  } finally { window.close(); }
});

for (const story of stories) test(story + ' — all five real questions offer ungraded practice and a way back', async () => {
  const ctx = await open(story);
  const {document,window} = ctx;
  try {
    const cards = [...document.querySelectorAll('.pv-task-stream > .pv-question')];
    assert.equal(cards.length, 5);
    assert.equal(document.querySelector('.pv-intro').textContent,'Реши задания по условию. Подсказки открываются рядом с вопросом.');
    assert.ok(cards.every(card => card.querySelector('.pv-format').hidden && card.querySelector('.pv-see-data').hidden));
    cards[0].querySelector('.pv-check').focus();
    cards[1].querySelector('.pv-help-button').focus();
    assert.ok(cards.every(card => card.querySelector('.pv-format').hidden), 'button focus must not shift the pointer target');
    document.querySelector('.pv-start').click();
    assert.equal(document.activeElement, cards[0].querySelector('h2'));
    for (const card of cards) {
      const fields = [...card.querySelectorAll('[data-pv-field]')];
      assert.ok(fields.every(field => document.getElementById(field.getAttribute('aria-describedby')).classList.contains('pv-format')));
      fields[0].focus();
      assert.equal(card.querySelector('.pv-format').hidden,false);
      assert.equal(card.querySelector('.pv-see-data').hidden,false);
      card.querySelector('.pv-see-data').click();
      assert.equal(document.activeElement, document.querySelector('.pv-condition'));
      document.querySelector('.pv-reference-return').click();
      assert.equal(document.activeElement, card.querySelector('h2'));
      const single = ['land-plots','tariffs'].includes(story);
      if (single) {
        edit(ctx,fields[0],'12 руб');
        await submit(ctx,card);
        assert.equal(card.querySelector('.pv-check').disabled,false);
        assert.equal(card.__practicalQuestion.capture().checked,false);
        assert.equal(fields[0].getAttribute('aria-invalid'),'true');
      }
      for (const field of fields) edit(ctx,field,field.tagName === 'SELECT' ? field.options[1].value : '-999');
      await submit(ctx,card);
      assert.equal(card.dataset.result,'incorrect');
      if (story === 'apartments' && +card.dataset.question >= 3) {
        assert.equal(card.querySelector('.pv-original').open,false);
        assert.match(card.querySelector('.pv-feedback').textContent,/Сосчитай клетки|100%|85 см/);
        assert.doesNotMatch(card.querySelector('.pv-feedback').textContent,/→| = /);
      }
      const recipe = cases.find(row => row[0] === card.querySelector('.pv-recovery').dataset.example);
      solve(ctx,card,recipe);
      if (single) {
        assert.equal(card.querySelector('.pv-original').open,false);
        assert.equal(card.querySelector('.pv-check').disabled,true);
        assert.ok(card.querySelector('.pv-next').textContent);
      } else {
        card.querySelector('.pv-back-to-answer').click();
        assert.equal(document.activeElement,fields[0]);
      }
    }
    if (['land-plots','tariffs'].includes(story)) {
      cards[4].querySelector('.pv-next').click();
      assert.ok(document.activeElement.closest('.pv-controls'));
    }
    assert.deepEqual(ctx.errors, []);
  } finally { window.close(); }
});

function choose(ctx,question,value) {
  const current = () => ctx.document.querySelector('.pv-question[data-question="'+question+'"]');
  edit(ctx,current().querySelector('.pv-subtype select'),String(value));
  return current();
}

test('fresh rooms — centimetre arithmetic, measured drawing, help and grading agree, without silent rounding', async () => {
  const ctx = await open('stoves');
  const {document,window} = ctx;
  try {
    for (const kind of [0,2]) {
      let card = choose(ctx,2,kind), precise = 0;
      for (let seed = 1; seed <= 10; seed++) {
        window.PracticalBoard.seed = () => seed;
        card.querySelector('.pv-button').click();
        card = document.querySelector('.pv-question[data-question="2"]');
        const dimensions = [...card.querySelectorAll('.pv-givens .v')].flatMap(n =>
          n.textContent.match(/\d+(?:,\d+)?/g).map(value => Math.round(Number(value.replace(',','.'))*100)));
        const [a,b,h,w,d] = dimensions;
        const svg = card.querySelector('.pv-room-diagram');
        assert.deepEqual([+svg.dataset.roomA,+svg.dataset.roomB,+svg.dataset.roomH],[a/100,b/100,h/100]);
        const exact = kind === 0 ? a*b*h/1e6 : (2*(a+b)*h-w*d)/1e4;
        assert.ok(card.__practicalQuestion.options.helpNative().includes(String(exact).replace('.',',')));
        if (Math.abs(exact - Number(exact.toFixed(2))) > 1e-8) {
          precise++;
          edit(ctx,card.querySelector('[data-pv-field]'),exact.toFixed(2));
          await submit(ctx,card);
          assert.equal(card.dataset.result,'incorrect');
        }
        const trap = kind === 0 ? a*b/10000 : 2*(a+b)*h/10000;
        edit(ctx,card.querySelector('[data-pv-field]'),String(trap).replace('.',','));
        await submit(ctx,card);
        assert.match(card.querySelector('.pv-feedback').textContent, kind === 0 ? /площадь пола/ : /вместе с дверью/);
        edit(ctx,card.querySelector('[data-pv-field]'),String(exact).replace('.',','));
        await submit(ctx,card);
        assert.equal(card.dataset.result,'correct');
        assert.match(card.querySelector('.pv-attempt').textContent,/исправления/);
      }
      assert.ok(precise > 0, 'at least one generated answer requires more than two decimal places');
    }
    for (const kind of [0,1]) {
      const card = choose(ctx,5,kind);
      const svg = card.querySelector('.pv-arc-diagram');
      const marker = svg.querySelector('[data-pv-right]');
      assert.equal(marker.getAttribute('fill'),'none');
      assert.match(marker.getAttribute('d'),/^M[\d.]+ [\d.]+v-?11h-?11$/);
      edit(ctx,card.querySelector('[data-pv-field]'),String(+svg.dataset.width/2));
      await submit(ctx,card);
      assert.match(card.querySelector('.pv-feedback').textContent, kind ? /половина хорды/ : /половина основания/);
    }
    assert.deepEqual(ctx.errors, []);
  } finally { window.close(); }
});

test('plot products and costs — keep exact quantities, round only whole packages and avoid floating point tails', async () => {
  const ctx = await open('land-plots');
  const {document,window} = ctx;
  try {
    const seen = new Set();
    for (let i = 0; i < 20 && seen.size < 3; i++) {
      for (const index of [3,5]) {
        const card = document.querySelector('.pv-question[data-question="'+index+'"]');
        edit(ctx,card.querySelector('[data-pv-field]'),'999');
        await submit(ctx,card);
        const solution = card.querySelector('.pv-original').textContent;
        assert.doesNotMatch(solution,/\d[.,]\d{6,}/);
        if (index === 3 && solution.includes('27 : 8')) {
          assert.match(solution,/27 : 8 = 3,375/);
          seen.add('tiles');
        } else if (index === 5 && card.querySelector('.pv-recovery').dataset.example === 'payback') {
          assert.match(solution,/4,84 ₽.*23,32 ₽.*18,48.*450 ч/);
          seen.add('heating');
        } else if (index === 5) {
          assert.match(solution,/139,2 : 5 = 27,84 → 28.*92,8 : 4 = 23,2 → 24.*55800/);
          seen.add('paint');
        }
      }
      document.querySelector('.pv-controls button').click();
    }
    assert.equal(seen.size,3);
    assert.deepEqual(ctx.errors,[]);
  } finally { window.close(); }
});

test('independent completion differs from hints, completion wraps to earlier open cards, shared mode has no private exercise', async () => {
  for (const shared of [false,true]) {
    const ctx = await open('stoves',shared);
    const {document,window} = ctx;
    try {
      const card = document.querySelector('.pv-question[data-question="2"]');
      const end = document.querySelector('.pv-question[data-question="5"]');
      card.querySelector('.pv-help-button').click();
      edit(ctx,card.querySelector('[data-pv-field]'),'15,84');
      await submit(ctx,card);
      assert.equal(card.dataset.result,'correct');
      if (shared) {
        assert.equal(document.querySelector('.pv-start,.pv-recovery,.pv-follow,.pv-format,.pv-attempt'),null);
        continue;
      }
      assert.match(card.querySelector('.pv-attempt').textContent,/с помощью/);
      edit(ctx,end.querySelector('[data-pv-field]'),'68');
      await submit(ctx,end);
      assert.match(end.querySelector('.pv-attempt').textContent,/без подсказки/);
      end.querySelector('.pv-next').click();
      assert.equal(document.activeElement,document.querySelector('.pv-question[data-question="1"] h2'));
      assert.match(document.querySelector('.pv-start').textContent,/осталось 3 из 5/);
    } finally { window.close(); }
  }
});

test('legacy autofocus only resets a fresh, untouched landing, including the offline package', () => {
  for (const [navigation,hash,active,draft,expected] of [
    ['navigate','',false,'',1], ['reload','',false,'',0], ['back_forward','',false,'',0],
    ['navigate','#question',false,'',0], ['navigate','',true,'',0], ['navigate','',false,'42',0]
  ]) {
    const dom = new JSDOM('<section><input></section>', {url:'file:///practice.html'+hash, runScripts:'outside-only'});
    const {window} = dom;
    try {
      const field = window.document.querySelector('input');
      field.value = draft;
      field.focus();
      window.performance.getEntriesByType = () => [{type:navigation}];
      Object.defineProperty(window.navigator,'userActivation',{value:{hasBeenActive:active}});
      window.scrollY = 990;
      let calls = 0;
      window.scrollTo = options => { assert.equal(options.top,0); calls++; };
      window.eval(fs.readFileSync(path.join(directory,'practical-variant.js'),'utf8'));
      window.PracticalVariant.mount({title:'Участок',condition:'Условие',questions:[],nativeRoots:[field.parentNode]});
      assert.equal(calls,expected);
      const course = window.document.querySelector('.pv-nav a:last-child');
      assert.equal(course.href,'https://mathexam.space/trainers/oge-course/');
      assert.match(course.textContent,/25 заданий.*онлайн/);
      assert.equal(window.document.querySelector('.pv-nav a').href,'file:///index.html');
    } finally { window.close(); }
  }
});

test('downloaded apartments — check both package sizes before disclosing the minimum', async () => {
  const ctx = await open('apartments',false,true);
  const {document,window} = ctx;
  try {
    const current = () => document.querySelector('.pv-question[data-question="2"]');
    for (const key of ['2.1','2.2']) {
      edit(ctx,current().querySelector('.pv-subtype-controls select'),key);
      const card = current();
      const needed = key === '2.1' ? window.eval("roleCells('gost')") : window.eval("roleCells('logK')+roleCells('logB')");
      const expected = Math.ceil(needed / (key === '2.1' ? 14 : 12));
      for (const [value,clue] of [[77777,/упаковкой меньше/],[expected-1,/ещё одной упаковки/],[expected,/мало.*хватает/]]) {
        edit(ctx,card.querySelector('[data-pv-field]'),String(value));
        await submit(ctx,card);
        assert.equal(card.dataset.result,value===expected?'correct':'incorrect');
        const message = card.querySelector('.pv-feedback').textContent;
        assert.match(message,clue);
        assert.doesNotMatch(message,/⌈|Нужна ещё упаковка —/);
      }
    }
    assert.deepEqual(ctx.errors,[]);
  } finally { window.close(); }
});

test('returning to the same subtype preserves the previous hint even with no draft', async () => {
  const ctx = await open('stoves');
  try {
    const first = ctx.document.querySelector('.pv-question[data-question="5"]');
    first.querySelector('.pv-help-button').click();
    first.querySelector('.pv-native-help summary').click();
    await settle();
    assert.match(first.querySelector('.pv-native-help').textContent,/68/);
    choose(ctx,5,1);
    const returned = choose(ctx,5,0);
    edit(ctx,returned.querySelector('[data-pv-field]'),'68');
    await submit(ctx,returned);
    assert.equal(returned.dataset.result,'correct');
    assert.match(returned.querySelector('.pv-attempt').textContent,/с помощью/);
  } finally { ctx.window.close(); }
});
