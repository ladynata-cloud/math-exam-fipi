import {tasks} from './content.js';
import {mountModel, printFigure} from './models.js?v=20261231-studio';
import {mountDraft} from '../draft.js';
import {checkAnswer} from '../workshop.js?v=20261231-studio';

let ready;
export function stylesReady() {
  if (!ready) ready = new Promise((resolve, reject) => {
    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = new URL('./styles.css', import.meta.url);
    css.onload = resolve;
    css.onerror = () => { ready = null; css.remove(); reject(new Error('Не загрузились стили практикума')); };
    document.head.append(css);
  });
  return ready;
}

const names = ['А','Б'];
const stages = ['pair-a','pair-b'];
const safe = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const paragraphs = lines => lines.map(s=>'<p>'+safe(s)+'</p>').join('');
function verify(field, value) {
  if (field.answer.includes(';') && /^\s*[aа]\s*=\s*[(\[]/.test(value)) {
    return [false, 'Число a принадлежит промежутку. Поставь знак ∈ вместо = или запиши только промежуток.'];
  }
  return checkAnswer({
    answer:field.answer, guidance:field.guidance,
    mistakes:{[field.wrong]:field.feedback,...field.extras}
  }, value);
}

function download(name, text) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));
  link.download = name;
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),5000);
}

