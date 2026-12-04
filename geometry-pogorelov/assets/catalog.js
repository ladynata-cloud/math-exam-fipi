(function(){'use strict';const C=window.CATALOG,notice=document.getElementById('storage-notice'),store=GeoStore.open(C.map(u=>u.id),m=>{notice.hidden=false;notice.textContent=m;});let grade='all';
const semesterLink = document.createElement('a');
semesterLink.className = 'button';
semesterLink.href = 'semester/index.html';
semesterLink.textContent = 'Первое полугодие · 7–9 классы';
document.querySelector('.hero .row').append(semesterLink);
function refresh(){const text=document.getElementById('search')?.value.toLocaleLowerCase('ru')||'',d=store.all();document.querySelectorAll('.course-card').forEach(el=>{const u=C.find(x=>x.id===el.dataset.id),v=d.units[u.id];el.hidden=(grade!=='all'&&u.grade!==+grade)||!el.textContent.toLocaleLowerCase('ru').includes(text);el.querySelector('.status').textContent=v?.independent?'Самостоятельно: '+v.independent:v?.complete?'Маршрут с опорой пройден':v?.events.length?'В работе':'Можно начать';});document.querySelectorAll('.chapter').forEach(el=>el.hidden=![...el.querySelectorAll('.course-card')].some(c=>!c.hidden));const n=document.getElementById('independent-count');if(n)n.textContent=Object.values(d.units).filter(x=>x.independent).length;}
document.querySelectorAll('[data-grade]').forEach(b=>b.onclick=()=>{grade=b.dataset.grade;document.querySelectorAll('[data-grade]').forEach(a=>a.classList.toggle('on',a===b));refresh();});document.getElementById('search')?.addEventListener('input',refresh);
document.getElementById('export-progress').onclick=()=>GeoStore.download(store.export(),'geometry-progress.json');document.getElementById('import-progress').addEventListener('change',async e=>{const f=e.target.files[0];if(!f)return;try{if(f.size>8e6)throw Error('Файл слишком большой.');const n=store.import(JSON.parse(await f.text()));document.getElementById('import-result').textContent='Прочитано учебных записей: '+n+'. Более новые записи этого браузера сохранены.';refresh();}catch(err){document.getElementById('import-result').textContent='Не удалось импортировать: '+err.message;}e.target.value='';});
window.addEventListener('storage',refresh);refresh();
})();
