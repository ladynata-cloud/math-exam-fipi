/* Compact math input. Automatic only for an opted-in field on a touch phone.
   Existing trainers keep native focus, validation, submit and history. */
(() => {
  'use strict';
  if (typeof window.matchMedia !== 'function' || window.MathExamAtlasKeys || window.self !== window.top || new URLSearchParams(location.search).get('board') === '1') return;
  const phone = window.matchMedia('(pointer: coarse) and (max-width: 820px)');
  const selector = [
    '#answer', '#ans', '#ansInput', '#numAns', '#answer-control', '#number-answer',
    '[name="answer"]', '.answer-input', '.ans-input', '.ans', '[data-mx-answer]'
  ].join(',');
  const existing = [
    '.keyboard', '.math-keyboard', '.math-keys', '.numPad', '.numpad', '#numPad', '#keyboard',
    '[class*="keypad" i]', '[id*="keypad" i]', '[data-math-keyboard]', '[data-keypad]',
    '[aria-label*="Клавиши для ввода" i]', '[aria-label*="математическая клавиатура" i]'
  ].join(',');
  function eligible(el) {
    return el instanceof HTMLInputElement && el.type === 'text' &&
      // Long division reuses two different rows for guided work and independent checks.
      !(document.getElementById('answerArea') && document.getElementById('actionButtons')) &&
      el.matches(selector) && !el.readOnly && !el.matches(':disabled') &&
      !el.closest('[inert],[hidden],[data-mx-keys="off"],[role="search"]') &&
      !/^(email|url|search|tel)$/.test(el.inputMode) && el.getClientRects().length > 0 &&
      !document.querySelector(existing);
  }

  // Numeric answers only. Do not turn a list such as "1 2" into a single number.
  function normalize(value) {
    const text = String(value).trim().replace(/−/g,'-');
    return /^[-+]?\d{1,3}(?:[ \u00a0\u202f]\d{3})+(?:[.,]\d+)?$/.test(text)
      ? text.replace(/[ \u00a0\u202f]/g,'').replace(',','.')
      : text.replace(/^([-+]?\d+),(\d+)$/, '$1.$2');
  }
  window.MathExamAtlasKeys = Object.freeze({normalize});

  function checkButton(input) {
    const scope = input.form || input.closest('.answer,.ansrow,.answer-row,section,article,main');
    if (!scope) return null;
    const buttons = [...scope.querySelectorAll('button,input[type="submit"]')].filter(el =>
      el.getClientRects().length && !el.closest('[inert],[hidden]') &&
      (el.id === 'check' || el.id === 'checkAnswer' || el.hasAttribute('data-mx-check') ||
       (input.form && el.type === 'submit' && input.hasAttribute('data-mx-answer')) ||
       /^проверить(?: ответ)?\s*$/i.test((el.textContent || el.value).trim())));
    return buttons.length === 1 ? buttons[0] : null;
  }

  const host = document.createElement('div');
  host.id = 'mx-atlas-keys';
  const shadow = host.attachShadow({mode:'open'});
  shadow.innerHTML = `<style>
    :host{display:inline-block;vertical-align:middle;max-width:100%;color:#142e42;font:16px/1.2 system-ui,sans-serif;text-align:left}
    [hidden]{display:none!important}
    button{font:inherit;font-weight:650;min-height:44px;min-width:44px;touch-action:manipulation;user-select:none;-webkit-user-select:none;border:1px solid #78a49c;border-radius:7px;padding:0 4px;color:#075b53;background:white;cursor:pointer}
    button:focus-visible{outline:3px solid #8f540c;outline-offset:1px}
    button:active{background:#c3dfd7}
    #mx-atlas-keys-trigger{font-size:22px}
    #mx-atlas-keys-panel{position:fixed;box-sizing:border-box;z-index:10010;inset:auto 0 0;width:100%;padding:4px 5px max(4px,env(safe-area-inset-bottom));background:#e8f3ed;box-shadow:0 -2px 10px #1233}
    .keys,.row{display:grid;gap:3px;grid-template-columns:repeat(6,minmax(0,1fr));max-width:460px;margin:auto}
    .keys button{font-size:20px}
    @media(min-width:293px){
      .keys[data-extra="0"] button:nth-child(n+13){grid-column:span 3}
      .keys[data-extra="1"] button:nth-child(n+13){grid-column:span 2}
    }
    .row{grid-template-columns:auto auto auto;margin-top:3px}
    .row button{font-size:clamp(12px,3.6vw,15px)}
    #mx-atlas-keys-check{background:#075b53;color:white}
    #mx-atlas-keys-check:disabled{opacity:.6}
    @supports(padding:env(safe-area-inset-bottom)){
      #mx-atlas-keys-panel{padding-top:2px}
      .keys,.row{gap:1px}
      .row{margin-top:1px}
    }
    @media(max-width:292px){.keys{grid-template-columns:repeat(5,minmax(0,1fr))}}
    @media print{:host{display:none!important}}
  </style>
  <button id="mx-atlas-keys-trigger" type="button" aria-label="Клавиши для ответа" title="Клавиши для ответа" aria-expanded="false">⌨</button>
  <div id="mx-atlas-keys-panel" role="group" aria-label="Математическая клавиатура" hidden>
    <div class="keys"></div>
    <div class="row">
      <button type="button" id="mx-atlas-keys-standard">Обычная клавиатура</button>
      <button type="button" id="mx-atlas-keys-close">Закрыть</button>
      <button type="button" id="mx-atlas-keys-check">Проверить</button>
    </div>
  </div>`;
  const key = id => shadow.getElementById('mx-atlas-keys-' + id);
  const trigger = key('trigger'), panel = key('panel'), check = key('check');
  const keys = shadow.querySelector('.keys');
  const spacer = document.createElement('div');
  spacer.setAttribute('aria-hidden','true');
  let field = null, originalMode = null, hold = 0, repeated = false;
  const manual = new WeakSet();
  function stop() { clearTimeout(hold); }
  function hide() {
    stop();
    spacer.remove();
    if (!panel.hidden && field && field.inputMode === 'none') {
      if (originalMode === null) field.removeAttribute('inputmode');
      else field.setAttribute('inputmode',originalMode);
    }
    trigger.setAttribute('aria-expanded','false');
    trigger.removeAttribute('aria-controls');
    panel.hidden = true;
    panel.remove();
  }
  function detach() {
    observer.disconnect();
    hide();
    host.remove();
    field = null;
  }
  const observer = new MutationObserver(() => {
    if (!field || !field.isConnected || !host.isConnected || field.readOnly || field.disabled ||
        field.closest('[hidden],[inert]') || document.querySelector(existing)) detach();
    else if (!panel.hidden) check.disabled = !!checkButton(field)?.disabled;
  });
  function fit() {
    if (!field || panel.hidden) return;
    const bottom = panel.getBoundingClientRect();
    spacer.style.height = (bottom.height + 12) + 'px';
    const input = field.getBoundingClientRect();
    const next = checkButton(field)?.getBoundingClientRect();
    const box = next && next.bottom > input.bottom && next.bottom < input.bottom + 110 ? next : input;
    if (box.bottom > bottom.top - 14 || box.top < 0) {
      window.scrollBy({top:box.bottom - bottom.top + 22,behavior:'instant'});
    }
  }
  function edit(value) {
    const input = field;
    if (!eligible(input)) return detach();
    let start = input.selectionStart, end = input.selectionEnd;
    if (!value && start === end) {
      if (!start) return;
      start -= /[\uD800-\uDBFF][\uDC00-\uDFFF]$/.test(input.value.slice(0,start)) ? 2 : 1;
    }
    if (input.maxLength >= 0 && input.value.length - (end-start) + value.length > input.maxLength) return;
    const options = {bubbles:true, composed:true, data:value || null,
      inputType:value ? 'insertText' : 'deleteContentBackward'};
    if (!input.dispatchEvent(new InputEvent('beforeinput',{...options,cancelable:true}))) return;
    if (field !== input || !input.isConnected || input.readOnly || input.disabled) return;
    input.setRangeText(value,start,end,'end');
    input.dispatchEvent(new InputEvent('input',options));
    if (input.isConnected) input.dispatchEvent(new Event('change',{bubbles:true}));
    if (!panel.hidden && field) check.disabled = !!checkButton(field)?.disabled;
  }
  function buildKeys(input) {
    keys.replaceChildren();
    const labels = {',':'Запятая','/':'Дробная черта','−':'Минус','²':'В квадрате','⌫':'Удалить слева'};
    const extra = [...new Set(input.dataset.mathKeys || '')].filter(x=>'²%;()x'.includes(x));
    keys.dataset.extra = String(extra.length);
    keys.style.gridTemplateColumns = extra.length > 4 ? 'repeat(7,minmax(0,1fr))' : '';
    for (const mark of ['1','2','3','4','5','⌫','6','7','8','9','0',',','−','/',...extra]) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = mark;
      if (labels[mark]) button.setAttribute('aria-label',labels[mark]);
      if (mark === '⌫') {
        button.addEventListener('pointerdown', event => {
          if (event.button !== 0) return;
          repeated = false;
          button.setPointerCapture(event.pointerId);
          hold = setTimeout(function repeat() {
            if (!field || panel.hidden) return;
            repeated = true;
            edit('');
            hold = setTimeout(repeat,100);
          },450);
        });
        for (const name of ['pointerup','pointercancel','lostpointercapture']) button.addEventListener(name,stop);
      }
      button.addEventListener('click', event => {
        if (mark === '⌫' && event.detail && repeated) { repeated = false; return; }
        edit(mark === '⌫' ? '' : mark === '−' ? '-' : mark);
      });
      keys.append(button);
    }
  }
  function open() {
    if (!eligible(field)) return detach();
    if (!panel.hidden) return;
    manual.delete(field);
    originalMode = field.getAttribute('inputmode');
    field.inputMode = 'none';
    buildKeys(field);
    const submit = checkButton(field);
    check.hidden = !submit;
    check.textContent = submit?.textContent.trim() === 'Принять ответ' ? 'Принять ответ' : 'Проверить';
    check.disabled = !!submit?.disabled;
    shadow.append(panel);
    trigger.setAttribute('aria-controls',panel.id);
    panel.hidden = false;
    trigger.setAttribute('aria-expanded','true');
    document.body.append(spacer);
    field.focus({preventScroll:true});
    fit();
    requestAnimationFrame(fit);
  }
  function attach(input) {
    if (field === input) {
      if (panel.hidden && phone.matches && input.hasAttribute('data-mx-answer') && !manual.has(input)) open();
      return;
    }
    if (field) detach();
    if (!eligible(input) || input.inputMode === 'none') return;
    field = input;
    (input.closest('label') || input).after(host);
    observer.observe(document.body,{subtree:true,childList:true,attributes:true,
      attributeFilter:['hidden','readonly','disabled','inert']});
    if (phone.matches && input.hasAttribute('data-mx-answer') && !manual.has(input)) open();
  }
  keys.addEventListener('mousedown', event => event.preventDefault());
  trigger.addEventListener('click', () => panel.hidden ? open() : collapse());
  key('standard').addEventListener('click', () => {
    manual.add(field);
    hide();
    field.focus();
  });
  function collapse() {
    manual.add(field);
    hide();
    trigger.focus({preventScroll:true});
  }
  key('close').addEventListener('click', collapse);
  check.addEventListener('click', () => {
    if (!eligible(field)) return detach();
    const submit = checkButton(field);
    if (!submit || submit.disabled) return;
    hide();
    submit.click();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !panel.hidden && (event.target === field || event.target === host)) collapse();
  });
  document.addEventListener('focusin', event => {
    if (event.target === host) return;
    if (event.target instanceof HTMLInputElement) attach(event.target);
    else if (field && event.target.matches('textarea,select,[contenteditable]')) detach();
    else if (field && !panel.hidden) hide();
  });
  window.addEventListener('resize',fit);
  window.addEventListener('blur',stop);
  if (phone.addEventListener) phone.addEventListener('change', () => { if (!phone.matches && field) hide(); });
  // Keep the trainer's buttons unique even for text queries piercing the shadow tree.
  panel.remove();
  attach(document.activeElement);
})();
