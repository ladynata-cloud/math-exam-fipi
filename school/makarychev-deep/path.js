// Входная проба, восстановление основы и две задачи без предложенного способа.
const skills=[0,1,2,3,4],stageNames=['Входная проба','Основа · 1 из 2','Основа · 2 из 2','Своя задача · 1','Своя задача · 2'];
const moduleAt=f=>MODULES[G][f],studioUrl=()=> 'studio/'+G,checkUrl=()=> 'check/'+G,
 trailId=(f,j)=>[G,f,j].join('.'),trailAt=(f,j)=>P.trail?.[trailId(f,j)],
 trailUrl=(f,j)=>'skill/'+G+'/'+f+'/'+j,articleUrl=f=>read(moduleAt(f).point),
 testsTaken=()=>skills.filter(f=>trailAt(f,0)?.done).length,
 stageTask=(g,f,j)=>{let b=MODULES[g][f];return j===0?b.probe:j<3?b.remedy[j-1]:b.solo[j-3]},
 weakEntry=f=>testsTaken()===5&&trailAt(f,0)?.done&&!trailAt(f,0).solo,
 training=(f,offset)=>track(f,offset).map((r,j)=>({r,i:f+offset+j*5})),
 trainingOf=f=>[0,20,40,60].flatMap(a=>training(f,a)),
 trainingUrl=(f,offset)=>labUrl(training(f,offset).find(t=>t.r&&!t.r.done)?.i??firstFree(f,offset)??f+offset),
 transferUrl=f=>{let ts=[...training(f,20),...training(f,60)];let free=ts.find(t=>t.r&&!t.r.done)||ts.find(t=>!t.r);return free?labUrl(free.i):'paper/'+G},
 nextBase=f=>!trailAt(f,1)?.done?1:!trailAt(f,2)?.done?2:null,
 nextSolo=f=>!trailAt(f,3)?.done?3:!trailAt(f,4)?.done?4:null,
 soloPassed=f=>[3,4].some(j=>trailAt(f,j)?.solo),
 guidePassed=f=>track(f,0).some(r=>r?.done);
