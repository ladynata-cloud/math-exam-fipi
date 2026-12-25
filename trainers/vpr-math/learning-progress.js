(function(root){
'use strict';
const reviewDelay=5*24*60*60*1000;
const predictions=['lower','same','higher'];
const modes=['learn','solo'];
const empty=()=>({resume:{},exposed:{},verified:{},practice:{},motion:null});
const positiveTime=value=>Number.isFinite(value)&&value>0&&value<=8640000000000000;
const entries=value=>Object.entries(value||{});

function sanitize(value,routes,tasks){
 const clean=empty();
 if(!value)return clean;
 for(const [route,cursor] of entries(value.resume)){
  if(routes.has(route)&&cursor&&tasks.get(cursor.task)?.lesson.routes.includes(route)&&modes.includes(cursor.mode)&&positiveTime(cursor.at)){
   clean.resume[route]={task:cursor.task,mode:cursor.mode,at:cursor.at};
   if(cursor.mode==='solo'&&cursor.from!==cursor.task&&
      tasks.get(cursor.from)?.lesson===tasks.get(cursor.task).lesson){
    clean.resume[route].from=cursor.from;
   }
  }
 }
 for(const field of ['exposed','verified']){
  for(const [id,at] of entries(value[field]))if(tasks.has(id)&&positiveTime(at))clean[field][id]=at;
 }
 for(const [id,state] of entries(value.practice)){
  if(!tasks.has(id)||!positiveTime(state?.at))continue;
  const saved=root.VPRPractice?.sanitize(id,state);
  if(saved)clean.practice[id]=saved;
 }
 const motion=value.motion;
 if(motion&&predictions.includes(motion.prediction)&&[1,2].includes(motion.stop)&&positiveTime(motion.at)){
  clean.motion={prediction:motion.prediction,stop:motion.stop,at:motion.at};
 }
 return merge(empty(),clean);
}

function merge(progress,incoming){
 for(const [route,cursor] of entries(incoming.resume)){
  if(!progress.resume[route]||cursor.at>progress.resume[route].at)progress.resume[route]=cursor;
 }
 for(const field of ['exposed','verified']){
  for(const [id,at] of entries(incoming[field]))progress[field][id]=Math.min(at,progress[field][id]||at);
 }
 for(const [id,at] of entries(progress.verified)){
  if(progress.exposed[id]&&progress.exposed[id]<=at)delete progress.verified[id];
 }
 for(const [id,state] of entries(incoming.practice)){
  const old=progress.practice[id];
  if(!old){progress.practice[id]=state;continue;}
  // A short check is terminal on success or reveal. A later keystroke in
  // a stale tab must never turn it back into a draft. Keep the first finish
  // and prefer a reveal if the two clocks tie.
  const done=old.shown||old.correct,otherDone=state.shown||state.correct;
  if(done||otherDone){
   if(otherDone&&(!done||state.at<old.at||(state.at===old.at&&state.shown)))progress.practice[id]=state;
   const winner=progress.practice[id],other=winner===state?old:state;
   if(other.at<=winner.at)winner.errors=Math.max(winner.errors,other.errors);
   continue;
  }
  if(state.at>old.at)progress.practice[id]=state;
  progress.practice[id].errors=Math.max(old.errors,state.errors);
 }
 if(incoming.motion&&(!progress.motion||incoming.motion.at>progress.motion.at))progress.motion=incoming.motion;
 return progress;
}

function expose(progress,id,at){
 progress.exposed[id]=Math.min(progress.exposed[id]||at,at);
}

function wasGuided(attempt){
 return !!attempt&&(attempt.plotPoints?.length>0||[attempt.solved,attempt.hints,attempt.shown,attempt.mistakes].some(values=>values.some(Boolean)));
}

function exposed(store,id){
 return !!(store.learning.exposed[id]||store.achievements['learn:'+id]||wasGuided(store.attempts['learn:'+id])||
  Object.values(store.diagnostics).some(session=>session.ids.includes(id)));
}

// Direct links can bypass the short check. In these two pairs the same
// final number can be copied after a completed walkthrough. A later clean
// repeat can clear assisted, but cannot make the answer unfamiliar again.
// Comparing numbers alone would also block unrelated skills.
const sameAnswerPeer=new Map();
for(const [a,b] of [['g7-percent-3','g7-percent-4'],['g8-percent-5','g8-percent-6']]){
 sameAnswerPeer.set(a,b);
 sameAnswerPeer.set(b,a);
}
function familiar(store,id){
 const peer=sameAnswerPeer.get(id);
 return exposed(store,id)||store.errorHistory[id]?.total||store.attempts['solo:'+id]?.mistakes.some(Boolean)||
  !!(peer&&store.achievements['learn:'+peer]);
}

function verify(store,id,at){
 if(!store.achievements['solo:'+id]&&!familiar(store,id))store.learning.verified[id]=at;
}

function sameSkill(a,b){
 const skill=task=>task.skill||(/^g7-process-graphs-[56]$/.test(task.id)?'mean-speed':null);
 const aSkill=skill(a),bSkill=skill(b);
 if(aSkill||bSkill)return !!aSkill&&aSkill===bSkill;
 const group=root.VPRPractice?.group(a.id);
 return !!group&&group===root.VPRPractice.group(b.id);
}

function isFresh(store,task){
 const id=task.id;
 if(store.achievements['solo:'+id]||store.learning.verified[id]||familiar(store,id))return false;
 return modes.every(mode=>{
  const attempt=store.attempts[mode+':'+id];
  return !attempt||(!wasGuided(attempt)&&!attempt.answers.some(v=>v!=='')&&!attempt.notes.trim());
 });
}

function freshTask(store,lesson,source,level){
 const choices=lesson.tasks.filter(task=>task!==source&&(!level||task.level===level)&&isFresh(store,task));
 if(!source)return choices[0];
 const pair=choices.find(task=>sameSkill(task,source));
 if(pair||root.VPRPractice?.group(source.id)?.prompt)return pair;
 return choices.find(task=>task.level===source.level)||choices[0];
}

function topic(store,lesson,now,extra){
 const tasks=extra?[extra,...lesson.tasks]:lesson.tasks;
 const verified=tasks.filter(task=>store.learning.verified[task.id])
  .sort((a,b)=>store.learning.verified[a.id]-store.learning.verified[b.id]);
 if(verified.length){
  const delayedPair=verified.some(first=>verified.some(second=>first!==second&&sameSkill(first,second)&&
   store.learning.verified[second.id]>=store.learning.verified[first.id]+reviewDelay));
  if(delayedPair)return {label:'Подтвердил после паузы'};
  for(const first of verified){
   const due=store.learning.verified[first.id]+reviewDelay;
   const next=now>=due&&tasks.find(task=>task!==first&&sameSkill(first,task)&&isFresh(store,task));
   if(next)return {label:'Пора повторить',next};
  }
  return {label:'Решил новую задачу сам'};
 }
 if(lesson.tasks.some(task=>store.achievements['learn:'+task.id]?.assisted))return {label:'Разобрал с помощью'};
 if(lesson.tasks.some(task=>store.achievements['learn:'+task.id]||store.achievements['solo:'+task.id]))return {label:'Есть пройденные задания'};
 return {label:''};
}

root.VPRLearningProgress={empty,sanitize,merge,expose,verify,wasGuided,freshTask,sameSkill,topic,predictions};
})(typeof window!=='undefined'?window:globalThis);
