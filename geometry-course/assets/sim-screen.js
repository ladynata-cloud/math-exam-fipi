/* Teacher view. Only canonical, deliberately clean lesson addresses go into QR codes.
   The display has no access to the main or supplementary journals. */
window.SimScreen=function(chapter,unit,demo,here){
  'use strict';
  const q=sel=>document.querySelector(sel);
  const projection=demo&&new URLSearchParams(location.search).get('board')==='1';
  function active(){
    const hash=location.hash;
    const special=['#chapter','#final','#bay','#cape','#pairs'].includes(hash);
    const matched=/^#(p|practice|repeat|reserve)(6[3-9]|7[0-5])$/.exec(hash);
    const n=matched?Number(matched[2]):here();
    const shown=hash.startsWith('#repeat')&&q('.sm-practice')?.dataset.version==='2'?'#reserve'+n:hash;
    return {n,hash:special||matched?shown:'#p'+n};
  }
  function source(hash){
    const match=/^#(p|practice|repeat|reserve)(6[3-9]|7[0-5])$/.exec(hash);
    return match?chapter.link(+match[2],match[1]):chapter.mapFile(hash.slice(1));
  }
  function url(hash,mode){
    const base=source(hash).split(/[?#]/)[0];
    const query=mode==='personal'?'':mode==='board'?'?demo=1&board=1':'?demo=1';
    return base+query+hash;
  }
  function publicLink(hash,mode){
    return 'https://mathexam.space/geometry-course/atlas/'+url(hash,mode);
  }
  function populate(panel){
    const {n,hash}=active(), own=publicLink('#practice'+n,'personal');
    const hasTask=!['#chapter','#final','#bay','#cape','#pairs'].includes(hash);
    const target=publicLink(hash,'demo');
    panel.innerHTML=`<div class="sm-qr"></div><div class="sm-transmit">
      <div class="sm-tag">Поделиться</div>
      <div class="sm-buttons"><button data-demo type="button" aria-pressed="true">Чистый показ</button>
        ${hasTask?'<button data-personal type="button" aria-pressed="false">Задача ученику</button>':''}</div>
      <p aria-live="polite"></p>
      <label>Ссылка на сайт<input type="text" readonly></label>
      <div class="sm-buttons"><button data-copy type="button">Скопировать</button>
        <a data-open target="_blank" rel="noopener">Открыть →</a>
        ${projection?'':`<a class="button primary" data-project target="_blank" rel="noopener" href="${url(hash,'board')}">На проектор →</a>`}</div>
      <span role="status"></span></div>`;
    const field=panel.querySelector('input'), msg=panel.querySelector('[role=status]');
    function update(personal){
      const dest=personal?own:target;
      field.value=dest;
      panel.querySelector('[data-open]').href=dest;
      panel.querySelector('[data-demo]').setAttribute('aria-pressed',String(!personal));
      panel.querySelector('[data-personal]')?.setAttribute('aria-pressed',String(personal));
      panel.querySelector('p').textContent=personal?
        'Задача к пункту '+n+'. Каждый работает со своими записями в своём браузере.':
        'Откроется с начала, без чужих ответов. Код ведёт на сайт MathExam, даже если урок запущен из архива.';
      panel.querySelector('.sm-qr').innerHTML=QR.svg(QR.encode(dest),{label:'QR-код. '+(personal?'Личная задача':'Чистый показ')});
      msg.textContent='';
    }
    panel.querySelector('[data-demo]').onclick=()=>update(false);
    if(hasTask)panel.querySelector('[data-personal]').onclick=()=>update(true);
    panel.querySelector('[data-copy]').onclick=async()=>{
      try{await navigator.clipboard.writeText(field.value);msg.textContent='Ссылка скопирована.';}
      catch{field.focus();field.select();msg.textContent='Выделенная ссылка готова к копированию.';}
    };
    update(false);
  }
  const box=q('.sm-sharing'),share=q('.sm-share');
  const close=()=>{
    box.hidden=true;share.setAttribute('aria-expanded','false');box.replaceChildren();
    q('[data-code]')?.setAttribute('aria-expanded','false');
  };
  function toggle(){
    if(!box.hidden){close();return;}
    populate(box);box.hidden=false;
    share.setAttribute('aria-expanded','true');
    q('[data-code]')?.setAttribute('aria-expanded','true');
    box.querySelector('button')?.focus({preventScroll:true});
  }
  share.onclick=toggle;
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&!box.hidden){
      close();(q('[data-code]')||share).focus();
    }
  });
  if(!projection)return {close,refresh(){}};
  document.body.classList.add('sm-project');
  const deck=document.createElement('nav');
  deck.className='sm-deck';
  deck.setAttribute('aria-label','Показ на проекторе');
  q('.lesson-head').prepend(deck);
  function refresh(){
    const {n,hash}=active();
    const special=['#chapter','#final','#bay','#cape','#pairs'].includes(hash);
    const target=hash==='#pairs'?'#p67':hash==='#chapter'?'#p63':hash==='#final'?'#bay':hash==='#bay'?'#cape':hash==='#cape'?'#chapter':n===75?'#final':'#p'+(n+1);
    const back=hash==='#pairs'?'#p66':hash==='#chapter'?'#cape':hash==='#cape'?'#bay':hash==='#final'?'#p75':hash==='#bay'?'#final':n===63?'#chapter':'#p'+(n-1);
    const title=!special?'Пункт '+n+' · '+chapter.pointName(n):hash==='#pairs'?'Шесть пар':hash==='#chapter'?'Подобные треугольники':hash==='#final'?'Маяк за проливом':hash==='#cape'?'Маяк у мыса':'Площадь акватории';
    deck.innerHTML=`<a href="${url('#chapter','board')}" class="sm-deck-title">√ MathExam · VIII</a>
      <h1>${title}</h1><div class="sm-buttons">
        <a href="${url(back,'board')}" aria-label="Назад">←</a>
        <a href="${url(target,'board')}" aria-label="Дальше">→</a>
        <button type="button" data-code aria-expanded="false">QR</button>
        <a href="${url(hash,'demo')}" data-exit>Выйти</a>
      </div>`;
    q('[data-code]').onclick=toggle;
    document.querySelectorAll('.sm-panel a[href],.sm-bottom a[href],.sm-points a[href]').forEach(a=>{
      const ref=a.getAttribute('href');
      if(/^[a-z-]+\.html\?demo=1#/.test(ref))a.setAttribute('href',ref.replace('?demo=1#','?demo=1&board=1#'));
    });
  }
  return {close,refresh};
};
