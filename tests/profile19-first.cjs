/* node --test tests/profile19-first.cjs (jsdom) */
const {test}=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const {JSDOM}=require('jsdom');
const code=fs.readFileSync(path.resolve(__dirname,'../ege-profil/part-two/numbers-first.js'),'utf8');
const cases=[
 ['Да. Построю',[3,2],[8,0],[1,1],'Количество монет'],
 ['Нет. Исключу',[1,0],[1,0],[3,0],'У суммы трёх'],
 ['Нет. Покажу',[4,9],[2,3],[6,2],'Произведение делится'],
 ['Нет. Исключу',[1,0],[1,0],[0,0],'Оба шага'],
 ['Да. Построю',[36,63],[69,96],[63,36],'Новое число'],
 ['Да. Докажу',[1,0],[1,0],[1,1],'При разной'],
 ['Да. Построю',[5,8,11,22],[4,8,11,22],[5,7,11,22],'Показать четыре'],
 ['Нет. Исключу',[8,10],[8,10],[20,10],'На четыре числа'],
 ['Да. Построю',[1,2,4,8,20],[20,1,2,3,9],[20,3,3,4,5],'Проверить наличие','Зафиксировать 20'],
 ['Нет. Исключу',[53,1],[53,1],[53,3],'Остаток положителен','Рассчитать содержимое'],
 ['Нет. Исключу',[9,5],[9,5],[9,4],'Разность всегда','Записать обе'],
 ['Да. Построю',[1,3,5,7,9,23],[3,5,7,9,11,13],[1,3,5,7,11,11],'Есть шесть','Начать с разных'],
 ['Да. Докажу',[1,0],[1,0],[0,0],'Если оба','Предположить'],
 ['Да. Построю',[17],[53],[18],'Убедиться, что','Выписать минуты'],
 ['Нет. Исключу',[1,0,2],[1,0,2],[1,0,0],'Без умножения','Рассмотреть все'],
 ['Нет. Покажу',[2,3,5],[29,7,4],[2,4,6],'Указать чётную','Найти пару разной']
];
function page(blocked=false){
 const dom=new JSDOM('<main></main>',{url:'https://mathexam.space/ege-profil/part-two/',runScripts:'outside-only'});
 const w=dom.window;
 w.HTMLElement.prototype.scrollIntoView=()=>{};
 if(blocked)Object.defineProperty(w,'localStorage',{get(){throw Error('Storage disabled');}});
 w.eval(code);
 const main=w.document.querySelector('main'),api=w.Profile19First;
 const query=sel=>main.querySelector(sel);
 const render=n=>api.render(main,['first',String(n??'')]);
 const click=sel=>{assert.ok(query(sel),sel);query(sel).click();};
 const choose=(str,wrong=false)=>{
  const el=Array.from(main.querySelectorAll('[data-choice]')).find(el=>el.textContent.startsWith(str)!==wrong);
  assert.ok(el,str);el.click();
 };
 const submit=values=>{
  const fields=Array.from(main.querySelectorAll('[data-num]'));
  assert.equal(fields.length,values.length);
  fields.forEach((field,i)=>{field.value=String(values[i]);field.dispatchEvent(new w.Event('input'));});
  click('form button');
 };
 return {w,main,api,query,render,click,choose,submit};
}
test('Sixteen unassisted first attempts with different admissible witnesses and drafts',()=>{
 const {w,main,api,query,render,click,choose,submit}=page();
 render();
 assert.equal(main.querySelectorAll('.first-row').length,16);
 for(const [i,[goal,,valid,,proof,plan]] of cases.entries()){
  const n=i+1;
  assert.equal(api.progress().next,'#work19/first/'+n);
  render(n);
  const draft=query('textarea');
  draft.value='<img src=x> оставляю черновик';
  draft.dispatchEvent(new w.Event('input'));
  render(n);
  assert.equal(query('textarea').value,draft.value);
  assert.equal(query('img'),null);
  assert.equal(api.progress().done,i);
  choose(goal);if(plan)choose(plan);
  submit(valid);
  render(n);
  assert.equal(api.progress().done,i,'A correct number is not sufficient');
  choose(proof);
  assert.equal(api.progress().solo,n);
  click('[data-model]');
  assert.ok(query('[data-solution]').textContent.length>40);
  assert.equal(api.progress().solo,n);
  click('[data-repeat]');
  assert.equal(api.progress().solo,n,'Retain previously validated work');
 }
 assert.equal(api.progress().next,'#work19/bridge');
 assert.equal(api.progress().done,16);
 w.close();
});
test('Hints at each step, realistic errors, resuming, support and a second valid solution',()=>{
 const {w,api,query,render,click,choose,submit}=page();
 function hint(){
  click('[data-tip]');
  const text=query('[data-tip-box]').textContent;
  assert.ok(text.length>20&&!/undefined|NaN/.test(text),text);
 }
 function error(){
  assert.ok(query('#first-msg').textContent.length>20);
  hint();
 }
 for(const [i,[goal,valid,,invalid,proof,plan]] of cases.entries()){
  const n=i+1;
  render(n);hint();choose(goal,true);error();
  choose(goal);
  if(plan){hint();choose(plan,true);error();choose(plan);}
  hint();submit(invalid);error();
  assert.equal(api.progress().done,i);
  render(n);
  assert.deepEqual(Array.from(query('form').querySelectorAll('input'),e=>+e.value),invalid);
  submit(valid);hint();choose(proof,true);error();
  assert.equal(api.progress().done,i);
  choose(proof);
  assert.equal(api.progress().done,n);
  assert.equal(api.progress().solo,0);
 }
 w.close();
});
test('No accidental credit for a viewed solution, invalid numbers, storage corruption or a blank answer',()=>{
 const {w,api,render,click,choose,submit,query}=page();
 render(1);click('[data-model]');assert.equal(api.progress().done,0);
 choose('Да. Построю');
 for(const bad of ['', ' ', '-2','3.5','3e0','3/1','3a','3 3','1,2,3','3*1','3-0']){
  submit([bad,2]);assert.ok(query('form'));assert.equal(api.progress().done,0);
 }
 submit(['3,0','2.0']);choose('Количество монет');
 assert.equal(api.progress().done,1);assert.equal(api.progress().solo,0);
 const key='mathExam.nineteen.first.v1.1';
 const data=JSON.parse(w.localStorage.getItem(key));
 data.best.values=['4','2'];w.localStorage.setItem(key,JSON.stringify(data));
 assert.equal(api.progress().done,0);
 w.localStorage.setItem(key,'oops');
 render(1);assert.equal(api.progress().done,0);
 w.close();
});
test('Storage denied remains usable and shows the warning',()=>{
 const {w,api,render,choose,submit,query}=page(true);
 render(1);assert.match(query('[data-store]').textContent,/недоступно/);
 choose('Да. Построю');submit([8,0]);render(1);choose('Количество монет');
 assert.equal(api.progress().done,1);w.close();
});
test('Small finite domains checked against independent enumeration',()=>{
 const vm=require('node:vm');
 const context={};
 vm.runInNewContext(code.replace('root.Profile19First={render,progress};','root.bank=tasks;'),context);
 const tasks=context.bank;
 const accepted=(n,xs)=>tasks[n-1].check(xs)==='';
 for(let a=0;a<15;a++)for(let b=0;b<12;b++)assert.equal(accepted(1,[a,b]),a===3&&b===2||a===8&&!b);
 for(let a=0;a<=52;a++)for(let b=0;b<=52;b++){
  assert.equal(accepted(3,[a,b]),a!==b&&a<=50&&b<=50&&a*b%2===0&&a*b%3===0&&a%6!==0&&b%6!==0);
 }
 for(let a=0;a<=105;a++)for(let b=0;b<=105;b++)
  assert.equal(accepted(5,[a,b]),[14,25,36,47,58,69].includes(a)&&b===a+27);
 for(let i=0;i<80;i++)assert.equal(accepted(14,[i]),[17,35,53].includes(i));
 for(let a=1;a<=30;a++)for(let b=1;b<=30;b++)for(let c=1;c<=30;c++){
  const xs=[a,b,c];
  assert.equal(accepted(16,xs),a!==b&&b!==c&&a!==c&&(a+b+c)%2===0&&[(a+b)%2,(a+c)%2,(b+c)%2].includes(1));
 }
 let reach=[[2]];
 for(let i=0;i<4;i++)reach=reach.flatMap(xs=>[[...xs,xs.at(-1)+3],[...xs,2*xs.at(-1)]]);
 for(const xs of reach)assert.equal(accepted(7,xs.slice(1)),xs.at(-1)===22);
 assert.equal(reach.filter(xs=>xs.at(-1)===22).length,2);
 for(let a=0;a<=6;a++)for(let b=0;b<=5;b++)assert.notEqual(3*a+7*b,52);
 for(let a=11;a<=99;a++)assert.notEqual(Number(Array.from(String(a)).reverse().join(''))-a,32);
 const values=new Set([4]);
 for(const v of values)for(const next of [v+6,v*3])if(next<=50)values.add(next);
 assert.equal(values.has(50),false);
});
test('Corrections, hints and unaided work are distinguishable, large digit swaps receive a useful hint',()=>{
 const {w,api,query,render,choose,submit,click,main}=page();
 const coach=fs.readFileSync(path.resolve(__dirname,'../ege-profil/part-two/numbers-coach.js'),'utf8');
 w.eval(coach);
 render(5);
 choose('Да. Построю');
 submit([19,91]);
 assert.match(query('#first-msg').textContent,/Уменьши разрыв/);
 submit([89,98]);
 assert.match(query('#first-msg').textContent,/Уменьши цифру десятков/);
 submit([69,96]);choose('Новое число');
 render(3);
 click('[data-tip]');choose('Нет. Покажу');
 submit([2,3]);choose('Произведение делится');
 render(1);choose('Да. Построю');submit(['6/2','2,0']);choose('Количество монет');
 render();
 const labels=Array.from(main.querySelectorAll('.first-row small'),e=>e.textContent);
 assert.equal(labels[4],'После исправления');
 assert.equal(labels[2],'С помощью');
 assert.equal(labels[0],'С первой попытки');
 assert.equal(api.progress().done,3);assert.equal(api.progress().solo,1);
 w.close();
});
