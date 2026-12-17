// The two paths share the final review and handoff. The only saved data is
// the original array of checked lesson IDs. Opening a step is never completion.
(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const boxes = [...document.querySelectorAll('details.lesson [data-done]')];
  const ids = boxes.map(b => b.dataset.done);
  const paths = {a:['a1','a2','a3','a4','c1','c2'], b:['b1','b2','b3','b4','c1','c2']};
  const title = {a:'Путь А', b:'Путь Б'};
  const key = 'mathexam-deepseek-workshop-v1';
  const note = byId('progress-note');
  let volatile = false, selected = '';
  function inMemory() {
    volatile = true;
    note.textContent = 'Отметки видны в этой вкладке. После закрытия они могут пропасть.';
  }
  function load() {
    try {
      const v = JSON.parse(localStorage.getItem(key)||'[]');
      if (!Array.isArray(v)) return;
      for (const b of boxes) b.checked=v.includes(b.dataset.done);
    } catch {inMemory()}
  }
  function draw() {
    const completed = boxes.filter(b => b.checked).map(b => b.dataset.done);
    byId('progress').value = completed.length;
    byId('progress-label').textContent = completed.length+' из 10 уроков';
    for (const p of ['a','b']) {
      const steps = paths[p], next = steps.find(id => !completed.includes(id));
      const count = steps.filter(id => completed.includes(id)).length;
      const link = byId('path-'+p);
      link.href = '#'+(next || p+'1');
      byId('count-'+p).textContent = title[p]+' · '+count+' из 6';
      link.querySelector('b').textContent = next
        ? count ? 'Продолжить с урока '+(ids.indexOf(next)+1) : p==='a'?'Создать с нуля':'Изменить образец'
        : 'Путь пройден · повторить';
      for(const id of steps.slice(0,4)) {
        byId(id).querySelector('[data-path-note]').textContent =
          title[p]+' · шаг '+(steps.indexOf(id)+1)+' из 6 · готово '+count;
      }
    }
    const active = selected ? [selected] : ['a','b'];
    for (const id of ['c1','c2']) {
      const el = byId(id);
      const status = active.map(p => {
        const done = paths[p].filter(d => completed.includes(d)).length;
        return title[p]+(done===6?' пройден':' · готово '+done+' из 6');
      });
      el.querySelector('[data-path-note]').textContent = 'Шаг '+(id==='c1'?5:6)+' из 6. '+status.join(' / ');
    }
    for(const p of ['a','b'])byId('from-'+p).hidden=!!selected&&selected!==p;
    for (const box of boxes) box.closest('details').classList.toggle('lesson-finished',box.checked);
    return completed;
  }
  function choose(id) {
    if (/^[ab][1-4]$/.test(id)) selected = id[0];
    const lesson = byId(id);
    if(lesson?.matches('details.lesson')) lesson.open=true;
    draw();
    return lesson;
  }
  function visit() {
    const hash = location.hash.slice(1);
    const id = hash==='start-a'?'a1':hash==='start-b'?'b1':hash==='finish'?'c1':hash;
    if(!ids.includes(id)) return;
    const lesson = choose(id);
    const target = byId(hash)||lesson;
    lesson.querySelector('summary').focus({preventScroll:true});
    target.scrollIntoView({block:'start'});
  }
  load();
  draw();
  for (const box of boxes) box.addEventListener('change',()=>{
    const checked = draw();
    try {
      localStorage.setItem(key,JSON.stringify(checked));
      if(volatile) note.textContent='Отметки сохранены в этом браузере.';
      volatile=false;
    } catch {inMemory()}
  });
  window.addEventListener('storage',e=>{
    if(!volatile && (e.key===key||e.key===null)){
      load();draw();
    }
  });
  window.addEventListener('pageshow',e=>{if(e.persisted&&!volatile){load();draw()}});
  for(const box of boxes) {
    const lesson=box.closest('details');
    lesson.querySelector('summary').addEventListener('click',()=>{
      if(!lesson.open && /^[ab]/.test(lesson.id)){selected=lesson.id[0];draw()}
    });
  }
  document.addEventListener('click',e=>{
    const link=e.target.closest?.('a[href^="#"]');
    if(!link||e.defaultPrevented||e.button||e.altKey||e.metaKey||e.ctrlKey||e.shiftKey)return;
    if(link.id==='path-a'||link.id==='path-b')selected=link.id.slice(-1);
    if(link.dataset?.path)selected=link.dataset.path;
    if(link.hash===location.hash) visit();
  });
  window.addEventListener('hashchange',visit);
  if(location.hash)visit();

  for(const b of document.querySelectorAll('[data-copy]')) b.addEventListener('click',async()=>{
    const t=byId(b.dataset.copy), student=t.id==='student-message';
    function select(){
      if(student){
        const range=document.createRange();
        range.selectNodeContents(t);
        const selection=window.getSelection();
        selection.removeAllRanges(); selection.addRange(range);
      } else {t.focus();t.select()}
    }
    const value=student?t.textContent:t.value;
    let ok=false;
    try {
      if(navigator.clipboard) {await navigator.clipboard.writeText(value);ok=true}
    } catch { /* A manual selection is also useful without clipboard access. */ }
    if(!ok) {
      select();
      try {ok=document.execCommand('copy')} catch {}
    }
    const msg=ok
      ? (student?'Инструкция скопирована. Перед отправкой измените число заданий, если нужно.':'Запрос скопирован. Вставьте его в DeepSeek.')
      : 'Текст выделен. Скопируйте его вручную.';
    byId('notice').textContent=msg;
    let status=b.parentElement.querySelector('[data-copy-note]');
    if(!status){
      status=document.createElement('span');
      status.dataset.copyNote='';
      status.className='action-note';
      b.after(status);
    }
    status.textContent=msg;
    b.textContent=ok?'Скопировано':'Скопируйте выделенное';
  });

  // A text copy must contain the exact HTML bytes the teacher can also
  // download. No duplicate copy in the repository and no uploaded code.
  if(!/^https?:$/.test(location.protocol)||!window.fetch||!URL.createObjectURL) return;
  const samples=new Set(['simple-equations-stepwise','rounding-stepwise']);
  for (const button of document.querySelectorAll('button[data-source-text]')) {
    const html=button.closest('.links')?.querySelector('a[download][href$=".html"]');
    if (!html) continue;
    const url=new URL(html.href), name=url.pathname.split('/').pop().slice(0,-5);
    if(url.origin!==location.origin||!samples.has(name)||url.pathname!=='/downloads/trainers/'+name+'/'+name+'.html'||url.search||url.hash) continue;
    button.hidden=false;
    button.addEventListener('click',async()=>{
      const status=button.nextElementSibling;
      button.disabled=true;
      status.textContent='Готовим копию…';
      try {
        const response=await fetch(url,{redirect:'error',credentials:'omit',referrerPolicy:'no-referrer'});
        if(!response.ok)throw Error('Source unavailable');
        const bytes=await response.arrayBuffer();
        const start=new TextDecoder().decode(bytes.slice(0,512));
        if(!/^\s*<!doctype html\s*>/i.test(start))throw Error('Unexpected content');
        const src=URL.createObjectURL(new Blob([bytes],{type:'text/plain;charset=utf-8'}));
        const a=document.createElement('a');
        a.download=name+'.txt';a.href=src;
        document.body.append(a);a.click();a.remove();
        setTimeout(()=>URL.revokeObjectURL(src),60000);
        status.textContent='Копия TXT подготовлена. Внутри весь код образца.';
      } catch {
        status.textContent='Скачайте HTML. Откройте его в текстовом редакторе и сохраните копию с расширением .txt.';
      } finally {button.disabled=false}
    });
  }
})();
