/* The lesson state is local to this tab. The two hash destinations are also
   entry points from the skills atlas. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const problem = $('problem');
  function make(tag, text, className) {
    const el = document.createElement(tag);
    if (text != null) el.textContent = text;
    if (className) el.className = className;
    return el;
  }
  function heading(stage,title) {
    const label=make('p',stage,'phase'), h=make('h2',title);
    h.id='question';
    h.tabIndex=-1;
    problem.replaceChildren(label,h);
    return h;
  }
  function action(text,callback) {
    const button=make('button',text,'primary');
    button.type='button';
    button.addEventListener('click',callback);
    return button;
  }
  function resetFeedback() {
    let region=$('lab-feedback');
    if (!region) {
      region=make('div',null,'feedback');
      region.id='lab-feedback';
      region.setAttribute('role','status');
      problem.append(region);
    }
    region.className='feedback';
    region.textContent='';
    return region;
  }
  function status(text,ok=false) {
    const region=$('lab-feedback');
    region.className='feedback'+(ok?' ok':'');
    region.textContent=text;
  }
  function numberField(label,name,value,negative=false) {
    const parent=make('label',null,'field');
    parent.append(make('span',label));
    const input=make('input',null,'numeric');
    input.type='text';
    input.inputMode=negative?'text':'numeric';
    input.autocomplete='off';
    input.id='lab-'+name;
    input.name=name;
    input.maxLength=32;
    input.value=value||'';
    parent.append(input);
    return parent;
  }
  const rules = window.MathExamVisualLab;
  const states = {
    witness:{round:0,raw:'',judgment:null,proof:false},
    growth:{round:0,step:'differences',drafts:[],prediction:'',change:'',finished:false}
  };
  let mode;
  function nextButton(label,callback) {
    const bar=make('div',null,'actions');
    const button=action(label,()=>{callback(); render(true);});
    button.id='lab-next';
    bar.append(button);
    problem.append(bar);
  }
  function sendForm(form,label,submit) {
    const buttons=make('div',null,'actions');
    const button=make('button',label,'primary');
    button.type='submit';
    buttons.append(button);
    form.append(buttons);
    form.addEventListener('submit',event=>{event.preventDefault(); submit();});
    problem.append(form);
    resetFeedback();
  }
  function truthRow(label,text,truth) {
    const row=make('div',null,'logic-row');
    row.append(make('span',label,'logic-label'));
    if (text) row.append(make('strong',text),make('small',truth?'Выполнено':'Не выполнено',truth?'yes':'no'));
    return row;
  }
  function judgment(figure,q,result) {
    const tested = result && typeof result.x === 'number';
    figure.replaceChildren(
      truthRow(q.premise.label,tested ? q.premise.show(result.x) : '',tested && result.p),
      truthRow(q.conclusion.label,tested ? q.conclusion.show(result.x) : '',tested && result.q)
    );
  }
  const witnessFeedback = {
    integer:'Введите одно целое число.',
    premise:'У этого числа не выполнено условие утверждения. Попробуйте другое.',
    supports:'Для этого числа и условие, и вывод верны. Продолжите поиск.',
    witness:'Условие выполнено, а вывод ложен. Вашего примера достаточно, чтобы опровергнуть утверждение.'
  };
  function proof(s) {
    heading('Свидетель · Проверка рассуждения','Всегда ли число после нечётного чётно?');
    problem.append(make('p','Выберите обоснование для всех нечётных целых чисел.','prompt'));
    const form=make('form',null,'lab-form');
    const group=make('fieldset',null,'proof-options');
    group.append(make('legend','Обоснование','sr-only'));
    ['После 5 идёт 6, а 6 чётно.','Любое нечётное число можно записать как 2k + 1. Следующее равно 2(k + 1), где k — целое.','После некоторых чётных чисел идут нечётные.'].forEach((text,i)=>{
      const label=make('label'), choice=make('input');
      choice.type='radio'; choice.name='proof'; choice.value=String(i);
      label.append(choice,make('span',text)); group.append(label);
    });
    form.append(group);
    sendForm(form,'Проверить обоснование',()=>{
      const selected=form.querySelector('input:checked');
      if (!selected) return status('Выберите одно обоснование.');
      if (selected.value!=='1') return status('Объясните, почему результат делится на 2 для любого целого k.');
      s.proof=true; render(); $('lab-next').focus();
    });
    if (s.proof) {
      form.hidden=true;
      problem.insertBefore(make('p','Если нечётное число равно 2k + 1, то следующее равно 2(k + 1). Это чётное число при любом целом k.','prompt'),form);
      status('Утверждение доказано для всех нечётных целых чисел.',true);
      nextButton('К самостоятельной задаче',()=>{s.round=2;s.raw='';s.judgment=null;});
    }
  }
  function witness(s) {
    if (s.round===1) return proof(s);
    const solo=s.round===2,q=rules.witness[solo?1:0],r=s.judgment;
    heading(solo?'Свидетель · Самостоятельная задача':'Свидетель · Поиск контрпримера',q.statement);
    problem.append(make('p','Найдите целое число от '+rules.display(q.min)+' до '+rules.display(q.max)+' включительно, которое опровергает утверждение.','prompt'));
    const figure=make('div',null,'figure logic'); judgment(figure,q,r); problem.append(figure);
    const form=make('form',null,'lab-form');
    const label=numberField('Ваше число','witness',s.raw,true),input=label.querySelector('input');
    input.oninput=()=>{s.raw=input.value;s.judgment=null;judgment(figure,q,null);status('');};
    form.append(label);
    sendForm(form,'Проверить число',()=>{
      s.raw=input.value;s.judgment=q.checkAnswer(s.raw);
      if (s.judgment.kind==='witness') {
        render(); $('lab-next').focus(); return;
      }
      judgment(figure,q,s.judgment);status(s.judgment.kind==='domain'?'Число должно находиться в указанном диапазоне.':witnessFeedback[s.judgment.kind]);
    });
    if (r) status(r.kind==='domain'?'Число должно находиться в указанном диапазоне.':witnessFeedback[r.kind],r.kind==='witness');
    if (r?.kind==='witness') {
      form.hidden=true;
      if (solo) problem.insertBefore(make('p','Самостоятельная задача решена.','phase'),figure);
      nextButton(solo?'Открыть «Рост»':'Проверить верное утверждение',()=>{
        if (solo) changeLab('growth'); else s.round=1;
      });
    }
  }
  function growthTable(q,s,editing) {
    const table=make('table',null,'differences'),head=table.createTHead().insertRow();
    table.createCaption().textContent='Числа и первые разности';
    ['Шаг n','Количество','Прирост'].forEach(t=>{const th=make('th',t);th.scope='col';head.append(th);});
    const body=table.createTBody();
    q.shown.forEach((n,i)=>{
      const row=body.insertRow(), index=make('th',String(i+1));index.scope='row';
      row.append(index);row.insertCell().textContent=String(n);
      const cell=row.insertCell();
      if (!i) {cell.textContent='—';return;}
      if (!editing) {cell.textContent=s.drafts[i-1];return;}
      const label=numberField('Прирост от шага '+i+' к шагу '+(i+1),'diff-'+i,s.drafts[i-1]);
      label.firstElementChild.className='sr-only';
      label.querySelector('input').oninput=event=>{s.drafts[i-1]=event.target.value;status('');};
      cell.append(label);
    });
    return table;
  }
  function growth(s) {
    const solo=s.round===1,q=rules.growth[s.round];
    const stage=solo?'Рост · Самостоятельная задача':'Рост · Исследование';
    const headingText = s.finished ? 'Самостоятельная задача решена' : s.step==='differences' ? 'Как меняется количество?' : s.step==='change' ? 'Как меняются сами приросты?' : 'Сколько будет на пятом шаге?';
    heading(stage,headingText);
    problem.append(make('p',q.description,'prompt'));
    const form=make('form',null,'lab-form'), editing=s.step==='differences';
    const table=growthTable(q,s,editing);
    if (s.finished) {
      problem.append(table,make('p','Ваш прогноз для пятого шага — '+s.prediction+'. Формула прямоугольника даёт 5 · 6 = 30.','feedback ok'));
      nextButton('К «Свидетелю»',()=>{changeLab('witness');});
      return;
    }
    if (editing) {
      form.append(make('p',solo?'Впишите три прироста в таблицу.':'Впишите три прироста. Вычитайте предыдущее число из нового.','prompt'),table);
      sendForm(form,'Проверить приросты',()=>{
        if (!q.checkDifferences(s.drafts)) return status('Проверьте все три строки. В каждой ячейке нужен прирост за один шаг.');
        s.step=solo?'change':'predict';render(true);
      });
      return;
    }
    problem.append(table);
    if (!solo) problem.append(make('p','Приросты равны 7, 19 и 37. От первого ко второму прибавилось 12, от второго к третьему — 18. Для прогноза используйте устройство куба.','prompt'));
    if (s.step==='change') {
      const field=numberField('На сколько увеличивается прирост в этих строках?','change',s.change);
      field.querySelector('input').oninput=event=>{s.change=event.target.value;status('');};form.append(field);
      sendForm(form,'Проверить',()=>{
        if (rules.integer(s.change)!==2) return status('Сравните соседние приросты в последнем столбце.');
        s.step='predict';render(true);
      });
      return;
    }
    const label=numberField('Количество на шаге 5','prediction',s.prediction);
    label.querySelector('input').oninput=event=>{s.prediction=event.target.value;status('');};form.append(label);
    function finish() {
      form.hidden=true;
      status('Верный прогноз. Куб с ребром 5 содержит 5 · 5 · 5 = 125 единичных кубиков. Несколько значений допускают разные продолжения. Здесь продолжение задаёт форма куба.',true);
      nextButton('К самостоятельной задаче',()=>{s.round=1;s.step='differences';s.drafts=[];s.prediction='';s.change='';});
    }
    sendForm(form,'Проверить прогноз',()=>{
      if (!q.checkPrediction(s.prediction)) return status('Прогноз не совпал с заданным правилом. Проверьте вычисление для n = 5.');
      if (solo) {s.finished=true;render(true);} else {s.step='solved';finish();$('lab-next').focus();}
    });
    if (s.step==='solved') finish();
  }
  function render(focus=false) {
    document.querySelectorAll('[data-lab]').forEach(a=>{
      if(a.dataset.lab===mode) a.setAttribute('aria-current','page'); else a.removeAttribute('aria-current');
    });
    if(mode==='growth') growth(states.growth); else witness(states.witness);
    if(focus) $('question').focus({preventScroll:true});
  }
  function changeLab(next) {
    mode=next;
    if (location.protocol!=='about:') location.hash=next;
  }
  function navigate(focus=false) {
    const hash=location.hash.slice(1);
    const next=hash==='witness'||hash==='growth' ? hash : mode || (document.documentElement.dataset.initialLab==='growth'?'growth':'witness');
    if(focus && next===mode) return;
    mode=next;render(focus);
  }
  if (location.protocol==='about:') document.querySelectorAll('[data-lab]').forEach(link=>{
    link.addEventListener('click',event=>{event.preventDefault();changeLab(link.dataset.lab);render(true);});
  });
  window.addEventListener('hashchange',()=>navigate(true));
  navigate();
})();
