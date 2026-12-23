(function(root){
'use strict';
const byId=new Map();
for(const [lesson,rows] of Object.entries(root.VPRPracticeData||{})){
 for(const [numbers,title,cue,prompt,answer,solution] of rows){
  const entry={title,cue,prompt,answer,solution};
  for(const number of numbers)byId.set(lesson+'-'+number,entry);
 }
}
const group=id=>byId.get(id);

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
 return {at:s.at,value:s.value,errors:s.errors,shown,
  correct:!shown&&s.correct===true&&!!judge(row.answer,s.value).correct};
}

function correction(row,previous,value){
 if(previous.kind!=='choice'&&root.VPRCore.judge(previous,value).correct){
  return 'Такой ответ был в разобранной задаче. Сравни оба условия и выпиши изменившиеся данные.';
 }
 if(Array.isArray(row.answer)){
  if(judge([...row.answer].reverse(),value).correct)return 'Проверь порядок чисел. Что в условии просят записать первым?';
  const index=value.split(';').findIndex((part,i)=>!judge(row.answer[i],part).correct);
  return 'Проверь число на позиции '+(index+1)+'. Сверь его с вопросом и единицами измерения.';
 }
 const expected=root.VPRCore.number(row.answer),actual=root.VPRCore.number(value);
 if(actual===-expected)return 'Проверь знак. Какое действие определяет, по какую сторону от нуля лежит результат?';
 if(actual!==0&&(actual*10===expected||actual===expected*10)){
  return 'Результат отличается в десять раз. Проверь разряды и положение запятой.';
 }
 if(typeof row.answer==='string'&&value.includes(',')&&Math.abs(actual-expected)<0.01){
  return 'Попробуй записать точный ответ обыкновенной дробью без округления.';
 }
 return 'Перечитай вопрос на карточке. Проверь, что подставил новые числа и выполнил последнее действие.';
}

function attach(host,{id,progress,save,format,previous}){
 const row=group(id);
 if(!host||!row?.prompt)return;
 let state=progress.practice[id]||{value:'',errors:0,shown:false,correct:false};
 const tuple=Array.isArray(row.answer);
 const persist=patch=>{
  state=progress.practice[id]={...state,...patch,at:Date.now()};
  save();
 };
 const paint=()=>{
  const finished=state.correct||state.shown;
  const label=state.shown?'Разбор открыт':state.correct?(state.errors?'Ошибка исправлена':'Верно с первой попытки'):'На других данных';
  const answer=(tuple?row.answer.join('; '):String(row.answer)).replace(/\./g,',');
  host.innerHTML='<h3 tabindex="-1">'+label+'</h3><p class="retry-question" id="retry-question">'+format(row.prompt)+'</p>'+
   (finished?'<div class="retry-result" role="status"><strong>Ответ · '+format(answer)+'</strong><p>'+format(row.solution)+'</p></div>':
    '<form class="retry-form"><div class="answer-form"><input class="answer-input" aria-labelledby="retry-question" aria-describedby="retry-message" autocomplete="off" maxlength="160" placeholder="'+(tuple?'Числа через ;':'Введи ответ')+'"><button class="btn" type="submit">Проверить себя</button></div>'+
    '<p id="retry-message" role="status"></p><button type="button" class="text-btn" data-reveal>Разобрать решение</button></form>')+
   '<p class="retry-note">Проверяем одно действие. Прогресс курса не изменится.</p>';
  if(finished)return;
  const input=host.querySelector('input'),feedback=host.querySelector('#retry-message'),reveal=host.querySelector('[data-reveal]');
  input.value=state.value;
  reveal.hidden=state.errors<2;
  input.oninput=()=>{
   feedback.textContent='';
   persist({value:input.value});
  };
  host.querySelector('form').onsubmit=event=>{
   event.preventDefault();
   const result=judge(row.answer,input.value);
   if(!result.valid){
    feedback.textContent=tuple?'Запиши числа в указанном порядке через точку с запятой.':'Введи число, например 2,5 или 3/4.';
   }else if(result.correct){
    persist({correct:true,value:input.value});
    paint();
    host.querySelector('h3').focus();
    return;
   }else{
    persist({value:input.value,errors:Math.min(1000000,state.errors+1)});
    reveal.hidden=state.errors<2;
    feedback.textContent=correction(row,previous,input.value);
   }
   input.focus();
   input.select();
  };
  reveal.onclick=()=>{
   if(state.errors<2)return;
   persist({shown:true});
   paint();
   host.querySelector('h3').focus();
  };
 };
 paint();
}
root.VPRPractice={group,judge,sanitize,attach};
})(typeof window!=='undefined'?window:globalThis);
