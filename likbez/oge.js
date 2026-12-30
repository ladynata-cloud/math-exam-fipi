import {clusters, tasks, linearNine, quadraticThirteen} from './oge-content.js';
import {drills} from './oge-drills.js';
import * as bridge from './ogeLikbezBridge.js';

const $ = id => document.getElementById(id);
const app = $('app');
const home = '/likbez/oge.html';
const path = params => home + '?' + new URLSearchParams(params);
const course = id => path({cluster:id});
const clusterId = id => 'cluster-' + id;
const label = id => 'Модуль ' + id.toUpperCase();
const own = (map,key) => Object.hasOwn(map,key);
const list = value => Array.isArray(value) ? value : [];
const digits = n => '№' + n;
const activity = (n,id) => path({cluster:id, task:n});
const findCluster = n => Object.keys(clusters).find(id => clusters[id].numbers.includes(n));
const taskFor = (n,id) => n===9 && id==='c' ? linearNine :
  n===13 && id==='d' ? quadraticThirteen : tasks[n];
const gates = id => path({cluster:id, mode:'gate', context:'oge'});
const exercise = (trap, returnPath, streak = 4) => path({mode:'pitstop', context:'oge', trap, streak, return:returnPath});
const stages = [
  ['10–12 баллов','Опорные задания и геометрия','abfg'],
  ['15–19 баллов','Первая часть без потерь на счёте','abcde'],
  ['20–25+ баллов','Переход к развёрнутому решению','defg']
];

function el(tag, text, cls) {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  if (cls) node.className = cls;
  return node;
}
const box = (...children) => {
  const node = el('section',null,'box');
  node.append(...children);
  return node;
};
function actions(...children) {
  const node = el('div',null,'actions');
  node.append(...children);
  return node;
}
function link(text, url, cls) {
  const node = el('a',text,cls);
  node.href = url;
  return node;
}
function button(text, fn, cls) {
  const node = el('button',text,cls);
  node.type = 'button';
  node.onclick = fn;
  return node;
}
function practiceLinks(ids, returnPath) {
  const row = el('div',null,'pills');
  const profile = bridge.readLikbez();
  for (const id of new Set(ids)) {
    if (!own(drills,id)) continue;
    const state = profile.traps[id]?.status;
    const prefix = state === 'repaired' ? '✓ ' : '';
    row.append(link(prefix + drills[id].title,exercise(id,returnPath),state === 'needs_work' ? 'pending' : ''));
  }
  return row;
}
function report() {
  const titles = Object.fromEntries(Object.entries(tasks).map(([n,task]) => [n,task.title]));
  titles[9] = 'Уравнения';
  titles[13] = 'Неравенства';
  const lines = bridge.getTwoLineTeacherSummary({},titles);
  const rows = ['Способ решения — ' + lines.methodLine, 'Вычисления — ' + lines.likbezLine];
  $('lines').replaceChildren(...rows.map(row => el('p',row,'info')));
  $('copied').textContent = '';
  $('copy').onclick = () => Likbez.copy(rows.join('\n'),$('copied'));
  $('close').onclick = () => $('report').close();
  $('report').showModal();
}
$('teacher').onclick = report;

