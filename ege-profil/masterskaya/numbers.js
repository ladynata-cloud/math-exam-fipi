// The moving endpoint is sampled in half-units. The proofs below cover every real a in (0, 10).
const roots = [1, 3, 7, 9];
const domains = [
  {name:'[0; a)', left:false, closed:false, rule:'x < a', answer:'(7; 9]', why:'Корень 7 входит при a > 7. Корень 9 не входит ровно при a ≤ 9.'},
  {name:'[0; a]', left:false, closed:true,  rule:'x ≤ a', answer:'[7; 9)', why:'Корень 7 входит уже при a = 7. Чтобы 9 остался снаружи, нужно a < 9.'},
  {name:'(a; 10]',left:true,  closed:false, rule:'x > a', answer:'[1; 3)', why:'Корень 1 уже должен выйти, поэтому a ≥ 1. Чтобы 3 остался внутри, нужно a < 3.'},
  {name:'[a; 10]',left:true,  closed:true,  rule:'x ≥ a', answer:'(1; 3]', why:'Корень 1 выходит только при a > 1. Корень 3 остаётся внутри до a = 3 включительно.'}
];
const fmt = n => String(n).replace('.', ',');
const list = xs => xs.join(', ') || 'нет';
const noun = (n,one,few,many) => n % 100 >= 11 && n % 100 <= 14 ? many :
  n % 10 === 1 ? one : n % 10 >= 2 && n % 10 <= 4 ? few : many;
const count = n => n + ' ' + noun(n,'корень','корня','корней');
const link = (action,text,style='') => `<button type="button" data-nx="${action}" class="nx-btn ${style}">${text}</button>`;

export function movingBoundary(a,mode) {
  const domain = domains[mode];
  const inside = roots.filter(x => x === a ? domain.closed : domain.left ? x > a : x < a);
  return {...domain,a,mode,interval:domain.name.replace('a',fmt(a)),inside};
}

function readRoots(value) {
  const clean = value.trim().replaceAll('−','-');
  if (!clean) return 'Запиши сначала, какие x у тебя получились.';
  if (/\d,\d/.test(clean)) return 'Запятую внутри числа можно понять по-разному. Раздели корни пробелами, например 2 5.';
  const parts = clean.split(/(?:\s*[,;]\s*|\s+)/);
  if (parts.some(x => !/^[+-]?\d+(?:\.0+)?$/.test(x) || !Number.isFinite(Number(x))))
    return 'Запиши только числа через пробел. Десятичные дроби здесь не понадобятся.';
  const xs = parts.map(Number);
  if (new Set(xs).size !== xs.length) return 'Один и тот же корень встретился дважды. Запиши каждое значение один раз.';
  const wrong = xs.find(x => !roots.includes(x));
  if (wrong !== undefined) {
    if (!Number.isSafeInteger(wrong) || Math.abs(wrong)>1000) return 'Подставь каждое число в исходное уравнение. Везде ли получается 6?';
    const v = Math.abs(wrong*wrong-10*wrong+15);
    return `Проверь x = ${wrong}. При подстановке модуль равен ${v}. Какие числа дают 6?`;
  }
  if (xs.length < roots.length) return 'Все записанные числа подходят. Есть ещё корни. Как убедиться, что список полон?';
  return '';
}

