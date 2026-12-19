(function(root){
'use strict';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>String(s).toLowerCase().replace(/ё/g,'е').trim().replace(/\s+/g,' ');
const numeric=s=>{
  const m=String(s).trim().replace(/−/g,'-').replace(/,/g,'.').match(/^([+-]?(?:\d+(?:\.\d+)?|\.\d+))(?:\s*\/\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+)))?$/);
  if(!m)return null;
  const v=Number(m[1])/Number(m[2]||1);
  return Number.isFinite(v)?v:null;
};
const near=(x,y)=>Math.abs(x-y)<1e-8;
const keyOf=t=>t.n<100?'§ '+t.n:'Дополнение';
function makeBook(data){
  const topics=data.lessons,byId=new Map(topics.map(l=>[l.n,l]));
  const sources=new Map([...topics,...data.extra||[]].filter(s=>s.source).map(s=>[s.source,s]));
  const problems=new Map(),perTopic=new Map();
  for(const t of topics){
    const r=data.index[t.n],items=[];
    if(r)for(let i=1;i<=r.last;i++){
      if(r.gaps?.includes(i))continue;
      const source=t.n+'.'+i;
      const at=sets=>sets.reduce((p,[a,b])=>i>=a?b:p,null);
      const item={source,t,page:at(r.pages),tip:at(r.tips),example:sources.get(source)};
      problems.set(source,item);items.push(item);
    }
    perTopic.set(t.n,items);
  }
  const examples=t=>perTopic.get(t.n).filter(x=>x.example);
  function find(raw){
    const q=norm(raw).replace(/^(?:№|номер|упр\.?|упражнение|задача)\s*/,'');
    const number=q.match(/^(\d+)\s*[.,]\s*(\d*)$/);
    const page=q.match(/^(?:с\.?|стр\.?|страница)\s*(\d+)$/);
    const section=q.match(/^(?:§|параграф)?\s*(\d+)$/);
    if(number&&number[2]){
      const v=+number[1]+'.'+(+number[2]);
      return {items:problems.has(v)?[problems.get(v)]:[],topics:[],gap:data.index[+number[1]]?.gaps?.includes(+number[2])};
    }
    if(page&&+page[1]===175&&data.slug==='11-base')return {items:[],topics:[],gap:true};
    if(page)return {items:[...problems.values()].filter(x=>x.page===+page[1]),topics:topics.filter(t=>t.page===+page[1])};
    if(number||section){
      const n=+(number||section)[1],t=byId.get(n);
      return {items:perTopic.get(n)||[],topics:t?[t]:[]};
    }
    const words=q.split(' ');
    return {topics:topics.filter(t=>words.every(w=>norm([t.title,t.goal,t.chapter,t.idea,t.formula].join(' ')).includes(w))),items:[]};
  }
  return {topics,byId,problems,perTopic,find,examples};
}
if(typeof module!=='undefined'){module.exports={numeric,makeBook,near};return;}
const $=s=>document.querySelector(s),main=$('#lesson');
// The hash identifies the learner's exercise. A skip link must not replace it.
$('.skip').addEventListener('click',e=>{
  e.preventDefault();
  const target=main.querySelector('.paper')||main.querySelector('[data-do=find]')||main;
  if(target===main)main.tabIndex=-1;
  target.focus({preventScroll:true});
  target.scrollIntoView({block:'start'});
});
const arrow='<span aria-hidden="true">→</span>';
const action=(a,s,cls='')=>'<button type="button" class="'+cls+'" data-do="'+a+'">'+s+'</button>';
const go=(path,s,cls='')=>'<a class="'+cls+'" href="#'+path+'">'+s+'</a>';
const drawTitle=s=>'<h2>'+esc(s)+'</h2>';
const linkFor=t=>t.source||'topic/'+t.n;

