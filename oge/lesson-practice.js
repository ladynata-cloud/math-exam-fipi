import {lesson} from './lesson-data.js';

const names = [
  null, ...Array(5).fill('oge-1-5-trainers/practice-1-5-map.html'),
  'oge-task6-fractions.html',
  'oge-task7-number-line.html',
  'oge-task8-powers-roots.html',
  'oge-task9-equations.html',
  'oge-task10-probability.html',
  'oge-task11-graphs-trainer.html',
  'oge-task12-formulas-trainer.html',
  'oge13-inequalities-series.html',
  'oge-task14-progressions.html',
  'oge-task15-triangles.html',
  'oge-task16-circle.html',
  'oge-task17-quadrilaterals.html',
  'oge-task18-grid.html',
  'task19-trainer.html',
  'oge-task20-equations.html',
  'oge-task21-word-problems.html',
  'oge-task22-functions-graphs.html',
  'oge-task23-geometry-calculations.html',
  'oge-task24-proofs.html',
  'oge-task25-geometry.html'
];

// Recognise a single decimal or a simple fraction, never evaluate expressions.
// Cross-products avoid treating rounded answers as exact.
function rational(text) {
  const parts = text.trim().replaceAll('−','-').replace(',','.').split(/\s*\/\s*/);
  if (parts.length > 2 || parts.some(x=>!/^[-+]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(x))) return null;
  const pair = x => [BigInt(x.replace('.','')), 10n**BigInt((x.split('.')[1]||'').length)];
  const [a,b] = pair(parts[0]), [c,d] = pair(parts[1]||'1');
  return c === 0n ? null : [a*d,b*c];
}
function match(value,answer) {
  const [a,b] = value, [c,d] = rational(String(answer));
  return a*d===b*c;
}
const shown = answer => String(answer).replace('.',',').replace('-','−');
const item = (el, tag, cls, content) => {
  const node=document.createElement(tag);
  node.className=cls;
  if(content) node.innerHTML=content;
  el.append(node);
  return node;
};
function button(el, caption, onClick, cls='plain') {
  const b=item(el,'button',cls,caption);
  b.type='button';
  b.onclick=onClick;
  return b;
}

