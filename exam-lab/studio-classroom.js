// The Studio renders single-page exercises in #main. Use its public models to
// keep projector checks in sync with the sliders, without reading the notebook.
import {boxModel, trapezoidModel} from '/ege-profil/masterskaya/geometry.js';
import {differenceStudy, movingBoundary} from '/ege-profil/masterskaya/numbers.js';
import {findCard} from '/ege-profil/masterskaya/practice.js';
import {tasks as pairs} from '/assets/profile-workshops/pair/content.js';

const $ = selector => document.querySelector(selector);
const read = selector => $(selector)?.textContent.trim();
const barTitle = () => read('#main h1, #main h2') || 'Мастерская решений';
const ranges = () => [...document.querySelectorAll('[data-gx-slider]')];
const selected = () => $('[data-gx-mode][aria-pressed=true]');
const cards = () => [...document.querySelectorAll('select[data-nx]')];

// Only share public problem parameters. Leave guesses, reveals and drafts out.
function address() {
  const url = new URL(location.href);
  url.searchParams.delete('variant');
  if (selected()) {
    url.searchParams.set('variant',[selected().dataset.gxMode,...ranges().map(el=>el.value)].join(','));
  } else if (cards().length) {
    url.searchParams.set('variant',cards().map(el=>el.value).join(','));
  }
  return url.href;
}

function openVariant() {
  const values = new URL(location.href).searchParams.get('variant')?.split(',');
  if (!values || !values.every(x=>/^-?\d{1,2}(?:\.5)?$/.test(x))) return;
  if (selected() && values.length === ranges().length+1) {
    const mode = values.shift();
    for (const [i,input] of ranges().entries()) {
      input.value = values[i]; // native range input enforces bounds and step
      input.dispatchEvent(new Event('input'));
    }
    document.querySelectorAll('[data-gx-mode]')[Number(mode)]?.click();
  } else if (cards().length === values.length) {
    for (const [i,input] of cards().entries()) {
      if (![...input.options].some(option=>option.value === values[i])) return;
      input.value = values[i];
      input.dispatchEvent(new Event('change'));
    }
  }
}

function experiment(number) {
  const controls = Object.fromEntries(ranges().map(el=>[el.dataset.gxSlider,el.valueAsNumber]));
  const {a,b,h,m,shift} = controls;
  if (number === '14' && selected()) {
    const data = boxModel(a,b,h,selected().textContent);
    const diag = Number.isInteger(Math.sqrt(data.diag2)) ? Math.sqrt(data.diag2) : '√'+data.diag2;
    return ['Какие две прямые в грани перпендикулярны отрезку из C₁?',
      'Проекция — A'+data.foot+'. Угол C₁A'+data.foot+' имеет синус '+data.rise+'/'+diag+'.'];
  }
  if (number === '17' && selected()) {
    const model = trapezoidModel(m,b,h,shift);
    return selected().dataset.gxMode === '1'
      ? ['Какие подобные треугольники содержат PO и OQ?', 'PO = OQ = '+model.half+'. PQ = '+model.section+'.']
      : ['Какой общий треугольник можно добавить к MBO и NCO?', 'S(MBO) = S(NCO) = '+model.areas[1]+'. У MNB и MNC равные высоты к общему основанию MN.'];
  }
  if (number === '18') {
    const mode = $('.nx-modes [aria-pressed=true]')?.dataset.mode;
    const domain = movingBoundary(0, Number(mode || 0));
    const range = $('[data-nx=explore]')?.hidden ? '' : ' На '+domain.name+' три корня при a ∈ '+domain.answer+'.';
    return ['Оба ли знака выражения под модулем учтены?', 'Корни на всей прямой — 1, 3, 7, 9.' + range];
  }
  if (number === '19' && cards().length === 2) {
    const model = differenceStudy(...cards().map(el=>Number(el.value)));
    return ['Какую роль играют соседи в каждом ряду с шагом, равным запрещённой разности?',
      'Максимум — '+model.max+'. '+(model.mandatory.length ? 'Обязательные карточки — '+model.mandatory.join(', ')+'.' : 'Обязательных карточек нет.')];
  }
}

function check() {
  const [page,number,step] = location.hash.slice(1).split('/');
  if (page === 'lab') return experiment(number);
  if (page === 'lesson' && ['pair-a','pair-b'].includes(step)) {
    const entry = pairs[number]?.[step === 'pair-a' ? 0 : 1];
    if (entry) return [entry.hints[0],entry.fields.map(f => f.label+' — '+f.answer).join('. ')];
  }
  if (page === 'lesson' && step === 'try') {
    return ({
      14: ['Что у двух прямоугольных треугольников общее?', 'Угол с основанием ABCD больше. Углам противолежат катеты 12 и 4 при общей гипотенузе.'],
      17: ['Какую общую часть можно добавить к MBO и NCO?', 'Добавь MNO. У треугольников MNB и MNC общее основание и равные высоты, значит, площади MBO и NCO равны.'],
      18: ['Какие значения x останутся на отрезке, если выделить полный квадрат?', 'При a = 3 имеем (x − 2)² = 2. На [0; 3] останется один корень 2 − √2.'],
      19: ['Для любого ли числа есть вторая карточка до запрещённой суммы?', 'Для суммы 11 есть пять непересекающихся пар. При запрете суммы 12 подходят все числа от 1 до 6.']
    })[number];
  }
  if (page === 'repeat') {
    const entry = findCard(number);
    if (entry) return [entry.question,entry.label+' — '+entry.answer+'. '+entry.solution.at(-1)];
  }
  if (page === 'review') return ['Какая строка в рассуждении требует доказательства?',read('.work .model p')];
  if (page === 'beyond') return ['Как доказать, что других вариантов нет?',read('.beyond-key')];
  if ($('.cover')) return ['Что общего у трёх прямоугольных треугольников?', 'Угол с гранью ADD₁A₁ наибольший. При общей гипотенузе ему противолежит самый длинный катет.'];
  if ($('.pw-model p')) return [read('.pw-prompt p, .pw-tip p'), read('.pw-model p:last-child')];
}

function ready() {
  openVariant();
  const title = $('.mx-classbar span');
  if (title) title.textContent = barTitle();
  window.addEventListener('hashchange', () => {
    if (title) title.textContent = barTitle();
  });
  if (!window.MathExamClassroom.projector) return;
  window.MathExamProjection = () => {
    const [question,answer] = check() || [];
    return {title:barTitle(),question,answer,url:address()};
  };
}
if (document.readyState === 'complete') ready();
else window.addEventListener('load',ready,{once:true});
