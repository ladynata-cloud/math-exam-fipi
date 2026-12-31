'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const vm = require('node:vm');
const bank = require('../ege-profil/rehearsal/extrema-transfer.js');
const {matches, feedback} = require('../ege-profil/rehearsal/practice.js');

const skills = ['eVertex','eEnds','eOutside','eCubic','eLog','eExp','eTrig'];
const near = (a,b) => assert.ok(Math.abs(a-b) < 1e-8, a+' ≠ '+b);
const segment = s => s.match(/\[(-?\d+);(-?\d+)\]/).slice(1).map(Number);
const angle = s => {
  if (s === '0') return 0;
  const [,n,d] = /^(\d*)π(?:\/(\d+))?$/.exec(s);
  return Number(n || 1)*Math.PI/Number(d || 1);
};

// Read only the printed condition. Endpoints and stationary points are
// evaluated independently of the formulas used to generate worked solutions.
function solve(skill, prompt) {
  const min = /наименьшее|минимума/.test(prompt);
  const best = min ? Math.min : Math.max;
  const s = prompt.replace(/\s/g,'').replace(/−/g,'-');
  if (skill === 'eLog') {
    const [,positive,n,h,negative] =
      /f\(x\)=(?:(\d+)x-)?(\d+)ln\(x-(\d+)\)(?:-(\d+)x)?\./.exec(s);
    assert.equal(Boolean(positive),min);
    const lower = Number(h);
    const f = x => (min ? -1 : 1)*(Number(n)*Math.log(x-lower)-Number(positive || negative)*x);
    const xs = Array.from({length:200},(_,i)=>lower+(i+1)/10);
    const x = xs.find(t=>f(t)===best(...xs.map(f)));
    near(f(x+1e-5),f(x-1e-5));
    return [[lower,x-lower,x],lower];
  }
  if (skill === 'eExp') {
    const [,m,xFirst,n,xLast] = /f\(x\)=\((\d+)(x?)-(\d+)(x?)\)·eˣ/.exec(s);
    assert.ok(xFirst !== xLast);
    const linear = x => Number(m)*(xFirst ? x : 1) - Number(n)*(xLast ? x : 1);
    const f = x => linear(x)*Math.exp(x);
    const xs = Array.from({length:401},(_,i)=>(i-200)/10);
    const y = best(...xs.map(f));
    const x = xs.find(t=>f(t)===y);
    const slope = linear(1)-linear(0);
    near((f(x+1e-5)-f(x-1e-5))/y,0);
    return [[slope,linear(1),x],xs.find(t=>linear(t)===0)];
  }
  if (skill === 'eTrig') {
    const [a,c,l,r] = /f\(x\)=(-?\d+)sinx\+(\d+).*\[([^;]+);([^\]]+)\]/.exec(s)
      .slice(1).map((value,i)=>i<2?Number(value):angle(value));
    const xs = [l,r,Math.PI/2,3*Math.PI/2].filter(x=>x>=l&&x<=r);
    const y = best(...xs.map(x=>a*Math.sin(x)+c));
    const wrong = a<0 ? c+a : a*Math.sin(min?r:l)+c;
    return [[a,(y-c)/a,y],wrong];
  }
  const [l,r] = segment(s);
  if (skill === 'eCubic') {
    const [b,c] = /f\(x\)=x³-(\d+)x\+(\d+)/.exec(s).slice(1).map(Number);
    const f = x => x*(x*x-b)+c;
    const roots = Array.from({length:51},(_,i)=>i-25).filter(x=>3*x*x===b);
    const inside = roots.filter(x=>x>l&&x<r);
    assert.equal(inside.length,1);
    const [critical] = inside;
    const y = best(f(l),f(r),f(critical));
    return [[critical**2,critical,f(l),y],f(roots.find(x=>x!==critical))];
  }
  const [,A,B,C] = /f\(x\)=(-?\d*)x²([+-]\d+)x([+-]\d+)/.exec(s);
  const a = A === '-' ? -1 : Number(A || 1), b = Number(B), c = Number(C);
  const f = x => (a*x+b)*x+c;
  const h = -b/(2*a);
  const xs = [l,r,h].filter(x=>x>=l&&x<=r);
  const y = best(...xs.map(f));
  const x = xs.find(z=>f(z)===y);
  if (skill === 'eVertex') {
    assert.equal(x,h);
    assert(l<h&&h<r);
    return [[x,y],x];
  }
  assert.equal(skill==='eOutside',h<l||h>r);
  assert.notEqual(f(l),f(r));
  assert(x===l || x===r);
  return [[h,x,y],f(h)];
}

