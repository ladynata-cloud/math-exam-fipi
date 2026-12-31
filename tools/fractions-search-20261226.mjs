// node --test tools/fractions-search-20261226.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import api from '../assets/assistant/navigator-data.js';
import { searchBooks, bookLabel } from '../assets/assistant/book-search.js';

const read = file => readFileSync(new URL('../assets/assistant/'+file,import.meta.url),'utf8');
const book = '/school/index.html?course=vilenkin5#v5-unit/35';

test('Виленкин 5 · параграф, пункт, номер и страница остаются разными запросами',async t=>{
  const data = JSON.parse(read('book-index.json'));
  t.mock.method(globalThis,'fetch',async (url,options)=>{
    assert.match(url,/^\/assets\/assistant\/book-index\.json\?v=\d+$/);
    assert.deepEqual(options,{credentials:'omit',referrerPolicy:'no-referrer'});
    return {ok:true,json:async()=>data};
  });
  for (const q of ['Виленкин 5 § 35','Виленкин 5 2023 ч. 2 § 35 с. 61','Виленкин 5 пункт 35','Виленкин 5 п. 35']) {
    const r=await searchBooks(q);
    assert.equal(r.links.length,1,q);
    assert.equal(r.links[0].url,book,q);
    assert.match(r.links[0].title,/2023 · ч\. 2 · п\. 35 · с\. 61 · Общий знаменатель/);
    assert.equal(r.text.includes('Возможно, вы имели в виду пункт 35'),q.includes('§'));
    assert.equal(await bookLabel(r.links[0].ref),q,'Back retains the actual query');
  }
  for(const tail of ['§ 35 ч. 1','§ 35 с. 62','§ 35 п. 4','§ 35 №1.1','§ 35.1','§ 35 123','§ 35 2021','№ 35','стр. 35']){
    const r = await searchBooks('Виленкин 5 '+tail);
    assert(!r?.links.some(row=>row.url===book),tail);
  }
  for (const unit of data.units.filter(u=>u.author==='Виленкин'&&u.grade===5&&u.year===2023)) {
    const q='Виленкин 5 2023 ч. '+unit.part+' § '+unit.point+' с. '+unit.page;
    const r=await searchBooks(q);
    assert.equal(r.links[0].url,unit.url,q);
    assert.equal(await bookLabel(r.links[0].ref),q);
  }
  assert.equal((await searchBooks('Мерзляк 8 § 20')).links[0].url,'/school/merzlyak/#g8/p20');
  assert.equal((await searchBooks('Виленкин 6 № 3.128 (б)')).links[0].url,
    '/courses/vilenkin-6-part-1/textbook.html#unit/22/task/v6-book-3-128-b');
});

// Exercise the actual render/submit code with just the search box DOM surface.
function searchUI(page) {
  const elements=[];
  function element(tag) {
    const node={tag,children:[],dataset:{},events:{},setAttribute(){},focus(){},scrollIntoView(){},
      addEventListener(name,fn){this.events[name]=fn;},
      append(...children){this.children.push(...children);},
      replaceChildren(...children){this.children=children;},after(){}};
    elements.push(node);
    return node;
  }
  const h1=element('h1'), area={querySelector:s=>s==='h1'?h1:null};
  const document={body:{dataset:{mxSchool:page}},createElement:element,
    querySelector:s=>s===(page==='teacher'?'.hero-inner':'main')?area:null};
  runInNewContext(read('school-discovery.js'), {URL,document,innerHeight:740,
    window:{MathExamPublicAssistantData:api,addEventListener(){}},
    location:new URL(page==='teacher'?'https://mathexam.space/pedagogam/':'https://mathexam.space/topics/')});
  const field=elements.find(el=>el.id==='mx-school-query');
  const results=elements.find(el=>el.id==='mx-school-answer');
  return async query=>{
    field.value=query;
    field.events.keydown({key:'Enter',preventDefault(){}});
    await new Promise(resolve=>setImmediate(resolve));
    return results.children.filter(el=>el.tag==='a').map(el=>el.href);
  };
}

test('В выдаче учителя есть лист с ответами и задания на дом по выбранной теме',async ()=>{
  const teacher=searchUI('teacher');
  const trainer='/trainers/oge-basics/fraction-common-denominator.html';
  const homework='/praktika/domashka/#fraction-common';
  const sheet='/trainers/fractions-to-equations.html#teacher';
  assert.deepEqual(await teacher('общий знаменатель'),[trainer,homework,sheet]);
  for(const other of ['проценты','ОГЭ 6 общий знаменатель','дроби']){
    const links=await teacher(other);
    assert(!links.includes(homework)&&!links.includes(sheet),other);
  }
  assert.deepEqual(await searchUI('topics')('общий знаменатель'),[trainer]);
});

test('Короткое название ведёт сразу на занятие по дробям и уравнениям',()=>{
  const text='От дробей до уравнений';
  assert.equal(api.respond({text,pathname:'/'}).links[0]?.url,'/trainers/fractions-to-equations.html');
});
