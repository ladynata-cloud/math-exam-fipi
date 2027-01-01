// Progress stays in the browser. The media files live alongside the course.
const $=id=>document.getElementById(id)
const {cards,books,atlasReview,groups,media,offlineMB,moves}=JSON.parse($('content').textContent)
const inlineClips=JSON.parse($('clips').textContent)
const dict=new Map(cards.map(c=>[c.id,c]))
const groupOf=id=>groups.find(g=>g.id===id)
const titles={s:'Стереометрия',p:'Планиметрия',r:'Повторение',all:'Оба раздела',fav:'Избранное',weak:'С ошибками',models:'Модели 3D'}
const navs={study:'Занятие',topics:'Все темы',test:'Зачёт',progress:'Прогресс'}
const glyphs={
 study:'M4 4h16v16H4ZM8 8h8M8 12h5M8 16h3',topics:'M3 3h7v7H3ZM14 3h7v7h-7ZM3 14h7v7H3ZM14 14h7v7h-7Z',
 test:'M8 5H5v16h14V5h-3M8 3h8v4H8ZM8 14l3 3 5-6',progress:'M4 20V12M12 20V4M20 20V9',
 settings:'M3 7h5m4 0h9M3 17h10m4 0h4M8 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0m5 10a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
 s:'M12 2 3 7v10l9 5 9-5V7ZM3 7l9 5 9-5M12 12v10',p:'M12 3 2 20h20ZM12 3v17',
 play:'M8 4 20 12 8 20Z',check:'M4 13l5 5L20 6',x:'M5 5 19 19M19 5 5 19',
 sound:'M3 9h4l5-5v16l-5-5H3ZM16 8a6 6 0 0 1 0 8M19 4a11 11 0 0 1 0 16',
 mute:'M3 9h4l5-5v16l-5-5H3ZM16 9l6 6m0-6-6 6',
 down:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',stop:'M6 6h12v12H6Z',
 star:'M12 3 15 9 22 10 17 15 18 22 12 18.4 6 22 7 15 2 10 9 9Z',
 clock:'M12 3a9 9 0 1 1-9 9 9 9 0 0 1 9-9ZM12 7v5l4 2',
 pen:'m4 16 12-12 4 4L8 20H4Zm10-10 4 4',
 grid:'M3 12h18M12 3v18M4 4h16v16H4Z',repeat:'M4 9a8.5 8.5 0 1 1 0 7M4 4v5h5',
 book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
 size:'M4 9V4h5M4 15v5h5m6 0h5v-5m0-6V4h-5'
}
function icon(name,size=19,fill=false){
 return `<svg class="i" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round" fill="${fill?'currentColor':'none'}"><path d="${glyphs[name]}"/></svg>`
}
const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]))
const btn=(action,text,cl='',v='',extra='')=>`<button type="button" class="${cl}" data-do="${action}" data-v="${esc(v)}" ${extra}>${text}</button>`
const icobtn=(action,ic,label,v='',cl='')=>btn(action,icon(ic,20,cl==='fav'),'ico '+cl,v,`aria-label="${esc(label)}" title="${esc(label)}"`)
const today=()=>Date.now()
const day=(t)=>new Date(t).toLocaleDateString('ru-RU',{day:'numeric',month:'long'})
const when=t=>new Date(t).toLocaleString('ru-RU',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})
const intervals=[1,1,3,7,14,30]
const key='geo-recall-v2'
const validId=id=>dict.has(id)
const range=(n,min,max)=>Number.isFinite(n)&&n>=min&&n<=max
function clean(raw={}){
 const out={records:{},stars:[],tests:[],moveHistory:{},track:'s',batch:5,rate:1,examVariants:{}}
 for(const [id,r] of Object.entries(raw.records||{})){
  if(!validId(id)||!Number.isInteger(r?.level)||!range(r.level,0,5)||!Number.isInteger(r.tries)||!range(r.tries,1,1e6)||!range(r.due,0,9e12)) continue
  out.records[id]={level:r.level,tries:r.tries,due:r.due,errors:range(r.errors,0,r.tries)?r.errors:0,last:range(r.last,0,9e12)?r.last:0,variant:[0,1].includes(r.variant)?r.variant:(r.tries-1)%2}
 }
 for(const entry of moves){const t=raw.moveHistory?.[entry.id];if(range(t,0,9e12))out.moveHistory[entry.id]=t}
 for(const [id,v] of Object.entries(raw.examVariants||{}))if(validId(id)&&[0,1].includes(v))out.examVariants[id]=v
 if(Array.isArray(raw.stars))out.stars=[...new Set(raw.stars.filter(validId))]
 if(Array.isArray(raw.tests))out.tests=raw.tests.filter(t=>range(t?.at,1,9e12)&&Number.isInteger(t.total)&&range(t.total,1,30)&&Number.isInteger(t.hit)&&range(t.hit,0,t.total)).slice(-20).map(({at,hit,total})=>({at,hit,total}))
 if(['s','p'].includes(raw.track))out.track=raw.track
 if([3,5,10].includes(raw.batch))out.batch=raw.batch
 if([.75,1,1.25,1.5].includes(raw.rate))out.rate=raw.rate
 return out
}
let methods=null,methodMode=false
let canSave=true,db=clean(),lesson=null,test=null,page='study',filter='all',query='',chosen='',feedbackTimer,activeSpeech
let activeClipId
function readLocal(){
 try{
  const modern=JSON.parse(localStorage.getItem(key)||'null')
  if(modern)return clean(modern)
  const old=JSON.parse(localStorage.getItem('geo-memory-v1')||'{}')
  return clean({records:Object.fromEntries(Object.entries(old).map(([id,v])=>['core-'+String(Number(id)+1).padStart(2,'0'),v]))})
 }catch{canSave=false;return clean()}
}
// The atlas only suggests cards. A suggestion is not a correct attempt.
function completedLessons(){
 const ids=new Set()
 try{
  const units=JSON.parse(localStorage.getItem('mathExamGeometry.v1')||'{}')?.units
  for(const [id,linked] of Object.entries(atlasReview))if(units?.[id]?.complete===true)for(const card of linked)ids.add(card)
 }catch{}
 return ids
}
let atlasQueue=completedLessons()
db=readLocal()
// Refresh shared progress without resetting an unfinished answer.
function refreshProgress(){
 if(!canSave)return
 atlasQueue=completedLessons()
 db=readLocal()
 if(page==='progress'||page==='topics')render()
 else if($('star')&&lesson?.id)$('star').innerHTML=star(dict.get(lesson.id))
}
window.addEventListener('storage',e=>{if(e.key===key||e.key==='mathExamGeometry.v1'||e.key===null)refreshProgress()})
window.addEventListener('pageshow',e=>{if(e.persisted)refreshProgress()})
function save(){
 try{localStorage.setItem(key,JSON.stringify(db))}catch{canSave=false}
 if(!canSave)$('storage').textContent='Браузер не сохраняет прогресс. Скачай его в файл.'
}
function record(c){return db.records[c.id]}
const due=c=>record(c)?record(c).due<=today():atlasQueue.has(c.id)
const dueList=()=>cards.filter(due).sort((a,b)=>(record(a)?.due??0)-(record(b)?.due??0))
const status=c=>!record(c)?(atlasQueue.has(c.id)?'Из Атласа':'Новая тема'):due(c)?'Пора повторить':record(c).level===0?'Ещё раз · '+day(record(c).due):'Повтор · '+day(record(c).due)
function assess(c,variant,pass,exam=false){
 const r=record(c),at=today()
 // Count the attempt for variant selection without advancing a scheduled review.
 if(exam&&pass&&r){
  db.records[c.id]={...r,last:at,variant,tries:r.tries+1}
  save()
  return
 }
 const early=r&&!due(c)
 const level=pass?early?r.level:Math.min(5,(r?.level||0)+1):0
 const date=new Date(at)
 date.setDate(date.getDate()+intervals[level])
 const scheduled=exam&&!pass?at:pass&&early?r.due:+date
 db.records[c.id]={last:at,tries:(r?.tries||0)+1,variant,level,due:scheduled,errors:(r?.errors||0)+(pass?0:1)}
 save()
}
function pool(name){
 if(name==='r')return dueList()
 return cards.filter(c=>name==='all'||c.subject===name||c.group===name||name==='fav'&&db.stars.includes(c.id)||name==='weak'&&record(c)?.level===0||name==='models'&&space.has(c.id))
}
function shuffle(list){
 const a=[...list]
 for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
 return a
}
const first=['core-18','core-17','core-19','core-20','core-21','core-22','core-23','core-24','core-25','core-26','core-27','core-28','core-29','core-30','core-31','core-32']
function plan(track,n){
 let universe=pool(track)
 if(track==='s')universe=[...first.map(id=>dict.get(id)),...universe.filter(c=>!first.includes(c.id))]
 const ready=universe.filter(due).sort((a,b)=>(record(a)?.due??0)-(record(b)?.due??0))
 const fresh=universe.filter(c=>!record(c)&&!due(c))
 const queue=ready.concat(fresh)
 if(!queue.length&&track!=='r')return universe.sort((a,b)=>(record(a)?.due??0)-(record(b)?.due??0)).slice(0,n)
 return queue.slice(0,n)
}
function start(track=db.track,specific=null){
 if(['p','s'].includes(track)){db.track=track;save()}
 let items=specific?[dict.get(specific)]:plan(track,db.batch)
 lesson={track,specific,queue:items.map(c=>c.id),history:[],retry:[],total:items.length}
 advance()
}
function advance(){
 const l=lesson
 l.id=l.queue.shift()
 if(l.id){
  l.stage='prompt';l.draft='';l.reply='';l.number='';l.recalled=false;l.correct=false;l.help=false;l.extra=false
  l.repeat=repeatProblem(dict.get(l.id))
  l.variant=1-(record(dict.get(l.id))?.variant??1)
  l.layer=0
 }
 go('study')
}
function finishCard(reply){
 const l=lesson
 if(l.stage!=='task'||!l.id)return
 const c=dict.get(l.id)
 const correct=(l.repeat?.task||c.tasks[l.variant])[1]===reply
 const pass=correct&&l.recalled&&!l.help
 l.reply=reply;l.correct=correct;l.stage='result';l.layer=c.steps.length-1
 l.history.push({id:l.id,pass,correct})
 assess(c,l.variant,pass)
 if(!pass&&!l.retry.includes(c.id)){
  l.retry.push(c.id);l.queue.push(c.id);l.total++;l.extra=true
 }
 render();focusStep()
}
function notice(text){
 $('notice').textContent=text;$('notice').hidden=false
 clearTimeout(feedbackTimer);feedbackTimer=setTimeout(()=>$('notice').hidden=true,4200)
}
function stopSpeech(){
 if(activeSpeech){activeSpeech=null;window.speechSynthesis?.cancel()}
 document.querySelectorAll('[data-do="voice"]').forEach(b=>{b.innerHTML=icon('sound')+'Слушать'})
}
function voice(){
 if(activeSpeech){stopSpeech();return}
 if(!('speechSynthesis' in window)||!('SpeechSynthesisUtterance' in window)){notice('Чтение текста недоступно. Видеоуроки записаны со звуком.');return}
 const l=lesson,c=dict.get(l.id)
 const line=l.stage==='prompt'?c.q:l.stage==='answer'?c.a:(l.repeat?.task||c.tasks[l.variant])[0]
 let s=line.replaceAll('²',' в квадрате ').replaceAll('³',' в кубе ').replaceAll('π',' пи ').replaceAll('·',' умножить на ').replaceAll('√',' корень из ').replaceAll('⊥',' перпендикулярно ').replaceAll('≠',' не равно ').replaceAll('cos',' косинус ').replaceAll('sin',' синус ').replaceAll('/',' делить на ').replaceAll('°',' градусов ')
 try{
  const utterance=new SpeechSynthesisUtterance(s);utterance.lang='ru-RU';utterance.rate=db.rate
  activeSpeech=utterance
  utterance.onend=()=>{if(activeSpeech===utterance)stopSpeech()}
  utterance.onerror=()=>{if(activeSpeech===utterance){stopSpeech();notice('На устройстве нет подходящего голоса. В роликах есть записанная речь.')}}
  document.querySelectorAll('[data-do="voice"]').forEach(b=>{b.innerHTML=icon('stop')+'Остановить'})
  speechSynthesis.speak(utterance)
 }catch{stopSpeech();notice('Не удалось запустить чтение вопроса.')}
}
function focusStep(){
 const current=document.querySelector(page==='study'?'.question h2, .empty h2':page==='test'?'.testBox h2':'h1')
 if(!current)return
 current.tabIndex=-1
 current.focus({preventScroll:true})
 if(page==='study'&&window.matchMedia?.('(max-width:770px)').matches){
  const sheet=document.querySelector('.sheet')
  const target=sheet&&(lesson.stage==='answer'||sheet.offsetHeight<=innerHeight+12)?sheet:current.closest('.question')||current
  target.scrollIntoView?.({block:'start'})
 }else current.scrollIntoView?.({block:'nearest'})
}
function go(target){
 page=target;render()
 window.scrollTo(0,0)
 const title=document.querySelector('main h1');if(title){title.tabIndex=-1;title.focus({preventScroll:true})}
}
function render(){
 stopSpeech()
 $('nav').innerHTML=Object.entries(navs).map(([key,title])=>btn('nav',icon(key,18)+title,page===key?'active':'',key,page===key?'aria-current="page"':'')).join('')
 $('main').innerHTML=page==='topics'?topicsView():page==='progress'?progressView():page==='test'?testView():studyView()
 const sketch=$('main').querySelector('.memory-sketch')
 if(sketch){
  const card=dict.get(lesson.id)
  sketch.ontoggle=()=>{
   if(sketch.open)sketch.querySelector('small').insertAdjacentHTML('beforebegin',figure(card,0))
   else sketch.querySelector('svg')?.remove()
  }
 }
 if(page==='topics'){showTopics();bookView()}
 const back=$('backCourse')
 if(back){
  const plan=(dict.get(lesson?.id)?.subject||db.track)==='p'
  back.href=(offline?'https://mathexam.space':'')+(plan?'/geometry-course/':'/stereo-course/')
  back.textContent=plan?'Планиметрия 7–9':'Стереометрия 10–11'
 }
 if(!canSave)$('storage').textContent='Браузер не сохраняет прогресс. Скачай его в файл.'
}
function figure(c,k,play=false){
 return `<svg class="diagram" aria-label="Чертёж, шаг ${k+1}" role="img" viewBox="0 0 420 280" stroke="#24489a" fill="none" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${c.steps.slice(0,k+1).map((s,j)=>`<g class="${play&&j===k?'new':''}">${s[1]}</g>`).join('')}</svg>`
}
const favorite=c=>db.stars.includes(c.id)
const star=c=>icobtn('star','star',favorite(c)?'Убрать из избранного':'В избранное',c.id,favorite(c)?'fav':'')
function flow(n,total,label,side){
 return `<div class="flow"><div class="row"><b class="small">${label} ${n} из ${total}</b><div class="dots">${Array.from({length:total},(_,i)=>`<i class="${i+1===n?'now':i+1<n?'past':''}"></i>`).join('')}</div></div>${side||''}</div>`
}
function studyHead(l){
 let selected=l.track==='r'?'r':dict.get(l.id)?.subject||db.track
 return `<div class="row between head"><h1>Геометрия по памяти</h1><div class="picker" role="group" aria-label="Режим занятия">${['s','p','r'].map(key=>btn('start',(key!=='r'?icon(key,18):'')+titles[key]+(key==='r'?`<span class="badge">${dueList().length}</span>`:''),selected===key?'selected':'',key,`aria-pressed="${key===selected}"`)).join('')}</div></div>`
}
function videoButton(c,cl=''){
 return btn('video',icon('play',17,true)+'Видео · '+Math.max(1,Math.round(media[c.id].duration))+' с',cl,c.id)
}
function modelButton(id){return space.has(id)?btn('model',icon('s',17)+'Модель 3D','weak',id):''}
function boardInfo(c,l){
 const last=l.layer
 if(l.stage==='prompt')return `<div class="figKey">Схема к вопросу · без масштаба</div>`
 if(l.stage==='task')return ''
 return `<div class="caption">${l.stage==='result'?'<b>Схема к теории.</b> ':''}<b>Шаг ${last+1}.</b> ${esc(c.steps[last][0])}</div><div class="row center">${c.steps.map((x,i)=>btn('step',i+1,'step '+(i===last?'selected':''),i,`aria-label="Шаг ${i+1}" aria-pressed="${i===last}"`)).join('')}${videoButton(c)}</div>`
}
function board(c,l){
 const title=groupOf(c.group).title
 return `<div class="board ${l.stage}Board">
 <div class="boardHead"><div class="boardTitle">${icon(c.subject)}${esc(title)}</div><div class="row" id="star">${star(c)}</div></div>
 <div class="sketch" id="picture">${figure(c,l.layer,true)}</div>
 <div class="boardBottom" id="steps">${boardInfo(c,l)}</div>
 </div>`
}
function inputArea(t,exam=false){
 const binary=typeof t[1]==='string'
 const id=exam?'exam':'practice'
 const minus=btn('minus','−','','','aria-label="Сменить знак числа"')
 return `<form id="${id}" novalidate>
 ${binary?`<div class="choice">${btn('choose','Да','', 'Да')}${btn('choose','Нет','','Нет')}</div>`:
 `<label class="prompt" for="number">Только число, без единиц измерения</label>
 <div class="inputWrap"><input id="number" maxlength="28" inputmode="decimal" placeholder="Твой ответ" value="${esc(exam?test.number:lesson.number)}" autocomplete="off">${minus}</div>`}
 <div class="error" role="alert" id="invalid"></div>
 <div class="controls">${binary?'':`<button class="prime" type="submit">${exam?'Ответить':'Проверить'}</button>`}${btn('unknown','Не знаю','plain')}</div></form>`
}
function studyView(){
 const l=lesson, h=studyHead(l)
 if(!l.id)return h+summaryView(l)
 const c=dict.get(l.id),t=l.repeat?.task||c.tasks[l.variant],level=l.stage
 const top=flow(l.history.length+(l.stage==='result'?0:1),l.total,'Карточка',btn('nav',icon('topics',17)+'Выбрать тему','plain','topics'))
 const tag=t=>`<span class="eyebrow">${esc(t)}</span>`
 let content
 if(level==='prompt')content=`${tag('Вспомни и ответь вслух')}<h2>${esc(c.q)}</h2>
 <details class="writing" ${l.draft||!window.matchMedia?.('(max-width:770px)').matches?'open':''}><summary>Черновик для ответа</summary>
 <textarea aria-label="Черновик для ответа" rows="2" maxlength="1500" id="draft" placeholder="Запиши формулировку…">${esc(l.draft)}</textarea></details>
 <div class="controls">${btn('reveal','Сверить ответ','prime')}${btn('skip','Не помню','plain')}</div>`
 if(level==='answer')content=`${tag('Сверь формулировку')}<h2>${esc(c.title)}</h2>
 <p class="answer">${esc(c.a)}</p>${l.draft.trim()?`<div class="mine"><b>Твой ответ</b><br>${esc(l.draft)}</div>`:''}
 <details><summary>Почему это работает</summary><p>${esc(c.why)}</p></details>
 ${l.help?(l.retry.includes(l.id)?'Завтра вернёмся к этой теме.':'Тема вернётся в конце занятия.'):`<b>Вспомнил все условия и вывод?</b>`}
 <div class="controls">${l.help?btn('practice','Перейти к задаче','prime','no'):btn('practice','Да, вспомнил','prime','yes')+btn('practice','Нужно повторить','','no')}</div>`
 if(level==='task')content=`<div class="row between">${tag('Примени в задаче')}<div id="star">${star(c)}</div></div><h2>${esc(t[0])}</h2><details class="memory-sketch"><summary>Схема к теме</summary><small>Схема из теории. Числа возьми из условия.</small></details>${inputArea(t)}<div class="controls">${btn('nudge','Подсказка','weak')}${btn('hint','Открыть теорию','link')}</div>`
 if(level==='result')content=`${tag('Разбор')}<h2>${esc(c.title)}</h2>
 <div class="banner ${l.correct?'good':'bad'}"><b>${l.correct?'Верно!':l.reply===null?'Задача пропущена.':'Твой ответ — '+esc(format(l.reply))+'.'} Ответ — ${esc(format(t[1]))}.</b></div>
 <p>${esc(t[2])}</p><details><summary>Условие и теория</summary><p>${esc(t[0])}</p><p>${esc(c.a)}</p></details>
 <small>${l.extra?'В конце занятия тебя ждёт другая задача на эту тему. ':''}${record(c)?'Повторение · '+when(record(c).due):'Прогресс обновлён в другой вкладке.'}</small>
 <div class="controls">${btn('next',l.queue.length?'Следующая карточка':'Завершить занятие','prime')}</div>`
 const left=level==='prompt'?videoButton(c,'link'):level==='result'?btn('detail','Открыть конспект','link',c.id):btn('zoom',icon('size')+(level==='task'?'Чертёж к теории':'Увеличить чертёж'),'link')
 return h+top+`<article class="sheet ${level==='task'?'exercise':''}">${level==='task'?'':board(c,l)}<section class="question ${level}">${content}</section></article>
 <div class="tools"><span class="item">${left}${['answer','result'].includes(level)?modelButton(c.id):''}</span><span class="item">${level==='result'?'':btn('voice',icon('sound')+'Слушать','link')}</span></div>`
}
function summaryView(l){
 const total=l.history.length, ready=dueList().length
 const groupsList=Object.values(db.records)
 const future=groupsList.map(r=>r.due).filter(d=>d>today()).sort((a,b)=>a-b)
 let p=total?'С первой попытки без подсказки — '+l.history.filter(x=>x.pass&&!l.retry.includes(x.id)).length+' из '+new Set(l.history.map(x=>x.id)).size+'.':'Сегодня нет карточек с наступившим сроком повторения.'
 if(ready)p+=' К повторению ещё '+ready+'.'
 if(future.length)p+=' Ближайший запланированный повтор — '+when(future[0])+'.'
 const target=l.track==='r'&&!ready?db.track:l.track
 return `<section class="box empty">${icon('check',42)}<h2>${total?'Занятие завершено':'Повторение'}</h2><p>${p}</p><div class="controls center">${btn('start','Ещё одно занятие','prime',target)}${btn('nav','Выбрать тему','','topics')}</div></section>`
}
function format(value){return value==null?'пропуск':String(value).replace('.',',')}