function overview() {
  const data = bridge.readOge();
  const stage = [1,2,3].includes(data.currentStage) ? data.currentStage : 1;
  app.append(el('p','Начни с четырёх примеров по теме или выбери номер задания. Если собьёшься в вычислениях, сможешь потренировать один приём и вернуться к своему решению.','intro'));
  const levels = el('div',null,'stages');
  const layout = el('div',null,'layout');
  const column = el('section');
  const modules = el('div',null,'modules');
  column.append(el('h2','Семь модулей'),modules);
  const show = value => {
    const recommended = stages[value-1][2];
    for (const [i,b] of [...levels.children].entries()) b.setAttribute('aria-pressed',i+1===value);
    modules.replaceChildren();
    const ids = Object.keys(clusters).sort((a,b) => Number(recommended.includes(b))-Number(recommended.includes(a)));
    for (const id of ids) {
      const {title,numbers} = clusters[id];
      const entry = data.clusters[clusterId(id)];
      const mark = entry?.gateStatus === 'passed' ? ' · Проверка пройдена' :
        entry?.gateStatus === 'partial' ? ' · Есть разбор' : '';
      const card = link('',course(id),recommended.includes(id)?'recommended':'');
      const description = el('span',title);
      const done = list(entry?.masteredKimNumbers).length;
      description.append(el('small','№ ' + numbers.join(', ') + mark + (done ? ' · Решено ' + done + ' из ' + numbers.length : '')));
      card.append(el('b',id.toUpperCase()),description,el('span','→'));
      modules.append(card);
    }
  };
  for (const [i,[score,desc]] of stages.entries()) {
    const control = button('', () => {bridge.updateOge({currentStage:i+1});show(i+1);});
    control.append(el('span','Ступень ' + (i+1)),el('strong',score),el('small',desc));
    levels.append(control);
  }
  show(stage);
  const panel = box(el('h2','Выбрать задание'));
  const grid = el('div',null,'numbers');
  const mastered = new Set(Object.values(data.clusters).flatMap(c => list(c?.masteredKimNumbers)));
  for (const [key,task] of Object.entries(tasks)) {
    const n = Number(key);
    const row = link(n,activity(n,findCluster(n)),mastered.has(n)?'done':'');
    row.setAttribute('aria-label',digits(n) + ' · ' + task.title + (mastered.has(n)?' · решено самостоятельно':''));
    grid.append(row);
  }
  const geometry = Math.min(4,Number(data.geometrySafetyCount)||0);
  panel.id = 'numbers';
  panel.append(grid,el('h3','Геометрия · ' + geometry + ' из 4'),
    el('p','Попробуй самостоятельно решить четыре разных задания из №15–19. Зелёным отмечены номера, которые ты решил без помощи.','note'),
    link('К заданиям по геометрии →',course('f')));
  layout.append(column,panel);
  app.append(levels,el('p','Баллы — ориентиры для выбора тем. Выделенные модули подходят для этой ступени. Все задания открыты.','note'),link('Выбрать номер задания ↓','#numbers','jump'),layout,link('← К полному курсу ОГЭ','/trainers/oge-course/'));
  const work = Object.entries(bridge.readLikbez().traps).filter(([id,t])=>own(drills,id)&&t?.status==='needs_work');
  if (work.length) layout.after(box(el('h2','Что повторить'),practiceLinks(work.map(([id])=>id),home)));
  const draft = data.activePitstopReturn;
  if (draft?.taskId && /^oge\d{1,2}_[a-g]$/.test(draft.taskId) && own(tasks,draft.kimNumber)) {
    const resume = activity(draft.kimNumber,draft.taskId.slice(-1)) + '&resume=1';
    app.prepend(link('Продолжить задание №' + draft.kimNumber + ' →',resume,'button'));
  }
}

function moduleView(id) {
  const {title,numbers} = clusters[id];
  const entry = bridge.readOge().clusters[clusterId(id)];
  const intro = box(el('div',label(id),'eyebrow'),el('h2',title));
  intro.append(el('p','Начни с четырёх коротких примеров или сразу переходи к задаче. Проверка занимает около минуты.'));
  if (entry?.gateStatus === 'passed') intro.append(el('p','✓ База счёта подтверждена','success'));
  if (entry?.flaggedTraps?.length) {
    intro.append(el('p','После проверки стоит повторить'),practiceLinks(list(entry.flaggedTraps),course(id)));
  }
  intro.append(actions(link(entry?.gateStatus ? 'Пройти проверку ещё раз' : 'Проверить себя →',gates(id),'button'),
    link('Сразу к заданиям ↓','#tasks')));
  const rows = el('ul');
  for (const n of numbers) {
    const task = taskFor(n,id);
    const row = el('li');
    const done = list(entry?.masteredKimNumbers).includes(n);
    row.append(el('h3',(done?'✓ ':'') + digits(n) + ' · ' + task.title),
      actions(link('По шагам →',activity(n,id)),link('Только ответ',activity(n,id)+'&format=test'),
        link('Полный урок',task.url)));
    const extra = el('details');
    extra.append(el('summary','Потренировать отдельный приём'),practiceLinks(task.traps,course(id)));
    extra.append(el('h4','Как проверить себя после тренировки'));
    for (const text of new Set(Object.values(task.criteria))) extra.append(el('p',text,'note'));
    row.append(extra);
    rows.append(row);
  }
  rows.id = 'tasks';
  app.append(link('← Все модули',home),intro,box(el('h2','Задания модуля'),rows));
}

