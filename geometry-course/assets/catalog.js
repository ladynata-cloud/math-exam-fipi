(function(){'use strict';const C=window.CATALOG,notice=document.getElementById('storage-notice'),store=GeoStore.open(C.map(u=>u.id),m=>{notice.hidden=false;notice.textContent=m;});let grade='all';

const search=document.getElementById('search');
const reset=document.getElementById('reset-search');
const grades=document.querySelectorAll('[data-grade]');
const normalize=s=>s.trim().toLocaleLowerCase('ru').replace(/ё/g,'е').replace(/\s+/g,' ');
const cards=Array.from(document.querySelectorAll('.course-card'),el=>{
  const unit=C.find(u=>u.id===el.dataset.id);
  const chapter=el.closest('.chapter').querySelector('h2').textContent;
  const text=normalize([chapter,unit.title,el.querySelector('h3').textContent,el.querySelector('p').textContent].join(' '));
  return {el,unit,text};
});
function refresh(){
  const query=normalize(search.value);
  const point=query.match(/^(?:(?:пункт|п\.?|§|№)\s*)?(\d+)$/);
  const words=query.split(' ');
  const d=store.all();
  let count=0;
  for(const {el,unit,text} of cards){
    const match=point ? unit.points.includes(Number(point[1])) : words.every(word=>text.includes(word));
    el.hidden=!match || (grade!=='all' && unit.grade!==Number(grade));
    if(!el.hidden) count++;
    const v=d.units[unit.id];
    el.querySelector('.status').textContent=v?.independent?'Самостоятельно: '+v.independent:v?.complete?'Маршрут с опорой пройден':v?.events.length?'В работе':'Можно начать';
  }
  document.querySelectorAll('.chapter').forEach(el=>el.hidden=!el.querySelector('.course-card:not([hidden])'));
  grades.forEach(b=>{
    const active=b.dataset.grade===grade;
    b.classList.toggle('on',active);
    b.setAttribute('aria-pressed',String(active));
  });
  reset.hidden=!query && grade==='all';
  document.getElementById('matches').textContent=count ? 'Показано тем: '+count+' из '+cards.length :
    'Тем не найдено. Измени запрос или выбери другой класс.';
  document.getElementById('independent-count').textContent=C.filter(u=>d.units[u.id]?.independent).length;
}
function showAll(){
  grade='all';
  search.value='';
  refresh();
  search.focus({preventScroll:true});
}
reset.onclick=showAll;
document.getElementById('all-topics').onclick=showAll;
grades.forEach(b=>b.onclick=()=>{grade=b.dataset.grade;refresh();});
search.addEventListener('input',refresh);
window.addEventListener('pageshow',refresh);
document.getElementById('export-progress').onclick=()=>GeoStore.download(store.export(),'geometry-progress.json');document.getElementById('import-progress').addEventListener('change',async e=>{const f=e.target.files[0];if(!f)return;try{if(f.size>8e6)throw Error('Файл слишком большой.');const n=store.import(JSON.parse(await f.text()));document.getElementById('import-result').textContent='Прочитано учебных записей: '+n+'. Более новые записи этого браузера сохранены.';refresh();}catch(err){document.getElementById('import-result').textContent='Не удалось импортировать: '+err.message;}e.target.value='';});
window.addEventListener('storage',refresh);refresh();
})();

function revealProgress(){
 if(location.hash==='#progress')document.getElementById('progress').open=true;
}
window.addEventListener('hashchange',revealProgress);
revealProgress();