test('№12 · условия, шаги, типичные ошибки и перенос на новые данные',()=>{
  assert.deepEqual(Object.keys(bank).sort(),skills.slice().sort());
  const prompts = new Set(), answers = new Set();
  let total = 0;
  for (const skill of skills) for (const i of [0,1,2]) {
    const q = bank[skill](i);
    const [values,mistake] = solve(skill,q.prompt);
    assert(!prompts.has(q.prompt));
    assert(!answers.has(q.answer));
    assert(![3,-1,-16,15,6,18].includes(q.answer),'ответ из основных шести задач');
    prompts.add(q.prompt);
    answers.add(q.answer);
    near(q.answer,values.at(-1));
    near(q.mistake[0],mistake);
    assert(!matches(String(q.mistake[0]),q.answer));
    assert.equal(q.methods.length,3);
    assert.equal(new Set(q.methods.map(([label])=>label)).size,3);
    const check = s => {
      assert(typeof s==='string' && s.length>6);
      assert(!/undefined|NaN|Infinity|<[^>]+>/.test(s),s);
    };
    [q.title,q.prompt,q.solution,q.mistake[1],...q.methods.flat()].forEach(check);
    assert.equal(q.steps.length,values.length);
    q.steps.forEach(([prompt,hint,value,why],n)=>{
      ++total;
      [prompt,hint,why].forEach(check);
      near(value,values[n]);
      assert(matches(String(value).replace('.',','),value));
      if (n<q.steps.length-1) assert.notEqual(value,q.answer);
    });
  }
  assert.equal(total,63);
});

// Drive the actual eight-question handlers without a browser dependency.
// The full keyboard/layout scenario remains in profile-extreme.browser.cjs.
const source = fs.readFileSync(require.resolve('../ege-profil/start/extreme-practice.js'),'utf8');
const storageKey = 'mathexam.profileStart2027.extreme.v1';
function open(storage) {
  function element() {
    const controls = new Map();
    return {
      dataset:{}, setAttribute(){}, after(){}, select(){}, focus(){},
      set innerHTML(html) { this.html=html; controls.clear(); },
      querySelector(selector) {
        if (!controls.has(selector)) controls.set(selector,{
          ...element(),hidden:selector==='[data-next]' && this.html.includes('data-next hidden')
        });
        return controls.get(selector);
      }
    };
  }
  const api = {
    document:{createElement:element},
    localStorage:{
      getItem:key=>storage.get(key)??null,
      setItem:(key,raw)=>{assert.equal(key,storageKey);storage.set(key,raw);}
    }
  };
  vm.runInNewContext(source,api);
  let panel;
  api.ProfileExtremePractice.mount({
    querySelector:s=>s==='.lead'?{after:node=>{panel=node;}}:null
  });
  const control = key => panel.querySelector(key);
  function type(value) {
    const input=control('input');
    input.value=String(value);
    input.oninput();
  }
  return {
    text:()=>panel.html, control, type,
    saved:()=>JSON.parse(storage.get(storageKey)),
    submit:value=>{type(value);control('form').onsubmit({preventDefault(){}});},
    click:key=>control(key).onclick(),
    next:()=>{assert.equal(control('[data-next]').hidden,false);control('[data-next]').onclick();}
  };
}

