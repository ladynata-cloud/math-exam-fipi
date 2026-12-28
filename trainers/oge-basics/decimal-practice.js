// This page uses the same practice state, task generator, chapter menu,
// contextual help, and checkpoint as the other OGE basics pages.
// The frozen editions and the managed cabinet retain their own renderers.
(function(){
  'use strict';
  const api=window.__trainerDebug;
  if(!api||window.MathExamRemediationManaged||window.MathExamBookEdition)return;
  const {SPEC,makePracticeTask}=api;
  const OWN=SPEC.storageKey,SHARED='mathExamCourseProgress.v1';
  const qs=s=>document.querySelector(s);
  const fmtDec=n=>String(n/100).replace('.',',');
  const esc=value=>{const span=document.createElement('span');span.textContent=value;return span.innerHTML};
  let state=api.state();
  const labels=['целые','десятые','сотые'];
  const parts=n=>[Math.floor(n/100),Math.floor(n/10)%10,n%10];
  const fixed=n=>Math.floor(n/100)+','+String(n%100).padStart(2,'0');
  const count=n=>Number.isSafeInteger(n)&&n>=0;
  const firstExamples=[[240,135,'add'],[582,130,'sub'],[485,276,'add'],[520,137,'sub'],[600,245,'sub'],
    [750,286,'sub',true],[175,240,'add',true]];

  function decimalTask(a,b,skill,story=false){
    const add=skill==='add', sign=add?'+':'−', total=add?a+b:a-b;
    const prompt=story?(add?
      `Для двух бантиков взяли ленты длиной ${fmtDec(a)} м и ${fmtDec(b)} м. Сколько метров ленты взяли всего?`:
      `Было ${fmtDec(a)} м ленты. На бант ушло ${fmtDec(b)} м. Сколько метров осталось?`):`Вычислите: <strong>${fmtDec(a)} ${sign} ${fmtDec(b)}</strong>`;
    const sparse=[a,b].find(n=>n%10===0);
    const hint1=story?(add?'Нужна общая длина двух лент. Она больше или меньше каждой из них?':'После того как отрезали ленту, длина стала больше или меньше? Выбери знак действия.'):sparse!==undefined
      ? `Запиши ${fmtDec(sparse)} с двумя знаками после запятой. Где поставить ноль, чтобы значение сохранилось?`
      : `Поставь ${fmtDec(b)} под ${fmtDec(a)} так, чтобы запятые совпали. Какие две цифры окажутся в столбце сотых?`;
    const solution=`${fixed(a)} ${sign} ${fixed(b)}. Считаем в сотых: ${a} ${sign} ${b} = ${total}. Отделяем две цифры справа: <strong>${fixed(total)}</strong>.`;
    return {a,b,skill,sign,total,story,kind:'input',label:story?'Задача о ленте · ответ в метрах':add?'Сложение десятичных':'Вычитание десятичных',
      prompt,answer:total/100,hint1,solution};
  }
  // Match the places in the original numbers as well as both transfers.
  // A borrow through zero needs a whole first, even when the tenths below
  // are zero. The story keeps the same question, with different lengths.
  function similarDecimal(t){
    const {a,b,skill,story}=t;
    const index=firstExamples.findIndex(([x,y,op])=>x===a&&y===b&&op===skill);
    const pairs=[[370,214],[764,240],[397,285],[730,258],[800,367],[640,275],[285,340]];
    if(index>=0)return decimalTask(...pairs[index],skill,story);
    const transfers=(x,y,base)=>skill==='add'?x%base+y%base>=base:x%base<y%base;
    const nearby=n=>[1,-1,2,-2,10,-10,20,-20,0].map(d=>n+d).filter(m=>m>0&&m<=3000&&
      Math.floor(m/100)===Math.floor(n/100)&&(m%10===0)===(n%10===0)&&
      (parts(m)[1]===0)===(parts(n)[1]===0));
    for(const x of nearby(a))for(const y of nearby(b)){
      if(skill==='sub'&&x<=y)continue;
      if((skill==='add'?x+y:x-y)===t.total)continue;
      if([10,100].every(base=>transfers(x,y,base)===transfers(a,b,base)))return decimalTask(x,y,skill,story);
    }
    // Whole numbers and some boundary cases have no neighbouring digits.
    const [x,y]=a<=2900?[a+100,b]:b>100?[a,b-100]:[a-100,b];
    return decimalTask(x,y,skill,story);
  }
  function fromBank(source){
    const [a,b]=source.prompt.match(/\d+(?:,\d+)?/g).map(s=>Math.round(Number(s.replace(',','.'))*100));
    return decimalTask(a,b,source.skill);
  }

  const randomDecimal=()=>fromBank(makePracticeTask());

  // A near miss is not exact. Preserve equivalent ordinary fractions and
  // distinguish a malformed entry from a mathematical error.
  function readDecimal(raw,answer){
    const s=String(raw).trim().replace('−','-').replace(',','.');
    if(!s)return {error:'Впиши ответ в поле.'};
    const fraction=/^([+-]?\d+)\s*\/\s*([+-]?\d+)$/.exec(s);
    const decimal=/^([+-]?\d+)(?:\.(\d+))?$/.exec(s);
    if(s.length>60||(!decimal&&!fraction))return {error:'Введи одно число. Запятую или точку ставь между цифрами, например 0,08.'};
    const n=fraction?BigInt(fraction[1]):BigInt(decimal[1]+(decimal[2]||''));
    const d=fraction?BigInt(fraction[2]):10n**BigInt(decimal[2]?.length||0);
    if(!d)return {error:'Знаменатель не может быть нулём. Проверь нижнее число дроби.'};
    return {ok:n*100n===BigInt(Math.round(answer*100))*d, value:Number(n)/Number(d),
      excess:(n*100n)%d!==0n};
  }
  function misplaced(t,cents){
    return [t.a,t.b].find((n,i)=>n%10===0&&n%100!==0&&
      t.total-cents===(i===1&&t.skill==='sub'?-1:1)*9*parts(n)[1]);
  }
  function diagnose(t,raw){
    const {a,b,skill,sign,total}=t, {value,excess}=readDecimal(raw,t.answer);
    const cents=Math.round(value*100), add=skill==='add';
    if(excess)return 'В обоих числах не больше двух знаков после запятой. Пересчитай сотые, не округляя ответ.';
    if(cents===(add?a-b:a+b)||add&&cents===b-a)
      return `Сравни свой ответ с ${fmtDec(a)}. При знаке ${sign} и втором числе ${fmtDec(b)} результат должен быть ${add?'больше':'меньше'} первого числа. Проверь знак действия.`;
    if([10,100].some(f=>cents===total*f||cents*f===total))
      return `Проверь место запятой. Запиши ${fixed(a)} и под ним ${fixed(b)}. Куда попадёт запятая в ответе?`;
    const padded=misplaced(t,cents);
    if(padded!==undefined)
      return `У числа ${fmtDec(padded)} цифра ${parts(padded)[1]} обозначает десятые. Допиши ноль справа от неё и пересчитай сотые.`;
    if(cents<0)return `Сравни ${fixed(a)} и ${fixed(b)}. Может ли ${fmtDec(a)} ${sign} ${fmtDec(b)} быть меньше нуля?`;
    if(!add){
      const top=parts(a),bottom=parts(b);
      const bySize=top.reduce((sum,n,i)=>sum+Math.abs(n-bottom[i])*[100,10,1][i],0);
      if(cents===bySize&&cents!==total){
        const place=top[2]<bottom[2]?'сотых':'десятых';
        return `В столбце ${place} сверху меньше, чем снизу. Сохрани порядок чисел. Разменяй одну единицу старшего разряда.`;
      }
    }
    const digit=parts(cents), correct=parts(total);
    const col=[2,1,0].find(i=>digit[i]!==correct[i]);
    if(col==null)return 'Проверь количество целых. В ответе запиши число без округления.';
    const step=columnStep(t,col);
    const start=col===2?'Начни с сотых.':col===1?'Сотые совпали. Проверь десятые.':'Дробная часть совпала. Проверь целые.';
    if(add&&step.carry&&digit[col]===(col===0?step.value-1:(step.value-1)%10))
      return `${start} ${step.note} Прибавь к сумме ещё единицу, которую перенесли справа.`;
    return `${start} ${step.note} Сколько будет ${step.expr}?`;
  }

  // Work from right to left. If the tenths are zero, break a whole first.
  function columnStep(t,col){
    const upper=parts(t.a), lower=parts(t.b), result=['?','?','?'];
    let carry=0;
    for(let i=2;i>=col;i--){
      let note='', expr;
      if(t.skill==='add'){
        if(carry)note=i===1?'Из 10 сотых получилась ещё одна десятая.':'Из 10 десятых получилось ещё одно целое.';
        expr=upper[i]+' + '+lower[i]+(carry?' + 1':'');
      }else{
        if(upper[i]<lower[i]){
          if(i===2){
            if(!upper[1]){upper[0]--;upper[1]=10;note='Разменяй 1 целое на 10 десятых. ';}
            note+='Разменяй 1 десятую на 10 сотых.';
          }else note='Разменяй 1 целое на 10 десятых.';
          upper[i-1]--;upper[i]+=10;
        }else if(upper[i]!==parts(t.a)[i]){
          note=`После размена в верхней строке осталось ${upper[i]} в этом разряде.`;
        }
        expr=upper[i]+' − '+lower[i];
      }
      const value=t.skill==='add'?upper[i]+lower[i]+carry:upper[i]-lower[i];
      if(i===col)return {upper,lower,result,expr,value,note,carry};
      carry=value>=10?1:0;
      result[i]=value%10;
    }
  }
  // Reconstruct one exchange at a time from the neighbouring column.
  // For addition the right column has already been solved. For subtraction
  // both rows represent the same minuend, before and after each exchange.
  function exchanges(t,col,step){
    const previous=col===2?null:columnStep(t,col+1);
    const unit=['целое','десятую'],many=['целых','десятых','сотых'];
    if(t.skill==='add'){
      if(!step.carry)return [];
      const before=['—','—','—'],after=before.slice(),i=col+1;
      before[i]=previous.value;
      after[i]=previous.value%10;
      after[col]='+1';
      return [{before,after,unknown:i,
        question:`Из 10 ${many[i]} получили 1 ${unit[col]}. Сколько ${many[i]} осталось?`,
        retry:`Перенесли целый десяток. Вычти 10 из ${before[i]}.`}];
    }
    const work=previous?previous.upper:parts(t.a),moves=[];
    function change(from,findRest){
      const before=work.slice(),to=from+1;
      work[from]--;
      work[to]+=10;
      const question=findRest?'Одну десятую разменяли на сотые. Сколько десятых осталось?':
        `Разменяй 1 ${unit[from]}. Сколько ${many[to]} стало всего?`;
      const retry=findRest?'Из числа десятых вычти одну.':
        before[to]?`Уже было ${before[to]}. Прибавь ещё 10 после размена.`:'Пересчитай равные части на полоске справа.';
      moves.push({before,after:work.slice(),unknown:findRest?from:to,question,retry});
    }
    if(col>0&&work[col]<step.lower[col]){
      const throughZero=col===2&&work[1]===0;
      if(throughZero)change(0,false);
      change(col-1,throughZero);
    }
    return moves;
  }
  function grid(upper,lower,result,sign,col=-1,carry=0){
    const separator=upper[1]>=10||upper[2]>=10?'':',';
    const row=(key,digits,tag='td')=>`<tr><${tag}>${key}</${tag}>${digits.map((n,i)=>
      `<${tag}${i===col?' class="dc-current"':''}>${i===col&&tag==='td'&&digits===upper&&carry?'<sup>+1</sup>':''}${n}</${tag}>${i===0?'<'+tag+'>'+separator+'</'+tag+'>':''}`).join('')}</tr>`;
    return `<table class="dc-table" aria-label="Вычисление по разрядам">${row('',labels,'th')}${row('',upper)}${row(sign,lower)}${row('=',result)}</table>`;
  }
  // Compare just the fractional parts. In each square one column is a
  // tenth and one cell is a hundredth. Both squares depict the same unit.
  function comparePlaces(box,n){
    if(n===undefined)return;
    const tenths=parts(n)[1],small=n-9*tenths;
    const square=(number,w,h)=>`<span>${fmtDec(number)}
      <span class="dc-square"><span style="width:${w}%;height:${h}%"></span></span></span>`;
    box.insertAdjacentHTML('beforeend',`<span class="dc-compare" role="img"
      aria-label="Дробные части чисел. У ${fmtDec(n)} число закрашенных столбцов равно ${tenths}, у ${fmtDec(small)} столько же отдельных клеток.">
      <span>Дробные части чисел</span>${square(n,10*tenths,100)}${square(small,10,10*tenths)}</span>`);
  }
  function offerExchange(panel,t,col,step){
    const moves=exchanges(t,col,step);
    if(!moves.length)return;
    const add=t.skill==='add';
    const detail=document.createElement('details');
    detail.id='dcTrade';
    detail.innerHTML=`<summary>${add?'Откуда взялась ещё единица?':moves.length===2?'Как разменять через ноль?':'Как разменять?'}</summary>
      <div class="dc-exchange"></div>`;
    panel.prepend(detail);
    const box=detail.querySelector('.dc-exchange');
    let current=0;
    function draw(){
      const {before,after,unknown,question,retry}=moves[current];
      const row=(name,values,hide)=>`<tr><th scope="row">${name}</th>${values.map((n,i)=>
        `<td class="${hide&&i===unknown?'dc-current':''}">${hide&&i===unknown?'?':n}</td>`).join('')}</tr>`;
      const flow=['<span></span>','<span class="dc-tens"></span>'];
      if(add)flow.reverse();
      box.innerHTML=`<div class="dc-flow" aria-hidden="true">${flow.join(' → ')}</div>
        <table class="dc-table"><tr><th></th>${labels.map(l=>`<th scope="col">${l}</th>`).join('')}</tr>
          ${row('Было',before,false)}${row('Стало',after,true)}</table>
        <p id="dcTradeQuestion"><b>${moves.length>1?(current+1)+' из 2. ':''}${question}</b></p>
        <div class="input-row"><input id="dcTradeValue" aria-labelledby="dcTradeQuestion" inputmode="numeric" maxlength="3" autocomplete="off">
          <button type="button" class="btn primary small">Проверить</button></div>
        <p aria-live="polite"></p>`;
      const input=box.querySelector('input'),reply=box.querySelector('[aria-live]');
      input.dataset.hint=retry;
      const check=()=>{
        if(!/^\d+$/.test(input.value.trim())){reply.textContent='Введи целое число.';input.focus();return}
        if(Number(input.value)!==after[unknown]){reply.textContent=retry;input.select();return}
        if(++current<moves.length){draw();return}
        current=0;
        detail.open=false;
        box.replaceChildren();
        const message=panel.querySelector('[role=status]');
        message.className='dc-ok';
        message.textContent=add?'Перенос верный. Учти дополнительную единицу.':'Размен верный. Теперь вычти нижнее число из верхнего.';
        qs('#dcValue').focus();
      };
      box.querySelector('button').onclick=check;
      input.onkeydown=e=>{if(e.key==='Enter'&&!e.repeat&&!e.isComposing){e.preventDefault();check()}};
      describeStep();
      focusStep(input);
    }
    detail.ontoggle=()=>{
      if(!detail.isConnected)return;
      if(detail.open&&!box.children.length)draw();
      else if(!panel.hidden)describeStep();
    };
  }
  // The help panel and the working area are separate. Keep the instruction
  // in the panel in sync with the action that receives keyboard focus.
  const shortOperand=t=>[t.a,t.b].find(n=>n%10===0&&n%100!==0);
  function describeStep(){
    const t=state.current, i=state.column;
    const short=shortOperand(t);
    const hint=document.createElement('div');
    hint.className='hint';hint.dataset.h='2';
    if(qs('#dcTrade[open] #dcTradeValue'))hint.textContent='Сравни строки «Было» и «Стало». Впиши число вместо вопросительного знака.';
    else if(i===4)hint.textContent='Что нужно найти в задаче о лентах — общую длину или остаток? Выбери действие.';
    else if(i===3)hint.textContent=short===undefined?
      `Совмести запятые в числах ${fmtDec(t.a)} и ${fmtDec(t.b)}. Выбери, как расположить сотые.`:
      `Выбери запись для ${fmtDec(short)}. Цифра ${parts(short)[1]} должна остаться в разряде десятых.`;
    else if(i>=0)hint.textContent=`Сейчас считаем ${labels[i]}. Вычисли ${columnStep(t,i).expr} и впиши результат под таблицей.`;
    else hint.textContent='Перепиши нижнюю строку таблицы в поле «Ответ» и нажми «Проверить».';
    qs('#hintStack').replaceChildren(hint);
  }
  function focusStep(target){
    const panel=qs('#decimalSteps'), hint=qs('#hintStack [data-h="2"]');
    target.focus({preventScroll:true});
    panel.scrollIntoView?.({block:'center',behavior:'instant'});
    if(hint?.offsetHeight&&panel.contains(target)&&
        panel.getBoundingClientRect().bottom-hint.getBoundingClientRect().top<=window.innerHeight-16){
      hint.scrollIntoView?.({block:'nearest',behavior:'instant'});
    }
    target.scrollIntoView?.({block:'nearest',behavior:'instant'});
  }
  function setStepsVisible(open){
    qs('#decimalSteps').hidden=!open;
    qs('#showSteps').textContent=open?'К ответу':'По шагам';
    qs('#showSteps').setAttribute('aria-expanded',String(open));
    if(open)describeStep();
    else qs('#hintStack [data-h="2"]')?.remove();
  }
  function drawStep(){
    const panel=qs('#decimalSteps'), t=state.current, i=state.column;
    setStepsVisible(true);
    if(i===4){
      panel.innerHTML=`<p id="dcQuestion"><b>${t.prompt}</b></p><div class="actions" role="group" aria-labelledby="dcQuestion"><button class="btn secondary" data-op="add">Сложить длины</button><button class="btn secondary" data-op="sub">Вычесть одну длину из другой</button></div><p role="status"></p>`;
      panel.querySelectorAll('button').forEach(button=>button.onclick=()=>{
        if(button.dataset.op===t.skill){state.column--;save();drawStep();return}
        panel.querySelector('[role="status"]').textContent=t.hint1;
        focusStep(button);
      });
      focusStep(panel.querySelector('button'));
      return;
    }
    if(i===3){
      const short=shortOperand(t);
      const correct=short===undefined?'Сотые под сотыми':fixed(short);
      const wrong=short===undefined?'Сотые под десятыми':fixed(short-9*parts(short)[1]);
      const choices=(t.a+t.b)%2?[wrong,correct]:[correct,wrong];
      panel.innerHTML=`${t.story||short===undefined?'<p>'+fmtDec(t.a)+' '+t.sign+' '+fmtDec(t.b)+'</p>':''}<p id="dcQuestion"><b>${short===undefined?'Как совместить разряды в столбике?':'Как записать '+fmtDec(short)+' с двумя знаками после запятой?'}</b></p>
        <div class="actions" role="group" aria-labelledby="dcQuestion">${choices.map(c=>`<button type="button" class="btn secondary">${c}</button>`).join('')}</div><p role="status"></p>`;
      panel.querySelectorAll('button').forEach(button=>button.onclick=()=>{
        if(button.textContent===correct){state.column--;save();drawStep();return}
        const feedback=panel.querySelector('[role="status"]');
        feedback.textContent=short===undefined?
          'Сотая в 10 раз меньше десятой. Совмести запятые и выбери части одинакового размера.':
          `В ${wrong} цифра ${parts(short)[1]} стоит на месте сотых. В числе ${fmtDec(short)} это десятые. Сохрани её на первом месте после запятой.`;
        if(short!==undefined)comparePlaces(feedback,short);
        else if(!panel.querySelector('table'))
          feedback.insertAdjacentHTML('afterend',grid(parts(t.a),parts(t.b),['?','?','?'],t.sign,2));
        focusStep(button);
      });
      focusStep(panel.querySelector('button'));
      return;
    }
    if(i<0){
      panel.innerHTML=grid(parts(t.a),parts(t.b),parts(t.total),t.sign)+'<p>Прочитай нижнюю строку и запиши ответ. Последний ноль после запятой можно опустить, если он есть.</p>';
      focusStep(qs('#practiceAnswer input'));
      return;
    }
    const step=columnStep(t,i);
    const explain=i===2?'Десятые стоят сразу за запятой, сотые — на втором месте. Считай справа налево.':'';
    panel.innerHTML=`<div class="dc-column"><p>${explain} ${step.note}</p>${grid(step.upper,step.lower,step.result,t.sign,i,step.carry)}
      <label for="dcValue"><b>${labels[i]} · ${step.expr} = ?</b></label>
      <div class="input-row"><input id="dcValue" inputmode="numeric" maxlength="3" autocomplete="off">
      <button class="btn primary small" type="button">Проверить шаг</button>
      <button class="btn secondary small" type="button">← Назад</button></div><p role="status"></p></div>`;
    const field=qs('#dcValue'), [check,back]=panel.querySelectorAll('button');
    back.onclick=()=>{state.column++;save();drawStep()};
    check.onclick=()=>{
      const status=panel.querySelector('[role="status"]');
      status.className='';
      if(!/^\d+$/.test(field.value.trim())){status.textContent='Впиши целое число для этого столбца.';focusStep(field);return}
      const answer=Number(field.value);
      if(answer===step.value){state.column--;save();drawStep();return}
      if(step.carry&&answer===step.value-1)status.textContent='Ты сложил две цифры. Добавь ещё 1, которую перенесли справа.';
      else if(step.value>=10&&answer===step.value%10)status.textContent='Последняя цифра верна. Пока впиши всю сумму, вместе с десятком.';
      else if(t.skill==='sub')status.textContent=`Для проверки прибавь ${step.lower[i]} к своему числу. Должно получиться ${step.upper[i]}. Попробуй ещё раз.`;
      else status.textContent=`Начни с ${step.upper[i]} и прибавь ${step.lower[i]}${step.carry?', затем добавь ещё 1':''}. Запиши всю сумму.`;
      focusStep(field);
      field.select();
    };
    field.onkeydown=e=>{if(e.key==='Enter'&&!e.repeat&&!e.isComposing){e.preventDefault();check.click()}};
    offerExchange(panel,t,i,step);
    focusStep(field);
  }


  function restoreDraft(){
      const p=state.pending;
      if(!p||!count(p.a)||!count(p.b)||!p.a||!p.b||p.a>3000||p.b>3000||
          !['add','sub'].includes(p.skill)||p.skill==='sub'&&p.b>p.a)return;
      state.current=decimalTask(p.a,p.b,p.skill,p.story===true&&p.a!==p.b);
      state.draft=typeof p.draft==='string'?p.draft.slice(0,60):'';
      state.attempts=count(p.attempts)?p.attempts:0;
      state.current.checked=p.checked===true&&state.attempts>0;
      state.help=count(p.help)?Math.min(p.help,2):0;
      if(state.help===2&&Number.isInteger(p.column)&&p.column>=-1&&p.column<=(state.current.story?4:3))state.column=p.column;
  }
  function save(){
    const t=state.current;
    const pending=t&&!t.finished?{a:t.a,b:t.b,skill:t.skill,story:t.story,draft:state.draft,checked:t.checked===true,attempts:state.attempts,help:state.help,column:state.column}:null;
    state.pending=pending;
    const safe={...state,current:null,check:null,route:'home'};
    delete safe.draft;
    try{localStorage.setItem(OWN,JSON.stringify(safe))}catch(e){}
    try{const d=JSON.parse(localStorage.getItem(SHARED)||'{}');d[SPEC.topicId]={...(d[SPEC.topicId]||{}),solved:state.best,total:5,independent:state.independent,best:state.best,lastCheck:state.lastCheck,updatedAt:new Date().toISOString()};localStorage.setItem(SHARED,JSON.stringify(d))}catch(e){}
  }

  // Let the native lesson renderer handle its own navigation and progress.
  // Improve the worked example, the model and the explanation for each choice.
  const lessons=SPEC.lessons;
  lessons[0].question.options[0].explain='7 стоит слева от запятой. Найди первую цифру справа.';
  lessons[0].question.options[2].explain='8 обозначает сотые. Какая цифра сразу перед ней?';
  lessons[1].question.options[0].explain='При таком выравнивании 7 десятых окажутся под 4 сотыми. Совмести одинаковые разряды.';
  lessons[4].question.options[1].explain='83 больше, чем 14,2. Что произойдёт с числом при вычитании 5,9?';
  lessons[4].question.options[2].explain='14,2 больше 14, а 5,9 меньше 6. Сравни ответ с разностью 14 и 6.';
  lessons[1].html=grid([12,4,0],[3,2,7],[15,6,7],'+')+'<p>4 десятых стоят над 2 десятыми. Справа есть место для сотых, поэтому 12,4 записали как 12,40.</p>';
  lessons[2].lead='Можно ли разрезать закрашенную часть мельче и сохранить её длину?';
  lessons[2].html=`<p>К пяти целым добавили 7 десятых ещё одной полоски. Раздели каждую десятую на 10 равных частей.</p>
        <div class="dc-strip" aria-hidden="true">${Array.from({length:10},(_,n)=>'<i class="'+(n<7?'on':'')+'"></i>').join('')}</div>
        <p role="status">5 целых и 7 десятых = 5,7</p><button class="btn secondary">Разделить на сотые</button>`;

  const lesson=qs('#lessonContent');
  lesson.addEventListener('click',e=>{
    if(state.learnIndex!==2||!e.target.closest('button'))return;
    const change=lesson.querySelector('button');
        const fine=lesson.querySelector('.dc-strip').classList.toggle('fine');
        lesson.querySelector('[role=status]').textContent=fine?'5 целых и 70 сотых = 5,70. Длина та же.':'5 целых и 7 десятых = 5,7';
        change.textContent=fine?'Вернуть десятые':'Разделить на сотые';
  });
  // A wrong numeric lesson entry should keep the learner on the same step.
  // A valid answer continues through the original progress handler.
  function validateLesson(e){
    const input=qs('#lessonQuestion input');
    if(!input||e.type==='keydown'&&e.key!=='Enter'||e.type==='click'&&!e.target.closest('button'))return;
    const places=state.learnIndex===2;
    const result=readDecimal(input.value,places?8.3:4.65);
    if(result.ok&&(!places||/^8[.,]30$/.test(input.value.trim())))return;
    e.stopPropagation();e.preventDefault();
    const fb=qs('#lessonFeedback');fb.className='feedback show bad';
    fb.textContent=result.error||(places?(result.ok?'Число верно. Нужны два знака после запятой. Запиши 3 десятых и 0 сотых.':'В 8,3 тройка стоит сразу после запятой. Как дописать ноль, сохранив её место?'):diagnose(decimalTask(345,120,'add'),input.value));
  }
  for(const event of ['click','keydown'])qs('#lessonQuestion').addEventListener(event,validateLesson,true);
  function newTask(){
    forgetExtra();
    const intro=firstExamples[state.independent+state.supported+state.reviewed];
    state.current=intro?decimalTask(...intro):randomDecimal();
    state.attempts=state.help=0;
    state.draft='';state.column=state.current.story?4:3;
    save();
  }
  function renderPractice(){
    if(!state.current||state.current.finished)newTask();
    const t=state.current;
    qs('#view-practice').dataset.op=t.skill;
    qs('#practiceBadge').textContent=t.label;
    qs('#practicePrompt').innerHTML=t.prompt;
    qs('#practiceFeedback').className='feedback';
    qs('#practiceFeedback').replaceChildren();
    qs('#hintStack').replaceChildren();
    qs('#hint2').textContent='Решить по шагам';
    setStepsVisible(false);
    qs('#decimalSteps').replaceChildren();
    qs('#dcExtra').replaceChildren();
    for(const id of ['hint1','hint2','solutionBtn'])qs('#'+id).disabled=false;
    qs('#nextTask').hidden=true;
    qs('#checkTask').hidden=false;
    qs('#showSteps').hidden=false;
    renderAnswerControl(qs('#practiceAnswer'));
    const input=qs('#practiceAnswer input');
    input.value=state.draft||'';
    const feedback=qs('#practiceFeedback');
    input.oninput=()=>{
      state.draft=input.value;
      if(t.checked){
        t.checked=false;
        feedback.className='feedback';
        feedback.replaceChildren();
        qs('#hintStack [data-h="1"]')?.remove();
      }
      save();
    };
    if(t.checked){
      const result=readDecimal(state.draft,t.answer);
      if(!result.error&&!result.ok){
        feedback.className='feedback show bad';
        feedback.textContent=diagnose(t,state.draft);
        if(!result.excess)comparePlaces(feedback,misplaced(t,Math.round(result.value*100)));
      }
    }
    if(state.help===2&&Number.isInteger(state.column))drawStep();
    counters();
  }
  function counters(){
    qs('#independentCount').textContent=state.independent;
    qs('#supportedCount').textContent=state.supported;
    qs('#reviewedCount').textContent=state.reviewed;
    qs('#practiceBar').style.width=Math.min(100,state.independent/3*100)+'%';
    qs('#practiceTarget').textContent=`${Math.min(3,state.independent)} / 3`;
  }
  function renderAnswerControl(box){
    box.innerHTML='<div class="input-row"><input class="answer-input" inputmode="decimal" maxlength="60" autocomplete="off" placeholder="Ответ" aria-label="Ваш ответ"></div>';
    const input=box.querySelector('input');
    input.onkeydown=e=>{
      if(e.key==='Enter'&&!e.repeat&&!e.isComposing){
        e.preventDefault();
        if(box.id==='practiceAnswer')checkPractice();else submitCheck();
      }
    };
  }
  // A retry never changes the main counters. Keep one bounded record only for
  // the latest finished exercise; a new primary draft always takes precedence.
  const RETRY=OWN+'.similar.v1';
  const position=s=>[s.independent,s.supported,s.reviewed].join('/');
  function forgetExtra(){
    try{localStorage.removeItem(RETRY)}catch{}
  }
  function loadExtra(){
    if(state.pending)return;
    try{
      const p=JSON.parse(localStorage.getItem(RETRY));
      if(!p||p.position!==position(state)||![p.a,p.b].every(v=>count(v)&&v>0&&v<=3000)||
          !['add','sub'].includes(p.skill)||p.skill==='sub'&&p.b>p.a||
          typeof p.draft!=='string'||p.draft.length>60)return;
      return p;
    }catch{}
  }
  function saveExtra(record){
    try{
      const main=JSON.parse(localStorage.getItem(OWN));
      if(!main||main.pending||position(main)!==record.position)return;
      const previous=loadExtra();
      if(previous?.done||previous?.shown){
        Object.assign(record,previous);
        return;
      }
      if(previous?.missed)record.missed=true;
      localStorage.setItem(RETRY,JSON.stringify(record));
    }catch{} // The live exercise still works without storage.
  }
  function offerSimilar(original,record){
    const box=qs('#dcExtra');
    box.innerHTML='<button class="btn secondary" type="button" id="dcTry">Похожий пример без подсказки</button>';
    function open(resuming=false){
      record.opened=true;
      const task=similarDecimal(original);
      const question=task.story?task.prompt:fmtDec(task.a)+' '+task.sign+' '+fmtDec(task.b);
      box.innerHTML=`<div class="dc-extra-task">
        <p><b>Попробуй самостоятельно</b> · без зачёта</p>
        <p id="dcExtraQuestion">${question}</p>
        <div class="input-row"><input id="dcExtraValue" class="answer-input" inputmode="decimal" maxlength="60"
            aria-labelledby="dcExtraQuestion" placeholder="${task.story?'Ответ в метрах':'Ответ'}" autocomplete="off">
            <button type="button" class="btn primary small" id="dcExtraCheck">Проверить</button></div>
        <p role="status"></p>
        <button type="button" class="btn secondary small" id="dcExtraExplain" hidden>Разобрать этот пример</button>
      </div>`;
      const input=qs('#dcExtraValue'),button=qs('#dcExtraCheck'),feedback=box.querySelector('[role=status]');
      const explain=qs('#dcExtraExplain');
      function display(){
        input.value=record.draft;
        const result=readDecimal(record.draft,task.answer);
        if(record.shown===true&&record.missed===true){
          feedback.innerHTML=task.solution+' Разбор открыт. Этот пример без зачёта.';
        }else if(record.done===true&&result.ok){
          feedback.className='dc-ok';
          feedback.textContent=`${record.missed?'Ошибка исправлена.':'Верно с первой попытки!'} ${fixed(task.a)} ${task.sign} ${fixed(task.b)} = ${fixed(task.total)}`;
        }else{
          explain.hidden=!record.missed;
          feedback.textContent='';
          if(record.checked===true&&!result.ok){
            feedback.textContent=result.error||diagnose(task,input.value);
            if(!result.error&&!result.excess)comparePlaces(feedback,misplaced(task,Math.round(result.value*100)));
          }
          return;
        }
        input.disabled=button.disabled=true;
        explain.hidden=true;
      }
      function check(){
        if(input.disabled)return;
        record.draft=input.value;
        const result=readDecimal(record.draft,task.answer);
        record.checked=true;
        if(!result.error&&!result.ok)record.missed=true;
        if(result.ok)record.done=true;
        saveExtra(record);
        display();
        if(input.disabled)qs('#nextTask').focus({preventScroll:true});
        else input.select();
      }
      input.oninput=()=>{
        record.checked=false;
        record.draft=input.value.slice(0,60);
        feedback.textContent='';
        saveExtra(record);
        if(record.done||record.shown)display();
      };
      explain.onclick=()=>{
        record.shown=true;
        saveExtra(record);
        display();
        qs('#nextTask').focus({preventScroll:true});
      };
      button.onclick=check;
      input.onkeydown=e=>{if(e.key==='Enter'&&!e.repeat&&!e.isComposing){e.preventDefault();check()}};
      if(!resuming)saveExtra(record);
      display();
      if(!resuming)input.focus();
    }
    qs('#dcTry').onclick=()=>open();
    if(record.opened===true)open(true);
  }

  function finishPractice(message,kind,resume){
    state.current.finished=true;
    qs('#practiceAnswer input').disabled=true;
    qs('#decimalSteps').hidden=true;
    qs('#showSteps').hidden=true;
    qs('#checkTask').hidden=true;
    qs('#nextTask').hidden=false;
    qs('#nextTask').textContent=state.independent>=3?'Ещё пример →':'Следующий пример →';
    qs('#hintStack').replaceChildren();
    for(const id of ['hint1','hint2','solutionBtn'])qs('#'+id).disabled=true;
    qs('#practiceFeedback').className='feedback show '+kind;
    qs('#practiceFeedback').innerHTML=message;
    const t=state.current;
    const record=resume||{a:t.a,b:t.b,skill:t.skill,story:t.story,position:position(state),
      reviewed:kind==='info',original:state.draft.slice(0,60),draft:'',checked:false,missed:false};
    if(!resume){
      save();
      saveExtra(record);
    }
    offerSimilar(t,record);
    counters();
    if(!resume&&state.help===2)qs('#nextTask').focus();
  }
  function checkPractice(){
    const t=state.current;
    if(!t||t.finished)return;
    const input=qs('#practiceAnswer input'), fb=qs('#practiceFeedback');
    state.draft=input.value;
    const result=readDecimal(state.draft,t.answer);
    if(result.error){
      fb.className='feedback show warn';fb.textContent=result.error;input.focus();return;
    }
    state.attempts++;
    if(result.ok){
      const independent=state.attempts===1&&state.help===0;
      if(independent){
        state.independent++;
        state.practiceBySkill[t.skill]=(state.practiceBySkill[t.skill]||0)+1;
      }else state.supported++;
      const outcome=independent?'С первой попытки':state.help?'Получилось с поддержкой':'Ошибка исправлена';
      finishPractice(`<b>${outcome}.</b> ${fixed(t.a)} ${t.sign} ${fixed(t.b)} = ${fixed(t.total)}. `+
        (state.independent>=3?'Попробуй пять заданий без подсказок.':'Попробуй следующий пример без помощи.'),'good');
      return;
    }
    t.checked=true;
    fb.className='feedback show bad';
    fb.textContent=diagnose(t,state.draft);
    if(qs('#hintStack [data-h="1"]'))qs('#hintStack [data-h="1"]').textContent=fb.textContent;
    if(!result.excess)comparePlaces(fb,misplaced(t,Math.round(result.value*100)));
    if(state.attempts>=2&&state.help<2)showHint(2);
    else input.select();
    save();
  }
  function showHint(n){
    const t=state.current;
    if(!t||t.finished)return;
    state.help=Math.max(state.help,n);
    if(n===3){
      state.reviewed++;
      finishPractice(t.solution+'<br>Разбор просмотрен. Реши следующий пример самостоятельно.','info');
      return;
    }
    if(n===2){
      if(!Number.isInteger(state.column))state.column=t.story?4:3;
      const steps=qs('#decimalSteps');
      if(steps.children.length){
        setStepsVisible(true);
        focusStep(steps.querySelector('#dcTrade[open] input')||steps.querySelector('#dcValue')||
          steps.querySelector('button')||qs('#practiceAnswer input'));
      }else drawStep();
    }else{
      const hint=document.createElement('div');
      hint.className='hint';hint.dataset.h='1';
      const answer=readDecimal(state.draft,t.answer);
      if(!qs('#decimalSteps').hidden){
        const col=state.column;
        const trade=qs('#dcTrade[open] #dcTradeValue');
        hint.textContent=trade?trade.dataset.hint:col>=3?(col===3&&t.story?'Сравни разряды. После запятой сначала идут десятые, затем сотые.':t.hint1):col<0?'Перепиши нижнюю строку, оставь запятую под запятыми.':
          `Сейчас считаем ${labels[col]}. ${columnStep(t,col).note} Вычисли ${columnStep(t,col).expr}.`;
      }else hint.textContent=!answer.error&&!answer.ok?diagnose(t,state.draft):t.hint1;
      qs('#hintStack').replaceChildren(hint);
    }
    save();
  }
  function renderCheck(){
    const C=state.check;
    if(!C)return;
    qs('#checkIndex').textContent=`Задание ${C.i+1} из ${C.tasks.length}`;
    qs('#checkPrompt').innerHTML=C.tasks[C.i].prompt;
    renderAnswerControl(qs('#checkAnswer'));
    qs('#checkFeedback').className='feedback';
    qs('#checkFeedback').replaceChildren();
    qs('#checkNext').textContent=C.i===C.tasks.length-1?'Завершить':'Ответить →';
    qs('#checkDots').innerHTML=C.tasks.map((_,j)=>`<span class="dot ${j<C.i?'done':j===C.i?'active':''}"></span>`).join('');
    if(C.i)qs('#checkAnswer input').focus();
  }
  function submitCheck(){
    const C=state.check;
    if(!C){qs('#retryCheck').click();return}
    if(C.tasks[0].a===undefined)C.tasks=C.tasks.map(fromBank);
    if(C.answers.length===C.tasks.length)return;
    const task=C.tasks[C.i], raw=qs('#checkAnswer input').value, {ok,error}=readDecimal(raw,task.answer);
    if(error){
      qs('#checkFeedback').className='feedback show warn';
      qs('#checkFeedback').textContent=error;
      qs('#checkAnswer input').focus();
      return;
    }
    C.answers.push({raw,ok,task});
    if(C.i<C.tasks.length-1){C.i++;renderCheck()}else finishCheck();
  }
  function finishCheck(){
    const C=state.check,score=C.answers.filter(a=>a.ok).length;
    state.lastCheck=score;state.best=Math.max(state.best,score);save();
    qs('#checkCard').hidden=true;qs('#checkResult').hidden=false;
    qs('#resultScore').textContent=`${score}/5`;
    qs('#resultTitle').textContent=score===5?'Пять верных ответов':score>=4?'Осталась одна ошибка':'Потренируем трудный шаг';
    qs('#resultText').textContent=score>=4?'Следующий навык — деление числа с запятой.':'Проверь ошибку в списке. Сначала пересчитай сам, затем открой разбор.';
    qs('#nextSkill').hidden=score<4;
    qs('#reviewList').replaceChildren();
    for(const [i,{task,raw,ok}] of C.answers.entries()){
      const item=document.createElement('div');
      item.className='review-item '+(ok?'good':'bad');
      item.innerHTML=`<b>${i+1}. ${task.prompt}</b><p>Твой ответ: ${esc(raw)}. ${ok?'Верно.':esc(diagnose(task,raw))}</p>`;
      if(!ok){
        const retry=document.createElement('button');
        retry.className='btn secondary small';retry.textContent='Разобрать этот пример';
        retry.onclick=()=>{
          const review=item.querySelector('.solution');
          if(review){review.hidden=!review.hidden;return}
          const explanation=document.createElement('div');
          explanation.className='solution';explanation.innerHTML=task.solution;
          item.append(explanation);
        };
        item.append(retry);
      }
      qs('#reviewList').append(item);
    }
    state.checkReport=`${SPEC.title}: ${score} из 5. Самостоятельная практика: ${state.independent}. Лучший результат: ${state.best} из 5.`;
  }

  // Add controls only when the enhancement can run. The native page is still
  // fully usable without this script or without the shared help loader.
  const style=document.createElement('style');
  style.textContent=`
    #hintStack [data-h="2"]{scroll-margin-top:12px}
    #decimalSteps :focus-visible{outline:3px solid var(--accent-deep);outline-offset:2px}
    #dcTrade{background:#fff;border-radius:12px;padding:0 8px;margin-bottom:8px}
    #dcTrade summary{cursor:pointer;min-height:44px;padding:10px 0;font-weight:700}
    #dcTrade[open]+.dc-column{display:none}
    #dcTrade[open]{padding-bottom:8px}
    #dcTradeValue{max-width:72px;min-height:46px;font-size:20px;font-weight:800;padding:6px;border:1px solid #80ab90;border-radius:7px}
    #dcTrade .dc-table th,#dcTrade .dc-table td{padding:3px}
    .dc-flow{display:flex;gap:8px;max-width:360px;margin:6px auto;align-items:center}
    .dc-flow span{flex:1;background:#80bda4;height:24px;border:1px solid #275743}
    .dc-flow .dc-tens{background-image:repeating-linear-gradient(90deg,transparent 0 calc(10% - 1px),#275743 calc(10% - 1px) 10%)}
    #dcExtra:not(:empty){margin-top:12px}
    .dc-extra-task{padding:12px;border-radius:14px;border:1px solid #b4d6c1;background:var(--accent-soft)}
    .dc-extra-task p:not(:empty){margin:6px 0}
    #dcExtraQuestion{font-size:20px;font-weight:750}
    #dcExtraValue{min-width:0;width:100%;max-width:260px}
    #dcTrade [aria-live],#dcExtra [role=status]{color:#7a4510}
    .dc-compare{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;max-width:252px;margin:8px auto;text-align:center;color:#183d32;font-size:16px}
    #decimalSteps:not([hidden])~#practiceFeedback .dc-compare{display:none}
    .dc-compare>span:first-child{grid-column:1/-1}
    .dc-square{display:block;width:100%;max-width:100px;aspect-ratio:1;margin:6px auto;position:relative;outline:1px solid #416b59;background:#fff}
    .dc-square>span{display:block;background:#80bda4}
    .dc-compare>span:last-child .dc-square>span{background:#e2a566}
    .dc-square:after{content:'';position:absolute;inset:0;background:
      repeating-linear-gradient(90deg,transparent 0 calc(10% - 1px),#416b59 calc(10% - 1px) 10%),
      repeating-linear-gradient(0deg,transparent 0 calc(10% - 1px),#416b59 calc(10% - 1px) 10%)}
    #decimalSteps .dc-ok[role=status],#dcExtra .dc-ok[role=status]{color:#205e4b;font-weight:700}
  `;
  document.head.append(style);
  qs('#practiceFeedback').insertAdjacentHTML('afterend','<div id="dcExtra"></div>');
  qs('#practiceAnswer').insertAdjacentHTML('beforebegin','<div id="decimalSteps" hidden></div>');
  qs('#nextTask').insertAdjacentHTML('beforebegin','<button class="btn soft small" id="showSteps">По шагам</button>');
  qs('#hintStack').setAttribute('aria-live','polite');
  const checkpoint=document.createElement('button');
  checkpoint.className='btn secondary small';
  checkpoint.textContent='5 заданий без подсказок →';
  checkpoint.id='decimalCheck';
  checkpoint.onclick=()=>qs('.topbar [data-route="check"]').click();
  qs('#hintStack').after(checkpoint);
  qs('#checkResult .result-grid').outerHTML='<a class="link" id="nextSkill" href="/trainers/long-division-stepwise.html#decimalNatural">Делить десятичную дробь на натуральное число →</a>';
  qs('#showSteps').setAttribute('aria-controls','decimalSteps');
  qs('#hint2').setAttribute('aria-controls','decimalSteps');
  qs('#showSteps').onclick=()=>{
    if(qs('#decimalSteps').hidden)showHint(2);
    else{
      setStepsVisible(false);
      qs('#practiceAnswer input').focus();
    }
  };
  qs('#checkTask').onclick=checkPractice;
  qs('#nextTask').onclick=()=>{newTask();renderPractice()};
  for(const [i,id] of ['hint1','hint2','solutionBtn'].entries())qs('#'+id).onclick=()=>showHint(i+1);
  qs('#checkNext').onclick=submitCheck;
  qs('#checkAnswer').addEventListener('keydown',event=>{
    if(event.key==='Enter'&&!event.repeat&&!event.isComposing&&!event.defaultPrevented){
      event.preventDefault();submitCheck();
    }
  });
  // The original route listener runs first. Resume its pending task or
  // use its generated example after the introductory sequence.
  function startPractice(){
    if(state.route!=='practice')return;
    const retry=loadExtra();
    if(retry){
      const t=decimalTask(retry.a,retry.b,retry.skill,retry.story===true);
      state.current=t;
      state.draft=typeof retry.original==='string'?retry.original.slice(0,60):'';
      state.help=state.attempts=0;
      renderPractice();
      finishPractice((retry.reviewed?'Разбор просмотрен. ':'Основной пример завершён. ')+t.solution,
        retry.reviewed?'info':'good',retry);
      return;
    }
    const native=state.current;
    if(native?.a!==undefined)return;
    const intro=firstExamples[state.independent+state.supported+state.reviewed];
    state.current=intro?decimalTask(...intro):fromBank(native);
    state.column=state.current.story?4:3;
    state.draft='';
    restoreDraft();
    renderPractice();
    save();
  }
  for(const link of document.querySelectorAll('[data-route=practice],#lessonNext'))link.addEventListener('click',startPractice);
  qs('#resetAll').addEventListener('click',()=>{
    if(api.state()===state)return;
    forgetExtra();
    state=api.state();renderPractice();
  });
})();
