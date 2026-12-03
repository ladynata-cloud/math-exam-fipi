import { activities, normalized } from './catalog.js';

const options = normalized(Object.fromEntries(new URLSearchParams(location.search)));
const activity = activities[options.kind];
const root = document.querySelector('#exercise');
const embedded = window.parent !== window;
const setB = options.variant === 'b';
document.body.dataset.theme = options.theme;
document.body.classList.toggle('embedded', embedded);
const title = options.title || activity.title;
document.title = title + ' · MathExam';

function node(tag, value, cls) {
  const item = document.createElement(tag);
  if (value !== undefined) item.textContent = value;
  if (cls) item.className = cls;
  return item;
}

function heading(parent, value) {
  const element = node('h2', value);
  element.tabIndex = -1;
  parent.append(element);
  return element;
}

function section(label, focus = false) {
  const area = node('section', undefined, 'step');
  root.append(area);
  const h = heading(area, label);
  if (focus) h.focus({preventScroll: false});
  return area;
}

function hint(area, text) {
  const more = node('details', undefined, 'hint');
  more.append(node('summary', 'Нужна подсказка?'), node('p', text));
  area.append(more);
}

function button(label, fn, primary = false) {
  const b = node('button', label, primary ? 'primary' : '');
  b.type = 'button';
  b.addEventListener('click', fn);
  return b;
}

function feedback(area) {
  const status = node('p', '', 'feedback');
  status.setAttribute('role', 'status');
  area.append(status);
  return status;
}

function advance(area, message, label, next) {
  area.querySelectorAll('button, input, select').forEach(el => { el.disabled = true; });
  const control = button(label, () => {
    control.remove();
    next();
  }, true);
  area.append(node('p', message), control);
  control.focus();
}

function numberField(form, caption, key) {
  const lab = node('label', caption);
  const input = node('input');
  input.id = key;
  input.inputMode = 'numeric';
  input.autocomplete = 'off';
  lab.htmlFor = key;
  form.append(lab, input);
  return input;
}

function readWhole(input) {
  const value = input.value.trim();
  return /^\d{1,6}$/.test(value) ? Number(value) : NaN;
}

function check(form, onSubmit) {
  const b = node('button', 'Проверить', 'primary');
  b.type = 'submit';
  form.append(b);
  form.addEventListener('submit', event => { event.preventDefault(); onSubmit(); });
}

function link(label, href) {
  const a = node('a', label);
  a.href = href;
  if (embedded) a.target = '_top';
  return a;
}

// Each question changes one condition of the investigation the learner just finished.
const oralQuestions = {
  formula: {
    a: [
      'Из спичек выложили цепочку из четырёх пятиугольников. Каждая сторона — одна спичка. У соседей одна общая сторона, других общих сторон нет. Сколько понадобилось спичек?',
      '17 спичек. На первый пятиугольник ушло пять спичек, а каждый из трёх следующих добавляет четыре. Получается 5 + 3 · 4 = 17.'
    ],
    b: [
      'В цепочке шесть шестиугольников из спичек. Каждая сторона — одна спичка. У соседей одна общая сторона, других общих сторон нет. Сколько спичек в цепочке?',
      '31 спичка. На первый шестиугольник ушло шесть спичек. У каждого следующего одна сторона уже есть. Всего 6 + 5 · 5 = 31.'
    ]
  },
  price: {
    a: [
      'Товар подешевел с 500 до 400 ₽. На сколько процентов нужно поднять новую цену, чтобы вернуться к 500 ₽?',
      'На 25%. Не хватает 100 ₽. Это четверть от 400 ₽, так что прибавить нужно 25% от новой цены.'
    ],
    b: [
      'Товар подешевел с 800 до 600 ₽. Продавец поднял новую цену на 25%. Сколько рублей ещё не хватает до прежней цены?',
      '50 ₽. Четверть от 600 ₽ равна 150 ₽. На новом ценнике 750 ₽, а до 800 ₽ не хватает ещё 50 ₽.'
    ]
  },
  counter: {
    a: [
      '«Квадрат любого нечётного числа делится на 3». Какое из чисел, 3 или 5, поможет опровергнуть утверждение? Почему?',
      'Подходит 5. Его квадрат равен 25, а 25 при делении на 3 даёт остаток 1. А 3 · 3 = 9 делится на 3. Этот пример согласуется с утверждением.'
    ],
    b: [
      '«Сумма двух нечётных чисел никогда не делится на 6». Какие два числа опровергнут слово «никогда»?',
      'Например, 1 и 5. Оба числа нечётные, а их сумма равна 6 и делится на 6 нацело. Подойдёт и другая пара с этим свойством.'
    ]
  }
};