function heading(title,sub,action=''){
 return `<div class="row between head"><div><h1>${esc(title)}</h1>${sub?`<p class="muted">${esc(sub)}</p>`:''}</div>${action}</div>`
}
function options(keys,selected){
 return keys.map(k=>`<option value="${k}" ${selected===k?'selected':''}>${esc(titles[k]||groupOf(k)?.title)}</option>`).join('')
}
let currentBook=0, currentPoint=0, bookOpen=false
function catalogue(){
 if(!books.length)return ''
 return `<details class="textbook" id="bookPicker" ${bookOpen?'open':''}><summary>Найти по учебнику</summary>
 <div class="bookfields"><label>Автор и класс<select id="book">${books.map((b,i)=>`<option value="${i}" ${currentBook===i?'selected':''}>${esc(b.title)}</option>`).join('')}</select></label>
 <label>Номер пункта или параграфа<select id="point"></select></label></div>
 <div id="match" aria-live="polite"></div></details>`
}
function bookView(){
 if(!$('bookPicker'))return
 const list=books[currentBook].points
 $('point').innerHTML=list.map((p,i)=>`<option value="${i}" ${currentPoint===i?'selected':''}>${esc(p.n)} · ${esc(p.title)}</option>`).join('')
 const p=list[currentPoint]
 $('match').innerHTML=`<p><b>${esc(p.n)} · ${esc(p.title)}</b></p>`+(p.ids.length?
  '<p class="muted">Карточки для повторения этой темы</p>'+p.ids.map(id=>`<div class="row between"><b>${esc(dict.get(id).title)}</b><div class="row">${btn('detail','Конспект','',id)}${btn('one','Проверить себя','prime',id)}</div></div>`).join(''):
  '<p class="muted">К этому пункту отдельная карточка не подобрана. Поищи нужный факт по названию темы.</p>')
}
function topicsView(){
 return heading('Все темы','Стереометрия · '+pool('s').length+' темы. Планиметрия · '+pool('p').length+' тем.',btn('unit',icon('s')+'Модели 3D · '+pool('models').length,'weak','models'))+`${catalogue()}<div class="searchContainer">
 <input type="search" aria-label="Поиск по темам" placeholder="Например, три перпендикуляра" value="${esc(query)}" id="find">
 <select aria-label="Фильтр по разделу" id="filter">${options(['all','s','p','r','models','fav','weak',...groups.map(g=>g.id)],filter)}</select></div>
 <div id="topics"></div>`
}
function setTopics(f){
 filter=f;query='';go('topics')
}
const fold=s=>s.toLowerCase().replaceAll('ё','е')
function showTopics(){
 const search=fold(query.trim())
 const rows=pool(filter).filter(c=>!search||fold(c.title+' '+c.q+' '+c.a).includes(search))
 const byGroup=groups.filter(g=>rows.some(c=>c.group===g.id))
 if(!search&&['all','s','p'].includes(filter)){
  $('topics').innerHTML=`<div class="grid triple">${byGroup.map(g=>{
   const cover=dict.get(({basics:'parallel-17',space:'core-19',body:'core-27',cuts:'construct-04',round:'solids-14',coords:'vectors-01',triangle:'core-03',arc:'core-09',flat:'core-15'})[g.id]||g.ids[0])
   const n=g.ids.filter(id=>db.records[id]).length
   return `<div class="unit"><div class="art">${figure(cover,cover.steps.length-1)}</div>
    <small>${titles[g.subject]} · тем в разделе — ${g.ids.length}</small><h3>${esc(g.title)}</h3>
    <div class="muted">${esc(g.detail)}</div><div class="bottom"><small>Начато ${n} из ${g.ids.length}</small>${meter(n,g.ids.length)}
    <div class="controls">${btn('unit','Все темы','',''+g.id)}${btn('start','Заниматься','prime',g.id)}</div></div></div>`
  }).join('')}</div>`
  return
 }
 if(!rows.length){
  const desc=search?'Попробуй другой запрос.':filter==='fav'?'Нажми звёздочку на карточке, чтобы сохранить её здесь.':filter==='r'?'К повторению пока ничего нет.':'Здесь появятся темы, которые нужно ещё раз потренировать.'
  $('topics').innerHTML=`<div class="box empty"><h2>${search?'Темы не найдены':'Пока пусто'}</h2><p>${desc}</p>${btn('unit','К разделам','','all')}</div>`
  return
 }
 $('topics').innerHTML=`<div class="box topics"><div class="between row"><h2>${esc(groupOf(filter)?.title||titles[filter])} · ${rows.length}</h2>${!search?btn('start','Заниматься','prime',filter):''}</div>${rows.map(c=>`<div class="item"><div><h3>${esc(c.title)}</h3><small>${esc(groupOf(c.group).title)} · ${status(c)}</small></div><div class="row">${star(c)}${filter==='models'?modelButton(c.id):''}${btn('detail','Конспект','',c.id)}${btn('one','Проверить себя','weak',c.id)}</div></div>`).join('')}</div>`
}
function meter(n,total){return `<div class="bar"><div style="width:${Math.round(n/total*100)}%"></div></div>`}
function progressView(){
 const list=cards.filter(c=>record(c)), history=[...db.tests].reverse()
 const ready=dueList(), count=list.filter(c=>record(c).level>=3).length
 let dateMap=new Map()
 list.filter(c=>!due(c)).sort((a,b)=>(record(a)?.due??0)-(record(b)?.due??0)).forEach(c=>{
  const d=day(record(c).due)
  if(!dateMap.has(d))dateMap.set(d,[])
  dateMap.get(d).push(c)
 })
 return heading('Мой прогресс','Освоенная тема прошла как минимум три самостоятельные проверки в разные дни.',btn('start','Повторить сейчас','prime','r',ready.length?'':'disabled'))+`
 <div class="scorebox">${[['Начато',list.length+' / '+cards.length],['Освоено',count],['К повторению',ready.length]].map(([a,b])=>`<div class="box"><small>${a}</small><div class="progressNumber">${b}</div></div>`).join('')}</div>
 <div class="grid">
 <section class="box"><h2>Разделы</h2>${groups.map(g=>{
  const n=g.ids.filter(id=>db.records[id]?.level>=3).length
  return `<div class="subsection"><div class="row between"><button type="button" class="link" data-do="unit" data-v="${g.id}">${esc(g.title)}</button><small>${n} из ${g.ids.length}</small></div>${meter(n,g.ids.length)}</div>`
 }).join('')}</section>
 <div><section class="box"><h2>Повторения</h2>${ready.length?btn('unit','Пора повторить · '+ready.length,'link','r'):''}
 ${dateMap.size?Array.from(dateMap.entries()).map(([dayKey,a])=>`<details><summary>${dayKey} · ${a.length}</summary>${a.map(c=>btn('one',esc(c.title),'link full alignLeft',c.id)).join('')}</details>`).join(''):'<p class="muted">После занятия здесь появятся даты следующих повторений.</p>'}
 <div class="line row">${btn('unit','С ошибками · '+pool('weak').length,'weak','weak')}${btn('unit','Избранное · '+db.stars.length,'','fav')}</div>
 </section>
 <section class="box subsection"><h2>Последние зачёты</h2>${history.length?history.slice(0,6).map(t=>`<div class="reviewItem"><span>${when(t.at)}</span><b>${t.hit} из ${t.total}</b></div>`).join(''):'<p class="muted">В зачёте нужно решить задачи без названий тем и подсказок.</p>'}${btn('nav','К зачёту','link','test')}</section></div>
 </div><div class="tools"><div class="row">${btn('export','Сохранить прогресс')+btn('import','Загрузить прогресс')}</div><small>На другом устройстве загрузи сохранённый файл.</small></div>`
}
function testView(){
 const title=heading('Зачёт','Вспомни нужную теорему по условию задачи.')
 if(methodMode)return title+methodView()
 if(!test)return title+`<section class="box testBox"><h2>Без подсказок</h2>
 <p>Реши задачи из выбранного раздела. В конце проверь ход решения и повтори темы с ошибками.</p>
 <label for="testScope">Темы</label><select id="testScope">${options(['all','s','p',...groups.map(g=>g.id),'fav','weak'],'all')}</select>
 <p><label for="testSize">Количество задач</label>
 <select id="testSize">${[5,10,15].map(n=>`<option value="${n}">${n}</option>`).join('')}</select></p>
 <small>Если в разделе меньше тем, в зачёт войдёт по одной задаче на каждую тему.</small>
 <div class="controls">${btn('launch','Начать зачёт','prime')}</div><div id="invalid" class="error" role="alert"></div></section><section class="box testBox methods"><h2>Выбери метод</h2><p>Реши, с какого шага начать. В каждой ситуации из трёх вариантов подходит только один. После выбора разберись, почему он работает.</p><div class="controls">${btn('methods','Тренировать первый шаг','weak')}<small>По 5 ситуаций из 24</small></div></section>`
 const n=test.queue.length,j=test.results.length
 if(n===j){
  const wrong=test.results.filter(r=>!r.ok)
  return title+`<div class="box testBox"><span class="eyebrow">Результат</span><h2>Верно ${n-wrong.length} из ${n}</h2>
  <p>${wrong.length?'Темы с ошибками и пропусками добавлены в повторение.':'Все задачи решены верно.'}</p>
  <div class="controls">${wrong.length?btn('studyMistakes','Разобрать ошибки','prime'):''}${btn('newTest','Новый зачёт')}</div>
  <div class="line">${test.results.map(({id,v,reply,ok,method,repeat},i)=>{
   let c=dict.get(id),t=repeat?.task||c.tasks[v]
   return `<details ${ok?'':'open'}><summary>${i+1}. ${esc(c.title)} · ${ok?'верно':'повторить'}</summary>
   <p>${esc(t[0])}</p>${method?.trim()?`<div class="mine"><b>Твоя идея</b><br>${esc(method)}</div>`:''}<div class="banner ${ok?'good':'bad'}">Твой ответ — ${esc(format(reply))}. Правильный ответ — ${esc(format(t[1]))}.</div>
   <p>${esc(t[2])}</p>${btn('detail','Открыть конспект','weak',c.id)}</details>`
  }).join('')}</div></div>`
 }
 const {id,v}=test.queue[j],t=test.queue[j].repeat?.task||dict.get(id).tasks[v]
 return title+`<section class="box testBox">${flow(j+1,n,'Задача',btn('cancelTest','Выйти','plain'))}<h2>${esc(t[0])}</h2>
 <label class="muted" for="method">Какой факт поможет? Запиши для себя.</label><textarea id="method" maxlength="600" rows="2" placeholder="Например, название теоремы…">${esc(test.method)}</textarea>
 ${inputArea(t,true)}<div class="policy">Автоматически проверяется только ответ к задаче.</div></section>`
}
function launchTest(){
 const options=shuffle(pool($('testScope').value)),items=options.slice(0,+$('testSize').value)
 if(!items.length){$('invalid').textContent='В этой подборке пока нет тем. Выбери другой раздел.';return}
 test={queue:items.map(c=>({id:c.id,repeat:repeatProblem(c),v:db.examVariants[c.id]!=null?1-db.examVariants[c.id]:record(c)?1-record(c).variant:Math.floor(Math.random()*2)})),results:[],method:'',number:''}
 go('test')
}
function submit(reply){
 if(page!=='test'){finishCard(reply);return}
 const row=test?.queue[test.results.length]
 if(!row)return
 const c=dict.get(row.id),ok=(row.repeat?.task||c.tasks[row.v])[1]===reply
 test.results.push({...row,ok,reply,method:test.method});test.method='';test.number=''
 if(test.queue.length===test.results.length){
  for(const item of test.results){db.examVariants[item.id]=item.v;assess(dict.get(item.id),item.v,item.ok,true)}
  db.tests.push({at:today(),hit:test.results.filter(x=>x.ok).length,total:test.results.length})
  db.tests=db.tests.slice(-20);save()
 }
 go('test')
}
function wireTask(){
 document.addEventListener('toggle',ev=>{if(ev.target.id==='bookPicker')bookOpen=ev.target.open},true)
 document.addEventListener('submit',e=>{
  e.preventDefault()
  if(!['practice','exam'].includes(e.target.id)||!$('number'))return
  let value=$('number').value.trim().replace(/[−–]/g,'-').replace(',','.')
  if(!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(value)||!Number.isFinite(Number(value))){
   $('invalid').textContent='Введи число, например 12 или 2,5. Ответ пока не засчитан.';$('number').focus();return
  }
  submit(Number(value))
 })
 document.addEventListener('input',e=>{
  if(e.target.id==='find'){query=e.target.value;showTopics()}
  if(e.target.id==='draft')lesson.draft=e.target.value
  if(e.target.id==='method'&&test)test.method=e.target.value
  if(e.target.id==='number'){(page==='test'?test:lesson).number=e.target.value;$('invalid').textContent=''}
 })
 document.addEventListener('change',e=>{
  const item=e.target
  if(item.id==='book'){currentBook=+item.value;currentPoint=0;bookView()}
  if(item.id==='point'){currentPoint=+item.value;bookView()}
  if(item.id==='filter'){filter=item.value;showTopics()}
  if(item.id==='batch'){db.batch=+item.value;save()}
  if(item.id==='rate'){db.rate=+item.value;save()}
  if(item.id==='restore')readBackup(item.files[0])
 })
}
function popup(title,body,style=''){
 stopSpeech()
 const dialog=$('dialog')
 dialog.className=style
 dialog.innerHTML=`<div class="title"><h2 id="dialog-title">${esc(title)}</h2>${icobtn('close','x','Закрыть')}</div>`+(style==='video'?body:`<div class="inside">${body}</div>`)
 if(!dialog.open)dialog.showModal()
 dialog.scrollTop=0
}
function closeDialog(){if($('dialog').open)$('dialog').close()}
function detail(id){
 const c=dict.get(id)
 if(!c)return
 if(lesson?.id===id&&['prompt','task'].includes(lesson.stage))lesson.help=true
 popup(c.title,`<p class="muted">${esc(c.q)}</p><div class="banner">${esc(c.a)}</div>${figure(c,c.steps.length-1)}<p>${esc(c.why)}</p>
 <div class="controls">${videoButton(c,'prime')}${modelButton(c.id)}${lesson?.id===id&&page==='study'?btn('close','Вернуться к занятию'):btn('one','Проверить себя','',id)}${star(c)}</div>`)
}
function settings(){
 popup('Настройки и помощь',`<div class="stack">
 <label for="batch">Карточек в следующем занятии</label>
 <select id="batch">${[3,5,10].map(n=>`<option value="${n}" ${n===db.batch?'selected':''}>${n}</option>`).join('')}</select>
 <label for="rate">Скорость речи и видео</label>
 <select id="rate">${[.75,1,1.25,1.5].map(n=>`<option value="${n}" ${n===db.rate?'selected':''}>${format(n)}×</option>`).join('')}</select>
 ${btn('help','Как заниматься','weak')}${btn('download','Скачать курс')}${btn('export','Сохранить прогресс в файл')}${btn('import','Загрузить прогресс')}</div>`)
}
function help(){
 popup('Как заниматься',`<ol>
 <li><b>Вспомни.</b> Ответь вслух или напиши черновик. Если теорема новая, нажми «Не помню» и посмотри построение.</li>
 <li><b>Сверь.</b> Проверь, названы ли все условия и вывод. Текст и устный ответ оцениваешь ты. Цифры под чертежом показывают шаги, у видео есть русская озвучка.</li>
 <li><b>Примени.</b> Реши короткую задачу без подсказки. Числа можно писать с точкой или запятой. При ошибке или помощи в конце занятия будет другая задача.</li>
 <li><b>Повтори.</b> После самостоятельного ответа интервалы составляют 1, 3, 7, 14 и 30 дней. Досрочная практика срок не сдвигает. Карточка с ошибкой возвращается на следующий день.</li>
 <li><b>Проверь себя.</b> На зачёте нет названия теоремы. Для каждой задачи запиши, чем собираешься воспользоваться. Ошибки сразу попадут в повторение. Для короткой тренировки выбери «Тренировать первый шаг».</li></ol>
 <p>В разделе «Все темы» есть отдельная подборка вращаемых моделей. Можно выбирать разделы, читать конспекты и сохранять карточки в избранное. Выбор новой подборки начинает другое занятие. Результаты завершённых карточек сохраняются.</p>
 <p>После трёх успешных повторений по расписанию тема помечается как освоенная. Это ориентир для самопроверки. Доказательство лучше обсудить с учителем.</p>
 <p><b>Основные курсы MathExam</b></p><div class="controls"><a class="btn" href="https://mathexam.space/geometry-course/" rel="noopener" target="_blank">Планиметрия</a><a class="btn" href="https://mathexam.space/stereo-course/" rel="noopener" target="_blank">Стереометрия</a></div>
 <p class="policy">Курс работает без регистрации ученика. Результаты хранятся в браузере. Для чтения вопросов используется голос устройства. Видеоуроки озвучены с помощью синтеза речи Piper, голос Denis.</p>`)
}

