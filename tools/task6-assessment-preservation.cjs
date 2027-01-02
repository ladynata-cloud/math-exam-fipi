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
// Gemini review, 2027-01-01: only the exact opt-in notation and sign feedback
// projection is reversible. The previous complete assessment and mathematical
// pins are deliberately kept, not updated to a new unexplained digest.
const answerFormatChanges=Object.freeze([
  [
    "$('shuffle').onchange=event=>{shuffle=event.target.checked;startSet();};\nsetupExamFormat();\n",
    "$('shuffle').onchange=event=>{shuffle=event.target.checked;startSet();};\n"
  ],
  [
    "applyCurrent('wrong');showMessage(answerMismatch(task,parsed.value),false);",
    "applyCurrent('wrong');showMessage('Пока неверно. Проверь знак, порядок действий и сокращение дроби.',false);"
  ],
  [
    "  if(eqFrac(parsed.value,task.n,task.mode==='numerator'?1:task.d)){\n    const formatIssue=answerFormatIssue(task,input.value);\n    if(formatIssue){showMessage(formatIssue,null);saveProgress();input.select();return;}\n",
    "  if(eqFrac(parsed.value,task.n,task.mode==='numerator'?1:task.d)){\n"
  ],
  [
    "  const mark=$('mark');mark.className='mark'+(ok===null?'':ok?' ok':' bad');",
    "  const mark=$('mark');mark.className='mark '+(ok?'ok':'bad');"
  ],
  [
    "if(!eqFrac(parsed.value,step.expected[0],step.expected[1])){feedback.textContent=oppositeValue(parsed.value,step.expected[0],step.expected[1])?'Число по модулю верно. Проверь знак на этом шаге.':'Пока не сходится. Попробуй ещё раз или открой помощь с этим шагом.';",
    "if(!eqFrac(parsed.value,step.expected[0],step.expected[1])){feedback.textContent='Пока не сходится. Попробуй ещё раз или открой помощь с этим шагом.';"
  ],
  [
    "'<p class=\"hint'+(!examFormatActive()&&!special&&task.term?' sr-only':'')+'\"",
    "'<p class=\"hint'+(!special&&task.term?' sr-only':'')+'\""
  ],
  [
    "  const format=answerFormatText(task);",
    "  const format=special?'Введите числитель.':!task.term?'Введите точный ответ дробью через /, без округления.':'Можно ввести целое число, десятичную дробь или обыкновенную дробь через /.';"
  ],
  [
    "function eqFrac(u,n,d){ return u[0]*BigInt(d)===BigInt(n)*u[1]; }\nfunction oppositeValue(value,n,d){\n  return BigInt(n)!==0n && eqFrac(value,-BigInt(n),d);\n}\nfunction answerMismatch(task,value){\n  const numerator=task.mode==='numerator';\n  if(oppositeValue(value,task.n,numerator?1:task.d)){\n    return numerator?'Числитель по модулю верен. Проверь знак числителя несократимой дроби.':'Число по модулю верно. Проверь знак результата: какое действие и какой порядок чисел стоят в выражении?';\n  }\n  if(numerator&&eqFrac(value,task.n,task.d))return 'Значение выражения верно. В ответ запиши только числитель несократимой дроби.';\n  return 'Пока неверно. Проверь знак и порядок действий. Если нужно, открой пошаговую подсказку.';\n}\nfunction examFormatActive(){return examNotation&&!window.OgeCourseSharedMode&&!window.MathExamBookEdition;}\nfunction answerFormatText(task){\n  if(examFormatActive()){\n    if(task.mode==='numerator')return 'Формат бланка: запиши только числитель — целое число.';\n    if(task.term)return 'Формат бланка: запиши целое число или конечную десятичную дробь (через запятую или точку).';\n    return 'Это учебный пример вне формата бланка: введи точную обыкновенную дробь через /, без округления.';\n  }\n  return task.mode==='numerator'?'Введите числитель.':!task.term?'Введите точный ответ дробью через /, без округления.':'Можно ввести целое число, десятичную дробь или обыкновенную дробь через /.';\n}\nfunction answerFormatIssue(task,raw){\n  // This check runs only after the exact mathematical comparison succeeded.\n  if(!examFormatActive())return '';\n  if(task.mode==='numerator'&&!/^-?\\d+$/.test(String(raw).trim().replace(/\\u2212/g,'-')))return 'Значение верно. Для ответа запиши числитель целым числом, без дробной или десятичной записи.';\n  if(task.mode!=='numerator'&&task.term&&String(raw).includes('/'))return 'Значение верно. Для бланка ОГЭ запиши это же число целым числом или конечной десятичной дробью.';\n  return '';\n}\nfunction setupExamFormat(){\n  if(window.OgeCourseSharedMode||window.MathExamBookEdition)return;\n  const label=document.createElement('label');label.className='toggle';label.id='examFormatOption';\n  const option=document.createElement('input');option.type='checkbox';option.id='examFormat';\n  const caption=document.createElement('span');caption.textContent='Тренировать формат бланка ОГЭ (до обновления страницы)';\n  label.appendChild(option);label.appendChild(caption);\n  const settings=$('settings');\n  if(settings.insertBefore)settings.insertBefore(label,$('sessionNote'));else settings.appendChild(label);\n  option.onchange=()=>{\n    examNotation=option.checked;\n    const task=TASKS[order[pos]],hint=$('formatHint');\n    if(!task||!hint)return;\n    hint.textContent=answerFormatText(task);\n    hint.className='hint'+(!examFormatActive()&&task.mode!=='numerator'&&task.term?' sr-only':'');\n  };\n}\n",
    "function eqFrac(u,n,d){ return u[0]*BigInt(d)===BigInt(n)*u[1]; }\n"
  ],
  [
    "let hintSessions={};\nlet examNotation=false;\n",
    "let hintSessions={};\n"
  ]
]);
// Only reverse the verified lesson adapter. Keep all former engine pins.
function restoreTask6V2Shell(html){
  return reverseExact(html,[
    ["<aside class=\"help\" aria-label=\"Новые примеры с дробями\"><a href=\"/trainers/oge-basics/fraction-common-denominator.html\" target=\"_blank\" rel=\"noopener\">Общий знаменатель</a><a href=\"/trainers/oge-basics/decimal-add-subtract.html\" target=\"_blank\" rel=\"noopener\">Сложение и вычитание десятичных дробей</a></aside>\n<details><summary>Смешанные примеры</summary><a href=\"/trainers/drobi-oge-trainer.html#practice=fraction-mixed\" target=\"_blank\" rel=\"noopener\">Обыкновенные дроби</a> · <a href=\"/trainers/drobi-oge-trainer.html#practice=decimal-mixed\" target=\"_blank\" rel=\"noopener\">Десятичные дроби</a></details>", "<aside class=\"help\" aria-label=\"Новые примеры с дробями\"><a href=\"./drobi-oge-trainer.html#practice=fraction-mixed\" target=\"_blank\" rel=\"noopener\">Ещё примеры с обычными дробями →</a><a href=\"./drobi-oge-trainer.html#practice=decimal-mixed\" target=\"_blank\" rel=\"noopener\">Ещё примеры с десятичными дробями →</a></aside>"]
  ]);
}
function restoreTask6V2Engine(script){
  assert.equal(hash(script),'29b027373f9137d8ca4f1381aa695e8826ae24351e382b58fc8e1d0f2bf04484','Current task 6 requested guidance');
  return reverseExact(script,[
    ["  const links=$('card').querySelector?.('a[href*=\"#practice=fraction-mixed\"]')?.closest('details');\n  if(links)document.querySelector('aside[aria-label=\"Новые примеры с дробями\"]')?.after(links);\n", ""],
    ["  const mixed=document.querySelector?.('aside[aria-label=\"Новые примеры с дробями\"] + details') || $('card').querySelector?.('a[href*=\"#practice=fraction-mixed\"]')?.closest('details');\n", ""],
    ["  if(mixed)$('card').append(mixed);\n", ""],
    ["  guidedTasks.add(id);\n  streak=0;\n  saveProgress();\n  if($('stats'))renderStats();", "  guidedTasks.add(id);\n  saveProgress();"],
    ["  if(guidedTasks.has(order[pos])&&oppositeValue(value,task.n,numerator?1:task.d)){", "  if(oppositeValue(value,task.n,numerator?1:task.d)){"],
    ["  return guidedTasks.has(order[pos])?'Пока неверно. Проверь знак и порядок действий. Если нужно, открой пошаговую подсказку.':'Пока неверно. Попробуй ещё раз.';", "  return 'Пока неверно. Проверь знак и порядок действий. Если нужно, открой пошаговую подсказку.';"],
    ["applyCurrent('wrong');showMessage(answerMismatch(task,parsed.value),false);", "applyCurrent('wrong');showMessage(hintSessions[order[pos]]?.open ? answerMismatch(task,parsed.value) : 'Пока неверно. Попробуй ещё раз.',false);"],
    ["/trainers/oge-basics/fraction-common-denominator.html", "./drobi-oge-trainer.html#practice=fraction-mixed"],
    ["/trainers/oge-basics/decimal-add-subtract.html", "./drobi-oge-trainer.html#practice=decimal-mixed"],
    [">Общий знаменатель</a>", ">Ещё примеры с обычными дробями →</a>"],
    ["Сложение и вычитание десятичных дробей", "Ещё примеры с десятичными дробями →"]
  ]);
}
function restoreTask6Neutral(script){
  script=restoreTask6V2Engine(script);
  assert.equal(hash(script),'f0584771d1822bdf8d36b4b683b32a52ba988a18665cbb48bb1874268006a5cb','Current task 6 neutral retry engine');
  return reverseExact(script,[
    ["next.wrongAttempts++;", "next.wrongAttempts++; resetStreak=true;"],
    ["applyCurrent('wrong');showMessage(hintSessions[order[pos]]?.open ? answerMismatch(task,parsed.value) : 'Пока неверно. Попробуй ещё раз.',false);", "applyCurrent('wrong');showMessage(answerMismatch(task,parsed.value),false);"]
  ]);
}
function restoreTask6Lesson(script){
  script=restoreTask6Neutral(script);
  assert.equal(hash(script),'d2fcbdd49e251723ae4649b2cbefc40c6bf3bc150f24da1736781cf03015d8a6','Current task 6 completion engine');
  script=reverseExact(script,[
    [
      "  if(!examFormatActive() || (task.mode!=='numerator' && !task.term)){\n    if(String(raw).includes('/')){\n      const [n,d]=parseInput(raw).value;\n      let a=n<0n?-n:n, b=d<0n?-d:d;\n      while(b)[a,b]=[b,a%b];\n      if(a>1n)return 'Значение верно. Сократи дробь до конца. На какое число делятся и числитель, и знаменатель?';\n    }\n    return '';\n  }",
      "  if(!examFormatActive())return '';"
    ],
    [
      "  if(task6Lesson||window.OgeCourseSharedMode||window.MathExamBookEdition)return;\n  const label=",
      "  if(window.OgeCourseSharedMode||window.MathExamBookEdition)return;\n  const label="
    ],
    [
      "function previewFraction(input,id){\n  const raw=input.value.trim().replace(/\\u2212/g,'-');\n  const parts=raw.match(/^(-?)(\\d+)\\s*\\/\\s*(-?\\d+)$/);\n  // Only the matched digits and optional minus signs enter the fraction.\n  $(id).innerHTML=parts&&parseInput(raw).ok?(parts[1]?'− ':'')+\n    '<span class=\"f\"><span class=\"fn\">'+parts[2]+'</span><span class=\"fd\">'+parts[3].replace('-','−')+'</span></span>':'';\n}",
      "function previewFraction(input,id){const parsed=parseInput(input.value);$(id).innerHTML=input.value.includes('/')&&parsed.ok?Task6Hints.format(parsed.value):'';}"
    ],
    [
      "  const before=currentRecord();\n  if(task.mode==='numerator'&&eqFrac(parsed.value,task.n,task.d)&&task.d!==1){\n    showMessage(answerMismatch(task,parsed.value),null);saveProgress();input.select();return;\n  }\n  if(eqFrac(parsed.value",
      "  const before=currentRecord();\n  if(eqFrac(parsed.value"
    ]
  ]);
  assert.equal(hash(script),'59d3b93e89303a1701321b9c2de9db23fdb966dd6938b4a500668c93140c7044','Current task 6 lesson engine');
  const start=script.indexOf('// The public lesson is temporary.');
  const end=script.indexOf('// Initialize trainer');
  assert(start>=0&&end>start,'Expected isolated task 6 lesson block');
  const previous=reverseExact(script.slice(0,start)+script.slice(end),[
    ["  if(task6Lesson)return;\n",""],
    ["  if(task6Lesson)return false;\n",""],
    ["setupTask6Lesson();\n",""]
  ]);
  assert.equal(hash(previous),'b8fec8df5ac90b8bb6d9ecab248a46b1e2fe556ebefbf6b50ae64c7ba7d5f980','Preserved pre-lesson engine');
  return previous;
}
function restoreTask6AnswerFormat(script){
  script=restoreTask6Lesson(script);
  assert.equal(hash(script),'b8fec8df5ac90b8bb6d9ecab248a46b1e2fe556ebefbf6b50ae64c7ba7d5f980','Current task 6 answer-format engine');
  const previous=reverseExact(script,answerFormatChanges);
  assert.equal(hash(previous),'9a4608b88ed4b9be2fbf775e1129cc40b0dad28d902d9a2f75fe21c7f740bf9c','Preserved pre-format task 6 scoring engine');
  return previous;
}
function restoreTask6Scoring(script){
  script=restoreTask6AnswerFormat(script);
  assert.equal(hash(script),'9a4608b88ed4b9be2fbf775e1129cc40b0dad28d902d9a2f75fe21c7f740bf9c','Current task 6 scoring engine');
  const previous=reverseExact(script,engineChanges);
  assert.equal(hash(previous),'81b0ad960a4c1ac3b67e5583c298f16eb80595aef37a3fb3729c8aedfb425146','Preserved pre-scoring engine');
  return previous;
}
function restoreTask6Page(html){
  html=restoreTask6V2Shell(html);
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
  assert.equal(hash(script),'8b15adc95909fe22fce199b7a7048db9d0dde04b48885dccabdf03ad723a143e','Current task 6 lesson return');
  script=reverseExact(script,[
    ["  const temporary=typeof task6Lesson!=='undefined'&&task6Lesson;\n",""],
    ["    if(temporary)return;\n",""],
    ["    if(temporary)return null;\n",""],
    ["    if(temporary)return false;\n",""]
  ]);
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
module.exports={restoreTask6V2Shell,restoreTask6V2Engine,restoreTask6Neutral,restoreTask6Lesson,restoreTask6Scoring,restoreTask6Page,restoreTask6Return,restoreTask6AnswerFormat};
