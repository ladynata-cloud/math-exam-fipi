(function(){'use strict';
const C=window.CATALOG,notice=document.getElementById('storage-notice'),store=GeoStore.open(C.map(u=>u.id),m=>{notice.hidden=false;notice.textContent=m;}),E=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const queryGrade = new URL(location.href).searchParams.get('grade');
let grade = ['7', '8', '9'].includes(queryGrade) ? queryGrade : 'all';
const journey=document.createElement('section');journey.className='learning-path';journey.setAttribute('aria-label','Мой путь по курсу');document.querySelector('.hero').replaceWith(journey);
const href=u=>'atlas/'+encodeURIComponent(u.id)+'.html';
const steps=['Понять','Исследовать','Доказать','Решить с опорой','Самостоятельно','Своими словами'];
function summary(v){const p=GeoStore.progress(v);return p.independent?'Есть решение без помощи':p.written?'Рассуждение ждёт проверки':p.complete?'Маршрут с опорой пройден':p.started?'В работе':'Можно начать';}
function details(v){const p=GeoStore.progress(v);return [p.investigated?'Исследование записано':'',p.guided?'Разбор пройден':'',p.proofWithSupport?'Доказательство с опорой собрано':'',p.first?'С первого раза: '+p.first:'',p.corrected?'Исправлено самостоятельно: '+p.corrected:'',p.helped?'С разбором: '+p.helped:'',p.written?'Текст для проверки учителем':'',v?.previousContent?'По прежним заданиям: '+v.previousContent.independent+' самостоятельных ответов':''].filter(Boolean);}
function renderJourney(d){
 const units = grade === 'all' ? C : C.filter(unit => unit.grade === Number(grade));
 const active=units.filter(u=>GeoStore.hasWork(d.units[u.id])).sort((a,b)=>(d.units[b.id].updated||0)-(d.units[a.id].updated||0));
 const resume=active[0]||units[0],v=d.units[resume.id],basics=units.filter(u=>!u.id.includes('-advanced-')),route=basics.filter(u=>u.grade===resume.grade),index=route.findIndex(u=>u.id===resume.id);
 const next=route.slice(Math.max(0,index+1)).find(u=>!GeoStore.progress(d.units[u.id]).independent);
 const started=units.filter(u=>GeoStore.hasWork(d.units[u.id])).length,independent=units.filter(u=>GeoStore.progress(d.units[u.id]).independent).length,written=units.filter(u=>GeoStore.progress(d.units[u.id]).written).length;
 journey.innerHTML='<p class="eyebrow">Мерзляк · геометрия 7–9</p><h1>Мой путь по геометрии</h1><div class="path-current"><div><p class="eyebrow">'+(active.length?'Твоя текущая работа':'Начни с небольшой темы')+'</p><h2>'+E(resume.title)+'</h2><p>'+(active.length?'Этап '+((v.stage||0)+1)+' из 6 · '+steps[v.stage||0]:'Исследуй, объясни и реши свой пример.')+'</p><div class="row"><a class="button primary" data-resume href="'+href(resume)+'">'+(active.length?'Продолжить работу':'Начать урок')+' →</a><a class="button" href="#course">Выбрать другую тему</a><a class="button" href="study/index.html' + (grade==="all" ? "" : "?grade="+grade) + '">Практика по полугодиям</a></div></div>'+(next&&active.length?'<div class="path-next"><p class="eyebrow">Следующая тема по порядку</p><a href="'+href(next)+'">'+E(next.title)+'</a><p class="muted">Переходи, когда закончишь текущую работу.</p></div>':'')+'</div><div class="path-counts"><p><strong>'+started+' / '+units.length+'</strong><span>тем начато</span></p><p><strong>'+independent+'</strong><span>тем с примером без помощи</span></p><p><strong>'+written+'</strong><span>текстов для проверки</span></p></div><p class="muted path-note">Решение одного примера ещё не означает освоение всей темы. Прогресс хранится в этом браузере; его можно скачать и перенести.</p><div class="path-grades">'+[...new Set(basics.map(unit => unit.grade))].map(g=>{
  const units=basics.filter(u=>u.grade===g),count=units.filter(u=>GeoStore.progress(d.units[u.id]).independent).length,chapters=[...new Set(units.map(u=>u.chapter))];
  return '<details class="path-grade"'+(grade!=='all'||(active.length&&resume.grade===g)?' open':'')+'><summary>'+g+' класс <span>'+count+' / '+units.length+' тем с примером без помощи</span></summary>'+chapters.map(ch=>{const list=units.filter(u=>u.chapter===ch),done=list.filter(u=>GeoStore.progress(d.units[u.id]).independent).length,target=list.find(u=>!GeoStore.progress(d.units[u.id]).independent)||list[0];return '<div class="path-chapter"><a href="'+href(target)+'">Глава '+ch+' · '+E(list[0].title)+'</a><span>'+done+' / '+list.length+'</span><progress max="'+list.length+'" value="'+done+'" aria-label="Глава '+ch+': темы с примером без помощи"></progress></div>';}).join('')+'</details>';
 }).join('')+'</div><p class="muted path-note">Карта выше — основной маршрут. Углублённые темы и все задания доступны ниже.</p>';
}
function refresh(){
 document.querySelectorAll('[data-grade]').forEach(button => {
  const selected = button.dataset.grade === grade;
  button.classList.toggle('on', selected);
  button.setAttribute('aria-pressed', String(selected));
 });
 const text=document.getElementById('search')?.value.toLocaleLowerCase('ru')||'',d=store.all();
 document.querySelectorAll('.course-card').forEach(el=>{const u=C.find(x=>x.id===el.dataset.id);if(!u)return;const v=d.units[u.id];el.hidden=(grade!=='all'&&u.grade!==+grade)||!u.title.toLocaleLowerCase('ru').includes(text)&&!String(u.points||'').includes(text);el.querySelector('.status').textContent=summary(v);let info=el.querySelector('.path-card-details');if(!info){info=document.createElement('p');info.className='path-card-details';el.querySelector('.card-bottom').before(info);}info.textContent=details(v).join(' · ');info.hidden=!info.textContent;});
 document.querySelectorAll('.chapter').forEach(el=>el.hidden=![...el.querySelectorAll('.course-card')].some(c=>!c.hidden));renderJourney(d);
}
document.querySelectorAll('[data-grade]').forEach(button => {
 button.onclick = () => {
  grade = button.dataset.grade;
  // Keep the chosen class when the learner returns from an atlas lesson.
  if (location.protocol === 'http:' || location.protocol === 'https:') {
   const url = new URL(location.href);
   if (grade === 'all') url.searchParams.delete('grade');
   else url.searchParams.set('grade', grade);
   history.replaceState(history.state, '', url);
  }
  refresh();
 };
});
document.getElementById('search')?.addEventListener('input',refresh);
document.getElementById('export-progress').onclick=()=>GeoStore.download(store.export(),'geometry-progress.json');document.getElementById('import-progress').addEventListener('change',async e=>{const f=e.target.files[0];if(!f)return;try{if(f.size>8e6)throw Error('Файл слишком большой.');const n=store.import(JSON.parse(await f.text()));document.getElementById('import-result').textContent='Прочитано учебных записей: '+n+'. Более новые записи этого браузера сохранены.';refresh();}catch(err){document.getElementById('import-result').textContent='Не удалось импортировать: '+err.message;}e.target.value='';});
window.addEventListener('storage',refresh);refresh();
})();
