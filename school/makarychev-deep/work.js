'use strict';
const WORK={7:{},8:{},9:{}};
function mission(q,steps,ask,predict,label,value,watch,explain,errors,transfer){
 return {q,steps,ask,predict,label,value,watch,explain,errors,transfer}
}
const unitSteps={
 probe:'Проверка основы',method:'Выбор способа',base:'Вспомнить правило',guide:'Решение по шагам',
 model:'Проверка догадки',a:'Самостоятельная А',b:'Самостоятельная Б',c:'Самостоятельная В',
 use:'Новая ситуация',extra:'Другая задача',reserve:'Задача со звёздочкой',later:'Через 2–3 дня'
};
const unitUrl=n=>'unit/'+G+'/'+n, workUrl=(n,key)=>'work/'+G+'/'+n+'/'+key,
 journalUrl=n=>'journal/'+G+(n?'/'+n:''),paperUrl=n=>'cards/'+G+'/'+n,
 unitId=n=>G+'.'+n,unitData=n=>P.units?.[unitId(n)]||{},
 job=(n,key)=>unitData(n)[key],hasJob=(n,key)=>!!job(n,key)?.done,
 today=()=>Date.now(),ownKeys=['a','b','c'],applyKeys=['use','extra','reserve'],
 earlyKeys=['probe','method'],oldIndex={probe:0,method:5,base:1,use:6,extra:7,reserve:3},
 seriesIndex={guide:0,a:1,b:2,c:3,later:4};
