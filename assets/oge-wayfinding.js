/* The board/cabinet owns navigation inside its embedded trainer. */
(function () {
  'use strict';
  const nav = document.querySelector('nav.oge-wayfinding');
  if (!nav) return;
  if (window.self !== window.top || new URLSearchParams(location.search).get('board') === '1') {
    nav.hidden = true;
    return;
  }

  // Keep the six assessed items and their progress intact. The optional primer
  // is outside #map, which the module replaces when marks change.
  const path = (location.pathname || '').replace(/index\.html$/, '');
  const percentStart = {
    '/trainers/oge-basics/': ['#percentages .percent-card .actions', 'oge-basics'],
    '/trainers/oge-basics/percentages/': ['header.card', 'oge-percent'],
    '/trainers/oge-basics/percentages/percent-meaning.html': ['#view-home', 'oge-meaning']
  }[path];
  if (percentStart && /^https?:$/.test(location.protocol) && !window.MathExamBookEdition) {
    const params = new URLSearchParams(location.search);
    const parent = document.querySelector(percentStart[0]);
    if (parent && !['board','learning','embed','embedded','groupLesson','room','exam','teacher'].some(k => params.has(k))
        && !params.getAll('mode').includes('exam') && !parent.querySelector('[data-percent-intro]')) {
      const intro = document.createElement('a');
      intro.dataset.percentIntro = percentStart[1];
      intro.href = '/trainers/prosto-procenty-6.html?from=' + percentStart[1];
      intro.className = 'btn ' + (percentStart[1] === 'oge-basics' ? 'secondary' : 'ghost');
      intro.textContent = 'Просто проценты с нуля';
      if (percentStart[1] === 'oge-basics') parent.prepend(intro);
      else {
        const lead = document.createElement('p');
        lead.append('Трудно представить 1%? ', intro);
        if (percentStart[1] === 'oge-percent') parent.append(lead);
        else parent.prepend(lead);
      }
    }
  }

  // This route is opened only by the graph example on the teacher's page.
  if (location.pathname !== '/trainers/oge-task11-graphs-trainer.html' ||
      location.search !== '?from=lessons' || location.protocol === 'file:') return;
  const check = document.getElementById('m4-check');
  const explanation = document.getElementById('m4-show');
  const success = document.getElementById('m4-good');
  const next = document.getElementById('m4-next');
  if (!check || !explanation || !success || !next) return;
  function showAfterAttempt() {
    // The exercise reveals its explanation on an accepted wrong attempt and
    // its success panel on a correct one. Empty or repeated choices do neither.
    if (explanation.hidden && !success.classList.contains('show')) return;
    const link = document.createElement('a');
    link.className = 'btn btn-ghost';
    link.href = '/lessons/#contact-graphs';
    link.rel = 'noreferrer';
    link.textContent = 'Обсудить графики ОГЭ с Натальей Михайловной';
    next.after(link);
    // The local-copy button serializes the live document in its click handler.
    document.getElementById('dl-html').addEventListener('click', () => {
      link.remove();
      window.setTimeout(() => next.after(link), 0);
    }, {capture: true});
    check.removeEventListener('click', showAfterAttempt);
  }
  check.addEventListener('click', showAfterAttempt);
})();

// Optional practice is entered only by a dedicated link on the public map.
// Keep the normal trainer usable when modules or styles cannot be loaded.
(function () {
  'use strict';
  const hit = /^[?]lesson=([1-9]|1[0-9]|2[0-5])$/.exec(location.search);
  if (!hit || !/^https?:$/.test(location.protocol) || location.hash ||
      window.self !== window.top || window.MathExamBookEdition) return;
  import('/oge/lesson-practice.js').then(m => m.start(Number(hit[1]))).catch(() => {});
})();

// Keep the native division model and gradebook in charge of the exercise.
(() => {
  if (window.self !== window.top || !/^https?:$/.test(location.protocol) || window.MathExamBookEdition ||
      (location.pathname!=='/trainers/oge-task6-fractions.html' && !/^\/trainers\/oge-basics\/(?:multiplication-division|percentages)\/(?!index\.)/.test(location.pathname)) ||
      !location.pathname.endsWith('.html') || window.OgeCourseSharedMode || window.MathExamLearning?.managed ||
      /[?&](board|learning|teacher|exam|room|embed|embedded|groupLesson|print|offline|preview|g7-board|mode=(exam|teacher))\b/.test(location.search)) return;
  const s = document.createElement('script');
  s.src = location.pathname==='/trainers/oge-task6-fractions.html' ? '/assets/oge-task6-support.js' :
    location.pathname.includes('/percentages/') ? '/assets/oge-percent-support.js' : '/assets/oge-division-support.js';
  document.head.append(s);
})();