// One mounted node per exercise. Only author text goes into HTML.
// Drafts and restored text are assigned as field values, never used to build markup or URLs.
export function createPair(n, i, url, offline = false, studio = null) {
  const t = studio?.task ?? tasks[n][i], stage = stages[i], code = n + '-' + stage;
  const title = '№ '+n+' · Вариант '+names[i];
  const root = document.createElement('section');
  root.className = 'ab-root ym-hide-content';
  root.dataset.stage = stage;
  const fields = t.fields.map((f,j)=>`<label class="ab-field">${safe(f.label)}
    <input class="ym-disable-keys" autocapitalize="off" type="text" maxlength="48" spellcheck="false" name="${j ? 'result' : 'step'}" inputmode="${/[;/]/.test(f.answer) ? 'text' : 'numeric'}"></label>`);
  const notation = n===18 ? `<div class="ab-keys">${['(','[',';',']',')'].map(c=>`<button type="button">${c}</button>`).join('')}</div>
    <p class="ab-note">Поставь обе скобки или запиши двойное неравенство с a.</p>` :
    n===14 && i===0 ? '<p class="ab-note">Введи дробь через / или точную десятичную дробь.</p>' : '';
  const extra = offline || studio ? '' : `<details class="ab-kit">
    <summary>Для печати и работы без сети</summary>
    <a href="/downloads/profile-pairs/worksheets.pdf" download>8 листов без ответов · PDF</a>
    <a href="/downloads/profile-pairs/MathExam.html" download>Весь практикум без сети · HTML</a>
    <details><summary>Учителю · с ответами</summary>
      <a href="/downloads/profile-pairs/teacher.pdf" download>Решения и критерии · PDF</a>
    </details></details>`;
  root.innerHTML = `<header class="ab-top">
    <a class="ab-back" data-practice></a>
    <nav class="ab-switch" aria-label="Вариант практикума">
      ${names.map((v,j)=>`<a data-practice aria-label="Вариант ${v}" ${i===j?'aria-current="page"':''}>${v}</a>`).join('')}
    </nav>
  </header>
  <div class="ab-columns">
    <section class="ab-source">
      <p class="ab-kicker">Практикум · ${title}</p>
      <h2 tabindex="-1">${safe(t.title)}</h2>
      <p class="ab-stem">${safe(t.problem)}</p>
      <div class="ab-model"></div>
    </section>
    <section class="ab-answer">
      <h3>Проверь свой ответ</h3>
      <p class="ab-note">Здесь проверяются два значения. Доказательство обсуди с учителем.</p>
      <form class="ab-form" autocomplete="off">
        ${fields.join('')}${notation}
        <label class="ab-reason">Обоснование<span>${safe(t.prompt)}</span>
          <textarea class="ym-disable-keys" spellcheck="false" rows="3" maxlength="12000" placeholder="Можно писать здесь или в тетради."></textarea>
        </label>
        <button type="submit" class="ab-check">Проверить значения</button>
        <div class="ab-feedback" id="feedback-${code}" role="status"></div>
        <div class="ab-history"></div>
        <div class="ab-tools"><button type="button" class="ab-hint">Подсказка</button>
          <button type="button" class="ab-export">Скачать запись</button></div>
        <div class="ab-hints" aria-live="polite"></div>
        <p class="ab-note ab-used"></p>
        ${offline ? '<p class="ab-note">Записи хранятся до перезагрузки. Скачай нужный текст перед выходом.</p>' :
          '<div class="pq-save"><button type="button">Сохранять в этой вкладке</button><small role="status">Без сохранения запись исчезнет при перезагрузке.</small></div>'}
      </form>
      <details class="ab-proof"><summary>Открыть доказательство</summary><div></div></details>
      <a data-practice class="ab-next">Перейти к варианту ${names[1-i]} →</a>
    </section>
    <div class="ab-materials"><button type="button" class="ab-print">Печатать чистый лист</button>${extra}</div>
  </div>
  <section class="ab-paper">
    <strong>MathExam · 10–11 классы · ${title}</strong><h2>${safe(t.title)}</h2><p>${safe(t.problem)}</p>
    ${printFigure(n,t)}
    ${t.fields.map(f=>'<div>'+safe(f.label)+'</div>').join('')}
    <h3>Решение и обоснование</h3>
  </section>`;
  const q = selector => root.querySelector(selector);
  const form = q('form'), input = [...form.querySelectorAll('input')];
  const note = q('textarea'), feedback = q('.ab-feedback'), proof = q('.ab-proof');
  const hint = q('.ab-hint'), history = q('.ab-history');
  let step = 0, save = ()=>{}, attempts = 0, first = null;
  const used = new Set(), help = ['подсказка','построение','доказательство','разбор ошибки'];
  const hints = [0,0];
  // Keep initial writing separate from the first graded pair of values.
  // Merely dragging a point or trying a card is part of solving.
  let initial = null;
  function remember() {
    if (!studio || initial || !(note.value.trim() || input.some(el=>el.value.trim()))) return;
    initial = {note:note.value,values:input.map(el=>el.value),assisted:used.size>0};
  }
  function firstWriting() {
    if (!initial) { remember(); save(); }
    return initial;
  }
  function status() {
    history.textContent = first ? 'Первая проверка — ' + (first.ok ? 'значения совпали' : 'есть расхождение') +
      (first.assisted ? ', после помощи' : ', без открытия помощи') + '. Всего проверок — ' + attempts + '.' : '';
    q('.ab-used').textContent = used.size ? 'Открытая помощь — '+[...used].join(', ')+'.' : '';
  }
  function helped(kind) {
    remember();
    used.add(kind);
    status();
    save();
  }
  function displayHints() {
    const list = step ? t.followHints : t.hints;
    const count = hints[step];
    hint.textContent = ['Подсказка','Ещё подсказка','Обе подсказки открыты'][count];
    hint.setAttribute('aria-disabled',String(count===2));
    q('.ab-hints').innerHTML = paragraphs(list.slice(0,count));
  }
  function resetTools() {
    q('.ab-tools').prepend(hint);
    q('.ab-tools').after(q('.ab-hints'));
  }
  function clearFeedback() {
    resetTools();
    feedback.replaceChildren();
    feedback.classList.remove('ab-match');
    for (const el of input) {
      el.removeAttribute('aria-invalid');
      el.removeAttribute('aria-describedby');
    }
  }
  function issue(j,message) {
    step = j;
    displayHints();
    const field = input[j].closest('label');
    field.after(feedback);
    feedback.after(hint,q('.ab-hints'));
    input[j].setAttribute('aria-invalid','true');
    input[j].setAttribute('aria-describedby',feedback.id);
    feedback.textContent = message;
    input[j].focus({preventScroll:true});
    field.scrollIntoView({block:'start'});
  }
  input.forEach((el,j)=>el.addEventListener('input',()=>{
    clearFeedback();
    if (!j && step) { step = 0; displayHints(); }
  }));
  q('.ab-keys')?.addEventListener('click',event=>{
    const x = input[1];
    if (!event.target.matches('button') || x.value.length - (x.selectionEnd-x.selectionStart) >= x.maxLength) return;
    x.setRangeText(event.target.textContent,x.selectionStart,x.selectionEnd,'end');
    x.focus();
    x.dispatchEvent(new Event('input',{bubbles:true}));
  });
  form.addEventListener('submit', event=>{
    event.preventDefault();
    clearFeedback();
    const blank = input.findIndex(el=>!el.value.trim());
    if (blank>=0) {
      if (blank === 1) {
        const [ok, message] = verify(t.fields[0],input[0].value);
        if (!ok) {
          issue(0,'Сначала проверь первое значение. '+message);
          helped(help[3]);
          return;
        }
      }
      issue(blank,'Впиши значение в поле «'+t.fields[blank].label+'». Пустой ввод не считается попыткой.');
      return;
    }
    remember();
    const results = input.map((el,j)=>verify(t.fields[j],el.value));
    const wrong = results.findIndex(([ok])=>!ok);
    attempts++;
    if (!first) first = {ok:wrong<0, assisted:used.size>0};
    if (wrong>=0) {
      issue(wrong,(wrong ? 'Первое значение верно. ' : '')+results[wrong][1]);
      helped(help[3]);
    } else {
      q('.ab-check').after(feedback);
      step = 1;
      displayHints();
      feedback.classList.add('ab-match');
      feedback.textContent = 'Оба значения совпали. Обоснуй ответ. '+(studio?.question ?? t.teacher);
      feedback.scrollIntoView({block:'nearest'});
      status();
      save();
    }
  });
  hint.addEventListener('click', ()=>{
    if (hints[step]===2) return;
    hints[step]++;
    displayHints();
    helped(help[0]);
    q('.ab-hints').lastElementChild.scrollIntoView({block:'nearest'});
  });
  proof.querySelector('summary').addEventListener('click',()=>{
    if (proof.open) return;
    helped(help[2]);
    proof.querySelector('div').innerHTML = paragraphs(t.proof) +
      '<h3>Проверь объяснение</h3><p>'+safe(t.teacher)+'</p>' +
      '<details><summary>С чем сравнить свой довод</summary><p>'+safe(t.explain)+'</p></details>';
  });
  q('.ab-export').addEventListener('click',()=>{
    const text = ['MathExam · '+title,t.title,t.problem,'',
      ...input.map((el,j)=>t.fields[j].label+' — '+(el.value||'нет записи')),'',
      note.value||'Обоснование не введено.',history.textContent,q('.ab-used').textContent].join('\n');
    download('MathExam-'+n+'-'+'AB'[i]+'.txt',text);
  });
  q('.ab-print').addEventListener('click',()=>window.print());
  mountModel(q('.ab-model'),n,i,t,()=>helped(help[1]));
  if (!offline) save = mountDraft(form,(studio ? 'studio:' : '')+n+':'+stage,()=>({
    values:input.map(el=>el.value),note:note.value,used:[...used],attempts,first,
    ...(studio ? {initial} : {})
  }), entry=>{
    const {values,note:text,used:flags,attempts:count,first:firstCheck} = entry;
    if (!Array.isArray(values) || values.length!==2 ||
        !values.every(x=>typeof x==='string' && x.length<=48) ||
        typeof text!=='string' || text.length>12000 ||
        !Array.isArray(flags) || !flags.every(f=>help.includes(f)) ||
        !Number.isSafeInteger(count) || count<0 ||
        (count ? typeof firstCheck?.ok!=='boolean' || typeof firstCheck?.assisted!=='boolean' : firstCheck!==null))
      throw new Error('Некорректная копия');
    if (studio) {
      const saved = entry.initial;
      if (saved && typeof saved.note==='string' && saved.note.length<=12000 &&
          Array.isArray(saved.values) && saved.values.length===2 &&
          saved.values.every(v=>typeof v==='string' && v.length<=48) &&
          typeof saved.assisted==='boolean') initial = saved;
      else if (saved || (!('initial' in entry) && (count || flags.length))) initial = {missing:true};
    }
    input.forEach((el,j)=>{ el.value = values[j]; });
    note.value = text;
    flags.forEach(f=>used.add(f));
    attempts = count;
    first = firstCheck;
    status();
  });
  function show(back) {
    q('.ab-back').textContent = offline ? '← Все задания' : '← Занятие № '+n;
    q('.ab-back').href = url(back);
    root.querySelectorAll('.ab-switch a').forEach((el,j)=>{ el.href=url(stages[j]); });
    q('.ab-next').href = url(stages[1-i]);
    proof.open = false;
    q('.ab-kit')?.removeAttribute('open');
    return 'Практикум '+names[i];
  }
  return {root,show,firstWriting};
}
