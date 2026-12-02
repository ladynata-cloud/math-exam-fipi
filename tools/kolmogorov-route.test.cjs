'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {JSDOM} = require('jsdom');

const root = path.resolve(__dirname, '..');
function open(page, hash, seed=0) {
  const html = fs.readFileSync(path.join(root,page), 'utf8');
  const dom = new JSDOM(html,{url:'https://mathexam.space/'+page+hash,runScripts:'outside-only'});
  const w = dom.window;
  w.Math.random=()=>seed/1000000;
  w.scrollTo=()=>{};
  w.TextEncoder=TextEncoder;
  w.HTMLElement.prototype.scrollIntoView=()=>{};
  for (const script of w.document.querySelectorAll('script[defer][src]')) {
    const url = new URL(script.src);
    if (url.pathname.startsWith('/assets/')) continue;
    w.eval(fs.readFileSync(path.join(root,url.pathname),'utf8'));
  }
  return dom;
}
function oracle(lesson, seed) {
  const data = lesson.make(seed);
  const [a,b,c,d] = data.rows[0];
  switch (lesson.point) {
    case 5: {
      const left = Number(data.questions[2].prompt.match(/от x=a−(\d+)/)[1]);
      return [a, b, (b+left*left)-(b+1)];
    }
    case 6: return [-a, a*a, a-(-a)];
    case 7: return [(b+a)-(b-a), c*Math.asin(1)/(2*Math.PI), b-a];
    case 12: return [b-a,b*b-a*a,a+b];
    case 14: return [a*b+c,d-(a*b+c),b*(a-1)+c];
    case 18: {
      const mid=a+.5, y=x=>x*x-b;
      return [y(a),y(a+1),y(a)*y(mid)<0?mid:a+1];
    }
    case 20: {
      const h=Number(b.replace(',','.')), exact=(a+h)**2, linear=a*a+2*a*h;
      return [linear-a*a,linear,exact-linear];
    }
    case 41: return [a*b,b,3*a];
    case 42: return [a/b,a/(2*b),a/.5];
    case 44: return [b,a*b,Number(data.questions[2].prompt.match(/равна (\d+)/)[1])/a];
    default: throw Error(lesson.point);
  }
}
const school = open('school/index.html','#book/source-17');
const book = school.window.WorkshopCurriculum.books.find(b=>b.id==='source-17');
const pointPages = [5,14,21,31,40,48,56,64,69,75,81,97,101,108,113,118,121,124,129,134,137,143,147,151,155,174,177,181,185,188,194,207,214,218,224,229,233,238,242,246,251,256,259,263];
assert.equal(book.mapping.length,44);
const rows = Array.from(school.window.document.querySelectorAll('#main .skill-row'));
assert.equal(rows.length,44);
const own = [];
const existing = {};
for (const [i,m] of Array.from(book.mapping).entries()) {
  assert.deepEqual([m.section,m.page],[i+1,pointPages[i]]);
  assert(school.window.WorkshopCurriculum.byId[m.skill],m.skill);
  const link=new URL(rows[i].querySelector('a').href), id=link.hash.slice(8);
  if (m.boardPath) {
    assert.equal(new URL(rows[i].querySelectorAll('a')[1].href).searchParams.get('trainer'),link.pathname+link.hash);
    assert.equal(id,'17-'+m.section);
    own.push(id);
  } else {
    const dir=path.dirname(link.pathname), [lessonId,taskIndex='0']=id.split('/');
    if (!existing[dir]) {
      const scope={window:{}};
      require('node:vm').runInNewContext(fs.readFileSync(path.join(root,dir,'data.js'),'utf8'),scope);
      existing[dir]=Object.values(scope.window)[0].lessons;
    }
    const t=existing[dir].find(l=>l.id===lessonId)?.tasks[Number(taskIndex)];
    assert(t?.prompt&&t.steps.length>=2&&t.answer!==undefined,link.href);
  }
}
school.window.close();
const reg=require('../trainers/board-compat.json').trainers.find(t=>t.trainerId==='kolmogorov');
assert.equal(reg.boardCompatibility,'board-mirror');
assert(require('../trainers/board-picker-data.json').entries.some(t=>t.href==='/'+reg.file));
assert.equal(own.length,10);
let count=0;
function click(w,action){w.document.querySelector('[data-action="'+action+'"]').click();}
function answer(w,n) {
  const input=w.document.getElementById('answer');
  input.value=String(n).replace('.',',');
  input.dispatchEvent(new w.Event('input',{bubbles:true}));
  w.document.querySelector('#work form').dispatchEvent(new w.Event('submit',{bubbles:true}));
}
for (const id of own) {
  const dom=open(reg.file,'#lesson/'+id),w=dom.window;
  const l=w.MathExamTopicPractice.lessons.get(id);
  assert.equal(w.document.querySelector('#lesson').value,id);
  const variantCounts=[new Set(),new Set(),new Set()];
  for(let seed=1;seed<=11;seed++) {
    const expected=oracle(l,seed),data=l.make(seed);
    if (data.chart === 'curve') {
      const left = data.points[0][0], right = data.points.at(-1)[0];
      const graph = new w.DOMParser().parseFromString(w.MathExamTopicEdition.figure(data), 'image/svg+xml');
      const axes = graph.querySelector('path').getAttribute('d');
      assert.equal(axes.includes('V133'), left <= 0 && right >= 0, id+' seed '+seed+' vertical axis');
    }
    for(const [i,t] of data.questions.entries()){
      assert(Math.abs(t.answer-expected[i])<1e-9, id+' seed '+seed+' question '+i);
      variantCounts[i].add(t.answer); count++;
    }
  }
  assert(variantCounts.every(set=>set.size>=2),id+' requires different numerical answers');
  click(w,'practice');answer(w,'999999');
  assert.match(w.document.querySelector('#feedback').textContent,/Проверь ещё раз/);
  click(w,'hint');answer(w,oracle(l,2)[2]);click(w,'next');
  for(let i=0;i<3;i++){answer(w,oracle(l,4+i)[i]);click(w,'next');}
  assert.match(w.document.querySelector('#work h2').textContent,/Тема пройдена/);
  assert.deepEqual(JSON.parse(w.localStorage.getItem('math:kolmogorov:v1:'+id)).results,['first','first','first']);
  dom.window.close();
}
console.log('44 mapped points, '+count+' independent numeric checks and 10 complete saved pupil journeys passed.');