const entry=new URLSearchParams(location.search)
const offline=location.protocol==='file:'
const videoSource=id=>inlineClips[id]||'lessons/'+id+'.mp4'
function playMovie(id){
 const c=dict.get(id)
 if(!c)return
 if(lesson?.id===id&&['prompt','task'].includes(lesson.stage))lesson.help=true
 activeClipId=id
 const source=videoSource(id),time=media[id]
 const clip=offline&&!inlineClips[id]?'':`<video id="movie" controls playsinline preload="metadata" aria-label="${esc(c.title)}" src="${source}"></video>`
 popup(c.title,`${clip}<div id="fallback" ${clip?'hidden':''}></div>
 <div class="clipFooter"><div id="nowSpeaking" aria-live="off">${esc(c.steps[0][0])}</div><div class="row between">
 <div class="row" id="cueList">${time.cues.map((_,n)=>btn('cue','Шаг '+(n+1),'',n)).join('')}</div>
 ${clip?btn('saveMovie',icon('down')+'Скачать MP4','link',id):''}</div>
 <details><summary>Текст ролика</summary><ol>${c.steps.map(s=>`<li>${esc(s[0])}</li>`).join('')}</ol></details>
 <p class="policy">${lesson?.id===id&&lesson.stage==='prompt'&&!lesson.retry.includes(id)?'После просмотра закрепи тему на второй задаче.':'Схема иллюстрирует теорию. Размеры на экране условны.'}</p>
 </div>`,'video')
 const v=$('movie')
 if(!v){fallback(c,0);return}
 v.playbackRate=db.rate
 v.addEventListener('error',()=>{if($('movie')===v){v.hidden=true;fallback(c,0)}})
 v.addEventListener('timeupdate',()=>{
  if($('movie')!==v)return
  const step=time.cues.reduce((k,start,j)=>v.currentTime+.02>=start?j:k,0)
  markStep(step)
 })
 v.play().catch(()=>{})
}
function markStep(step){
 const sub=$('nowSpeaking')
 if(sub&&activeClipId)sub.textContent=dict.get(activeClipId).steps[step][0]
 $('cueList')?.querySelectorAll('button').forEach((b,j)=>b.classList.toggle('weak',step===j))}
