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
let temporary=false, unsavedResults=false;
const backup=k=>storeKey+'temporary.'+k;
function readStored(k){
  try{
    const pending=window.sessionStorage?.getItem(backup(k));
    if(pending!=null)return JSON.parse(pending);
  }catch{}
  try{return JSON.parse(localStorage.getItem(storeKey+k))}catch{return null}
}
function get(k,d=null) {
  if(!local)return d;
  if(buffer.has(k))return buffer.get(k);
  return readStored(k)??d;
}
function put(k,v){
  if(!local)return;
  buffer.set(k,v);
  try{localStorage.setItem(storeKey+k,JSON.stringify(v))}
  catch{
    temporary=true;
    if(k==='results')unsavedResults=true;
    let message='Хранилище недоступно. После перезагрузки записи и история помощи могут исчезнуть.';
    try{
      window.sessionStorage.setItem(backup(k),JSON.stringify(v));
      message='Постоянное хранилище недоступно. Записи действуют только в этой вкладке.';
    }catch{}
    document.querySelector('#storage').textContent=message;
    return;
  }
  if(k==='results')unsavedResults=false;
  try{window.sessionStorage?.removeItem(backup(k))}catch{}
}
const companions=window.practiceBooks||{};
const checkpoints=window.practiceSteps||{};
let comparing='', origin='', quick=null, teacherOpen=false;
const seen=k=>!!get('seen.'+k,false)||!!progress[k];
function expose(key=state.key){
  if(!local||!key)return;
  comparing='';
  put('seen.'+key,true);
}
function available(k){return !progress[k]&&!seen(k)&&!get('draft.'+k,'')}
const empty=()=>({key:'',from:'',hint:false,solution:false,step:0});
let loading=false, state=empty(), record=null, current=null, serial=0, timer, progress=get('results',{}), packet=[];
if(!progress||typeof progress!=='object'||Array.isArray(progress))progress={};
function latestResults(){
  if(unsavedResults)return progress;
  try{
    const live=readStored('results');
    if(live&&typeof live==='object'&&!Array.isArray(live))return live;
  }catch{}
  return progress;
}
function saveResult(action){
  const key=state.key;
  progress=latestResults();
  if(action==='forgetRetry'){
    if(progress[key]!=='retry')return;
    expose();delete progress[key];
  }else if(progress[key]!=='ok')progress[key]=action;
  put('results',progress);
}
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
const query=(key,from='',source='',set=packet)=>'?task='+key+(from?'&from='+from:'')+
  (source?'&origin='+source:'')+(set.length?'&set='+set.join(','):'');