// Validate answer shape before recording a mistake. No expression evaluation or fuzzy decimals.
function normalize(raw) {
  return raw.trim().replaceAll('−','-').replace(/\s*([/;])\s*/g,'$1').replaceAll('.',',');
}
function parse(q,raw) {
  const value = normalize(raw);
  const expected = normalize(String(q.answer));
  if (q.choices) return !q.choices[Number(value)-1] ? null : value === expected;
  if (expected.includes(';')) {
    const roots = value.split(';');
    if (roots.some(x => !/^[+-]?\d+$/.test(x))) return null;
    return roots.map(Number).join(';') === expected;
  }
  if (expected.includes('/')) {
    if (q.feedback && own(q.feedback,value)) return false;
    if (!/^-?\d{1,9}\/[1-9]\d{0,8}$/.test(value)) return null;
    const [n,d] = value.split('/').map(Number);
    const [a,b] = expected.split('/').map(Number);
    return /несократим/i.test(q.prompt) ? n === a && d === b : n*b === a*d;
  }
  if (!/^[+-]?\d{1,12}(,\d{1,10})?$/.test(value)) return null;
  return Number(value.replace(',','.')) === Number(expected.replace(',','.'));
}
function field(q, initial, submit, hint) {
  const form = el('form');
  const response = el('div');
  response.id = 'response';
  response.setAttribute('role','status');
  let value = initial || '';
  const clear = () => response.replaceChildren();
  const options = el('div',null,'choices');
  let input;
  if (q.choices) {
    options.setAttribute('role','group');
    options.setAttribute('aria-label','Варианты ответа');
    q.choices.forEach((choice,i) => {
      const option = button(choice,()=>{
        clear();
        value = String(i+1);
        for (const item of options.children) item.setAttribute('aria-pressed',item === option);
      });
      option.setAttribute('aria-pressed',value===String(i+1));
      options.append(option);
    });
    form.append(options);
  } else {
    const title = el('label','Твой ответ');
    title.htmlFor = 'answer';
    input = el('input');
    input.id = 'answer';
    input.autocomplete = 'off';
    input.maxLength = 32;
    input.placeholder = String(q.answer).includes('/') ? 'Например, 3/8' : String(q.answer).includes(';') ? 'Два числа через точку с запятой' : 'Введи число';
    input.value = value;
    input.oninput = () => { value = input.value; clear(); };
    form.append(title,input);
  }
  const send = el('button','Проверить','button');
  send.type = 'submit';
  const controls = actions(send);
  const focus = () => {
    if (input) { input.focus(); input.select(); }
    else (options.querySelector('[aria-pressed=true]') || options.firstChild).focus();
  };
  const say = (text,cls='warning',...buttons) => {
    const msg = el('div',text,cls);
    if (buttons.length) msg.append(actions(...buttons));
    response.replaceChildren(msg);
    if (response.getBoundingClientRect().bottom > innerHeight) response.scrollIntoView({block:'nearest'});
  };
  if (hint) controls.append(button('Подсказка',() => { hint();say(q.hint,'info'); },'text'));
  form.append(controls,response);
  form.onsubmit = event => {
    event.preventDefault();
    const correct = parse(q,value);
    if (correct === null) return say(q.choices?'Выбери один ответ.' :
      String(q.answer).includes('/') ? 'Введи дробь a/b с положительным знаменателем.' :
      String(q.answer).includes(';') ? 'Запиши корни через точку с запятой.' : 'Введи число. Для десятичной дроби подойдёт точка или запятая.','info');
    submit({correct,value:normalize(value),say,focus});
  };
  return form;
}

function progress(value,max) {
  const bar = el('progress');
  bar.max = max;
  bar.value = value;
  bar.setAttribute('aria-label','Выполнено заданий');
  return bar;
}
function show(...children) {
  app.replaceChildren(...children);
  $('volatile').hidden = bridge.persistent();
  window.scrollTo(0,0);
}
function navigate(url,replace=false) {
  const dest = new URL(url,location.origin);
  if (dest.pathname !== home) { location.assign(url); return; }
  history[replace?'replaceState':'pushState']({},'',url);
  render();
}
function gate(id) {
  const items = clusters[id].gate;
  const answers = [];
  function step() {
    const i = answers.length, q = items[i];
    const view = box(el('div',label(id)+' · Входная проверка · '+(i+1)+' из 4','eyebrow'),
      progress(i,4),el('p',q.prompt,'statement'));
    view.append(field(q,'',({correct,value}) => {
      answers.push({q,correct,value});
      if (answers.length === items.length) finish();
      else step();
    }));
    show(link('← К модулю',course(id)),view);
  }
  function finish() {
    const failed = answers.filter(a => !a.correct);
    const ids = correct => answers.filter(a=>a.correct===correct).flatMap(({q})=>[q.trap,...list(q.relatedTraps)]);
    const checked = {passedTraps:ids(true), flaggedTraps:ids(false)};
    bridge.recordGate({clusterId:clusterId(id),...checked});
    if (id==='f'||id==='g') bridge.recordGate({clusterId:clusterId(id==='f'?'g':'f'),...checked});
    const result = box(el('div',label(id)+' · Проверка завершена','eyebrow'),
      el('h2',(4-failed.length) + ' из 4 верно'));
    if (!failed.length) result.append(el('p','✓ База счёта подтверждена','success'));
    else {
      result.append(el('p','Можно сразу начать модуль. Если хочешь потренироваться, выбери один приём.'));
      for (const {q,value} of failed) {
        const item = el('div',null,'warning');
        item.append(el('strong',q.prompt),el('p','Твой ответ — ' + (q.choices?.[Number(value)-1]||value)),
          el('p',q.feedback && own(q.feedback,value) ? q.feedback[value] : q.hint),practiceLinks([q.trap,...list(q.relatedTraps)],course(id)));
        result.append(item);
      }
    }
    result.append(actions(link(failed.length ? 'Перейти к модулю с подсказками →':'Перейти к заданиям →',course(id)+'#tasks','button'),
      link('Повторить проверку',gates(id))));
    show(result);
  }
  step();
}

