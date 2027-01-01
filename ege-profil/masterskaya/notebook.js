import {renderEvidence} from './evidence.js';
import {mountSketch} from './sketch.js';
import {icon} from './icons.js';
import {nums} from './home.js';
// The notebook contains explicit snapshots only. Opt-in drafts use separate keys.
const prefix='mathExam.studio.1.';
// Each new note owns its key. Even with Web Locks a different renderer may
// still see an older localStorage snapshot when its turn starts.
const notePrefix='note.';
const isNote=key=>key==='notes'||key.startsWith(notePrefix);
function noteKey(){
 const bytes=crypto.getRandomValues(new Uint8Array(16));
 return notePrefix+Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
}
function noteKeys(){
 try{return Object.keys(localStorage).filter(key=>key.startsWith(prefix+notePrefix)).map(key=>key.slice(prefix.length));}
 catch{persistent=false;return [];}
}
// Keep only temporary additions in this tab, never a shadow of saved notes.
const memory=new Map();
const temporary=[];
const receipts=new Map();
function withLock(action){
  // File previews and some privacy settings can deny access to Web Locks.
  // Fall back only if the callback never ran, never retry a failed mutation.
  let entered=false;
  try {
    if(navigator.locks?.request)return navigator.locks.request(prefix+'write',()=>{
      entered=true;
      return action();
    }).catch(error=>{
      if(entered)throw error;
      return action();
    });
  } catch(error){if(entered)throw error;}
  return action();
}
export function drawingArea(side){
 const host=document.createElement('div');
 side.append(host);
 return mountSketch(host);
}
let persistent=true;
function read(key) {
  if(memory.has(key))return memory.get(key);
  try{return JSON.parse(localStorage.getItem(prefix+key));}catch{persistent=false;return undefined;}
}
function write(key,obj) {
  try {
    if(obj===null)localStorage.removeItem(prefix+key);
    else localStorage.setItem(prefix+key,JSON.stringify(obj));
    memory.delete(key);
    return true;
  } catch {
    if(!isNote(key))memory.set(key,obj);
    return false;
  }
}
const validKey=id=>typeof id==='string'&&/^((?:lab|beyond)\/(14|17|18|19)|lesson\/(14|17|18|19)\/(solve|again|bridge|quick|pair-a|pair-b)|lesson\/(14|17|18|19)\/(solve|again)\/(section|skew|circle|tangents|symmetry|degree|digits|boxes)|experiment\/1[3-9]|repeat\/\d\d|review\/(14|17|18|19)\/[123])$/.test(id);
export const escape=s=>String(s??'').replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]));
export const paragraphs=lines=>lines.map(s=>'<p>'+escape(s)+'</p>').join('');
export const dateText=t=>new Date(t).toLocaleDateString('ru-RU',{day:'numeric',month:'long',year:'numeric'});
export function message(text){
 const live=document.querySelector('#message');
 live.textContent=text;
 clearTimeout(message.timer);message.timer=setTimeout(()=>live.textContent='',3900);
}
export function plan(n){
 const p=read('due'+n);
 return p&&Number.isFinite(p.date)&&typeof p.code==='string'?p:null;
}
export function started(code){
 const t=read('seen'+code);
 return Number.isFinite(t)?t:null;
}
const plansChanged=()=>window.dispatchEvent(new Event('studio-plans'));
export function markSeen(code){
 if(!started(code))withLock(()=>{
   if(!started(code))write('seen'+code,Date.now());
   plansChanged();
 });
}
const renderedPlans=new WeakMap();
export function makePlan(n,cards,host) {
 const due=plan(n);
 const empty=cards.find(c=>!started(c.code));
 const task=due?cards.find(c=>c.code===due.code):null;
 host.dataset.planTopic=n;
 const html=`<div class="schedule">${icon('calendar',24)}<div>
   <strong>${task?(Date.now()>=due.date?'Дата повторения — ':'Вернись к задаче ')+dateText(due.date):empty?'Отложи новую задачу на три дня':'Обе задачи уже открывались'}</strong>
   <p>${task?'Карточка '+task.code+'. '+(started(task.code)?'Она уже открывалась на этом устройстве.':'До встречи можно оставить условие закрытым.'):
      empty?'В тетради появится дата. Сайт не отправляет уведомлений.':'Для ещё одной самостоятельной пробы попроси учителя дать незнакомую задачу.'}</p>
   <div class="row">${task?`<a class="text-link" href="#repeat/${task.code.slice(2)}">${Date.now()<due.date?'Открыть раньше':'Открыть задачу'} ${icon('arrow')}</a><button class="subtle" data-cancel>Снять с плана</button>`:
      empty?'<button type="button" class="text-link" data-plan>Запланировать повторение →</button>':'<a class="text-link" href="#repeat">К карточкам →</a>'}</div>
   </div></div>`;
 if(renderedPlans.get(host)===html)return;
 renderedPlans.set(host,html);
 const focus=host.contains(document.activeElement)&&document.activeElement.tagName;
 host.innerHTML=html;
 if(focus)(host.querySelector(focus)||host.querySelector('a,button'))?.focus({preventScroll:true});
 const button=host.querySelector('button');
 if(button)button.onclick=()=>withLock(()=>{
    // A different tab may have opened the card or replaced the plan while we waited.
    const latest=plan(n),fresh=cards.find(c=>!started(c.code));
    if(latest?.code!==due?.code||latest?.date!==due?.date||(!task&&!fresh)){
      plansChanged();
      message(!task&&!fresh?'Обе задачи уже открывались.':'План повторения изменился. Проверь новую дату и карточку.');
      return;
    }
    const time=new Date();time.setDate(time.getDate()+3);time.setHours(0,0,0,0);
    const ok=write('due'+n,task?null:{date:time.getTime(),code:fresh.code});
    plansChanged();
    message(ok?(task?'Повторение снято с плана.':'Дата добавлена в тетрадь.'):'Хранилище браузера недоступно. Изменения действуют до перезагрузки.');
 });
}
// Patch only the visible schedule. Rebuilding the route would discard work in progress.
export function refreshPlans(main,cards){
 const list=main.querySelector('.book .plans');
 for(const host of main.querySelectorAll('[data-plan-topic]')){
   const n=Number(host.dataset.planTopic);
   if(list&&!plan(n)){
     if(host.contains(document.activeElement))main.focus({preventScroll:true});
     renderedPlans.delete(host);
     host.replaceChildren();
   }else makePlan(n,cards[n],host);
 }
 if(list)list.hidden=list.previousElementSibling.hidden=!list.querySelector('.schedule');
 main.querySelector('.grouping')?.dispatchEvent(new Event('planchange'));
}
const validNote=item=>item&&validKey(item.id)&&Number.isFinite(item.time)&&Array.isArray(item.problem);
function legacyNotes() {
 const data=read('notes');
 if(data===null)return [];
 if(!Array.isArray(data)){persistent=false;return [];}
 return data.filter(validNote).slice(0,100);
}
function getNotes() {
 const notes=legacyNotes().map(row=>({...row,key:'notes'}));
 for(const key of noteKeys()){
   const row=read(key);
   if(validNote(row))notes.push({...row,key});
 }
 return [...temporary,...notes].sort((a,b)=>b.time-a.time);
}
const sameEntry=(a,b)=>a.key===b.key&&a.time===b.time&&a.id===b.id;
function checkReceipts(notes,removedKey){
 for(const [result,key] of receipts){
   if(removedKey&&removedKey!==prefix+key)continue;
   if(notes.some(n=>n.key===key))continue;
   result.textContent='Этой записи больше нет в тетради.';
   receipts.delete(result);
 }
}
export function storageChanged(key,removed){
 if(key!==null&&!key.startsWith(prefix))return false;
 if(key?.startsWith(prefix+'draft.'))return false;
 if(key===null)memory.clear();
 else memory.delete(key.slice(prefix.length));
 // A deleted key is never reused. Avoid reparsing all drawings per event.
 if(key===null||removed&&key.startsWith(prefix+notePrefix))checkReceipts(temporary,key);
 if(key===null||key.startsWith(prefix+'due')||key.startsWith(prefix+'seen')){
   plansChanged();
   if(key!==null)return false;
 }
 return true;
}
const hasImage=n=>typeof n.sketch==='string'&&n.sketch.length<=160000&&/^data:image\/png;base64,[a-zA-Z0-9+/]+=*$/.test(n.sketch);
const paperMark=n=>n.oral?'Выбран ответ устно или на бумаге.':'';
function opinionLog(n){
 const o=n.opinions;
 if(!o?.count)return [];
 const label=text=>'«'+String(text).replace(/[.]$/,'')+'»';
 return ['Сверок мнений — '+o.count+'.',
   (o.count===1?'Сверено мнение — ':'Первая сверка — ')+label(o.first),
   o.count>1?'Последняя сверка — '+label(o.last):''].filter(Boolean);
}
const followText=f=>f?['Новая задача',f.question,'Первая запись',f.first||'—',f.before,
  'При сохранении',f.draft||'—',paperMark(f),f.help]:[];
