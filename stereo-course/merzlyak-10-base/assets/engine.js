(function(global){'use strict';
const collections=['main','ege','practical','research','selfcheck','theory','example'];
const reserved=new Set(['__proto__','prototype','constructor']);
const idOK=x=>typeof x==='string'&&/^[a-z][a-z0-9-]*$/.test(x)&&!reserved.has(x);
const textOK=x=>typeof x==='string'&&x.trim().length>0;
const stable=x=>JSON.stringify(x&&typeof x==='object'?Array.isArray(x)?x.map(v=>JSON.parse(stable(v))):Object.fromEntries(Object.keys(x).sort().map(k=>[k,JSON.parse(stable(x[k]))])):x);
const normalized=x=>String(x).trim().replace(/\s+/g,' ').replace(/−/g,'-');
const localChapter=source=>['main','theory'].includes(source.collection)?null:source.chapter||null;
const sourceGroup=entry=>stable([entry.kind,entry.source.bookId,entry.source.collection,localChapter(entry.source),entry.source.examTask||null,entry.kind==='theory'?entry.source.point:entry.source.exercise,entry.source.collection==='example'?entry.source.point||null:null]);
function coverageGroups(entries,available){
 const groups=new Map();for(const entry of entries){const id=sourceGroup(entry);if(!groups.has(id))groups.set(id,[]);groups.get(id).push(entry);}
 const result={exercises:0,theoryPoints:0,selfchecks:0,appendices:0,examples:0,availableExercises:0,availableTheoryPoints:0,availableSelfchecks:0,availableAppendices:0,availableExamples:0,partiallyAvailable:0};
 for(const group of groups.values()){const entry=group[0],bucket=entry.kind==='theory'?String(entry.source.point).startsWith('appendix-')?'appendices':'theoryPoints':entry.source.collection==='selfcheck'?'selfchecks':entry.source.collection==='example'?'examples':'exercises',count=group.filter(item=>available.has(item.id)).length;result[bucket]++;if(count===group.length)result['available'+bucket[0].toUpperCase()+bucket.slice(1)]++;else if(count)result.partiallyAvailable++;}
 return result;
}
function validateSource(source,book){
 const errors=[];
 if(!source||source.bookId!==book.id||!collections.includes(source.collection))return ['Unknown source book or collection'];
 for(const key of ['printedPages','pdfPages'])if(!Array.isArray(source[key])||!source[key].length||!source[key].every(n=>Number.isInteger(n)&&n>0&&n<=book.pdfPageCount)||new Set(source[key]).size!==source[key].length)errors.push('Invalid '+key);
 if(!errors.length&&(source.printedPages.length!==source.pdfPages.length||source.printedPages.some((n,i)=>source.pdfPages[i]!==n+1)))errors.push('PDF/printed page mismatch for this edition');
 if(source.collection==='ege'&&![3,6,8,14,16].includes(source.examTask))errors.push('Missing historical EGE task number');
 return errors;
}
function validateLessonData(lesson,book){
 const errors=[],bad=s=>errors.push(s);
 if(!lesson||lesson.schemaVersion!==1||!idOK(lesson.id)||!Number.isInteger(lesson.revision)||lesson.revision<1)return ['Invalid lesson identity'];
 if(!['exercise','theory'].includes(lesson.kind)||!textOK(lesson.title)||!['draft','in-review','reviewed'].includes(lesson.status))bad('Invalid lesson metadata');
 errors.push(...validateSource(lesson.source,book));
 if(lesson.kind==='exercise'&&!textOK(lesson.source?.exercise))bad('Exercise source number is required');
 if(lesson.kind==='theory'&&!textOK(lesson.source?.point))bad('Theory source point is required');
 if(!textOK(lesson.statement?.text)||!textOK(lesson.statement?.goal)||lesson.statement?.givens&&!lesson.statement.givens.every(textOK))bad('Incomplete condition');
 const model=lesson.visualization?.model,views=model?.views||{},points=model?.points||{},names=Object.keys(points),exists=n=>typeof n==='string'&&!reserved.has(n)&&Object.hasOwn(points,n);
 if(lesson.visualization?.type!=='scene3d'||!textOK(lesson.visualization?.caption)||!names.length)bad('Missing visualization');
 for(const name of names)if(reserved.has(name)||!Array.isArray(points[name])||points[name].length!==3||!points[name].every(Number.isFinite))bad('Invalid point '+name);
 const groups=(list,min,max)=>Array.isArray(list)&&list.every(a=>Array.isArray(a)&&a.length>=min&&a.length<=max&&a.every(exists));
 if(!groups(model?.edges,2,2)||model?.faces&&!groups(model.faces,3,Infinity)||model?.arrows&&!groups(model.arrows,2,2))bad('Invalid model segments/faces');
 if(!Object.hasOwn(views,'neutral'))bad('Missing neutral view');
 for(const [key,view] of Object.entries(views))if(reserved.has(key)||!textOK(view?.label)||view.segments&&!groups(view.segments,2,2)||view.polygon&&(!Array.isArray(view.polygon)||view.polygon.length>0&&view.polygon.length<3||!view.polygon.every(exists))||view.points&&(!Array.isArray(view.points)||!view.points.every(exists)))bad('Invalid model view '+key);
 for(const key of ['labelNames','neutralPoints'])if(model?.[key]&&(!Array.isArray(model[key])||!model[key].every(exists)))bad('Invalid model '+key);
 if(model?.labels&&Object.entries(model.labels).some(([key,value])=>!exists(key)||!textOK(value)))bad('Invalid model labels');
 const ids=new Set(),viewOK=view=>view===undefined||typeof view==='string'&&!reserved.has(view)&&Object.hasOwn(views,view);
 const unique=id=>{if(!idOK(id)||ids.has(id))bad('Invalid/duplicate content id');ids.add(id);};
 const inputOK=input=>textOK(input?.prompt)&&Array.isArray(input.accepted)&&input.accepted.length>0&&input.accepted.every(textOK)&&textOK(input.feedback);
 function helpCheck(items,depth=0){
  if(!Array.isArray(items)||depth>20){bad('Invalid help hierarchy');return;}
  for(const h of items){if(!h||typeof h!=='object'){bad('Invalid help item');continue;}unique(h.id);if(!textOK(h.question)||!textOK(h.text)||!viewOK(h.view)||h.theoryIds&&(!Array.isArray(h.theoryIds)||!h.theoryIds.every(idOK)))bad('Invalid help');if(h.children)helpCheck(h.children,depth+1);}
 }
 helpCheck(lesson.help);
 if(!Array.isArray(lesson.steps)||!lesson.steps.length)bad('Missing authored steps');
 else for(const step of lesson.steps){
  unique(step?.id);if(!textOK(step?.title)||!textOK(step?.prompt)||!textOK(step?.explanation)||!viewOK(step?.view)||step?.input&&!inputOK(step.input))bad('Incomplete step');
  if(!Array.isArray(step?.justifications)||!step.justifications.length)bad('Missing justification');
  else for(const j of step.justifications){if(!['given','definition','theorem'].includes(j?.kind)||!textOK(j?.text)||j.theoryId&&!idOK(j.theoryId))bad('Invalid justification');if(j.source)errors.push(...validateSource(j.source,book));}
 }
 const answer=lesson.answer;
 if(lesson.kind==='exercise'&&!answer)bad('Missing answer prompt');
 if(answer&&(!['manual','exact'].includes(answer.mode)||!textOK(answer.prompt)||answer.mode==='exact'&&(!Array.isArray(answer.accepted)||!answer.accepted.length||!answer.accepted.every(textOK))))bad('Invalid answer contract');
 if(!lesson.review||['source','mathematics','pedagogy'].some(k=>!['pending','passed'].includes(lesson.review[k])))bad('Missing review state');
 if(lesson.status==='reviewed'&&(['source','mathematics','pedagogy'].some(k=>lesson.review?.[k]!=='passed')||!textOK(lesson.review?.reviewer)||!/^\d{4}-\d\d-\d\dT/.test(lesson.review?.at)||!Number.isFinite(Date.parse(lesson.review.at))))bad('Review incomplete');
 return errors;
}
function validateLesson(lesson,book){try{return validateLessonData(lesson,book);}catch{return ['Malformed lesson structure'];}}
function inspectBundle(catalog,lessons,options={}){
 if(catalog?.schemaVersion!==1||!idOK(catalog.book?.id)||!textOK(catalog.book?.title)||!textOK(catalog.book?.edition)||!Number.isInteger(catalog.book?.pdfPageCount)||catalog.book.pdfPageCount<1||!Array.isArray(catalog.entries)||typeof catalog.inventoryComplete!=='boolean'||!Array.isArray(lessons))throw Error('Invalid course catalog');
 const issues=[],available=new Map(),contents=new Map(),duplicates=new Set(),entries=new Map(),sourceKeys=new Map();
 for(const lesson of lessons){if(!lesson||!idOK(lesson.id)){issues.push({id:null,errors:['Invalid lesson identity']});continue;}if(contents.has(lesson.id))duplicates.add(lesson.id);contents.set(lesson.id,lesson);}
 for(const entry of catalog.entries){
  if(!entry||!idOK(entry.id)||entries.has(entry.id)||!Number.isInteger(entry.revision)||entry.revision<1||!['exercise','theory'].includes(entry.kind)||!textOK(entry.title)||!['draft','in-review','reviewed'].includes(entry.status))throw Error('Duplicate/invalid inventory metadata');entries.set(entry.id,entry);
  const errors=validateSource(entry.source,catalog.book);if(errors.length)issues.push({id:entry.id,errors});
  const sourceKey=stable([entry.kind,entry.source?.collection,localChapter(entry.source||{}),entry.source?.examTask||null,entry.source?.exercise||null,entry.source?.point||null,entry.source?.subpart||null]);
  if(sourceKeys.has(sourceKey)){duplicates.add(entry.id);duplicates.add(sourceKeys.get(sourceKey));}else sourceKeys.set(sourceKey,entry.id);
 }
 for(const entry of catalog.entries){
  if(entry.status!=='reviewed')continue;
  const lesson=contents.get(entry.id),errors=lesson?validateLesson(lesson,catalog.book):['Missing authored lesson'];
  if(lesson?.testOnly===true&&options.allowTestFixtures!==true)errors.push('Engineering fixture is not published content');
  if(duplicates.has(entry.id))errors.push('Duplicate content/source identity');
  if(lesson&&['revision','kind','title','status','source'].some(k=>stable(lesson[k])!==stable(entry[k])))errors.push('Catalog/content mismatch');
  if(errors.length)issues.push({id:entry.id,errors});else available.set(entry.id,lesson);
 }
 const coverage={inventoried:catalog.entries.length,available:available.size,draft:catalog.entries.filter(x=>x.status==='draft').length,inReview:catalog.entries.filter(x=>x.status==='in-review').length,blocked:catalog.entries.filter(x=>x.status==='reviewed'&&!available.has(x.id)).length,inventoryComplete:catalog.inventoryComplete,...coverageGroups(catalog.entries,available)};
 return {available,coverage,issues};
}
function createApp(root,options){
 const {catalog,lessons}=options,{available,coverage,issues}=inspectBundle(catalog,lessons,options),doc=root.ownerDocument,win=doc.defaultView,math=options.math||win.StereoMath,sceneViewer=options.sceneViewer||win.TaskSceneViewer;
 let storage;try{storage=options.storage??win.localStorage;}catch{storage=null;}
 let current=null,state=null,key='',expected=null,viewer=null,dialogViewer=null,dialog=null,dialogView='neutral',locked=false,destroyed=false,refreshPersonal=()=>{};
 let catalogReturn=null;
 const theoryTrail=[];
 const cache=new Map();
 /* MERZLYAK_BOARD_BEGIN: optional isolated room state; standalone code is retained verbatim. */
 let boardCatalog=null;
 /* MERZLYAK_BOARD_END */
 function el(tag,text,attrs={}){const node=doc.createElement(tag);for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v);if(text!==undefined)math.appendText(node,readingText(String(text)));return node;}
 function setDisplayText(node,text){node.replaceChildren();math.appendText(node,readingText(String(text)));}
 const alerts=el('div',undefined,{class:'course-alerts','aria-live':'polite'}),view=el('main');root.replaceChildren(alerts,view);
 const siteNav=!options.boardSession?doc.querySelector('body>.course-nav'):null,navigation=siteNav?el('div',undefined,{class:'merzlyak-navigation'}):null,navigationLinks=siteNav?el('details',undefined,{class:'merzlyak-navigation-links'}):null,boardLink=siteNav?.querySelector('#course-board-link'),boardPosition=boardLink?doc.createComment('course-board-link'):null;
 if(navigation){navigationLinks.append(el('summary','Курсы'));siteNav.before(navigation);navigationLinks.append(siteNav);navigation.append(navigationLinks);if(boardLink){boardLink.replaceWith(boardPosition);navigation.append(boardLink);}}
 function status(text){if(![...alerts.children].some(node=>node.tagName==='P'&&node.textContent===text))alerts.append(el('p',text));}
 function safeRead(k){try{return storage?.getItem(k)||null;}catch{status('Сохранение в браузере недоступно. Оставь страницу открытой, чтобы сохранить текущие записи.');return null;}}
 // Personal outcomes stay in this browser; the shared room keeps its original wire contract.
 function initial(){return {draft:'',stepDrafts:{},revealed:0,assisted:false,checked:false,camera:null,...(!options.boardSession?{recordVersion:2,historyKnown:true,attempts:0,firstAnswer:null,outcome:'',manualSaved:false,plan:'',proofChecks:[false,false,false],explanations:[]}: {})};}
 function readState(raw,lesson=current){try{
  const saved=JSON.parse(raw);if(!saved||typeof saved!=='object'||Array.isArray(saved))return initial();
  const result={draft:typeof saved.draft==='string'?saved.draft:'',stepDrafts:saved.stepDrafts&&typeof saved.stepDrafts==='object'&&!Array.isArray(saved.stepDrafts)?saved.stepDrafts:{},revealed:Number.isInteger(saved.revealed)?Math.max(0,Math.min(saved.revealed,lesson.steps.length)):0,assisted:saved.assisted===true,checked:saved.checked===true,camera:saved.camera&&Number.isFinite(saved.camera.yaw)&&Number.isFinite(saved.camera.pitch)?saved.camera:null};
  if(!options.boardSession)Object.assign(result,{recordVersion:2,historyKnown:saved.recordVersion===2&&saved.historyKnown===true,attempts:Number.isSafeInteger(saved.attempts)&&saved.attempts>=0?saved.attempts:0,firstAnswer:typeof saved.firstAnswer==='string'?saved.firstAnswer:null,outcome:result.checked?(saved.recordVersion===2&&['first','corrected','assisted','legacy'].includes(saved.outcome)?saved.outcome:'legacy'):'',manualSaved:saved.manualSaved===true&&!!result.draft.trim(),plan:typeof saved.plan==='string'?saved.plan:'',proofChecks:[0,1,2].map(index=>saved.proofChecks?.[index]===true),explanations:lesson.steps.slice(0,result.revealed).filter(step=>Array.isArray(saved.explanations)&&saved.explanations.includes(step.id)).map(step=>step.id)});
  return result;
 }catch{return initial();}}
 const storageKey=lesson=>'mathExamTextbook.v1:'+catalog.book.id+':'+lesson.id+':r'+lesson.revision;
 const resumeKey='mathExamTextbook.route.v1:'+catalog.book.id;
 let resumeId=!options.boardSession?safeRead(resumeKey):null;
 function remember(id){if(options.boardSession)return;resumeId=id;try{storage?.setItem(resumeKey,id);}catch{status('Продолжение доступно в этой вкладке; сохранить его на устройстве не удалось.');}}
 function savedState(lesson){const k=storageKey(lesson);return readState(cache.get(k)?.raw||safeRead(k),lesson);}
 // These cards ask for a number without units or a ratio of areas. Compare
 // rational values exactly; other authored answers keep their textual contract.
 function decimalParts(text){
  const match=/^([+-]?)(\d+)(?:[.,](\d+))?$/.exec(text);
  if(!match)return null;
  const decimal=match[3]||'';
  return [BigInt(match[1]+match[2]+decimal),10n**BigInt(decimal.length)];
 }
 function rationalAnswer(text,ratio){
  if(text.length>256)return null;
  const parts=text.split(ratio?/\s*[:/]\s*/:/\s*\/\s*/);
  if(parts.length===1)return ratio?null:decimalParts(text);
  if(parts.length!==2)return null;
  const left=decimalParts(parts[0]),right=decimalParts(parts[1]);
  if(!left||!right||right[0]===0n)return null;
  if(ratio&&(left[0]<0n||right[0]<0n))return null;
  return [left[0]*right[1],left[1]*right[0]];
 }
 function matchesAnswer(accepted,input){
  const text=normalized(input),keys=accepted.map(normalized);
  if(keys.includes(text))return true;
  const ratio=keys.some(key=>key.includes(':'));
  const actual=rationalAnswer(text,ratio);
  if(!actual)return false;
  return keys.some(key=>{
   const target=rationalAnswer(key,ratio);
   return target&&target[0]*actual[1]===actual[0]*target[1];
  });
 }
 function answerHint(lesson,text){
  const hint=numberHints[lesson.id];
  if(!hint)return lesson.answer?.feedback||'Сверь ответ с условием задачи.';
  for(const [value,question]of Object.entries(hint[1]))if(matchesAnswer([value],text))return question;
  return hint[0];
 }
 function formatHint(lesson,input){
  const text=normalized(input),ratio=lesson.answer.accepted.some(key=>key.includes(':'));
  if(/[:/]$/.test(text))return 'Проверь запись дроби. После дробной черты или двоеточия нужен ненулевой знаменатель.';
  if(/[:/]\s*[+-]?0+(?:[.,]0+)?$/.test(text))return 'Делить на ноль нельзя. Проверь знаменатель.';
  if(!ratio&&/(?:[а-яa-z²³°]|см2|см3)$/i.test(text))return 'Оставь только число без единиц измерения и знака градуса.';
  if(!rationalAnswer(text,ratio))return ratio?'Запиши отношение площадей в порядке EBF к ABC через двоеточие или дробную черту.':'Запиши число без единиц. Десятичную дробь можно ввести с запятой или точкой, обыкновенную — через дробную черту.';
  return '';
 }
 function workStatus(value){
  if(value.checked)return {first:'С первого раза',corrected:'Исправил самостоятельно',assisted:'Ответ с помощью',legacy:'Прежний ответ: самостоятельность не определена'}[value.outcome]||'Ответ совпал';
  if(value.manualSaved)return 'Рассуждение сохранено — нужна проверка';
  if(value.assisted||value.revealed)return 'Разбор с помощью';
  if(value.draft.trim()||Object.values(value.stepDrafts).some(Boolean))return 'Черновик сохранён';
  if(value.plan?.trim())return 'План сохранён';
  return 'Можно начать';
 }
 function pointOf(lesson){const source=lesson.source;return source.point&&/^\d+$/.test(source.point)?Number(source.point):['main','selfcheck','example'].includes(source.collection)?Number(source.exercise?.match(/^(\d+)\./)?.[1])||null:source.collection==='practical'?Number(source.exercise?.match(/^paragraph-(\d+)$/)?.[1])||null:null;}
 const route=[...available.values()].filter(lesson=>lesson.kind==='theory'&&lesson.source.subpart==='обзор'&&pointOf(lesson)).sort((a,b)=>pointOf(a)-pointOf(b));
 function workDone(value){return value.checked||value.manualSaved;}
 function nextPractice(lesson){return [...available.values()].find(item=>item.source.collection==='main'&&pointOf(item)===pointOf(lesson)&&item.id!==lesson.id&&!workDone(savedState(item)));}
 function freshPractice(lesson){const point=pointOf(lesson);if(!point)return null;return [...available.values()].find(item=>item.kind==='exercise'&&item.id!==lesson.id&&pointOf(item)===point&&item.source.collection===lesson.source.collection&&item.answer?.mode===lesson.answer?.mode&&sourceGroup(item)!==sourceGroup(lesson)&&!cache.has(storageKey(item))&&!safeRead(storageKey(item)));}
 function nextTopic(lesson){return route.find(item=>pointOf(item)>pointOf(lesson));}
 function lessonButton(lesson,label,attribute){const button=el('button',label||displayTitle(lesson),{type:'button',...(attribute?{[attribute]:lesson.id}:{})});button.addEventListener('click',()=>open(lesson.id));return button;}
 function renderJourney(){
  if(options.boardSession||!route.length)return;
  const section=el('section',undefined,{class:'learning-journey','data-learning-journey':'','aria-label':'Мой путь по курсу'}),all=[...available.values()].map(lesson=>({lesson,value:savedState(lesson)}));
  const counts={first:0,corrected:0,assisted:0,legacy:0,manual:0};for(const {value}of all){if(value.checked)counts[value.outcome]++;else if(value.manualSaved)counts.manual++;}
  const resume=available.get(resumeId),example=available.get('merz-ex-20-025');
  const start=el('div',undefined,{class:'journey-start'});
  if(example){
   const illustration=el('img',undefined,{src:'assets/cube.svg',width:'360',height:'220',alt:'Куб с точками E на ребре AB, F на CC₁ и M на B₁C₁.'});
   const question=el('div',undefined,{class:'journey-question'});
   question.append(el('p','Как провести сечение куба через три точки?'),lessonButton(example,'Открыть задачу № 20.25','data-example'));
   start.append(question,illustration);
  }
  const actions=el('div',undefined,{class:'journey-actions'});
  if(resume)actions.append(lessonButton(resume,'Продолжить: '+displayTitle(resume),'data-resume'));
  else actions.append(lessonButton(route[0],'Начать с первой темы','data-start-route'));
  const exact=all.filter(item=>item.lesson.answer?.mode==='exact');
  const retry=exact.filter(item=>item.value.attempts&&!item.value.checked);
  function shortcut(kind,title,query=''){
   const button=el('button',title,{type:'button','data-catalog-shortcut':kind});
   button.addEventListener('click',()=>{
    const filter=view.querySelector('#catalog-kind'),search=view.querySelector('#catalog-search');
    search.value=query;
    view.querySelector('#catalog-collection').value='';
    view.querySelector('#catalog-chapter').value='';
    filter.value=kind;filter.dispatchEvent(new win.Event('change'));
    (kind?filter:search).focus({preventScroll:true});
    view.querySelector('.catalog-filters').scrollIntoView?.({block:'start'});
   });return button;
  }
  actions.append(shortcut('','Найти номер'));
  if(exact.length)actions.append(shortcut('exact','С проверкой ответа · '+exact.length));
  if(retry.length)actions.append(shortcut('retry','Исправить ошибки · '+retry.length));
  start.append(actions);section.append(start);
  section.append(el('h2','Мой путь по курсу'));
  const summary=el('details',undefined,{class:'journey-record'});
  summary.append(el('summary','Мои результаты в этом браузере'));
  const stats=el('ul',undefined,{class:'journey-stats','aria-label':'Результаты работы'});
  for(const [name,count]of [['С первого раза',counts.first],['Исправил сам',counts.corrected],['С помощью',counts.assisted],['Рассуждений на проверку',counts.manual]])stats.append(el('li',name+': '+count));
  summary.append(stats);if(counts.legacy)summary.append(el('p','Прежних совпавших ответов: '+counts.legacy+'. Данных о самостоятельности недостаточно.',{class:'journey-note'}));
  summary.append(el('p','Это результаты отдельных заданий. Просмотр объяснения и сохранение рассуждения не означают освоения темы.',{class:'journey-note'}));
  section.append(summary);
  const chapters=new Map();for(const lesson of route){const name=lesson.source.chapter||'Темы';if(!chapters.has(name))chapters.set(name,[]);chapters.get(name).push(lesson);}
  for(const [name,topics]of chapters){
   const group=el('details',undefined,{class:'journey-chapter'});group.append(el('summary',name));
   if(resume&&route.some(item=>pointOf(item)===pointOf(resume))?topics.some(item=>pointOf(item)===pointOf(resume)):chapters.keys().next().value===name)group.open=true;
   const list=el('ol',undefined,{class:'journey-topics'});
   for(const lesson of topics){const item=el('li',undefined,{'data-route-point':String(pointOf(lesson))}),entries=all.filter(x=>pointOf(x.lesson)===pointOf(lesson)),checked=entries.filter(x=>x.value.checked).length,manual=entries.filter(x=>x.value.manualSaved&&!x.value.checked).length,started=entries.some(x=>workStatus(x.value)!=='Можно начать');
    const independent=entries.filter(x=>x.value.checked&&['first','corrected'].includes(x.value.outcome)).length,recorded=checked+manual;
    item.append(lessonButton(lesson,lesson.title.replace(/ · обзор$/,''),'data-route-lesson'),el('span',started?'Ответов совпало: '+checked+' · Самостоятельно: '+independent+' · Рассуждений на проверку: '+manual:'Можно начать',{class:'journey-topic-status'}),el('progress',recorded+' из '+entries.length,{max:String(entries.length||1),value:String(recorded),'aria-label':'§ '+pointOf(lesson)+': карточки с сохранённым ответом или рассуждением'}),el('small',recorded+' из '+entries.length+' карточек с результатом или рассуждением',{class:'journey-meter-label'}));
    const point=pointOf(lesson);
    if(entries.some(x=>x.lesson.source.collection==='main'))item.append(shortcut('exercise','Задачи § '+point,'§ '+point));
    list.append(item);
   }group.append(list);section.append(group);
  }view.append(section);
 }
 function renderNext(lesson){
  if(options.boardSession||!pointOf(lesson))return;
  const nav=el('nav',undefined,{class:'journey-next','aria-label':'Дальше по теме'}),practice=nextPractice(lesson),topic=nextTopic(lesson),theory=route.find(item=>pointOf(item)===pointOf(lesson));

  if(theory&&lesson.kind!=='theory')nav.append(lessonButton(theory,'К объяснению § '+pointOf(lesson),'data-next-theory'));
  if(practice)nav.append(lessonButton(practice,lesson.kind==='theory'?'Перейти к практике: '+practice.source.exercise:'Следующая задача: '+practice.source.exercise,'data-next-practice'));
  if(topic)nav.append(lessonButton(topic,'Следующая тема: § '+pointOf(topic),'data-next-topic'));
  view.append(nav);
 }
 function freeze(){
  if(locked)return;locked=true;
  const note=el('section',undefined,{class:'course-conflict'});note.append(el('strong','В другом окне уже сохранена новая работа. Твои записи ниже можно скопировать.'),el('p',current.statement.text));
  const backup=el('textarea',undefined,{readonly:'',rows:'6','aria-label':'Записи прежнего окна'});backup.value=[state.draft,...(state.plan?['Мой план: '+state.plan]:[]),...Object.entries(state.stepDrafts).map(([id,value])=>id+': '+value)].join('\n');note.append(backup);
  const recover=el('button','Открыть сохранённую работу');recover.addEventListener('click',()=>{cache.delete(key);locked=false;open(current.id);recover.remove();});note.append(recover);alerts.append(note);
  view.querySelectorAll('input,textarea').forEach(node=>{node.readOnly=true;if(node.type==='checkbox')node.disabled=true;});view.querySelectorAll('button').forEach(node=>node.disabled=true);
 }
 function save(){
  if(locked||!current)return false;
  const latest=safeRead(key);if(latest!==expected){freeze();return false;}
  const raw=JSON.stringify(state);
  try{if(storage){storage.setItem(key,raw);expected=raw;cache.delete(key);}else cache.set(key,{raw,base:expected});}catch{cache.set(key,{raw,base:expected});status('Не удалось сохранить на устройстве. Текст остаётся в открытой странице.');}
  refreshPersonal();return true;
 }
 function assisted(){
  if(locked||!current)return false;
  // Restoring an already-open disclosure emits a native toggle. Reading old work
  // must not rewrite it merely to add the new personal outcome fields.
  if(state.assisted){if(safeRead(key)!==expected){freeze();return false;}return true;}
  state.assisted=true;return save();
 }
 function sourceText(source){return catalog.book.edition+' · стр. '+source.printedPages.join(', ')+' · PDF '+source.pdfPages.join(', ')+(source.point?' · пункт '+source.point:'')+(source.exercise?' · № '+source.exercise:'')+(source.subpart?' · '+source.subpart:'')+(source.examTask?' · номер ЕГЭ в книге: '+source.examTask:'');}
 function sourceNode(lesson){const details=el('details');details.append(el('summary','Где это в учебнике?'),el('p',sourceText(lesson.source)));return details;}
 function closeTheory(){if(!dialog)return;theoryTrail.length=0;dialogViewer?.destroy();dialogViewer=null;const old=dialog;dialog=null;if(old.close)old.close();old.remove();old._returnFocus?.focus();}
 function destroyScene(){closeTheory();viewer?.destroy();viewer=null;}
 function theoryButton(id){
  const lesson=available.get(id);if(!lesson||lesson.kind!=='theory')return null;
  const button=el('button','Почему? '+lesson.title,{type:'button'});button.addEventListener('click',()=>showTheory(id,button));return button;
 }
 function justifications(step,container){
  const details=el('details');details.append(el('summary','Почему этот переход верен?'));
  for(const j of step.justifications){const p=el('p',j.text);details.append(p);if(j.source)details.append(el('small',sourceText(j.source)));if(j.theoryId){const button=theoryButton(j.theoryId);if(button)details.append(button);}}
  container.append(details);
 }
 function showTheory(id,from,backState){
  if(current&&!assisted())return;const lesson=available.get(id);if(!lesson||lesson.kind!=='theory')return;
  if(dialog){const old=dialog;from=old._returnFocus;if(!backState)theoryTrail.push({id:old.dataset.theory,camera:dialogViewer?.getState(),view:dialogView,opened:[...old.querySelectorAll('details')].map((node,index)=>node.open?index:-1).filter(index=>index>=0)});dialogViewer?.destroy();dialogViewer=null;dialog=null;if(old.close)old.close();old.remove();}
  dialog=el('dialog',undefined,{class:'theory-dialog','aria-labelledby':'theory-dialog-title','data-theory':id});dialog._returnFocus=from;
  const shownDialog=dialog;let restoring=!!backState;dialogView='neutral';
  function selectTheoryView(view){if(restoring||dialog!==shownDialog)return;dialogView=view;dialogViewer?.setView(view);}
  const close=el('button',theoryTrail.length?'Назад к объяснению':'Вернуться к задаче',{type:'button'}),title=el('h2',lesson.title,{id:'theory-dialog-title'}),model=el('div',undefined,{class:'textbook-model task-scene'});
  close.addEventListener('click',()=>{if(theoryTrail.length){const previous=theoryTrail.pop();showTheory(previous.id,from,previous);}else closeTheory();});dialog.addEventListener('cancel',event=>{event.preventDefault();closeTheory();});
  function focusable(node){
   if(node.disabled||node.closest('[hidden],[inert]')||node.getAttribute('tabindex')==='-1')return false;
   for(let parent=node.parentElement;parent&&parent!==dialog;parent=parent.parentElement)if(parent.tagName==='DETAILS'&&!parent.open){const summary=[...parent.children].find(child=>child.tagName==='SUMMARY');if(!summary?.contains(node))return false;}
   const style=win.getComputedStyle?.(node);return style?.display!=='none'&&style?.visibility!=='hidden';
  }
  dialog.addEventListener('keydown',event=>{if(event.defaultPrevented)return;if(event.key==='Escape'){event.preventDefault();closeTheory();}if(event.key==='Tab'){const nodes=[...dialog.querySelectorAll('button,input,textarea,summary,a[href],[tabindex="0"]')].filter(focusable);if(event.shiftKey&&doc.activeElement===nodes[0]){event.preventDefault();nodes.at(-1).focus();}else if(!event.shiftKey&&doc.activeElement===nodes.at(-1)){event.preventDefault();nodes[0].focus();}}});
  dialog.append(close,title,el('p',topicQuestions[lesson.id]||lesson.statement.text),model,el('p',lesson.statement.goal),el('p',lesson.visualization.caption),sourceNode(lesson));
  const nestedHelp=el('div');mountHelp(lesson.help,nestedHelp,()=>({setView:selectTheoryView}));dialog.append(nestedHelp);
  const steps=el('div');for(const step of lesson.steps){const d=el('details');d.append(el('summary',step.title),el('p',stepQuestion(lesson,step,lesson.steps.indexOf(step))),el('p',step.explanation));justifications(step,d);d.addEventListener('toggle',()=>{if(d.isConnected&&d.open)selectTheoryView(step.view||'neutral');});steps.append(d);}dialog.append(steps);root.append(dialog);
  dialogViewer=sceneViewer.mount(model,taskModel(lesson),{lessonId:lesson.id,savedCamera:backState?.camera||openingCamera(lesson)});
  if(backState){
   const details=[...dialog.querySelectorAll('details')],pendingToggles=new Set((backState.opened||[]).map(index=>details[index]).filter(Boolean));
   const restoreSelected=()=>{if(dialog!==shownDialog)return;restoring=false;selectTheoryView(backState.view||'neutral');};
   // Native details emits queued toggle events. Suppress their DOM-order view
   // changes; restore the saved selected view after the final event's listeners.
   dialog.addEventListener('toggle',event=>{if(pendingToggles.delete(event.target)&&!pendingToggles.size)win.queueMicrotask(restoreSelected);},true);
   if(!pendingToggles.size)restoreSelected();else for(const detail of pendingToggles)detail.open=true;
  }
  if(dialog.showModal)dialog.showModal();else dialog.setAttribute('open','');close.focus();
 }
 function mountHelp(items,parent,target=()=>viewer){
  for(const item of items){const details=el('details',undefined,{'data-help':item.id}),summary=el('summary',item.question);details.append(summary,el('p',item.text));
   summary.addEventListener('click',event=>{if(!details.open&&!assisted())event.preventDefault();});
   details.addEventListener('toggle',()=>{if(details.isConnected&&details.open){if(!assisted())return;target()?.setView(item.view||'neutral');}});
   for(const id of item.theoryIds||[]){const button=theoryButton(id);if(button)details.append(button);}mountHelp(item.children||[],details,target);parent.append(details);
  }
 }
 function open(id){
  if(destroyed||locked)return false;const lesson=available.get(id);if(!lesson){status('Этот материал ещё не прошёл все проверки.');return false;}
  destroyScene();refreshPersonal=()=>{};current=lesson;key=storageKey(lesson);expected=safeRead(key);const cached=cache.get(key);state=readState(cached?.raw||expected);view.replaceChildren();
  if(!options.boardSession){root.classList.add('merzlyak-personal');doc.body.classList.add('merzlyak-task-active');if(navigationLinks)navigationLinks.open=false;}
  remember(lesson.id);
  win.history?.replaceState(null,'','#'+lesson.id);
  // Some reviewed cards repeat the result both as a goal and in the
  // response prompt. Keep the condition intact and defer that exact suffix.
  const conclusion=lesson.answer?.mode==='manual'&&lesson.answer.prompt.endsWith('Ожидаемый вывод: '+lesson.statement.goal)?lesson.statement.goal:null;
  const back=el('button','← Все материалы курса',{type:'button'});back.addEventListener('click',home);
  const header=el('header');header.append(back,el('p',lesson.kind==='theory'?'Теория':'Задача'),el('h1',displayTitle(lesson)));if(!options.boardSession)header.append(el('p',workStatus(state),{class:'lesson-work-status','data-work-status':'',role:'status'}));view.append(header);
  const layout=el('div',undefined,{class:'textbook-layout'}),main=el('section',undefined,{class:'textbook-main'}),side=el('aside',undefined,{class:'textbook-help','aria-label':'Помощь к текущей задаче'}),model=el('div',undefined,{class:'textbook-model task-scene','data-main-model':''});
  const prompt=options.boardSession?main:el('div',undefined,{class:'merzlyak-prompt'});
  const opener=topicQuestions[lesson.id];
  prompt.append(el('p',opener||lesson.statement.text,{class:'textbook-condition'}));if(lesson.statement.givens?.length){const list=el('ul');for(const text of lesson.statement.givens)list.append(el('li',text));prompt.append(list);}
  if(!conclusion&&!opener&&showGoal(lesson))prompt.append(el('p',lesson.statement.goal,{class:'textbook-goal'}));
  let hintButton=null,hintOffer=null,challenge=null,compare=null;
  if(options.boardSession)main.append(model,el('p',lesson.visualization.caption),sourceNode(lesson));
  else{
   const figure=el('div',undefined,{class:'merzlyak-figure'}),guide=el('div',undefined,{class:'merzlyak-model-guide',id:'model-guide',hidden:''});guide.append(el('p',lesson.visualization.caption),el('p',lesson.visualization.model.planar?'Сопоставь обозначения на рисунке с условием. Какие связи заданы, а какие ещё надо доказать?':'Найди на модели объекты из условия. Поверни её и сравни: какие связи сохраняются? Рисунок помогает проверить догадку, но не заменяет доказательство.'));
   figure.append(model,guide);main.append(prompt,figure);
   const actions=el('div',undefined,{class:'merzlyak-task-actions','aria-label':'Как продолжить задачу'}),inspect=el('button','Как читать рисунок',{type:'button','data-inspect-model':'','aria-expanded':'false','aria-controls':'model-guide'}),attempt=el('button','Попробую сам',{type:'button','data-try-answer':''});hintButton=el('button','Подсказка по шагу',{type:'button','data-step-hint':''});
   inspect.addEventListener('click',()=>{guide.hidden=!guide.hidden;inspect.setAttribute('aria-expanded',String(!guide.hidden));if(!guide.hidden){model.querySelector('svg')?.focus();guide.scrollIntoView?.({block:'nearest'});}});
   attempt.addEventListener('click',()=>{const input=main.querySelector('#final-answer');input?.focus();input?.scrollIntoView?.({block:'center'});});actions.append(inspect);if(lesson.answer)actions.append(attempt);main.append(actions,hintButton);
   const planBox=el('details',undefined,{class:'merzlyak-plan'}),plan=el('textarea',undefined,{id:'personal-plan','data-personal-plan':'',rows:'2',placeholder:'Что предполагаю? С какого свойства или построения начну?'});plan.value=state.plan;
   plan.addEventListener('input',()=>{if(locked)return;state.plan=plan.value;save();});planBox.append(el('summary','Черновик решения'),el('label','С чего начнёшь?',{for:'personal-plan'}),plan,el('small','Это личная запись, без автоматической проверки. Она сохранится вместе с задачей.'));main.append(planBox);
  }
  if(lesson.answer){
   const form=el('form',undefined,{'data-final-form':''}),label=el('label',answerLabel(lesson,conclusion),{for:'final-answer'}),input=el(lesson.answer.mode==='manual'?'textarea':'input',undefined,{id:'final-answer',autocomplete:'off'}),check=el('button',lesson.answer.mode==='manual'?'Сохранить рассуждение':'Проверить ответ',{type:'submit'}),feedback=el('p',undefined,{role:'status','data-final-feedback':''});input.value=state.draft;
   const diagnostic=!options.boardSession&&lesson.answer.mode==='exact'&&numberHints[lesson.id]
    ?el('button','Подсказка к моему ответу',{type:'button','data-answer-hint':'',hidden:''}):null;
   diagnostic?.addEventListener('click',()=>{
    if(!assisted())return;
    setDisplayText(feedback,answerHint(lesson,input.value));feedback.focus();diagnostic.hidden=true;
   });
   feedback.tabIndex=-1;
   input.addEventListener('input',()=>{
    state.draft=input.value;
    feedback.replaceChildren();if(diagnostic)diagnostic.hidden=true;
    if(options.boardSession)feedback.dataset.boardFeedback='none';
    if(!options.boardSession&&lesson.answer.mode==='manual'&&!state.draft.trim())state.manualSaved=false;
    save();
   });
   form.addEventListener('submit',event=>{event.preventDefault();if(locked)return;state.draft=input.value;
    // Open native disclosures count as help even before their queued toggle fires.
    if(side.querySelector('[data-main-help][open], [data-main-help] details[open]'))state.assisted=true;
    if(!save())return;
    if(!options.boardSession&&!state.draft.trim()){if(lesson.answer.mode==='manual'&&state.manualSaved){state.manualSaved=false;save();}setDisplayText(feedback,lesson.answer.mode==='manual'?'Сначала запиши своё рассуждение.':'Сначала введи ответ. Пустая запись не считается попыткой.');return;}
    if(lesson.answer.mode==='manual'){
     if(!options.boardSession){state.manualSaved=!!state.draft.trim();save();setDisplayText(header.querySelector('[data-work-status]'),workStatus(state));}
     setDisplayText(feedback,options.boardSession||state.draft.trim()?'Рассуждение сохранено. Его обоснованность нужно обсудить с учителем.':'Сначала запиши своё рассуждение.');return;
    }
    const correct=matchesAnswer(lesson.answer.accepted,input.value);
    if(!options.boardSession){
     if(!state.checked){state.attempts++;if(state.firstAnswer===null)state.firstAnswer=input.value;if(correct){state.checked=true;state.outcome=!state.historyKnown?'legacy':state.assisted?'assisted':state.attempts===1?'first':'corrected';}}
     const format=correct?'':formatHint(lesson,input.value);
     if(diagnostic)diagnostic.hidden=correct||!!format;
     setDisplayText(feedback,correct?'Ответ совпал. '+workStatus(state)+'.':format||'Ответ пока не совпал. Можно исправить его самостоятельно или попросить подсказку.');
     setDisplayText(header.querySelector('[data-work-status]'),workStatus(state));
    }else{
     setDisplayText(feedback,correct?(state.checked?'Этот ответ уже проверен.':state.assisted?'Ответ совпал с проверенным после обращения к помощи.':'Ответ совпал с проверенным. Решено самостоятельно.'):(formatHint(lesson,input.value)||answerHint(lesson,input.value)));if(correct)state.checked=true;else state.assisted=true;
    }save();
   });form.append(label,input,check);
   if(!options.boardSession&&lesson.answer.mode==='manual')form.append(el('small','Запись останется в этом браузере. Обсуди доказательство с учителем.',{class:'manual-note'}));
   form.append(feedback);
   if(diagnostic)form.append(diagnostic);
   if(conclusion&&!options.boardSession){
    compare=el('button','Сверить вывод с разбором',{type:'button','data-compare-conclusion':'','aria-expanded':'false','aria-controls':'reviewed-conclusion',hidden:''});
    const output=el('p',undefined,{id:'reviewed-conclusion',role:'status',hidden:''});
    compare.addEventListener('click',()=>{
     if(!state.manualSaved||!assisted())return;
     output.hidden=!output.hidden;compare.setAttribute('aria-expanded',String(!output.hidden));
     setDisplayText(compare,output.hidden?'Сверить вывод с разбором':'Скрыть вывод');
     setDisplayText(output,output.hidden?'':conclusion+' Сравни со своей записью и проверь обоснование каждого перехода.');
    });
    input.addEventListener('input',()=>{
     output.hidden=true;output.replaceChildren();compare.setAttribute('aria-expanded','false');setDisplayText(compare,'Сверить вывод с разбором');
    });
    form.append(compare,output);
   }
   if(!options.boardSession){hintOffer=el('button','Открыть следующий шаг подсказки',{type:'button','data-hint-offer':'',hidden:''});form.append(hintOffer);
    if(lesson.answer.mode==='manual'){const checklist=el('fieldset',undefined,{class:'merzlyak-proof-checks'});checklist.append(el('legend','Проверка по трём вопросам'),el('p','Это твоя оценка записи, не автоматическая проверка доказательства.'));
     for(const [index,text]of ['Я использовал все необходимые данные условия.','Каждый переход опирается на определение, свойство или теорему.','Вывод отвечает на вопрос задачи.'].entries()){const row=el('label'),box=el('input',undefined,{type:'checkbox','data-proof-check':String(index)});box.checked=state.proofChecks[index];box.addEventListener('change',()=>{if(locked)return;state.proofChecks[index]=box.checked;save();});row.append(box,el('span',text));checklist.append(row);}
     const selfCheck=el('details',undefined,{class:'proof-checklist'});
     selfCheck.append(el('summary','Как проверить своё рассуждение?'),checklist);
     form.append(selfCheck);
    }
   }main.append(form);
  }
  const help=el('details',undefined,{'data-main-help':''}),summary=el('summary','Подсказки и разбор по шагам'),helpBody=el('div');summary.addEventListener('click',event=>{if(!help.open&&!assisted())event.preventDefault();});help.addEventListener('toggle',()=>{if(help.isConnected&&help.open)assisted();});help.append(summary,helpBody);mountHelp(lesson.help,helpBody);
  const steps=el('section',undefined,{'data-steps':''}),next=el('button','Разобрать по шагам',{type:'button'});helpBody.append(steps,next);
  function stepView(index){
   if(lesson.id==='merz-ex-20-025'&&index===1)return 'trace';
   if(lesson.id==='merz-ex-20-089'&&index!==2)return 'faces';
   return lesson.steps[index].view||'neutral';
  }
  function addStep(index){const step=lesson.steps[index],section=el('section',undefined,{class:'textbook-step','data-step':step.id});const question=stepQuestion(lesson,step,index);
   section.append(el('h3',step.title),el('p',question));const explain=el('details'),explainSummary=el('summary','Показать объяснение');explain.append(explainSummary,el('p',step.explanation));justifications(step,explain);section.append(explain);
   if(!options.boardSession){explain.dataset.stepExplanation=step.id;explain.open=state.explanations.includes(step.id);explainSummary.addEventListener('click',event=>{if(!assisted()){event.preventDefault();return;}state.explanations=state.explanations.filter(id=>id!==step.id);if(!explain.open)state.explanations.push(step.id);if(!save())event.preventDefault();});}
   if(step.input){const form=el('form'),fieldId='step-'+step.id,input=el('input',undefined,{id:fieldId,autocomplete:'off'}),feedback=el('p',undefined,{role:'status'});input.value=state.stepDrafts[step.id]||'';input.addEventListener('input',()=>{state.stepDrafts[step.id]=input.value;save();});form.append(el('label',step.input.prompt,{for:fieldId}),input,el('button','Проверить этот шаг',{type:'submit'}),feedback);form.addEventListener('submit',event=>{event.preventDefault();if(!assisted())return;setDisplayText(feedback,matchesAnswer(step.input.accepted,input.value)?'Ответ на этот шаг совпал.':step.input.feedback);});section.append(form);}
   const onModel=el('button','Показать на рисунке',{type:'button'});onModel.addEventListener('click',()=>{if(assisted()){viewer?.setView(stepView(index));if(!options.boardSession)model.scrollIntoView?.({block:'center'});}});section.append(onModel);steps.append(section);
  }
  for(let i=0;i<state.revealed;i++)addStep(i);if(state.revealed>0){help.open=true;state.assisted=true;}
  function nextLabel(){next.hidden=state.revealed>=lesson.steps.length;next.textContent=state.revealed?'Следующий шаг':'Разобрать по шагам';if(hintButton)hintButton.textContent=next.hidden?'Вернуться к открытым шагам':'Подсказка по шагу';}nextLabel();
  function revealStep(){if(!assisted()||state.revealed>=lesson.steps.length)return;const index=state.revealed;state.revealed++;if(!save())return;addStep(index);viewer?.setView(stepView(index));nextLabel();}
  next.addEventListener('click',revealStep);
  function personalHint(){if(locked)return;if(state.revealed<lesson.steps.length)revealStep();if(locked)return;help.open=true;steps.lastElementChild?.scrollIntoView?.({block:'start'});}
  hintButton?.addEventListener('click',personalHint);hintOffer?.addEventListener('click',personalHint);
  side.append(help);layout.append(main,side);view.append(layout);viewer=sceneViewer.mount(model,taskModel(lesson),{lessonId:lesson.id,savedCamera:state.camera||openingCamera(lesson),onChange:camera=>{state.camera=camera;save();}});if(cached&&cached.base!==expected)freeze();
  if(!options.boardSession){
   // Move only the neutral drawing's reading notes behind the model action. Controls
   // and the selected authored view stay next to the drawing; no help is implied.
   const guide=main.querySelector('#model-guide');for(const note of model.querySelectorAll('.am-help,.am-note'))guide.append(note);
   side.append(sourceNode(lesson));challenge=el('section',undefined,{class:'merzlyak-fresh-task','data-fresh-offer':'',hidden:''});view.append(challenge);
   refreshPersonal=()=>{
    const edited=state.checked&&lesson.answer?.mode==='exact'&&!matchesAnswer(lesson.answer.accepted,state.draft);
    setDisplayText(header.querySelector('[data-work-status]'),edited?'Ранее решено. Проверь новую запись отдельно.':workStatus(state));
    if(compare)compare.hidden=!state.manualSaved;
    if(hintOffer)hintOffer.hidden=state.checked||state.attempts<2||state.revealed>=lesson.steps.length;
    challenge.hidden=lesson.kind!=='exercise'||!(state.assisted||state.checked||state.manualSaved);if(challenge.hidden)return;
    const fresh=freshPractice(lesson),theory=route.find(item=>pointOf(item)===pointOf(lesson));challenge.replaceChildren(el('h2','Проверить себя на другой задаче'));
    if(fresh){const retry=el('button','Попробовать № '+fresh.source.exercise,{type:'button','data-fresh-task':fresh.id});retry.addEventListener('click',()=>{if(cache.has(storageKey(fresh))||safeRead(storageKey(fresh))){refreshPersonal();status('Предложенная задача уже начата в другом окне. Список обновлён; прежние записи сохранены.');return;}open(fresh.id);});challenge.append(el('p','Другая ещё не начатая задача в этой теме и разделе. Условие и способ решения могут отличаться; твоя история здесь сохранится.'),retry);}
    else{challenge.append(el('p',pointOf(lesson)?'Другой ещё не начатой задачи с таким способом ответа в этой теме и разделе нет. Можно вернуться к теме или продолжить эту карточку: прежняя история сохранится.':'Для этой карточки пока нет отдельной задачи с подтверждённой привязкой к той же теме. Можно продолжить здесь или вернуться к материалам курса; прежняя история сохранится.'));if(theory)challenge.append(lessonButton(theory,'Вернуться к теме § '+pointOf(lesson),'data-fresh-topic'));}
   };refreshPersonal();
  }
  renderNext(lesson);
  if(!options.boardSession)win.scrollTo?.(0,0);
  return true;
 }
 function home(){if(destroyed||locked)return;destroyScene();refreshPersonal=()=>{};if(!options.boardSession){root.classList.remove('merzlyak-personal');doc.body.classList.remove('merzlyak-task-active');}current=null;state=null;view.replaceChildren();win.history?.replaceState(null,'',win.location.pathname+win.location.search);
  const title=el('h1',catalog.book.title);
  if(!options.boardSession){
   const heading=el('header',undefined,{class:'course-heading'});
   const numbered=[...available.values()].filter(l=>l.source.collection==='main'||l.source.chapter==='Дополнительные задачи');
   const count=new Set(numbered.map(sourceGroup)).size;
   heading.append(title,el('p',count+' номеров · '+coverage.available+' карточек'));
   view.append(heading);
  }else view.append(title);
  renderJourney();
  if(options.boardSession)view.append(el('p',catalog.book.edition),el('p','В учебнике учтено задач: '+coverage.exercises+'; пунктов теории: '+coverage.theoryPoints+(coverage.selfchecks?'; вопросов самопроверки: '+coverage.selfchecks:'')+(coverage.appendices?'; приложений: '+coverage.appendices:'')+'. Полностью доступны задачи: '+coverage.availableExercises+'; пункты теории: '+coverage.availableTheoryPoints+(coverage.availableSelfchecks?'; вопросы самопроверки: '+coverage.availableSelfchecks:'')+'.'),el('p','Доступно разборов и частей задач: '+coverage.available+'. Остальные материалы готовятся.'));
  else{const inventory=el('details',undefined,{class:'course-inventory'});inventory.append(el('summary','Что входит в курс'),el('p',catalog.book.edition),el('p','Отдельные пункты одного номера могут занимать несколько карточек. В общее число карточек также входят теория, вопросы для самопроверки, практические и проектные работы.'));view.append(inventory);}
  if(!coverage.inventoryComplete)view.append(el('p','Список учебника ещё дополняется. Эти числа пока не означают полное покрытие книги.',{class:'course-note'}));
  if(!available.size)view.append(el('p','Проверенные материалы пока не опубликованы.'));
  const controls=el('section',undefined,{class:'catalog-filters','aria-label':'Найти материал'}),search=el('input',undefined,{id:'catalog-search',type:'search',placeholder:'Номер задачи, пункт или название'});
  const collectionNames={main:'Основные задачи',ege:'ЕГЭ в учебнике',practical:'Практические задачи',research:'Исследования',selfcheck:'Вопросы для самопроверки',theory:'Теория',example:'Разобранные примеры'};
  function select(id,label,choices){const box=el('label',label,{for:id}),node=el('select',undefined,{id});for(const [value,title] of choices)node.append(el('option',title,{value}));box.append(node);controls.append(box);return node;}
  controls.append(el('label','Найти номер или тему',{for:'catalog-search'}),search);
  const personalKinds=options.boardSession?[]:[['exact','С проверкой ответа'],['retry','Исправить ошибки']];
  const kind=select('catalog-kind','Тип',[['','Все материалы'],['exercise','Задачи'],['theory','Теория'],...personalKinds]);
  const collection=select('catalog-collection','Раздел',[['','Все разделы'],...collections.filter(name=>catalog.entries.some(entry=>entry.source.collection===name)).map(name=>[name,collectionNames[name]])]);
  const chapters=[...new Set(catalog.entries.map(entry=>entry.source.chapter||''))].filter(Boolean).sort((a,b)=>a.localeCompare(b,'ru',{numeric:true}));
  const chapter=select('catalog-chapter','Глава',[['','Все главы'],...chapters.map(name=>[name,name])]);
  const results=el('div',undefined,{class:'catalog-results','aria-live':'polite'});
  if(!options.boardSession){
   const area=el('div',undefined,{class:'course-catalog'});
   search.placeholder='Например, 6.34, § 16 или сечение';
   area.append(controls,results);
   const journey=view.querySelector('[data-learning-journey]');
   if(journey){
    const contents=el('div',undefined,{class:'course-contents'});
    contents.append(...[...journey.children].slice(1),view.querySelector('.course-inventory'));
    journey.append(contents,area);
   }else view.append(area);
  }else view.append(controls,results);
  let readyPage=0,pendingPage=0;
  function renderResults(){
   results.replaceChildren();const q=search.value.trim().toLocaleLowerCase('ru').replace(/ё/g,'е'),number=q.match(/^(?:№\s*)?(\d+(?:\.\d+)?)$/)?.[1];
   const paragraph=q.match(/^§\s*(\d+)$/)?.[1];
   const filtered=catalog.entries.filter(entry=>{const s=entry.source;if(kind.value==='exact'||kind.value==='retry'){
    const lesson=available.get(entry.id);
    if(lesson?.answer?.mode!=='exact')return false;
    if(kind.value==='retry'){const work=savedState(lesson);if(!work.attempts||work.checked)return false;}
   }else if(kind.value&&entry.kind!==kind.value)return false;
   if(collection.value&&s.collection!==collection.value||chapter.value&&s.chapter!==chapter.value)return false;if(!q)return true;if(paragraph)return pointOf(entry)===Number(paragraph);if(number)return (entry.kind==='theory'?s.point:s.exercise)===number;return [entry.title,s.exercise,s.point,s.subpart,s.chapter,collectionNames[s.collection],s.examTask?'ЕГЭ '+s.examTask:''].filter(Boolean).join(' ').toLocaleLowerCase('ru').replace(/ё/g,'е').includes(q);});
   const ready=filtered.filter(entry=>available.has(entry.id)),pending=filtered.filter(entry=>!available.has(entry.id)),groups=new Map();for(const entry of pending){const group=sourceGroup(entry);if(!groups.has(group))groups.set(group,[]);groups.get(group).push(entry);}
   if(!options.boardSession&&!pending.length)results.append(el('p','Карточек в подборке · '+ready.length));
   else results.append(el('p','Найдено карточек: '+filtered.length+'. Доступно: '+ready.length+'. Ещё готовятся: '+pending.length+'.'));
   function pager(parent,count,page,move){const total=Math.ceil(count/24);if(total<2)return;const nav=el('nav',undefined,{'aria-label':'Страницы списка'}),prev=el('button','← Назад',{type:'button'}),next=el('button','Далее →',{type:'button'});prev.disabled=page===0;next.disabled=page>=total-1;prev.addEventListener('click',()=>move(page-1));next.addEventListener('click',()=>move(page+1));nav.append(prev,el('span',(page+1)+' / '+total),next);parent.append(nav);}
   const readySection=el('section',undefined,{'data-catalog-ready':''});if(options.boardSession)readySection.append(el('h2','Можно изучать сейчас'));if(!ready.length)readySection.append(el('p','По этому запросу проверенных материалов пока нет.'));readyPage=Math.min(readyPage,Math.max(0,Math.ceil(ready.length/24)-1));
   for(const entry of ready.slice(readyPage*24,(readyPage+1)*24)){const article=el('article'),button=el('button',displayTitle(entry),{type:'button','data-lesson':entry.id});button.addEventListener('click',()=>{
     if(!options.boardSession)catalogReturn={id:entry.id,search:search.value,kind:kind.value,collection:collection.value,chapter:chapter.value,readyPage,pendingPage};
     open(entry.id);
    });
    if(options.boardSession)article.append(button,el('p',sourceText(entry.source)));
    else{
     const source=entry.source,record=workStatus(savedState(available.get(entry.id)));
     article.append(el('small',collectionNames[source.collection]+' · с. '+source.printedPages.join(', ')),button);
     if(record!=='Можно начать')article.append(el('p',record,{class:'catalog-work-status'}));
    }
    readySection.append(article);}pager(readySection,ready.length,readyPage,page=>{readyPage=page;renderResults();if(!options.boardSession)results.querySelector('[data-lesson]')?.focus();});results.append(readySection);
   if(pending.length){const pendingSection=el('details',undefined,{'data-catalog-pending':''});pendingSection.append(el('summary','Учтены, но ещё не готовы: '+groups.size+' номеров / пунктов'));const groupList=[...groups.values()];pendingPage=Math.min(pendingPage,Math.max(0,Math.ceil(groupList.length/24)-1));
    for(const group of groupList.slice(pendingPage*24,(pendingPage+1)*24)){const entry=group[0],s=entry.source,article=el('article'),identity=entry.kind==='theory'?(String(s.point).startsWith('appendix-')?'Приложение '+s.point.slice(9):'Пункт '+s.point):'№ '+s.exercise;article.append(el('h3',identity+' · '+collectionNames[s.collection]+(s.examTask?' · исторический номер ЕГЭ '+s.examTask:'')),el('p',group.map(item=>item.title).join('; ')),el('p','Разбор ещё готовится.'));pendingSection.append(article);}
    pager(pendingSection,groupList.length,pendingPage,page=>{pendingPage=page;renderResults();results.querySelector('[data-catalog-pending]').open=true;});results.append(pendingSection);
   }
  }
  function filterChanged(){readyPage=0;pendingPage=0;renderResults();}
  search.addEventListener('input',filterChanged);
  for(const node of [kind,collection,chapter])node.addEventListener('change',filterChanged);
  const previous=catalogReturn;
  catalogReturn=null;
  if(previous){
   search.value=previous.search;kind.value=previous.kind;collection.value=previous.collection;
   chapter.value=previous.chapter;readyPage=previous.readyPage;pendingPage=previous.pendingPage;
  }
  renderResults();
  if(previous)(results.querySelector('[data-lesson="'+previous.id+'"]')||results.querySelector('[data-lesson]')||kind).focus();
  else if(!options.boardSession)win.scrollTo?.(0,0);
 /* MERZLYAK_BOARD_BEGIN: semantic catalog state, activated only by the registered wrapper. */
  if(options.boardSession)boardCatalog={
   read:()=>({search:search.value,kind:kind.value,collection:collection.value,chapter:chapter.value,readyPage,pendingPage}),
   apply(value){search.value=value.search;kind.value=value.kind;collection.value=value.collection;chapter.value=value.chapter;readyPage=value.readyPage;pendingPage=value.pendingPage;renderResults();}
  };
 /* MERZLYAK_BOARD_END */
 }
 /* MERZLYAK_BOARD_BEGIN: current-card mirror; no personal progress is imported or credited. */
 if(options.boardSession){
  const session=options.boardSession,copy=value=>JSON.parse(JSON.stringify(value));
  let applying=false,catalogState={search:'',kind:'',collection:'',chapter:'',readyPage:0,pendingPage:0};
  const pendingToggles=new Map(),oldSave=save,oldAssisted=assisted,oldOpen=open,oldHome=home,oldTheory=showTheory;
  const announcements={none:'',rotate:'Вид модели изменён. Геометрия осталась прежней.',reset:'Исходный вид модели восстановлен.'};
  const announcement=node=>Object.keys(announcements).find(key=>announcements[key]===(node?.querySelector('.am-sr-only')?.textContent||''))||'none';
  const opened=node=>[...node.querySelectorAll('details')].flatMap((detail,index)=>detail.open?[index]:[]);
  const selected=node=>node?.querySelector('svg[data-view]')?.dataset.view||'neutral';
  function modelState(node,instance){return {camera:instance.getState(),view:selected(node),announcement:announcement(node)};}
  function theoryState(){return dialog?{id:dialog.dataset.theory,camera:dialogViewer.getState(),view:dialogView,opened:opened(dialog),announcement:announcement(dialog)}:null;}
  function setAnnouncement(node,value){const output=node?.querySelector('.am-sr-only');if(output)output.textContent=announcements[value];}
  function restoreDetails(node,indexes){
   const indices=new Set(indexes);
   [...node.querySelectorAll('details')].forEach((detail,index)=>{
    // A newly rendered open disclosure already has a queued native toggle.
    // Suppress its teaching side effects as well as the toggles changed below.
    if(detail.open||detail.open!==indices.has(index))pendingToggles.set(detail,indices.has(index));
    detail.open=indices.has(index);
   });
  }
  function feedbackText(lesson,kind){
   if(kind==='wrong'&&lesson.answer?.mode==='exact')return formatHint(lesson,state.draft)||answerHint(lesson,state.draft);
   return {none:'',manual:'Рассуждение сохранено. Его обоснованность нужно обсудить с учителем.',already:'Этот ответ уже проверен.',assisted:'Ответ совпал с проверенным после обращения к помощи.',independent:'Ответ совпал с проверенным. Решено самостоятельно.',wrong:lesson.answer?.feedback||'Проверь ответ. Можно раскрыть помощь рядом с условием.'}[kind];}
  function getState(){
   if(!current){if(boardCatalog)catalogState=boardCatalog.read();return {version:1,bookId:catalog.book.id,lessonId:null,work:null,catalog:{...copy(catalogState),search:session.encodeText(catalogState.search)},view:null};}
   const model=modelState(view.querySelector('[data-main-model]'),viewer),work=copy(Object.fromEntries(['draft','stepDrafts','revealed','assisted','checked','camera'].map(name=>[name,state[name]])));work.camera=copy(model.camera);
   work.draft=session.encodeText(work.draft);for(const id of Object.keys(work.stepDrafts))work.stepDrafts[id]=session.encodeText(work.stepDrafts[id]);
   const feedback={final:view.querySelector('[data-final-feedback]')?.dataset.boardFeedback||'none',steps:{}};
   for(const section of view.querySelectorAll('[data-step]')){const output=section.querySelector('form [role=status]');if(output)feedback.steps[section.dataset.step]=output.dataset.boardFeedback||'none';}
   return {version:1,bookId:catalog.book.id,lessonId:current.id,work,catalog:{...copy(catalogState),search:session.encodeText(catalogState.search)},view:{model,opened:opened(view),feedback,theory:{active:theoryState(),trail:theoryTrail.map(item=>({...copy(item),announcement:item.announcement||'none'}))}}};
  }
  save=function(){return applying?true:oldSave();};
  assisted=function(){return applying?true:oldAssisted();};
  open=function(id){
   if(!available.has(id))return oldOpen(id);
   if(!applying){if(!current&&boardCatalog)catalogState=boardCatalog.read();if(current?.id!==id){session.clearStorage();cache.clear();}}
   const result=oldOpen(id);
   if(result)for(const input of view.querySelectorAll('input,textarea'))input.maxLength=2000;
   return result;
  };
  home=function(){
   if(!applying){session.clearStorage();cache.clear();}
   oldHome();boardCatalog?.apply(catalogState);
   const search=view.querySelector('#catalog-search');if(search)search.maxLength=200;
  };
  showTheory=function(id,from,backState){
   if(!applying&&!backState&&dialog&&theoryTrail.length>=8){status('Вернись к предыдущему объяснению, чтобы открыть новое.');return;}
   const previous=dialog?announcement(dialog):'none',before=theoryTrail.length;
   oldTheory(id,from,backState);
   if(theoryTrail.length>before)theoryTrail.at(-1).announcement=previous;
   if(backState)setAnnouncement(dialog,backState.announcement||'none');
  };
  function applyState(value){
   if(!session.validateState(value))throw new TypeError('Invalid Merzlyak board state');
   pendingToggles.clear();applying=true;
   try{
    session.clearStorage();cache.clear();catalogState=copy(value.catalog);catalogState.search=session.decodeText(catalogState.search);locked=false;
    if(value.lessonId===null){home();return;}
    const lesson=available.get(value.lessonId),storageKey='mathExamTextbook.v1:'+catalog.book.id+':'+lesson.id+':r'+lesson.revision;
    const work=copy(value.work);work.draft=session.decodeText(work.draft);for(const id of Object.keys(work.stepDrafts))work.stepDrafts[id]=session.decodeText(work.stepDrafts[id]);
    storage.setItem(storageKey,JSON.stringify(work));open(lesson.id);
    restoreDetails(view,value.view.opened);viewer.setView(value.view.model.view);setAnnouncement(view.querySelector('[data-main-model]'),value.view.model.announcement);
    const output=view.querySelector('[data-final-feedback]');if(output){output.dataset.boardFeedback=value.view.feedback.final;setDisplayText(output,feedbackText(lesson,value.view.feedback.final));}
    for(const [id,kind]of Object.entries(value.view.feedback.steps)){const section=[...view.querySelectorAll('[data-step]')].find(node=>node.dataset.step===id),output=section?.querySelector('form [role=status]'),step=lesson.steps.find(item=>item.id===id);if(output){output.dataset.boardFeedback=kind;setDisplayText(output,kind==='none'?'':kind==='correct'?'Ответ на этот шаг совпал.':step.input.feedback);}}
    const theory=value.view.theory;
    if(theory.active){
     theoryTrail.push(...copy(theory.trail));
     // Restore the viewer through its existing camera option, without replaying
     // clicks or submits. An empty disclosure list leaves its closure live.
     showTheory(theory.active.id,view.querySelector('button'),{...copy(theory.active),opened:[]});
     restoreDetails(dialog,theory.active.opened);setAnnouncement(dialog,theory.active.announcement);
    }
   }finally{applying=false;}
  }
  root.addEventListener('toggle',event=>{
   if(!pendingToggles.has(event.target))return;
   const expectedOpen=pendingToggles.get(event.target);pendingToggles.delete(event.target);
   // A controller may already have changed this disclosure after hydration.
   // Suppress only the queued remote state, not that newer local action.
   if(event.target.open===expectedOpen)event.stopImmediatePropagation();
  },true);
  root.addEventListener('input',event=>{
   if(applying)return;const input=event.target;if(!input.matches('input,textarea'))return;
   // Bound drafts before the ordinary listener; never replace mathematical
   // comparison signs. The snapshot layer handles lossless wire escaping.
   input.value=input.value.slice(0,input.id==='catalog-search'?200:2000);
  },true);
  root.addEventListener('submit',event=>{
   if(applying||!current)return;const form=event.target;
   if(form.matches('[data-final-form]')){
    const output=form.querySelector('[data-final-feedback]'),answer=current.answer,input=form.querySelector('input,textarea');
    output.dataset.boardFeedback=answer.mode==='manual'?'manual':matchesAnswer(answer.accepted,input.value)?(state.checked?'already':state.assisted||view.querySelector('[data-main-help] details[open], [data-main-help][open]')?'assisted':'independent'):'wrong';
   }else{
    const section=form.closest('[data-step]'),step=current.steps.find(item=>item.id===section?.dataset.step),output=form.querySelector('[role=status]');
    if(step?.input&&output)output.dataset.boardFeedback=matchesAnswer(step.input.accepted,form.querySelector('input').value)?'correct':'wrong';
   }
  },true);
  session.attach({getState,applyState,isApplying:()=>{
   for(const detail of pendingToggles.keys())if(!root.contains(detail))pendingToggles.delete(detail);
   return applying||pendingToggles.size>0;
  }});
 }
 /* MERZLYAK_BOARD_END */
 function onStorage(event){if(current&&event.key===key&&safeRead(key)!==expected)freeze();}
 function onHash(){
  const id=win.location.hash.slice(1);
  if(id===current?.id)return;
  if(locked){win.history?.replaceState(null,'','#'+current.id);return;}
  if(id&&available.has(id))open(id);else home();
 }
 if(!options.boardSession)win.addEventListener('hashchange',onHash);
 win.addEventListener('storage',onStorage);const start=win.location.hash.slice(1);if(start&&available.has(start))open(start);else home();
 return {open,home,coverage,issues,destroy(){destroyed=true;destroyScene();win.removeEventListener('storage',onStorage);win.removeEventListener('hashchange',onHash);if(!options.boardSession){root.classList.remove('merzlyak-personal');doc.body.classList.remove('merzlyak-task-active');if(navigation){navigation.before(siteNav);if(boardPosition?.parentNode)boardPosition.replaceWith(boardLink);navigation.remove();}}root.replaceChildren();}};
}
// Print corrections are presentation-only. A decimal comma and textbook
// identifiers, including subparts such as 3.9а, are not separators.
function readingText(text){
 return text.replace(/([А-Яа-яЁё])(?=[A-Zα-ω0-9√])/gu,'$1 ')
  .replace(/(\d)см/g,'$1 см')
  .replace(/S_([A-Z]{3})/g,'S($1)')
  .replace(/([PSd])_(бок|полн|сеч|осн|пр|м|б)/g,'$1$2')
  .replace(/рис\.(?=\d)/g,'рис. ')
  .replace(/,(?=[A-Za-zА-Яа-яΑ-Ωα-ω∠])/g,', ');
}
const topicQuestions={
 'merz-theory-01':'Плоскости ABC и ABD различны. Почему вся прямая AB принадлежит обеим плоскостям?',
 'merz-theory-02':'Сколько плоскостей можно провести через прямую BC и точку A вне неё? Что изменится, если A лежит на BC?',
 'merz-theory-03':'Посмотри на пирамиду SABC. Как провести сторону сечения, если известны две его точки на одной грани?',
 'merz-theory-04':'Прямые AB и CC₁ не пересекаются. Достаточно ли этого, чтобы считать их параллельными?',
 'merz-theory-05':'Как доказать, что прямая параллельна плоскости, если в плоскости уже нашлась параллельная ей прямая?',
 'merz-theory-06':'Почему одной пары параллельных прямых недостаточно, чтобы доказать параллельность плоскостей?',
 'merz-theory-07':'Можно ли по изображению отрезков судить об их длинах? Сравни движение, подобие и параллельную проекцию.',
 'merz-theory-08':'Как измерить угол между скрещивающимися прямыми, если у них нет общей точки?',
 'merz-theory-09':'Прямая перпендикулярна двум прямым плоскости. Как они должны располагаться, чтобы этого хватило для доказательства перпендикулярности прямой и плоскости?',
 'merz-theory-10':'Из точки M к плоскости провели перпендикуляр MO и наклонную MA. Какой отрезок короче и почему?',
 'merz-theory-11':'Как по проекции наклонной установить, что прямая в плоскости перпендикулярна самой наклонной?',
 'merz-theory-12':'Какой угол треугольника MOA измеряет наклон прямой MA к плоскости, если MO перпендикулярна этой плоскости, а A лежит в ней?',
 'merz-theory-13':'Как построить линейный угол двугранного угла? Всегда ли он равен углу между плоскостями?',
 'merz-theory-14':'Какой одной прямой в плоскости достаточно, чтобы доказать её перпендикулярность другой плоскости?',
 'merz-theory-15':'Что произойдёт с площадью ортогональной проекции треугольника, если увеличивать угол между плоскостями от 0° до 90°?',
 'merz-theory-16':'В какой призме боковое ребро служит высотой? Достаточно ли для этого правильного основания?',
 'merz-theory-17':'Как выразить диагональ прямоугольного параллелепипеда через три его измерения?',
 'merz-theory-18':'Какие отрезки на рисунке показывают высоту, боковое ребро и апофему правильной пирамиды? Какой из них нужен для площади боковой грани?',
 'merz-theory-19':'Почему у правильной усечённой пирамиды боковые грани — трапеции? Как сложить их площади, зная периметры оснований и апофему?'
};
function showGoal(lesson){
 const {text,goal}=lesson.statement;
 if(text.includes(goal)||lesson.answer?.mode==='exact')return false;
 if(goal===displayTitle(lesson).replace(/^(?:№ )?\d+\.\d+\. /,'')+'. Обоснуйте результат.')return false;
 return !/^(Сформулировать точный ответ|Реши все указанные пункты|Выполнить построение или записать|Восстанови рассуждение по модели|Обосновать каждый переход|Разобрать все условия)/.test(goal);
}
function answerLabel(lesson,conclusion){
 const {answer,statement}=lesson;
 if(answer.mode==='exact'&&answer.prompt.startsWith(statement.goal+' '))return answer.prompt.slice(statement.goal.length).trim();
 if(answer.mode==='exact')return answer.prompt;
 const prompt=conclusion?answer.prompt.split('Ожидаемый вывод:')[0].trim():answer.prompt;
 return prompt.replace(/ (?:Доказательство |Запись |Рассуждение |Эта запись |Текст сохраняется|Проект оценивается|Оно сохраняется|Сверьте рассуждение).*$/,'');
}
// An error alone is not a request for help. The learner may ask about a
// particular entry without revealing a solution step or its explanation.
// The first question applies when no known intermediate result matches.
const numberHints={
 'ex-02-011':['Попробуй расположить все точки, кроме одной, на одной прямой. Где окажется оставшаяся точка относительно плоскости через эту прямую?',{
  4:'Проведи плоскость через прямую с четырьмя точками и пятую точку. Сколько данных точек попадёт в эту плоскость?',
  5:'Если все точки лежат на одной прямой, проведи через неё плоскость. Выполняется ли условие задачи?',
  2:'Положи на прямую ещё одну точку, а следующую — вне этой прямой. Где разместить последнюю точку относительно определённой ими плоскости?'}],
 'ex-02-019':['Возьми AD за основание обеих фигур. Как соотносятся их высоты, если M лежит на BC?',{
  16:'Это площадь треугольника AMD. Сравни её с площадью параллелограмма при том же основании AD и той же высоте.',
  8:'Так получается половина площади треугольника. Какая из двух фигур должна иметь большую площадь?'}],
 'ex-02-020':['В подобных треугольниках AED и BEC сопоставь AE с BE. Какому отрезку соответствует DE?',{
  20:'Такой результат получается при увеличении AE вдвое. Сравни CE с DE и проверь направление перехода от AED к BEC.'}],
 'ex-03-032':['В треугольниках EBF и ABC сравни отношения оснований и высот. Как они входят в отношение площадей?',{
  '2:3':'Это отношение соответствующих длин. Как при таком же изменении высоты изменяется площадь треугольника?',
  '9:4':'В числителе должна быть площадь EBF. Определи по вложению треугольников, больше ли это отношение единицы.',
  '1:9':'Проверь, от какого конца медианы ты отсчитываешь долю. Обоим треугольникам принадлежит вершина B.'}],
 'ex-06-012-1':['Сравни A₁C₁ и A₂C₂ в том же порядке, что и BA₁ и BA₂. Какую долю от 36 нужно взять?',{
  '64.8':'Так получается при умножении на 9/5. Какой отрезок ближе к вершине B и должен быть короче?',
  4:'Столько сантиметров в одной из девяти долей. Определи, сколько таких долей в A₁C₁.'}],
 'ex-06-012-2':['В подобных треугольниках BA₁C₁ и BA₂C₂ сравни BC₂ с BC₁. Где на полученном отрезке лежит C₁?',{
  18:'Это расстояние от B до C₂. Какую часть этого отрезка надо убрать, чтобы остался только C₁C₂?'}],
 'ex-06-033':['Сравни длину B₁B₂ со всем B₁B₃. Такую же долю занимает A₁A₂ на A₁A₃.',{
  9:'Столько приходится на A₂A₃. Какую часть из двух нужно найти, если A₁A₃ = 15?',
  10:'Это длина B₁B₃. Составь отношение B₁B₂ к этому отрезку и перенеси его на первую прямую.'}],
 'ex-06-034':['В прямоугольном треугольнике BOM назови катет напротив угла BMO. Какой катет будет в знаменателе тангенса?',{
  '2/3':'Это отношение OM к OB. Посмотри из вершины M, какой катет лежит напротив искомого угла.'}],
 'ex-07-013':['Сравни A₁B₁ с AB. Тот же множитель переводит BC в B₁C₁.',{
  21:'Это длина всей проекции A₁C₁. Как выделить только часть от B₁ до C₁?',
  4:'Так получается при умножении на 8/12. Проекция AB длиннее оригинала. Проверь, в какую сторону должен измениться BC.'}],
 'ex-07-039':['Сравни наклоны диагоналей к AB. Как угол между ними связан с углом BAC?',{
  30:'Это угол диагонали с длинной стороной. Учти наклон второй диагонали к этой же стороне.',
  120:'Это тупой угол при пересечении диагоналей. Найди смежный с ним острый угол.'}],
 'ex-07-040':['Вычисли косинус угла ACB по трём сторонам. Как перейти от угла треугольника к углу прямых?',{
  135:'Это угол ACB. Прямые AC и BC образуют ещё один угол, смежный с найденным. Какой из них меньше?'}],
 'ex-16-002':['Отдели основания призмы от боковых граней. Скольким боковым граням соответствует одна сторона нижнего основания?',{
  12:'Это число всех граней. Какие из них при подсчёте боковых граней учитывать не нужно?',
  11:'Так получится, если убрать одно основание. Посчитай, сколько оснований у призмы.'}],
 'ex-16-009':['В прямоугольнике боковой грани выдели треугольник с катетом 5 и гипотенузой 13. Где второй катет?',{
  144:'Это квадрат высоты. Как перейти к длине положительного катета?',
  8:'Так получается при вычитании длин. Какие величины вычитают по теореме Пифагора?',
  13:'Это диагональ грани. Сравни гипотенузу с высотой призмы в том же прямоугольном треугольнике.'}],
 'ex-16-010':['Спроецируй F на основание. Какая площадь меньше при наклоне сечения на 30° — площадь сечения или его проекции?',{
  72:'Так получается, если взять за проекцию всё основание. Сравни сторону DE со стороной AB и учти, как меняется площадь.',
  '13.5':'Похоже, площадь проекции умножена на cos 30°. Проверь, какая из площадей уменьшается при проецировании.'}],
 'ex-16-012':['Перечисли все стороны параллелограмма по порядку. Какая из них задаёт ширину каждой боковой грани?',{
  30:'Это суммарная площадь двух соседних граней. Какие ещё грани есть у призмы?',
  10:'Это периметр основания. Где в развёртке боковой поверхности участвует высота 6 см?'}],
 'ex-16-013':['Разверни боковую поверхность в прямоугольник высотой 10 см. Из скольких равных отрезков состоит его основание?',{
  42:'Это периметр правильного семиугольника. Как выделить одну его сторону?',
  60:'Это площадь одной боковой грани. Найди ширину прямоугольника высотой 10 см.'}],
 'ex-16-016':['В треугольнике из ребра, высоты и проекции ребра отметь угол 30°. Какой катет лежит напротив него?',{
  10:'Это высота призмы. Наклонное ребро является гипотенузой. Сравни её длину с длиной катета.',
  5:'Так получится, если взять половину высоты. Какая из сторон треугольника лежит против угла 30°?'}],
 'ex-16-017':['Возьми боковое ребро 8 см за основание каждой грани. Что задаёт высоту этой грани в перпендикулярном сечении?',{
  40:'Это площадь одной боковой грани. Сколько сторон у ромба сечения?',
  20:'Это периметр сечения. Какую роль играет ребро 8 см в площади каждой боковой грани?'}],
 'ex-16-018':['Сначала найди третью сторону перпендикулярного сечения по катетам 9 и 12. Где в формуле боковой площади нужен периметр?',{
  15:'Это гипотенуза сечения. Найди его периметр, чтобы связать длину ребра с площадью 288 см².',
  36:'Это периметр сечения. На какую длину его нужно умножить, чтобы получить 288 см²?'}],
 'ex-16-022':['Вычти из квадрата каждой пространственной диагонали квадрат высоты. Как из диагоналей ромба найти его сторону?',{
  81:'Это квадрат стороны ромба. Какая длина при возведении в квадрат даёт найденное число?',
  18:'Так получается при использовании целых диагоналей ромба. На какие части они делятся точкой пересечения?'}],
 'ex-16-023':['Определи длину высоты CD прямоугольного треугольника ABC по отрезкам AD и BD. Какая ещё сторона есть у сечения?',{
  6:'Это длина CD. Сечение — прямоугольник. Где у него сторона длиной 8 см?',
  36:'Это произведение AD и BD, равное квадрату CD. Найди сначала саму длину CD.'}],
 'ex-16-024':['Сравни медиану CM с гипотенузой AB. Какие две длины образуют стороны сечения?',{
  50:'Это гипотенуза и одновременно высота призмы. Найди длину второй стороны сечения — медианы CM.',
  2500:'Так получается для квадрата со стороной AB. Сравни CM с AB в прямоугольном треугольнике.'}],
 'ex-16-028':['Опусти из D перпендикуляр на AB. Какую часть высоты призмы он составляет? Сравни его с проекцией CD.',{
  30:'Проверь, при какой вершине измерен угол. Одну его сторону образует CD, вторую — проекция CD на основание.'}],
 'ex-16-029':['Проекция M — середина CD. Сравни расстояние от A до этой середины с высотой точки M над основанием.',{
  1:'Если это тангенс, вернись к вопросу задачи. Какой угол в градусах соответствует такому тангенсу?',
  90:'Это угол перпендикуляра MH с основанием. Укажи проекцию AM и найди угол AM с этой проекцией.'}],
 'ex-16-030':['По сторонам 5, 12 и 13 установи вид треугольника. Какие площади нужно вычесть из полной площади до деления на периметр?',{
  9:'Это частное 270 и периметра основания. Проверь, входит ли площадь оснований в боковую площадь.',
  8:'Так получается при вычитании площади одного основания. Пересчитай основания призмы.'}],
 'ex-16-031':['Вычти боковую площадь из полной. Сколько равных квадратов приходится на эту разность?',{
  4:'Это сторона основания. Сравни боковую площадь с периметром основания.',
  16:'Это площадь одного основания. Найди сторону этого квадрата, чтобы вычислить его периметр.'}],
 'ex-16-037':['В перпендикулярном сечении даны катеты 8 и 15. Какая ещё длина нужна для периметра?',{
  40:'Это периметр перпендикулярного сечения. Как участвует в площади боковое ребро 9 см?',
  207:'Так получается для двух граней. Найди расстояние между рёбрами BB₁ и CC₁ для третьей грани.'}],
 'ex-16-038':['К двум сторонам 16 и 14 примени теорему косинусов. Какой знак имеет cos 120°?',{
  26:'Это третья сторона перпендикулярного сечения. Как связаны периметр сечения и площадь 840 см²?',
  56:'Это периметр перпендикулярного сечения. На какую длину его нужно умножить для получения боковой площади?'}],
 'ex-16-040':['Пусть AC — диагональ основания, а O — её середина. Проведи через O прямую параллельно BD₁ до DD₁. Какую долю BD₁ составляет полученный отрезок?',{
  40:'Проверь два множителя 1/2. Один появляется при нахождении средней линии треугольника BDD₁, другой — в формуле площади треугольника.',
  24:'Так получается при использовании высоты призмы 6 см. Определи высоту самого треугольника сечения в его плоскости.'}],
 'ex-17-004':['Какие стороны имеет прямоугольник диагонального сечения? Найди сначала диагональ основания по катетам 7 и 24.',{
  25:'Это диагональ основания. Какую роль играет высота 4 см в прямоугольнике сечения?',
  168:'Это площадь основания. Выдели прямоугольник, проходящий через диагональ основания и боковое ребро.'}],
 'ex-17-007':['Запиши квадрат диагонали основания со сторонами 2 и 3. Как добавить вклад высоты 6?',{
  49:'Это квадрат пространственной диагонали. Что нужно сделать, чтобы получить длину?',
  11:'Это сумма трёх рёбер. Какие величины складывают по теореме Пифагора?',
  13:'Это квадрат диагонали основания. Учти высоту 6 см во втором прямоугольном треугольнике.'}],
 'ex-17-016':['Запиши квадраты трёх диагоналей граней через рёбра. Сколько раз в их сумме встречается квадрат каждого ребра?',{
  441:'Это квадрат пространственной диагонали. Найди положительную длину.',
  882:'Это сумма квадратов диагоналей граней. Сколько раз в ней учтён квадрат каждого измерения?'}],
 'ex-17-017':['Обозначь диагональ через d и запиши три измерения. Убедись, что каждое из них положительно.',{
  5:'При такой диагонали проверь знак ребра d − 9. Какой корень уравнения надо оставить?'}],
 'ex-17-020':['Опусти из A перпендикуляр AH на прямую CD. Как расстояние между AB и CD выражается через AD и угол 30°?',{
  8:'Это длина наклонного к CD отрезка AD. Для линейного угла нужны перпендикуляры к CD. Найди один из них в основании.'}],
 'ex-17-026':['Где находится точка квадрата, равноудалённая от всех его вершин? Сравни расстояние от неё до A с диагональю квадрата.',{
  4:'Проверь единицы. Разность квадратов бокового ребра и половины диагонали даёт квадрат высоты.',
  6:'Это боковое ребро. Опусти перпендикуляр из A₁ в центр квадрата и сравни его с этим ребром.'}],
 'ex-17-027':['В основании AD перпендикулярна AB. Как это вместе с перпендикулярностью плоскостей позволяет найти угол DAA₁?',{
  32:'Проверь формулу площади. Вся грань AA₁D₁D состоит из двух равных треугольников.',
  8:'Это длина ребра. Обоснуй прямой угол между соседними рёбрами искомой грани и найди её площадь.'}],
 'ex-17-028':['В треугольнике ABD определи углы при A и B. Какой угол лежит напротив известной стороны AB?',{
  15:'Это величина угла BAD в градусах. Для длины AD сравни стороны AD и AB по теореме синусов.',
  135:'Это угол ADB в градусах. Напротив него лежит известная сторона AB. Какому углу противолежит AD?'}]
};

// Presentation only. Keep reviewed records, step IDs, the room's set of view
// names and original point coordinates. The viewer projects each corner in 3D.
// Illustrative figures are shared by the paragraph overviews and their
// self-checks. Only the views containing the relevant construction are marked.
const topicAngles={
 '09':{normal:[['M','O','A']],two:[['M','O','A'],['M','O','B']],parallel:[['M','O','A']],mirror:[['M','O','A']]},
 '10':{'*':[['M','O','A']],compare:[['M','O','B']]},
 '11':{'*':[['A','B','C']],inplane:[['B','C','E']],all:[['B','C','E'],['A','C','D']]},
 '12':{'*':[['M','O','A']]},
 '14':{linear:[['A','O','B'],['A','O','L'],['B','O','R']],vertical:[['A','O','B'],['A','O','L']]},
 '15':{projected:[['B','B1','D']],height:[['B','B1','D'],['B','D','A'],['B1','D','C']]},
 '16':{height:[['A1','A','B']],side:[['A1','A','B']]},
 '17':{base:[['A','B','C']],height:[['B','A','A1']],dimensions:[['D','A','B'],['B','A','A1']],pythagoras:[['A','B','C'],['A','C','C1']]},
 '18':{height:[['S','O','M']],right:[['S','O','M'],['S','M','B']],apothem:[['S','M','B']],side:[['S','M','B']]},
 '19':{height:[['O1','O','M'],['O','O1','M1']],apothem:[['M1','M','B'],['M','M1','B1']]}
};
const rightAngles={
 'merz-question-10-05':{distance:[['E','A','B'],['A','E','F']]},
 'merz-question-10-06':{distance:[['A1','A','B'],['A','A1','B1']]},
 'merz-question-10-07':{distance:[['A','O','O1'],['O','O1','C']]},
 'merz-question-10-08':{distance:[['A','O','O1'],['O','O1','C']]},
 'merz-question-16-09':{diagonal:[['A','C','C1']]},

 'research-skew-lines-001':{lines:[['A','O','B']],perp:[['A','O','B'],['H','O','B']],plane:[['A','O','B'],['H','O','B']]},
 'ex-02-019':{'*':[['M','H','D']]},
 'ex-06-034':{triangle:[['B','O','M']]},
 'ex-16-009':{'*':[['A','B','B1']]},
 'ex-16-010':{'*':[['A','C','C1']],angle:[['F','C','H']],section:[['F','C','H'],['C','H','D'],['F','H','D']]},
 'ex-16-012':{'*':[['B','A','A1']]},
 'ex-16-013':{'*':[['B','A','A1']]},
 'ex-16-016':{'*':[['A','H','A1']]},
 'ex-16-017':{'*':[['A1','As','Bs']]},
 'ex-16-018':{section:[['Bs','As','Cs'],['A1','As','Bs']]},
 'ex-16-022':{side:[['A','O','B']]},
 'ex-16-023':{'*':[['A','D','C'],['D','C','C1']]},
 'ex-16-024':{section:[['M','C','C1']]},
 'ex-16-028':{center:[['D','H','B']],angle:[['D','H','C'],['C','H','A']]},
 'ex-16-029':{'*':[['A','D','C']],foot:[['M','H','D']],triangle:[['A','H','M']]},
 'ex-16-030':{base:[['A','C','B']],side:[['A','B','B1']]},
 'ex-16-031':{'*':[['A','B','C'],['B','A','A1']]},
 'ex-16-037':{'*':[['A1','As','Bs']],faces:[['Bs','As','Cs']],hyp:[['Bs','As','Cs']]},
 'ex-16-038':{'*':[['A1','As','Bs']]},
 'ex-16-040':{'*':[['A','B','C']],diagonal:[['B','D','D1']],section:[['A','O','M']]},
 'ex-17-004':{'*':[['A','B','C']],section:[['A','C','C1']]},
 'ex-17-007':{'*':[['A','B','C']],space:[['A','C','C1']]},
 'ex-17-016':{'*':[['A','B','C'],['B','A','A1']]},
 'ex-17-017':{'*':[['D','A','B'],['B','A','A1']]},
 'ex-17-020':{base:[['A','H','D']],angle:[['A','H','D'],['A1','H','D'],['A1','A','H']]},
 'ex-17-026':{'*':[['A','B','C']],projection:[['A','O','A1']]},
 'ex-17-027':{'*':[['B','A','D']],target:[['D','A','A1']]},
 'merz-ex-20-050':{'*':[['A','B','M']],two:[['D','B','M']]},
 'merz-ex-20-060':{projection:[['C','H','A']],distance:[['C','H','A'],['M','H','B'],['M','C','H']]},
 'merz-ex-20-089':{faces:[['D','A','B'],['D','A','C']],right:[['D','A','C']]}
};
// In the last step of each textbook self-check, ask about the actual figure
// before opening its explanation. Keys are paragraph and printed question.
const modelQuestions={
 1:[
  'Найди на рисунке примеры точки, прямой и плоскости. Как их записать?',
  'Чем различаются обозначения A, AB и ABC? Где заканчивается плоскость на самом деле?',
  'Сколько точек у AD и плоскости ABC общие? Почему D не подходит?',
  'Покажи две общие точки плоскостей ABC и ABD. Что ещё у них общее?',
  'Какие аксиомы можно применить к точкам A, B, C и к прямой AB?'
 ],
 2:[
  'Проведи плоскость через A и BC. Какие две пересекающиеся прямые задают ту же плоскость?',
  'Как задать плоскость ABC тремя способами? Где должна лежать точка A относительно прямой BC?'
 ],
 3:[
  'Какая фигура с вершинами S, A, B, C изображена на модели? Можно ли поместить её в одну плоскость?',
  'Перечисли грани SABC. Как убедиться, что ни одна не пропущена?',
  'Посчитай рёбра основания ABC и рёбра из S отдельно. Сколько всего вершин?',
  'Возьми ABC за основание. Какие грани останутся и что у них общего?'
 ],
 4:[
  'В какой плоскости лежат AB и DC? Есть ли у них общая точка?',
  'Где CC₁ пересекает плоскость ABCD? Принадлежит ли эта точка прямой AB?',
  'Сравни AB по очереди с AD, DC и CC₁. В каких парах есть общая плоскость?',
  'Ни DC, ни CC₁ не пересекают AB. Чем различаются эти две пары прямых?',
  'Какую плоскость определяют AB и DC? Почему она единственная?',
  'Проведи через D прямую, параллельную AB. Сколько есть вариантов?',
  'Выбери плоскость, содержащую AB. В какой её точке проходит CC₁?'
 ],
 5:[
  'Сравни EF и AB по числу общих точек с плоскостью ABCD.',
  'Найди в ABCD прямую, параллельную EF. Как проверить, что EF не лежит в ABCD?',
  'Что произойдёт, если продолжить EF за обе точки? Пересечёт ли прямая ABCD?',
  'По какой прямой плоскость ABEF пересекает ABCD? Как она направлена относительно EF?'
 ],
 6:[
  'Проверь положение плоскостей ABC и A₁B₁C₁. Изменится ли оно при продолжении граней?',
  'Найди в каждом основании две пересекающиеся прямые. Какие из них попарно параллельны?',
  'Какие плоскости содержат треугольники ABC и A₁B₁C₁? Как они расположены?',
  'Проведи плоскость ABB₁A₁. Сравни следы на основаниях, затем длины AA₁ и BB₁.'
 ],
 7:[
  'Куда переходят A, B и C? Найди на модели направление проецирования.',
  'Сравни длины и направления AA₁, BB₁ и CC₁. Каким движением можно совместить треугольники?',
  'Какую точку нужно взять центром симметрии? Проверь её положение на AA₁, BB₁ и CC₁.',
  'Какие пары сторон треугольников ABC и A₁B₁C₁ нужно сравнить после переноса?',
  'Что перейдёт в A₁B₁ при переносе треугольника ABC? Почему длина сохранится?',
  'Куда направлены AA₁, BB₁ и CC₁? Где лежат их вторые концы?',
  'M — середина AB. Как проверить положение M₁ на A₁B₁, не измеряя длины по рисунку?'
 ],
 8:[
  'Как сравнить направления AB и CD, используя точку A и прямую AE?',
  'Через A проведена AE параллельно CD. Какой угол теперь нужно измерить?',
  'Как из взаимного положения AB и AE получить угол между AB и CD?',
  'Продолжи отрезки AB и CD до прямых. Как использовать направление AE?'
 ],
 9:[
  'Перечисли прямые плоскости AOB, с которыми можно сравнить MO. Обязательно ли они проходят через O?',
  'Какая прямая содержит отрезок MO? Как она расположена относительно AOB?',
  'Где пересекаются OA и OB? Какие углы с MO нужно проверить?',
  'Проверь направление NQ относительно MO. Что известно о положении MO относительно AOB?',
  'Как связаны MO и NQ, если обе перпендикулярны AOB? Сколько перпендикуляров можно провести через M?',
  'В какой точке MM₁ пересекает плоскость AOB? Сравни обе части отрезка и проверь прямой угол.',
  'Куда при отражении относительно AOB перейдут M и O?',
  'Что произойдёт с половинами отрезка MM₁ при отражении относительно AOB?'
 ],
 10:[
  'Куда проектируются M и A? Соедини полученные точки.',
  'Сравни MO и MA с плоскостью. Назови основания обоих отрезков и проекцию наклонной.',
  'Найди прямой угол в MOA. Какая сторона лежит напротив него?',
  'Как обосновать выбор между отрезками MO и MA для измерения расстояния?',
  'Из E на прямой EF опусти перпендикуляр к ABCD. Какой отрезок получился?',
  'Какой отрезок соединяет плоскости ABC и A₁B₁C₁ под прямым углом к обеим?',
  'Найди отрезок с концами на AB и CD. Какие два угла нужно проверить?',
  'К каким прямым принадлежат O и O₁? Как расположен OO₁ относительно каждой из них?'
 ],
 11:['Найди проекцию AC на BDE. С какой прямой можно сравнить DE вместо AC?'],
 12:['Назови проекцию MA. При какой вершине треугольника MOA она встречается с наклонной?'],
 13:[
  'Какая прямая служит общей границей двух полуплоскостей? В какой из них проходит OA?',
  'Покажи ребро двугранного угла. Что изображают закрашенные части по обе стороны от LR?',
  'Как расположены OA и OB относительно LR? Почему важно общее начало O?',
  'Какой плоский угол нужно измерить, чтобы найти двугранный угол с ребром LR?',
  'Сравни линейный угол и смежный с ним. Как выбрать угол между плоскостями?',
  'Проверь взаимное положение плоскостей ABC и A₁B₁C₁. Какой угол соответствует этому случаю?',
  'Изменится ли угол, если увеличить закрашенные части плоскостей, сохранив их положение?'
 ],
 14:[
  'Проверь, как расположены OA и OB относительно LR. Чему равен угол между ними?',
  'Какая прямая плоскости LRA перпендикулярна LRB? Что это даёт для самих плоскостей?',
  'Где проходит линия пересечения LRA и LRB? Как расположена относительно неё AO?'
 ],
 15:['У треугольников ABC и AB₁C общее основание AC. Как через DB и DB₁ сравнить площади?'],
 16:[
  'Перечисли грани треугольной призмы. Какие многоугольники получились?',
  'По какому ребру встречаются ABC и ABB₁A₁?',
  'Выбери ребро AB. Какие две грани образуют при нём двугранный угол?',
  'Продолжи каждую грань до плоскости. По какую сторону от неё лежат остальные вершины?',
  'Раздели все грани призмы на основания и боковые. Какие из них параллельны?',
  'Покажи высоту призмы. Благодаря какому свойству она совпадает с AA₁?',
  'Определи вид четырёхугольника ABB₁A₁. Где и почему возникают прямые углы?',
  'Что нужно проверить у основания, если перпендикулярность боковых рёбер уже доказана?',
  'Найди диагональ AC в основании. Какая плоскость проходит через неё и ребро AA₁?',
  'Площади каких четырёхугольников нужно сложить, если оба основания исключены?',
  'У боковых прямоугольников общая высота AA₁. Что получится, если вынести её за скобки?'
 ],
 17:[
  'Определи вид ABCD и A₁B₁C₁D₁. Почему эти фигуры являются параллелограммами?',
  'Какая грань противолежит ABCD? Почему у них нет общей вершины?',
  'Как проходит AA₁ относительно ABCD? Обязательно ли основание прямого параллелепипеда прямоугольное?',
  'Сравни попарно направления AB, AD и AA₁.',
  'Выбери три ребра из A. Как выразить через них длины остальных рёбер?',
  'Соедини A с C₁. Какие ещё пары вершин не принадлежат одной грани?',
  'В каком треугольнике AC₁ — гипотенуза? Как найти катет AC по сторонам основания?'
 ],
 18:[
  'Выбери вершину S. Перечисли грани, которые её содержат, и назови оставшуюся грань.',
  'Какой из отрезков SO, SA и SM перпендикулярен плоскости основания?',
  'Проведи плоскость через S и диагональ AC. Где проходит граница сечения?',
  'Проверь форму основания ABCD и положение точки O на диагоналях.',
  'В какой грани лежит SM? Что нужно знать о точке M и угле между SM и стороной основания?',
  'Какие четыре треугольника нужно взять, чтобы покрыть всю боковую поверхность?',
  'Для площади треугольника с основанием AB выбери высоту из S. Подходит ли SO?'
 ],
 19:[
  'Как расположены основания? Что произойдёт, если продолжить боковые рёбра?',
  'Какой из отрезков OO₁ и MM₁ измеряет расстояние между плоскостями оснований?',
  'Проверь форму обоих оснований. Как проходит прямая через их центры O и O₁?',
  'Какие стороны боковой трапеции соединяет MM₁? Как он расположен относительно этих сторон?',
  'Какие трапеции надо взять для подсчёта площади боковой поверхности?',
  'В выражении для боковой площади какой отрезок обозначить через l — MM₁ или OO₁? Почему?'
 ]
};

function stepQuestion(lesson,step,index){
 const authored=guidedQuestions[lesson.id]?.[index];
 if(authored)return authored;
 if(lesson.source.collection==='selfcheck'&&index===lesson.steps.length-1){
  const [point,number]=lesson.source.exercise.split('.');
  const question=modelQuestions[point]?.[Number(number)-1];
  if(question)return question;
 }
 // Some source prompts repeat only the title in lower case. Use the
 // specific operation, named objects or theorem from this reviewed step.
 const {title,prompt,explanation}=step;
 if(!/выполните этот шаг самостоятельно|объясни действие и проверь результат|объясни этот переход до открытия разбора|Как обосновать шаг|Объясни свой выбор/.test(prompt))return prompt;
 const proof=step.justifications[0]?.text||'';
 if(/^Для [A-Z]/.test(title)&&/^merz-ex-05-00[23]$/.test(lesson.id)){
  const line=title.slice(4);
  return 'Найди грани с прямой, параллельной '+line+'. Какие из их плоскостей не содержат саму '+line+'?';
 }
 if(/^ex-09-019-/.test(lesson.id))return [
  'Как выбрать плоскость отражения, чтобы каждая точка фигуры осталась на своём месте?',
  'Теперь выбери плоскость, при отражении в которой хотя бы две точки фигуры меняются местами. Что должно остаться неизменным?',
  'Какие положения плоскости сохраняют фигуру целиком? Обоснуй, почему других вариантов нет.'
 ][index]||prompt;
 if(title==='Подготовка чертежа')return 'Укажи исходные точки и рёбра. Какие отрезки окажутся за гранями при выбранном направлении взгляда?';
 if(title==='Проверка изображения')return 'Поверни модель. Какие линии должны стать невидимыми? Какие связи между точками обязаны сохраниться?';
 if(/Ортогональная проекция отрезка соединяет/.test(proof))return 'Проверь, лежит ли один из концов отрезка в нужной плоскости. Куда попадёт каждый конец при проецировании?';
 if(/теорема о трёх перпендикулярах/i.test(proof))return 'Назови наклонную, её проекцию и прямую в плоскости. Для какой пары уже доказан прямой угол и к какой паре его нужно перенести?';
 if(/Теорема Пифагора/.test(proof)&&/²|√/.test(explanation)){
  if(/проекц.*равноудал|равные наклонные/i.test(explanation))return 'Сравни прямоугольные треугольники с общей высотой и равными наклонными. Что можно сказать об их вторых катетах?';
  const segment=explanation.match(/^([A-Z][₀-₉]?[A-Z][₀-₉]?)²?\s*=/u)?.[1];
  if(segment)return 'Укажи прямой угол в нужном треугольнике. '+segment+' — катет или гипотенуза? Какие квадраты длин надо сложить или вычесть?';
  const triangle=explanation.match(/(?:В прямоугольном |треугольник |[Вв] )([A-Z][₀-₉]?[A-Z][₀-₉]?[A-Z][₀-₉]?)(?:[: ,.]|$)/u)?.[1];
  if(triangle)return 'Какая вершина треугольника '+triangle+' соответствует прямому углу? Запиши, как связаны квадраты трёх сторон.';
  if(/вычти квадраты|исключи общую высоту/i.test(title))return 'Запиши два равенства по теореме Пифагора. Какая общая величина исчезнет при вычитании?';
  return 'Отметь прямой угол. Назови катеты и гипотенузу, затем вырази квадрат нужной длины через два других квадрата.';
 }
 if(/средняя линия треугольника/i.test(proof)&&/средн|середин|∥/.test(explanation)&&lesson.id!=='merz-ex-14-006'){
  if(title==='Проверь параллельность плоскости')return 'Какие две пересекающиеся прямые в секущей плоскости параллельны прямым второй плоскости?';
  if(/через|проводи|провед|так как|— середина/i.test(explanation))return 'Найди середину стороны треугольника. Что даст прямая через неё, параллельная другой стороне?';
  return 'Какие две стороны треугольника делятся пополам? Сравни среднюю линию с третьей стороной по направлению и длине.';
 }
 if(/Теорема о площади ортогональной проекции/.test(proof)){
  if(/угол|косинус/i.test(title))return 'Какая из площадей относится к проекции? Раздели её на исходную площадь и проверь, может ли полученное число быть косинусом угла.';
  if(/вырази S|исходную площадь/i.test(title))return 'Выдели площадь проекции. Как вернуть исходную площадь, если при проецировании она умножилась на косинус угла?';
  if(/теорему|формулу|связь площадей|равенство/.test(title))return 'Обозначь отдельно исходную площадь и площадь проекции. Какую из них нужно умножить на косинус угла между плоскостями?';
 }
 if(/^признак перпендикулярности прямой и плоскости/i.test(proof)||lesson.id.startsWith('ex-09-')&&title==='Признак')return 'Покажи в нужной плоскости две пересекающиеся прямые. Где доказана перпендикулярность к каждой из них?';
 if(/^Если прямая не лежит в плоскости и параллельна прямой этой плоскости/.test(proof))return 'Найди в плоскости прямую подходящего направления. Почему сама рассматриваемая прямая не лежит в этой плоскости?';
 if(/^Если плоскость содержит прямую, перпендикулярную/.test(proof))return 'В какой из двух плоскостей проще найти прямую, перпендикулярную другой? Проверь её принадлежность первой плоскости.';
 if(/^Если плоскость содержит прямую, параллельную/.test(proof))return 'Укажи прямую в первой плоскости, параллельную второй плоскости. Какое направление должна иметь линия пересечения плоскостей?';
 if(/теорема косинусов|примени теорему косинусов/i.test(title))return 'В нужном треугольнике назови сторону напротив выбранного угла. Произведение каких двух сторон умножается на удвоенный косинус?';
 if(/теорема синусов/i.test(title))return 'Сопоставь каждой стороне угол напротив. Как составить пропорцию из известной пары и пары с неизвестной величиной?';
 if(/теорема Пифагора|примени Пифагора/i.test(title))return 'Покажи прямой угол и гипотенузу. Как выразить квадрат неизвестной стороны через квадраты двух других?';
 if(/^ex-18-/.test(lesson.id)){
  if(/^Высота$/.test(title)&&/центр основания/.test(explanation))return 'В какую точку основания проектируется вершина правильной пирамиды? Соедини эти две точки.';
  if(/Sбок=Sосн/.test(explanation))return 'Спроецируй боковые грани на основание. Через какой общий угол можно связать сумму их площадей с площадью основания?';
  if(/Sбок=/.test(explanation)&&/площадь|поверхность|формула/i.test(title))return 'Разбей боковую поверхность на треугольники. У какой высоты одинаковая длина во всех этих гранях? Какие отрезки дают периметр?';
 }
 if(/^ex-19-/.test(lesson.id)&&title==='Апофема')return /Sбок|280/.test(explanation)
  ?'Вспомни формулу боковой площади. На какую величину, составленную из двух периметров, нужно разделить эту площадь?'
  :'Отметь середины параллельных сторон боковой грани. Как связаны соединяющая их апофема, её проекция и высота усечённой пирамиды?';
 if(/^S\([A-Z₀-₉]{3,}\)=/u.test(explanation)){
  const polygon=explanation.slice(2,explanation.indexOf(')'));
  return 'Выбери основание фигуры '+polygon+'. Какую высоту или угол между сторонами можно использовать для вычисления площади?';
 }
 if(/замкн[иёе]|замыкаем|контур сечения/i.test(title)&&/сечени|контур/i.test(title))return 'Найди для каждой пары соседних вершин сечения общую грань. Как провести последнюю сторону внутри многогранника?';
 return step.prompt.replace(/^Как обосновать шаг «.*»\?$/,()=> 'Как обосновать шаг «'+step.title+'»?');
}
const guidedQuestions={
 'merz-ex-04-004':[
  'Какую точку содержат и BC, и A₁C?',
  'Найди в верхнем основании ребро, параллельное AB. Как оно направлено относительно C₁D₁?',
  'Где CC₁ пересекает основание? Лежит ли эта точка на BD?',
  'Сравни диагонали AB₁ и DC₁ двух противоположных граней. Совпадают ли их направления?',
  'В какой грани лежит DC₁? Как расположена BB₁ относительно этой грани и направления DC₁?',
  'Укажи две боковые грани, по которым можно сравнить AA₁ и CC₁ с BB₁.'
 ],
 'merz-ex-04-005':[
  'Проверь на кубе AA₁ и BC. Есть ли у них общая точка или одно направление?',
  'Сформулируй определение скрещивающихся прямых через существование общей плоскости. Что означает отрицание?',
  'Сравни противоположные стороны одной грани куба.',
  'Как могут располагаться две различные прямые в одной плоскости? Какие из случаев исключены?'
 ],
 'merz-ex-05-005':[
  'Возьми две соседние стороны верхней грани куба. Как они расположены относительно основания и друг друга?',
  'Пусть α — плоскость основания куба, b — ребро верхней грани. Где можно выбрать a, параллельную b?',
  'Возьми за a и b противоположные стороны одной грани. Может ли эта грань лежать в α?'
 ],
 'ex-08-002':[
  'Какие стороны квадрата ABCD встречаются в C?',
  'Проведи через C₁ прямую, параллельную AA₁. Какой угол она образует с C₁D₁?',
  'Замени AA₁ параллельным ребром DD₁. Как диагональ D₁C делит угол квадрата при D₁?',
  'Найди в нижнем основании диагональ, параллельную B₁D₁. Как она расположена относительно AC?',
  'Какое соответствие между диагоналями A₁C₁ и AC даёт перенос на вектор AA₁?'
 ],
 'ex-08-003':[
  'Какой грани принадлежат AB и BB₁? Какую роль в ней играет каждый из отрезков?',
  'Через B₁ проведи прямую, параллельную AB. Как диагональ B₁D₁ делит угол верхней грани?',
  'В какие точки переходят A₁ и D при переносе на вектор AB? Сравни направления диагоналей.',
  'Как расположено ребро C₁C относительно верхней грани? Где лежит B₁D₁?'
 ],
 'ex-09-001':[
  'На какие прямые плоскости α распространяется условие a ⟂ α?',
  'Для прямой в α, не проходящей через основание перпендикуляра, перенеси её направление в эту точку. Какой угол получится?',
  'Сравни оба случая. Удалось ли выбрать направление в α, дающее с a угол, отличный от прямого?'
 ],
 'ex-09-002':[
  'Как должны располагаться a и b, чтобы применить признак перпендикулярности прямой и плоскости?',
  'Расположи a и b параллельно в α. Можно ли провести в той же плоскости m перпендикулярно обеим?',
  'Найди в α прямую, параллельную выбранной m. Какой угол она образует с m?'
 ],
 'ex-09-003':[
  'В чём разница между «не все прямые перпендикулярны» и «ни одна прямая не перпендикулярна»?',
  'Выбери m в самой плоскости α. Можно ли построить в α перпендикуляр к m?',
  'Подставь построенный пример в утверждение. Какое требование не выполняется?'
 ],
 'merz-ex-14-002':[
  'Проверь, содержит ли грань CDD₁ прямую, перпендикулярную верхнему основанию.',
  'Чем являются плоскости ABC и A₁B₁C₁ в кубе? Каков угол между ними?',
  'В плоскости AA₁C₁ найди прямую, перпендикулярную ABC.',
  'Как расположена AC относительно BD и DD₁? Почему этих двух направлений достаточно?'
 ],
 'merz-ex-14-003':[
  'Пусть α и β — плоскости соседних граней куба. Подставь их общую прямую в утверждение.',
  'Выбери боковую грань и основание. Найди ребро верхней грани, параллельное обеим выбранным плоскостям.',
  'Как расположены две соседние боковые грани куба относительно основания и друг друга?'
 ],
 'research-skew-lines-001':['Назови диагональ грани ABB₁A₁, которая пересекает A₁B в центре O. Какой угол они образуют?','Через O проведи OH параллельно BC. Почему OH перпендикулярна A₁B? Как обосновать, что OH лежит в плоскости AB₁C₁?','Как расположена A₁B относительно плоскости AB₁C₁? Где в этой плоскости проходит вторая заданная прямая?'],
 'ex-16-002':[null,null,'Если у основания n сторон, сколько всего граней будет у призмы?'],
 'ex-16-010':['Куда проектируются D и E? По какому ребру проходит перпендикуляр из F на основание?','Сравни стороны треугольников CDE и CAB. Во сколько раз отличаются их площади?','H — середина DE. Почему CH и FH перпендикулярны DE? Как выразить площадь проекции через площадь сечения и угол FHC?'],
 'ex-16-040':['Пусть AC — диагональ основания, O — его центр. Где прямая через O, параллельная BD₁, пересечёт DD₁?','В треугольнике BDD₁ сравни OM с BD₁. Какие две длины нужны для площади ACM?','Каким двум пересекающимся прямым плоскости BDD₁ перпендикулярна AC? Что это даёт для OM?'],
 'ex-17-020':['Опусти из A перпендикуляр AH на прямую CD. Как использовать параллельность AB и CD, чтобы найти AH?','Обоснуй, почему A₁H тоже перпендикулярна CD. Какой угол между плоскостями ты построил?','Как связаны катеты AH и AA₁, если угол при H равен 45°?'],
 'ex-17-026':['Опусти из A₁ перпендикуляр к основанию. Почему его основание равноудалено от A, B, C и D?',null,null],
 'merz-ex-20-025':['Продли MF до пересечения с прямой BC. Какая ещё точка секущей плоскости уже лежит в нижнем основании?','Нижнее и верхнее основания куба параллельны. Как провести через M след сечения на верхнем основании?','Найди для каждой пары соседних вершин сечения общую грань. Как замкнуть контур?'],
 'merz-ex-20-050':['Назови проекцию MA на основание. Как из угла 45° и стороны квадрата найти MB?','Точка M проектируется в B. В какой отрезок проектируется MD и какова его длина?','В треугольнике MBD назови противолежащий и прилежащий катеты для угла при D. Как найти этот угол?'],
 'merz-ex-20-060':['Опусти из C перпендикуляр CH на AB. Как выразить CH через AC и угол BAC?','В какой отрезок проектируется MH? Почему MH перпендикулярна AB и что означает угол MHC?','Выбери в треугольнике MCH катет, прилежащий к углу MHC. Как он связан с расстоянием от M до AB?'],
 'merz-ex-20-089':['Какая прямая общая у двух граней, перпендикулярных основанию? Что следует для этой прямой?','Найди AC по AB и BC. В каких двух гранях AD служит высотой?','Докажи, что BC перпендикулярна плоскости ACD. Как найти высоту грани BCD к стороне BC?','Какие три площади нужно сложить, чтобы получить только боковую поверхность?']
};
const displayTitle=lesson=>lesson.id==='merz-ex-20-025'?'20.25. Сечение куба через три точки':lesson.title;
// On the common default projection AC and CD almost coincide. Use the
// opposite azimuth only on first entry. Saved personal and room views win.
function openingCamera(lesson){
 if(lesson.id==='merz-theory-11'||lesson.id==='merz-question-11-01')return {yaw:.7,pitch:.6};
}
function taskModel(lesson){
 const topic=lesson.id.match(/^merz-(?:theory-(\d+)|question-(\d+)-\d+)$/);
 const model=lesson.visualization.model,marks=rightAngles[lesson.id]||topicAngles[topic?.[1]||topic?.[2]];
 if(!marks&&lesson.id!=='merz-ex-20-025'&&lesson.id!=='ex-03-032')return model;
 const views={...model.views},result={...model,views};
 // Only changes to edges or visible segments require explicit replacement
 // faces. These six are the original quadrangular prism's visibility profile.
 const triangularFaces=[['A','B','C'],['A1','B1','C1'],['A','B','B1','A1'],['B','C','C1','B1'],['C','A','A1','C1']];
 const prismFaces=[['A','B','C','D'],['A1','B1','C1','D1'],['A','B','B1','A1'],['B','C','C1','B1'],['C','D','D1','C1'],['D','A','A1','D1']];
 function hideUntilUsed(...names){result.labelNames=model.labelNames.filter(name=>!names.includes(name));}
 if(lesson.id==='merz-question-17-01')result.labelNames=[...model.labelNames,'B1','D1'];
 if(topic&&marks===topicAngles['19']){
  views.height={...views.height,segments:[...views.height.segments,['O','M'],['O1','M1']]};
 }
 if(lesson.id==='research-skew-lines-001'){
  result.labelNames=views.neutral.points;
  views.neutral={...views.neutral,segments:views.lines.segments,label:'Диагонали AC₁ и A₁B'};
  views.lines={label:'Диагонали квадратной грани',segments:[['A','B1'],['A1','B']],points:['O']};
  views.plane={...views.plane,segments:[['A1','B'],['O','H']]};
 }
 if(lesson.id==='ex-03-032')result.labelNames=views.neutral.points;
 if(lesson.id==='ex-02-019')hideUntilUsed('H');
 if(lesson.id==='ex-16-010'){
  hideUntilUsed('H');result.faces=triangularFaces;
  views.section={...views.section,segments:views.angle.segments,label:'Сечение DEF. Точка H — середина DE, угол FHC равен 30°'};
 }
 if(lesson.id==='ex-16-037'){
  result.faces=triangularFaces;
  views.hyp={...views.hyp,polygon:views.section.polygon};
 }
 if(lesson.id==='ex-16-040'){
  hideUntilUsed('M','O');result.faces=prismFaces;
  views.parallel={...views.parallel,segments:[...views.parallel.segments,['A','C'],['B','D']]};
  views.diagonal={...views.diagonal,segments:[['O','M']]};
  views.section={...views.section,segments:[['O','M']]};
 }
 if(lesson.id==='ex-17-020'){
  hideUntilUsed('H');result.faces=prismFaces;
  views.angle={...views.angle,segments:[['H','D']]};
 }
 if(lesson.id==='ex-17-026'){
  hideUntilUsed('O');views.base={...views.base,points:['O']};
 }
 if(lesson.id==='merz-ex-20-025'){
  hideUntilUsed('P','Q','T');result.faces=prismFaces;
  result.edges=model.edges.filter(pair=>!pair.some(name=>['P','Q','T'].includes(name)));
  views.neutral={label:'Точки E, F и M на рёбрах куба'};
  views.trace={...views.trace,points:['P'],segments:[...views.trace.segments,['C','T']]};
 }
 if(lesson.id==='merz-ex-20-060'){
  hideUntilUsed('H');result.edges=model.edges.filter(pair=>!pair.includes('H'));
  views.neutral={label:'Основание ABC и перпендикуляр MC'};
  views.distance={...views.distance,segments:[...views.distance.segments,['C','H']]};
 }
 for(const [id,view] of Object.entries(views)){
  const additions=[...(marks?.['*']||[]),...(marks?.[id]||[])];
  if(additions.length)views[id]={...view,rightAngles:[...(view.rightAngles||[]),...additions]};
 }
 return result;
}


const api={validateLesson,inspectBundle,createApp};global.StereoTextbook=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
