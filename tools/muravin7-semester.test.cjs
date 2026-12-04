'use strict';
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const {JSDOM}=require('jsdom');
const root=path.resolve(__dirname,'..');
function open(file,hash) {
  const document=fs.readFileSync(path.join(root,file),'utf8');
  const dom=new JSDOM(document,{runScripts:'outside-only',url:'https://mathexam.space/'+file+hash});
  const w=dom.window;w.Math.random=()=>0;w.TextEncoder=TextEncoder;w.scrollTo=()=>{};
  w.HTMLElement.prototype.scrollIntoView=()=>{};
  for(const tag of w.document.querySelectorAll('script[defer][src]')){
    const p=new URL(tag.src).pathname;
    if(!p.startsWith('/assets/'))w.eval(fs.readFileSync(path.join(root,p),'utf8'));
  }
  return dom;
}
const numbers = question=>Array.from(question.prompt.matchAll(/\d+/g),m=>Number(m[0]));
// Read rendered model parameters and solve independently from the generator.
function oracle(lesson,seed) {
  const model=lesson.make(seed), [row,second,third]=model.rows;
  const [a,b,c,d]=row, [q1,q2,q3]=model.questions;
  switch(lesson.point){
    case 1: {const subtotal=Array(a).fill(b).reduce((x,y)=>x+y,c)-d;return [a*b,subtotal,200-subtotal];}
    case 2: return [Math.max(a,b),b-a,b-c];
    case 3: {const cost=n=>a+b*n;return [cost(c)-a,cost(c),cost(c+2)-cost(c)];}
    case 4: {const x=(a-b)/2,y=a-x;return [a-b,x,y-2];}
    case 5: {const x=(c-b)/a;return [a*x,x,(a+1)*x+b];}
    case 6: {
      const four=Array.from({length:a+1},(_,n)=>n).find(n=>4*n+2*(a-n)===b);
      return [2*a,four,2*(a-four)];
    }
    case 7: {const y=x=>a*x-b;return [y(c), (numbers(q2)[0]+b)/a,y(c+3)-y(c)];}
    case 8: {const k=(third[1]-b)/(third[0]-a);return [second[1]-b,b+k*numbers(q2)[0],(numbers(q3)[0]-b)/k];}
    case 9: {const unit=b/a;return [unit,unit*c,Math.floor(numbers(q3)[0]/unit)];}
    case 10: {const k=b/a;return [k,k*numbers(q2)[0],numbers(q3)[0]/k];}
    case 11: {const k=(second[1]-b)/second[0];return [b,k,b+k*numbers(q3)[0]];}
    case 12: {const costA=t=>b+c*t,costB=t=>second[1]+second[2]*t;
      const t=Array.from({length:100},(_,i)=>i).find(i=>costA(i)===costB(i));
      return [t,costB(t),costA(t+2)-costB(t+2)];}
    case 13: {const budgetAfter=n=>b-a*n;const n=numbers(q3)[0];
      return [budgetAfter(0)/(2*a),budgetAfter(2)/(2*a),(b-2*a*n)/a];}
    case 14: return [b+c,a*(b+c)-a*b,a*b+a*c];
    case 15: {let prev=a, total=a;for(let i=0;i<b;i++){prev=total;total+=total;}return [total/a,total,prev];}
    case 16: {const cells=2**a*2**b;return [Math.log2(cells),Math.log2(cells*2**c),Math.log2(cells/2**a)];}
    case 17: {const area=x=>(a*x**b)*(c*x**d);return [area(1),Math.log2(area(2)/area(1)),area(2)/area(1)];}
    case 18: {const frac=x=>a*b*(x-c)**2/(b*(x-c));return [c,frac(d),numbers(q3)[0]/a+c];}
    default: throw Error('No oracle for point '+lesson.point);
  }
}
const bookDom=open('school/index.html','#book/source-98'),wBook=bookDom.window;
const book=wBook.WorkshopCurriculum.books.find(b=>b.id==='source-98'), rows=wBook.document.querySelectorAll('#main .skill-row');
assert.equal(rows.length,18);
const pages=[7,14,19,28,36,44,52,56,65,71,76,79,86,93,98,103,108,111];
const reg=require('../trainers/board-compat.json').trainers.find(t=>t.trainerId==='muravin7');
assert(reg.supportsBoardMirror);
for(let i=0;i<18;i++){
  const m=book.mapping[i], row=rows[i];
  assert.equal(m.section,i+1);assert.equal(m.page,pages[i]);
  assert(wBook.WorkshopCurriculum.byId[m.skill],m.skill);
  assert.equal(new URL(row.querySelector('a').href).hash,'#lesson/98-'+(i+1));
  const mirror=new URL(row.querySelectorAll('a')[1].href).searchParams.get('trainer');
  assert.equal(mirror,'/'+reg.file+'#lesson/98-'+(i+1));
}
bookDom.window.close();
let count=0;
const click=(w,action)=>w.document.querySelector('[data-action="'+action+'"]').click();
function answer(w,value) {
  const input=w.document.querySelector('#answer');input.value=String(value);
  input.dispatchEvent(new w.Event('input',{bubbles:true}));
  w.document.querySelector('#work form').dispatchEvent(new w.Event('submit',{bubbles:true}));
}
for(let p=1;p<=18;p++){
  const id='98-'+p,dom=open(reg.file,'#lesson/'+id), w=dom.window;
  const l=w.MathExamTopicPractice.lessons.get(id);
  const variants=[new Set(),new Set(),new Set()];
  for(let seed=1;seed<=11;seed++){
    if(p===18){
      const data=l.make(seed), [a,b,d]=data.rows[0], factor=d===0?'x':'(x'+(d<0?'+':'−')+Math.abs(d)+')';
      const output=w.document.createElement('div');
      output.innerHTML=w.MathExamTopicEdition.figure(data);
      const fraction=output.querySelector('math[display=block] > mfrac');
      assert(fraction && fraction.children.length===2,'stacked rational expression for '+id);
      assert.equal(fraction.children[0].textContent,a+'·'+b+'·'+factor+'2');
      assert.equal(fraction.children[0].querySelector('msup').firstElementChild.textContent,factor);
      assert.equal(fraction.children[1].textContent,b+'·'+factor);
      assert(!data.caption.includes('/'),'the condition should not repeat the formula inline');
    }
    const expected=oracle(l,seed);
    l.make(seed).questions.forEach((q,i)=>{
      assert.equal(q.answer,expected[i],id+' variant '+seed+' question '+i);variants[i].add(q.answer);count++;
    });
  }
  assert(variants.every(v=>v.size>1),id);
  click(w,'practice');answer(w,999999);
  assert.match(w.document.querySelector('#feedback').textContent,/Проверь ещё раз/);
  click(w,'hint');answer(w,oracle(l,2)[2]);click(w,'next');
  for(let i=0;i<3;i++){answer(w,oracle(l,4+i)[i]);click(w,'next');}
  const key='math:muravin7:v1:'+id;assert.deepEqual(JSON.parse(w.localStorage.getItem(key)).results,['first','first','first']);
  if(p<18){click(w,'advance');assert.equal(w.document.querySelector('#lesson').value,'98-'+(p+1));}
  dom.window.close();
}
console.log('18 paragraph routes, '+count+' independently checked answers, 18 full pupil journeys and all 17 next-topic transitions passed.');
