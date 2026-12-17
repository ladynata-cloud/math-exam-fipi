/* Same-page theory sources. Mathematical notes are authored paraphrases, not quotations. */
(function(root){
'use strict';
const element=(d,tag,text,cls)=>{const e=d.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e;};
function disclosure(host,label,cls){const d=host.ownerDocument,box=element(d,'details',null,'ocr-card '+(cls||'')),summary=element(d,'summary',label);box.append(summary);host.append(box);return box;}
function link(d,url,label){try{const u=new URL(url);if(u.protocol!=='https:')return null;const a=element(d,'a',label);a.href=u.href;a.target='_blank';a.rel='noopener noreferrer';return a;}catch(_){return null;}}
function close(box){const b=element(box.ownerDocument,'button','Убрать подсказку','ocr-close');b.type='button';b.onclick=()=>{box.open=false;box.querySelector('summary').focus();};box.append(b);}
const extraTopics={triangle_congruence_asa:{title:'Равенство по стороне и двум прилежащим углам',explanation:'Укажи равную сторону и обе пары равных углов при её концах. Эти три условия задают равные треугольники; соблюдай соответствие вершин.',passages:[{bookId:'atanasyan2010',section:'п. 19, второй признак равенства треугольников',printedPage:'38',url:'https://ege-ok.ru/wp-content/uploads/2014/01/59_2-Geometriya.-7-9-kl.-Uchebnik_Atanasyan-L.S.-i-dr_2010-384s.pdf#page=40'},{bookId:'merzlyak7_2015',section:'§ 8, теорема 8.3 — распознанный текст издания',url:'https://my-uchebnik.ru/book/geometry/5/geometry-00000035.htm#:~:text=Теорема%208.3'}]}};
const atanPdf='https://ege-ok.ru/wp-content/uploads/2014/01/59_2-Geometriya.-7-9-kl.-Uchebnik_Atanasyan-L.S.-i-dr_2010-384s.pdf';
const merzOriginal='https://ru.scribd.com/document/884064962/merzlyak-a-geometriya-9-klass-11-49-33';
Object.assign(extraTopics,{
 segment_lengths:{title:'Середина отрезка и сложение длин',explanation:'Если C лежит на отрезке AB, то AB = AC + CB. Середина делит отрезок на две равные части. Перед сложением или вычитанием длин проверь порядок точек.',passages:[{bookId:'atanasyan2010',section:'п. 6, середина отрезка',printedPage:'11',url:atanPdf+'#page=13'},{bookId:'atanasyan2010',section:'п. 7, длина отрезка',printedPage:'13–14',url:atanPdf+'#page=15'},{bookId:'merzlyak7_2015',section:'§ 2, основное свойство длины и середина отрезка',url:'https://my-uchebnik.ru/book/geometry/5/geometry-00000035.htm#:~:text=Серединой%20отрезка'}]},
 angle_measure:{title:'Сложение и вычитание углов',explanation:'Если луч проходит внутри угла, градусная мера целого угла равна сумме двух частей. Чтобы вычесть часть, сначала укажи, какой луч лежит внутри и какой угол является целым.',passages:[{bookId:'atanasyan2010',section:'п. 9, градусная мера угла',printedPage:'18–19',url:atanPdf+'#page=20'},{bookId:'merzlyak7_2015',section:'§ 3, луч, угол и измерение углов',printedPage:'20',url:'https://pdf3.my-uchebnik.com/pdf/geometry/00000035.pdf#page=21'}]},
 sine_law:{title:'Теорема синусов и длина хорды',explanation:'Стороне a против угла A соответствует равенство a = 2R·sin A. R — радиус окружности, описанной именно около этого треугольника. Для хорды выбери вписанный угол, опирающийся на неё.',passages:[{bookId:'atanasyan2010',section:'п. 97, теорема и замечание о 2R',printedPage:'256–257',url:atanPdf+'#page=258'},{bookId:'merzlyak9_2022',section:'§ 3, лемма о хорде и теорема 3.1 — текст издания',url:merzOriginal+'#:~:text=Теорема%203.1'}]},
 cosine_law:{title:'Теорема косинусов',explanation:'Для стороны a напротив угла A: a² = b² + c² − 2bc·cos A. Проверь, что b и c — стороны, образующие именно угол A.',passages:[{bookId:'atanasyan2010',section:'п. 98',printedPage:'257–258',url:atanPdf+'#page=259'},{bookId:'merzlyak9_2022',section:'§ 2, теорема 2.1 — текст издания',printedPage:'11',url:merzOriginal+'#:~:text=Теорема%202.1'}]},
 trig_sum_identity:{title:'Откуда берётся косинус суммы или разности?',explanation:'Авторский вывод через скалярное произведение. Возьми единичные векторы u = (cos α, sin α), v = (cos β, sin β). Их произведение по углу равно cos(α − β), а по координатам — cos α·cos β + sin α·sin β. Для суммы замени v на (cos β, −sin β): получишь знак минус. Ссылки ниже содержат основания этого вывода.',derived:true,passages:[{bookId:'atanasyan2010',section:'пп. 102–103, скалярное произведение и координаты',printedPage:'264–267',url:atanPdf+'#page=266'},{bookId:'merzlyak9_2022',section:'§ 16, определение и теорема 16.2 — текст издания',url:merzOriginal+'#:~:text=Теорема%2016.2'}]},
 trig_reduction:{title:'Как преобразовать тригонометрическое выражение?',explanation:'Для острого угла sin² α + cos² α = 1 следует из теоремы Пифагора после деления на квадрат гипотенузы. Для произвольного угла это равенство координат единичной окружности. Отражение точки относительно осей объясняет знаки: sin(x − 90°) = −cos x; cos(360° − x) = cos x.',derived:true,passages:[{bookId:'atanasyan2010',section:'пп. 93–94, тригонометрические функции и формулы приведения',printedPage:'252–254',url:atanPdf+'#page=254'},{bookId:'merzlyak9_2022',section:'§ 1, синус, косинус и тангенс угла от 0° до 180° — текст издания',url:merzOriginal}]},
 inscribed_angle_converse:{title:'Когда равенство углов доказывает принадлежность окружности?',explanation:'Точки A и D находятся с одной стороны прямой BC. Если ∠BAC = ∠BDC, то A, B, C, D лежат на одной окружности. Это обратный признак, а не прямое свойство вписанного угла. Его можно вывести, построив окружность через A, B, C и используя теорему о внешнем угле: точка с тем же углом в данной полуплоскости не может лежать внутри или вне этой окружности. Ниже — теоремы, на которых основан этот вывод.',derived:true,parents:['inscribed_angles','circumcircle','triangle_exterior']},
 diameter_locus:{title:'Почему вершина прямого угла лежит на окружности?',explanation:'Если ∠APB = 90°, середина O гипотенузы AB равноудалена от A, P и B. Значит OP = OA = OB: точка P лежит на окружности с центром O и диаметром AB. Прямой и обратный переходы обоснованы отдельно.',derived:true,parents:['median_hypotenuse','circle_definition']},
 median_length:{title:'Как получить формулу длины медианы?',explanation:'Пусть AM — медиана, BM = CM = a/2, AB = c, AC = b. Запиши теорему косинусов для ABM и ACM. Углы при M смежные, поэтому слагаемые с косинусами при сложении сократятся: b² + c² = 2AM² + a²/2. Вырази AM².',derived:true,parents:['triangle_parts','cosine_law','adjacent_vertical']},
 bisector_length:{title:'Как обосновать длину биссектрисы?',explanation:'Пусть BE — биссектриса в ABC. Отношение AE:EC = AB:BC получается из отношения площадей ABE и CBE: используй общую высоту к AC и формулу площади через синус угла. Затем запиши теорему косинусов в ABE и CBE и исключи косинусы смежных углов при E. Получится BE² = AB·BC − AE·EC.',derived:true,parents:['angle_bisector','triangle_area','triangle_sine_area','cosine_law']},
 heron_formula:{title:'Формула Герона',explanation:'Обозначь полупериметр p = (a + b + c)/2. Формула S² = p(p − a)(p − b)(p − c) получается из S = ab·sin C/2 и теоремы косинусов: замени sin² C на 1 − cos² C, затем разложи разность квадратов. Это авторская схема вывода из указанных теорем.',derived:true,parents:['triangle_sine_area','cosine_law','trig_reduction']},
 incircle_area:{title:'Площадь через вписанную и вневписанную окружность',explanation:'Для инцентра разбей треугольник на три с общей высотой r к его сторонам: S = r(a + b + c)/2 = rp. Для центра вневписанной окружности против стороны a складывай две площади и вычитай третью: S = rₐ(b + c − a)/2 = rₐ(p − a). Ниже — свойства касательной и формула площади, которые обосновывают вывод.',derived:true,parents:['incircle','tangent','triangle_area']}
});
function getTopic(id,seen=new Set()){if(seen.has(id))return null;seen.add(id);const topic=extraTopics[id]||root.Task19TextbookData?.topics?.[id];if(!topic)return null;if(!topic.parents)return topic;return {...topic,passages:[...new Map(topic.parents.flatMap(p=>getTopic(p,new Set(seen))?.passages||[]).map(p=>[p.bookId+'|'+p.section,p])).values()]};}
// These examples live inside the existing practice help. Nothing is mounted
// in a test, a classroom, a saved board snapshot or another reference card.
function geometryExample(host) {
  const d = host.ownerDocument;
  const page = Number(d.body?.dataset.ogeGeometry);
  if (!host.classList.contains('ocg-reference-box') || ![16, 17, 18].includes(page) ||
      root.OgeGeometryBoardMode || root.MathExamLearning?.managed || root.top !== root.self) return;
  const panel = d.getElementById('courseHintPanel');
  const native = d.getElementById(page === 18 ? 'ansIn' : 'ans');
  const toggle = d.getElementById('courseHintToggle');
  if (!native || !toggle || !panel || panel.querySelector('[data-ocr-practice]')) return;
  const training = page === 16
    ? typeof TAB !== 'undefined' && TAB === 'train'
    : typeof MODE !== 'undefined' && MODE === 'train';
  if (!training) return;
  const task = page === 16 ? trTask : page === 17 ? CUR : TR.task;
  if (!task) return;
  const key = task.k || task.key || task.sub;
  if (page === 17 && task.ansFmt === 'concat') {
    const message = 'Запиши обе длины подряд, от меньшей к большей, без пробелов. Например, для 3 и 8 введи 38. Для двух одинаковых длин 6 и 6 введи 66.';
    const label = d.querySelector('label.ocg-answer-label[for="ans"]');
    if (label) label.textContent = message;
    native.setAttribute('aria-label', message);
    native.inputMode = 'numeric';
  }
  const example = geometryLesson(key);
  if (!example) return;
  const box = disclosure(panel, 'Решить по шагам · ' + example.title, 'ocr-practice');
  box.dataset.ocrPractice = key;
  // Keep the native hint and solution first. Avoid automatically opening
  // the example when a pupil asks only for textbook references.
  const model = panel.querySelector('[data-geometry-discovery]');
  if (model) model.before(box);
  let started = false;
  box.addEventListener('toggle', () => {
    if (!box.open || started) return;
    started = true;
    const caption = element(d, 'p', null, 'ocr-note');
    const picture = element(d, 'div');
    picture.style.cssText = 'max-width:360px;margin:0 auto 12px';
    const reason = element(d, 'p');
    reason.setAttribute('aria-live','polite');
    const form = element(d, 'form', null, 'ocg-lesson-answer');
    const row = element(d, 'div');
    row.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;align-items:center';
    const question = element(d, 'label');
    const field = element(d, 'input');
    field.id = 'ocr-step-number';
    field.autocomplete = 'off';
    field.style.cssText = 'max-width:100%;box-sizing:border-box';
    question.htmlFor = field.id;
    question.style.display = 'block';
    const submit = element(d, 'button', 'Проверить шаг', 'ocg-button primary');
    submit.type = 'submit';
    const tip = element(d, 'button', 'Подсказка к шагу', 'ocg-button');
    tip.type = 'button';
    const feedback = element(d, 'p');
    feedback.setAttribute('role','status');
    const back = element(d, 'button', 'Вернуться к задаче', 'ocg-button');
    back.type = 'button';
    back.onclick = () => {
      if (!panel.hidden) toggle.click();
      (native.disabled ? toggle : native).focus();
    };
    field.style.margin = submit.style.margin = tip.style.margin = '0';
    row.append(field, submit, tip);
    form.append(question, row);
    question.style.marginBottom = '10px';
    const next = element(d, 'button', 'Проверить себя без подсказки', 'ocg-button primary');
    next.type = 'button';
    next.onclick = () => {
      next.remove();
      reason.textContent = '';
      reason.after(form);
      showStep();
    };
    box.append(caption, picture, reason, form, feedback, back);
    let stage = 0, retry = false;
    function showStep() {
      const solo = stage === example.steps.length - 1;
      caption.textContent = solo ? 'Проверь себя · новые данные, без подсказки' :
        'Учебный пример · шаг ' + (stage + 1) + ' из ' + (example.steps.length - 1);
      question.textContent = example.steps[stage][0];
      tip.hidden = solo;
      tip.style.display = solo ? 'none' : '';
      submit.textContent = solo ? 'Проверить ответ' : 'Проверить шаг';
      field.value = '';
      const pair = typeof example.steps[stage][1] === 'string';
      field.placeholder = pair ? 'Длины подряд' : 'Число';
      field.inputMode = pair ? 'numeric' : 'decimal';
      field.title = pair ? 'Обе длины без пробела' : 'Пример записи дроби — 1,2 или 6/5.';
      feedback.textContent = '';
      // All SVG values come from the fixed examples below, never from input.
      picture.innerHTML = '<svg viewBox="0 0 300 204" width="100%" role="img" ' +
        'style="display:block;background:white;border-radius:10px;font:20px system-ui,sans-serif" ' +
        'fill="none" stroke="#245344" stroke-linejoin="round" stroke-width="2.5">' +
        example.draw(stage, solo) + '</svg>';
      picture.firstElementChild.setAttribute('aria-label',example.alt(stage,solo));
      if (stage) field.focus();
    }
    tip.onclick = () => { feedback.textContent = example.steps[stage][2]; field.focus(); };
    function parseValue(raw) {
      const m = /^(\d+(?:\.\d+)?)(?:\/(\d+))?$/.exec(raw);
      if (!m || m[2] && Number(m[2]) === 0) return null;
      const value = Number(m[1]) / Number(m[2] || 1);
      return Number.isFinite(value) ? value : null;
    }
    form.addEventListener('submit', event => {
      event.preventDefault();
      if (stage >= example.steps.length) return;
      const [, answer, hint, why, traps] = example.steps[stage];
      const pair = typeof answer === 'string';
      const raw = field.value.trim().replace(',','.');
      const value = pair ? (/^\d+$/.test(raw) ? raw : null) : parseValue(raw);
      if (value === null) {
        feedback.textContent = pair ? 'Введи обе длины подряд без пробелов.' :
          'Введи только число. Пример записи дроби — 1,2 или 6/5.';
        field.focus();
        return;
      }
      if (value !== answer) {
        if (stage === example.steps.length - 1) {
          retry = true;
          caption.textContent = 'Ещё одна попытка · теперь с разбором';
        }
        feedback.textContent = traps?.[Number(value)] || 'Проверь своё число. ' + hint;
        field.focus();
        field.select();
        return;
      }
      reason.textContent = why;
      stage++;
      if (stage === example.steps.length - 1) {
        caption.textContent = 'Разбор закончен';
        feedback.textContent = '';
        form.replaceWith(next);
        next.focus();
        return;
      }
      if (stage < example.steps.length) { showStep(); return; }
      caption.textContent = retry ? 'Получилось после разбора' : 'Новый пример решён с первой попытки';
      form.remove();
      feedback.textContent = 'Вернись к своему условию. Сверь данные на исходном чертеже и повтори решение с ними.';
      back.focus();
    });
    showStep();
  });
}

// A final problem changes the givens or the direction of the question.
// Each row contains the prompt, checked answer, hint, explanation and traps.
function geometryLesson(key) {
  const blue = '#235eb2', ochre = '#ad5316';
  const path = (points,color = '#245344',fill = 'none') =>
    '<path d="' + points + '" stroke="' + color + '" fill="' + fill + '"/>';
  const label = (x,y,value,color = '#183d31') =>
    '<text x="' + x + '" y="' + y + '" text-anchor="middle" stroke="white" stroke-width="4" paint-order="stroke" fill="' + color + '">' + value + '</text>';
  const circle = '<circle cx="150" cy="102" r="76"/>';
  const point = (x,y) => '<circle cx="' + x + '" cy="' + y + '" r="3.5" fill="#245344"/>';
  const right = (x,y,dx=10,dy=-10) => '<path data-right-angle="" d="M'+(x+dx)+' '+y+'v'+dy+'h'+(-dx)+'" stroke="#183d31" stroke-width="2"/>';
  const grid = (x,y,w,h,k) => {
    let lines = '';
    for (let i=0;i<=w;i++) lines += 'M'+(x+k*i)+' '+y+'v'+(-k*h);
    for (let j=0;j<=h;j++) lines += 'M'+x+' '+(y-k*j)+'h'+(k*w);
    return '<path d="' + lines + '" stroke="#c7d9d1" stroke-width="1"/>';
  };
  if (key==='insCen') return {
    title:'какая дуга нужна',
    steps:[
      ['Центральный угол AOB равен 100°. Сколько градусов в меньшей дуге AB?',100,'Сравни меньшую дугу AB с углом 100° при центре O. Их градусные меры совпадают.', 'Меньшая дуга AB равна 100°, как и ∠AOB.',{50:'Такой угол получился бы при вершине на окружности. Для самой дуги возьми меру угла при O.'}],
      ['Найди вписанный угол ACB в градусах.',50,'Вписанный угол ACB опирается на выделенную дугу AB. Раздели её 100° пополам.', 'Вершина C вне меньшей дуги AB, поэтому ∠ACB = 100° : 2 = 50°.',{100:'Это мера дуги AB. Для угла с вершиной C на окружности возьми половину этой меры.'}],
      ['Вершину перенесли в D на меньшей дуге AB. Найди ∠ADB в градусах.',130,'Из 360° вычти 100°, чтобы найти дугу через C. Именно она не содержит вершину D.', 'Дуга через C равна 360° − 100° = 260°. Поэтому ∠ADB = 130°.',{50:'Такой угол был при вершине C. Посмотри, какая дуга AB теперь лежит напротив D.',260:'Это мера дуги через C. Для вписанного угла с вершиной D раздели её пополам.'}],
      ['На новом рисунке ∠ACB = 34°. Сколько градусов в меньшем угле AOB?',68,'Углы AOB и ACB опираются на одну дугу AB. Для центрального угла удвой 34°.', 'Удвоив 34°, получаем 68°. Обратная проверка даёт 68° : 2 = 34°.',{17:'Получилась половина вписанного угла. Центральный угол больше вписанного вдвое. Удвой 34°.'}]
    ],
    alt:(i,solo)=>'О — центр. A и B сверху, C на большой дуге внизу. '+(i===2?'D на малой дуге вверху.':solo?'Дан вписанный угол.':'Дан центральный угол.'),
    draw(i,solo) {
      const t=(solo?34:50)*Math.PI/180,x=76*Math.sin(t),y=102-76*Math.cos(t);
      const A=(150-x)+' '+y,B=(150+x)+' '+y;
      return circle+path('M'+A+'L150 102L'+B)+path('M'+A+'L150 '+(i===2?26:178)+'L'+B,blue)+
        (i===2?path('M'+A+'A76 76 0 1 0 '+B,ochre):i===1?path('M'+A+'A76 76 0 0 1 '+B,ochre):'')+
        point(150,102)+label(solo?102:130,114,'O')+label(137-x,y-5,'A')+label(163+x,y-5,'B')+label(168,194,'C')+
        (i===2?point(150,178)+label(169,23,'D'):'')+(solo?label(150,126,'34°',blue):label(150,84,'100°'));
    }
  };
  if (key==='diamsPair') return {
    title:'два диаметра и вписанный угол',
    steps:[
      ['AC и BD — диаметры. Угол AOD равен 116°. Сколько градусов в угле AOB?',64,'Лучи OB и OD противоположны. Вычти 116° из развёрнутого угла BOD.', '∠AOB = 180° − 116° = 64°. Общая сторона двух смежных углов — луч OA.',{58:'Это половина ∠AOD. Для смежного угла AOB вычти 116° из 180°.'}],
      ['Провели хорду BC. Вычисли вписанный угол ACB в градусах.',32,'Углы ACB и AOB опираются на выделенную дугу AB. Раздели найденные 64° пополам.', '∠ACB = 64° : 2 = 32°. Вершина C находится на окружности.',{64:'Это центральный угол AOB. Для вписанного угла ACB возьми его половину.',58:'Это половина угла AOD. Выбери угол при O, который опирается на дугу AB.'}],
      ['На новом рисунке AC и BD — диаметры, ∠ACB = 29°. Найди ∠AOD в градусах.',122,'Сначала удвой вписанный угол 29°, чтобы получить центральный угол AOB.', '∠AOB = 2 · 29° = 58°. Тогда ∠AOD = 180° − 58° = 122°.',{58:'Это угол AOB. Для смежного угла AOD вычти 58° из 180°.'}]
    ],
    alt:(i,solo)=>'Диаметры AC и BD пересекаются в центре O. '+(solo?'Вписанный угол ACB равен 29°.':'Угол AOD равен 116°.'),
    draw(i,solo) {
      const t=(solo?58:64)*Math.PI/180,x=76*Math.cos(t),y=76*Math.sin(t);
      const b=(150-x)+' '+(102-y);
      return circle+path('M74 102H226M'+b+'L'+(150+x)+' '+(102+y))+
        (i?path('M226 102L'+b,blue):'')+(i===1?path('M74 102A76 76 0 0 1 '+b,ochre):'')+
        point(150,102)+label(59,109,'A')+label(241,109,'C')+label(139-x,98-y,'B')+
        label(162+x,119+y,'D')+label(147,126,'O')+(solo?label(166,93,'29°',blue):label(113,148,'116°'));
    }
  };
  if (key==='mnDiam') return {
    title:'как увидеть общую дугу',
    steps:[
      ['AB — диаметр. Сколько градусов в угле ANB?',90,'Вписанный угол ANB опирается на полуокружность AB. Раздели 180° пополам.', '∠ANB = 180° : 2 = 90°. Теперь отметим прямой угол на чертеже.',{180:'Это мера полуокружности AB. Для угла с вершиной N на окружности возьми её половину.'}],
      ['Угол NBA равен 40°. Найди второй острый угол NAB в градусах.',50,'Сумма острых углов треугольника ANB равна 90°. Вычти из неё 40°.', '∠NAB = 90° − 40° = 50°.',{140:'Это сумма углов при N и A. Вычти из неё прямой угол ANB.'}],
      ['Отметили M на другой полуокружности. Сколько градусов в угле NMB?',50,'Сравни вписанные углы NMB и NAB. Они опираются на одну выделенную дугу NB.', '∠NMB = ∠NAB = 50°. У обоих углов концы сторон на окружности — точки N и B.',{40:'Это угол NBA над дугой NA. Найди угол с вершиной A над дугой NB.'}],
      ['Теперь ∠NBA = 54°. AB — диаметр. Вычисли угол NMB в градусах.',36,'Найди угол NAB как второй острый угол прямоугольного треугольника ANB.', '∠NMB = ∠NAB = 90° − 54° = 36°.',{54:'Это данный угол NBA. Для дуги NB найди другой острый угол в треугольнике ANB.'}]
    ],
    alt:(i,solo)=>'AB — горизонтальный диаметр. N на верхней полуокружности.'+(i>=2?' M на нижней полуокружности.':'')+(solo?' Угол NBA равен 54°.':i===1?' Угол NBA равен 40°.':''),
    draw(i,solo) {
      const t=(solo?54:40)*Math.PI/180, x=150-76*Math.cos(2*t),y=102-76*Math.sin(2*t);
      const n=x+' '+y,c=10*Math.cos(t),s=10*Math.sin(t);
      return circle+path('M226 102H74L'+n+(i===2?'':'L226 102'))+
        (i===1?'<path data-right-angle="" d="M'+(x-s)+' '+(y+c)+'l'+c+' '+s+'l'+s+' '+(-c)+'" stroke-width="2"/>':'')+
        (i>=2?path('M'+n+'L150 178L226 102',blue)+label(167,194,'M'):'')+
        (i===2?path('M'+n+'A76 76 0 0 1 226 102',ochre)+label(119,94,'50°'):'')+
        (i===1||solo?label(solo?191:176,95,solo?'54°':'40°'):'')+
        label(59,109,'A')+label(241,109,'B')+label(x+(solo?15:-15),23,'N');
    }
  };
  if (key==='chordDist') return {
    title:'от центра до хорды',
    steps:[
      ['OM — расстояние до хорды AB. Чему равен ∠OMA в градусах?',90,'OM измеряет расстояние до AB. Какой угол образует перпендикуляр OM с лучом MA?', 'OM ⟂ AB. Перпендикуляр из центра к хорде делит её пополам.',{180:'Это развёрнутый угол AMB. Луч MO делит его пополам. Найди одну половину.'}],
      ['OA = 5, OM = 3. Вычисли квадрат длины AM.',16,'OA — гипотенуза. Чтобы получить AM², из 5² вычти квадрат катета OM длиной 3.', 'AM² = 5² − 3² = 16. Значит, AM = 4.',{34:'Это сумма 5² и 3². В равенстве AM² + 3² = 5² перенеси 3² вправо со знаком минус.',4:'Это длина AM. Возведи её в квадрат.'}],
      ['Какова длина всей хорды AB?',8,'Перпендикуляр OM из центра делит хорду пополам. Удвой найденную длину AM.', 'AB = 2 · AM = 8.',{4:'Это половина хорды AM. Прибавь к ней равную ей половину MB.'}],
      ['Радиус равен 13, расстояние от центра до хорды равно 5. Найди длину хорды.',24,'Начни с квадрата половины хорды AM. Из квадрата радиуса 13 вычти квадрат OM длиной 5.', 'AM² = 169 − 25 = 144. Значит, AB = 2 · 12 = 24.',{12:'Получилась половина хорды AM. Удвой её, чтобы учесть равную ей MB.',144:'Это квадрат половины хорды. Извлеки корень, чтобы найти AM.'}]
    ],
    alt:(i,solo)=>'АВ — горизонтальная хорда над центром O, M — основание перпендикуляра. '+(solo?'Радиус 13, OM = 5.':'Радиус 5, OM = 3.'),
    draw(i,solo){
      const r=solo?13:5,h=solo?5:3,x=76*(solo?12:4)/r,y=102-76*h/r;
      return circle+path('M'+(150-x)+' '+y+'H'+(150+x),i===2?blue:undefined)+path('M150 102V'+y,ochre)+
        (i?path('M'+(150-x)+' '+y+'L150 102',blue)+right(150,y,-10,10):'')+
        label(135-x,y-5,'A')+label(165+x,y-5,'B')+label(150,y-8,'M')+label(150,125,'O')+
        point(150,102)+label(167,(102+y)/2+7,h)+(i?label(108,solo?114:106,r,blue):'');
    }
  };
  if (key==='chordsX') return {
    title:'две хорды',
    steps:[
      ['Хорды AC и BD пересекаются в точке P. На BD отрезки длиной 3 и 8. Найди их произведение.',24,'Умножь BP длиной 3 на PD длиной 8. Это части одной хорды BD.', 'BP · PD = 3 · 8 = 24.',{11:'Это сумма длин, то есть вся BD. Для сравнения с AP · PC перемножь 3 и 8.'}],
      ['CP = 4. Чему равно AP, если AP · PC = BP · PD?',6,'Произведение AP · PC равно 24. Раздели 24 на известную длину PC.', 'AP · 4 = 24, поэтому AP = 6. Угол между хордами для этого правила знать не нужно.',{24:'Это произведение AP · PC. Чтобы оставить только AP, раздели его на 4.'}],
      ['Теперь BP = 3, PD = 12 и CP = 4. Найди AP.',9,'Найди произведение BP · PD на горизонтальной хорде. Оно равно AP · PC.', 'AP = 3 · 12 : 4 = 9. Проверка даёт 9 · 4 = 3 · 12.',{36:'Это произведение AP · PC. Раздели его на известную длину CP, равную 4.'}]
    ],
    alt:(i,solo)=>'Хорды AC и BD пересекаются внутри окружности. '+(solo?'BP = 3, PD = 12, CP = 4.':i?'BP = 3, PD = 8, CP = 4.':'BP = 3 и PD = 8.'),
    draw(i,solo) {
      // Place P on a diameter BD. A second chord through P has the
      // prescribed segment lengths by its projection onto that diameter.
      const [bp,pd,cp,ap]=solo?[3,12,4,9]:[3,8,4,6];
      const k=152/(bp+pd),x=74+bp*k,c=(ap-cp)/(pd-bp),s=Math.sqrt(1-c*c);
      const ax=x+ap*c*k,ay=102-ap*s*k,cx=x-cp*c*k,cy=102+cp*s*k;
      return circle+path('M74 102H226',i===0?blue:undefined)+
        path('M'+ax+' '+ay+'L'+cx+' '+cy,i===1?blue:undefined)+
        point(x,102)+label(x+25,126,'P')+label(ax+14,Math.max(ay-7,23),'A')+label(cx-12,cy+22,'C')+
        label(59,109,'B')+label(241,109,'D')+label((x+74)/2,91,bp)+label((x+226)/2,91,pd)+
        (i?label((x+cx)/2+16,(102+cy)/2+24,cp,blue):'');
    }
  };
  if (key==='tanExt') return {
    title:'радиус и касательная',
    steps:[
      ['A — центр окружности. C лежит между A и B. AC = 3, CB = 2. Найди AB.',5,'Точка C лежит на пути от A к B. Сложи длины AC и CB.', 'AB = AC + CB = 3 + 2 = 5. Это расстояние от центра до внешней точки.',{1:'Это разность расстояний. Пройди от A до B через C и сложи обе длины.',3:'Это только радиус AC. Прибавь ещё CB до точки B.'}],
      ['T — точка касания. Чему равен ∠ATB в градусах?',90,'AT — радиус, BT — касательная. Вспомни, под каким углом они встречаются в T.', 'Радиус AT перпендикулярен касательной BT. Значит, AB — гипотенуза.',{180:'Такой угол образовали бы противоположные лучи. Посмотри на перпендикулярные лучи TA и TB.'}],
      ['Радиусы AT и AC равны 3. Вычисли длину касательной BT.',4,'BT — катет. Сначала найди BT² в прямоугольном треугольнике ATB, вычтя 3² из 5².', 'BT² = 5² − 3² = 16, поэтому BT = 4.',{2:'Это длина CB на прямой AB. Для катета BT найди разность квадратов AB и AT.',16:'Это квадрат длины BT. Извлеки положительный корень.'}],
      ['Теперь AC = 5 и CB = 8. Найди BT.',12,'В прямоугольном треугольнике ATB сначала найди гипотенузу AB. Сложи 5 и 8.', 'AB = 13. Поэтому BT² = 169 − 25 = 144, а BT = 12.',{13:'Это гипотенуза AB. Чтобы найти квадрат катета BT, вычти из 13² квадрат радиуса AT.',144:'Это квадрат длины BT. Извлеки положительный корень.'}]
    ],
    alt:(i,solo)=>'Отрезок AB из центра проходит через точку C. BT касается окружности в T. '+(solo?'AC = 5, CB = 8.':'AC = 3, CB = 2.'),
    draw(i,solo) {
      const r=66,cos=solo?5/13:3/5,sin=Math.sqrt(1-cos*cos),bx=88+r/cos,tx=88+r*cos,ty=106-r*sin;
      return '<circle cx="88" cy="106" r="66"/>'+path('M88 106H'+bx)+
        path('M'+tx+' '+ty+'L'+bx+' 106',blue)+point(88,106)+point(154,106)+
        (i?path('M88 106L'+tx+' '+ty,ochre):'')+
        (i>=2?'<path data-right-angle="" d="M'+(tx-10*cos)+' '+(ty+10*sin)+'l'+10*sin+' '+10*cos+'l'+10*cos+' '+(-10*sin)+'" stroke-width="2"/>':'')+
        label(78,130,'A')+label(154,130,'C')+label(bx+10,126,'B')+label(tx,ty-9,'T')+
        label(116,129,solo?5:3)+label((154+bx)/2,129,solo?8:2);
    }
  };
  if (['trapDiagFindC','trapDiagBS'].includes(key)) return {
    title:'углы у диагонали',
    steps:[
      ['В равнобедренной трапеции BC ∥ AD. Угол CAD равен 25°. Сколько градусов в ∠BCA?',25,'Сравни отмеченные углы по разные стороны от секущей AC. При BC ∥ AD они равны.', '∠BCA = ∠CAD = 25°, потому что это накрест лежащие углы.',{155:'Это угол, смежный с ∠CAD. Найди равный углу CAD накрест лежащий угол при C.'}],
      ['Угол ACD равен 85°. Сколько градусов во всём угле BCD?',110,'Луч CA делит угол BCD на две части. Сложи найденные 25° и данные 85°.', '∠BCD = 25° + 85° = 110°.',{60:'Это разность углов. Чтобы получить весь ∠BCD, сложи углы по обе стороны от CA.'}],
      ['Сколько градусов в угле ABC при том же основании BC?',110,'Трапеция равнобедренная. Сравни ∠ABC с найденным углом BCD при том же основании BC.', '∠ABC = ∠BCD = 110°, так как трапеция равнобедренная.',{70:'Это угол при основании AD. Ищи угол при основании BC, равный ∠BCD.'}],
      ['Теперь ∠CAD = 35°, ∠ACD = 80°. Найди ∠ADC в градусах.',65,'В треугольнике ACD вычти из 180° оба известных угла, 35° и 80°.', '∠ADC = 180° − 35° − 80° = 65°. Другой способ даёт 180° − ∠BCD = 180° − 115°.',{115:'Это сумма двух данных углов. Вычти её из 180°, чтобы получить третий угол треугольника ACD.'}]
    ],
    alt:(i,solo)=>'У равнобедренной трапеции ABCD нижнее основание AD длиннее BC. Проведена диагональ AC. '+(solo?'Даны углы 35° и 80°.':'Угол CAD равен 25°.'),
    draw(i,solo) {
      const a=(solo?35:25)*Math.PI/180,b=(solo?65:70)*Math.PI/180;
      const h=216/(1/Math.tan(a)+1/Math.tan(b)),x=42+h/Math.tan(b),cx=300-x,y=166-h;
      const angle=(vx,vy,r,start,end,color)=>path('M'+(vx+r*Math.cos(start))+' '+(vy+r*Math.sin(start))+
        'A'+r+' '+r+' 0 0 1 '+(vx+r*Math.cos(end))+' '+(vy+r*Math.sin(end)),color);
      return path('M42 166L'+x+' '+y+'H'+cx+'L258 166Z',undefined,'#eef6f1')+
        path('M42 166L'+cx+' '+y)+angle(42,166,36,-a,0,blue)+
        (!solo?angle(cx,y,34,Math.PI-a,Math.PI,blue):'')+
        (i?angle(cx,y,20,b,Math.PI-a,ochre):'')+
        (i===2?angle(x,y,23,0,Math.PI-b,ochre):'')+
        label(29,184,'A')+label(x-12,y-9,'B')+label(cx+12,y-9,'C')+label(272,184,'D')+
        label(109,158,solo?'35°':'25°',blue)+(i?label(cx-9,y+47,solo?'80°':'85°',ochre):'');
    }
  };
  if (key==='rectDiagAngle') return {
    title:'какой из углов острый',
    steps:[
      ['В прямоугольнике ABCD диагонали пересекаются в O. ∠OAB = 30°. Найди ∠OBA в градусах.',30,'OA и OB — половины равных диагоналей. Сравни углы при основании AB треугольника AOB.', 'OA = OB, поэтому в равнобедренном треугольнике AOB углы при основании равны.',{60:'Это дополнение к 30° до прямого угла. Сравни ∠OBA и ∠OAB в равнобедренном треугольнике AOB.'}],
      ['Сколько градусов в ∠AOB?',120,'Из 180° вычти оба угла по 30° при основании AB.', '∠AOB = 180° − 30° − 30° = 120°. Этот угол тупой.',{60:'Это сумма углов при A и B. Вычти её из 180°, чтобы найти угол при O.'}],
      ['Найди острый угол между диагоналями в градусах.',60,'Угол BOC смежный с найденным углом AOB. Вычти 120° из 180°.', '∠BOC = 180° − 120° = 60°. Угол в 90° был бы прямым.',{120:'Это тупой ∠AOB. Найди смежный с ним ∠BOC и проверь, что он меньше 90°.'}],
      ['У другого прямоугольника ∠OAB = 55°. Найди острый угол между диагоналями.',70,'В треугольнике AOB углы при основании равны. Вычти из 180° два угла по 55°.', '∠AOB = 180° − 2 · 55° = 70°. В этот раз он сам острый.',{110:'Это тупой угол. Вычти его из 180° и проверь, что результат меньше 90°.'}]
    ],
    alt:(i,solo)=>'AB — нижняя сторона прямоугольника. Диагонали AC и BD пересекаются в O. Угол OAB равен '+(solo?'55°.':'30°.'),
    draw(i,solo) {
      const w=solo?70/Math.tan(55*Math.PI/180):108,h=solo?70:w*Math.tan(Math.PI/6);
      const x=150-w,y=102-h,b=150+w,t=102+h;
      return path('M'+x+' '+t+'H'+b+'V'+y+'H'+x+'Z')+
        (!solo?path(i===2?'M150 102L'+b+' '+t+'V'+y+'Z':'M150 102L'+x+' '+t+'H'+b+'Z',blue,'#d3e7ff'):'')+
        path('M'+x+' '+t+'L'+b+' '+y+'M'+x+' '+y+'L'+b+' '+t)+
        right(x,t)+right(b,t,-10)+right(b,y,-10,10)+right(x,y,10,10)+
        label(x-15,t+10,'A')+label(b+15,t+10,'B')+label(b+15,y,'C')+label(x-15,y,'D')+
        label(150,91,'O')+label(x+(solo?34:68),t-8,solo?'55°':'30°',blue)+
        (i>0&&!solo?label(b-68,t-8,'30°',blue):'');
    }
  };
  if (key==='rhombHeightSegments') return {
    title:'как записать две длины',
    steps:[
      ['ABCD — ромб. AB = 14, ∠A = 60°, BH — высота. Чему равен AH?',7,'AH прилежит к углу 60°. Умножь гипотенузу AB длиной 14 на cos 60° = 0,5.', 'AH = 14 · 0,5 = 7.',{14:'Это длина гипотенузы AB. Для катета AH возьми половину AB.'}],
      ['Теперь найди HD.',7,'В ромбе AD = AB. Вычти найденную длину AH из длины AD, равной 14.', 'HD = 14 − 7 = 7. Для двух отрезков 7 и 7 введи 77.',{14:'Это вся сторона AD. Вычти из неё уже найденную часть AH.'}],
      ['У другого ромба острый угол тоже 60°, а сторона равна 18. Запиши обе длины подряд без пробелов.', '99','Острый угол остался равен 60°. Найди AH как половину новой стороны длиной 18.', 'AH = HD = 9. Запись 99 обозначает две длины по 9.',{9:'Это длина одного отрезка. Запиши её дважды подряд, так как отрезки равны.',18:'Это сумма длин. Запиши обе половины стороны подряд без пробела.'}]
    ],
    alt:(i,solo)=>'Ромб ABCD, BH перпендикулярна AD, H лежит между A и D. Угол A равен 60°. Сторона '+(solo?18:14)+'.',
    draw(i,solo) {
      const y=162-60*Math.sqrt(3);
      return path('M54 162L114 '+y+'h120L174 162Z',undefined,'#eef6f1')+
        path('M114 '+y+'V162',ochre)+right(114,y,10,10)+right(114,162,i===0?-10:10)+
        (!solo?path(i?'M114 162h60':'M54 162h60',blue):'')+
        label(37,184,'A')+label(107,y-10,'B')+label(242,y-10,'C')+label(186,184,'D')+label(114,185,'H')+
        label(65,105,solo?18:14)+label(88,151,'60°')+(i===1?label(84,185,7):'');
    }
  };
  if (key==='rhombAreaDiag' || key==='areaRhomb') return {
    title:'площадь ромба',
    steps:[
      ['O — точка пересечения диагоналей ромба. AO = 4, BO = 3. Чему равна вся диагональ AC?',8,'O делит диагональ AC пополам. Удвой длину AO, равную 4.', 'AC = 2 · 4 = 8. Аналогично BD = 2 · 3 = 6.',{4:'Это первая половина AO. Прибавь ещё такую же длину OC.'}],
      ['Достроили прямоугольник со сторонами AC и BD. Какова его площадь?',48,'Умножь целые длины диагоналей AC и BD, равные 8 и 6.', 'Площадь прямоугольника равна 8 · 6 = 48.',{24:'Это половина прямоугольника. Для всей площади перемножь 8 и 6 без деления пополам.',12:'Это площадь одной четверти прямоугольника. Перемножь целые диагонали вместо половин.'}],
      ['Сколько составляет площадь ромба внутри этого прямоугольника?',24,'Угловые треугольники попарно равны треугольникам внутри ромба. Раздели 48 на две равные части.', 'Четыре угловых треугольника в сумме равны ромбу по площади. Поэтому S = 48 : 2 = 24.',{48:'Это площадь вместе с угловыми треугольниками. Оставь только половину прямоугольника.'}],
      ['В другом ромбе AO = 5 и BO = 2. Найди площадь ромба.',20,'Начни с полных диагоналей. Удвой длины AO и BO.', 'S = 10 · 4 : 2 = 20. Можно сложить площади четырёх прямоугольных треугольников по 5.',{10:'Получилось произведение половин диагоналей. Удвой его, чтобы учесть четыре треугольника площадью AO · BO : 2.',40:'Это площадь всего прямоугольника. Раздели её пополам для ромба.'}]
    ],
    alt:(i,solo)=>'Горизонтальная AC и вертикальная BD пересекаются в O. '+(solo?'AO = 5, BO = 2.':'AO = 4, BO = 3.'),
    draw(i,solo) {
      const x=solo?100:80,y=solo?40:60,l=150-x,t=102-y;
      return (i>0&&!solo?path('M'+l+' '+t+'h160v120h-160Z',ochre,'#ffedd8')+
        right(l,t,10,10)+right(230,t,-10,10)+right(l,162)+right(230,162,-10):'')+
        path('M'+l+' 102l'+x+' '+(-y)+'l'+x+' '+y+'l'+(-x)+' '+y+'Z',undefined,i===2?'#c9e3d3':'#eef6f1')+
        path('M'+l+' 102H'+(150+x)+'M150 '+t+'V'+(102+y),blue)+right(150,102)+
        label(l-15,109,'A')+label(150,t-10,'B')+label(165+x,109,'C')+label(150,126+y,'D')+
        label(134,126,'O')+label(150-(solo?40:34),96,solo?5:4)+label(solo?137:135,107-y/2,solo?2:3);
    }
  };
  if (['trapArea','trapMid','midTrap','areaTrap','trapMidSeg'].includes(key)) {
    const area=key==='trapArea'||key==='areaTrap';
    const cut=key==='trapMidSeg';
    return {
      title:area?'площадь трапеции':'средняя линия трапеции',
      steps:[
        ['Основания трапеции равны 4 и 8. Чему равна их сумма?',12,'Сложи длины параллельных сторон BC и AD, равные 4 и 8.', 'Сумма оснований равна 4 + 8 = 12.',{6:'Это полусумма оснований. Для суммы сложи 4 и 8 без деления на два.'}],
        ['M и N — середины боковых сторон. Найди длину MN.',6,'Средняя линия MN равна полусумме оснований. Раздели найденную сумму 12 пополам.', 'MN = 12 : 2 = 6. Значение лежит между 4 и 8.',{12:'Это сумма оснований. Раздели её на 2 и проверь, что MN лежит между 4 и 8.'}],
        ...(area?[['Высота равна 3. Какова площадь трапеции?',18,'Умножь среднюю линию MN длиной 6 на высоту 3.', 'S = 6 · 3 = 18. Деление на 2 уже выполнено при вычислении MN.',{9:'Получилась половина площади. Деление на 2 уже учтено в MN. Перемножь 6 и 3.',36:'Ты умножил на высоту сумму оснований. Вместо суммы подставь среднюю линию MN.'}]]:[]),
        ...(cut?[['Диагональ AC встретила MN в P. Найди PN в треугольнике ACD.',4,'P — середина AC, ведь MP ∥ BC и M — середина AB. Для средней линии PN треугольника ACD возьми половину AD.', 'PN = AD : 2 = 4. Второй кусок MP = BC : 2 = 2.',{6:'Это вся MN. Для отрезка PN в треугольнике ACD возьми половину основания AD.',2:'Это MP, половина BC. Для PN возьми половину другого основания AD.'}]]:[]),
        area?['Теперь основания равны 3 и 8, высота равна 4. Найди площадь.',22,'Найди среднюю линию MN как полусумму новых оснований 3 и 8.', 'S = (3 + 8) · 4 : 2 = 22.',{44:'Получилось произведение суммы оснований на высоту. Раздели его пополам.'}]:
        cut?['Теперь основания равны 3 и 8. Чему равен меньший из отрезков, на которые диагональ делит среднюю линию?',1.5,'Отрезок MP параллелен меньшему основанию BC. Найди его как половину BC.', 'MP = 3 : 2 = 1,5. Отрезок PN равен 4. В сумме они дают 5,5.',{4:'Это половина большего основания AD. Возьми половину меньшего основания BC.'}]:
        ['В другой трапеции основания равны 3 и 8. Найди среднюю линию.',5.5,'Для средней линии MN раздели сумму 3 + 8 на 2. Дробную часть можно отделить запятой.', 'MN = (3 + 8) : 2 = 5,5. Число между 3 и 8.',{11:'Это сумма оснований. Для средней линии раздели её пополам.'}]
      ],
      alt:(i,solo)=>'Основания BC и AD равны '+(solo?'3 и 8.':'4 и 8.')+(i?' M и N — середины боковых сторон.':'')+(area&&i>=2?' Проведена высота из B.':cut&&i>=2?' Диагональ AC пересекает MN в P.':''),
      draw(i,solo) {
        const b=solo?3:4,h=solo?4:3,k=26,y=158-h*k,x=98+b*k,mid=(y+158)/2;
        return path('M46 158L98 '+y+'H'+x+'L254 158Z',undefined,'#eef6f1')+
          (i?path('M72 '+mid+'H'+((x+254)/2),blue)+label(56,mid+5,'M')+label((x+254)/2+15,mid+5,'N'):'')+
          (area&&i>=2?path('M98 '+y+'V158',ochre)+right(98,y,10,10)+right(98,158)+label(112,mid+21,h,ochre):'')+
          (cut&&i>=2?path('M46 158L'+x+' '+y,ochre)+label((46+x)/2+8,mid+22,'P'):'')+
          label(34,176,'A')+label(81,y-5,'B')+label(x+17,y-5,'C')+label(267,176,'D')+
          label(98+b*k/2,y-9,b)+label(150,183,8);
      }
    };
  }
  if (key==='leg') return {
    title:'катет или гипотенуза',
    steps:[
      ['Сторона клетки равна 1. Найди длину горизонтального катета AC.',4,'Считай клетки от A до вершины прямого угла C вдоль нижней стороны.', 'AC = 4. Катеты сходятся в вершине C с квадратиком.',{5:'Это длина гипотенузы AB. Посчитай клетки на горизонтальном отрезке AC.'}],
      ['Какова длина вертикального катета BC?',3,'Иди от прямого угла C вверх к B. Считай клетки по вертикали.', 'BC = 3. Значит, из двух катетов в этом треугольнике длиннее AC.',{4:'Такова длина горизонтального AC. Сосчитай клетки от C вверх до B.'}],
      ['На новом рисунке найди длину большего катета.',8,'Сравни число клеток на двух сторонах, выходящих из C.', 'AC = 6, BC = 8. Длиннее катет BC. Гипотенуза AB лежит напротив C.',{6:'Это меньший катет AC. Проверь, сколько клеток по вертикали BC.',10:'Это гипотенуза AB. Сравни длины сторон, которые образуют прямой угол.'}]
    ],
    alt:(i,solo)=>'Вершина прямого угла C справа внизу. От C до A влево '+(solo?'6 клеток, до B вверх 8.':'4 клетки, до B вверх 3.'),
    draw(i,solo) {
      const a=solo?6:4,b=solo?8:3,k=solo?18:34,x=150-a*k/2,c=x+a*k,y=solo?170:154;
      return grid(x-k,y+k,a+2,b+2,k)+path('M'+x+' '+y+'H'+c+'V'+(y-b*k)+'Z')+
        (solo?'':path(i?'M'+c+' '+y+'v'+(-b*k):'M'+x+' '+y+'H'+c,blue))+
        right(c,y,-9,-9)+label(x-14,y+18,'A')+label(c+14,y+18,'C')+label(c+14,y-b*k+3,'B')+
        (i===1?label(150,y+22,4):'');
    }
  };
  if (key==='rhombDiag') return {
    title:'большая диагональ ромба',
    steps:[
      ['Клетка 1 × 1. Найди длину диагонали AC целиком.',8,'Считай клетки по горизонтали от левой вершины A до правой C.', 'AC = 8. От середины до каждой из вершин A и C по 4 клетки.',{4:'Это половина AC. Учти и вторую половину от середины до C.'}],
      ['Провели вторую диагональ BD. Какова её длина?',4,'Сосчитай клетки от верхней вершины B до нижней D.', 'BD = 4. Сравнение 8 > 4 показывает, что здесь большая диагональ — AC.',{2:'Это половина BD. Посчитай весь путь от B до D.'}],
      ['Найди длину большей диагонали нового ромба.',6,'Сравни пути по линиям сетки между противоположными вершинами A и C, B и D.', 'AC = 4, BD = 6. Теперь большая диагональ вертикальная.',{4:'Это горизонтальная диагональ AC. Сравни её с вертикальной BD.',3:'Это половина BD. Пройди весь отрезок от B до D.'}]
    ],
    alt:(i,solo)=>'В ромбе A слева, B сверху, C справа, D внизу. '+(solo?'От центра до A две клетки, до B три.':'От центра до A четыре клетки, до B две.'),
    draw(i,solo) {
      const a=solo?2:4,b=solo?3:2,k=22,l=150-a*k,t=102-b*k;
      return grid(l-k,204-t+k,2*a+2,2*b+2,k)+
        path('M'+l+' 102L150 '+t+'L'+(300-l)+' 102L150 '+(204-t)+'Z',undefined,'rgba(142,207,167,0.25)')+
        (!solo?path('M'+l+' 102H'+(300-l),blue):'')+
        (i===1?path('M150 '+t+'V'+(204-t),ochre)+right(150,102):'')+
        label(l-14,109,'A')+label(150,t-9,'B')+label(314-l,109,'C')+label(150,227-t,'D');
    }
  };
  if (key==='midTri'||key==='segCmp') {
    const compare=key==='segCmp';
    return {
      title:compare?'во сколько раз длиннее':'средняя линия треугольника',
      steps:compare?[
        ['Сторона клетки равна 1. Чему равна длина AM?',2,'Начни в A и считай клетки только до точки M.', 'AM = 2. Эту длину примем за единицу сравнения.',{8:'Это вся сторона AC. Остановись у точки M и пересчитай клетки от A.'}],
        ['Найди длину MC.',6,'Иди по основанию от M до C. Начинай счёт заново в точке M.', 'MC = 6. Проверка даёт AM + MC = 2 + 6 = 8.',{8:'Это вся AC. Вычти из неё уже найденную длину AM.'}],
        ['Во сколько раз MC длиннее AM?',3,'Раздели длину MC на длину AM. Сколько раз по 2 клетки помещается в 6?', 'MC : AM = 6 : 2 = 3. Умножение 2 · 3 = 6 возвращает длину MC.',{4:'Это разность длин, то есть на сколько клеток MC длиннее. Для ответа «во сколько раз» раздели 6 на 2.'}],
        ['На новом рисунке во сколько раз MC длиннее AM?',1.5,'Посчитай клетки от A до M и от M до C. Найди отношение MC к AM.', 'MC : AM = 6 : 4 = 1,5. Проверка даёт 4 · 1,5 = 6.',{2:'Это разность длин. Раздели длину MC на длину AM.'}]
      ]:[
        ['Сторона клетки равна 1. Сколько клеток в основании AC?',8,'Считай промежутки от A до C вдоль горизонтальной стороны.', 'Длина основания AC равна 8.',{9:'Это число вертикальных линий с обеими крайними. Считай промежутки от A до C.'}],
        ['M и N — середины AB и BC. Найди длину MN.',4,'Отрезок MN соединяет середины сторон. Возьми половину параллельного ему основания AC.', 'MN = AC : 2 = 8 : 2 = 4. Можно проверить это по клеткам.',{8:'Это длина основания AC. Для средней линии MN возьми половину AC.'}],
        ['В новом треугольнике найди длину средней линии, параллельной AC.',4.5,'Раздели длину основания AC по клеткам на 2. В ответе возможна половина клетки.', 'AC = 9. Получаем 9 : 2 = 4,5.',{9:'Это длина AC. Для средней линии возьми половину основания.',4:'Это только целые клетки. Учти ещё половину последней клетки.'}]
      ],
      alt:(i,solo)=>'В треугольнике ABC основание AC горизонтально. '+(solo?(compare?'AC занимает 10 клеток.':'AC занимает 9 клеток.'):'AC занимает 8 клеток.')+
        (compare?' Точка M на '+(solo?4:2)+' клетки правее A.':i===1?' На боковых сторонах отмечены середины M и N.':''),
      draw(i,solo) {
        const a=solo?(compare?10:9):8,k=23,x=150-a*k/2,c=x+a*k,b=x+3*k,m=x+k*(solo?4:2);
        return grid(x-k,180,a+2,7,k)+path('M'+x+' 157L'+b+' 42L'+c+' 157Z')+
          label(x-9,178,'A')+label(c+9,178,'C')+label(b,32,'B')+
          (compare?
            ((i===0||i===2?path('M'+x+' 157H'+m,blue):'')+
            (i===1||i===2?path('M'+m+' 157H'+c,ochre):'')+point(m,157)+label(m,182,'M')):
            (i===1?path('M'+(x+b)/2+' 99.5H'+(b+c)/2,blue)+point((x+b)/2,99.5)+point((b+c)/2,99.5)+
              label((x+b)/2-14,98,'M')+label((b+c)/2+14,98,'N'):solo?'':path('M'+x+' 157H'+c,blue)));
      }
    };
  }
  if (key==='areaFig') return {
    title:'площадь фигуры с вырезами',
    steps:[
      ['Клетка 1 × 1. Дополнили зелёную фигуру до прямоугольника. Чему равна площадь всего прямоугольника?',35,'Перемножь ширину 7 клеток и высоту 5 клеток.', 'В прямоугольнике 7 · 5 = 35 клеток. Два угловых участка в фигуру не входят.',{24:'Это периметр прямоугольника. Перемножь числа клеток по длине и ширине.'}],
      ['Чему равна площадь выреза справа вверху?',4,'Посчитай клетки в выделенном квадрате со стороной 2.', 'В верхнем вырезе 2 · 2 = 4 клетки.',{2:'Это длина стороны выреза. Умножь её на число рядов.'}],
      ['Чему равна площадь выреза слева внизу?',3,'Посчитай клетки в выделенном столбце шириной в одну клетку.', 'В нижнем вырезе 1 · 3 = 3 клетки.',{7:'Это суммарная площадь двух вырезов. Сосчитай только клетки в нижнем вырезе.'}],
      ['Найди площадь зелёной фигуры.',28,'Вычти из 35 клеток обе части, которые не входят в фигуру.', 'Площадь фигуры равна 35 − 4 − 3 = 28.',{31:'Учтён только верхний вырез. Вычти ещё площадь нижнего выреза.',32:'Учтён только нижний вырез. Вычти ещё площадь верхнего выреза.'}],
      ['На новой сетке 1 × 1 найди площадь закрашенной фигуры.',25,'Мысленно дополни фигуру до прямоугольника и найди площадь этого прямоугольника.', 'В прямоугольнике 6 · 5 = 30 клеток. Убрав вырезы, получаем 30 − 3 − 2 = 25. Проверка по рядам даёт 3 + 6 + 6 + 5 + 5 = 25.',{30:'Это весь прямоугольник. Вычти клетки двух незакрашенных вырезов.',22:'Это периметр фигуры. Сосчитай закрашенные клетки по рядам.'}]
    ],
    alt:(i,solo)=>solo?'Прямоугольник 6 на 5. Справа сверху вырезаны 3 клетки в ряд, снизу слева столбик из двух.':'Прямоугольник 7 на 5. Справа сверху вырезан квадрат 2 на 2, снизу слева столбик шириной 1 и высотой 3.',
    draw(i,solo) {
      const k=24,x=solo?78:66,b=300-x,c=b-(solo?3:2)*k,y=42+(solo?1:2)*k,t=162-(solo?2:3)*k;
      return grid(x-k,186,(b-x)/k+2,7,k)+
        (!solo?path('M'+x+' 42H'+b+'V162H'+x+'Z',blue)+right(b,42,-7,7)+right(x,162,7,-7)+
          right(c,y,7,-7)+right(x+k,t,-7,7):'')+
        (i===1?path('M'+c+' 42H'+b+'V'+y+'H'+c+'Z',ochre,'rgba(250,160,20,0.3)'):'')+
        (i===2?path('M'+x+' '+t+'h24V162h-24Z',ochre,'rgba(250,160,20,0.3)'):'')+
        path('M'+x+' '+t+'V42H'+c+'V'+y+'H'+b+'V162H'+(x+k)+'V'+t+'Z',undefined,
          i===3?'rgba(50,155,90,0.45)':'rgba(50,155,90,0.25)')+
        right(x,t,7,-7)+right(x,42,7,7)+right(c,42,-7,7)+right(b,y,-7,7)+right(b,162,-7,-7)+right(x+k,162,7,-7);
    }
  };
  if (key==='circRatio') return {
    title:'площади кругов и квадраты радиусов',
    steps:[
      ['Клетка 1 × 1. Малый радиус r идёт на клетку вправо и на клетку вверх. Чему равен r²?',2,'Радиус r — гипотенуза. Сложи квадраты двух катетов длиной 1.', 'r² = 1² + 1² = 2. Для площади круга понадобится именно квадрат радиуса.',{1:'Это квадрат одного катета. Прибавь квадрат второго катета.'}],
      ['Найди квадрат радиуса R большого круга.',8,'Сложи квадраты шагов по сетке от центра большого круга до конца R.', 'R² = 2² + 2² = 8. Для сравнения площадей извлекать корни не нужно.',{4:'Это квадрат одного катета. Прибавь квадрат второго катета.'}],
      ['Во сколько раз площадь большого круга больше площади малого?',4,'В отношении πR² к πr² число π сокращается. Раздели 8 на 2.', 'S большого круга : S малого круга = R² : r² = 8 : 2 = 4.',{2:'Это отношение радиусов. Чтобы сравнить площади, возведи его в квадрат.'}],
      ['На новой сетке во сколько раз площадь большого круга больше площади малого?',2.5,'Найди новый квадрат R² по двум катетам на сетке.', 'R² = 2² + 1² = 5. Получаем R² : r² = 5 : 2 = 2,5.',{5:'Это квадрат большего радиуса. Раздели его на квадрат малого радиуса r.',4:'Это отношение из прежнего примера. Проверь вертикальный шаг для нового радиуса R.'}]
    ],
    alt:(i,solo)=>'Радиус r идёт из центра на 1 клетку вправо и на 1 вверх. Радиус R идёт на 2 вправо и на '+(solo?'1':'2')+' вверх.',
    draw(i,solo) {
      const disk=(x,a,b,name,color,legs)=>'<circle cx="'+x+'" cy="100" r="'+Math.hypot(a,b)+'"/>'+
        (legs?path('M'+x+' 100h'+a+'v'+(-b),ochre)+right(x+a,100,-7,-7):'')+
        path('M'+x+' 100l'+a+' '+(-b),color)+point(x,100)+point(x+a,100-b)+label(name==='r'?x-6:x+a/2-8,name==='r'?90:90-b/2,name,color);
      return grid(6,196,12,8,24)+disk(78,24,24,'r',blue,i===0)+disk(222,48,solo?24:48,'R',ochre,i===1);
    }
  };
  if (key==='midBC') return {
    title:'как найти середину по клеткам',
    steps:[
      ['M — середина BC. От B до C четыре клетки вправо. На сколько клеток вправо нужно сдвинуться от B до M?',2,'Раздели горизонтальный сдвиг от B до C пополам.', 'Половина четырёх клеток — две. По горизонтали M находится на две клетки правее B.',{4:'Это весь сдвиг до C. Для середины M возьми половину четырёх клеток.'}],
      ['От B до C две клетки вниз. На сколько клеток M ниже B?',1,'Раздели вертикальный сдвиг в две клетки пополам, как и горизонтальный.', 'От B до M идём на две клетки вправо и на одну вниз.',{2:'Это весь сдвиг вниз от B до C. Для середины M возьми его половину.'}],
      ['Провели MH и HA по линиям сетки. Сторона клетки равна 1. Найди квадрат расстояния AM.',25,'В прямоугольном треугольнике MHA сложи квадраты длин катетов MH и HA.', 'AM² = 4² + 3² = 25. Длина AM равна 5.',{7:'Это путь по ломаной MHA. Для AM² сложи квадраты длин катетов.',5:'Это длина AM. Возведи её в квадрат.'}],
      ['На новой сетке 1 × 1 найди расстояние от A до середины BC.',10,'Отметь середину BC, пройдя от B половину пути по горизонтали и половину по вертикали.', 'Середина BC на одну клетку правее и на одну ниже B. До A от неё 8 клеток вправо и 6 вверх. AM = √(8² + 6²) = 10.',{100:'Это квадрат расстояния до середины BC. Извлеки положительный корень.'}]
    ],
    alt:(i,solo)=>'Клетка 1 × 1. '+(solo?'От B до C две клетки вправо и две вниз. От B до A девять вправо и пять вверх.':'От B до C четыре клетки вправо и две вниз. От B до A шесть вправо и две вверх.'),
    draw(i,solo) {
      const k=solo?16:22,x=solo?70:84,y=solo?116:102;
      const bx=x+(solo?2:4)*k,by=y+2*k,ax=x+(solo?9:6)*k,ay=y-(solo?5:2)*k;
      const mx=(x+bx)/2,my=(y+by)/2;
      return grid(x-k,by+k,solo?11:8,solo?9:6,k)+path('M'+x+' '+y+'L'+bx+' '+by)+
        (i===1?path('M'+x+' '+y+'H'+mx,blue)+path('M'+mx+' '+y+'V'+my,ochre)+right(mx,y,-7,7):'')+
        (i===2?path('M'+mx+' '+my+'H'+ax+'V'+ay,ochre)+right(ax,my,-10)+
          path('M'+mx+' '+my+'L'+ax+' '+ay,blue)+point(mx,my)+label(mx-12,my+22,'M')+label(ax+15,my+7,'H'):'')+
        point(x,y)+point(bx,by)+point(ax,ay)+label(x-13,y-5,'B')+label(bx+12,by+19,'C')+label(ax+15,ay+5,'A');
    }
  };
  if (key==='dist'||key==='tanA') {
    const tangent = key==='tanA';
    return {
      title:tangent?'тангенс по клеткам':'расстояние по клеткам',
      steps:[
        ['Клетка 1 × 1. Сколько клеток по горизонтали от A до вертикали через B?',4,'Иди от A вправо до вертикали через B. Считай промежутки между соседними линиями.', 'Горизонтальный катет AH равен 4.',{5:'Это число вертикальных линий вместе с крайними. Сосчитай промежутки между ними.'}],
        ['Сколько клеток по вертикали от H до B?',3,'Считай клетки от H вверх до B по выделенному катету HB.', 'Второй катет HB равен 3. Отрезок AB — гипотенуза.',{4:'Столько клеток по горизонтали. Посчитай промежутки по вертикали от H до B.'}],
        tangent?['Чему равен тангенс угла BAH?',0.75,'Раздели длину противолежащего катета HB на длину прилежащего катета AH.', 'tg ∠BAH = 3 : 4 = 0,75. Отрезок AB в этом отношении не участвует.',{[4/3]:'Это обратное отношение AH к HB. Для угла при A раздели HB на AH.',0.6:'Это синус угла при A. В знаменателе тангенса замени гипотенузу AB на катет AH.'}]:
          ['Найди квадрат расстояния AB.',25,'Отрезки AH и HB — катеты. Сложи квадраты 4 и 3 по теореме Пифагора.', 'AB² = 4² + 3² = 25. Длина AB равна 5.',{7:'Это длина ломаной AHB. Для AB² сложи квадраты катетов.',5:'Это длина AB. На этом шаге возведи её в квадрат.'}],
        tangent?['На новом рисунке найди тангенс угла BAH.',1.5,'Раздели число клеток по вертикали HB на число клеток по горизонтали AH.', 'tg ∠BAH = 6 : 4 = 1,5. Угол больше 45°, поэтому тангенс больше 1.',{[2/3]:'Это отношение AH к HB. Для угла при A поставь HB в числитель.',0.75:'Это тангенс из старого примера. Пересчитай клетки по вертикали HB на новой сетке.'}]:
          ['На новом рисунке найди расстояние AB по прямой.',10,'Найди квадрат прямого расстояния AB как сумму квадратов катетов AH и HB.', 'AB² = 8² + 6² = 100. Поэтому AB = 10.',{100:'Это квадрат длины AB. Извлеки положительный корень.',14:'Это путь по ломаной AHB. Для прямого расстояния начни с суммы квадратов катетов.'}]
      ],
      alt:(i,solo)=>'A внизу слева, B правее на '+(solo&&!tangent?8:4)+' и выше на '+(solo?6:3)+' клеток.'+(i?' H на вертикали через B на уровне A.':''),
      draw(i,solo) {
        const a=solo&&!tangent?8:4,b=solo?6:3,k=solo?21:30,x=150-a*k/2,y=160-b*k;
        return grid(x-k,160+k,a+2,b+2,k)+path('M'+x+' 160L'+(x+a*k)+' '+y)+
          (i||tangent?path('M'+x+' 160h'+(a*k),blue):'')+
          (i?path('M'+(x+a*k)+' 160V'+y,ochre)+right(x+a*k,160,-10)+label(x+a*k+14,183,'H'):'')+
          (tangent?path('M'+(x+18)+' 160A18 18 0 0 0 '+(x+18*a/Math.hypot(a,b))+' '+(160-18*b/Math.hypot(a,b)),ochre):'')+
          point(x,160)+point(x+a*k,y)+label(x-13,181,'A')+label(x+a*k+14,y-8,'B')+
          (i>0&&!solo?label(150,183,4,blue):'')+(i===2?label(x+a*k+15,(160+y)/2+7,3,ochre):'');
      }
    };
  }
  if (['areaTri','areaPar','parTriCBE','parTrapDAEC'].includes(key)) {
    const tri=key==='areaTri',par=key==='areaPar',part=!tri&&!par;
    return {
      title:part?'как разделить площадь':'основание и высота',
      steps:[
        ['Сторона клетки равна 1. Сколько клеток в основании AB?',6,'Иди от A вправо до B по выделенному основанию. Считай клетки между линиями сетки.', 'AB = 6.',{7:'Это число вертикальных линий с обеими крайними. Посчитай промежутки между ними.'}],
        ['Провели высоту из C. Сколько клеток в высоте?',4,'Посчитай клетки по перпендикуляру от C до основания AB.', 'Высота равна 4. Она перпендикулярна основанию.',{5:'Это число горизонтальных линий вместе с крайними. Считай промежутки по высоте из C.'}],
        [tri?'Достроили ABC до параллелограмма ABCD. Найди его площадь.':'Найди площадь параллелограмма ABCD.',24,'Умножь основание AB длиной 6 на высоту из C, равную 4.', 'Площадь параллелограмма 6 · 4 = 24.',{12:'Это площадь половины параллелограмма. Для всей фигуры перемножь 6 и 4 без деления пополам.'}],
        ...(!par?[['Найди площадь треугольника ABC.',12,'Диагональ AC делит параллелограмм на два равных треугольника. Раздели 24 пополам.', 'S(ABC) = 24 : 2 = 12. Основание и высота те же.',{24:'Это вся площадь ABCD. Для треугольника ABC возьми её половину.'}]]:[]),
        ...(part?[['E — середина AB. Чему равна площадь треугольника CBE?',6,'Высота из C та же, а BE вдвое короче AB. Раздели площадь ABC пополам.', 'S(CBE) = 12 : 2 = 6. Это четверть площади параллелограмма.',{12:'Это площадь всего треугольника ABC. Возьми половину, поскольку BE = AB : 2.'}]]:[]),
        par?['На новой сетке найди площадь параллелограмма.',15,'Умножь число клеток по основанию AB на число клеток по вертикали от C до AB.', 'S = 5 · 3 = 15.',{7.5:'Это площадь треугольника ABC. Удвой её, чтобы получить весь параллелограмм.'}]:
        tri?['На новой сетке найди площадь треугольника ABC.',7.5,'Найди произведение основания AB и высоты из C. Оно соответствует двум таким треугольникам.', 'S = 5 · 3 : 2 = 7,5.',{15:'Это площадь удвоенного треугольника. Раздели её пополам.'}]:
        key==='parTriCBE'?['Площадь другого параллелограмма равна 40. E — середина AB. Найди площадь треугольника CBE.',10,'Треугольник CBE занимает четверть параллелограмма. Раздели 40 на 4.', 'S(CBE) = 40 : 2 : 2 = 10.',{20:'Это площадь треугольника ABC. Поскольку E — середина AB, раздели её ещё пополам.'}]:
        ['Площадь другого параллелограмма равна 40. E — середина AB. Найди площадь трапеции DAEC.',30,'Из площади 40 вычти долю треугольника CBE, равную четверти всей площади.', 'S(DAEC) = 40 − 40 : 4 = 30.',{10:'Это площадь отсечённого треугольника CBE. Вычти её из 40.'}]
      ],
      alt:(i,solo)=>'Основание AB горизонтально. '+(solo&&part?'E — середина AB.':solo?'Основание 5 клеток, высота 3.':'Основание 6 клеток, высота 4.')+(i>0&& !solo?' Высота из C перпендикулярна AB.':''),
      draw(i,solo) {
        const k=solo?26:25,a=solo?5:6,h=solo?3:4,x=90,b=x+k*a,c=b-2*k,y=158-h*k;
        const short=tri&&(i<2||solo);
        const selected = solo && key==='parTrapDAEC'
          ? 'M'+(x-2*k)+' '+y+'L90 158H'+(90+b)/2+'L'+c+' '+y+'Z'
          : 'M'+(90+b)/2+' 158H'+b+'L'+c+' '+y+'Z';
        return (solo&&part?'':grid(x-k*3,158+k,a+4,h+2,k))+
          path(short?'M90 158H'+b+'L'+c+' '+y+'Z':'M90 158H'+b+'L'+c+' '+y+'H'+(x-2*k)+'Z',undefined,'rgba(142,207,167,0.25)')+
          (i===0?path('M90 158H'+b,blue):'')+
          (i===3&&!solo?path('M90 158H'+b+'L'+c+' '+y+'Z',blue,'#d3e7ff'):'')+
          (part&&i>=4?path(selected,blue,'#d3e7ff')+label((90+b)/2,181,'E'):'')+
          (i&&!solo?path('M'+c+' '+y+'V158',ochre)+right(c,158)+(short?'':right(c,y,-10,10)):'')+
          (i>0&&i<=3&&!solo?label(165,181,'6',blue):'')+
          (i>=2&&i<=3&&!solo?label(c+13,(158+y)/2+6,'4',ochre):'')+
          label(77,181,'A')+label(b+13,181,'B')+label(c+8,y-7,'C')+(short?'':label(x-2*k-12,y-7,'D'));
      }
    };
  }
  if (key==='segAB') return {
    title:'какие высоты сравнить',
    steps:[
      ['AB ∥ CD. Высота всего треугольника 6. От CD до AB две клетки. Найди высоту треугольника PAB к стороне AB.',4,'Вычти из полной высоты 6 нижнюю часть от CD до AB.', 'От P до AB осталось 6 − 2 = 4 клетки.',{2:'Это нижняя часть высоты. Вычти её из 6, чтобы осталась высота от P до AB.'}],
      ['CD = 9. Высоты треугольников PAB и PCD равны 4 и 6. Найди AB.',6,'У подобных треугольников основания относятся как высоты. Умножь CD на отношение 4 к 6.', 'Треугольники PAB и PCD подобны по двум углам. Их основания относятся как высоты. AB = 9 · 4 : 6 = 6.',{3:'Это результат для нижней полосы высотой 2. В числитель поставь высоту от P до AB, равную 4.'}],
      ['Теперь CD = 8, высота всего треугольника 6, от CD до AB три клетки. Найди AB.',4,'Сравни высоту от P до AB с полной высотой 6. В той же пропорции изменилось основание.', 'AB = 8 · (6 − 3) : 6 = 4. Есть и другой способ. AB проходит на половине высоты, значит это средняя линия.',{3:'Это высота треугольника PAB. Для его основания умножь CD на отношение высот 3 к 6.',8:'Это всё основание CD. Умножь его на отношение высот треугольников PAB и PCD.'}]
    ],
    alt:(i,solo)=>'Вершина P над горизонтальным основанием CD длиной '+(solo?8:9)+'. Параллельный отрезок AB на '+(solo?3:2)+' клетки выше основания. Высота 6.',
    draw(i,solo) {
      const k=22,b=solo?8:9,h=solo?3:2,x=150-b*k/2,y=164-h*k,px=x+3*k;
      const ax=x+3*k*h/6,bx=x+b*k-(b-3)*k*h/6;
      return grid(x-k,164+k,b+2,8,k)+path('M'+x+' 164L'+px+' 32L'+(x+b*k)+' 164Z')+
        (i===1?path('M'+ax+' '+y+'L'+px+' 32L'+bx+' '+y+'Z',blue,'#d3e7ff'):'')+
        path('M'+ax+' '+y+'H'+bx,blue)+
        (!solo?path('M'+px+' 32V164',ochre)+right(px,y)+right(px,164)+label(px+20,y+(164-y)/2+7,'2'):'')+
        label(px,24,'P')+label(x-10,187,'C')+label(x+b*k+10,187,'D')+
        label(ax-13,y-5,'A')+label(bx+13,y-5,'B');
    }
  };
}

function topicCards(host,ids,options={}){
 geometryExample(host);
 const data=root.Task19TextbookData,topics=[...new Set(ids||[])].map(id=>({id,...getTopic(id)})).filter(x=>x.title);if(!topics.length)return null;
 const d=host.ownerDocument,box=disclosure(host,options.label||'Для ценителей строгости и точности','ocr-theory');
 box.append(element(d,'p','Краткое объяснение составлено для тренажёра. По ссылкам — соответствующие определения и теоремы в указанных изданиях учебников.','ocr-note'));
 for(const topic of topics){const section=element(d,'section',null,'ocr-topic');section.dataset.topic=topic.id;section.append(element(d,'h4',topic.title),element(d,'p',topic.explanation));if(topic.derived)section.append(element(d,'p','Авторский вывод. Ссылки — на определения и теоремы, использованные в обосновании.','ocr-note'));const list=element(d,'ul');
  for(const p of topic.passages){const book=data.books[p.bookId];if(!book)continue;const a=link(d,p.url,(book.authors.includes('Атанасян')?'Атанасян и др.':'Мерзляк и др.')+' · '+book.title+' · '+p.section+(p.printedPage?' · с. '+p.printedPage:''));if(!a)continue;const li=element(d,'li');li.append(a,element(d,'span',book.edition+' · '+(p.hostNote||(new URL(p.url).hostname.endsWith('scribd.com')?'Текст издания во внешнем архиве Scribd. Это не сайт издательства.':book.hostNote)||''),'ocr-edition'));list.append(li);}
  section.append(list);box.append(section);
 }
 close(box);return box;
}
function sheetCards(host,ids,options={}){
 const media=root.MathExamTrainerOffline?.media||(file=>file);
 const sources={...(root.Task19Reference?.crops||{}),...(options.crops||{})},d=host.ownerDocument,items=[...new Set(ids||[])].map(id=>({id,...sources[id]})).filter(c=>c.file);if(!items.length&&!options.pages?.length)return null;
 const box=disclosure(host,options.label||'Где это в справочных материалах ОГЭ?','ocr-sheet');box.append(element(d,'p','Справочные материалы ФИПИ, проект ОГЭ 2027. Формула помогает вычислить величину; применимость формулы нужно обосновать.','ocr-note'));
 for(const c of items){const figure=element(d,'figure'),img=element(d,'img');img.src=media(c.file);img.alt=c.alt;img.width=c.width;img.height=c.height;img.loading='lazy';figure.append(element(d,'figcaption',c.title),img);box.append(figure);}
 const pages=[...new Set([...(options.pages||[]),...items.map(c=>c.printedPage)])].filter(n=>[3,4,5,6].includes(+n));
 for(const page of pages){const full=disclosure(box,'Показать весь справочный лист: страница '+page,'ocr-full-sheet'),img=element(d,'img'),pan=element(d,'div',null,'ocr-sheet-pan'),zoom=element(d,'button','Увеличить лист','ocr-close ocr-zoom');img.src=media('/trainers/task19-reference/fipi-oge-2027-page-0'+page+'.png');img.alt='Полная страница '+page+' справочных материалов ОГЭ, проект 2027';img.loading='lazy';zoom.type='button';zoom.setAttribute('aria-pressed','false');pan.tabIndex=0;pan.setAttribute('role','region');pan.setAttribute('aria-label','Справочный лист: после увеличения прокручивай в стороны');zoom.onclick=()=>{const large=pan.classList.toggle('ocr-zoomed');zoom.setAttribute('aria-pressed',String(large));zoom.textContent=large?'Уменьшить лист':'Увеличить лист';};pan.append(img);full.append(zoom,element(d,'p','Лист откроется здесь. После увеличения прокручивай его в стороны.','ocr-note'),pan);}
 const p=element(d,'p');p.append(link(d,'https://mathexam.space/trainers/task19-reference/source-demo-2027.pdf','Открыть оригинал PDF'),d.createTextNode(' · '),link(d,'https://fipi.ru/oge/demoversii-specifikacii-kodifikatory','Источник — ФИПИ'));box.append(p);close(box);return box;
}
const api={topicCards,sheetCards,getTopic};root.OgeCourseReference=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window==='object'?window:globalThis);