function attempt(n,id,params) {
  const task = taskFor(n,id);
  const taskId = 'oge'+n+'_'+id;
  const draft = bridge.takeDraft(taskId);
  const steps = task.steps;
  const completed = [];
  // Recheck saved steps against this question before showing them as accepted.
  for (const value of list(draft?.completedSteps).slice(0,steps.length-1)) {
    if (typeof value !== 'string' || !parse(steps[completed.length],value)) break;
    completed.push(value);
  }
  let assisted = Boolean(draft);
  let test = params.get('format') === 'test' && !draft;
  let initial = typeof draft?.answer === 'string' ? draft.answer.slice(0,32) : '';
  const repair = draft && bridge.readLikbez().traps[draft.trapId];
  let repaired = repair?.status === 'repaired' && repair.lastRepairedAt >= draft.createdAt && own(drills,draft.trapId);
  const back = link('← '+label(id),course(id));
  function draw() {
    const index = test ? steps.length-1 : completed.length;
    const q = steps[index];
    const view = box(el('div',digits(n)+' · '+task.title,'eyebrow'),el('p',task.prompt,'statement'));
    if (test) view.append(el('p','Введи только итоговый ответ. Разбор откроется по запросу.','note'));
    if (index && !test) {
      const record = el('div',null,'success');
      completed.forEach((answer,i) => {
        record.append(el('p','✓ ' + (steps[i].choices?.[Number(answer)-1] || steps[i].prompt + ' ' + answer.replace('-','−'))));
      });
      view.append(record);
    }
    if (repaired) {
      view.append(el('p','Приём отработан. ' + drills[draft.trapId].title + '. Теперь исправь свой ответ в задаче.','info'));
      repaired = false;
    }
    if (!test) view.append(el('strong','Шаг '+(index+1)+' из '+steps.length));
    view.append(el('p',q.prompt));
    let lastWrong, feedback;
    const ui = field(q,initial,({value,correct,focus,say}) => {
      if (correct) {
        if (!test) completed.push(value);
        if (test || completed.length === steps.length) {
          bridge.recordSolved({kimNumber:n,trapId:q.trap,clusterId:clusterId(id),clusterTotal:clusters[id].numbers.length,assisted});
          const done = box(el('h2','Верно!'),el('p',assisted?'Задача решена с помощью. Попробуй ещё один пример в полном уроке.':
            'Задача решена самостоятельно. Результат записан в этом модуле.'));
          done.append(actions(link('Открыть полный урок →',task.url,'button'),link('К заданиям модуля',course(id)+'#tasks')));
          show(back,done);
        } else {
          bridge.recordCorrectStep(q.trap);
          draw();
        }
        return;
      }
      assisted = true;
      if (test) {
        const review = button('Разобрать мою ошибку',()=>{test=false;draw();});
        say('Ответ пока не совпадает. Проверь способ решения и вычисления по отдельности.','warning',review);
        return;
      }
      if (lastWrong !== value) {
        lastWrong = value;
        feedback = bridge.recordOgeError({kimNumber:n,errorType:q.trap?'calc':'method',trapId:q.trap,taskId});
      }
      if (!q.trap || !feedback.offer) {
        say(q.hint,'warning',button('Исправить здесь',focus));
        return;
      }
      const first = index ? 'Предыдущий шаг верный. ' : '';
      const repeated = feedback.repeat ? 'Сегодня эта трудность уже встречалась в заданиях ' + feedback.kims.map(digits).join(', ') + '. ' : '';
      const stop = button('Пит-стоп · 4 примера →',()=>{
        const returnPath = activity(n,id)+'&resume=1';
        const url = bridge.startPitstop({trapId:q.trap, streak:4, returnPath, draftState:{
          taskId, clusterId:clusterId(id), kimNumber:n, completedSteps:completed, resumeStep:index,
          answer:value, scrollY:window.scrollY
        }});
        // Back, ordinary reload and the explicit return all point at this same step.
        history.replaceState({},'',returnPath);
        navigate(url);
      },'button');
      say(first + q.hint + ' ' + repeated + 'Короткая тренировка — ' + drills[q.trap].title.toLowerCase() + '. После тренировки вернёшься к этому шагу.',
        'warning',stop,button('Исправить здесь',focus));
    },test ? null : () => {assisted=true;});
    initial = '';
    view.append(ui);
    const more = el('details');
    more.append(el('summary','Что можно повторить для №'+n+'?'),practiceLinks(task.traps,activity(n,id)));
    if (index === 0 && !test) view.append(more);
    show(back,view);
  }
  draw();
  if (draft && Number.isFinite(draft.scrollY)) {
    window.scrollTo(0,draft.scrollY);
    $('answer')?.select();
  }
}