let U=null;
function simpleStep(q){
 return {ask:q[0],ans:q[1],hint:q[2],ok:q[3]}
}
function unitStep(a){
 return {ask:a[0],ans:String(a[1]),mistake:String(a[2]),feedback:a[3],hint:a[4],cue:a[5],ok:a[6]}
}
function unitJob(g,n,key){
 const t=DATA[g][n-1],m=WORK[g][n](seriesIndex[key]??0),q=t.tasks[oldIndex[key]];
 if(key==='model')return {m};
 let full=m.steps.map(unitStep),last=full.at(-1),first=simpleStep(q||t.tasks[0]);
 if(key==='method')first.errors=m.errors;
 if(key==='base')return {m,q:'Два коротких действия',steps:[first,simpleStep(t.tasks[2])]};
 if(key==='guide')return {m,q:m.q,steps:full};
 if(ownKeys.includes(key)||key==='later')return {m,q:m.q,steps:[{...last,ask:'',hint:full[0].hint,cue:full[0].cue}],full};
 if(key==='use')return {m,q:q[0],steps:[{...first,ask:''},unitStep(m.transfer)],full:[unitStep(m.transfer),{...first,ask:'Вернись к вопросу задачи.'}]};
 return {m,q:q[0],steps:[{...first,ask:''}]}
}
function classicOverlap(n,i){
 return !!job(n,({0:'probe',1:'base',2:'base',3:'reserve',5:'method',6:'use',7:'extra'})[i])
}
function alreadySeen(n,key){
 const old=oldIndex[key];
 return old!==undefined&&(!!entry(n,old)||key==='base'&&!!entry(n,2))
}
function firstWin(n,keys){return keys.find(k=>job(n,k)?.solo)}
function transferStamp(n,u=unitData(n)){
 return applyKeys.filter(k=>u[k]?.solo).map(k=>u[k].when).sort((a,b)=>a-b)[0]
}
function dueUnit(n){
 const stamp=transferStamp(n);
 if(!stamp||hasJob(n,'later'))return null;
 return {opens:stamp+2*day,closes:stamp+3*day,ready:today()>=stamp+2*day,late:today()>stamp+3*day}
}
function unitDuePanel(){
 const rows=course().map(t=>[t,dueUnit(t.n)]).filter(a=>a[1]).sort((a,b)=>a[1].opens-b[1].opens);
 if(!rows.length)return '';
 let ready=rows.filter(([,d])=>d.ready).length;
 return `<details class="base panel noprint" ${ready?'open':''}><summary><span>Повторение по темам</span><b>${ready?'Пора проверить · '+ready:'Ближайшее · '+date(rows[0][1].opens)}</b></summary><div class="stack tight">
 ${rows.map(([t,d])=>go(workUrl(t.n,'later'),'П. '+t.n+' · '+math(t.title)+' · '+(d.late?'позже срока':date(d.opens)+' – '+date(d.closes)),'link')).join('')}</div></details>`
}
function resultWord(r){
 if(!r)return '';
 if(!r.done)return 'В работе';
 if(r.experiment)return r.hit?'Прогноз подтвердился':'Сравнил с моделью';
 if(r.skip)return 'Не знаю';
 if(r.seen)return 'Уже встречалось';
 if(r.solo)return r.delayed?'В срок, без помощи':r.late?'Верно, позже срока':'Сразу верно';
 if(r.reveal)return 'После разбора';
 if(r.help)return 'С помощью';
 return r.failed?'Нужно повторить':'После исправления'
}
function needBasics(n){return earlyKeys.some(k=>hasJob(n,k)&&!job(n,k).solo)}
function availableTask(n,keys){
 return keys.find(k=>!hasJob(n,k)&&!alreadySeen(n,k))||keys.find(k=>!hasJob(n,k))
}
function unitNext(n){
 let due=dueUnit(n),u=unitData(n);
 if(due?.ready)return 'later';
 let current=Object.keys(unitSteps).filter(k=>u[k]&&!u[k].done).sort((a,b)=>u[b].touched-u[a].touched)[0];
 if(current)return current;
 if(!u.probe?.done)return 'probe';
 if(!u.method?.done)return 'method';
 if(needBasics(n)&&!u.base?.done&&!u.guide?.done&&!firstWin(n,ownKeys))return 'base';
 if(!u.guide?.done&&!firstWin(n,ownKeys)&&!transferStamp(n)&&(needBasics(n)||u.a&&!u.a.solo||u.use&&!u.use.solo))return 'guide';
 if(!u.model?.done)return 'model';
 if(!firstWin(n,ownKeys)&&availableTask(n,ownKeys))return availableTask(n,ownKeys);
 if(!transferStamp(n)&&availableTask(n,applyKeys))return availableTask(n,applyKeys);
 if(!u.guide?.done&&!transferStamp(n))return 'guide';
 return due?'wait':u.later?.solo?'next':'paper'
}
function unitStatus(n){
 const d=dueUnit(n);
 if(d?.ready)return 'Пора повторить';
 if(d)return 'Повторить с '+date(d.opens);
 if(job(n,'later')?.done)return job(n,'later').solo?'Повторено':'Нужна новая проба';
 if(!Object.keys(unitData(n)).length)return '';
 return unitSteps[unitNext(n)]||'Проверка в тетради'
}
function nextAction(n,k=unitNext(n),style='btn'){
 const next=n<size[G]?go(unitUrl(n+1),'Следующая тема'+icon('arrow'),style):go(journalUrl(),'К итогам класса',style);
 if(['next','wait'].includes(k))return next;
 if(k==='paper')return go(paperUrl(n),'Проверить на бумаге',style);
 let action=!job(n,k)?({probe:'Что мне непонятно?',method:'Выбрать способ',base:'Восстановить основу',guide:'Решить по шагам',model:'Проверить догадку',a:'Попробовать самому',b:'Решить новую задачу',c:'Ещё раз без помощи',use:'Применить способ',extra:'Другое условие',reserve:'Проверить на сложной задаче',later:'Проверить через время'})[k]:'Продолжить · '+unitSteps[k];
 return go(workUrl(n,k),action+icon('arrow'),style)
}
function followText(n,k){
 let d=dueUnit(n);
 if(k==='wait'&&d)return 'Для проверки откроется другая задача. Срок — '+date(d.opens)+' – '+date(d.closes)+'.';
 if(k==='later')return d?.late?'Проверка доступна. Срок уже прошёл, результат сохраним отдельно.':'Реши задачу ещё раз с другими данными.';
 return ({probe:'Две короткие пробы покажут, с чего начать.',method:'Выбери первый ход. Печатать объяснение не нужно.',base:'Повторим два действия, которые пригодятся в задаче.',guide:'Выполни каждое действие. Если ошибёшься, получишь вопрос по этому шагу.',model:'Сделай прогноз. Измени данные и проверь свою догадку.',a:'Проверь, получится ли решить самому.',b:'Здесь другие данные. Предыдущая помощь не влияет на эту попытку.',c:'Попробуй ещё раз на новых данных.',use:'Примени способ в другом условии. После ответа проверь важный переход.',extra:'Попробуй применить тот же приём в другом условии.',reserve:'Ещё одно условие для самостоятельной проверки.',next:'Повторение пройдено. Можно переходить к следующему пункту.',paper:'Для новой независимой пробы приготовлены два письменных варианта.'})[k]
}
function unitMeta(n){
 let t=lesson(n);return `<div class="row spread noprint">${go(home(t.ch),icon('back')+'Глава '+t.ch,'link')}<div class="row">${go(journalUrl(n),icon('chart')+'Учителю','link')}${act('teacher()','Ссылка','link')}</div></div>`
}
function unitHome(t){
 let n=t.n,k=unitNext(n),d=dueUnit(n),ok=!!transferStamp(n);
 let groups=[['Проверить основу',earlyKeys],['Разобраться',['base','guide','model']],['Решить самостоятельно',ownKeys],['Применить способ',applyKeys],['Повторить',['later']]];
 render(`<div class="stack unit">${unitMeta(n)}
 <section class="modintro"><div class="stack"><div class="eyebrow">${G} класс · ${caption(t)}</div>
 <h1>${math(t.title)}</h1><p>Научишься ${math(t.goal.replace(/\.$/,''))}.</p>
 <div class="row">${nextAction(n,k)}${go(read(n),'Правило и пример','btn secondary')}</div></div>
 <aside class="ministat"><h3>${unitSteps[k]||'Дальше'}</h3>
 <div class="dots">${[earlyKeys.every(j=>hasJob(n,j)),hasJob(n,'model'),firstWin(n,ownKeys),ok,job(n,'later')?.solo].map((x,i)=>'<span class="'+(x?'ok':'')+'">'+(i+1)+'</span>').join('')}</div><p>${followText(n,k)}</p></aside></section>
 <div class="modlayout"><section class="stack tight"><h2>Маршрут по теме</h2>
 ${groups.map(([name,jobs],i)=>`<div class="panel roadrow"><span class="badge">${i+1}</span><div class="stack tight"><b>${name}</b>
 <div class="row">${jobs.map(j=>{let r=job(n,j),txt=j==='later'&&!d&&!r?'Когда откроется проверка':unitSteps[j],s=r?.entry&&!earlyKeys.every(a=>hasJob(n,a))?'Ответ сохранён':resultWord(r);
 return go(workUrl(n,j),txt+(s?' · '+s:''),j===k?'btn small':'link')}).join('')}</div></div></div>`).join('')}</section>
 <aside class="stack"><section class="panel pad stack tight"><h3>Материалы</h3>
 ${go(paperUrl(n),icon('print')+'Два варианта для тетради','link')}
 ${go(linkTo(n,nextI(n)),'Практика по учебнику','link')}
 ${go('lab/'+G+'/'+t.ch,'Опыт по главе','link')}
 ${inside(t)?go(studioUrl(),'Углублённая мастерская','link'):''}
 ${go(journalUrl(n),'Отчёт и устный вопрос','link')}</section>
 <section class="rule stack tight"><h3>Без набора текста</h3><p>Выбери ход или введи число. Длинное решение можно вести в тетради. С первого раза учитываются только ответы без помощи и исправлений.</p></section>
 ${go('map/'+G,'Все темы класса','link')}</aside></div>
 <div class="row spread">${n>1?go(unitUrl(n-1),icon('back')+'Пункт '+(n-1),'link'):''}${n<size[G]?go(unitUrl(n+1),'Пункт '+(n+1)+icon('arrow'),'link'):go(journalUrl(),'Итоги класса','link')}</div></div>`,t.title)
}
function unitMap(){
 render(`<div class="stack unit"><div class="row spread">${go(home(chap),icon('back')+'Программа','link')}${go(journalUrl(),'Отчёт по классу','link')}</div>
 <h1>Все темы · ${G} класс</h1>${unitDuePanel()}
 ${CH[G].map((title,i)=>`<section class="panel"><div class="chTitle"><span class="eyebrow">Глава ${i+1}</span><h2>${math(title)}</h2></div>${group(i+1).map(topic).join('')}</section>`).join('')}</div>`,'Все темы')
}


