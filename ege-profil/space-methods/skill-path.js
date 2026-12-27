// Existing lesson IDs and the six published chapter routes are the source of truth.
(function(root){
'use strict';
const groups=[
 ['basis','Векторы и координаты','Выбери оси, задай точки и вырази один вектор через другие.',
  'v1 v2 v3 v4 v5 c1 c2 c3','b2404 b2402 b1903'],
 ['projection','Проекция и перпендикуляр','Проверь перпендикулярность двум пересекающимся прямым в плоскости.',
  'v7 v8 v10','b2506 b2303 b1902'],
 ['line-plane','Прямая и плоскость','Построй проекцию наклонной или найди нормаль. Разберись, где нужен синус.',
  'c5 c8 m6','b2605 b1905'],
 ['dihedral','Двугранный угол','Построй линейный угол или сравни нормали плоскостей.',
  'c9 m2 m7','b1908 b2503 b2601 b2602'],
 ['section-volume','Сечения и объёмы','Найди на каждой грани сторону сечения. Сравни площади оснований и высоты.',
  'v6 c4 c10 c12 m4 m5','b2501 b2502 b2504 b2505 b2401 b2403 b2301 b2302 b2305 b2306 b1906 b1907 b2604 b1901'],
 ['distance','Расстояние до плоскости','Докажи, что отрезок перпендикулярен плоскости, или используй её уравнение.',
  'c6 c7 m1','b2406 b2603 b2304'],
 ['coordinate-angle','Скрещивающиеся прямые','Сравни направления прямых. Для расстояния найди общий перпендикуляр.',
  'v9 c11 m3','b2405 b1904']
].map(([id,title,goal,lessons,exam])=>({id,title,goal,lessons:lessons.split(' '),exam:exam.split(' '),
 more:id==='basis'?'/ege-profil/start/#calm/2':'/ege-profil/part-two/index.html#lesson/p2-15-'+id}));
const byKey=new Map(groups.flatMap(g=>[...g.lessons,...g.exam].map(k=>[k,g])));
function create({items,data,read,nav,link,notation,rich,route,used}){
 const ui=root.MECoursePath;
 const group=k=>byKey.get(k);
 const title=k=>items.get(k).title;
 const complete=r=>!!(r?.credit||r?.prior);
 function entry(k){
  const x=items.get(k),bank=!!x.final,m=data(k).modes||{},learn=m.learn||{},p=bank?m.solo:m.transfer;
  const own=complete(p)||complete(m.later);
  const attempted=!!p?.done;
  const step=learn.step||0;
  const status=own?'Есть самостоятельный ответ':attempted?(p.assisted?'Решено с опорой':'Ответ исправлен'):
   learn.done?'Шаги разобраны':step?'Пройдено шагов '+step+' из '+x.steps.length:
   used(x)||learn.choice!=null?'Начато':bank?'Два пункта':x.steps.length+' шагов';
  return {title:title(k),href:route(x,bank?'solo':'learn'),status,complete:own,
   practice:bank?k:k+'/transfer',
   practiceTitle:bank?'По шагам':attempted?'Мой ответ':'Новая задача'};
 }
 function resume(){
  const last=read('last'),x=items.get(last?.[0]);
  if(!x||!(x.final?['learn','solo']:['learn','transfer','later']).includes(last[1]))return null;
  const mode=last[1],r=data(x.id).modes?.[mode];
  if(!r)return null;
  if(!r.done)return {href:route(x,mode),title:x.title,label:'Продолжить занятие'};
  if(mode==='learn'&&!x.final&&!data(x.id).modes?.transfer?.done)return {href:x.id+'/transfer',title:x.title,label:'Решить самостоятельно'};
  if(!group(x.id))return {href:'practice',title:x.title,label:'Другие задачи практикума'};
  const g=group(x.id),keys=[...g.lessons,...g.exam];
  const next=keys.slice(keys.indexOf(x.id)+1).find(k=>!entry(k).complete);
  if(next)return {href:entry(next).href,title:title(next),label:'Дальше по теме'};
  return {href:'skills/'+g.id,title:g.title,label:'Вернуться к теме'};
 }
 function show(main,key){
  const recent=resume();
  const active=groups.some(g=>g.id===key)?key:group(read('last')?.[0])?.id;
  main.innerHTML=`<p class="kicker">Стереометрия · №14</p><h1>Карта навыков</h1>
  <p class="lead">Выбери, что хочешь научиться делать. Счётчик показывает, в скольких темах ты дал верный ответ на новую задачу с первой попытки без помощи.</p>
  ${ui.map({groups,active,entry,resume:recent,link})}
  <p class="mini">Проверяется численный ответ. Обоснование покажи учителю. Записи сохраняются в этом браузере.</p>`;
  const select=main.querySelector('[data-skill-select]');
  select.onchange=()=>{location.hash='skills/'+select.value;};
 }
 function back(k,origin){
  const g=group(k);
  if(!g)return '';
  const from=items.get(origin);
  const ret=from&&from.id!==k?nav(from.id,'← Вернуться к задаче «'+from.title+'»','cp-back'):'';
  return `<div class="cp-crumb">${ret}${nav('skills/'+g.id,'Карта · '+g.title,'')}</div>`;
 }
 function repair(k,from){
  return nav(k+'/learn/'+from,'Вспомнить тему «'+title(k)+'» →','cp-revisit');
 }
 function follow(x){
  const g=group(x.id);
  if(!g)return '';
  const keys=[...g.lessons,...g.exam];
  const k=keys.slice(keys.indexOf(x.id)+1).find(t=>!entry(t).complete);
  return `<div class="cp-next">${nav('skills/'+g.id,'Карта · '+g.title,'')}${k?nav(entry(k).href,'Дальше по теме · '+title(k)+' →',''):''}</div>`;
 }
 function method(el,x,r,save,focus,restore,help){
  const choice=root.MESpaceChoices?.[x.id];
  if(!choice)return;
  ui.approach(el,{choice,initial:r.choice,format:notation,repair:k=>repair(k,x.id),help,restore,
   probe(host,index){
    const item=root.MESpaceProbes?.[x.id]?.[index];
    if(!item)return;
    const [question,answer,hint,why]=item;
    const form=document.createElement('form');
    form.className='cp-probe';
    form.innerHTML='<label>'+notation(question)+'<input type="text" maxlength="80" autocomplete="off"></label><button type="submit">Проверить ход</button><p role="status"></p>';
    host.append(form);
    const field=form.querySelector('input'),note=form.querySelector('p');
    const done=()=>{
     field.readOnly=true;form.querySelector('button').hidden=true;
     note.innerHTML='<b>Верно.</b> '+notation(why);
    };
    field.value=r.probes?.[index]||'';
    if(r.probePassed?.[index]&&MEMath.eq(field.value,answer))done();
    field.oninput=()=>{
     (r.probes||={})[index]=field.value;
     if(r.probePassed)delete r.probePassed[index];
     note.textContent='';save();
    };
    form.onsubmit=e=>{
     e.preventDefault();
     if(!Number.isFinite(MEMath.read(field.value)))note.textContent='Введи число или дробь.';
     else if(MEMath.eq(field.value,answer)){
      (r.probePassed||={})[index]=true;save();done();
     }
     else note.textContent=hint;
    };
    const caption=document.createElement('p');
    caption.className='mini';
    caption.innerHTML=index&&root.MEPaths14?.[x.id]?.[index]
      ?nav(x.id+'/path'+index,'Пройти этим способом →','btn primary')
      :'Дальше по шагам · '+notation(x.methods[0].title);
    host.append(caption);
   },
   choose(i,o){
    r.choice=i;
    if(r.firstChoice==null)r.firstChoice=i;
    save();
    focus(o.focus);
   }});
 }
 function solutions(x,r){
  if(x.pathIndex!=null)return null;
  const option=root.MESpaceChoices?.[x.id]?.options[r.choice];
  const preferred=option?.method;
  if(preferred==null)return null;
  const one=(m,i)=>`<div class="method"><h3>${i===preferred?'Твой способ · ':''}${notation(m.title)}</h3><p>${rich(m.text)}</p></div>`;
  return one(x.methods[preferred],preferred)+x.methods.map((m,i)=>i===preferred?'':`<details><summary>Сравнить · ${notation(m.title)}</summary>${one(m,i)}</details>`).join('');
 }
 return {show,back,follow,method,solutions,resume,replay:ui.replay};
}
root.MESpacePath={groups,create};
})(globalThis);
