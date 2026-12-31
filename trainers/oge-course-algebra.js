/* Optional exploration and working notes. Native tasks, graders and progress remain authoritative. */
(function () {
  'use strict';
  const script = document.currentScript;
  const number = Number(script && script.dataset.ogeTask);
  const routes = {
    7: ['#mode-mar.active #marTask', '.taskline'],
    8: ['#view-mar.on #marGrid > .mtask:not([hidden])', '.expr'],
    10: ['#tab-mar.on #mar-root > .card', '.qtext,.task-text,.statement,.task'],
    12: ['#taskArea > .card', '.story'],
    14: ['#page-marathon.active #m-task > .card', '.task-text'],
    20: ['#body .qbox', '.prompt'],
    21: ['#content > .card', '.problem'],
    22: ['.panel:not(.hidden) .mode-host[data-mode="marathon"]', '.statement']
  };
  if (!routes[number] || /[?&]selftest=1(?:&|$)/.test(location.search)) return;
  const d = document, cards = new WeakMap(), buttonStates = new WeakMap(), labBuilders = new WeakMap();
  const shared = window.OgeCourseSharedMode === true;
  let serial = 0, scheduled = false;
  const node = (tag, text, cls) => { const e = d.createElement(tag); if (text !== undefined) e.textContent = text; if (cls) e.className = cls; return e; };
  const safe = fn => { try { return fn(); } catch (_) { return null; } };
  const clean = s => String(s || '').replace(/\s+/g, ' ').trim();
  const fmt = v => String(Number(Number(v).toFixed(6))).replace('.', ',');
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const id = () => 'oca-' + number + '-' + (++serial);
  function action(text, fn) { const b = node('button', text, 'oca-button'); b.type = 'button'; b.onclick = fn; return b; }
  function details(host, title) {
    const box = node('details', undefined, 'oca-details'), summary = node('summary', title);
    box.append(summary); host.append(box); return box;
  }
  function close(box, button) {
    const b = action(button ? 'Вернуться к заданию' : 'Свернуть это объяснение', () => {
      if (button) { box.hidden = true; button.setAttribute('aria-expanded', 'false'); button.textContent = 'Хочешь подсказку?'; button.focus(); }
      else { box.open = false; box.querySelector('summary').focus(); }
    });
    box.append(b);
  }
  function control(host, text, lo, hi, value, step, oninput) {
    const wrap = node('label', undefined, 'oca-control'), caption = node('span', text), input = node('input');
    const output = node('output'); input.type = 'range'; input.min = lo; input.max = hi; input.step = step || 1; input.value = value;
    input.id = id(); output.htmlFor = input.id; output.textContent = fmt(value);
    input.setAttribute('aria-label', text);
    input.oninput = () => { output.textContent = fmt(input.value); oninput(Number(input.value)); };
    wrap.append(caption, input, output); host.append(wrap); return input;
  }
  function fraction(n, den) { return '<span class="oca-fraction" role="math" aria-label="' + esc(n) + ' разделить на ' + esc(den) + '"><span>' + esc(n) + '</span><span>' + esc(den) + '</span></span>'; }
  function svgHost(host, label) {
    const wrap = node('div', undefined, 'oca-figure'); wrap.tabIndex = 0; wrap.setAttribute('aria-label', label + '. На узком экране рисунок можно прокрутить по горизонтали.');
    const svg = d.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('viewBox', '0 0 600 190'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', label); wrap.append(svg); host.append(wrap,node('p','Рисунок можно прокручивать влево и вправо.','oca-note')); return svg;
  }
  function numberLine(host) {
    host.append(node('p', 'Передвинь точки A и B. Какая точка правее? Какая дальше от нуля? Это отдельный опыт: числа в твоём задании остаются прежними.'));
    let a = -2, b = 1; const controls = node('div'); host.append(controls);
    const svg = svgHost(host, 'Две точки на координатной прямой'), out = node('p', undefined, 'oca-observation'); out.setAttribute('aria-live', 'polite'); host.append(out);
    const x = value => 300 + value * 55;
    function draw() {
      let s = '<path d="M45 112H555M546 106L555 112L546 118" fill="none" stroke="#293d32" stroke-width="2"/>';
      for (let k = -4; k <= 4; k++) s += '<path d="M' + x(k) + ' 106v12" stroke="#293d32"/><text x="' + x(k) + '" y="143" text-anchor="middle" font-size="19">' + k + '</text>';
      s += '<path d="M300 80H' + x(a) + '" stroke="#b56422" stroke-width="5"/><circle cx="' + x(a) + '" cy="112" r="7" fill="#216342"/><text x="' + x(a) + '" y="49" text-anchor="middle" font-size="21">A (' + fmt(a) + ')</text>';
      s += '<circle cx="' + x(b) + '" cy="112" r="6" fill="#265e9d"/><text x="' + x(b) + '" y="174" text-anchor="middle" font-size="21">B (' + fmt(b) + ')</text>';
      svg.innerHTML = s;
      out.textContent = (a === b ? 'Точки совпали: a = b.' : a > b ? 'A правее B: a > b.' : 'B правее A: a < b.') + ' Расстояние от A до нуля равно ' + fmt(Math.abs(a)) + ': |a| = ' + fmt(Math.abs(a)) + '.';
    }
    control(controls, 'Координата A', -4, 4, a, .25, v => { a = v; draw(); });
    control(controls, 'Координата B', -4, 4, b, .25, v => { b = v; draw(); }); draw();
  }
  function powers(host) {
    host.append(node('p', 'Измени показатели. Посчитай одинаковые множители и сравни две записи. Это опыт с отдельными числами.'));
    const modeLabel = node('label', 'Что исследуем? ', 'oca-control'), mode = node('select');
    for (const [value, label] of [['product','Произведение степеней'],['power','Степень степени'],['square','Квадрат и квадратный корень']]) { const option = node('option', label); option.value = value; mode.append(option); }
    modeLabel.append(mode); host.append(modeLabel);
    let n = 2, m = 3; const controls = node('div'); host.append(controls);
    const out = node('div', undefined, 'oca-observation'), visual = node('div', undefined, 'oca-factors'); host.append(out, visual);
    function draw() {
      const factors = k => Array.from({length:k}, () => '<span class="oca-factor">2</span>').join('<span>·</span>');
      if (mode.value === 'product') { out.innerHTML = '2<sup>' + n + '</sup> · 2<sup>' + m + '</sup> = 2<sup>' + (n + m) + '</sup>'; visual.innerHTML = factors(n) + '<b> · </b>' + factors(m); }
      else if (mode.value === 'power') { out.innerHTML = '(2<sup>' + n + '</sup>)<sup>' + m + '</sup> = 2<sup>' + (n*m) + '</sup>'; visual.innerHTML = Array.from({length:m}, () => '<span class="oca-factor-group">' + factors(n) + '</span>').join('<span>·</span>'); }
      else { out.textContent = 'Квадрат со стороной ' + n + ': ' + n + '² = ' + (n*n) + '. Значит, √' + (n*n) + ' = ' + n + '.'; visual.innerHTML = '<div class="oca-square" style="grid-template-columns:repeat(' + n + ',1fr)">' + '<span></span>'.repeat(n*n) + '</div>'; }
    }
    control(controls, 'Первый показатель (в опыте с квадратом — сторона)', 1, 4, n, 1, v => { n = v; draw(); });
    const second = control(controls, 'Второй показатель', 1, 4, m, 1, v => { m = v; draw(); });
    mode.onchange = () => { second.closest('label').hidden = mode.value === 'square'; draw(); }; draw();
  }
  function probability(host) {
    host.append(node('p', 'Каждая карточка — один равновозможный исход. Нажми на подходящие исходы: доля выделенных карточек и есть вероятность события. Числа этого опыта не подставляются в ответ задачи.'));
    const label = node('label', 'Модель исходов ', 'oca-control'), select = node('select');
    [['ten','10 равновозможных карточек'],['dice','Два броска игральной кости']].forEach(([value,text]) => { const o=node('option',text);o.value=value;select.append(o); }); label.append(select);host.append(label);
    const grid=node('div',undefined,'oca-outcomes'), scroll=node('div',undefined,'oca-outcome-scroll'), out=node('p',undefined,'oca-observation');out.setAttribute('aria-live','polite');scroll.tabIndex=0;scroll.setAttribute('role','region');scroll.setAttribute('aria-label','Исходы опыта: прокрутка влево и вправо');scroll.append(grid);host.append(scroll,node('p','Если крайние карточки не видны, прокрути карточки влево и вправо.','oca-note'),out);
    let marked=new Set();
    function result(){const total=select.value==='dice'?36:10;out.innerHTML='Подходит '+marked.size+' из '+total+'. P = '+fraction(marked.size,total)+'.';}
    function draw(){marked=new Set();grid.replaceChildren();grid.classList.toggle('oca-dice',select.value==='dice');const total=select.value==='dice'?36:10;
      for(let i=0;i<total;i++){const text=select.value==='dice'?(Math.floor(i/6)+1)+'; '+(i%6+1):String(i+1),b=action(text,()=>{marked.has(i)?marked.delete(i):marked.add(i);b.setAttribute('aria-pressed',String(marked.has(i)));result();});b.setAttribute('aria-label',select.value==='dice'?'Первый бросок '+(Math.floor(i/6)+1)+', второй '+(i%6+1):'Карточка '+text);b.setAttribute('aria-pressed','false');grid.append(b);}result();}
    select.onchange=draw;draw();const more=details(host,'Почему при двух бросках 36 исходов?');more.append(node('p','У каждого из шести результатов первого броска есть шесть возможных результатов второго. Пары (1; 2) и (2; 1) — разные исходы. При выборе предметов без возвращения состав оставшихся предметов меняется: это другой опыт, его разбираем в шагах твоей задачи.'));close(more);
  }
  function formula(host) {
    const task=safe(()=>cur);if(!task||!Array.isArray(task.letters))return;
    host.append(node('p','Найди в последнем предложении вопрос. Нажми на букву величины, которую нужно получить. Затем найди остальные буквы в данной формуле.'));
    const choices=node('div',undefined,'oca-choices'),fb=node('p',undefined,'oca-observation');fb.setAttribute('aria-live','polite');
    for(const [index,letter] of task.letters.entries()){const label=node('span');label.innerHTML=letter.lab||letter.n;const b=action(letter.n+' — '+clean(label.textContent).replace(/\s*\(это ищем\)/,''),()=>{choices.dataset.ocaChoice=String(index);fb.textContent=letter.n===task.target?'Да, ищем '+task.target+'. Для остальных величин перенеси числа и единицы из условия.':letter.n+' — другая величина. Снова прочитай, что требуется найти.';});choices.append(b);}
    host.append(choices,fb);const table=details(host,'Как аккуратно подставить числа?');table.append(node('p','Сначала выпиши обозначение, затем известное значение вместе с единицей. В одной формуле единицы должны согласовываться. Если нужная буква ещё не выражена, открой шаги решения ниже.'));close(table);
  }
  function sequence(host) {
    const task=safe(()=>window.__M.task);if(task&&task.hint1)host.append(node('p',task.hint1));
    host.append(node('p','Ниже отдельная последовательность. Меняй число членов и следи: между первым и n-м членами всегда n − 1 переходов.'));
    const label=node('label','Тип последовательности ','oca-control'), select=node('select');
    [['ap','Прибавляем одно число'],['gp','Умножаем на одно число']].forEach(([v,t])=>{const o=node('option',t);o.value=v;select.append(o);});select.value=task&&task.gp?'gp':'ap';label.append(select);host.append(label);
    let n=4, start=2, delta=2;const controls=node('div');host.append(controls);const svg=svgHost(host,'Последовательность и переходы между её членами'),out=node('p',undefined,'oca-observation');host.append(out);
    function draw(){const vals=Array.from({length:n},(_,i)=>select.value==='ap'?start+i*delta:start*Math.pow(delta,i));const min=Math.min(0,...vals),max=Math.max(1,...vals),span=max-min||1;let s='';for(let i=0;i<n;i++){const x=50+i*500/6,y=135-(vals[i]-min)/span*75;if(i){const px=50+(i-1)*500/6,py=135-(vals[i-1]-min)/span*75;s+='<path d="M'+px+' '+py+'L'+x+' '+y+'" stroke="#88a593" stroke-width="3"/>'; }s+='<circle cx="'+x+'" cy="'+y+'" r="6" fill="#216342"/><text x="'+x+'" y="'+(y-16)+'" text-anchor="middle" font-size="19">'+fmt(vals[i])+'</text><text x="'+x+'" y="172" text-anchor="middle" font-size="19">№'+(i+1)+'</text>'; }svg.innerHTML=s;out.textContent=n+' членов; '+(n-1)+' переходов. '+(select.value==='ap'?'При каждом переходе прибавляем ':'При каждом переходе умножаем на ')+fmt(delta)+'.';}
    control(controls,'Количество членов n',1,7,n,1,v=>{n=v;draw();});control(controls,'Первый член',1,4,start,1,v=>{start=v;draw();});control(controls,'Число для каждого перехода',1,3,delta,1,v=>{delta=v;draw();});select.onchange=draw;draw();
  }
  function equality(host) {
    host.append(node('p','Отдельный опыт: выполни одно действие с обеими частями равенства 3 + 2 = 5. Равенство сохранится. В своём решении указывай, какое действие выполняешь.'));
    let add=0;const out=node('p',undefined,'oca-observation');control(host,'Прибавить к обеим частям',-5,5,0,1,v=>{add=v;draw();});host.append(out);
    function draw(){out.textContent='(3 + 2) '+(add<0?'− '+Math.abs(add):'+ '+add)+' = 5 '+(add<0?'− '+Math.abs(add):'+ '+add)+'; обе части равны '+(5+add)+'.';}draw();
    const more=details(host,'А что меняется у неравенства?');let factor=-1;const example=node('p',undefined,'oca-observation');control(more,'Умножить обе части 2 < 5 на число',-3,3,-1,1,v=>{factor=v;ineq();});more.append(example);
    function ineq(){example.textContent=factor===0?'При умножении на 0 получаем 0 = 0 и теряем исходное сравнение. Так решать неравенство нельзя.':fmt(2*factor)+(factor<0?' > ':' < ')+fmt(5*factor)+(factor<0?'. Отрицательный множитель меняет знак неравенства.':'. Положительный множитель сохраняет знак.');}ineq();close(more);
  }
  const labs={7:['Как читать точки на прямой?',numberLine],8:['Почему так работают степени и корни?',powers],10:['Что считать подходящими исходами?',probability],12:['Какую букву здесь нужно найти?',formula],14:['Почему переходов на один меньше?',sequence],20:['Что можно делать с обеими частями?',equality]};
  function addLab(panel) {
    if(panel.querySelector(':scope > .oca-exploration'))return;
    const cfg=labs[number];if(!cfg)return;
    const holder=node('div',undefined,'oca-exploration oca-owned'),box=details(holder,cfg[0]);let built=false;
    const build=()=>{if(!built){built=true;cfg[1](box);close(box);}};
    labBuilders.set(holder,build);box.addEventListener('toggle',()=>{if(box.open)build();});panel.prepend(holder);
  }
  function addReference(panel) {
    if(panel.querySelector(':scope > .oca-reference')||!window.OgeCourseReference)return;
    const lineType=number===7?safe(()=>typeOf(BANK[marIdx])):'';
    const pages=number===7&&String(lineType).includes('root')?[4]:number===8?[3,4]:[14,20,22].includes(number)?[3]:[];if(!pages.length)return;
    const host=node('div',undefined,'oca-reference oca-owned');panel.append(host);window.OgeCourseReference.sheetCards(host,[],{pages});
  }
  function makeReversible(card,button) {
    if(buttonStates.has(button)){button.disabled=false;return buttonStates.get(button).panel;}
    const original=button.onclick;if(typeof original!=='function')return null;
    const panel=node('section',undefined,'oca-help minimal-hint-panel oca-owned');panel.id=id();panel.hidden=true;panel.setAttribute('aria-label','Помощь к текущему заданию');button.after(panel);button.setAttribute('aria-controls',panel.id);
    const info=node('p',number===14?'Сначала можно исследовать последовательность. Для решения этой же задачи открой шаги ниже.':'Сначала исследуй прямую, затем вернись к выбору ответа или открой шаги этой задачи.');panel.append(info);
    let begun=false;
    const start=action('Разобрать эту задачу по шагам',()=>{
      if(begun)return;begun=true;
      original.call(button);button.disabled=false;button.setAttribute('aria-expanded','true');button.textContent='Убрать подсказку';
      const native=number===14?card.querySelector('#m-after > .minimal-hint-panel'):[...card.querySelectorAll('.minimal-hint-panel')].find(n=>n!==panel&&!n.closest('.oca-exploration'));
      if(native)panel.insertBefore(native,back);start.disabled=true;start.textContent='Шаги решения открыты ниже';
      if(number===14){info.textContent='Идём по шагам этой задачи. Введённый основной ответ сохранён; проверка выполняется в шагах. Панель можно закрыть и открыть снова.';}
    });panel.append(start);const back=action('Вернуться к заданию',()=>{panel.hidden=true;button.setAttribute('aria-expanded','false');button.textContent='Хочешь подсказку?';button.focus();});panel.append(back);
    button.onclick=()=>{panel.hidden=!panel.hidden;button.setAttribute('aria-expanded',String(!panel.hidden));button.textContent=panel.hidden?'Хочешь подсказку?':'Убрать подсказку';};
    buttonStates.set(button,{panel});return panel;
  }
  function helpPanel(card) {
    if(number===7||number===14){const b=card.querySelector(number===14?'#m-solve':'button.minimal-hint');return b?makeReversible(card,b):null;}
    return card.querySelector('.minimal-hint-panel,.minimal-help');
  }
  function syncHelp(card,panel) {
    const button=(panel.id&&card.querySelector('button[aria-controls="'+panel.id+'"]'))||card.querySelector('.bs,button.minimal-hint,.minimal-hint > button');
    if(!button)return;
    if(!panel.id)panel.id=id();
    const open=String(!panel.hidden),title=panel.hidden?'Хочешь подсказку?':'Убрать подсказку';
    if(button.getAttribute('aria-controls')!==panel.id)button.setAttribute('aria-controls',panel.id);
    if(button.getAttribute('aria-expanded')!==open)button.setAttribute('aria-expanded',open);
    if(button.textContent!==title)button.textContent=title;
    if(number>=20){const row=button.closest('div.minimal-hint'),notes=card.querySelector('.oca-work');if(row&&notes&&row.nextElementSibling!==notes)row.after(notes);}
  }
  function readableNativeModels(card,panel) {
    if(number===7){
      for(const wrap of card.querySelectorAll('.svgbox')){
        const svg=wrap.querySelector('svg');if(!svg||wrap.dataset.ocaReadable)continue;
        const view=String(svg.getAttribute('viewBox')||'').split(/\s+/).map(Number);if(!(view[2]>0&&view[3]>0))continue;
        wrap.dataset.ocaReadable='1';wrap.classList.add('oca-native-line');wrap.tabIndex=0;wrap.setAttribute('role','region');wrap.setAttribute('aria-label','Координатная прямая: прокрутка влево и вправо');
        svg.style.setProperty('--oca-line-width',Math.ceil(view[2]*1.6)+'px');svg.style.setProperty('--oca-line-height',Math.ceil(view[3]*1.6)+'px');
        wrap.after(node('p','Координатную прямую можно прокручивать влево и вправо.','oca-line-note oca-note'));
      }
    }
    if(number===21&&panel){
      const models=panel.querySelectorAll('.vizcard');
      if(models.length&&!panel.querySelector('.oca-assisted-notice'))panel.prepend(node('p','В модели есть промежуточные результаты. Решение с этой подсказкой не считается самостоятельным.','oca-assisted-notice oca-note'));
      for(const caption of panel.querySelectorAll('.vizsub')){const text=caption.textContent.replace(/\s*Встреча через\s+[^.]+\s+ч\./,'');if(caption.textContent!==text)caption.textContent=text;}
      for(const caption of panel.querySelectorAll('.vcap'))if(/^Двигай ползунок к /.test(caption.textContent))caption.textContent='Двигай ползунок времени. В какой момент участники встретятся?';
      if(!card.dataset.ocaModelListener){card.dataset.ocaModelListener='1';card.addEventListener('input',()=>readableNativeModels(card,helpPanel(card)));}
    }
    if(number===22&&panel){
      for(const graph of panel.querySelectorAll('.gview')){const badge=graph.querySelector('.badge-t2');if(!badge)continue;let count=graph.querySelector('.oca-graph-count');if(!count){count=node('p',undefined,'oca-graph-count oca-observation');count.setAttribute('aria-live','polite');graph.append(count);}const text='Общих точек сейчас: '+badge.textContent+'.';if(count.textContent!==text)count.textContent=text;}
    }
  }
  // In the personal notebook, help with the current method is separate from
  // the native answer and score. Each short transfer has its own numbers.
  const personalWriting = number >= 20 && !shared && window.self === window.top && (() => {
    const query = new URLSearchParams(location.search);
    return query.get('mode') !== 'exam' && !query.has('learning') && !query.has('groupLesson')
      && !['mirror','managed','embed','embedded'].some(name=>query.get(name)==='1');
  })();
  function lesson(first, reason, check, question, answer, proof) {
    return {first, reason, check, question, answer, proof};
  }
  function writtenLessons() {
    if (!personalWriting) return {};
    if (number === 20) return {
      A: lesson(
        'Что можно найти сразу, даже если a и b по отдельности неизвестны?',
        'Запиши, что знаменатель отличен от нуля. Умножь на него обе части. Сравни коэффициенты при a и b с теми, что стоят в искомом выражении.',
        'Проверь знак при переносе слагаемых и прибавь свободный член именно из вопроса.',
        'Известно, что ' + fraction('2a − b + 3', 'a + b − 3') + ' = 3. Найди a + 4b + 2.', 14,
        'При a + b − 3 ≠ 0 получаем 2a − b + 3 = 3a + 3b − 9. Поэтому a + 4b = 12 и a + 4b + 2 = 14. Проверка на одной допустимой паре, например (12; 0), подтверждает расчёт. Само равенство доказано для всех допустимых пар.'),
      B1: lesson(
        'Какая скобка повторится, если сгруппировать члены попарно?',
        'Перенеси всё влево. Из первых двух членов вынеси x², из оставшихся — число с подходящим знаком. Получишь произведение, равное нулю.',
        'Приравняй к нулю каждый множитель по очереди. Совпавший корень запиши один раз.',
        'Найди сумму различных корней уравнения x³ + 3x² = 4x + 12.', -3,
        'x²(x + 3) − 4(x + 3) = 0. Отсюда (x + 3)(x − 2)(x + 2) = 0. Корни −3, 2 и −2 дают в сумме −3. Деление на x + 3 потеряло бы корень −3.'),
      B2: lesson(
        'При каких x существует квадратный корень в условии?',
        'Запиши неравенство для подкоренного выражения. На этой области можно вычесть одинаковый корень из обеих частей без возведения в квадрат.',
        'Каждое найденное число подставь под исходный корень. Ноль допустим, отрицательное число — нет.',
        'Реши x² − x + √(2 − x) = 6 + √(2 − x). Введи допустимый корень.', -2,
        'Область определения задаёт x ≤ 2. Здесь x² − x − 6 = 0, то есть (x − 3)(x + 2) = 0. Число 3 исключаем, а при x = −2 обе части равны 8.'),
      product: lesson(
        'Можно ли делить обе части на общую скобку?',
        'Сначала проверь, когда она равна нулю. Чтобы сохранить такой корень, перенеси всё в одну сторону и вынеси общий множитель.',
        'Проверь каждое значение в исходном уравнении, включая ноль общего множителя.',
        'Сколько различных корней у уравнения (x − 2)(x + 1)² = 4(x + 1)?', 3,
        'Вынесем x + 1. Получится (x + 1)(x² − x − 6) = 0, то есть (x + 1)(x − 3)(x + 2) = 0. Три различных корня — −1, 3 и −2.'),
      squares: lesson(
        'Как могут два неотрицательных числа дать в сумме ноль?',
        'Каждое должно равняться нулю. Поэтому два уравнения для выражений в скобках должны выполняться одновременно.',
        'Подставь каждый кандидат в обе скобки. Для суммы квадратов нужны общие корни.',
        'Реши (x² − 9)² + (x − 3)² = 0.', 3,
        'Из первого квадрата получаем x = 3 или x = −3. Из второго следует x = 3. Только при x = 3 оба слагаемых равны нулю.'),
      B5: lesson(
        'Какое выражение встречается и само по себе, и в квадрате?',
        'Исключи нули знаменателя. Обозначь обратную величину буквой t и реши квадратное уравнение. Можно также умножить на квадрат ненулевого знаменателя.',
        'Вернись от t к x. Если знаменатель содержит разность, учти сдвиг. Проверь ограничения.',
        'Найди больший корень уравнения ' + fraction('1','(x − 1)²') + ' − ' + fraction('3','x − 1') + ' + 2 = 0.', 2,
        'Допустимы x ≠ 1. При t = ' + fraction('1','x − 1') + ' получаем (t − 1)(t − 2) = 0. Значит, x = 2 или x = 1,5. Оба корня допустимы. Больший равен 2.'),
      BIQ: lesson(
        'Какую повторяющуюся скобку удобно обозначить одной буквой?',
        'Замена сводит уравнение четвёртой степени к квадратному. Для каждого значения новой переменной отдельно реши уравнение относительно x.',
        'Проверь, что в ответ попали значения x и что рассмотрены все значения новой переменной.',
        'Найди наибольший корень уравнения (x² − x)² − 8(x² − x) + 12 = 0.', 3,
        'Положим u = x² − x. Тогда (u − 2)(u − 6) = 0. При u = 2 имеем x = −1 или 2. При u = 6 получаем x = −2 или 3. Наибольший корень равен 3.'),
      SQ: lesson(
        'Какие два числа могут иметь одинаковые квадраты?',
        'Они равны или противоположны. Те же два случая получаются, если перенести всё влево и разложить разность квадратов.',
        'Рассмотри оба знака. Если одна ветвь не даёт действительных корней, поясни почему.',
        'Сколько различных действительных корней уравнения x⁴ = (3x − 2)²?', 4,
        'При x² = 3x − 2 корни равны 1 и 2. При x² = 2 − 3x получаем x² + 3x − 2 = 0, D = 17. У этого уравнения два разных корня. Ни 1, ни 2 ему не подходят. Всего четыре корня.'),
      POW: lesson(
        'Что останется в скобках, если вынести меньшую степень?',
        'Вынеси общий ненулевой множитель из всего числителя. После этого сокращай множители числителя и знаменателя.',
        'Подставь небольшое допустимое n в исходную дробь и сравни с результатом. Такая проверка дополняет общее доказательство.',
        'При натуральном n найди ' + fraction('3ⁿ⁺² − 3ⁿ','2 · 3ⁿ') + '.', 4,
        'Числитель равен 3ⁿ · (9 − 1). Сократим на 3ⁿ, это число положительно. Получится 8 ÷ 2 = 4 при любом натуральном n.'),
      addition: lesson(
        'Как исключить y одним действием?',
        'Коэффициенты при y противоположны. Сложи уравнения и сохрани одно исходное, чтобы затем найти y для каждого x.',
        'Подставь каждую пару в обе строки системы. Если x² положителен, проверь оба знака x.',
        'Дано x² + y = 5 и 2x² − y = 7. Найди y.', 1,
        'Сложение даёт 3x² = 12. Значит, x = 2 или x = −2. В обоих случаях y = 5 − 4 = 1. Во втором уравнении получаем 8 − 1 = 7.'),
      substitution: lesson(
        'Что можно приравнять, если в обеих строках уже выражен y?',
        'Приравняй два выражения для y. Найди все x, затем по более простой формуле вычисли соответствующие y.',
        'К каждому x подбери его собственный y. Проверь пары в обеих строках.',
        'Дано y = x² − 2x и y = x + 4. Найди y в паре с меньшим x.', 3,
        'Из x² − 2x = x + 4 получаем (x − 4)(x + 1) = 0. Решения системы — (4; 8) и (−1; 3). При меньшем x значение y равно 3.'),
      multiple: lesson(
        'Во сколько раз изменились оба коэффициента при квадратах?',
        'Вырази левую часть второго уравнения через левую часть первого. Подстановка известного значения даёт уравнение с одним неизвестным.',
        'После нахождения x проверь все возможные знаки y в обеих строках.',
        'Если x² + 2y² = 11 и 3x² + 6y² = 11x, найди x.', 3,
        'Утроим первое равенство. Левые части совпадут, поэтому 11x = 33 и x = 3. Из 9 + 2y² = 11 получаем y = 1 или y = −1. Обе пары подходят.'),
      radical: lesson(
        'Какой общий множитель виден после переноса правой части?',
        'Обозначь повторяющуюся разность через u. Разложи левую часть на множители и определи, где их знаки различны.',
        'Вернись от u к x. Граничные точки проверь подстановкой в строгое неравенство.',
        'Сколько целых решений у неравенства (x − 1)² < √6 · (x − 1)?', 2,
        'При u = x − 1 получаем u(u − √6) < 0. Отсюда 0 < u < √6. Так как 2 < √6 < 3, подходят u = 1 и 2, то есть x = 2 и 3.'),
      denominator: lesson(
        'Какого знака должен быть знаменатель при отрицательном числителе?',
        'Дробь не равна нулю. Чтобы она была положительной, знаменатель тоже должен быть отрицательным. Не умножай на него, пока знак неизвестен.',
        'Исключи нули знаменателя даже при знаке ≥. Проверь число из полученного промежутка.',
        'Сколько целых решений у неравенства ' + fraction('−2','(x − 1)² − 5') + ' ≥ 0?', 5,
        'Нужен отрицательный знаменатель, значит (x − 1)² < 5. Целые значения x − 1 равны −2, −1, 0, 1, 2. Получаем пять решений.'),
      DR: lesson(
        'Может ли дробь с постоянным ненулевым числителем обратиться в ноль?',
        'Для положительной дроби со знаком минус в числителе нужен отрицательный знаменатель. Найди корни знаменателя и исследуй его знак.',
        'Нули знаменателя исключены. Для проверки возьми по одному числу между корнями и за ними.',
        'Сколько целых решений у неравенства ' + fraction('−3','x² − x − 6') + ' ≥ 0?', 4,
        'Знаменатель (x − 3)(x + 2) отрицателен при −2 < x < 3. На концах дробь не определена. Подходят −1, 0, 1 и 2.'),
      QI: lesson(
        'Стоит ли ноль справа от знака неравенства?',
        'Сначала перенеси всё влево. Найди нули получившегося трёхчлена. Определи его знак пробной точкой или по направлению ветвей параболы.',
        'Записывай границы от меньшей к большей. При строгом знаке сами корни не подходят.',
        'Сколько целых решений у неравенства (x − 1)(x + 2) < 4?', 4,
        'Получим x² + x − 6 < 0, то есть (x − 2)(x + 3) < 0. Между −3 и 2 лежат четыре целых числа — −2, −1, 0 и 1.'),
      DS: lesson(
        'Как избежать раскрытия двух квадратов?',
        'Перенеси правую часть влево. Разность квадратов равна произведению разности и суммы оснований. По знакам множителей определи нужные промежутки.',
        'В этих заданиях знак нестрогий. Равенство допустимо, поэтому конечные границы включены. У бесконечности скобка круглая.',
        'Сколько целых решений у неравенства (2x − 1)² ≤ (x + 2)²?', 4,
        'Получим (x − 3)(3x + 1) ≤ 0. Решение от −' + fraction('1','3') + ' до 3 включительно. Подходят 0, 1, 2 и 3. При x = 3 обе части равны 25.'),
      SYM: lesson(
        'Что получится, если прибавить и вычесть удвоенное произведение xy?',
        'Найди (x + y)² и (x − y)². Перебери знаки суммы и разности. Для каждой комбинации сложи и вычти эти два линейных равенства.',
        'Замена x и y местами сохраняет систему. Проверь, что учтены обе перестановки и одновременная смена знаков.',
        'При x² + y² = 13 и xy = 6 найди наибольшее возможное значение x + y.', 5,
        'Имеем (x + y)² = 13 + 2 · 6 = 25. Значит, x + y равно 5 или −5. Сумма 5 достижима при x = 2 и y = 3, так что это максимум.')
    };
    if (number === 21) return {
      t1: lesson(
        'Что у велосипедистов одинаково к моменту встречи?',
        'От старта прошло одно и то же время. Можно взять за x одно из расстояний и сравнить времена с учётом остановки. Другой способ — обозначить через t время до встречи и сложить расстояния.',
        'Сложи оба пути. Их сумма должна равняться расстоянию между городами. Остановку учитывай только у первого велосипедиста.',
        'Два велосипедиста выехали одновременно навстречу друг другу. Первый ехал из A со скоростью 24 км/ч, второй из B со скоростью 12 км/ч. Между городами 132 км. Первый до встречи отдыхал 30 минут. На каком расстоянии от A они встретились? Введи число километров.', 84,
        'Пусть t — время до встречи в часах. Первый ехал t − 0,5 часа. Из 24(t − 0,5) + 12t = 132 получаем 36t = 144, t = 4. От A до встречи 24 · 3,5 = 84 км. Проверим, вычтя путь второго из общего. Получаем 132 − 12 · 4 = 84 км.'),
      t2: lesson(
        'Почему на обратном пути можно ехать быстрее, но затратить столько же времени?',
        'Запиши для каждого направления время движения как расстояние, делённое на скорость. Только к обратному времени прибавь остановку и приравняй полные времена.',
        'Исключи неположительную скорость. Проверь, для какого направления требуется ответ.',
        'Туда велосипедист ехал 60 км со скоростью 15 км/ч. Обратно по той же дороге он ехал 20 км/ч. Сколько минут длилась остановка на обратном пути, если общее время в каждом направлении одинаково?', 60,
        'Туда он ехал 60 ÷ 15 = 4 ч, обратно был в движении 60 ÷ 20 = 3 ч. Разность составляет 1 ч, или 60 минут. Проверка даёт 3 + 1 = 4 ч.'),
      t3: lesson(
        'Кто из двух участников провёл в пути больше времени?',
        'Расстояние одинаковое. Разность «время медленного минус время быстрого» положительна и равна разнице во времени прибытия.',
        'Подставь обе скорости. Они положительны, а участник с большей скоростью приезжает раньше.',
        'Двое одновременно выехали на дистанцию 120 км. Первый ехал на 10 км/ч быстрее второго и закончил путь на час раньше. С какой скоростью в км/ч ехал второй?', 30,
        'Пусть скорость второго равна x км/ч, x > 0. Тогда ' + fraction('120','x') + ' − ' + fraction('120','x + 10') + ' = 1. Отсюда (x − 30)(x + 40) = 0. Подходит 30. Проверка даёт 4 − 3 = 1 ч.'),
      t4: lesson(
        'Нужно ли знать всю длину маршрута, если указаны половины пути?',
        'Обозначь половину пути через S. Сравни время первого на всём пути 2S с суммой времён второго на участках по S. Положительное S можно сократить.',
        'Проверь все ограничения на скорость из условия. Среднее арифметическое скоростей подходит при равных временах, а здесь равны пути.',
        'Два автомобиля одновременно выехали по одному маршруту, ехали без остановок и вместе прибыли. Первый ехал равномерно, второй прошёл половины пути со скоростями 40 и 60 км/ч. Найди скорость первого в км/ч.', 48,
        'Каждую половину можно принять за 120 км, так как длина сокращается в равенстве времён. Второй затратил 3 + 2 = 5 ч на 240 км. Скорость первого равна 240 ÷ 5 = 48 км/ч.'),
      t5: lesson(
        'Как выразить длину одного круга через движение каждого бегуна?',
        'К пути первого за час прибавь остаток до финиша круга. Второй закончил круг раньше, поэтому из часа вычти указанное время. Две записи длины круга равны.',
        'Переведи минуты в часы. Подставь скорости и сравни длину круга, полученную двумя способами.',
        'Бегуны стартовали одновременно. Через час первому осталось 2 км до конца круга. Второй бежит на 6 км/ч быстрее и закончил круг 15 минут назад. Найди скорость первого в км/ч.', 10,
        'Пусть первый бежит со скоростью x км/ч. Длина круга равна x + 2 км и 0,75(x + 6) км. Из равенства получаем 0,25x = 2,5, значит x = 10. Проверка даёт 12 км в обоих случаях.'),
      t6: lesson(
        'Какие скорости измерены относительно берега, а какие — относительно воды?',
        'Обозначь собственную скорость через v, скорость течения через u. Вниз по реке скорость v + u, вверх v − u. Для каждого участка отдельно запиши время. Плот движется со скоростью течения.',
        'При движении против течения нужно v > u. Учти стоянку или задержку старта, если она есть в условии.',
        'Лодка прошла 24 км по течению и столько же обратно за 5 часов. Скорость течения 2 км/ч. Найди скорость лодки в стоячей воде в км/ч.', 10,
        'Пусть v > 2 — собственная скорость в км/ч. Тогда ' + fraction('24','v + 2') + ' + ' + fraction('24','v − 2') + ' = 5. Получаем (v − 10)(5v + 2) = 0. Подходит 10. Проверка даёт 24 ÷ 12 + 24 ÷ 8 = 5 ч.'),
      t7: lesson(
        'Какой путь проходит поезд относительно пешехода от первого вагона до последнего?',
        'Относительно пешехода поезд сдвигается на свою длину. При движении навстречу скорости складываются, при попутном движении из большей скорости вычитается меньшая.',
        'Чтобы умножать на секунды, переведи км/ч в м/с делением на 3,6. Вопрос требует метры.',
        'Поезд едет со скоростью 76 км/ч и за 15 секунд полностью обгоняет пешехода, идущего со скоростью 4 км/ч в том же направлении. Какова длина поезда в метрах?', 300,
        'Относительная скорость равна 76 − 4 = 72 км/ч, или 20 м/с. За 15 с относительно пешехода поезд проходит свою длину 20 · 15 = 300 м.'),
      t8: lesson(
        'Что нужно сложить, чтобы учесть разные скорости на участках?',
        'Сложи пройденные расстояния и отдельно времена движения. Средняя скорость — отношение всего пути ко всему времени. Так учитывается продолжительность каждого участка.',
        'Средняя скорость лежит между наименьшей и наибольшей. Умножь её на полное время и сравни с длиной маршрута.',
        'Первые 90 км автомобиль прошёл со скоростью 45 км/ч, следующие 60 км — со скоростью 60 км/ч. Найди среднюю скорость в км/ч.', 50,
        'Время равно 90 ÷ 45 + 60 ÷ 60 = 3 ч. Общий путь 90 + 60 = 150 км. Значит, средняя скорость равна 150 ÷ 3 = 50 км/ч. Простое среднее дало бы 52,5 км/ч, но время движения на участках разное.'),
      t9: lesson(
        'Как связать производительность, объём работы и время?',
        'Раздели общий объём на каждую производительность. Из большего времени вычти меньшее. Быстрее справляется тот, чья производительность выше.',
        'Проверь обе производительности и разность времён. Впиши результат для того участника, о котором спрашивают.',
        'Одну ёмкость можно наполнить через первую трубу за 6 минут, через вторую — за 4 минуты. Вторая пропускает на 5 л/мин больше первой. Найди объём ёмкости в литрах.', 60,
        'Пусть первая труба пропускает x литров в минуту. Тогда 6x = 4(x + 5). Отсюда x = 10. Объём 6 · 10 = 60 л. Проверка для второй трубы даёт 4 · 15 = 60 л.'),
      t10: lesson(
        'Масса какого вещества сохраняется при сушке?',
        'Уходит только вода. Вычти долю воды из 100 % для каждого состояния. Приравняй массы сухого вещества до и после сушки.',
        'Сушёные фрукты легче свежих. Проверь произведение массы на долю сухого вещества в обоих случаях.',
        'Яблоки массой 30 кг содержат 80 % воды. После сушки в них осталось 25 % воды. Найди массу сушёных яблок в килограммах.', 8,
        'Сухого вещества 30 · 0,2 = 6 кг. После сушки это 75 % массы, поэтому 0,75x = 6. Масса равна 8 кг. Проверка даёт 8 · 0,75 = 6 кг.'),
      t11: lesson(
        'Чем отличается смешивание всего содержимого сосудов от смешивания равных порций?',
        'Сначала вырази массу вещества через массу раствора и долю. Запиши два баланса. Для равных порций концентрация смеси равна среднему арифметическому двух концентраций.',
        'Концентрация в процентах и масса в килограммах — разные величины. Для массы умножь массу раствора на долю вещества.',
        'В первом сосуде 2 кг раствора, во втором 6 кг. При полном смешивании получаем концентрацию 15 %, при смешивании равных масс — 20 %. Найди концентрацию первого раствора в процентах.', 30,
        'Пусть a и b — концентрации в процентах. Тогда 2a + 6b = 8 · 15 и a + b = 40. Вычитая удвоенное второе равенство из первого, получим 4b = 40. Отсюда b = 10, a = 30. Проверка даёт 0,6 + 0,6 = 1,2 кг вещества в 8 кг смеси.')
    };
    return {
      parline: lesson(
        'Какую из формул применять на самой границе?',
        'Отметь конец каждой части. При знаке равенства точка на графике есть. Отдельно проверь высоты концов и вершины, если она принадлежит своей части параболы.',
        'Для каждой высоты посчитай разные точки. Включай только корни, которые лежат на нужной части графика.',
        'При x ≤ 1 задано y = x², а при x > 1 задано y = x − 2. Сколько общих точек у этого графика с прямой y = 1?', 3,
        'На первой части x² = 1 даёт x = −1 и x = 1. Оба числа подходят. На второй части x − 2 = 1 даёт x = 3. Получили три разные точки.'),
      parhyp: lesson(
        'Какая часть параболы и какая ветвь гиперболы входят в график?',
        'Ограничь каждый график своим промежутком. Отметь высоты на стыке, горизонтальную асимптоту и вершину, если она на нужной части. Проверь эти уровни и промежутки между ними.',
        'На высоте горизонтальной асимптоты гипербола не даёт точек. Параболу проверь отдельно.',
        'При x ≤ 1 задано y = x², при x > 1 задано y = ' + fraction('1','x') + '. Сколько общих точек у графика с прямой y = 1?', 2,
        'Из x² = 1 получаем x = −1 и x = 1. Для второй формулы равенство достигается только при x = 1, но условие x > 1 исключает его. Итого две точки.'),
      absquad: lesson(
        'Как изменится часть параболы ниже оси Ox после взятия модуля?',
        'Отрази только эту часть вверх. Другой способ для m > 0 — решить два уравнения, приравняв выражение под модулем к m и к −m.',
        'При m = 0 два уравнения совпадают. Вершина при касании даёт одну точку.',
        'Сколько общих точек у графика y = |x² − 4| и прямой y = 4?', 3,
        'Из x² − 4 = 4 получаем два корня ±√8. Из x² − 4 = −4 получаем только x = 0. Итого три точки.'),
      xabsx: lesson(
        'Как раскрывается |x| по разные стороны нуля?',
        'Для x < 0 произведение x|x| равно −x², при x ≥ 0 оно равно x². Примени те же два случая ко всем слагаемым с модулем.',
        'Проверь знак каждого найденного x. Точка при x = 0 принадлежит графику только один раз.',
        'Сколько общих точек у графика y = x|x| − 2x и оси Ox?', 3,
        'При x ≥ 0 получаем x(x − 2) = 0, подходят 0 и 2. При x < 0 имеем −x(x + 2) = 0, подходит −2. Всего три точки.'),
      sqminuslin: lesson(
        'Где меняет знак линейное выражение под модулем?',
        'Найди его ноль. Слева и справа получатся разные параболы. Сохрани внешний минус перед модулем, когда будешь раскрывать скобки.',
        'Проверь границу в исходной формуле и оставь у каждой параболы только свою часть.',
        'Сколько общих точек у графика y = x² − |2x + 3| и оси Ox?', 2,
        'При x ≥ −1,5 решаем x² − 2x − 3 = 0. Подходят −1 и 3. При x < −1,5 получаем x² + 2x + 3 = 0, у него D = −8. Итого две точки.'),
      alinplusquad: lesson(
        'Какие слагаемые меняются при раскрытии модуля?',
        'Найди ноль подмодульного выражения и раскрой модуль в каждом промежутке. Остальную часть формулы сохрани. Вершины проверяй с учётом ограничений на x.',
        'Для каждой ветви найди ординату на границе. В точке стыка обе формулы дают одно значение.',
        'Сколько общих точек у графика y = 2|x + 1| + x² и прямой y = 1?', 1,
        'При x ≥ −1 уравнение равносильно (x + 1)² = 0. При x < −1 из x² − 2x − 3 = 0 получаем кандидатов −1 и 3, но оба вне этого промежутка. Остаётся одна точка (−1; 1).'),
      inv_kx: lesson(
        'Какие значения x исключены ещё до сокращения дроби?',
        'Сохрани все запреты. После сокращения исследуй пересечение гиперболы и прямой через начало координат. При положительном k у полной гиперболы две симметричные точки. Одна из них может оказаться выколотой.',
        'Проверь наклон прямой через выколотую точку. Убедись, что вторая точка остаётся.',
        'На графике y = ' + fraction('1','x') + ' выколота точка с x = 0,5. При каком k прямая y = kx пересекает график ровно один раз?', 4,
        'До удаления точки получаем kx² = 1. При k ≤ 0 решений нет, при k > 0 их два. Для одной точки нужно исключить корень 0,5. Тогда k · 0,25 = 1 и k = 4. Второй корень −0,5 допустим.'),
      shift_m: lesson(
        'Какие горизонтальные прямые могут не встретить график?',
        'Выпиши запреты до сокращения. Проверь уровень горизонтальной асимптоты, затем высоту удалённой точки. На остальных уровнях полная гипербола даёт по одной точке.',
        'В ответ нужны значения y. Абсциссу выколотой точки сначала подставь в сокращённую формулу.',
        'На графике y = 3 − ' + fraction('1','x') + ' выколота точка при x = −1. Найди сумму всех значений m, при которых прямая y = m не пересекает график.', 7,
        'Высота 3 недостижима, так как обратная величина не равна нулю. Высота выколотой точки равна 4. При каждом другом m уравнение даёт один допустимый x. Искомая сумма 3 + 4 = 7.'),
      parab_kx: lesson(
        'Как у прямой и параболы с выколотой точкой может остаться одно пересечение?',
        'Рассмотри два случая. Прямая касается параболы в допустимой точке или пересекает полную параболу дважды, причём одна точка выколота.',
        'При D = 0 проверь допустимость корня. Для прямой через удалённую точку проверь, что второй корень отличается от исключённого.',
        'На графике y = −x² − 4 выколота точка при x = 1. Найди сумму всех k, для которых y = kx даёт одно пересечение.', -5,
        'Из x² + kx + 4 = 0 при D = 0 получаем k = ±4, оба касания допустимы. Прямая через удалённую точку имеет k = −5, её второй корень равен 4. Других случаев нет. Сумма равна −5.')
    };
  }
  const guides = writtenLessons(), notebooks = new WeakMap();
  function lessonKey(card) {
    if (!personalWriting || !card.querySelector('.minimal-help')) return null;
    if (number === 21) {
      const chip = d.querySelector('#rail [data-idx][data-on="1"]');
      return chip && 't' + (Number(chip.dataset.idx) + 1);
    }
    if (number === 22) {
      const p = card.__problem;
      return p?.kind === 'piecewise' ? p.variant || 'parline' : p?.sub;
    }
    const topic = Number(d.querySelector('#picker .mcard.on .mnum')?.textContent.match(/(\d+)\s*$/)?.[1]);
    const prompt = statementOf(card).textContent;
    switch (topic) {
      case 4: return card.querySelector(':scope > div:not(.minimal-hint) .rootrow') ? 'product' : 'squares';
      case 9: {
        const line = statementOf(card).querySelector('.slines > span')?.textContent || '';
        return /=\s*y/.test(line) ? 'substitution' : /y[²2]/.test(line) ? 'multiple' : 'addition';
      }
      case 10: return /≥/.test(prompt) ? 'denominator' : 'radical';
      case 12: return /[≤≥]/.test(prompt) ? 'DS' : 'QI';
      default: return ({1:'A',2:'B1',3:'B2',5:'B5',6:'BIQ',7:'SQ',8:'POW',11:'DR',13:'SYM'})[topic];
    }
  }
  function howToEnter(answer, key) {
    if (number === 21) {
      if (key === 't11') return 'Два ответа по очереди. В поле а) введи число процентов, например 35. В поле б) — массу, например 2,4. Нажми «Проверить» у каждого числа. Единицы уже указаны.';
      return 'Введи только число, например 12 или 2,5. Единицу рядом с полем писать не нужно.' +
        (answer.querySelector('.fx') ? ' Для точной дроби нажми «дробью». Числитель вводи сверху.' : '');
    }
    if (number === 22) {
      const help = answer.querySelectorAll('.ab-add').length > 1
        ? 'Для двух отдельных чисел нажми «+ отдельное значение» дважды. Например, −2 и 3 вводи в разные строки. Для промежутка нажми «+ промежуток», заполни обе границы и выбери скобки. Квадратная включает границу, круглая её исключает.'
        : 'Каждое число вводи в своей строке. Например, для −2 и 3 введи −2, нажми «+ значение» и введи 3.';
      return help + ' Для дроби нажми «½».';
    }
    if (answer.querySelector('.pointrow')) return 'Одно решение — одна строка. Для пары (−2; 3) введи −2 слева, 3 справа. Для новой пары нажми «+ добавить решение».';
    if (answer.querySelector('.rootrow')) return 'Каждый корень вводи в отдельной строке. Например, −2 в первой, 3 во второй. Для дроби нажми «a⁄b».';
    if (key === 'denominator') return 'Для интервала от a − √M до a + √M введи центр a и число M под корнем. Например, для (2 − √7; 2 + √7) введи 2 и 7.';
    if (key === 'radical') return 'Для интервала от a до a + √K введи a и число K под корнем. Например, для (2; 2 + √7) введи 2 и 7.';
    if (key === 'DR') return 'Введи границы по одной. Например, для (−2; 3) введи −2 слева и 3 справа.';
    if (key === 'QI' || key === 'DS') return 'Выбери промежуток или два луча. Введи меньший корень слева, больший справа. Например, −2 и 3. Для дроби нажми «a⁄b».';
    return 'Введи одно число, например −2 или 3,5.' + (answer.querySelector('.fftoggle') ? ' Для дроби нажми «a⁄b».' : '');
  }
  function describeAnswer(root, format) {
    const rows = root.querySelectorAll('.pointrow,.rootrow,.ab-row,.ivfields');
    rows.forEach((row, i) => {
      const positions = row.classList.contains('pointrow') ? ['x', 'y']
        : row.classList.contains('ivfields') ? [...row.querySelectorAll('.rlab')].slice(0,2).map(n=>clean(n.textContent))
        : row.querySelector('.ab-bracket') ? ['Левая граница','Правая граница'] : [];
      row.querySelectorAll('.numin,.v-dec').forEach((field, j) => {
        const part = /[a-zа-яё]/i.test(positions[j] || '') ? positions[j] : row.classList.contains('ivfields') ? ['Левая граница','Правая граница'][j] : 'Значение';
        const label = part + ', строка ' + (i + 1);
        field.setAttribute('aria-label', label);
        const box = field.closest('.field,.vinput');
        box?.querySelector('.fnumIn,.v-num')?.setAttribute('aria-label', 'Числитель, ' + label);
        box?.querySelector('.fdenIn,.v-den')?.setAttribute('aria-label', 'Знаменатель, ' + label);
      });
      row.querySelectorAll('.ab-bracket').forEach((sel,j)=>sel.setAttribute('aria-label', (j ? 'Правая' : 'Левая') + ' скобка, строка ' + (i + 1)));
    });
    for (const field of root.querySelectorAll('input,select')) field.setAttribute('aria-describedby', format.id);
  }

  // QIDS uses a single native preview for strict and inclusive inequalities.
  // Correct only the finite endpoints, both in the main answer and stepper.
  function inclusivePreview(event) {
    const group = event.target.closest?.('#body .rowset, #body .ivfields');
    if (!group) return;
    const fields = group.matches('.ivfields') ? group : group.nextElementSibling;
    if (!fields?.matches('.ivfields') || fields.querySelectorAll('.field').length !== 2) return;
    const context = fields.closest('.sstep')?.querySelector('.sq') || fields.closest('.qbox')?.querySelector('.prompt');
    if (!/[≤≥]|нестрогое/.test(context?.textContent || '')) return;
    const shape = fields.previousElementSibling?.querySelector('button.primary');
    if (!shape) return;
    const bounds = [...fields.querySelectorAll('.field')].map(box => {
      if (box.querySelector('.numin').style.display !== 'none') return esc(box.querySelector('.numin').value.trim() || '·');
      return fraction(box.querySelector('.fnumIn').value.trim() || '·', box.querySelector('.fdenIn').value.trim() || '·');
    });
    const preview = fields.nextElementSibling;
    if (preview?.matches('.ivpreview')) preview.innerHTML = shape === shape.parentElement.firstElementChild
      ? '[ ' + bounds[0] + ' ; ' + bounds[1] + ' ]'
      : '( −∞ ; ' + bounds[0] + ' ] ∪ [ ' + bounds[1] + ' ; +∞ )';
  }
  if (number === 20 && personalWriting) {
    d.addEventListener('input', inclusivePreview);
    d.addEventListener('click', inclusivePreview);
  }

  function modelFigure(height, title) {
    const svg = d.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 300 ' + height);
    svg.setAttribute('role','img');
    svg.setAttribute('aria-label', title);
    return svg;
  }

  function intervalModel(box, out) {
    box.append(node('p','Зелёным отмечены решения. Проверь числа внутри и снаружи отрезка. Почему мы считаем только один из его концов?'));
    const svg = modelFigure(116, 'Корни −1/3 и 3 включены. Между ними произведение отрицательно, снаружи положительно. Стрелка показывает выбранное целое число.');
    const x = t => 72 + 48*t;
    svg.innerHTML =
      '<path d="M6 52H293l-7 -4m7 4l-7 4" fill="none" stroke="#506256" stroke-width="2"/>' +
      '<path d="M56 52H216" stroke="#216342" stroke-width="6"/>' +
      '<g font-family="system-ui" font-size="19" text-anchor="middle" fill="#244230">' +
      [-1,0,1,2,3,4].map(t => '<path d="M' + x(t) + ' 47v10" stroke="#244230" stroke-width="2"/>' +
        '<text x="' + x(t) + '" y="81">' + t + '</text>').join('') +
      '<text x="24" y="24">+</text><text x="136" y="24">−</text><text x="264" y="24">+</text>' +
      '<text x="56" y="34">−1/3</text></g>' +
      '<circle cx="56" cy="52" r="6" fill="#216342"/><circle cx="216" cy="52" r="6" fill="#216342"/>' +
      '<path class="oca-selected" d="M0 88l-8 12h5v10h6v-10h5z" fill="#aa4b16"/>';
    function change(t) {
      const product = (t-3)*(3*t+1);
      svg.querySelector('.oca-selected').setAttribute('transform','translate(' + x(t) + ' 0)');
      out.textContent = 'При x = ' + fmt(t) + ' произведение (x − 3)(3x + 1) равно ' + fmt(product) + '. ' +
        (product === 0 ? 'Знак ≤ разрешает равенство. Оба конца входят в решение, но 3 — целое число, а −1/3 — дробное.'
          : product < 0 ? 'Знаки множителей разные. Это число подходит.' : 'Знаки множителей одинаковые. Это число не подходит.');
    }
    control(box,'Целое x',-1,4,3,1,change);
    box.append(svg); change(3);
  }

  function tangentModel(box, out) {
    box.append(node('p','Проверь k = −5, затем k = −4. В каком случае есть касание? Оранжевые точки считаем, пустую окружность пропускаем.'));
    const svg = modelFigure(274,'Парабола y = −x² − 4 с выколотой точкой (1; −5). Через начало координат проходит прямая y = kx.');
    svg.setAttribute('viewBox','0 -20 300 294');
    const x = u => 150 + 27*u, y = v => 23 - 11*v;
    // A quadratic Bézier curve represents the parabola exactly. The
    // curve at its midpoint must pass through the vertex (0, −4).
    const extent = 4.25;
    const edge = y(-extent*extent - 4), handle = 2*y(-4)-edge;
    const parabola = 'M'+x(-extent)+' '+edge+'Q150 '+handle+' '+x(extent)+' '+edge;
    function change(k) {
      const disc = k*k - 16;
      const roots = disc < 0 ? [] : disc === 0 ? [-k/2] : [(-k-Math.sqrt(disc))/2,(-k+Math.sqrt(disc))/2];
      const allowed = roots.filter(t=>t!==1);
      // View window −4.25 ≤ x ≤ 4.25. Both distant roots at ±4 are visible.
      const top = k ? Math.min(extent, 3.4 / Math.abs(k)) : extent;
      const left = k < 0 ? -top : -extent, right = k > 0 ? top : extent;
      svg.innerHTML =
        '<path d="M8 23H292l-7 -4m7 4l-7 4M150 269V-13l-4 7m4-7l4 7" fill="none" stroke="#647c70" stroke-width="1.5"/>' +
        '<path d="M146 133h8m-8 110h8" stroke="#647c70" stroke-width="2"/>' +
        '<path d="M' + x(left) + ' ' + y(k*left) + 'L' + x(right) + ' ' + y(k*right) + '" stroke="#aa4b16" stroke-width="2.5"/>' +
        '<g font-family="system-ui" font-size="16" fill="#244230" stroke="white" stroke-width="3" paint-order="stroke">' +
        '<text x="279" y="44">x</text><text x="' + (k>0 ? 134 : 158) + '" y="-4">y</text>' +
        '<text x="107" y="139">−10</text><text x="107" y="249">−20</text>' +
        [-4,-1,1,4].map(t=>'<path d="M' + x(t) + ' 19v8" stroke="#647c70" stroke-width="2"/>' +
          '<text x="' + x(t) + '" y="' + (k*t<0 && Math.abs(t)===1 ? 14 : 45) + '" text-anchor="middle">' + t + '</text>').join('') +
        '</g><path d="' + parabola + '" stroke="#216342" fill="none" stroke-width="3"/>' +
        '<circle cx="177" cy="78" r="5" fill="white" stroke="#216342" stroke-width="2"/>' +
        allowed.map(t=>'<circle cx="' + x(t) + '" cy="' + y(k*t) + '" r="6" fill="#aa4b16" stroke="white" stroke-width="1.5"/>').join('');
      out.textContent = 'При k = ' + fmt(k) + ' дискриминант равен ' + disc + '. ' +
        (disc < 0 ? 'Нет действительных корней. Прямая не встречает параболу.'
          : disc === 0 ? 'Корень один, x = ' + fmt(allowed[0]) + '. Здесь прямая касается параболы.'
          : allowed.length === 1 ? 'Корни 1 и 4. При x = 1 точка выколота. Осталось одно пересечение при x = 4.'
          : 'Два пересечения при x = −4 и x = −1. Обе точки входят в график.');
    }
    control(box,'Наклон k',-5,5,-5,1,change);
    box.append(svg); change(-5);
  }

  function transferModel(parent, key) {
    if (!['A','DS','t1','parline','parab_kx'].includes(key)) return;
    const box = node('div', undefined, 'oca-transfer-model');
    const out = node('p');
    out.setAttribute('aria-live', 'polite');
    if (key === 'DS') intervalModel(box, out);
    else if (key === 'parab_kx') tangentModel(box, out);
    else if (key === 'A') {
      box.append(node('p','Что произойдёт со знаменателем при b = 3? Меняй b. Оставляем a + 4b = 12.'));
      const values = node('div',undefined,'oca-model-values');
      function change(b) {
        const a = 12 - 4*b, den = a + b - 3;
        values.replaceChildren(node('span','a = ' + fmt(a)), node('span','b = ' + b));
        out.textContent = den ? 'Знаменатель равен ' + fmt(den) + '. Дробь равна 3, а искомое выражение по-прежнему равно 14.'
          : 'Знаменатель равен нулю. Эта пара удовлетворяет линейному равенству, но исходная дробь не определена.';
      }
      control(box, 'Значение b', 0, 4, 1, 1, change);
      box.append(values); change(1);
    } else if (key === 't1') {
      box.append(node('p','Как сдвинется место встречи, если первый будет отдыхать дольше?'));
      const route = node('div',undefined,'oca-model-road'), left = node('span'), right = node('span');
      route.append(left,right);
      function change(minutes) {
        // B travels 12(132 + 24·minutes/60)/36 km before the meeting.
        const b = 44 + minutes * 2 / 15, a = 132 - b;
        left.textContent = 'A · ' + a + ' км'; right.textContent = b + ' км · B';
        left.style.flexGrow = a; right.style.flexGrow = b;
        out.textContent = 'От A до встречи ' + a + ' км, от B — ' + b + ' км. В сумме 132 км.';
      }
      control(box, 'Остановка, мин', 0, 60, 30, 15, change);
      box.append(route); change(30);
    } else {
      box.append(node('p','Меняй высоту прямой. На границе x = 1 нижняя точка выколота, верхняя включена.'));
      const svg = modelFigure(244,'Парабола при x ≤ 1 и прямая при x > 1. Точки на подвижной горизонтали отмечают пересечения.');
      const x = u => 106 + 32*u, y = v => 151 - 32*v;
      function change(m) {
        const roots = [];
        if (m >= 0) roots.push(-Math.sqrt(m));
        if (m > 0 && m <= 1) roots.push(Math.sqrt(m));
        if (m > -1) roots.push(m+2);
        const below = m === -.5 ? 188 : 170;
        svg.innerHTML =
          '<path d="M18 151H282l-7 -4m7 4l-7 4M106 225V8l-4 7m4-7l4 7" stroke="#648071" stroke-width="1.5" fill="none"/>' +
          '<path d="M138 119V183" stroke="#647c70" stroke-dasharray="3 3"/>' +
          '<path d="M42 23Q90 215 138 119M138 183L266 55" fill="none" stroke="#236548" stroke-width="3"/>' +
          '<path d="M18 ' + y(m) + 'H268" stroke="#aa4b16" stroke-dasharray="6 4" stroke-width="2"/>' +
          '<path d="M102 119H110M138 147V155" stroke="#648071" stroke-width="2"/>' +
          '<g font-family="system-ui" font-size="17" fill="#244230" stroke="white" stroke-width="4" paint-order="stroke">' +
          '<text x="279" y="174">x</text><text x="117" y="19">y</text><text x="88" y="' + below + '">0</text>' +
          '<text x="121" y="' + below + '">1</text><text x="87" y="' + (m===1 ? 111 : 125) + '">1</text></g>' +
          '<circle cx="138" cy="119" r="4.5" fill="#236548"/><circle cx="138" cy="183" r="4.5" fill="white" stroke="#236548" stroke-width="2"/>' +
          roots.map(u=>'<circle cx="' + x(u) + '" cy="' + y(m) + '" r="5.5" fill="#aa4b16" stroke="white" stroke-width="1.5"/>').join('');
        out.textContent = 'При m = ' + fmt(m) + ' число общих точек равно ' + roots.length + '.';
      }
      control(box, 'Высота m', -2, 2, 1, .5, change);
      box.append(svg); change(1);
    }
    box.append(out); parent.append(box);
  }

  // After the first unaided attempt, distinguish a likely intermediate
  // result from other mistakes. Neither message contains the final answer.
  function transferRetry(key, value) {
    const [typical, meaning, check] = {
      A: [12,'12 — значение a + 4b. Какое слагаемое из вопроса осталось прибавить?', 'Возьми a = 12, b = 0. Проверь дробь и вычисли выражение из вопроса на этой паре.'],
      B1: [0,'Корни 2 и −2 действительно дают в сумме ноль. Проверь ещё множитель x + 3.', 'Вынеси общую скобку x + 3. Учтён ли корень этой скобки в сумме?'],
      B2: [3,'При x = 3 под корнем получается −1. Проверь второй корень квадратного уравнения.', 'Подставь своё число в 2 − x. Если результат неотрицателен, сравни x² − x с 6.'],
      product: [2,'Два корня даёт уравнение после деления на x + 1. Проверь в исходном уравнении x = −1.', 'Перенеси правую часть влево и вынеси x + 1. Посчитай разные нули всех множителей.'],
      squares: [-3,'При x = −3 первый квадрат равен нулю. Проверь, равен ли нулю x − 3.', 'Подставь число в x − 3. Если квадрат этой разности положителен, сумма уже больше нуля.'],
      B5: [1,'При x = 1 знаменатель равен нулю. Если единица получилась после замены, вернись от t к x.', 'Подставь число в знаменатель x − 1. Для большего корня его обратная величина должна быть меньшим положительным корнем уравнения для t.'],
      BIQ: [6,'6 подходит для новой переменной. Реши x² − x = 6 и выбери больший корень.', 'Вычисли x² − x для своего x. Получилось ли одно из двух значений, 2 или 6?'],
      SQ: [2,'Два корня даёт равенство x² = 3x − 2. Проверь дискриминант для противоположных оснований.', 'Запиши ещё один случай, x² = −(3x − 2). Сколько разных корней он добавляет?'],
      POW: [8,'8 осталось в числителе. Что осталось в знаменателе после сокращения на 3ⁿ?', 'Проверь своё число при n = 1. В знаменателе получится 6.'],
      addition: [4,'После сложения получаем x² = 4. Найди теперь y из первого равенства.', 'Подставь свой y в первое уравнение. Полученное значение x² проверь во втором.'],
      substitution: [8,'8 — значение y при x = 4. Какой x из двух меньше?', 'Из y = x + 4 найди x для своего y и сравни его с другим корнем.'],
      multiple: [1,'Единица подходит для y². Сравни вторую левую часть с утроенной первой, чтобы найти x.', 'Умножь своё значение x на 11 и сравни с 3 · 11. Левые части уравнений различаются втрое.'],
      radical: [3,'Есть ли среди подсчитанных чисел x = 1? Тогда получается 0 < 0. Проверь границы ещё раз.', 'Положи u = x − 1. Отметь на прямой 0 и √6, располагая √6 между 2 и 3. Посчитай целые числа строго внутри.'],
      denominator: [3,'Кроме 0 и ±1 для разности x − 1 проверь ещё ±2. Чему равен знаменатель в этих случаях?', 'Для положительной дроби нужен отрицательный знаменатель. Перебери целые x − 1, квадрат которых меньше 5.'],
      DR: [6,'При −2 и 3 знаменатель равен нулю. Пересчитай целые числа без этих концов.', 'Выпиши целые числа строго между −2 и 3. На концах дробь не определена.'],
      QI: [6,'При x = −3 и x = 2 произведение равно 4. Позволяет ли знак < считать концы?', 'Реши сначала (x − 1)(x + 2) = 4. Посчитай только целые числа между корнями.'],
      DS: [3,'При x = 3 обе части равны 25. Разрешает ли знак ≤ включить это значение?', 'Проверь целые значения на границах. Здесь равенство тоже подходит.'],
      SYM: [25,'25 — квадрат суммы. Какое наибольшее значение имеет сама сумма?', 'Возведи своё число в квадрат и сравни с 13 + 2 · 6. Нужна наибольшая возможная сумма.'],
      t1: [48,'48 км проехал второй велосипедист из B. Как найти оставшуюся часть дороги длиной 132 км?', 'Раздели своё расстояние на 24 и прибавь полчаса. Сравни это время со временем второго на оставшемся пути.'],
      t2: [1,'Получился один час остановки. В каких единицах просят записать результат?', 'Переведи свой ответ из минут в часы. Прибавь к нему 60 ÷ 20 и сравни с 60 ÷ 15.'],
      t3: [40,'40 км/ч — скорость первого. На сколько меньше скорость второго?', 'Сравни время на 120 км при своей скорости и при скорости на 10 км/ч больше. Разница должна быть ровно час.'],
      t4: [50,'50 — среднее арифметическое скоростей. Для равных путей сравни времена на двух участках по 120 км.', 'Возьми две половины по 120 км. Сравни время первого на 240 км с суммой времён второго.'],
      t5: [12,'12 км — длина круга. Сколько километров из них первый успел пробежать за час?', 'К твоему числу прибавь 2. Совпадает ли эта длина с путём второго за 0,75 часа?'],
      t6: [12,'12 км/ч — скорость по течению. Что надо сделать со скоростью течения, чтобы получить собственную?', 'К своей скорости прибавь 2 и вычти 2. Сравни сумму времён на участках по 24 км с пятью часами.'],
      t7: [1080,'Умножены скорость в км/ч и время в секундах. Сначала раздели 72 на 3,6, чтобы получить м/с.', 'Раздели свою длину в метрах на 15 секунд. Получилась ли разность скоростей, переведённая в м/с?'],
      t8: [52.5,'52,5 — среднее арифметическое скоростей. Первый участок занял два часа, второй один. Раздели весь путь на полное время.', 'Умножь свою скорость на 3 часа. Должен получиться весь путь 90 + 60 км.'],
      t9: [10,'10 л/мин — производительность первой трубы. За сколько минут она заполняет всю ёмкость?', 'Раздели свой объём на 4 и на 6. Сравни разность результатов с 5 л/мин.'],
      t10: [6,'6 кг — масса сухого вещества. Она составляет 75 % массы сушёных яблок. Как найти всю массу?', 'Найди 75 % от своей массы и сравни с 20 % от исходных 30 кг.'],
      t11: [10,'10 % — концентрация во втором сосуде. Используй условие о равных порциях для нахождения первой.', 'Сумма концентраций в процентах равна 40. Найди вторую концентрацию и проверь смесь из 2 и 6 кг.'],
      parline: [2,'Две точки даёт парабола. Проверь ещё решение x − 2 = 1 при x > 1.', 'Выпиши корни x² = 1 и x − 2 = 1. Сверь каждый с ограничением своей части.'],
      parhyp: [3,'У гиперболы y = 1 получается при x = 1. Входит ли это значение в её часть x > 1?', 'Отдельно проверь x = 1. Какая из двух формул действует на границе?'],
      absquad: [4,'Из x² − 4 = −4 получаем x² = 0. Сколько разных корней даёт ноль?', 'Рассмотри два случая, x² − 4 равно 4 или −4. Повторные корни посчитай один раз.'],
      xabsx: [4,'Обе формулы при подстановке нуля дают ноль. Начало координат нужно считать только один раз.', 'Вынеси x за скобки. Отметь корень x = 0 и реши |x| = 2.'],
      sqminuslin: [0,'Для одного из случаев корней действительно нет. Реши ещё x² = 2x + 3 при x ≥ −1,5.', 'Проверь каждое решение уравнения x² = 2x + 3 на условие x ≥ −1,5.'],
      alinplusquad: [2,'Проверь, не учтена ли точка x = −1 дважды. Левее границы должно выполняться строгое x < −1.', 'При x < −1 уже x² > 1. Проверь равенство на границе и справа от неё.'],
      inv_kx: [2,'2 — ордината удалённой точки. Для наклона прямой раздели её на абсциссу этой точки.', 'Подставь x = 0,5 в y = kx и сравни с 1 ÷ 0,5. Искомая прямая проходит через удалённую точку.'],
      shift_m: [4,'4 — высота удалённой точки. Какая горизонтальная прямая не пересекала даже полную гиперболу?', 'К высоте удалённой точки добавь уровень горизонтальной асимптоты.'],
      parab_kx: [0,'У наклонов двух касательных сумма действительно равна нулю. Проверь прямую через удалённую точку.', 'Подставь x = 1 в y = −x² − 4 и найди наклон прямой через эту точку и начало координат.']
    }[key];
    return value === typical ? meaning : check;
  }

  function buildTransfer(host, key, guide) {
    const title = node('strong','Новая задача без подсказок');
    const question = node('p');
    question.innerHTML = guide.question; // Authored constants and escaped fractions only.
    const row = node('div', undefined, 'oca-transfer-row');
    const input = node('input');
    input.type = 'text'; input.inputMode = 'text'; input.maxLength = 32;
    input.autocomplete = 'off'; input.placeholder = 'Целое число';
    input.setAttribute('aria-label','Ответ к новой задаче, целое число');
    let corrected = false;
    const result = node('p', undefined, 'oca-transfer-result');
    result.setAttribute('role','status');
    const proof = node('div', undefined, 'oca-transfer-proof');
    const text = node('p');
    text.innerHTML = guide.proof;
    proof.append(node('strong','Сверь ход решения'),text);
    proof.hidden = true;
    const check = action('Сверить число', grade);
    const explain = action('Как оформить решение?', reveal);
    explain.hidden = true;
    function reveal() {
      if (!proof.hidden) return;
      explain.hidden = true;
      if (!check.disabled) result.textContent = 'Разбор открыт. Затем попробуй воспроизвести решение на бумаге.';
      input.disabled = check.disabled = true;
      transferModel(proof, key);
      const next = ({
        20: ['oge-task21-word-problems.html','№21 · Составить уравнение по условию →'],
        21: ['oge-task22-functions-graphs.html','№22 · Построить график →'],
        22: ['oge-task23-geometry-calculations.html','№23 · Решить задачу по геометрии →']
      })[number];
      if (location.protocol !== 'file:' && window.self === window.top) {
        const link = node('a', next[1], 'oca-next-topic'); link.href = next[0]; proof.append(link);
      }
      proof.hidden = false;
      proof.tabIndex = -1;
      proof.focus({preventScroll:true});
      result.scrollIntoView({block:'nearest'});
    }
    function grade() {
      if (check.disabled) return;
      const raw = input.value.trim().replace(/−/g,'-');
      if (!/^[+-]?\d+(?:[.,]\d+)?$/.test(raw)) {
        result.textContent = 'Здесь нужно одно целое число без единиц, например 12 или −3.';
        input.focus(); return;
      }
      const value = Number(raw.replace(',','.'));
      if (/^[+-]?\d+(?:[.,]0+)?$/.test(raw) && value === guide.answer) {
        result.textContent = corrected ? 'Число верно после исправления. Сверь своё объяснение.' : 'Число верно. Проверь, как ты объяснил каждый шаг.';
        check.disabled = true;
        reveal();
      } else {
        corrected = true;
        title.textContent = 'Новая задача · работа над ошибкой';
        result.textContent = transferRetry(key, value);
        explain.hidden = false; input.select();
      }
    }
    input.addEventListener('keydown', e => {
      if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); grade(); }
    });
    row.append(input, check);
    host.replaceChildren(title,question,row,result,explain,proof);
    input.focus({preventScroll:true});
    title.scrollIntoView({block:'start'});
  }

  function retryText(card, answer, key, guide) {
    const values = [...answer.querySelectorAll('input')].filter(el =>
      !el.closest('[hidden],.hidden,[style*="display: none"]')).map(el=>el.value.trim());
    if (values.some(v=>v.includes(';'))) return howToEnter(answer, key);
    if (values.length && !values.some(Boolean)) return howToEnter(answer, key);
    if (number === 20 && key === 'A' && values[0]) {
      const prompt = statementOf(card);
      const constant = el => Number(el?.textContent.match(/\+\s*(\d+)\s*$/)?.[1]);
      const r = constant(prompt.querySelector('.fnum')), c = constant(prompt.querySelector('b'));
      const k = Number(prompt.textContent.match(/=\s*(\d+)\s*$/)?.[1]);
      const value = Number(values[0].replace('−','-').replace(',','.'));
      if (Number.isFinite(c) && value === r * (1-k))
        return 'Это значение части с буквами. Посмотри на последнюю сумму в вопросе. Как учесть ещё ' + c + '?';
      if (value === c)
        return 'Это свободный член из вопроса. Найди ещё часть с буквами. Для этого умножь обе части на весь знаменатель.';
    }
    if (number === 20 && answer.querySelector('.rootrow')) {
      const roots = [...answer.querySelectorAll('.rootrow .numin')].filter(n => n.style.display !== 'none' && n.value.trim()).map(n => n.value.trim());
      if (roots.length !== new Set(roots).size) return 'Один корень повторяется. Проверь, у всех ли множителей или уравнений найдены корни.';
    }
    if (number === 21) {
      if (key === 't11') return answer.querySelector('.af.bad .unit')?.textContent === '%'
        ? 'Первый ответ — процент. Проверь, что уравнение с равными порциями и уравнение для всех растворов описывают разные смеси.'
        : 'Второй ответ — масса вещества в первом сосуде. Умножь массу раствора на число процентов и раздели на 100.';
      if (key === 't8' && values[0]) {
        const speeds = [...statementOf(card).querySelectorAll('b')].filter(n=>n.textContent.includes('км/ч')).map(n=>parseFloat(n.textContent));
        const value = Number(values[0].replace(',','.'));
        if (speeds.length && Math.abs(value - speeds.reduce((a,b)=>a+b,0)/speeds.length) < 1e-6)
          return 'Так получилось бы при равных временах движения. Найди время каждого участка и проверь, равны ли они.';
      }
      if (key === 't1' && values.length && values[0]) {
        const statement = statementOf(card);
        const [minutes, distance, a, b] = [...statement.querySelectorAll('b')].map(n=>parseFloat(n.textContent));
        const fromB = statement.querySelector('.q')?.textContent.includes('второй');
        const t = (distance + a*minutes/60) / (a+b), value = Number(values[0].replace(',','.'));
        if (Math.abs(value - (fromB ? distance-b*t : b*t)) < 1e-6)
          return 'Это расстояние от другого города. Вычти его из всего пути и проверь, чей город указан в вопросе.';
        if (Math.abs(value - (fromB ? b : a)*distance/(a+b)) < 1e-6)
          return 'Так получилось бы без остановки. Первый велосипедист ехал меньше времени. Переведи минуты в часы и учти их только у него.';
      }
    }
    if (number === 22) {
      if (!answer.querySelector('.ab-row')) return 'Сначала добавь в ответ хотя бы одно значение или промежуток.';
      if (answer.querySelectorAll('.ab-row').length === 1 && !answer.querySelector('.ab-bracket') && key === 'parline')
        return 'Ты указал только одну высоту. Сдвинь прямую чуть выше и чуть ниже неё. Сохраняется ли нужное число точек на целом промежутке?';
      if (answer.querySelector('.ab-bracket') && [...answer.querySelectorAll('.ab-row')].every(row=>row.querySelector('.ab-bracket')) && key === 'parline')
        return 'Ты записал только промежутки. Проверь отдельно высоты вершин и концов. Подходит ли ещё одна высота сама по себе?';
    }
    return guide.check;
  }

  function updateOutcome(card, state) {
    const {key, guide, answer, output} = state;
    const fb = card.querySelector(':scope > .fb');
    let status = '';
    if (number === 21) {
      const rows = [...answer.querySelectorAll('.af')];
      const done = rows.filter(row=>row.matches('.ok') || row.querySelector('.fbk.peek'));
      if (rows.length && done.length === rows.length) status = 'done';
      else if (answer.querySelector('.af.bad')) status = 'retry';
      else if (done.length) status = 'partial';
    } else if (fb?.matches('.ok,.fb-ok,.fb-peek') || card.querySelector(':scope > .nextbtn')) status = 'done';
    else if (fb?.matches('.no,.fb-bad')) status = 'retry';
    const message = status === 'retry' ? retryText(card, answer, key, guide)
      : status === 'partial' ? 'Остался один ответ. Нажми «Проверить» у оставшегося поля.' : '';
    if (state.status === status && state.message === message) return;
    state.status = status; state.message = message;
    output.hidden = !status;
    output.classList.toggle('oca-retry', status === 'retry');
    output.classList.toggle('oca-complete', status === 'done');
    if (status === 'done') {
      const more = action('Решить на других числах →',()=>buildTransfer(output,key,guide));
      output.replaceChildren(node('strong','Проверь запись в тетради'),node('p',guide.check), more);
      // The original buttons create the same new instance. Leave a single
      // path to the next full-length exercise alongside the shorter check.
      if (number === 21 && d.activeElement === card.querySelector(':scope > .btnrow > .primary')) more.focus();
    } else output.textContent = message;
  }

  function writtenPractice(card) {
    const work = card.querySelector('.oca-work');
    let state = notebooks.get(card);
    if (state && state.work !== work) {
      state.jump.remove(); state.format.remove(); state.output.remove();
      notebooks.delete(card); state = null;
    }
    if (!work) return;
    if (!state) {
      const key = lessonKey(card), guide = guides[key];
      const answer = work.nextElementSibling;
      const toggle = card.querySelector('.minimal-hint > button');
      const feedback = number === 21 ? answer : card.querySelector(':scope > .fb');
      if (!guide || !answer || !toggle || !feedback) return;
      card.classList.add('oca-personal');
      const plan = work.querySelector('.oca-details');
      const area = work.querySelector('textarea');
      if (number !== 22) work.querySelector('.oca-note').textContent = 'Текст сохраняется. Тренажёр проверяет ответ и не оценивает письменное обоснование.';
      const summary = node('summary',number === 22 ? 'Что написать в решении?' : 'Как выбрать способ?');
      const reason = node('p',guide.reason);
      reason.hidden = true;
      const why = action('Объяснить первый шаг',()=>{reason.hidden = false; why.hidden = true; write.focus();});
      const write = action('Записать свой шаг',()=>{plan.open = false; area.focus();});
      plan.dataset.method = key;
      plan.replaceChildren(summary,node('p',guide.first),why,reason,write);
      if (number !== 22) work.prepend(plan);
      area.rows = 3;
      area.placeholder = number === 20 ? 'С чего начнёшь? Объясни преобразования и проверь ответ.'
        : number === 21 ? 'Что обозначишь буквой? Запиши расчёт и проверь единицы.'
        : 'Начерти график в тетради. Здесь объясни, как посчитал общие точки.';
      const check = work.querySelectorAll(':scope > .oca-details')[1];
      check.querySelector('summary').after(node('p',guide.check));
      const format = node('div',howToEnter(answer,key),'oca-format oca-owned');
      format.tabIndex = -1; format.id = id(); work.after(format);
      const jump = node('span');
      const jumpButton = action('К ответу ↓', () => { format.focus({preventScroll:true}); format.scrollIntoView({block:'start'}); });
      jumpButton.classList.add('oca-jump'); jumpButton.setAttribute('aria-controls',format.id);
      jump.append(jumpButton); toggle.after(jump);
      // The graph exercise begins with just a drawing prompt. Explain its
      // answer builder when the pupil starts writing or adds the first row.
      if (number === 22) jump.hidden = format.hidden = true;
      const output = node('section',undefined,'oca-transfer oca-owned');
      output.hidden = true;
      output.setAttribute('aria-label','Самопроверка и новая задача');
      output.setAttribute('aria-live','polite');
      feedback.after(output);
      state = {work,key,guide,answer,format,output,jump};
      notebooks.set(card,state);
    }
    describeAnswer(state.answer, state.format);
    updateOutcome(card,state);
  }

  if (number === 22 && personalWriting) {
    const showGraphFormat = event => {
      if (!event.target.closest?.('.minimal-hint,.oca-work,.ans-host,.btn-check')) return;
      const state = notebooks.get(event.target.closest('.oca-personal'));
      if (state?.format.hidden) state.jump.hidden = state.format.hidden = false;
    };
    d.addEventListener('click',showGraphFormat);
    d.addEventListener('input',showGraphFormat);
  }

  function inputGuidance(card) {
    const main = personalWriting ? ({
      20: 'Запиши решение здесь или в тетради. Затем введи ответ.',
      21: 'Обозначь неизвестное. Запиши расчёт и проверь единицы.',
      22: 'Построй график и обоснуй число общих точек. В ответе укажи все подходящие значения или промежутки параметра.'
    })[number] : number===7?'Выбери один вариант ответа под условием.':number===8?'Вычисли значение выражения и запиши его в поле ответа.':number===10?'Найди вероятность события из вопроса. Запиши число от 0 до 1 или обыкновенную дробь.':number===12?(safe(()=>cur.target)?'Найди '+cur.target+' — величину из вопроса. Единицу ответа возьми из условия.':'Найди величину, которую спрашивают в последнем предложении условия.'):number===14?'Найди величину из вопроса и запиши её в указанных единицах.':number===20?'Запиши ход решения ниже, затем введи ответ в соответствующие поля.':number===21?'Обозначь неизвестное и составь уравнение. Запиши решение ниже, затем введи найденную величину.':'Построй график и обоснуй число общих точек. В ответе укажи все подходящие значения или промежутки параметра.';
    let p=card.querySelector('.oca-instruction');if(!p){p=node('p',main,'oca-instruction oca-owned');const anchor=statementOf(card);if(anchor)anchor.after(p);else card.prepend(p);}else if(p.textContent!==main)p.textContent=main;
    if(!p.id)p.id=id();
    for(const input of card.querySelectorAll('input:not([type=range]):not([type=checkbox]):not([type=radio])')){
      if(input.closest('.oca-owned'))continue;
      const prompt=input.closest('.step,.sstep,.step-card,.stepcard,.step-cur,.scard,.minimal-step-current')?.querySelector('.sq,.step-prompt,.stepq,.prompt,.q,.step-q,.st-q');
      const text=clean(prompt&&prompt.textContent);
      if(text){if(!prompt.id)prompt.id=id();input.setAttribute('aria-describedby',prompt.id);}else if(!input.hasAttribute('aria-describedby'))input.setAttribute('aria-describedby',p.id);
    }
  }
  const noteKey='mathexam.oge.algebra-notes.v1';
  const readNotes=()=>{if(shared)return {};const value=safe(()=>JSON.parse(localStorage.getItem(noteKey)||'{}'));return value&&typeof value==='object'&&!Array.isArray(value)?value:{};};
  let memory=readNotes();
  function hash(text){let h=2166136261;for(let i=0;i<text.length;i++){h^=text.charCodeAt(i);h=Math.imul(h,16777619);}return(h>>>0).toString(16);}
  function work(card,statement,key) {
    if(number<20)return;
    const existing=card.querySelector('.oca-work');if(existing&&existing.dataset.problem===key)return;if(existing)existing.remove();
    const question=clean(statement.textContent),storageId=number+':'+hash(key),saved=memory[storageId]&&memory[storageId].questionKey===key?memory[storageId]:{};
    const box=node('section',undefined,'oca-work oca-owned');box.dataset.problem=key;box.setAttribute('aria-label','Моё развёрнутое решение');
    const label=node('label','Моё решение'),textarea=node('textarea');textarea.id=id();textarea.rows=6;textarea.maxLength=shared?6000:20000;textarea.value=saved.text||'';label.htmlFor=textarea.id;
    const prompts=number===20?['Укажи ограничения, если есть знаменатели или корни.','Запиши преобразования по строкам и поясни используемое правило.','Проверь найденные значения в исходном условии.']:number===21?['Обозначь неизвестное и укажи его единицу.','Вырази остальные величины и составь уравнение по условию.','Реши уравнение и проверь смысл найденного значения.']:['Укажи область определения и построй каждую часть графика.','Отметь выколотые точки, вершины и другие важные точки.','Объясни, при каких значениях параметра получается нужное число общих точек.'];
    textarea.placeholder=prompts.join('\n');const note=node('p','Здесь сохраняется твоя запись. Кнопка проверки ответа не оценивает правильность доказательства.','oca-note');const status=node('p',shared?'Запись видна участникам этой комнаты. Личный зачёт не изменяется.':saved.text?'Запись восстановлена.':'','oca-save-status');status.setAttribute('aria-live','polite');box.append(label,textarea,note);
    const plan=details(box,'Что написать в решении?');const list=node('ol');prompts.forEach(t=>list.append(node('li',t)));plan.append(list);close(plan);
    const check=details(box,'Проверить оформление самостоятельно');const checks=prompts.map((_,i)=>{const lab=node('label',undefined,'oca-check'),input=node('input');input.type='checkbox';input.checked=!!saved.checks?.[i];lab.append(input,node('span',['Обозначения и ограничения понятны.','Каждый переход объяснён.','Ответ проверен и соответствует вопросу.'][i]));check.append(lab);return input;});
    const table=number===21?details(box,'Разложить данные задачи в таблицу'):null;const fields=[];
    if(table){table.append(node('p','Впиши свои обозначения. В каждом столбце укажи, что означает число или выражение; единицы запиши рядом.'));
      const scroll=node('div',undefined,'oca-table-scroll'),t=node('table'),head=node('tr');['Величина / участник','Что известно','Как выразить через неизвестное'].forEach(s=>head.append(node('th',s)));t.append(head);
      for(let r=0;r<3;r++){const row=node('tr');for(let c=0;c<3;c++){const td=node('td'),input=node('input');input.type='text';input.maxLength=200;input.setAttribute('aria-label',['Величина или участник','Известное значение и единица','Выражение через неизвестное'][c]+', строка '+(r+1));input.value=saved.fields?.[r*3+c]||'';fields.push(input);td.append(input);row.append(td);}t.append(row);}scroll.append(t);table.append(scroll);close(table);}
    function save(){if(shared){const clean=(v,max)=>v.replace(/</g,'＜').replace(/>/g,'＞').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').slice(0,max);textarea.value=clean(textarea.value,6000);fields.forEach(x=>{x.value=clean(x.value,200);});}Object.assign(memory,readNotes());memory[storageId]={question,questionKey:key,text:textarea.value,checks:checks.map(x=>x.checked),fields:fields.map(x=>x.value),updated:Date.now(),number};if(shared){status.textContent='Запись видна участникам этой комнаты. Личный зачёт не изменяется.';return;}try{localStorage.setItem(noteKey,JSON.stringify(memory));status.textContent='Запись сохранена.';}catch(_){status.textContent='Запись сохранена на этой странице. Хранилище браузера сейчас недоступно.';}}
    textarea.addEventListener('input',save);checks.forEach(x=>x.addEventListener('change',save));fields.forEach(x=>x.addEventListener('input',save));box.append(status);
    const archive=details(box,'Мои записи к другим задачам');archive.addEventListener('toggle',()=>{if(!archive.open)return;Object.assign(memory,readNotes());archive.querySelectorAll('.oca-saved-entry').forEach(n=>n.remove());const entries=Object.values(memory).filter(x=>x&&x.number===number&&typeof x.question==='string'&&x.questionKey!==key&&(typeof x.text==='string'&&x.text||Array.isArray(x.fields)&&x.fields.some(Boolean))).sort((a,b)=>b.updated-a.updated);if(!entries.length)archive.append(node('p','Пока других записей нет.','oca-saved-entry'));for(const entry of entries){const item=node('details',undefined,'oca-saved-entry');item.append(node('summary',entry.question.slice(0,100)+(entry.question.length>100?'…':'')),node('p',entry.question),node('pre',entry.text||'(Заполнена таблица)'));if(Array.isArray(entry.fields)&&entry.fields.some(Boolean)){const p=node('p');p.textContent=entry.fields.filter(Boolean).join(' · ');item.append(p);}archive.append(item);}});
    if(shared)archive.hidden=true;
    const anchor=card.querySelector('.oca-instruction')||statement;anchor.after(box);
  }
  function statementOf(card){let s=card.querySelector(routes[number][1]);if(s)return s;return [...card.children].find(n=>!n.classList.contains('oca-owned')&&!n.matches('details,button,.minimal-hint'))||card.firstElementChild;}
  // При переключении между дробью и числом пустое поле остаётся пустым.
  // Не подменяем неверную запись числом из предыдущей попытки.
  if(number===22&&!shared)d.addEventListener('click',event=>{
    const toggle=event.target.closest?.('.v-tog');
    if(!toggle)return;
    const group=toggle.closest('.vinput');
    if(!group)return;
    const decimal=group.querySelector('.v-dec'),numerator=group.querySelector('.v-num'),denominator=group.querySelector('.v-den');
    if(!decimal||!numerator||!denominator)return;
    const raw=field=>field.value.trim().replace(/−/g,'-');
    const integer=s=>/^[+-]?\d+$/.test(s),nonzero=s=>integer(s)&&!/^[-+]?0+$/.test(s);
    const invalid=(field,message)=>{
      event.preventDefault();event.stopImmediatePropagation();
      field.setCustomValidity(message);field.reportValidity();field.setCustomValidity('');
    };
    if(decimal.classList.contains('hidden')){
      const n=raw(numerator),d=raw(denominator);
      if(!n&&!d)decimal.value='';
      else if(!integer(n)||!nonzero(d))invalid(!integer(n)?numerator:denominator,'Введите целые числитель и знаменатель. Знаменатель не может быть нулём. Для сброса очистите оба поля.');
    }else{
      const v=raw(decimal),f=v.split('/').map(s=>s.trim());
      if(!v)numerator.value=denominator.value='';
      else if(!/^[+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+)$/.test(v)&&!(f.length===2&&integer(f[0])&&nonzero(f[1])))invalid(decimal,'Введите число или очистите поле, чтобы перейти к дроби.');
    }
  },true);
  function enhanceCard(card){
      if(number===12&&card.querySelector('.diag-report')){
        const result=d.querySelector('#focus');
        if(result&&!card.querySelector('.oca-quiz-result'))card.prepend(node('p',clean(result.textContent),'oca-quiz-result'));
        return;
      }
      const statement=statementOf(card);if(!statement)return;const key=clean(statement.innerHTML);if(!key)return;
      const previous=cards.get(card);if(previous&&previous!==key){card.querySelectorAll('.oca-work,.oca-instruction,.oca-exploration,.oca-reference').forEach(n=>n.remove());}
      cards.set(card,key);inputGuidance(card);work(card,statement,key);
      const panel=helpPanel(card);if(panel){syncHelp(card,panel);addLab(panel);addReference(panel);if(!panel.querySelector(':scope > .oca-return')&&number!==7&&number!==14){const back=action('Вернуться к заданию',()=>{const toggle=card.querySelector('[aria-controls="'+panel.id+'"]')||card.querySelector('.bs,button.minimal-hint');if(toggle&&toggle.tagName==='BUTTON'){toggle.click();toggle.focus();}else{panel.hidden=true;}});back.classList.add('oca-return');panel.append(back);}}
      readableNativeModels(card,panel);
      if (personalWriting) writtenPractice(card);
  }
  function scan(){
    scheduled=false;
    for(const card of d.querySelectorAll(routes[number][0]))enhanceCard(card);
    if(number>=20)d.querySelectorAll('.minimal-proof-note').forEach(n=>{const text='Проверяется ответ. Развёрнутое решение можно записать выше или в тетради.';if(n.textContent!==text)n.textContent=text;});
  }
// Bounded semantic state of the optional laboratories and notebook. Native
  // task/answer/step state remains the responsibility of each trainer adapter.
  function exactState(value,keys){
    if(!value||typeof value!=='object'||Array.isArray(value)||![Object.prototype,null].includes(Object.getPrototypeOf(value))||Reflect.ownKeys(value).length!==keys.length)return false;
    return keys.every(k=>{const p=Object.getOwnPropertyDescriptor(value,k);return p&&p.enumerable&&Object.prototype.hasOwnProperty.call(p,'value');});
  }
  function arrayState(value,max,test){
    if(!Array.isArray(value)||Object.getPrototypeOf(value)!==Array.prototype||value.length>max||Reflect.ownKeys(value).length!==value.length+1)return false;
    return Array.from({length:value.length},(_,i)=>{const p=Object.getOwnPropertyDescriptor(value,String(i));return p&&p.enumerable&&Object.prototype.hasOwnProperty.call(p,'value')&&test(p.value,i);}).every(Boolean);
  }
  const boolState=v=>typeof v==='boolean';
  const stringState=(v,max)=>typeof v==='string'&&v.length<=max&&!/[<>\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(v);
  const rangeLimits={7:[[-4,4,.25],[-4,4,.25]],8:[[1,4,1],[1,4,1]],10:[],12:[],14:[[1,7,1],[1,4,1],[1,3,1]],20:[[-5,5,1],[-3,3,1]]};
  const selectValues={7:[null],8:['product','power','square'],10:['ten','dice'],12:[null],14:['ap','gp'],20:[null]};
  function sharedCards(scope){return scope?[scope]:Array.from(d.querySelectorAll(routes[number][0]));}
  function controls(card,build=false){
    const lab=card.querySelector('.oca-exploration');
    if(build&&lab)labBuilders.get(lab)?.();
    const ref=card.querySelector('.oca-reference'),work=card.querySelector('.oca-work');
    return {lab,labDetails:lab?Array.from(lab.querySelectorAll('details')):[],ranges:lab?Array.from(lab.querySelectorAll('input[type=range]')):[],
      select:lab?.querySelector('select')||null,marks:lab?Array.from(lab.querySelectorAll('.oca-outcomes button')):[],
      choices:lab?.querySelector('.oca-choices')||null,referenceDetails:ref?Array.from(ref.querySelectorAll('details')):[],
      zoom:ref?Array.from(ref.querySelectorAll('.ocr-zoom')):[],work,textarea:work?.querySelector('textarea')||null,
      checks:work?Array.from(work.querySelectorAll('input[type=checkbox]')):[],fields:work?Array.from(work.querySelectorAll('.oca-table-scroll input')):[],
      workDetails:work?Array.from(work.querySelectorAll(':scope > details:not([hidden])')):[]};
  }
  function getState(scope){
    const list=sharedCards(scope);if(list.length>16)throw new TypeError('Too many shared algebra cards');
    return {version:1,task:number,cards:list.map(card=>{
      enhanceCard(card);const c=controls(card,true);
      return {lab:c.lab?{select:c.select?.value||null,ranges:c.ranges.map(x=>Number(x.value)),
        marks:c.marks.flatMap((x,i)=>x.getAttribute('aria-pressed')==='true'?[i]:[]),
        choice:c.choices?.hasAttribute('data-oca-choice')?Number(c.choices.dataset.ocaChoice):null,details:c.labDetails.map(x=>x.open)}:null,
        reference:{details:c.referenceDetails.map(x=>x.open),zoom:c.zoom.map(x=>x.getAttribute('aria-pressed')==='true')},
        work:c.work?{text:c.textarea.value,checks:c.checks.map(x=>x.checked),fields:c.fields.map(x=>x.value),details:c.workDetails.map(x=>x.open)}:null};
    })};
  }
  function validateState(state,scope){
    const fail=()=>{throw new TypeError('Invalid algebra workspace state');};
    if(!exactState(state,['version','task','cards'])||state.version!==1||state.task!==number||!arrayState(state.cards,16,card=>{
      if(!exactState(card,['lab','reference','work'])||!exactState(card.reference,['details','zoom'])||!arrayState(card.reference.details,40,boolState)||!arrayState(card.reference.zoom,20,boolState))return false;
      if(card.lab!==null){
        const v=card.lab,limits=rangeLimits[number];
        if(!limits||!exactState(v,['select','ranges','marks','choice','details'])||!selectValues[number].includes(v.select)||!arrayState(v.ranges,3,(x,i)=>typeof x==='number'&&Number.isFinite(x)&&!!limits[i]&&x>=limits[i][0]&&x<=limits[i][1]&&Math.abs((x-limits[i][0])/limits[i][2]-Math.round((x-limits[i][0])/limits[i][2]))<1e-8)||v.ranges.length!==limits.length||!arrayState(v.details,8,boolState)||!arrayState(v.marks,36,(x,i)=>Number.isInteger(x)&&x>=0&&x<(v.select==='dice'?36:10)&&(i===0||x>v.marks[i-1]))||!(v.choice===null||number===12&&Number.isInteger(v.choice)&&v.choice>=0&&v.choice<12))return false;
        if(number!==10&&v.marks.length||number!==12&&v.choice!==null)return false;
      }
      if(card.work!==null){const w=card.work;if(number<20||!exactState(w,['text','checks','fields','details'])||!stringState(w.text,6000)||!arrayState(w.checks,3,boolState)||w.checks.length!==3||!arrayState(w.fields,9,x=>stringState(x,200))||w.fields.length!==(number===21?9:0)||!arrayState(w.details,4,boolState))return false;}
      return true;
    }))fail();
    if(scope){
      const list=sharedCards(scope);if(list.length!==state.cards.length)fail();
      list.forEach((card,i)=>{const v=state.cards[i],c=controls(card);
        if(!!c.lab!==(v.lab!==null)||!!c.work!==(v.work!==null)||c.referenceDetails.length!==v.reference.details.length||c.zoom.length!==v.reference.zoom.length)fail();
        if(c.lab&&(c.ranges.length!==v.lab.ranges.length||c.labDetails.length!==v.lab.details.length||(v.lab.choice!==null&&(!c.choices||v.lab.choice>=c.choices.children.length))))fail();
        if(c.work&&(c.workDetails.length!==v.work.details.length||c.checks.length!==v.work.checks.length||c.fields.length!==v.work.fields.length))fail();
      });
    }
    return true;
  }
  function applyState(state,scope){
    validateState(state);const list=sharedCards(scope);
    if(list.length!==state.cards.length)throw new TypeError('Algebra workspace does not match this task');
    list.forEach(card=>{enhanceCard(card);controls(card,true);});
    // Validate the entire destination before changing its first control.
    list.forEach((card,i)=>validateState({version:1,task:number,cards:[state.cards[i]]},card));
    list.forEach((card,i)=>{
      const v=state.cards[i];let c=controls(card);
      if(v.lab){
        if(c.select&&c.select.value!==v.lab.select){c.select.value=v.lab.select;c.select.dispatchEvent(new Event('change',{bubbles:true}));}
        c=controls(card);
        c.ranges.forEach((x,j)=>{x.value=String(v.lab.ranges[j]);x.dispatchEvent(new Event('input',{bubbles:true}));});
        c.marks.forEach((x,j)=>{if((x.getAttribute('aria-pressed')==='true')!==v.lab.marks.includes(j))x.click();});
        if(v.lab.choice!==null)c.choices.children[v.lab.choice].click();
        else if(c.choices){delete c.choices.dataset.ocaChoice;const feedback=c.choices.nextElementSibling;if(feedback?.classList.contains('oca-observation'))feedback.textContent='';}
        c.labDetails.forEach((x,j)=>{x.open=v.lab.details[j];});
      }
      c.referenceDetails.forEach((x,j)=>{x.open=v.reference.details[j];});
      c.zoom.forEach((x,j)=>{if((x.getAttribute('aria-pressed')==='true')!==v.reference.zoom[j])x.click();});
      if(v.work){
        c.textarea.value=v.work.text;c.textarea.dispatchEvent(new Event('input',{bubbles:true}));
        c.checks.forEach((x,j)=>{x.checked=v.work.checks[j];x.dispatchEvent(new Event('change',{bubbles:true}));});
        c.fields.forEach((x,j)=>{x.value=v.work.fields[j];x.dispatchEvent(new Event('input',{bubbles:true}));});
        c.workDetails.forEach((x,j)=>{x.open=v.work.details[j];});
      }
    });
  }
  window.OgeCourseAlgebraShared={enhanceCard,scan,getState,validateState,applyState};
  function schedule(){if(scheduled)return;scheduled=true;setTimeout(scan,0);}
  const observer=new MutationObserver(schedule);observer.observe(d.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class','hidden']});scan();
  d.documentElement.dataset.ogeAlgebraExperience='ready';
})();
