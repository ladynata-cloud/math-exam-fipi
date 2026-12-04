const svgNS = 'http://www.w3.org/2000/svg';

function draw(parent, tag, attrs, text) {
  const part = document.createElementNS(svgNS, tag);
  for (const [name, value] of Object.entries(attrs)) part.setAttribute(name, value);
  if (text) part.textContent = text;
  parent.append(part);
  return part;
}

function figure(caption) {
  const svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('class', 'proof-figure');
  svg.setAttribute('viewBox', '0 0 320 180');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', caption);
  return svg;
}

function line(svg, d, attrs = {}) {
  return draw(svg, 'path', {d, fill:'none', stroke:'currentColor', 'stroke-width':2, ...attrs});
}

function label(svg, x, y, text) {
  return draw(svg, 'text', {x, y, 'text-anchor':'middle'}, text);
}

const decimal = new Intl.NumberFormat('ru', {maximumFractionDigits:1, minimumFractionDigits:1});

function medianModel(area, ui) {
  // One coordinate unit is 36 SVG units. B=(-3,0), C=(3,0), A=(x,3).
  const {node, setB} = ui;
  const svg = figure('Треугольник ABC. M — середина BC. Положение A можно менять ползунком.');
  const outline = line(svg, '');
  const median = line(svg, '', {class:'split','stroke-width':3});
  line(svg, 'M106 134v12 M214 134v12');
  const corner = line(svg, 'M160 130h10v10');
  label(svg, 51, 163, 'B'); label(svg, 160, 163, 'M'); label(svg, 270, 163, 'C');
  const apex = draw(svg, 'circle', {cy:32,r:6,fill:'var(--accent)'});
  const name = label(svg, 0, 20, 'A');
  const handle = draw(svg, 'circle', {cy:32,r:15,fill:'transparent',class:'apex'});
  const slider = node('input', undefined, 'proof-range');
  Object.assign(slider, {type:'range',min:'-2',max:'2',step:'0.5',value:'0',id:'proof-move'});
  const caption = node('label', 'Положение вершины A');
  const instruction = node('p', 'Перетащите вершину или передвиньте ползунок. Стрелки на клавиатуре сдвигают A на 0,5 единицы.');
  instruction.id = 'proof-move-help';
  slider.setAttribute('aria-describedby', instruction.id+' proof-reading');
  caption.htmlFor = slider.id;
  const reading = node('p', '', 'proof-measures');
  reading.id = 'proof-reading';
  area.append(svg, instruction, caption, slider, reading);
  function paint() {
    const x = Number(slider.value), px = 160 + 36*x;
    outline.setAttribute('d', 'M52 140 L'+px+' 32 L268 140 Z');
    median.setAttribute('d','M'+px+' 32 L160 140');
    for (const dot of [apex,handle]) dot.setAttribute('cx', px);
    name.setAttribute('x',px);
    corner.style.display = x === 0 ? '' : 'none';
    const direction = baseX => Math.atan2(baseX-x, 3)*180/Math.PI;
    const left = direction(0)-direction(-3), right = direction(3)-direction(0);
    slider.setAttribute('aria-valuetext',x === 0 ? 'Над серединой основания' : String(Math.abs(x)).replace('.',',')+' ед. '+(x<0?'влево':'вправо'));
    reading.textContent = setB
      ? 'Площади ABM и ACM — по 4,5 кв. ед. Боковые стороны AB ≈ '+decimal.format(Math.hypot(x+3,3))+' и AC ≈ '+decimal.format(Math.hypot(x-3,3))+' ед.'
      : 'BM = MC = 3 ед. Углы при вершине A: ∠BAM ≈ '+decimal.format(left)+'°, ∠MAC ≈ '+decimal.format(right)+'°.';
  }
  slider.addEventListener('input', paint);
  function move(e) {
    const matrix = svg.getScreenCTM();
    if (!matrix) return;
    const p = new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse());
    slider.value = String(Math.max(-2, Math.min(2, Math.round((p.x-160)/18)/2)));
    paint();
  }
  handle.addEventListener('pointerdown', e => {
    if (slider.disabled || !e.isPrimary || e.button !== 0) return;
    handle.setPointerCapture(e.pointerId);
  });
  handle.addEventListener('pointermove', e => {
    if (!slider.disabled && handle.hasPointerCapture(e.pointerId)) move(e);
  });
  paint();
  return slider;
}

