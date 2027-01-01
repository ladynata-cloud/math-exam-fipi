// General lookup never inspects the answer, records a hint or chooses a formula.
// A guided step must be supplied explicitly by the lesson that owns the attempt.
(() => {
  'use strict';
  const sections = [
    ['powers','Степени и логарифмы',['powers','logs'],1],
    ['equations','Корни и уравнения',['roots','quadratic','identities'],0],
    ['graphs','Графики и f′(x)',['linear','derivative'],3],
    ['plane','Планиметрия',['midline','pythagoras','circle','equilateral','parallelogram','triangle-area','trapezoid','rhombus'],1,2],
    ['solid','Стереометрия',['box-prism','pyramid','round-solids'],2],
    ['trig','Тригонометрия',['right-trig','unit-circle','trig-values'],3],
    ['squares','Таблица квадратов',[],0]
  ];
  // FIPI 2027 draft, printed pages 4–7. Keep the source scans available alongside the typeset text.
  const scans = ['algebra','powers-geometry','areas-solids','trig-functions'];
  const range = Array.from({length:10},(_,n)=>n);
  const renderTable = rows => '<table>'+rows.map(row=>'<tr>'+row.map((cell,i)=>
    i?'<td>'+cell+'</td>':'<th scope="row">'+cell+'</th>').join('')+'</tr>').join('')+'</table>';
  const trig = [
    ['Градусы','Радианы','sin','cos','tg'],['0°','0','0','1','0'],['30°','π/6','1/2','√3/2','√3/3'],
    ['45°','π/4','√2/2','√2/2','1'],['60°','π/3','√3/2','1/2','√3'],['90°','π/2','1','0','—'],
    ['180°','π','0','−1','0'],['270°','3π/2','−1','0','—'],['360°','2π','0','1','0']
  ];
  function squares(host) {
    host.innerHTML = '<p>Выбери десятки числа, чтобы увидеть его квадрат.</p><div class="ks-row">'+
      range.map(t=>'<button type="button" data-decade="'+t+'">'+t+'0–'+t+'9</button>').join('')+
      '</div><div class="ks-results" aria-live="polite"></div>';
    function select(t) {
      host.querySelectorAll('[data-decade]').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.decade)===t));
      host.querySelector('.ks-results').innerHTML=range.map(u=>{
        const n=t*10+u;
        return '<span>'+n+'² = <b>'+n*n+'</b></span>';
      }).join('');
    }
    host.querySelector('.ks-row').onclick=e=>{if(e.target.dataset.decade) select(Number(e.target.dataset.decade));};
    select(0);
  }
  function load(name,file) {
    if(window[name])return Promise.resolve();
    return new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.src='/ege-baza/reference/'+file+'.js';
      script.onload=resolve;
      script.onerror=reject;
      document.head.append(script);
    });
  }
  let data;
  function lookup(host) {
    host.innerHTML='<div class="ks-row" role="group" aria-label="Разделы справочника">'+
      sections.map(([id,title])=>'<button type="button" data-ks="'+id+'">'+title+'</button>').join('')+
      '</div><div class="ks-cards"></div><div class="ks-source"></div>';
    const cards=host.querySelector('.ks-cards');
    const select = async section=>{
      const [id,,ids,...pages]=section;
      host.querySelectorAll('[data-ks]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.ks===id));
      host.querySelector('.ks-source').innerHTML='Проект демоверсии ФИПИ 2027 · '+pages.map(p=>
        '<a target="_blank" rel="noopener" href="/learning/reference-assets/fipi-2027-'+scans[p]+'.png">Лист '+(p+4)+' ↗</a>').join(' · ');
      cards.dataset.active=id;
      if(id==='squares')return squares(cards);
      cards.innerHTML='Загружаем справочник…';
      try {
        data ||= Promise.all([load('EgeExamReference','exam-data'),load('EgeReferenceUI','ui')]);
        await data;
        if(cards.dataset.active!==id)return;
        cards.innerHTML=ids.map(key=>{
          const group=window.EgeExamReference.groups.find(item=>item.id===key);
          const formulas=group.formula.map(s=>'<p>'+window.EgeReferenceUI.math(s)
            .replace('a в степени logₐ b равно b','a<sup>logₐ b</sup> = b')+'</p>').join('');
          return '<section><h3>'+group.title+'</h3>'+(group.table?renderTable(trig):formulas)+'<small>'+group.note+'</small></section>';
        }).join('');
      } catch {
        data=null;
        if(cards.dataset.active===id)cards.textContent='Открой нужный лист по ссылке ниже.';
      }
    };
    host.querySelector('.ks-row').onclick=e=>{
      const section=sections.find(([id])=>id===e.target.dataset.ks);
      if(section)select(section);
    };
    select(sections[0]);
  }
  function challenge(host,steps,index=0) {
    const step=steps[index];
    host.replaceChildren();
    const heading=document.createElement('h3'),status=document.createElement('p');
    heading.textContent=step.question;
    heading.tabIndex=-1;
    status.setAttribute('role','status');
    host.append(heading);
    if(index)heading.focus();
    for(const choice of step.choices) {
      const b=document.createElement('button');
      b.type='button';
      b.textContent=choice.label;
      b.onclick=()=>{
        status.textContent=choice.feedback;
        if(choice.id===step.correct) {
          host.querySelectorAll('button').forEach(button=>button.disabled=true);
          const next=document.createElement('button');
          next.textContent=steps[index+1]?'Проверить следующий шаг':'Вернуться к задаче';
          next.onclick=()=>steps[index+1]?challenge(host,steps,index+1):host.closest('dialog').close();
          status.after(next);
          next.focus({preventScroll:true});
        }
        status.scrollIntoView({block:'nearest'});
      };
      host.append(b);
    }
    host.append(status);
  }
  function open(number,options={}) {
    if(typeof options==='string')options={summary:options};
    const guided=options.mode==='challenge'&&options.steps?.length;
    if(guided)options.onHint?.();
    else options.onLookup?.();
    if(!document.querySelector('link[data-kim-style]')) {
      const link=document.createElement('link');
      link.rel='stylesheet';
      link.href='/ege-baza/kim/sheet.css';
      link.dataset.kimStyle='';
      document.head.append(link);
    }
    document.querySelector('dialog.kim-sheet')?.close();
    const dialog=document.createElement('dialog');
    dialog.className='kim-sheet';
    dialog.setAttribute('aria-labelledby','ks-title');
    dialog.innerHTML='<div class="ks-bar"><strong id="ks-title">'+(guided?'Трудный шаг':'Справочный лист КИМ')+
      '</strong><button type="button" autofocus>Закрыть ×</button></div><p class="ks-summary"></p><div class="ks-body"></div>';
    dialog.querySelector('.ks-summary').textContent='№'+number+' · '+(options.summary||'Базовый ЕГЭ по математике');
    const host=dialog.querySelector('.ks-body');
    const close=()=>dialog.close();
    dialog.querySelector('button').onclick=close;
    dialog.onclick=e=>{if(e.target===dialog&&e.clientY<dialog.getBoundingClientRect().top) close();};
    window.addEventListener('hashchange',close);
    dialog.onclose=()=>{
      window.removeEventListener('hashchange',close);
      dialog.remove();
    };
    document.body.append(dialog);
    if(guided)challenge(host,options.steps);
    else lookup(host);
    dialog.showModal();
    return dialog;
  }
  window.EgeKim={open};
})();
