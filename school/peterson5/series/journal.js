// Course and teacher-facing views of local series. No result is sent to the board.
(function(){
'use strict';
const L=globalThis.P5Lab;
if (!L?.records) return;
const {touched,completed,finished,newest,current}=L.records;
const esc = value => String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const topic=id=>L.topics.find(t=>t.id===id);
const title=id=>topic(id).title;
const link=(to,label,cls='')=>'<a class="'+cls+'" href="#lab'+(to?'/'+to:'')+'">'+esc(label)+'</a>';
const exam=route=>route.startsWith('chapter/');
const solo=route=>route.startsWith('solo/');
const routeID=route=>solo(route)?route.slice(5):route.split('/')[0];
const date=ms=>new Date(ms).toLocaleDateString('ru-RU',{day:'numeric',month:'long',year:'numeric'});
const dayLabel=n=>new Date(n*86400000).toLocaleDateString('ru-RU',{day:'numeric',month:'long',timeZone:'UTC'});
const standalone=id=>'solo/'+id;
const stageNames=['Найди закономерность','Освой один приём','Заметь ловушку в условии','Выбери способ решения','Реши нестандартную задачу'];
function label(route) {
  const [id,n]=route.split('/');
  if (exam(route)) return 'Контрольная · '+L.chapters[n-1];
  if (solo(route)) return title(n)+' · Задача целиком';
  if (id==='thinking') return 'Учимся рассуждать · задачи целиком';
  if (id==='plus') return 'Петерсон+ · нестандартные задачи';
  if (id==='mix') return 'Смешанная тренировка';
  if (id==='review') return 'Повторение';
  return title(id)+' · '+L.levels[n];
}
function status(id) {
  const s=current().stats[id];
  if (!s) return 'Начать';
  if (s.struggling) return 'Нужна ещё попытка';
  if (s.solo?.lastOK) return 'Решено целиком';
  if (L.mastered(s)) return 'Без помощи по шагам';
  return 'Без помощи · '+s.independent+' из '+s.total;
}
function explanation() {
  return '<details class="lab-read"><summary>Как считаются результаты?</summary>'+
    '<p>«Без помощи» означает, что все ответы верны с первой попытки, без подсказок, разбора или наглядной опоры. Исправления и помощь отмечаются отдельно.</p>'+
    '<p>Чтобы закрепить навык, реши три новые задачи подряд без помощи на уровне «Закрепление» или выше. Хотя бы одну из них реши на уровне «Применение» или «Петерсон+». На тренировке вопросы могут направлять решение.</p>'+
    '<p>В задаче целиком и новой контрольной ты сам выбираешь способ. Отметка «Решено целиком» относится к последней такой попытке. Запись рассуждения остаётся для самопроверки и обсуждения с учителем.</p>'+
    '<p>Повторение намечено на 1-й, 3-й, 7-й и 14-й день. После пропуска интервалы отсчитываются от фактического повторения. После подсказки или ошибки вернёмся к теме завтра.</p></details>';
}
function nextStep(run) {
  const i=run.items.findIndex(x=>!completed(x));
  if (i===-1) return 'Разбор';
  if (i===3 && run.extra && !run.items.slice(3).some(L.records.attempted)) return 'Завершить или решить ещё три';
  const x=run.items[i], steps=L.task(x).steps.length;
  return (run.items.length>1?'Задача '+(i+1)+' из '+run.items.length:'Задача целиком')+
    (steps>1?' · шаг '+(x.answers.length+1)+' из '+steps:'');
}
const pending=()=>Object.values(current().runs).filter(r=>touched(r)&&!finished(r)).sort(newest);
const resume=r=>link(r.route,label(r.route)+' · '+nextStep(r)+' →');
function resumeLink() {
  L.records.fresh();
  const run=pending()[0];
  return run?'<a class="p5-continue" href="#lab/'+run.route+'">Продолжить · '+esc(label(run.route))+'<small>'+nextStep(run)+' →</small></a>':'';
}
function resumeList() {
  const open=pending();
  if (!open.length) return '';
  return '<section class="lab-resume"><h2>Продолжить</h2>'+open.slice(0,2).map(resume).join('')+
    (open.length>2?'<details><summary>Ещё в работе · '+(open.length-2)+'</summary>'+open.slice(2).map(resume).join('')+'</details>':'')+'</section>';
}
function reviewLink() {
  const data=current(), count=L.due(data.stats).length;
  const open=data.runs.review;
  if (open && !finished(open) && touched(open)) return link('review','Продолжить повторение','button quiet');
  return count?link('review','Повторить сегодня · '+count,'button'):'';
}
function summary() {
  L.records.fresh();
  const list=Object.values(current().stats);
  return '<section class="series-call"><div><p class="eyebrow">43 темы · Тренировки</p><h2>От идеи к самостоятельному решению</h2><p>'+
    (list.length?'Тем с решением целиком без помощи · '+list.filter(s=>s.solo?.lastOK && !s.struggling).length+' из 43':'Логика, перебор, доказательства и задачи со звёздочкой')+
    '</p></div><div class="row">'+reviewLink()+link('','Выбрать тему →','button quiet')+link('history','История решений')+'</div></section>';
}
function searchBox() {
  return '<label class="lab-search">Найти тренировку<input type="search" id="lab-search" placeholder="Например, логика или стр. 70" autocomplete="off"></label><p class="small" role="status" id="lab-count"></p>';
}
let filter='',anchor='';
function bindDashboard(host) {
  const input=host.querySelector('#lab-search');
  const cards=host.querySelectorAll('[data-lab-topic]');
  input.value=filter;
  const apply=()=>{
    filter=input.value;
    const query=filter.trim();
    const show=new Set(!query?L.ids:L.matchTopics?L.matchTopics(query):L.ids.filter(id=>title(id).toLowerCase().includes(query.toLowerCase())));
    cards.forEach(card=>{card.hidden=!show.has(card.dataset.labTopic);});
    host.querySelectorAll('.lab-group').forEach(g=>{g.hidden=!g.querySelector('[data-lab-topic]:not([hidden])');});
    host.querySelectorAll('[data-collapse-search]').forEach(el=>{el.hidden=!!query;});
    host.querySelector('#lab-count').textContent=query?(show.size?'Найдено тем · '+show.size:'Тем не найдено. Попробуй другое слово или укажи часть и страницу.'):'';
  };
  apply();
  input.oninput=apply;
  cards.forEach(card=>card.onclick=()=>{anchor=card.dataset.labTopic;});
  if (anchor) {
    const card=host.querySelector('[data-lab-topic="'+anchor+'"]');
    anchor='';
    if (card && !card.hidden) requestAnimationFrame(()=>{
      if (card.isConnected) {card.focus({preventScroll:true});card.scrollIntoView({block:'center'});}
    });
  }
}
function dashboard() {
  const data=current();
  return '<a href="#home">← К курсу</a><h1>Тренировки по темам</h1>'+
    resumeList()+searchBox()+'<div data-collapse-search>'+
    '<div class="lab-modes">'+reviewLink()+link('mix','Смешанная · 6 задач','button quiet')+
    link('plus','Петерсон+ · 6 задач','button quiet')+link('history','История решений →')+'</div>'+
    '<div class="lab-picks"><h2>Учимся рассуждать</h2><p>Перебор, логика и доказательства. После каждой задачи попробуй объяснить свой вывод.</p>'+
    link('thinking','Решить 6 задач целиком →','button')+'<div class="row">'+
    [['p06','Перебор'],['p07','Логика'],['p08','Контрпримеры'],['p09','Хотя бы один'],['p10','Доказательства'],['p23','Равносильность']].map(([id,n])=>link(id,n,'button quiet')).join('')+'</div></div>'+
    '<details class="lab-read"><summary>Контрольные по главам</summary><p>В каждой теме одна задача целиком. Ответ записывается сразу. Разбор откроется после всех задач.</p>'+
    L.chapters.map((name,i)=>'<p>'+link('chapter/'+(i+1),name+' →')+'</p>').join('')+'</details>'+explanation()+'</div>'+
    L.chapters.map((name,i)=>{
      const group=L.topics.filter(t=>t.chapter===name), score=data.scores[i+1];
      return '<section class="lab-group"><h2>'+name+'</h2>'+group.map(t=>
        '<a data-lab-topic="'+t.id+'" href="#lab/'+t.id+'"><b>'+t.id.slice(1)+'</b><span>'+esc(t.title)+'</span><small>'+status(t.id)+' →</small></a>').join('')+
        '<div class="lab-modes">'+link('chapter/'+(i+1),'Контрольная по главе · '+group.length,'button quiet')+
        '<span class="small">'+(score?'Последний результат · '+score.score+' из '+score.total:'По одной задаче из каждой темы.')+'</span></div></section>';
    }).join('');
}
function reviewStatus(id,s) {
  if (!s) return '';
  return '<p>'+(s.due?(s.due<=L.day()?link('review/'+id,'Пора повторить →'):'Повторение · '+dayLabel(s.due)):'Четыре повторения пройдены.')+'</p>';
}
function stages(id) {
  const data=current(), s=data.stats[id], t=topic(id), single=data.runs[standalone(id)];
  const active=pending().filter(r=>routeID(r.route)===id);
  return link('','← Все тренировки')+'<p class="eyebrow">Часть '+t.part+' · тема '+id.slice(1)+' · с. '+t.page+'</p><h1>'+esc(title(id))+'</h1>'+
    (active.length?'<div class="lab-resume">'+resume(active[0])+'</div>':'')+
    '<section class="lab-solo"><h2>Задача целиком</h2><p>Попробуй выбрать способ и дать ответ без наводящих вопросов. Если застрянешь, можно открыть помощь.</p>'+
    link(standalone(id),single && finished(single)?'Разбор и новая задача →':single && touched(single)?'Продолжить →':'Решить самостоятельно →','button')+'</section>'+
    '<h2>Тренировка по шагам</h2><p>Начни с открытия или выбери уровень. На каждом уровне три задачи. Если понадобится, предложим ещё три.</p><div class="lab-levels">'+
    L.levels.map((name,i)=>{
      const run=data.runs[id+'/'+i], count=run?.items.filter(L.correct).length;
      const caption=run && touched(run)?(finished(run)?'Без помощи · '+count+' из '+run.items.length:'Продолжить'):'';
      return '<a href="'+(i?'#lab/'+id+'/'+i:'#topic/'+id+'/discover')+'"><b>'+(i+1)+'</b><span><strong>'+name+'</strong><br>'+stageNames[i]+'</span><small>'+caption+' →</small></a>';
    }).join('')+'</div>'+
    (s?'<h2>'+status(id)+'</h2>'+reviewStatus(id,s):'')+
    '<div class="lab-modes">'+bookLink(id)+link('history','История решений')+'</div>'+explanation();
}
function bookLink(id) {
  const last=globalThis.PetersonApp?.getState()?.last?.hash;
  const match=typeof last==='string' && /^#lesson\/(p\d\d)\/(\d+)$/.exec(last);
  const task=match && match[1]===id && topic(id).tasks[Number(match[2])];
  return task?'<a href="'+last+'">Вернуться к '+esc(task.source?.reference||'упражнению')+' →</a>':
    '<a href="#lesson/'+id+'/0">Номера учебника →</a>';
}
function display(v){return Array.isArray(v)?v.join(' → '):v;}
function helpLabel(x) {
  const parts=[];
  if (x.wrong.some(Boolean)) parts.push('исправление');
  if (x.hintSteps?.length || x.hint) parts.push('подсказка');
  if (x.revealSteps?.length || x.reveal) parts.push('разбор');
  if (x.scaffolded) parts.push('модель');
  if (x.help && parts.length===0) parts.push('с помощью');
  return parts.join(' · ');
}
function discussion(item) {
  if (!item.solo) return '';
  const question=L.task(item).discuss;
  return question?'<div class="lab-reflect"><strong>Объясни своими словами</strong><p>'+esc(question)+'</p></div>':'';
}
function report(run,fmt,archived=false) {
  const score=run.items.filter(L.correct).length;
  const id=routeID(run.route), single=L.ids.includes(id), level=run.items[0].level;
  const details=run.items.map((item,i)=>{
    const t=L.task(item), ok=L.correct(item);
    const outcome=ok?'без помощи':!completed(item)?'в работе':exam(run.route)?'есть ошибка':helpLabel(item);
    const written=item.note?'<p class="lab-note"><b>Моё рассуждение</b><br>'+esc(item.note)+'</p>':'';
    const steps=t.steps.map((s,j)=>{
      if (item.answers[j]===undefined) return '';
      const v=item.answers[j], reason=L.diagnose(s,v), first=item.wrong[j];
      const actions=[item.hintSteps?.includes(j)?'Открыта подсказка':'',item.revealSteps?.includes(j)?'Открыт разбор':''].filter(Boolean);
      return '<div class="lab-solution"><p><strong>'+fmt(s.question)+'</strong></p>'+
        (first?'<p>Первая ошибка · '+esc(display(first))+'</p><p>'+esc(L.diagnose(s,first))+'</p>':'')+
        (actions.length?'<p class="small">'+actions.join(' · ')+'</p>':'')+
        '<p>'+(first?'После исправления':'Твой ответ')+' · '+esc(display(v))+'</p>'+
        (reason?'<p class="lab-error">'+esc(reason)+'</p><p>Возможный ответ · '+fmt(s.kind==='set'?s.answer.join(' '):display(s.answer))+'</p>':'')+
        '<p>'+fmt(s.explanation)+'</p></div>';
    }).join('');
    return '<details '+(!ok || solo(run.route)?'open':'')+'><summary>'+(i+1)+'. '+esc(title(item.id))+' · '+outcome+'</summary><p>'+fmt(t.prompt)+'</p>'+
      written+steps+discussion(item)+'<div class="row">'+link(item.id,'К теме →')+(ok?'':link(item.id+'/2','Отработать по шагам →'))+'</div></details>';
  }).join('');
  const actions=[];
  if (!archived) {
    if (single && !solo(run.route)) actions.push(link(standalone(id),'Решить задачу целиком','button'));
    if (single && !solo(run.route) && score===run.items.length && level<4) actions.push(link(id+'/'+(level+1),'Дальше · '+L.levels[level+1],'button quiet'));
    if (run.route!=='review' || L.due(current().stats).length) actions.push('<button data-new>'+(run.route==='review'?'Ещё повторения':'Новый вариант')+'</button>');
  }
  const whole=run.items.every(x=>x.solo);
  const caption=whole?'целиком без помощи':'без помощи';
  return link(archived?'history':'',archived?'← История решений':'← Все тренировки')+
    '<h1>'+esc(label(run.route))+'</h1><section class="lab-score"><h2>'+score+' из '+run.items.length+' '+caption+'</h2>'+
    (single && !archived?reviewStatus(id,current().stats[id]):'')+
    '<div class="row">'+actions.join('')+(single?link(id,'К теме','button quiet')+bookLink(id):link('','К тренировкам','button quiet'))+'</div></section>'+
    '<h2>Разбор решений</h2>'+details;
}
function historyView() {
  const data=current();
  const entries=[...Object.values(data.runs).filter(finished).map(r=>[r,r.route==='review'?'history/review':r.route]),
    ...data.history.map((r,i)=>[r,'history/'+i])].sort(([a],[b])=>newest(a,b));
  return link('','← Все тренировки')+'<h1>История решений</h1>'+resumeList()+
    '<p>Здесь видны ответы, исправления и помощь в каждой серии. Записи хранятся в этом браузере. <a href="#progress">Скачать результаты</a></p>'+
    (entries.length?'<section class="lab-history">'+entries.map(([r,path])=>'<a href="#lab/'+path+'"><small>'+
      (r.updated?date(r.updated):'Ранее')+'</small><strong>'+esc(label(r.route))+'</strong><span>'+(finished(r)?'Без помощи · '+r.items.filter(L.correct).length+' из '+r.items.length:'Черновик')+' →</span></a>').join('')+'</section>':'<p>Завершённых серий пока нет.</p>')+
    explanation();
}
function progressView(){
  const data=L.exportState();
  const rows=L.ids.filter(id=>data.stats[id]).map(id=>{
    const s=data.stats[id], solo=s.solo;
    return '<li><div>'+link(id,title(id))+'<br><small>'+(s.total?'Всего без помощи · '+s.independent+' из '+s.total:'Первая задача в работе')+
      ' &nbsp; Целиком · '+(solo.total?solo.independent+' из '+solo.total:s.reviewSolo?'в работе':'ещё не пробовали')+'</small></div>'+reviewStatus(id,s)+'</li>';
  });
  return '<section class="lab lab-journal"><h2>Мои тренировки</h2>'+resumeList()+
    '<div class="lab-modes">'+link('history','История решений','button')+reviewLink()+link('','Выбрать тему')+'</div>'+
    (rows.length?'<details><summary>По темам · '+rows.length+'</summary><ul>'+rows.join('')+'</ul></details>':'')+'</section>';
}
Object.assign(L,{summary,resumeLink,progressView,
  journal:{esc,link,title,label,exam,solo,routeID,nextStep,report,discussion,display,dashboard,stages,historyView,bindDashboard,helpLabel,bookLink}});
})();