// История содержит только варианты, числа и отметки о помощи.
const stepList=(d,r)=>r.repair?[d.steps[0],...d.full]:d.steps;
function cellStats(d,r,origin){
 let seq=stepList(d,r);
 r.help=!!r.repair;r.reveal=false;r.failed=false;r.solo=false;r.done=false;r.delayed=false;r.late=false;
 for(let [i,c] of r.cells.entries()){
  let step=seq[i],last=c.tries.at(-1),first=c.tries[0];
  if(c.tier||c.show||c.focus!=null)r.help=true;
  if(c.show)r.reveal=true;
  if(first&&!evaluate(step,first)?.ok)r.failed=true;
  if(i===seq.length-1&&(last&&(r.entry||evaluate(step,last)?.ok)))r.done=true
 }
 r.skip=r.entry&&r.cells[0].tries[0]==='?';
 r.solo=!!(r.done&&!r.seen&&!r.help&&!r.failed&&!r.skip);
 if(origin&&r.done){
  r.delayed=!!(r.solo&&r.opened>=origin+day*2&&r.when<=origin+day*3);
  r.late=r.when>origin+day*3
 }
}
function importUnits(p,u,check){
 u.units={};
 const stamp=x=>Number.isSafeInteger(x)&&x>0;
 const orderOK=x=>Array.isArray(x)&&x.length===3&&[0,1,2].every(i=>x.includes(i));
 for(const [id,rec] of Object.entries(p.units||{})){
  let [g,n]=id.split('.').map(Number);
  check(/^[789]\.\d{1,2}$/.test(id)&&DATA[g][n-1]&&rec&&typeof rec==='object');
  const unit=u.units[id]={};
  for(let key of Object.keys(unitSteps)){
   let v=rec[key];if(!v)continue;
   check(stamp(v.opened)&&stamp(v.touched));
   const r=unit[key]={opened:v.opened,touched:v.touched,seen:!!v.seen,entry:earlyKeys.includes(key)};
   if(key==='model'){
    r.experiment=true;
    if(v.pick!=null){check(Number.isInteger(v.pick)&&v.pick>=0&&v.pick<3);r.pick=v.pick}
    if(v.focus!=null){check(Number.isInteger(v.focus)&&v.focus>=0&&v.focus<4);r.focus=v.focus}
    r.moved=!!v.moved;r.done=!!v.done;
    if(r.done)check(r.pick!=null&&r.moved);
    if(r.pick!=null)r.hit=r.pick===expData(g,n).correct;
    continue
   }
   let d=unitJob(g,n,key);r.repair=!!v.repair;
   check(!r.repair||!!d.full);
   let seq=stepList(d,r);
   check(Array.isArray(v.cells)&&v.cells.length>0&&v.cells.length<=seq.length);
   r.cells=v.cells.map((c,i)=>{
    const step=seq[i];check(c&&Array.isArray(c.tries)&&c.tries.length<=500);
    let z={tries:c.tries.slice(),tier:c.tier||0,show:!!c.show};
    check(z.tries.every(x=>typeof x==='string'&&x.length<=80&&(x==='?'&&r.entry||evaluate(step,x))));
    check([0,1,2].includes(z.tier));
    if(c.draft!=null){check(typeof c.draft==='string'&&c.draft.length<=80);z.draft=c.draft}
    if(c.order){check(orderOK(c.order));z.order=c.order}
    if(c.focus!=null){check([0,1,2].includes(c.focus));z.focus=c.focus}
    if(i<v.cells.length-1&&!(i===0&&r.repair))check(evaluate(step,z.tries.at(-1))?.ok);
    return z
   });
   if(v.when!=null){check(stamp(v.when)&&v.when>=r.opened);r.when=v.when}
   const origin=key==='later'&&transferStamp(n,unit);
   if(key==='later')check(origin&&r.opened>=origin+2*day);
   cellStats(d,r,origin);if(r.done)check(r.when)
  }
 }
 for(const g of [7,8,9]){
  let route=p.resume?.[g],a=typeof route==='string'&&route.split('/');
  if(a&&+a[1]===g&&a[0]==='work'&&u.units[g+'.'+a[2]]?.[a[3]]&&Object.hasOwn(unitSteps,a[3])&&a.length===4)u.resume[g]=route
 }
}
function visitWork(t,k){
 const n=t.n,key=unitId(n),d=unitJob(G,n,k);
 if(k==='later'&&!job(n,k)&&!dueUnit(n)?.ready){
  let due=dueUnit(n),target=availableTask(n,applyKeys);
  render(`<div class="stack compact panel pad"><h1>Проверка через 2–3 дня</h1><p>${due?'Новое условие появится '+date(due.opens)+'. Срок до '+date(due.closes)+'.':'Сначала примени способ в другом условии с первой попытки без помощи.'}</p><div class="row">${!due&&target?nextAction(n,target):''}${go(unitUrl(n),'К теме','link')}</div></div>`,'Повторение');return
 }
 P.units??={};let set=P.units[key]??={};
 let r=set[k]??={opened:today(),seen:alreadySeen(n,k),entry:earlyKeys.includes(k),cells:[{tries:[]}]};
 if(!r.done)r.seen||=alreadySeen(n,k);
 r.touched=today();U={n,t,k,r,d};
 if(!r.done)P.resume[G]=workUrl(n,k);
 P.last[G]=n;
 if(k==='model'){r.experiment=true;renderExp();return}
 renderWork()
}
function currentWork(){
 let {d,r}=U,i=r.cells.length-1,seq=stepList(d,r);return {c:r.cells[i],s:seq[i],i,seq}
}
function workInput(_,v){if(!U||U.r.done)return;currentWork().c.draft=String(v);save()}
function respond(skip=false){
 const {r,d,n,k}=U,{s,c,i,seq}=currentWork();
 if(r.done||skip&&!r.entry)return;
 let v=skip?'?':String(c.draft??'').trim(),out=evaluate(s,v);
 if(!skip&&!out){$('#workMsg').textContent=Array.isArray(s.ans)?'Выбери вариант.':'Введи число, например −3, 0,25 или 1/4. На ноль делить нельзя.';return}
 r.seen||=alreadySeen(n,k);
 c.tries.push(v);c.draft='';r.touched=today();
 if(r.entry||out.ok){
  if(i+1<seq.length)r.cells.push({tries:[]});else r.when=today()
 }else{
  if(c.tries.length>1)c.tier=Math.min(s.cue?2:1,(c.tier||0)+1);
  delete c.focus
 }
 cellStats(d,r,k==='later'&&transferStamp(n));
 if(k==='probe'&&!hasJob(n,'method')){save();location.hash=workUrl(n,'method');return}
 if(k==='method'&&!hasJob(n,'probe')){save();location.hash=workUrl(n,'probe');return}
 if(r.done)P.resume[G]=unitUrl(n);
 renderWork()
}
function helpWork(kind,pos){
 const {r,d}=U,{s,c}=currentWork();if(r.done||r.entry)return;
 if(kind==='hint')c.tier=Math.min(s.cue?2:1,(c.tier||0)+1);
 if(kind==='show')c.show=true;
 if(kind==='focus')c.focus=pos;
 if(kind==='repair'&&d.full&&!r.repair){r.repair=true;r.cells=[r.cells[0],{tries:[]}]}
 cellStats(d,r);renderWork()
}
function ownValue(s,v){return v==='?'?'Не знаю':v==null?'—':math(evaluate(s,v)?.val??v)}
function issueText(s,v){
 if(v==='?'||v==null)return s.hint;
 if(Array.isArray(s.ans))return s.errors?.[+v-1]||s.hint;
 if(s.mistake!=null&&same(v,s.mistake))return s.feedback;
 const a=rational(v),b=rational(s.ans);
 if(a&&b&&a[0]*b[1]===-b[0]*a[1]&&a[0]!==0n)return 'Модуль числа подходит. Проверь знак.';
 return ''
}
function explainStep(s){return `<p>${math(s.ok)}</p><p><b>Ответ</b> · ${math(answer(s.ans))}</p>`}
function feedbackWork(c,s){
 const full=U.d.full&&!U.r.repair&&U.r.cells.length===1?U.d.full:null;
 if(!c.tries.length&&!c.tier&&!c.show)return '';
 const v=c.tries.at(-1),msg=issueText(s,v),tips=new Set();
 if(v!=null&&msg)tips.add(msg);
 if(c.focus!=null)tips.add([s.hint,s.cue||s.hint,'Проверь вычисление. '+(s.cue||s.hint)][c.focus]);
 if(c.tier)tips.add(c.tier===1?s.hint:s.cue);
 if(c.tier===1&&msg===s.hint&&s.cue)tips.add(s.cue);
 return `<div class="notice stack tight" role="status">${v!=null?'<b>Твой ответ · '+ownValue(s,v)+'</b>':''}
 ${v!=null&&!msg&&c.focus==null&&!c.show?'<p>Где возникла трудность?</p><div class="row">'+['Начать','Выбрать действие','Посчитать'].map((l,i)=>act("helpWork('focus',"+i+")",l,'btn secondary small')).join('')+'</div>':''}
 ${full&&c.tier&&U.k!=='use'?'<b>'+math(full[0].ask)+'</b>':''}
 ${[...tips].filter(Boolean).map(t=>'<p>'+math(t)+'</p>').join('')}
 ${c.show?'<b>Разбор</b>'+(full?'<ol>'+full.map(a=>'<li>'+math(a.ok)+'</li>').join('')+'</ol><b>Ответ · '+math(answer(s.ans))+'</b>':explainStep(s)):''}</div>`
}
function workHead(n){
 return `<div class="row spread noprint">${go(unitUrl(n),icon('back')+'К теме','link')}<div class="row">${go(journalUrl(n),'Учителю','link')}${act('teacher()','Ссылка','link')}</div></div>`
}
function workEnd(){
 const {n,k,d,r}=U;let next=unitNext(n);
 let info='';
 if(r.entry){
  if(!earlyKeys.every(j=>hasJob(n,j)))return nextAction(n,!hasJob(n,'probe')?'probe':'method');
  info=earlyKeys.map(j=>{
   let z=job(n,j),s=unitJob(G,n,j).steps[0],v=z.cells[0].tries[0],ok=evaluate(s,v)?.ok;
   return `<section class="stack tight itemline"><b>${unitSteps[j]} · ${ok?'верно':z.skip?'не знаю':'проверь'}</b><p>${math(unitJob(G,n,j).q)}</p><p class="sm">Твой ответ · ${ownValue(s,v)}${z.seen?' · уже встречалось':''}</p>
   <p>${math(ok?s.ok:issueText(s,v)||s.hint)}</p>${!ok?'<details><summary>Посмотреть объяснение</summary>'+explainStep(s)+'</details>':''}</section>`
  }).join('')
 }else{
  const list=d.full||d.steps;
  info=`<section class="notice correct stack tight"><b>${resultWord(r)}</b><p>${math(d.steps.at(k==='use'?0:-1).ok)}</p>
  ${list.length>1?'<details><summary>Сверить решение по шагам</summary><ol>'+list.map(z=>'<li>'+math(z.ok)+'</li>').join('')+'</ol></details>':''}</section>`
 }
 if(k==='base'&&!hasJob(n,'guide'))next='guide';
 if(k==='guide'&&!hasJob(n,'model'))next='model';
 if(ownKeys.includes(k)&&!r.solo)next=availableTask(n,ownKeys)||(!hasJob(n,'guide')?'guide':'paper');
 if(ownKeys.includes(k)&&r.solo&&!transferStamp(n))next=availableTask(n,applyKeys)||'paper';
 if(applyKeys.includes(k)){
  let due=dueUnit(n);
  next=due?(due.ready?'later':'wait'):hasJob(n,'later')?(job(n,'later').solo?'next':'paper'):availableTask(n,applyKeys)||'paper'
 }
 if(k==='later')next=r.solo?'next':'paper';
 return `<div class="stack">${info}
 <p>${followText(n,next)}</p><div class="row">${nextAction(n,next)}${go(journalUrl(n),'Мои результаты','link')}</div></div>`
}
function renderWork(){
 const {n,t,k,r,d}=U,{c,s,i,seq}=currentWork(),more=i>0&&!r.repair&&seq[i-1];
 const full=d.full&&!r.repair&&i===0;
 let count=seq.length-(r.repair?1:0);
 let body=r.done?workEnd():`<form id="workForm" class="stack" onsubmit="event.preventDefault();respond()">
 ${more&&k!=='use'?'<div class="good">'+math(more.ok)+'</div>':''}
 ${k==='use'&&i===1&&!r.repair?'<p class="good">Ответ принят. Проверь один переход.</p>':''}
 ${s.ask&&s.ask!==d.q?'<p class="stepq">'+math(s.ask)+'</p>':''}
 ${feedbackWork(c,s)}
 ${numOrChoice(s,c,'workInput')}<span class="warm" id="workMsg" role="status"></span>
 <div class="row"><button class="btn" type="submit">${r.entry?'Дальше':c.tries.length?'Проверить ещё раз':'Проверить'}${icon('arrow')}</button>
 ${r.entry?act('respond(true)','Не знаю','btn secondary'):''}
 ${!r.entry&&!c.show&&(c.tier||0)<(s.cue?2:1)?act("helpWork('hint')",c.tier?'Ещё подсказка':'Подсказка','btn pale'):''}</div>
 ${r.entry?'':'<div class="row">'+(full?act("helpWork('repair')",'Решить по шагам','link'):'')+(!c.show?act("helpWork('show')",'Показать разбор','link'):'')+'</div>'}
 </form>`;
 render(`<div class="compact stack skill unit">${workHead(n)}
 <section class="panel pad stack">
 <div class="row spread"><span class="eyebrow">${G} класс · п. ${n} · ${unitSteps[k]}</span>
 ${r.done?'':r.entry?'<span class="tag">'+(k==='probe'?1:2)+' из 2</span>':count>1&&!(k==='use'&&i===0&&!r.repair)?'<span class="tag">Шаг '+(i+1-(r.repair?1:0))+' из '+count+'</span>':''}</div>
 ${r.done&&r.entry?'<h1>С чего начать</h1>':'<h1 class="q">'+math(d.q)+'</h1>'}
 ${body}</section><p class="sm">${r.entry?'Сохраняется первый выбор. Объяснения откроются после обеих проб.':r.done?'Устное обоснование можно обсудить отдельно.':r.seen?'Задача уже встречалась. Это тренировка.':'Помощь и исправления учитываются отдельно.'}</p></div>`,unitSteps[k]);save()
}


