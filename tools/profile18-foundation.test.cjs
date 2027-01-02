'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {JSDOM} = require('jsdom');
const read = file => fs.readFileSync(path.join(__dirname,'../ege-profil/trainers/parameters-18',file),'utf8');
const numberInput = read('number-input.js');

function lesson(t,name,storage = {}) {
  const {window:w} = new JSDOM(read(name+'.html'), {
    url:'https://mathexam.space/ege-profil/trainers/parameters-18/'+name+'.html',
    runScripts:'outside-only'
  });
  t.after(() => w.close());
  const d = w.document, get = id => d.getElementById(id);
  for (const [k,v] of Object.entries(storage)) w.localStorage.setItem(k,v);
  const scripts = [...d.querySelectorAll('script:not([type="application/ld+json"])')].filter(s => !s.src || new URL(s.src).pathname.endsWith('/number-input.js'));
  assert.ok(new URL(scripts[0].src).pathname.endsWith('/number-input.js'));
  for (const script of scripts) w.eval(script.src ? numberInput : script.textContent);
  function set(id,answer) {
    get(id).value = String(answer);
    get(id).dispatchEvent(new w.Event('input',{bubbles:true}));
  }
  function click(id) { get(id).click(); }
  function progress() { return JSON.parse(w.localStorage.getItem('mathExamCourseProgress.v1') || '{}'); }
  assert.equal(d.querySelector('.path18 a').getAttribute('href'),'school.html');
  assert.equal(d.querySelectorAll('.path18 a').length,2);
  return {d,w,get,click,set,progress};
}

test('Ввод числа и множества сохраняет точность до последнего знака', () => {
  const ctx = {};
  vm.runInNewContext(numberInput,ctx);
  const {parseParameterNumber:parse,parameterEquals:eq,pset,sameSet} = ctx;
  assert.equal(parse('  '),null);
  for (const value of ['1/0','0/0','1/−0,000','-','.',',','1/2/3','1 2','1e-20','0x10','NaN','Infinity','+5.','()']) {
    assert.ok(Number.isNaN(parse(value)),value);
    assert.equal(eq(value,0),false);
  }
  for (const answer of ['−0,25','-1 / 4','−5/20','1/-4','-.25','-0.1/0.4']) assert.ok(eq(answer,-0.25),answer);
  assert.ok(eq('0/12',0));
  assert.ok(eq('2/6','1/3'));
  assert.equal(eq('0.333333333333333333333','1/3'),false);
  assert.equal(eq('100000000000000001/100000000000000000',1),false);
  assert.equal(eq('1/10000000000000000000',0),false);
  assert.ok(sameSet(pset('{4;−8 / 2; 0; 4,0}'),[-4,0,4]));
  for (const bad of ['-4;4','-4;0;4;1/0','-4;0;4;0.0000000001','-4;0;4.00000000000000001','-4;;0;4']) {
    assert.equal(sameSet(pset(bad),[-4,0,4]),false,bad);
  }
});

const quizzes = {
  intro: [['0','1','4','1','2'],[6,1,-3,'−3/2',-5]],
  linear: [['5/2','−5','-20','10','30'],['-2/3',4,-6,-8,16]],
  quadratic: [['0;−1','-3','−2'],[8,-4,-1]],
  fractional: [['1','−3','4;0;−4','2'],[-7,5,-6,6]],
  irrational: [['5','4','4','−1/4','2'],[6,3,8,-1,1]]
};
for (const [name,[answers,extra]] of Object.entries(quizzes)) {
  test(name+' · неверная последняя цифра, подсказка, разбор, сброс и самостоятельный зачёт', t => {
    const tid = 'param18-'+name;
    const {d,get,set,click,progress,w} = lesson(t,name);
    assert.equal(d.querySelectorAll('[data-i]').length,answers.length);
    answers.forEach((v,i) => set('qval'+i,v));
    set('qval0',name==='linear'?'2.50000000000000001':answers[0]+'.00000000000000001');
    click('quizCheck');
    assert.equal(get('quizDots').children[0].className,'bad');
    assert.ok(!progress()[tid]?.passed);
    d.querySelectorAll('[data-sol]').forEach((btn,i) => {
      if (i===0) d.querySelector('[data-hint]').click();
      else { btn.click(); btn.click(); }
      assert.equal(get('qnext'+i).parentElement.hidden,false);
    });
    click('quizReset');
    answers.forEach((v,i) => set('qval'+i,v));
    click('quizCheck');
    assert.ok(!progress()[tid]?.passed);
    const copy = lesson(t,name,{...w.localStorage});
    answers.forEach((v,i) => copy.set('qval'+i,v));
    copy.click('quizCheck');
    assert.ok(!copy.progress()[tid]?.passed);
    extra.forEach((v,i) => copy.set('qnext'+i,v));
    copy.click('quizCheck');
    assert.equal(copy.progress()[tid].passed,true);
    assert.equal(copy.d.querySelectorAll('#quizDots .ok').length,answers.length);
  });
}

