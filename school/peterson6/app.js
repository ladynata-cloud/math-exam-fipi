(function () {
  'use strict';
  // A cached v1 wrapper can still request the old asset URLs after a Pages release.
  // Reload only the frame, before personal storage or the board bridge is touched.
  if (location.pathname === '/trainers/peterson6.html' && document.body?.dataset.petersonBoard === 'part1') {
    const frameUrl = new URL(location.href);
    if (!frameUrl.searchParams.has('p6LegacyAssets')) {
      frameUrl.searchParams.set('p6LegacyAssets', '1');
      location.replace(frameUrl.href);
    }
    return;
  }
  const D=window.PetersonCourse, sharedMath=window.PetersonMath, main=document.getElementById('main');
  if(!D||!sharedMath){main.innerHTML='<div class="error-page"><h1>Не все файлы курса загрузились</h1><p>Обновите страницу. Для работы без интернета распакуйте весь архив курса в одну папку.</p></div>';return;}
  // Opt this course into revised steps; other courses keep the shared legacy API.
  const M = {
    ...sharedMath,
    skills: sharedMath.courseEquationSkills || sharedMath.equationSkills || sharedMath.skills,
    generate: (id, seed, level = 1, methodVersion = 2) =>
      sharedMath.generate(id, seed, level, methodVersion),
  };
  const KEY = 'mathexam.peterson6.part1.v1',
    blank = () => ({
      version: 1,
      tasks: {},
      practice: {},
      last: null,
      origin: null,
      models: {},
      ...(!boardSession ? { history: {} } : {}),
    });
  const boardAdapter=window.PetersonBoard;
  const boardSession=boardAdapter&&location.pathname===boardAdapter.path&&document.body?.dataset.petersonBoard===boardAdapter.marker?boardAdapter.create({lessons:D.lessons,math:M,models:window.PetersonModels}):null;
  const privateStorage=!boardSession&&(window.self===window.top||new URLSearchParams(location.search).get('cabinet')==='peterson-helper')&&!['board','room','embed','embedded','groupLesson'].some(k=>new URLSearchParams(location.search).has(k));
  let state=blank(), writable=true, cleanup=null, active=null, helpOpen={};
  const HELP_KEY = KEY + '.help';
  const taskHelp=!boardSession&&(window.self===window.top||new URLSearchParams(location.search).get('cabinet')==='peterson-helper')
  ? window.PetersonTaskHelp?.mount({getTask:assistantTask}) : null;
  if(taskHelp&&new URLSearchParams(location.search).get('cabinet')==='peterson-helper'){
    document.body.classList.add('peterson-cabinet-help');
  }
  function assistantTask(){
 if(!active||active.checking||boardSession)return null;
 const selected=active,t=selected.task,s=ts(t.id);
 const expected=selected.practice?'#practice/'+selected.skill+'/'+selected.level:'#lesson/'+selected.lesson.id+'/'+selected.index;
 if(validRoute(location.hash)!==expected)return null;
 return {id:t.id,title:t.title,condition:t.prompt,hint:t.hint,stepIndex:s.step,complete:s.correct,
  steps:t.steps.map(q=>({title:q.prompt,hint:q.hint,explanation:q.explanation,answer:displayValue(q.answer,q.answerFormat)})),
  explanation:(t.explanation||'')+(t.kind==='manual'?'\nСверь шаги и покажи своё решение учителю.':'\nОтвет: '+displayValue(t.answer,t.answerFormat)),
  onHelp(){if(active!==selected||validRoute(location.hash)!==expected)return false;markAssisted(s);save();return true;}};
}
  let applyingBoardState=false,boardNotifyTimer=null,boardNotify=()=>{},lastBoardSnapshot=null;
  let boardStepFeedback='',boardNumber={part:1,draft:'',submitted:null},renderedRoute=null;
  function boardText(input,max){if(!boardSession)return input.value;input.value=input.value.slice(0,max).replace(/</g,'‹').replace(/>/g,'›');return input.value;}
  function boardLink(){return boardSession||window.self!==window.top?'':'<a class="button quiet board-link" href="'+(location.protocol==='file:'?'https://mathexam.space':'')+'/trainers/trainer-board.html?trainer='+encodeURIComponent('/school/peterson6/'+(location.hash||'#home'))+'">Открыть на доске</a>';}

  const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fractionScalar=String.raw`[−+\-]?(?:\d+(?:[.,]\d+)?[A-Za-zА-Яа-я]?|[A-Za-zА-Яа-я]|□)(?:[²³]|\^\d+)?`;
  const fractionExpression=fractionScalar+String.raw`(?:\s*[+−\-·×*]\s*`+fractionScalar+')*';
  const fractionAtom=String.raw`(?:\(\s*`+fractionExpression+String.raw`\s*\)|`+fractionScalar+')';
  const simpleFractionPattern=new RegExp(String.raw`(?<![\p{L}\p{N}_{}:/])(`+fractionAtom+String.raw`)\s*/\s*(`+fractionAtom+String.raw`)(?![\p{L}\p{N}_{}/])`,'gu');
  function fmt(v) {
    let s = String(v ?? '');
    // Raw slash notation uses a narrow grammar. Explicit fraction fields are escaped before HTML interpolation; no expression is evaluated.
    s=s.replace(/(^|[^\d:}])([−\-]?\d+)\s+(\d+)\s*\/\s*(\d+)(?!\d)/g,(_,p,w,n,d)=>p+'{{mix:'+w+':'+n+':'+d+'}}');
    s=s.replace(simpleFractionPattern,(_,n,d)=>'{{mathfrac:'+n+':'+d+'}}');
    return e(s)
      .replace(
        /\{\{mathfrac:([^{}:]+):([^{}:]+)\}\}/g,
        (_, n, d) =>
          '<span class="fra" aria-label="' +
          n +
          ' делить на ' +
          d +
          '"><span>' +
          n +
          '</span><span>' +
          d +
          '</span></span>',
      )
      .replace(
        /\{\{mix:([−+\-\d]+):(\d+):(\d+)\}\}/g,
        (_, w, n, d) =>
          '<span class="mixed">' +
          w +
          '<span class="fra" aria-label="' +
          n +
          ' делить на ' +
          d +
          '"><span>' +
          n +
          '</span><span>' +
          d +
          '</span></span></span>',
      )
      .replace(
        /\{\{frac:([^{}:\n]+):([^{}:\n]+)\}\}/g,
        (_, n, d) =>
          '<span class="fra" aria-label="' +
          n +
          ' делить на ' +
          d +
          '"><span>' +
          n +
          '</span><span>' +
          d +
          '</span></span>',
      )
      .replace(/\n/g, '<br>');
  }

  const byId=Object.fromEntries(D.lessons.map(l=>[l.id,l])), skills=Object.fromEntries(M.skills.map(s=>[s.id,s])), taskById=Object.fromEntries(D.lessons.flatMap(l=>l.tasks.map(t=>[t.id,t])));

  function record(v){return !!v&&typeof v==='object'&&!Array.isArray(v);}
  function taskSignature(t){return t.prompt+'\u241f'+t.answer+'\u241f'+(t.answerFormat||'');}
  function resolveTask(id, methodVersion = 2) {
    if(Object.prototype.hasOwnProperty.call(taskById,id))return methodVersion===1&&D.legacyTasks?.[id]?D.legacyTasks[id]:taskById[id];
    const m=/^(?:practice|check):([a-z-]+):([123]):(\d+)$/.exec(id);
    if(!m||!skills[m[1]])return null;
    const seed = Number(m[3]);
    if(!Number.isSafeInteger(seed)||seed<1||seed>=1000000)return null;
    try{const t=M.generate(m[1],seed,Number(m[2]),methodVersion);t.id=id;return t;}catch(_){return null;}
  }
const FORMAT_FEEDBACK='Запись пока не распознана. Введи число, например 0,5, дробь 1/2 или смешанное число 2 1/3. Это ещё не математическая попытка.';
function invalidNumber(value,q){return q&&typeof q!=='string'&&!['choice','comparison','manual','instruction'].includes(q.kind)&&!M.parse(value);}
function firstErrorsState(raw,t){
 const out={steps:{}};if(!record(raw))return out;
 function entry(v,q){if(!record(v)||typeof v.value!=='string'||v.value.length>200||!v.value.trim()||!q||typeof q==='string'||q.answer===undefined||q.kind==='manual'||invalidNumber(v.value,q)||check(v.value,q))return null;if(['choice','comparison'].includes(q.kind)&&q.choices&&!q.choices.includes(v.value))return null;return {value:v.value,assisted:v.assisted===true};}
 const final=entry(raw.final,t);if(final)out.final=final;
 if(record(raw.steps))for(const [i,v]of Object.entries(raw.steps)){if(!/^\d{1,2}$/.test(i)||String(Number(i))!==i||Number(i)>=(t.steps||[]).length)continue;const saved=entry(v,t.steps[Number(i)]);if(saved)out.steps[i]=saved;}
 return out;
}
function rememberFirstError(s,q,value,index=null){
 if(boardSession)return;
 const errors=s.firstErrors||(s.firstErrors={steps:{}}),target=index===null?errors:errors.steps,key=index===null?'final':index;
 if(!target[key])target[key]={value:String(value).slice(0,200),assisted:s.assisted===true};
}
function firstErrorsHTML(t,s){
 if(boardSession)return '';
 const errors=s.firstErrors;if(!errors)return '';const rows=[];
 function row(label,saved,current,correct){if(saved)rows.push('<li><strong>'+e(label)+'</strong><p>Первая неверная запись: '+fmt(saved.value)+' · '+(saved.assisted?'с помощью':'без подсказки')+'.</p>'+(correct?'<p>Исправлено: '+fmt(current)+' ✓</p>':'')+'</li>');}
 row('Ответ к задаче',errors.final,s.value,s.correct);for(const [i,saved]of Object.entries(errors.steps||{}))row('Шаг '+(Number(i)+1),saved,s.values[Number(i)],s.step>Number(i));
 return rows.length?'<details class="first-errors"><summary>Первая ошибка и исправление</summary><p class="small">Первая проверенная неверная запись сохраняется отдельно от текущего ответа. Это история работы, а не новая оценка.</p><ul>'+rows.join('')+'</ul></details>':'';
}
  function validRoute(hash){if(typeof hash!=='string')return null;let m=/^#lesson\/(p\d{2})(?:\/(\d+))?$/.exec(hash);if(m&&byId[m[1]]){const i=Number(m[2]||0);return i<byId[m[1]].tasks.length?'#lesson/'+m[1]+'/'+i:null;}m=/^#(?:practice|check)\/([a-z-]+)\/([123])$/.exec(hash);return m&&skills[m[1]]?hash:null;}
  function inquiryState(raw){const out={open:false};if(record(raw)){for(const k of ['draft','first','last','transferDraft','transferFirst','transferLast'])if(typeof raw[k]==='string')out[k]=raw[k].slice(0,200);out.open=raw.open===true;}return out;}
  function sanitizeTask(raw, t) {
    const safe=fresh(t.methodVersion||1);
    if(!record(raw))return safe;
    for(const k of ['value','note','feedback'])if(typeof raw[k]==='string')safe[k]=raw[k].slice(0,15000);
    for(const k of ['guided','assisted','hint'])safe[k]=raw[k]===true;
    safe.attempts=Number.isSafeInteger(raw.attempts)?Math.max(0,Math.min(1000000,raw.attempts)):0;
    safe.values=Array.isArray(raw.values)?raw.values.slice(0,t.steps.length).map(v=>typeof v==='string'?v.slice(0,200):''):[];
    for(const k of ['stepHints','reveals'])if(record(raw[k]))for(const [i,v] of Object.entries(raw[k]))if(/^\d{1,2}$/.test(i)&&Number(i)<t.steps.length&&v===true)safe[k][i]=true;
    if(!boardSession){if(record(raw.inquiry))safe.inquiry=inquiryState(raw.inquiry);safe.firstErrors=firstErrorsState(raw.firstErrors,t);}
    const target=Number.isInteger(raw.step)?Math.max(0,Math.min(t.steps.length,raw.step)):0;
    while(safe.step<target&&check(safe.values[safe.step]||'',t.steps[safe.step]))safe.step++;
    if(t.kind==='manual'){safe.attempts=0;if(safe.value!=='recorded'||!safe.note.trim())safe.value='';}
    safe.correct=t.kind!=='manual'&&raw.correct===true&&check(safe.value,t);
    const help=safe.assisted||!!(safe.inquiry?.open||safe.inquiry?.last)||safe.guided||safe.hint||Object.keys(safe.stepHints).length>0||Object.keys(safe.reveals).length>0||safe.step>0;
    const c=raw.completion,hasCompletion=safe.correct&&record(c)&&Number.isInteger(c.attempts)&&c.attempts>=1&&c.attempts<=1000000&&typeof c.assisted==='boolean';
    if(hasCompletion){safe.attempts=c.attempts;safe.assisted=c.assisted;safe.independent=c.independent===true&&!c.assisted&&c.attempts===1;}else{safe.assisted=help;safe.independent=safe.correct&&raw.independent===true&&!help&&safe.attempts===1;}
    if(safe.correct)safe.completion={attempts:safe.attempts,assisted:safe.assisted,independent:safe.independent};
    if(/^(?:practice|check):/.test(t.id))safe.signature=taskSignature(t);
    return safe;
  }
  function hasPreviousWork(r){return !!(Object.values(r.inquiry||{}).some(Boolean)||r.firstErrors?.final||Object.keys(r.firstErrors?.steps||{}).length||r.value||r.note||r.feedback||r.correct||r.guided||r.assisted||r.hint||r.attempts||r.step||(r.values||[]).some(Boolean)||Object.values(r.stepHints||{}).some(Boolean)||Object.values(r.reveals||{}).some(Boolean));}
  function hadHelpOrAnswer(r){return !!(r.inquiry?.open||r.inquiry?.last||r.assisted||r.guided||r.hint||r.correct||r.attempts||r.step||Object.values(r.stepHints||{}).some(Boolean)||Object.values(r.reveals||{}).some(Boolean));}
  function sanitizeState(raw) {
    if(!record(raw)||raw.version!==1||!record(raw.tasks)||!record(raw.practice))throw Error('Неподдерживаемый формат сохранения.');
    const safe=blank(),seen=new Set();
    function restore(id,r){
  if(!record(r))return null;
  const version=r.methodVersion===undefined?1:r.methodVersion;
  if(![1,2].includes(version))throw Error('Сохранение использует более новую редакцию заданий.');
  const t=resolveTask(id,version);if(!t)return null;
  if(version===2&&t.methodVersion!==2)throw Error('Редакция сохранённой задачи не найдена.');
  const restored=sanitizeTask(r,t);const current=resolveTask(id);return version===1&&current.methodVersion===2&&!hasPreviousWork(restored)?fresh(2):restored;
 }
    for(const [id,taskState] of Object.entries(raw.tasks)){
  const r=restore(id,taskState);if(!r)continue;
  if(r.signature){r.repeated=seen.has(r.signature);seen.add(r.signature);if(r.repeated){r.independent=false;if(r.completion)r.completion.independent=false;}}
  safe.tasks[id]=r;
 }
    if(raw.history!==undefined){
  if(!record(raw.history))throw Error('Повреждена история прежних решений.');
  let total=0;
  for(const [id,entries] of Object.entries(raw.history)){
   if(!Array.isArray(entries)||!resolveTask(id))throw Error('Повреждена история задачи.');
   total+=entries.length;if(total>10000)throw Error('Слишком много записей истории.');
   safe.history[id]=entries.map(r=>{const value=restore(id,r);if(!value)throw Error('Неизвестная запись истории.');return value;});
  }
 }
    for(const [key,p]of Object.entries(raw.practice)){
  const m=/^([a-z-]+):([123])$/.exec(key);
  if(m&&skills[m[1]]&&record(p)&&Number.isSafeInteger(p.seed)&&p.seed>=1&&p.seed<1000000)safe.practice[key]={seed:p.seed};
 }
    for(const [id,entries]of Object.entries(safe.history||{})){const current=safe.tasks[id];if(current?.methodVersion===2&&entries.some(hadHelpOrAnswer)){current.assisted=true;current.independent=false;if(current.completion){current.completion.assisted=true;current.completion.independent=false;}}}
    const historicalSignatures=new Map();
    for(const [id,rows]of Object.entries(safe.history||{}))for(const r of rows)if(r.signature){const ids=historicalSignatures.get(r.signature)||new Set();ids.add(id);historicalSignatures.set(r.signature,ids);}
    for(const [id,r]of Object.entries(safe.tasks))if(r.signature&&[...(historicalSignatures.get(r.signature)||[])].some(other=>other!==id)){r.repeated=true;r.independent=false;if(r.completion)r.completion.independent=false;}
    const last=validRoute(raw.last?.hash);
    if(last)safe.last={hash:last};
    const origin=validRoute(raw.origin?.hash);
    if(origin&&origin.startsWith('#lesson/'))safe.origin={hash:origin,scroll:Number.isFinite(raw.origin.scroll)?Math.max(0,Math.min(10000000,raw.origin.scroll)):0};
    if(record(raw.models))for(const [id,value]of Object.entries(raw.models)){const task=taskById[id],lesson=task&&D.lessons.find(l=>l.tasks.some(t=>t.id===id));if(lesson&&window.PetersonModels?.validateBoardState(lesson,value,task))safe.models[id]=JSON.parse(JSON.stringify(value));}
    return safe;
  }
  function workTask(current){
 if(boardSession)return current;
 const saved=state.tasks[current.id];
 return saved&&(saved.methodVersion||1)<(current.methodVersion||1)?resolveTask(current.id,saved.methodVersion||1):current;
}
  function currentCredit(task){const saved=ts(task.id);return boardSession||(saved.methodVersion||1)===(task.methodVersion||1);}
  function archiveTask(id,saved){
 if(boardSession)return;
 const list=state.history[id]||(state.history[id]=[]),copy=JSON.parse(JSON.stringify(saved));
 if(!list.some(item=>JSON.stringify(item)===JSON.stringify(copy)))list.push(copy);
}
  function startCurrentMethod(){
 if(boardSession||!active)return;
 const id=active.task.id,current=resolveTask(id),previous=ts(id);
 if((current.methodVersion||1)<=(previous.methodVersion||1))return;
 archiveTask(id,previous);
 const next=fresh(current.methodVersion||1);
 if(active.practice){next.signature=taskSignature(current);next.repeated=previous.repeated;}
 next.assisted=hadHelpOrAnswer(previous)||(state.history[id]||[]).some(hadHelpOrAnswer);
 state.tasks[id]=next;active.task=current;save();renderProblem();
}
  function earlierWorkHTML(id){
 if(boardSession)return '';
 const entries=state.history[id]||[];if(!entries.length)return '';
 return '<details class="earlier-work"><summary>Ранее сохранённая работа ('+entries.length+')</summary>'+entries.map((r,n)=>{
  const t=resolveTask(id,r.methodVersion||1);
  return '<section><h3>Работа '+(n+1)+'</h3><p>'+fmt(t.prompt)+'</p><p>'+e(r.correct?(r.independent?'Завершена самостоятельно.':'Завершена с помощью / после попыток.'):'Начатое решение.')+'</p><ol>'+t.steps.slice(0,Math.min(t.steps.length,r.step+1)).map((q,i)=>'<li><strong>'+fmt(q.prompt)+'</strong>'+(r.values[i]?'<p>Твоя запись: '+fmt(r.values[i])+(i<r.step?' ✓':'')+'</p>':'')+(i<r.step||r.reveals[i]?'<p>'+fmt(q.explanation)+'</p>':'')+(r.stepHints[i]?'<p>Была открыта подсказка: '+fmt(q.hint)+'</p>':'')+'</li>').join('')+'</ol>'+(r.value?'<p>Записанный ответ: '+fmt(r.value)+'</p>':'')+(r.note?'<p>Твои заметки: '+fmt(r.note)+'</p>':'')+firstErrorsHTML(t,r)+'</section>';
 }).join('')+'</details>';
}
  function methodNotice(t,s){
 if(boardSession)return '';
 const current=resolveTask(t.id);
 return (current.methodVersion||1)>(s.methodVersion||1)?'<div class="method-notice"><p>Здесь сохранена прежняя работа. Можно продолжить её или открыть разбор через неизвестную. Прежние записи останутся доступны.</p>'+button('Открыть разбор через неизвестную','current-method')+'</div>':'';
}
  function legacySummaryHTML(){
 if(boardSession)return '';
 const prior=new Map();
 for(const [id,r]of Object.entries(state.tasks))if((r.methodVersion||1)<(resolveTask(id)?.methodVersion||1)&&hasPreviousWork(r))prior.set(id,[r]);
 for(const [id,rows]of Object.entries(state.history||{}))for(const r of rows)if((r.methodVersion||1)<(resolveTask(id)?.methodVersion||1)&&hasPreviousWork(r))prior.set(id,[...(prior.get(id)||[]),r]);
 if(!prior.size)return '';
 let completed=0;const links=[];
 for(const [id,rows]of prior){if(rows.some(r=>r.correct))completed++;let hash,label,attributes='';
  if(isGenerated(id)){const [mode,skill,level,seed]=id.split(':');hash='#'+mode+'/'+skill+'/'+level;label=skills[skill].title+' · '+(mode==='check'?'проверка ':'пример ')+seed;attributes=' data-action="saved-practice" data-task="'+e(id)+'"';}
  else {const lesson=D.lessons.find(l=>l.tasks.some(t=>t.id===id)),index=lesson.tasks.findIndex(t=>t.id===id);hash='#lesson/'+lesson.id+'/'+index;label=lesson.title+' · задача '+(index+1);}
  links.push('<li><a href="'+e(hash)+'"'+attributes+'>'+e(label)+'</a> — '+(rows.some(r=>r.correct)?'завершена ранее':'сохранены записи')+'</li>');
 }
 return '<details class="panel section legacy-summary"><summary>Прежняя работа сохранена: '+prior.size+' задач</summary><p>Ранее завершено: '+completed+'. Здесь можно открыть прежние записи. В таблице результатов показано освоение текущих разборов через неизвестную.</p><ul>'+links.join('')+'</ul></details>';
}
  function captureModel(){if(!active?.lesson||!cleanup?.getBoardState)return;const value=cleanup.getBoardState();if(window.PetersonModels.validateBoardState(active.lesson,value,active.task))state.models[active.task.id]=JSON.parse(JSON.stringify(value));}
  function rememberModel(){if(applyingBoardState)return;if(active?.task)markAssisted(ts(active.task.id));captureModel();save();}
  function exposesLessonHelp(panel) {
    if (panel.dataset.lessonHelp !== 'model') return true;
    const model = panel.querySelector('#model');
    return Boolean(model?.childElementCount && !model.querySelector('.pm-experiment[hidden]'));
  }
  function captureLessonHelp() {
    if (!active?.lesson) return;
    const panels = [...main.querySelectorAll('[data-lesson-help]')];
    if (!panels.length) return;
    const taskId = active.task.id;
    if (panels.some(panel => panel.open && exposesLessonHelp(panel))) markAssisted(ts(taskId));
    if (!privateStorage) return;
    const value = Object.fromEntries(panels.map(panel => [panel.dataset.lessonHelp, panel.open]));
    if (JSON.stringify(helpOpen[taskId]) === JSON.stringify(value)) return;
    helpOpen[taskId] = value;
    try { localStorage.setItem(HELP_KEY, JSON.stringify(helpOpen)); } catch (_) {}
  }
  function partOf(lesson){return Number(lesson?.part)||1;}
  function sourceLimit(part){return ({1:497,2:589,3:778})[part]||497;}
  function isGenerated(id){return /^(?:practice|check):/.test(id);}
  function markAssisted(s){if(!s.correct)s.assisted=true;}
  function displayValue(value,form){if(form==='decimal'){try{return M.decimal(value);}catch(_){return String(value);}}const str=String(value??'').trim().replace(/−/g,'-');const mixed=/^([+-]?\d+)\s+(\d+)\s*\/\s*(\d+)$/.exec(str);if(mixed)return '{{mix:'+mixed[1]+':'+mixed[2]+':'+mixed[3]+'}}';const fraction=/^([+-]?\d+)\s*\/\s*(\d+)$/.exec(str);if(fraction)return '{{frac:'+fraction[1]+':'+fraction[2]+'}}';return str;}

  function warn(msg){const el=document.getElementById('storage-warning');el.hidden=false;el.textContent=msg;}
  if(privateStorage)try{const raw=localStorage.getItem(KEY);if(raw)state=sanitizeState(JSON.parse(raw));}catch(err){writable=false;warn('Не удалось прочитать сохранение. Оно не перезаписано. Текущую работу можно скачать в разделе результатов.');}
  if(privateStorage)try{const stored=JSON.parse(localStorage.getItem(HELP_KEY)||'{}');if(record(stored))for(const [id,value]of Object.entries(stored))if(taskById[id]&&record(value)&&typeof value.model==='boolean'&&typeof value.theory==='boolean')helpOpen[id]={model:value.model,theory:value.theory};}catch(_){}
  function save(){if(!privateStorage||!writable)return;try{localStorage.setItem(KEY,JSON.stringify(state));}catch(err){writable=false;warn('Браузер не смог сохранить работу. Продолжайте занятие и скачайте результаты перед закрытием.');}}
  function fresh(methodVersion=1){return {...(!boardSession?{methodVersion,firstErrors:{steps:{}}}:{}),value:'',values:[],step:0,guided:false,assisted:false,hint:false,stepHints:{},reveals:{},attempts:0,correct:false,independent:false,note:'',feedback:'',signature:'',repeated:false,completion:null};}
  function ts(id){if(!state.tasks[id]||typeof state.tasks[id]!=='object')state.tasks[id]=fresh(resolveTask(id)?.methodVersion||1);const s=state.tasks[id];for(const [k,v] of Object.entries(fresh(resolveTask(id)?.methodVersion||1)))if(s[k]===undefined)s[k]=v;return s;}
  function button(text,action,extra='',quiet=false){return '<button type="button" data-action="'+action+'" '+extra+(quiet?' class="quiet"':'')+'>'+text+'</button>';}
  function bindLocalForm(form,onSubmit){
 const buttons=Array.from(form.elements).filter(el=>el.type==='submit');
 const run=(ev,button)=>{
  ev.preventDefault();
  const submitter=button||buttons[0];
  if(!form.isConnected||!main.contains(form)||!submitter||submitter.disabled)return;
  onSubmit();
 };
 form.onsubmit=ev=>run(ev,ev.submitter);
 buttons.forEach(button=>{button.onclick=ev=>run(ev,button);});
 form.onkeydown=ev=>{
  if(ev.key!=='Enter'||ev.isComposing||ev.keyCode===229||ev.target.tagName!=='INPUT'||!['text','number'].includes(ev.target.type))return;
  ev.preventDefault();
  if(!ev.repeat&&!ev.altKey&&!ev.ctrlKey&&!ev.metaKey&&!ev.shiftKey)run(ev);
 };
}
  function go(hash){
    // location.hash updates before its event. Commit the selected exercise now,
    // so an earlier card's answer form cannot act on the new URL.
    if(location.hash!==hash)location.hash=hash;
    route();
  }
  function count(lesson){return lesson.tasks.filter(t=>currentCredit(t)&&ts(t.id).correct).length;}
  function independent(lesson){return lesson.tasks.filter(t=>currentCredit(t)&&ts(t.id).independent).length;}
  function returnBanner(){return state.origin?'<div class="return-banner"><div><strong>Тренируем отдельный навык</strong><br><span class="small">Условие, ответы и шаги исходной задачи сохранены.</span></div>'+button('← Вернуться к задаче','return')+'</div>':'';}
  function skillLinks(ids){return (ids||[]).filter(id=>skills[id]).map(id=>button(e(skills[id].title),'detour','data-skill="'+id+'"',true)).join('');}
  // Search and return focus stay local to this tab, outside saved work and board state.
  const catalogue={text:'',card:''};
  const lastPractice=new Map();
  function bindTopicSearch(){
    const search=document.getElementById('topic-filter');
    if(!search||!main.querySelectorAll)return;
    const cards=[...main.querySelectorAll('.lesson-card[data-topic]')];
    const sections=[...main.querySelectorAll('[data-topic-part]')];
    const normalize=text=>text.toLowerCase().replace(/ё/g,'е');
    function apply(){
      catalogue.text=search.value;
      const terms=normalize(search.value).trim().split(/\s+/).map(word=>word
        .replace(/^процент(ы|а|ов|ах|ами)?$/,'процент')
        .replace(/^дроб(и|ей|ями|ях)$/,'дроб')
        .replace(/^уравнени(е|я|й)$/,'уравнени'));
      let count=0;
      for(const card of cards){
        const l=byId[card.dataset.topic];
        const title=normalize(l.title);
        card.hidden=!terms.every(term=>title.includes(term));
        if(!card.hidden)count++;
      }
      for(const section of sections)section.hidden=!section.querySelector('[data-topic]:not([hidden])');
      document.getElementById('topic-count').textContent=count?'Показано тем: '+count:'Тем с таким названием пока нет. Попробуй одно слово или номер упражнения.';
    }
    search.value=catalogue.text;
    search.oninput=apply;
    apply();
    for(const card of cards)card.onclick=()=>{catalogue.card=card.dataset.topic;};
    const target=cards.find(card=>card.dataset.topic===catalogue.card);
    catalogue.card='';
    if(target)window.requestAnimationFrame(()=>{
      if(!target.isConnected||target.hidden)return;
      target.focus({preventScroll:true});target.scrollIntoView?.({block:'center'});
    });
  }
  function home() {
    const total=D.lessons.reduce((n,l)=>n+l.tasks.length,0),done=D.lessons.reduce((n,l)=>n+count(l),0);
    main.innerHTML = `
<section class="hero"><div><p class="eyebrow">К учебнику Петерсон · 6 класс · части 1–3</p><h1>Разобраться.<br>Потренироваться.<br>Решить самому.</h1><p class="lead">Открой тему или найди номер учебника. Если действие пока не получается, потренируй его отдельно и вернись к своей задаче.</p><div class="row"><a class="button" href="${e(state.last?.hash || '#lesson/p01')}">${state.last ? 'Продолжить занятие' : 'Начать с первой темы'} →</a><a class="button quiet" href="#skills">Тренировка</a><a class="button quiet" href="#diagnostic">С чего начать?</a>${boardLink()}</div></div><div class="hero-art"><span class="eyebrow">Один навык за раз</span><div class="equation">0,3 × <span class="fra"><span>5</span><span>9</span></span> = ?</div><p>Задача → подсказка → отдельная тренировка → новая проверка</p></div></section>
<div class="stats"><div class="stat"><strong>${D.lessons.length}</strong><span>тем учебника</span></div><div class="stat"><strong>${total}</strong><span>учебных заданий</span></div><div class="stat"><strong>${M.skills.length}</strong><span>отдельных тренировок</span></div><div class="stat"><strong>${done}</strong><span>${boardSession ? 'решено на этом уроке' : 'решено в этом браузере'}</span></div></div>
${legacySummaryHTML()}
<section class="panel section"><h2>Занимаешься по учебнику?</h2><form id="number-form" class="number-form"><label for="book-part">Часть<select id="book-part"><option value="1">Часть 1</option><option value="2">Часть 2</option><option value="3">Часть 3</option></select></label><label for="exercise-number">Номер упражнения<input id="exercise-number" type="number" min="1" max="497" required inputmode="numeric"></label><button>Найти тему и разбор</button></form><div id="number-result" class="search-results" aria-live="polite"></div><p class="small">Подробные разборы есть для выбранных упражнений. Номер относится к выбранной части учебника.</p></section>
${boardSession?'':'<label for="topic-filter" class="topic-search">Найти тему во всех трёх частях<input id="topic-filter" type="search" autocomplete="off" placeholder="Проценты, дроби, уравнения"></label><p id="topic-count" role="status" class="small"></p>'}
${[1, 2, 3]
  .map(
    (part) =>
      '<section class="section" data-topic-part><p class="eyebrow">Часть ' +
      part +
      '</p><h2>' +
      {
        1: 'Логика, дроби и проценты',
        2: 'Отношения, пропорции и целые числа',
        3: 'Рациональные числа, геометрия и координаты',
      }[part] +
      '</h2><div class="grid">' +
      D.lessons
        .filter((l) => partOf(l) === part)
        .map(
          (l) =>
            '<a class="lesson-card" data-topic="'+l.id+'" href="#lesson/' +
            l.id +
            '"><span class="lesson-number">' +
            String(l.order).padStart(2, '0') +
            '</span><div><h3>' +
            e(l.title) +
            '</h3><p class="small">С. ' +
            l.page +
            ' · ' +
            l.tasks.length +
            ' заданий</p><p><span class="tag">' +
            count(l) +
            ' / ' +
            l.tasks.length +
            ' решено</span>' +
            (independent(l)
              ? '<span class="tag">' + independent(l) + ' самостоятельно</span>'
              : '') +
            '</p></div></a>',
        )
        .join('') +
      '</div></section>',
  )
  .join('')}
<details class="panel section"><summary>Что входит в курс</summary><p>Курс к учебнику Г. В. Дорофеева и Л. Г. Петерсон, 6 класс, части 1–3, БИНОМ, 2019. Авторские объяснения и модели, отдельная тренировка вычислений и разборы выбранных номеров.</p><p>Авторские примеры отмечены отдельно. Это не решебник каждого номера. Построения и доказательства сохраняются для проверки учителем, без автоматической отметки «решено».</p><p>Прежние ответы и шаги первой части сохраняются. Тренировка не отмечает исходную задачу решённой. Для новой самостоятельной проверки выбери «Проверить себя».</p></details>`;
    const numberInput=document.getElementById('exercise-number'),partInput=document.getElementById('book-part');
    partInput.value=boardNumber.part;
    numberInput.max=sourceLimit(Number(partInput.value));
    partInput.onchange=()=>{boardNumber={part:Number(partInput.value),draft:numberInput.value,submitted:null};numberInput.max=sourceLimit(boardNumber.part);document.getElementById('number-result').textContent='';};
    numberInput.oninput = () => {
      if (!boardSession) return;
      numberInput.value=numberInput.value.replace(/[^0-9]/g,'').slice(0,3);
      boardNumber.draft=numberInput.value;
    };
    bindLocalForm(document.getElementById('number-form'), () => {
      const n=Number(numberInput.value),part=Number(partInput.value);
      boardNumber={part,draft:numberInput.value,submitted:Number.isInteger(n)&&n>=1&&n<=sourceLimit(part)?n:'invalid'};
      findNumber(n, part);
    });
    if(!boardSession){
      bindTopicSearch();
      window.MathExamCourseExamples?.catalogue(main,'peterson6');
    }
  }
  function findNumber(n, part = 1) {
    const r=document.getElementById('number-result');
    if(!Number.isInteger(n)||n<1||n>sourceLimit(part)){r.textContent='Введи целый номер от 1 до '+sourceLimit(part)+'.';return;}
    const index=D.exerciseIndexByPart?.[part]||(part===1?D.exerciseIndex:{}),ref=index?.[n],l=ref&&byId[ref.lesson];
    const exact = {
        303: {
          topic: 'Движение навстречу: скорость сближения, время до встречи и путь',
          route: 'meeting?example=303',
        },
        305: {
          topic: 'Движение в противоположных направлениях: скорости известны «в разах»',
          route: 'ratio?example=305',
        },
      }[n];
    if (part===1 && exact) {
  const inCabinet=!boardSession&&new URLSearchParams(location.search).get('cabinet')==='peterson-helper';
  const href=(location.protocol==='file:'?'https://mathexam.space':'')+'/trainers/maxim-peterson6/'+(inCabinet?'?cabinet=peterson-helper':'')+'#'+exact.route;
  const note=inCabinet?'Разбор откроется здесь. Вернуться к выбору материалов можно кнопкой «Мои материалы».':'Точное условие и разбор по шагам откроются в отдельной вкладке.';
  r.innerHTML='<h3>№ '+n+' · страница '+ref.page+'</h3><p>'+e(exact.topic)+'</p><div class="row"><a class="button" href="'+e(href)+'" target="'+(inCabinet?'_self':'_blank')+'" rel="noopener noreferrer">Разобрать № '+n+' через неизвестную '+(inCabinet?'→':'↗')+'</a></div><p class="small">'+note+'</p>';
  return;
 }
    const matches=ref?.missing?[]:D.lessons.filter(x=>partOf(x)===part).flatMap(x=>x.tasks.map((t,i)=>({t,l:x,i}))).filter(x=>x.t.source?.type==='textbook'&&(Number(String(x.t.source.number||'').match(/\d+/)?.[0])===n||new RegExp('№\\s*'+n+'(?!\\d)').test(x.t.source.reference||'')));
    r.innerHTML='<h3>Часть '+part+' · № '+n+(ref?' · страница '+ref.page:'')+'</h3>'+((ref?.notice||ref?.sourceNotice)?'<p class="source-note">'+e(ref.notice||ref.sourceNotice)+'</p>':'')+(l?'<p>'+e(ref.review?'Блок самопроверки. Повтори связанные темы.':l.title)+'</p>':'')+'<div class="row">'+(l?'<a class="button quiet" href="#lesson/'+l.id+'">Открыть тему</a>':'')+matches.map(x=>'<a class="button quiet" href="#lesson/'+x.l.id+'/'+x.i+'">Разбор '+e(x.t.source.reference)+'</a>').join('')+'</div>'+(matches.length?'':'<p class="small">'+(ref?.missing?'Такого номера в этой части учебника нет. Ориентируйся на соседние номера и страницу.':'Индивидуальный разбор этого номера ещё не включён. Выбери его тему в курсе.')+'</p>')+(l?'<div class="row">'+skillLinks(l.skills)+'</div>':'');
  }
  function skillPage(){main.innerHTML=returnBanner()+'<p class="eyebrow">Вычислительная мастерская</p><h1>Потренируй один навык</h1><p class="lead">Выбери действие. Начни с простых чисел, затем переходи к более сложным. Кнопка «Новый пример» даёт другое задание.</p><div class="skill-grid">'+M.skills.map(s=>'<article class="skill-card"><span class="eyebrow">Практика</span><h2>'+e(s.title)+'</h2><p>'+e(s.description)+'</p><a class="button quiet" href="#practice/'+s.id+'/1">Начать →</a></article>').join('')+'</div>';}
  function lessonView(id, index) {
    const l = byId[id];
    if (!l) return home();
    index=Math.max(0,Math.min(l.tasks.length-1,Number(index)||0));
    const t = workTask(l.tasks[index]),
      next = D.lessons[D.lessons.indexOf(l) + 1];
    active={lesson:l,task:t,index,practice:false,checking:false};
    state.last={hash:'#lesson/'+id+'/'+index};
    save();
    main.innerHTML='<div class="breadcrumb"><a href="#home">← Все темы</a><span>Часть '+partOf(l)+' / '+e(l.chapter)+'</span></div><p class="eyebrow">Тема '+l.order+' · с. '+l.page+' · № '+e(l.sourceRange)+'</p><h1 class="lesson-title">'+e(l.title)+'</h1><div class="lesson-layout"><aside class="side"><details'+(boardSession||(window.matchMedia&&window.matchMedia('(min-width: 901px)').matches)?' open':'')+'><summary>Задачи этой темы</summary><div class="side-list">'+l.tasks.map((q,i)=>'<button type="button" data-action="task" data-index="'+i+'" class="'+(i===index?'current':'')+'" '+(i===index?'aria-current="step"':'')+'><span class="status">'+(ts(q.id).correct?'✓':q.kind==='manual'&&ts(q.id).value==='recorded'?'•':'')+'</span>'+(i+1)+'. '+e(q.title)+'</button>').join('')+'</div></details></aside><div class="content-column"><div id="problem"></div><details class="panel lesson-help inquiry-model" data-lesson-help="model" '+(!boardSession&&helpOpen[t.id]?.model?'open':'')+'><summary>Предсказать и исследовать модель</summary><div id="model" class="model"></div></details><details class="panel lesson-help" data-lesson-help="theory" '+(!boardSession&&helpOpen[t.id]?.theory?'open':'')+'><summary>Коротко о главном · помощь</summary>'+l.theory.map(p=>'<div class="theory-block"><h3>'+e(p.title)+'</h3><p>'+fmt(p.text)+'</p>'+(p.example?'<div class="theory-example">'+fmt(p.example)+'</div>':'')+'</div>').join('')+'</details><div class="navigation">'+(index?button('← Предыдущая','task','data-index="'+(index-1)+'"',true):'<span></span>')+(index<l.tasks.length-1?button('Следующая задача →','task','data-index="'+(index+1)+'"',true):next?'<a class="button quiet" href="#lesson/'+next.id+'">Следующая тема →</a>':'<a class="button" href="#progress">Мои результаты →</a>')+'</div></div></div>';
    if(id==='p55'&&privateStorage&&window.self===window.top){
      const base=(location.protocol==='file:'?'https://mathexam.space':'')+'/trainers/symmetry-6.html?book=peterson&amp;item='+index+'#task-';
      main.querySelector('.lesson-title').insertAdjacentHTML('afterend',
        '<p data-symmetry-lesson>Ещё практика на сетке · <a href="'+base+'2">Отразить фигуру</a> · <a href="'+base+'33">Найти ошибку в отражении</a> · <a href="'+base+'5">Точка и центр</a> · <a href="'+base+'6">Фигура и центр</a></p>');
    }
    renderProblem();
    cleanup=window.PetersonModels?.mount(document.getElementById('model'),l,boardSession?{task:t}:{
      task:t,inquiry:true,state:ts(t.id).inquiry,onChange(value){
        const progress=ts(t.id);
        progress.inquiry=inquiryState(value);
        if(progress.inquiry.open||progress.inquiry.last)markAssisted(progress);
        save();
      }
    });
    const saved=state.models[t.id];
    if(saved&&cleanup?.applyBoardState)cleanup.applyBoardState(saved);
    if(!boardSession)window.MathExamCourseExamples?.mount(
      document.getElementById('problem'),'peterson6',l.id,()=>{markAssisted(ts(t.id));save();}
    );
    captureModel();
    save();
  }
  function nextSeed(id, level) {
    const key = id + ':' + level,
      used = savedSignatures();
    let seed=state.practice[key]?.seed||0;
    for(let i=0;i<5000&&seed<999999;i++){seed++;if(!used.has(taskSignature(M.generate(id,seed,level)))){state.practice[key]={seed};return seed;}}
    return null;
  }
  function startCheck(id,level=1){if(!skills[id])return;level=[1,2,3].includes(Number(level))?Number(level):1;if(active?.lesson){captureModel();state.origin={hash:'#lesson/'+active.lesson.id+'/'+active.index,scroll:window.scrollY};}if(nextSeed(id,level)===null){warn('Новых условий для этого уровня пока нет. Выбери другую сложность.');return;}state.last={hash:'#check/'+id+'/'+level};save();go(state.last.hash);}
  function practiceView(id, level, checking = false) {
    if(!skills[id])return skillPage();
    level=[1,2,3].includes(Number(level))?Number(level):1;
    const key=id+':'+level,hash='#'+(checking?'check':'practice')+'/'+id+'/'+level;
    if(checking&&!applyingBoardState&&state.last?.hash!==hash){if(nextSeed(id,level)===null)return skillPage();}
    let p = state.practice[key];
    if(!p||!Number.isSafeInteger(p.seed))p=state.practice[key]={seed:1};
    let t=M.generate(id,p.seed,level);
    t.id=(checking?'check:':'practice:')+id+':'+level+':'+p.seed;
    t = workTask(t);
    t.signature=taskSignature(t);
    const saved = ts(t.id);
    if(!saved.signature){saved.signature=t.signature;saved.repeated=savedSignatures(t.id).has(t.signature);}
    active={task:t,practice:true,checking,skill:id,level,key};
    if(checking||!state.origin)state.last={hash};
    if(!checking&&!boardSession)lastPractice.set(key,t.id);
    const priorId=lastPractice.get(key);
    const previous=checking&&!boardSession&&(state.tasks[priorId]?priorId:
      Object.keys(state.tasks).reverse().find(k=>k.startsWith('practice:'+key+':')));
    const returnLink='<a class="button quiet" href="#practice/'+id+'/'+level+'"'+
      (previous?' data-action="saved-practice" data-task="'+e(previous)+'"':'')+'>Вернуться к тренировке</a>';
    save();
    main.innerHTML=returnBanner()+'<div class="breadcrumb"><a href="#skills">← Выбрать другой навык</a><a href="#diagnostic">С чего начать?</a></div><p class="eyebrow">'+(checking?'Новая проверка без подсказок':'Отдельная тренировка')+' · пример '+p.seed+'</p><h1 class="lesson-title">'+e(skills[id].title)+'</h1><div class="row"><label for="level">Сложность</label><select id="level" class="level-select"><option value="1">1 · Начинаем с простого</option><option value="2">2 · Закрепляем</option><option value="3">3 · Проверяем себя</option></select><span class="small">Без ограничения времени</span></div><div id="problem" class="section"></div><div class="navigation">'+button(checking?'Другая новая проверка →':'Новый пример →','new')+(checking?returnLink:button('Проверить себя без подсказок','start-check','data-skill="'+id+'" data-level="'+level+'"',true))+(state.origin?button('Вернуться к исходной задаче','return','',true):'')+'</div><p class="small">'+(checking?(boardSession?'Это общая проверка на уроке. Она не записывает личный результат.':'Подсказки здесь закрыты. Старая работа с помощью остаётся в результатах, а это новое условие проверяет самостоятельность.'):'Для самостоятельного результата проверь себя на новом условии после тренировки.')+'</p>';
    document.getElementById('level').value=level;
    document.getElementById('level').onchange=ev=>checking?startCheck(id,Number(ev.target.value)):go('#practice/'+id+'/'+ev.target.value);
    renderProblem();
  }
  function diagnostic(){const basics=boardSession?'#skills':'https://mathexam.space/trainers/oge-basics/';main.innerHTML=returnBanner()+'<p class="eyebrow">С чего начать?</p><h1>Выбери один небольшой шаг</h1><p class="lead">Посмотри последние проверки навыков. Можно потренироваться, проверить себя заново или сразу открыть нужную тему.</p><div class="row"><a class="button quiet" href="'+basics+'">Повторить основы</a><a class="button quiet" href="#home">Вернуться к курсу</a></div><div class="skill-grid">'+M.skills.map(sk=>{const checks=Object.entries(state.tasks).filter(([id])=>id.startsWith('check:'+sk.id+':')),last=checks.at(-1)?.[1],good=last?.correct&&last.attempts===1&&!last.assisted&&!last.repeated;const message=!last?'Проверки пока нет. Можно начать с простого.':good?'Последняя проверка выполнена с первой попытки.':'Здесь полезно повторить действие и попробовать новое условие.';return '<article class="skill-card"><h2>'+e(sk.title)+'</h2><p>'+message+'</p><p class="small">'+e(sk.description)+'</p><div class="row"><a class="button quiet" href="#practice/'+sk.id+'/1">Потренироваться</a>'+button(last?'Проверить заново':'Проверить себя','start-check','data-skill="'+sk.id+'" data-level="1"',true)+'</div></article>';}).join('')+'</div>';}

  function inputNote(target) {
    if(target.kind==='choice')return 'Выбери запись и нажми «Проверить шаг».';
    const f=target.answerFormat;
    return (
      {
        'canonical-decimal': 'Введи десятичную дробь без лишних нулей в конце.',
        decimal: 'Введи десятичную дробь с запятой или точкой.',
        'reduced-fraction': 'Введи несократимую дробь, например 3/4, или целое число.',
        'improper-fraction': 'Введи неправильную дробь, например 7/3.',
        'mixed-number': 'Введи смешанное число с пробелом: 2 1/3.',
        integer: 'Введи целое число.',
      }[f] || 'Можно ввести 3/4, 0,75 или 2 1/3. Единицы измерения не вводи.'
    );
  }
  function representationCue(q,value){
   if(!q.answerFormat||!M.equal(value,q.answer))return '';
   if(q.answerFormat==='reduced-fraction'&&/^[+−-]?\d+\s*\/\s*\d+$/.test(value.trim()))
    return 'Значение верно. Сократи числитель и знаменатель на общий делитель. Если знаменатель равен единице, запиши целое число.';
   return 'Значение верно. '+inputNote(q);
  }
  const ratioExamples = {
    'p15-t01': [15, 30], 'p15-t02': [48, 112],
    'p15-t03': [4, 5], 'p15-t04': [12, 15],
    'p15-t05': [8, 32, ' дм'], 'p15-t06': [140, 40, ' мин'],
  };
  const bracketProducts = {
    'p33-t01': [['−1', 'a', '−b']],
    'p33-t02': [['−1', '12,45', '−3,64']],
    'p33-t03': [['−2', '−c', '+4']],
    'p33-t04': [['−2', 'y', '−1'], ['+3', '−y', '−4']],
  };
  function ratioPair(t) {
    if (ratioExamples[t.id]) return ratioExamples[t.id];
    if (active.skill === 'ratio' && t.calculation?.op === 'divide')
      return [Number(t.calculation.left), Number(t.calculation.right)];
    return null;
  }
  function bracketTerms(t) {
    if (bracketProducts[t.id]) return bracketProducts[t.id];
    if (active.skill === 'bracket-evaluate' && t.calculation?.op === 'bracket') {
      const {right,third} = t.calculation;
      return [['−1', '(' + right + ')', '−(' + third + ')']];
    }
    return null;
  }
  function repairSkill(t) {
    if (t.id === 'p33-t01' || t.id === 'p33-t02') return 'bracket-evaluate';
    if (ratioExamples[t.id]) return ['p15-t01','p15-t02'].includes(t.id) ? 'ratio' : 'percent-ratio';
    return null;
  }
  function methodModel(t) {
    if (t.quantityModel) {
      const {caption,rows,question}=t.quantityModel;
      return '<figure><figcaption>'+e(caption)+'</figcaption><ul>'+
        rows.map(([label,amount])=>'<li><strong>'+e(label)+'</strong> — '+e(amount)+'</li>').join('')+
        '</ul><p>'+e(question)+'</p></figure>';
    }
    const pair = ratioPair(t);
    if (pair) {
      const [first, second, unit = ''] = pair;
      const max = Math.max(first, second);
      const row = (name,value) => '<li>' + name + ' — ' + e(value + unit) + ' <meter aria-label="' +
        name + '" min="0" max="' + max + '" value="' + value + '"></meter></li>';
      return '<figure><figcaption>Две величины в одном масштабе</figcaption><ul>' +
        row('Первая',first) + row('Вторая',second) +
        '</ul><p>Сравни длины. Если первую величину разделить на вторую, получится больше единицы, меньше или ровно единица?</p></figure>';
    }
    const products = bracketTerms(t);
    if (!products) return '';
    return '<figure><figcaption>Куда идёт множитель перед скобками?</figcaption><ul>' +
      products.map(([factor,one,two]) => '<li>' + e(factor + ' × (' + one + ')') + ' и ' +
        e(factor + ' × (' + two + ')') + '</li>').join('') +
      '</ul><p>Проверь знак числа или коэффициента в каждом произведении. Слагаемые за скобками перепиши со своими знаками.</p></figure>';
  }
  // One plausible intermediate result per problem. Match the value exactly,
  // including fractions and decimal commas, without changing a stored answer.
  const percentMistakes={
    'p11-t01':[36,'Это десятая часть длины. На сколько равных частей делят ленту, чтобы получить один процент?'],
    'p11-t02':[5,'Столько бусин приходится на один процент. Сколько таких долей нужно взять?'],
    'p11-t03':[150,'Так получается при умножении на 0,6. Здесь 0,6% меньше одного процента. Вырази процент в долях единицы.'],
    'p11-t04':[20,'Это прибавка сверх прошлой недели. Сколько страниц приходится на все 125%?'],
    'p11-t05':['3/8','Это доля полоски. Вырази её в сотых долях целого.'],
    'p11-t06':['0,045','Доля уже дана. Сколько процентов в единице? Во столько раз увеличь запись доли.'],
    'p11-t07':['2,4','Записано число процентов. Один процент равен сотой доле, переведи все проценты в доли единицы.'],
    'p11-t08':[180,'Это только 50% длины. Добавь длину, принятую за 100%.'],
    'p11-t09':['0,25','Это доля зелёных карточек. Вырази её в процентах.'],
    'p11-t10':[28,'Это израсходованная длина. Сколько останется, если её вычесть из исходной длины?'],
    'p11-t11':[50,'Это число новых марок. Прибавь их к прежнему количеству.'],
    'p11-t12':[300,'Таков процент нового числа от старого. Какая часть этих процентов приходится только на прирост?'],
    'p11-t13':['0,5','Получилась доля потерянной массы. Переведи её в проценты.'],
    'p11-t14':[10,'Это разность в процентных пунктах. В коробках разное количество деталей. Сравни числа синих деталей.'],
    'p11-t15':['0,125','Это доля длины. Найди, сколько метров ей соответствует.'],
    'p11-t16':[15,'Это изменение в процентных пунктах. Сравни прибавку с прежней долей 30%.'],
    'p11-t17':[15,'Это разность в процентных пунктах. Найди число шахматистов в каждой группе и сравни их.'],
    'p11-t18':['0,08','Это длина одного процента. Сколько таких отрезков во всей дорожке?'],
    'p12-t01':['2,4','Это один процент от поступивших книг. Сколько таких долей дают сборники задач?'],
    'p12-t02':['1,5','Это число страниц на один процент. Сколько таких долей в книге?'],
    'p12-t03':['0,6','Это доля верных ответов. Переведи её в проценты.'],
    'p12-t04':[120,'Это размер скидки в рублях. Вычти скидку из прежней цены.'],
    'p12-t05':[768,'Так получается, если прибавить 20% к новой цене. От какой цены считали скидку? Какую долю прежней цены составляют 640 рублей?'],
    'p12-t06':[90,'Это прибавка в открытках. Какую долю первоначальных 450 открыток она составляет?'],
    'p12-t07':[50,'Это разность объёмов в литрах. Сравни её с начальным объёмом воды.'],
    'p12-t08':[20,'Получится столько, если принять за 100% длинную ленту. С какой лентой сравнивают длинную?'],
    'p12-t09':[10,'Такое среднее подходит для равных масс. Здесь найди массу соли в каждом растворе и сложи их.'],
    'p12-t10':[40,'Это масса соли в граммах. Какова масса всего раствора после испарения?'],
    'p12-t11':[2,'Это масса сухого вещества. Какую долю высушенных плодов оно составляет?'],
    'p12-t12':[22,'Это все девочки кружка. Какая часть из них участвует в выставке?'],
    'p12-t13':[30,'Сумма процентов не учитывает изменение обеих сторон. Запиши новую площадь как произведение новых длины и ширины.'],
    'p12-t14':[56,'Столько оставалось после первой продажи. Теперь вычисли четверть этого остатка.'],
    'p12-t15':[8,'Это масса одного процента. Сколько таких долей в целом грузе?'],
    'p12-t16':[25,'Так получается при сравнении с первым результатом. Меньше второго — какой результат здесь принимают за 100%?'],
    'p12-t17':[42,'Это цена доставки. Что ещё входит в общую стоимость?'],
    'p12-t18':[280,'Так получается, если 84 м принять за израсходованные 30%. Какой процент ткани остался?'],
    'p13-t01':[240,'Это весь прирост за три года. Сколько баллов было до первой прибавки?'],
    'p13-t02':[500,'Это сумма всех прибавок. Учти первоначальный взнос.'],
    'p13-t03':[240,'Это прирост за шесть месяцев. Найди количество после всех прибавок.'],
    'p13-t04':[1440,'Получилось итоговое количество. Вычти исходное, чтобы оставить только прирост.'],
    'p13-t05':[1092,'Так получается, если вычесть 30% из конечного числа. Каждый раз прибавляли 6% от начального числа. Сколько процентов от него получилось через пять лет?'],
    'p13-t06':[15,'Это процент прироста за три периода вместе. Как распределить его поровну?'],
    'p13-t07':[30,'Это прибавка за один период. Сколько раз она помещается в общем приросте?'],
    'p13-t08':[16,'Для удвоения нужно добавить ещё одну исходную величину. Раздели именно процент прибавки за всё время на годовой.'],
    'p13-t09':[60,'Утроенный итог включает и начальное количество. Сколько процентов нужно прибавить сверх начальных 100%?'],
    'p13-t10':[30,'Это прибавка за все дни. Учти исходные 5000 единиц.'],
    'p13-t11':[54,'Это прирост за шесть месяцев. Сколько месяцев отделяет шестой месяц от четвёртого?'],
    'p13-t12':[90,'Это расход за пять дней. Как найти остаток?'],
    'p13-t13':[360,'Столько литров отлили. Вычти их из начального объёма.'],
    'p13-t14':[25,'Это процент, соответствующий четверти. Сколько раз за это время прибавили по 5%?'],
    'p13-t15':[1308,'Такова сумма за целый год. Возьми только половину годовой прибавки.'],
    'p13-t16':[152,'Это сумма прибавок за пять периодов. К чему её нужно прибавить?'],
    'p13-t17':[240,'Таков прирост в первой модели. Сравни его с прибавкой во второй за восемь периодов.'],
    'p13-t18':[80,'Столько единиц добавляли каждый период. Сравни с общим приростом.'],
    'p14-t01':[1200,'Так получается при двух одинаковых прибавках. От какого количества считают вторые 10%?'],
    'p14-t02':[5600,'Так получается при простом росте. После каждого периода пересчитай величину, от которой берут 4%.'],
    'p14-t03':[480,'Так получается при двух вычитаниях от начальных 800 л. Сколько воды останется перед вторым уменьшением?'],
    'p14-t04':[420,'Сумма изменений в процентах использует одну базу. От какого нового числа вычитают 20%?'],
    'p14-t05':[1000,'Проценты одинаковые, а цены для их расчёта разные. Найди цену перед снижением.'],
    'p14-t06':[270,'Так получается при сложении процентов. От какого количества берут 15% после первой прибавки?'],
    'p14-t07':[1200,'Один шаг роста уже отменён. Как вернуться ещё на один шаг к исходному числу?'],
    'p14-t08':['10,5','Это половина общего прироста в процентах. При втором увеличении база меняется. Какой множитель, взятый дважды, даст 1,21?'],
    'p14-t09':[100,'Это итог после двух удвоений. Проверь, все ли периоды учтены.'],
    'p14-t10':[40,'Сторона увеличилась в 1,2 раза. Оба множителя в формуле площади изменились. Найди их произведение.'],
    'p14-t11':[40,'Когда каждая сторона растёт в одинаковое число раз, во сколько раз растёт сумма длин?'],
    'p14-t12':[600,'Такова прибавка в первой модели. Для второй пересчитай 10% после каждого периода и сравни итоги.'],
    'p14-t13':[1680,'Так получится при одинаковых прибавках. Сколько единиц будет перед вторым начислением?'],
    'p14-t14':[40400,'Так получится при двух прибавках от 40000. Для второй прибавки возьми обновлённое количество.'],
    'p14-t15':[70,'Это масса после первого уменьшения. Сколько килограммов было до первого уменьшения вдвое?'],
    'p14-t16':[45,'Скидки в процентах рассчитаны от разных цен. Сравни общую экономию с первоначальной ценой.'],
    'p14-t17':[1760,'Так получается при двух прибавках по 5% от 1600. Для второго года возьми численность после первого.'],
    'p14-t18':[8,'Это отношение конечного количества к начальному. Сколько удвоений потребуется для такого роста?']
  };
  function percentCue(t,value){
    const known=percentMistakes[t.id];
    if(known&&M.equal(value,known[0]))return known[1];
    if(!active.practice||!t.calculation)return '';
    const {left,right}=t.calculation;
    if(active.skill==='percent-ratio'&&M.equal(value,left))
      return 'Получилась доля. Сколько процентов соответствует целой единице?';
    if(active.skill==='percent-whole'&&M.equal(value,M.operation('multiply',left,right)))
      return 'Так получается при поиске части. Здесь известна часть. Как из равенства «доля · целое = часть» найти целое?';
    if(active.skill==='percent-part'&&M.equal(value,right))
      return 'Это доля в единицах. На какое число из условия нужно её умножить?';
    return '';
  }
  function wrongAnswerCue(t,value) {
    if (check(value,t)) return '';
    if (t.errorCues) {
      const cue=t.errorCues.find(([answer])=>t.kind==='choice'?answer===value:M.equal(answer,value));
      if (cue) return cue[1];
    }
    const guidance=percentCue(t,value)||representationCue(t,value);
    if(guidance)return guidance;
    const pair = ratioPair(t);
    if (pair) {
      const [first,second] = pair;
      if (t.id === 'p15-t04') {
        if (value === '125%; 80%') return 'Проверь порядок двух результатов. Какое из отношений сравнивает меньшее число с большим?';
        if (value === '80%; 80%') return 'Во втором отношении числа поменялись местами. Могут ли оба отношения быть меньше 100 %?';
        return '';
      }
      const percent = t.answerFormat !== 'reduced-fraction';
      if (percent && M.equal(value,M.operation('divide',first,second)))
        return 'Ты нашёл долю. Сколько процентов соответствует целой единице?';
      const reverse = M.operation('divide',second,first);
      if (first !== second && M.equal(value,percent ? M.operation('multiply',reverse,100) : reverse))
        return 'Так получается при обратном порядке деления. Какую величину в задании назвали первой?';
      if (t.id === 'p15-t05' && M.equal(value,250)) return 'Какие единицы у двух длин? Сравни числа после перевода в одну единицу.';
      if (t.id === 'p15-t06' && M.equal(value,300)) return 'Проверь длительность первого промежутка. Учтены ли и часы, и минуты?';
      return '';
    }
    if (t.id === 'p33-t01') {
      if (value === 'a−b') return 'Ты сохранил оба прежних знака. Как на каждое слагаемое действует минус перед скобками?';
      if (value === '−a−b') return 'Проверь знак второго слагаемого. Какой знак будет у произведения двух отрицательных множителей?';
    }
    if (t.id === 'p33-t03') {
      if (value === '2c+17') return 'Проверь постоянную часть. Какой знак у произведения −2 и +4?';
      if (value === '−2c+1') return 'Проверь коэффициент при c. Какие знаки у числовых множителей −2 и −1?';
    }
    if (t.id === 'p33-t04' && M.equal(value,-14)) return 'Проверь постоянную часть из первых скобок. Какой знак у произведения −2 и −1?';
    const expression = t.id === 'p33-t02' ? {left:'-3.64',right:'12.45',third:'3.64'} :
      active.skill === 'bracket-evaluate' && t.calculation?.op === 'bracket' ? t.calculation : null;
    if (!expression) return '';
    const {left,right,third} = expression;
    const lostMinus = M.operation('add',left,M.operation('subtract',right,third));
    const lastSign = M.operation('subtract',M.operation('subtract',left,right),third);
    if (M.equal(value,lostMinus)) return 'Проверь знак перед всеми скобками. Ты прибавил бы их значение или вычел?';
    if (M.equal(value,lastSign)) return 'Проверь последнее слагаемое. Что произойдёт с его знаком после вычитания скобок?';
    return '';
  }
  function renderProblem() {
    if (!active) return;
    const t=active.task,s=ts(t.id),manual=t.kind==='manual',checking=active.checking,host=document.getElementById('problem');
    if (active.lesson)
      main.querySelectorAll('.side-list [data-index]').forEach((el) => {
        const task=active.lesson.tasks[Number(el.dataset.index)],record=ts(task.id);
        el.querySelector('.status').textContent = currentCredit(task) && record.correct
          ? '✓'
          : task.kind === 'manual' && record.value === 'recorded'
            ? '•'
            : '';
      });
    boardStepFeedback = '';
    const help=checking?'':('<div class="row">'+button(s.hint?'Закрыть подсказку':'Хочешь подсказку?','hint','',true)+(t.steps?.length?button(s.guided?'Скрыть разбор':'Разобрать по шагам','guided','',true):'')+'</div>'+(s.hint?'<div class="help"><strong>Подсказка</strong><p>'+fmt(t.hint||'Выдели, что известно и что требуется найти. Вспомни правило темы.')+'</p>'+methodModel(t)+'</div>':'')+(s.guided?renderSteps(t,s):''));
    const focusedSkill = repairSkill(t);
    const relatedIndex = t.relatedTask && active.lesson ? active.lesson.tasks.findIndex(item=>item.id===t.relatedTask) : -1;
    const taskSkills = focusedSkill ? [focusedSkill,...(t.skills || []).filter(id => id !== focusedSkill)] : t.skills;
    const label=t.finalLabel||(manual?'Запиши рассуждение или выполни построение.':t.kind==='choice'?'Выбери верный ответ на вопрос задачи.':'Чему равен результат? Введи число.');
    const feedback = '<div class="feedback ' +
      (s.feedback && !s.correct && !manual ? 'error' : '') +
      '" role="status">' +
      e(!checking && s.feedback.startsWith('Пока не совпало.') ? (wrongAnswerCue(t,s.value) || s.feedback) : s.feedback) +
      '</div>';
    const answer=manual?'<section class="manual-work"><h3>Рассуждение или построение</h3><p>'+fmt(label)+'</p><p>Выполни задание в тетради или запиши рассуждение ниже. Покажи работу учителю.</p>'+button(s.value==='recorded'?'Записано для проверки':'Отметить: записано для проверки','record-manual','',true)+'<p class="small">Эта отметка сохраняет ход работы и не означает автоматическую проверку.</p></section>':'<form class="answer-form" id="answer-form"><label '+(t.kind==='choice'?'':'for="final-answer"')+'>'+fmt(label)+'</label>'+(t.kind==='choice'?'<div class="choices" role="group" aria-label="Варианты ответа">'+t.choices.map((v,i)=>'<button type="button" data-action="choice" data-choice="'+i+'" class="'+(s.value===v?'selected':'')+'" aria-pressed="'+(s.value===v)+'">'+fmt(v)+'</button>').join('')+'</div><button type="submit" '+(s.correct?'disabled':'')+'>Проверить ответ</button>':'<p class="small">'+inputNote(t)+'</p><div class="answer-controls"><input id="final-answer" name="final-answer" type="text" autocomplete="off" spellcheck="false" value="'+e(s.value)+'" '+(s.correct?'readonly':'')+'><button type="submit" '+(s.correct?'disabled':'')+'>Проверить ответ</button></div><div id="answer-preview" class="answer-preview small" aria-live="polite"></div>') + feedback + '</form>';
    host.innerHTML =
      methodNotice(t, s) +
      earlierWorkHTML(t.id) +
      '<article class="problem"><div class="task-heading"><h2>' +
      e(t.title) +
      '</h2><span class="tag">' +
      (manual && s.value === 'recorded'
        ? 'Записано для проверки'
        : s.correct
          ? boardSession
            ? 'Решено на уроке'
            : s.independent
              ? 'Самостоятельно'
              : !s.assisted && !s.repeated && s.attempts > 1
                ? 'Исправлено без подсказки'
                : 'С помощью / после попыток'
          : checking
            ? 'Проверка без помощи'
            : 'Твоя задача') +
      '</span></div>' +
      (t.source
        ? '<p class="source-note">' +
          e(
            t.source.type === 'textbook'
              ? 'К задаче ' +
                  t.source.reference +
                  ' · часть ' +
                  (t.source.part || partOf(active.lesson)) +
                  ' · с. ' +
                  t.source.page
              : 'Авторская задача по теме учебника',
          ) +
          '</p>'
        : '') +
      '<div class="prompt">' +
      fmt(t.prompt) +
      '</div>' +
      (t.figure
        ? '<div id="task-figure" class="task-figure" aria-label="Чертёж к задаче"></div>'
        : '') +
      help +
      answer +
      firstErrorsHTML(t,s) +
      (manual ? feedback : '') +
      (s.correct
        ? '<div class="feedback"><strong>' +
          (boardSession
            ? 'Верно. Разобрали на уроке.'
            : s.independent
              ? 'Верно, самостоятельно.'
              : 'Верно. Теперь закрепи навык на новом примере.') +
          '</strong><p>' +
          fmt(t.explanation) +
          '</p></div>'
        : '') +
      (s.correct&&!s.independent&&!boardSession&&(active.practice||(t.skills||[]).some(id=>skills[id]))
        ? '<div class="independent-check">'+button('Проверить себя на новом примере','independent-check')+
          '<p class="small">Разбор сохранён. Новая попытка проверяет навык без открытых подсказок.</p></div>'
        : '') +
      (s.correct && relatedIndex >= 0
        ? '<p>'+button('Ещё задача с другими величинами · '+e(active.lesson.tasks[relatedIndex].source.reference),'task','data-index="'+relatedIndex+'"',true)+'</p>'
        : '') +
      (!checking && taskSkills?.length
        ? '<section class="detour"><h3>С вычислением нужна помощь?</h3><p class="small">Потренируй отдельное действие. Затем вернись к этому же условию и записям.</p><div class="row">' +
          skillLinks(taskSkills) +
          '</div></section>'
        : '') +
      '<details ' +
      (s.note || manual ? 'open' : '') +
      '><summary>Мои записи к задаче</summary><label class="small" for="notebook">' +
      (manual
        ? 'Запиши рассуждение или укажи, что оно находится в тетради.'
        : 'Сохраняются вместе с этой задачей') +
      '</label><textarea id="notebook" placeholder="Запиши свою мысль или промежуточные вычисления">' +
      e(s.note) +
      '</textarea></details></article>';
    if(t.figure)window.PetersonContinuationModels?.renderFigure(document.getElementById('task-figure'),t.figure);
    if (document.getElementById('answer-form')) bindLocalForm(document.getElementById('answer-form'),checkFinal);
    const inp=document.getElementById('final-answer');
    if (inp) {
      if (boardSession) inp.maxLength=200;
      inp.oninput=()=>{
        if (s.correct) return;
        if (s.feedback) {
          s.feedback='';
          host.querySelector('.answer-form .feedback').textContent='';
        }
        s.value=boardText(inp,200);
        save();
        preview(inp.value);
      };
      preview(inp.value);
    }
    const notebook=document.getElementById('notebook');
    if(boardSession)notebook.maxLength=2000;
    notebook.oninput=ev=>{
      s.note=boardText(ev.target,2000);
      if(manual&&(!boardSession||!s.note.trim())){
        s.value='';s.feedback='';
        host.querySelector('[data-action="record-manual"]').textContent='Отметить: записано для проверки';
        host.querySelector('.task-heading .tag').textContent='Твоя задача';
        host.querySelector('.problem > .feedback[role="status"]').textContent='';
        main.querySelector('.side-list .current .status').textContent='';
      }
      save();
    };
    host.querySelectorAll('[data-step-input]').forEach(el=>{if(boardSession)el.maxLength=200;el.oninput=()=>{s.values[Number(el.dataset.stepInput)]=boardText(el,200);boardStepFeedback='';document.getElementById('step-feedback-'+el.dataset.stepInput).textContent='';save();};});
    host.querySelectorAll('[data-step-form]').forEach(el=>bindLocalForm(el,()=>checkStep(Number(el.dataset.stepForm))));
    taskHelp?.sync();
  }
  function preview(value){const p=document.getElementById('answer-preview');if(!p)return;const r=M.parse(value);p.innerHTML=value.trim()?(r?'Ты ввёл: '+fmt(displayValue(value)):'Формат пока не распознан. Примеры: 0,5 · 1/2 · 2 1/3') : '';}
  function renderSteps(t, s) {
    let html='<section class="steps"><p class="small">Каждый завершённый шаг остаётся видимым. Разбор считается помощью.</p>';
    for (let i = 0; i < Math.min(t.steps.length, s.step + 1); i++) {
      const q=t.steps[i],done=i<s.step;
      if(typeof q==='string'||q.kind==='instruction'){html+='<div class="step '+(done?'completed':'')+'"><span class="step-label">Шаг '+(i+1)+(done?' · записано':'')+'</span><p>'+fmt(typeof q==='string'?q:q.prompt)+'</p>'+(done?'<p>'+fmt(q.explanation||'')+'</p>':button('Этот шаг записан','instruction','data-step="'+i+'"'))+'</div>';continue;}
      const control=q.kind==='choice'?'<div class="choices step-choices" role="group" aria-label="Запись для шага '+(i+1)+'">'+q.choices.map((v,j)=>'<button type="button" data-action="step-choice" data-step="'+i+'" data-choice="'+j+'" class="'+(s.values[i]===v?'selected':'')+'" aria-pressed="'+(s.values[i]===v)+'">'+fmt(v)+'</button>').join('')+'</div><button>Проверить шаг</button>':'<div class="answer-controls"><input aria-label="Ответ к шагу '+(i+1)+'" data-step-input="'+i+'" type="text" autocomplete="off" value="'+e(s.values[i]||'')+'"><button>Проверить шаг</button></div>';
      html+='<div class="step '+(done?'completed':'')+'"><span class="step-label">Шаг '+(i+1)+(done?' · готово':'')+'</span><h3>'+fmt(q.prompt)+'</h3>'+(done?'<div class="recorded">Твоя запись: '+fmt(displayValue(s.values[i]))+' ✓</div><p>'+fmt(q.explanation||'')+'</p>':'<form data-step-form="'+i+'"><p class="small">'+inputNote(q)+'</p>'+control+'</form><div class="row">'+button(s.stepHints[i]?'Скрыть подсказку':'Подсказка к этому шагу','step-hint','data-step="'+i+'"',true)+(s.stepHints[i]?button('Показать этот шаг','reveal','data-step="'+i+'"',true):'')+'</div>'+(s.stepHints[i]?'<div class="help">'+fmt(q.hint||q.explanation)+'</div>':'')+(s.reveals[i]?'<div class="help">'+fmt(q.explanation||'Выполни указанное действие.')+'<p>Результат шага: '+fmt(displayValue(q.answer,q.answerFormat))+'. Выбери или введи его и проверь.</p></div>':'')+'<div id="step-feedback-'+i+'" class="feedback error" role="status"></div>')+'</div>';
    }
    if(s.step>=t.steps.length)html+='<p class="feedback">Все шаги готовы. Теперь ответь на вопрос исходной задачи ниже.</p>';
    return html + '</section>';
  }
  function check(user,q){if(typeof q==='string'||q?.kind==='instruction')return user==='done';if(!q||q.kind==='manual')return false;return q.kind==='choice'?user===q.answer:M.check?M.check(user,q.answer,q.answerFormat):M.equal(user,q.answer);}
  function checkFinal(){captureLessonHelp();const t=active.task,s=ts(t.id);if(s.correct||t.kind==='manual')return;if(!s.value.trim()){s.feedback=t.kind==='choice'?'Сначала выбери ответ.':'Сначала введи результат.';renderProblem();return;}if(!boardSession&&invalidNumber(s.value,t)){s.feedback=FORMAT_FEEDBACK;save();renderProblem();return;}s.attempts++;if(check(s.value,t)){s.correct=true;s.independent=!boardSession&&!s.assisted&&!s.repeated&&s.attempts===1;s.completion={attempts:s.attempts,assisted:s.assisted,independent:s.independent};s.feedback='';}else{rememberFirstError(s,t,s.value);s.feedback='Пока не совпало. '+(t.kind==='choice'?'Проверь смысл каждого варианта.':t.answerFormat?'Проверь вычисление и требуемую запись ответа.':active.checking?'Проверь действие и вычисление. Для помощи вернись к тренировке.':'Проверь действие и вычисление. Можно открыть подсказку или отдельную тренировку.');}save();renderProblem();}
  function checkStep(i){const t=active.task,s=ts(t.id),q=t.steps[i];if(i!==s.step)return;const v=s.values[i]||'';if(!v.trim()){boardStepFeedback='empty';document.getElementById('step-feedback-'+i).textContent='Сначала введи результат этого шага.';return;}if(!boardSession&&invalidNumber(v,q)){document.getElementById('step-feedback-'+i).textContent=FORMAT_FEEDBACK;return;}if(check(v,q)){s.step++;save();renderProblem();}else{rememberFirstError(s,q,v,i);save();boardStepFeedback='wrong';document.getElementById('step-feedback-'+i).textContent=(!boardSession&&representationCue(q,v))||'Проверь вычисление в этом шаге. Подсказка поможет выбрать действие.';}}
  function writtenWork(){
   const rows=[];
   for(const lesson of D.lessons)lesson.tasks.forEach((task,index)=>{
    const s=state.tasks[task.id];
    if(task.kind!=='manual'||!s?.note.trim())return;
    const title=lesson.title+' · '+task.title;
    const label=s.value==='recorded'?'Записано для проверки':'Черновик';
    rows.push('<li><a href="#lesson/'+lesson.id+'/'+index+'">'+e(title)+'</a><span class="small">'+label+'</span></li>');
   });
   return rows.length?'<details class="panel section written-work"><summary>Рассуждения и построения ('+rows.length+')</summary>'+
    '<p class="small">Открой свою запись и обсуди решение с учителем. Эти работы проверяет человек.</p><ul>'+rows.join('')+'</ul></details>':'';
  }
  function savedExercises(){
   const rows=[];
   for(const [id,s] of Object.entries(state.tasks)){
    if(!isGenerated(id) || !(s.note||s.value||s.attempts||s.step||s.values.some(Boolean)))continue;
    const [mode,skill,level,seed]=id.split(':');
    const title=skills[skill].title+' · уровень '+level+' · '+(mode==='check'?'проверка ':'пример ')+seed;
    const label=s.correct?(s.independent?'С первой попытки':s.assisted?'С помощью':s.repeated?'Повторный пример':'После исправления'):
      s.attempts?'Можно исправить':'Черновик';
    rows.push('<li><a href="#'+mode+'/'+skill+'/'+level+'" data-action="saved-practice" data-task="'+e(id)+'">'+e(title)+'</a><span class="small">'+label+'</span></li>');
   }
   return rows.length?'<details class="panel section saved-exercises"><summary>Мои примеры и черновики ('+rows.length+')</summary>'+
    '<p class="small">Открой тот же пример со своими вычислениями. Первая попытка сохранится.</p><ul>'+rows.reverse().join('')+'</ul></details>':'';
  }
  function progress() {
    if(boardSession)return boardProgress();
    const lessonRows = D.lessons
        .map(
          (l) =>
            '<tr><td><a href="#lesson/' +
            l.id +
            '">' +
            e(l.title) +
            '</a></td><td>' +
            independent(l) +
            '</td><td>' +
            (count(l) - independent(l)) +
            '</td><td>' +
            l.tasks.length +
            '</td></tr>',
        )
        .join(''),
      pr = Object.entries(state.tasks).filter(
        ([id, s]) => isGenerated(id) && s.correct && currentCredit(resolveTask(id)),
      );
    main.innerHTML =
      '<p class="eyebrow">Мои результаты</p><h1>Виден каждый шаг</h1><p class="lead">Самостоятельно — с первой попытки, без открытого разбора и подсказок. Решение с помощью тоже полезно: оно учитывается отдельно.</p>' +
      legacySummaryHTML() + writtenWork() + savedExercises() +
      '<div class="panel table-scroll" role="region" aria-label="Результаты по темам" tabindex="0"><table class="progress-table"><thead><tr><th>Тема</th><th>Сам</th><th>С помощью / после попыток</th><th>Всего задач</th></tr></thead><tbody>' +
      lessonRows +
      '</tbody></table></div><p class="small">Записано для проверки: ' +
      D.lessons
        .flatMap((l) => l.tasks)
        .filter((t) => t.kind === 'manual' && ts(t.id).value === 'recorded').length +
      '. Эти работы не входят в автоматический зачёт.</p><p><a href="#diagnostic">Рекомендации и новые проверки →</a></p><h2>Отдельные тренировки</h2><p>Решено ' +
      pr.length +
      ' примеров, из них ' +
      pr.filter(([, s]) => s.independent).length +
      ' самостоятельно.</p><div class="grid">' +
      M.skills
        .map((sk) => {const list=pr.filter(([id])=>id.split(':')[1]===sk.id);return list.length?'<div class="panel"><h3>'+e(sk.title)+'</h3><p>'+list.filter(([,s])=>s.independent).length+' самостоятельно · '+list.filter(([,s])=>!s.independent).length+' с помощью / после попыток</p><a href="#practice/'+sk.id+'/1">Продолжить</a></div>':'';})
        .join('') +
      '</div><div class="panel"><h2>Сохранить свою работу</h2><p>Результаты и черновики находятся в этом браузере. Скачай резервную копию, чтобы перенести их на другое устройство.</p><div class="row">' +
      button('Скачать сохранение', 'export') +
      '<label class="button quiet" for="import-file">Открыть сохранение<input class="sr-only" id="import-file" type="file" accept="application/json,.json"></label></div><p id="import-status" role="status" class="small"></p></div>';
    document.getElementById('import-file').onchange=importState;
  }
  function download(){const blob=new Blob([JSON.stringify({course:'peterson6-part1',exportedAt:new Date().toISOString(),state},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='Peterson6-progress.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  function hasRecordedWork(s){return !!s&&(!!s.value||!!s.note||s.step>0||s.attempts>0||s.correct||s.assisted||s.guided||s.hint||(s.values||[]).some(Boolean)||Object.keys(s.stepHints||{}).length>0||Object.keys(s.reveals||{}).length>0);}
  async function importState(ev) {
    const file=ev.target.files[0],status=document.getElementById('import-status');
    if (!file) return;
    try {
      if(file.size>5000000)throw Error('Файл слишком большой.');
      const data=JSON.parse(await file.text());
      if(data.course!=='peterson6-part1')throw Error('Это не сохранение данного курса.');
      const incoming=sanitizeState(data.state);
      const eligible=new Set([...Object.keys(incoming.tasks),...Object.keys(incoming.models)].filter(id=>!hasRecordedWork(state.tasks[id])&&!state.models[id]));
      for(const [id,s]of Object.entries(incoming.tasks)){const current=state.tasks[id];if(current&&(current.methodVersion||1)!==(s.methodVersion||1)){if(!hasPreviousWork(current))state.tasks[id]=s;else{archiveTask(id,s);if(hadHelpOrAnswer(s))markAssisted(current);}continue;}if(!current||!hasPreviousWork(current))state.tasks[id]=s;else if(!current.correct&&s.correct){archiveTask(id,current);state.tasks[id]=s;}else if(hasPreviousWork(s)&&JSON.stringify(current)!==JSON.stringify(s))archiveTask(id,s);}
      for(const [id,entries]of Object.entries(incoming.history||{}))for(const item of entries)archiveTask(id,item);
      for(const [id,model]of Object.entries(incoming.models))if(eligible.has(id))state.models[id]=model;
      for(const [key,p]of Object.entries(incoming.practice))state.practice[key]={seed:Math.max(p.seed,state.practice[key]?.seed||1)};
      state = sanitizeState(state);
      save();
      progress();
      document.getElementById('import-status').textContent =
        'Результаты объединены. Ваши ответы, шаги и черновики сохранены.';
    } catch (err) {status.textContent='Не удалось открыть: '+err.message;}
  }
  function savedSignatures(excludeId){const signatures=new Set();for(const [id,r]of Object.entries(state.tasks))if(id!==excludeId&&r.signature)signatures.add(r.signature);for(const [id,rows]of Object.entries(state.history||{}))if(id!==excludeId)for(const r of rows)if(r.signature)signatures.add(r.signature);return signatures;}
  function newPractice(){if(nextSeed(active.skill,active.level)!==null){save();practiceView(active.skill,active.level,active.checking);return;}ts(active.task.id).feedback='В этой подборке пока не нашёлся новый пример. Выбери другую сложность или другой навык.';renderProblem();}

  function openDetour(id){if(!skills[id])return;if(active&&!active.practice){captureModel();state.origin={hash:'#lesson/'+active.lesson.id+'/'+active.index,scroll:window.scrollY};markAssisted(ts(active.task.id));save();}go('#practice/'+id+'/1');}
  document.addEventListener('click', (ev) => {
    if(ev.target.closest('a.skip')){ev.preventDefault();main.focus();return;}
    const b=ev.target.closest('[data-action]');
    if (!b) return;
    const action=b.dataset.action;
    if(action==='start-check'){startCheck(b.dataset.skill,Number(b.dataset.level)||1);return;}
    if(action==='independent-check'){
      if(!active||boardSession)return;
      const skill=active.practice?active.skill:repairSkill(active.task)||(active.task.skills||[]).find(id=>skills[id]);
      if(skill)startCheck(skill,active.practice?active.level:1);
      return;
    }
    if(action==='detour'){openDetour(b.dataset.skill);return;}
    if(action==='return'){const origin=state.origin;state.origin=null;save();if(origin){go(origin.hash);requestAnimationFrame(()=>requestAnimationFrame(()=>window.scrollTo(0,origin.scroll||0)));}else go('#home');return;}
    if(action==='saved-practice'){
      ev.preventDefault();if(boardSession)return;
      const id=b.dataset.task,m=/^(practice|check):([a-z-]+):([123]):(\d+)$/.exec(id||'');
      if(m&&resolveTask(id)&&(state.tasks[id]||state.history[id])){
        const hash='#'+m[1]+'/'+m[2]+'/'+m[3];
        state.practice[m[2]+':'+m[3]]={seed:Number(m[4])};
        // Opening a specific saved check must not allocate a fresh one.
        if(m[1]==='check')state.last={hash};
        save();go(hash);
      }
      return;
    }
    if(action==='export'){download();return;}
    if(action==='current-method'){startCurrentMethod();return;}
    if (!active) return;
    const s = ts(active.task.id);
    if(active.checking&&['hint','guided','step-hint','reveal','instruction'].includes(action))return;
    if(action==='task'){go('#lesson/'+active.lesson.id+'/'+b.dataset.index);return;}
    if(action==='new'){newPractice();return;}
    if(action==='step-choice'){const i=Number(b.dataset.step),q=active.task.steps[i];if(i!==s.step||q?.kind!=='choice')return;const value=q.choices[Number(b.dataset.choice)];if(value===undefined)return;s.values[i]=value;}
    if(action==='instruction'){const i=Number(b.dataset.step);if(i===s.step){s.values[i]='done';s.step++;markAssisted(s);}}
    if(action==='record-manual'){if(s.note.trim()){s.value='recorded';s.feedback='Записано для проверки.';}else{s.feedback='Сначала запиши рассуждение или укажи, что оно находится в тетради.';}}
    if(action==='choice'){if(s.correct)return;s.value=active.task.choices[Number(b.dataset.choice)];s.feedback='';}
    if(action==='hint'){s.hint=!s.hint;markAssisted(s);}
    if(action==='guided'){s.guided=!s.guided;markAssisted(s);}
    if(action==='step-hint'){const i=Number(b.dataset.step);s.stepHints[i]=!s.stepHints[i];markAssisted(s);}
    if(action==='reveal'){s.reveals[Number(b.dataset.step)]=true;markAssisted(s);}
    save();
    renderProblem();
  });
  function route(){if(boardSession&&!boardSession.validRoute(location.hash))window.history.replaceState(null,'',location.pathname+location.search+'#home');boardNumber={part:1,draft:'',submitted:null};boardStepFeedback='';if(!applyingBoardState){captureLessonHelp();captureModel();save();}if(typeof cleanup==='function')cleanup();cleanup=null;active=null;const parts=location.hash.replace(/^#/,'').split('/');document.querySelectorAll('nav a').forEach(a=>a.removeAttribute('aria-current'));try{if(parts[0]==='lesson')lessonView(parts[1],parts[2]);else if(parts[0]==='practice'||parts[0]==='check')practiceView(parts[1],parts[2],parts[0]==='check');else if(parts[0]==='diagnostic')diagnostic();else if(parts[0]==='skills')skillPage();else if(parts[0]==='progress')progress();else home();const nav=parts[0]==='practice'||parts[0]==='check'||parts[0]==='diagnostic'||parts[0]==='skills'?'skills':parts[0]==='progress'?'progress':'home';document.querySelector('nav a[href="#'+nav+'"]').setAttribute('aria-current','page');}catch(err){main.innerHTML='<div class="error-page"><h1>Не удалось открыть занятие</h1><p>Сохранённые ответы остаются в браузере. Обнови страницу или вернись к курсу.</p><a class="button" href="#home">К началу</a></div>';console.error(err);}renderedRoute=location.hash;window.scrollTo(0,0);}

  function boardProgress(){
 const rows=D.lessons.map(l=>'<tr><td><a href="#lesson/'+l.id+'">'+e(l.title)+'</a></td><td>'+count(l)+'</td><td>'+l.tasks.length+'</td></tr>').join('');
 const practiced=Object.entries(state.tasks).filter(([id,s])=>isGenerated(id)&&s.correct).length;
 main.innerHTML='<p class="eyebrow">Совместный урок</p><h1>Работа на доске</h1><p class="lead">Здесь виден общий разбор. Он не изменяет личные результаты ученика. Для самостоятельной работы открой курс из своего кабинета.</p><div class="panel table-scroll"><table class="progress-table"><thead><tr><th>Тема</th><th>Разобрано</th><th>Всего задач</th></tr></thead><tbody>'+rows+'</tbody></table></div><p>Решено тренировочных примеров на уроке: '+practiced+'.</p><a class="button" href="#home">Вернуться к темам</a>';
}
  function getBoardState(){if(renderedRoute!==location.hash)route();captureLessonHelp();captureModel();return {
 route:location.hash,work:boardSession.pack(state),
 view:{model:cleanup?.getBoardState?.()||null,details:boardSession.readDetails(main),stepFeedback:boardStepFeedback,number:{...boardNumber}}
};}
  function applyBoardState(value){
 if(!boardSession.validateState(value))throw new TypeError('Invalid Peterson board state');
 const incoming=boardSession.unpack(value.work);
 clearTimeout(boardNotifyTimer);applyingBoardState=true;
 try{
  state=incoming;window.history.replaceState(null,'',location.pathname+location.search+value.route);route();
  if(value.view.model!==null)cleanup.applyBoardState(value.view.model);
  boardNumber={...value.view.number};
  const numberInput=document.getElementById('exercise-number');
  if(numberInput){document.getElementById('book-part').value=boardNumber.part;numberInput.max=sourceLimit(boardNumber.part);numberInput.value=boardNumber.draft;if(boardNumber.submitted!==null)findNumber(boardNumber.submitted==='invalid'?NaN:boardNumber.submitted,boardNumber.part);}
  boardStepFeedback=value.view.stepFeedback;
  if(boardStepFeedback&&active){const el=document.getElementById('step-feedback-'+ts(active.task.id).step);if(el)el.textContent=boardStepFeedback==='empty'?'Сначала введи результат этого шага.':'Проверь вычисление в этом шаге. Подсказка поможет выбрать действие.';}
  boardSession.applyDetails(main,value.view.details);
  lastBoardSnapshot=JSON.parse(JSON.stringify(value));
 }finally{applyingBoardState=false;}
}
  function checkedBoardState(){
 let value;
 try{value=getBoardState();if(!boardSession.validateState(value))throw new TypeError('Invalid local shared state');}
 catch(error){
  if(!lastBoardSnapshot)throw error;
  applyBoardState(lastBoardSnapshot);
  warn('Не удалось передать последнее изменение на доску. Восстановлена предыдущая общая работа. Если запись длинная, сократи её или продолжи в новой комнате.');
  value=getBoardState();
 }
 lastBoardSnapshot=JSON.parse(JSON.stringify(value));return value;
}
  function connectBoard(){
 const api={getState:checkedBoardState,applyState:applyBoardState,validateState:boardSession.validateState};
 window.__peterson6Board=Object.freeze(api);
 checkedBoardState();
 const schedule=()=>{if(applyingBoardState)return;clearTimeout(boardNotifyTimer);boardNotifyTimer=setTimeout(()=>{if(!applyingBoardState){checkedBoardState();boardNotify();}},0);};
 window.MathExamBoard.register({id:boardAdapter.id,version:'1.0.0',stateSchemaVersion:1,parentOrigin:location.origin,getState:checkedBoardState,applyState:applyBoardState,subscribe(notify){
  boardNotify=notify;const events=['click','input','change','submit','toggle','keydown'];events.forEach(name=>document.addEventListener(name,schedule,true));window.addEventListener('hashchange',schedule);
  return ()=>{clearTimeout(boardNotifyTimer);events.forEach(name=>document.removeEventListener(name,schedule,true));window.removeEventListener('hashchange',schedule);boardNotify=()=>{};};
 }});
}

  document.addEventListener('toggle',ev=>{if(applyingBoardState||!ev.target.matches?.('[data-lesson-help]')||!main.contains(ev.target))return;captureLessonHelp();save();},true);
  document.addEventListener('click', ev => {
    const panel = ev.target.closest?.('[data-lesson-help] > summary')?.parentElement;
    if (panel && active?.lesson && !panel.open && exposesLessonHelp(panel)) {
      markAssisted(ts(active.task.id));
      save();
    }
  }, true);
  for (const event of ['input', 'change', 'click']) document.addEventListener(event, ev => {
    if (ev.target.closest?.('#model') && !ev.target.closest('.model-inquiry, .pm-experiment[hidden]')) rememberModel();
  });
  window.addEventListener('hashchange',()=>{if(renderedRoute!==location.hash)route();});
  route();
  if(boardSession)connectBoard();
  window.PetersonApp={getState:()=>JSON.parse(JSON.stringify(state)),format:fmt,route,validateState:sanitizeState,displayValue,resolveTask};
})();
