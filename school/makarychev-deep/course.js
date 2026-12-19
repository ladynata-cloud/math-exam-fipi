function quizStart(type,c){
 const key=type==='test'?'test/'+G+'/'+c:'diagnostic/'+G,exam=type==='test';
 const plan=exam?group(c).map(t=>[t.n,4]):CH[G].map((_,j)=>[group(j+1)[0].n,2]);
 let z=P.scores[key]??={answers:[],item:{},stamp:Date.now()};
 quiz={key,z,plan,title:exam?'Зачёт · глава '+c:'Входная диагностика'};
 P.resume[G]=key;quizScreen()
}
function quizWrite(_,v){quiz.z.item.draft=v;save()}
function quizScreen(){
 let {z,title,plan}=quiz,h=z.answers.length;
 if(h===plan.length){
  let count=z.answers.filter(a=>a.ok).length,idx=z.answers.findIndex(a=>!a.ok);
  render(`<div class="compact stack"><div class="eyebrow">${title}</div><h1>Верно ${count} из ${h}</h1>
   <p>Первые ответы сохранены. Разбор не меняет этот результат. Новая самостоятельная проверка — в каждом пункте.</p>
   <div class="row">${idx>=0?go(linkTo(...plan[idx]),'Исправить первую ошибку'):go(linkTo(plan[0][0],6),'В новую ситуацию')}${go(report(),'Итоги','link')}</div>
   ${plan.map(([n,i],j)=>{let a=z.answers[j],q=lesson(n).tasks[i];return `<div class="panel pad stack tight"><b class="${a.ok?'good':'warm'}">${j+1}. ${a.ok?'Верно':a.skip?'Пропущено':'Нужно проверить'}${a.seen?' · уже встречалось':''}</b><p>${math(q[0])}</p><p class="sm">Твой ответ · ${math(a.val)}</p>${go(unitUrl(n),'Открыть модуль','btn pale small')} ${go(linkTo(n,i),a.ok?'Сверить решение':'Разобрать по шагам','link')}</div>`}).join('')}</div>`,title);
 }else{
  let [n,i]=plan[h],q=lesson(n).tasks[i];
  render(`<div class="compact stack"><div class="row spread"><h2>${title}</h2><span class="tag">${h+1} из ${plan.length}</span></div>${meter(h,plan.length)}<div class="panel pad stack"><h1 class="q">${math(q[0])}</h1>
  <form class="stack" onsubmit="event.preventDefault();quizNext(false)">${numOrChoice({ans:q[1]},z.item,'quizWrite')}<div id="message" role="status" class="warm"></div><div class="row spread"><button class="btn">Принять ответ</button>${act('quizNext(true)','Пропустить','link')}</div></form></div><p class="sm">Без подсказок. Разбор будет после всей работы. Ответы сохраняются по мере выполнения.</p></div>`,title)
 }save()
}
function quizNext(skip){
 let {z,plan}=quiz,h=z.answers.length;if(h===plan.length)return;
 let [n,i]=plan[h],q=lesson(n).tasks[i],a=skip?{val:'Пропуск',skip:true,ok:false}:evaluate({ans:q[1]},z.item.draft);
 if(!a){$('#message').textContent='Проверь запись ответа.';return}
 let k=id(n,i);a.seen=!!P.work[k];
 if(!a.seen){
  let r=P.work[k]=freshRecord(),c=r.cells[0];c.first=a.val;r.preview=skip;r.quiz=true;
  if(a.ok){r.at=1;r.cells.push({});c.ok=true;c.val=a.val;r.solo=r.done=true;r.when=Date.now()}
  else {r.review=true;if(!skip){c.errors=r.errors=1;c.last=a.val;c.clarify=!Array.isArray(q[1]);c.note='Проверь, что именно требовалось найти.'}}
 }
 z.answers.push(a);z.item={};quizScreen()
}
function progress(){
 let a=records().filter(([,r])=>r.done||r.helps||r.errors||r.review||r.plan||r.cells[0].draft!=null||r.why||r.prediction||r.cells[0].start).sort((a,b)=>b[1].opened-a[1].opened),summary=a.map(([,r])=>r),scores=Object.entries(P.scores).filter(([k])=>+k.split('/')[1]===G);
 const count=fn=>summary.filter(fn).length;
 render(`<div class="compact stack"><div class="row spread"><h1>Итоги · ${G} класс</h1>${act('window.print()',icon('print')+'Печать','btn secondary small')}</div><p>${esc(P.name)} · ${countDone(course())} из ${size[G]} пунктов пройдено. В каждом пять основных заданий.</p>
 <div class="rule stack tight noprint"><h3>Результаты по темам</h3><div class="row">${go(journalUrl(),'Отчёт по всем темам','btn small')}${go('map/'+G,'Карта класса','link')}</div></div>${unitDuePanel()}<h2>Дополнительная практика</h2><div class="report">${[['С помощью',r=>r.helps||r.shown],['Самостоятельно',r=>r.solo],['Новая ситуация',r=>r.transfer],['Через 2–3 дня',r=>r.delayed]].map(([l,fn])=>'<div><b>'+count(fn)+'</b><p>'+l+'</p></div>').join('')}</div>
 <p class="sm">Считаем первые верные ответы на всех шагах без раскрытия решения, подсказок и исправлений. Новая ситуация и проверка через 48–72 часа входят в число самостоятельных. Обоснование обсуждается устно. Эти числа не подтверждают доказательство.</p>
 <div class="feature noprint"><div><div class="eyebrow">Модуль · 5 навыков</div><h2>${math(book().title)}</h2></div>${go('evidence/'+G,'Отчёт по модулю','btn small')}</div>
 ${duePanel()}<div class="row noprint">${retry().length?go(gotoKey(retry()[0][0]),'Исправить · '+retry().length):''}${go('diagnostic/'+G,'Диагностика','btn secondary small')}${go(home(chap),'Программа','link')}${act('backup()','Скачать профиль','link')}</div>
 ${scores.map(([k,z])=>go(k,(k.startsWith('test')?'Глава '+k.split('/')[2]:'Диагностика')+' · верно '+z.answers.filter(a=>a.ok).length+' из '+z.answers.length+' данных ответов','link')).join('')}
 <h2>Что проверить на занятии</h2>${!a.length?'<p>Пока нет попыток. Начни с диагностики или любой темы.</p>':''}
 ${a.map(([k,r])=>{
 let [,n,s]=k.split('.'),q=n==='m'?book().make(+s).q:lesson(+n).tasks[s][0];
 return `<article class="panel pad stack tight reviewitem"><div class="row spread">${go(gotoKey(k),labelKey(k),'link')}<b class="${r.solo?'good':'warm'}">${level(r)}</b></div><p>${math(q)}</p>
 <p class="sm">${date(r.opened)}${r.when?' → '+date(r.when):''} · ${r.at} верных шагов. ${trace(r)}${r.transfer?'Перенос · ответы с первого раза. ':''}${r.delayed?'Повторение в срок · ответы с первого раза. ':''}</p>
 ${r.plan?'<p><b>До разбора</b> · '+esc(r.plan)+'</p>':''}
 ${r.cells.map((c,j)=>c.first==null?'':`<p class="sm">${j+1}. ${math(c.first)}${c.errors?' · ошибок '+c.errors+(c.ok?' → '+math(c.val):''):''}${c.tier?' · подсказка '+c.tier:''}${c.line?' · этап «'+esc(c.line)+'»':''}${c.firstStart?' · '+esc(c.firstStart):''}</p>`).join('')}
 ${r.prediction?'<p>Прогноз · '+esc(r.prediction)+'<br>Наблюдение · '+esc(r.compare||'пока нет')+'</p>':''}${r.why?'<p>Объяснение · '+esc(r.why)+'</p>':''}
 <p class="good">${!r.done?'Продолжить с шага '+Math.min(r.at+1,n==='m'?book().make(+s).steps.length:1)+'.':r.delayed?'Попросите объяснить выбор действия и назвать контрпример.':r.transfer?'Попросите объяснить выбор способа. Затем дайте задачу через 2–3 дня.':r.solo?'Измените одно условие и спросите, сохранится ли способ.':'Предложите другое условие без опор. Вернитесь к первому затруднению.'}</p></article>`}).join('')}</div>`,'Итоги')
}
function sheet(n,kind,keys=false){
 let single=kind==='lesson',t=single?lesson(n):group(n)[0],c=t.ch,qs=single?[5,0,1,3].map(i=>t.tasks[i]):PAPERS[G][c].map(([p,q,s])=>[q,null,'',s]);
 if(keys&&single)for(let i of [5,0,1,3]){let r=P.work[id(n,i)]??=freshRecord();if(!r.done){r.shown=r.review=true;r.helps++;r.used=[...new Set([...(r.used||[]),'ключ'])]}}
 save();
 render(`<div class="compact row spread noprint">${go(single?read(n):home(c),icon('back')+'Назад','link')}<div class="row">${act("sheet("+n+",'"+kind+"',"+!keys+")",keys?'Лист ученика':single?'Решения · учесть просмотр':'Ключ учителю','link')}${act('window.print()',icon('print')+'Печать','btn small')}</div></div>
 <div class="panel sheet pad"><div class="eyebrow">MathExam · ${G} класс · ${keys?'Решения':single?'Домашняя работа':'Письменная работа · глава '+c}</div><h1>${single?math(t.title):'Вариант '+c}</h1>${keys?'':'<p class="push">Имя _______________________ &nbsp; Дата __________</p><p class="sm push">Укажи первый ход. Обоснуй переходы и проверь ответ.</p>'}
 <ol>${qs.map((q,h)=>`<li><p>${math(q[0])}</p>${Array.isArray(q[1])?'<p>'+[0,1,2].map(j=>(n+h+j)%3).map((v,j)=>'АБВ'[j]+') '+math(q[1][v])).join(' · ')+'</p>':''}${keys?'<p class="good">'+math(q[3])+'</p>':'<div class="lines"></div>'}</li>`).join('')}</ol></div>`,'Печать')
}
function rememberStep(k){P.learn[G+'.'+T.n]=k;save()}
function backToBasics(t){
 let z=before[G][t.n-1];if(!z)return '';
 let g=z<100?G:Math.floor(z/100),u=DATA[g][z%100-1],q=u.tasks[0];
 return `<details class="base panel"><summary><span>Проверить основу</span><b>${math(u.title)}</b></summary><div class="stack tight"><p>${math(q[0])}</p>${Array.isArray(q[1])?'<p>'+math([0,1,2].map(j=>q[1][(u.n+j)%3]).join(' · '))+'</p>':''}<p class="sm">Реши в тетради. Затем сравни ответ и вернись к этому пункту.</p>${act('foundationKey('+g+','+u.n+')','Сверить и вернуться','link')}</div></details>`
}
function foundationKey(g,n){
 let r=P.work[g+'.'+n+'.0']??=freshRecord();if(!r.done){r.shown=true;r.review=true;r.helps++;r.used=[...new Set([...(r.used||[]),'разбор основы'])];save()}
 let q=DATA[g][n-1].tasks[0];modal('Проверка основы',`<p>${math(q[3])}</p>${act("document.querySelector('dialog').close()",'Вернуться к уроку')}`)
}
function route(){
 if($('#modal').open)$('#modal').close();
 window.speechSynthesis?.cancel();A=null;quiz=null;pathView=null;U=null;
 const [v,g,numstr,sub]=location.hash.slice(1).split('/'),n=+numstr||1;
 G=[7,8,9].includes(+g)?+g:7;view=v||'course';
 chap=(['lesson','practice'].includes(view)||view==='sheet'&&sub==='lesson')?lesson(n)?.ch||1:CH[G][n-1]?n:1;
 if(['progress','diagnostic','review'].includes(v))chap=lesson(P.last[G])?.ch||1;
 if(['master','studio','skill','check','evidence','paper'].includes(v))chap=lesson(book().start).ch;
 if(v==='chapter')P.query[G]='';
 if(['unit','work','cards','journal'].includes(v)&&numstr)chap=lesson(n)?.ch||1;
 shell();warning();T=lesson(n);
 if(v==='map'){unitMap();return}
 if(v==='journal'){if(numstr&&T)unitReport(T);else unitJournal();return}
 if(T&&v==='cards'){unitPaper(T);return}
 if(T&&v==='unit'){unitHome(T);return}
 if(T&&v==='work'&&Object.hasOwn(unitSteps,sub)){visitWork(T,sub);return}
 if(v==='master'&&Number.isInteger(+numstr)&&+numstr>=0&&+numstr<80){begin(true,'m',+numstr);return}
 if(v==='paper'){paperCheck(false);return}
 if(v==='studio'){moduleHome();return}
 if(v==='check'){runProbe();return}
 if(v==='skill'&&/^[0-4]$/.test(numstr)&&/^[1-4]$/.test(sub)){showStage(+numstr,+sub);return}
 if(v==='evidence'){evidence();return}
 if(T&&v==='lesson'){P.last[G]=n;P.resume[G]=read(n);save();learn(T);return}
 if(T&&v==='practice'){let j=+sub;begin(false,n,T.tasks[j]?j:nextI(n));return}
 if(['progress','review'].includes(v)){progress();return}
 if(['diagnostic','test'].includes(v)){quizStart(v,chap);return}
 if(v==='sheet'&&(sub==='lesson'&&T||sub==='chapter'&&CH[G][n-1])){sheet(n,sub);return}
 if(v==='lab'){render(`<div class="stack labfull">${go(home(chap),icon('back')+'Глава '+chap,'link')}${laboratory(G*10+chap)}</div>`,'Опыт');return}
 courseHome()
}
function profileCopy(obj){
 let p=obj.profile;
 const check=x=>{if(!x)throw Error('profile')},num=x=>Number.isSafeInteger(x)&&x>=0,str=x=>typeof x==='string'&&x.length<1800;
 check([1,2].includes(obj.version)&&p&&str(p.name)&&p.name.length<=40);
 let u=blank(p.name.slice(0,29)+' · копия');
 for(let g of [7,8,9]){
  let n=p.last?.[g],s=p.resume?.[g];
  if(num(n)&&DATA[g][n-1])u.last[g]=n;
  if(str(s)&&/^(master|practice|lesson|test|diagnostic|check|skill)\/[789](\/\d{1,2}){0,2}$/.test(s)&&+s.split('/')[1]===g)u.resume[g]=s;
  if(str(p.query?.[g]))u.query[g]=p.query[g]
 }
 for(let [k,v] of Object.entries(p.learn||{}))if(/^[789]\.\d{1,2}$/.test(k)&&num(v)&&v<20)u.learn[k]=v;
 function validateCell(c){
  check(c&&typeof c==='object'&&!Array.isArray(c));
  for(let key of ['errors','tier','stage'])if(c[key]!=null)check(num(c[key]));
  for(let key of ['draft','first','firstStart','val','line','note','start','last'])if(c[key]!=null)check(str(c[key])||Number.isFinite(c[key]));
  if(c.order!=null)check(Array.isArray(c.order)&&c.order.slice().sort().join(',')==='0,1,2'&&c.order.every(num));
  if(c.tier)check(c.tier<=3)
 }
 for(let [k,r] of Object.entries(p.work)){
  let [g,n,i]=k.split('.');check(/^[789]\.(?:m|\d{1,2})\.\d{1,2}$/.test(k)&&(n==='m'?+i<80:DATA[g][n-1]?.tasks[i]));
  if(obj.version===1){u.work[k]={...freshRecord(),legacy:true,preview:true,review:true,helps:1,used:['прежняя версия · самостоятельность не подтверждена']};continue}
  let steps=n==='m'?PILOTS[g].make(+i).steps:[{ans:DATA[g][n-1].tasks[i][1]}];
  check(num(r.at)&&r.at<=steps.length&&Array.isArray(r.cells)&&r.cells.length===r.at+1&&num(r.opened)&&num(r.errors)&&num(r.helps)&&(!r.done||r.at===steps.length&&num(r.when)));
  if(r.value!=null)check(Number.isFinite(r.value));
  if(r.predOrder)check(Array.isArray(r.predOrder)&&r.predOrder.length===3&&[0,1,2].every(j=>r.predOrder.includes(j)));
  if(r.used)check(Array.isArray(r.used)&&r.used.every(str));
  for(let f of ['plan','why','prediction','compare'])if(r[f]!=null)check(str(r[f]));
  r.cells.forEach(validateCell);
  for(let j=0;j<r.at;j++){
   let c=r.cells[j],s=steps[j];check(c.ok&&(Array.isArray(s.ans)?s.ans[0]===c.val:evaluate(s,c.val)?.ok))
  }
  if(r.solo)check(r.done&&!r.errors&&!r.shown&&!r.helps&&!r.preview&&!r.legacy&&r.cells.slice(0,r.at).every(c=>c.first===c.val));
  r.transfer=!!(r.solo&&(n==='m'?+i>=20&&+i<40||+i>=60:+i===6));
  u.work[k]=r
 }
 for(let [k,r] of Object.entries(u.work)){
  let [g,n,i]=k.split('.'),t=n==='m'?[20,25,30,35,60,65,70,75].map(x=>u.work[g+'.m.'+(x+(+i%5))]).filter(v=>v?.transfer).map(v=>v.when).sort((a,b)=>a-b)[0]:u.work[g+'.'+n+'.6']?.when;
  r.delayed=!!(r.solo&&(n==='m'?+i>=40&&+i<60:+i===7)&&t&&r.opened>=t+day*2&&r.when<=t+day*3);
 }
 if(obj.version===2)for(let [k,z] of Object.entries(p.scores)){
  check(/^(?:test\/[789]\/[1-8]|diagnostic\/[789])$/.test(k)&&Array.isArray(z.answers));let [v,g,c]=k.split('/');
  check(v==='test'?CH[g][c-1]&&z.answers.length<=DATA[g].filter(t=>t.ch===+c).length:z.answers.length<=CH[g].length);
  check(z.answers.every(a=>a&&str(a.val)));validateCell(z.item);
  z.answers.forEach((a,j)=>{let b=(v==='test'?DATA[g].filter(t=>t.ch===+c)[j]:DATA[g].find(t=>t.ch===j+1)).tasks[v==='test'?4:2][1];a.ok=!a.skip&&(Array.isArray(b)?b[0]===a.val:same(b,a.val))});
  u.scores[k]=z
 }
 if(obj.version===2){importTrail(p,u,check);importUnits(p,u,check)}
 for(let g of [7,8,9]){
  let s=p.resume?.[g];if(typeof s==='string'&&s.startsWith('unit/'+g+'/')&&/^unit\/[789]\/\d{1,2}$/.test(s)&&DATA[g][s.split('/')[2]-1])u.resume[g]=s
 }
 return u
}
async function restore(el){
 try{let f=el.files[0];if(!f)return;if(f.size>8000000)throw Error();let u=profileCopy(JSON.parse(await f.text()));
 db.profiles.push(u);switchProfile(db.profiles.length-1);toast('Результаты загружены в новый профиль.')
 }catch{$('#profileMsg').textContent='Копия не подошла. Проверь файл и версию курса.'}
}