function finish(area, explanation, retried) {
  area.querySelectorAll('button,input,select').forEach(el => { el.disabled = true; });
  const done = section(retried ? 'Получилось после исправления' : 'Новый пример решён с первой попытки', true);
  done.append(node('p', explanation));
  const other = new URL(location.pathname, location.origin);
  other.searchParams.set('kind', options.kind);
  other.searchParams.set('variant', setB ? 'a' : 'b');
  const links = node('div', undefined, 'row');
  links.append(link('Другой набор задач', other.href), link(activity.next, activity.route));
  done.append(links);
  const [question, answer] = oralQuestions[options.kind][options.variant];
  const discussion = node('details', undefined, 'hint');
  const solution = node('details', undefined, 'hint');
  solution.append(node('summary', 'Сверить объяснение'), node('p', answer));
  discussion.append(node('summary', 'Обсудить ещё один вопрос'), node('p', question), solution);
  done.append(discussion);
}

root.append(node('p', activity.subject + ' · ' + (setB ? 'Набор Б' : 'Набор А'), 'eyebrow'), node('h1', title));

function matchModel(area, triangles, initial) {
  const box = node('div', undefined, 'model');
  const controls = node('div', undefined, 'chipset');
  controls.setAttribute('role', 'group');
  controls.setAttribute('aria-label', 'Длина ряда');
  const drawing = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  drawing.setAttribute('viewBox', '0 0 240 65');
  drawing.setAttribute('aria-hidden', 'true');
  const caption = node('p');
  caption.setAttribute('aria-live', 'polite');
  function draw(n) {
    drawing.replaceChildren();
    function line(x1, y1, x2, y2) {
      const l = document.createElementNS(drawing.namespaceURI, 'line');
      for (const [k,v] of Object.entries({x1,y1,x2,y2,stroke:'currentColor','stroke-width':3,'stroke-linecap':'round'})) l.setAttribute(k,v);
      drawing.append(l);
    }
    if (triangles) {
      const y = i => i % 2 ? 10 : 52;
      for (let i=0; i<=n; i++) line(10+i*20,y(i),30+i*20,y(i+1));
      for (let i=0; i<n; i++) line(10+i*20,y(i),50+i*20,y(i));
    } else {
      for (let i=0; i<=n; i++) line(10+i*40,10,10+i*40,50);
      for (let i=0; i<n; i++) {
        line(10+i*40,10,50+i*40,10);
        line(10+i*40,50,50+i*40,50);
      }
    }
    caption.textContent = 'Фигур в ряду: ' + n + '. Спичек: ' + ((triangles ? 2 : 3)*n+1) + '.';
    [...controls.children].forEach((el,i) => el.setAttribute('aria-pressed',String(i+1 === n)));
  }
  for (let n=1; n<=4; n++) controls.append(button(String(n), () => draw(n)));
  box.append(drawing, controls, caption);
  area.append(box);
  draw(initial);
}