export async function start(n) {
  if (location.pathname!=='/trainers/'+names[n] || location.search!=='?lesson='+n ||
      window.self!==window.top || window.MathExamBookEdition || location.hash ||
      !window.HTMLDialogElement?.prototype.showModal || document.querySelector('[data-oge-mini]')) return;
  const host=document.createElement('div');
  host.dataset.ogeMini=String(n);
  const root=host.attachShadow({mode:'open'});
  const style=document.createElement('link');
  style.rel='stylesheet';
  style.href='/oge/lesson-practice.css';
  const stylesReady=new Promise(resolve=>{
    style.onload=()=>resolve(true);
    style.onerror=()=>resolve(false);
  });
  root.append(style);
  const dialog=item(root,'dialog','practice');
  dialog.setAttribute('aria-labelledby','lesson-title');
  // Keys belong to this exercise only, even when the full trainer uses Enter.
  for (const type of ['keydown','keypress','keyup']) dialog.addEventListener(type,e=>e.stopPropagation());
  const header=item(dialog,'header','top');
  const label=item(header,'div','number','ОГЭ · №'+n);
  button(header,'К тренажёру ×',()=>dialog.close(),'exit');
  const main=item(dialog,'div','sheet');
  document.body.append(host);
  if (!await stylesReady || location.search!=='?lesson='+n || location.hash || document.querySelector('dialog[open]')) {
    host.remove();
    return;
  }
  let variant=0,step=0,mode='learn',usedHelp=false,tries=0;
  const order=new Map();
  function choiceOrder(position) {
    if(!order.has(position)) {
      const seq=[0,1,2];
      for(let i=2;i>0;i--){
        const j=Math.floor(Math.random()*(i+1));
        [seq[i],seq[j]]=[seq[j],seq[i]];
      }
      order.set(position,seq);
    }
    return order.get(position);
  }
  const isSolo=()=>mode==='solo';
  const task=()=>lesson(n,variant);
  function launch(solo,advance) {
    if (advance) variant=(variant+1)%4;
    step=0;
    usedHelp=false;
    tries=0;
    mode=solo?'solo':'learn';
    render();
  }
  function focus(node) {
    node.focus({preventScroll:true});
    main.scrollTop=0;
  }
  function reveal(node) {
    if (node.getBoundingClientRect().bottom>main.getBoundingClientRect().bottom-8)
      node.scrollIntoView({block:'nearest'});
  }
  function render() {
    const t=task(), solo=isSolo();
    const current=solo?t.solo:t.steps[step];
    let locked=false,field;
    main.replaceChildren();
    main.dataset.phase=mode;
    main.dataset.step=String(step);
    label.textContent='ОГЭ · №'+n;
    const track=item(main,'div','track');
    item(track,'span','',solo?'Самостоятельно':`Вместе · шаг ${step+1} из ${t.steps.length}`);
    if(!solo) item(track,'div','ticks',t.steps.map((_,j)=>`<i class="${j<=step?'on':''}"></i>`).join(''));
    const title=item(main,'h1','',t.name);
    title.id='lesson-title';
    title.tabIndex=-1;
    item(main,'p','condition',t.question);
    const model=item(main,'div','model',t.draw(solo?0:step));
    if (!solo && step) {
      const history=item(main,'details','past');
      item(history,'summary','',step===1?'Первый шаг':'Предыдущие шаги');
      for (const done of t.steps.slice(0,step)) item(history,'p','',done.why);
    }
    const form=item(main,'form','action');
    const prompt=item(form,'h2','',current.q);
    prompt.id='lesson-question';
    form.setAttribute('aria-labelledby',prompt.id);
    form.onsubmit=e=>e.preventDefault();
    function feedback(text,cls) {
      note.className='message '+cls;
      note.innerHTML=text;
      reveal(note);
    }
    function check(ok,reason) {
      if(locked) return;
      if (!ok) {
        tries++;
        feedback(reason,'incorrect');
        if (field) {
          field.focus({preventScroll:true});
          field.select();
          field.setAttribute('aria-invalid','true');
        }
        return;
      }
      complete(false);
    }
    if (current.choices) {
      const options=item(form,'div','options');
      for (const index of choiceOrder([mode,variant,step].join('-'))) {
        const [caption,why]=current.choices[index];
        const option=button(options,caption,()=>{
          if(index!==0) option.classList.add('miss');
          check(index===0,why);
        },'option');
      }
    } else {
      const line=item(form,'div','answer');
      field=item(line,'input','');
      field.type='text';
      field.inputMode=n===6?'text':'decimal';
      field.maxLength=38;
      field.autocomplete='off';
      field.setAttribute('aria-labelledby',prompt.id);
      field.setAttribute('aria-describedby','reason');
      field.placeholder=n===6&&current===t.solo?'а/б':'Ответ';
      if(current.unit) item(line,'span','unit',current.unit);
      field.oninput=()=>field.removeAttribute('aria-invalid');
      const submit=item(line,'button','go','Проверить');
      submit.type='submit';
      // Some phone number pads have no sign key or fraction bar.
      if([6,7,9,11,13,22].includes(n)) {
        const keys=item(form,'div','keys');
        for(const sign of n===6?['/']:['−']) {
          const key=button(keys,sign,()=>{
            if(sign==='/') field.setRangeText('/',field.selectionStart,field.selectionEnd,'end');
            else field.value=/^[−-]/.test(field.value)?field.value.slice(1):'−'+field.value;
            field.focus({preventScroll:true});
            field.removeAttribute('aria-invalid');
          },'key');
          key.setAttribute('aria-label',sign==='/'?'Ввести дробную черту':'Сменить знак');
        }
      }
      form.onsubmit=e=>{
        e.preventDefault();
        const value=field.value.length<=38?rational(field.value):null;
        if (!value) {
          feedback(field.value.trim()?'Введи одно число или дробь с ненулевым знаменателем.':'Введи ответ.','incorrect');
          field.focus({preventScroll:true});
          return;
        }
        const wrong=Object.entries(current.errors).find(([k])=>match(value,k));
        check(match(value,current.a),wrong?.[1]||'Проверь вычисления. '+current.hint);
      };
    }
    const note=item(main,'div','message');
    note.id='reason';
    note.setAttribute('role','status');
    const tools=item(main,'div','tools');
    const help=button(tools,'Подсказка',()=>{
      usedHelp=true;
      if(solo) {
        mode='learn';
        step=0;
        render();
      } else {
        feedback(current.hint,'hint');
        help.textContent='Показать этот шаг';
        help.onclick=()=>complete(true);
      }
    });
    if(solo) help.textContent='Разобрать по шагам';
    if(!solo && !step && !usedHelp) {
      const skip=button(tools,'Решить самостоятельно',()=>launch(true,usedHelp||tries>0));
      skip.title='Перейти к задаче без промежуточных вопросов';
    }
    function complete(revealed) {
      locked=true;
      const end=solo || step===t.steps.length-1;
      const caption=revealed?'Разбор шага':solo?(tries?'Верно после исправления':'Решено самостоятельно'):'Верно';
      form.remove();
      tools.replaceChildren();
      model.innerHTML=t.draw(solo?t.steps.length:step+1);
      const result=current.choices?current.a:shown(current.a)+(current.unit?' '+current.unit:'');
      const showResult=solo||revealed||!current.choices;
      feedback(`<strong>${caption}${showResult?' · '+result:''}</strong><p>${current.why}</p>`,revealed?'hint':'success');
      if (solo) {
        const detail=document.createElement('details');
        detail.className='past';
        item(detail,'summary','','Всё решение');
        for(const s of t.steps) item(detail,'p','',s.why);
        tools.before(detail);
      }
      if(end && !solo) item(tools,'p','tip',usedHelp||tries?'Теперь попробуй похожую задачу без помощи.':'Проверь себя на другом примере.');
      const next=button(tools,end?(solo?'Ещё пример':'Решить самостоятельно'):'Следующий шаг',()=>{
        if(end) launch(true,true);
        else {step++; render();}
      },'go');
      if(end) {
        if (n<5) {
          const follow=item(tools,'a','plain','Дальше по плану · №'+(n+1));
          follow.href=location.pathname+'?lesson='+(n+1);
        }
        if (n<=5) {
          const more=item(tools,'a','plain','Задачи об участках');
          more.href='/trainers/oge-1-5-trainers/practice-1-5-land-plots.html';
        } else button(tools,'Полная тренировка',()=>dialog.close());
      }
      if (solo) button(tools,'Разобрать другой пример',()=>launch(false,true));
      next.focus({preventScroll:true});
      reveal(tools);
    }
    if(dialog.open) focus(title);
  }
  dialog.addEventListener('close',()=>{
    host.remove();
    if(location.search==='?lesson='+n) {
      try {history.replaceState(history.state,'',location.pathname+location.hash);} catch {}
    }
  },{once:true});
  render();
  dialog.showModal();
  focus(root.getElementById('lesson-title'));
}
