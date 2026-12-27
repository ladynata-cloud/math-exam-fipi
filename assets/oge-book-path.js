// Lesson data derived from #bank in books/oge-practice and the five full-length maths modules.
(() => {
  'use strict';
  const landing = performance.getEntriesByType?.('navigation')?.[0]?.name;
  const params = new URLSearchParams(location.search);
  const before = landing ? new URL(landing).searchParams : params;
  if (self !== top || window.MathExamBookEdition || window.OgeCourseSharedMode ||
      window.MathExamLearning?.managed || !/^https?:$/.test(location.protocol) ||
      [params,before].some(p=>['exam','board','teacher','learning','embed','embedded','room','groupLesson','print','offline','preview','g7-board','skillReturn','skillReturnMode'].some(k=>p.has(k)) ||
       p.getAll('mode').some(x=>['exam','teacher'].includes(x)))) return;
  const lessons = {
  "/oge/": [
    "d04",
    5,
    5
  ],
  "/oge/geometry/task-15-external-angle.html": [
    "02",
    49,
    49
  ],
  "/trainers/oge-1-5-trainers/percent-table-trainer.html": [
    "03",
    12,
    12
  ],
  "/trainers/oge-1-5-trainers/practice-1-5-apartments.html": [
    "04",
    25,
    25
  ],
  "/trainers/oge-1-5-trainers/practice-1-5-entry-diagnostic-2026.html": [
    "05",
    13,
    13
  ],
  "/trainers/oge-1-5-trainers/practice-1-5-land-plots.html": [
    "06",
    23,
    23
  ],
  "/trainers/oge-1-5-trainers/practice-1-5-map.html": [
    "07",
    14,
    14
  ],
  "/trainers/oge-1-5-trainers/practice-1-5-paper-sheets.html": [
    "08",
    28,
    28
  ],
  "/trainers/oge-1-5-trainers/practice-1-5-roads-grid.html": [
    "09",
    17,
    17
  ],
  "/trainers/oge-1-5-trainers/practice-1-5-roads-schema.html": [
    "10",
    19,
    19
  ],
  "/trainers/oge-1-5-trainers/practice-1-5-stoves.html": [
    "11",
    22,
    22
  ],
  "/trainers/oge-1-5-trainers/practice-1-5-tariffs.html": [
    "12",
    26,
    26
  ],
  "/trainers/oge-1-5-trainers/practice-1-5-tires.html": [
    "13",
    20,
    20
  ],
  "/trainers/oge-basics/": [
    "14",
    9,
    9
  ],
  "/trainers/oge-basics/decimal-add-subtract.html": [
    "15",
    9,
    9
  ],
  "/trainers/oge-basics/fraction-common-denominator.html": [
    "16",
    11,
    11
  ],
  "/trainers/oge-basics/fraction-meaning.html": [
    "17",
    11,
    11
  ],
  "/trainers/oge-basics/multiplication-division.html": [
    "18",
    10,
    10
  ],
  "/trainers/oge-basics/multiplication-division/": [
    "19",
    10,
    10
  ],
  "/trainers/oge-basics/multiplication-division/column-multiplication-one-digit.html": [
    "20",
    10,
    10
  ],
  "/trainers/oge-basics/multiplication-division/column-multiplication-two-digit.html": [
    "21",
    10,
    10
  ],
  "/trainers/oge-basics/multiplication-division/decimal-division-natural.html": [
    "22",
    10,
    10
  ],
  "/trainers/oge-basics/multiplication-division/decimal-divisor-shift.html": [
    "23",
    10,
    10
  ],
  "/trainers/oge-basics/multiplication-division/division-append-zeros.html": [
    "24",
    10,
    10
  ],
  "/trainers/oge-basics/multiplication-division/division-with-remainder.html": [
    "25",
    10,
    10
  ],
  "/trainers/oge-basics/multiplication-division/long-division-from-simple-to-decimals.html": [
    "26",
    10,
    10
  ],
  "/trainers/oge-basics/multiplication-division/long-division-mixed-checkpoint.html": [
    "27",
    10,
    10
  ],
  "/trainers/oge-basics/multiplication-division/long-division-one-digit.html": [
    "28",
    10,
    10
  ],
  "/trainers/oge-basics/multiplication-division/long-division-quotient-digit.html": [
    "29",
    10,
    10
  ],
  "/trainers/oge-basics/multiplication-division/long-division-two-digit.html": [
    "30",
    10,
    10
  ],
  "/trainers/oge-basics/multiplication-division/long-division-with-remainder.html": [
    "31",
    10,
    10
  ],
  "/trainers/oge-basics/multiplication-division/long-division-zero-in-quotient.html": [
    "32",
    10,
    10
  ],
  "/trainers/oge-basics/multiplication-division/multiplication-ladder.html": [
    "33",
    10,
    10
  ],
  "/trainers/oge-basics/multiplication-division/multiplication-meaning.html": [
    "34",
    10,
    10
  ],
  "/trainers/oge-basics/multiplication-division/multiplication-mixed.html": [
    "35",
    10,
    10
  ],
  "/trainers/oge-basics/multiplication-division/multiplication-pythagoras-table.html": [
    "36",
    10,
    10
  ],
  "/trainers/oge-basics/multiplication-division/multiplication-tricks.html": [
    "37",
    10,
    10
  ],
  "/trainers/oge-basics/multiplication-division/tabular-division.html": [
    "38",
    10,
    10
  ],
  "/trainers/oge-basics/negative-add-subtract.html": [
    "39",
    11,
    11
  ],
  "/trainers/oge-basics/negative-number-line.html": [
    "40",
    11,
    11
  ],
  "/trainers/oge-basics/order-of-operations.html": [
    "41",
    9,
    9
  ],
  "/trainers/oge-basics/percentages/": [
    "42",
    12,
    12
  ],
  "/trainers/oge-basics/percentages/percent-change.html": [
    "43",
    12,
    12
  ],
  "/trainers/oge-basics/percentages/percent-choose-question.html": [
    "44",
    12,
    12
  ],
  "/trainers/oge-basics/percentages/percent-final-checkpoint.html": [
    "45",
    12,
    12
  ],
  "/trainers/oge-basics/percentages/percent-meaning.html": [
    "46",
    12,
    12
  ],
  "/trainers/oge-basics/percentages/percent-of-number-and-whole.html": [
    "47",
    12,
    12
  ],
  "/trainers/oge-basics/percentages/proportion.html": [
    "48",
    12,
    12
  ],
  "/trainers/oge-basics/rounding.html": [
    "49",
    11,
    11
  ],
  "/trainers/oge-basics/units-area.html": [
    "50",
    11,
    11
  ],
  "/trainers/oge-basics/units-length-time.html": [
    "51",
    11,
    11
  ],
  "/trainers/oge-course/": [
    "52",
    5,
    5
  ],
  "/trainers/oge-task10-probability.html": [
    "53",
    36,
    36
  ],
  "/trainers/oge-task12-formulas-trainer.html": [
    "55",
    39,
    39
  ],
  "/trainers/oge13-inequalities-series.html": [
    "56",
    44,
    44
  ],
  "/trainers/oge-task14-progressions.html": [
    "57",
    48,
    48
  ],
  "/trainers/oge-task17-quadrilaterals.html": [
    "59",
    52,
    52
  ],
  "/trainers/oge-task18-grid.html": [
    "60",
    54,
    54
  ],
  "/trainers/oge-task20-equations.html": [
    "61",
    57,
    57
  ],
  "/trainers/oge-task21-word-problems.html": [
    "62",
    59,
    59
  ],
  "/trainers/oge-task22-functions-graphs.html": [
    "63",
    60,
    60
  ],
  "/trainers/oge-task23-geometry-calculations.html": [
    "64",
    62,
    62
  ],
  "/trainers/oge-task6-fractions.html": [
    "67",
    30,
    30
  ],
  "/trainers/oge-task8-powers-roots.html": [
    "69",
    33,
    33
  ],
  "/trainers/task19-trainer.html": [
    "71",
    55,
    55
  ],
  "/geometry-course/atlas/chords-tangent.html": [
    "d01",
    65,
    66
  ],
  "/geometry-course/atlas/inscribed.html": [
    "d02",
    51,
    51
  ],
  "/geometry-course/trainers/ch2-p1-t3-proof-sas.html": [
    "d03",
    63,
    64
  ],
  "/trainers/oge-basics/multiplication-division/quotient-estimate.html": [
    "d05",
    11,
    11
  ],
  "/trainers/oge-task11-graphs-trainer.html": [
    "d06",
    38,
    38
  ],
  "/trainers/oge-task9-equations.html": [
    "d07",
    34,
    34
  ],
  "/trainers/rounding-stepwise.html": [
    "d08",
    13,
    13
  ],
  "/trainers/rounding-stepwise.html?place=1": [
    "d09",
    11,
    11
  ],
  "/trainers/rounding-stepwise.html?place=2": [
    "d10",
    11,
    11
  ],
  "/trainers/oge-task7-number-line.html": [
    "roots",
    31,
    31
  ],
  "/trainers/oge-task15-triangles.html": [
    "02",
    49,
    49
  ],
  "/trainers/oge-task16-circle.html": [
    "d02",
    51,
    51
  ],
  "/trainers/oge-task24-proofs.html": [
    "d03",
    63,
    64
  ],
  "/trainers/oge-task25-geometry.html": [
    "d01",
    65,
    66
  ]
};
  const path=location.pathname.replace(/\/index\.html$/,'/');
  const place=params.get('place')||before.get('place');
  const lookup=path.endsWith('/rounding-stepwise.html')&&['1','2'].includes(place)?path+'?place='+place:path;
  if(!Object.hasOwn(lessons,lookup)||document.querySelector('[data-oge-school]'))return;
  const [code,p75,p79]=lessons[lookup];
  const id=x=>document.getElementById(x);
  const create=(tag,text)=>{const el=document.createElement(tag);if(text)el.textContent=text;return el};
  const home=path==='/oge/'||path==='/trainers/oge-course/';
  const select=home&&document.querySelector('.oge-reader select[name="edition"],#oge-reader-edition');
  const storage='mathexam.oge.book.practice.v1.';
  function read(k){try{return JSON.parse(localStorage.getItem(storage+k))}catch{return null}}
  let edition=(params.get('edition')||before.get('edition'))==='79'?'79':'75';
  const last=read('school.2.last');
  const key=home&&path==='/oge/'&&last?.k==='01'?'01':code;
  const from=()=>'/books/oge-practice/?edition='+edition;
  function url(check){
    const p=key==='01'?(edition==='79'?4:2):edition==='79'?p79:p75;
    const back=last?.k===key&&/^(?:\d\d|d\d\d|roots)$/.test(last.back)?'&backTo='+last.back+(last.backScreen==='check'?'&backScreen=check':''):'';
    return from()+'&t='+(key==='roots'?'40':key)+'&p='+p+(check?'&school=check':'')+back;
  }
  const host=create('div');host.dataset.ogeSchool=key;
  const shadow=host.attachShadow({mode:'open'});
  const style=create('style',`
    :host{display:block;flex:1 1 100%;width:100%;min-width:0;max-width:100%;box-sizing:border-box;color-scheme:light}
    *{box-sizing:border-box}
    nav{font:600 15px/1.22 system-ui,sans-serif;display:flex;gap:5px;align-items:stretch;max-width:920px;margin:4px auto}
    a{display:flex;justify-content:center;align-items:center;min-height:44px;flex:1 1 auto;text-align:center;color:#155144;border:1px solid #c0dacf;border-radius:9px;padding:5px 9px;text-decoration:none;background:#f4fbf8;min-width:0}
    a.go{background:#175f51;color:white;border-color:#175f51}
    a:hover{text-decoration:underline}a:focus-visible{outline:3px solid #b3610d;outline-offset:1px}
    nav.top a{font-size:16px}
    @media(max-width:470px){nav{font-size:14px}a{padding:5px 6px}nav.top a{font-size:15px}}
    @media print{:host{display:none}}
  `);
  const nav=create('nav');nav.setAttribute('aria-label','Урок по книге');
  const plan=create('a',home?'Мой курс по книге':'Мой курс');
  const warm=create('a',home?'Разминка':'Разминка');
  const check=create('a','Проверка');check.className='go';
  function update(){
    if(select)edition=select.value==='79'?'79':'75';
    const s=read('school.2.check.'+key);
    const n=Array.isArray(s?.grades)&&s.grades.length===2?s.grades.filter(x=>x==='solo').length:null;
    plan.href=from()+'&school=plan';warm.href=url(false);check.href=url(true);
    check.textContent=n===null?(home?'Проверить себя':'Проверка'):'Без помощи · '+n+'/2';
    if(home){
      const last=read('school.2.last');
      const entry=Object.values(lessons).find(r=>r[0]===last?.k);
      if(entry&&entry[0]!==key&&last.edition===edition){
        warm.href=from()+'&t='+(entry[0]==='roots'?'40':entry[0])+'&p='+entry[edition==='79'?2:1]+(last.screen==='check'?'&school=check':'');
        warm.textContent='Продолжить';
      }
    }
  }
  update();window.addEventListener('pageshow',update);window.addEventListener('storage',update);
  if(select)select.addEventListener('change',update);
  nav.append(plan,warm,check);shadow.append(style,nav);
  const bar=document.querySelector('nav.oge-wayfinding');
  if(home){
    nav.className='top';
    const target=document.querySelector('.reader-start,#book-readers');
    if(target)target.before(host);
  }else if(bar){
    // A single course strip shares the existing row. Keep ordinary site links accessible.
    const prior=Array.from(bar.children).filter(e=>e.tagName==='A');
    const more=create('details'),summary=create('summary','Сайт');
    more.append(summary,...prior);bar.append(host,more);
    const css=create('style',`
      nav.oge-wayfinding:has([data-oge-school]){display:grid!important;grid-template-columns:minmax(0,1fr) auto;column-gap:6px!important;padding-block:0!important}
      nav.oge-wayfinding details{margin:0!important;padding:0!important;min-width:0;border:0;background:none}
      nav.oge-wayfinding details[open]{grid-column:1/-1}
      nav.oge-wayfinding summary{display:flex;align-items:center;min-height:44px;font:600 14px/1.2 system-ui;cursor:pointer;color:#1e5441;padding:0 3px}
      nav.oge-wayfinding summary::after{content:' +'}nav.oge-wayfinding details[open] summary::after{content:' −'}
      @media(max-width:480px){nav.oge-wayfinding:has([data-oge-school]){padding-inline:5px!important}#maxexam-public-assistant[data-oge-inline]+nav.oge-wayfinding:has([data-oge-school]){padding-left:51px!important}}
    `);document.head.append(css);
  }else{
    const geometry=id('oge-book-step');
    if(geometry){
      host.style.gridColumn="1 / -1";geometry.before(host);
      const selector=document.querySelector('.bk-course select');
      if(selector)selector.addEventListener('change',()=>{edition=selector.value==='79'?'79':'75';update()});
    }
  }
  if(key==='05')diagnosis();
  if(key==='64')dimension();

  function dimension(){
    // A caption underneath the whole diagonal avoids confusing AC with OC.
    function fix(){
      for(const svg of document.querySelectorAll('svg.fig:not([data-ac-caption])')){
        const labels=[...svg.querySelectorAll('text')];
        const values=labels.map(t=>t.textContent);
        if(!['A','B','C','D','O','H','?'].every(t=>values.includes(t)))continue;
        const nums=labels.filter(t=>/^\d+$/.test(t.textContent));
        if(nums.length!==2)continue;
        const [small,large]=nums.sort((a,b)=>Number(a.textContent)-Number(b.textContent));
        if(Number(large.textContent)!==4*Number(small.textContent))continue;
        const rect=svg.viewBox.baseVal;
        if(!rect.width||!rect.height)continue;
        svg.dataset.acCaption='1';
        large.textContent='AC = '+large.textContent;
        large.setAttribute('x',String(rect.width/2));large.setAttribute('y',String(rect.height-13));
        large.setAttribute('font-size','16');
      }
    }
    fix();new MutationObserver(fix).observe(id('content')||document.body,{childList:true,subtree:true});
  }
  function diagnosis(){
    const box=id('review-box'),results=id('result'),topics=id('topic-results'),area=id('diagnostic');
    if(!box||!results||!area||!topics||id('back-results'))return;
    const ids=['09','10','13','11','06','04','12','08','43','47'];
    const hints=[
      'Найди число клеток на двух участках пути, затем примени масштаб.',
      'Прямой путь — гипотенуза. Возведи длины катетов в квадрат и сложи.',
      'Ширина шины соответствует 100%. Сколько миллиметров составляет 1% ширины? Умножь на число процентов профиля.',
      'Найди объём парной. В какой из интервалов он попадает?',
      'Сколько плиток поместится в одном ряду? Сколько будет рядов?',
      'Сначала раздели площадь пола на площадь покрытия из одной упаковки. Хватит ли целой части?',
      'Вычти включённые минуты. Сверх пакета оплачивается только остаток. Прибавь его стоимость к тарифу.',
      'При каждом разрезе число листов удваивается. Сколько раз поменялся формат?',
      'Найди, сколько процентов цены осталось после скидки или стало после повышения.',
      'Прежняя цена — 100%. Определи процент, которому соответствует новая цена, затем найди 1%.'
    ];
    function back(){
      area.hidden=true;results.hidden=false;
      id('review-btn').focus({preventScroll:true});results.scrollIntoView({block:'start'});
    }
    const tab=document.querySelector('.mode-switch [data-mode="diagnostic"]');
    tab?.addEventListener('click',e=>{
      if(document.body.dataset.mode==='review'&&!area.hidden){e.stopImmediatePropagation();back();}
    },true);
    function prepare(){
      const pic=id('question-visual')?.querySelector('svg[aria-label*="плитк"]');
      if(pic&&!pic.dataset.tiled){
        pic.dataset.tiled='1';
        const texts=[...pic.querySelectorAll('text')];
        const width=texts.find(t=>t.getAttribute('x')==='520');
        if(width){width.setAttribute('x','34');width.setAttribute('text-anchor','middle');width.setAttribute('font-size','22');}
        const desc=texts.find(t=>t.textContent==='плитка');
        if(desc){
          desc.setAttribute('font-size','20');
          const size=texts.find(t=>t.textContent.includes('×'));
          if(size){size.setAttribute('y','177');size.setAttribute('font-size','18');}
        }
      }
      if(document.body.dataset.mode!=='review'||!box.classList.contains('show')||box.querySelector('[data-book-return]'))return;
      const i=Number(id('current-num').textContent)-1;
      const row=topics.querySelectorAll('.topic-result')[Math.min(i,8)];
      const lesson=row?.querySelector('a[href]');
      if(!lesson||!ids[i])return;
      const footer=create('div');footer.dataset.bookReturn=ids[i];footer.style.cssText='display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:10px';
      if(box.classList.contains('incorrect')){
        const detail=create('details'),label=create('summary','Разобрать решение');
        detail.append(label);
        const solution=box.querySelector('.answer-pill');
        if(solution){
          const text=solution.previousElementSibling;
          if(text&&text.tagName==='DIV')detail.append(text);
          detail.append(solution);
        }
        const hint=create('p',hints[i]);
        const practice=lesson.cloneNode(true);
        practice.textContent='Открыть тренажёр · '+row.querySelector('h4').textContent+' ↗';
        practice.className='btn btn-primary';
        const quick=create('a','Новая задача по теме ↗');
        quick.href=from()+'&t='+ids[i]+'&school=check';quick.target='_blank';quick.rel='noopener';
        box.append(hint,detail);footer.append(practice,quick);
      }
      const button=create('button','К результату и новому варианту');
      button.type='button';button.className='btn btn-secondary';button.onclick=back;
      footer.append(button);box.append(footer);
    }
    new MutationObserver(prepare).observe(area,{subtree:true,childList:true});prepare();
    new MutationObserver(()=>{
      for(const row of topics.children)row.style.order=row.classList.contains('good')?'1':'0';
    }).observe(topics,{childList:true});
  }
})();