function equation(root,observe) {
  observe(null);
  root.innerHTML = `
    <section class="nx-panel nx-equation" aria-label="Опыт с подвижным концом промежутка">
      <div class="nx-head">
        <h2>Что меняет одна скобка?</h2>
        ${link('reset','Сначала','nx-reset')}
      </div>
      <p>Сначала реши уравнение на всей числовой прямой. Затем выясни, когда на выбранном промежутке останется ровно три корня.</p>
      <div class="nx-sheet">
        <div class="nx-formula">|x² − 10x + 15| = 6</div>
        <div data-nx="entry">
          <form class="nx-entry">
            <label>Все различные корни
              <input type="text" name="roots" placeholder="Числа через пробел" maxlength="120" autocapitalize="off" spellcheck="false" autocomplete="off">
            </label>
            <button type="submit" class="nx-btn nx-main">Проверить</button>
          </form>
          <p class="nx-alert" role="status" data-nx="notice"></p>
          ${link('solve','Показать решение','nx-link')}
        </div>
        <div data-nx="solved" hidden>
          <p data-nx="checked" class="nx-success"></p>
          <details class="nx-step" data-nx="working">
            <summary>Как найти все корни?</summary>
            <p>Запишем выражение под модулем как (x − 5)² − 10. Оно равно 6 или −6. Получаем (x − 5)² = 16 или (x − 5)² = 4.</p>
            <p>В первом случае x = 5 ± 4, во втором x = 5 ± 2. Все корни по порядку — 1, 3, 7, 9.</p>
          </details>
        </div>
      </div>
      <div data-nx="explore" class="nx-explore" hidden>
        <div class="nx-modes" role="group" aria-label="Выбери промежуток">
          ${domains.map((d,i)=>`<button type="button" class="nx-btn" data-mode="${i}" aria-pressed="false">${d.name}</button>`).join('')}
        </div>
        <div class="nx-sheet nx-plot">
          <div class="nx-pair"><b class="nx-parameter" data-nx="parameter"></b><span data-nx="condition"></span></div>
          <div class="nx-line">
            <div class="nx-scale" aria-hidden="true">
              <div class="nx-selected"></div>
              <div class="nx-pointer"></div>
              ${Array.from({length:11},(_,x)=>`<span class="nx-tick" style="left:${10*x}%"><span>${x}</span></span>`).join('')}
              ${roots.map(x=>`<i class="nx-root" data-x="${x}" style="left:${10*x}%"></i>`).join('')}
            </div>
            <input aria-label="Положение конца промежутка a" type="range" min="0.5" max="9.5" step="0.5" value="7">
          </div>
          <p class="nx-note">Двигай оранжевый ползунок мышью, пальцем или стрелками. Закрашены корни, которые входят в промежуток.</p>
        </div>
        <div class="nx-report" role="status" aria-atomic="true">
          <p data-nx="current"></p>
          <p data-nx="before" class="nx-muted"></p>
          <p data-nx="reaction"></p>
        </div>
        ${link('back','Вернуть прежнее положение','nx-link')}
        <div class="nx-challenge">
          <h3>Поменяй только скобку</h3>
          <p data-nx="ask"></p>
          <div class="nx-predict" role="group" aria-label="Твой прогноз числа корней">
            ${[0,1,2,3,4].map(i=>`<button type="button" class="nx-btn" data-guess="${i}" aria-pressed="false">${i}</button>`).join('')}
          </div>
          <p role="status" data-nx="forecast" class="nx-note"></p>
          ${link('swap','Проверить на прямой','nx-link')}
        </div>
        <p data-nx="all"></p>
        <details class="nx-step" data-nx="proof">
          <summary>Сравнить с доказательством</summary>
          <p data-nx="argument"></p>
          <p class="nx-muted">На рисунке шаг равен 0,5. В доказательстве мы учли и все промежуточные значения.</p>
        </details>
      </div>
    </section>`;

  const find = name => root.querySelector('[data-nx="' + name + '"]');
  const input = root.querySelector('input[name=roots]');
  const slider = root.querySelector('input[type=range]');
  const modes = [...root.querySelectorAll('[data-mode]')];
  const guesses = [...root.querySelectorAll('[data-guess]')];
  const plot = root.querySelector('.nx-line');
  let current = movingBoundary(7,0), previous = null, dragFrom = null, prediction = null;

  function report(state) {
    return state.interval + ' — ' + count(state.inside.length) +
      (state.inside.length ? ' (' + state.inside.join(', ') + ')' : '') + '.';
  }
  function update() {
    const {a,mode,inside,left,closed,rule,name,interval,why,answer} = current;
    const next = movingBoundary(a,mode^1);
    for (const [i,b] of modes.entries()) b.setAttribute('aria-pressed',String(i===mode));
    slider.value = a;
    slider.setAttribute('aria-valuetext','a = ' + fmt(a) + ', промежуток ' + interval);
    plot.style.setProperty('--nx-a',a*10 + '%');
    plot.classList.toggle('nx-left',left);
    plot.classList.toggle('nx-closed',closed);
    for (const dot of plot.querySelectorAll('[data-x]')) {
      const x=Number(dot.dataset.x);
      dot.classList.toggle('nx-yes',inside.includes(x));
      dot.classList.toggle('nx-on-edge',x === a);
    }
    find('parameter').textContent = 'a = ' + fmt(a);
    find('condition').textContent = 'Корень входит, если ' + rule;
    observe([a,mode]);
    find('current').textContent = 'Сейчас ' + report(current);
    find('before').textContent = previous ? 'Было ' + report(previous) : '';
    find('back').hidden = !previous;
    find('ask').textContent = 'Сколько корней будет на ' + next.interval + '?';
    prediction = null;
    for (const b of guesses) b.setAttribute('aria-pressed','false');
    find('forecast').textContent = '';
    find('reaction').textContent = '';
    find('reaction').className = '';
    find('swap').hidden = true;
    find('all').textContent = 'Пусть 0 < a < 10. При каких a на ' + name + ' ровно три корня? Объясни обе границы ответа.';
    find('argument').textContent = why + ' Поэтому на ' + name + ' ровно три корня при a ∈ ' + answer + '.';
    find('proof').open = false;
  }
  function reveal(showSolution) {
    find('entry').hidden = true;
    find('solved').hidden = false;
    find('checked').textContent = showSolution ? 'Корни уравнения — 1, 3, 7, 9.' : 'Верно. Нашлись все четыре корня — 1, 3, 7, 9.';
    find('working').open = showSolution;
    find('explore').hidden = false;
    update();
    find('working').querySelector('summary').focus();
  }
  function changeMode(i) {
    if (i===current.mode) return;
    dragFrom = null;
    previous = current;
    current = movingBoundary(current.a,i);
    update();
  }

  root.querySelector('form').addEventListener('submit',e=>{
    e.preventDefault();
    const message = readRoots(input.value);
    if (message) {
      find('notice').textContent = message;
      input.setAttribute('aria-invalid','true');
      input.focus();
    } else reveal(false);
  });
  input.addEventListener('input',()=>{
    input.removeAttribute('aria-invalid');
    find('notice').textContent = '';
  });
  find('solve').addEventListener('click',()=>reveal(true));
  find('reset').addEventListener('click',()=>{
    equation(root,observe);
    root.querySelector('input[name=roots]').focus();
  });
  for (const [i,b] of modes.entries()) b.addEventListener('click',()=>changeMode(i));
  // Keep the starting position of a complete drag, not its penultimate half-step.
  slider.addEventListener('input',()=>{
    if (!dragFrom) dragFrom = current;
    previous = dragFrom;
    current = movingBoundary(slider.valueAsNumber,current.mode);
    update();
  });
  slider.addEventListener('change',()=>{ dragFrom = null; });
  slider.addEventListener('blur',()=>{ dragFrom = null; });
  find('back').addEventListener('click',()=>{
    [current,previous] = [previous,current];
    dragFrom = null;
    update();
  });
  for (const [i,b] of guesses.entries()) b.addEventListener('click',()=>{
    prediction = i;
    for (const button of guesses) button.setAttribute('aria-pressed',String(button===b));
    find('forecast').textContent = 'Твой прогноз — ' + count(i) + '. Почему ты так думаешь?';
    find('swap').hidden = false;
  });
  find('swap').addEventListener('click',()=>{
    if (prediction === null) return;
    const chosen = prediction;
    changeMode(current.mode^1);
    const why = roots.includes(current.a)
      ? 'Корень ' + fmt(current.a) + (current.closed ? ' теперь входит в промежуток.' : ' теперь не входит в промежуток.')
      : 'При x = ' + fmt(current.a) + ' нет корня. Смена скобки не меняет список.';
    const actual = current.inside.length, ok = chosen===actual;
    find('reaction').textContent = 'Прогноз — ' + count(chosen) + '. ' +
      (ok ? 'Верно. ' : 'На прямой — ' + count(actual) + '. ') + why;
    find('reaction').className = ok ? 'nx-success' : 'nx-alert';
    root.dispatchEvent(new CustomEvent('studio-forecast',{
      bubbles:true,detail:{interval:current.interval,guess:chosen,actual}
    }));
    modes[current.mode].focus();
    find('reaction').scrollIntoView({block:'nearest'});
  });
}