const {drawing,defs,labs}=root.MerzlyakLabs;
function start(data){
  const sceneFor=root.Merz10Scenes||root.Merz11BaseScenes||root.Merz11AdvancedScenes;
  let viewer=null,figure=null;
  const {topics,byId,problems,perTopic,find,examples}=makeBook(data);
  const grade=data.slug.split('-')[0],level=data.slug.endsWith('base')?'Базовый':'Углублённый';
  const prefix='mathExam.merzlyak.'+data.slug+'.v1.';
  let local=true,attempt={},memory=new Map(),t,mode,key,item,part,current,pose;
  const record=id=>{
    if(!local)return memory.get(id)||{};
    try{
      const o=JSON.parse(localStorage.getItem(prefix+id)||'{}');
      return o&&typeof o==='object'&&!Array.isArray(o)?o:{};
    }catch{return memory.get(id)||{};}
  };
  function store(id,state){
    memory.set(id,state);
    if(local)try{localStorage.setItem(prefix+id,JSON.stringify(state));}
    catch{local=false;}
    const warning=$('#no-save');
    if(warning)warning.hidden=local;
  }
  function save(patch){
    attempt={...attempt,...patch};store(key,attempt);
    store('resume',{path:current,topic:t.n});
  }
  const score=n=>[0,1].map(i=>{
    const r=record('try/'+n+'/'+i);
    return r.earned?'first':r.result;
  });
  const success=n=>score(n).filter(r=>r==='first').length;
  const fmtState=r=>({__proto__:null,first:'Самостоятельно',repeat:'Повторное решение',retry:'После исправления',shown:'Разбор просмотрен',help:'С помощью'})[r]||'';
  const tag=(s,cls='')=>'<span class="tag '+cls+'">'+esc(s)+'</span>';
  const side=(html,cl='')=>'<aside class="panel aside '+cl+'">'+html+'</aside>';
  const frame=(inside,extra)=>'<div class="spread"><section class="panel sheet">'+inside+'</section>'+extra+'</div>';
  const category=kind=>'<p class="eyebrow">'+kind+'</p>';
  function note(){
    return '<label class="scratch" for="note">Мой ход решения</label><textarea id="note" maxlength="4000" rows="3" placeholder="Запиши построение, формулу или обоснование…">'+esc(attempt.note||'')+'</textarea><small id="note-state">'+(attempt.note?(local?'Сохранено в этом браузере':'Запись до закрытия страницы'):'Здесь можно оставить черновик')+'</small>';
  }
  function helper(includeExamples=true){
    let more=includeExamples?examples(t).filter(e=>e.source!==current):[];
    return side(category('Опора · '+keyOf(t))+drawTitle(t.title)+
      '<details class="pad"><summary>Вспомнить правило</summary><p>'+esc(t.idea)+'</p><div class="formula">'+esc(t.formula)+'</div></details>'+
      (more.length?'<div class="side-list"><h3>С разбором по шагам</h3>'+more.map(e=>go(e.source,'№ '+e.source+' · с. '+e.page+arrow)).join('')+'</div>':'')+
      go('lab/'+t.n,'Опыт с моделью '+arrow,'text-link')+
      (t.n<100?go('list/'+t.n,'Все упражнения параграфа '+arrow,'text-link'):''));
  }
  function choices(values,id='pick'){
    const flip=[...data.slug+key].reduce((n,c)=>n+c.charCodeAt(0),0)%2;
    return '<div class="answers">'+(flip?[1,0]:[0,1]).map((i,j)=>
      '<button class="option" type="button" data-do="'+id+i+'"><span aria-hidden="true">'+(j?'Б':'А')+'</span><span>'+esc(values[i])+'</span></button>').join('')+'</div>';
  }
  const feedback=(s,cl='')=>'<div class="notice '+cl+'" role="status">'+esc(s)+'</div>';
  const steps=lines=>'<ol class="steps">'+lines.map(line=>'<li>'+esc(line)+'</li>').join('')+'</ol>';
  function conclusion(m){
    const right=attempt.forecast==='yes';
    return feedback((right?'Верно. ':'Проверь вывод. '+m.yes+'. ')+m.explain,right?'ok':'warm');
  }
  function prompt(t){
    const kind=t.model,m=labs[kind];
    const start=m.start;
    const done=attempt.forecast==='yes'||attempt.forecast==='no';
    const value=done&&Number.isFinite(attempt.value)?Math.min(m.max,Math.max(m.min,attempt.value)):start;
    pose={kind,t:value,yaw:Number.isFinite(attempt.yaw)?attempt.yaw:-33};
    const experiment=drawing(kind,value,pose.yaw);
    return '<div class="spread experiment"><section class="model panel" aria-label="Исследование модели">'+
      '<div class="model-top"><span class="mini"><span class="live"></span> Модель</span>'+
      (experiment.flat?'':action('reset','Исходный вид','reset'))+'</div>'+
      '<svg class="scene" viewBox="0 0 440 302" role="img" aria-label="'+esc(m.title)+'" '+(experiment.flat?'':'tabindex="0" aria-describedby="spin-note"')+'>'+defs+'<g class="geo"></g></svg>'+
      (!experiment.flat?'<div class="spin"><button type="button" data-do="left" aria-label="Повернуть влево">↶</button><span id="spin-note">Вращай пальцем или стрелками</span><button type="button" data-do="right" aria-label="Повернуть вправо">↷</button></div>':'')+
      '<div class="adjust"><div class="flex"><label for="slider">'+esc(m.param)+'</label><output for="slider" id="value"></output></div>'+
      '<input type="range" id="slider" min="'+m.min+'" max="'+m.max+'" step="'+m.step+'" value="'+value+'" '+(done?'':'disabled')+'>'+
      '<div class="ends"><span>'+String(m.min).replace('.',',')+'</span><span>'+(done?'Меняй и наблюдай':'Сначала выбери прогноз')+'</span><span>'+String(m.max).replace('.',',')+'</span></div>'+
      (done?'<div id="observe" aria-live="polite"></div>':'')+'</div></section>'+
      '<section class="panel sheet forecast">'+category('Опыт · '+keyOf(t))+drawTitle(m.title)+
      '<p class="question">'+esc(m.ask)+'</p>'+
      (!done?choices([m.yes,m.no],'predict'):
        '<div class="result" role="status"><small>Твой прогноз</small><strong>'+esc(attempt.forecast==='yes'?m.yes:m.no)+'</strong></div>'+
        '<div id="conclusion">'+(attempt.checked?conclusion(m):'<p class="move">Проверь прогноз на модели с помощью ползунка.</p>')+'</div>'+
        action('again','Повторить опыт','bare'))+
      '<div class="actions">'+go(linkFor(t),(t.source?'К задаче № '+t.source:'К примеру')+' '+arrow,'primary')+
      (t.n<100?go('list/'+t.n,'Другой номер','quiet'):'')+'</div></section></div>'+
      '<div class="study"><div>'+category('В учебнике · с. '+t.page)+drawTitle(t.title)+'<p>'+esc(t.idea)+'</p><p class="goal"><strong>В задаче</strong> · '+esc(t.goal)+'</p></div><div class="formula">'+esc(t.formula)+'</div></div>';
  }
  function paint(){
    const m=labs[pose.kind],r=drawing(pose.kind,pose.t,pose.yaw);
    $('.geo').innerHTML=r.svg;
    $('.scene').setAttribute('aria-label',m.title+'. '+m.param+' '+String(pose.t).replace('.',',')+(attempt.moved?'. '+r.reading:''));
    $('#value').textContent=String(pose.t).replace('.',',')+(/угол|наклон/i.test(m.param)?'°':'');
    if($('#observe'))$('#observe').innerHTML=(!attempt.checked?'<p id="aim" class="move">'+esc(m.instruction)+'</p>':'')+
      (attempt.moved?'<div id="reading"><strong>'+esc(r.reading)+'</strong><p>'+esc(r.reason)+'</p></div>':'');
    if($('#aim'))$('#slider').setAttribute('aria-describedby','aim');
    else $('#slider').removeAttribute('aria-describedby');
  }
  function rotate(d){
    if(!pose)return;
    pose.yaw=(pose.yaw+d)%360;
    paint();
  }
  function controls(){
    paint();
    const svg=$('.scene'),slider=$('#slider');
    slider.oninput=()=>{
      pose.t=+slider.value;
      const m=labs[pose.kind],reached=near(pose.t,m.target)&&!attempt.checked;
      save({value:pose.t,moved:true,checked:attempt.checked||reached});
      if(reached)$('#conclusion').innerHTML=conclusion(m);
      paint();
    };
    if(!svg.hasAttribute('tabindex'))return;
    let drag=null;
    svg.onpointerdown=e=>{drag=e.clientX;svg.setPointerCapture(e.pointerId);};
    svg.onpointermove=e=>{
      if(drag===null||!svg.hasPointerCapture(e.pointerId))return;
      rotate((e.clientX-drag)*.6);drag=e.clientX;
    };
    svg.onpointerup=svg.onpointercancel=()=>{drag=null;save({yaw:pose.yaw});};
    svg.onkeydown=e=>{
      if(['ArrowLeft','ArrowRight'].includes(e.key)){
        e.preventDefault();rotate(e.key==='ArrowLeft'?-10:10);save({yaw:pose.yaw});
      }
    };
  }
  function practice(){
    const path='try/'+t.n+'/';
    const pending=[0,1].find(i=>!fmtState(record(path+i).result));
    return {path:path+(pending??0),label:pending===undefined?'Результаты по теме':'Самопроверка по теме'};
  }
  // Two tasks belong to the topic. The exercise and its optional worked example
  // remain separate destinations, even when the learner resumes on task two.
  function practiceSource(){
    const from=problems.get(record('practice/'+t.n).source);
    return from?.t===t?from:null;
  }
  function guided(example){
    figure=example.source&&sceneFor?.(example.source);
    const built=attempt.correct===true;
    const shown=built?Math.max(0,Math.min(example.steps.length,Number(attempt.shown)||0)):0;
    const end=shown===example.steps.length;
    const header=category((example.source?'№ '+example.source:'Пример')+' · с. '+(item?.page||t.page))+
      drawTitle(example.source?(item&&t.source===example.source?'Задача из параграфа':'Разбор № '+example.source):'Попробуй решить')+
      '<p class="question">'+esc(example.problem)+'</p>';
    const diagram=figure?'<div class="bound"><div id="diagram" class="task-scene"></div>'+
        (shown?'<div class="scene-steps">'+Array.from({length:shown+1},(_,i)=>'<button type="button" aria-pressed="'+(i===(attempt.diagram??shown))+'" data-view="'+i+'">'+(i?'Шаг '+i:'Дано')+'</button>').join('')+'</div>':'')+(shown?action('read-step','Вернуться к объяснению ↓','bare jump'):'')+'</div>':'';
    const check=practice();
    const work='<h3>'+esc(example.ask)+'</h3>'+
      (!built?choices([example.right,example.wrong])+(attempt.error?feedback(example.why,'warm'):'')+
        (attempt.hint?feedback(example.hint):action('hint','Взять подсказку','bare')):
        feedback(example.right,'ok')+(shown?steps(example.steps.slice(0,shown)):'')+
        (shown&&figure?action('see-step','Посмотреть на чертеже ↑','bare jump'):'')+
        (end?'<div class="answer"><strong>Итог</strong> '+esc(example.answer)+'</div>':
          action('step',shown?'Следующий шаг · '+(shown+1)+' из '+example.steps.length:'Сверить первый шаг','primary')))+
      note()+'<div class="actions">'+go(check.path,check.label+' '+arrow,'primary')+
      (built||attempt.hint||attempt.error?action('again','Ещё раз','quiet'):'')+'</div>'+
      (returnTo(t)?go(returnTo(t),'Вернуться к № '+returnTo(t),'text-link'):'');
    return figure?'<section class="panel sheet paired"><div class="statement">'+header+'</div>'+diagram+
      '<div class="solution">'+work+'</div></section>'+helper():frame(header+work,helper());
  }
  function returnTo(t){
    const origin=record('origin/'+t.n).source;
    return problems.get(origin)?.t===t&&origin!==current?origin:null;
  }
  function companion(e){
    const check=practice();
    return frame(category('Упражнение · с. '+e.page)+drawTitle('№ '+e.source)+
      '<p class="question">Открой условие в своём учебнике. Что дано и какой факт нужно установить?</p>'+
      note()+(attempt.hint?feedback(e.tip):action('hint','Подсказка к № '+e.source,'primary'))+
      (attempt.hint?'<p>Добавь к записи, почему этот приём подходит к твоему условию.</p>':'')+
      '<div class="actions">'+go(linkFor(t),'Разобрать пример № '+t.source+' '+arrow,'quiet')+
      go(check.path,check.label,'quiet')+'</div>'+
      '<small>Здесь сохраняется твоя запись. Оценку за решение по записи сайт не ставит.</small>',helper());
  }
  // These prompts belong only to the first transfer exercise of each topic.
  // Read the submitted value and miss count already present in v1 records.
  function coachForExercise(){
    if(mode!=='try'||part!==0)return '';
    if(data.slug==='10-advanced'&&t.n===3)return 'midpoints';
    if(data.slug==='11-base'&&t.n===13)return 'diameter';
    if(data.slug==='11-advanced'&&t.n===9)return 'height';
    return '';
  }
  function answerFeedback(num,why){
    if(attempt.issue==='format')return 'Запиши число, например 2,5 или 5/2. В знаменателе нужен ненулевой делитель.';
    const known=attempt.issue==='known',again=attempt.misses>1;
    const value=numeric(attempt.input);
    switch(coachForExercise()){
      case 'midpoints':
        if(attempt.misses>2)return 'Продолжай ломаную по граням при A до возвращения в начальную точку. Сколько отрезков ты прошёл, если каждую сторону считать один раз?';
        if(again)return 'Соедини середины AB и AC на грани ABC. По какой другой грани можно продолжить путь из середины AC? Найди на ней следующую отмеченную точку.';
        return known?'Для ещё одной стороны сечение должно пересечь грань BCD. Как расположены средние линии граней при A относительно рёбер BCD?':'Отметь середины рёбер. Какие из них можно соединить на грани ABC?';
      case 'diameter':
        if(known){
          if(attempt.misses>2)return 'Поместите центр сечения в нуль на числовой прямой. Концы диаметра одинаково удалены от нуля по разные стороны. Как найти расстояние между ними?';
          return again?'Обозначьте центр сечения буквой H, точку окружности буквой A. Продлите AH за H до окружности и обозначьте конец буквой B. Как по найденному AH получить AB?':why;
        }
        if(near(value,144))return again?'В каких единицах измеряется квадрат радиуса? Как перейти к сантиметрам, а затем найти диаметр?':'Получился квадрат радиуса сечения. Как восстановить длину радиуса?';
        return again?'Пусть O — центр сферы, H — центр сечения, A — точка его окружности. Где в треугольнике OHA прямой угол? Как найти AH по OA и OH?':'Радиус сферы и расстояние до плоскости известны. Что будет гипотенузой при вычислении радиуса сечения?';
      case 'height':
        if(near(value,4))return again?'При вычитании длин получается их разность. Образующая в половине осевого сечения служит гипотенузой. Что нужно возвести в квадрат перед вычитанием?':'Так получится, если из образующей вычесть радиус основания. Лежат ли эти отрезки на одной прямой?';
        if(near(value,64))return again?'Длина высоты положительна. Какое положительное число в квадрате даст твой результат?':'Найден квадрат высоты. Как перейти от квадратных сантиметров к длине?';
        if(known){
          if(attempt.misses>2)return 'Обозначь высоту через h, радиус основания через r, образующую через ℓ. Как выразить h² из равенства h² + r² = ℓ²?';
          return again?'Радиус основания уже найден. Проведи высоту в осевом сечении. Какой отрезок стал гипотенузой и какой катет ещё нужно найти?':why;
        }
        return again?'Сравни длину дуги сектора с длиной окружности основания. Как найти радиус основания по доле полного оборота?':'После сворачивания сектора чем становятся его радиус и его дуга?';
      default:
        return known||!num?why:'Перечитай, какую величину ищем. Проверь подстановку и единицы. Сверься с правилом справа или под задачей.';
    }
  }
  function checkPage(){
    const source=practiceSource(),origin=returnTo(t);
    const back=source?.source||origin;
    const [task,answer,explain,other,why]=t.transfer[part],num=typeof answer==='number';
    const result=attempt.result,finished=!!fmtState(result),next=1-part;
    const form='<form id="answer-form"><label for="number">Ответ числом</label><div class="pair"><input id="number" type="text" autocomplete="off" maxlength="70" placeholder="Число или дробь" value="'+esc(attempt.input||'')+'"><button class="primary">Проверить</button></div></form>';
    const title='Задача '+(part+1)+' из 2';
    const tryAgain=result!=='first';
    const shown=finished?'<p>'+tag(fmtState(result),tryAgain?'amber':'')+'</p>'+feedback(explain,result==='shown'?'':'ok'):
      ((num?form:choices([answer,other]))+(attempt.issue?feedback(answerFeedback(num,why),'warm'):'')+
      '<div class="actions">'+(attempt.hint?'':action('hint','Вспомнить правило','quiet'))+(attempt.misses?action('reveal','Разобрать решение','quiet'):'')+'</div>');
    const progress=score(t.n);
    const openRule=attempt.hint&&!finished;
    return frame(category('Самопроверка по теме · '+keyOf(t))+drawTitle(title)+
      (back?go(back,'Вернуться к № '+back,'text-link'):'')+
      '<p class="question">'+esc(task)+'</p>'+shown+
      (openRule?feedback(t.idea+' '+t.formula):'')+
      (finished?'<div class="actions">'+(progress[next]&&topics[topics.indexOf(t)+1]?go(linkFor(topics[topics.indexOf(t)+1]),'Следующая тема '+arrow,'primary'):go('try/'+t.n+'/'+next,(progress[next]?'Открыть задачу ':'Решить задачу ')+(next+1)+' '+arrow,'primary'))+
       action('again','Повторить','quiet')+'</div>':'')+
      '<details class="pad"><summary>Черновик</summary>'+note()+'</details>',
      side(category('Самостоятельная работа')+drawTitle(t.title)+'<p>Сначала попробуй без опоры. Можно вернуться к разбору и проверить идею на второй задаче.</p>'+
      '<div class="side-list">'+progress.map((r,i)=>go('try/'+t.n+'/'+i,'Задача '+(i+1)+'<small>'+esc(fmtState(r)||(part===i?'Сейчас':'Открыть'))+'</small>',part===i?'current':'')).join('')+'</div>'+
      (origin&&origin!==back?go(origin,'К исходному № '+origin,'text-link'):'')+
      (back===linkFor(t)?'':go(linkFor(t),'Пример по теме '+arrow,'text-link'))+
      go('lab/'+t.n,'Опыт с моделью '+arrow,'text-link')));
  }
  function grid(items){
    return '<div class="numbers">'+items.map(e=>go(e.source,'<strong>'+e.source+'</strong><small>с. '+e.page+'</small>'+(e.example?'<span>Разбор</span>':''),
      e.example?'worked':record(e.source).note?'noted':'')).join('')+'</div>';
  }
  function topicRow(u){
    return go(linkFor(u),'<span class="serial">'+(u.n<100?'§ '+u.n:'✧')+'</span><span>'+esc(u.title)+'<small>с. '+u.page+(success(u.n)?' · самостоятельно '+success(u.n)+' из 2':'')+'</small></span>'+arrow,'entry');
  }
  const gapMessage='В доступном экземпляре нет страницы 175. Для № 22.95–22.106 пока нет проверенных подсказок.';
  function listing(){
    const list=perTopic.get(t.n);
    return '<section class="panel directory">'+category(keyOf(t)+' · с. '+t.page)+drawTitle(t.title)+
      (list.length?'<p>Выделенные номера открывают пошаговый разбор. Для остальных приготовь учебник. По номеру найдёшь страницу, подсказку и свой черновик.</p>'+
        (data.index[t.n].gaps?.length?feedback(gapMessage,'warm'):'')+grid(list):go(linkFor(t),'Перейти к примеру '+arrow,'primary'))+'</section>';
  }
  function index(){
    let chap='',s='';
    for(const u of topics){
      if(chap!==u.chapter){chap=u.chapter;s+='<h3>'+esc(chap)+'</h3>';}
      s+=topicRow(u);
    }
    return s;
  }
  function search(){
    const q=$('#lookup').value;
    const {items,topics:results,gap}=find(q);
    $('#find-list').innerHTML=!norm(q)?index():gap?feedback(gapMessage,'warm'):
      !items.length&&!results.length?'<p>Совпадений нет. Проверь класс и уровень. Для номера укажи обе части через точку.</p>':
      results.map(topicRow).join('')+(items.length?grid(items):'');
    $('#tally').textContent=q?'Найдено · '+(results.length+items.length):'Содержание';
  }
  const dialog=document.createElement('dialog');
  dialog.className='lookup';
  dialog.setAttribute('aria-labelledby','search-title');
  dialog.innerHTML='<form id="search"><div class="flex"><h2 id="search-title">По учебнику</h2><button type="button" data-do="close" aria-label="Закрыть">×</button></div>'+
    '<div class="pair"><input type="search" id="lookup" aria-label="Параграф, страница, номер или тема" placeholder="Например, 3.12, § 4, с. 25"><button class="primary">Найти</button></div>'+
    '<div class="flex"><span id="tally" class="mini" role="status"></span><button type="button" class="bare" data-do="clear">Все темы</button></div></form><div id="find-list"></div>';
  document.body.append(dialog);
  $('#search').onsubmit=e=>{
    e.preventDefault();search();
    const links=dialog.querySelectorAll('#find-list a');
    if(links.length===1)links[0].click();
    else if(links.length)links[0].focus();
  };
  $('#lookup').oninput=search;
  dialog.addEventListener('click',e=>{
    const btn=e.target.closest('[data-do]'),link=e.target.closest('a');
    if(link||btn?.dataset.do==='close')dialog.close();
    if(btn?.dataset.do==='clear'){$('#lookup').value='';search();$('#lookup').focus();}
  });
  function render(reset=false,focus=''){
    if(viewer){viewer.destroy();viewer=null;}
    figure=null;
    const n=t.n,i=topics.indexOf(t),prev=topics[i-1],next=topics[i+1];
    const status=topics.reduce((v,l)=>v+success(l.n),0),max=topics.length*2;
    const source=mode==='try'?practiceSource():item;
    const tabs=[['lab/'+n,'Опыт','lab'],[source?.example?source.source:linkFor(t),'Разбор','guided'],
      [mode==='try'?current:practice().path,'Задачи по теме','try']];
    if(n<100)tabs.push(['list/'+n,'Номера','list']);
    const resume=record('resume'),back=resume.path&&resume.path!==current&&byId.has(resume.topic)&&
      /^(?:(?:lab|topic|try|list)\/\d+(?:\/[01])?|\d+\.\d+)$/.test(resume.path);
    const menu='<div class="intro"><div><h1>Геометрия <span>· '+grade+' класс</span></h1><p>'+level+' уровень · Мерзляк</p></div>'+
      '<div class="tools">'+action('find','<svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg> Найти номер или тему','finder')+
      (back?go(resume.path,'Продолжить · '+keyOf(byId.get(resume.topic)),'resume'):'')+'</div></div>';
    const strip='<nav aria-label="Работа с темой" class="tabs">'+tabs.map(([path,name,type])=>'<a href="#'+path+'"'+((mode==='companion'?'list':mode)===type?' aria-current="page"':'')+'>'+name+'</a>').join('')+'</nav>';
    const stage=mode==='lab'?prompt(t):mode==='guided'?guided(item?.example||t):mode==='try'?checkPage():mode==='companion'?companion(item):listing();
    const field='<div class="next">'+(prev?go(linkFor(prev),'← '+keyOf(prev)):'<span></span>')+action('find','Оглавление','bare')+
      (next?go(linkFor(next),keyOf(next)+' →'):go(linkFor(topics[0]),'К началу →'))+'</div>';
    main.innerHTML=menu+'<div class="strip">'+strip+'<span class="count" title="Задачи, решённые верно с первой попытки без подсказки">Самостоятельно · '+status+' из '+max+'</span></div>'+
      '<div id="no-save" class="notice warm" '+(local?'hidden':'')+'>Браузер не сохраняет записи после закрытия страницы.</div>'+
      '<div class="paper" tabindex="-1">'+stage+'</div>'+field;
    if(figure){
      viewer=root.TaskSceneViewer.mount($('#diagram'),figure,{compactPreview:true,savedCamera:attempt.camera,
        onChange:camera=>save({camera})});
      const chosen=attempt.correct?Math.min(attempt.diagram??attempt.shown??0,attempt.shown||0):0;
      viewer.setView(chosen?String(chosen):'neutral');
    }
    if(mode==='lab')controls();
    root.StereoMath?.formatFractions($('.paper'));
    const form=$('#answer-form');
    if(form)form.onsubmit=e=>{e.preventDefault();submitNumber();};
    if(reset){
      $('.paper').focus({preventScroll:true});root.scrollTo(0,0);
    }else if(focus){
      const el=$(focus);
      if(el){
        if(!el.matches('input,button,a'))el.tabIndex=-1;
        el.focus({preventScroll:true});el.scrollIntoView({block:'nearest'});
      }
    }
  }
  function checkTransfer(correct,issue='known'){
    if(fmtState(attempt.result))return;
    const misses=(+attempt.misses||0)+1;
    save(correct?{result:attempt.seen?'repeat':attempt.hint?'help':attempt.misses?'retry':'first',issue:''}:{issue,misses});
    render(false,'.sheet .notice');
  }
  function submitNumber(){
    const raw=$('#number').value;
    const value=numeric(raw),q=t.transfer[part];
    if(value===null){
      save({input:raw,issue:'format'});render(false,'#number');return;
    }
    save({input:raw});
    checkTransfer(near(value,q[1]),near(value,q[3])?'known':'unknown');
  }
  main.addEventListener('input',e=>{
    if(e.target.id==='note'){
      save({note:e.target.value});
      $('#note-state').textContent=local?'Сохранено в этом браузере':'Запись до закрытия страницы';
    }
    if(e.target.id==='number'){
      // An edited draft is not a new submission, even after reloading the page.
      if(attempt.issue&&coachForExercise()){
        $('.sheet .notice.warm')?.remove();
        save({input:e.target.value,issue:''});
      }else save({input:e.target.value});
    }
  });
  main.addEventListener('click',e=>{
    if(item&&e.target.closest('.sheet a[href^="#try/"],.tabs a[href^="#try/"]')){
      store('practice/'+t.n,{source:item.source});
    }
    const view=e.target.closest('[data-view]');
    if(viewer&&view){
      const num=Number(view.dataset.view);
      if(num>=0&&num<=attempt.shown){
        viewer.setView(num?String(num):'neutral');
        save({diagram:num});
        for(const b of main.querySelectorAll('[data-view]'))b.setAttribute('aria-pressed',String(b===view));
      }
      return;
    }
    const btn=e.target.closest('[data-do]');
    if(!btn)return;
    const a=btn.dataset.do;
    if(a==='find'){
      $('#lookup').value='';search();dialog.showModal();dialog.scrollTop=0;$('#lookup').focus();return;
    }
    if(a==='see-step'||a==='read-step'){
      if(a==='see-step')$('[data-view="'+attempt.shown+'"]')?.click();
      const dest=$(a==='see-step'?'#diagram':'.steps li:last-child');
      dest.tabIndex=-1;dest.focus({preventScroll:true});dest.scrollIntoView({block:'start'});return;
    }
    if(a==='again'){
      const retained=mode==='try'?{earned:attempt.earned===true||attempt.result==='first',seen:!!(attempt.result||attempt.misses||attempt.hint||attempt.seen)}:{};
      if(retained.seen)store('seen/'+key,{shown:true});
      attempt={note:attempt.note||'',...retained};save({});render(false,'.paper');return;
    }
    if(a==='hint'){
      save({hint:true});render(false,'.sheet .notice:not(.warm)');return;
    }
    if(mode==='try'){
      if(a==='reveal'&&attempt.misses){save({result:'shown'});render(false,'.sheet .notice');}
      if(a==='pick0'||a==='pick1')checkTransfer(a==='pick0');
    }else if(mode==='guided'){
      if(a==='pick0'||a==='pick1'){
        save(a==='pick0'?{correct:true}:{error:true});render(false,'.sheet .notice');
      }
      if(a==='step'){
        const count=(Number(attempt.shown)||0)+1;
        save({shown:count,diagram:count});render(false,count===(item?.example||t).steps.length?'.answer':'.steps li:last-child');
      }
    }else if(mode==='lab'){
      if(a==='predict0'||a==='predict1'){
        save({forecast:a==='predict0'?'yes':'no'});render(false,'#slider');
      }
      if(a==='left'||a==='right'||a==='reset'){
        rotate(a==='reset'?-33-pose.yaw:a==='left'?-15:15);
        save({yaw:pose.yaw});
      }
    }
  });
  function navigate(first=false){
    if(viewer){viewer.destroy();viewer=null;}
    const path=(location.hash==='#lesson'?'':location.hash.slice(1))||'lab/'+data.featured;
    const [act,n,k]=path.split('/');
    current=path;item=problems.get(path);part=0;pose=null;
    if(item){
      t=item.t;mode=item.example?'guided':'companion';
      if(!item.example)store('origin/'+t.n,{source:path});
    }else if(byId.has(+n)&&/^(?:topic|lab|list)\/\d+$|^try\/\d+\/[01]$/.test(path)){
      t=byId.get(+n);mode=act==='topic'?'guided':act;part=+(k||0);
      if(act==='topic')current=linkFor(t);
    }else{
      main.innerHTML='<section class="panel nojs"><h1>Проверь номер</h1><p>'+(/^[0-9.]+$/.test(path)&&find(path).gap?gapMessage:'Этой ссылки нет в выбранном издании.')+'</p>'+action('find','Найти по учебнику','primary')+'</section>';return;
    }
    key=current;attempt=record(key);
    if(mode==='try'){
      // Remember when the model or the answer was used, including after a retry.
      if(!attempt.result&&record('seen/'+key).shown)attempt.seen=true;
    }

    document.title=(item?'№ '+item.source+' · ':'')+t.title+' · Мерзляк '+grade+' · '+level+' | MathExam';
    render(!first);
  }
  document.addEventListener('click',e=>{
    const a=e.target.closest('a[href^="#"]');
    if(a&&a.getAttribute('href')===location.hash&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey){
      e.preventDefault();navigate();
    }
    const editions=$('.editions');
    if(!editions.contains(e.target))editions.open=false;
  });
  document.addEventListener('keydown',e=>{if(e.key==='Escape')$('.editions').open=false;});
  root.addEventListener('hashchange',()=>navigate());
  navigate(true);
}
fetch(document.body.dataset.source).then(r=>{
  if(!r.ok)throw new Error('Failed to load course');
  return r.json();
}).then(start).catch(err=>{
  if($('#loading'))$('#loading').innerText='Интерактивная часть не загрузилась. Обнови страницу или читай разборы ниже.';
  console.error(err);
});
})(typeof window==='undefined'?globalThis:window);
