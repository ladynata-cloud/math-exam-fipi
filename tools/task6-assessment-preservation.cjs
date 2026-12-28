'use strict';
// Exact inverse of the guided-assessment changes against 0d367a385cc8e8457f59ab9be097852c853972d5.
// Pin both sides. Never import the historical bank as a replacement for live code.
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const hash=text=>createHash('sha256').update(text,'utf8').digest('hex');
function reverseExact(text,changes){
  for(const [current,previous] of changes){
    assert.equal(text.split(current).length,2,'Expected one exact task 6 assessment change');
    text=text.replace(current,()=>previous);
  }
  return text;
}
const engineChanges=[
  ["  supported:'◇ решено с помощью',\n",
   ""],
  ["// Seeing the current solution path affects only the next assessment of this task.\n// Keep it separate from marks so that opening help cannot grade an answer.\nconst guidedTasks=new Set();\nfunction restoreGuidance(ids,expected){\n  if(window.OgeCourseSharedMode||window.MathExamBookEdition||!Array.isArray(ids)||ids.length>expected.length)return;\n  for(const id of ids)if(expected.includes(id))guidedTasks.add(id);\n}\nfunction rememberGuidance(){\n  const id=order[pos],record=currentRecord();\n  if(window.OgeCourseSharedMode||window.MathExamBookEdition||!Number.isInteger(id)||\n      guidedTasks.has(id)||isIndependent(record.status)||record.answerWasRevealed)return;\n  guidedTasks.add(id);\n  saveProgress();\n}\n",
   ""],
  ["  try{localStorage.setItem(PROGRESS_KEY,JSON.stringify({v:1,cat,order,pos,shuffle,records,streak,guided:[...guidedTasks]}));}catch(e){}\n",
   "  try{localStorage.setItem(PROGRESS_KEY,JSON.stringify({v:1,cat,order,pos,shuffle,records,streak}));}catch(e){}\n"],
  ["      if(value.status!==null&&!['solved-first','solved-retry','supported','revealed','skipped'].includes(value.status))continue;\n",
   "      if(value.status!==null&&!['solved-first','solved-retry','revealed','skipped'].includes(value.status))continue;\n"],
  ["    restoreGuidance(saved.guided,expected);\n",
   ""],
  ["  }else if(kind==='correct'||kind==='guided-correct'){\n    if(!isIndependent(next.status)&&next.status!=='supported'){\n",
   "  }else if(kind==='correct'){\n    if(!isIndependent(next.status)){\n"],
  ["      else if(kind==='guided-correct'){ next.status='supported'; resetStreak=true; }\n",
   ""],
  ["    if(!isIndependent(next.status)&&next.status!=='supported') next.status='revealed';\n",
   "    if(!isIndependent(next.status)) next.status='revealed';\n"],
  ["    if(!isIndependent(next.status)&&next.status!=='revealed'&&next.status!=='supported') next.status='skipped';\n",
   "    if(!isIndependent(next.status)&&next.status!=='revealed') next.status='skipped';\n"],
  ["  const result={first:0,retry:0,supported:0,revealed:0,skipped:0,unseen:0,independent:0,total:taskOrder.length};\n",
   "  const result={first:0,retry:0,revealed:0,skipped:0,unseen:0,independent:0,total:taskOrder.length};\n"],
  ["    else if(status==='supported') result.supported++;\n",
   ""],
  ["  guidedTasks.clear();\n",
   ""],
  ["  if(!window.OgeCourseSharedMode&&!window.MathExamBookEdition&&!isIndependent(record.status)&&!record.answerWasRevealed){\n    const note=document.createElement('p');note.className='hint';\n    note.textContent='Верный ответ на этот пример отметим «с помощью». Следующий пример можно решить самостоятельно.';\n    $('hintPanel').prepend(note);\n  }\n",
   ""],
  ["  rememberGuidance();\n",
   ""],
  ["    const result=applyCurrent(guidedTasks.has(order[pos])?'guided-correct':'correct');\n",
   "    const result=applyCurrent('correct');\n"],
  ["    else if(result.record.status==='supported')showMessage('Верно! Решено с помощью. Попробуй новый пример самостоятельно.',true);\n",
   ""],
  ["  $('counter').textContent='самостоятельно '+count.independent+' · с помощью '+count.supported+' · ответ показан '+count.revealed+' · пропущено '+count.skipped+' · из '+count.total;\n",
   "  $('counter').textContent='самостоятельно '+count.independent+' · ответ показан '+count.revealed+' · пропущено '+count.skipped+' · из '+count.total;\n"],
  ["    '<span>◇ с помощью: <b class=\"state-supported\">'+count.supported+'</b></span>'+\n",
   ""],
  ["    dot.className='dot '+({'solved-first':'g','solved-retry':'y',supported:'h',revealed:'r',skipped:'s'}[status]||'')+(index===pos?' cur':'');\n",
   "    dot.className='dot '+({'solved-first':'g','solved-retry':'y',revealed:'r',skipped:'s'}[status]||'')+(index===pos?' cur':'');\n"],
  ["    '<p>✓ с первой: '+count.first+' · ↻ после ошибок: '+count.retry+' · ◇ с помощью: '+count.supported+' · 👁 ответ показан: '+count.revealed+' · — пропущено: '+count.skipped+' · ○ ещё не пройдено: '+count.unseen+'.</p>'+\n",
   "    '<p>✓ с первой: '+count.first+' · ↻ после ошибок: '+count.retry+' · 👁 ответ показан: '+count.revealed+' · — пропущено: '+count.skipped+' · ○ ещё не пройдено: '+count.unseen+'.</p>'+\n"]
];
function restoreTask6Scoring(script){
  assert.equal(hash(script),'9a4608b88ed4b9be2fbf775e1129cc40b0dad28d902d9a2f75fe21c7f740bf9c','Current task 6 scoring engine');
  const previous=reverseExact(script,engineChanges);
  assert.equal(hash(previous),'81b0ad960a4c1ac3b67e5583c298f16eb80595aef37a3fb3729c8aedfb425146','Preserved pre-scoring engine');
  return previous;
}
function restoreTask6Page(html){
  const blocks=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.equal(blocks.length,1,'One task 6 inline engine');
  const oldEngine=restoreTask6Scoring(blocks[0][1]);
  return reverseExact(html,[
    [blocks[0][1],oldEngine],
    ['.dot.h{background:#4367a5}',''],
    ['↻ после ошибок · ◇ с помощью · 👁','↻ после ошибок · 👁']
  ]);
}
const returnChanges=[
  ["      link.addEventListener('click',event=>{\n",
   "      if(!online)continue;\n      link.addEventListener('click',event=>{\n"],
  ["        // An intentional detour from this exercise counts as help, even when\n        // the pupil did not expand its step-by-step panel.\n        if(typeof rememberGuidance==='function')rememberGuidance();\n        if(!online)return;\n",
   ""],
  ["        const guided=typeof guidedTasks==='undefined'?[]:[...guidedTasks];\n        const resumable=Number.isInteger(task)&&writeTab(returnKey,{cat,order,pos,shuffle,records,streak,guided,hint:captureHint(task)});\n",
   "        const resumable=Number.isInteger(task)&&writeTab(returnKey,{cat,order,pos,shuffle,records,streak,hint:captureHint(task)});\n"],
  ["    if(typeof restoreGuidance==='function'){\n      if(cat!==saved.cat)guidedTasks.clear();\n      restoreGuidance(saved.guided,expected);\n    }\n",
   ""],
  ["    // A previous page version may have captured the steps but no guidance list.\n    if(typeof restoreGuidance==='function'&&(session.open||session.index>0))restoreGuidance([order[pos]],order);\n",
   ""]
];
function restoreTask6Return(script){
  // Undo only the reviewed public navigation and draft-feedback block.
  // The original scoring inverse below still requires its entire input.
  assert.equal(hash(script),'1d48bc02cd1368f9a06e3b7a009f8adf4efaf37a9b764e95bed3dbf87dded1cb','Current task 6 fraction return');
  const start=script.indexOf('    const practice=!window.MathExamLearning?.managed&&');
  const end=script.indexOf('      const route=new URL(link.getAttribute(');
  assert(start>=0&&end>start,'Expected task 6 public return block');
  script=script.slice(0,start)+`    for(const link of document.querySelectorAll('#settings aside[aria-label="Повторить дроби"] a')){\n`+script.slice(end);
  assert.equal(hash(script),'1decb227fc0fc1a809f6e73005d5c4adf3985f6983efaab6f7afb9df7a59cb55','Current task 6 support return');
  const previous=reverseExact(script,returnChanges);
  assert.equal(hash(previous),'85cdde870d07478670ac02f0d5e345d4eba7f5ee721d578f834481d0783973e8','Preserved pre-scoring support return');
  return previous;
}
module.exports={restoreTask6Scoring,restoreTask6Page,restoreTask6Return};
