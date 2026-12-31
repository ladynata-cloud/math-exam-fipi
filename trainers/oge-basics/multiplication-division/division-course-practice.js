/* Public pages use the same task, validator and renderer as the cabinet. */
(function(){
 'use strict';
 if(window.MathExamRemediationManaged)return;
 const C=window.DivisionCourse,M=window.MultiplicationColumn,A=window.MathExamRemediation,id=document.body.dataset.courseId;
 if((!C?.has(id)&&!M?.has(id))||!A)return;
 window.MathExamRemediationManaged=true;
 window.MathExamDivisionCourseLocal=true;
 const key='mathExamBasics.divisionCourse.v1.'+id;
 const historyKey='mathExamBasics.divisionCourse.history.v1.'+id;
 const host=document.getElementById('course-local-root')||document.getElementById('learning-remediation-root');
 host.id='learning-remediation-root';
 const notice=document.createElement('p');notice.className='course-local-notice';notice.setAttribute('role','status');host.before(notice);
 let seed=1,created=A.create(id,seed),assisted=false,errors=0,storage,blocked=false,historyBlocked=false,historySaved=false,warning='';
 let lastSaved=null,refreshed=false,unsaved=false;
 // The latest unfinished example can be reopened without overwriting a solved result.
 let parked=null,returned=false;
 const resume=document.createElement('button');
 resume.type='button';resume.hidden=true;resume.className='lm-primary';
 resume.textContent='К предыдущему черновику';host.before(resume);
 function unpack(saved){
  if(!saved||saved.version!==1||!Number.isInteger(saved.seed)||saved.seed<0||saved.seed>4294967295||!Number.isInteger(saved.errors)||saved.errors<0||saved.errors>1000000||typeof saved.assisted!=='boolean'||(saved.generatorVersion!==undefined&&![1,2].includes(saved.generatorVersion)))throw Error('format');
  // A record without a generator marker belongs to the original generator.
  const next=A.create(id,saved.seed,{generatorVersion:saved.generatorVersion??1}),state=A.normalize(next.taskSpec,saved.state);
  return {seed:saved.seed,created:{taskSpec:next.taskSpec,state},assisted:saved.assisted||state.hint>0||state.view==='learn',errors:saved.errors,returned:saved.returned===true};
 }
 function snapshot(){
  const generatorVersion=created.taskSpec.generatorVersion;
  return {version:1,seed,state:created.state,assisted,errors,...(returned?{returned:true}:{}),
   ...(generatorVersion===undefined?{}:{generatorVersion})};
 }
 function restore(raw){
  const saved=JSON.parse(raw),current=unpack(saved);
  // Validate both parts before changing anything in the tab.
  if(saved.parked!==undefined&&(saved.parked.parked!==undefined||unpack(saved.parked).created.state.completed))throw Error('draft');
  ({seed,created,assisted,errors,returned}=current);
  parked=saved.parked||null;
 }
 try{
  storage=window.localStorage;
  lastSaved=storage.getItem(key);
  if(lastSaved!==null)restore(lastSaved);
 }catch(_){blocked=true;warning='Не удалось восстановить запись. Она оставлена без изменений. Можно решать, но новая работа здесь не сохранится.';}
 try{
  const raw=storage.getItem(historyKey);
  if(raw!==null){
   const history=JSON.parse(raw);
   if(!history||history.schemaVersion!==1||history.hasCompleted!==true)throw Error('format');
   historySaved=true;
  }
 }catch(_){historyBlocked=true;warning||='Не удалось прочитать историю решённых примеров. Она оставлена без изменений. Можно продолжать тренировку.';}
 function updateNotice(){
  const stage=C.stages.find(s=>s.id===id)||M?.stages.find(s=>s.id===id);
  const result=created.state.completed?(returned?'Знакомый пример закончен'+(assisted?' с помощью.':'.'):stage.guidance==='check'&&!assisted&&!errors?'Три примера решены без подсказок и ошибок. Можно решать ещё.':stage.guidance==='check'?'Три примера решены. Попробуй ещё без помощи.':'Примеры решены по шагам. Продолжай тренировку с новыми числами.'):'';
  notice.textContent=warning||(refreshed?'В другой вкладке работа изменилась. Открыт сохранённый шаг. Проверь ответ и продолжай.':result);
  resume.hidden=!parked;
  if(!notice.textContent&&returned)notice.textContent='Знакомый пример. Ты вернулся к своей работе.'+(assisted?' Сохранилась отметка о помощи.':'');
  if(!notice.textContent&&parked)notice.textContent='Открыт новый пример. Можно вернуться к последнему черновику.';
  notice.hidden=!notice.textContent;
 }
 // Compare only this lesson, before accepting any change or writing history.
 // An edit in an older tab belongs to the old screen. Never replay it on the new one.
 function stale(){
  refreshed=false;
  if(blocked)return false;
  try{
   const current=storage.getItem(key);
   if(current===lastSaved)return false;
   // A draft left only in this tab after a quota failure must stay accessible.
   if(current===null||unsaved)throw Error('cannot safely reload');
   restore(current);
   lastSaved=current;
  }catch(_){
   blocked=historyBlocked=true;
   warning='Не удалось сверить сохранённую работу. Можно решать в этой вкладке, но новые ответы не сохранятся.';
   updateNotice();
   return false;
  }
  refreshed=true;
  if(adapter)apply();else updateNotice();
  return true;
 }
 function saveCompleted(){
  if(created.state.completed&&!historyBlocked&&!historySaved){
   try{storage.setItem(historyKey,JSON.stringify({schemaVersion:1,hasCompleted:true}));historySaved=true;}
   catch(_){warning||='Не удалось сохранить историю решённых примеров в этом браузере. Можно продолжать через кабинет.';}
  }
 }
 function save(){
  saveCompleted();
  if(!blocked){
   const payload=JSON.stringify({...snapshot(),...(parked?{parked}:{})});
   try{storage.setItem(key,payload);lastSaved=payload;unsaved=false;}
   catch(_){unsaved=true;warning||='Не удалось сохранить работу в этом браузере. Оставь страницу открытой или продолжи через кабинет.';}
  }
  updateNotice();
 }
 // Stop a stale click *before* a hint, step check or external detour opens.
 // Cancelling only the custom event would still open a separate help tab.
 document.addEventListener('click',event=>{
  if(event.target.closest?.('#learning-remediation-root button, #lm-help-slot summary, [data-skill-support] a[data-skill]')&&stale()){
   event.preventDefault();event.stopImmediatePropagation();
  }
 },true);
 document.addEventListener('mathexam:skill-support',event=>{
  if(stale()){event.preventDefault();return;}
  if(!created.state.completed)assisted=true;
  save();
  // If the browser cannot persist the attempt, preserve this tab instead.
  if(blocked||warning)event.preventDefault();
 });
 function questionIdentity(spec){return JSON.stringify({contentId:spec.contentId,prompt:spec.task?.prompt,divisionTask:spec.divisionTask});}
 function hasDraft(){
  const s=created.state;
  return !s.completed&&!!(assisted||errors||s.answer||s.step||s.note||s.hint||s.lessonAnswers?.some(Boolean));
 }
 function focusEntry(){
  const field=host.querySelector?.('#lm-answer');
  field?.focus();
 }
 resume.onclick=()=>{
  if(stale()||!parked)return;
  saveCompleted();
  if(created.state.completed&&!historySaved){
   warning||='Не удалось сохранить историю решённых примеров. Текущая работа осталась на экране.';
   updateNotice();return;
  }
  const restored=unpack(parked);
  parked=hasDraft()?snapshot():null;
  ({seed,created,assisted,errors}=restored);returned=true;
  save();apply();focusEntry();
 };
 // Compare the mathematical outputs of each example, not the final
 // multiplication check (which merely reproduces the dividend).
 function targets(spec){
  const groups=spec.divisionTasks.length?spec.divisionTasks:[{prompt:spec.task.prompt,startIndex:0,endIndex:spec.steps.length}];
  return groups.map(({prompt,startIndex,endIndex})=>{
   const steps=spec.steps.slice(startIndex,endIndex);
   const main=steps.find(s=>s.kind==='answer')||steps[steps.length-1];
   const values=[main];
   if(id.endsWith('/course-multiply-bridge')||id.endsWith('/course-bring-digit'))values.push(steps[0]);
   return {prompt,values:values.map(s=>Number(String(s.answer).replace(',','.')))};
  });
 }
 function fresh(previous,next){
  return next.length===previous.length&&next.every((item,i)=>
   !previous.some(old=>old.prompt===item.prompt)&&
   item.values.every((v,k)=>Number.isFinite(v)&&v!==previous[i].values[k]));
 }
 function nextExample(){
  if(stale())return;
  // Save history before replacing the last solved example with unfinished work.
  saveCompleted();
  if(created.state.completed&&!historySaved){
   // A browser can allow replacing an existing key while refusing a new key.
   // Keep the last completed record until its history marker is durable.
   blocked=true;
   warning='Не удалось сохранить историю решённых примеров. Последняя запись оставлена без изменений. Можно решать дальше, но новая работа здесь не сохранится.';
  }
  const previous=questionIdentity(created.taskSpec),before=targets(created.taskSpec);
  const reserved=parked?questionIdentity(unpack(parked).created.taskSpec):null;
  let nextSeed=seed;
  for(let tries=0;tries<64;tries++){
   // Neighbouring mixed-radix seeds can leave the third example
   // identical for many iterations. Keep the usual order first.
   nextSeed=(seed+(tries<3?tries+1:Math.imul(tries-2,2654435761)))>>>0;
   const next=A.create(id,nextSeed);
   const identity=questionIdentity(next.taskSpec);
   if(identity===previous||identity===reserved||!fresh(before,targets(next.taskSpec)))continue;
   if(hasDraft())parked=snapshot();
   seed=nextSeed;created=next;assisted=false;errors=0;returned=false;
   save();apply();focusEntry();return;
  }
  warning||='Не удалось подобрать другой пример. Твоя работа остаётся на экране.';
  apply();
 }
 let adapter;
 function apply(){
  const spec=JSON.parse(JSON.stringify(created.taskSpec));spec.trainerId='oge-basics';spec.id=id;
  adapter.applyState({taskSpec:spec,state:created.state,readOnly:false});updateNotice();
 }
 window.MathExamLearning={register(value){
  adapter=value;
  adapter.subscribe(event=>{
   if(event.kind==='new-task'){
    // Run after the old button's handler has finished updating its label.
    queueMicrotask(nextExample);
    return;
   }
   if(stale())return;
   created.state=A.normalize(created.taskSpec,event.state);
   if(event.kind==='hint'||created.state.hint>0||created.state.view==='learn')assisted=true;
   if(event.kind==='check'){
    const result=A.evaluate(created.taskSpec,event.details);
    if(result.assisted)assisted=true;
    if(!result.correct)errors=Math.min(1000000,errors+1);
   }
   save();
  });
  apply();
 }};
 const start=document.getElementById('practice'),practice=document.getElementById('view-practice');
 function showPractice(focus=false){
  practice.hidden=false;start.hidden=true;
  const intro=start.closest('.course-practice-start');if(intro)intro.hidden=true;
  if(focus)host.querySelector('#lm-answer')?.focus({preventScroll:true});
 }
 start.onclick=()=>showPractice(true);
 showPractice();
 updateNotice();
})();