function resume(key){
  const c=get('lastContext',{}), tasks=byKey.get(key).s.keys.slice(0,10);
  if(c.key!==key)return query(key);
  const from=tasks.includes(c.from)&&c.from!==key?c.from:'';
  const source=from&&tasks.includes(c.origin)&&c.origin!==from&&c.origin!==key?c.origin:'';
  return query(key,from,source,validSet(new URLSearchParams({set:typeof c.set==='string'?c.set:''})));
}
const nDone=keys=>keys.filter(k=>progress[k]==='ok').length;
const stat=k=>progress[k]==='ok'?'✓ ':progress[k]==='retry'?'↻ ':'';
const grade=g=>g.length===1||g[0]===g[1]?g[0]+' класс':g.join('–')+' классы';
const clearSearch=s=>s.toLocaleLowerCase('ru').replaceAll('ё','е').trim();
function bookInfo(s){
  const guide=companions[s.id];
  if(!local||!guide)return '';
  const [book,title,url,question]=guide;
  return '<p class="eyebrow">'+esc(book)+'</p><a class="booklink" target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+esc(title)+' ↗</a>'+
    '<small>Урок откроется в новой вкладке. Затем вернись сюда.</small><p class="reflection">'+esc(question)+'</p>';
}
function tags(r){
  return '<div class="actions private">'+btn(r.site,'Тренажёр по теме')+(r.lab?btn('/praktika/laboratoriya/#'+r.lab,'Наглядная модель'):'')+(r.hw?btn('/praktika/domashka/#'+r.hw,'Готовая домашняя работа'):'')+'</div>';
}
function tile(r,i,matches){
  const keys=r.skills.flatMap(s=>s.keys.slice(0,10)), done=nDone(keys), count=r.skills.reduce((a,s)=>a+s.keys.length-10,0);
  const sub=matches?matches.map(s=>'<a href="?skill='+s.id+'">'+esc(s.title)+(local&&companions[s.id]?'<small class="foundbook">'+esc(companions[s.id].slice(0,2).join(' · '))+'</small>':'')+'</a>').join(''):'';
  const href=matches&&matches.length===1?'?skill='+matches[0].id:'?route='+(i+1);
  return '<div class="tile"><a class="pick" href="'+href+'"><span class="num">'+identity(i)+'</span><strong>'+esc(r.title)+'</strong><small>100 задач · '+count+' мини-уроков</small></a>'+
    (matches?'<div class="action-list">'+sub+'</div>':'')+
    (done?'<small>Решено самостоятельно · '+done+' из 100</small><div class="track"><i style="width:'+done+'%"></i></div>':'')+'</div>';
}
function home(){
  const last=get('last',''), lastItem=byKey.get(last), retry=Object.keys(progress).filter(k=>byKey.has(k)&&progress[k]==='retry');
  const done=nDone([...byKey.keys()].filter(k=>k.startsWith('school-')));
  main.innerHTML='<section class="hero"><div><div class="eyebrow">5–11 классы · ОГЭ и ЕГЭ</div><h1>Практикум по математике</h1><p>1 600 задач и 269 мини-уроков. Выбери тему, навык или автора учебника.</p></div>'+
    btn(lastItem?resume(last):query(routes[0].skills[0].keys[0]),lastItem?'Продолжить занятие →':'Попробовать задачу →')+'</section>'+
    (lastItem?'<div class="row"><span class="muted">Остановились на теме «'+esc(lastItem.r.title)+'». Самостоятельно решено задач — '+done+'.</span>'+(retry.length?btn(query(retry[0]),'Повторить · '+retry.length):'')+'</div>':'')+
    (local ? '<section class="practice-start" aria-label="С чего начать подготовку">'+
      '<a href="/geometry-memory/?track=p"><strong>Геометрия по памяти →</strong><small>К ОГЭ №19 · вспомни теорему по чертежу и проверь себя.</small></a>'+
      '<a href="/exam-lab/"><strong>Как найти первый ход →</strong><small>ОГЭ и ЕГЭ · выбери идею и попробуй её в новой задаче.</small></a></section>' : '')+
    '<div class="filters"><input type="search" id="find" aria-label="Тема, навык или учебник" placeholder="Дроби, Мерзляк, Виленкин…" maxlength="85"><select id="grade" aria-label="Класс"><option value="">Все классы</option>'+[5,6,7,8,9,10,11].map(n=>'<option value="'+n+'">'+n+' класс</option>').join('')+'</select>'+
    '<select class="private" id="book" aria-label="Учебник"><option value="">Все учебники</option>'+
    [...new Set(Object.values(companions).map(v=>v[0]))].sort((a,b)=>a.localeCompare(b,'ru')).map(n=>'<option>'+esc(n)+'</option>').join('')+'</select>'+button('reset','Сбросить')+'</div>'+
    '<p class="muted" id="found" aria-live="polite"></p><div class="grid" id="grid"></div>'+
    '<section class="panel private"><h2>Для занятия и домашней работы</h2><p>Можно выбрать задачи одного навыка и отправить ученику общую ссылку. Для готовых наборов есть отдельная мастерская.</p><div class="actions">'+btn('/praktika/domashka/','Выбрать задания','primary')+btn('/praktika/domashka/constructor.html','Ввести свои примеры')+btn('/praktika/dopolneniya/#proof-g1','Проверить доказательство')+'</div></section>';
  const filter=()=>{
    const q=clearSearch(id('find').value),g=Number(id('grade').value),book=local?id('book').value:'';let n=0;
    const html=routes.map((r,i)=>{
      const subset=r.skills.filter(s=>{
        const info=local&&companions[s.id]||[];
        const words=clearSearch([r.title,r.full,s.title,...info.slice(0,2)].join(' '));
        return (!g||(s.grade[0]<=g&&s.grade.at(-1)>=g))&&(!book||info[0]===book)&&q.split(/\s+/).every(t=>words.includes(t));
      });
      n+=subset.length;return subset.length?tile(r,i,q||g||book?subset:null):'';
    }).join('');
    id('found').textContent='Найдено навыков — '+n+' из 160';
    id('grid').innerHTML=html||'<p>Сними фильтр класса или введи часть слова.</p>';
  };
  id('find').oninput=filter;id('grade').onchange=filter;id('book').onchange=filter;filter();
}
function route(i){
  const r=routes[i];
  main.innerHTML='<div class="trail">'+link('?','← Все темы')+'</div><h1>'+esc(r.title)+'</h1><p>Выбери, что хочешь научиться делать.</p>'+
    r.skills.map((s,j)=>'<a class="tile skill" href="?skill='+s.id+'"><span class="num">'+identity(j)+'</span><strong>'+esc(s.title)+'</strong><small>'+grade(s.grade)+' · решено '+nDone(s.keys.slice(0,10))+' из 10</small></a>').join('')+tags(r);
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
    btn(query(s.keys.slice(0,10).find(available)||s.keys.slice(0,10).find(k=>progress[k]!=='ok')||s.keys[0]),'Начать практику','primary')+s.keys.slice(10).map(k=>btn(query(k),data[k].format,'lesson')).join('')+'</div>'+
    (local&&companions[s.id]?'<details class="book-panel"><summary>Опорный урок · '+esc(companions[s.id][0])+'</summary>'+bookInfo(s)+'</details>':'')+
    '<div class="grid">'+s.keys.slice(0,10).map((k,j)=>'<a class="tile" href="?task='+k+'"><span class="eyebrow">'+identity(j)+' · '+esc(data[k].format)+'</span><strong>'+esc(data[k].title)+'</strong><small>'+({'ok':'✓ Решено самостоятельно','retry':'↻ Повторить'}[progress[k]]||'Открыть →')+'</small></a>').join('')+'</div>'+
    '<section class="panel private"><h2>Собрать домашнюю работу</h2><p>Выделите номера задач. По ссылке ученик получит только выбранные задания. Личные записи и результаты не передаются.</p><div class="row">'+s.keys.slice(0,10).map((k,j)=>'<label class="choice"><input type="checkbox" name="pick" value="'+k+'" '+([0,5,7].includes(j)?'checked':'')+'> '+(j+1)+'</label>').join('')+'</div><div class="actions">'+button('assign','Открыть и скопировать ссылку','primary')+button('paper','Распечатать')+'</div></section>'+tags(s);
}
function part(){
  return record.parts?record.parts[state.step]:record;
}
function draftId(){return 'draft.'+state.key+(record.parts?'.'+state.step:'')}
// Compare numerical details of the prompts and solutions, never a learner's text.
function figures(value){
  const clean=value.replace(/<[^>]+>/g,' ').replace(/^[ \t]*\d{1,2}[.)][ \t]+/gm,'')
    .replace(/(\d)[ \u00a0\u202f](?=\d{3}(?!\d))/g,'$1');
  return new Set((clean.match(/\d+(?:[.,]\d+)?/g)||[]).map(x=>Number(x.replace(',','.'))));
}
function rank(old,other){
  const p=figures(other.problem),a=figures(other.answer);
  if(![...p].some(n=>n!==0&&n!==1&&!old.p.has(n)&&!old.a.has(n))||
     ![...a].some(n=>n!==0&&n!==1&&!old.a.has(n)))return 0;
  return 1+(old.a.size&&![...a].some(n=>old.a.has(n))?2:0)+
    (old.p.size&&![...p].some(n=>n>=10&&old.p.has(n))?1:0);
}
function alternate(){
  const {s,data}=current, tasks=s.keys.slice(0,10), lesson=!!record.parts;
  const source=lesson?state.from:state.key, start=tasks.indexOf(source);
  const old=source?data[source]:part(), values={p:figures(old.problem),a:figures(old.answer)};
  let best=0, choice='';
  for(let i=1;i<=tasks.length;i++){
    const k=tasks[(start+i)%tasks.length];
    if(k===source||k===state.from||k===origin||!available(k))continue;
    const score=rank(values,data[k]);
    if(score>best){choice=k;best=score}
    if(best===4)break;
  }
  const back=origin||state.from||source;
  if(!choice)return '<p class="muted">Не удалось подобрать задачу на других данных. '+link('?skill='+s.id,'Открыть список для повторения')+'</p>';
  const outside=packet.length&&!packet.includes(choice);
  return btn(query(choice,back),'Другая задача на этот навык'+(outside?' · вне работы':'')+' →','primary transfer');
}
function beginStep(index){
  quick={index,value:'',hint:false,solved:false,revealed:false,message:''};
}
// The explanatory drawing appears with the hint, using only the givens.
function stepDrawing(skill,i){
  if(!skill.startsWith('geometry-'))return '';
  const pick=(a,b)=>i?b:a;
  const p=v=>v.map(n=>+n.toFixed(2)).join(',');
  const move=([x,y],dx,dy)=>[x+dx,y+dy];
  const along=([x,y],[a,b],k)=>[x+(a-x)*k,y+(b-y)*k];
  const line=(points,kind='')=>'<polyline class="'+kind+'" points="'+points.map(p).join(' ')+'"/>';
  const circle=([x,y],r,kind='')=>'<circle class="'+kind+'" cx="'+x+'" cy="'+y+'" r="'+r+'"/>';
  const label=([x,y],name,dx=0,dy=0)=>'<text x="'+(x+dx)+'" y="'+(y+dy)+'">'+esc(name)+'</text>';
  const mid=(a,b)=>along(a,b,.5);
  const mark=(v,a,b)=>{
    const tip=t=>along(v,t,8/Math.hypot(t[0]-v[0],t[1]-v[1]));
    const A=tip(a),B=tip(b);
    return line([A,move(A,B[0]-v[0],B[1]-v[1]),B],'right');
  };
  let art='',note='';
  switch(skill){
    case 'geometry-01':{
      const R=82,r=R*pick(400/624,380/615),O=[122,102];
      art=circle(O,R)+circle(O,r)+line([[122,20],[122,184]],'guide')+
        line([[122,20],[122,102-r]],'accent')+line([[122,102+r],[122,184]],'accent')+
        label(O,pick('400 мм','380 мм'),0,5)+label([217,106],pick('624 мм','≤ 615 мм'),32)+
        label([122,39],'h',14)+label([122,178],'h',14);
      note='Диск и два профиля на одном диаметре';
      break;
    }
    case 'geometry-04':
    case 'geometry-17':
    case 'geometry-33':
    case 'geometry-37':{
      // Cross-section or right triangle. A and B are endpoints of the hypotenuse.
      const which=skill.slice(-2);
      const [x,y,hor,ver,caption]={
        '04':pick([8,6,'8 м','6 м','Смещения между углами'],[5,12,'5 кл.','12 кл.','Одна клетка равна 2 м']),
        '17':pick([12,5,'','','Медиана к гипотенузе равна 6,5'],[8,6,'','','Медиана к гипотенузе равна 5']),
        '33':pick([5,12,'5','12','Сечение через высоту и апофему'],[1,1,'OM','SO','Равные катеты в линейном угле']),
        '37':pick([15,8,'r','8','Радиус сечения перпендикулярен высоте'],[12,5,'r','5','Радиус сечения перпендикулярен высоте'])
      }[which];
      const k=Math.min(206/x,140/y),O=[160-x*k/2,104+y*k/2],A=move(O,0,-y*k),B=move(O,x*k,0);
      art=line([A,O,B,A])+label(mid(O,B),hor,0,20)+label(mid(O,A),ver,-28,5);
      if(which==='04')art+=line([A,B],'accent');
      if(which==='17')art+=line([O,mid(A,B)],'accent')+label(mid(O,mid(A,B)),pick('6,5','5'),5,15);
      if(which==='33')art+=label(A,'S',-3,-11)+label(B,'M',15,5)+label(O,'O',-10,15)+line([A,B],'accent');
      if(which==='37')art+=label(mid(A,B),pick(17,13),10,-8)+line([O,B],'accent');
      art+=mark(O,A,B);note=caption;break;
    }
    case 'geometry-14':{
      const angle=pick(55,72)*Math.PI/180, dy=80*Math.cos(angle),dx=80*Math.sin(angle);
      const A=[160-dx,104-dy],B=[160+dx,104-dy],V=[160,pick(24,184)];
      art=circle([160,104],80)+line([A,V,B])+
        '<path class="accent" d="M'+p(A)+' A80 80 0 '+pick('1 0','0 1')+' '+p(B)+'"/>'+
        label(A,pick('A','M'),-16)+label(B,pick('B','N'),16)+label(V,pick('C','K'),0,pick(-9,18));
      note='Выделена дуга без вершины вписанного угла';break;
    }
    case 'geometry-15':{
      const a=pick(4,9),b=16,k=15,r=(b-a)*k/2,d=(a+b)*k/2;
      const P=[38,108],A=move(P,k*a,0),B=move(P,k*b,0),O=mid(A,B);
      const T=move(O,-r*r/d,-r*Math.sqrt(1-(r/d)**2));
      art=circle(O,r)+line([P,T])+line([P,B])+line([P,A],'accent')+
        label(P,'P',-14,4)+label(T,'T',-9,-7)+label(A,'A',-6,19)+label(B,'B',14,5)+
        label(mid(P,A),a,0,19)+ (i?label(mid(P,T),'12',-8,-10):label(O,'12',0,19));
      note='Внешняя часть PA и вся секущая до B';break;
    }
    case 'geometry-24':{
      const a=pick(3,2),b=pick(5,7),w=222*a/b;
      const A=[150-w/2,28],B=[150+w/2,28],C=[271,176],D=[49,176],O=along(A,C,a/(a+b));
      art=line([A,B,C,D,A])+line([A,C])+line([B,D])+
        label(mid(mid(A,B),O),a*a,0,3)+label(mid(mid(C,D),O),b*b,0,6)+
        label(mid(mid(A,D),O),'?',-2,8)+label(mid(mid(B,C),O),'?',2,8);
      note='Площади треугольников при основаниях и по бокам';break;
    }
    case 'geometry-26':{
      const A=[138,22],B=[35,178],C=[285,178],k=pick(.3,.8),L=along(A,B,k),R=along(A,C,k);
      art=line([A,B,C,A])+line([L,R],'accent')+label(mid(L,R),pick('9','16'),0,-10)+
        label(mid(B,C),pick('Весь треугольник · 100','Основание · 15'),0,21);
      note='Параллельный срез и подобные треугольники';break;
    }
    case 'geometry-27':{
      const c=pick(15,25),A=[77,104],B=[243,104];
      const vertex=(x,sign)=>[77+166*(x/c)**2,104+sign*166*x*Math.sqrt(c*c-x*x)/(c*c)];
      const C=vertex(pick(9,7),-1),D=vertex(pick(5,15),1);
      art=circle([160,104],83)+line([A,C,B,D,A])+line([A,B],'accent')+mark(C,A,B)+mark(D,A,B)+
        label(A,'A',-12,3)+label(B,'B',14,3)+label(C,'C',-7,-9)+label(D,'D',-6,19)+
        label(mid(A,C),pick(9,7),-16,-4)+label(mid(C,B),pick(12,24),8,-7)+label(mid(A,D),pick(5,15),pick(-22,-29),8);
      note='Прямые углы опираются на общий диаметр AB';break;
    }
    case 'geometry-28':{
      const A=[79,24],B=[239,24],C=[239,184],D=[79,184],t=pick(.4,.75);
      const M=along(B,C,t),N=along(C,D,t),H=along(A,M,1/(1+t*t));
      art=line([A,B,C,D,A])+line([A,M],'accent')+mark(B,A,M)+
        label(A,'A',-12)+label(B,'B',14)+label(C,'C',14,7)+label(D,'D',-14,7)+label(M,'M',15,4)+
        label(mid(A,B),pick(10,8),0,-7)+label(mid(B,M),pick(4,6),17,4);
      if(i)art+=line([B,N])+mark(C,B,N)+mark(H,A,B)+label(N,'N',0,17)+label(mid(C,N),6,0,17);
      note=pick('Катеты выделенного треугольника ABM','Прямоугольный треугольник BCN');break;
    }
    case 'geometry-39':{
      const h=152,R=h*pick(9/12,10/20),t=pick(8/12,6/20),A=[160,22],O=[160,174];
      const L=move(O,-R,0),B=move(O,R,0),C=along(A,O,t),P=along(A,L,t),Q=along(A,B,t);
      art=line([A,L,B,A])+line([A,O],'guide')+line([move(P,0,h*(1-t)),P,Q,move(Q,0,h*(1-t))],'accent')+
        mark(O,A,B)+mark(C,A,Q)+mark(P,Q,move(P,0,h*(1-t)))+mark(Q,P,move(Q,0,h*(1-t)))+
        label(mid(O,B),pick(9,10),0,20)+label(mid(Q,move(Q,0,h*(1-t))),pick(4,'?'),-12,3)+
        label(mid(C,Q),pick('r',3),i?4:0,-11)+label([39,35],pick('H = 12','H = 20'));
      note='Осевое сечение конуса и вписанного цилиндра';break;
    }
    default:return '';
  }
  return '<figure class="scheme"><svg viewBox="0 0 320 210" role="img" aria-label="'+esc(note)+'">'+art+'</svg><figcaption>'+esc(note)+'</figcaption></figure>';
}
function practiceStep(s){
  if(!local||!companions[s.id]||!checkpoints[s.id])return '';
  if(!quick)return button('short','По учебнику · проверить один шаг','lesson');
  const [problem,,hint,solution]=checkpoints[s.id][quick.index];
  const finished=quick.solved||quick.revealed;
  const drawing=(quick.hint||finished)?stepDrawing(s.id,quick.index):'';
  const detail=(quick.hint&&!finished?'<p class="quick-hint" id="clue">'+esc(hint)+'</p>':'')+drawing;
  const prompt='<h3 id="quicktitle" tabindex="-1">Один шаг · '+(quick.index+1)+' из 2</h3>'+
    '<p id="quickproblem">'+esc(problem)+'</p>';
  const form='<form id="quickform" novalidate><label for="quickvalue">Ответ целым числом</label>'+
    '<div class="actions"><input id="quickvalue" aria-describedby="quickproblem quickmsg'+(quick.hint?' clue':'')+'" type="text" inputmode="numeric" autocomplete="off" maxlength="24" value="'+esc(quick.value)+'">'+
    '<button type="button" class="sign" data-act="sign" aria-label="Сменить знак">±</button>'+
    '<button type="submit" class="primary">Проверить шаг</button></div></form>';
  const status='<p id="quickmsg" tabindex="-1" role="status">'+esc(quick.message)+'</p>';
  const controls=finished?'<p>'+esc(solution)+'</p>':'<div class="actions">'+
    (quick.hint?button('explain','Разобрать шаг'):button('clue','Подсказка к шагу'))+'</div>';
  return '<section class="book-panel step" aria-labelledby="quicktitle">'+prompt+
    (finished?'':form)+status+detail+controls+
    '<div class="actions">'+button('other','Другие данные')+button('closeStep','К своей задаче')+'</div>'+
    '<div class="book-ref">'+bookInfo(s)+'</div><small>Проверяем только этот шаг. Зачёта за основную задачу здесь нет.</small></section>';
}
function checkStep(e){
  e.preventDefault();
  if(!quick||quick.solved||quick.revealed||!current)return;
  const expected=checkpoints[current.s.id][quick.index][1];
  quick.value=id('quickvalue').value;
  const value=quick.value.trim().replace(/^−/,'-');
  if(!/^[+-]?\d+$/.test(value)){
    quick.message='Нужно целое число без единиц измерения. Для отрицательного числа поставь минус.';
  }else if(Number(value)===expected){
    quick.solved=true;
    quick.message='Верно! Твой ответ '+value+'. '+(quick.hint?'Теперь попробуй на других данных.':'Объясни свой шаг.');
  }else{
    const typical=window.practiceMistakes?.[current.s.id]?.[quick.index];
    quick.message=typical&&Number(value)===typical[0]?typical[1]:
      Number(value)===-expected?'Проверь знак. Подставь своё число в условие и сравни с тем, что требуется найти.':
      quick.hint?'Пока не получилось. Проверь вычисления или открой разбор шага.':'Пока не получилось. Вот с чего начать.';
    quick.hint=true;
  }
  update(quick.solved?'quickmsg':'quickvalue');
  if(!quick.solved)id('quickvalue').select?.();
}
function assessment(){
  if(!local||!state.solution||record.parts)return '';
  const key=state.key, eligible=comparing===key;
  const message=eligible?'Совпали и ответ, и объяснение?':progress[key]==='ok'?
    'Самостоятельное решение уже отмечено.':'Это разбор. Для самостоятельной пробы возьми другую задачу.';
  return '<div class="line"><h3 id="result" tabindex="-1">'+message+'</h3><div class="actions">'+
    (eligible?button('ok','Да, решил самостоятельно','primary'):'')+
    (!progress[key]?button('retry','Хочу повторить'):'')+'</div>'+
    '<small>Самооценка по решению в тетради или черновике. Текст решения автоматически не проверяется.</small></div>';
}
function draw(){
  const {s,r,i,data}=current, {key,from,step,hint,solution}=state, section=part(), lesson=!!record.parts;
  const idx=s.keys.indexOf(key),setAt=packet.indexOf(key),keys=setAt>=0?packet:s.keys.slice(0,10);
  const next=keys[(keys.indexOf(key)+1)%keys.length];
  const support=s.keys.slice(10).find(k=>k.endsWith('repair'))||s.keys[10];
  const ret=from&&s.keys.includes(from)?from:'';
  const problem=lesson?'<details '+(step===0?'open':'')+'><summary>О чём урок</summary>'+text(record.intro)+'</details><div class="row">'+record.parts.map((_,n)=>button('part-'+n,n===3?'4. Самопроверка':String(n+1),n===step?'active':'')).join('')+'</div>':'';
  const help=lesson?'':btn(query(support,key,ret),'Разобрать на мини-уроке','lesson');
  const restore=ret?btn(query(ret,origin),'Вернуться к исходной задаче','primary'):'';
  const review=local&&!lesson&&seen(key), eligible=local&&!lesson&&!review&&!progress[key]&&!solution;
  const transfer=local&&(lesson?step===3:review&&!comparing);
  const actions=lesson?(step<3?button('part-'+(step+1),'К заданию '+(step+2)+' →','primary'):
    (local?'':btn(query(ret?s.keys[(s.keys.indexOf(ret)+1)%10]:s.keys[0],ret),'Решить похожую задачу →','primary'))):
    (!ret&&keys.length>1&&(!transfer||setAt>=0)?btn(query(next),setAt===packet.length-1&&setAt>=0?'К началу работы':'Следующая задача →',transfer?'':'primary'):'');
  const self=assessment();
  const cue=eligible?'<p class="cue">Сначала реши в тетради или черновике. Для самопроверки без помощи нажми «Решение готово» до открытия подсказок.</p>':
    (review&&!solution?'<p class="cue">'+(progress[key]==='ok'?'Самостоятельное решение уже отмечено.':'Это знакомая задача. Для самостоятельной пробы выбери другую.')+'</p>':'');
  main.innerHTML=trail(current,true)+
    (setAt>=0?'<div class="row"><strong>Моя работа</strong>'+packet.map((k,j)=>btn(query(k),stat(k)+(j+1),k===key?'active':'')).join('')+'</div>':'')+
    '<div class="columns"><article class="panel"><div class="split"><p class="eyebrow">'+esc(record.format)+' · '+(lesson?'задание '+(step+1)+' из 4':(idx+1)+' из 10')+'</p><small>'+grade(s.grade)+'</small></div>'+
    '<h1>'+esc(record.title)+'</h1>'+problem+text(section.problem)+
    '<details class="private noprint" id="draftbox"><summary>Мой черновик</summary><textarea id="draft" maxlength="4000" aria-label="Моё решение" placeholder="Запиши решение здесь или реши в тетради."></textarea><small>Черновик остаётся на этом устройстве.</small></details>'+
    cue+(local&&progress[key]==='retry'?button('forgetRetry','Убрать из повторения'):'')+
    '<div class="actions">'+(eligible?button('compare','Решение готово · сверить','primary'):'')+button('hint',hint?'Скрыть подсказку':'Подсказка')+help+'</div>'+
    (hint?'<div class="help" id="help"><h3>С чего начать</h3>'+text(section.hint)+'</div>':'')+
    (!lesson?section.steps.slice(0,step).map((v,n)=>'<div class="callout" id="step-'+(n+1)+'" tabindex="-1"><h3>Шаг '+(n+1)+'</h3>'+text(v)+'</div>').join(''):'')+
    (local&&!lesson?'<div class="actions">'+practiceStep(s)+'</div>':'')+
    '<div class="actions">'+(!lesson&&!solution&&step<section.steps.length?button('step',step?'Следующий шаг':'Решение по шагам'):'')+button('solution',solution?'Скрыть ответ':eligible?'Показать ответ с разбором':'Сверить ответ',solution||eligible?'':'primary')+'</div>'+
    (solution?'<div class="answer" id="answer"><h3>Ответ</h3>'+text(section.answer)+'</div><details><summary>Проверка и пояснение</summary>'+(lesson?text(section.steps[0]):'')+text(section.check)+'</details>'+(!lesson?'<details><summary>Типичная ошибка</summary>'+text(record.mistake)+'</details>':'')+self:'')+
    (transfer?'<div class="actions">'+alternate()+'</div>':'')+
    '<div class="actions">'+restore+actions+'</div>'+
    (!local&&!lesson&&solution&&!ret?'<div class="actions">'+btn(query(s.keys[(idx+1)%10],key),'Ещё пример по этому навыку')+'</div>':'')+
    '<details class="private noprint" id="teacher" '+(teacherOpen?'open':'')+'><summary id="teacherLabel">Учителю · вопросы и разбор</summary>'+text(record.question)+(lesson?text(record.mistake):'')+'</details></article>'+
    '<aside><section class="panel private"><h3>Вместе с учителем</h3><div class="actions">'+btn(board.url(key),'Открыть на доске')+button('copy',packet.length?'Ссылка на работу':'Ссылка на задание')+button('print','Печать')+'</div></section>'+
    '<section class="panel"><h3>Мини-уроки</h3><div class="action-list">'+s.keys.slice(10).map(k=>link(query(k,lesson?ret:key,lesson?origin:ret),stat(k)+data[k].title,k===key?'active':'')).join('')+'</div><div class="line"><h3>Задачи по теме</h3><div class="action-list">'+s.keys.slice(0,10).map((k,n)=>link(query(k),stat(k)+(n+1)+'. '+data[k].format,k===key?'active':'')).join('')+'</div></div></section></aside></div>'+
    tags(s);
  if(local){
    const note=get(draftId(),'');id('draft').value=note;
    if(note)id('draftbox').open=true;
    id('draft').oninput=e=>put(draftId(),e.target.value);
    if(quick&&!quick.solved&&!quick.revealed){
      id('quickform').onsubmit=checkStep;
      id('quickvalue').oninput=e=>{quick.value=e.target.value};
    }
    const teacher=id('teacher');
    teacher.ontoggle=()=>{
      if(!teacher.open){teacherOpen=false;return}
      if(teacherOpen||state.key!==key||!record||teacher!==id('teacher'))return;
      teacherOpen=true;
      if(!lesson){expose();update('teacherLabel')}
    };
    put('last',key);put('lastContext',{key,from,origin,set:packet.join(',')});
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
  comparing='';quick=null;teacherOpen=false;origin='';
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
      if(local&&record.parts&&state.from){
        expose(state.from);
        const first=p.get('origin');
        if(first!==state.from&&s.keys.slice(0,10).includes(first))origin=first;
      }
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
  if(action==='reset'){id('find').value='';id('grade').value='';id('book').value='';id('find').oninput();return}
  if(action==='reload'){location.reload();return}
  if(action==='assign'||action==='paper'){
    const sel=selected();if(!sel.length)return;
    if(action==='paper')return worksheet(sel);
    const url='/praktika/?task='+sel[0]+'&set='+sel.join(',');
    void copy(new URL(url,location.origin).href);void navigate(url);return;
  }
  if(!record)return;
  if(action==='copy')return void copy(new URL('/praktika/'+query(state.key,state.from,origin),location.origin).href);
  if(action==='print')return worksheet([state.key]);
  if(local&&!record.parts){
    if(action==='forgetRetry'&&progress[state.key]==='retry'){
      saveResult(action);update('hint');say('Убрано из повторения.');return;
    }
    if(action==='short'&&checkpoints[current.s.id]){
      expose();beginStep(0);update('quicktitle');return;
    }
    if(quick){
      if(action==='closeStep'){quick=null;update('short');return}
      if(action==='other'){beginStep(1-quick.index);update('quicktitle');return}
      if(action==='sign'&&!quick.solved&&!quick.revealed){
        const field=id('quickvalue');
        field.value=quick.value=/^[-−]/.test(field.value)?field.value.slice(1):'-'+field.value.replace(/^\+/,'');
        field.focus();return;
      }
      if(action==='clue'){quick.hint=true;update('clue');return}
      if(action==='explain'){quick.revealed=true;quick.message='Разбор шага';update('quickmsg');return}
    }
    if(action==='compare'&&!state.solution&&!seen(state.key)&&!progress[state.key]){
      expose();comparing=state.key;state.solution=true;update('answer');return;
    }
  }
  if(action==='hint'){expose();state.hint=!state.hint;update(state.hint?'help':'hint')}
  if(action==='step'&&!record.parts){expose();state.step=Math.min(record.steps.length,state.step+1);update('step-'+state.step)}
  if(action==='solution'){expose();state.solution=!state.solution;update(state.solution?'answer':'solution')}
  if(action.startsWith('part-')&&record.parts){
    const n=Number(action.slice(-1));if(!record.parts[n])return;
    state.step=n;state.hint=false;state.solution=false;
    put('part.'+state.key,n);draw();top();board.notify();
  }
  if((action==='ok'||action==='retry')&&local&&state.solution&&!record.parts){
    if(action==='ok'&&(comparing!==state.key||state.hint||state.step||quick||teacherOpen||id('teacher').open))return;
    if(action==='retry'&&progress[state.key]==='ok')return;
    comparing='';saveResult(action);
    update('result');say(temporary?'Отмечено временно. Хранилище недоступно.':action==='ok'?'Самооценка сохранена.':'Задание добавлено в повторение.');
  }
});
if(local)window.addEventListener('storage',e=>{
  if(!e.key?.startsWith(storeKey))return;
  const name=e.key.slice(storeKey.length);
  buffer.delete(name);
  if(name==='results')progress=latestResults();
  if(!record||loading)return;
  if((name==='seen.'+state.key&&e.newValue==='true')||(name==='results'&&progress[state.key])){
    comparing='';draw();
  }
});
window.addEventListener('popstate',()=>{void display(null,true)});
void display().then(()=>board.bind(()=>loading?null:({...state}),s=>display(s)));
})();
