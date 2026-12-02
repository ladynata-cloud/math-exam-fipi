'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {JSDOM} = require('jsdom');
const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const api = {window: {}};
const libraries = ['school/peterson6/math.js', 'trainers/tyurin-statistics/content.js', 'trainers/nikolsky7-2013/lessons.js'];
for (const source of libraries) vm.runInNewContext(read(source), api);
const bank = api.window.MathExamTopicPractice.lessons;
const gcd = (a,b) => b ? gcd(b,a%b) : a;
const numbers = s => (s.match(/\d+/g) || []).map(Number);
function answers(week, row, q) {
  const [a,b,c] = row;
  switch(week) {
    case 1: {
      const n=2**a*3**b, divisors=Array.from({length:n},(_,i)=>i+1).filter(x=>n%x===0);
      return [n, Math.max(...divisors.filter(x=>x%2===1)), divisors.length];
    }
    case 2: {
      let n=a, digits=0; while(n%b){n*=10;digits++;}
      return [digits,10**digits/b,a/b];
    }
    case 3: {
      const seen=new Map();let r=a;
      while(!seen.has(r)) {seen.set(r,seen.size);r=r*10%b;}
      return [Math.floor(a*10/b), a*10%b, seen.size-seen.get(r)];
    }
    case 4: {
      const num=Number(String(a)+b+c)-Number(String(a)+b);
      const den=Number('9'.repeat(c.length)+'0'.repeat(b.length));
      return [den,num,den/gcd(num,den)];
    }
    case 5: return [Math.floor(Math.sqrt(a)),Math.ceil(Math.sqrt(a))**2-a,Math.round(Math.sqrt(a))];
    case 6: return [Math.abs(a-b),(a+b)/2,b+(b-a)];
    case 7: return [a*c**2,b*c,c*(a*c+b)];
    case 8: {
      const [n,i]=numbers(a),[k,j]=numbers(b);return [-n*k,i+j,1+2+i+j];
    }
    case 9: {
      const [p,l,u]=numbers(a),[q,m,v]=numbers(b);
      const diff=x=>(p*x*x-l*x+u)-(q*x*x+m*x-v);
      return [(diff(1)+diff(-1))/2-diff(0),(diff(1)-diff(-1))/2,diff(0)];
    }
    case 10: {
      const y=x=>(x+a)*(b*x-c);
      return [(y(1)+y(-1))/2-y(0),(y(1)-y(-1))/2,y(1-a)];
    }
    case 11: return [a/2,(-a/2)**2+a*(-a/2)+b,-a/2];
    case 12: return [(a*a-b*b)/(a-b),(a**3+b**3)/(a+b),(a**3-b**3)/(a-b)];
    case 13: {
      const d=numbers(q[2].prompt).at(-1), v=x=>(x-a)**3;
      return [(v(1)+v(-1))/2-v(0),(v(1)-v(-1))/2-1,v(a+d)/d];
    }
    case 14: {
      const [n,h]=numbers(a),[m]=numbers(b);return [h,n*2+m,n/2+m/4];
    }
    case 15: return [a,(b*b-a*a)/(b-a),a+1];
    case 16: {
      const v=c*10**(-b), exp=Math.floor(Math.log10(v));return [1/a**b,exp,v/10**exp];
    }
  }
}
let count=0;
for(const l of bank.values()) for(let seed=1;seed<=11;seed++){
  const data=l.make(seed), expected=answers(l.point,data.rows[0],data.questions);
  assert.equal(data.questions.length,3);
  data.questions.forEach((q,j)=>{
    assert.ok(Number.isFinite(q.answer) && Math.abs(expected[j]-q.answer)<1e-9,
      l.id+' seed '+seed+' question '+j+' expected '+expected[j]+' got '+q.answer);
    assert(q.error && q.calculation && q.prompt);
    for(const [wrong,message] of q.mistakes||[])assert(wrong!==q.answer && message);
    count++;
  });
}
const html=read('trainers/nikolsky7-2013/index.html');
const app=read('trainers/tyurin-statistics/app.js');
for(const l of bank.values()){
  const dom=new JSDOM(html,{runScripts:'outside-only',url:'https://school.example/trainers/nikolsky7-2013/#lesson/'+l.id});
  const win=dom.window, doc=win.document;
  for(const file of libraries)win.eval(read(file));
  win.Math.random=()=>0.123456;
  win.eval(app);
  const key='math:nikolsky7-2013:v1:'+l.id, state=()=>JSON.parse(win.localStorage.getItem(key));
  const action=id=>doc.querySelector('[data-action="'+id+'"]').click();
  function submit(value) {
    const input=doc.getElementById('answer');
    input.value=value;input.dispatchEvent(new win.Event('input',{bubbles:true}));
    doc.querySelector('#work form').dispatchEvent(new win.Event('submit',{bubbles:true,cancelable:true}));
  }
  assert.equal(doc.getElementById('title').textContent,l.title);
  action('practice');
  for(let pos=-1;pos<3;pos++){
    const s=state(), sample=1+(s.variant+(pos<0?1:3+pos))%11;
    const data=l.make(sample), type=(s.variant+(pos<0?2:pos))%3;
    if(pos===-1 || pos===0){
      submit('999999');assert.match(doc.getElementById('feedback').textContent,/Проверь ещё раз/);
      if(pos===-1)action('hint');
    }
    const answer=answers(l.point,data.rows[0],data.questions)[type];
    const exact=data.questions[type].exactAnswer;
    if(exact){
      submit(String(answer+0.0000004));
      assert.match(doc.getElementById('feedback').textContent,/Проверь ещё раз/);
    }
    submit(exact || String(answer).replace('.',','));
    assert.match(doc.getElementById('feedback').textContent,/Верно/);
    action('next');
  }
  const expectedResults = [0,1,2].map(pos => pos===0 || (l.point===16 && (state().variant+pos)%3===0) ? 'fixed' : 'first');
  assert.deepEqual(state().results,expectedResults);
  assert.equal(state().stage,'done');
  if(l.point<16){action('advance');assert.equal(doc.getElementById('lesson').value,'99-'+(l.point+1));}
  dom.window.close();
}
console.log('NIKOLSKY7_SEMESTER_OK', {weeks:bank.size, independentAnswers:count, completedStudentJourneys:bank.size});