// A fixed difference d joins exactly adjacent members of each residue class mod d.
export function differenceStudy(n,d) {
  if (!Number.isInteger(n) || !Number.isInteger(d) || d<1 || d>=n || n>20) throw new RangeError('Нужно 1 ≤ d < N ≤ 20.');
  const rows = Array.from({length:d},()=>[]);
  for (let x=1;x<=n;x++) rows[(x-1)%d].push(x);
  const first=[], second=[], mandatory=[];
  for (const row of rows) {
    const odd = row.length%2;
    row.forEach((x,i)=>{
      if (i%2===0) first.push(x);
      if (odd && i%2===0) mandatory.push(x);
      if (i%2===(odd ? 0 : 1)) second.push(x);
    });
  }
  for (const xs of [first,second,mandatory]) xs.sort((a,b)=>a-b);
  return {rows,first,second,mandatory,max:first.length};
}
function rowSum(rows) {
  const amounts = new Map();
  for (const row of rows) {
    const k=Math.ceil(row.length/2);
    amounts.set(k,(amounts.get(k)||0)+1);
  }
  return [...amounts].map(([k,m])=>m>1 ? m + ' · ' + k : String(k)).join(' + ');
}
function options(lo,hi) {
  return Array.from({length:hi-lo+1},(_,i)=>'<option>'+ (lo+i) + '</option>').join('');
}

