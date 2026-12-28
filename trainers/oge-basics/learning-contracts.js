(function(root){
'use strict';
const node=typeof module==='object'&&module.exports;
const bank=node?require('./learning-bank.js'):root.MathExamRemediationBank;
const division=node?require('./multiplication-division/division-lab-core.js'):root.DivisionLab;
const LAB='multiplication-division/division-lab';
const ESTIMATE='multiplication-division/quotient-estimate';
const estimation=node?require('./multiplication-division/quotient-estimate-core.js'):root.QuotientEstimate;
const course=node?require('./multiplication-division/division-course-core.js'):root.DivisionCourse;
const multiplication=node?require('./multiplication-division/multiplication-column-core.js'):root.MultiplicationColumn;
const courseStage=id=>course?.stages.find(stage=>stage.id===id);
const clone=x=>JSON.parse(JSON.stringify(x));
const own=(x,k)=>Object.prototype.hasOwnProperty.call(x,k);
const text=(x,max=4000)=>{if(typeof x!=='string'||x.length>max)throw Error('Некорректный текст решения.');return x;};
const integer=(x,max)=>{if(!Number.isInteger(x)||x<0||x>max)throw Error('Некорректный этап решения.');return x;};
const normalized=x=>String(x??'').trim().replace(/\s+/g,'').replace(',','.').replace(/−/g,'-');
function number(raw){const s=normalized(raw);if(!s||!/^[-+]?(?:\d+(?:\.\d+)?|\d+\/[-+]?\d+)$/.test(s))return NaN;if(s.includes('/')){const [a,b]=s.split('/').map(Number);return b?a/b:NaN;}return Number(s);}
function equal(raw,answer,strict){
 if(answer&&typeof answer==='object'&&own(answer,'n')){
  if(strict){const m=normalized(raw).match(/^(-?\d+)\/(-?\d+)$/);let n=answer.n,d=answer.d;const gcd=(a,b)=>b?gcd(b,a%b):Math.abs(a);const g=gcd(n,d);n/=g;d/=g;if(d<0){n=-n;d=-d;}if(!m)return d===1&&/^[-+]?\d+$/.test(normalized(raw))&&number(raw)===n;let a=Number(m[1]),b=Number(m[2]);if(b<0){a=-a;b=-b;}return a===n&&b===d;}
  return Number.isFinite(number(raw))&&Math.abs(number(raw)-answer.n/answer.d)<1e-8;
 }
 if(typeof answer==='number')return Number.isFinite(number(raw))&&Math.abs(number(raw)-answer)<1e-8;
 return normalized(raw)===normalized(answer);
}
function question(q){if(!q)return null;const choice=q.kind==='choice'||q.type==='choice';return {...clone(q),kind:choice?'choice':'input',options:choice?q.options.map((o,i)=>typeof o==='object'?{id:String(o.id),html:String(o.html)}:{id:String(i),html:String(o)}):[],answer:choice?String(q.answer):clone(q.answer)};}
function checked(raw,q){return !!q&&(q.kind==='choice'?String(raw)===String(q.answer):equal(raw,q.answer,q.strict));}
function fresh(){return {view:'practice',lessonIndex:0,step:0,answer:'',answers:[],lessonAnswers:[],lessonChecked:[],hint:0,feedback:{kind:'none',scope:'practice',step:0,answer:''},referenceOpen:false,note:'',completed:false};}
function create(contentId,seed,options={}){
 if(contentId!==LAB&&contentId!==ESTIMATE&&!courseStage(contentId)&&!multiplication?.has(contentId)&&!own(bank,contentId))throw Error('Неизвестный тренажёр.');
 if(!Number.isInteger(seed)||seed<0||seed>4294967295)throw Error('Некорректный вариант задания.');
 const percentPart=contentId==='percentages/percent-of-number-and-whole';
 const varied=percentPart||contentId===ESTIMATE||contentId==='units-area'||!!courseStage(contentId);
 const generatorVersion=options.generatorVersion===undefined?(varied?2:1):options.generatorVersion;
 if(![1,2].includes(generatorVersion)||(!varied&&generatorVersion!==1))throw Error('Неизвестная версия примера.');
 let source,task,lessons=[],steps=[],items=[],divisionTask=null,divisionTasks=[],rule='';
 if(multiplication?.has(contentId)){source=multiplication.make(contentId,seed);rule=source.rule;task=clone(source.task);steps=clone(source.steps);lessons=source.lessons.map(l=>({...clone(l),question:question(l.question)}));
 }else if(courseStage(contentId)){source=generatorVersion===2?course.makeV2(contentId,seed):course.make(contentId,seed);rule=source.rule;task=clone(source.task);steps=clone(source.steps);divisionTask=clone(source.divisionTask||null);divisionTasks=clone(source.divisionTasks||[]);lessons=source.lessons.map(l=>({...clone(l),question:question(l.question)}));
 }else if(contentId===ESTIMATE){source=generatorVersion===2?estimation.makeV2(seed):estimation.make(seed);rule=source.rule;task=clone(source.task);steps=clone(source.steps);lessons=source.lessons.map(l=>({...clone(l),question:question(l.question)}));
 }else if(contentId===LAB){const keys=Object.keys(division.levels),level=keys[seed%keys.length];divisionTask=division.make(level,seed||1);source={family:'division',title:'Лаборатория деления уголком'};rule=division.levels[level].idea;task={kind:'input',prompt:divisionTask.dividend+' : '+divisionTask.divisor};steps=division.plan(divisionTask).actions;
 }else{
  const generate=percentPart&&generatorVersion===1?bank[contentId].v1:bank[contentId];
  source=generate(seed);rule=source.rule||'';
  if(source.family==='division'){
   const t=source.task,rows=source.config.lessons[t.mode]||[];
   lessons=rows.map(r=>({title:r[0],short:r[1],lead:r[2],html:r[3],question:question(r[4])}));rule=source.config.rules[t.mode]||'';
   task={kind:'input',prompt:t.original,label:source.config.meta[t.mode].title};
   if(t.mode==='quotientDigit')steps=[{kind:'digit',prompt:'Какая цифра частного подходит к '+t.partial+' : '+t.d+'?',answer:String(t.steps[0].qd),hint:'Выбери наибольшую цифру от 0 до 9, произведение которой на делитель не больше '+t.partial+'.'}];
   else{divisionTask={level:t.mode,dividend:t.origDividend||t.original.split(' : ')[0],divisor:t.origDivisor||String(t.d)};steps=division.plan(divisionTask).actions;}
   if(contentId==='multiplication-division/long-division-mixed-checkpoint'){
    const tasks=source.makeCheck();steps=[];lessons=[];
    tasks.forEach((t,index)=>{
     const item={level:t.mode,dividend:t.origDividend||t.original.split(' : ')[0],divisor:t.origDivisor||String(t.d)},actions=division.plan(item).actions,startIndex=steps.length;
     steps.push(...actions.map(a=>({...a,taskIndex:index})));
     divisionTasks.push({task:item,prompt:t.original,startIndex,endIndex:steps.length});
     lessons.push(...(source.config.lessons[t.mode]||[]).map(r=>({title:source.config.meta[t.mode].short+': '+r[0],short:r[1],lead:r[2],html:r[3],question:question(r[4])})));
    });
    divisionTask=divisionTasks[0].task;task={kind:'input',prompt:divisionTasks[0].prompt,label:source.title};
    rule=tasks.map(t=>'<p>'+source.config.rules[t.mode]+'</p>').join('');
   }
  }else{
   task=question(source.task);
   lessons=source.lessons.map(l=>({title:l.title,short:l.short||l.title,lead:l.lead||l.intro||'',html:l.html||'',question:question(typeof l.question==='function'?l.question():l.question)}));
   // Preserve the exact practice text in saved v1 tasks, including hints.
   if(contentId==='units-area'&&generatorVersion===1){
    if(task.skill==='m2cm2'){
     task.hint1='1 м² = 10 000 см².';
     task.hint2='Умножьте на 10 000.';
    }else if(task.skill==='area'){
     const cm=Number(task.prompt.match(/<strong>(\d+) см<\/strong>/)[1]);
     task.hint2=`${cm} см = ${String(cm/100).replace('.',',')} м.`;
    }
   }
   // Version 1 envelopes are stored with their complete original explanation.
   if(contentId==='units-area' && generatorVersion===1){
    const lesson=lessons[1];
    lesson.lead='1 м = 100 см, значит 1 м² = 100 · 100 см².';
    lesson.html='<div class="formula">1 м² = 10 000 см²</div><div class="callout">Главная ловушка: нельзя переводить площадь только умножением на 100.</div>';
    lesson.question.bad='Проверьте вычисление и попробуйте ещё раз.';
   }
   if(contentId==='percentages/percent-final-checkpoint'){items=source.makeCheck().map(question);task=items[0];}
  }
 }
 const taskSpec={schema:'mathexam-remediation-task',contentVersion:1,contentId,seed,family:source.family,title:source.title,rule,task,lessons,steps,items,divisionTask,divisionTasks};
 // Missing marker is the original generator forever; do not reinterpret saved
 // conditions when new practice expands the pool of numbers.
 if(generatorVersion===2)taskSpec.generatorVersion=2;
 if(JSON.stringify(taskSpec).length>60000)throw Error('Задание превысило допустимый размер.');
 return {taskSpec,state:fresh()};
}
function guard(spec){if(!spec||spec.schema!=='mathexam-remediation-task'||spec.contentVersion!==1||(spec.contentId!==LAB&&spec.contentId!==ESTIMATE&&!courseStage(spec.contentId)&&!multiplication?.has(spec.contentId)&&!own(bank,spec.contentId))||!Array.isArray(spec.steps)||!Array.isArray(spec.lessons)||!Array.isArray(spec.items))throw Error('Неизвестный формат задания.');}
function length(spec){return spec.steps.length||spec.items.length||1;}
function prefix(spec,answers){
 if(!Array.isArray(answers)||answers.length>length(spec))throw Error('Некорректная последовательность решения.');
 return answers.map((raw,i)=>{text(raw,4000);const ok=spec.steps.length?division.check(raw,spec.steps[i]):checked(raw,spec.items[i]||spec.task);if(!ok)throw Error('В решении пропущен непроверенный этап.');return raw;});
}
function normalize(spec,value){
 guard(spec);if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Некорректное состояние тренажёра.');
 const s=fresh();if(!['practice','learn'].includes(value.view))throw Error('Неизвестный экран.');s.view=value.view;
 s.lessonIndex=integer(value.lessonIndex,Math.max(0,spec.lessons.length-1));s.answers=prefix(spec,value.answers);
 s.step=integer(value.step,length(spec));if(s.step!==s.answers.length)throw Error('Этап не соответствует решению.');
 s.answer=text(value.answer);s.note=text(value.note||'');s.hint=integer(value.hint,3);s.referenceOpen=value.referenceOpen===true;
 if(!Array.isArray(value.lessonAnswers)||value.lessonAnswers.length>spec.lessons.length||!Array.isArray(value.lessonChecked)||value.lessonChecked.length>spec.lessons.length)throw Error('Некорректные ответы к объяснению.');
 s.lessonAnswers=value.lessonAnswers.map(v=>text(v));
 s.lessonChecked=value.lessonChecked.map((v,i)=>v===true&&checked(s.lessonAnswers[i],spec.lessons[i]?.question));
 const f=value.feedback;if(!f||!['none','correct','incorrect','hint','solution'].includes(f.kind)||!['practice','lesson','step'].includes(f.scope))throw Error('Некорректная обратная связь.');
 s.feedback={kind:f.kind,scope:f.scope,step:integer(f.step,Math.max(length(spec),spec.lessons.length)),answer:text(f.answer||'')};
 s.completed=s.answers.length===length(spec);return s;
}
function evaluate(spec,details){
 guard(spec);if(!details||typeof details!=='object')throw Error('Не указан ответ.');const raw=text(details.answer,4000);
 if(details.scope==='lesson'){const i=integer(details.step,spec.lessons.length-1);return {correct:checked(raw,spec.lessons[i].question),complete:false};}
 if(spec.steps.length){if(details.scope!=='step')throw Error('Нужно проверить действие уголка.');const i=integer(details.step,spec.steps.length-1),answers=prefix(spec,details.answers||[]);if(answers.length!==i)throw Error('Сначала завершите предыдущие действия.');const correct=division.check(raw,spec.steps[i]);return {correct,complete:correct&&i===spec.steps.length-1,...((courseStage(spec.contentId)?.guidance&&courseStage(spec.contentId).guidance!=='check')||multiplication?.has(spec.contentId)?{assisted:true}:{})};}
 if(details.scope!=='practice')throw Error('Неизвестный вид проверки.');
 if(spec.items.length){const i=integer(details.step,spec.items.length-1),answers=prefix(spec,details.answers||[]);if(answers.length!==i)throw Error('Сначала ответьте на предыдущие вопросы.');const correct=checked(raw,spec.items[i]);return {correct,complete:correct&&i===spec.items.length-1};}
 const correct=checked(raw,spec.task);return {correct,complete:correct};
}
function list(){return [...Object.keys(bank),LAB,ESTIMATE,...(course?.stages||[]).map(stage=>stage.id),...(multiplication?.stages||[]).map(stage=>stage.id)].sort().map(contentId=>{const title=multiplication?.stages.find(stage=>stage.id===contentId)?.title||courseStage(contentId)?.title||(contentId===ESTIMATE?'Деление: округляем и прикидываем':contentId==='multiplication-division/long-division-quotient-digit'?'Деление: подбираем одну цифру':contentId===LAB?'Лаборатория деления уголком':bank[contentId](1).title);return {id:'oge-basics:'+contentId,trainerId:'oge-basics',contentId,contentVersion:1,title,position:null,topicId:'foundation',url:'/trainers/oge-basics/'+contentId+'.html'};});}
function describe(spec){guard(spec);return {title:spec.title,prompt:spec.items.length?'Итоговая проверка: '+spec.items.length+' заданий по всем навыкам темы.':spec.task.prompt,contentId:spec.contentId,steps:length(spec)};}
const api={list,create,normalize,validate:normalize,evaluate,describe,equal,checked};if(node)module.exports=api;else root.MathExamRemediation=api;
})(typeof window==='undefined'?globalThis:window);
