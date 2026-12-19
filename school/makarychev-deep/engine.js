const key='MathExam_Mak_Advanced_2026_2',demo=window.top!==window.self,
 blank=name=>({name,work:{},last:{},resume:{},query:{},learn:{},scores:{}}),fresh=()=>({profiles:[blank('Ученик')],index:0});
let db=fresh(),snapshot=null,persistent=!demo,conflict=false;
if(!demo)try{snapshot=localStorage.getItem(key)??null;if(snapshot){let d=JSON.parse(snapshot);if(!d.profiles[d.index]?.work)throw Error();db=d}}catch{persistent=false}
let P=db.profiles[db.index],G=7,chap=1,T=null,quiz=null,task=null,toastID,view,stepNo=0,A=null;
function save(){
 if(demo||conflict||!persistent)return;
 try{
  if((localStorage.getItem(key)??null)!==snapshot){conflict=true;throw Error()}
  const next=JSON.stringify(db);if(next!==snapshot){localStorage.setItem(key,next);snapshot=next}
 }catch{persistent=false;warning()}
}
function warning(){
 $('#warn').innerHTML=persistent?'':'<div class="notice noprint">'+(demo?'Демонстрация. Личные результаты недоступны, работа не сохраняется.':conflict?'В другой вкладке есть изменения. Здесь запись остановлена. Сохрани свою копию и обнови страницу.':'Браузер не сохраняет изменения. Скачай копию до закрытия страницы.')+(demo?'':' '+act('backup()','Скачать копию','link'))+'</div>'
}
window.addEventListener('storage',e=>{if(!demo&&(e.key===key||e.key===null)&&e.newValue!==snapshot){conflict=true;persistent=false;warning()}});
const date=t=>new Date(t).toLocaleString('ru-RU',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}),
 day=86400000,levels=['Разминка','Тренировка','Диагностика','Со звёздочкой','Зачёт','Первый ход','Новая ситуация','Через 2–3 дня'],
 order=[5,0,1,3,6],id=(n,i)=>[G,n,i].join('.'),entry=(n,i)=>P.work[id(n,i)],lesson=n=>DATA[G][n-1],
 done=n=>order.filter(i=>entry(n,i)?.done).length,nextI=n=>order.find(i=>!entry(n,i)?.done)??6,
 labUrl=i=>'master/'+G+'/'+i,book=()=>PILOTS[G],inside=t=>t.n>=book().start&&t.n<=book().end,
 records=()=>Object.entries(P.work).filter(([k])=>k.startsWith(G+'.')),
 retry=()=>records().filter(([,r])=>r.review&&!r.done),
 gotoKey=k=>{let [g,n,i]=k.split('.');return n==='m'?'master/'+g+'/'+i:'practice/'+g+'/'+n+'/'+i},
 labelKey=k=>{let [g,n,i]=k.split('.');return n==='m'?'Мастерская · '+(+i%5+1)+' · вариант '+(Math.floor(+i/5)+1):'Пункт '+n+' · '+levels[i]},
 firstFree=(f,offset)=>[0,5,10,15].map(x=>x+offset+f).find(i=>!entry('m',i)),
 track=(f,offset)=>[0,5,10,15].map(x=>entry('m',x+offset+f)),
 anchor=n=>entry(n,6)?.when,
 pilotStart=f=>[...track(f,20),...track(f,60)].filter(r=>r?.done).map(r=>r.when).sort()[0],
 dueList=()=>[...course().flatMap(t=>anchor(t.n)&&!entry(t.n,7)?.done?[[id(t.n,7),anchor(t.n)]]:[]),...[0,1,2,3,4].flatMap(f=>{let b=pilotStart(f),i=firstFree(f,40),ongoing=track(f,40).findIndex(r=>r&&!r.done);return b&&!track(f,40).some(r=>r?.solo)&&(i!=null||ongoing>=0)?[[id('m',ongoing>=0?40+f+5*ongoing:i),b]]:[]})].sort((a,b)=>a[1]-b[1]);