function cards(root,observe) {
  root.innerHTML = `
    <section class="nx-panel nx-cards" aria-label="Опыт с запрещённой разностью">
      <div class="nx-head">
        <h2>Какие карточки незаменимы?</h2>
        ${link('reset','Сначала','nx-reset')}
      </div>
      <p>Возьми как можно больше карточек. Для каждой выбранной карточки реши, можно ли собрать набор того же размера без неё. Обоснуй ответ.</p>
      <div class="nx-fields">
        <label>Числа от 1 до<select data-nx="n">${options(6,20)}</select></label>
        <label>Запрещённая разность<select data-nx="d"></select></label>
      </div>
      <div class="nx-sheet">
        <div class="nx-pair">
          <strong data-nx="rule"></strong>
          ${link('group','Разложить по рядам','nx-link')}
        </div>
        <div class="nx-board" data-nx="board" role="group" aria-label="Нажимай на карточки, чтобы взять или вернуть их"></div>
        <p class="nx-note" data-nx="hint"></p>
      </div>
      <div class="nx-report" role="status" aria-atomic="true">
        <p data-nx="chosen"></p><p data-nx="conflicts"></p>
      </div>
      <div class="nx-actions">
        ${link('keep','Проверить и сохранить','nx-main')}
        ${link('clear','Вернуть все карточки')}
      </div>
      <p class="nx-note">Сравни до трёх разных наборов наибольшего размера. У каждого условия свой список. Он хранится, пока ты здесь.</p>
      <p data-nx="result" role="status"></p>
      <div data-nx="memory" hidden>
        <h3>Сравни свои наборы</h3>
        <div data-nx="examples"></div>
        <p data-nx="common"></p>
      </div>
      <details class="nx-step" data-nx="limit">
        <summary>Почему больше не получится?</summary>
        <div data-nx="estimate"></div>
        ${link('sample','Выложить пример','nx-link')}
      </details>
      <details class="nx-step" data-nx="trap">
        <summary>Если число встретилось дважды, оно обязательно?</summary>
        <p>Проверим на маленькой задаче. Берём числа от 1 до 6 без разности 1. В наборах {1, 3, 5} и {1, 4, 6} есть единица. Сколько чисел удастся взять без неё?</p>
        <details data-nx="trap-proof"><summary>Сверить довод</summary>
          <p>Из каждой пары (1, 2), (3, 4), (5, 6) можно взять не больше одного числа. Значит, три — это максимум. Возьмём {2, 4, 6}. Получилось три без единицы.</p>
          <p>А теперь сравни {1, 3, 5} и {2, 4, 6}. Ни одно число не входит в оба набора. Каждое можно пропустить хотя бы в одном наибольшем наборе. Обязательных чисел нет.</p>
        </details>
      </details>
      <details class="nx-step" data-nx="must">
        <summary>Как найти все обязательные числа?</summary>
        <div data-nx="reason"></div>
        ${link('another','Выложить второй пример','nx-link')}
      </details>
    </section>`;
  const find = name => root.querySelector('[data-nx="' + name + '"]');
  const board = find('board'), N=find('n'), D=find('d');
  const memory = new Map();
  let n=14, d=4, model, state, grouped=false;
  const values = () => [...state.selected].sort((a,b)=>a-b);
  const conflicts = () => values().filter(x=>state.selected.has(x+d));
  function message(text='',ok=true) {
    find('result').className=ok?'nx-success':'nx-alert';
    find('result').textContent=text;
  }
  function sync() {
    const xs=values(), pairs=conflicts();
    observe([n,d,...xs]);
    const bad=new Set(pairs.flatMap(x=>[x,x+d]));
    for (const b of board.querySelectorAll('button')) {
      const x=Number(b.dataset.card);
      const must = find('must').open && model.mandatory.includes(x);
      b.classList.toggle('nx-clash',bad.has(x));
      b.classList.toggle('nx-must',must);
      b.setAttribute('aria-pressed',String(state.selected.has(x)));
      b.setAttribute('aria-label',String(x)+(bad.has(x)?', нарушает запрет':'')+(must?', обязательная карточка':''));
    }
    find('chosen').textContent='Выбрано ' + xs.length + ' из ' + n + (xs.length ? ' — '+list(xs)+'.' : '.');
    const status=find('conflicts');
    status.className=pairs.length ? 'nx-alert' : 'nx-muted';
    status.textContent=pairs.length
      ? 'Проверь ' + (pairs.length>1?'пары ':'пару ') + pairs.map(x=>'('+x+', '+(x+d)+')').join(', ') + '.'
      : xs.length ? 'Запрещённых пар нет.' : 'Нажми на карточку, чтобы взять её. Нажми ещё раз, чтобы вернуть.';
  }

  function draw() {
    const tile = x => `<button type="button" class="nx-tile" data-card="${x}">${x}</button>`;
    board.classList.toggle('nx-rows',grouped);
    board.innerHTML = grouped ? model.rows.map(row=>`
      <div class="nx-row" role="group" aria-label="Ряд от ${row[0]} с шагом ${d}">${row.map(tile).join('')}</div>`).join('')
      : Array.from({length:n},(_,i)=>tile(i+1)).join('');
    find('group').textContent=grouped?'По порядку':'Разложить по рядам';
    find('group').setAttribute('aria-pressed',String(grouped));
    find('hint').textContent=grouped
      ? 'В каждой рамке один ряд с шагом ' + d + '. Запрет связывает соседей в ряду, даже если строка перенеслась.'
      : '';
    sync();
  }

  function showExamples() {
    const saved=state.saved;
    find('memory').hidden=!saved.length;
    find('examples').innerHTML=saved.map((xs,i)=>`
      <div class="nx-example">
        <span><b>№ ${i+1}</b> ${list(xs)}</span>
        <div>
          <button type="button" class="nx-btn nx-link" data-load="${i}" aria-label="Выложить набор ${i+1}">Выложить</button>
          <button type="button" class="nx-btn nx-link" data-remove="${i}" aria-label="Убрать набор ${i+1} из сравнения">Убрать</button>
        </div>
      </div>`).join('');
    const common = saved.length ? saved[0].filter(x=>saved.every(s=>s.includes(x))) : [];
    find('common').textContent = saved.length<2
      ? 'Можно ли собрать другой набор того же размера? Обоснуй ответ.'
      : common.length
        ? 'В каждом сохранённом наборе есть ' + list(common) + '. Какие из этих чисел обязательны? Как это проверить?'
        : 'Общих чисел нет. Что можно сказать об обязательных карточках? Почему?';
  }

  function configure() {
    const key=n+'/'+d;
    if (!memory.has(key)) memory.set(key,{selected:new Set(),saved:[]});
    state=memory.get(key);
    model=differenceStudy(n,d);
    N.value=n;
    D.innerHTML=options(1,n-1);
    D.value=d;
    find('rule').textContent='Разность '+d+' запрещена';
    find('limit').open=false;
    find('must').open=false;
    find('estimate').innerHTML=`
      <p>Выпиши числа рядами с шагом ${d}. Только соседи одного ряда нарушают запрет. Разбей каждый ряд на пары соседей с начала ряда. Если в конце осталось одно число, учти и его.</p>
      <p>Из каждой пары можно взять не больше одной карточки. ${model.rows.length===1?'В этом ряду':'По всем рядам'} получим не больше ${rowSum(model.rows)}${model.rows.length===1?'':' = '+model.max}.</p>
      <p>В каждом ряду бери числа через одно, начиная с первого. Получится ${model.max} ${noun(model.max,'карточка','карточки','карточек')} без запрещённых пар. Граница достигнута.</p>`;
    find('reason').innerHTML=`
      <p>Чтобы получить максимум, в каждом ряду нужно взять столько, сколько в нём возможно. Недобор в одном ряду нельзя восполнить в другом. Разбей ряд на пары соседей. Из каждой пары бери не больше одного числа, последнее без пары можно учесть отдельно.</p>
      <p>В ряду из 2k − 1 чисел нужно выбрать k. Между соседними выбранными числами нужен пропуск. Так уйдут все k − 1 пропусков. По краям пропусков нет. Подходят только нечётные места, в том числе единственное место в ряду длины 1.</p>
      <p>В ряду из 2k чисел рассмотрим два примера. Возьмём все k нечётных мест, затем все k чётных. Общих мест нет. Значит, без каждого числа этого ряда можно обойтись. Выбор в остальных рядах менять не придётся.</p>
      <p><strong>${model.mandatory.length?'Обязательные числа — '+list(model.mandatory)+'.':'Обязательных чисел нет.'}</strong> ${model.mandatory.length?'Они подчёркнуты на карточках.':''}</p>`;
    find('another').hidden=model.mandatory.length===model.max;
    draw();
    message();
    showExamples();
  }

  function place(xs,notice) {
    state.selected=new Set(xs);
    sync();
    message(notice);
  }
  board.addEventListener('click',event=>{
    const button=event.target.closest('[data-card]');
    if (!button) return;
    const x=Number(button.dataset.card);
    if (state.selected.has(x)) state.selected.delete(x);
    else state.selected.add(x);
    sync();
    message();
  });
  find('reset').addEventListener('click',()=>{
    cards(root,observe);
    root.querySelector('[data-nx="n"]').focus();
  });
  N.addEventListener('change',()=>{
    n=Number(N.value);
    d=Math.min(d,n-1);
    grouped=false;
    configure();
  });
  D.addEventListener('change',()=>{
    d=Number(D.value);
    grouped=false;
    configure();
  });
  find('group').addEventListener('click',()=>{ grouped=!grouped; draw(); });
  find('clear').addEventListener('click',()=>place([],'Собери новый набор.'));
  find('keep').addEventListener('click',()=>{
    const xs=values();
    if (!xs.length) return message('Сначала выбери карточки.',false);
    if (conflicts().length) return message('Есть запрещённые пары. Можно ли собрать допустимый набор такого же размера? Почему?',false);
    if (xs.length<model.max) return message('Можно взять больше. Если добавить ничего не получается, попробуй изменить сам набор.',false);
    if (state.saved.some(row=>row.join()===xs.join()))
      return message('Такой набор уже есть в сравнении. Все ли наборы наибольшего размера найдены? Как это доказать?');
    if (state.saved.length>=3) return message('В сравнении уже три набора. Убери один из них и сохрани новый.',false);
    state.saved.push(xs);
    showExamples();
    message('Набор наибольшего размера сохранён. Как ты докажешь, что больше взять нельзя?');
  });
  find('examples').addEventListener('click',event=>{
    const b=event.target.closest('button');
    if (!b) return;
    if (b.hasAttribute('data-load')) {
      place(state.saved[Number(b.dataset.load)],'Набор на столе. Изменения не затронут сохранённый пример.');
      board.querySelector('button').focus();
    } else {
      const i=Number(b.dataset.remove);
      state.saved.splice(i,1);
      showExamples();
      const buttons=find('examples').querySelectorAll('[data-remove]');
      (buttons[Math.min(i,buttons.length-1)] || find('keep')).focus();
      message('Пример убран из сравнения. Выбор на столе прежний.');
    }
  });
  find('sample').addEventListener('click',()=>{
    place(model.first,'В каждом ряду выбраны нечётные места. Проверь соседей.');
    grouped=true;
    draw();
    board.querySelector('button').focus();
  });
  find('another').addEventListener('click',()=>{
    place(model.second,'В рядах чётной длины выбраны чётные места. В остальных — нечётные.');
    grouped=true;
    draw();
    board.querySelector('button').focus();
  });
  find('must').addEventListener('toggle',sync);
  configure();
}

export function mountNumbers(root,n,observe=()=>{}) {
  if (n===18) equation(root,observe);
  else if (n===19) cards(root,observe);
  else throw new RangeError('Выбери задание 18 или 19.');
}
