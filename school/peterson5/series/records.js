// A version-one run remains readable without a migration or a second copy of the bank.
(function(){
'use strict';
const L=globalThis.P5Lab;
if (!L?.restore || !L.ids.every(id=>L.soloBank.has(id))) return;
const key='mathexam.peterson5.series.v1';
const empty=()=>({stats:{},runs:{},scores:{},history:[],recovery:[]});
const attempted=x=>!!(x.answers.length||x.wrong.some(Boolean)||x.help||x.scratch||x.note?.trim()||x.draft?.length);
const touched=r=>r.items.some(attempted);
const completed=x=>x.answers.length===L.task(x).steps.length;
const finished=r=>r.items.every(completed);
const newest=(a,b)=>(b.updated||0)-(a.updated||0);
// Compare restored records on both sides. A live run may have wrong=[] instead
// of [null, ...] or omit default false flags. Timestamps alone aren't new work.
const fingerprint=r=>JSON.stringify([r.route,r.items]);
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const sameProblem=(x,y)=>y && x.id===y.id && x.level===y.level && x.seed===y.seed && !!x.solo===!!y.solo;
function includesWork(next,old) {
  if (!sameProblem(old,next)) return false;
  // Two children can finish the same seed differently from the same download.
  // A submitted result cannot acquire a hint, a correction or a new answer.
  if (old.answers.length && completed(old)) {
    return equal({...old,submittedDay:null},{...next,submittedDay:null});
  }
  if (old.note && old.note!==next.note || old.scratch && old.scratch!==next.scratch) return false;
  if (old.help && !next.help || old.scaffolded && !next.scaffolded) return false;
  if (old.hintSteps.some(i=>!next.hintSteps.includes(i)) || old.revealSteps.some(i=>!next.revealSteps.includes(i))) return false;
  if (old.wrong.some((v,i)=>v && !equal(v,next.wrong[i]))) return false;
  if (!old.answers.every((v,i)=>equal(v,next.answers[i]))) return false;
  // A draft can become the next submitted answer on a second device.
  return !old.draft?.length || equal(old.draft,next.answers[old.answers.length]??next.draft);
}
function continues(next,old) {
  return next.route===old.route && touched(old) && (!finished(old) || finished(next)) &&
    old.items.every((x,i)=>!attempted(x) || includesWork(next.items[i],x));
}
function unpack(raw) {
  const data=empty();
  data.stats=L.progress(raw?.stats);
  // Incompatible attempts have no effect on scores. Keep the original objects
  // available in the download so a damaged variant cannot erase pupils' notes.
  if (Array.isArray(raw?.recovery)) data.recovery=raw.recovery.slice();
  function read(entry,archive) {
    let run=null;
    try { run=L.restore(entry); } catch { /* isolate a damaged entry */ }
    if (!run) {data.recovery.push(entry);return;}
    if (archive || data.runs[run.route]) data.history.push(run);
    else data.runs[run.route]=run;
  }
  if (Array.isArray(raw?.history)) for (const entry of raw.history) read(entry,true);
  for (const entry of Object.values(raw?.runs||{})) read(entry,false);
  for (let i=1;i<=4;i++) {
    const route='chapter/'+i, run=data.runs[route], s=raw?.scores?.[i];
    if (run && finished(run)) {
      data.scores[i]={score:run.items.filter(L.correct).length,total:run.items.length};
    } else if (s && Number.isInteger(s.score) && s.score>=0 && s.score<=s.total &&
      s.total===L.topics.filter(t=>t.chapter===L.chapters[i-1]).length &&
      !data.recovery.some(r=>r?.route===route)) {
      // Older saves kept only the previous mark after starting a new test.
      data.scores[i]={score:s.score,total:s.total};
    }
  }
  return data;
}
let previous=null,available=true;
function warn(text) {
  const node=document.getElementById('storage-warning');
  if (node) {node.hidden=false;node.textContent=text;}
}
function offline() {
  available=false;
  warn('Тренировки доступны в этой вкладке. Сохранить их в браузере не удалось. Скачай результаты перед закрытием страницы.');
}
function load() {
  try {
    previous=localStorage.getItem(key);
    if (!previous) return empty();
    let raw;
    try { raw=JSON.parse(previous); }
    catch {
      localStorage.setItem(key+'.backup',previous);
      warn('Старую запись тренировок не удалось прочитать. Сохранили её копию для восстановления.');
      const blank=empty();
      blank.recovery=[previous];
      return blank;
    }
    const result=unpack(raw);
    if (result.recovery.length) warn('Некоторые сохранённые серии не открылись. Их исходные записи останутся в выгрузке результатов.');
    return result;
  } catch { offline();return empty(); }
}
let data=load();
function fresh() {
  try {
    if (available && previous!==localStorage.getItem(key)) {data=load();return false;}
  } catch {offline();}
  return true;
}
function save() {
  if (!available) return;
  try {
    const next=JSON.stringify(data);
    localStorage.setItem(key,next);
    previous=next;
  } catch {offline();}
}
function importStats(before,incoming,blocked) {
  // Never sum snapshots. A continuation can replace an aggregate only when
  // its source records cover the work that this device already counted.
  const source=new Map(), covered=new Set();
  const ref=(run,i,x)=>[run.route,i,x.id,x.seed].join(':');
  for (const run of [...incoming.history,...Object.values(incoming.runs)]) {
    run.items.forEach((x,i)=>{
      const key=ref(run,i,x);
      if (!source.has(key)) source.set(key,[]);
      source.get(key).push(x);
    });
  }
  for (const run of [...before.history,...Object.values(before.runs)]) {
    run.items.forEach((x,i)=>{
      const old=before.stats[x.id], next=incoming.stats[x.id];
      if (!old || !next || equal(old,next) || !(x.help || x.wrong.some(Boolean) || completed(x))) return;
      const matches=source.get(ref(run,i,x));
      if (matches?.some(y=>includesWork(y,x))) covered.add(x.id);
      else blocked.add(x.id);
    });
  }
  for (const [id,s] of Object.entries(incoming.stats)) {
    if (blocked.has(id)) continue;
    const local=before.stats[id];
    if (!local) {data.stats[id]=s;continue;}
    if (equal(local,s)) continue;
    const advanced=s.total>local.total || (s.total===local.total && s.struggling && !local.struggling);
    if (advanced && covered.has(id) && s.independent>=local.independent && s.solo.total>=local.solo.total &&
        s.solo.independent>=local.solo.independent) data.stats[id]=s;
    else blocked.add(id);
  }
}
function importState(input) {
  fresh();
  const before=unpack(data), incoming=unpack(input);
  const seen=new Set(before.history.map(fingerprint)), blocked=new Set();
  const active={...before.runs};
  const archive=[...incoming.history];
  for (const [route,run] of Object.entries(incoming.runs)) {
    const local=before.runs[route];
    if (local && continues(local,run)) continue;
    // If a later export has already archived this exact attempt, its new
    // active variant can safely replace the old one. Keep the archive below.
    if (!local || !touched(local) || continues(run,local) || incoming.history.some(r=>continues(r,local) && finished(r))) {
      if (seen.has(fingerprint(run))) continue;
      data.runs[route]=active[route]=run;
    } else {
      if (touched(run)) archive.push(run);
      // A chapter is scored as one unit. Keep all its pending topics local
      // so resuming a conflicting test cannot count the same answers twice.
      if (touched(run) || incoming.history.some(r=>r.route===route)) {
        for (const x of local.items) blocked.add(x.id);
      }
    }
  }
  for (const [n,score] of Object.entries(incoming.scores)) {
    const route='chapter/'+n;
    if (incoming.runs[route] && incoming.runs[route]===active[route]) data.scores[n]=score;
    else if (!incoming.runs[route]) data.scores[n] ||= score;
  }
  importStats(before,incoming,blocked);
  for (const run of Object.values(active)) seen.add(fingerprint(run));
  for (const run of archive) {
    const id=fingerprint(run);
    if (touched(run) && !seen.has(id)) {data.history.push(run);seen.add(id);}
  }
  const recovery=new Set(data.recovery.map(v=>JSON.stringify(v)));
  for (const entry of incoming.recovery) {
    const id=JSON.stringify(entry);
    if (!recovery.has(id)) {data.recovery.push(entry);recovery.add(id);}
  }
  if (data.recovery.length) warn('Часть записей сохранена отдельно в файле результатов. Их баллы не начислены.');
  save();
  return {conflicts:blocked.size};
}
function past() {
  // Most recent first in the interface, most recent last for variant selection.
  return [...data.history,...Object.values(data.runs)].sort((a,b)=>newest(b,a)).flatMap(r=>r.items);
}
Object.assign(L,{storageKey:key,importState,exportState:()=>{fresh();return data;},
  records:{fresh,save,attempted,touched,completed,finished,newest,past,current:()=>data}});
})();