function fallback(c,k){
 const holder=$('fallback');if(!holder)return
 holder.hidden=false;if($('nowSpeaking'))$('nowSpeaking').hidden=true
 holder.innerHTML=`<div class="inside"><p class="muted">Видео недоступно. Шаги можно смотреть с подписями.</p>${figure(c,k,true)}<p>${esc(c.steps[k][0])}</p></div>`
 markStep(k)
}
function cue(n){
 const v=$('movie'),c=dict.get(activeClipId)
 if(!v||v.hidden)return fallback(c,n)
 v.currentTime=media[c.id].cues[n];v.play().catch(()=>{})
}
function downloadUrl(url,name){
 const a=document.createElement('a');a.href=url;a.download=name
 document.body.append(a);a.click();a.remove()
}
function file(parts,mime,name){
 const url=URL.createObjectURL(new Blob(parts,{type:mime}))
 downloadUrl(url,name);setTimeout(()=>URL.revokeObjectURL(url),60000)
}
let savedBackup=null,readId=0
function exportBackup(){
 file([JSON.stringify({type:'MathExamGeometry',version:2,...db})],'application/json','MathExam-progress.json')
}
function importBackup(){
 popup('Загрузить прогресс',`<p>Выбери файл MathExam-progress.json. Подтверди замену после проверки файла.</p>
 <div class="controls"><input id="restore" type="file" accept=".json,application/json"></div><div id="readStatus" role="status"></div>`)
}
async function readBackup(f){
 const container=$('readStatus'),seq=++readId
 container.replaceChildren()
 savedBackup=null
 if(!f)return
 try{
  if(f.size>400000)throw Error()
  const raw=JSON.parse(await f.text())
  if(seq!==readId||container!==$('readStatus'))return
  if(raw.type!=='MathExamGeometry'||raw.version!==2||!raw.records||typeof raw.records!=='object'||Array.isArray(raw.records))throw Error()
  const b=clean(raw)
  if(Object.keys(b.records).length!==Object.keys(raw.records).length)throw Error()
  savedBackup=b
  container.innerHTML=`<div class="banner">Тем в файле — ${Object.keys(b.records).length}. Текущие результаты будут заменены.</div><div class="controls">${btn('export','Сохранить текущие')+btn('confirmRestore','Заменить','prime')}</div>`
 }catch{if(seq!==readId||container!==$('readStatus'))return;container.textContent='Не удалось прочитать файл прогресса. Текущие результаты сохранены.'}
}
function downloadMenu(){
 popup('Курс без интернета',`<p>Сохрани HTML-файл и открой его в браузере. Он содержит все задания и пошаговые схемы. В расширенной версии доступны и записанные видео.</p>
 <p>Личные результаты в курс не входят. Их можно перенести через раздел «Прогресс».</p>
 <div class="controls">${btn('pack','С видео · около '+offlineMB+' МБ','prime','clips',offline&&!Object.keys(inlineClips).length?'disabled':'')}${btn('pack','Только схемы · до 2 МБ','','base')}</div>
 <div id="dlState" role="status"></div>`)
}
async function pack(clips){
 const state=$('dlState')
 if(!state)return
 const dlg=$('dialog')
 const buttons=dlg.querySelectorAll('[data-do="pack"]')
 buttons.forEach(b=>b.disabled=true)
 const portable=document.documentElement.cloneNode(true)
 for(const n of portable.querySelectorAll('script[src],iframe,[data-extension],#maxexam-public-assistant,#mathexam-home-navigation'))n.remove()
 for(const k of ['main','nav','dialog','notice','menu','clips'])portable.querySelector('#'+k).replaceChildren()
 portable.querySelector('#dialog').removeAttribute('open')
 portable.querySelector('#backCourse').textContent='Стереометрия 10–11'
 portable.querySelector('#backCourse').href='https://mathexam.space/stereo-course/'
 portable.querySelector('.logo').href='https://mathexam.space/'
 portable.querySelector('#notice').hidden=true
 portable.querySelector('#storage').textContent='Прогресс на этом устройстве'
 const content=portable.querySelector('#clips')
 content.textContent='PORTABLE_CLIP_DATA'
 let [before,after]=portable.outerHTML.split('PORTABLE_CLIP_DATA</scr' + 'ipt>')
 // Use the unique placeholder in the JSON element, not in this source.
 let successful=0
 const controller=new AbortController()
 const cancel=()=>controller.abort()
 dlg.addEventListener('close',cancel,{once:true})
 try{
  if(!after)throw Error('Нет шаблона')
  const out={}
  if(clips){
   let j=0
   const run=async()=>{
    while(!controller.signal.aborted&&j<cards.length){
     const c=cards[j++]
     if(!dlg.open||!state.isConnected)throw Error('Отменено')
     if(inlineClips[c.id])out[c.id]=inlineClips[c.id]
     else{
      const res=await fetch(videoSource(c.id),{signal:controller.signal})
      if(!res.ok)throw Error('Видео не получено')
      const buff=await res.arrayBuffer()
      if(buff.byteLength<2048||String.fromCharCode(...new Uint8Array(buff,4,4))!=='ftyp')throw Error('Видео повреждено')
      out[c.id]=await new Promise((resolve,reject)=>{
       let reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject
       reader.readAsDataURL(new Blob([buff],{type:'video/mp4'}))
      })
     }
     if(controller.signal.aborted)return
     state.textContent='Подготовлено видео · '+(++successful)+' из '+cards.length
    }
   }
   const results=await Promise.allSettled(Array.from({length:4},()=>run().catch(err=>{cancel();throw err})))
   if(results.some(x=>x.status==='rejected')||successful!==cards.length)throw Error('Отмена загрузки')
  }
  if(!dlg.open||!state.isConnected)return
  file(['<!doctype html>',before,JSON.stringify(out),'</scr'+'ipt>',after],'text/html;charset=utf-8',clips?'MathExam-video.html':'MathExam-geometry.html')
  state.textContent='Файл подготовлен. Проверь загрузки браузера.'
 }catch{
  state.textContent='Не удалось собрать файл. Проверь соединение или выбери версию со схемами.'
 }finally{dlg.removeEventListener('close',cancel);buttons.forEach(b=>b.disabled=false)}
}
function action(act,v,b){
 const l=lesson
 switch(act){
 case 'nav':go(v);break
 case 'study':go('study');break
 case 'settings':settings();break
 case 'close':closeDialog();break
 case 'help':help();break
 case 'start':start(v);break
 case 'unit':setTopics(v);break
 case 'one':closeDialog();start(dict.get(v).subject,v);break
 case 'star':{
  const c=dict.get(v)
  db.stars=favorite(c)?db.stars.filter(id=>id!==v):db.stars.concat(v)
  save()
  if(page==='topics')showTopics()
  if($('star'))$('star').innerHTML=star(dict.get(l.id))
  if(b.isConnected)b.outerHTML=star(c)
  break}
 case 'reveal':
 case 'skip':l.stage='answer';l.help=l.help||act==='skip';l.layer=dict.get(l.id).steps.length-1;render();focusStep();break
 case 'step':{
  l.layer=+v;const c=dict.get(l.id)
  $('steps').innerHTML=boardInfo(c,l)
  $('picture').innerHTML=figure(c,l.layer,true)
  $('steps').querySelector('.selected')?.focus({preventScroll:true});break}
 case 'practice':l.recalled=v==='yes';l.stage='task';l.layer=0;render();focusStep();break
 case 'choose':submit(v);break
 case 'unknown':submit(null);break
 case 'minus':{
  const n=$('number');n.value=n.value.startsWith('-')?n.value.slice(1):'-'+n.value;n.dispatchEvent(new Event('input',{bubbles:true}));n.focus();break}
 case 'nudge':{
  l.help=true
  const c=dict.get(l.id)
  const tip=l.repeat?.tip||(Array.isArray(c.hint)?c.hint[l.variant]:c.hint)
  popup('С чего начать',`<p class="muted">${esc((l.repeat?.task||c.tasks[l.variant])[0])}</p><p class="banner" id="nudge">${esc(tip)}</p><p class="muted">${l.retry.includes(l.id)?'Эта тема вернётся на повторение завтра.':'После подсказки ты получишь ещё одну задачу на эту тему.'}</p><div class="controls">${btn('close','Продолжить решение','prime')}${btn('hint','Открыть теорию','link')}</div>`)
  break}
 case 'hint':l.help=true;detail(l.id);break
 case 'next':advance();break
 case 'voice':voice();break
 case 'zoom':{
  const c=dict.get(l.id)
  if(l.stage==='task')l.help=true
  popup('Чертёж к теории',figure(c,l.stage==='task'?c.steps.length-1:l.layer)+'<p class="policy">Схема иллюстрирует теорию. У задачи свои данные.</p>','video');break}
 case 'detail':detail(v);break
 case 'video':playMovie(v);break
 case 'model':if(lesson?.id===v&&['prompt','task'].includes(lesson.stage))lesson.help=true;space.show(v);break
 case 'select3':space.choose(v);break
 case 'reset3':space.reset();break
 case 'cue':cue(+v);break
 case 'saveMovie':downloadUrl(videoSource(v),'MathExam-'+v+'.mp4');break
 case 'launch':launchTest();break
 case 'methods':methodMode=true;go('test');break
 case 'leaveMethods':methodMode=false;go('test');break
 case 'beginMethods':beginMethods(v);break
 case 'methodSelect':chooseMethod(+v);break
 case 'methodNext':methods.step++;go('test');break
 case 'endMethods':methods=null;go('test');break
 case 'newTest':test=null;go('test');break
 case 'cancelTest':
  popup('Прервать зачёт?',`<p>Ответы незаконченного зачёта не будут сохранены.</p><div class="controls">${btn('close','Продолжить зачёт','prime')+btn('quitTest','Выйти')}</div>`);break
 case 'quitTest':closeDialog();test=null;go('test');break
 case 'studyMistakes':{
  const ids=test.results.filter(x=>!x.ok).map(x=>x.id)
  lesson={track:'r',queue:ids,history:[],retry:[],total:ids.length}
  advance();break}
 case 'export':exportBackup();break
 case 'import':importBackup();break
 case 'confirmRestore':if(savedBackup){
  db=savedBackup;savedBackup=null;save();test=null;methods=null;methodMode=false;closeDialog();start();go('progress');notice('Прогресс загружен.')
 }break
 case 'download':downloadMenu();break
 case 'pack':pack(v==='clips');break
 }
}
document.addEventListener('click',ev=>{
 const b=ev.target.closest('button[data-do]')
 if(!b||b.disabled)return
 action(b.dataset.do,b.dataset.v,b)
})
$('dialog').addEventListener('close',()=>{
 if($('dialog').open)return
 activeClipId=null
 const movie=$('movie')
 if(movie){movie.pause();movie.removeAttribute('src');movie.load()}
 $('dialog').replaceChildren()
})
$('menu').innerHTML=icon('settings',22)
wireTask()
const entryScope=entry.get('track')
if(offline)document.querySelector('.logo').href='https://mathexam.space/'
if(validId(entry.get('topic')))start(dict.get(entry.get('topic')).subject,entry.get('topic'))
else if(groupOf(entry.get('group')))start(entry.get('group'))
else start(['p','s','r'].includes(entryScope)?entryScope:db.track)
if(entry.get('view')==='topics')setTopics(['p','s'].includes(entryScope)?entryScope:'all')
if(entry.get('view')==='test')go('test')


