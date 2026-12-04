'use strict';
const query = new URLSearchParams(location.search);
const family = Object.hasOwn(practiceFamilies, query.get('family')) ? query.get('family') : 'geometry';
const stages = {lesson: 'Урок', transfer: 'Самостоятельно', home: 'Домашняя работа', week: 'Через неделю'};
const stage = Object.hasOwn(stages, query.get('stage')) ? query.get('stage') : 'lesson';
const course = practiceFamilies[family];
const task = course.stages[stage];
const storageKey = 'mx.paired-proofs.v1.' + family + '.' + stage;
const get = id => document.getElementById(id);
const link = phase => '?family=' + family + '&stage=' + phase;
const emptyRecord = () => ({
  draft:'', first:null, wasStuck:false, hints:0, explored:false,
  answer:'', proof:'', attempts:0, firstAnswer:null, firstSupport:null, firstProof:null, result:null, submittedProof:''
});
let record = emptyRecord();
let persistent = true;
const draftFields = {idea:'draft',answer:'answer',proof:'proof'};
function readRecord() {
  if (!persistent) return record;
  let raw;
  try { raw = localStorage.getItem(storageKey); }
  catch { persistent = false; return record; }
  const result = emptyRecord();
  let saved;
  try { saved = JSON.parse(raw); } catch { return result; }
  if (!saved || typeof saved !== 'object') return result;
  for (const [key,initial] of Object.entries(result)) {
    const value = saved[key];
    if (initial === null ? typeof value === 'string' : typeof value === typeof initial) result[key] = value;
  }
  result.hints = Math.max(0, Math.min(task.hints?.length || 0, Math.trunc(result.hints) || 0));
  return result;
}
function storageStatus() {
  get('storage').textContent = persistent
    ? 'Черновик и первая попытка сохраняются в этом браузере.'
    : 'Хранилище браузера недоступно. Перед закрытием страницы перепиши решение.';
}
function underLock(action) {
  if (persistent && navigator.locks) return navigator.locks.request(storageKey,action);
  return action();
}
function changeRecord(change, after) {
  return underLock(()=>{
    record = readRecord();
    change(record);
    try { localStorage.setItem(storageKey, JSON.stringify(record)); }
    catch { persistent = false; }
    reflectRecord();
    if (after) after();
  });
}
function restoreDraft(id) {
  let value = null;
  try { value = localStorage.getItem(storageKey+'.'+id); }
  catch { persistent = false; }
  get(id).value = value ?? record[draftFields[id]];
}
function matchesDraft() {
  return get('answer').value===record.answer && get('proof').value===record.proof;
}
function reflectRecord() {
  if (record.first!==null) showWork();
  if (task.hints) {
    get('hints').replaceChildren();
    for (const hint of task.hints.slice(0,record.hints)) showHint(hint);
  }
  feedback(); status(); nextLink(); storageStatus();
}
function drawTriangle(angle, b, c, circle) {
  const rad = angle * Math.PI / 180, cos = Math.cos(rad), sin = Math.sin(rad);
  const A = [0,0], B = [b,0], C = [c*cos,c*sin], E = [b*cos*cos,b*cos*sin], F = [c*cos,0];
  const scale = Math.min(244/b, 137/(c*sin)), X = x => 38+x*scale, Y = y => 165-y*scale;
  const point = p => X(p[0])+','+Y(p[1]);
  const midpoint = [(B[0]+C[0])/2,C[1]/2];
  const bc = Math.hypot(B[0]-C[0], C[1]);
  const highlight = circle
    ? '<circle cx="'+X(midpoint[0])+'" cy="'+Y(midpoint[1])+'" r="'+bc*scale/2+'" fill="none" stroke="#92531b" stroke-dasharray="5 3"/>'
    : '';
  const ticks = [
    [point([E[0]-cos*0.55,E[1]-sin*0.55]),point([E[0]+(sin-cos)*0.55,E[1]-(sin+cos)*0.55]),point([E[0]+sin*0.55,E[1]-cos*0.55])],
    [point([F[0]+0.55,0]),point([F[0]+0.55,0.55]),point([F[0],0.55])]
  ].map(points=>'<polyline points="'+points.join(' ')+'"/>').join('');
  const labels = [[A,'A',-15,8],[B,'B',7,6],[C,'C',0,-7],[E,'E',-15,0],[F,'F',-3,17]]
    .map(([p,name,dx,dy])=>'<text x="'+(X(p[0])+dx)+'" y="'+(Y(p[1])+dy)+'">'+name+'</text>').join('');
  return '<div class="figure"><svg viewBox="0 -4 325 205" role="img" aria-label="Треугольник ABC, основания высот E на AC и F на AB.">'+highlight+
    '<polygon points="'+[A,B,C].map(point).join(' ')+'" fill="none" stroke="#253e48" stroke-width="2"/>'+
    '<g stroke="#197978" stroke-width="1.8" fill="none"><polyline points="'+[B,E,F,C].map(point).join(' ')+'"/>'+ticks+'</g>'+labels+'</svg></div>';
}
function makeModel() {
  const model = get('model');
  if (family === 'geometry') {
    model.innerHTML = '<p>В этой модели AB = 10 и AC = 9. Измени угол A. Сравни, как меняются отрезки.</p><label for="angle">Угол A <output id="degrees"></output></label><input type="range" id="angle" min="35" max="78" value="55"><label><input type="checkbox" id="circle"> Построить окружность с диаметром BC</label><div id="sketch"></div><p id="measure"></p>';
    const draw = () => {
      const a = Number(get('angle').value), cos = Math.cos(a*Math.PI/180);
      const bc = Math.sqrt(181 - 180*cos);
      const short = value => value.toLocaleString('ru-RU',{maximumFractionDigits:2});
      get('degrees').textContent = a+'°';
      get('sketch').innerHTML = drawTriangle(a,10,9,get('circle').checked);
      get('measure').textContent = 'Приближённые измерения: AE ≈ '+short(10*cos)+', AF ≈ '+short(9*cos)+', EF ≈ '+short(bc*cos)+', BC ≈ '+short(bc)+'. Как подтвердить наблюдение для любого острого угла?';
    };
    get('angle').oninput = draw;
    get('circle').onchange = draw;
    draw();
  } else {
    model.innerHTML = '<p>Исследуй другое число. Из 24 клеток складывают прямоугольник с целыми сторонами u и v. Проверь, какие пары сторон могли получиться из x − y и x + y.</p><label for="side">Меньшая сторона <output id="units"></output></label><input type="range" id="side" min="1" max="5" value="1"><div id="tiles" class="figure"></div><p id="measure"></p>';
    const draw = () => {
      const u = Number(get('side').value), v = Math.floor(24/u), remainder = 24%u;
      get('units').textContent = String(u);
      let tiles = '';
      for (let i=0;i<24;i++) {
        const row = Math.floor(i/v), col = i%v;
        tiles += '<rect x="'+(3+col*12)+'" y="'+(4+row*12)+'" width="11" height="11" fill="'+(row>=u?'#a05d1c':'#137873')+'"/>';
      }
      get('tiles').innerHTML = '<svg viewBox="0 0 295 78" role="img" aria-label="Разбиение 24 клеток на ряды">'+tiles+'</svg>';
      if (remainder) {
        get('measure').textContent = 'В '+u+' рядах по '+v+' клеток, в остатке '+remainder+'. Целого прямоугольника с такой стороной нет.';
      } else {
        const x = (v+u)/2, y = (v-u)/2;
        get('measure').textContent = 'Стороны '+u+' и '+v+'. Полусумма '+x.toLocaleString('ru-RU')+', полуразность '+y.toLocaleString('ru-RU')+'. Оба числа положительные и целые?';
      }
    };
    get('side').oninput = draw;
    draw();
  }
}
function rational(value) {
  const raw = value.trim().replace('−','-');
  let m;
  if ((m = /^([+-]?\d+)\s*\/\s*(\d+)$/.exec(raw))) {
    return BigInt(m[2]) ? [BigInt(m[1]),BigInt(m[2])] : null;
  }
  if ((m = /^([+-]?)(\d+)(?:[.,](\d+))?$/.exec(raw))) {
    return [BigInt((m[1] === '-' ? '-' : '')+m[2]+(m[3]||'')),10n**BigInt((m[3]||'').length)];
  }
  return null;
}
function verdict(value) {
  if (task.kind === 'length') {
    const v = rational(value);
    if (!v) return 'Введи одно число. Для дроби можно использовать обычную запись a/b или десятичную запятую.';
    if (v[0]*BigInt(task.denominator) === BigInt(task.numerator)*v[1]) return '';
    if (family === 'geometry' && stage === 'lesson' && v[0] === 13n*v[1]) return 'Это длина BC. Проверь, во сколько раз отличаются соответствующие стороны.';
    return task.wrong;
  }
  if (task.kind === 'list') {
    if (!/^\s*\d+(?:(?:\s*[,;]\s*|\s+)\d+)*\s*$/.test(value)) return 'Введи список целых чисел, разделяя их запятыми.';
    const values = value.trim().split(/[,;\s]+/).map(Number).sort((a,b)=>a-b);
    return values.length === task.values.length && values.every((x,i)=>x===task.values[i]) ? '' : task.wrong;
  }
  const pairPattern = /\(\s*(\d+)\s*[,;]\s*(\d+)\s*\)/g;
  const pieces = Array.from(value.matchAll(pairPattern));
  if (!pieces.length || !/^\s*\(\s*\d+\s*[,;]\s*\d+\s*\)(?:(?:\s*[,;]\s*|\s+)\(\s*\d+\s*[,;]\s*\d+\s*\))*\s*$/.test(value)) return 'Запиши каждую пару в скобках, сначала большее число, затем меньшее. Между парами поставь точку с запятой.';
  const pairs = pieces.map(m=>[BigInt(m[1]),BigInt(m[2])]);
  if (pairs.some(([x,y])=>x<=y || y<1n)) return 'Условие требует x > y и y ≥ 1. Число 0 не подходит.';
  const target = stage === 'lesson' ? 45n : 36n;
  if (pairs.some(([x,y])=>x*x-y*y!==target)) return 'Проверь каждую пару подстановкой: квадрат большего минус квадрат меньшего должен дать '+target+'.';
  if (new Set(pairs.map(pair=>pair.join(','))).size!==pairs.length) return 'Одна из пар повторяется. Запиши каждую пару один раз.';
  return pairs.length===task.pairs.length ? '' : 'Каждая записанная пара подходит. Продолжи поиск и объясни, где он заканчивается.';
}
function feedback() {
  if (!record.attempts || record.result === null) return;
  if (!matchesDraft()) {
    get('feedback').textContent = 'Черновик изменён. Проверь эту версию.';
    return;
  }
  get('feedback').textContent = record.result === 'match'
    ? 'Ответ совпал. Обоснование сохранено для проверки преподавателем.'
    : record.result;
}
function status() {
  const tokens = [];
  if (record.wasStuck) tokens.push('первый ход пока не найден');
  if (record.explored) tokens.push('модель открыта');
  if (record.hints) tokens.push('подсказок: '+record.hints);
  get('aid').textContent = 'Попыток ответа: '+record.attempts+'. '+(tokens.length ? tokens.join(', ')+'.' : 'Модель и подсказки не открывались.');
  get('restart').hidden = record.first === null;
  get('history').hidden = record.firstAnswer === null;
  if (record.firstAnswer !== null) {
    get('firstAnswer').textContent = 'Ответ при первой проверке: '+record.firstAnswer;
    get('firstHelp').textContent = record.firstSupport || 'В этой старой записи момент обращения к помощи не сохранён.';
    get('firstProof').textContent = record.firstProof ? 'Первоначальное обоснование: '+record.firstProof : '';
  }
}
function render() {
  get('level').textContent = course.level;
  get('heading').textContent = course.heading;
  document.title = task.title+' · MathExam';
  get('taskTitle').textContent = task.title;
  get('condition').innerHTML = task.condition;
  for (const [id,name] of Object.entries(stages)) {
    const anchor = document.createElement('a');
    anchor.href = link(id); anchor.textContent = name;
    if (id===stage) anchor.setAttribute('aria-current','page');
    get('stageLinks').append(anchor);
  }
  if (family==='geometry' && stage==='lesson') {
    get('initialFigure').hidden = false;
    get('initialFigure').innerHTML = drawTriangle(Math.acos(0.6)*180/Math.PI,15,14,false);
  }
  record = readRecord();
  for (const id of Object.keys(draftFields)) restoreDraft(id);
  get('answerLabel').textContent = task.label;
  get('support').hidden = !task.hints;
  if (record.explored && task.hints) showModel();
  reflectRecord();
}
function showWork() {
  get('first').textContent = record.wasStuck ? 'Первая попытка: «Пока не вижу хода».' : 'Твой первый ход: '+record.first;
  get('first').hidden = false; get('ideaForm').hidden = true;
  get('work').hidden = false;
}
function first(stuck) {
  if (record.first!==null) return;
  const draft = get('idea').value.trim();
  if (!stuck && !draft) { get('idea').focus(); return; }
  changeRecord(current=>{
    if (current.first!==null) return;
    current.first = stuck ? '' : draft;
    current.wasStuck = stuck;
  }, ()=>(task.hints ? get('modelButton') : get('answer')).focus());
}
function showModel() {
  if (!get('model').childElementCount) makeModel();
  get('model').hidden = false;
  get('modelButton').setAttribute('aria-expanded','true');
  get('modelButton').textContent = 'Свернуть исследование';
}
function showHint(text) {
  const li = document.createElement('li'); li.textContent = text; get('hints').append(li);
  get('hint').disabled = get('hints').children.length === task.hints.length;
}
function nextLink() {
  const order = Object.keys(stages);
  const nextStage = order[order.indexOf(stage)+1];
  const anchor = get('next');
  anchor.hidden = record.result !== 'match' || !matchesDraft() || !nextStage;
  if (nextStage) { anchor.href = link(nextStage); anchor.textContent = 'Перейти: '+stages[nextStage]; }
}
get('ideaForm').onsubmit = event=>{event.preventDefault();first(false)};
get('stuck').onclick = ()=>first(true);
get('modelButton').onclick = ()=>{
  if (get('model').hidden) { changeRecord(current=>{ current.explored = true; },showModel); }
  else {
    get('model').hidden = true; get('modelButton').setAttribute('aria-expanded','false');
    get('modelButton').textContent = 'Исследовать похожий случай';
  }
};
get('hint').onclick = ()=>{
  changeRecord(current=>{ current.hints = Math.min(current.hints+1,task.hints.length); });
};
for (const id of Object.keys(draftFields)) {
  get(id).oninput = ()=>{
    // Each draft field has its own key. Typing never rewrites another tab's attempt.
    try { localStorage.setItem(storageKey+'.'+id, get(id).value); }
    catch { persistent = false; }
    feedback(); nextLink(); storageStatus();
  };
}
get('answerForm').onsubmit = event=>{
  event.preventDefault();
  const answer = get('answer').value, proof = get('proof').value;
  if (!proof.trim()) {get('proof').focus();return;}
  changeRecord(current=>{
    if (current.firstAnswer === null) {
      current.firstAnswer = answer;
      current.firstProof = proof;
      current.firstSupport = 'До первой проверки: '+
        (current.explored ? 'модель открыта' : 'без модели')+', подсказок — '+current.hints+'.';
    }
    current.attempts++;
    current.answer = answer; current.proof = proof;
    current.submittedProof = proof;
    current.result = verdict(answer) || 'match';
  });
};
window.addEventListener('storage',event=>{
  if (event.key===storageKey) {
    if (event.newValue===null) { location.reload(); return; }
    record = readRecord();
    reflectRecord();
  }
});
get('restart').onclick = ()=>{
  if (!confirm('Удалить черновик и попытки только этой задачи на этом устройстве?')) return;
  underLock(()=>{
    try {
      for (const id of Object.keys(draftFields)) localStorage.removeItem(storageKey+'.'+id);
      localStorage.removeItem(storageKey);
    } catch { persistent = false; }
    location.reload();
  });
};
render();
