'use strict';
(() => {
  // Compare integers, decimals, ordinary and mixed fractions without rounding.
  function rational(text) {
    const s = text.trim().replace(/−/g, '-').replace(',', '.');
    if (s.length > 48) return null;
    let m = s.match(/^([+-]?)(?:(\d+)\s+)?(\d+)\s*\/\s*(\d+)$/);
    if (m) {
      const d = BigInt(m[4]), n = BigInt(m[3]);
      if (!d || (m[2] && n >= d)) return null;
      return [(m[1]==='-' ? -1n : 1n) * (BigInt(m[2] || '0') * d + n), d];
    }
    m = s.match(/^([+-]?)(\d*)(?:\.(\d+))?$/);
    if (!m || !(m[2] || m[3])) return null;
    return [(m[1]==='-' ? -1n : 1n) * BigInt(m[2]+(m[3] || '')), 10n ** BigInt((m[3] || '').length)];
  }
  const same = (x,y) => !!(x && y && x[0]*y[1]===x[1]*y[0]);
  if (typeof module === 'object' && module.exports) {
    module.exports = {rational,same};
    return;
  }
  const one = (selector,root=document) => root.querySelector(selector);
  const all = (selector,root=document) => Array.from(root.querySelectorAll(selector));
  const id = document.body.dataset.course;
  const prefix = 'mathExam.sovietBooks.v1.';
  const notice = one('#storage');
  const memory = new Map();
  // A different key per exercise keeps unrelated attempts from colliding.
  let local = true;
  function fallback() {
    local = false;
    notice.hidden=false;
    notice.textContent='Браузер не сохраняет ответы. Можно заниматься до закрытия страницы.';
  }
  function read(key) {
    if (memory.has(key)) return memory.get(key);
    if (local) try {
      const value = localStorage.getItem(prefix+key);
      return value && JSON.parse(value);
    } catch { fallback(); }
    return null;
  }
  function write(key,value) {
    memory.set(key,value);
    if (local) try { localStorage.setItem(prefix+key,JSON.stringify(value)); }
    catch { fallback(); }
  }
  const validId = value => typeof value==='string' && /^[a-z][a-z0-9-]*$/.test(value);
  if (!id) {
    function shelf() {
      const last = read('last');
      const resume = one('#resume');
      resume.hidden=true;
      all('[data-book]').forEach(card => {
        const name=card.dataset.book;
        const count=read(name+'.count');
        const line=one('.tally',card);
        if (Number.isInteger(count) && count>0 && count<=18) {
          line.textContent='Пройдено уроков · '+count+' из 18';
          line.hidden=false;
        }
        if (last===name && validId(read(name+'.last'))) {
          resume.href=card.getAttribute('href')+'#'+read(name+'.last');
          resume.textContent='Продолжить · '+one('h2',card).textContent+' →';
          resume.hidden=false;
        }
      });
    }
    shelf();
    window.addEventListener('pageshow',shelf);
    return;
  }

  const program=one('#program');
  const chapters=all('.lesson');
  const links=all('.toc-link');
  const start=one('#start');
  const originalTitle=document.title;
  let active=null;
  function progress() {
    let count=0, reviews=0, first=0;
    chapters.forEach((chapter,i) => {
      const done=all('.solved',chapter).length, solo=all('.independent',chapter).length;
      first+=solo;
      const complete=done===3;
      if(complete) {
        if(chapter.id.startsWith('check-')) reviews++;
        else count++;
      }
      links[i].classList.toggle('complete',complete);
      links[i].classList.toggle('partway',done>0&&!complete);
      const status=one('.state',links[i]);
      status.textContent=complete?'Пройдено':done?'Решено '+done+' из 3':'';
      one('.score',chapter).textContent='Решено '+done+' из 3 · Сразу без помощи '+solo;
    });
    const info=one('#progress');
    info.textContent='Пройдено уроков '+count+' из 18 · Проверочных '+reviews+' из 3 · Сразу без помощи '+first+' из 63';
    info.hidden=false;
    if (read(id+'.count')!==count) write(id+'.count',count);
    const last=read(id+'.last');
    const previous=chapters.find(c=>c.id===last);
    if(previous) {
      const next=all('.solved',previous).length===3?chapters.find(c=>all('.solved',c).length!==3):previous;
      start.href='#'+(next||chapters[0]).id;
      start.textContent=next?'Продолжить →':'Перечитать курс →';
    }
  }
  links.forEach(link=>{
    const span=document.createElement('small');
    span.className='state';
    link.lastElementChild.append(span);
  });
  function prepare(box) {
    const key=id+'.'+box.dataset.key;
    const form=one('form',box), input=one('input',form);
    const result=one('.feedback',box), hint=one('.hint',box), solution=one('.answer',box);
    const correct=rational(box.dataset.answer);
    let saved=read(key);
    if (!saved || typeof saved.draft!=='string' || saved.draft.length>48) saved={draft:''};
    if (saved.done && !same(rational(saved.draft),correct)) saved={draft:''};
    input.value=saved.draft;
    function solved() {
      box.classList.add('solved');
      box.classList.toggle('independent',!saved.help&&!saved.error);
      result.textContent=saved.help?'Верно с помощью.':saved.error?'Теперь верно.':'Верно с первой попытки!';
      input.readOnly=true;
      one('button',form).hidden=true;
      solution.hidden=false;
      hint.hidden=true;
      hint.open=false;
    }
    function mistake(value) {
      const typical=same(value,rational(box.dataset.wrong));
      result.textContent=typical?one('.specific',box).textContent:
        'Пока не сходится. '+one('p',hint).textContent;
      solution.hidden=false;
    }
    form.hidden=false;
    solution.hidden=!saved.error;
    if(saved.done && same(rational(saved.draft),correct)) solved();
    else if(saved.checked && rational(saved.draft)) mistake(rational(saved.draft));
    const recordHelp=()=>{
      if(!saved.done && (hint.open||solution.open)) {
        saved.help=true;
        write(key,saved);
      }
    };
    hint.addEventListener('toggle',recordHelp);
    solution.addEventListener('toggle',recordHelp);
    input.addEventListener('input',()=>{
      if(saved.done)return;
      result.textContent='';
      saved.draft=input.value;
      saved.checked=false;
      write(key,saved);
    });
    form.addEventListener('submit',event=>{
      event.preventDefault();
      if(saved.done)return;
      const value=rational(input.value);
      if (!value) {
        result.textContent=/\/\s*0+\s*$/.test(input.value)?'Знаменатель не может быть нулём. Проверь дробь.':'Запиши одно число, например −2, 0,75 или 3/4.';
        input.focus();
        return;
      }
      saved.draft=input.value;
      saved.checked=true;
      recordHelp();
      if(same(value,correct)){
        saved.done=true;
        solved();
        progress();
      }else{
        saved.error=true;
        mistake(value);
        input.focus();
        input.select();
      }
      write(key,saved);
    });
  }
  all('.task').forEach(prepare);
  all('.format, .filter, .print').forEach(el=>el.hidden=false);
  all('.print').forEach(button=>button.addEventListener('click',()=>window.print()));
  const search=one('#search'), matches=one('#matches');
  const normalize=s=>s.toLowerCase().replaceAll('ё','е').replace(/\s+/g,' ').trim();
  search.addEventListener('input',()=>{
    const q=normalize(search.value);
    let found=0;
    links.forEach(link=>{
      const text=normalize(link.lastElementChild.textContent);
      const number=q.match(/^(?:№\s*)?(\d+\.\d+)$/);
      const page=q.match(/^(?:с(?:тр)?\.?\s*)?(\d+)$/);
      const ranges=[...text.matchAll(/(\d+)\s*[–−-]\s*(\d+)/g)];
      const fromRange=page && ranges.some(([,first,last])=>Number(first)<=Number(page[1])&&Number(page[1])<=Number(last));
      if (number) link.hidden=!text.includes('№ '+number[1]);
      else if (page) link.hidden=!fromRange && !text.match(/\d+/g)?.includes(page[1]);
      else link.hidden=!!q && !text.includes(q);
      if(!link.hidden)found++;
    });
    all('.unit').forEach(unit=>unit.hidden=!one('.toc-link:not([hidden])',unit));
    matches.textContent=found?'Найдено занятий · '+found:'Совпадений нет. Попробуй одно слово или номер без знака №.';
    matches.hidden=!q;
  });
  function route(move) {
    const next=chapters.find(c=>c.id===location.hash.slice(1));
    chapters.forEach(c=>{c.hidden=c!==next;});
    program.hidden=!!next;
    if(next){
      write('last',id);
      write(id+'.last',next.id);
      document.title=one('h2',next).textContent+' · '+originalTitle;
    } else document.title=originalTitle;
    progress();
    if(move && (next!==active || !next)){
      (next?one('h2',next):one('h1',program)).focus({preventScroll:true});
      window.scrollTo(0,0);
    }
    active=next;
  }
  one('.skip').addEventListener('click',event=>{
    event.preventDefault();
    (active?one('h2',active):one('h1',program)).focus();
  });
  route(false);
  window.addEventListener('hashchange',()=>route(true));
})();
