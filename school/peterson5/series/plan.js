(function () {
'use strict';
const L = globalThis.P5Lab;
const topics = globalThis.PetersonCourse.lessons;
const ids = topics.map(t => t.id);
const chapters = [...new Set(topics.map(t => t.chapter))];
const levels = ['Открытие', 'База', 'Закрепление', 'Применение', 'Петерсон+'];
const reasoning = ['p05','p06','p07','p08','p09','p10','p11','p23','p24'];
// Three anchors, plus a rotating topic from each pair.
const thinking = [['p06'],['p07'],['p10'],['p08','p09'],['p23','p24'],['p05','p11']];
const problems = ['p14','p15','p19','p20','p27','p33','p34','p35','p38','p39','p43'];
const chapterIds = number => topics.filter(t=>t.chapter===chapters[number-1]).map(t=>t.id);
// Local calendar days, not elapsed 24-hour periods. On time, the reviews fall
// on days 1, 3, 7, 14. A late review starts its own full interval.
const intervals = [1,2,4,7];
const count = n => Number.isSafeInteger(n) && n >= 0 && n < 1e12 ? n : 0;
const timestamp = n => Number.isSafeInteger(n) && n>0 && n<=Date.now() ? n : 0;
const isLevel = n => [1,2,3,4].includes(n);
const isSeed = n => Number.isInteger(n) && n>0 && n<=2147483647;
function day(date = new Date()) {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000;
}
function progress(input = {},today=day()) {
  const result = {};
  for (const id of ids) {
    const s = input?.[id];
    // A first mistake can be saved before the first completed task.
    if (!s || (!count(s.total) && !(s.struggling===true && count(s.due)))) continue;
    const total = count(s.total), independent = Math.min(count(s.independent),total);
    const solved = levels.map((_,i) => i ? Math.min(independent,count(s.solved?.[i])) : 0);
    const struggling = s.struggling===true;
    const streak = struggling ? 0 : Math.min(count(s.streak),independent,solved[2]+solved[3]+solved[4]);
    const recent = Array.isArray(s.recent) ? s.recent.filter(v=>Array.isArray(v) &&
      isLevel(v[0]) && isSeed(v[1]) && (v[2]!==true || v[0]===3)).slice(-6).map(([l,n,solo])=>solo===true?[l,n,true]:[l,n]) : [];
    const start = !struggling && independent && count(s.start)<=today ? count(s.start) : 0;
    const round = start ? Math.min(intervals.length, count(s.round), independent-1) : 0;
    const due = round===intervals.length ? 0 : Math.min(today+14,count(s.due)||today+1);
    const soloTotal = Math.min(total,count(s.solo?.total));
    const soloIndependent = Math.min(soloTotal,independent,solved[3],count(s.solo?.independent));
    const reviewSolo = s.reviewSolo===true || soloTotal>0;
    result[id] = {total, recent, independent, streak, struggling, solved,
      applied: !!(streak && s.applied===true && (solved[3] || solved[4])),
      start, round, due, level:isLevel(s.level)?s.level:2, reviewSolo,
      solo:{total:soloTotal,independent:soloIndependent,lastOK:!!(soloIndependent && s.solo?.lastOK===true),
        due:reviewSolo ? due : 0}};
  }
  return result;
}
function topicState(stats,id) {
  return stats[id] ||= {total:0,independent:0,streak:0,applied:false,round:0,due:0,start:0,
    recent:[],solved:[0,0,0,0,0],reviewSolo:false,solo:{total:0,independent:0,lastOK:false,due:0}};
}
function struggle(stats,item,today=day()) {
  const s = topicState(stats,item.id);
  Object.assign(s,{streak:0,applied:false,round:0,start:0,due:today+1,level:item.level,struggling:true});
  if (item.solo) {
    s.reviewSolo=true;
    s.solo.lastOK=false;
  }
  if (s.reviewSolo) s.solo.due=s.due;
}
const mastered = s => !!(s?.streak>=3 && s.applied===true && !s.struggling);
const due = (stats,today=day()) => ids.filter(id=>stats[id]?.due && stats[id].due<=today)
  .sort((a,b)=>stats[a].due-stats[b].due);
function task(item) {
  if (item.solo) {
    if (!ids.includes(item.id) || item.level!==3 || !isSeed(item.seed)) throw Error('Invalid solo task');
    return L.solo(item.id,item.seed);
  }
  return L.generate(item.id,item.level,item.seed,item);
}
function signature(item) {
  const t = task(item);
  return [t.prompt,...t.steps.map(s=>s.question)].join(' ');
}
function recentItems(stats,id) {
  return (stats[id]?.recent||[]).map(([level,seed,solo])=>({id,level,seed,solo:solo===true}));
}
function record(stats,item,ok,today=day()) {
  const {id,level,seed} = item;
  const s = topicState(stats,id);
  let repeat = false;
  if (isSeed(seed)) {
    const key = signature(item);
    repeat = recentItems(stats,id).some(x=>x.level===level && !!x.solo===!!item.solo && signature(x)===key);
    s.recent=[...s.recent,item.solo?[level,seed,true]:[level,seed]].slice(-6);
  }
  s.total++;
  if (item.solo) {
    s.solo.total++;
    s.solo.lastOK=!!ok;
    if (ok) s.solo.independent++;
  }
  if (!ok) return struggle(stats,item,today);
  s.independent++;
  s.solved[level]++;
  // Solving a familiar example counts as work, but cannot supply new evidence
  // for mastery or complete a scheduled transfer to a fresh example.
  if (repeat) return;
  if (level>=2) {
    s.streak++;
    if (level>=3) s.applied=true;
  } else if (!mastered(s)) {
    s.streak=0;
    s.applied=false;
  }
  s.struggling=false;
  if (s.reviewSolo && !item.solo) return;
  const upgrade = (item.solo && !s.reviewSolo) || level>s.level;
  if (item.solo) s.reviewSolo=true;
  if (!s.start || (upgrade && !s.due)) {
    s.level=level;
    s.start=today;
    s.round=0;
    s.due=today+1;
  } else if (level>=s.level || upgrade) {
    s.level=level;
    if (s.due && today>=s.due) {
      s.round++;
      s.due=s.round>=intervals.length ? 0 : today+intervals[s.round];
    }
  }
  if (s.reviewSolo) s.solo.due=s.due;
}
function variant(id,level,previous=[],solo=false) {
  const seen = new Map(), prompts = new Set(), families = [];
  const family = text=>text.replace(/\d+/g,'#');
  for (const x of previous) {
    if (x?.id!==id || !isSeed(x.seed) || !isLevel(x.level) || (x.solo && x.level!==3)) continue;
    const t=task(x);
    const key=[t.prompt,...t.steps.map(s=>s.question)].join(' ');
    seen.set(key,families.length);
    prompts.add(t.prompt);
    families.push(family(key));
  }
  // Prefer a new problem structure when the topic offers several. Reuse only
  // when a small pool is exhausted, choosing the least recent variant.
  let best, bestRank=Infinity;
  const initial=1+Math.floor(Math.random()*2147483647);
  for (let i=0;i<80;i++) {
    const seed=1+(initial-1+i*104729)%2147483647;
    const item={id,level,seed,answers:[],wrong:[]};
    if (solo) item.solo=true;
    const t=task(item);
    const key=[t.prompt,...t.steps.map(s=>s.question)].join(' ');
    const rank=seen.has(key) ? 10+seen.get(key) :
      (prompts.has(t.prompt)?4:0) + (families.slice(-2).includes(family(key))?1:0);
    if (rank<bestRank) {best=item; bestRank=rank;}
    if (!rank || (i>=7 && bestRank<4)) break;
  }
  return best;
}
const routePattern = /^(p\d\d\/[1-4]|solo\/p\d\d|chapter\/[1-4]|mix|plus|thinking|review)$/;
function plan(route,stats,old=[],requestedTopic) {
  if (typeof route!=='string' || !routePattern.test(route)) return null;
  let entries;
  const [key,n]=route.split('/'), level=Number(n);
  const mix=a=>L.shuffle(a,Math.random()*4294967296);
  if (ids.includes(key)) entries=Array.from({length:3},()=>[key,level]);
  else if (key==='solo' && ids.includes(n)) entries=[[n,3,true]];
  else if (key==='thinking') entries=mix(thinking.map(group=>mix(group)[0])).map(id=>[id,3,true]);
  else if (key==='plus') entries=[...mix(reasoning).slice(0,3),...mix(problems).slice(0,3)].map(id=>[id,4]);
  else if (key==='mix') {
    const core=chapters.map((_,i)=>mix(chapterIds(i+1))[0]);
    entries=mix([...core,...mix(ids.filter(id=>!core.includes(id))).slice(0,2)]).map((id,i)=>[id,2+i%2]);
  } else if (key==='review') {
    const queue=due(stats);
    const pos=queue.indexOf(requestedTopic);
    if (pos>0) queue.unshift(...queue.splice(pos,1));
    entries=queue.slice(0,6).map(id=>stats[id].reviewSolo ? [id,3,true] : [id,stats[id].level]);
  } else if (key==='chapter') entries=mix(chapterIds(level)).map(id=>[id,3,true]);
  else return null;
  const items=[];
  for(const [id,l,solo] of entries) {
    items.push(variant(id,l,[...old,...recentItems(stats,id),...items],solo));
  }
  return items.length ? {route,items,started:0,updated:Date.now()} : null;
}
function validValue(s,v) {
  return s.kind==='order' ? Array.isArray(v) && new Set(v).size===v.length && v.every(x=>s.choices.includes(x)) :
    typeof v==='string' && v.length<=500 && (s.kind!=='choice'||s.choices.includes(v));
}
function correct(item) {
  const steps=task(item).steps;
  return !item.help && !item.scaffolded && !item.hint && !item.reveal && !item.hintSteps?.length && !item.revealSteps?.length &&
    !item.wrong.some(Boolean) && steps.every((s,i)=>item.answers[i]!=null && !L.diagnose(s,item.answers[i]));
}
function validPlan(mode,n,items,extra) {
  if ((extra!=null && typeof extra!=='boolean') || (extra && !ids.includes(mode))) return false;
  if (items.some(i=>!i || !ids.includes(i.id) || !isLevel(i.level) || !isSeed(i.seed) ||
      (i.solo!=null && typeof i.solo!=='boolean') || (i.solo && i.level!==3))) return false;
  if (ids.includes(mode)) return items.length===(extra?6:3) &&
    items.every(x=>x.id===mode && x.level===Number(n) && !x.solo);
  if (new Set(items.map(x=>x.id)).size!==items.length) return false;
  if (mode==='solo') return items.length===1 && items[0].id===n && items[0].solo;
  if (mode==='review') return items.length<=6;
  const guided=items.every((x,i)=>!x.solo && x.level===2+i%2);
  if (mode==='mix') return items.length===6 && guided;
  if (mode==='thinking') return items.length===thinking.length && items.every(x=>x.solo) &&
    thinking.every(group=>items.some(x=>group.includes(x.id)));
  if (mode==='plus') return items.length===6 && items.every((x,i)=>!x.solo && x.level===4 &&
    (i<3?reasoning:problems).includes(x.id));
  if (mode!=='chapter') return false;
  // Older chapter attempts kept their original guided steps and grading.
  const group=chapterIds(Number(n));
  return group.length===items.length && items.every(x=>group.includes(x.id)) &&
    (guided || items.every(x=>x.solo));
}
const copyValue = v => Array.isArray(v)?v.slice():v;
function restore(run) {
  if (!run || typeof run.route!=='string' || !routePattern.test(run.route) ||
      !Array.isArray(run.items) || !run.items.length || run.items.length>16) return null;
  const [mode,n]=run.route.split('/'), test=mode==='chapter';
  if (!validPlan(mode,n,run.items,run.extra)) return null;
  try {
    let pending=false;
    const items=run.items.map(raw=>{
      const {id,level,seed,answers,wrong}=raw;
      const {steps}=task(raw);
      if (!Array.isArray(answers) || !Array.isArray(wrong) || answers.length>steps.length ||
          (pending && answers.length) || !answers.every((v,i)=>validValue(steps[i],v) &&
            (test || !L.diagnose(steps[i],v)))) throw Error('Invalid practice answers');
      const indices = a => Array.isArray(a) ? [...new Set(a.filter(i=>Number.isInteger(i) && i>=0 &&
        i<steps.length && i<=answers.length))] : [];
      const hintSteps=indices(raw.hintSteps), revealSteps=indices(raw.revealSteps);
      if (test && (raw.help || raw.scaffolded || raw.hint || raw.reveal || wrong.some(Boolean) ||
          raw.hintSteps?.length || raw.revealSteps?.length || raw.lastError)) throw Error('Invalid chapter attempt');
      const step=steps[answers.length];
      pending=!!step;
      const item={id,level,seed,answers:answers.map(copyValue),
        wrong:steps.map((s,i)=>validValue(s,wrong[i])?copyValue(wrong[i]):null),
        help:!!(raw.help||raw.hint||raw.reveal||hintSteps.length||revealSteps.length),
        hint:!!(step && raw.hint), reveal:!!(step && raw.reveal),hintSteps,revealSteps};
      if (raw.solo) item.solo=true;
      if (raw.scaffolded===true) item.scaffolded=item.help=true;
      if (typeof raw.scratch==='string' && /^[012]{0,80}$/.test(raw.scratch)) item.scratch=raw.scratch;
      if (typeof raw.note==='string') item.note=raw.note.slice(0,1200);
      if (step && validValue(step,raw.draft)) item.draft=copyValue(raw.draft);
      if (step && validValue(step,raw.lastError) && L.diagnose(step,raw.lastError)) {
        item.lastError=copyValue(raw.lastError);
        item.wrong[answers.length] ||= copyValue(raw.lastError);
      }
      if (!step && count(raw.submittedDay)) item.submittedDay=Math.min(day(),raw.submittedDay);
      return item;
    });
    return {route:run.route,items,extra:!!run.extra,started:timestamp(run.started),updated:timestamp(run.updated)};
  } catch { return null; }
}
Object.assign(L,{topics,ids,chapters,levels,plusTopics:[...reasoning,...problems],day,progress,record,struggle,mastered,due,task,signature,variant,plan,correct,restore});
})();
