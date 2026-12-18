(() => {
'use strict';
const main=document.querySelector('#main'), routes=window.practiceCatalog, board=window.PraktikaBoard;
const skills=new Map(), byKey=new Map(), cache=new Map();
routes.forEach((r,i)=>r.skills.forEach((s,j)=>{
  const item={r,s,i,j};
  skills.set(s.id,item);
  s.keys.forEach(k=>byKey.set(k,item));
}));
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const embedded=board.embedded, local=!embedded;
document.body.classList.toggle('embedded',embedded);
const storeKey='mathexam.praktika.v1.';
const buffer=new Map();
function get(k,d=null) {
  if(!local)return d;
  if(buffer.has(k))return buffer.get(k);
  try{return JSON.parse(localStorage.getItem(storeKey+k))??d}catch{return d}
}
function put(k,v){
  if(!local)return;
  buffer.set(k,v);
  try{localStorage.setItem(storeKey+k,JSON.stringify(v))}
  catch{document.querySelector('#storage').textContent='Хранилище недоступно. Результаты сохраняются только до закрытия страницы.'}
}
const empty=()=>({key:'',from:'',hint:false,solution:false,step:0});
let loading=false, state=empty(), record=null, current=null, serial=0, timer, progress=get('results',{}), packet=[];
if(!progress||typeof progress!=='object'||Array.isArray(progress))progress={};
const id=s=>document.getElementById(s);
function say(msg){
  id('notice').textContent=msg; clearTimeout(timer);
  timer=setTimeout(()=>{id('notice').textContent=''},3600);
}
function top(){main.focus({preventScroll:true});window.scrollTo(0,0)}
const text=(value)=>'<div class="text">'+value+'</div>';
const button=(action,label,cl='')=>'<button type="button" class="'+cl+'" data-act="'+action+'">'+esc(label)+'</button>';
const btn=(url,label,cl='')=>'<a href="'+esc(url)+'" class="btn '+cl+'">'+esc(label)+'</a>';
const link=(url,label,cl='')=>'<a href="'+esc(url)+'" class="'+cl+'">'+esc(label)+'</a>';
const identity=(i)=>String(i+1).padStart(2,'0');
const query=(key,from='')=>'?task='+key+(from?'&from='+from:'')+(packet.length?'&set='+packet.join(','):'');
const nDone=keys=>keys.filter(k=>progress[k]==='ok').length;
const stat=k=>progress[k]==='ok'?'✓ ':progress[k]==='retry'?'↻ ':'';
const grade=g=>g.length===1||g[0]===g[1]?g[0]+' класс':g.join('–')+' классы';
const clearSearch=s=>s.toLocaleLowerCase('ru').replaceAll('ё','е').trim();
const teacherLinks=['','vilenkin','fraction-common','prop-solve','','','oge-8','oge-13','oge-7','','','','','oge-functions','ege-profile','stereo-sections'];
function tags(r,i){
  return '<div class="actions private">'+btn(r.site,'Тренажёр по теме')+(r.lab?btn('/praktika/laboratoriya/#'+r.lab,'Наглядная модель'):'')+(teacherLinks[i]?btn('/praktika/domashka/#'+teacherLinks[i],'Готовая домашняя работа'):'')+'</div>';
}
function tile(r,i,matches){
  const keys=r.skills.flatMap(s=>s.keys.slice(0,10)), done=nDone(keys), count=r.skills.reduce((a,s)=>a+s.keys.length-10,0);
  const sub=matches?matches.map(s=>link('?skill='+s.id,s.title)).join(''):'';
  const href=matches&&matches.length===1?'?skill='+matches[0].id:'?route='+(i+1);
  return '<div class="tile"><a class="pick" href="'+href+'"><span class="num">'+identity(i)+'</span><strong>'+esc(r.title)+'</strong><small>100 задач · '+count+' мини-уроков</small></a>'+
    (matches?'<div class="action-list">'+sub+'</div>':'')+
    (done?'<small>Решено самостоятельно · '+done+' из 100</small><div class="track"><i style="width:'+done+'%"></i></div>':'')+'</div>';
}
function home(){
  const last=get('last',''), lastItem=byKey.get(last), retry=Object.keys(progress).filter(k=>byKey.has(k)&&progress[k]==='retry');
  const done=nDone([...byKey.keys()].filter(k=>k.startsWith('school-')));
  main.innerHTML='<section class="hero"><div><div class="eyebrow">5–11 классы · ОГЭ и ЕГЭ</div><h1>Практикум по математике</h1><p>1 600 задач и 269 мини-уроков. Выбери тему или найди нужный навык.</p></div>'+
    btn(query(lastItem?last:routes[0].skills[0].keys[0]),lastItem?'Продолжить занятие →':'Попробовать задачу →')+'</section>'+
    (lastItem?'<div class="row"><span class="muted">Остановились на теме «'+esc(lastItem.r.title)+'». Самостоятельно решено задач — '+done+'.</span>'+(retry.length?btn(query(retry[0]),'Повторить · '+retry.length):'')+'</div>':'')+
    '<div class="filters"><input type="search" id="find" aria-label="Поиск по теме и навыку" placeholder="Например, деление, шины или графики" maxlength="85"><select id="grade" aria-label="Класс"><option value="">Все классы</option>'+[5,6,7,8,9,10,11].map(n=>'<option value="'+n+'">'+n+' класс</option>').join('')+'</select>'+button('reset','Сбросить')+'</div>'+
    '<p class="muted" id="found" aria-live="polite"></p><div class="grid" id="grid"></div>'+
    '<section class="panel private"><h2>Для занятия и домашней работы</h2><p>Можно выбрать задачи одного навыка и отправить ученику общую ссылку. Для готовых наборов есть отдельная мастерская.</p><div class="actions">'+btn('/praktika/domashka/','Выбрать задания','primary')+btn('/praktika/domashka/constructor.html','Ввести свои примеры')+btn('/praktika/dopolneniya/#proof-g1','Проверить доказательство')+'</div></section>';
  const filter=()=>{
    const q=clearSearch(id('find').value),g=Number(id('grade').value);let n=0;
    const html=routes.map((r,i)=>{
      const subset=r.skills.filter(s=>(!g||(s.grade[0]<=g&&s.grade.at(-1)>=g))&&q.split(/\s+/).every(t=>clearSearch(r.title+' '+r.full+' '+s.title).includes(t)));
      n+=subset.length;return subset.length?tile(r,i,q||g?subset:null):'';
    }).join('');
    id('found').textContent='Найдено навыков — '+n+' из 160';
    id('grid').innerHTML=html||'<p>Сними фильтр класса или введи часть слова.</p>';
  };
  id('find').oninput=filter;id('grade').onchange=filter;filter();
}
function route(i){
  const r=routes[i];
  main.innerHTML='<div class="trail">'+link('?','← Все темы')+'</div><h1>'+esc(r.title)+'</h1><p>Выбери, что хочешь научиться делать.</p>'+
    r.skills.map((s,j)=>'<a class="tile skill" href="?skill='+s.id+'"><span class="num">'+identity(j)+'</span><strong>'+esc(s.title)+'</strong><small>'+grade(s.grade)+' · решено '+nDone(s.keys.slice(0,10))+' из 10</small></a>').join('')+tags(r,i);
}
async function group(s){
  if(!cache.has(s.file)){
    cache.set(s.file,fetch('/praktika/data/'+s.file).then(res=>{
      if(!res.ok)throw Error('data');return res.json();
    }).catch(e=>{cache.delete(s.file);throw e}));
  }
  return cache.get(s.file);
}
function trail({s,r,i},deep){
  return '<div class="trail">'+link('?','Все темы')+' / '+link('?route='+(i+1),r.title)+(deep?' / '+link('?skill='+s.id,'Все задания навыка'):'')+'</div>';
}
function skill(item,data){
  const {s,r,i}=item;
  main.innerHTML=trail(item,false)+'<p class="eyebrow">'+grade(s.grade)+'</p><h1>'+esc(s.title)+'</h1><div class="actions">'+
    btn(query(s.keys.slice(0,10).find(k=>progress[k]!=='ok')||s.keys[0]),'Начать практику','primary')+s.keys.slice(10).map(k=>btn(query(k),data[k].format,'lesson')).join('')+'</div>'+
    '<div class="grid">'+s.keys.slice(0,10).map((k,j)=>'<a class="tile" href="?task='+k+'"><span class="eyebrow">'+identity(j)+' · '+esc(data[k].format)+'</span><strong>'+esc(data[k].title)+'</strong><small>'+({'ok':'✓ Решено самостоятельно','retry':'↻ Повторить'}[progress[k]]||'Открыть →')+'</small></a>').join('')+'</div>'+
    '<section class="panel private"><h2>Собрать домашнюю работу</h2><p>Выделите номера задач. По ссылке ученик получит только выбранные задания. Личные записи и результаты не передаются.</p><div class="row">'+s.keys.slice(0,10).map((k,j)=>'<label class="choice"><input type="checkbox" name="pick" value="'+k+'" '+([0,5,7].includes(j)?'checked':'')+'> '+(j+1)+'</label>').join('')+'</div><div class="actions">'+button('assign','Открыть и скопировать ссылку','primary')+button('paper','Распечатать')+'</div></section>'+tags(r,i);
}
function part(){
  return record.parts?record.parts[state.step]:record;
}
function draftId(){return 'draft.'+state.key+(record.parts?'.'+state.step:'')}
function draw(){
  const {s,r,i,data}=current, {key,from,step,hint,solution}=state, section=part(), lesson=!!record.parts;
  const idx=s.keys.indexOf(key),setAt=packet.indexOf(key),keys=setAt>=0?packet:s.keys.slice(0,10);
  const next=keys[(keys.indexOf(key)+1)%keys.length];
  const support=s.keys.slice(10).find(k=>k.endsWith('repair'))||s.keys[10];
  const sibling=s.keys[(idx+1)%10],ret=from&&s.keys.includes(from)?from:'';
  const problem=lesson?'<details '+(step===0?'open':'')+'><summary>О чём урок</summary>'+text(record.intro)+'</details><div class="row">'+record.parts.map((_,n)=>button('part-'+n,n===3?'4. Самопроверка':String(n+1),n===step?'active':'')).join('')+'</div>':'';
  const help=lesson?'':btn(query(support,key),'Разобрать на мини-уроке','lesson');
  const restore=ret?btn(query(ret),'Вернуться к исходной задаче','primary'):'';
  const actions=lesson?(step<3?button('part-'+(step+1),'К заданию '+(step+2)+' →','primary'):btn(query(ret?s.keys[(s.keys.indexOf(ret)+1)%10]:s.keys[0],ret),'Решить похожую задачу →','primary')):(!ret&&keys.length>1?btn(query(next),setAt===packet.length-1&&setAt>=0?'К началу работы':'Следующая задача →','primary'):'');
  const self=solution&&(!lesson||step===3)?'<div class="private line"><h3>Как получилось?</h3><div class="actions">'+button('ok','Решил самостоятельно',progress[key]==='ok'?'active':'')+button('retry','Хочу повторить',progress[key]==='retry'?'active':'')+'</div><small>Отметь результат самопроверки. Ответ не оценивается автоматически.</small></div>':'';
  main.innerHTML=trail(current,true)+
    (setAt>=0?'<div class="row"><strong>Моя работа</strong>'+packet.map((k,j)=>btn(query(k),stat(k)+(j+1),k===key?'active':'')).join('')+'</div>':'')+
    '<div class="columns"><article class="panel"><div class="split"><p class="eyebrow">'+esc(record.format)+' · '+(lesson?'задание '+(step+1)+' из 4':(idx+1)+' из 10')+'</p><small>'+grade(s.grade)+'</small></div>'+
    '<h1>'+esc(record.title)+'</h1>'+problem+text(section.problem)+
    '<details class="private noprint" id="draftbox"><summary>Мой черновик</summary><textarea id="draft" maxlength="4000" aria-label="Моё решение" placeholder="Запиши решение здесь или реши в тетради."></textarea><small>Черновик остаётся на этом устройстве.</small></details>'+
    '<div class="actions">'+button('hint',hint?'Скрыть подсказку':'Подсказка')+help+'</div>'+
    (hint?'<div class="help" id="help"><h3>С чего начать</h3>'+text(section.hint)+'</div>':'')+
    (!lesson?section.steps.slice(0,step).map((v,n)=>'<div class="callout"><h3>Шаг '+(n+1)+'</h3>'+text(v)+'</div>').join(''):'')+
    '<div class="actions">'+(!lesson&&!solution&&step<section.steps.length?button('step',step?'Следующий шаг':'Решение по шагам'):'')+button('solution',solution?'Скрыть ответ':'Сверить ответ',solution?'':'primary')+'</div>'+
    (solution?'<div class="answer" id="answer"><h3>Ответ</h3>'+text(section.answer)+'</div><details><summary>Проверка и пояснение</summary>'+(lesson?text(section.steps[0]):'')+text(section.check)+'</details>'+(!lesson?'<details><summary>Типичная ошибка</summary>'+text(record.mistake)+'</details>':'')+self:'')+
    '<div class="actions">'+actions+restore+'</div>'+
    (!lesson&&solution&&!ret?'<div class="actions">'+btn(query(sibling,key),'Ещё пример по этому навыку')+'</div>':'')+
    '<details class="private noprint"><summary>Учителю · вопросы и разбор</summary>'+text(record.question)+(lesson?text(record.mistake):'')+'</details></article>'+
    '<aside><section class="panel private"><h3>Вместе с учителем</h3><div class="actions">'+btn(board.url(key),'Открыть на доске')+button('copy',packet.length?'Ссылка на работу':'Ссылка на задание')+button('print','Печать')+'</div></section>'+
    '<section class="panel"><h3>Мини-уроки</h3><div class="action-list">'+s.keys.slice(10).map(k=>link(query(k,lesson?ret:key),stat(k)+data[k].title,k===key?'active':'')).join('')+'</div><div class="line"><h3>Задачи по теме</h3><div class="action-list">'+s.keys.slice(0,10).map((k,n)=>link(query(k),stat(k)+(n+1)+'. '+data[k].format,k===key?'active':'')).join('')+'</div></div></section></aside></div>'+
    tags(r,i);
  if(local){
    const note=get(draftId(),'');id('draft').value=note;
    if(note)id('draftbox').open=true;
    id('draft').oninput=e=>put(draftId(),e.target.value);
    put('last',key);
  }
}
function validSet(p){
  const raw=p.get('set')||'';
  if(raw.length>640||!raw)return [];
  const ks=[...new Set(raw.split(','))];
  return ks.length<=10&&ks.every(k=>byKey.has(k)&&k.startsWith('school-')&&byKey.get(k)===byKey.get(ks[0]))?ks:[];
}
function urlFor(s){
  return location.pathname+(s.key?query(s.key,s.from):'');
}
async function display(remote=null,notify=false){
  const ticket=++serial, p=new URLSearchParams(location.search);
  packet=embedded?[]:validSet(p);
  const key=remote?remote.key:p.get('task')||packet[0]||'';
  const item=byKey.get(key)||(!remote&&!key?skills.get(p.get('skill')):null);
  const routeIndex=Number(p.get('route'))-1;
  loading=true;
  document.title='Практикум по математике для 5–11 классов · MathExam';
  if(!item){
    state=empty();current=null;record=null;
    if(!remote&&Number.isInteger(routeIndex)&&routes[routeIndex])route(routeIndex);
    else home();
    if(key)say('Задание не найдено. Выбери тему из списка.');
    if(remote)history.replaceState(null,'',location.pathname);
  }else{
    const {s}=item;
    main.innerHTML='<p role="status">Открываем задания…</p>';
    let data;
    try{data=await group(s);if(s.keys.some(k=>!Object.hasOwn(data,k)))throw Error('missing')}
    catch(e){
      if(ticket!==serial)return;
      main.innerHTML='<p class="error">Не удалось загрузить задания. Проверь подключение к интернету и попробуй ещё раз.</p>'+button('reload','Повторить')+' '+btn('?','Все темы');
      if(remote)throw e;
      return;
    }
    if(ticket!==serial)return;
    state=empty();record=null;current={...item,data};
    if(!key){skill(item,data)}
    else{
      record=data[key];
      const from=remote?remote.from:p.get('from');
      state={...empty(),...remote,key,from:from!==key&&s.keys.slice(0,10).includes(from)?from:''};
      if(!remote&&record.parts){
        const saved=get('part.'+key,0);
        if(Number.isInteger(saved)&&saved>=0&&saved<=3)state.step=saved;
      }
      if(!record.parts)state.step=Math.min(record.steps.length,state.step);
      if(remote)history.replaceState(null,'',urlFor(state));
      document.title=record.title+' · MathExam';
      draw();
    }
  }
  top();
  loading=false;
  if(notify && state.key)board.notify();
}
function navigate(url){
  history.pushState(null,'',url);return display(null,true);
}
function update(focus){
  const draftOpen=id('draftbox')?.open;
  draw();
  if(draftOpen&&id('draftbox'))id('draftbox').open=true;
  const el=focus&&(id(focus)||main.querySelector('[data-act="'+focus+'"]'));
  if(el){el.tabIndex=el.tabIndex>=0?el.tabIndex:-1;el.focus({preventScroll:true});el.scrollIntoView({block:'nearest'})}
  board.notify();
}
async function copy(url){
  try{await navigator.clipboard.writeText(url);say('Ссылка скопирована.')}
  catch{window.prompt('Скопируй ссылку',url)}
}
function selected(){
  const keys=Array.from(main.querySelectorAll('input[name="pick"]:checked'),e=>e.value);
  if(!keys.length)say('Выбери хотя бы одну задачу.');
  return keys;
}
function worksheet(keys){
  const paper=document.createElement('section');paper.id='paper';
  paper.innerHTML='<h2>'+esc(current.s.title)+'</h2>'+keys.map((k,j)=>'<div class="paper"><h3>'+(j+1)+'. '+esc(current.data[k].title)+'</h3>'+(current.data[k].parts?text(current.data[k].intro)+current.data[k].parts.map((p,n)=>text('№ '+(n+1)+'. '+p.problem)).join(''):text(current.data[k].problem))+'</div>').join('');
  main.hidden=true;document.body.append(paper);
  const done=()=>{paper.remove();main.hidden=false};
  window.addEventListener('afterprint',done,{once:true});
  try{window.print()}finally{done()}
}
main.addEventListener('click',e=>{
  const a=e.target.closest('a[href^="?"]');
  if(a&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey){e.preventDefault();void navigate(a.getAttribute('href'));return}
  const action=e.target.closest('[data-act]')?.dataset.act;
  if(!action)return;
  if(action==='reset'){id('find').value='';id('grade').value='';id('find').oninput();return}
  if(action==='reload'){location.reload();return}
  if(action==='assign'||action==='paper'){
    const sel=selected();if(!sel.length)return;
    if(action==='paper')return worksheet(sel);
    const url='/praktika/?task='+sel[0]+'&set='+sel.join(',');
    void copy(new URL(url,location.origin).href);void navigate(url);return;
  }
  if(!record)return;
  if(action==='copy')return void copy(new URL('/praktika/'+query(state.key,state.from),location.origin).href);
  if(action==='print')return worksheet([state.key]);
  if(action==='hint'){state.hint=!state.hint;update(state.hint?'help':'hint')}
  if(action==='step'){state.step=Math.min(record.steps.length,state.step+1);update(state.step===record.steps.length?'solution':'step')}
  if(action==='solution'){state.solution=!state.solution;update(state.solution?'answer':'solution')}
  if(action.startsWith('part-')&&record.parts){
    const n=Number(action.slice(-1));if(!record.parts[n])return;
    state.step=n;state.hint=false;state.solution=false;
    put('part.'+state.key,n);draw();top();board.notify();
  }
  if((action==='ok'||action==='retry')&&local){
    progress[state.key]=action;put('results',progress);
    update(action);say(action==='ok'?'Отмечено как решённое.':'Задание добавлено в повторение.');
  }
});
window.addEventListener('popstate',()=>{void display(null,true)});
void display().then(()=>board.bind(()=>loading?null:({...state}),s=>display(s)));
})();
