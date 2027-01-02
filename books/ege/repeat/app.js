// The only free text interpolated in HTML is escaped. All math and SVG are authored locally.
(() => {
  'use strict';
  const S=MERepeatSchedule, B=MERepeat, R=MERepeatSession;
  const $=id=>document.getElementById(id);
  const app=$('app');
  const query=new URLSearchParams(location.search);
  const sheets=globalThis.MERepeatSheets;
  const sheet=sheets?sheets.read(query):(query.has('sheet')?false:null);
  const personal=l=>'?level='+l;
  if (sheet===false) {
    app.innerHTML=`<section class="card"><h1>Не удалось открыть лист</h1>
      <p>Проверь уровень и номер. В базе 21 лист, в профиле 19. Выбрать лист можно в разделе «Лист по номеру».</p>
      <div class="line"><a href="?level=base">ЕГЭ база</a><a href="?level=profile">ЕГЭ профиль</a></div></section>`;
    $('catalog').hidden=true;
    $('swap').hidden=true;
    return;
  }
  const local=location.protocol==='file:';
  const site=local?'https://mathexam.space':'';
  const level=(query.get('level') || location.hash.slice(1))==='profile'?'profile':'base';
  const pro=level==='profile', name=pro?'ЕГЭ профиль':'ЕГЭ база';
  const cap=S.max(level);
  const link=pro?'/ege-profil/#course-catalog':'/ege-baza/#map';
  $('catalog').href=site+link;
  const course=name+(sheet?' · Лист '+sheet.id:'');
  $('course').textContent=course;
  document.body.dataset.level=level;
  document.title=course+' · С чего начать решение? · MathExam';
  if (local) document.querySelector('.brand').href=site+'/';
  $('swap').href=(local && !query.has('level')?'#':'?level=')+(pro?'base':'profile');
  $('swap').textContent=pro?'Перейти в базу':'Перейти в профиль';
  if (local) addEventListener('hashchange',()=>location.reload());
  for (let n=1;n<=cap;n++) if (!B.get(level,n,2)) {
    app.innerHTML='<h1>Не все задачи загрузились</h1><p>Обнови страницу. Сохранённые попытки останутся на месте.</p>';
    return;
  }
  const extras=pro && globalThis.MEProfileTransfer;
  const choice=extras && extras.locate(query);
  if (extras && choice!==null) {
    $('storage').textContent='Тренировка одного приёма. Ответы не сохраняются и не влияют на даты повторения.';
    extras.standalone(app,choice);
    return;
  }
  const transfer=i=>extras?extras.more(i):'';
  $('storage').textContent=sheet?'Лист сохраняется в этой вкладке. Личные результаты и даты повторения остаются прежними.':'Черновик и даты повторения хранятся только в этом браузере.';
  function report(reason) {
    const w=$('warning');
    w.hidden=false;
    w.textContent={
      private:'Сохранение в браузере недоступно.',
      broken:'Не получилось прочитать прежние результаты. Они сохранены без изменений.',
      changed:'В другой вкладке результаты изменились. Обнови страницу, чтобы увидеть их.'
    }[reason]+' Можно решать дальше, но новые записи исчезнут при закрытии или обновлении страницы.';
    $('storage').textContent='Сейчас тренировка идёт без сохранения.';
  }
  let store,signals=[];
  try {store=sheet?window.sessionStorage:window.localStorage;} catch {}
  const {state:s,save}=R.open(level,store,report,sheet);
  if (sheet && !s.active && !s.last) R.begin(s,S.day(),[],'all',sheet);
  function refreshSignals() {
    if (!sheet && store && typeof MERepeatHistory==='function') {
      try { signals=MERepeatHistory(level,store); } catch {}
    }
  }
  refreshSignals();
  const escape=x=>String(x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;').replace(/'/g,'&#39;');
  const get=i=>B.get(level,i.n,i.index);
  const topic=i=>'№'+i.n+' · '+get(i).topic;
  const action=(id,label,cls='muted',extra='')=>
    `<button type="button" data-do="${id}" class="${cls}" ${extra}>${label}</button>`;
  const lesson=n=>`<a class="lesson" href="${site+MERepeatRoutes[level][n-1]}" target="_blank" rel="noopener" title="Урок откроется в новой вкладке">Урок №${n} →</a>`;
  const figure=svg=>svg?'<div class="figure">'+svg+'</div>':'';
  const repeatAt=(due,known=false)=>{
    if (due===null) return 'Все три условия знакомы';
    const left=due-S.day();
    const when=left<1?'сегодня':left===1?'завтра, '+S.date(due):S.date(due);
    return (known?'Повторить знакомую задачу':'Новая задача')+' · '+when;
  };
  function label(i) {
    const mode={solo:'С первой попытки',retry:'После исправления',guided:'С разбором',
      gap:'Есть пробел в решении',later:sheet?'Пропущено':'Отложено',review:'Повтор знакомого условия'}[i.result];
    return (i.known?'Знакомая · ':'')+mode;
  }
  const art=`<svg class="art" viewBox="0 0 320 230" focusable="false" aria-hidden="true">
    <defs><pattern id="grid" width="21" height="21" patternUnits="userSpaceOnUse"><path d="M0 21V0H21" fill="none" stroke="currentColor" opacity=".23"/></pattern></defs>
    <rect width="320" height="230" fill="url(#grid)"/>
    <path d="M18 191H306m-10 -6 10 6 -10 6M45 216V14l-6 10m6-10 6 10" stroke="currentColor" fill="none" stroke-width="2"/>
    <path d="M34 56Q164 272 294 28" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>
    <path d="M62 97V191M165 157V191M279 55V191" stroke="currentColor" opacity=".6" stroke-width="2" stroke-dasharray="5 6"/>
    <g stroke="currentColor" stroke-width="4" fill="#ffce77"><circle cx="62" cy="97" r="11"/><circle cx="165" cy="157" r="11"/><circle cx="279" cy="55" r="11"/></g>
    <g font-size="20" text-anchor="middle" fill="currentColor" font-weight="750"><text x="85" y="80">1</text><text x="165" y="128">2</text><text x="254" y="42">3</text></g>
  </svg>`;
  let view=s.active?'work':sheet?'summary':'home', part=s.active?.part||'all';
  function chooser() {
    if (!sheets) return '';
    return `<details class="info fixed"><summary>${sheet?'Другой лист и ссылка для ученика':'Лист по номеру'}</summary>
      <p>Выберите лист из печатного комплекта. По одной ссылке у всех откроются одинаковые задачи. Ответы и черновики остаются у каждого свои.</p>
      <div class="line">
        <label for="pick">${name}</label>
        <select id="pick">${Array.from({length:cap},(_,k)=>{
          const id=sheets.label(k+1);
          return `<option value="${id}" ${sheet?.id===id?'selected':''}>Лист ${id}</option>`;
        }).join('')}</select>
        <a id="openSheet" class="lesson" href="${sheets.path(level,sheet?.id||'01')}">Открыть лист →</a>
      </div>
      <div class="line"><input id="share" aria-label="Ссылка на выбранный лист" readonly>
        ${action('copy','Копировать ссылку')}</div>
      <div id="copied" role="status"></div>
    </details>`;
  }
  function updateLink() {
    if (!$('pick')) return;
    const id=$('pick').value;
    if (!/^\d{2}$/.test(id) || +id<1 || +id>cap) return;
    const path=sheets.path(level,id);
    $('openSheet').href=path;
    $('share').value='https://mathexam.space/books/ege/repeat/'+path;
    $('copied').textContent='';
  }
  async function copyLink() {
    const input=$('share'),box=$('copied'),target=input.value;
    try {
      await navigator.clipboard.writeText(target);
      if (target===input.value) box.textContent='Ссылка на лист '+$('pick').value+' скопирована.';
    } catch {
      if (input.isConnected && input.value===target) {
        input.focus(); input.select();
        box.textContent='Ссылка выделена. Скопируйте её через меню браузера.';
      }
    }
  }
  function history() {
    const now=S.day(), id=S.summary(s,now);
    const records=Object.entries(s.by).map(([n,r])=>({index:r.index,result:r.result,seen:r.seen,due:r.due,trouble:r.trouble,n:+n}))
      .sort((a,b)=>(a.due??Infinity)-(b.due??Infinity)||a.n-b.n);
    if (!records.length) return '';
    return `<details class="history card"><summary>Моё повторение <span>${id.due?'Сегодня · '+id.due:id.next?'Ближайшее · '+S.date(id.next):'Все условия знакомы'}</span></summary>
      <p>Самостоятельно с первой попытки — ${id.solo} из ${id.seen} открытых вариантов. Знакомые задачи повторно не засчитываются.${pro?' Письменные решения ты сверяешь сам.':''}</p>
      ${records.map(i=>`<div class="record"><div><strong>${topic(i)}</strong><div>${label(i)}</div></div>
        <div class="date">${repeatAt(i.due,i.seen===3)}</div>${lesson(i.n)}${repair(i,true)}${transfer(i)}</div>`).join('')}
    </details>`;
  }
  function about() {
    const helped=new Set(signals.filter(x=>x.help).map(x=>x.n));
    return `<details class="info"><summary>Как выбираются задачи?</summary>
      <p>Сначала идут темы, которые пора повторить. Затем — задания из тех разделов, где раньше понадобилась помощь. Используются только результаты этого браузера.${helped.size?' Такие номера найдены в других занятиях курса ('+helped.size+').':''}</p>
      <p>После разбора, ошибки или пропуска вернись завтра. Если решишь с первой попытки, новый вариант появится через три дня. После двух таких решений подряд — через неделю.</p>
      <p>В каждом номере три условия. Когда все они знакомы, можно повторить последнее для себя. Если пора повторить только одну или две задачи, занятие может быть короче.</p>
      <p>Это авторские задачи на отдельные навыки. Здесь нет экзаменационных баллов.</p></details>`;
  }
  function early(a) {
    if (!a) return '';
    const targets=a.items.slice(a.done.length,a.printed?a.items.length:a.pos+1);
    const text=!targets.length?'Готовые решения сохранятся.':
      a.printed?'Задачи, открытые при печати и оставшиеся без ответа, будут отложены.':
      'Текущая задача будет отложена. Следующие условия останутся новыми.';
    return `<details class="info"><summary>Завершить занятие сейчас</summary><p>${text}
      ${targets.length?'Черновик этого задания будет удалён. Знакомые задачи, открытые раньше срока, сохранят дату повторения.':''}</p>
      ${action('end','Завершить и посмотреть итог')}</details>`;
  }
  function home() {
    const a=s.active;
    const choices=pro && !a?`<fieldset class="scope"><legend>Какие задания взять?</legend>
      ${[['all','Обе части'],['one','№1–12'],['two','№13–19']].map(([id,text])=>
        `<label><input type="radio" name="part" value="${id}" ${part===id?'checked':''}><span>${text}</span></label>`).join('')}</fieldset>`:'';
    return `<section class="hero card">
        <div><div class="kicker">${name} · самостоятельная работа</div>
        <h1>С чего начать?</h1>
        <p>Три задачи из разных тем. Выбери первый шаг сам. Если застрянешь, открой разбор по шагам.</p>${choices}
        ${a?'<p class="flag">Остановились на задаче '+(a.pos+1)+' из '+a.items.length+'</p>':'<p id="forecast" class="flag"></p>'}
        ${action('start',a?'Продолжить →':'Начать →','primary large')}
        </div>${art}
      </section>
      ${early(a)}
      ${extras?extras.shortcuts():''}
      ${history()}
      ${!a && s.last?action('summary','Последнее занятие','plain'):''}
      ${chooser()}${about()}`;
  }
  function forecast() {
    const field=$('forecast');
    if (!field) return;
    const items=S.select(s,S.day(),signals,part,()=>0);
    const due=items.filter(i=>i.scheduled).length;
    field.textContent=due?'Пора повторить · '+due+' из '+items.length:
      items.every(i=>i.known)?'Сейчас доступны знакомые условия. Даты повторения сохранятся.':
      pro && part==='two'?'Подготовь тетрадь для письменных решений.':'';
    field.hidden=!field.textContent;
  }
  function notes(d,proof) {
    return `<label for="plan" class="heading">${proof?'Запиши решение':'С чего начнёшь?'}</label>
      <textarea rows="${proof?4:2}" id="plan" maxlength="1800" placeholder="${proof?'Запиши ход решения или реши в тетради':'Коротко запиши свой первый шаг'}">${escape(d.plan)}</textarea>
      <label class="check"><input type="checkbox" id="paper" ${d.paper?'checked':''}>${proof?'Решение записано в тетради':'Первый шаг записан в тетради'}</label>`;
  }
  function input(step,d) {
    const type=step.kind||'number';
    const info={
      set:'Промежутки разделяй знаком ∪. Для отдельной точки используй фигурные скобки.',
      digits:'Введи цифры подряд.',
      list:'Вводи числа в любом порядке через точку с запятой. Дробь можно записать как 1/2.',
      number:'Можно ввести целое число, десятичную или обыкновенную дробь.'
    }[type];
    const keys=type==='set'?['(','[',']',')',';','∪','−','∞','{','}','/']:type==='list'?['−','/',';']:type==='digits'?[]:['−','/'];
    const pad=keys.length?'<div class="pad">'+keys.map(key=>action('symbol',key,'symbol','data-char="'+key+'"')).join('')+'</div>':'';
    return `<label for="answer" class="heading">${d.assisted?'Ответ на этот шаг':'Ответ'}</label>
      <div class="line entry"><input id="answer" inputmode="${type==='digits'?'numeric':type==='number'?'decimal':'text'}" maxlength="600" autocomplete="off" spellcheck="false" aria-describedby="format" value="${escape(d.input)}">
      <button type="submit" class="primary" id="check">Проверить</button></div>
      ${pad}<div id="format" class="note">${info}</div><div id="preview" hidden></div>
      <div id="feedback" class="note" role="status" hidden></div>`;
  }
  // Replay one sticking point. No score or date changes on this familiar condition.
  function repair(i,context=false) {
    const t=get(i), issue=i.trouble;
    if (!issue) return '';
    const intro=context?`<p>${t.q}</p>${figure(t.svg)}`:'';
    if (issue.at===-1) {
      const rows=t.rubric.filter((_,k)=>issue.missing[k]);
      return `<details class="repair"><summary>Что дописать в тетради</summary>${intro}
        <p>Прочитай пункты и дополни обоснование там, где оно пропущено.</p>
        <ul>${(rows.length?rows:t.rubric).map(x=>'<li>'+x+'</li>').join('')}</ul>
        <details><summary>Сверить с образцом</summary>${explanation(t)}</details></details>`;
    }
    const step=t.steps[issue.at]||t.end;
    const message=Object.values(step.errors||{})[issue.diagnostic]||step.hint;
    return `<details class="repair"><summary>Повторить трудный шаг</summary>${intro}
      ${issue.at>0?`<details class="previous"><summary>Предыдущие шаги</summary>${t.steps.slice(0,issue.at).map(x=>'<p>'+x.why+'</p>').join('')}</details>`:''}
      <p>${step.q}</p>
      ${extras?extras.repair(step,i,issue.at):`<form class="retry" data-n="${i.n}" data-index="${i.index}" data-at="${issue.at}">
        <label>Проверь себя ещё раз<input maxlength="600" type="text" autocomplete="off" required></label>
        <button class="muted" type="submit">Проверить шаг</button>
        <p role="status" hidden></p>
      </form>`}
      <details><summary>Напомнить, где была трудность</summary><p>${message}</p></details>
      ${sheet?'':'<p class="note">Эта проверка не меняет дату повторения и результат.</p>'}</details>`;
  }
  function skip(d) {
    const {item}=R.current(s);
    const text=sheet?'Пропустить задачу и открыть её разбор?':item.known && !item.scheduled?'Пропустить знакомую задачу? Дата повторения сохранится.':
      item.known?'Повторить эту задачу завтра?':'Отложить задачу до завтра? Этот вариант станет знакомым.';
    return d.confirmSkip?`<div class="alert">${text}
        <div class="line">${action('stay','Ещё подумаю')}${action('skip',sheet?'Пропустить':'Отложить','plain')}</div></div>`:
      action('later',sheet?'Пропустить задачу':'Пока отложить','plain');
  }
  function answerBox(task,d,step) {
    if (!d.assisted) {
      return `<form novalidate>${notes(d,task.proof)}${input(step,d)}</form>
        <div class="line separate">${action('guide','Разобрать по шагам')}${skip(d)}</div>`;
    }
    const prev=task.steps.slice(0,d.at);
    const last=d.at===task.steps.length;
    return `<div class="line"><div class="kicker">Разбор · шаг ${d.at+1} из ${task.steps.length+1}</div>${action('showTask','Условие ↑','plain mobile')}</div>
      ${prev.length?`<details class="previous"><summary>Что уже нашли</summary>${prev.map(x=>'<p>'+x.why+'</p>').join('')}</details>`:''}
      <h2>${step.q}</h2>
      ${d.explained ? `<div class="success">${step.why}</div>${action('step',last?'К итогу':'Следующий шаг →','primary')}` :
      `<form novalidate>${input(step,d)}</form>
        ${d.hint?`<div class="tip">${step.hint}</div>`:''}
        <div class="line separate">${d.hint?action('answer','Показать этот шаг'):action('hint','Подсказка')}${skip(d)}</div>`}`;
  }
  function explanation(t) {
    return `<div class="math">
      ${figure(t.solutionSvg)}
      <ol>${(t.proof||[...t.steps,t.end].map(x=>x.why)).map(line=>`<li>${line}</li>`).join('')}</ol>
      <p><strong>Ответ</strong> · ${B.format(t.end.a)}</p>
    </div>`;
  }
  function compare(t,d) {
    return `<div class="kicker">Сверка письменного решения</div>
      <h2>${d.explained?'Сверь ход решения':'Ответ верный. Всё ли обосновано?'}</h2>
      <p class="note">Здесь проверяется только краткий ответ. Сверь свою запись с образцом. Другой верный способ тоже подходит.</p>
      ${d.plan.trim()?'<details open><summary>Моя запись</summary><div class="personal">'+escape(d.plan)+'</div></details>':''}
      ${explanation(t)}
      <fieldset class="rubric"><legend>Проверь свою запись</legend>
        ${t.rubric.map((x,i)=>`<label class="check"><input type="checkbox" data-tick="${i}" ${d.ticks[i]?'checked':''}><span>${x}</span></label>`).join('')}
      </fieldset>
      <div id="feedback" role="status" hidden></div>
      <div class="line">${action('verified','Всё обосновано','primary')}${action('gap','Нашёл пробел')}</div>`;
  }
  function result(i,task,more) {
    const r=s.by[i.n];
    const progress=sheet && i.result==='later'?'Решение можно посмотреть здесь и в итогах листа.':
      sheet && i.result==='gap'?'Дополни запись в тетради. Ниже указано, чего не хватило.':
      sheet && i.result==='guided'?'Разбор завершён. Попробуй восстановить решение в тетради.':
      i.known && i.reason!=='due'?'Это знакомое условие. Результат первой попытки сохранён.':
      i.known?'Повтор знакомого условия не прибавляет самостоятельных решений.':
      i.result==='gap'?'Дополни запись в тетради. На повторе проверь именно пропущенное обоснование.':
      i.result==='later'?'Дальше можно разобрать решение и вернуться к теме завтра.':
      i.result==='guided'?'Разбор завершён. На повторе попробуй решить без подсказки.':
      task.proof?'Ответ совпал. Обоснование ты сверил самостоятельно.':'Ответ совпал.';
    return `<div class="kicker">${topic(i)}</div>
      <h2>${label(i)}</h2><p>${progress}</p>${repair(i)}
      <div class="success"><strong>Идея решения</strong><div>${task.idea}</div></div>
      ${transfer(i)}
      <details class="explain"><summary>Посмотреть решение</summary>${explanation(task)}</details>
      ${sheet?'':`<p class="date">${repeatAt(r.due,r.seen===3)}</p>`}
      <div class="line">${action('next',more?'Дальше →':'Итоги занятия →','primary')}${lesson(i.n)}</div>`;
  }
  function work() {
    const a=s.active,{item,task,d,step}=R.current(s);
    const done=a.done[a.pos];
    const current=done?result(done,task,a.pos+1<a.items.length):d.compare?compare(task,d):answerBox(task,d,step);
    return `<nav class="line drill" aria-label="Занятие">
      ${sheet?`<a href="${personal(level)}" class="plain">К тренировке</a>`:action('home','← К началу','plain')}
      <div class="count">Задача ${a.pos+1} из ${a.items.length}
      <span class="dots" aria-hidden="true">${a.items.map((_,k)=>'<b class="'+(k<a.pos?'past':k===a.pos?'on':'')+'"></b>').join('')}</span></div>
      ${action('print','Печать','plain','aria-label="Печать условий занятия"')}</nav>
      <div class="grid">
        <section class="card given" id="given" tabindex="-1">
          ${item.known?'<div class="kicker">Знакомая задача</div>':''}
          <h1 class="question">${task.q}</h1>${figure(task.svg)}
          ${!done && !d.compare && task.proof?'<p class="note">Понадобится полное решение. После проверки ответа сверь обоснование с образцом.</p>':''}
          ${d.assisted && !done?action('showStep',d.compare?'К сверке ↓':'К шагу ↓','plain mobile'):''}
        </section>
        <section class="card panel" tabindex="-1" id="panel">${current}</section>
      </div>${sheet?chooser():''}`;
  }
  function summary() {
    const rows=s.last;
    const clean=rows.filter(i=>i.result==='solo' && !i.known).length;
    const first=rows.filter(i=>!i.known).length;
    return `<section class="card recap"><div class="kicker">${course} · занятие завершено</div>
      <h1>${first?'С первой попытки · '+clean+' из '+first:'Повторение завершено'}</h1>
      <p>${sheet?'Итог относится только к этой попытке на листе. Личные результаты не меняются.':first?'Считаются только новые условия без подсказок и исправлений.':'Знакомые задачи не меняют число самостоятельных решений.'}${rows.some(i=>get(i).proof)?' Обоснования ты проверяешь сам.':''}</p>
      ${rows.map((i,k)=>`<details class="result"><summary><span class="record"><span><strong>${sheet?`Задача ${k+1} · `:''}${topic(i)}</strong><br>${label(i)}</span>
        ${sheet?'':`<span class="date">${repeatAt(i.due,s.by[i.n].seen===3)}</span>`}</span></summary>
        <p>${get(i).q}</p>${figure(get(i).svg)}${repair(i)}${transfer(i)}<p>${get(i).idea}</p>${explanation(get(i))}${lesson(i.n)}</details>`).join('')}
      <div class="line separate">${sheet?`<a class="lesson" href="${personal(level)}">К личной тренировке</a>${action('again','Решить лист заново')}`:action('home','К выбору задач','primary')}${action('print','Печать условий')}${action('key','Печать решений')}</div></section>
      ${sheet?chooser():history()}`;
  }
  let paintedDay;
  function preview() {
    const box=$('preview');
    if (!box) return;
    const v=$('answer').value.trim();
    if (extras) {
      box.innerHTML=extras.preview(v);
      box.hidden=!box.innerHTML;
      return;
    }
    box.hidden=!v.includes('/') || v.length>140 || !/^[\d\s.,;(){}[\]∞∪uU−+\-/]+$/.test(v);
    box.innerHTML=box.hidden?'':B.format(escape(v).replace(/u/g,'U').replace(/\s*\/\s*/g,'/'));
  }
  function paint(focus='app') {
    paintedDay=S.day();
    app.innerHTML=view==='home'?home():view==='work'?work():summary();
    if (extras) extras.bind(app);
    forecast(); preview(); updateLink();
    const el=$(focus)||app;
    el.focus({preventScroll:true});
    if (focus==='panel' && innerWidth<=850) el.scrollIntoView({block:'start'});
    else window.scrollTo(0,0);
  }
  function feedback(msg,field,focus=false) {
    const box=$('feedback');
    box.hidden=false;
    box.innerHTML=msg;
    if (field) {
      field.setAttribute('aria-invalid','true');
      if (focus) field.focus({preventScroll:true});
    }
    box.scrollIntoView({block:'nearest'});
  }
  function completed(result) {
    R.finish(s,result,S.day());
    save(); paint('panel');
  }
  function traceReview(event){
    if(sheet||!s.active||!window.MathExamBridge?.enabled())return;
    const {item,task,d}=R.current(s);
    const id=['book','repeat',level,item.n,item.index,s.active.pos,s.by[item.n]?.seen||0].join(':');
    return window.MathExamBridge.mark(id,event,{proof:!!task.proof||(pro?item.n>=13:[19,21].includes(item.n)),assisted:!!d.assisted,corrected:d.wrong>0});
  }
  function matched(t,d) {
    traceReview('correct');
    if (t.proof) {
      d.compare=true;
      d.ticks=t.rubric.map(()=>false);
      save(); paint('panel');
    } else completed(d.assisted?'guided':d.wrong?'retry':'solo');
  }
  app.addEventListener('submit',e=>{
    e.preventDefault();
    if (e.target.classList.contains('retry')) {
      const f=e.target,{n,index,at}=f.dataset;
      const t=B.get(level,+n,+index);
      const step=t.steps[+at]||t.end,checked=B.check(f.querySelector('input').value,step);
      const box=f.querySelector('[role=status]');
      box.hidden=false; box.className=checked.ok?'success':'tip';
      box.innerHTML=checked.ok?'Верно. '+step.why:checked.message;
      return;
    }
    const {task,d,step}=R.current(s);
    d.input=$('answer').value;
    if (!d.assisted && !d.paper && !d.plan.trim()) {
      feedback(task.proof?'Сначала запиши решение или отметь, что оно в тетради.':'Наметь первый шаг или отметь, что он записан в тетради.',$('plan'),true);
      return;
    }
    if (!d.input.trim()) return feedback('Сначала введи ответ.',$('answer'),true);
    const checked=B.check(d.input,step);
    if (!checked.ok) {
      if (extras && !checked.specific && extras.listComma(step,d.input)) {
        return feedback(extras.advice(step,d.input,checked),$('answer'));
      }
      if (!checked.invalid) {
        d.wrong++;traceReview('neutral');
        if (!d.trouble || d.trouble.diagnostic<0 && checked.specific) {
          d.trouble={at:d.assisted?d.at:task.steps.length,diagnostic:checked.diagnostic??-1};
        }
      }
      save();
      if(!sheet&&!d.assisted&&!checked.invalid&&window.MathExamBridge?.enabled()){
        feedback('Пока неверно. Проверь запись ещё раз.',$('answer'));
        return;
      }
      const tip=d.assisted && !checked.invalid && !checked.specific && !d.hint;
      const message=extras && (checked.invalid || (d.assisted && !checked.specific))
        ? extras.advice(step,d.input,checked)
        : (tip?'Проверь этот шаг. '+step.hint:checked.message);
      feedback(d.hint && message===step.hint?'Сверь данные в подсказке ниже. Затем исправь только этот шаг.':message,$('answer'));
      return;
    }
    if (!d.assisted || d.at===task.steps.length) matched(task,d);
    else {
      d.explained=true; d.confirmSkip=false;
      save(); paint('panel');
    }
  });
  app.addEventListener('change',e=>{if(e.target.id==='pick') updateLink();});
  app.addEventListener('input',e=>{
    const el=e.target;
    if (el.name==='part') { part=el.value; forecast(); return; }
    if (view!=='work') return;
    const d=s.active.draft;
    if (el.id==='paper') d.paper=el.checked;
    else if (el.id==='plan') d.plan=el.value;
    else if (el.id==='answer') {d.input=el.value; preview();}
    else if (el.hasAttribute('data-tick')) d.ticks[Number(el.dataset.tick)]=el.checked;
    else return;
    el.removeAttribute('aria-invalid');
    if ($('feedback')) $('feedback').hidden=true;
    save();
  });
  function print(key) {
    const items=view==='work'?s.active.items:s.last;
    $('sheet').className=key?(sheet?'answers fixed-key':'answers'):'worksheet';
    $('sheet').innerHTML=`<h1>MathExam · ${course} · ${key?'Решения':'Самостоятельная работа'}</h1>
      <p>${key?'Сверь каждый шаг со своей записью.':'Запиши первый шаг, решение и ответ. Обоснуй все выводы.'}</p>`+
      items.map((i,k)=>{
        const t=get(i);
        return `<div class="print-task${t.svg?' illustrated':''}">
          <div><h2>${key?topic(i):'Задача '+(k+1)}</h2><p>${t.q}</p>${key?'':'<div class="lines">Ответ</div>'}</div>
          ${figure(t.svg)}${key?explanation(t):''}</div>`;
      }).join('');
    if (view==='work') { s.active.printed=true; save(); }
    window.print();
  }
  addEventListener('afterprint',()=>$('sheet').replaceChildren());
  app.addEventListener('click',e=>{
    const el=e.target.closest('button[data-do]');
    if (!el) return;
    const cmd=el.dataset.do;
    if (cmd==='copy') return copyLink();
    if (sheet && cmd==='again' && view==='summary') {
      R.begin(s,S.day(),[],'all',sheet);
      view='work'; save(); paint(); return;
    }
    if (cmd==='start') {
      if (!s.active) refreshSignals();
      R.begin(s,S.day(),signals,part);
      view='work'; save(); paint(); return;
    }
    if (cmd==='end') {
      R.endEarly(s,S.day()); view='summary'; save(); paint(); return;
    }
    if (cmd==='home' || cmd==='summary') { view=cmd; paint(); return; }
    if (cmd==='print' || cmd==='key') {print(cmd==='key'); return;}
    if (view!=='work') return;
    const {task,d}=R.current(s);
    switch (cmd) {
      case 'showTask':
      case 'showStep': {
        const target=$(cmd==='showTask'?'given':'panel');
        target.focus({preventScroll:true}); target.scrollIntoView({block:'start'}); return;
      }
      case 'symbol': {
        const input=$('answer');
        if (input.value.length>=600) return;
        input.setRangeText(el.dataset.char,input.selectionStart,input.selectionEnd,'end');
        input.focus({preventScroll:true});
        input.dispatchEvent(new Event('input',{bubbles:true})); return;
      }
      case 'guide': traceReview('hint');d.assisted=true; d.confirmSkip=false; d.input=''; break;
      case 'hint': traceReview('hint');d.trouble||={at:d.at,diagnostic:-1}; d.hint=true; d.confirmSkip=false; break;
      case 'answer': traceReview('step');d.explained=true; d.confirmSkip=false; break;
      case 'step':
        if (d.at===task.steps.length) return matched(task,d);
        d.at++; d.hint=false; d.explained=false; d.input=''; break;
      case 'later': d.confirmSkip=true; break;
      case 'stay': d.confirmSkip=false; break;
      case 'skip': return completed('later');
      case 'verified':
        if (task.rubric.some((_,i)=>!d.ticks[i])) {
          return feedback('Отметь проверенные пункты. Если в записи чего-то не хватает, выбери «Нашёл пробел».');
        }
        return completed(d.assisted?'guided':d.wrong?'retry':'solo');
      case 'gap': return completed('gap');
      case 'next':
        R.advance(s); view=s.active?'work':'summary'; save(); paint(); return;
      default:return;
    }
    save(); paint('panel');
  });
  // Update dates after midnight or on return from another browser tab, without losing typed work.
  document.addEventListener('visibilitychange',()=>{
    if (document.hidden) return;
    if (view==='home') refreshSignals();
    if (paintedDay!==S.day() && (view!=='work' || s.active.done[s.active.pos])) paint();
  });
  paint();
})();

// MathExam · return and help, registry v1
;(() => {
  if(typeof document==='undefined' || typeof window==='undefined' || window.self!==window.top ||
      window.MATHEXAM_BRIDGE_OFF || window.MathExamBridge || !/^https?:$/.test(window.location.protocol)) return;
  const paths=["/books/ege/repeat/"];
  if(!paths.includes(window.location.pathname.replace(/index[.]html$/, '')) ||
     document.querySelector('script[data-mathexam-bridge="v1"]')) return;
  const script=document.createElement('script');
  script.dataset.mathexamBridge='v1';
  script.src='/assets/mathexam-bridge.js';
  document.head.append(script);
})();