function transferFigure(areas) {
  const svg = figure(areas ? 'В треугольнике KRT точка D лежит на RT, RD = 4, DT = 6.' : 'Треугольник PQR обращён вершиной P вправо. PQ = PR, N — середина QR.');
  if (areas) {
    line(svg,'M45 138 L110 37 L270 138 Z');
    line(svg,'M110 37 L135 138',{class:'split'});
    label(svg, 110, 26, 'K'); label(svg, 44, 161, 'R'); label(svg, 135, 161, 'D'); label(svg, 270, 161, 'T');
    label(svg, 88, 132, '4'); label(svg, 203, 132, '6');
  } else {
    line(svg,'M65 27 L256 90 L65 153 Z');
    line(svg,'M65 90 H256',{class:'split'});
    line(svg,'M60 58 h10 M60 122 h10 M155 50 l-4 12 M160 52 l-4 12 M151 117 l4 12 M156 115 l4 12');
    label(svg, 50, 29, 'Q'); label(svg, 50, 96, 'N'); label(svg, 50, 158, 'R'); label(svg, 271, 96, 'P');
  }
  return svg;
}

export function startProof(ui) {
  const {setB, section, node, button, feedback, hint, advance, link, activity} = ui;
  function choices(area, items, action) {
    const list = node('div', undefined, 'proof-options');
    for (const [index, title] of items.entries()) list.append(button(title, () => action(index)));
    area.append(list);
  }
  const area = section('Какую строку впервые нельзя обосновать?');
  area.append(node('p', 'В треугольнике ABC точка M — середина стороны BC. Прочитайте рассуждение сверху вниз и выберите первую строку, для которой не хватает данных.'));
  const claims = setB ? [
    '1. BM = MC, поскольку M — середина BC.',
    '2. Площади ABM и ACM равны: основания равны и высота к прямой BC общая.',
    '3. Раз площади равны, треугольники ABM и ACM равны.',
    '4. Значит, AB = AC как соответствующие стороны.'
  ] : [
    '1. BM = MC, поскольку M — середина BC.',
    '2. Значит, ∠BAM = ∠MAC.',
    '3. Поэтому AM — биссектриса угла BAC.'
  ];
  const bad = setB ? 2 : 1;
  choices(area, claims, index => {
    if (index !== bad) {
      status.textContent = index === 0 ? 'Равенство отрезков дано определением середины. Проверьте следующий переход.'
        : index < bad ? 'Высота из A к прямой BC действительно общая. Что можно заключить из равенства площадей?'
        : 'Эта строка следует из предыдущей. Проверьте, где впервые появился необоснованный вывод.';
      return;
    }
    status.textContent = '';
    advance(area, setB ? 'Равные площади ещё не дают признака равенства треугольников.' : 'Середина делит сторону пополам. Что при этом происходит с углом?', 'Проверить на чертеже', explore);
  });
  hint(area, 'Отделите то, что известно о стороне BC, от того, что автор заключил об угле или треугольниках.');
  const status = feedback(area);

  function explore() {
    const step = section('Постройте контрпример', true);
    step.append(node('p', setB ? 'Сдвиньте A в сторону, чтобы при равных площадях стороны AB и AC имели разные длины.' : 'Сдвиньте A в сторону так, чтобы медиана сохранилась, а два угла при A стали разными.'));
    const slider = medianModel(step, ui);
    const check = button('Проверить мой чертёж', () => {
      if (Number(slider.value) === 0) {
        note.textContent = 'Сейчас A над M и треугольник симметричен. Потяните вершину в сторону или нажмите стрелку на ползунке.';
        return;
      }
      note.textContent = '';
      advance(step, setB
        ? 'Высота к BC общая, BM = MC. Площади остаются равными при любом таком сдвиге. Однако AB и AC теперь различны: у треугольников разные длины соответствующих сторон.'
        : 'В этом положении AB и AC различны. Если бы AM делила угол пополам, по теореме о биссектрисе отношение BM к MC равнялось бы отношению AB к AC. Но первое равно 1, а второе отличается от 1.', 'Исправить доказательство', repair);
    },true);
    step.append(check);
    const note = feedback(step);
  }

  function repair() {
    const step = section('Какое условие устранит пробел?', true);
    step.append(node('p', 'Сохраните M в середине BC. Выберите дополнительное условие, которое гарантирует равенство треугольников ABM и ACM.'));
    choices(step, ['AM — общая сторона', 'AB = AC', 'Площади ABM и ACM равны'], index => {
      if (index !== 1) {
        note.textContent = index === 0 ? 'AM была общей и в вашем контрпримере. Какая ещё пара сторон должна стать равной?' : 'На сдвинутом чертеже площади уже равны. Такого равенства недостаточно.';
        return;
      }
      note.textContent = '';
      advance(step, 'Теперь AB = AC по новому условию, BM = MC по условию о середине, AM — общая. Треугольники равны по трём сторонам, поэтому ∠BAM = ∠MAC.', 'Самостоятельная задача', transfer);
    });
    const note = feedback(step);
  }

  function transfer() {
    const step = section(setB ? 'Как разделилась площадь?' : 'Какой угол получился у середины?', true);
    step.append(node('p', setB ? 'В треугольнике KRT точка D лежит на RT. RD = 4, DT = 6, площадь KRD равна 12. Найдите площадь KDT и обоснуйте вычисление.' : 'В треугольнике PQR даны PQ = PR и QN = NR, точка N лежит на QR. Найдите ∠PNQ. Объясните, почему этот угол имеет именно такую величину.'), transferFigure(setB));
    const form = node('form');
    const lab = node('label',setB ? 'Площадь KDT в квадратных единицах' : 'Величина угла PNQ в градусах');
    const input = node('input');
    input.type='text'; input.id='proof-number'; input.inputMode='decimal'; input.autocomplete='off'; lab.htmlFor=input.id;
    const row=node('div',undefined,'row'); row.append(lab,input);
    const notesLabel = node('label','Расскажите обоснование вслух или запишите здесь. Черновик виден только в этой вкладке.');
    notesLabel.htmlFor='proof-reason';
    const notes = node('textarea',undefined,'proof-notes');
    notes.id='proof-reason'; notes.maxLength=1200;
    const submit = node('button','Проверить число и сверить доводы','primary'); submit.type='submit';
    form.append(row,notesLabel,notes,submit); step.append(form);
    const note = feedback(step);
    form.addEventListener('submit',e=>{
      e.preventDefault();
      if (submit.disabled) return;
      const raw=input.value.trim();
      const exact=raw.match(/^0*(\d+?)(?:[,.]0+)?$/);
      if (!exact || exact[1] !== (setB ? '18' : '90')) {
        note.textContent = setB ? 'Проверьте, какой части соответствует площадь 12. Основание DT длиннее RD.' : 'Сравните углы PNQ и PNR. Чему равна их сумма?';
        input.focus();
        return;
      }
      note.textContent='';
      input.readOnly=true; submit.disabled=true;
      const done=section('Число верно. Сверьте своё обоснование',true);
      const points=setB ? ['У треугольников KRD и KDT одна высота из K к прямой RT.', 'По формуле площади отношение площадей равно отношению оснований DT : RD = 6 : 4.', 'Площадь KDT равна 12 · 6 : 4 = 18 кв. ед.']
        : ['В треугольниках PQN и PRN равны три пары сторон: PQ = PR, QN = NR, PN — общая.', 'По трём сторонам треугольники равны. Значит, ∠PNQ = ∠PNR.', 'Лучи NQ и NR противоположны. Два равных смежных угла дают в сумме 180°, поэтому каждый равен 90°.'];
      const list=node('ol'); for(const p of points) list.append(node('li',p));
      done.append(list,node('p','Это один из способов. Сравните с ним свою цепочку или обсудите другой способ с преподавателем.'));
      if (!setB) {
        const image=step.querySelector('svg');
        line(image,'M65 80 h10 v10');
      }
      const next=node('div',undefined,'row');
      next.append(link('Другой набор задач','/widgets/play.html?kind=proof&variant='+(setB?'a':'b')),link(activity.next,activity.route));
      done.append(next);
    });
  }
}
