/* Online presentation only. The original inputs, diagrams, event listeners,
   seeded generators, marking and the course records belong to each lesson. */
(() => {
  'use strict';
  const {mxWorkspace:kind, shared} = document.currentScript.dataset;
  const division = kind === 'division';
  const fractions = kind === 'fractions';
  const lesson = 'v5f-division-column';
  const school = window.Vilenkin5Quality;
  const bank = window.__oge15;
  const main = fractions ? document.querySelector('main.wrap') : document.getElementById('main');
  if (!main || (division ? !school : fractions ? typeof TASKS==='undefined' : !bank || bank.boardMode)) return;
  const query = new URLSearchParams(location.search);
  const projector = query.get('mode') === 'projector' || query.get('projector') === '1';
  const body = document.body;
  const ru = {
    teacher:'Учителю', student:'К задаче', lesson:'Урок без личных записей',
    projector:'На проектор', board:'Открыть на доске', handout:'Лист А4', key:'Ответы учителю',
    fractions:'ОГЭ № 6 · Вычисления', calculate:'Вычисли.', printNow:'Печать А4', close:'Закрыть предпросмотр',
    transfer:'На бумаге раздели 612 на 6. Объясни, почему в частном три цифры.',
    printTitle:'Вариант {n}', printAnswer:'Ответ', noPrint:'Для этого примера пока нет четырёх разных вариантов.',
    share:'Ссылка ученику', link:'Адрес урока', copied:'Ссылка скопирована', downloads:'Скачать и изменить',
    triangle:'ОГЭ № 15 · Треугольники', division:'5 класс · Деление уголком',
    home:'На главную', topic:'Тема тренировки', topics:'Выбор темы', related:'Книга и разборы',
    experiment:'Другой пример', lab:'К опыту', back:'К заданию ↑', additional:'Ещё пять примеров →',
    check:'Проверь себя', learn:'Разберись', practice:'Тренировка', question:'Запиши частное',
    step:'Шаг {n} из {count}', input:'Введи одну цифру.', full:'Введи частное целиком.',
    partial:'Неполное делимое {part}.', written:'Делим {total} на {divisor}.', known:'В частном записано {digits}.',
    enough:'Сколько раз {divisor} помещается в {part}?', tens:'Посмотри на разряд десятков. Сравни {part} и {divisor}.',
    units:'Последнюю цифру снесли. Раздели {part} на {divisor}.',
    estimate:'Проверь выбранную цифру. При умножении на {divisor} должно получиться не больше {part}, а остаток должен быть меньше делителя.',
    compare:'Если неполное делимое меньше делителя, сколько полных групп можно взять?',
    reverse:'Умножь своё частное на {divisor}. Должно получиться {total}.',
    place:'Проверь, есть ли в записи и сотни, и десятки, и единицы.',
    lost:'При умножении {value} на {divisor} получается {product}. Сравни с {total}. Какой разряд ты пропустил?',
    accepted:'Верно! {message}', retry:'Пока неверно. Проверь вычисления и попробуй ещё раз.', answer:'{answer} × {divisor} = {total}',
    independent:'Реши самостоятельно. Чтобы разобрать пример, перейди в тренировку.',
    again:'Проверь своё частное умножением на {divisor}.', supported:'Ты вернулся после помощи. Для самостоятельной проверки будет новый пример.',
    mark:'Отметить катеты · помощь', markPrompt:'Выбери две стороны, которые образуют прямой угол. Нажми на чертеже или на кнопках.',
    markFirst:'Найди второй катет. У обеих сторон должна быть общая вершина C.',
    markMistake:'AB лежит напротив прямого угла. Где сходятся стороны этого угла?',
    markDone:'Оба катета отмечены. Какую роль играет оставшаяся сторона AB?',
    markSide:'Отметить сторону {name}', inspect:'Проверь чужое решение', inspectPrompt:'Где впервые появилась ошибка? Выбери строку.',
    inspectFirst:'Цифра сотен в частном — {a}.', inspectMiddle:'{part} меньше {divisor}. Пропущу десятки, снесу единицы и запишу сразу {b}.',
    inspectLater:'Ответ не сходится. В какой строке раньше пропустили действие?',
    inspectWhy:'Ты нашёл первый неверный шаг. Почему нельзя пропускать десятки?',
    inspectReason:'Из {part} дес. не получается ни одной полной группы по {divisor}. На месте десятков нужно записать 0.',
    inspectDistractor:'Чем меньше цифр в частном, тем больше остаток.',
    inspectAgain:'Посмотри на место между сотнями и единицами. Что покажет цифра в этом разряде?',
    inspectRight:'Именно так. {wrong} × {divisor} = {product}, а нужно получить {total}.',
    inspectLast:'Значит, частное равно {wrong}.',
    inspectTry:'Этот шаг верный. Проверь, как из разрядов собрали число.',
    classroom:'Совместная работа · без записи в личный прогресс', solution:'Место для решения'
  };
  const t = (key, values={}) => ru[key].replace(/\{(\w+)\}/g, (_, k) => String(values[k]));
  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }
  function button(label, action) {
    const b = el('button','mx-action',label);
    b.type = 'button';
    b.addEventListener('click',action);
    return b;
  }
  function link(label, href) {
    const a = el('a','mx-action',label);
    a.href = href;
    return a;
  }
  const find = selector => document.querySelector(selector);
  const scene = () => school.getState().scene;
  const taskFor = s => window.WorkshopMath.generate(lesson,s.seed);
  const current = () => division ? taskFor(scene()) : bank.debug().tr?.t;
  const activeMode = () => division ? scene().mode : bank.debug().TAB;

  // A phone keyboard often shrinks only the visual viewport. Keep the
  // check action and the relevant line together, without locking scrolling
  // or changing focus, zoom or the pupil's stored work.
  function fitEntry(){
    const input=document.activeElement;
    if(body.dataset.lessonWorkspace!==kind || !main.contains(input) ||
       !input.matches('#ans,#answer,#stepAnswer'))return;
    const view=window.visualViewport;
    const height=view?.height||innerHeight;
    if(innerWidth>600 || height>480 || height<160 || (view && view.scale>1.01))return;
    const step=input.id==='stepAnswer';
    const action=main.querySelector(step?'#stepCheck':division?'#answer-form button':'#check');
    if(!action?.getClientRects().length)return;
    const prompt=main.querySelector(step?'#stepExpression':division?'.mx-active, #task-panel .question':fractions?'#card>.expr':'#taskText');
    const y=view?.offsetTop||0;
    const bottom=action.getBoundingClientRect().bottom;
    const start=prompt?.getBoundingClientRect().top;
    const top=Number.isFinite(start) && bottom-start<=height-24 ? start : input.getBoundingClientRect().top;
    const shift=bottom>y+height-12 ? Math.ceil(bottom-y-height+12) : top<y+12 ? Math.floor(top-y-12) : 0;
    if(shift)window.scrollBy({top:shift,behavior:'instant'});
  }
  let fitFrame;
  function queueFit(){
    cancelAnimationFrame(fitFrame);
    fitFrame=requestAnimationFrame(fitEntry);
  }
  window.visualViewport?.addEventListener('resize',queueFit);
  window.addEventListener('resize',queueFit);
  main.addEventListener('focusin',queueFit);
  main.addEventListener('click',event=>{
    if(event.target.matches('input'))queueFit();
  });

  // Share a mode and a topic, never drafts, referrers or cabinet parameters.
  function lessonLink(view) {
    const url = new URL(division ? '/school/index.html' : location.pathname, location.origin);
    if(fractions){
      if(view)url.searchParams.set('mode',view);
      return url.href;
    }
    const mode = activeMode();
    if (division) {
      url.searchParams.set('course','vilenkin5');
      url.hash = 'lesson/' + lesson;
    } else {
      const state = bank.debug();
      if (mode === 'train' && !state.trReview) {
        const topic = state.trSubOnly ? state.tr.t.sub.topic : state.trTopic;
        if (topic && topic !== 'all') url.searchParams.set('topic',topic);
      }
      if (query.has('seed') && /^\d{1,10}$/.test(query.get('seed'))) url.searchParams.set('seed',query.get('seed'));
    }
    url.searchParams.set('work',mode === 'review' ? 'check' : mode);
    if (view) url.searchParams.set('mode',view);
    return url.href;
  }

  // Generate a matching paper set without advancing either live sequence.
  function preview(sheet,keys){
    const modal=el('dialog','mx-print-modal');
    const name=t(keys?'key':'handout');
    modal.setAttribute('aria-label',name);
    const bar=el('div','mx-print-bar');
    const close=button(t('close'),()=>modal.close());
    const print=button(t('printNow'),()=>{
      // Printing a dialog can clip its second page. The original sheet stays
      // in normal flow for the printer and returns to the preview on close.
      body.append(sheet);
      try{window.print();} finally{modal.append(sheet);}
    });
    bar.append(el('strong','',name),print,close);
    modal.append(bar,sheet);
    modal.addEventListener('close',()=>{
      modal.remove();
      find('.mx-teacher-toggle')?.focus({preventScroll:true});
    },{once:true});
    body.append(modal);
    modal.showModal();
    close.focus();
  }
  function printFractions(keys,status){
    const sheet=el('section','mx-worksheet');
    const pool=TASKS.filter(item=>cat==='all'||item.cat===cat);
    const currentTask=TASKS[order[pos]];
    const variants=new Map();
    for(let i=0;i<pool.length && variants.size<4;i++){
      const item=pool[(173+i)%pool.length];
      if(item.html!==currentTask?.html)variants.set(item.html,item);
    }
    if(variants.size!==4){status.textContent=t('noPrint');return;}
    let n=0;
    for(const item of variants.values()){
      const card=el('article');
      const expr=el('div','expr');
      expr.innerHTML=item.html;
      const exercise=el('div','mx-paper-task');
      exercise.append(el('p','',item.mode==='numerator'?NUMER_PROMPT:t('calculate')),expr);
      card.append(el('h2','',t('fractions')+' · '+t('printTitle',{n:++n})),exercise);
      const value=item.mode==='numerator'?String(item.n):item.ansDisp;
      card.append(keys?el('strong','',t('printAnswer')+' · '+value):el('div','mx-lines',t('solution')));
      sheet.append(card);
    }
    preview(sheet,keys);
  }
  function printSet(keys, status) {
    if(fractions)return printFractions(keys,status);
    const task = current();
    if (!task) return;
    const variants = new Map();
    let matching;
    for (let i=1; variants.size<4 && i<=120; ++i) {
      const seed = 173+i*71;
      const next = division ? taskFor({seed}) : bank.buildSeeded(task.variantId,seed);
      const title = division ? next.prompt : next.text;
      if (title !== (division ? task.prompt : task.text)) variants.set(title,next);
      else matching = next;
    }
    // Some banks have exactly four conditions. The fourth card can then
    // match the screen, but is independently generated without the attempt.
    if (variants.size === 3 && matching) variants.set(division ? matching.prompt : matching.text,matching);
    if (variants.size !== 4) { status.textContent = t('noPrint'); return; }
    const sheet = el('section','mx-worksheet');
    let n = 0;
    for (const item of variants.values()) {
      const card = el('article');
      card.append(el('h2','',t(kind)+' · '+t('printTitle',{n:++n})));
      const exercise = el('div','mx-paper-task');
      if (division) exercise.textContent = item.prompt;
      else {
        // Only authored bank markup. No user text or draft is printed.
        const drawing = el('div');
        drawing.innerHTML = item.fig.svg;
        const condition = el('div');
        condition.innerHTML = item.text;
        exercise.append(drawing,condition);
      }
      card.append(exercise);
      if (keys) {
        const value = division ? item.answer : window.fmtNum(item.ans);
        card.append(el('strong','',t('printAnswer')+' · '+value));
      } else card.append(el('div','mx-lines',t('solution')));
      if(division && keys && n===4)card.append(el('p','',t('transfer')));
      sheet.append(card);
    }
    preview(sheet,keys);
  }

  let toolsOpen = false;
  function controls(head, board, canPrint) {
    const controls = el('div','mx-tools');
    const menu = el('div','mx-teacher');
    const status = el('span','mx-copy-status');
    status.setAttribute('role','status');
    const toggle = button('',() => { toolsOpen = !toolsOpen; sync(); });
    function sync() {
      menu.hidden = !toolsOpen;
      toggle.setAttribute('aria-expanded', String(toolsOpen));
      toggle.textContent = t(toolsOpen?'student':'teacher');
      body.classList.toggle('mx-teaching',toolsOpen);
      if (toolsOpen) {
        for (const a of menu.querySelectorAll('[data-view]')) a.href = lessonLink(a.dataset.view);
      }
    }
    menu.id = 'mx-teacher';
    toggle.setAttribute('aria-controls',menu.id);
    toggle.classList.add('mx-teacher-toggle');
    if (board) menu.append(board);
    for (const [key,view] of [['lesson','class'],['projector','projector']]) {
      const a = link(t(key),lessonLink(view));
      a.dataset.view = view;
      a.target = '_blank';
      a.rel = 'noopener';
      menu.append(a);
    }
    const field = el('input');
    field.readOnly = true;
    field.hidden = true;
    field.setAttribute('aria-label',t('link'));
    menu.append(button(t('share'),async () => {
      const value = lessonLink();
      try {
        await navigator.clipboard.writeText(value);
        status.textContent = t('copied');
      } catch {
        field.hidden = false;
        field.value = value;
        field.select();
      }
    }),field);
    if (canPrint) menu.append(button(t('handout'),()=>printSet(false,status)),button(t('key'),()=>printSet(true,status)));
    const download = find('#download');
    if (download && !(fractions && shared==='true')) menu.append(button(t('downloads'),() => {
      const box = download.querySelector('details');
      box.open = true;
      box.querySelector('summary').focus();
    }));
    menu.append(status);
    controls.append(toggle);
    head.append(controls);
    head.after(menu);
    if (shared === 'true') controls.prepend(el('span','mx-class-note',t('classroom')));
    sync();
    return controls;
  }
  function enter() {
    body.dataset.lessonWorkspace = kind;
    body.classList.toggle('mx-projecting',projector);
  }
  function leave() {
    delete body.dataset.lessonWorkspace;
    delete body.dataset.mxWork;
    toolsOpen = false;
    body.classList.remove('mx-projecting','mx-teaching','mx-testing');
  }

  // The drawing stays the exercise's own SVG. Selecting sides is optional
  // assistance, recorded by the same mechanism as the existing trig model.
  function markLegs(tr) {
    if (!['pythLeg','pythHyp'].includes(tr?.t.k) || tr.done) return;
    const drawing = main.querySelector('.diagram');
    const svg = drawing?.querySelector('svg');
    if (!svg || drawing.parentElement.querySelector('.mx-legs')) return;
    const details = el('details','mx-mini mx-legs');
    const choices = el('div','mx-choices');
    const response = el('p','mx-response');
    response.setAttribute('role','status');
    details.append(el('summary','',t('mark')),el('p','',t('markPrompt')),choices,response);
    const layer = document.createElementNS(svg.namespaceURI,'g');
    layer.setAttribute('aria-hidden','true');
    const selected = new Set();
    let used = false;
    const assist = () => {
      if (!used && bank.debug().tr===tr && !tr.done) {
        window.trHelp('model');
        used = true;
      }
    };
    for (const name of ['AC','AB','BC']) {
      const line = document.createElementNS(svg.namespaceURI,'line');
      [...name].forEach((letter,i)=>{
        const point = svg.querySelector('[data-v="'+letter+'"]');
        for (const a of ['x','y']) line.setAttribute(a+(i+1),point.getAttribute('c'+a));
      });
      const b = button(name,()=>{
        assist();
        const leg = name.includes('C');
        if (leg) selected.add(name);
        for (const other of layer.children) other.classList.remove('mx-retry');
        line.classList.add(leg?'mx-chosen':'mx-retry');
        b.setAttribute('aria-pressed',String(leg));
        response.textContent = t(!leg?'markMistake':selected.size===2?'markDone':'markFirst');
      });
      b.setAttribute('aria-label',t('markSide',{name}));
      b.setAttribute('aria-pressed','false');
      choices.append(b);
      line.classList.add('mx-leg');
      line.addEventListener('click',()=>b.click());
      layer.append(line);
    }
    details.addEventListener('toggle',()=>{
      if (details.open) { assist();svg.append(layer); }
      else layer.remove();
    });
    drawing.after(details);
  }

  function triangles() {
    const app = find('.app');
    const nav = find('body > nav.oge-wayfinding');
    if (!app || !nav || !find('.app > .head')) return;
    enter();
    // Keep the original reader links and their listeners. Move the supplementary
    // blocks themselves so tab order follows the visible order.
    const supplement = el('section','mx-more');
    supplement.id = 'mx-reading';
    supplement.append(el('h2','',t('related')));
    app.after(supplement);
    const tabs = app.querySelector('.tabs');
    const extras = '[data-oge-collection],[data-trainer-entry-links],'+
      '[data-trainer-entry-examples],[data-oge-school]';
    function collect() {
      for (const node of [...body.children]) {
        if (node.matches('[data-oge-reader-path]')) {
          // Keep the complete book control, live edition and keyboard
          // handlers. Its course return must be visible on the first screen.
          tabs.append(node);
          app.querySelector('.mx-tools a[href="#mx-reading"]')?.remove();
        } else if (node.matches(extras)) supplement.append(node);
      }
    }
    collect();
    new MutationObserver(collect).observe(body,{childList:true});
    const head = app.querySelector('.head');
    supplement.append(head.querySelector('.crumbs'),head.querySelector('.sub'));
    const route = link(t('related'),'#mx-reading');
    const stats = head.querySelector('.stats');
    if (location.hash === '#download') toolsOpen = true;
    let screen;
    function refresh() {
      const mode = activeMode();
      if (screen !== mode) {
        screen = mode;
        body.dataset.mxWork = mode;
        head.querySelector('.mx-tools')?.remove();
        find('#mx-teacher')?.remove();
        const board = link(t('board'),'/trainers/trainer-board.html?trainer='+encodeURIComponent(location.pathname));
        board.target = '_blank';
        board.rel = 'noopener';
        const tools = controls(head,board,mode === 'train');
        if (mode === 'quiz') toolsOpen = false;
        else if (!tabs.querySelector('[data-oge-reader-path]')) tools.prepend(route);
        body.classList.toggle('mx-testing',mode === 'quiz');
        if (mode === 'quiz') {
          tools.hidden = true;
          find('#mx-teacher').hidden = true;
          body.classList.remove('mx-teaching');
        }
      }
      if (mode==='train') markLegs(bank.debug().tr);
      const filters = main.querySelector('.filters');
      if (!filters || filters.querySelector('.mx-topic')) return;
      const select = el('select','mx-topic');
      select.setAttribute('aria-label',t('topic'));
      const chips = [...filters.querySelectorAll('button[data-topic]')];
      if (!chips.length) return;
      if (!chips.some(c=>c.classList.contains('on'))) {
        const option = new Option(t('topics'),'');
        option.disabled = true;
        select.add(option);
      }
      for (const chip of chips) {
        const option = new Option(chip.textContent,chip.dataset.topic);
        select.add(option);
        option.selected = chip.classList.contains('on');
      }
      if (!chips.some(c=>c.classList.contains('on'))) select.selectedIndex = 0;
      select.onchange = () => {
        chips.find(c=>c.dataset.topic===select.value)?.click();
        main.querySelector('input.ans')?.focus({preventScroll:true});
      };
      filters.prepend(select);
      filters.classList.add('mx-topics');
      const active = main.querySelector('.meta');
      if (active) filters.append(active);
      for (const a of find('#mx-teacher').querySelectorAll('[data-view]'))
        a.href = lessonLink(a.dataset.view);
    }
    const ref = tabs.querySelector('[data-tab="refs"]');
    // During an active test formulas must not be one click away.
    function markTest() {
      const quiz = bank.debug().qz;
      ref.disabled = !!quiz && !quiz.done && !!main.querySelector('#qAns');
    }
    new MutationObserver(()=>{refresh();markTest();}).observe(main,{childList:true});
    const work = query.get('work');
    if (!bank.debug().trReview && query.get('mode') !== 'review') {
      const topic = query.get('topic');
      if (Object.hasOwn(bank.TOPICS,topic)) {
        const chip = [...main.querySelectorAll('[data-topic]')].find(c=>c.dataset.topic === topic);
        chip?.click();
      }
      if (['razbor','train','refs','quiz'].includes(work)) bank.switchTab(work);
    }
    refresh();
    markTest();
    // Keep the training counters together, outside the mathematical statement.
    stats.classList.add('mx-counts');
  }

  // Derive partial dividends from the current numbers. Never use a fixed
  // sequence of digits, or store a parallel attempt in the presentation.
  function longDivision({total,divisor}) {
    const digits = String(total);
    const rows = [];
    let value = 0;
    for (let i=0; i<digits.length; i++) {
      value = value*10+Number(digits[i]);
      if (!rows.length && value<divisor) continue;
      const digit = Math.floor(value/divisor);
      rows.push({part:value, product:digit*divisor, end:i, digit});
      value %= divisor;
    }
    return rows;
  }
  function notebook(s, data, rows) {
    const walk = s.mode === 'learn';
    const count = walk ? Math.min(rows.length, s.step+Number(s.correct)) : (s.correct ? rows.length : 0);
    const sheet = el('div','mx-notebook');
    const grid = el('div','mx-sum');
    if ((String(data.total).length+1+rows.length)%2===0) sheet.classList.add('mx-even-columns');
    grid.setAttribute('aria-hidden','true');
    const digits = String(data.total);
    const rule = digits.length+2;
    function cell(col,row,label,cls='') {
      const item = el('span',cls,label);
      item.style.gridColumn = col;
      item.style.gridRow = row;
      grid.append(item);
      return item;
    }
    function number(value,end,y,cls) {
      const text = String(value);
      [...text].forEach((ch,i)=>cell(end-text.length+3+i,y,ch,cls));
    }
    [...digits].forEach((digit,i)=>cell(i+2,1,digit,
      walk && count<rows.length && i<=rows[count].end && (!count || i>rows[count-1].end) ? 'mx-active' : ''));
    cell(rule,1,data.divisor,'mx-divisor');
    cell(rule+' / span '+rows.length,1,'','mx-line');
    if (!walk && !s.correct) cell(rule,2,'','mx-divisor');
    let y = 2;
    const active = walk && !s.correct && count>0 && count<rows.length;
    rows.forEach(({digit,part,end,product},i)=>{
      if (walk || s.correct) cell(rule+i,2,i<count ? digit : '',i<count?'mx-written':i===count?'mx-slot mx-active':'mx-slot');
      if (i>=count || !digit) return; // never pad the subtraction with zeroes
      if (i) number(part,end,y++);
      number(product,end,y,'mx-minus');
      cell(end-String(product).length+2,y++,'−','mx-subtract');
    });
    if (active) number(rows[count].part,rows[count].end,y++,'mx-active');
    if (count===rows.length) number(0,digits.length-1,y++,'mx-remainder');
    if (Math.max(2,y-1)%2===0) sheet.classList.add('mx-even-rows');
    const written = rows.slice(0,count).map(r=>r.digit).join('');
    sheet.setAttribute('role','img');
    sheet.setAttribute('aria-label',t('written',data)+(written?' '+t('known',{digits:written}):''));
    if (active) sheet.setAttribute('aria-label',sheet.getAttribute('aria-label')+' '+t('partial',rows[count]));
    sheet.append(grid);
    return sheet;
  }
  function feedback(s, task, rows, panel) {
    const data = task.data;
    const guided = s.mode === 'learn';
    const step = guided ? s.step : rows.length;
    const row = rows[step];
    const feedback = panel.querySelector('.feedback');
    const independent = ['check','review'].includes(s.mode);
    if (feedback && s.correct) {
      if (guided) feedback.textContent = t('accepted',{message:s.message});
      if (!row) feedback.append(el('div','mx-proof',t('answer',{answer:task.answer,...data})));
    } else if (feedback && s.attempt && !row) {
      const value = Number(s.savedInput);
      if (independent) feedback.textContent = t('retry');
      else if (value === 10*rows[0].digit+rows.at(-1).digit && rows[1].digit===0)
        feedback.textContent = t('lost',{...data,value,product:value*data.divisor});
      else if (/Подсказка поможет/.test(feedback.textContent)) feedback.textContent = t('again',data);
    }
    const help = panel.querySelector('#help');
    function contextualize() {
      const practice = panel.querySelector('[data-arithmetic="zero-mid"]');
      if (practice && practice.textContent!==t('additional')) practice.textContent = t('additional');
      const list = help.querySelectorAll('.helper li');
      if (!list.length || list[0].dataset.context) return;
      const part = (row || rows[0]).part;
      const first = ['enough','tens','units','reverse'][step];
      const second = ['estimate','compare','estimate','place'][step];
      list[0].dataset.context = 'division';
      list[0].textContent = t(first,{...data,part});
      if (list[1]) list[1].textContent = t(second,{...data,part});
    }
    contextualize();
    new MutationObserver(contextualize).observe(panel,{childList:true,subtree:true});
  }

  // A short oral check after the worked example. It never awards credit
  // or shows the next exercise. The same place-value error can occur in a
  // correct list of digits when that list is written as a number.
  function inspectQuotient(panel, data, rows) {
    if (rows.length!==3 || rows[1].digit!==0) return;
    const a=rows[0].digit, b=rows[2].digit, wrong=10*a+b;
    const card=el('details','mx-mini mx-review');
    const response=el('p','mx-response');
    response.setAttribute('role','status');
    card.append(el('summary','',t('inspect')),el('p','',t('inspectPrompt')));
    for (const key of ['inspectFirst','inspectMiddle','inspectLast']) {
      const values={a,b,part:rows[1].part,...data,wrong,product:wrong*data.divisor};
      const item=button(t(key,values),()=>{
        if(key!=='inspectMiddle'){
          response.textContent=t(key==='inspectLast'?'inspectLater':'inspectTry');
          return;
        }
        item.setAttribute('aria-pressed','true');
        card.querySelectorAll('button').forEach(b=>{b.disabled=true;});
        response.textContent=t('inspectWhy');
        const why=el('div','mx-reasons');
        const follow=el('p','mx-response');
        follow.setAttribute('role','status');
        const choices=['inspectReason','inspectDistractor'];
        if(data.divisor%2)choices.reverse();
        for(const choice of choices){
          const btn=button(t(choice,values),()=>{
            const correct=choice==='inspectReason';
            follow.textContent=t(correct?'inspectRight':'inspectAgain',values);
            if(correct){
              btn.setAttribute('aria-pressed','true');
              why.querySelectorAll('button').forEach(b=>{b.disabled=true;});
              follow.tabIndex=-1;follow.focus();
            }
          });
          why.append(btn);
        }
        card.append(why,follow);why.firstElementChild.focus();
      });
      card.append(item);
    }
    card.append(response);
    panel.append(card);
  }

  function renderDivision() {
    if (location.hash!=='#lesson/'+lesson || main.dataset.v5Quality!=='lesson') return leave();
    const head = main.querySelector('.lesson-head');
    const panel = main.querySelector('#task-panel');
    const area = main.querySelector('.v5q-workspace');
    if (!head || !panel || !area) return leave();
    if (head.querySelector('.mx-tools')) return;
    const s = scene();
    if (!s || s.id!==lesson || (shared==='true' && !school.memoryOnly)) return leave();
    const task = taskFor(s);
    const rows = longDivision(task.data);
    const independent = ['check','review'].includes(s.mode);
    const walk = s.mode==='learn';
    enter();
    body.dataset.mxWork = s.mode;
    body.classList.toggle('mx-testing',independent && !s.assisted);
    if (!find('.top .mx-home')) {
      const home = link(t('home'),'/');
      home.classList.add('mx-home');
      find('.top .brand')?.after(home);
    }
    const menu = head.querySelector('.v5q-mode').parentElement;
    menu.classList.add('mx-modes');
    const board = menu.querySelector('a');
    if (independent) toolsOpen = false;
    const actions = controls(head,board,!independent);
    if (independent) {
      actions.querySelector('.mx-teacher-toggle').hidden = true;
      if (shared !== 'true') actions.hidden = true;
    }
    menu.querySelectorAll('.v5q-mode').forEach(b=>{
      b.textContent = t(b.dataset.value);
    });
    // The investigation has its own numbers, controls and saved prediction.
    // Give it a separate place after the current sum; never recreate the model.
    const model = area.querySelector('#model');
    if (model) {
      const lab = el('section','mx-experiment');
      lab.append(el('h2','',t('experiment')), model);
      const back = button(t('back'),()=>{find('#answer').focus();panel.scrollIntoView({block:'center'});});
      lab.append(back);
      area.after(lab);
      const jump = head.querySelector('[data-value="model"]');
      if (jump) {jump.textContent=t('lab');actions.prepend(jump);}
    }
    area.prepend(notebook(s,task.data,rows));
    const step = panel.querySelector('h2');
    if (walk && step) {
      step.textContent = t('step',{n:s.step+1,count:rows.length+1});
      const copy = step.nextElementSibling;
      if (copy?.matches('p') && copy.textContent===panel.querySelector('label[for=answer]').textContent) copy.remove();
    }
    const label = panel.querySelector('label[for=answer]');
    if (!walk || s.step===rows.length) label.textContent = t('question');
    panel.querySelector('#format-note').textContent = t(walk && s.step<rows.length ? 'input':'full');
    panel.querySelector('#answer').inputMode = 'numeric';
    if (independent) {
      panel.querySelector('[data-cmd="hint"]')?.remove();
      panel.querySelector('#help').hidden = true;
      if (!s.correct) panel.append(el('p','mx-independent',t(s.assisted?'supported':'independent')));
    }
    feedback(s,task,rows,panel);
    if (walk && s.correct && s.step===rows.length) inspectQuotient(panel,task.data,rows);
    // Restore focus only following an explicit interaction. A direct visit
    // never opens the mobile keyboard and never scrolls past the diagram.
    if (focusAfter) {
      const focus = s.correct ? panel.querySelector('[data-cmd=next]') : panel.querySelector('#answer');
      focus?.focus({preventScroll:true});
      if (focus && focus.getBoundingClientRect().bottom>window.innerHeight) focus.scrollIntoView({block:'nearest'});
      focusAfter = false;
    }
  }
  let focusAfter = false;
  if(fractions){
    const header=main.querySelector('header');
    if(!header)return;
    enter();
    const board = link(t('board'),'/trainers/trainer-board.html?trainer='+encodeURIComponent(location.pathname));
    board.target='_blank';
    board.rel='noopener';
    controls(header,board,true);
    if(shared!=='true'){
      // Keep the book and course return in place. Secondary reading follows
      // the exercise so the pupil can enter and check an answer immediately.
      const supplement=el('section','mx-more');
      main.after(supplement);
      const collect=()=>{
        for(const item of [...body.children]){
          if(item.matches('[data-oge-collection],[data-trainer-entry-links],[data-trainer-entry-examples],[data-oge-school]'))
            supplement.append(item);
        }
      };
      collect();
      new MutationObserver(collect).observe(body,{childList:true});
    }
    return;
  }
  if (!division) { triangles(); return; }
  window.addEventListener('hashchange',renderDivision);
  window.addEventListener('vilenkin5:scene-rendered',renderDivision);
  main.addEventListener('submit',e=>{
    if (body.dataset.lessonWorkspace===kind && e.target.id==='answer-form') focusAfter = true;
  },true);
  main.addEventListener('click',e=>{
    if (body.dataset.lessonWorkspace===kind && e.target.closest('[data-cmd=next]')) focusAfter = true;
  },true);
  renderDivision();
  const work = query.get('work');
  if (body.dataset.lessonWorkspace===kind && ['learn','practice','check'].includes(work) && activeMode()!==work)
    main.querySelector('[data-cmd=mode][data-value='+work+']')?.click();
})();