// Recognition practice deliberately gives feedback after a choice.
// A correct multiple-choice guess cannot promote a theory card.

function beginMethods(scope){
 const options=shuffle(moves.filter(x=>scope==='all'||dict.get(x.card).subject===scope))
 const chunk=options.sort((a,b)=>(db.moveHistory[a.id]||0)-(db.moveHistory[b.id]||0)).slice(0,5)
 methods={step:0,items:chunk.map(t=>({...t,order:shuffle([0,1,2]),choice:null}))}
 go('test')
}
function chooseMethod(index){
 const row=methods?.items[methods.step]
 if(!row||row.choice!=null||!row.order.includes(index))return
 row.choice=index;db.moveHistory[row.id]=today()
 const c=dict.get(row.card)
 if(row.answer!==index)assess(c,record(c)?.variant??1,false,true)
 save();render()
 const msg=$('whyMethod')
 if(msg){msg.focus({preventScroll:true});msg.scrollIntoView?.({block:'nearest'})}
}
function methodView(){
 const back=btn('leaveMethods','К обычному зачёту','link')
 if(!methods)return `<section class="box testBox"><h2>Выбери метод</h2><p>Прочитай условие и выбери обоснованный первый шаг. За ошибкой последует разбор, а тема попадёт в повторение.</p>
 <div class="controls">${btn('beginMethods','Стереометрия','prime','s')}${btn('beginMethods','Планиметрия','weak','p')}${btn('beginMethods','Всё вместе','','all')}</div><div class="line">${back}</div></section>`
 const n=methods.items.length,row=methods.items[methods.step]
 if(!row){
  const weak=methods.items.filter(t=>t.answer!==t.choice)
  return `<section class="box testBox"><span class="eyebrow">Выбор метода</span><h2>Верно ${n-weak.length} из ${n}</h2>
  ${weak.length?'<p>Ещё раз посмотри, когда можно применить эти факты.</p>'+weak.map(t=>btn('detail',esc(dict.get(t.card).title),'link full alignLeft',t.card)).join(''):'<p>Для каждой задачи ты выбрал подходящий ход.</p>'}
  <div class="controls">${btn('endMethods','Ещё пять ситуаций','prime')}${back}</div></section>`
 }
 const done=row.choice!==null,ok=row.choice===row.answer
 return `<div class="box testBox">${flow(methods.step+1,n,'Ситуация',back)}
 <h2>${esc(row.q)}</h2>
 <div class="methodsList">${row.order.map(i=>btn('methodSelect',esc(row.options[i])+(done&&i===row.answer?icon('check',22):''),'full alignLeft '+(done?(i===row.answer?'good':row.choice===i?'bad':''):''),i,done?'disabled':'')).join('')}</div>
 ${done?`<div id="whyMethod" tabindex="-1" class="banner ${ok?'good':'bad'}"><b>${ok?'Верно!':'Рассмотри другой ход.'}</b> ${esc(row.why)}</div>
 <div class="controls">${btn('methodNext',methods.step===n-1?'Посмотреть результат':'Следующая ситуация','prime')}${btn('detail','К теории','',row.card)}</div>`:''}</div>`
}