function pitstop(ctx) {
  const {trapId,targetStreak,fromTask,returnUrl} = ctx;
  const drill = drills[trapId];
  const kim = /^oge(\d{1,2})_[a-g]$/.exec(fromTask)?.[1];
  const returnLabel = kim ? 'Вернуться к заданию №'+kim : 'Вернуться к занятиям';
  const back = button('← '+returnLabel,()=>navigate(returnUrl,true),'text');
  let streak = 0, index = 0;
  function draw() {
    const q = drill.make(index++);
    const header = el('div',null,'row');
    header.append(back,el('strong',streak+' из '+targetStreak+' подряд'));
    const view = box(el('div','Пит-стоп · '+(kim?'№'+kim:'короткая серия'),'eyebrow'),el('h2',drill.title),
      el('p','Для зачёта решай подряд без подсказок. После ошибки можно продолжать.','note'),
      progress(streak,targetStreak),el('p',q.prompt,'statement'));
    let clean = true;
    function interrupt() {
      clean = false;
      streak = 0;
      header.lastChild.textContent = '0 из '+targetStreak+' подряд';
      view.querySelector('progress').value = 0;
    }
    const form = field(q,'',({correct,say,focus})=>{
      if (!correct) {
        interrupt();
        say(q.hint,'warning',button('Попробовать ещё',focus));
        return;
      }
      if (clean) streak++;
      if (streak < targetStreak) {
        const outcome = clean ? 'Верно · ' + streak + ' из ' + targetStreak + ' подряд.' :
          'Верно после разбора. Начни новую серию со следующего примера.';
        header.lastChild.textContent = streak+' из '+targetStreak+' подряд';
        view.querySelector('progress').value = streak;
        const next = button('Дальше →',draw,'button');
        form.replaceChildren(el('p',outcome,'success'),next);
        next.focus();
      } else {
        const url = bridge.completePitstop(trapId,streak,ctx);
        const done = box(el('h2','Приём закреплён'),el('p',drill.title+' · '+streak+' подряд без подсказок.'),
          button(returnLabel+' →',()=>navigate(url,true),'button'));
        show(done);
      }
    },interrupt);
    view.append(form);
    show(header,view);
  }
  draw();
}

function render() {
  const params = new URLSearchParams(location.search);
  const ctx = bridge.parsePitstopContext();
  const n = Number(params.get('task'));
  const task = own(tasks,n);
  const cluster = params.get('cluster');
  const id = own(clusters,cluster) && (!task||clusters[cluster].numbers.includes(n)) ? cluster : findCluster(n);
  const compact = ctx.isPitstop || (id && (ctx.mode === 'gate' || task));
  document.body.classList.toggle('session',!!compact);
  document.body.classList.toggle('pitstop',ctx.isPitstop);
  document.querySelector('.bar').hidden = ctx.isPitstop;
  $('teacher').hidden = !!compact;
  $('volatile').hidden = bridge.persistent();
  app.replaceChildren();
  if (ctx.isPitstop) pitstop(ctx);
  else if (id && ctx.mode === 'gate') gate(id);
  else if (task && id) attempt(n,id,params);
  else if (id) moduleView(id);
  else overview();
  if (location.hash === '#tasks') $('tasks')?.scrollIntoView();
}
window.addEventListener('popstate',render);
render();