test('Ненулевые коэффициенты и почти совпавшие значения не дают зачёт в моделях', t => {
  for (const [name,field,bad,good] of [
    ['intro','w','0,00000000001','0'],['intro','g','1/1000000000000','0'],
    ['irrational','s','−0.2500000000000000001','-2/8'],['irrational','p','3.000000000000000001','6/2'],
    ['fractional','v','-3 -2 0 2 3 0.00000000001','-3; -2; 0; 4/2; 3']
  ]) {
    const {get,set,click} = lesson(t,name);
    set(field+'Ans',bad); click(field+'Check');
    assert.ok(get(field+'Fb').classList.contains('bad'));
    set(field+'Ans',good); click(field+'Check');
    assert.ok(get(field+'Fb').classList.contains('ok'));
  }
});

test('Квадратное уравнение · непрерывный обход шкалы и два точных касания', t => {
  const {set,get,click} = lesson(t,'quadratic');
  for (const button of ['kaMinus','kaPlus']) {
    click(button);
    assert.match(get('kasInfo').textContent,/D = 0 — один корень/);
    assert.equal(get(button).getAttribute('aria-pressed'),'true');
  }
  for(let n=-50;n<=70;n++) {
    set('ka',n/20);
    const positive = n*n-20*n-1200>0;
    assert.match(get('kasInfo').textContent,positive ? /два корня/ : /корней нет/);
    assert.equal(get('kaPlus').getAttribute('aria-pressed'),'false');
  }
  set('ksum','1.0000000000000001'); set('kprod',-3); click('kCheck');
  assert.ok(get('kFb').classList.contains('bad'));
  set('ksum','3/3'); click('kCheck');
  assert.ok(get('kFb').classList.contains('ok'));
});

test('Графика · 24 шага, два уровня помощи и шесть новых самостоятельных вопросов', t => {
  const {d,set,get,click,progress} = lesson(t,'graphic');
  const answers = [
    [-3,4,2,2,7],[3,3,2,2,32],[1,1,3,0,5],[0,4,1,1,3],[1,2,2,2,17],[0,-1,'26 / 8',2,'2,25']
  ];
  for (const [i,row] of answers.entries()) {
    d.querySelectorAll('#taskList button')[i].click();
    assert.equal(get('tDerivative').hidden,i!==4);
    const key = get('tKeyQ').textContent;
    click('tStepBtn');
    assert.equal(get('tKeyQ').textContent,key);
    set('tInput','99'); click('tStepBtn');
    const hint = get('tResponse').textContent;
    click('tHint');
    assert.notEqual(get('tResponse').textContent,hint);
    assert.equal(d.querySelectorAll('#tSteps .step.on').length,0);
    row.slice(0,4).forEach((answer,j) => {
      set('tInput',answer); click('tStepBtn');
      assert.equal(d.querySelectorAll('#tSteps .step.on').length,j+1);
    });
    assert.ok(get('tAnswer').classList.contains('on'));
    assert.notEqual(get('tKeyQ').textContent,key);
    const id = 'z'+(i+1);
    set('tKeyInput','999'); click('tKeyCheck');
    assert.ok(!progress()['parameters-t18']?.keys[id]);
    set('tKeyInput',row[4]); click('tKeyCheck');
    assert.equal(progress()['parameters-t18'].keys[id],true);
    click('backToList');
  }
});

