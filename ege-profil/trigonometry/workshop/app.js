(() => {
  'use strict';
  const bank = window.EGE13_BANK;
  const pi = window.Ege13Input;
  const main = document.querySelector('#work');
  const topics = new Map(bank.map(route => [route.slug, route]));
  const tasks = new Map(bank.flatMap(route => route.tasks.map(t => [t.id, {route,t}])));
  const key = 'mathexam.ege13.workshop.v1';
  const safe = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let state = {}, volatile = false;
  try { const saved=JSON.parse(localStorage.getItem(key)||'{}'); if(saved && typeof saved==='object' && !Array.isArray(saved))state=saved; } catch { volatile=true; }
  function save() { try { localStorage.setItem(key,JSON.stringify(state)); } catch { volatile=true; } }
  function record(id){if(!state[id]||typeof state[id]!=='object') state[id]={};return state[id];}
  const link=(hash,text,cls='')=>`<a class="${cls}" href="#${safe(hash)}">${safe(text)}</a>`;
  const status=t=>{const r=record(t.id);return r.done?(r.assisted?'С опорой':'Самостоятельно'):(r.started?'В работе':'К решению');};
  const intro=t=>`<p class="equation">${safe(t.eq)}</p>`;
  const interval=t=>t.ends[0]+pi.format(t.lo)+'; '+pi.format(t.hi)+t.ends[1];
  function map(){
    const total=tasks.size,done=[...tasks.keys()].filter(id=>record(id).done).length;
    const last=tasks.get(state.last);
    const groups=[['Тригонометрические уравнения',bank.filter(r=>!r.algebra&&r.slug!=='exam')],['Другие типы уравнений',bank.filter(r=>r.algebra)],['Проверка без подсказки',bank.filter(r=>r.slug==='exam')]];
    main.innerHTML=`<h1>Мастерская уравнений №13</h1><p class="intro">С какого преобразования начать? Как доказать, что все корни найдены? Выберите тему или пройдите короткую диагностику первого шага.</p><div class="actions">${link('diagnostic','Пройти диагностику','action')}${last?link('task/'+last.t.id,'Продолжить решение','action plain'):''}</div><p class="meta">Решено ${done} из ${total}. Прогресс хранится в этом браузере.</p>${groups.map(([name,rs])=>`<section><h2>${name}</h2><div class="grid">${rs.map(r=>`<article class="card"><h3>${link('route/'+r.slug,r.title)}</h3><p>${safe(r.goal)}.</p><small>${r.tasks.filter(t=>record(t.id).done).length} из ${r.tasks.length} решено</small></article>`).join('')}</div></section>`).join('')}<p><a href="../">От окружности к ЕГЭ</a> · <a href="../otbor-korney.pdf">Лист для работы на бумаге</a></p>`;
  }
  function routePage(r){
    const legacy={circle:'circle-selection',angle:'circle-selection',factor:'trig-factors',quadratic:'trig-factors',domain:'trig-factors',exam:'circle-selection',exponential:'exponential-substitution',logarithm:'log-domain',radical:'radical-check',rational:'rational-hole'};
    main.innerHTML=`<p>${link('map','← Карта маршрутов')}</p><h1>${safe(r.title)}</h1><p class="intro">${safe(r.goal)}.</p><ol class="route-list">${r.tasks.map(t=>`<li>${link('task/'+t.id,t.eq)} <span class="pill">${status(t)}</span></li>`).join('')}</ol><p><a href="../../part-two/index.html#lesson/p14-${legacy[r.slug]}">Ещё условия по этой теме во второй части ЕГЭ</a></p>`;
  }
  const diagIds=['b1','p3','q2','o2','a2','l1','s1','r2'];
  let diag=null;
  function diagnosis(){
    if(!diag)diag={i:0,wrong:[]};
    if(diag.i===diagIds.length){
      const ids=[...new Set(diag.wrong)]; if(!ids.length)ids.push('exam');
      state.recommended=ids;save();
      main.innerHTML=`<h1>С чего продолжить</h1><p>Верных первых шагов: ${diagIds.length-diag.wrong.length} из ${diagIds.length}.</p><ul>${ids.map(id=>`<li>${link('route/'+id,topics.get(id).title)}</li>`).join('')}</ul><div class="actions">${link('map','Все маршруты')}<button class="plain" id="restart">Пройти ещё раз</button></div>`;
      document.querySelector('#restart').onclick=()=>{diag=null;diagnosis();};return;
    }
    const {route,t}=tasks.get(diagIds[diag.i]);
    main.innerHTML=`<p>${link('map','← Карта')}</p><h1>Диагностика первого шага</h1><p class="meta">Условие ${diag.i+1} из ${diagIds.length}</p>${intro(t)}<h2>С чего начнёте?</h2>${choices(t)}<p class="feedback" role="status"></p><button id="next" hidden>Дальше</button>`;
    bindChoices(t,(i,ok)=>{if(!ok)diag.wrong.push(route.slug);main.querySelectorAll('.choice').forEach(b=>b.disabled=true);const btn=main.querySelector('#next');btn.hidden=false;btn.onclick=()=>{diag.i++;diagnosis();};});
  }
  function choices(t){return t.moves.map((s,i)=>`<button class="choice" data-choice="${i}">${safe(s)}</button>`).join('');}
  function bindChoices(t,cb){main.querySelectorAll('.choice').forEach(btn=>{btn.onclick=()=>{const i=Number(btn.dataset.choice),ok=i===t.correct;const feedback=main.querySelector('.feedback');feedback.classList.toggle('bad',!ok);feedback.textContent=(ok?'Верно. ':'Проверьте ход. ')+t.why[i];cb(i,ok);};});}
  function diagram(t){
    const dots=t.residues.map(n=>{const a=n*Math.PI/12;return `<circle cx="${(100+77*Math.cos(a)).toFixed(2)}" cy="${(100-77*Math.sin(a)).toFixed(2)}" r="5" fill="#ad4b17"/>`;}).join('');
    return `<figure><svg class="circle" viewBox="0 0 200 200" role="img" aria-label="Точки решений на окружности"><path d="M7 100h186M100 7v186" stroke="#718982"/><circle cx="100" cy="100" r="77" fill="none" stroke="#175856" stroke-width="2"/>${dots}<text x="184" y="117">x</text><text x="107" y="16">y</text></svg><figcaption>Представители на одном обороте: ${t.residues.map(pi.format).join('; ')}.</figcaption></figure>`;
  }
  function numbers(raw){
    const s=raw.trim().toLowerCase().replace(/−/g,'-');if(['нет','нет корней','∅','{}'].includes(s))return [];
    const atoms=s.split(/[;,\n]/).map(s=>s.trim());if(!atoms.every(s=>/^[+-]?\d+$/.test(s)&&Number.isSafeInteger(Number(s))))return null;
    return [...new Set(atoms.map(Number))].sort((a,b)=>a-b);
  }
  function feedback(t,stage,a,expected,alg){
    if(a===null)return alg?'Введите целые числа через точку с запятой или ∅.':'Введите углы через точку с запятой, например −π/3; 0; 2π. Для пустого ответа введите ∅.';
    if(!alg&&stage==='final'&&a.some(n=>n<t.lo||n>t.hi||(n===t.lo&&t.ends[0]==='(')||(n===t.hi&&t.ends[1]===')')))return 'Один из углов не принадлежит заданному промежутку. Проверьте границы и скобки.';
    if(!alg&&stage==='general'&&a.some(n=>n<0||n>=24))return 'Представители серий должны лежать на одном обороте: от 0 включительно до 2π исключительно.';
    if(a.some(n=>!expected.includes(n)))return stage==='final'?'Есть лишний корень. Подставьте его в исходное уравнение и проверьте ограничения.':'Среди кандидатов есть лишний. Проверьте преобразование.';
    return 'Часть решений пропущена. Проверьте вторую ветвь уравнения и граничные значения.';
  }
  function exercise(route,t){
    const r=record(t.id),alg=route.algebra; r.started=true;state.last=t.id;save();
    const label=alg?t.field:'а) Укажите представителей всех серий на [0; 2π).';
    const end=alg?'Какие корни удовлетворяют исходному уравнению?':'б) Отберите корни на '+interval(t)+'.';
    const formatSet=values=>values.length?values.map(n=>alg?String(n):pi.format(n)).join('; '):'∅';
    const note=alg?'Числа разделяйте точкой с запятой.':'Углы разделяйте точкой с запятой: −π/3; 0; 2π. Можно вводить pi вместо π.';
    const following=route.tasks[route.tasks.indexOf(t)+1];
    const field=(id,caption)=>`<form class="field" id="${id}-form"><label for="${id}">${safe(caption)}</label><input id="${id}" maxlength="160" autocomplete="off" value="${safe(r[id+'Text']||'')}" aria-describedby="${id}-fb"><br><button>Проверить</button><p class="feedback" id="${id}-fb" role="status"></p></form>`;
    main.innerHTML=`<p>${link('route/'+route.slug,'← '+route.title)}</p><h1>Решите уравнение</h1>${intro(t)}${alg?'':`<p>Для отбора задан промежуток <strong>${safe(interval(t))}</strong>.</p>`}<section class="panel"><h2>Первый шаг</h2>${choices(t)}<p class="feedback" role="status">${r.move?'Первый шаг найден.':''}</p></section><section class="panel" id="fields" ${r.move?'':'hidden'}><p>${note} Если решений нет, введите ∅.</p>${field('general',label)}<div id="second" ${r.general?'':'hidden'}>${field('final',end)}</div></section><div class="actions"><button id="hint" class="plain">Подсказка</button><button id="solution" class="plain">Показать разбор</button></div><div id="support"></div><section id="finish" class="panel" ${r.done?'':'hidden'}><h2>Ответы проверены</h2><p id="result-kind">${status(t)}</p><label for="proof">Ваше письменное обоснование</label><textarea id="proof" rows="4" maxlength="4000" placeholder="Объясните преобразования, полноту решения и проверку ограничений.">${safe(r.proof||'')}</textarea><p class="meta">Черновик сохраняется здесь. Письменное доказательство можно сверить с разбором и обсудить с учителем.</p><div class="actions">${following?link('task/'+following.id,'Следующее условие','action'):link('map','Выбрать следующий маршрут','action')}${link('route/'+route.slug,'К списку условий')}</div></section>`;
    main.querySelector('#proof').oninput=e=>{r.proof=e.target.value;save();};
    bindChoices(t,(_,ok)=>{if(!r.done&&!r.move&&!ok)r.assisted=true;if(ok){r.move=true;main.querySelector('#fields').hidden=false;}save();});
    function help(full){
      if(!r.done)r.assisted=true;save();
      const host=main.querySelector('#support');host.className='panel';
      host.innerHTML=full?`<h2>Разбор</h2><ol class="steps">${t.steps.map(s=>'<li>'+safe(s)+'</li>').join('')}</ol><p><strong>Ответ:</strong> ${safe(formatSet(t.roots))}.</p>${alg?'':diagram(t)}`:'<p>'+safe(t.hint)+'</p>';
    }
    main.querySelector('#hint').onclick=()=>help(false);main.querySelector('#solution').onclick=()=>help(true);
    for(const stage of ['general','final']){
      const input=main.querySelector('#'+stage),fb=main.querySelector('#'+stage+'-fb');
      input.oninput=()=>{r[stage+'Text']=input.value;save();};
      main.querySelector('#'+stage+'-form').onsubmit=e=>{
        e.preventDefault();const a=alg?numbers(input.value):pi.parse(input.value),expected=stage==='general'?t.residues:t.roots;
        const ok=Array.isArray(a)&&a.length===expected.length&&a.every((n,i)=>n===expected[i]);
        fb.classList.toggle('bad',!ok);
        if(!ok){if(!r.done)r.assisted=true;fb.textContent=feedback(t,stage,a,expected,alg);}
        else if(stage==='general'){r.general=true;fb.textContent=alg?'Промежуточный результат верен.':'Все серии найдены: x = α + 2πk, где α — каждый указанный угол, k ∈ ℤ.';main.querySelector('#second').hidden=false;}
        else{r.done=true;fb.textContent='Ответ верен.';main.querySelector('#finish').hidden=false;main.querySelector('#result-kind').textContent=status(t);}
        r[stage+'Text']=input.value;save();
      };
    }
  }
  function render(){
    const [page,id]=location.hash.slice(1).split('/');
    if(page==='diagnostic')diagnosis();
    else if(page==='route'&&topics.has(id))routePage(topics.get(id));
    else if(page==='task'&&tasks.has(id)){const {route,t}=tasks.get(id);exercise(route,t);}
    else{map();if(Array.isArray(state.recommended)){const list=state.recommended.filter(k=>topics.has(k));if(list.length)main.querySelector('.actions').insertAdjacentHTML('afterend','<p>После диагностики: '+list.map(id=>link('route/'+id,topics.get(id).title)).join(' · ')+'</p>');}}
    if(volatile)main.insertAdjacentHTML('beforeend','<p class="note">Сохранение в этом браузере недоступно. Решение работает до закрытия страницы.</p>');
    main.focus({preventScroll:true});window.scrollTo(0,0);
  }
  window.addEventListener('hashchange',render);render();
})();
