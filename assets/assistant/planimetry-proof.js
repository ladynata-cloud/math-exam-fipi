/* Written practice in the public course. Work stays in this document only. */
(() => {
  'use strict';
  const root = document.getElementById('planimetry')?.shadowRoot?.getElementById('proof');
  if (!root || window.top!==window || location.search && !(/^\/geometry-merzlyak\/(?:index\.html)?$/.test(location.pathname) && /^\?grade=[789]$/.test(location.search))) return;
  // Rays in each triple meet at the middle letter. Arcs appear on request only.
  const problems = [
    {
      hash:'#podobie', title:'Трапеция', goal:'Как найти меньшее основание?',
      given:'В трапеции ABCD основания AB и CD параллельны. Диагонали AC и BD пересекаются в точке O. Площади треугольников AOB и COD относятся как 9 к 25. CD = 30 см.',
      ask:'Найди AB. Докажи, почему твой способ работает.', target:'AB', answer:18,
      points:{A:[127,35,-14,-8],B:[247,35,14,-8],C:[283,175,13,13],D:[83,175,-14,13],O:[185.5,87.5,-24,0]},
      segments:['ABCDA','AC','BD'], triangles:['AOB','COD'], angles:[['AOB','COD'],['BAO','DCO']],
      alt:'Два треугольника по разные стороны от O. Точки A, O, C лежат на одной прямой, B, O, D — на другой.',
      hints:[
        'Проследи обе диагонали через O. Назови два равных угла при O и объясни их равенство.',
        'Проведи взглядом по AC от A к C. Какие углы при параллельных основаниях равны? Запиши вершины двух треугольников в соответствующем порядке.',
        'Обозначь AB / CD буквой k. Во сколько раз изменятся основание и высота при подобии? Вырази через k отношение площадей и сравни его с 9/25.'
      ],
      errors:[[10.8,'Ты умножил длину на отношение площадей. Подумай, как одновременно меняются высота и основание.'],
        [50,'Уточни направление отношения. Какое из оснований лежит у треугольника меньшей площади?'],
        [0.6,'Это отношение длин. Как использовать известное основание CD?']],
      other:'Сопоставь AB с CD и проверь, что квадрат твоего отношения длин равен 9/25.',
      critique:['∠AOB и ∠COD равны как вертикальные.','Углы при A и C между AC и основаниями равны как накрест лежащие.','Значит, AB / CD = 9/25.'],
      why:['Диагонали пересекаются в O. Посмотри, какие лучи противоположны.','Используй AB ∥ CD и секущую AC.','Углы позволяют доказать подобие. К длине нельзя сразу применить отношение площадей.'], fault:2,
      checks:['Обосновал подобие или вывел нужное соотношение другим способом.','Объяснил, почему к меньшей площади относится основание AB.','Обосновал переход от площадей к длинам и указал единицы.'],
      proof:['∠AOB = ∠COD как вертикальные. При AB ∥ CD и секущей AC получаем ∠BAO = ∠DCO. По двум углам △AOB ∼ △COD.',
        'Вершины A и B соответствуют C и D. Поэтому AB / CD = k. Отношение площадей равно k², поскольку в k раз меняются и основание, и высота.',
        'k² = 9/25. Длины положительны, значит k = 3/5. Тогда AB = 30 · 3/5 = 18 см.'],
      onward:['/geometry-course/textbook/#atanasyan-7-9-main-659-part-2','Атанасян · №659, доказательство']
    },
    {
      hash:'#podobie-sam', title:'Треугольник', goal:'Какую часть стороны нужно найти?',
      given:'В треугольнике PQR точка M лежит на стороне PQ, а точка N — на PR. MN ∥ QR. Площади треугольников PMN и PQR относятся как 16 к 49. PM = 12 см.',
      ask:'Найди длину MQ и обоснуй решение.', target:'MQ', answer:9,
      points:{P:[44,104,-15,4],Q:[282,30,14,0],R:[282,191,15,3],M:[180,104-74*4/7,-4,-14],N:[180,104+87*4/7,-5,21]},
      segments:['PQRP','MN'],triangles:['PMN','PQR'],angles:[['MPN'],['PMN','PQR']],
      alt:'Отрезок MN отсекает у вершины P меньший треугольник. По стороне от P до Q точки идут в порядке P, M, Q.',
      hints:[
        'Назови общий угол у двух треугольников с вершиной P.',
        'Сравни углы при M и Q. Что даёт параллельность MN и QR для треугольников PMN и PQR?',
        'Вырази отношение площадей через PM / PQ. Когда найдёшь длину всей стороны, отметь на ней отрезок, о котором спрашивают.'
      ],
      errors:[[21,'Ты нашёл всю сторону PQ. Где на ней заканчивается данный отрезок PM?'],
        [36.75,'В пропорции для длин использовано отношение площадей. Запиши его как квадрат отношения соответствующих сторон.'],
        [24.75,'Проверь, можно ли считать 16/49 отношением длин PM и PQ.'],
        [12,'В условии дана длина PM. Как получить всю сторону PQ?']],
      other:'Прибавь к своему ответу длину PM. Сравни квадрат отношения PM к полученной длине с 16/49.',
      critique:['Из MN ∥ QR и общего угла при P следует △PMN ∼ △PQR.','Значит, PM нужно сопоставить с MQ.','По этому отношению можно найти MQ.'],
      why:['Укажи ещё одну пару равных углов при параллельных прямых.','В обоих треугольниках сторона из P идёт до соответствующей вершины. MQ не выходит из P.','Ошибка появилась раньше. Из какой точки начинаются соответствующие стороны?'],fault:1,
      checks:['Объяснил, какие углы дают подобие, или обосновал другой метод.','Сопоставил меньший треугольник со всем большим и обосновал отношение длин.','Перешёл от длины всей стороны к искомой части.'],
      proof:['∠MPN = ∠QPR, так как это один угол. При MN ∥ QR углы PMN и PQR равны как соответственные. Следовательно, △PMN ∼ △PQR.',
        'PM соответствует PQ. Отношение площадей равно (PM / PQ)². Поэтому PM / PQ = √(16/49) = 4/7, берём положительный корень.',
        'PQ = 12 · 7/4 = 21 см. Точка M лежит между P и Q, поэтому MQ = 21 − 12 = 9 см.'],
      onward:['/trainers/oge-written-practice.html#area-transfer','ОГЭ · обратная задача на площади']
    },
    {
      hash:'#podobie-krug', title:'Окружность', goal:'Что связывает отрезки хорд?',
      given:'Хорды KT и LM окружности пересекаются в точке X. Площади треугольников KXL и MXT относятся как 4 к 9. XT = 15 см.',
      ask:'Найди XL. Объясни, какие свойства окружности ты использовал.',target:'XL',answer:10,
      points:{K:[55,110,-15,-6],X:[135,110,21,18],L:[195,30,4,-13],M:[63,206,-14,12],T:[285,110,15,-4]},
      segments:['KT','LM','KL','MT'],triangles:['KXL','MXT'],angles:[['KXL','MXT'],['XKL','XMT']],circle:true,
      alt:'Точки K, X, T лежат на одной хорде, L, X, M — на другой. Проведены KL и MT. Центр окружности не отмечен.',
      hints:[
        'Найди вертикальные углы при X. Какой ещё пары равных углов хватило бы для подобия?',
        'Проследи лучи углов XKL и XMT до окружности. Назови концы дуги, на которую опираются оба угла.',
        'Запиши пары соответствующих вершин. Вырази отношение площадей через отношение стороны из X к соответствующей стороне другого треугольника.'
      ],
      errors:[[22.5,'Сверь порядок треугольников в отношении площадей. В каком из них лежит XL?'],
        [15,'X — точка пересечения хорд. Дано ли, что это центр? Сравни площади.']],
      other:'Сопоставь угол при L с углом при T. Проверь, что квадрат отношения XL / XT даёт указанное отношение площадей.',
      critique:['Раз хорды пересекаются в X, то X — центр окружности.','Тогда XL и XT — радиусы.','Значит, XL = XT.'],
      why:['Произвольные хорды могут пересечься вне центра. Условие о диаметрах отсутствует.','Радиус начинается в центре. В каком месте рассуждения решили, что X — центр?','Равенство радиусов верно. Проверь, откуда взялось утверждение, что это радиусы.'],fault:0,
      checks:['Обосновал геометрическое соотношение, например назвал общую дугу вписанных углов.','Объяснил соответствие XL и XT или вывел отношение другим способом.','Отдельно обосновал переход от площадей к длинам.'],
      proof:['Углы KXL и MXT вертикальные. ∠XKL = ∠TKL, а ∠XMT = ∠LMT. Эти вписанные углы опираются на одну дугу TL. Следовательно, △KXL ∼ △MXT по двум углам.',
        'K соответствует M, X — X, L — T. Поэтому (XL / XT)² = 4/9. Поскольку длины положительны, XL / XT = 2/3.',
        'XL = 15 · 2/3 = 10 см. Для решения не требуется, чтобы хорды были диаметрами.'],
      onward:['/ege-profil/part-two/index.html#fipi/2027/17','ЕГЭ · №17 с доказательством']
    }
  ];
  function picture(task,level) {
    const pts = task.points;
    const path = letters => 'M'+[...letters].map(key=>pts[key].slice(0,2).join(' ')).join('L');
    function angle(letters,second) {
      const [a,b,c]=[...letters].map(k=>pts[k]);
      const direction=([x,y])=>Math.atan2(y-b[1],x-b[0]);
      const start=direction(a), delta=direction(c)-start;
      const positive=Math.sin(delta)>0;
      const point=(t,r)=>[b[0]+r*Math.cos(t),b[1]+r*Math.sin(t)].join(' ');
      return (second?[21,25]:[15]).map(r=>'<path stroke="'+(second?'#a9480a':'#066b68')+
        '" stroke-width="2.5" fill="none" d="M'+point(start,r)+'A'+r+' '+r+' 0 0 '+(positive?1:0)+' '+point(direction(c),r)+'"/>').join('');
    }
    const arcs=task.angles.slice(0,Math.min(2,level)).map((pair,i)=>pair.map(letters=>angle(letters,i)).join('')).join('');
    return '<svg role="img" aria-label="'+task.alt+'" viewBox="0 0 340 '+(task.circle?286:220)+'">'+
      (task.circle?'<circle cx="170" cy="148.75" r="'+Math.hypot(115,38.75)+'" fill="none" stroke="#36746f" stroke-width="2"/>':'')+
      (level ? task.triangles.slice().reverse().map((t,i)=>'<path d="'+path(t)+'Z" fill="'+(i?'#86d1bd':'#ffdb98')+'" fill-opacity=".45"/>').join(''):'')+
      task.segments.map(s=>'<path d="'+path(s)+'" stroke="#1b3848" stroke-width="2.2" fill="none"/>').join('')+arcs+
      Object.entries(pts).map(([name,[x,y,dx,dy]])=>'<circle r="3" fill="#143745" cx="'+x+'" cy="'+y+'"/><text x="'+(x+dx)+
        '" y="'+(y+dy)+'" fill="#122f39" font-family="system-ui" font-size="17" font-weight="650" text-anchor="middle" dominant-baseline="middle">'+name+'</text>').join('')+'</svg>';
  }
  // Accept equivalent fractions and decimals exactly. Invalid notation is
  // distinct from a mathematical attempt. Avoid rounding near an integer.
  function read(value) {
    const match = /^([+−-]?\d{1,18})(?:[.,](\d{1,18})|\s*[/:]\s*(\d{1,18}))?$/.exec(value.trim());
    if (!match) return null;
    const q = BigInt(match[3] || '1'+'0'.repeat((match[2]||'').length));
    if (!q) return null;
    const n = BigInt(match[1].replace('−','-')+(match[2]||''));
    return {n,q,equals:k=>n===BigInt(k)*q};
  }
  function exercise(task,index) {
    const pane = document.createElement('section');
    pane.className='practice ym-hide-content ym-disable-clickmap';
    pane.setAttribute('aria-labelledby','question-'+index);
    const next=problems[index+1];
    pane.innerHTML =
      '<nav class="switch" aria-label="Рисунки">'+problems.map(t=>'<a href="'+t.hash+'"'+
        (task===t?' aria-current="step"':'')+'>'+t.title+'</a>').join('')+'<a href="#planimetry">К темам ↑</a></nav>'+
      '<div class="work"><div class="statement"><p class="tag">Задача '+(index+1)+' из 3 · '+task.title+'</p>'+
      '<h2 tabindex="-1" id="question-'+index+'">'+task.goal+'</h2><p>'+task.given+'</p><p><strong>'+task.ask+'</strong></p>'+
      '<figure>'+picture(task,0)+'<figcaption>Чертёж к условию. Длины определяй по данным задачи.</figcaption></figure>'+
      '<div class="tools"><button type="button" data-aid>Нужен первый шаг</button></div>'+
      '<div class="hint" hidden aria-live="polite"></div></div>'+
      '<div><form autocomplete="off"><label>Моё обоснование<textarea rows="4" maxlength="4000" spellcheck="false" placeholder="Объясни ход решения своими словами"></textarea></label>'+
      '<p class="muted">Можно решить на бумаге. Здесь запись остаётся до закрытия или обновления страницы.</p>'+
      '<div class="answer"><label>'+task.target+', см<input type="text" maxlength="42" placeholder="Число или дробь"></label>'+
      '<button class="primary" type="submit">Проверить длину</button></div></form>'+
      '<div class="message" role="status"></div><div class="tools" hidden data-tools><button type="button" data-review>Сверить доказательство</button>'+
      '<button type="button" data-critique>Найти первую ошибку</button></div>'+
      '<div class="critique" hidden><h3>Где впервые ошибся ученик?</h3><div data-lines></div><p role="status"></p></div>'+
      '<div class="review" hidden><h3>Проверь свою запись</h3><p>Сравни с решением на бумаге или в поле. Можно доказать иначе и в другом порядке.</p>'+
      task.checks.map(item=>'<label><input type="checkbox">'+item+'</label>').join('')+
      '<p role="status"></p><button type="button" data-sample>Показать один способ</button></div>'+
      '<div class="sample" hidden></div>'+
      '<div class="begin" hidden data-next>'+(next?'<a href="'+next.hash+'">Новый чертёж →</a>':'')+
        '<a href="'+task.onward[0]+'">'+task.onward[1]+'</a></div></div></div>';
    const find=s=>pane.querySelector(s);
    const msg=find('.message'), field=find('.answer input'), aid=find('[data-aid]'), rubric=find('.review');
    let level=0, assisted=false, corrected=false, achieved='';
    const status=(message,error=false)=>{
      msg.textContent=message;
      msg.toggleAttribute('data-error',error);
    };
    const reveal=element=>{
      element.hidden=false;
      element.scrollIntoView({block:'nearest'});
    };
    function draw() {
      find('svg').outerHTML=picture(task,level);
      find('figcaption').textContent=level===1
        ? (index===1?'Отмечен общий угол.':'Одной дугой отмечена первая пара углов. Объясни их равенство.')
        : 'Две дуги отмечают вторую пару углов. Объясни их равенство.';
    }
    aid.onclick=()=>{
      if (level>=task.hints.length) return;
      assisted=true;
      level++;
      draw();
      const hint=find('.hint');
      hint.innerHTML='<strong>Шаг '+level+' из '+task.hints.length+'</strong><p>'+task.hints[level-1]+'</p>';
      reveal(hint);
      if (level<task.hints.length) aid.textContent='Следующий шаг';
      else {
        aid.hidden=true;
        const again=document.createElement('button');
        again.textContent='К первому шагу';
        again.onclick=()=>{ level=0; aid.hidden=false; again.remove(); aid.click(); aid.focus(); };
        hint.after(again);
        again.focus({preventScroll:true});
      }
    };
    field.oninput=()=>{ status(''); };
    find('textarea').oninput=()=>{
      rubric.querySelectorAll('input').forEach(box=>{box.checked=false;});
      find('.review p[role]').textContent='';
    };
    find('form').onsubmit=e=>{
      e.preventDefault();
      const value=read(field.value);
      if (!value) {
        status('Запиши длину без единиц. Подойдёт число, десятичная или обычная дробь с ненулевым знаменателем.',true);
        return;
      }
      reveal(find('[data-tools]'));
      if (value.equals(task.answer)) {
        if (!achieved) achieved=assisted?'после помощи':corrected?'после исправления':'с первой попытки без подсказки';
        status('Длина верна '+achieved+'. Обоснование проверь отдельно. Автоматически проверяется только число.');
        reveal(find('[data-next]'));
      } else {
        corrected=true;
        const match=task.errors.find(([n])=>value.n*100n===BigInt(Math.round(n*100))*value.q);
        const feedback=value.n<=0n?'Длина отрезка должна быть положительной. Проверь порядок вычитания.':match?.[1] || task.other;
        status(feedback,true);
        find('[data-next]').hidden=true;
      }
      msg.scrollIntoView({block:'nearest'});
    };
    find('[data-critique]').onclick=e=>{
      assisted=true;
      e.currentTarget.hidden=true;
      task.critique.forEach((line,i)=>{
        const btn=document.createElement('button');
        btn.textContent=(i+1)+'. '+line;
        btn.setAttribute('aria-pressed','false');
        btn.onclick=()=>{
          pane.querySelectorAll('[data-lines] button').forEach(el=>el.setAttribute('aria-pressed',String(el===btn)));
          find('.critique p').textContent=(i===task.fault?'Да, первый неверный шаг здесь. ':'')+task.why[i];
        };
        find('[data-lines]').append(btn);
      });
      reveal(find('.critique'));
      find('.critique button').focus({preventScroll:true});
    };
    find('[data-review]').onclick=e=>{
      assisted=true;
      e.currentTarget.hidden=true;
      reveal(rubric);
      find('.review input').focus({preventScroll:true});
    };
    rubric.onchange=()=>{
      const count=rubric.querySelectorAll('input:checked').length;
      find('.review p[role]').textContent=count===task.checks.length?'Ты отметил все пункты самопроверки. Обсуди с учителем, достаточно ли обоснован каждый шаг.':
        'Самопроверка · '+count+' из '+task.checks.length+'. Дополни обоснование.';
    };
    find('[data-sample]').onclick=e=>{
      assisted=true;
      e.currentTarget.hidden=true;
      const sample=find('.sample');
      sample.innerHTML='<h3>Один из способов</h3><ol>'+task.proof.map(s=>'<li>'+s+'</li>').join('')+'</ol>'+
        '<p>Какой переход в твоём решении требовал объяснения?</p>';
      reveal(sample);
      reveal(find('[data-next]'));
      sample.tabIndex=-1;
      sample.focus({preventScroll:true});
    };
    return pane;
  }
  // Print only these three authored givens and their clean diagrams. The
  // sheet has no script, remote resources or content from the working DOM.
  const menu=root.getRootNode();
  const teacher=menu.querySelector('.for-teacher');
  function prepareSheet() {
    const paper=menu.querySelector('.paper');
    if (!paper || paper.querySelector('a') || !teacher.open) return;
    const rows=problems.map((t,i)=>'<section><div><h2>'+(i+1)+'. '+t.title+'</h2><p>'+t.given+
      '</p><p><strong>'+t.ask+'</strong></p></div>'+picture(t,0)+'<div class="lines"></div></section>').join('');
    const sheet='<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'+
      '<title>Три чертежа · Планиметрия · MathExam</title><style>'+
      '@page{size:A4;margin:12mm}*{box-sizing:border-box}body{max-width:185mm;margin:0 auto;padding:10px;color:#162d35;font:11pt/1.35 Arial,sans-serif}'+
      'header,footer{display:flex;gap:10px;flex-wrap:wrap;justify-content:space-between}h1{margin:4mm 0;font-size:17pt}h2{margin:0;font-size:13pt}p{margin:1.5mm 0}'+
      'section{display:grid;grid-template-columns:1fr 61mm;gap:1mm 4mm;border-top:1pt solid;padding:4mm 0;break-inside:avoid}svg{width:100%;height:44mm;align-self:center}'+
      '.lines{grid-column:1/-1;height:21mm;border-block:1px solid #a8b6b5;display:grid}.lines:before,.lines:after{content:"";height:7mm;border-bottom:1px solid #a8b6b5}'+
      '.lines{grid-template-rows:7mm 7mm}footer{font-size:10pt}@media screen and (max-width:580px){section{display:block}svg{margin:6px 0}}@media print{body{padding:0}}'+
      '</style><body><header><strong>MathExam · Планиметрия</strong><span>Имя ____________________ &nbsp; Дата __________</span></header>'+
      '<h1>Три чертежа. Обоснуй решение</h1>'+rows+'<footer><span>Проверь, что каждый вывод следует из условия или доказан.</span><span>mathexam.space</span></footer></body></html>';
    const link=document.createElement('a');
    link.textContent='Скачать лист с тремя задачами · HTML';
    link.download='mathexam-planimetry.html';
    link.href=URL.createObjectURL(new Blob([sheet],{type:'text/html;charset=utf-8'}));
    paper.replaceChildren(link);
  }
  if (teacher) {
    teacher.addEventListener('toggle',prepareSheet);
    prepareSheet();
  }
  const drafts=new Map();
  function show() {
    const index=problems.findIndex(t=>t.hash===location.hash);
    if (index<0) return;
    if (!drafts.has(index)) drafts.set(index,exercise(problems[index],index));
    const pane=drafts.get(index);
    root.replaceChildren(pane);
    pane.querySelector('h2').focus({preventScroll:true});
    pane.scrollIntoView({block:'start'});
  }
  root.addEventListener('select-task',show);
  show();
})();
