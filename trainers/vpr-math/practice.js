(function(root){
'use strict';
const byId=new Map();
for(const [lesson,rows] of Object.entries(root.VPRPracticeData||{})){
 for(const [numbers,title,cue,prompt,answer,solution,method] of rows){
  const entry={title,cue,prompt,answer,solution,method};
  for(const number of numbers)byId.set(lesson+'-'+number,entry);
 }
}
const group=id=>byId.get(id);
const revisedRetry='g5-parts-5';
// Preserve the statement and explanation attached to previously completed work.
const priorRetry={
 prompt:'Из 90 тетрадей продали 2/5, затем 1/3 остатка. Сколько тетрадей осталось?',
 solution:'После первой продажи осталось 90 − 36 = 54. Ещё продали 18. Осталось 36.'
};

// The learn view calls attach on every render, including steps with no retry.
// A choice on the diagram is a prompt for reasoning, never an assessed input.
const guidedTasks=new Map();
for(const lesson of root.VPR_DATA?.lessons||[]){
 for(const task of lesson.tasks){
  if(task.steps.some(step=>step.mistake))guidedTasks.set(task.id,task);
 }
}
function attachGuidance(task){
 const card=root.document?.querySelector('.step.current[data-step]');
 const step=task.steps[card?.dataset.step];
 const input=card?.querySelector('[data-answer="task"]');
 if(!step||!input)return;
 const feedback=card.querySelector('.feedback[role="status"]');
 const hint=card.querySelector('.hint-text');
 if(feedback?.textContent.startsWith('Пока не совпало.')&&step.mistake&&
    root.VPRCore.near(root.VPRCore.number(input.value),step.mistake.value)){
  const offered=!hint&&card.querySelector('[data-action="hint"]');
  feedback.textContent='Пока не совпало. '+step.mistake.message+(offered?' Теперь можно открыть подсказку.':'');
 }
 const model=step.quantityGuide;
 if(!hint||!model||card.querySelector('.quantity-guide'))return;
 const element=(tag,cls,text)=>{
  const el=root.document.createElement(tag);
  el.className=cls;
  if(text)el.textContent=text;
  return el;
 };
 const panel=element('section','quantity-guide');
 panel.setAttribute('aria-label','Подсказка на схеме');
 const max=Math.max(...model.bars.map(b=>b.extent));
 for(const {label,extent,part,units} of model.bars){
  const row=element('div','quantity-bar');
  const track=element('div','quantity-track');
  const fill=element('div','quantity-fill');
  track.style.width=(100*extent/max)+'%';
  fill.style.width=(100*part/extent)+'%';
  track.append(fill);
  const count=units===true?extent:units;
  if(count){
   for(let i=1;i<count;i++){
    const cut=element('span','quantity-cut');
    cut.style.left=(100*i/count)+'%';
    track.append(cut);
   }
  }
  track.setAttribute('aria-hidden','true');
  row.append(element('div','quantity-label',label),track);
  // Describe comparisons without giving away the product or the percentage.
  if(count)row.append(element('span','visually-hidden','Выделено частей: '+Math.round(part*count/extent)+' из '+count+'.'));
  else if(model.bars.length===1)row.append(element('span','visually-hidden','Выделено '+part+' из '+extent+'.'));
  panel.append(row);
 }
 const choices=element('div','quantity-choices');
 choices.setAttribute('role','group');
 choices.setAttribute('aria-label',model.question);
 const reply=element('div','quantity-reply');
 reply.setAttribute('role','status');
 model.choices.forEach(({text,reply:message},index)=>{
  const button=element('button','quantity-choice',text);
  button.type='button';
  button.setAttribute('aria-pressed','false');
  button.onclick=()=>{
   for(const option of choices.children)option.setAttribute('aria-pressed',String(option===button));
   const ok=index===model.correct;
   reply.classList.toggle('correct',ok);
   reply.textContent=(ok?'':'Попробуй ещё. ')+message;
  };
  choices.append(button);
 });
 const back=element('button','text-btn quantity-return','К моему ответу ↑');
 back.type='button';
 back.onclick=()=>{input.focus();input.select();};
 panel.append(element('strong','quantity-question',model.question),choices,reply,back);
 hint.after(panel);
}

// Short checks have exact rational answers. Retain equivalent decimals,
// common fractions and mixed numbers without a floating-point tolerance.
function rational(input){
 const raw=String(input).trim().replace(/[−–]/g,'-').replace(/,/g,'.');
 if(raw.length>160||root.VPRCore.number(raw)===null)return null;
 const mixed=raw.match(/^([-+]?)(\d+)\s+(\d+)\s*\/\s*(\d+)$/);
 if(mixed){
  const den=BigInt(mixed[4]),value=BigInt(mixed[2])*den+BigInt(mixed[3]);
  return [mixed[1]==='-'?-value:value,den];
 }
 const decimal=part=>{
  const [whole,tail='']=part.trim().split('.');
  return [BigInt(whole+tail),10n**BigInt(tail.length)];
 };
 const [n,d='1']=raw.split(/[/⁄]/);
 const [a,b]=decimal(n),[c,e]=decimal(d);
 return [a*e,b*c];
}
function judge(answer,value){
 const targets=Array.isArray(answer)?answer:[answer];
 if(typeof value!=='string'||value.length>160)return {valid:false};
 const parts=value.split(';').map(rational);
 if(parts.length!==targets.length||parts.some(x=>!x))return {valid:false};
 const correct=parts.every(([n,d],i)=>{
  const [a,b]=rational(targets[i]);
  return n*b===a*d;
 });
 return {valid:true,correct};
}
function sanitize(id,s){
 const row=group(id);
 if(!row?.prompt||typeof s.value!=='string'||s.value.length>160||
    !Number.isInteger(s.errors)||s.errors<0||s.errors>1000000)return null;
 const shown=s.errors>=2&&s.shown===true;
 const check=s.checked===true&&s.errors>0&&!shown&&judge(row.answer,s.value);
 return {at:s.at,value:s.value,errors:s.errors,shown,
  ...(row.method&&s.errors>0&&['good','bad'].includes(s.strategy)?{strategy:s.strategy}:{}),
  ...(check?.valid&&!check.correct?{checked:true}:{}),
  ...(id===revisedRetry&&s.revision===2?{revision:2}:{}),
  correct:!shown&&s.correct===true&&!!judge(row.answer,s.value).correct};
}

// Draw from the short check's own data. Keep the original text as a fallback
// if a prompt changes shape or the browser cannot display the diagram.
const charts={
 'g5-data-1':{labels:['Пн','Вт','Ср'],question:'Сколько книг выдали за понедельник и среду?'},
 'g5-data-2':{labels:['Хор','Оркестр','Театр'],question:'На сколько больше участников в хоре, чем в оркестре?'},
 'g6-data-1':{labels:['1-й день','2-й день','3-й день'],question:'Сколько билетов продали за последние два дня?'}
};
function retryGraphic(id,row){
 if(id==='g6-coordinates-4'){
  const match=row.prompt.match(/^От начала координат прошли (\d+) клетки влево и (\d+) вверх\. Цена клетки 1\./);
  if(!match||+match[1]>5||+match[2]>4||!judge(row.answer,'-'+match[1]+';'+match[2]).correct)return;
  const cx=144-24*match[1],cy=130-24*match[2];
  const grid=Array.from({length:9},(_,i)=>'M'+(24+i*24)+' 10v168').join('')+
   Array.from({length:8},(_,i)=>'M24 '+(10+i*24)+'h192').join('');
  return {
   question:'Какие координаты у точки B? Одна клетка равна единице. Введи x и y через точку с запятой.',
   description:match[0].replace('прошли','до точки B прошли'),
   height:188,
   drawing:'<path d="'+grid+'" stroke="#9fb5aa"/>'+
    '<path d="M17 130H231l-7-4m7 4l-7 4M144 183V3l-4 7m4-7l4 7" stroke="#173a30" stroke-width="2" fill="none"/>'+
    '<text x="222" y="119">x</text><text x="157" y="17">y</text><text x="132" y="148">0</text>'+
    '<text x="168" y="148">1</text><text x="156" y="111">1</text>'+
    '<circle cx="'+cx+'" cy="'+cy+'" r="5" fill="#176848"/><text x="'+cx+'" y="'+(cy-10)+'">B</text>'
  };
 }
 const chart=charts[id];
 if(!chart)return;
 const description=row.prompt.split('. ')[0]+'.';
 const values=(description.match(/\d+/g)||[]).map(Number);
 if(values.length!==3||values.some(v=>v<1||v>99))return;
 const [a,b,c]=values;
 const expected=id==='g5-data-1'?a+c:id==='g5-data-2'?a-b:b+c;
 if(expected!==row.answer)return;
 const scale=94/Math.max(...values);
 const bars=values.map((v,i)=>{
  const x=42+i*78,h=scale*v;
  return '<rect x="'+(x-19)+'" y="'+(126-h)+'" width="38" height="'+h+'" fill="#247052"/>'+
   '<text x="'+x+'" y="'+(119-h)+'">'+v+'</text><text x="'+x+'" y="147">'+chart.labels[i]+'</text>';
 }).join('');
 return {question:chart.question,description,values,height:158,
  drawing:bars+'<path d="M8 126H232" stroke="#173a30" stroke-width="2"/>'};
}
function graphicCorrection(id,graphic,row,value){
 if(id==='g6-coordinates-4'){
  if(judge([...row.answer].reverse(),value).correct)return 'Сначала запиши x по горизонтальной оси, затем y по вертикальной.';
  const xCorrect=judge(row.answer[0],value.split(';')[0]).correct;
  return xCorrect?'Проверь y. Отсчитай клетки от оси x до точки B. Выше нуля значения положительные.':
   'Проверь x. Отсчитай клетки от оси y до точки B. Слева от нуля значения отрицательные.';
 }
 const [a,b,c]=graphic.values;
 const is=n=>judge(n,value).correct;
 if(id==='g5-data-2'){
  if(is(a+b))return 'Получилось количество участников двух кружков вместе. Найди, на сколько один столбец выше другого.';
  if(is(b-a))return 'Сравни высоты. Из большего числа участников вычти меньшее.';
  if(is(a-c)||is(c-b))return 'Для сравнения нужны только хор и оркестр. Закрой столбец театра.';
  return 'Сравни столбцы хора и оркестра. Сколько участников соответствует разнице высот?';
 }
 if(is(a+b+c))return 'Получилось за все три дня. Оставь только два дня из вопроса.';
 if(id==='g5-data-1'){
  if(is(a+b)||is(b+c))return 'Проверь дни. На диаграмме вторник стоит между понедельником и средой. Пропусти его.';
  return 'Сложи числа над столбцами «Пн» и «Ср».';
 }
 if(is(a+b))return 'Это продажи за первые два дня. Нужны два последних столбца.';
 return 'Сложи число билетов за второй день с числом билетов за третий.';
}
// These actions refer to the short condition, not to the solved task above.
const fractionAction={
 'g5-fractions-2':'Обе дроби уже выражены в одиннадцатых. Сложи только числители.',
 'g5-fractions-3':'Вычти числители, сохрани знаменатель 15 и проверь, можно ли сократить дробь.',
 'g5-fractions-4':'Вырази две трети в шестых. Сравни числители и запиши бо́льшую дробь целиком.',
 'g5-fractions-6':'Уменьши целую часть на единицу, прибавь семь седьмых к дробной части и вычти пять седьмых.',
 'g6-fractions-1':'Найди наименьшее общее кратное 10 и 6. Во сколько раз увеличишь каждый знаменатель, во столько же раз увеличь его числитель.',
 'g6-fractions-2':'Сократи 7 с 14 и 9 с 12. Затем перемножь оставшиеся числители и знаменатели.',
 'g6-fractions-3':'Оставь 5/9 без изменения. Замени деление умножением на дробь, обратную 10/21.',
 'g6-fractions-4':'Приведи дробные части к двенадцатым. Уменьши целую часть на единицу и добавь к дробной части двенадцать двенадцатых.',
 'g6-fractions-5':'В скобках вырази обе доли в двадцать четвёртых. После вычитания умножь результат на дробь, обратную делителю.',
 'g6-fractions-6':'Обе доли взяты от 90 км. Найди путь за каждый день и вычти из 90 сумму этих расстояний.'
};
function correction(row,previous,value,id,graphic){
 if(previous.kind!=='choice'&&root.VPRCore.judge(previous,value).correct){
  return 'Такой ответ был в разобранной задаче. '+(fractionAction[id]||row.method?.step||'Сравни оба условия и выпиши изменившиеся данные.');
 }
 if(graphic)return graphicCorrection(id,graphic,row,value);
 const matched=guidedTasks.get(id)?.retryMistakes?.find(m=>judge(m.value,value).correct);
 if(matched)return matched.message;
 const method=row.method;
 if(method&&judge(method.wrong.split(';'),value).correct)return method.why+' '+method.step;
 if(Array.isArray(row.answer)){
  if(judge([...row.answer].reverse(),value).correct)return 'Проверь порядок чисел. Что в условии просят записать первым?';
  const index=value.split(';').findIndex((part,i)=>!judge(row.answer[i],part).correct);
  return 'Проверь число на позиции '+(index+1)+'. '+(method?.step||'Сверь его с вопросом и единицами измерения.');
 }
 const expected=root.VPRCore.number(row.answer),actual=root.VPRCore.number(value);
 if(actual===-expected)return 'Проверь знак. Какое действие определяет, по какую сторону от нуля лежит результат?';
 if(actual!==0&&(actual*10===expected||actual===expected*10)){
  return 'Результат отличается в десять раз. Проверь разряды и положение запятой.';
 }
 if(typeof row.answer==='string'&&value.includes(',')&&Math.abs(actual-expected)<0.01){
  return 'Попробуй записать точный ответ обыкновенной дробью без округления.';
 }
 if(fractionAction[id])return fractionAction[id];
 if(method)return method.step;
 return 'Перечитай вопрос на карточке. Проверь, что подставил новые числа и выполнил последнее действие.';
}

function attach(host,{id,progress,save,format,previous}){
 const task=guidedTasks.get(id);
 if(!host&&task)attachGuidance(task);
 const current=group(id);
 if(!host||!current?.prompt)return;
 const saved=progress.practice[id];
 const prior=id===revisedRetry&&saved&&saved.revision!==2;
 const archived=prior&&(saved.correct||saved.shown);
 const row=archived?{...current,...priorRetry}:current;
 const graphic=retryGraphic(id,row);
 const illustration=graphic?
  '<figure class="diagram"><svg viewBox="0 0 240 '+graphic.height+'" role="img" aria-label="'+format(graphic.description)+'" fill="#173a30" font-size="16" text-anchor="middle">'+
  graphic.drawing+'</svg></figure><details><summary>Данные текстом</summary><p id="retry-data">'+format(graphic.description)+'</p></details>':'';
 let state=progress.practice[id]||{value:'',errors:0,shown:false,correct:false};
 const tuple=Array.isArray(row.answer);
 // save() merges the latest copy from the other tab. Rebind the controls
 // if that copy won, including the original wording of an archived check.
 const refresh=()=>{
  if(!progress.practice[id]||progress.practice[id]===state)return false;
  attach(host,{id,progress,save,format,previous});
  const focus=host.querySelector('input')||host.querySelector('h3');
  focus.focus();
  return true;
 };
 const persist=patch=>{
  if(refresh())return false;
  state=progress.practice[id]={...state,...patch,at:Date.now()};
  if(!state.checked)delete state.checked;
  if(id===revisedRetry)state.revision=2;
  save();
  return !refresh();
 };
 // A wrong answer unlocks a choice of methods. Choosing either method
 // is practice, never another submitted answer or a reason to reveal one.
 const bindMethods=()=>{
  const area=host.querySelector('[data-methods]');
  if(!area||!row.method||!state.errors)return;
  area.hidden=false;
  const message=area.querySelector('[data-reason]');
  const toggle=area.querySelector('[data-method-toggle]');
  const panel=area.querySelector('#retry-method-list');
  function expand(open){
   toggle.setAttribute('aria-expanded',String(open));
   panel.hidden=!open;
  }
  toggle.onclick=()=>expand(panel.hidden);
  const choices=panel.querySelectorAll('button');
  const keys=Number(id.slice(-1))%2?['bad','good']:['good','bad'];
  function explain(){
   for(const button of choices){
    const chosen=button.dataset.strategy===state.strategy;
    button.setAttribute('aria-pressed',String(chosen));
    button.className=chosen?(state.strategy==='good'?'btn full':'btn warn full'):'btn secondary full';
   }
   message.textContent=state.strategy?
    (state.strategy==='good'?'Подходит. ':'Проверь выбранный способ. ')+row.method.step:'';
  }
  choices.forEach((button,i)=>{
   const key=keys[i];
   button.dataset.strategy=key;
   button.textContent=row.method[key];
   button.onclick=()=>{
    if(persist({strategy:key}))explain();
   };
  });
  if(state.strategy)expand(true);
  explain();
 };
 const paint=()=>{
  const finished=state.correct||state.shown;
  const label=state.shown?'Разбор открыт':state.correct?(state.errors?'Ошибка исправлена':'Верно с первой попытки'):'На других данных';
  const answer=(tuple?row.answer.join('; '):String(row.answer)).replace(/\./g,',');
  const note=archived?'Сохранён разбор прежнего условия.':prior&&state.revision!==2?'Данные изменились. Проверь сохранённый черновик по новому условию.':'';
  host.innerHTML='<h3 tabindex="-1">'+label+'</h3>'+illustration+
   (note?'<p class="retry-note">'+note+'</p>':'')+
   '<p class="retry-question" id="retry-question">'+format(graphic?.question||row.prompt)+'</p>'+
   (finished?'<div class="retry-result" role="status"><strong>Ответ · '+format(answer)+'</strong><p>'+format(row.solution)+'</p>'+
    (state.strategy?'<p>Тренировка с выбором способа.</p>':'')+'</div>':
    '<form class="retry-form"><div class="answer-form"><input class="answer-input" aria-labelledby="retry-question" aria-describedby="'+(graphic?'retry-data ':'')+'retry-message" autocomplete="off" maxlength="160" placeholder="'+(tuple?'Числа через ;':'Введи ответ')+'"><button class="btn" type="submit">Проверить себя</button></div>'+
    '<p id="retry-message" role="status"></p>'+
    (row.method?'<div data-methods hidden>'+
     '<button type="button" class="btn secondary" data-method-toggle aria-controls="retry-method-list" aria-expanded="false">Выбрать способ</button>'+
     '<div id="retry-method-list" hidden><p>Что поможет решить эту задачу?</p>'+
     '<p><button type="button" class="btn secondary full"></button></p><p><button type="button" class="btn secondary full"></button></p>'+
     '<p data-reason role="status"></p></div></div>':'')+
    '<button type="button" class="text-btn" data-reveal>Разобрать решение</button></form>')+
   '<p class="retry-note">Проверяем одно действие. Прогресс курса не изменится.</p>';
  if(finished)return;
  const input=host.querySelector('input'),feedback=host.querySelector('#retry-message'),reveal=host.querySelector('[data-reveal]');
  input.value=state.value;
  if(state.checked)feedback.textContent=correction(row,previous,state.value,id,graphic);
  reveal.hidden=state.errors<2;
  bindMethods();
  input.oninput=()=>{
   feedback.textContent='';
   persist({value:input.value,checked:false});
  };
  host.querySelector('form').onsubmit=event=>{
   event.preventDefault();
   if(refresh())return;
   const result=judge(row.answer,input.value);
   if(!result.valid){
    feedback.textContent=tuple?'Запиши числа в указанном порядке через точку с запятой.':'Введи число, например 2,5 или 3/4.';
   }else if(result.correct){
    if(!persist({correct:true,value:input.value,checked:false}))return;
    paint();
    host.querySelector('h3').focus();
    return;
   }else{
    if(!persist({value:input.value,checked:true,errors:Math.min(1000000,state.errors+1)}))return;
    reveal.hidden=state.errors<2;
    bindMethods();
    feedback.textContent=correction(row,previous,input.value,id,graphic);
   }
   input.focus();
   input.select();
  };
  reveal.onclick=()=>{
   if(state.errors<2)return;
   if(!persist({shown:true,checked:false}))return;
   paint();
   host.querySelector('h3').focus();
  };
 };
 paint();
}
root.VPRPractice={group,judge,sanitize,attach};
})(typeof window!=='undefined'?window:globalThis);