let pathView=null;
function stageState(f,j){
 P.trail??={};
 return P.trail[trailId(f,j)]??={opened:Date.now(),attempts:[],tier:0}
}
function wordOf(s,t){
 if(t.skip)return 'Не знаю';
 const v=evaluate(s,t.v);return v?.val||'Без ответа'
}
function selectHelp(s,t){
 if(t.skip)return '';
 if(Array.isArray(s.ans))return s.why[+t.v]||'';
 let j=(s.wrong||[]).findIndex(v=>same(t.v,v));return j<0?'':s.why[j+1]
}
function calculateStage(r,s,j){
 let t=r.attempts.at(-1),correct=!!t&&!t.skip&&!!evaluate(s,t.v)?.ok;
 r.done=j===0?!!t:correct;
 r.solo=correct&&r.attempts.length===1&&!r.tier&&!r.seen&&!r.studied&&!r.help&&
   (j<3||!!t.reason?.trim());
 return r
}
function importTrail(p,u,check){
 u.trail={};
 for(let [k,raw] of Object.entries(p.trail||{})){
  check(/^[789]\.[0-4]\.[0-4]$/.test(k)&&raw&&typeof raw==='object');
  let [g,f,j]=k.split('.').map(Number),s=stageTask(g,f,j);
  const str=(v,max=600)=>{check(v==null||typeof v==='string'&&v.length<=max);return v||''},
    stamp=v=>Number.isSafeInteger(v)&&v>0;
  check(stamp(raw.opened)&&Array.isArray(raw.attempts)&&raw.attempts.length<=1000);
  let r={opened:raw.opened,attempts:[],draft:str(raw.draft,80),reason:str(raw.reason),line:str(raw.line),tier:raw.tier||0};
  check([0,1,2].includes(r.tier));
  for(let key of ['seen','studied','help','clarify'])r[key]=!!raw[key];
  if(raw.stage!=null){check([0,1,2].includes(raw.stage));r.stage=raw.stage}
  if(raw.order){check(Array.isArray(raw.order)&&raw.order.length===3&&skills.slice(0,3).every(i=>raw.order.includes(i)));r.order=raw.order}
  for(let a of raw.attempts){
   check(a&&stamp(a.time)&&!r.done);
   let t={v:str(a.v,80),reason:str(a.reason),skip:!!a.skip,time:a.time,line:str(a.line)};
   check(t.skip?j===0:!!evaluate(s,t.v));
   if(j>2)check(t.reason.trim());
   r.attempts.push(t);calculateStage(r,s,j)
  }
  if(r.clarify)check(j>0&&!Array.isArray(s.ans)&&r.attempts.length&&!r.done&&!r.seen);
  if(raw.when&&stamp(raw.when))r.when=raw.when;
  u.trail[k]=calculateStage(r,s,j)
 }
}
function nextFor(f){
 let start=trailAt(f,0),base=nextBase(f),alone=nextSolo(f),history=trainingOf(f),tr=history.filter(t=>t.r?.transfer),again=history.filter(t=>t.i>=40&&t.i<60);
 let due=dueList().find(([k])=>k.includes('.m.')&&+k.split('.')[2]%5===f);
 if(due&&Date.now()>=due[1]+day*2)return [gotoKey(due[0]),'Проверить через время','С прошлого решения прошло не менее двух дней.'];
 let work=[1,2,3,4].map(j=>({j,r:trailAt(f,j)})).filter(t=>t.r&&!t.r.done).sort((a,b)=>b.r.opened-a.r.opened)[0];
 let open=history.filter(t=>t.r&&!t.r.done).sort((a,b)=>b.r.opened-a.r.opened)[0];
 if(work&&(!open||work.r.opened>open.r.opened))return [trailUrl(f,work.j),'Продолжить задание','Черновик сохранён.'];
 if(open)return [labUrl(open.i),'Продолжить решение','Остался незаконченный шаг.'];
 if(testsTaken()>0&&testsTaken()<5&&!guidePassed(f)&&!tr.length&&!trailAt(f,3))return [checkUrl(),'Продолжить диагностику','Осталось ответить на вопросы.'];
 if(!start?.done&&!guidePassed(f)&&!tr.length&&!trailAt(f,3))return [checkUrl(),'Проверить основу','Пять коротких вопросов покажут, с чего начать.'];
 if(weakEntry(f)&&base!==null&&!soloPassed(f)&&!tr.length)return [trailUrl(f,base),'Восстановить основу',moduleAt(f).risk];
 if((weakEntry(f)||trailAt(f,3)?.attempts.length)&&!soloPassed(f)&&!guidePassed(f)&&!tr.length)return [trainingUrl(f,0),'Решить по шагам','Вернись к трудному переходу на другом примере.'];
 if(!soloPassed(f)&&alone!==null&&!tr.length)return [trailUrl(f,alone),'Решить без подсказок',guidePassed(f)?'Проверь, получится ли тот же приём без опоры.':'Начни с собственного решения.'];
 if(!tr.length&&transferUrl(f)==='paper/'+G)return ['paper/'+G,'К письменной работе','Все варианты пройдены. Реши новую задачу в тетради.'];
 if(!tr.length)return [transferUrl(f),'Применить в другой ситуации','Запиши свой ход до показа вариантов.'];
 if(again.some(t=>t.r?.solo))return ['evidence/'+G,'К результатам','Сверьте с учителем объяснение и первый ход.'];
 if(due)return [gotoKey(due[0]),'Когда повторить','Повторение откроется '+date(due[1]+day*2)+'.'];
 return ['paper/'+G,'Решить в тетради','Следующую проверку проведите по бумажному листу.']
}
function stageInput(k,v){
 if(!pathView||pathView.r.done)return;
 pathView.r[k]=v;save()
}
function runProbe(){
 let f=skills.find(i=>!trailAt(i,0)?.done);
 if(f==null){showDiagnosis();return}
 showStage(f,0)
}
function showStage(f,j){
 let r=stageState(f,j),s=stageTask(G,f,j);
 pathView={f,j,r,s};P.resume[G]=j===0?checkUrl():trailUrl(f,j);P.last[G]=moduleAt(f).point;
 drawStage()
}
function stageField(k,label,value,needed=true){
 return `<label class="stack tight sm">${math(label)}<textarea rows="2" maxlength="600" oninput="stageInput('${k}',this.value)" ${needed?'required':''}>${esc(value||'')}</textarea></label>`
}
function stageSend(skip=false){
 let {f,j,r,s}=pathView;
 if(r.done||skip&&j!==0)return;
 let v=String(r.draft??'').trim(),out=skip?null:evaluate(s,v);
 if(!skip&&!out){$('#stageMsg').textContent=Array.isArray(s.ans)?'Выбери вариант.':'Запиши число. Можно ввести дробь, например 3/4. Нулевой знаменатель недопустим.';return}
 if(j>=3&&!r.reason?.trim()){ $('#stageMsg').textContent='Запиши свой первый ход и обоснование.';return}
 if(r.clarify){$('#stageMsg').textContent='Покажи последнюю строку или выбери «Не знаю, как начать».';return}
 let t={time:Date.now(),v:skip?'':v,reason:r.reason||'',skip};
 r.attempts.push(t);r.draft='';r.stage=null;r.line='';
 calculateStage(r,s,j);
 if(r.done)r.when=Date.now();
 if(j===0){save();runProbe();return}
 if(!r.done){
  r.clarify=!selectHelp(s,t)&&!Array.isArray(s.ans);
  if(r.attempts.length>1&&j>=3)r.tier=Math.min(2,r.tier+1)
 }
 save();drawStage()
}
function stageLocate(pos){
 let {r}=pathView;
 if(pos!==0&&!r.line?.trim()){toast('Сохрани последнюю строку, чтобы вернуться к ней при разборе.');return}
 let t=r.attempts.at(-1);if(!t||r.done||!r.clarify)return;t.line=r.line||'Не знаю, как начать';r.stage=pos;r.help=true;r.clarify=false;
 save();drawStage()
}
function stageHelp(reveal=false){
 let {r,j}=pathView;if(r.done||!j)return;
 if(reveal){if(r.clarify&&r.line?.trim()&&r.attempts.length)r.attempts.at(-1).line=r.line;r.seen=true;r.clarify=false}else r.tier=Math.min(2,r.tier+1);
 save();drawStage()
}
function returnToSkill(t){
 let f=skills.find(i=>moduleAt(i).point===t.n&&[1,2].some(j=>trailAt(i,j)?.studied&&!trailAt(i,j).done));
 if(f===undefined)return '';
 let j=[1,2].find(j=>trailAt(f,j)?.studied&&!trailAt(f,j).done);
 return go(trailUrl(f,j),icon('back')+'К прерванному заданию','btn pale small')
}
function repairLink(){
 let {f,r,j}=pathView;r.studied=true;save();
 location.hash=j>=3?trainingUrl(f,0):articleUrl(f)
}
function stageFeedback(s,r,j){
 let last=r.attempts.at(-1),reply=last?selectHelp(s,last):'';
 if(!last&&!r.tier&&!r.seen)return '';
 if(r.stage!=null){
  reply=[s.hint||'Что известно и какую величину нужно получить? Запиши их раздельно.',s.cue||'Сопоставь записанное действие с вопросом. Как проверить его обратным действием?','Пересчитай последнюю строку отдельно и проверь результат по условию.'][r.stage]
 }
 let h=r.tier===1?s.hint:s.cue;
 return `<div class="notice stack tight" role="status">
 ${last?'<b>Твой ответ · '+math(wordOf(s,last))+'</b>':''}
 ${reply?'<p>'+math(reply)+'</p>':''}
 ${r.clarify?stageField('line','Какая строка получилась перед ответом?',r.line,false)+`<div class="row">${['Не знаю, как начать','Записал действие','Вычислил'].map((a,i)=>act('stageLocate('+i+')',a,'btn secondary small')).join('')}</div>`:''}
 ${r.tier&&h!==reply?'<p><b>Подсказка '+r.tier+' из 2</b> · '+math(h)+'</p>':''}
 ${r.seen?'<p><b>Разбор</b> · '+math(s.why[0])+'</p><p>Теперь выполни действие сам. В итогах останется отметка о просмотре.</p>':''}</div>`
}
function stageFinish(f,j,r,s){
 let next=j===1?trailUrl(f,2):j===2?trainingUrl(f,0):j===3&&!r.solo?trailUrl(f,4):transferUrl(f);
 let label=j===1?'Ещё одно действие':j===2?'Попробовать по шагам':j===3&&!r.solo?'Новая задача без опоры':'Применить в другой ситуации';
 if(next==='paper/'+G)label='Решить в тетради';
 return `<div class="notice correct stack tight"><b>${r.solo?'Ответ верен с первой попытки':r.seen?'Выполнено после разбора':'Исправлено или выполнено с помощью'}</b>
 <p>${math(s.why[0])}</p>${j>2?'<p class="sm">Объяснение сохранено для учителя. Сверь свой довод с разбором.</p><p>'+math(s.prompt)+'</p>':''}</div>
 <div class="row">${go(next,label+icon('arrow'))}${j>2&&!r.solo?go(trainingUrl(f,0),'Вернуться к трудному шагу','link'):''}</div>`
}
function drawStage(){
 let {f,j,r,s}=pathView,probe=j===0,solo=j>=3;
 const skip=probe?act('stageSend(true)','Не знаю','btn secondary'):'';
 let support=probe?'':`<div class="row">${solo&&r.tier<2?act('stageHelp(false)',r.tier?'Ещё подсказка':'Подсказка','link'):''}${!r.seen?act('stageHelp(true)','Показать разбор','link'):''}${act('repairLink()',solo?'Нужны шаги':'Вспомнить правило','link')}</div>`;
 render(`<div class="compact stack skill"><div class="row spread">${go(studioUrl(),icon('back')+'К модулю','link')}${act('teacher()','Учителю · ссылка','link')}</div>
 <section class="panel pad stack">
 <div class="row spread"><span class="eyebrow">${G} класс · ${stageNames[j]}</span><span class="tag">${probe?(f+1)+' из 5':'Навык '+(f+1)}</span></div>
 ${probe?meter(f,5):''}<h1 class="q">${math(s.q)}</h1>
 ${r.done?stageFinish(f,j,r,s):`<form id="stageForm" class="stack" onsubmit="event.preventDefault();stageSend()">
 ${stageFeedback(s,r,j)}
 ${solo?stageField('reason','Запиши свой первый ход и обоснуй решение. Как проверишь результат?',r.reason):''}
 ${numOrChoice(s,r,'stageInput')}<p role="status" id="stageMsg" class="warm"></p>
 <div class="row"><button class="btn" type="submit">${probe?'Дальше':r.attempts.length?'Проверить ещё раз':'Проверить'}${icon('arrow')}</button>${skip}</div>${support}
 </form>`}</section>
 <p class="sm">${probe?'Сохраним первый ответ. Разбор и рекомендации появятся после пяти вопросов.':solo?'Первый ответ и объяснение попадут в отчёт. Помощь отмечается отдельно.':'Реши короткий пример и сразу вернись к своему навыку.'}</p>
 ${!probe?go('evidence/'+G,'Итоги модуля','link'):''}</div>`,stageNames[j]);save()
}
function afterProbe(f){
 let j=nextBase(f);
 if(weakEntry(f)&&j&&!soloPassed(f)&&!trainingOf(f).some(t=>t.r?.transfer))return [trailUrl(f,j),'Восстановить основу'];
 return nextFor(f)
}
function showDiagnosis(){
 let first=skills.find(i=>weakEntry(i)&&nextBase(i)&&!soloPassed(i)&&!trainingOf(i).some(t=>t.r?.transfer))??candidateSkill();
 let [url,label]=afterProbe(first);
 render(`<div class="compact stack"><div class="eyebrow">${G} класс · Входная проба</div><h1>С чего начать</h1>
 <section class="rule stack tight"><h2>${math(moduleAt(first).name)}</h2><p>${label==='Восстановить основу'?math(moduleAt(first).risk):nextFor(first)[2]}</p><div class="row">${go(url,label+icon('arrow'))}${go(studioUrl(),'К модулю','link')}</div></section>
 ${skills.map(f=>{let b=moduleAt(f),r=trailAt(f,0),t=r.attempts[0],s=b.probe,[u,l]=afterProbe(f);
 return `<details class="base panel" ${f===first?'open':''}><summary><span>${f+1} · ${r.solo?'Верно':t.skip?'Не знаю':'Нужно уточнить'}</span><b>${math(b.name)}</b></summary><div class="stack tight">
 <p>${math(s.q)}</p><p class="sm">Твой ответ · ${math(wordOf(s,t))}</p><p>${math(t.skip?b.risk:s.why[+t.v])}</p>${go(u,l,'link')}</div></details>`}).join('')}</div>`,'Результат диагностики');save()
}
const focusText={
 7:'Научись замечать структуру выражения, выбирать преобразование и доказывать, что оно верно.',
 8:'Выбирай короткий способ решения, проверяй корни по условию и объясняй, что видно на графике.',
 9:'Найди значения параметра, при которых меняется число решений. Обоснуй, почему учтены все случаи.'
};
function subjectSpan(){return G===7?'п. 20–23 и 25':G===8?'п. 28–34':'п. 16–17'}
function skillStatus(f){
 let h=trainingOf(f).filter(t=>t.r?.done),hits=[];
 if(nextBase(f)==null)hits.push('Основу повторил');
 if(h.some(t=>t.i<20))hits.push('Прошёл шаги');
 if(soloPassed(f))hits.push('Свой ответ верен сразу');
 if(h.some(t=>t.r.transfer))hits.push('Перенос без помощи');
 if(h.some(t=>t.r.delayed))hits.push('Повторил в срок');
 if(!hits.length&&trailAt(f,0)?.done)hits.push(testsTaken()<5?'Ответ сохранён':weakEntry(f)?'Нужна опора':'Входная проба верна');
 return hits.join(' · ')
}
function candidateSkill(){
 let due=dueList().find(([k,t])=>k.includes('.m.')&&Date.now()>=t+day*2);
 if(due)return +due[0].split('.')[2]%5;
 const active=skills.flatMap(f=>[
 ...trainingOf(f).filter(t=>t.r&&!t.r.done).map(t=>[t.r.opened,f]),
 ...[1,2,3,4].map(j=>trailAt(f,j)).filter(r=>r&&!r.done).map(r=>[r.opened,f])
 ]).sort((a,b)=>b[0]-a[0]);
 return active[0]?.[1]??skills.find(f=>weakEntry(f)&&!soloPassed(f)&&!trainingOf(f).some(t=>t.r?.transfer))??skills.find(f=>!trainingOf(f).some(t=>t.r?.transfer))??0
}
function moduleHome(){
 let b=book(),k=testsTaken(),f=candidateSkill();
 let last=P.resume[G],resume=false;
 if(last?.startsWith('skill/')){let [,g,i,j]=last.split('/');resume=!!trailAt(i,j)&&!trailAt(i,j).done}
 if(last?.startsWith('master/')){let e=entry('m',+last.split('/')[2]);resume=!!e&&!e.done}
 if(resume)f=+last.split('/')[2]%5;
 let [u,l,detail]=nextFor(f);
 if(resume)detail='Здесь осталось незавершённое задание.';
 let next=resume?last:k<5?checkUrl():u,label=resume?'Продолжить задание':k<5?k?'Продолжить диагностику':'Что мне непонятно?':l;
 let count=skills.filter(soloPassed).length;
 render(`<div class="stack module"><section class="modintro"><div class="stack">
 <div class="eyebrow">Алгебра · ${G} класс · ${subjectSpan()}</div>
 <h1>${math(b.title)}</h1><p>${focusText[G]}</p>
 <div class="row">${go(next,label+icon('arrow'))}${k===5?go(checkUrl(),'Результат диагностики','btn secondary'):resume?go(checkUrl(),k?'Продолжить диагностику':'Что мне непонятно?','btn secondary'):go(trailUrl(f,nextSolo(f)??3),'Сразу решу сам','btn secondary')}</div>
 </div><aside class="ministat"><h3>${k===5?'Дальше · навык '+(f+1):'Проверка основы'}</h3>
 <div class="dots">${skills.map(i=>`<span class="${trailAt(i,0)?.done?(k<5?'answered':weakEntry(i)?'needs':'ok'):''}">${i+1}</span>`).join('')}</div>
 <p>${k===5?math(moduleAt(f).name)+'. '+math(detail):k?'Ответил на '+k+' из 5. Можешь выбрать «Не знаю», если пока не получается.':'Пять коротких вопросов. По твоим ответам подберём первое задание.'}</p></aside></section>
 ${duePanel()}
 <div class="row spread"><h2>Пять навыков</h2>${go('evidence/'+G,icon('chart')+'Отчёт по модулю','link')}</div>
 <div class="modlayout"><section class="stack tight">
 ${skills.map(i=>{
 let d=moduleAt(i),[url,text]=nextFor(i),j=nextSolo(i),state=skillStatus(i);
 return `<details class="panel skillrow" ${i===f?'open':''}><summary><span class="badge">${i+1}</span><b>${math(d.name)}</b><span class="sm">${state?esc(state):'Пункт '+d.point}</span></summary>
 <div class="stack tight"><p>${math(d.goal)}</p>
 <div class="row">
 ${k===5&&url!==checkUrl()?go(url,text,'btn small'):go(trainingUrl(i,0),'Решить по шагам','btn small')}
 ${k===5&&url!==checkUrl()&&url!==trainingUrl(i,0)?go(trainingUrl(i,0),'По шагам','btn pale small'):''}
 ${j!=null&&(k<5||url!==trailUrl(i,j))?go(trailUrl(i,j),'Без подсказок','btn secondary small'):''}
 </div><div class="row sm">${go(articleUrl(i),'Пункт '+d.point,'link')}${go(trailUrl(i,nextBase(i)??1),'Основа','link')}${url!==transferUrl(i)?go(transferUrl(i),'Перенос','link'):''}</div></div></details>`
 }).join('')}</section>
 <aside class="stack">
 <section class="panel pad stack tight"><h3>Мои пробы</h3><span class="modnumber">${count} из 5</span>${meter(count,5)}
 <p class="sm">Столько навыков проверено на отдельной задаче с верным первым ответом без помощи. Обоснование оценивает учитель.</p>
 ${go('paper/'+G,icon('print')+'Пять задач для печати и ключ','link')}${act('teacher()','Ссылка на модуль','link')}</section>
 ${showPilotList()}${nextSchool()}${go(home(lesson(b.start).ch),'К главе учебника','link')}
 </aside></div></div>`,b.title)
}
function stageSummary(f,j){
 if(j===0&&testsTaken()<5)return '';
 let r=trailAt(f,j);if(!r||!r.attempts.length&&!r.seen&&!r.tier&&!r.studied&&!r.reason&&r.draft==null)return '';
 let s=stageTask(G,f,j),a=r.attempts[0],z=r.attempts.at(-1),first=a?wordOf(s,a):'Пока нет ответа',label=j===0?!a?'Не закончил':r.solo?'Верно':a?.skip?'Пропущено':'Нужна проверка':!r.done?'Не закончил':r.solo?'С первого раза':r.seen?'После разбора':'С помощью или исправлением';
 return `<article class="entry stack tight"><div class="row spread"><b>${stageNames[j]}</b><span class="sm">${label}</span></div>
 <p>${math(s.q)}</p><p class="sm">${date(r.opened)} · ${math(first)}${r.attempts.length>1?' → '+math(wordOf(s,z))+' · попыток '+r.attempts.length:''}${r.tier?' · подсказка '+r.tier:''}${r.seen?' · видел решение':''}${r.studied?' · переход к разбору':''}</p>
 ${a?.reason?'<p>Первая запись · '+esc(a.reason)+'</p>':''}
 ${r.attempts.map((t,i)=>t.line?'<p>Строка перед ответом · попытка '+(i+1)+' · '+esc(t.line)+'</p>':'').join('')}
 ${z?.reason&&z.reason!==a.reason?'<p>Исправление · '+esc(z.reason)+'</p>':''}
 ${a&&!r.solo&&selectHelp(s,a)?'<p class="warm">Проверить · '+math(selectHelp(s,a))+'</p>':''}
 ${j>=3&&a?'<p><b>Спросите</b> · '+math(s.prompt)+'</p>':''}
 ${j&&!r.done?go(trailUrl(f,j),'Вернуться к заданию','link noprint'):''}</article>`
}
function summaryOfGuided(t){
 const {r,i}=t;
 if(!r||!r.done&&!r.plan&&!r.prediction&&!r.helps&&!r.errors&&!r.cells[0].start&&r.cells[0].first==null)return '';
 let task=book().make(i),firstErr=r.cells.findIndex(c=>c.errors);
 return `<article class="entry stack tight"><div class="row spread">${go(labUrl(i),routeName(i)+' · вариант '+(Math.floor(i/5)+1),'link')}<b class="sm">${level(r)}</b></div>
 <p>${math(task.q)}</p><p class="sm">${date(r.opened)} · ${r.at} из ${task.steps.length} шагов. ${trace(r)}</p>
 ${r.plan?'<p>До сверки · '+esc(r.plan)+'</p>':''}
 ${r.cells[0].firstStart?'<p>Первый ход · '+esc(r.cells[0].firstStart)+'</p>':''}
 ${firstErr<0?'':`<p class="warm">Шаг ${firstErr+1} · ${math(task.steps[firstErr].ask)}<br>Первая попытка · ${math(r.cells[firstErr].first)}${r.cells[firstErr].ok?' → '+math(r.cells[firstErr].val):''}${r.cells[firstErr].line?'<br>Последняя строка · '+esc(r.cells[firstErr].line):''}</p>`}
 ${r.prediction?'<p>Прогноз · '+esc(r.prediction)+'<br>Вывод · '+esc(r.compare||'не записан')+'</p>':''}
 ${r.why?'<p>Объяснение · '+esc(r.why)+'</p>':''}</article>`
}
function evidence(){
 let any=false,out=skills.map(f=>{
  let d=moduleAt(f),content=skills.map(j=>stageSummary(f,j)).join('')+trainingOf(f).map(summaryOfGuided).join('');
  let [u,l,detail]=nextFor(f);if(!content)return '';any=true;
  return `<section class="panel pad stack"><div class="eyebrow">Навык ${f+1} · п. ${d.point}</div><h2>${math(d.name)}</h2>${content}
  <section class="rule stack tight"><b>Что спросить</b><p>${math(d.ask)}</p><p class="sm">${math(d.proof)}</p></section>
  <div class="row spread"><span class="sm">${math(detail)}</span>${u==='evidence/'+G?go('paper/'+G,'К письменной работе','link'):go(u,l,'link')}</div></section>`
 }).join('');
 let tr=skills.filter(f=>trainingOf(f).some(t=>t.r?.transfer)).length,del=skills.filter(f=>trainingOf(f).some(t=>t.r?.delayed)).length;
 render(`<div class="compact stack skill"><div class="row spread noprint">${go(studioUrl(),icon('back')+'К модулю','link')}${act('window.print()',icon('print')+'Печать','btn small')}</div><div class="eyebrow">${G} класс · ${esc(P.name)}</div>
 <h1>${math(book().title)}</h1><div class="evidence-stats">${[['Ответов на входе',testsTaken()],['Своя задача',skills.filter(soloPassed).length],['Перенос',tr],['Через 2–3 дня',del]].map(([k,v])=>`<div><b>${v}/5</b><p class="sm">${k}</p></div>`).join('')}</div>
 <p class="sm">Первая колонка показывает число выполненных проб, включая «Не знаю». В остальных учитывается каждый навык один раз, если проверяемые ответы верны с первой попытки без помощи. Открытые решения читает учитель. Повторение в срок учитывается только в интервале от 48 до 72 часов.</p>
 ${duePanel()}${testsTaken()>0&&testsTaken()<5?go(checkUrl(),'Продолжить входную проверку','link'):''}${any?out:!testsTaken()?go(checkUrl(),'Начать входную проверку'):''}
 <div class="row noprint">${go(report(),'Все итоги класса','link')}${act('backup()','Скачать профиль','link')}</div></div>`,'Отчёт по модулю')
}
