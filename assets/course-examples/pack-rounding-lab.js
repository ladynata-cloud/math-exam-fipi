(function () {
  'use strict';
  const freshForm = document.querySelector('form[data-ce-topic="baza-round"][data-ce-quiz="fresh"]');
  const nextSection = freshForm?.closest('section');
  if (!nextSection || document.getElementById('pack-lab')) return;
  const template = document.createElement('template');
  template.innerHTML = `<section class="ce-card" id="pack-lab" aria-labelledby="pack-heading" hidden>
  <style>
    #pack-lab {color:#20342d; border-top:4px solid #26664f}
    #pack-lab[hidden], #pack-lab [hidden] {display:none!important}
    #pack-lab h2 {margin:0 0 .5rem}
    #pack-lab p {margin:.65rem 0;line-height:1.5}
    #pack-lab .pk-controls {display:flex;align-items:center;flex-wrap:wrap;gap:.55rem;margin:1rem 0}
    #pack-lab button {min-width:44px;min-height:44px;border:1px solid #3b6957;border-radius:6px;background:#fff;color:#204f3d;padding:.42rem .8rem;font:inherit;cursor:pointer}
    #pack-lab button:disabled {opacity:.55;cursor:default}
    #pack-lab #pack-check,#pack-lab #pack-next {background:#20553f;color:#fff}
    #pack-lab :focus-visible {outline:3px solid #2549a3;outline-offset:3px}
    #pack-lab .pk-board {background:#f2f5ed;border:1px solid #c5d0be;border-radius:8px;padding:.75rem;margin:.8rem 0;min-width:0}
    #pack-lab #pack-grid,#pack-lab #pack-loose {display:flex;align-items:center;flex-wrap:wrap;gap:.4rem}
    #pack-lab #pack-grid:not(:empty)+#pack-loose:not(:empty) {margin-top:.8rem}
    #pack-lab .pk-box {display:grid;grid-template-columns:repeat(3,.85rem);gap:.15rem;padding:.28rem .32rem;border:2px solid #47634d;background:#fffcf4;border-radius:.28rem}
    #pack-lab .pk-box[data-size="8"] {grid-template-columns:repeat(4,.85rem)}
    #pack-lab .pk-slot,#pack-lab .pk-missing {display:inline-block;box-sizing:border-box;width:.85rem;height:1.05rem;border-radius:1px 3px 3px 1px}
    #pack-lab .pk-slot {background:#326a50;border:1px solid #21513a;border-left:3px solid #17442f}
    #pack-lab .pk-slot.pk-extra {border:1px dashed #586553;background:#fff}
    #pack-lab .pk-missing {background:#efb68b;border:1px solid #975930;border-left:3px solid #864c28}
    #pack-lab #pack-result:not(:empty) {font-weight:650}
    #pack-lab #pack-score {color:#405147;font-size:.92rem}
    #pack-lab #pack-answer {box-sizing:border-box;width:8rem;max-width:100%;font:inherit;padding:.4rem;border:1px solid #667d70;border-radius:4px}
    #pack-lab .pk-go {display:inline-flex;align-items:center;min-height:44px}
  </style>
  <h2 id="pack-heading" tabindex="-1">Собери заказ из целых упаковок</h2>
  <p id="pack-question">Классу нужны 28 тетрадей. В упаковке 6. Сколько целых упаковок хватит, если взять как можно меньше?</p>
  <div id="pack-adjust" class="pk-controls">
    <button type="button" id="pack-remove" aria-label="Убрать одну упаковку">−</button>
    <strong id="pack-count">Упаковок: 0</strong>
    <button type="button" id="pack-add" aria-label="Добавить одну упаковку">+</button>
  </div>
  <div id="pack-board" class="pk-board">
    <div id="pack-grid" aria-hidden="true"></div>
    <div id="pack-loose" aria-hidden="true"></div>
    <p id="pack-live" aria-live="polite"></p>
  </div>
  <form id="pack-form" novalidate>
    <div id="pack-input-row" hidden>
      <label for="pack-answer">Сколько нужно упаковок?</label>
      <input id="pack-answer" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="8" autocomplete="off">
    </div>
    <div class="pk-controls">
      <button type="submit" id="pack-check">Проверить</button>
      <button type="button" id="pack-hint" hidden>Подсказка</button>
    </div>
  </form>
  <p id="pack-clue" hidden>Умножь своё число упаковок на 8. Хватит ли карандашей? А если убрать одну упаковку?</p>
  <p id="pack-result" role="status"></p>
  <button type="button" id="pack-next" hidden>Попробовать без рисунка</button>
  <a class="pk-go" id="pack-more" href="/ege-baza/topics/upakovki-okruglenie/#baza-round-fresh" hidden>Решить исходную задачу про 42 карандаша</a>
  <p id="pack-score"></p>
</section>`;
  const root = template.content.firstElementChild;
  nextSection.before(root);
  const el = id => root.querySelector('#pack-' + id);
  const guided = {need:28, per:6}, fresh = {need:24, per:8};
  const storageKey = 'mathexam.ege.baza.packing.v1';
  const maxBoxes = 8;
  const start = () => ({packs:0, guidedDone:false, transfer:false, draft:'', hint:false, corrected:false, finished:false, verdict:''});
  function whole(raw) {
    const text = String(raw).trim();
    return /^\d{1,8}$/.test(text) ? Number(text) : null;
  }
  // Fable 5.1, J5: feedback and validator from the completed response.
  const lessonRules = {
    feedback: {
      emptyInput: "Введи целое число упаковок",
      notInteger: "Упаковки считаются целыми числами",
      negativeOrZero: "Нужно купить хотя бы одну упаковку",
      notEnough: "В этом количестве упаковок недостаточно товара",
      exact: "Верно! Это точное количество — ни больше ни меньше",
      minimal: "Правильно! Это минимальное количество упаковок с запасом",
      tooMany: "Лишняя упаковка — можно взять на одну меньше"
    },
    validate(need, per, packs) {
      if (packs === "" || packs === null || packs === undefined) {
        return { status: "error", code: "emptyInput" };
      }
      if (!/^[0-9]+$/.test(String(packs).trim())) {
        return { status: "error", code: "emptyInput" };
      }
      const num = Number(packs);
      if (!Number.isInteger(num) || num <= 0) {
        return { status: "error", code: "negativeOrZero" };
      }
      const total = num * per;
      if (total < need) {
        return { status: "error", code: "notEnough" };
      }
      const minPacks = Math.ceil(need / per);
      if (num > minPacks) {
        return { status: "error", code: "tooMany" };
      }
      if (need % per === 0) {
        return { status: "correct", code: "exact" };
      }
      return { status: "correct", code: "minimal" };
    },
  };
  function normalized(saved) {
    const s=start();
    if (!saved || typeof saved!=='object') return s;
    if (Number.isInteger(saved.packs) && saved.packs>=0 && saved.packs<=maxBoxes) s.packs=saved.packs;
    s.guidedDone=saved.guidedDone===true;
    s.transfer=saved.transfer===true && s.guidedDone;
    s.draft=s.transfer && typeof saved.draft==='string' ? saved.draft.slice(0,8) : '';
    s.hint=s.transfer && saved.hint===true;
    s.corrected=s.transfer && saved.corrected===true;
    s.finished=s.transfer && saved.finished===true && whole(s.draft)===fresh.need/fresh.per;
    const value=s.transfer ? whole(s.draft) : s.packs;
    const task=s.transfer ? fresh : guided;
    const possible=value===null ? 'invalid' : lessonRules.validate(task.need,task.per,value).code;
    if (saved.verdict===possible) s.verdict=possible;
    return s;
  }
  function read() {
    try {return normalized(JSON.parse(localStorage.getItem(storageKey)));} catch (_) {return start();}
  }
  let s=read();
  function save() {
    try {
      const previous=read();
      if(previous.finished || (previous.transfer&&!s.transfer)){s=previous;return;}
      s.guidedDone=s.guidedDone||previous.guidedDone;
      if(s.transfer&&previous.transfer){s.hint=s.hint||previous.hint;s.corrected=s.corrected||previous.corrected;}
      localStorage.setItem(storageKey,JSON.stringify(s));
    } catch (_) {}
  }
  function change(patch) { Object.assign(s,patch);save();render(); }
  function chip(name) {const span=document.createElement('span');span.className=name;return span;}
  function draw(task,packs) {
    const count=packs*task.per;
    const grid=el('grid'), loose=el('loose');grid.replaceChildren();loose.replaceChildren();
    for (let i=0; i<packs; i++) {
      const box=chip('pk-box');box.dataset.size=String(task.per);
      for (let j=0;j<task.per;j++) box.append(chip(i*task.per+j<task.need?'pk-slot':'pk-slot pk-extra'));
      grid.append(box);
    }
    for (let i=count;i<task.need;i++) loose.append(chip('pk-missing'));
    const goods=s.transfer?'карандашей':'тетрадей';
    const observation=count<task.need?'Не хватает: '+(task.need-count)+'.':count>task.need?'Сверх заказа: '+(count-task.need)+'.':'Получается ровно столько, сколько нужно.';
    el('live').textContent='В упаковках '+goods+': '+count+'. '+observation;
  }
  function render() {
    const task=s.transfer?fresh:guided;
    el('question').textContent=s.transfer?'Нужно 24 карандаша. В каждой упаковке 8. Сколько упаковок достаточно, если брать как можно меньше?':'Классу нужны 28 тетрадей. В упаковке 6. Сколько целых упаковок хватит, если взять как можно меньше?';
    el('adjust').hidden=s.transfer;el('remove').disabled=s.packs===0;el('add').disabled=s.packs===maxBoxes;
    el('count').textContent='Упаковок: '+s.packs;
    const showModel=!s.transfer||s.finished;
    el('board').hidden=!showModel;el('grid').hidden=!showModel;
    if (showModel) draw(task,s.transfer?whole(s.draft):s.packs);
    else {el('grid').replaceChildren();el('loose').replaceChildren();el('live').textContent='';}
    el('input-row').hidden=!s.transfer;el('form').hidden=s.finished;
    if (el('answer').value!==s.draft) el('answer').value=s.draft;
    el('hint').hidden=!s.transfer||s.hint;el('clue').hidden=!s.hint||s.finished;
    el('next').hidden=s.transfer||!s.guidedDone;el('more').hidden=!s.finished;
    const value=s.transfer?whole(s.draft):s.packs;
    const result=el('result');
    if (!s.verdict) result.textContent='';
    else if (value===null) result.textContent='Введи целое неотрицательное число упаковок.';
    else {
      const checked=lessonRules.validate(task.need,task.per,value);
      result.textContent=lessonRules.feedback[checked.code]+'.';
      if(!s.transfer && checked.code==='minimal') result.textContent+=' В четырёх упаковках 4 × 6 = 24 — мало. В пяти 5 × 6 = 30, сверх заказа 30 − 28 = 2 тетради.';
      if (s.finished) result.textContent+=' '+value+' × '+task.per+' = '+task.need+'.';
    }
    const score=el('score'),independent=Number(s.finished&&!s.hint&&!s.corrected),supported=Number(s.finished&&(s.hint||s.corrected));
    score.dataset.model=String(Number(s.guidedDone));score.dataset.independent=String(independent);score.dataset.supported=String(supported);
    score.textContent='С моделью: '+Number(s.guidedDone)+' · Самостоятельно: '+independent+' · После помощи или исправления: '+supported+'.';
    root.hidden=false;
  }
  function check(event) {
    event.preventDefault();
    if(s.finished)return;
    const task=s.transfer?fresh:guided;
    const value=s.transfer?whole(el('answer').value):s.packs;
    if(value===null){change({verdict:'invalid'});el('answer').focus();return;}
    const result=lessonRules.validate(task.need,task.per,value);
    const ok=result.code==='exact'||result.code==='minimal';
    if(s.transfer)change({verdict:result.code,finished:ok,corrected:s.corrected||!ok});
    else change({verdict:result.code,guidedDone:s.guidedDone||ok});
    if(ok) (s.transfer?el('more'):el('next')).focus();
  }
  el('form').addEventListener('submit',check);
  function move(amount) {if(!s.transfer)change({packs:Math.min(maxBoxes,Math.max(0,s.packs+amount)),verdict:''});}
  el('add').addEventListener('click',()=>move(1));el('remove').addEventListener('click',()=>move(-1));
  el('next').addEventListener('click',()=>{if(s.guidedDone&&!s.transfer){change({transfer:true,verdict:''});el('answer').focus();}});
  el('answer').addEventListener('input',()=>{if(s.transfer&&!s.finished)change({draft:el('answer').value,verdict:''});});
  el('hint').addEventListener('click',()=>{if(s.transfer&&!s.finished){change({hint:true});el('answer').focus();}});
  window.addEventListener('storage',event=>{if(event.key===storageKey){s=read();render();}});
  render();
})();
