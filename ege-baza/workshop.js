/* Additional practice is deliberately separate from the 113 course credits. */
(function (root) {
  'use strict';
  const params = new URLSearchParams(location.search);
  const classroom = params.get('mode') === 'class' || params.get('clean') === '1';
  const challenge = !classroom && params.get('challenge') === '1';
  const isolated = classroom || challenge;
  const key = 'mathexam_ege_baza_progress_v1';
  const lessons = {
    round: 'budget', 'practice-electric': 'signs', 'practice-probability-opposite': 'tickets',
    graphs: 'tangent', 'practice-grid-parallelogram': 'height', 'practice-pour': 'water',
    triangle: 'midpoint', 'practice-cone-area': 'cone', 'practice-decimal-division': 'decimal',
    'practice-percent-chain': 'percent', 'practice-log-value': 'log', 'practice-radical-equation': 'root',
    numberline: 'axis', 'practice-average-speed': 'speed', 'practice-mushroom-count': 'cuts'
  };
  const modes = {basic:'Экспресс-разведка основы', advanced:'Разведка на 5', diagnostic:'Диагностика',
    sheet:'Справочный лист', ratios:'Прямая или обратная зависимость?', graphs:'Высота или наклон?',
    match:'Сопоставь четыре пары', lessons:'Опыты по заданиям'};
  const lessonById = id => root.BaseQuickLessons.find(row => row.id === id);
  const title = id => lessonById(id)?.title || modes[id];
  const valid = id => Object.values(lessons).includes(id) || Object.hasOwn(modes,id);
  const esc = value => String(value).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const urlFor = (id, number, flag) => {
    const url = new URL('/ege-baza/',location.origin);
    if (lessonById(id)) {
      url.pathname += 'path/index.html';
      url.hash = 'lesson=' + Object.keys(lessons).find(key=>lessons[key]===id);
      if (!flag) url.searchParams.set('experience','1');
    } else {
      url.searchParams.set(['basic','advanced'].includes(id)?'diagnostic':'workshop',id);
      if (number) url.searchParams.set('number',number);
    }
    if (flag === 'class') url.searchParams.set('mode','class');
    if (flag === 'challenge') url.searchParams.set('challenge','1');
    return url.href;
  };
  const entry = (id,text,number) => `<a data-workshop="${id}" data-position="${number||''}" href="${esc(urlFor(id,number))}">${esc(text || title(id))}</a>`;
  function links(number, family) {
    const id = family ? lessons[family] : root.BaseQuickLessons.find(l=>l.number===number)?.id;
    const items = [];
    if (id) items.push(entry(id, family ? 'Опыт за минуту' : 'Опыт · '+title(id)));
    if ([2,7,18].includes(number)) items.push(entry('match',null,number));
    if (number===7) items.push(entry('graphs'));
    if ([15,20].includes(number)) items.push(entry('ratios',null,number));
    if (family && [4,7,9,11,12,13,16,17,18].includes(number)) items.push(entry('sheet','Лист КИМ',number));
    return items.length ? `<div class="bw-links">${items.join('')}</div>` : '';
  }

  // A corrupt or newer record must survive unchanged. Read again on every
  // submission to include records added by other tabs.
  function read() {
    if (isolated) return {};
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return {};
      const value = JSON.parse(raw);
      return value && typeof value==='object' && !Array.isArray(value) &&
        Object.values(value).every(row => row && Number.isInteger(row.number) && row.number>=1 && row.number<=21 &&
          ['viewed','solved_independent','solved_with_hint','needs_review'].includes(row.status)) ? value : null;
    } catch { return null; }
  }
  let current, dlg, timer, onKey, currentQuestion, markSheet;
  function record(data) {
    if (isolated) return;
    const {source,skill,number,correct,assisted,answer} = data;
    if (!['diagnostic','contrast','lesson'].includes(source) || !Number.isInteger(number) ||
        number<1 || number>21 || typeof skill!=='string' || !skill || skill.length>128) return;
    const id=source+'.'+skill;
    const rows=read();
    try {
      if (!rows) throw Error();
      const row=rows[id] || {number,source,status:'viewed',attemptsCount:0};
      const attempt=typeof correct==='boolean';
      const status=!attempt?row.status:correct?(assisted?'solved_with_hint':'solved_independent'):'needs_review';
      if (row.status!=='solved_independent' && !(row.status==='solved_with_hint' && status==='needs_review')) row.status=status;
      if (attempt) {
        row.attemptsCount++;
        row.detectedTrapId=data.detectedTrapId || data.code || null;
        if (data.mode) row.mode=data.mode;
        row.lastAttemptValue=answer==null?null:String(answer).slice(0,48);
        if (row.attemptsCount===1) row.firstAttemptValue=row.lastAttemptValue;
        row.review=!correct || Boolean(assisted);
      }
      if (data.hookBet!=null) Object.assign(row,{hookBet:data.hookBet,hookCaught:data.hookCaught});
      if (data.usedRefSheet) row.usedRefSheet=true;
      if (assisted) {
        row.usedHint=true;
        if (source==='lesson' && Number.isInteger(data.variant)) {
          const prior=Array.isArray(row.helpedVariants)?row.helpedVariants:[];
          row.helpedVariants=[...new Set([...prior,data.variant])];
        }
      }
      row.updatedAt=new Date().toISOString();
      row.activity=current?.id;
      rows[id]=row;
      localStorage.setItem(key, JSON.stringify(rows));
    } catch {
      const warning=dlg?.querySelector('[data-save-warning]');
      if (warning) warning.hidden=false;
    }
  }
  root.addEventListener('base-practice', event=>record(event.detail || {}));

  function results() {
    const data=read();
    if (!data) return '<p class="notice">Не удалось прочитать результаты коротких занятий. Сохранённые данные не изменены.</p>';
    const rows=Object.values(data);
    if (!rows.length) return '';
    const items=Array.from({length:21},(_,i)=>i+1).map(number=>{
      const group=rows.filter(r=>r.number===number);
      if (!group.length) return '';
      const count=s=>group.filter(r=>r.status===s).length;
      const review=group.find(r=>r.review);
      return `<li><a href="/ege-baza/#task?pos=${number}">№${number}</a> · самостоятельно — ${count('solved_independent')}, с помощью — ${count('solved_with_hint')}${review && valid(review.activity)?' · '+entry(review.activity,'Повторить',number):''}</li>`;
    });
    return `<section class="bw-results"><h2>Короткие занятия</h2><p>Опыты, диагностика и сравнение задач. Здесь показан лучший результат по каждому навыку отдельно от основных уроков.</p><ul>${items.join('')}</ul></section>`;
  }
  function stop() {
    clearInterval(timer);
    if (onKey) document.removeEventListener('keydown',onKey);
    onKey=null;
    currentQuestion='';
    markSheet=null;
  }
  function copy(button, text) {
    const status=button.nextElementSibling;
    const fallback=()=>{status.textContent=text;};
    if (!navigator.clipboard) return fallback();
    navigator.clipboard.writeText(text).then(()=>{status.textContent='Скопировано';}, fallback);
  }
  const copyButton = (kind,label) => `<button type="button" data-copy="${kind}">${label}</button><span class="bw-copy" role="status"></span>`;
  function qrBlock(id,number) {
    const url=urlFor(id,number,'class');
    return `<details class="bw-qr"><summary>Выдать классу · QR</summary><div>${root.QR.svg(root.QR.encode(url),{label:'QR-код для класса'})}
      <a href="${esc(url)}">На проектор</a>${copyButton('class','Скопировать ссылку')}</div></details>`;
  }
  function openSheet() {
    if (document.querySelector('#bw-sheet')) return;
    if (['basic','advanced'].includes(current?.id)) {
      root.BaseDiagnostic.markSheet?.();
      currentQuestion=root.BaseDiagnostic.currentQuestion?.();
    }
    markSheet?.();
    const sheet=document.createElement('dialog');
    sheet.id='bw-sheet';
    sheet.className='bw-window';
    sheet.setAttribute('aria-label','Справочный лист');
    sheet.innerHTML=`<div class="bw-bar"><b>Справочный лист</b><button type="button" autofocus>К задаче</button></div>
      ${currentQuestion?`<p class="bw-pin">${esc(currentQuestion)}</p>`:''}<div class="bw-content"></div>`;
    document.body.append(sheet);
    sheet.querySelector('button').onclick=()=>sheet.close();
    sheet.onclose=()=>sheet.remove();
    sheet.showModal();
    root.BaseContrast.mount(sheet.querySelector('.bw-content'),'sheet',current?.number);
  }

  function play(host,lesson) {
    const {id,number,options,lab,variants}=lesson;
    let bet=null, index=0, draft='', helped=false, errors=0, solved=false, value=lab.value;
    const seen=read()?.['lesson.'+id]?.helpedVariants;
    const helpedVariants=new Set(Array.isArray(seen)?seen:[]);
    helped=helpedVariants.has(index);
    const save=extra=>record({skill:id,number,source:'lesson',variant:index,...extra});
    const names=['Вопрос','Опыт','Задача','Вызов'];
    const btn=(action,text,cls='')=>`<button type="button" class="${cls}" data-act="${action}">${esc(text)}</button>`;
    function step(n) {
      stop();
      const variant=variants[index];
      host.innerHTML=`<div class="bw-player">${challenge?'':`<nav aria-label="Этапы урока">${names.map((name,i)=>`<button type="button" data-page="${i}" ${n===i?'aria-current="step"':''}>${name}</button>`).join('')}</nav>`}
        <div class="bw-body" tabindex="-1"></div></div>`;
      const body=host.querySelector('.bw-body');
      const question=challenge?'Вопрос другу':'Задание №'+number;
      if (n===0) {
        currentQuestion=lesson.question;
        body.innerHTML=`<div class="bw-kicker">${question}<span data-timer>15 с</span></div>
          <progress max="15" value="15" aria-label="Время на первую догадку"></progress>
          <h2>${esc(lesson.question)}</h2>
          <div class="bw-bets">${options.map((opt,i)=>btn('bet'+i,opt)).join('')}</div>
          <p class="bw-note">Можно думать дольше. Первая догадка на результат не влияет.</p>`;
        let left=15;
        timer=setInterval(()=>{
          body.querySelector('progress').value=--left;
          body.querySelector('[data-timer]').textContent=left?left+' с':'Без спешки';
          if (!left) clearInterval(timer);
        },1000);
      } else if (n===1) {
        currentQuestion=lesson.question;
        body.innerHTML=`<div class="bw-kicker">${bet===null?'Проверь на модели':(bet===lesson.correct?'Верно':'Сравни с моделью')+' · твой выбор '+esc(options[bet])}</div>
          <p>${esc(lesson.explain)}</p><div class="bw-figure" aria-live="polite"></div>
          <label class="bw-range">${esc(lab.label)}<input type="range" min="${lab.min}" max="${lab.max}" step="${lab.step}" value="${value}"></label>
          <div class="bw-row">${btn('reset','Сначала')}${challenge?`<a href="${esc(urlFor(id))}">Открыть урок</a>`:btn('practice','Решить задачу →','bw-primary')}</div>`;
        const slider=body.querySelector('input');
        const draw=()=>{value=slider.valueAsNumber; body.querySelector('.bw-figure').innerHTML=root.BaseQuickLab(id,value,bet);};
        slider.oninput=draw;
        draw();
      } else if (n===2) {
        currentQuestion=variant.question;
        markSheet=()=>save({usedRefSheet:true});
        body.innerHTML=`<div class="bw-kicker">№${number} · условие ${index+1} из ${variants.length}</div>
          <h2>${esc(variant.question)}</h2>
          <div class="bw-row">${btn('change','Другое условие')}${btn('hint','Подсказка')}${btn('solution','Разбор')}</div>
          <p data-help hidden></p>
          <div class="bw-answer"><output aria-label="Ответ"></output>${btn('check',solved?'К итогу →':'Проверить','bw-primary')}</div>
          <div class="bw-keys">${['1','2','3','4','5','⌫','6','7','8','9','0',',','−'].map(k=>btn('key'+k,k)).join('')}</div>
          <p data-feedback role="status"></p>`;
        const feedback=body.querySelector('[data-feedback]');
        const display=()=>{body.querySelector('output').textContent=draft || '…';};
        const check=()=>{
          if (solved) return step(3);
          if (!/^-?\d+(,\d+)?$/.test(draft)) {
            feedback.textContent='Запиши число полностью.';
            return;
          }
          if (id==='axis' && (!/^[1-4]{4}$/.test(draft) || new Set(draft).size!==4)) {
            feedback.textContent='Запиши четыре цифры от 1 до 4 без повторов.';
            return;
          }
          const x=Number(draft.replace(',','.'));
          solved=String(x)===String(variant.answer).replace(',','.');
          save({correct:solved,assisted:helped,answer:draft});
          if (!solved) {
            errors++;
            feedback.textContent=variant.traps[x] || variant.reverseCheck(x);
            return;
          }
          feedback.textContent='Верно. '+variant.solution;
          body.querySelector('[data-act=check]').textContent='К итогу →';
          body.querySelector('.bw-keys').hidden=true;
        };
        const input=k=>{
          if (solved) return;
          feedback.textContent='';
          if (k==='⌫') draft=draft.slice(0,-1);
          else if (k==='−') draft=draft.startsWith('-')?draft.slice(1):'-'+draft;
          else if (k===',' && !draft.includes(',')) draft+=(draft===''||draft==='-'?'0':'')+',';
          else if (/^\d$/.test(k) && draft.length<12) draft+=k;
          display();
        };
        display();
        if (solved) {
          body.querySelector('.bw-keys').hidden=true;
          feedback.textContent='Верно. '+variant.solution;
        }
        onKey=e=>{
          if (e.altKey || e.metaKey || e.ctrlKey || document.querySelector('#bw-sheet[open]')) return;
          if (e.key==='Enter' && !e.target.closest('button,a,summary')) {e.preventDefault();check();}
          else if (/^([0-9.,-]|Backspace)$/.test(e.key)) {
            e.preventDefault();input(({Backspace:'⌫','-':'−','.':','})[e.key] || e.key);
          }
        };
        document.addEventListener('keydown',onKey);
        body.onclick=e=>{
          const action=e.target.closest('button')?.dataset.act || '';
          if (action.startsWith('key')) input(action.slice(3));
          if (action==='check') check();
          if (action==='hint' || action==='solution') {
            if (!solved) { helpedVariants.add(index); helped=true; save({assisted:true}); }
            const help=body.querySelector('[data-help]');
            help.hidden=false;
            help.textContent=variant[action];
          }
          if (action==='change') {
            index=(index+1)%variants.length;
            draft='';helped=helpedVariants.has(index);solved=false;errors=0;
            step(2);
          }
        };
      } else {
        const summary=`№${number} · ${lesson.title}\n${lesson.explain}\n${solved?(helped?'Решено с помощью.':'Решено самостоятельно.'):'Задача ещё не решена.'} Ошибок в этой задаче: ${errors}.`;
        body.innerHTML=`<div class="bw-kicker">№${number} · итог</div><h2>${esc(lesson.title)}</h2>
          <p class="bw-summary">${esc(summary.split('\n').slice(1).join('\n'))}</p>
          <div class="bw-share">${copyButton('friend','Проверить друга · скопировать ссылку')}${copyButton('report','Скопировать итог для дневника')}
          <a href="${esc(urlFor(id,null,'challenge'))}">Посмотреть глазами друга</a></div>`;
        body.onclick=e=>{
          const kind=e.target.dataset.copy;
          if (kind) copy(e.target,kind==='friend'?urlFor(id,null,'challenge'):summary);
        };
      }
      host.onclick=e=>{
        const button=e.target.closest('button');
        if (!button) return;
        const {act='',page}=button.dataset;
        if (page!=null) return step(Number(page));
        if (act.startsWith('bet')) {
          bet=Number(act.slice(3));
          value=lab.starts?.[bet] ?? lab.value;
          save({hookBet:options[bet],hookCaught:bet!==lesson.correct});
          step(1);
        }
        if (act==='reset') step(0);
        if (act==='practice') step(2);
      };
      body.focus({preventScroll:true});
      dlg.scrollTop=0;
    }
    step(0);
  }

  root.addEventListener('base-contrast-open',event=>{
    const {mode,number}=event.detail;
    if (!dlg?.open || current.id!==mode || !['match','ratios'].includes(mode) || ![2,7,15,18,20].includes(number) || current.number===number) return;
    current.number=number;
    dlg.querySelector('.bw-bar b').textContent='ЕГЭ · №'+number;
    const qr=dlg.querySelector('.bw-qr');
    if (!qr) return;
    qr.outerHTML=qrBlock(mode,number);
    const button=dlg.querySelector('[data-copy=class]');
    button.onclick=()=>copy(button,urlFor(mode,number,'class'));
  });
  function open(id,number) {
    if (!valid(id)) return;
    stop();
    const lesson=lessonById(id);
    number=lesson?.number || (Number.isInteger(number) && number>0 && number<=21 ? number : undefined);
    current={id,number};
    if (!dlg) {
      dlg=document.createElement('dialog');
      dlg.className='bw-window';
      document.body.append(dlg);
      dlg.onclose=()=>{
        stop();
        dlg.replaceChildren();
        if (isolated) {
          location.replace('/ege-baza/');
          return;
        }
        if (params.has('experience') || params.has('workshop') || params.has('diagnostic')) {
          const clean=new URL(location.href);
          for (const name of ['workshop','experience','diagnostic','focus','resume','number']) clean.searchParams.delete(name);
          history.replaceState(history.state,'',clean);
        }
        root.dispatchEvent(new Event('base-practice-close'));
      };
    }
    dlg.setAttribute('aria-label',title(id));
    dlg.classList.toggle('bw-class',classroom);
    dlg.classList.toggle('bw-isolated',isolated);
    const isTest=['basic','advanced'].includes(id);
    const hasSheet=lesson || isTest;
    dlg.innerHTML=`<div class="bw-bar">
      <b>${challenge?'MathExam · Вызов':number?'ЕГЭ · №'+number:'ЕГЭ База'}</b>
      ${!challenge && hasSheet?'<button data-sheet>Лист КИМ</button>':''}
      ${classroom?'<button data-font aria-pressed="false">Крупнее</button>':''}
      <button type="button" data-close autofocus aria-label="Закрыть">×</button></div>
      <p class="bw-error" data-save-warning role="status" hidden>Не получилось сохранить результат в браузере.</p>
      <div class="bw-content"></div>
      ${!challenge && !['diagnostic','lessons','sheet'].includes(id)?qrBlock(id,number):''}`;
    dlg.querySelector('[data-close]').onclick=()=>dlg.close();
    if (dlg.querySelector('[data-sheet]')) dlg.querySelector('[data-sheet]').onclick=openSheet;
    const enlarge=dlg.querySelector('[data-font]');
    if (enlarge) {
      enlarge.setAttribute('aria-pressed',dlg.classList.contains('bw-large'));
      enlarge.onclick=()=>enlarge.setAttribute('aria-pressed',dlg.classList.toggle('bw-large'));
    }
    const qr=dlg.querySelector('[data-copy=class]');
    if (qr) qr.onclick=()=>copy(qr,urlFor(id,number,'class'));
    if (!dlg.open) dlg.showModal();
    const host=dlg.querySelector('.bw-content');
    dlg.scrollTop=0;
    if (lesson) play(host,lesson);
    else if (id==='diagnostic') {
      host.innerHTML=`<section class="bw-choice"><h2>С чего начать?</h2><p>Ответь на несколько вопросов. В конце получишь разбор ошибок и список тем для повторения.</p>
        ${entry('basic','Экспресс-разведка основы')}<p>10 задач · 12–15 минут. Проверим счёт, проценты, графики и логику.</p>
        ${entry('advanced','Разведка на 5')}<p>8 задач · 15–18 минут. Проверим геометрию, алгебру и задачи №19–21.</p>
        <a href="/ege-baza/path/index.html#diagnostic">Полная диагностика · 21 задача</a></section>`;
    } else if (id==='lessons') {
      host.innerHTML=`<section class="bw-choice"><h2>Проверь догадку</h2><p>Выбери ответ, проведи опыт и реши новую задачу.</p>${root.BaseQuickLessons.map(l=>entry(l.id,'№'+l.number+' · '+l.title)).join('')}</section>`;
    } else if (isTest) root.BaseDiagnostic.mount(host,id);
    else root.BaseContrast.mount(host,id,number);
  }
  document.addEventListener('click',event=>{
    const link=event.target.closest('a[data-workshop]');
    if (!link || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button) return;
    event.preventDefault();
    open(link.dataset.workshop,Number(link.dataset.position));
  });
  function boot() {
    const family=location.hash.match(/^#lesson=([a-z0-9-]+)$/)?.[1];
    const id=params.get('diagnostic') || params.get('workshop') ||
      ((isolated || params.get('experience')==='1') && (lessons[family] || (!family && 'lessons')));
    if (valid(id)) open(id,Number(params.get('number')));
    else if (isolated && !family) open('lessons');
  }
  // Navigating between lesson fragments can reuse the same document.
  root.addEventListener('hashchange',()=>{
    if (!isolated && new URLSearchParams(location.search).get('experience')!=='1') return;
    if (location.hash.startsWith('#lesson=') && Object.hasOwn(lessons,location.hash.slice(8))) boot();
    else if (!isolated && dlg?.open) dlg.close();
  });
  root.BaseWorkshop={entry,links,results,read,open,openSheet,isolated,lessons};
  if (document.readyState==='loading') document.addEventListener('DOMContentLoaded',boot,{once:true});
  else boot();
})(window);