test('Просмотр разбора меняет ключ и после возврата, дроби проверяются точно', t => {
  const f = lesson(t,'graphic');
  f.d.querySelector('#taskList button').click();
  f.click('tAnsBtn'); f.click('backToList');
  const again = lesson(t,'graphic',{...f.w.localStorage});
  again.d.querySelector('#taskList button').click();
  for (const value of ['4','7.000000000000000001','1 4 / 2','7/0']) {
    again.set('tKeyInput',value); again.click('tKeyCheck');
    assert.ok(!again.progress()['parameters-t18']?.keys.z1);
  }
  again.set('tKeyInput','14 / 2'); again.click('tKeyCheck');
  assert.equal(again.progress()['parameters-t18'].keys.z1,true);
});

test('Подсказки всех пяти уроков работают при ошибках в основном и дополнительном вопросах', t => {
  for (const [name,[answers]] of Object.entries(quizzes)) {
    const {get,d,set,click}=lesson(t,name);
    answers.forEach((v,i)=>set('qval'+i,'999'));
    click('quizCheck');
    const cards=[...d.querySelectorAll('#quizList .card')];
    cards.forEach((card,i)=>{
      assert.ok(card.querySelector('.feedback.bad').textContent.length>25);
      card.querySelector('[data-hint]').click();
      assert.equal(card.querySelector('.small').hidden,false);
      assert.ok(card.querySelector('.small').textContent.length>25);
      set('qval'+i,answers[i]); set('qnext'+i,'999');
    });
    click('quizCheck');
    cards.forEach(card=>assert.match(card.querySelector('.feedback.bad').textContent,/Основной ответ верный\. .{20,}/));
    assert.equal(get('quizDots').querySelectorAll('.ok').length,0);
  }
  const f=lesson(t,'quadratic');
  f.set('qval1','-3;3'); f.click('quizCheck');
  assert.match(f.get('quizList').children[1].querySelector('.feedback').textContent,/x² \+ 3/);
  const g=lesson(t,'intro');
  g.set('qval1','13'); g.click('quizCheck');
  assert.match(g.get('quizList').children[1].querySelector('.feedback').textContent,/значение x/);
});

test('Каждый из 24 шагов графического разбора даёт две отдельные подсказки до раскрытия',t=>{
  const {get,set,click,d}=lesson(t,'graphic');
  [[-3,4,2,2],[3,3,2,2],[1,1,3,0],[0,4,1,1],[1,2,2,2],[0,-1,'13/4',2]].forEach((row,i)=>{
    d.querySelectorAll('#taskList button')[i].click();
    row.forEach((v,j)=>{
      set('tInput','999'); click('tStepBtn');
      const first=get('tResponse').textContent;
      click('tHint');
      assert.ok(first.length>15);
      assert.notEqual(get('tResponse').textContent,first);
      assert.equal(d.querySelectorAll('#tSteps .step.on').length,j);
      set('tInput',v); click('tStepBtn');
    });
    click('backToList');
  });
});

test('Автоматическая подсказка после ошибки требует нового вопроса, описка формата — нет', t=>{
  const {get,set,click,progress}=lesson(t,'intro');
  quizzes.intro[0].forEach((v,i)=>set('qval'+i,v));
  set('qval0','1/0'); click('quizCheck');
  assert.equal(get('qnext0').parentElement.hidden,true);
  set('qval0','7'); click('quizCheck');
  assert.equal(get('qnext0').parentElement.hidden,false);
  const message=get('quizList').querySelector('.feedback');
  const first=message.textContent;
  click('quizCheck');
  assert.notEqual(message.textContent,first);
  set('qval0',0); click('quizCheck');
  assert.ok(!progress()['param18-intro']?.passed);
  set('qnext0',6); click('quizCheck');
  assert.equal(progress()['param18-intro'].passed,true);
  const f=lesson(t,'graphic');
  f.d.querySelector('#taskList button').click();
  f.set('tKeyInput',3); f.click('tKeyCheck');
  f.set('tKeyInput',4); f.click('tKeyCheck');
  assert.ok(!f.progress()['parameters-t18']?.keys.z1);
  f.set('tKeyInput',7); f.click('tKeyCheck');
  assert.equal(f.progress()['parameters-t18'].keys.z1,true);
});