function formula() {
  const area = section('Сколько спичек в ряду квадратов?');
  area.append(node('p', 'Каждая пара соседних квадратов имеет одну общую сторону. Измените длину ряда и соберите формулу для n квадратов.'));
  matchModel(area, false, setB ? 3 : 2);
  const form = node('form', undefined, 'row');
  const coeff = numberField(form, 'Множитель при n', 'factor');
  const extra = numberField(form, 'Сколько прибавить', 'extra');
  const equation = node('output', '? · n + ?', 'sum');
  function update() { equation.textContent = (coeff.value || '?')+' · n + '+(extra.value || '?'); }
  form.addEventListener('input', update);
  area.append(equation, form);
  hint(area, 'Сравните ряд из двух квадратов с рядом из трёх. Сколько спичек добавилось? Как из этого числа получить четыре спички для первого квадрата?');
  const status = feedback(area);
  check(form, () => {
    const k=readWhole(coeff), b=readWhole(extra);
    if (!Number.isFinite(k+b)) { status.textContent='Запишите два целых неотрицательных числа.'; return; }
    if (k!==3 || b!==1) {
      const n=k+b===4 ? 2 : 1;
      status.textContent='При n = '+n+' ваша формула даёт '+(k*n+b)+'. На рисунке спичек '+(3*n+1)+'. Проверьте общую сторону.';
      return;
    }
    status.textContent='';
    advance(area,'3n + 1. В первом квадрате четыре спички, а каждый следующий добавляет три.','Попробовать с треугольниками',triangleTransfer);
  });
}

function triangleTransfer() {
  const area = section('Новый ряд из треугольников',true);
  const total = setB ? 19 : 15;
  area.append(node('p','Соседние треугольники делят одну сторону. Сколько треугольников получится в длинном ряду из '+total+' спичек?'));
  matchModel(area,true,2);
  const form = node('form',undefined,'row');
  const answer = numberField(form,'Число треугольников','triangles');
  area.append(form);
  const status=feedback(area);
  let retried=false;
  check(form,()=>{
    const n=readWhole(answer);
    if (!Number.isFinite(n)) {status.textContent='Введите целое число треугольников.';return;}
    if (2*n+1!==total) {retried=true;status.textContent=n===0?'При нуле треугольников ряда нет.':'Для '+n+' треугольников понадобилось бы '+(2*n+1)+' спичек. Сравните с условием.';return;}
    status.textContent='';
    finish(area,'Одна начальная спичка и ещё по две на каждый треугольник. Проверка: 1 + 2 · '+n+' = '+total+'.',retried);
  });
}

const priceSet = setB ? {start:1200,p:25,transfer:600,cut:20,second:25} : {start:1000,p:20,transfer:800,cut:25,second:10};
function receipt(area, rows) {
  const box=node('div',undefined,'model');
  for (const [label,value] of rows) {
    const row=node('div',undefined,'price-line');
    row.append(node('span',label),node('strong',value));
    box.append(row);
  }
  area.append(box);
}

function price() {
  const {start,p}=priceSet, after=start*(100-p)/100;
  const area=section('Вернулась ли прежняя цена?');
  area.append(node('p','Покупатель рассуждает: «Скидка '+p+'%, потом повышение на '+p+'%. Значит, цена снова '+start+' ₽». От какой цены нужно считать повышение?'));
  receipt(area,[['До скидки',start+' ₽'],['После скидки '+p+'%',after+' ₽']]);
  const actions=node('div',undefined,'row');
  area.append(actions);
  hint(area,'Вспомните, какая сумма стояла на ценнике непосредственно перед повышением.');
  const status=feedback(area);
  actions.append(button(start+' ₽',()=>{status.textContent='Это цена до скидки. В момент повышения на ценнике уже другая сумма.';}),button(after+' ₽',()=>{
    status.textContent='';
    advance(area,'Основание второго процента — '+after+' ₽.','Рассчитать цену',priceTotal);
  }));
}

function priceTotal() {
  const {start,p}=priceSet, after=start*(100-p)/100;
  const amount=after*p/100, total=after+amount;
  const area=section('Исправьте чек',true);
  area.append(node('p','После скидки товар стоил '+after+' ₽. Эту цену повысили на '+p+'%. Сколько теперь заплатит покупатель?'));
  const form=node('form',undefined,'row');
  const answer=numberField(form,'Новая цена в рублях','price-total');
  area.append(form);
  hint(area,'Сначала найдите прибавку: цену после скидки умножьте на процент и разделите на 100. Затем прибавьте её к цене после скидки.');
  const status=feedback(area);
  check(form,()=>{
    const n=readWhole(answer);
    if(n!==total){status.textContent=n===amount?'Это только прибавка. Прибавьте её к цене после скидки.':n===start?'Одинаковые проценты взяты от разных цен. Проверьте сумму прибавки.':'Введите новую цену: стоимость после скидки плюс прибавка.';return;}
    status.textContent='';advance(area,after+' + '+amount+' = '+total+' ₽. Покупатель ошибся, когда взял прежнее основание.','Решить новый пример',priceTransfer);
  });
}

