(function(root){
'use strict';
const PREFIX='mathExam.profile.partTwo.v1.';
const safe=id=>typeof id==='string'&&/^[a-z0-9_-]{1,100}$/.test(id);
const plain=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const normalizedProof=value=>value.replace(/\r\n?/g,'\n').trim();
function proofFieldsMatch(record){
 const proof=normalizedProof(record.drafts.proof),snapshot=record.proofReviewSnapshot,checks=record.proofChecks;
 return !!proof&&snapshot?.proof===proof&&Array.isArray(snapshot.checks)&&snapshot.checks.length===checks.length&&
  snapshot.checks.every((index,position)=>index===checks[position]);
}
function proofReviewCurrent(record){
 return !Number.isInteger(record.updatedAt)&&record.proofReviewSnapshot?.savedAt===record.updatedAt&&proofFieldsMatch(record);
}
function currentProofChecks(record){return proofReviewCurrent(record)?record.proofChecks:[];}
const equationKeys = Object.freeze(['general', 'selected', 'roots']);
const statusPattern = /^(?:correct|missing|(?:missing-)?extra(?:-outside-interval|-outside-domain|-not-root)?)$/;
const own = (object, key) => Object.hasOwn(object, key);
const recordObject = value => !!value && typeof value === 'object' && !Array.isArray(value);
const smallText = value => typeof value === 'string' && value.length <= 500;

function keyed(value, validate) {
  return value === undefined || (recordObject(value) &&
    Object.entries(value).every(([key, item]) => equationKeys.includes(key) && validate(item)));
}

function validEquationState(record) {
  return keyed(record.drafts.equationFinal, smallText) && keyed(record.equationChecks, check =>
    recordObject(check) && smallText(check.value) && typeof check.status === 'string' && statusPattern.test(check.status));
}

function equationDraft(record, key) {
  return record.drafts.equationFinal?.[key] ?? '';
}

function equationCheck(record, key) {
  const check = record.equationChecks?.[key];
  return check?.value === equationDraft(record, key) ? check.status : '';
}

function updateEquationDraft(record, expected, changes) {
  if (!Object.entries(expected).every(([key, value]) => equationDraft(record, key) === value)) return 'conflict';
  let changed = false;
  for (const [key, value] of Object.entries(changes)) {
    if (!equationKeys.includes(key) || !smallText(value) || !own(expected, key)) throw new TypeError('Invalid equation field update');
    if (equationDraft(record, key) === value) continue;
    (record.drafts.equationFinal ||= {})[key] = value;
    if (record.equationChecks) delete record.equationChecks[key];
    changed = true;
  }
  return changed ? 'updated' : 'unchanged';
}

function setEquationChecks(record, visible, statuses) {
  const fields = Object.keys(visible);
  if (!fields.length || fields.length !== Object.keys(statuses).length ||
      !fields.every(key => equationKeys.includes(key) && typeof statuses[key] === 'string' && statusPattern.test(statuses[key]))) {
    throw new TypeError('Invalid equation check');
  }
  if (!fields.every(key => equationDraft(record, key) === visible[key])) return 'conflict';
  const correct = fields.every(key => statuses[key] === 'correct');
  if (correct && fields.every(key => equationCheck(record, key) === 'correct')) return 'duplicate';
  const checks = record.equationChecks ||= {};
  for (const key of fields) checks[key] = { value: visible[key], status: statuses[key] };
  return correct ? 'correct' : 'wrong';
}

const fresh=id=>({version:1,taskId:id,drafts:{final:[],steps:[],proof:''},solvedSteps:[],hints:[],proofChecks:[],attempts:[],attemptCount:0,wrong:0,helped:false,solution:false,solutionSteps:0,completed:false,independent:false,updatedAt:0});
function valid(v,id){return plain(v)&&(v.constructionStep===undefined||Number.isInteger(v.constructionStep)&&v.constructionStep>=0&&v.constructionStep<=3)&&v.version===1&&v.taskId===id&&plain(v.drafts)&&(v.drafts.openFinal===undefined||typeof v.drafts.openFinal==='string'&&v.drafts.openFinal.length<=500)&&Array.isArray(v.drafts.final)&&v.drafts.final.length<=20&&v.drafts.final.every(x=>typeof x==='string'&&x.length<=500)&&Array.isArray(v.drafts.steps)&&v.drafts.steps.length<=100&&v.drafts.steps.every(x=>typeof x==='string'&&x.length<=500)&&typeof v.drafts.proof==='string'&&v.drafts.proof.length<=12000&&validEquationState(v)&&['solvedSteps','hints','proofChecks'].every(k=>Array.isArray(v[k])&&v[k].length<=100&&v[k].every(n=>Number.isInteger(n)&&n>=0&&n<100))&&v.solvedSteps.every((n,i)=>n===i)&&Array.isArray(v.attempts)&&v.attempts.length<=60&&v.attempts.every(a=>plain(a)&&typeof a.id==='string'&&typeof a.kind==='string'&&Array.isArray(a.answers)&&a.answers.length<=20&&a.answers.every(x=>typeof x==='string'&&x.length<=500)&&typeof a.correct==='boolean'&&typeof a.helped==='boolean'&&Number.isFinite(a.at))&&['attemptCount','wrong','updatedAt','solutionSteps'].every(k=>Number.isFinite(v[k])&&v[k]>=0)&&['helped','solution','completed','independent'].every(k=>typeof v[k]==='boolean');}
function create(storage,options={}){
 const memory=new Map(),blocked=new Set();let queue=Promise.resolve(),serial=0;
 const warn=()=>{if(typeof options.onWarning==='function')options.onWarning('Не удалось сохранить часть работы в браузере. Текущая работа остаётся на экране; прежнее сохранение не перезаписано.');};
 function read(id){
  if(!safe(id))throw Error('Unknown task identifier');
  if(blocked.has(id))return structured(memory.get(id)||fresh(id));
  try{const raw=storage&&storage.getItem(PREFIX+id);if(raw){const value=JSON.parse(raw);if(!valid(value,id)||(options.validate&&!options.validate(value,id)))throw Error('Invalid saved work');memory.set(id,value);return structured(value);}}
  catch(_){blocked.add(id);warn();}
  return structured(memory.get(id)||fresh(id));
 }
 function structured(v){return JSON.parse(JSON.stringify(v));}
 function patch(id,change){
  const run=async()=>{const action=()=>{
    const v=read(id),previousReview=v.proofReviewSnapshot,hadCurrentReview=proofReviewCurrent(v);
    if(change(v)===false)return read(id);
    const keepReview=(v.proofReviewSnapshot!==previousReview||hadCurrentReview)&&proofFieldsMatch(v);
    // Earlier versions write integer milliseconds. A bound review uses a sub-millisecond
    // stamp, so a write by an older tab is distinguishable even in the same millisecond.
    v.updatedAt=Date.now()+(keepReview ? 0.5 : 0);
    if(keepReview)v.proofReviewSnapshot.savedAt=v.updatedAt;
    else delete v.proofReviewSnapshot;
    if(!valid(v,id))throw Error('Invalid work update');
    memory.set(id,v);
    if(!blocked.has(id)){try{if(!storage)throw Error('No browser storage');storage.setItem(PREFIX+id,JSON.stringify(v));}catch(_){blocked.add(id);warn();}}
    return structured(v);
   };
   return options.locks?.request?options.locks.request(PREFIX+id,action):action();};
  const result=queue.then(run);queue=result.catch(()=>{});return result;
 }
 function recordAttempt(v,{kind,answers,correct,mode,independentEligible,mistake}){
  const record={id:String(Date.now())+'-'+(++serial),kind,answers:answers.map(x=>String(x).slice(0,500)),correct:!!correct,helped:v.helped||mode!=='independent',at:Date.now()};
  // An error diagnosis alone leaves room for a self-correction. A second
  // occurrence of this specific error unlocks a concrete hint and records it
  // in the same transaction, including when another tab just submitted.
  if(v.taskId.startsWith('p16-')&&!correct&&safe(mistake)){
   record.mistake=mistake;
   record.coached=v.attempts.some(a=>a.kind===kind&&a.mistake===mistake);
   if(record.coached)record.helped=v.helped=true;
  }
  v.attemptCount++;if(!correct)v.wrong++;v.attempts.push(record);
  // Preserve the first submission and the most recent 59. This is a bounded
  // attempt trace, not an unbounded learner-history export.
  if(v.attempts.length>60)v.attempts.splice(1,v.attempts.length-60);
  if(kind==='final'&&correct){v.completed=true;if(mode==='independent'&&!v.helped&&independentEligible)v.independent=true;}
 }
 function finishEquation(v,visible,statuses,{mode,independentEligible}){
  const outcome=setEquationChecks(v,visible,statuses);
  if(outcome==='correct'||outcome==='wrong')recordAttempt(v,{kind:'final',answers:Object.values(visible).map(value=>value.trim()),correct:outcome==='correct',mode,independentEligible});
  return outcome;
 }
 function attempt(id,{kind,answers,correct,mode,independentEligible=false,openFinal=false,saveFinalDraft=false,mistake}){return patch(id,v=>{
  if(kind==='final'&&saveFinalDraft){
   if(openFinal){
    const previous=v.attempts.at(-1);
    if(correct&&previous?.kind==='final'&&previous.correct&&previous.answers.length===answers.length&&answers.every((value,i)=>value===previous.answers[i]))return;
    v.drafts.openFinal=answers[0];
    if(answers.length>1){if(!v.drafts.final.length)v.drafts.final.push('');v.drafts.final[1]=answers[1];}
   }else v.drafts.final=answers;
  }
  recordAttempt(v,{kind,answers,correct,mode,independentEligible,mistake});
 });}
 return {read,patch,attempt,finishEquation,flush:()=>queue,key:id=>PREFIX+id};
}
function canonical(value){return String(value).trim().toLowerCase().replace(/−|–/g,'-').replace(/\s+/g,'').replace(/\\pi|\bpi\b/g,'π').replace(/\\infty|infinity|бесконечность/g,'∞').replace(/(?:x|а|a)∈/g,'').replace(/или|∪/g,'U').replace(/\+∞/g,'∞').replace(/[{}]/g,'');}
// The two current parameter families ask for an open right ray. Compare
// endpoints as rationals before the general text and floating-point checks.
function parameterRay(raw){
 const s=String(raw).trim().toLowerCase().replace(/[−–]/g,'-').replace(/а/g,'a');
 if(s.length>500)return null;
 const interval=/^(?:a\s*∈\s*)?\(([^;]+);\s*\+?\s*(?:∞|\\infty|inf(?:inity)?|бесконечность)\s*\)$/.exec(s);
 const forward=/^a\s*>\s*([^<>!=]+)$/.exec(s);
 const backward=/^([^<>!=]+)\s*<\s*a$/.exec(s);
 let edge=(interval||forward||backward)?.[1].trim();
 if(!edge)return null;
 while(edge.startsWith('(')&&edge.endsWith(')'))edge=edge.slice(1,-1).trim();
 return parseEndpoint(edge,false);
}
const brokenNumber=value=>/\d\s+\d|\d\s+[.,]|[.,]\s+\d/.test(String(value));
function matches(answers,input,checker){
 const ray=(answers||[]).find(x=>/^\s*[aа]\s*>\s*[+−–(0-9-]/i.test(String(x)));
 if(ray!==undefined){
  const expected=parameterRay(ray),actual=parameterRay(input);
  if(expected)return !!actual&&compare(actual,expected)===0;
 }
 if(!String(input).trim())return false;
 return (answers||[]).some(answer=>{
  if(checker?.check(answer,input,undefined,{strictNumeric:true}))return true;
  const expected=canonical(answer),actual=canonical(input);
  if(expected===actual)return true;
  // Only finite lists of numeric roots are unordered. Interval endpoints,
  // inequalities and formula strings retain their original structure.
  const a=expected.split(';'),b=actual.split(';');
  if(a.length>1&&a.length===b.length&&checker&&a.every(s=>Number.isFinite(checker.number(s)))&&b.every(s=>Number.isFinite(checker.number(s)))){
   const x=a.map(checker.number).sort((u,v)=>u-v),y=b.map(checker.number).sort((u,v)=>u-v);return x.every((v,i)=>Math.abs(v-y[i])<=1e-9);
  }
  const u=expected.split('U'),w=actual.split('U');return u.length>1&&u.length===w.length&&u.sort().every((s,i)=>s===w.sort()[i]);
 });
}
function parseEndpoint(raw,interval){
 const text=raw.trim();
 if(interval&&/^[+-]?(?:∞|\\infty|inf(?:inity)?)$/.test(text))return text.startsWith('-')?-Infinity:Infinity;
 const match=/^([+-]?)(\d*)(?:[.,](\d+))?(?:\s*\/\s*([+-]?\d+))?$/.exec(text);
 if(!match||(!match[2]&&!match[3]))return null;
 const fraction=match[3]||'';
 let numerator=BigInt(match[2]+fraction)*(match[1]==='-'?-1n:1n);
 let denominator=10n**BigInt(fraction.length)*BigInt(match[4]??1);
 if(!denominator)return null;
 if(denominator<0n){numerator=-numerator;denominator=-denominator;}
 return {numerator,denominator};
}
function compare(a,b){
 if(a===b)return 0;
 if(a===-Infinity||b===Infinity)return -1;
 if(a===Infinity||b===-Infinity)return 1;
 const difference=a.numerator*b.denominator-b.numerator*a.denominator;
 return difference<0n?-1:difference>0n?1:0;
}
function normalizeAnswerSet(value,rootList){
  const source=String(value).trim().toLowerCase().replace(/[−–]/g,'-').replace(/^x\s*∈\s*/,'');
  if(/^(?:∅|нет(?: корней| решений)?|\{\s*\})$/.test(source))return [];
  if(!source)return null;
  const intervals=rootList?[source.startsWith('{')&&source.endsWith('}')?source.slice(1,-1):source]:
   source.split(/∪|или|\\cup|\bu\b/u);
  const spans=[];
  for(const term of intervals){
   const points=/^\s*\{([^}]+)\}\s*$/.exec(term);
   if(rootList||points){
    for(const raw of (points?.[1]??term).split(';')){
     const point=parseEndpoint(raw,false);
     if(point===null)return null;
     spans.push({lo:point,hi:point,left:true,right:true});
    }
    continue;
   }
   const interval=/^\s*([[(])([^;]+);([^;]+)([)\]])\s*$/.exec(term);
   if(!interval)return null;
   const lo=parseEndpoint(interval[2],true),hi=parseEndpoint(interval[3],true);
   const left=interval[1]==='[',right=interval[4]===']';
   if(lo===null||hi===null||lo===Infinity||hi===-Infinity||lo===-Infinity&&left||hi===Infinity&&right||compare(lo,hi)>0)return null;
   if(compare(lo,hi)<0||left&&right)spans.push({lo,hi,left,right});
  }
  spans.sort((a,b)=>compare(a.lo,b.lo)||Number(b.left)-Number(a.left));
  const joined=[];
  for(const span of spans){
   const last=joined.at(-1),overlap=last?compare(span.lo,last.hi):1;
   if(overlap>0||overlap===0&&!last.right&&!span.left){joined.push(span);continue;}
   const end=compare(span.hi,last.hi);
   if(end>0){last.hi=span.hi;last.right=span.right;}
   if(end===0)last.right ||= span.right;
  }
  return joined;
}
// A whole set is an independent projection. Do not alter the ordered keys,
// worked tasks or accepted answers of the guided and short-plan forms.
function independentSet(task) {
 if(!/^(?:p16-|param-)/.test(task.id))return null;
 const family=task.id.replace(/-\d+$/,'');
 const parameter=family.startsWith('param-');
 const variable=parameter?'a':'x';
 const [first,middle,last]=task.final.map(f=>f.answers[0]);
 let answer,feedback,extra;
 const onePoint=n=>'{'+n+'}';
 const ray=(sign,n)=>sign==='<'?'(-∞;'+n+')':(sign==='>'?'(':'[')+n+';+∞)';
 switch(family){
  case 'p16-repeated-root':
   answer='(-∞;'+first+'] ∪ '+onePoint(middle)+' ∪ ('+last+';+∞)';
   feedback='Проверьте каждую отмеченную точку подстановкой, а знак между ними — на пробном числе.';break;
  case 'p16-exponential-interval':
   answer='['+first+';'+middle+']';
   feedback='Проверьте направление перехода от степени к показателю и подставьте обе границы в исходное неравенство.';break;
  case 'p16-variable-base':
   if(task.meta?.result==='bounded'){
    answer='('+first+';'+middle+')';
    feedback='Сравните нижние границы допустимых значений аргумента и основания. Где основание равно единице?';
    break;
   }
   // The remaining variable-base cases have a ray or the empty set.
   // falls through
  case 'p16-fixed-log':
  case 'p16-radical-inequality':
   answer=middle===undefined?'∅':ray(first,middle);
   feedback=family==='p16-radical-inequality'?'Проверьте знак правой части до возведения в квадрат и допустимость каждой границы.':
    'Проверьте ограничения на основание и аргумент логарифма. При каком основании меняется знак неравенства?';break;
  case 'p16-cancelled-hole':
   if(!task.independentFinal)return null;
   answer=task.independentFinal.answers[0];feedback=task.independentFinal.feedback;break;
  case 'param-linear':
  case 'param-hole':
   answer='('+first+';'+middle+') ∪ ('+middle+';+∞)';
   feedback=family==='param-linear'?'Проверьте, когда коэффициент при x равен нулю. В остальных случаях проверьте знак корня.':
    'Проверьте две вещи. Положителен ли найденный x? Определена ли при нём исходная дробь?';break;
  case 'param-positive-roots':
   answer=ray('>',first);
   feedback='Проверьте одновременно число различных корней, их сумму и произведение.';break;
  case 'param-modules':
   answer=task.final[0].answers.find(v=>v.startsWith('('));extra=task.final[1];
   feedback='Рассмотрите три части числовой прямой по знакам выражений внутри модулей. Посчитайте различные корни.';break;
  case 'param-tangent':
   answer='{'+first+';'+middle+'}';
   feedback='Выразите одну переменную через другую. Когда полученное уравнение имеет ровно один корень?';break;
  case 'param-system':
   answer=onePoint(first);extra=task.final[1];
   feedback='Сравните количество точек, которое дают разные значения модуля x, включая ноль.';break;
  default:return null;
 }
 const prompt=extra?task.prompt:task.prompt.split(/(?<=[.?])\s/)[0];
 const field={
  answerFormat:'complete-set',variable,prompt,
  label:parameter?'Все подходящие значения a':'Множество решений',
  answers:[answer],feedback,
  format:'Введите всё множество. Примеры записи — [2; 8), {3; 6} или '+variable+' > 9. Для объединения используйте ∪ или «или», для бесконечности — ∞ или inf. Если решений нет, введите «нет».'
 };
 if(!parameter)field.inequality={...task.meta,steps:task.steps};
 return extra?[field,extra]:[field];
}
// Convert a relation into interval notation before using exact rational
// endpoints. A readable wrong set counts as an attempt. Bad syntax does not.
function relationSpans(term,variable){
 const parts=term.split(/(>=|<=|!=|[=<>])/).map(p=>p.trim());
 const reverse={'>':'<','<':'>','>=':'<=','<=':'>=','=':'=','!=':'!='};
 if(parts.length===3){
  const left=parts[0]===variable;
  if(!left&&parts[2]!==variable)return null;
  const s=left?parts[1]:reverse[parts[1]];
  let n=left?parts[2]:parts[0];
  while(n.startsWith('(')&&n.endsWith(')'))n=n.slice(1,-1).trim();
  if(!parseEndpoint(n,false))return null;
  return {'>':'('+n+';∞)','>=':'['+n+';∞)','<':'(-∞;'+n+')','<=':'(-∞;'+n+']',
   '=':'{'+n+'}','!=':'(-∞;'+n+')∪('+n+';∞)'}[s];
 }
 if(parts.length!==5||parts[2]!==variable)return null;
 let [a,l,,r,b]=parts;
 if(!parseEndpoint(a,false)||!parseEndpoint(b,false))return null;
 if(l.startsWith('>'))[a,l,r,b]=[b,reverse[r],reverse[l],a];
 if(!l.startsWith('<')||!r.startsWith('<'))return null;
 return (l==='<'?'(':'[')+a+';'+b+(r==='<'?')':']');
}
function completeSet(input,variable){
 let source=String(input??'').trim().toLowerCase();
 if(!source||source.length>500)return null;
 source=source.replace(/[−–]/g,'-').replace(/а/g,'a').replace(/х/g,'x')
  .replace(/бесконечность/g,'∞').replace(/\s+,(?=\s*[ax])/g,',')
  .replace(/≥/g,'>=').replace(/≤/g,'<=').replace(/≠/g,'!=')
  .replace(new RegExp('^'+variable+'\\s*∈\\s*'),'').trim();
 if(brokenNumber(source))return null;
 if(/^(?:нет(?: решений| корней)?|пустое множество|∅|\{\s*\})$/.test(source))return [];
 if(/^(?:ℝ|r)$/.test(source))return normalizeAnswerSet('(-∞;∞)',false);
 const terms=source.split(/∪|или|\\cup|\bu\b/u);
 const tokens=[];
 for(let term of terms){
  term=term.trim();
  if(!term)return null;
  // The parameter form |a| = c names the same singleton or pair as ±c
  // only when c is nonnegative. Preserve exact rational comparisons.
  if(variable==='a'){
   const magnitude=/^\|\s*a\s*\|\s*=\s*(.+)$/.exec(term)||/^(.+?)\s*=\s*\|\s*a\s*\|$/.exec(term);
   if(magnitude){
    const value=parseEndpoint(magnitude[1],false);
    if(!value)return null;
    if(value.numerator<0n)tokens.push('(0;0)');
    else{
     const c=value.numerator+'/'+value.denominator;
     tokens.push('{-'+c+';'+c+'}');
    }
    continue;
   }
  }
  const pair=new RegExp('^(?:'+variable+'\\s*=\\s*)?±\\s*(.+)$').exec(term);
  if(pair){
   if(!/^\d+(?:[.,]\d+)?(?:\s*\/\s*\d+)?$/.test(pair[1]))return null;
   tokens.push('{-'+pair[1]+';'+pair[1]+'}');continue;
  }
  // One explicit hole may be written as a > c, a ≠ d or (c;∞) ∖ {d}.
  const exclude=new RegExp('^(.*?)(?:(?:,|\\s+и\\s+|;)\\s*'+variable+'\\s*!=\\s*([^;]+)|[∖\\\\]\\s*\\{([^}]+)\\})$').exec(term);
  if(exclude)term=exclude[1].trim();
  let token;
  if(/[<>=!]/.test(term))token=relationSpans(term,variable);
  else if(/^[({\[]/.test(term))token=term;
  else token='{'+term+'}';
  if(!token)return null;
  if(exclude){
   const hole=exclude[2]??exclude[3],point=parseEndpoint(hole,false);
   const spans=normalizeAnswerSet(token,false);
   if(!point||!spans||spans.length!==1)return null;
   const [span]=spans,lo=compare(span.lo,point),hi=compare(span.hi,point);
   if(lo<=0&&hi>=0){
    const cut=/^([[(])([^;]+);([^;]+)([)\]])$/.exec(token);
    if(lo===0&&hi===0)token='(0;0)';
    else if(!cut)return null;
    else token=[lo<0?cut[1]+cut[2]+';'+hole+')':'',hi>0?'('+hole+';'+cut[3]+cut[4]:''].filter(Boolean).join('∪');
   }
  }
  tokens.push(token);
 }
 return normalizeAnswerSet(tokens.join('∪'),false);
}
// Preserve targeted graph help even when both conditions share one field.
function holeMistakes(task,answer){
 const ranges=completeSet(answer,'a');
 if(!ranges?.length)return [1,2];
 const [lower,hole]=task.final.map(field=>parseEndpoint(String(field.answers[0]),false));
 const [first,second]=ranges;
 const lowerOK=compare(first.lo,lower)===0&&!first.left;
 const holeOK=ranges.length===2&&compare(first.hi,hole)===0&&compare(second.lo,hole)===0&&
  !first.right&&!second.left&&second.hi===Infinity;
 return [lowerOK,holeOK].flatMap((ok,i)=>ok?[]:[i+1]);
}
// Compare the submitted SET, not its spelling. In particular a forbidden
// point may be hidden inside a long interval or a union of several pieces.
function inequalityError(field,actual){
 const {kind,a,b,c,r,bad,strict,base,p,q,result,right,inside,steps}=field.inequality;
 const expected=completeSet(field.answers[0],'x');
 // Use authored fractions instead of rounded decimal representations.
 const fraction=v=>kind==='variable-log-inequality'&&Math.abs(v)===Math.abs(b)
  ?(v<0?'-':'')+String(steps[1].answers[0]).replace(/^-/,''):String(v);
 const point=n=>parseEndpoint(fraction(n),false);
 const has=n=>{
  const x=point(n);
  return actual.some(s=>(compare(s.lo,x)<0||s.left&&compare(s.lo,x)===0)&&
    (compare(x,s.hi)<0||s.right&&compare(x,s.hi)===0));
 };
 const below=n=>actual.length>0&&compare(actual[0].lo,point(n))<0;
 const above=n=>actual.length>0&&compare(actual.at(-1).hi,point(n))>0;
 const between=(lo,hi)=>actual.some(s=>compare(s.lo,point(hi))<0&&compare(s.hi,point(lo))>0);
 const linear=n=>n===0?'x':'x '+(n>0?'− ':'+ ')+fraction(Math.abs(n));
 const issue=(mistake,hint,next)=>({mistake,hint,next});
 const zeroDenominator=n=>issue('pole',
  'В ответ попал нуль исходного знаменателя. Можно ли здесь делить?',
  `Решите ${linear(n)} = 0. Отметьте найденную точку пустым кружком, даже если числитель там тоже равен нулю.`);
 switch(kind){
  case 'rational-repeated':
   if(has(c))return zeroDenominator(c);
   if(!has(a))return issue('isolated',
    'Пропущен нуль числителя. Обязательно ли вместе с ним подходят и соседние числа?',
    `Приравняйте к нулю (${linear(a)})². Подставьте найденное число в исходную дробь. Если точка подходит отдельно, запишите её в фигурных скобках.`);
   if(!has(b))return issue('simple-zero',
    'Пропущен нуль множителя первой степени в числителе. Проверьте знак ≥.',
    `Подставьте нуль множителя ${linear(b)} в знаменатель. Если он не равен нулю, сравните значение дроби с нулём.`);
   if(between(b,a)||between(a,c))return issue('even-sign',
    'Рядом с нулём квадратного множителя в ответ попали лишние числа. Сравните знаки слева и справа.',
    `Подставьте x = ${String(a-0.5).replace('.',',')} и x = ${String(a+0.5).replace('.',',')} в (${linear(b)})/(${linear(c)}). Как влияет положительный квадрат на знак дроби?`);
   return issue('rays','Проверьте, все ли части внешних лучей отмечены.',
    `Проверьте знаки (${linear(b)}) и (${linear(c)}) при x = ${b-1} и x = ${c+1}. Где ещё может измениться знак?`);
  case 'exponential-inequality':{
   const baseText=base===0.5?'1/2':String(base);
   const t='('+baseText+')ˣ';
   const [low,high]=steps.map(step=>step.answers[0]);
   if(actual.length===1&&has(low)&&has(high)&&!below(low)&&!above(high))return issue('back-substitution',
    'Ваши границы относятся к значению степени. Как перейти к показателю x?',
    `Запишите обе границы в виде степеней с основанием ${baseText}. Сравните показатели этих степеней.`);
   if(actual.length===1&&compare(actual[0].lo,expected[0].lo)===0&&compare(actual[0].hi,expected[0].hi)===0)return issue('closed',
    'Границы найдены верно. Проверьте, допускается ли равенство на каждой из них.',
    `Подставьте пропущенную границу в ${t} и вычислите левую часть. Удовлетворяет ли нуль знаку ≤?`);
   if(actual.length>1&&(below(p)||above(q)))return issue('quadratic-side',
    'В ответ включены значения снаружи отрезка. Проверьте знак квадратного трёхчлена за его корнями.',
    `Положите t = ${t}. Справа от обоих корней каждый линейный множитель положителен. Сравните их произведение с нулём.`);
   return issue('exponent','Сверьте границы по x с корнями неравенства по t. Проверьте направление перехода.',
    `Сравните ${t} при x = 0 и x = 1. Какому из двух значений t соответствует меньший показатель?`);
  }
  case 'fixed-log-inequality':
   if(has(c))return zeroDenominator(c);
   if(has(a))return issue('log-zero','В ответе есть точка с нулевым аргументом логарифма. Проверьте область определения.',
    `Найдите нуль ${linear(a)}. Чему равна дробь в этой точке и существует ли её логарифм?`);
   if(between(a,c))return issue('log-negative','На части вашего множества аргумент логарифма отрицателен. Сравните знаки числителя и знаменателя.',
    `Возьмите x между ${a} и ${c}. Определите знаки ${linear(a)} и ${linear(c)} по отдельности.`);
   return issue('log-side','Проверьте, с какой стороны от единицы должен лежать положительный аргумент.',
    `Сравните основание ${base===0.5?'1/2':base===0.25?'1/4':base} с единицей. Для аргумента u найдите знак u − 1 = ${c-a}/(${linear(c)}) на каждом допустимом луче.`);
  case 'variable-log-inequality':
   if(has(a+1))return issue('base-one','Вы включили точку, где основание логарифма равно единице. Проверьте допустимость основания.',
    `Решите ${linear(a)} = 1. Вычеркните найденную точку из обоих случаев.`);
   if(below(a)||has(a))return issue('base-positive','Для части вашего ответа основание неположительно. Выпишите условие на основание.',
    `Отметьте на оси только значения, при которых ${linear(a)} > 0. Пересеките с вашим ответом.`);
   if(below(b)||has(b))return issue('argument-positive','Аргумент логарифма должен быть строго положительным. Проверьте его на границе.',
    `Решите ${linear(b)} > 0 и наложите это ограничение на оба случая основания.`);
   if(result==='empty')return issue('empty-intersection',
    'Проверьте, совместимы ли сравнение аргументов и допустимые значения основания.',
    `Из ${linear(b)} > 0 выясните, может ли ${linear(a)} быть меньше 1. Для оставшегося случая сравните ${linear(b)} и ${linear(a)}.`);
   return issue('log-direction','Проверьте оба случая основания. В каком из них логарифм убывает?',
    `Если 0 < ${linear(a)} < 1, сравните ${linear(b)} ≤ ${linear(a)}. При основании больше 1 проверьте противоположное нестрогое сравнение.`);
  case 'radical-inequality':
   if(has(bad)||below(b))return issue('negative-right',
    'Справа получаются отрицательные значения. Может ли неотрицательный корень быть меньше такого числа?',
    `До возведения в квадрат решите ${linear(b)} ${strict?'>':'≥'} 0. Пересеките с промежутками, найденными после возведения в квадрат.`);
   if(actual.length&&compare(actual[0].lo,point(r))===0&&has(r)===strict)return issue('radical-equality',
    'Проверьте, разрешает ли знак исходного неравенства равенство на границе.',
    `Подставьте больший корень уравнения (${linear(b)})² = ${linear(-a)} в исходное неравенство со знаком ${strict?'<':'≤'}.`);
   return issue('radical-side','Проверьте выбор промежутков после возведения в квадрат.',
    `Разложите (${linear(b)})² − (${linear(-a)}) на множители. Каков знак произведения справа от обоих корней?`);
  case 'cancelled-inequality':
   if(has(a))return issue('cancelled-hole',
    'После сокращения в ответ вернулся нуль исходного знаменателя. Проверьте эту точку в исходной дроби.',
    `Решите ${linear(a)} = 0 и отметьте запрет на луче. ${a===b?'Что изменится в скобке на границе?':inside?'На сколько частей разделится луч?':'Лежит ли эта точка на луче?'}`);
   if(a!==b&&!has(b))return issue('lost-edge','Проверьте, можно ли оставить точку равенства.',
    `Найдите нуль ${linear(b)} и подставьте его в исходный знаменатель ${linear(a)}. Обязательно ли исключать эту точку?`);
   return issue('cancelled-side','Проверьте, все ли значения на нужной стороне от границы попали в ответ.',
    `На допустимых x решите ${linear(b)} ${right?'≥':'≤'} 0 и проверьте, где находится нуль исходного знаменателя.`);
 }
 return issue('other',field.feedback,'Сравните свой ответ с исходным условием на каждой границе.');
}
function openAnswer(field,input){
 const rootList=field.excluded!==undefined;
 const normalize=value=>field.answerFormat==='complete-set'?completeSet(value,field.variable):normalizeAnswerSet(value,rootList);
 const actual=normalize(input);
 if(!actual)return {recognized:false,correct:false};
 const correct=field.answers.some(answer=>{
  const expected=normalize(answer);
  return expected?.length===actual.length&&expected.every((span,i)=>{
   const given=actual[i];
   return span.left===given.left&&span.right===given.right&&compare(span.lo,given.lo)===0&&compare(span.hi,given.hi)===0;
  });
 });
 const excluded=rootList?parseEndpoint(String(field.excluded),false):null;
 if(!correct&&field.inequality)return {recognized:true,correct,...inequalityError(field,actual)};
 const hint=excluded&&actual.some(span=>compare(span.lo,excluded)===0)
  ?'Одна из записанных точек обращает исходный знаменатель в нуль. Подставьте каждый кандидат в исходное уравнение.'
  :field.feedback;
 return {recognized:true,correct,hint};
}
const answerFormats={
 number:'Введите число или выражение с конечным действительным значением: 3/4, π/6, sqrt(2). Деление на ноль и корень из отрицательного числа недопустимы.',
 'yes-no':'Введите «да» или «нет».',
 constraint:'Запишите ограничение на t: знак сравнения и число, например t < 1.',
 monotonicity:'Введите «возрастает», «убывает» или другой вид монотонности: «не возрастает», «не убывает», «постоянна».',
 relation:'Введите знак сравнения: >, <, ≥, ≤, = или ≠. Можно использовать >=, <=, !=.',
 position:'Введите «внутри», «на границе» или «вне».',
 'number-or-none':'Введите конечное действительное число или «нет».',
 'number-or-infinity':'Введите конечное число либо «бесконечно много» или ∞.',
 'parameter-set':'Запишите множество значений a: неравенство, промежуток, отдельные точки или ∅. В промежутках разделяйте границы знаком ; и используйте целые числа, десятичные числа или дроби.',
 'solution-set':'Запишите множество решений: неравенство, промежуток, отдельные точки или «нет решений». В промежутках разделяйте границы знаком ; и используйте целые числа, десятичные числа или дроби.',
 'root-set':'Перечислите корни через ; или введите ∅. Используйте целые числа, десятичные числа или дроби.',
 'interval-set':'Запишите промежутки с границами через ; и объединением ∪. Используйте целые числа, десятичные числа, дроби и ∞; отдельную точку заключите в {}.'
};
function recognize(field,input,checker){
 // Format is authored for the field, never inferred from its correct answers.
 // A syntactically valid but mathematically wrong choice remains an attempt.
 const type=field.answerFormat||'number';
 const source=String(input??'').trim().toLowerCase().replace(/[−–]/g,'-');
 const compact=source.replace(/\s+/g,'').replace(/≥/g,'>=').replace(/≤/g,'<=').replace(/≠/g,'!=');
 const finite=value=>!!value&&Number.isFinite(checker?.number(value));
 const relation=/^(?:[<>]=?|!?=)$/;
 const empty=/^(?:∅|нет(?:корней|решений)?|пустоемножество|\{\})$/;
 const infinity=/^(?:\+?∞|бесконечномного|бесконечность|infinity|\\infty)$/;
 function inequality(variable,implicit=false){
  const text=variable==='a'?compact.replace(/а/g,'a'):compact;
  const value=implicit&&/^[<>=!]/.test(text)?variable+text:text;
  const parts=value.split(/(<=|>=|!=|[<>=])/);
  if(parts.length!==3&&parts.length!==5)return false;
  if(parts.filter((part,i)=>i%2===0&&part===variable).length!==1)return false;
  return parts.every((part,i)=>i%2?relation.test(part):part===variable||finite(part));
 }
 function set(variable){
  const value=source.replace(new RegExp('^['+(variable==='a'?'aа':'x')+']\\s*∈\\s*'),'');
  return empty.test(compact)||/^(?:r|ℝ)$/.test(compact)||inequality(variable)||
   normalizeAnswerSet(value,false)!==null||normalizeAnswerSet(value,true)!==null;
 }
 let recognized=false;
 if(source)switch(type){
  case 'number':recognized=finite(source);break;
  case 'yes-no':recognized=/^(?:да|нет)$/.test(compact);break;
  case 'constraint':recognized=inequality('t',true);break;
  case 'monotonicity':recognized=/^(?:возрастает|убывает|невозрастает|неубывает|постоянна)$/.test(compact);break;
  case 'relation':recognized=relation.test(compact);break;
  case 'position':recognized=/^(?:внутри|награнице|вне)$/.test(compact);break;
  case 'number-or-none':recognized=compact==='нет'||finite(source);break;
  case 'number-or-infinity':recognized=infinity.test(compact)||finite(source);break;
  case 'parameter-set':recognized=!brokenNumber(source)&&(parameterRay(source)!==null||set('a'));break;
  case 'solution-set':recognized=set('x');break;
  case 'root-set':recognized=normalizeAnswerSet(source,true)!==null;break;
  case 'complete-set':recognized=completeSet(source,field.variable)!==null;break;
  case 'interval-set':recognized=normalizeAnswerSet(source,false)!==null;break;
 }
 return {recognized,format:field.format||answerFormats[type]||'Проверьте формат, указанный у поля.'};
}
function summary(storage,lessons){
 const result={total:0,completed:0,independent:0,assisted:0,proofPending:0,started:0,unavailable:0,sections:{}};
 for(const lesson of lessons||[]){const section=result.sections[lesson.exam]||(result.sections[lesson.exam]={total:0,completed:0,independent:0,assisted:0,proofPending:0,started:0});
  for(const task of lesson.tasks||[]){result.total++;section.total++;try{const raw=storage?.getItem(PREFIX+task.id);if(!raw)continue;const v=JSON.parse(raw);if(!valid(v,task.id)||v.solvedSteps.length>task.steps.length||v.drafts.steps.length>task.steps.length||v.drafts.final.length>task.final.length)throw Error();if(v.updatedAt){result.started++;section.started++;}if(v.completed){result.completed++;section.completed++;if(v.independent){result.independent++;section.independent++;}else{result.assisted++;section.assisted++;}if(task.proof){result.proofPending++;section.proofPending++;}}}catch(_){result.unavailable++;}}
 }
 return result;
}
const api={create,valid,independentSet,holeMistakes,matches,openAnswer,recognize,canonical,summary,normalizedProof,currentProofChecks,equationDraft,equationCheck,updateEquationDraft,PREFIX};root.ProfilePartTwoState=api;if(typeof module!=='undefined')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