// Lesson data derived from #bank in books/oge-practice and the five full-length maths modules.
(() => {
  'use strict';
  if (!/^https?:$/.test(location.protocol) || window.self !== window.top) return;
  const landing = window.performance?.getEntriesByType?.('navigation')?.[0]?.name;
  const params = new URLSearchParams(location.search);
  const before = landing ? new URL(landing).searchParams : params;
  if (window.MathExamBookEdition || window.OgeCourseSharedMode ||
      window.MathExamLearning?.managed ||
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
  const linkFrom=read('school.2.extra');
  const originFor={'17':['01'],'41':['14','19'],'47':['42']};
  const connected=v=>v&&v.edition===edition&&originFor[code]?.includes(v.k);
  let extra=null;
  // Only the four deliberate cross-topic detours offer the original check.
  if(connected(linkFrom)&&Date.now()>=linkFrom.time&&Date.now()-linkFrom.time<90000){
    extra=linkFrom;
    try{history.replaceState({...history.state,ogeBookFrom:extra},'');}catch{}
  }else if(connected(history.state?.ogeBookFrom))extra=history.state.ogeBookFrom;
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
    @media(max-width:400px){nav{gap:3px}nav a{font-size:13px;padding:4px 3px;overflow-wrap:anywhere}}
    @media(max-width:470px){nav{font-size:14px}a{padding:5px 6px}nav.top a{font-size:15px}}
    @media print{:host{display:none}}
  `);
  const nav=create('nav');nav.setAttribute('aria-label','Урок по книге');
  const plan=create('a',home?'Мой курс по книге':'Мой курс');
  const warm=create('a','Разминка');
  const check=create('a','Проверка');check.className='go';
  function update(){
    if(select)edition=select.value==='79'?'79':'75';
    const s=read('school.2.check.'+key);
    const n=Array.isArray(s?.grades)&&s.grades.length===2?s.grades.filter(x=>x==='solo').length:null;
    plan.href=from()+'&school=plan';warm.href=url(false);check.href=url(true);
    if(home&&path==='/oge/'){
      warm.href='/trainers/oge-course/?edition='+edition;
      warm.textContent='Карта заданий';
    }
    check.textContent=n===null?(home?'Проверить себя':'Проверка'):'Без помощи · '+n+'/2';
    if(extra){
      check.href=from()+'&school=check&t='+extra.k;
      if(/^(?:\d\d|d\d\d|roots)$/.test(extra.back))check.href+='&backTo='+extra.back+(extra.backScreen==='check'?'&backScreen=check':'');
      check.textContent='К проверке по книге';
    }
    if(home){
      const last=read('school.2.last');
      const entry=Object.values(lessons).find(r=>r[0]===last?.k);
      if(path!=='/oge/'&&entry&&entry[0]!==key&&last.edition===edition){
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
    const target=document.querySelector('.oge-reader,#book-readers');
    if(target)target.after(host);
  }else if(bar){
    // The native exercise and its first input come before supplementary links.
    const graphSettings = path==='/trainers/oge-task11-graphs-trainer.html' && id('task11-settings');
    const quotientExercise = path.endsWith('/quotient-estimate.html') && document.querySelector('main.estimate-page');
    const roundingExercise = path==='/trainers/rounding-stepwise.html' && document.querySelector('main.page');
    const fractionExercise = path.endsWith('/fraction-common-denominator.html') && document.querySelector('main.wrap');
    if(graphSettings)graphSettings.before(host);
    else if(quotientExercise)quotientExercise.after(host);
    else if(roundingExercise)roundingExercise.after(host);
    else if(fractionExercise)fractionExercise.after(host);
    else bar.after(host);
  }else{
    const geometry=id('oge-book-step');
    if(geometry){
      host.style.gridColumn="1 / -1";geometry.before(host);
      const selector=document.querySelector('.bk-course select');
      if(selector)selector.addEventListener('change',()=>{edition=selector.value==='79'?'79':'75';update()});
    }
  }
  if(key==='05'||key==='64'){
    const src=create('script');src.src='/assets/oge-book-path.js';document.head.append(src);
  }
})();

// Two existing public exercises share a workspace. The printed editions,
// embedded boards, other school lessons and self-tests keep their own UI.
(function () {
  'use strict';
  if (!/^https?:$/.test(location.protocol) || window.self !== window.top ||
      window.MathExamBookEdition || window.MathExamLearning?.managed || window.OgeCourseSharedMode) return;
  const path = location.pathname.replace(/index\.html$/, '');
  const school = path === '/school/';
  if (!school && path !== '/trainers/oge-task15-triangles.html') return;
  const params = new URLSearchParams(location.search);
  if (['board','learning','embed','embedded','room','groupLesson','exam','print','offline','preview','selftest','g7-board']
    .some(key => params.has(key)) || params.get('mode') === 'exam') return;

  const shared = ['projector','class'].includes(params.get('mode')) ||
    params.get('wl') === '1' || params.get('projector') === '1';
  if (!school && shared && window.__oge15 && typeof CP !== 'undefined') {
    // The frozen page exposes its course record adapter before deferred
    // navigation runs. Detach it before the first classroom interaction.
    const skip = () => {};
    Object.assign(CP, {RO:true, readAll:()=>({}), saveRec:skip, solvedOne:skip,
      finishQuiz:skip, mlog:skip, openTypes:()=>[]});
    st = loadSt();
    updStats();
  }
  function load() {
    if (school && location.hash !== '#lesson/v5f-division-column') return;
    window.removeEventListener('hashchange', load);
    if (document.querySelector('script[data-mx-workspace]')) return;
    const style = document.createElement('link');
    style.rel = 'stylesheet';
    style.href = '/assets/lesson-workspace.css?v=20270102';
    const script = document.createElement('script');
    script.dataset.mxWorkspace = school ? 'division' : 'triangle';
    script.dataset.shared = String(shared);
    script.src = '/assets/lesson-workspace.js?v=20270102';
    document.head.append(style, script);
  }
  if (school) window.addEventListener('hashchange', load);
  load();
})();