// Сравнение четырёх отдельных примеров. Никогда не используем условия из зачёта.
const changeWords=['Уменьшится','Не изменится','Увеличится'];
function showNum(v){
 let round=typeof v==='number'?Math.round(v*10000)/10000:v;
 const approximate=typeof v==='number'&&Math.abs(v-round)>1e-10;
 return (approximate?'≈':'')+String(round).replace(/^-/, '−').replace(/(\d)\.(\d)/g,'$1,$2')
}
function expData(g,n){
 const cases=[7,8,9,10].map(i=>WORK[g][n](i));
 let m=cases[0];
 const ask=g===7&&n<=25?Math.min(m.watch.length-1,[1,1,1,1,2,0,1,1,1,1,1,0,1,0,1,2,2,0,1,1,2,2,2,0,0][n-1]):m.watch.length-1;
 return {cases,m,ask,correct:1+Math.sign(cases[1].watch[ask][1]-m.watch[ask][1])}
}
function forecast(i){
 const r=U.r;if(r.pick!=null)return;
 r.pick=i;r.hit=i===expData(G,U.n).correct;r.focus=0;r.touched=today();renderExp()
}
function explore(i){
 const r=U.r;if(r.pick==null||!Number.isInteger(i)||i<0||i>3)return;
 r.focus=i;if(i===1)r.moved=true;r.touched=today();save();
 $('#observations').innerHTML=expResults();
 const v=$('#expNow');if(v)v.textContent=showNum(expData(G,U.n).cases[i].value)
}
function endExp(){
 let {r,n}=U;if(!r.moved||r.done)return;
 r.done=true;r.touched=today();P.resume[G]=unitUrl(n);renderExp()
}
function expPlot(cases,index,focus){
 const values=cases.map(m=>m.watch[index][1]),min=Math.min(0,...values),max=Math.max(0,...values),
 y=v=>104-(v-min)/(max-min||1)*73,z=y(0);
 let marks=values.map((v,i)=>{
  let x=43+82*i,y1=y(v),color=i===focus?'var(--primary)':'#72858c';
  return `<g><rect x="${x-15}" y="${Math.min(y1,z)}" width="30" height="${Math.max(Math.abs(y1-z),1.6)}" rx="3" fill="${color}"/>
  <text x="${x}" y="${v<0?y1+16:y1-8}" fill="${i===focus?'var(--primary)':'var(--ink)'}" font-size="${showNum(v).length>7?10:13}" font-weight="700">${esc(showNum(v))}</text>
  <text x="${x}" y="144" fill="${color}" font-size="12">${i+1}</text></g>`
 }).join('');
 const name=cases[0].watch[index][0];
 return `<div class="plotrow stack tight"><b>${math(name)}</b><svg role="img" aria-label="${esc(name+' по порядку вариантов · '+values.map(showNum).join(', '))}" viewBox="0 0 334 151" text-anchor="middle" width="100%"><path d="M5 ${z}H329" stroke="#92a5aa"/>${marks}</svg></div>`
}
function expResults(){
 const {n,r}=U,{cases,m,ask,correct}=expData(G,n),j=r.focus||0,v=cases[j];
 return `<div class="row switches">${cases.map((z,i)=>`<button type="button" class="btn small ${i===j?'':'secondary'}" aria-pressed="${i===j}" onclick="explore(${i});$('#expRange').value=${i}">${i+1} · ${esc(showNum(z.value))}</button>`).join('')}</div>
 <div class="examplebox stack tight"><div class="eyebrow">Вариант ${j+1}</div><p>${math(v.q)}</p>
 <div class="row">${v.watch.map(([l,z])=>`<span class="tag">${math(l)} · ${math(showNum(z))}</span>`).join('')}</div></div>
 <div class="plots">${m.watch.map((_,i)=>expPlot(cases,i,j)).join('')}</div>
 <p class="sm">Под столбиками — номера вариантов. У каждой величины своя шкала.</p>
 ${!r.moved?'<p class="rule">Выбери вариант 2 и сравни его с первым.</p>':
 `<section class="notice stack tight ${r.hit?'correct':''}"><b>${r.hit?'Прогноз подтвердился':'Сравни с прогнозом'}</b>
 <p>${math(m.watch[ask][0])} · ${math(showNum(m.watch[ask][1]))} → ${math(showNum(cases[1].watch[ask][1]))}. ${changeWords[correct]}.</p>
 <p>${math(v.explain)}</p></section>`}
 ${r.done?'<div class="row">'+nextAction(n,firstWin(n,ownKeys)?unitNext(n):availableTask(n,ownKeys)||unitNext(n))+go(unitUrl(n),'К теме','link')+'</div>':r.moved?act('endExp()','Завершить опыт'+icon('arrow')):''}`
}
function renderExp(){
 const {n,r}=U,{cases,m,ask}=expData(G,n);
 render(`<div class="stack compact unit skill">${workHead(n)}
 <section class="stack panel pad"><div class="eyebrow">${G} класс · п. ${n} · Опыт</div>
 <h1 class="q">Сравни два условия</h1>
 ${r.pick==null?`<div class="stack tight">
 <p class="sm">Сравни условия. Вычислять все ответы пока не нужно.</p>
 ${cases.slice(0,2).map((a,i)=>`<div class="examplebox stack tight"><b>${i+1} · ${math(a.label)} = ${math(showNum(a.value))}</b><p>${math(a.q)}</p></div>`).join('')}</div>
 <h3>Что произойдёт с показателем «${math(m.watch[ask][0])}» при переходе от первого варианта ко второму?</h3>
 <div class="row">${changeWords.map((w,i)=>act('forecast('+i+')',w,'btn secondary')).join('')}</div>`:
 `<p class="sm">Мой прогноз · ${changeWords[r.pick]}</p><label class="stack tight"><b>${math(m.label)} · <output id="expNow">${math(showNum(cases[r.focus||0].value))}</output></b><input type="range" min="0" max="3" step="1" value="${r.focus||0}" id="expRange" oninput="explore(+this.value)" aria-label="Вариант опыта"></label>
 <div id="observations" class="stack">${expResults()}</div>`}
 </section></div>`,'Опыт');save()
}
function unitPaper(t,keys=false){
 const n=t.n;
 render(`<div class="compact stack unit">
 <div class="row spread noprint">${go(unitUrl(n),icon('back')+'К теме','link')}${act('unitPaper(T,'+!keys+')',keys?'Без ответов':'Ключ учителю','link')}${act('window.print()',icon('print')+'Печать','btn small')}</div>
 <section class="panel pad stack">
 <div class="eyebrow">Алгебра · ${G} класс · ${caption(t)} · ${keys?'Учителю':'Работа в тетради'}</div><h1 class="q">${math(t.title)}</h1>
 ${keys?'':'<p>Имя ____________________ &nbsp; Дата ____________</p><p>Запиши решение, объясни первый ход и проверь ответ.</p>'}
 ${[5,6].map((k,i)=>{let d=WORK[G][n](k);return `<div class="itemline stack writeblock"><h3>Вариант ${i?'Б':'А'}</h3>
 <p>${math(d.q)}</p>${keys?'<ol>'+d.steps.map(s=>'<li>'+math(s[6])+'</li>').join('')+'</ol><b>Ответ · '+math(answer(d.steps.at(-1)[1]))+'</b><p>'+math(d.ask)+'</p>':'<div class="lines"></div>'}</div>`}).join('')}</section></div>`,'Работа в тетради')
}
function unitReport(t){
 const n=t.n,u=unitData(n),m=WORK[G][n](0),ready=earlyKeys.every(k=>hasJob(n,k));
 let html=Object.keys(unitSteps).map(k=>{
  const r=u[k];if(!r)return '';
  let body='';
  if(k==='model'){
   let {m,ask,correct}=expData(G,n);
   body=`<p>${math(m.watch[ask][0])} · прогноз — ${changeWords[r.pick]||'пока нет'}${r.done?', наблюдение — '+changeWords[correct]:''}.</p>`
  }else if(!r.entry||ready){
   let d=unitJob(G,n,k),seq=stepList(d,r);
   body=`<p>${math(d.q)}</p>`+r.cells.map((c,i)=>{
    const s=seq[i],v=c.tries[0];
    const received=[c.tier?'подсказка '+c.tier:'',c.show?'смотрел разбор':'',c.focus!=null?'затруднение · '+['начало','действие','вычисление'][c.focus]:'',i===0&&r.repair?'перешёл к шагам':''].filter(Boolean).join(' · ');
    const issue=v&&!evaluate(s,v)?.ok?issueText(s,v):'';
    return `<div class="stack tight"><p class="sm">${s.ask?math(s.ask)+' ':''}${v?'Ответ · '+ownValue(s,v)+(c.tries.length>1?' → '+ownValue(s,c.tries.at(-1))+' · попыток '+c.tries.length:''):'Ответа пока нет'}${received?' · '+received:''}</p>
    ${issue?'<p class="warm">'+math(issue)+'</p>':''}</div>`
   }).join('')
  }
  return `<article class="entry stack tight"><div class="row spread">${go(workUrl(n,k),unitSteps[k],'link')}<b>${r.entry&&!ready?'Проба не окончена':resultWord(r)}</b></div>
  <p class="sm">${date(r.opened)}${r.when?' → '+date(r.when):''}</p>${body}</article>`
 }).join('');
 const due=dueUnit(n);
 render(`<div class="compact stack unit">
 <div class="row spread noprint">${go(unitUrl(n),icon('back')+'К теме','link')}${go(journalUrl(),'Все темы класса','link')}${act('window.print()',icon('print')+'Печать','btn small')}</div>
 <div class="eyebrow">${G} класс · п. ${n} · ${esc(P.name)}</div>
 <h1>${math(t.title)}</h1>
 <div class="rule stack tight"><h3>Спросите устно</h3><p>${math(m.ask)}</p><p><b>К опыту</b> · ${math(expData(G,n).m.predict)}</p>
 <p class="sm">Первая попытка, исправление и помощь учитываются отдельно. Число или выбранное действие проверяет тренажёр. Обоснование и полноту доказательства оценивает учитель в разговоре.</p>
 ${due?'<b>Повторить · '+date(due.opens)+' – '+date(due.closes)+'</b>':''}</div>
 <section class="panel pad stack">${html||'<p>По этой теме пока нет попыток.</p>'}</section>
 <div class="row noprint">${nextAction(n)}${go(paperUrl(n),'Бумажная проверка','link')}${act('backup()','Скачать профиль','link')}</div></div>`,'Результаты по теме')
}
function unitJournal(){
 let rows=course().filter(t=>Object.keys(unitData(t.n)).length);
 const metrics=[['Начато',()=>true],['Самостоятельно',n=>firstWin(n,ownKeys)],['Новая ситуация',n=>transferStamp(n)],['Через 2–3 дня',n=>job(n,'later')?.delayed]];
 render(`<div class="compact stack unit">
 <div class="row spread noprint">${go(home(chap),icon('back')+'К курсу','link')}${go('map/'+G,'Карта тем','link')}${act('window.print()',icon('print')+'Печать','btn small')}</div>
 <div class="eyebrow">${G} класс · ${esc(P.name)}</div><h1>Отчёт по темам</h1>
 <div class="evidence-stats">${metrics.map(([l,fn])=>'<div><b>'+rows.filter(t=>fn(t.n)).length+'</b><p class="sm">'+l+'</p></div>').join('')}</div>
 <p class="sm">Считаем темы, в которых ответы верны с первой попытки без подсказок. Печатные варианты и устные доказательства в счётчик не входят. Первые пробы показывают, какую тему стоит повторить.</p>
 ${unitDuePanel()}<section class="panel pad stack"><h2>Что проверить</h2>
 ${rows.length?rows.map(t=>`<div class="stack tight itemline">
 <div class="row spread">${go(journalUrl(t.n),t.n+'. '+math(t.title),'link')}<span class="tag">${unitStatus(t.n)}</span></div>
 <p>${math(WORK[G][t.n](0).ask)}</p>
 <div class="row sm">${nextAction(t.n,unitNext(t.n),'link')}${go(paperUrl(t.n),'Лист','link')}</div></div>`).join(''):'<p>Ещё нет попыток. Откройте тему и начните с двух входных вопросов.</p>'}</section>
 <div class="row noprint">${go(report(),'Итоги практики и мастерских','link')}${act('backup()','Скачать профиль','link')}</div>
 <p class="sm">Данные этого профиля хранятся в браузере. Для другого устройства сохраните копию или распечатайте отчёт.</p></div>`,'Отчёт по темам')
}
