'use strict';
// Run with the locked Playwright from video-worker. Set BOOKS_ORIGIN to
// verify deployed pages in a disposable browser profile instead of local files.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const engines = require('playwright');
const engine=process.env.BOOKS_ENGINE || 'chromium';
assert(['chromium','webkit','firefox'].includes(engine));
const {data,editions,starters} = require('./soviet-math-books.cjs');
const {rational,same} = require('../soviet-math/courses/practice.js');
const sources = require('../soviet-math/sources.js');
const root = path.resolve(__dirname,'..');
const origin = process.env.BOOKS_ORIGIN || 'https://math.test';
const base = origin+'/soviet-math/courses/';
const key = 'mathExam.sovietBooks.v1.';
const errors=[];
for(const bad of ['',' ','12 34','4  201','2 01 000','1/0','4/00','1/','7e1','2 + 3','1,2.3','1 3/2','1.','9'.repeat(49)]) assert.equal(rational(bad),null);
for(const [a,b] of [['32 009','32009'],['604\u202f031','604031'],['9\u00a0000','9000'],['−1 2/4','-1.5'],['+3/4','0,75'],['.5','1 / 2'],['0','-0']])assert(same(rational(a),rational(b)));
assert(!same(rational('1/3'),rational('0.3333333333333333')));
const ids = Object.keys(editions);
const originalIds=['arithmetic','algebra','geometry','skanavi'];
const secondGroup=['popova','makarychev','pogorelov'];
const newest=['pchelko','nikitin','kolmogorov'];
const additional=[...secondGroup,...newest,'larichev'];
assert.deepEqual(ids,[...originalIds,...additional,'larichev-ii','pogorelov-space','berezanskaya']);
const blocks=id=>additional.includes(id) || ['pogorelov-space','berezanskaya'].includes(id)?3:6;
const questions = new Set(), chapters = new Set(), numbers=new Set();
for (const id of ids) {
  const list=data[id];
  assert.equal(list.length,blocks(id)*6);
  assert.equal(new Set(list.map(l=>l.id)).size,blocks(id)*6);
  assert.equal(data.checks[id].length,blocks(id));
  assert.equal(data.arguments[id].length,blocks(id));
  for (const [i,group] of data.checks[id].entries()){
    assert.equal(group.length,3);
    assert(group.every(t=>list.slice(i*6,i*6+6).some(l=>l.id===t.retry)));
    assert(data.arguments[id][i].length===2 && data.arguments[id][i].every(s=>s.length>20));
  }
  for (const l of list) {
    assert.match(l.source,/с\. \d/);
    if(id==='arithmetic' && (list.indexOf(l)<18 || l.drill))assert(sources.forTopic(l.drill));
    assert(l.bookTask.length>60 && l.bookSteps.length===3,l.id);
    for(const step of l.bookSteps)assert(step.length>15 && !/undefined|NaN|\[object/.test(step),step);
    if(['arithmetic','algebra','makarychev','pogorelov','pchelko','kolmogorov','larichev','larichev-ii','pogorelov-space','berezanskaya'].includes(id))assert.match(l.source,/№ \d/);
    if(['geometry','pogorelov','nikitin','kolmogorov','pogorelov-space','berezanskaya'].includes(id))assert.match(l.diagram,/role="img".*aria-label="/);
    if(id==='skanavi'){
      assert(l.bookTask.length>60);
      const [,chapter,num] = l.source.match(/^Глава (\d+).*№ (\d+\.\d+)/);
      assert.equal(chapter,num.split('.')[0]);
      chapters.add(chapter);numbers.add(num);
    }
  }
  for(const t of [...list.flatMap(l=>l.tasks),...data.checks[id].flat()]){
    assert(!questions.has(t.q),t.q);
    questions.add(t.q);
    const a=rational(t.a), w=rational(t.wrong);
    assert(a && w && !same(a,w),t.q);
    for(const text of [t.solution,t.feedback,t.hint])assert(text.length>=12 && !/undefined|NaN|\[object/.test(text),text);
  }
}
assert.deepEqual(data.berezanskaya.flatMap(l=>l.tasks.filter(t=>t.reduced).map(t=>[l.id,t.a])),
  [['equal-shares','3/7'],['equal-shares','2/5'],['mixed-forms','3/8']]);
assert.equal(chapters.size,16);assert.equal(numbers.size,36);assert.equal(questions.size,1197);
function serve(r){
  const u=new URL(r.request().url());
  const file=path.resolve(root,'.'+u.pathname+(u.pathname.endsWith('/')?'index.html':''));
  return u.origin===origin && file.startsWith(root+path.sep) && fs.existsSync(file)?r.fulfill({path:file}):r.abort();
}
// Exercise the release boundary. Previous answers are keyed by course,
// lesson and zero-based question, even for the twelve original checks.
const original=originalIds.map(id=>[id,
  ...data[id].slice(0,18).map(l=>[l.id,...l.tasks.map(t=>[t.q,t.a])]),
  ...data.checks[id].slice(0,3).map((list,i)=>['check-'+(i+1),...list.map(t=>[t.q,t.a])])
]);
assert.equal(require('node:crypto').createHash('sha256').update(JSON.stringify(original)).digest('hex'),
  '9b406101757acaa94bc46d5e7658d0bdc75d6850fce5d7ec6ccbe30109f79ef7','v1 exercises changed');
// Preserve the v2 keys for the 504 exercises and 24 diagnostic answers.
const baseline=originalIds.map(id=>[id,
  ...data[id].map(l=>[l.id,...l.tasks.map(t=>t.a)]),
  ...data.checks[id].map((c,i)=>['check-'+(i+1),...c.map(t=>t.a)]),
  starters[id].map(t=>[t.lesson,t.a])
]);
assert.equal(require('node:crypto').createHash('sha256').update(JSON.stringify(baseline)).digest('hex'),
  'f8f7c28ffbe18e44d37b9215107446245dd6df33c23fd1ec3ec50caf49d8f85b','v2 answer key changed');
// Preserve all seven earlier courses, including the three short ones.
const previous=[...originalIds,...secondGroup].map(id=>[id,
  ...data[id].map(l=>[l.id,...l.tasks.map(t=>[t.q,t.a])]),
  ...data.checks[id].map((c,i)=>['check-'+(i+1),...c.map(t=>[t.q,t.a])]),
  starters[id].map(t=>[t.lesson,t.q,t.a])
]);
assert.equal(require('node:crypto').createHash('sha256').update(JSON.stringify(previous)).digest('hex'),
  '0588cec688d9c5621dd93931192c222d222d433ba3833d511d30d2467045744e','v3 exercises changed');
// Freeze all existing books, including the text and feedback of the latest three.
const tenBooks=[...originalIds,...secondGroup,...newest].sort().map(k=>[
  k,data[k].map(l=>[l.id,l.tasks]),data.checks[k],starters[k]
]);
assert.equal(require('node:crypto').createHash('sha256').update(JSON.stringify(tenBooks)).digest('hex'),
  'f0d02705f43c17af434e8457d374aa8c382d4befd0c2de86f54ff3fc0d7a2e6a','v4 exercises changed');
const elevenBooks=[...originalIds,...additional].sort().map(k=>[
  k,data[k].map(l=>[l.id,l.tasks]),data.checks[k],starters[k]
]);
assert.equal(require('node:crypto').createHash('sha256').update(JSON.stringify(elevenBooks)).digest('hex'),
  '5d0da2af94c1582f20d8931a01daabf676dfaac9f5ba955cf3812f34501b8b02','v5 exercises changed');
const twelveBooks=[...originalIds,...additional,'larichev-ii'].sort().map(k=>[
  k,data[k].map(l=>[l.id,l.tasks]),data.checks[k],starters[k]
]);
assert.equal(require('node:crypto').createHash('sha256').update(JSON.stringify(twelveBooks)).digest('hex'),
  '963a951ccd1ebf2b48add2ef1efdef449fbce371a052d170af59dbadd2a9eb53','v6 exercises changed');
const previousCourses=ids.filter(k=>k!=='berezanskaya').sort().map(k=>[
  k,data[k].map(l=>[l.id,l.tasks]),data.checks[k],starters[k]
]);
assert.equal(require('node:crypto').createHash('sha256').update(JSON.stringify(previousCourses)).digest('hex'),
  'aa96476d37acc6b78c4158edb734f9429c31419d3fb5482fa757de8fddab0a7b','v7 exercises changed');
const starterQs=new Set(questions);
for (const id of ids) {
  assert.equal(starters[id].length,blocks(id));
  for(const [n,t] of starters[id].entries()){
    assert(!starterQs.has(t.q));starterQs.add(t.q);
    assert(data[id].slice(n*6,n*6+6).some(l=>l.id===t.lesson));
    assert(rational(t.a)&&rational(t.wrong)&&!same(rational(t.a),rational(t.wrong)),t.q);
    for(const text of [t.hint,t.solution,t.feedback])assert(text.length>=12&&!/undefined|NaN/.test(text));
  }
}
assert.equal(starterQs.size,1254);
// A 49th non-zero digit must not be silently discarded by maxlength before validation.
async function checkLarichevEntry(browser){
  const p=await open(browser,360);
  await visit(p,base+'larichev/');
  await p.locator('.placement > summary').click();
  for(const [selector,prefix] of [['.try','11'],['#letters .task','16']]){
    if(selector.startsWith('#'))await p.locator('#start').click();
    const task=p.locator(selector).first(),field=task.locator('input');
    await field.waitFor();
    await field.focus();
    const longer=prefix+','+'0'.repeat(45)+'1';
    await p.keyboard.insertText(longer);
    await field.press('Enter');
    assert.equal(await field.inputValue(),longer);
    assert.match(await task.locator('.feedback').innerText(),/больше 48 знаков/);
    assert.equal(await field.evaluate(e=>e.readOnly),false);
    await field.fill(prefix);
    await field.press('Enter');
    assert.equal(await task.locator('.feedback').innerText(),'Верно с первой попытки!');
  }
  await p.close();
}
async function checkPlacement(browser){
  const p=await open(browser,320);
  for(const id of ids){
    await visit(p,base+id+'/');
    await p.locator('.placement>summary').press('Enter');
    const count=await p.evaluate(async()=>{
      const must=(ok,m)=>{if(!ok)throw Error(m);};
      const one=q=>document.querySelector(q);
      const all=q=>Array.from(document.querySelectorAll(q));
      const width=()=>must(document.body.scrollWidth<=innerWidth+1,'placement width');
      const before=JSON.stringify(localStorage);
      for(const mode of ['help','omit','first']){
        const boxes=all('.try');
        for(const [i,box] of boxes.entries()){
          const el=q=>box.querySelector(q),f=el('input');
          const submit=v=>{f.value=v;el('form').requestSubmit();};
          must(!box.hidden && !el('form').hidden && el('.explain').hidden && !f.value,'unexpected placement start');
          if(mode==='help'){
            submit('2/0');
            must(/знаменател/.test(el('.feedback').innerText),'bad denominator');
            submit(box.dataset.wrong);
            must(el('.feedback').innerText===el('.specific').textContent,'specific start feedback');
            el('.tip summary').click();
            must(el('.tip p').offsetHeight>0,'missing hint');
            width();
          }
          if(mode==='omit')el('.omit').click();
          else submit(box.dataset.answer.replace('.',','));
          must(!el('.explain').hidden&&el('form').hidden,'missing placement explanation');
          must(el('.explain p').offsetHeight>0,'hidden placement solution');
          width();
          el('.next').click();
        }
        const good=mode==='first';
        must(!one('.advice').hidden && all('.advice li').length===(good?0:boxes.length),'invalid advice');
        must(one('.last-check').hidden!==good,'final review');
        if(!good)must(all('.advice li a').every((a,i)=>a.hash===boxes[i].querySelector('a').hash),'advice link');
        must(JSON.stringify(localStorage)===before,'placement touched results');
        width();
        one('.advice .restart').click();
      }
      return all('.try').length;
    });
    assert.equal(count,blocks(id));
    assert.equal(await p.locator('.last-check').getAttribute('href'),'#check-'+blocks(id));
    assert.equal(await p.locator('.solved').count(),0);
    await p.locator('.try:visible .omit').press('Enter');
    assert(await p.locator('.try:visible .feedback').evaluate(el=>el===document.activeElement));
    await p.locator('.explain:visible a').click();
    await p.locator('#'+starters[id][0].lesson).waitFor();
  }
  await p.close();
}
const {labs,draw}=require('../soviet-math/courses/explore.js');
assert.equal(Object.keys(labs).length,38);
for(const id of ids) {
  const visuals=data[id].map((l,i)=>labs[id+'/'+l.id]?i:-1).filter(n=>n>=0);
  assert.equal(visuals.length,blocks(id)===6?4:2);
  assert.equal(visuals.filter(i=>i<18).length,2);
}
let positions=0;
for(const model of Object.values(labs)){
  for(const s of [model.prompt,model.why])assert(s.length>50);
  assert(Number.isInteger(model.at) && model.min<=model.at && model.at<=model.max);
  const values=new Set();
  for(let n=model.min;n<=model.max;n++){
    const {value,note,image}=draw(model,n);
    assert(!values.has(value) && value.toString().length);
    values.add(value);
    assert(note.length>18 && image.includes('aria-label="'));
    assert(!/undefined|NaN|Infinity|<script|foreignObject|onload=|onclick=/.test(image+value+note));
    positions++;
  }
}
assert.equal(positions,317);
async function checkBookSelection(p){
  const atGrade={
    3:['popova'],4:['pchelko','popova'],5:['berezanskaya','arithmetic'],
    6:['larichev','berezanskaya','nikitin','makarychev','pogorelov','arithmetic'],
    7:['larichev','nikitin','pogorelov','algebra','geometry'],8:['larichev-ii','nikitin','pogorelov','algebra','geometry'],
    9:['larichev-ii','kolmogorov','pogorelov-space','algebra','geometry'],10:['larichev-ii','kolmogorov','pogorelov-space','algebra','geometry','skanavi'],
    11:['geometry','skanavi']
  };
  const visible=()=>p.locator('.volume:visible').evaluateAll(cards=>cards.map(c=>c.dataset.book));
  for(const [grade,books] of Object.entries(atGrade)){
    await p.selectOption('#pick-grade',grade);
    assert.deepEqual(await visible(),books);
  }
  await p.locator('[data-show="geometry"]').press('Enter');
  assert.deepEqual(await visible(),['geometry']);
  await p.selectOption('#pick-grade','6');
  assert.deepEqual(await visible(),['nikitin','pogorelov']);
  await p.selectOption('#pick-grade','4');
  assert.deepEqual(await visible(),[]);
  assert.match(await p.locator('#shelf-count').innerText(),/пока нет/);
  await p.locator('#reset-shelf').press('Enter');
  assert.equal((await visible()).length,14);
  assert.equal(await p.evaluate(()=>document.activeElement.dataset.show),'');
  const trails=await p.locator('#paths .trail').evaluateAll(groups=>groups.map(g=>
    Array.from(g.querySelectorAll('a'),a=>a.getAttribute('href'))));
  assert.equal(trails.length,9);
  for(const links of trails){
    assert.equal(new Set(links).size,4);
    assert.match(links.at(-1),/^skanavi\/#/);
    for(const href of links){
      const [id,hash]=href.split('/#');
      assert(data[id].some(l=>l.id===hash),href);
    }
  }
  const names={berezanskaya:'Березанская','pogorelov-space':'Погорелов','larichev-ii':'Ларичев',larichev:'Ларичев',pchelko:'Пчелко Поляк',nikitin:'Никитин',kolmogorov:'Колмогоров Вейц'};
  for(const id of [...newest,'larichev','larichev-ii','pogorelov-space','berezanskaya']){
    for(const l of data[id]){
      const label=l.source.match(/№ \d+(?: \([а-я]\))?|черт\. \d+/)?.[0] || l.source.match(/§ \d+/)[0];
      const page=l.source.slice(l.source.indexOf(label)).match(/(?:^|\s)(с\. \d+)/)[1];
      const q=names[id]+' '+editions[id].year+' '+label+' '+page;
      await p.fill('#find-all',q);
      const hits=p.locator('.hit:visible');
      assert.equal(await hits.count(),1,q);
      assert.equal(await hits.getAttribute('href'),id+'/#'+l.id,q);
    }
  }
  for(const [q,expected] of [
    ['Пчёлко и Поляк № 2','pchelko/#six-places'],
    ['Пчёлко и Поляк, 1964, № 2, с. 3','pchelko/#six-places'],
    ['А. С. Пчёлко и Г. Б. Поляк, с. 3','pchelko/#six-places'],
    ['Колмогоров и др. · 1987 · № 1 (а)','kolmogorov/#radians'],
    ['Под ред. А. Н. Колмогорова, № 1 (а)','kolmogorov/#radians'],
    ['Пчёлко совместная работа','pchelko/#joint'],['Никитин рейсмус','nikitin/#gauge'],
    ['Никитин п. 2 § 111','nikitin/#hexagon'],['Никитин § 89 с. 166','nikitin/#shadow'],
    ['Никитин черт. 198 с. 79','nikitin/#gauge'],['Никитин § 59 черт. 272 с. 118','nikitin/#hinge'],
    ['Березанская Глава II № 40','berezanskaya/#total-change'],
    ['Е. С. Березанская Глава VII № 40 (3), с. 134','berezanskaya/#percent-whole'],
    ['Березанская № 4 с. 147','berezanskaya/#letter-rule'],
    ['Погорелов § 19 № 28 с. 250','pogorelov-space/#sphere'],
    ['Погорелов § 15 № 4 (1), с. 186','pogorelov-space/#parallel'],
    ['Погорелов § 16 № 54 (2), с. 201','pogorelov-space/#skew'],
    ['Ларичев часть I § 28 с. 91','larichev/#factors'],
    ['Ларичев ч. II § 28 с. 101','larichev-ii/#curve'],
    ['Ларичев часть 2 № 703 с. 106','larichev-ii/#pair'],
    ['П. А. Ларичев 1953 Глава XV № 1524','larichev-ii/#final'],
    ['Ларичев § 28 с. 91','larichev/#factors'],['Ларичев § 29 с. 93','larichev/#factors'],
    ['Ларичев § 29 № 551 с. 93','larichev/#factors'],
    ['Ивашев-Мусатов ОДЗ','kolmogorov/#log']
  ]){
    await p.fill('#find-all',q);
    assert.equal(await p.locator('.hit:visible').getAttribute('href'),expected,q);
  }
  for(const q of ['Березанская Глава II № 40 с. 134','Березанская № 8 (а) с. 4','Березанская № 4 с. 148',
                   'Погорелов § 16 № 54 (1), с. 201','Погорелов § 19 № 28 с. 249','Пчёлко и Поляк № 2 с. 42','Пчёлко № 277 с. 46','Ивашев-Мусатов № 45 (б)','Никитин § 23 черт. 150 с. 54',
                   'Никитин § 44 черт. 272','Никитин черт. 198 с. 78','Никитин черт. 373 с. 166','Колмогоров 1964',
                   'Ларичев часть II § 28 с. 91','Ларичев часть 1 № 703 с. 106','Ларичев 1958 Глава XV № 1524',
                   'Ларичев § 28 с. 93','Ларичев § 29 с. 91','Ларичев § 28 № 551 с. 93','Ларичев § 29 № 551 с. 91']){
    await p.fill('#find-all',q);
    assert.equal(await p.locator('.hit:visible').count(),0,q);
  }
  await p.fill('#find-all','');
  console.log('BOOK_SELECTION_OK: grades 3–11, nine routes, 144 book references');
}
async function checkModels(browser){
  const p=await open(browser,320);
  await visit(p,base);
  assert.equal(await p.locator('#examples a').count(),38);
  for(const id of ids){
    await visit(p,base+id+'/');
    await p.selectOption('#filter-kind','models');
    assert.equal(await p.locator('.toc-link:visible').count(),blocks(id)===6?4:2);
    const visible=await p.locator('.toc-link:visible').evaluateAll(links=>links.map(l=>l.hash));
    for(const hash of visible){
      await p.locator('.toc-link[href="'+hash+'"]').click();
      const panel=p.locator(hash+' .explore');
      await panel.waitFor();
      const model=labs[id+'/'+hash.slice(1)],slider=panel.locator('input');
      if(!(await panel.evaluate(x=>x.open)))await panel.locator('summary').first().press('Enter');
      await slider.press('End');
      assert.equal(await slider.inputValue(),String(model.max));
      await panel.locator('.one-less').press('Enter');
      assert.equal(await slider.inputValue(),String(model.max-1));
      await slider.press('Home');
      await panel.locator('.one-more').press('Enter');
      assert.equal(await slider.inputValue(),String(model.min+1));
      await panel.locator('.model-reason summary').press('Enter');
      const before=await p.evaluate(()=>localStorage.length);
      const notes=await panel.evaluate(box=>{
        const control=box.querySelector('input'), results=[];
        for(let n=+control.min;n<=+control.max;n++){
          control.value=n;control.dispatchEvent(new Event('input'));
          const art=box.querySelector('svg');
          if(!art || art.getBoundingClientRect().width<200 || document.documentElement.scrollWidth>innerWidth+1)
            throw Error(box.dataset.model+' layout '+n);
          for(const t of art.querySelectorAll('text')){
            const r=t.getBBox();
            if(r.x < -1 || r.x+r.width>361 || r.y < -1 || r.y+r.height>201)
              throw Error(box.dataset.model+' clipped label '+n+' '+t.textContent);
          }
          results.push([control.getAttribute('aria-valuetext'),box.querySelector('.model-note').textContent]);
        }
        return results;
      });
      assert.equal(await p.evaluate(()=>localStorage.length),before);
      for(const [i,info] of notes.entries()){
        const {value,note}=draw(model,model.min+i);
        assert.deepEqual(info,[String(value),note]);
      }
      await panel.locator('.model-reset').press('Enter');
      assert.equal(await slider.inputValue(),String(model.at));
      await p.locator(hash+' .crumbs a').click();
      await p.locator('#program').waitFor();
    }
  }
  await p.close();
}
async function checkVolumeSearch(p,field,results){
  // In mixed references the exercise can belong to either volume,
  // independently of where the last paragraph of theory comes from.
  for(const [query,expected] of [
    ['Часть I № 23',[]],['Часть II № 23',['roots']],
    ['Часть I, № 23, с. 21',[]],['ч.II,№23,с.21',['roots']],
    ['Часть II № 23 на странице 21',['roots']],['Часть II № 23, с. 18',[]],
    ['Часть I, № 227',['quadratic']],['Часть II № 227',[]],
    ['Часть II, № 227, с. 141',[]],['Часть I, № 227, с. 141',['quadratic']],
    ['Часть I № 99',['polynomial-division']],['Часть II № 99',[]],
    ['Часть I № 99, с. 70',['polynomial-division']],['Часть II № 99, с. 70',[]],
    ['Часть I с. 169',[]],['Часть II с. 169',['polynomial-division']],
    ['Часть I п. 141',[]],['п. 141 часть II',['polynomial-division']],
    ['№ 103',['factors','synthesis']],['ч. I, № 103',['factors']],
    ['Часть II номер 103',['synthesis']],['№ 161',['model','fractional-powers']],
    ['часть I № 161',['model']],['часть II № 161',['fractional-powers']]
  ]){
    await p.fill(field,query);
    const hashes=await p.locator(results).evaluateAll(links=>links.map(l=>l.hash.slice(1)));
    assert.deepEqual(hashes,expected,query);
  }
}
async function checkSearch(browser){
  const p=await open(browser,375);
  await visit(p,base+'algebra/');
  await checkVolumeSearch(p,'#search','.toc-link:visible');
  await visit(p,base);
  const hits=p.locator('.hit:visible');
  await p.selectOption('#pick-book','algebra');
  await checkVolumeSearch(p,'#find-all','.hit:visible');
  await p.fill('#find-all','');
  console.log('KISELEV_VOLUME_SEARCH_OK');
  await p.selectOption('#pick-book','geometry');
  assert.equal(await hits.count(),6);
  await p.locator('#all-hits').press('Enter');
  assert.equal(await hits.count(),36);
  assert.equal(await p.evaluate(()=>document.activeElement.dataset.volume),'geometry');
  await p.selectOption('#pick-book','skanavi');
  for(const [query,n] of [['глава 1',1],['группа А',14],['группа Б',9],['группа В',9],['группа Б 4.036',1]]){
    await p.fill('#find-all',query);
    if(n>6)await p.locator('#all-hits').click();
    assert.equal(await hits.count(),n,query);
  }
  await p.selectOption('#pick-book','');
  for (const [q,sought] of [
    ['1937','popova/#place-value'],['Попова','popova/#place-value'],
    ['Макарычев № 198, с. 38','makarychev/#proportion'],
    ['Погорелов № 16, с. 17','pogorelov/#order'],['1982 № 16 с. 26','pogorelov/#rays']
  ]) {
    await p.fill('#find-all',q);
    assert.equal(await hits.first().getAttribute('href'),sought,q);
    if(q.includes('№'))assert.equal(await hits.count(),1,q);
  }
  for (const [q,yes,no] of [
    ['Попова, 1937, с. 3','popova/#mental','popova/#thousands'],
    ['Макарычев § 4','makarychev/#proportion','makarychev/#hyperbola'],
    ['Макарычев п. 9','makarychev/#proportion','makarychev/#hyperbola'],
    ['Макарычев №198(а)','makarychev/#proportion',null],
    ['Макарычев №198(б)',null,'makarychev/#proportion'],
    ['Погорелов § 1 № 16','pogorelov/#order','pogorelov/#rays'],
    ['Погорелов с. 10',null,'pogorelov/#order'],
    ['Погорелов рис. 10','pogorelov/#order','pogorelov/#thales']
  ]){
    await p.fill('#find-all',q);
    if(await p.locator('#all-hits').isVisible())await p.locator('#all-hits').click();
    const found=await hits.evaluateAll(all=>all.map(a=>a.getAttribute('href')));
    if(yes)assert(found.includes(yes),q);
    if(no)assert(!found.includes(no),q);
  }
  await p.fill('#find-all','несуществующая тема');
  assert.match(await p.innerText('#find-count'),/Совпадений нет/);
  for(const [id,q,key] of [
    ['arithmetic','№ 73','sum-difference'],['arithmetic','§ 41','missing-digit'],
    ['arithmetic','№ 1318, с. 363',data.arithmetic[35].id],
    ['algebra','п. 62','polynomial-division'],['algebra','с. 83','rational-division'],
    ['geometry','пункт 102','midline'],['geometry','стр 13','angles'],
    ['skanavi','№ 4.036','gp-middle'],['skanavi','6.005','equations'],
    ['skanavi','группа в корня','nested-roots']
  ]){
    await p.selectOption('#pick-book',id);
    await p.fill('#find-all',q);
    const href=id+'/#'+key;
    assert(await p.locator('.hit:visible[href="'+href+'"]').count(),q+' → '+href);
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  }
  await p.locator('.hit[href="skanavi/#nested-roots"]').press('Enter');
  await p.locator('#nested-roots .proof summary').press('Enter');
  await p.locator('#nested-roots .proof li').first().waitFor();
  await p.goBack();
  await p.locator('#paths .trail summary').first().press('Enter');
  await p.locator('#paths .trail a[href="arithmetic/#percent"]').press('Enter');
  await p.locator('#percent .trail summary').press('Enter');
  assert.equal(await p.locator('#percent [aria-current=step]').count(),1);
  await p.locator('#percent .trail a[href="../algebra/#model"]').click();
  await p.locator('#model').waitFor();
  await p.close();
}
async function checkRevision(browser){
  const p=await open(browser,360);
  await visit(p,base);
  await p.evaluate(k=>{
    localStorage.setItem(k+'arithmetic.digits-0',JSON.stringify({draft:'720',done:true,error:true}));
    localStorage.setItem(k+'arithmetic.digits-1',JSON.stringify({draft:'1/7'}));
  },key);
  await visit(p,base+'arithmetic/');
  const link=p.locator('.toc-link[href="#digits"]');
  const task=p.locator('#digits .task').first();
  const input=task.locator('input');
  const progress=p.locator('#progress');
  const choices=p.locator('.toc-link:visible');
  await p.selectOption('#filter-kind','advanced');
  assert.equal(await choices.count(),21);
  await p.selectOption('#filter-kind','checks');
  assert.equal(await choices.count(),6);
  for(const filter of ['started','repeat']){
    await p.selectOption('#filter-kind',filter);
    assert.equal(await choices.count(),1);assert(await link.isVisible());
  }
  await p.locator('#again').press('Enter');
  await p.locator('#digits .revising').waitFor();
  assert.equal(await input.inputValue(),'');
  await input.fill('125');await input.press('Enter');
  await task.locator('.redo').click();
  assert.equal(await input.inputValue(),'720');
  assert.equal(await p.locator('#a-digits-1').inputValue(),'1/7');
  await task.locator('.redo').press('Enter');
  await task.locator('.hint summary').click();
  await input.fill('720');await input.press('Enter');
  assert(await task.evaluate(e=>e.classList.contains('needs-repeat')));
  await task.locator('.redo').click();
  await input.fill('1440/2');await input.press('Enter');
  await p.reload();
  assert(await task.evaluate(e=>e.classList.contains('solved') && !e.classList.contains('needs-repeat') && !e.classList.contains('independent')));
  assert.match(await task.locator('.feedback').innerText(),/Повторено самостоятельно/);
  assert.equal(await input.inputValue(),'720');
  await p.locator('#digits .crumbs a').click();
  assert.match(await progress.innerText(),/без помощи 0 из 126/);
  assert(await p.locator('#revisit').isHidden());
  await p.selectOption('#filter-kind','repeat');
  assert.match(await p.innerText('#matches'),/Очередь повторения пуста/);
  await p.locator('a[href="#advanced"]').click();
  await p.locator('#stage-1:focus').waitFor();
  await p.fill('#search','нет совпадений');
  assert.equal(await choices.count(),0);
  await p.locator('a[href="#advanced"]').click();
  await p.locator('#stage-1:focus').waitFor();
  await p.selectOption('#filter-kind','advanced');
  await choices.first().click();
  for(const [j,t] of data.arithmetic[18].tasks.entries()){
    const box=p.locator('#transfer .task').nth(j).locator('input');
    await box.fill(t.a);
    if(j===1){
      await p.locator('#transfer .task form button').nth(j).press('Enter');
      assert.equal(await p.evaluate(()=>document.activeElement.id),'f-transfer-1');
    }else await box.press('Enter');
  }
  await p.locator('#transfer .crumbs a').click();
  await p.locator('#program').waitFor();
  assert.equal(await p.locator('#start').getAttribute('href'),'#factor-change');
  assert.equal(await p.locator('progress').evaluate(m=>m.value),1);
  await p.selectOption('#filter-kind','todo');
  assert.equal(await choices.count(),41);
  await p.close();
}
async function checkTabs(browser){
  const ctx=await browser.newContext({viewport:{width:1150,height:850}});
  if(!process.env.BOOKS_ORIGIN)await ctx.route('**/*',serve);
  const p=await ctx.newPage();
  const shelf=await ctx.newPage();
  await visit(shelf,base);
  await shelf.selectOption('#pick-book','algebra');
  await shelf.click('#all-hits');
  await visit(p,base+'skanavi/#nested-roots');
  const other=await p.context().newPage();
  other.on('pageerror',e=>errors.push(e.message));
  await visit(other,base+'skanavi/#nested-roots');
  const first=p.locator('#a-nested-roots-0'), second=other.locator('#a-nested-roots-0');
  await first.fill('3');
  await other.waitForFunction(()=>document.querySelector('#a-nested-roots-0').value==='3');
  await second.fill('-4');await second.press('Enter');
  await other.locator('#nested-roots .answer').first().waitFor();
  await second.fill('4');await second.press('Enter');
  await p.locator('#nested-roots .needs-repeat').waitFor();
  assert(await first.evaluate(i=>i.readOnly && i.value==='4'));
  await p.locator('#nested-roots .redo').first().click();
  await first.fill('4');await first.press('Enter');
  await other.locator('#nested-roots .needs-repeat').waitFor({state:'detached'});
  assert.equal(await other.locator('.solved').count(),1);
  assert.equal(await other.locator('.independent').count(),0);
  assert.equal(await shelf.locator('.hit:visible').count(),36);
  await visit(other,base+'algebra/#cubes');
  await other.locator('#cubes .hint summary').first().press('Enter');
  await other.locator('#cubes .hint p').first().waitFor();
  await other.locator('#cubes .crumbs a').click();
  await other.selectOption('#filter-kind','started');
  assert.equal(await other.locator('.toc-link:visible').getAttribute('href'),'#cubes');
  await ctx.close();
}
async function open(browser,width,js=true) {
  const p=await browser.newPage({viewport:{width,height:840},javaScriptEnabled:js});
  p.on('pageerror',e=>errors.push(e.message));
  if (!process.env.BOOKS_ORIGIN) await p.route('**/*',serve);
  p.setDefaultTimeout(12000);
  return p;
}
async function visit(p,url) {
  const r=await p.goto(url);
  if(r)assert.equal(r.status(),200,url);
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),url);
  if(url.startsWith(base) && !p.url().includes('#')){
    const home=p.locator('[data-mathexam-home-link]');
    const rect=await home.boundingBox();
    assert(rect && rect.x>=0 && rect.height>=44 && rect.x+rect.width<=p.viewportSize().width+1,url);
    // A WebKit trial click can navigate with scripts disabled. Hit-test
    // the link directly as well as checking the keyboard entry path.
    assert(await home.evaluate(el=>{
      const rect=el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2));
    }),url+' home target');
    if(engine!=='webkit')await home.click({trial:true});
  }
}
(async()=>{
  const browser=await engines[engine].launch(engine==='chromium'?
    {executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH||undefined}:{executablePath:engines[engine].executablePath()});
  try {
    const p=await open(browser,320);
    await visit(p,origin+'/courses/');
    await p.locator('a[href="/soviet-math/courses/"]').first().press('Enter');
    await p.waitForURL(base);
    assert.equal(await p.locator('.volume').count(),14);
    const journal=p.locator('#offline a[href="/downloads/soviet-math/MathExam-journal-252.pdf"]');
    assert(await journal.isVisible());
    assert.match(await journal.innerText(),/252 урока и 42 проверочные работы/);
    for(const [key,n] of [['geometry',4],['skanavi',1],['arithmetic',4],['algebra',5],['',14]]){
      await p.locator(`[data-show="${key}"]`).press('Enter');
      assert.equal(await p.locator('.volume:visible').count(),n);
      assert.equal(await p.locator(`[data-show="${key}"]`).getAttribute('aria-pressed'),'true');
    }
    await checkBookSelection(p);
    await checkLarichevEntry(browser);
    const companions=new Set();
    await p.evaluate(()=>localStorage.setItem('mathExam.sovietMath.v1','preserve'));
    for(const id of ids){
      await visit(p,base);
      await p.locator('[data-book='+id+']').click();
      await p.waitForURL(base+id+'/');
      for(const [from,to] of await p.locator('.lesson .resources a').evaluateAll(links=>links
        .filter(l=>l.textContent.startsWith('Та же тема'))
        .map(l=>[l.closest('.lesson').id,l.getAttribute('href').slice(3)]))){
        assert(data[id].some(l=>l.id===from));
        companions.add(id+'/#'+from+' '+to);
      }
      const count=await p.evaluate(async id=>{
        const must=(ok,m)=>{if(!ok)throw Error(id+' '+m);};
        const all=(q,el=document)=>Array.from(el.querySelectorAll(q));
        const visible=e=>!!e.getClientRects().length;
        const ids=all('[id]').map(e=>e.id);
        must(ids.length===new Set(ids).size,'duplicate id');
        for(const a of all('a[href^="#"]'))must(document.getElementById(a.hash.slice(1)),a.hash);
        const required=['popova','makarychev','pogorelov','pchelko','nikitin','kolmogorov','larichev','pogorelov-space','berezanskaya'].includes(id)?3:6;
        must(all('.lesson').length===required*7 && all('.reason').length===required,'chapter count');
        let count=0;
        for(const link of all('.toc-link')){
          const routed=new Promise(resolve=>addEventListener('hashchange',resolve,{once:true}));
          link.click();await routed;
          const lesson=document.querySelector(location.hash);
          must(visible(lesson),'lesson hidden');
          if(!lesson.id.startsWith('check-')){
            must(all('.proof li',lesson).length===3,'book solution steps');
            for(const summary of all('.book-task summary',lesson))summary.click();
            must(visible(lesson.querySelector('.proof li')),'closed solution');
          }
          for(const box of all('.task',lesson)){
            const el=s=>box.querySelector(s);
            const input=el('input'), feedback=el('.feedback');
            const enter=v=>{input.value=v;input.dispatchEvent(new Event('input',{bubbles:true}));el('form').requestSubmit();};
            must(visible(input)&&!visible(el('.answer')),box.dataset.key);
            enter('7/0');
            must(/Знаменатель/.test(feedback.innerText)&&!visible(el('.answer')),'invalid entry');
            if(id==='berezanskaya'){
              const unchanged={'equal-shares-0':'18/42','equal-shares-1':'14/35','mixed-forms-0':'0,375'}[box.dataset.key];
              if(unchanged){
                must(lesson.querySelector('.format').innerText.includes('несократимая дробь'),'reduction format');
                enter(unchanged);
                must(!box.classList.contains('solved') && feedback.innerText.includes('несократимую дробь'),box.dataset.key+' reduction');
              }
            }
            enter(box.dataset.wrong);
            must(feedback.innerText===el('.specific').textContent,box.dataset.key+' mistake');
            el('.hint summary').click();
            must(visible(el('.hint p')) && el('.hint p').innerText.length>=12,'hint');
            el('.answer summary').click();
            must(visible(el('.answer p')) && el('.answer p').innerText.length>=12,'solution');
            must(document.documentElement.scrollWidth<=innerWidth+1,'overflow '+location.hash);
            enter(box.dataset.answer.replace('.',','));
            must(box.classList.contains('solved')&&!box.classList.contains('independent'),'help miscount');
            count++;
          }
        }
        return count;
      },id);
      assert.equal(count,blocks(id)*21);
      await p.reload();
      assert.equal(await p.locator('.solved').count(),blocks(id)*21);
      assert.equal(await p.evaluate(()=>localStorage.getItem('mathExam.sovietMath.v1')),'preserve');
      await p.locator('.lesson:visible .crumbs a').click();
      await p.locator('#program').waitFor();
      assert.match(await p.locator('#progress').innerText(),blocks(id)===6?/36 из 36.*6 из 6.*0 из 126/:/18 из 18.*3 из 3.*0 из 63/);
      if(blocks(id)===3){
        await p.selectOption('#filter-kind','lessons');
        assert.equal(await p.locator('.toc-link:visible').count(),18);
        await p.selectOption('#filter-kind','checks');
        assert.equal(await p.locator('.toc-link:visible').count(),3);
        await p.selectOption('#filter-kind','all');
        assert.equal(await p.locator('progress').getAttribute('max'),'21');
      }
      const sample=(await p.locator('#search').getAttribute('placeholder')).split(' или ').at(-1).replace(/^Например, /,'');
      await p.fill('#search',sample);
      assert(await p.locator('.toc-link:visible').count()>0,sample);
      await p.fill('#search','абракадабра');
      assert.equal(await p.locator('.toc-link:visible').count(),0);
      await p.fill('#search',id==='skanavi'?'№ 6.005':id==='geometry'?'13':data[id][0].title);
      assert(await p.locator('.toc-link:visible').count()>0);
      if(id==='skanavi')assert.equal(await p.locator('.toc-link:visible').getAttribute('href'),'#equations');
      await visit(p,base);
      assert.equal(await p.locator('#resume').getAttribute('href'),id+'/#check-'+blocks(id));
      assert.equal(await p.locator(`[data-book="${id}"] .tally`).innerText(),'Пройдено уроков · '+blocks(id)*6+' из '+blocks(id)*6);
      console.log(id,count);
    }
    await p.close();
    const desk=await open(browser,1260);
    await visit(desk,base);
    await desk.evaluate(k=>localStorage.setItem(k,JSON.stringify({done:true,draft:'123'})),key+'arithmetic.digits-0');
    await visit(desk,base+'arithmetic/#digits');
    const input=desk.locator('#a-digits-0');
    await input.fill('72');
    await desk.reload();
    assert.equal(await input.inputValue(),'72');
    await input.fill('720');await input.press('Enter');
    await desk.locator('.independent').waitFor();
    await desk.locator('.skip').press('Enter');
    assert(desk.url().endsWith('#digits'));
    await desk.emulateMedia({media:'print'});
    assert.equal(await desk.locator('.task:visible').count(),3);
    assert.equal(await desk.locator('form:visible').count(),0);
    await desk.close();
    const denied=await open(browser,390);
    await denied.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new Error('disabled');}}));
    await visit(denied,base+'geometry/#pythagoras');
    await denied.locator('#storage').waitFor();
    await denied.fill('#a-pythagoras-0','13');
    await denied.locator('#a-pythagoras-0').press('Enter');
    await denied.locator('.independent').waitFor();
    await denied.close();
    const paper=await open(browser,375,false);
    for(const id of ids){
      await visit(paper,base+id+'/');
      await paper.locator('.lesson').last().waitFor();
      assert.equal(await paper.locator('.lesson:visible').count(),blocks(id)*7,id+' without JS');
      await paper.locator('.answer summary').first().click();
      await paper.locator('.answer p').first().waitFor();
    }
    await paper.close();
    await checkSearch(browser);
    await checkPlacement(browser);
    await checkModels(browser);
    console.log("MODELS_OK",positions,"positions");
    assert.equal(companions.size,212);
    for(const pair of companions)assert(companions.has(pair.split(' ').reverse().join(' ')),pair);
    await checkRevision(browser);
    await checkTabs(browser);
    assert.deepEqual(errors,[]);
    console.log('SOVIET_PRACTICUM_OK: 57 placement questions, search, repeat, cross-tab and legacy data');
    console.log('SOVIET_BOOK_COURSES_OK: 342 lessons, 57 reviews, 1197 exercises, 36 Skanavi book numbers');
    console.log('SOVIET_TWELVE_BOOKS_OK');
    console.log('SOVIET_THIRTEEN_COURSES_OK');
    console.log('SOVIET_FOURTEEN_COURSES_OK');
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