test('№12 · первый разбор не подсказывает ответ ко второму вопросу',()=>{
  const storage = new Map();
  let ui = open(storage);
  assert.match(ui.text(),/7 − 2\(x − 2\)²/);
  ui.click('[data-show]');
  assert.doesNotMatch(ui.control('[role=status]').innerHTML,/5/);
  ui.next();
  assert.match(ui.text(),/2x² − 3/);
  ui.type('−1,');
  ui = open(storage);
  assert.equal(ui.control('input').value,'−1,');
  ui.submit(2);
  assert.match(ui.control('[role=status]').textContent,/координата x/);
  ui=open(storage);
  ui.submit(5);
  assert.equal(ui.saved().results,'hh');
  ui.next();
  assert.equal(ui.control('input').value,'');
});

test('№12 · первый круг сохраняется даже после повторного прохождения',()=>{
  const storage = new Map();
  let ui = open(storage);
  ui.submit('5');
  assert.match(ui.control('[role=status]').textContent,/значение функции/);
  ui.submit('2,0'); ui.next();
  ui.submit(2); ui.submit(5); ui.next();
  ui.submit(3); ui.submit(4); ui.next();
  ui.click('[data-hint]'); ui.submit(3); ui.next();
  ui.submit('−1'); ui.next();
  ui.submit(-5); ui.next();
  ui.click('[data-show]'); ui.next();
  ui.submit(-1); ui.next();
  assert.match(ui.text(),/без помощи — 3 из 8/);
  const original=ui.saved().results;
  ui.click('button');
  assert.equal(ui.saved().results,original);
  for(const answer of [2,5,4,3,-1,-5,4,-1]) {
    ui=open(storage);
    assert.match(ui.text(),/Знакомая задача/);
    ui.submit(answer);
    ui.next();
    assert.equal(ui.saved().results,original);
  }
  assert.match(ui.text(),/в этом повторе — 8 из 8/);
  assert.match(ui.text(),/без помощи — 3 из 8/);
  assert.equal(ui.saved().review,'rrrrrrrr');
});

test('№12 · защита старого прогресса и незавершённой старой пары',()=>{
  for (const results of ['s','h','hss','shhshhss']) {
    const raw=JSON.stringify({results,help:false});
    const storage=new Map([[storageKey,raw]]);
    const ui=open(storage);
    assert.equal(storage.get(storageKey),raw);
    if(results.length===1) {
      ui.submit('5');
      assert.equal(ui.saved().results,results+'h');
    } else if(results.length===3) {
      ui.submit(3);
      assert.equal(ui.saved().results,'hsss');
    } else {
      ui.click('button');
      ui.click('[data-show]');
      assert.equal(ui.saved().results,results);
      assert.equal(ui.saved().review,'h');
    }
  }
});

test('№12 · одно число может быть и абсциссой, и значением функции',()=>{
  for (const step of [-1,2]) {
    const a=feedback(bank.eEnds(1),'−5',step), b=feedback(bank.eEnds(2),'8/2',step);
    assert.ok(a.help && b.help);
    assert.match(a.message,/абсциссой конца.*значением в вершине/);
    assert.match(b.message,/Абсцисса выбранного конца.*значением функции на другом/);
    assert.doesNotMatch(a.message,/27/);
    assert.doesNotMatch(b.message,/17/);
  }
});

test('№12 · строгое ОДЗ сохраняется по обе стороны от целых границ',()=>{
  for (const [results,bound,inside,outside] of [
    ['ss','3','3,00000000000000000001','2.99999999999999999999'],
    ['ssss','−3','−2,999999999999999999','−3.000000000000000001']
  ]) {
    const ui=open(new Map([[storageKey,JSON.stringify({revision:2,results,help:false})]]));
    const reply=x=>{ui.submit(x);return ui.control('[role=status]').textContent;};
    assert.match(reply(bound),/неположителен/);
    assert.match(reply(outside),/неположителен/);
    assert.doesNotMatch(reply(inside),/неположителен/);
    if(results==='ss')assert.match(reply('−3'),/значение функции.*аргумент логарифма неположителен/);
    assert.equal(ui.saved().results,results);
    assert.equal(ui.saved().help,true);
  }
});
