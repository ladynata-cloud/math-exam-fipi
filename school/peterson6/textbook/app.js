(function(){'use strict';
const E=PetersonBook,U=PetersonUI,$=id=>document.getElementById(id),KEY='mathexam.peterson6.textbook.v1';
const room=window.PetersonVolumeBoard,main=$('main');let source,bank,parts,byPart,byNumber,state,current,feedback='',feedbackOK=false,microFeedback='',storageBlocked=false;
function warning(s){$('storage-warning').textContent=s;}
function save(){if(room||partial)return;if(storageBlocked){warning('Старые записи не удалось прочитать. Они оставлены без изменений. Скачай текущий прогресс перед закрытием страницы.');return;}try{localStorage.setItem(KEY,JSON.stringify(state));warning('');}catch(_){warning('Браузер не смог сохранить работу. Скачай файл прогресса в разделе «Мой прогресс», чтобы не потерять записи.');}}
function loadRecord(record){
 // The engine intentionally clears a draft when the exercise changed.
 // Never persist that conversion over a different edition's original.
 for(const [id,work] of Object.entries(record?.parts??{})){
  const part=byPart.get(id);
  if(part&&work?.signature!==E.signature(part)&&
     (!part.previousSignature||work?.signature!==part.previousSignature)){
   throw Error(copy.otherEdition);
  }
 }
 return E.importState(record,parts,source.source.sha256);
}
function read(){
 const empty={schema:1,source:source.source.sha256,parts:{},last:null};
 if(room)return empty;
 try{
  const raw=localStorage.getItem(KEY);
  if(raw===null)return empty;
  const record=JSON.parse(raw);
  // Only project the current subset for display. The full original must pass
  // importState, unfiltered, before persistence can ever resume.
  if(partial&&record?.parts&&typeof record.parts==='object'&&!Array.isArray(record.parts)){
   record.parts=Object.fromEntries(Object.entries(record.parts).filter(([id])=>byPart.has(id)));
  }
  return loadRecord(record);
 }catch(_){
  storageBlocked=true;
  warning('Сохранённый файл не удалось прочитать. Он оставлен в браузере. Новая работа открыта без него.');
  return empty;
 }
}
function href(n,id){return '#n/'+n+(id?'/'+encodeURIComponent(id):'');}
function working(p){const s=room?room.work(p,state.parts[p.id]):E.sanitize(p,state.parts[p.id]);state.parts[p.id]=s;return s;}
function touch(s){s.updated=Date.now();save();}
function partLink(n,p){const s=state.parts[p.id];return '<a href="'+href(n,p.id)+'" class="'+(s?.correct?'done':'')+'"'+(current?.part?.id===p.id?' aria-current="page"':'')+' title="'+U.esc(s?U.status(s):'Ещё не решали')+'">'+U.esc(p.label)+'</a>';}
function numForm(n){return '<form id="number-form" class="number-form"><label for="number-input">Задание №</label><input id="number-input" name="number" type="number" min="1" max="497" required value="'+n+'"><button type="submit" class="secondary">Открыть</button></form>';}
function field(kind,id,draft,choices,label){return '<label for="'+id+'"><span>'+U.esc(label)+'</span>'+(kind==='written'?'<textarea id="'+id+'" maxlength="6000" placeholder="Запиши ход мысли, ответ или опиши построение">'+U.esc(draft)+'</textarea>':kind==='choice'?'<select id="'+id+'"><option value="">Выбери вариант</option>'+(choices||[]).map(c=>'<option value="'+U.esc(c)+'"'+(draft===c?' selected':'')+'>'+U.esc(c)+'</option>').join('')+'</select>':'<input id="'+id+'" type="text" autocomplete="off" inputmode="text" maxlength="120" value="'+U.esc(draft)+'" placeholder="Например: 0,75 или 3/4">')+'</label>';}
function finalForm(p,s){return '<form id="answer-form" class="answer-form">'+field(p.kind==='expression'?'numeric':p.kind,'answer',s.draft,p.choices,p.finalLabel||'Твой ответ'+(p.unit?' ('+p.unit+')':''))+'<button type="submit">'+(p.kind==='written'?'Сохранить для проверки':'Проверить ответ')+'</button></form><p class="small">'+(p.kind==='written'?'Для этого задания нужна проверка рассуждения человеком. Запись ответа сама по себе не означает, что он верен.':'Можно вводить десятичные дроби с запятой, обыкновенные и смешанные: 2 1/3. Единицы указываются в вопросе.')+'</p>';
}
function stepView(p,s){if(!s.guided)return '';const ss=E.steps(p);if(!ss.length)return '';const i=s.step,step=ss[i];return '<section class="step-card" aria-label="Пошаговое решение"><p class="step-label">Шаг '+(i+1)+' из '+ss.length+'</p>'+ (i?'<ol class="step-history">'+ss.slice(0,i).map((q,j)=>'<li>'+U.fmt(q.prompt)+(s.checked[j]?' <strong>'+U.fmt(s.stepDrafts[j])+'</strong>':' <span class="small">'+(q.kind==='info'?'Шаг прочитан':'Рассуждение сохранено')+'</span>')+'</li>').join('')+'</ol>':'')+'<h3>'+U.fmt(step.prompt)+'</h3>'+(step.kind==='info'?'<p>'+U.fmt(step.explanation||'')+'</p><button data-action="continue-step" class="secondary">Продолжить</button>':'<form id="step-form" class="answer-form">'+field(step.kind,'step-answer',s.stepDrafts[i]||'',step.choices,step.kind==='written'?'Твоё рассуждение':'Ответ на этот шаг')+'<button type="submit">'+(step.kind==='written'?'Сохранить шаг':'Проверить шаг')+'</button></form>')+'<div class="actions"><button type="button" class="text-button" data-action="step-help">Помочь на этом шаге?</button>'+(step.calculation?'<button type="button" class="text-button" data-action="micro">Разобрать само действие</button>':'')+'</div>'+(s.stepHelp[i]?'<div class="help-box">'+U.fmt(step.hint||step.explanation||'Сверь данные условия и ответ на предыдущем шаге.')+'</div>':'')+microView(step,s,i)+(s.checked[i]&&i===ss.length-1?'<p class="feedback ok">Все вычислительные шаги пройдены. Теперь запиши итоговый ответ в поле выше.</p>':'')+'</section>';}
function microView(step,s,index){const work=s.micro[index];if(!work?.open)return '';const list=E.microSteps(step.calculation);if(!list.length)return '';const i=work.index||0,m=list[i],complete=work.checked?.every(Boolean)&&work.checked.length===list.length;return '<section class="micro" aria-label="Разбор действия"><h3>Считаем на тех же числах</h3><p class="small">Это помощь внутри текущего шага. Ответ основной задачи она не подставляет.</p>'+list.slice(0,i).map((q,j)=>'<p class="small">'+U.fmt(q.prompt)+' <strong>'+U.fmt(work.drafts[j])+'</strong></p>').join('')+'<p>'+U.fmt(m.prompt)+'</p>'+(complete?'<p class="feedback ok">Действие разобрано. Вернись к основному шагу и введи свой ответ.</p>':'<form id="micro-form" class="answer-form">'+field('numeric','micro-answer',work.drafts[i]||'',null,'Ответ на маленький шаг')+'<button type="submit">Проверить</button></form><p class="small">'+U.fmt(m.hint)+'</p>')+'<p class="feedback">'+U.esc(microFeedback)+'</p><button data-action="micro-close" class="text-button">Свернуть разбор</button></section>';}
function solutionView(p,s){if(!s.showSolution)return '';const ss=E.steps(p);return '<section class="help-box"><h3>Разбор и проверка</h3>'+(ss.length?'<ol>'+ss.map(q=>'<li>'+U.fmt(q.prompt)+(q.answer!==undefined?' <strong>'+U.fmt(String(q.answer))+'</strong>':'')+'<p>'+U.fmt(q.explanation||'')+'</p></li>').join('')+'</ol>':'')+'<p><strong>Ответ:</strong> '+U.fmt(E.finalAnswer(p))+'</p><p>'+U.fmt(p.explanation||'')+'</p>'+(p.criteria?.length?'<h3>Что проверить в рассуждении</h3><ul>'+p.criteria.map(c=>'<li>'+U.fmt(c)+'</li>').join('')+'</ul>':'')+'</section>';}
function practiceSkill(p){return p.skill||(p.kind==='expression'?'order-operations':'');}
function practiceURL(item,p){const skill=practiceSkill(p);return '/trainers/peterson6-workshop/?from='+item.number+'&part='+encodeURIComponent(p.id)+(skill?'#train/'+skill+'/1':'#map');}
function renderExercise(n,id){
 if(!byNumber.has(n))return unavailable(n);
 const item=source.exercises[n-1],entry=byNumber.get(n),p=entry?.parts.find(x=>x.id===id)||entry?.parts[0];
 if(room&&current?.part?.id===p?.id&&current){PetersonAnalogues.restoreShared(p,PetersonAnalogues.shared(item,p));}
 if(room&&current&&current.part?.id!==p?.id){state.parts={};PetersonAnalogues.resetShared();}
 current={item,entry,part:p};if(room&&p&&location.hash!==href(n,p.id))history.replaceState(null,'',href(n,p.id));const topic=source.topics.find(t=>t.id===item.topic);let work='';if(p){const s=working(p);state.last={number:n,partId:p.id};save();work='<article class="card"><div class="card-head"><span class="eyebrow">Подпункт '+U.esc(p.label)+'</span><span class="badge">'+U.esc(U.status(s))+'</span></div><div class="part-picker" aria-label="Все подпункты задания">'+entry.parts.map(p=>partLink(n,p)).join('')+'</div><h3>Твоё решение</h3>'+(p.sourceIssue?'<p class="notice">'+U.fmt(p.sourceIssue)+'</p>':'')+finalForm(p,s)+'<p id="feedback" class="feedback '+(feedbackOK?'ok':'error')+'" role="status">'+U.esc(feedback)+'</p>'+U.firstMistakes(s)+'<div class="actions"><button class="secondary" data-action="guided">'+(s.guided?'Свернуть шаги':'Решать по шагам')+'</button><button class="text-button" data-action="solution">'+(s.showSolution?'Свернуть разбор':'Посмотреть разбор')+'</button></div>'+stepView(p,s)+solutionView(p,s)+'<div class="help-box"><h3>Нужна тренировка перед этой задачей?</h3><p class="small">'+U.esc(partial?copy.practice:'Поработай с новыми числами и вернись сюда. Условие, черновик и шаги сохранятся.')+'</p><a class="button secondary" data-action="practice" href="'+practiceURL(item,p)+'">'+(practiceSkill(p)?'Открыть тренажёр по теме':'Выбрать тренажёр')+'</a></div><details id="note-details" class="note-area"'+(s.noteOpen?' open':'')+'><summary>Мой черновик и объяснение</summary><label class="small" for="note">'+U.esc(partial?copy.note:'Записи сохраняются при вводе')+'</label><textarea id="note" maxlength="6000">'+U.esc(s.note)+'</textarea></details></article>';}else{work='<article class="card"><h2>Условие доступно целиком</h2><p class="notice">Пошаговый разбор этого номера ещё проходит проверку. Он не включён в счётчик готовых решений.</p><a class="button secondary" href="/trainers/peterson6-workshop/">Открыть тренажёры курса</a></article>';}
 main.innerHTML='<div class="task-head"><div><span class="eyebrow">Петерсон · 6 класс · часть 1</span><h1>Задание №'+n+'</h1><p class="small">'+U.esc(topic.title)+' · страница '+item.page+'</p></div>'+numForm(n)+'</div><div class="workspace">'+PetersonCompanion.pane(item,p)+work+'</div><nav class="navigation" aria-label="Соседние задания">'+(n>1?'<a href="'+href(n-1)+'">← №'+(n-1)+'</a>':'<span></span>')+'<a href="#map">Карта учебника</a>'+(n<497?'<a href="'+href(n+1)+'">№'+(n+1)+' →</a>':'')+'</nav>';
 if(room){main.querySelector('.own-book')?.remove();main.querySelector('[data-action=practice]')?.closest('.help-box')?.remove();}
 const analogue=PetersonAnalogues.panel(item,p);if(analogue)main.querySelector('.source-pane').append(analogue);
}
function topicSummary(t){const ps=bank.filter(e=>e.number>=t.firstExercise&&e.number<=t.lastExercise).flatMap(e=>e.parts);return E.summarize(ps,state.parts);}
function renderMap(){current=null;if(room){state.parts={};state.last=null;PetersonAnalogues.resetShared();}const complete=bank.filter(e=>e.coverage?.subpartsComplete===true).length;main.innerHTML='<div class="task-head"><div><span class="eyebrow">Все задания первой части</span><h1>Учебник Петерсон · 6 класс</h1><p>Найди номер в своём учебнике и выбери подпункт. Здесь можно проверить вычисление или оформить доказательство.</p><p><a href="/trainers/peterson6-workshop/#map">Тренироваться без учебника · 37 тем</a></p></div>'+numForm(state.last?.number||1)+'</div>'+(partial?'<p class="small">'+U.esc(copy.ready({available:bank.length,total:497}))+'</p>':complete<497?'<p class="notice">Условия: 497 номеров. Полностью подготовленные разборы: '+complete+' из 497. Остальные не отмечены готовыми.</p>':'')+(state.last?'<p><a class="button" href="'+href(state.last.number,state.last.partId)+'">Продолжить №'+state.last.number+'</a> <a class="button secondary" href="/trainers/peterson6-workshop/">Тренировка по всем темам</a></p>':'')+'<div class="map-grid">'+source.topics.map(t=>{const s=topicSummary(t);return '<section class="card topic-card"><span class="eyebrow">'+(t.kind==='review'?'Самопроверка':'№'+t.firstExercise+'–'+t.lastExercise)+'</span><h2>'+U.esc(t.title)+'</h2><p class="small">Подпунктов решено: '+(s.independent+s.corrected+s.assisted)+' / '+s.total+' · самостоятельно: '+s.independent+'</p><div class="numbers">'+Array.from({length:t.lastExercise-t.firstExercise+1},(_,i)=>{const n=t.firstExercise+i,e=byNumber.get(n),done=e?.parts.length&&e.parts.every(p=>state.parts[p.id]?.correct);
 if(!e)return '<span class="unavailable" title="'+U.esc(copy.missingNumber({number:n}))+'">'+n+'</span>';
 return '<a href="'+href(n)+'"'+(done?' class="done"':'')+'>'+n+'</a>';}).join('')+'</div></section>';}).join('')+'</div>';}
function renderProgress(){current=null;const s=E.summarize(parts,state.parts);main.innerHTML='<span class="eyebrow">Моя работа с учебником</span><h1>Прогресс по подпунктам</h1><p>Самостоятельно — первый верный ответ без шагов и подсказок. Записанные доказательства и построения ждут отдельной проверки.</p><div class="metric-row"><div class="metric"><strong>'+s.independent+'</strong><span>Самостоятельно</span></div><div class="metric"><strong>'+s.corrected+'</strong><span>Исправлено без подсказки</span></div><div class="metric"><strong>'+s.assisted+'</strong><span>С помощью</span></div><div class="metric"><strong>'+s.forReview+'</strong><span>Ждут проверки рассуждения</span></div><div class="metric"><strong>'+s.started+'</strong><span>В работе</span></div></div><p class="small">'+U.esc(partial?copy.stats:'Сохранение работает в этом браузере.')+' Результаты тренировки по темам учитываются на её странице. В кабинет ученика эти записи пока автоматически не передаются.</p><div class="actions"><button data-action="export">Скачать прогресс</button><label class="button secondary" for="import-file">Загрузить прогресс</label><input id="import-file" type="file" accept=".json,application/json" hidden><button class="secondary" data-action="report">Отчёт для учителя</button><a href="#map" class="button secondary">К учебнику</a></div><p id="import-message" role="status"></p><div class="card table-scroll" style="margin-top:24px"><table><thead><tr><th>Тема</th><th>Самостоятельно</th><th>Исправлено без подсказки</th><th>С помощью</th><th>Ждут проверки</th><th>Всего подпунктов</th></tr></thead><tbody>'+source.topics.map(t=>{const x=topicSummary(t);return '<tr><td><a href="'+href(t.firstExercise)+'">'+U.esc(t.title)+'</a></td><td>'+x.independent+'</td><td>'+x.corrected+'</td><td>'+x.assisted+'</td><td>'+x.forReview+'</td><td>'+x.total+'</td></tr>';}).join('')+'</tbody></table></div>';
 if(partial){
  main.querySelector('[data-action="export"]').textContent=copy.export;
  for(const el of main.querySelectorAll('[for=import-file],#import-file,[data-action="report"]'))el.remove();
 }
}
function protectDraftLinks(){
 if(room)return;
 // Navigation within the workbook uses hashes. Starting a workshop, lesson
 // or board must leave this tab open until the draft can be persisted.
 for(const link of document.querySelectorAll('a[href^="/trainers/"],a[href^="/topics/"]')){
  if(partial&&!link.hasAttribute('target')){
   link.target='_blank';
   link.rel='noopener';
   link.dataset.preserveDraft='';
  }else if(!partial&&link.hasAttribute('data-preserve-draft')){
   link.removeAttribute('target');
   link.removeAttribute('rel');
   delete link.dataset.preserveDraft;
  }
 }
}
function route(){
 renderRoute();
 protectDraftLinks();
}
function renderRoute(){feedback='';feedbackOK=false;microFeedback='';if(room&&$('source-dialog').open)$('source-dialog').close();
 const share=$('board-link');if(share)share.href='/trainers/trainer-board.html?trainer='+encodeURIComponent('/trainers/peterson6-textbook.html'+(/^#n\/\d{1,3}(?:\/[a-zA-Z0-9_-]+)?$/.test(location.hash)?location.hash:'#map'));const h=location.hash.slice(1);if(!bank.length)return unavailable();if(h==='map')return renderMap();if(h==='progress')return room?renderMap():renderProgress();const m=h.match(/^n\/(\d{1,3})(?:\/([a-zA-Z0-9_-]+))?$/);let n=m?Number(m[1]):state.last?.number||1;if(n<1||n>497)n=1;renderExercise(n,m?.[2]||(!m?state.last?.partId:null));}
function rerender(){if(current){const top=main.querySelector('.source-pane')?.scrollTop||0;renderExercise(current.item.number,current.part?.id);const pane=main.querySelector('.source-pane');if(pane)pane.scrollTop=top;protectDraftLinks();}}
function showSource(){
 const {item,part}=current;
 $('source-title').textContent='Работа над № '+item.number;
 $('source-large').innerHTML=PetersonCompanion.material(item,part);
 $('source-dialog').showModal();
}
main.addEventListener('toggle',event=>{if(event.target.id==='note-details'&&current?.part){const s=state.parts[current.part.id];s.noteOpen=event.target.open;touch(s);}},true);
main.addEventListener('input',event=>{if(!current?.part)return;const s=state.parts[current.part.id],id=event.target.id;if(id==='answer'){s.draft=event.target.value;s.correct=false;s.independent=false;s.submitted=false;}else if(id==='note')s.note=event.target.value;else if(id==='step-answer')s.stepDrafts[s.step]=event.target.value;else if(id==='micro-answer'){const m=s.micro[s.step];if(m)m.drafts[m.index]=event.target.value;}else return;touch(s);});
main.addEventListener('submit',event=>{event.preventDefault();if(event.target.id==='number-form'){const n=Number($('number-input').value);if(Number.isInteger(n)&&n>=1&&n<=497)location.hash=href(n);return;}if(!current?.part)return;const p=current.part,s=state.parts[p.id];feedback='';microFeedback='';if(event.target.id==='answer-form'){const input=$('answer').value;if(!input.trim()){feedback='Сначала запиши ответ.';feedbackOK=false;rerender();return;}if((p.kind==='numeric'||p.kind==='expression')&&!E.M.parse(input)){feedback='Нужны число, дробь или смешанное число. Например: 1,5; 3/2; 1 1/2.';feedbackOK=false;rerender();return;}const result=E.submit(p,s,input);feedback=result.manual?'Рассуждение сохранено. Оно ждёт проверки учителем.':result.ok?'Верно. '+U.status(s)+'.':'Пока не сходится. Проверь вычисления или открой помощь на нужном шаге.';feedbackOK=result.ok;}
 else if(event.target.id==='step-form'){const step=E.steps(p)[s.step],input=$('step-answer').value;if(!input.trim()){feedback='Запиши ответ на текущий шаг.';feedbackOK=false;rerender();return;}if(step.kind==='written'){s.stepDrafts[s.step]=input;E.assist(s);s.step=Math.min(s.step+1,E.steps(p).length-1);feedback='Рассуждение сохранено; его правильность проверяет учитель.';feedbackOK=true;}else{if(step.kind==='numeric'&&!E.M.parse(input)){feedback='Запиши число или дробь.';feedbackOK=false;rerender();return;}feedbackOK=E.submitStep(p,s,s.step,input);feedback=feedbackOK?'Шаг верный.':'Проверь этот шаг. Предыдущие записи сохранены.';}}
 else if(event.target.id==='micro-form'){const work=s.micro[s.step],ms=E.microSteps(E.steps(p)[s.step].calculation),input=$('micro-answer').value;if(!E.M.parse(input)){microFeedback='Запиши число или дробь.';}else if(E.checkStep(ms[work.index],input)){work.drafts[work.index]=input;work.checked[work.index]=true;work.index=Math.min(work.index+1,ms.length-1);microFeedback='Верно.';}else{work.drafts[work.index]=input;s.errors++;microFeedback='Пока не сходится. Проверь действие на этом маленьком шаге.';}}
 touch(s);rerender();});
main.addEventListener('click',event=>{const el=event.target.closest('[data-action]');if(!el)return;const action=el.dataset.action;if(room&&['report','export','practice'].includes(action))return;if(action==='export'){U.download(partial?'Peterson6-textbook-draft.json':'Peterson6-textbook-progress.json',JSON.stringify(state,null,2));return;}if(action==='report'){const data=parts.filter(p=>state.parts[p.id]).map(p=>{const s=state.parts[p.id];return [p.id,U.status(s),s.draft,s.note,s.errors,s.assisted?'Да':'Нет'];});const q=v=>{let text=String(v);if(/^[\s\u0000-\u001f]*[=+@-]/.test(text))text="'"+text;return '"'+text.replace(/"/g,'""')+'"';};U.download('Peterson6-textbook-report.csv','\uFEFF'+[['Подпункт','Статус','Ответ','Черновик','Ошибки','Помощь'],...data].map(r=>r.map(q).join(';')).join('\r\n'),'text/csv;charset=utf-8');return;}if(action==='zoom'){showSource();return;}if(!current?.part)return;const p=current.part,s=state.parts[p.id];if(action==='practice'){E.assist(s);touch(s);return;}if(action==='guided'){s.guided=!s.guided;if(s.guided)E.assist(s);}else if(action==='solution'){s.showSolution=!s.showSolution;if(s.showSolution)E.assist(s);}else if(action==='step-help'){s.stepHelp[s.step]=!s.stepHelp[s.step];if(s.stepHelp[s.step])E.assist(s);}else if(action==='micro'){E.assist(s);if(!s.micro[s.step]){const ms=E.microSteps(E.steps(p)[s.step].calculation);s.micro[s.step]={drafts:ms.map(()=>''),checked:ms.map(()=>false),index:0,open:true};}else s.micro[s.step].open=true;}else if(action==='micro-close')s.micro[s.step].open=false;else if(action==='continue-step'){E.assist(s);s.step=Math.min(s.step+1,E.steps(p).length-1);}touch(s);rerender();});
main.addEventListener('change',async event=>{if(room)return;if(event.target.id==='personal-pdf'){await PetersonCompanion.attach(event.target.files?.[0]);if(current)rerender();return;}if(partial||event.target.id!=='import-file')return;const file=event.target.files?.[0];if(!file)return;try{if(file.size>4000000)throw Error('Файл слишком большой.');const raw=JSON.parse(await file.text()),incoming=loadRecord(raw);state=E.mergeState(state,incoming,parts);save();renderProgress();$('import-message').textContent='Прогресс объединён. Уже записанные помощь и ошибки сохранены.';}catch(e){$('import-message').textContent='Не удалось загрузить прогресс: '+e.message;}});
$('close-source').addEventListener('click',()=>$('source-dialog').close());

function sharedPart(route) {
 const match=/^#n\/(\d{1,3})\/([a-zA-Z0-9_-]+)$/.exec(route);
 if(!match)throw TypeError('Неизвестное задание');
 const number=Number(match[1]),part=byNumber.get(number)?.parts.find(x=>x.id===match[2]);
 if(!part||href(number,part.id)!==route)throw TypeError('Неизвестный подпункт');
 return {item:source.exercises[number-1],part};
}
function syncBook(){
 room.synchronize({
  get(){
   if(!current)return {route:'#map'};
   const {item,part}=current;
   return {route:href(item.number,part.id),work:room.work(part,state.parts[part.id]),message:{text:feedback,ok:feedbackOK},microFeedback,
    analogue:PetersonAnalogues.shared(item,part),zoom:$('source-dialog').open};
  },
  normalize(scene){
   if(scene.route==='#map')return {route:'#map'};
   const {item,part}=sharedPart(scene.route);
   if(!scene.analogue&&PetersonAnalogues.create(item.number,part))throw TypeError('Не указан пример');
   return {route:scene.route,work:room.work(part,scene.work),message:room.flags(scene.message),microFeedback:room.safeText(scene.microFeedback,600),
    analogue:PetersonAnalogues.shared(item,part,scene.analogue),zoom:scene.zoom===true};
  },
  apply(scene){
   if($('source-dialog').open)$('source-dialog').close();
   history.replaceState(null,'',scene.route);
   state.parts={};state.last=null;current=null;PetersonAnalogues.resetShared();
   feedback='';feedbackOK=false;microFeedback='';
   if(scene.route==='#map'){renderMap();return;}
   const {item,part}=sharedPart(scene.route);
   state.parts[part.id]=scene.work;feedback=scene.message.text;feedbackOK=scene.message.ok;microFeedback=scene.microFeedback;
   PetersonAnalogues.restoreShared(part,scene.analogue);
   renderExercise(item.number,part.id);
   if(scene.zoom)showSource();
  }
 });
}

// The reference index describes the same edition as the numbered files.
// No private progress may be written while any of the four is unavailable.
const edition='852f8db30a68cb9f5d42fe7e02d28eb87a46fdff6aa4707902595e3761cf1d92';
const files=[
 {path:'source-index.json'},
 {path:'content/001-175.json',first:1,last:175},
 {path:'content/176-339.json',first:176,last:339},
 {path:'content/340-497.json',first:340,last:497}
];
const entry=$('book-entry');
const status=$('book-status')||document.createElement('aside');
if(!status.isConnected){
 status.id='book-status';
 status.setAttribute('aria-live','polite');
 status.setAttribute('data-nosnippet','');
 main.before(status);
}
const copy={
 index:'Оглавление по параграфам не загрузилось.',
 partial:'Доступны не все разделы.',
 board:'Чтобы открыть учебник на доске, загрузи недостающие материалы.',
 draft:'Записи пока остаются в этой вкладке. Чтобы сохранить их, загрузи все разделы.',
 practice:'Тренировка откроется в новой вкладке. Вернись в эту вкладку, чтобы продолжить решение.',
 otherEdition:'Запись относится к другой версии задания.',
 boardUnavailable:'Не удалось подключиться к доске. Открой её ещё раз.',
 retryIndex:'Загрузить оглавление',
 retryRange:({first,last})=>'Загрузить № '+first+'–'+last,
 pending:'Загружаем…',
 unavailable:({number})=>'Задание № '+number+' пока не открылось',
 missing:'Попробуй загрузить этот раздел ещё раз или выбери другой номер.',
 other:'Доступные задания',
 range:({first,last})=>'№ '+first+'–'+last,
 map:'К оглавлению',
 missingNumber:({number})=>'№ '+number+' пока не загружено',
 ready:({available,total})=>'Загружено номеров: '+available+' из '+total+'.',
 noSection:'Задания пока не загрузились.',
 note:'Записи остаются в этой вкладке',
 stats:'В итогах учтены только загруженные номера.',
 export:'Скачать записи по открытым разделам'
};
// If the classroom adapter failed, never open a personal workbook here.
if(document.body.hasAttribute('data-peterson-board')&&!room){
 main.textContent=copy.boardUnavailable;
 return;
}
let partial=true, retrying=false, started=false;

function validResource(file,data){
 if(data?.schema!==1||!Array.isArray(data.exercises))return false;
 const page=n=>Number.isInteger(n)&&n>=1&&n<=112;
 if(!file.first){
  return data.source?.sha256===edition&&data.exercises.length===497&&
   Array.isArray(data.topics)&&data.topics.length>0&&
   data.topics.every((t,i)=>typeof t.title==='string'&&typeof t.id==='string'&&
    t.firstExercise===(i?data.topics[i-1].lastExercise+1:1)&&
    Number.isInteger(t.lastExercise)&&t.lastExercise>=t.firstExercise)&&
   data.topics.at(-1).lastExercise===497&&
   data.exercises.every((item,i)=>item.number===i+1&&page(item.page)&&
    data.topics.some(t=>t.id===item.topic&&i+1>=t.firstExercise&&i+1<=t.lastExercise));
 }
 if(data.range?.[0]!==file.first||data.range[1]!==file.last||
    data.exercises.length!==file.last-file.first+1||data.coverage?.complete!==true||
    (data.source&&data.source.sha256!==edition))return false;
 const seen=new Set();
 for(const [i,item] of data.exercises.entries()){
  if(item.number!==file.first+i||!page(item.sourcePage)||!Array.isArray(item.parts)||!item.parts.length)return false;
  for(const part of item.parts){
   if(typeof part.id!=='string'||!/^\d{3}-[a-zA-Z0-9_-]+$/.test(part.id)||Number(part.id.slice(0,3))!==item.number||
      seen.has(part.id)||typeof part.label!=='string'||part.answer==null||
      !['written','numeric','choice','expression'].includes(part.kind)||
      (part.kind==='choice'&&!Array.isArray(part.choices))||
      (part.kind==='expression'?!part.expression:!Array.isArray(part.steps)))return false;
   // Broken expression trees throw here, before they can affect navigation.
   if(part.kind==='expression')E.finalAnswer(part);
   seen.add(part.id);
  }
 }
 return seen.size===(data.coverage.leafPartCount??data.coverage.partCount);
}
async function loadFile(file){
 const controller=new AbortController();
 const timer=setTimeout(()=>controller.abort(),15000);
 try{
  const response=await fetch(room?'/school/peterson6/textbook/'+file.path:file.path,
   {signal:controller.signal,cache:started||retrying?'reload':'default'});
  if(!response.ok)return;
  const data=await response.json();
  if(validResource(file,data))file.data=data;
 }catch(_){
  // Treat network errors and invalid JSON alike. Never print server details.
 }finally{clearTimeout(timer);}
}
function fallbackIndex(){
 // The printed page number lives in both sources. Use the small, visible
 // table of contents when the detailed index is down, without copying it.
 const topics=Array.from(entry.querySelectorAll('[data-first]'),node=>({
  firstExercise:Number(node.dataset.first),lastExercise:Number(node.dataset.last),
  id:node.dataset.first,title:node.querySelector('span').textContent
 }));
 const exercises=Array.from({length:497},(_,i)=>({
  number:i+1,page:byNumber.get(i+1)?.sourcePage,
  topic:topics.find(t=>i+1>=t.firstExercise&&i+1<=t.lastExercise).id
 }));
 return {source:{sha256:edition},topics,exercises};
}
function showStatus(){
 status.hidden=!partial;
 status.replaceChildren();
 if(!partial)return;
 const banner=document.createElement('div'),description=document.createElement('p');
 banner.className='notice';
 description.textContent=room?copy.board:
  ((!bank.length?copy.noSection:!files[0].data?copy.index:copy.partial)+(bank.length?' '+copy.draft:''));
 banner.append(description);
 for(const file of files.filter(x=>!x.data)){
  const button=document.createElement('button');
  button.type='button';
  button.dataset.retry=file.path;
  button.textContent=file.first?copy.retryRange(file):copy.retryIndex;
  button.addEventListener('click',async()=>{
   if(retrying)return;
   retrying=true;
   for(const b of banner.querySelectorAll('button'))b.disabled=true;
   button.textContent=copy.pending;
   await loadFile(file);
   retrying=false;
   if(file.data)activate();
   else showStatus();
  });
  banner.append(button);
 }
 status.append(banner);
}
function unavailable(number){
 current=null;
 if(!bank.length){
  main.replaceChildren(entry);
  return;
 }
 const links=files.filter(file=>file.first&&file.data)
  .map(file=>'<a href="'+href(file.first)+'">'+U.esc(copy.range(file))+'</a>').join(' ');
 main.innerHTML='<section class="book-missing"><div class="task-head"><h1>'+U.esc(copy.unavailable({number}))+'</h1>'+
  numForm(number)+'</div><p>'+U.esc(copy.missing)+'</p><nav aria-label="'+U.esc(copy.other)+'">'+links+
  ' <a href="#map">'+U.esc(copy.map)+'</a></nav></section>';
 main.querySelector('.book-missing').append(entry.querySelector('#book-example').cloneNode(true));
}
function activate(){
 partial=files.some(file=>!file.data);
 if(room&&partial){
  // Never register an incomplete room. Peers must agree on every part ID.
  main.replaceChildren();
  showStatus();
  return;
 }
 bank=files.slice(1).flatMap(file=>file.data?.exercises??[]);
 parts=bank.flatMap(item=>item.parts);
 byPart=new Map(parts.map(part=>[part.id,part]));
 byNumber=new Map(bank.map(item=>[item.number,item]));
 source=files[0].data||fallbackIndex();
 const previous=state;
 state=read();
 if(previous){
  // Re-read first: this includes work from the restored file, and edits
  // another tab may have made since the initial, partial visit.
  state=E.mergeState(state,previous,parts);
  if(previous.last)state.last=previous.last;
  save();
 }
 showStatus();
 if(!started){
  started=true;
  window.addEventListener('hashchange',route);
 }
 if(current?.part)rerender();
 else route();
 if(room)syncBook();
 window.PetersonTextbookReady=true;
}
Promise.allSettled(files.map(loadFile)).then(activate);
})();
