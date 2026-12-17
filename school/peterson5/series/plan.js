(function () {
'use strict';
const L = globalThis.P5Lab;
const topics = globalThis.PetersonCourse.lessons;
const ids = topics.map(t => t.id);
const chapters = [...new Set(topics.map(t => t.chapter))];
const levels = ['Открытие', 'База', 'Закрепление', 'Применение', 'Петерсон+'];
const gaps = [1, 3, 7, 14];
const count = n => Number.isSafeInteger(n) && n >= 0 && n < 1e12 ? n : 0;
function day(date = new Date()) {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000;
}
function progress(input = {}) {
  const result = {};
  for (const id of ids) {
    const s = input?.[id];
    if (!s || !count(s.total)) continue;
    const total = s.total, independent = Math.min(count(s.independent),total);
    const streak = Math.min(count(s.streak),independent);
    const recent = Array.isArray(s.recent) ? s.recent.filter(v=>Array.isArray(v) && [1,2,3,4].includes(v[0]) &&
      count(v[1]) && v[1]<=2147483647).slice(-3).map(([l,n])=>[l,n]) : [];
    result[id] = {total, recent, independent, streak, applied: !!(streak && s.applied),
      start: count(s.start) <= day() ? count(s.start) : 0,
      round: Math.min(4,count(s.round)), due: count(s.round)>=4 ? 0 : Math.min(day()+14,count(s.due)||day()+1),
      level: [1,2,3,4].includes(s.level) ? s.level : 2,
      solved: levels.map((_,i) => Math.min(independent,count(s.solved?.[i])))};
  }
  return result;
}
function record(stats, item, ok, today = day()) {
  const {id, level} = item;
  const s = stats[id] ||= {total:0,independent:0,streak:0,applied:false,round:0,due:0,start:0,solved:[0,0,0,0,0]};
  if (item.seed) s.recent=[...(s.recent||[]),[level,item.seed]].slice(-3);
  s.total++;
  if (!ok) {
    Object.assign(s,{streak:0,applied:false,round:0,start:0,due:today+1,level});
    return;
  }
  s.independent++;
  s.solved[level]++;
  if (level >= 2) s.streak++;
  if (level >= 3) s.applied = true;
  if (!s.start || level > s.level) s.level = level;
  if (!s.start) {
    s.start = today;
    s.due = today + 1;
  } else if (s.due && today >= s.due && level >= s.level) {
    s.round++;
    s.due = s.round >= gaps.length ? 0 : Math.max(today + 1, s.start + gaps[s.round]);
  }
}
const mastered = s => !!(s?.streak >= 3 && s.applied);
const due = (stats, today=day()) => ids.filter(id => stats[id]?.due && stats[id].due <= today)
  .sort((a,b) => stats[a].due - stats[b].due);
const task = item => L.generate(item.id,item.level,item.seed);
function signature(item) {
  const t = task(item);
  return [t.prompt,...t.steps.map(s => s.question)].join(' ');
}
function variant(id,level,previous) {
  const seen = previous.filter(x => x.id === id && x.level === level).map(signature);
  let best, rank = -2;
  for (let i=0;i<60;i++) {
    const item = {id,level,seed:1+Math.floor(Math.random()*2147483647),answers:[],wrong:[]};
    const index = seen.lastIndexOf(signature(item));
    if (index === -1) return item;
    if (!best || index < rank) { best = item; rank = index; }
  }
  return best;
}
function plan(route,stats,old=[]) {
  let entries;
  const [key,n] = route.split('/'), level = Number(n);
  const mix = a => L.shuffle(a, Math.random()*4294967296);
  if (ids.includes(key) && [1,2,3,4].includes(level))
    entries = Array.from({length:3},()=>[key,level]);
  else if (key === 'plus') entries = [...mix(['p05','p06','p07','p08','p09','p10','p11','p23','p24']).slice(0,3),
    ...mix(['p14','p15','p19','p20','p27','p33','p34','p35','p38','p39','p43']).slice(0,3)].map(id=>[id,4]);
  else if (key === 'mix') entries = mix(ids).slice(0,6).map((id,i)=>[id,2+i%2]);
  else if (key === 'review') entries = due(stats).slice(0,6).map(id=>[id,stats[id].level]);
  else if (key === 'chapter' && chapters[level-1])
    entries = mix(topics.filter(t=>t.chapter===chapters[level-1])).map((t,i)=>[t.id, i%2+2]);
  else return null;
  const items = [];
  for (const [id,l] of entries) {
    const recent = (stats[id]?.recent||[]).map(([level,seed])=>({id,level,seed}));
    items.push(variant(id,l,[...recent,...old,...items]));
  }
  return items.length ? {route,items} : null;
}
function validValue(s,v) {
  return s.kind === 'order' ? Array.isArray(v) && new Set(v).size===v.length && v.every(x=>s.choices.includes(x)) :
    typeof v === 'string' && v.length <= 500 && (s.kind !== 'choice' || s.choices.includes(v));
}
function correct(item) {
  const steps = task(item).steps;
  return !item.help && !item.wrong.some(Boolean) && steps.every((s,i) =>
    item.answers[i] != null && !L.diagnose(s,item.answers[i]));
}
function restore(run) {
  if (!run || typeof run.route!=="string" || !/^(p\d\d\/[1-4]|chapter\/[1-4]|mix|plus|review)$/.test(run.route) ||
    !Array.isArray(run.items) || !run.items.length || run.items.length > 16) return null;
  const [mode, n] = run.route.split('/'), test = mode==='chapter';
  const group = topics.filter(t=>t.chapter===chapters[Number(n)-1]).map(t=>t.id);
  const size = run.items.length;
  if (/^p[0-9]/.test(mode) && (!ids.includes(mode) || size!==(run.extra?6:3))) return null;
  if (test && size!==group.length || (mode==='mix'||mode==='plus') && size!==6 || mode==='review' && size>6) return null;
  if (!ids.includes(mode) && new Set(run.items.map(t=>t?.id)).size!==size) return null;
  try {
    let pending = false;
    const items = run.items.map(raw => {
      const {id,level,seed,answers,wrong} = raw;
      if (/^p[0-9]/.test(mode) && (id!==mode || level!==Number(n))) throw Error('Wrong practice topic');
      if (test && (!group.includes(id)||raw.help||raw.hint||raw.reveal||wrong?.some(Boolean)))
        throw Error('Invalid chapter attempt');
      const {steps} = task(raw);
      if (!Array.isArray(answers) || !Array.isArray(wrong) || answers.length>steps.length ||
        (pending && answers.length) ||
        !answers.every((v,i)=>validValue(steps[i],v) && (test || !L.diagnose(steps[i],v)))) throw Error('Invalid practice answers');
      pending = answers.length<steps.length;
      const item = {id,level,seed,answers,wrong:steps.map((s,i)=>validValue(s,wrong[i])?wrong[i]:null),
        help:!!(raw.help||raw.hint||raw.reveal), hint:!!raw.hint, reveal:!!raw.reveal};
      if (typeof raw.note==='string') item.note=raw.note.slice(0,1200);
      const s = steps[answers.length];
      if (s && validValue(s,raw.draft)) item.draft = raw.draft;
      return item;
    });
    return {route:run.route, items, extra:!!run.extra};
  } catch { return null; }
}
Object.assign(L,{topics,ids,chapters,levels,day,progress,record,mastered,due,task,variant,plan,correct,restore});
})();