function followHtml(f){
 if(!f?.question)return '';
 return `<section class="follow-note"><h4>Новая задача</h4><p>${escape(f.question)}</p>
  <div class="versions"><section><h4>Первая запись</h4><div>${escape(f.first)||'—'}</div><small>${escape(f.before)}</small></section>
  <section><h4>При сохранении</h4><div>${escape(f.draft)||'—'}</div><small>${escape([paperMark(f),f.help].filter(Boolean).join(' '))}</small></section></div></section>`;
}
const noteText=n=>[n.title,dateText(n.time),...n.problem,'Первая запись',n.first||'—',n.before||'',n.opinions?'При сохранении':'Что изменилось',n.draft||'—',n.answer?(n.opinions?'':'Итог — ')+n.answer:'',paperMark(n),n.help||'',...opinionLog(n),n.status||'',...followText(n.follow),hasImage(n)?'К записи есть рисунок. Он доступен в печатной версии.':'',n.reflection?'Мои выводы — '+n.reflection:''].filter(Boolean).join('\n');
function download(notes){
 const data=new Blob(['MathExam · Моя тетрадь\n\n',notes.map(noteText).join('\n\n———\n\n')],{type:'text/plain;charset=utf-8'});
 const el=document.createElement('a');el.href=URL.createObjectURL(data);el.download='MathExam-тетрадь.txt';el.click();
 setTimeout(()=>URL.revokeObjectURL(el.href),10000);
}
export function savePanel(host, snapshot) {
 const box=document.createElement('div');box.className='save-panel';
 box.innerHTML=`<button class="secondary" type="button">${icon('book')}Зафиксировать версию в тетради</button>
 <p>В браузере останется копия на момент сохранения. Помощь учитывается только на этой странице. Набросок попадёт в неё в уменьшенном виде. На общем устройстве лучше работай в бумажной тетради.</p><div role="status"></div>`;
 const result=box.querySelector('[role=status]');
 const button=box.querySelector('button');
 let revision=0;
 function clear(){revision++;receipts.delete(result);result.replaceChildren();}
 button.onclick=()=>{
    if(button.hasAttribute('aria-disabled'))return;
    clear();
    const note=snapshot();
    if(!note||!(note.draft?.trim()||note.answer?.trim()||note.first?.trim()||note.reflection?.trim()||note.oral||note.follow?.first?.trim()||note.follow?.draft?.trim()||note.follow?.oral||note.opinions?.count||note.samples?.length||hasImage(note))){
       result.textContent='Сначала запиши свою мысль или ответ.';return;
    }
    const savedRevision=revision;
    button.setAttribute('aria-disabled','true');
    result.textContent='Сохраняем запись…';
    withLock(()=>{
      button.removeAttribute('aria-disabled');
      if(temporary.length+legacyNotes().length+noteKeys().length>=100){
        if(revision===savedRevision)result.textContent='В тетради уже 100 записей. Скачай их, затем освободи место в тетради.';
        return;
      }
      const key=noteKey();
      const entry={...note,time:Date.now()};
      const ok=write(key,entry);
      entry.key=key;
      if(!ok)temporary.unshift(entry);
      if(revision===savedRevision){
        receipts.set(result,key);
        result.innerHTML=(ok?'Запись сохранена. ':'Браузер не дал сохранить запись надолго. Скачай её до перезагрузки. ')+'<a href="#book">Открыть тетрадь →</a>';
      }else if(!ok)message('Не удалось сохранить копию надолго. Скачай её из тетради до перезагрузки.');
      window.dispatchEvent(new Event('studio-notes'));
    });
 };
 host.append(box);
 return clear;
}
export function notebook(main,cards){
 const notes=getNotes();
 checkReceipts(notes);
 main.innerHTML=`<div class="wrap page book">
   <div class="eyebrow">MathExam · Профильный ЕГЭ</div>
   <div class="between"><h1>Моя тетрадь</h1>
    ${notes.length?`<div class="row"><button class="secondary" id="download">${icon('down')}Скачать текст</button><button class="secondary" id="paper">${icon('print')}Печать с рисунками</button></div>`:''}</div>
   <p class="lead">Отметки о помощи относятся к работе на открытой странице. Тетрадь не знает, что ты видел в другой вкладке или на бумаге. Записи видны всем, кто пользуется этим профилем браузера. Сайт не отправляет их на сервер. При очистке браузера записи могут исчезнуть.</p>
   ${!persistent||memory.size||temporary.length?'<p class="warn">Хранилище браузера недоступно или заполнено. Временные записи видны только в этой вкладке. Скачай текст до перезагрузки. Для рисунков выбери печать с сохранением в PDF.</p>':''}
   <h2 hidden>Повторение</h2><div class="plans" hidden>${nums.map(n=>`<div data-plan-topic="${n}"></div>`).join('')}</div>
   <h2>Сохранённые решения</h2>
   ${notes.length?'<div class="entries"></div>':`<section class="blank graph">${icon('book',40)}<h3>Здесь появятся твои решения</h3><p>Запиши первый ход в самостоятельной задаче. После проверки нажми «Зафиксировать версию в тетради». Сравни, что ты подумал сначала и что изменил.</p><a class="primary" href="#repeat">Выбрать задачу ${icon('arrow')}</a></section>`}
   <details class="privacy"><summary>Что хранится в браузере?</summary><p>Первая версия, итог и сведения о помощи попадают в тетрадь только по кнопке сохранения. Автосохранение для отдельного задания можно включить на своём устройстве. Оно восстанавливает текст, ответы, отметки о помощи и линии наброска после перезагрузки. При конфликте с другой вкладкой копия хранится до закрытия текущей вкладки. Остальные черновики остаются в открытой странице. Даты запланированных повторений и первых открытий карточек хранятся отдельно. На другом устройстве история не видна.</p>
   <button class="subtle" id="erase">Очистить данные мастерской</button></details>
   <dialog aria-labelledby="erase-title"><form method="dialog"><h3 id="erase-title">Удалить все записи и даты?</h3><p>Скачай нужный текст. Чтобы сохранить рисунки, распечатай тетрадь или выбери сохранение в PDF. После очистки вернуть записи из тетради уже нельзя. В этой вкладке исчезнут и временные записи, и черновики мастерской, включая их копии для перезагрузки.</p>
     <div class="actions"><button class="secondary" value="cancel" autofocus>Отмена</button><button class="subtle" value="erase">Удалить данные</button></div></form></dialog>
 </div>`;
 refreshPlans(main,cards);
 main.querySelector('#erase').onclick=()=>main.querySelector('dialog').showModal();
 main.querySelector('dialog').onclose=e=>{
   if(e.target.returnValue!=='erase'){
     if(e.target.dataset.stale&&main.contains(e.target)){
       notebook(main,cards);
       main.querySelector('.privacy').open=true;
       main.querySelector('#erase').focus();
     }
     return;
   }
   withLock(()=>{
     const keys=['notes',...noteKeys(),...nums.map(n=>'due'+n),...Object.values(cards).flat().map(c=>'seen'+c.code)];
     try{
       for(const k of Object.keys(localStorage))if(k.startsWith(prefix+'draft.'))keys.push(k.slice(prefix.length));
     }catch{persistent=false;}
     temporary.length=0;
     receipts.clear();
     let blocked=false;
     try{
       for(const key of Object.keys(sessionStorage)){
         if(key.startsWith('mathexam:proof:v1:studio:'))sessionStorage.removeItem(key);
       }
     }catch{blocked=true;}
     if(keys.map(k=>write(k,null)).includes(false)||blocked)message('Браузер не разрешил очистить все данные. Проверь настройки хранения.');
     else message('Записи и даты удалены.');
     window.dispatchEvent(new Event('studio-erase'));
   });
 };
 if(!notes.length)return;
 main.querySelector('#download').onclick=()=>download(getNotes());
 main.querySelector('#paper').onclick=()=>{
   const current=getNotes();
   if(current.length!==notes.length||current.some((n,i)=>!sameEntry(n,notes[i])))notebook(main,cards);
   if(current.length)window.print();
 };
 const entries=main.querySelector('.entries');
 notes.forEach(note=>{
    const el=document.createElement('article');el.className='entry';
    const evidence=renderEvidence(note.id,note.samples);
    el.innerHTML=`<div class="between"><h3>${escape(note.title)}</h3><span class="meta">${dateText(note.time)}</span></div>
     ${temporary.includes(note)?'<p class="meta">Временная запись. Исчезнет при перезагрузке.</p>':''}
     ${paragraphs(evidence&&note.problem.length===note.samples.length+2?[note.problem[0],note.problem[note.problem.length-1]]:note.problem)}
     ${evidence}
     <div class="versions"><section><h4>Первая запись</h4><div>${escape(note.first)||'—'}</div><small>${escape(note.before)}</small></section>
     <section><h4>При сохранении</h4><div>${escape(note.draft)}</div><div>${note.answer?(note.opinions?'':'Итог — ')+escape(note.answer):''}</div><small>${escape([paperMark(note),note.help].filter(Boolean).join(' '))}</small></section></div>
     ${hasImage(note)?'<figure><img width="576" height="384" alt="Набросок при сохранении" src="'+note.sketch+'"><figcaption>Набросок при сохранении</figcaption></figure>':''}
     ${note.reflection?'<p style="white-space:pre-wrap"><b>Мой вывод.</b> '+escape(note.reflection)+'</p>':''}
     ${opinionLog(note).map(text=>`<p class="meta">${escape(text)}</p>`).join('')}
     <p class="meta">${escape(note.status)}</p>
     ${followHtml(note.follow)}
     <div class="between"><a class="text-link" href="#${note.id}">${note.id.startsWith('lab/')?'Открыть опыт':'Вернуться к задаче'} ${icon('arrow')}</a><button class="subtle">Удалить запись</button></div>`;
    el.querySelector('button').onclick=()=>{
      if(!window.confirm('Удалить эту запись из тетради?'))return;
      withLock(()=>{
        const local=temporary.indexOf(note);
        if(local>=0)temporary.splice(local,1);
        else if(note.key==='notes'){
          const current=legacyNotes();
          const index=current.findIndex(row=>row.id===note.id&&row.time===note.time);
          if(index>=0){
            current.splice(index,1);
            if(!write('notes',current.length?current:null))message('Не удалось удалить запись. Проверь настройки хранения.');
          }
        }else if(!write(note.key,null)){
          message('Не удалось удалить запись. Проверь настройки хранения.');
        }
        if(!main.querySelector('.book'))checkReceipts(getNotes());
        window.dispatchEvent(new Event('studio-notes'));
        if(main.querySelector('.book'))main.focus();
      });
    };
    entries.append(el);
 });
}