function duePanel(){
 let list=dueList();if(!list.length)return '';
 let now=Date.now();return `<details class="base panel" ${now-list[0][1]>=day*2?'open':''}><summary><span>Повторение · ${list.length}</span><b>${now-list[0][1]>=day*2?'Пора проверить себя':'Ближайшая проверка · '+date(list[0][1]+2*day)}</b></summary><div class="stack tight">${list.map(([k,t])=>go(gotoKey(k),labelKey(k)+' · '+date(t+2*day)+' – '+date(t+3*day),'link')).join('')}</div></details>`
}
function rational(v){
 let a=String(v).trim().replace(/−/g,'-').replace(/,/g,'.');if(!a||a.length>80)return null;
 let parts=a.split('/').map(x=>x.trim());if(parts.length>2)return null;
 let p=1n,q=1n;for(let [i,x] of parts.entries()){
  if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(x))return null;
  let m=BigInt(x.replace('.','')),d=10n**BigInt((x.split('.')[1]||'').length);
  p*=i?d:m;q*=i?m:d
 }
 return q?[p,q]:null
}
function same(x,y){let a=rational(x),b=rational(y);return !!(a&&b&&a[0]*b[1]===b[0]*a[1])}
function evaluate(s,value){
 if(value==null||!String(value).trim())return null;
 if(Array.isArray(s.ans))return /^[012]$/.test(value)?{ok:String(value)==='0',val:s.ans[+value]}:null;
 if(!rational(value))return null;
 return {val:String(value).trim(),ok:[s.ans,...(s.alt||[])].some(a=>same(a,value))}
}
function numOrChoice(s,r,handler='writeField'){
 let b=s.ans;if(Array.isArray(b)){
 let ord=r.order||(r.order=shuffled([0,1,2]));
 return `<div class="stack tight" role="radiogroup" aria-label="Варианты ответа">${ord.map(j=>`<label class="pick"><input required type="radio" name="ans" value="${j}" ${String(r.draft)===String(j)?'checked':''} onchange="${handler}('draft',this.value)"><span>${math(b[j])}</span></label>`).join('')}</div>`
 }
 return `<label class="stack tight"><span class="sm">Введи число. Можно ввести десятичную дробь или запись вида a/b.</span><input type="text" name="ans" class="answer" placeholder="Твой ответ" autocomplete="off" maxlength="64" required value="${esc(r.draft||'')}" oninput="${handler}('draft',this.value)"></label>`
}
function notes(field,label,v,required=false){
 return `<label class="stack tight sm">${math(label)}<textarea placeholder="Напиши своими словами" rows="2" maxlength="600" oninput="writeField('${field}',this.value)" ${required?'required':''}>${esc(v||'')}</textarea></label>`
}
function writeField(k,v){let {r}=A;if(['draft','line','start'].includes(k))r.cells[r.at][k]=v;else r[k]=v;save()}
function freshRecord(){return {cells:[{}],at:0,opened:Date.now(),helps:0,errors:0,review:false}}
function assist(type){
 let {r}=A;if(r.done)return;
 r.helps++;r.review=true;r.used=r.used||[];if(!r.used.includes(type))r.used.push(type);save()
}
function routeName(i){return i<20?'По шагам':i<40?'Новая ситуация':i<60?'После перерыва':'Самостоятельная проба'}
function begin(pilot,n,i){
 let k=id(n,i),f=i%5,delay=pilot?i>=40&&i<60:i===7,origin=pilot?pilotStart(f):anchor(n);
 if(delay&&(!origin||Date.now()<origin+day*2)&&!entry(n,i)){
  render(`<div class="compact stack panel pad"><h2>Проверка через 2–3 дня</h2><p>${origin?'Новое условие появится '+date(origin+2*day)+'. До этого времени можно потренироваться.':'Сначала реши задачу в новой ситуации. После этого начнётся отсчёт.'}</p>${go(pilot?labUrl(firstFree(f,20)??20+f):linkTo(n,6),'К задаче')}</div>`,'Повторение');return
 }
 let r=P.work[k]??=freshRecord(),t=pilot?lesson(book().start):lesson(n),q=pilot?null:t.tasks[i];
 let d=pilot?book().make(i):{q:q[0],steps:[{ans:q[1],ask:'',hint:q[2],cue:t.trap,gap:t.rule,ok:q[3],wrong:{}}],why:i===6?t.why:'Почему выбранный ход допустим? Как можно проверить результат?'};
 if(!pilot&&G===8&&n===29&&i===4)Object.assign(d.steps[0],{cue:'Нужен больший корень. Запиши два числителя, оставив один и тот же положительный знаменатель.',gap:'Заполни пропуски в записи x = (7 ± √…)/(2 · …). Сравни полученные корни.'});
 A={k,pilot,n,i,r,f,d,t,delay,origin};P.last[G]=t.n;P.resume[G]=gotoKey(k);paint(true)
}
function level(r){
 if(r.legacy)return 'Из прежней версии · нужна новая проба';if(!r.done)return r.shown?'Открыт разбор':r.helps?'С помощью · в работе':r.errors?'Нужно исправить':'В работе';
 if(r.shown)return 'После разбора';
 if(r.helps)return r.errors?'Исправлено с помощью':'С помощью';
 if(r.errors)return 'После исправления';
 if(r.solo)return r.late?'Самостоятельно · позже срока':'Самостоятельно · первая попытка';
 return 'Тренировка'
}
function trace(r){return (r.errors?'Ошибок — '+r.errors+'. ':'')+(r.helps?'Поддержка — '+esc((r.used||[]).join(', '))+'. ':'')+(r.shown?'Решение открыто. ':'')}
function message(c,s){
 if(!c.errors&&!c.tier&&!c.revealed)return '';
 let times=c.errors||0,detail=c.note||'',tier=c.tier||0;
 return `<div class="stack tight notice" role="status">${times?'<b>Попробуй ещё раз</b><p>Твой ответ — '+math(c.last)+'.</p>':''}
 ${detail?'<p>'+math(detail)+'</p>':''}
 ${c.clarify?notes('line','Запиши последнюю строку перед ответом и выбери, что успел сделать.',c.line,true)+`<div class="row">${['Записал данные','Выбрал действие','Вычислил'].map((l,i)=>act('locate('+i+')',l,'btn secondary small')).join('')}</div>`:''}
 ${tier?'<p><b>Подсказка '+tier+' из 3</b> · '+math([s.hint,s.cue,s.gap][tier-1])+'</p>':''}
 ${c.revealed?'<p><b>Разбор шага</b> · '+math(s.ok)+'</p><p>Ответ — '+math(answer(s.ans))+'. Повтори шаг сам.</p>':''}</div>`
}
function locate(stage){
 let {r,d}=A,c=r.cells[r.at],s=d.steps[r.at];
 if(!c.line?.trim()){toast('Сначала запиши свою последнюю строку. Если не знаешь, что написать, укажи, что дано.');return}
 c.clarify=false;c.note=['Сверь условие и свою запись. Что именно нужно найти? '+s.hint,'Проверь переход в последней строке. '+s.cue,'Проверь отдельно подстановку и вычисление. '+s.gap][stage];if(G===8&&A.n===29&&A.i===4){
  const line=c.line.replace(/\s/g,'').replace(/−/g,'-');
  if(/7-5|7-√25/.test(line))c.note='Ты выбрал знак минус перед корнем. Какой из двух числителей больше при положительном знаменателе?';
  else if(/(D|Д)=.*25/i.test(line))c.note='Дискриминант найден верно. Какое число после извлечения квадратного корня пойдёт в числитель?';
  else if(/\/2$/.test(line))c.note='В знаменателе стоит 2a. Какое число здесь заменяет a?'
 }
 c.stage=stage;assist('уточнение шага');paint()
}
function clue(){
 let {r}=A,c=r.cells[r.at];if(c.tier===3)return;
 c.tier=(c.tier||0)+1;assist('подсказка '+c.tier);paint()
}
function showKey(full){
 let {r}=A;r.shown=true;r.cells[r.at].revealed=true;if(full)r.full=true;assist(full?'полный разбор':'разбор шага');paint()
}
function wrongResponse(s,result,c){
 let x=result.val,b=s.ans;
 let known=Object.entries(s.wrong||{}).find(([u])=>Array.isArray(b)?u===x:same(u,x));
 let note=known?.[1];
 if(!A.pilot&&G===8&&A.n===29&&A.i===4){
  if(same(x,'1/2'))note='Нашёл один корень. Запиши оба и сравни их. Какой из них спрашивают?';
  if(same(x,25))note='Это значение дискриминанта. Что подставишь под знак корня в формуле для x?';
  if(same(x,5))note='Такое число получается при извлечении корня из D. Как составить из него числитель для большего корня?'
 }
 c.clarify=!Array.isArray(b)&&!known;
 if(!note&&!Array.isArray(b)){
  let a=rational(x),z=rational(b);
  if(a&&z&&a[0]*z[1]===-z[0]*a[1])note='Модуль числа подходит. Проверь, на каком переходе появляется знак.';
  else if(a&&z&&a[0]*z[0]===a[1]*z[1])note='Проверь порядок деления. Какая величина должна стоять в знаменателе?';
  else if(A.r.cells.slice(0,A.r.at).some(u=>same(x,u.val)))note='Это число уже получилось на предыдущем шаге. Что требуется найти теперь?';
 }
 c.note=note||(Array.isArray(b)?s.hint:'По одному числу причину не определить. На каком шаге ты остановился?');
 if(c.errors>1)c.tier=Math.min(3,(c.tier||0)+1);
 if(c.tier===1&&c.note===s.hint)c.tier=2
}
function sendStep(){
 const {r,d,pilot,i}=A;if(r.done||r.at>=d.steps.length)return;
 let s=d.steps[r.at],c=r.cells[r.at],res=evaluate(s,c.draft);
 if(!res){$('#message').textContent=Array.isArray(s.ans)?'Выбери вариант.':'Введи число, например −2, 0,5 или 1/2. Делить на ноль нельзя.';return}
 if((pilot&&r.at===0||!pilot&&[5,6,7].includes(i))&&!c.start?.trim()){toast('Объясни свой первый ход.');return}
 if(c.clarify){toast('Укажи последнюю строку и выбери один из трёх шагов над полем ответа.');return}
 if(c.first==null){c.first=res.val;c.firstStart=c.start||''}
 if(!res.ok){
  r.errors++;r.review=true;c.errors=(c.errors||0)+1;c.last=res.val;c.draft='';wrongResponse(s,res,c);
  if(!c.clarify||c.tier||c.note!=='По одному числу причину не определить. На каком шаге ты остановился?')assist('вопрос после ошибки');
  paint();return
 }
 c.val=res.val;c.ok=true;r.at++;r.cells.push({});
 if(r.at===d.steps.length&&!(pilot||i===6||i===7)){finish();return}
 paint()
}
function finish(){
 let {r,d,pilot,delay,origin,i}=A;if(r.done||r.at!==d.steps.length)return;
 if((pilot||[6,7].includes(i))&&!r.why?.trim()){toast('Запиши объяснение для учителя.');return}
 r.done=true;r.review=false;r.when=Date.now();r.solo=!r.errors&&!r.shown&&!r.helps&&!r.legacy&&!r.preview;
 r.late=!!(delay&&origin&&r.when>origin+day*3);r.delayed=!!(delay&&origin&&r.solo&&r.opened>=origin+day*2&&r.when<=origin+day*3);
 r.transfer=!!(r.solo&&(pilot?i>=20&&i<40||i>=60:i===6));
 paint()
}
function showPilotList(){
 let rows=records().filter(([k,r])=>k.includes('.m.')&&r.done);
 return rows.length?'<details class="base panel"><summary>Завершённые варианты · '+rows.length+'</summary><div class="stack tight">'+rows.map(([k,r])=>go(gotoKey(k),labelKey(k)+' · '+level(r),'link')).join('')+'</div></details>':''
}
function openPlan(help){
 let {r}=A;if(!help&&!r.plan?.trim()){toast('Сохрани первое действие и полное решение.');return}
 if(help)assist('переход к шагам');
 r.started=true;paint()
}
function tryNext(){
 let {pilot,n,i,f,r,t}=A;
 if(!pilot){
  let j=nextI(n);
  return `<div class="row">${!entry(n,6)&&j!==6?go(linkTo(n,6),'Проверить себя на новой задаче','btn pale small'):''}${done(n)<5?go(linkTo(n,j),levels[j]+icon('arrow')):n<size[G]?go(read(n+1),'Следующий пункт'+icon('arrow')):go(report(),'Итоги')}</div>${entry(n,6)?.done?go(linkTo(n,7),'Повторение · '+date(anchor(n)+day*2),'link'):''}${inside(t)?go(labUrl(0),'Мастерская по шагам','link'):''}`
 }
 let near=firstFree(f,0),far=firstFree(f,20)??firstFree(f,60),b=pilotStart(f);
 return `<div class="row">${far!=null?go(labUrl(far),'Решить новую задачу'+icon('arrow')):''}${near!=null&&(!r.solo||i<20)?go(labUrl(near),'Ещё раз по шагам','btn secondary'):''}${f<4?go(labUrl(f+1),'Следующий тип','link'):go(report(),'Итоги','link')}</div><p class="sm">${b?track(f,40).some(r=>r?.solo)?'Повторение выполнено. Покажи объяснение учителю.':Date.now()>=b+day*2?'Проверка уже доступна в итогах.':'Новая проверка откроется '+date(b+day*2)+'. Найдёшь её в итогах.':'После задачи в новой ситуации откроется план повторения через 2–3 дня.'}</p>`
}
function model(){
 let {r,d}=A,m=d.model;
 return `<section class="panel lab stack" id="experiment"><div class="row spread"><span class="eyebrow">Проверь догадку</span>${icon('activity')}</div>${!r.experiment?`<p class="sm">Измени одно условие и проследи за результатом. Открытый до конца решения опыт учитывается как помощь.</p>${act('experiment()','Открыть опыт','btn pale')}`:`<p class="prose">${math(m.predict)}</p>${!r.locked?notes('prediction','Что получится и почему?',r.prediction)+act('freeze()','Проверить на модели'):`<p class="sm">Мой прогноз · ${esc(r.prediction)}</p><div id="canvas" class="labpic"></div><label class="stack tight"><b>${math(m.label)} · <output id="current"></output></b><input type="range" min="${m.min}" max="${m.max}" value="${r.value??m.initial}" step="${m.step}" oninput="slide(+this.value)" aria-label="${esc(m.label)}"></label><div id="compare"></div>`}`}</section>`
}
function experiment(){A.r.experiment=true;assist('опыт');paint();$('#experiment').scrollIntoView({block:'nearest'})}
function freeze(){if(!A.r.prediction?.trim()){toast('Сначала сделай прогноз.');return}A.r.locked=true;paint()}
function slide(v){
 let {r,d}=A,m=d.model;let out=book().draw(m,v);
 r.value=v;if(v!==m.initial)r.moved=true;
 $('#current').textContent=num(v);
 $('#canvas').innerHTML=out.svg+'<p class="sm" aria-live="polite">'+math(out.caption)+'</p>';
 $('#compare').innerHTML=r.moved?`<div class="stack tight">${notes('compare','Что совпало с твоей догадкой? Объясни изменение.',r.compare)}${r.concluded?'<p class="challenge">'+math(m.conclusion)+'</p>':act('conclude()','Сравнить выводы','btn small')}</div>`:'<p class="sm">Передвинь ползунок. Сравни минимум два случая.</p>';save()
}
function conclude(){if(!A.r.compare?.trim()){toast('Объясни, что изменилось.');return}A.r.concluded=true;slide(A.r.value)}
function speak(){
 if(!window.speechSynthesis){toast('В браузере нет озвучивания.');return}
 let speech=window.speechSynthesis;if(speech.speaking){if(speech.paused)speech.resume();else speech.pause();return}
 let u=new SpeechSynthesisUtterance($('#voice').innerText.replace(/²/g,' в квадрате ').replace(/³/g,' в кубе ').replace(/−/g,' минус ').replace(/·/g,' умножить на ').replace(/√/g,' квадратный корень из '));
 u.lang='ru-RU';u.rate=.88;speech.speak(u)
}
function teacher(){
 let url=location.protocol==='file:'?location.hash:location.origin+location.pathname+location.hash;
 modal('Для занятия',`<label class="stack tight sm">${location.protocol==='file:'?'Передай ученику файл курса. В конце адреса файла добавь эту часть.':'Ссылка на это задание или урок'}<input readonly value="${esc(url)}" onclick="this.select()"></label><p class="sm">Ссылка не содержит ни ответов, ни имени. В общем окне открой условие, в своём профиле ученик продолжит работу. Результаты можно распечатать.</p><div class="row">${act('window.print()','Печать','btn secondary small')}<a class="link" href="https://mathexam.space/trainers/trainer-board.html" rel="noopener noreferrer" target="_blank">Отдельная доска ↗</a></div><p class="sm">Синхронизации с доской нет. Перенеси на неё только условие задачи.</p>`)
}
function fullSolution(d,upto){
 return d.steps.slice(0,upto).map((s,i)=>`<div class="step"><span class="badge">${i+1}</span><p>${math(s.ok)}</p></div>`).join('')
}
function showTask(){
 let {r,pilot,d,i}=A,s=d.steps[r.at],c=r.cells[r.at];
 if(r.done)return `<div class="stack notice correct"><h2>${level(r)}</h2><p>${math(d.method||'Ответ проверен.')}</p>${r.transfer?'<b>Новая ситуация · ответы верны с первого раза</b>':''}${r.delayed?'<b>Новая задача через 2–3 дня · ответы верны с первого раза</b>':''}<p>${trace(r)}${r.why||r.cells[0].start?'Объяснение должен проверить преподаватель.':''}</p></div>${tryNext()}`;
 if(!s)return `<div class="stack tight"><h2>Поясни решение</h2>${notes('why',d.why,r.why)}<p class="sm">Учитель проверит рассуждение. Автоматически проверяются только ответы на шагах.</p>${act('finish()','Сохранить объяснение')}</div>`;
 if(pilot&&i>=20&&!r.started)return `<div class="stack tight">${notes('plan','Реши без подсказок. Запиши первый ход, его обоснование, решение и ответ.',r.plan)}<p class="sm">После сохранения сможешь сверить шаги. Исходная запись останется для учителя.</p><div class="row">${act('openPlan(false)','Сохранить и сверить')}${act('openPlan(true)','Нужна помощь по шагам','link')}</div></div>`;
 return `<form id="answerForm" class="stack" onsubmit="event.preventDefault();sendStep()">
 ${s.ask?'<p class="bold prose">'+math(s.ask)+'</p>':''}
 ${message(c,s)}
 ${(pilot&&r.at===0||!pilot&&[5,6,7].includes(i))?notes('start',r.plan?'Какой переход ты проверяешь и почему он верен?':'Что сделаешь сначала и почему?',c.start,true):''}
 ${numOrChoice(s,c)}<div id="message" role="status" class="warm"></div>
 <div class="row"><button class="btn" type="submit">${c.errors?'Исправить':'Проверить'}${icon('arrow')}</button>${!c.tier||c.tier<3?act('clue()',c.tier?'Ещё подсказка':'Подсказка','btn pale'):''}${!c.revealed?act('showKey(false)','Разобрать шаг','link'):''}</div></form>
 ${pilot&&!r.full?act('showKey(true)','Показать всё решение с отметкой о помощи','link sm'):''}
 ${(c.errors||r.helps)&&pilot&&firstFree(A.f,20)!=null?go(labUrl(firstFree(A.f,20)),'Другая задача без подсказок','link'):''}`
}
function paint(initial=false){
 let {pilot,t,d,i,r,n,f}=A;
 let trackbar=pilot?`<div class="row spread"><span class="eyebrow">${G} класс · ${routeName(i)} · тип ${f+1}</span><span class="tag">Шаг ${Math.min(r.at+1,d.steps.length)} из ${d.steps.length}</span></div>${meter(r.at,d.steps.length)}`:`<div class="eyebrow">${G} класс · п. ${n} · ${levels[i]}</div>`;
 let prior=!pilot&&!r.done?'':d.steps.slice(0,r.at).map((s,j)=>`<div class="step"><span class="badge ok">${icon('check')}</span><div><b>${math(r.cells[j].val)}</b><p>${math(s.ok)}</p></div></div>`).join('');
 render(`<div class="arena"><section class="stack"><div class="panel pad stack">
 ${trackbar}<div id="voice" class="stack tight"><h1 class="q">${math(d.q)}</h1>${prior&&r.at>1&&!r.done?'<details><summary>Предыдущие шаги · '+(r.at-1)+'</summary>'+fullSolution(d,r.at-1)+'</details><p class="good">'+math(d.steps[r.at-1].ok)+'</p>':prior}</div>
 ${showTask()}${r.full&&!r.done?'<div class="stack tight border"><h3>Всё решение</h3>'+fullSolution(d,d.steps.length)+'</div>':''}
 </div><div class="row spread noprint">${go(pilot?'studio/'+G:read(n),icon('back')+(pilot?'К мастерской':'К уроку'),'link')}${act('teacher()','Учителю · ссылка','link')}${window.speechSynthesis?act('speak()','Читать / пауза','link'):''}</div></section>
 <aside class="stack noprint">${pilot?model():''}${r.done&&(pilot||inside(t))?nextSchool():''}
 ${pilot?studioMenu(f):lessonMenu(t,i)}
 ${!pilot?foundation(t,true):''}
 </aside></div>`,pilot?'Мастерская · тип '+(f+1):levels[i],false);
 if(r.locked&&pilot)slide(r.value??d.model.initial);
 save();if(initial){window.scrollTo(0,0);$('#main').focus({preventScroll:true});return}let form=$('#answerForm')||$('#voice');if(form.getBoundingClientRect().top<0||form.getBoundingClientRect().top>innerHeight*.65)form.scrollIntoView({block:'start'})
}
function markHelp(el){if(!el.parentElement.open)assist('основа')}
const bridges={
 7:['Разложение на множители помогает сохранить все корни. В новом уравнении проверь, на какое выражение опасно делить.','ОГЭ · уравнения с развёрнутым решением','/trainers/oge-task20-equations.html'],
 8:['Определи вид уравнения. Как удостовериться, что ни один корень не потерян?','ОГЭ · уравнения по шагам','/trainers/oge-task9-equations.html'],
 9:['Сначала найди значения параметра, при которых число решений может измениться. Обоснуй каждый отдельный случай.','ЕГЭ · курс по параметрам','/ege-profil/trainers/parameters-18/index.html']
};
function nextSchool(){
 let [goal,name,path]=bridges[G];return `<section class="panel pad stack tight"><span class="eyebrow">Дальше · экзаменационная практика</span><p>${goal}</p><a class="link" href="https://mathexam.space${path}" target="_blank" rel="noopener noreferrer">${name} ↗</a><p class="sm">Откроется в другой вкладке. Здесь сохранится твой шаг.</p></section>`
}
function studioMenu(f){
 return `<div class="panel pad stack tight"><h3>Пять типов задач</h3>${[0,1,2,3,4].map(j=>go(labUrl(j),'Тип '+(j+1)+(entry('m',j)?.done?' · пройден':''),j===f?'btn pale small':'link')).join('')}${go(read(book().start),'К учебнику · п. '+book().start+'–'+book().end,'link')}${go('paper/'+G,'Пять новых задач на бумаге','link')}${go(report(),'Мои результаты','link')}</div>`
}
function lessonMenu(t,i){
 return `<div class="panel pad stack tight"><h3>Практика</h3>${[...order,7].map(j=>go(linkTo(t.n,j),levels[j]+(entry(t.n,j)?.done?' ✓':''),i===j?'btn pale small':'link')).join('')}${inside(t)?go('studio/'+G,'К мастерской','link'):''}</div>`
}
function studio(){
 let b=book(),open=records().filter(([k,r])=>k.includes('.m.')&&!r.done);
 render(`<div class="compact stack"><div class="eyebrow">Мастерская · ${G} класс · п. ${b.start}–${b.end}</div><h1>${math(b.title)}</h1><p>Выбери задачу. Если уже уверен, начни с правой кнопки. Объясни решение и через два дня проверь себя на незнакомом примере.</p>${go('paper/'+G,icon('print')+'Пять новых задач и ключ','link')}${open.length?'<div class="stack tight panel pad"><h3>Продолжить</h3>'+open.map(([k,r])=>go(gotoKey(k),labelKey(k)+' · верных шагов '+r.at,'link')).join('')+'</div>':''}${[0,1,2,3,4].map(f=>{
 let j=firstFree(f,20)??firstFree(f,60),n=track(f,0).findIndex(r=>r&&!r.done);
 return `<section class="panel pad stack tight"><div class="eyebrow">Тип ${f+1} · ${['Начало','Связи','Особый случай','Применение','Вызов'][f]}</div><h3>${math(b.make(f).q)}</h3><div class="row">${go(labUrl(n>=0?f+n*5:f),n>=0?'Продолжить':'По шагам','btn small')}${j!=null?go(labUrl(j),'Новая задача без подсказок','btn secondary small'):''}</div></section>`}).join('')}${showPilotList()}${duePanel()}${nextSchool()}${go(read(b.start),'К учебнику','link')}</div>`,b.title)
}