function priceTransfer() {
  const {transfer:start,cut,second}=priceSet, after=start*(100-cut)/100, total=after*(100-second)/100;
  const area=section('Теперь две скидки подряд',true);
  area.append(node('p','Товар стоил '+start+' ₽. Сначала цену снизили на '+cut+'%, затем новую цену снизили ещё на '+second+'%. Сколько рублей нужно заплатить?'));
  const form=node('form',undefined,'row'), answer=numberField(form,'Цена после двух скидок в рублях','two-discounts');
  area.append(form);
  const status=feedback(area);
  let retried=false;
  check(form,()=>{
    const n=readWhole(answer);
    if(!Number.isFinite(n)){status.textContent='Введите целое число рублей.';return;}
    if(n!==total){retried=true;status.textContent=n===start*(100-cut-second)/100?'Вы сложили проценты. Вторая скидка относится к уже сниженной цене.':'Запишите цену после первой скидки и отдельно вычислите вторую скидку от этой суммы.';return;}
    status.textContent='';finish(area,'После первой скидки цена '+after+' ₽, после второй '+after+' − '+(after-total)+' = '+total+' ₽.',retried);
  });
}

function counter(transfer=false) {
  const area=section(transfer?'Новое утверждение':'Можно ли верить слову «всегда»?',transfer);
  // Two equivalent sets change the divisor/operation while keeping a solvable claim.
  const even=transfer;
  const divisor=even?(setB?12:8):(setB?6:4);
  const op=even?' · ':' + ';
  const claim=(even?'Произведение двух чётных':'Сумма двух нечётных')+' положительных чисел всегда делится на '+divisor+'.';
  area.append(node('p',claim,'sum'),node('p','Подберите два числа от 1 до 99. Можно взять одно и то же число дважды. Нужен пример, в котором деление даёт остаток.'));
  const form=node('form',undefined,'row'),a=numberField(form,'Первое число',even?'even-a':'odd-a'),b=numberField(form,'Второе число',even?'even-b':'odd-b');
  area.append(form);
  if (!transfer) hint(area,'Сначала проверьте любую подходящую пару. Если делится нацело, измените одно число на 2 и проверьте снова.');
  const status=feedback(area);
  let retried=false;
  check(form,()=>{
    const x=readWhole(a),y=readWhole(b);
    if (![x,y].every(i=>Number.isInteger(i)&&i>=1&&i<=99)) {status.textContent='Запишите два целых числа от 1 до 99.';return;}
    if ([x,y].some(i=>i%2!==(even?0:1))) {retried=true;status.textContent=even?'Оба числа должны быть чётными.':'Оба числа должны быть нечётными.';return;}
    const v=even?x*y:x+y, rem=v%divisor, expression=x+op+y+' = '+v;
    if (!rem) {retried=true;status.textContent=expression+'. Делится на '+divisor+' нацело. Эта пара подтверждает один случай. Поищите исключение.';return;}
    const proof=expression+'. Остаток при делении на '+divisor+' равен '+rem+'. Одного исключения достаточно, чтобы опровергнуть «всегда».';
    status.textContent='';
    if (transfer) finish(area,proof,retried);
    else advance(area,proof,'Проверить другое утверждение',()=>counter(true));
  });
}

if (options.kind === 'proof') {
  const {startProof} = await import('./proof.js');
  startProof({setB, section, node, button, feedback, hint, advance, link, activity});
} else {
  ({formula,price,counter})[options.kind]();
}

if (embedded && 'ResizeObserver' in window) {
  // Only layout crosses the frame boundary. No exercise state leaves this page.
  const observer=new ResizeObserver(()=>{
    try { parent.postMessage({type:'mx-widget-height',height:Math.ceil(root.getBoundingClientRect().height)+2},location.origin); } catch {}
  });
  observer.observe(root);
}
