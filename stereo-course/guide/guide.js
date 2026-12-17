(function(){
'use strict';
const P=window.StereoPaths,M=window.StereoPractice,units=window.StereoUnits;
if(!P||!M||!window.TaskSceneViewer||!Object.keys(P.names).every(k=>units?.[k]))return;
const $=s=>document.querySelector(s), work=$('#work'), store=M.memory();
const safe=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const button=(id,text,cls='')=>`<button type="button" data-do="${id}" class="${cls}">${text}</button>`;
const heading=s=>`<p class="kicker">${s}</p>`;
const steps=['Первый ход','Применение','Самостоятельно','Повторение'];
const groups={study:'Разобраться',books:'По учебнику',exam:'ЕГЭ'};
const path=(k,i)=>k+'/'+i;
const href=(k,i,text,cls='')=>`<a href="#${path(k,i)}" class="${cls}">${text}</a>`;
const topics=Object.keys(P.names);
const valid=s=>s&&typeof s==='object'&&P.isTopic(s.topic)&&Number.isInteger(s.step)&&s.step>=0&&s.step<4;
const route=()=>Object.hasOwn(P.routes,store.get('route').id)?store.get('route').id:'all';
const rows=k=>steps.map((_,i)=>store.get(path(k,i)));
const status=k=>M.summary(rows(k));
const selected=k=>status(k).next;
const nice=i=>String(i+1).padStart(2,'0');
const dates=n=>new Date(n).toLocaleDateString('ru-RU',{day:'numeric',month:'long'});
const mask=s=>String(s).toLowerCase().replace(/ё/g,'е').replace(/\s+/g,' ').trim();
let topic,step,current,row,item,viewer,figureView='neutral',showBook='books',loaded=false;
const modal=document.createElement('dialog');
modal.className='drawer';modal.setAttribute('aria-labelledby','drawer-title');document.body.append(modal);
function persist(changes){
  // Never replace earlier evidence from another tab by a second first attempt.
  const saved=store.get(current);
  if(!saved.evidence&&(saved.help||saved.missed))row={...row,help:row.help||saved.help,missed:row.missed||saved.missed};
  row=store.put(current,{...row,...changes,...(saved.evidence?{evidence:saved.evidence,at:saved.at}:{})});
  store.put('resume',{topic,step});
  if($('#blocked'))$('#blocked').hidden=store.isLocal();
}
function mark(id){
  const node=$(id);if(!node)return;
  if(!node.matches('a,button,select,input,textarea,[tabindex]'))node.tabIndex=-1;
  node.focus({preventScroll:true});
  const r=node.getBoundingClientRect();
  if(r.top<0||r.bottom>innerHeight-78)node.scrollIntoView({block:'center'});
}
function take(k,i){
  const next='#'+path(k,i);
  if(location.hash===next)navigate();
  else location.hash=next;
}
function answerText(){
  return safe(String(item.answer).replace(/(\d)\.(\d)/,'$1,$2')+(item.unit?' '+item.unit:''));
}
function options(){
  if(typeof item.answer==='number'){
    return `<form id="check"><label for="value">Ответ${item.unit?', '+safe(item.unit):' числом'}</label>
    <div class="pair"><input name="value" id="value" type="text" maxlength="48" autocomplete="off" placeholder="Число или дробь" value="${safe(row.input||'')}"><button class="primary" type="submit">Проверить</button></div></form>`;
  }
  const answers=[item.answer,...item.errors.map(e=>e[0])];
  const pos=(topics.indexOf(topic)*11+step*7+item.ask.length)%3;
  const order=step%2?[0,2,1]:[2,0,1];
  return '<div class="choices">'+order.map((x,j)=>{
    const id=(x+pos)%3;
    return button('opt'+id,`<b aria-hidden="true">${'АБВ'[j]}</b><span>${safe(answers[id])}</span>`,row.issue===String(id-1)?'used':'');
  }).join('')+'</div>';
}
function explain(){
  if(!row.issue)return '';
  const text=row.issue==='format'?'Запиши число, например 2,5 или 5/2. Делить на ноль нельзя.':
    item.errors[Number(row.issue)]?.[1]||'Сверься с чертежом. '+item.hint;
  return `<div class="notice warm" role="status">${safe(text)}</div>`;
}
function recommendation(){
  const [key,message]=P.foundations[topic]||[];
  if(!key)return '';
  return `<div class="review"><p>${safe(message)}</p>${button('basis','Открыть тему «'+P.names[key]+'» →','text-link')}</div>`;
}
function solved(){
  const right=row.outcome!=='shown';
  const extra=row.outcome==='repeat'?' · первый итог сохранён':'';
  const after=step===2&&!store.get(path(topic,3)).opened;
  const when=right&&after&&row.at+M.DAY>Date.now()?`<p class="later">Оставь последнюю задачу на завтра, чтобы проверить, что запомнилось. Вернись к ней через сутки или реши сейчас.</p>`:'';
  const list=P.routes[route()][1],n=list.indexOf(topic);
  const next=n<0?null:list[n+1];
  let action=step<2?href(topic,step+1,steps[step+1]+' →','primary'):
    next?href(next,selected(next),P.names[next]+' →','primary'):button('topics','Выбрать тему','primary');
  if(step===2&&!when)action=href(topic,3,'Ещё одна задача →','primary');
  return `<div id="result" class="notice ${right?'ok':''}" role="status">
  ${heading((right?'Верно · ':'')+M.labels[row.outcome]+extra)}<strong>${answerText()}</strong></div>
  <ol class="reason">${item.steps.map(s=>`<li>${safe(s)}</li>`).join('')}</ol>
  <p class="rule">${safe(units[topic].key)}</p>${when}
  <div class="flow">${action}${when?href(topic,3,'Решить сейчас','text-link'):''}
  ${button('again','Ещё раз','text-link')}</div>`;
}
function tasks(){
  const helper=row.help?`<div id="help" class="notice"><b>С чего начать</b><p>${safe(item.hint)}</p>
    ${button('focus-figure','К чертежу ↑','text-link')}</div>`:'';
  return `<div class="task-head">${heading('Задача '+(step+1)+' из 4 · '+steps[step])}
    <h2 id="question">${safe(item.ask)}</h2></div>`+
    (row.outcome?solved():`${options()}${explain()}${helper}
    <div class="flow">${row.help?'':button('hint','Подсказка на чертеже','help')}
    ${row.missed||row.help?button('solution','Показать решение','text-link'):''}</div>
    ${row.missed||row.help?recommendation():''}`)+
    `<details class="scratch" ${row.note?'open':''}><summary>Мой ход решения</summary>
    <label for="notes">Запиши, на какое свойство ты опираешься.</label>
    <textarea id="notes" rows="3" maxlength="3000" placeholder="Из условия следует, что…">${safe(row.note||'')}</textarea>
    <small id="saved">${row.note?(store.isLocal()?'Сохранено в этом браузере':'Запись до закрытия страницы'):'Черновик для сверки с объяснением'}</small></details>`;
}
function switchFigure(which){
  figureView=which;
  viewer.setView(which);
  const toggle=$('#view-switch');
  toggle.hidden=!(row.help||row.outcome);
  toggle.textContent=which==='help'?'Только условие':'Показать опору';
  toggle.setAttribute('aria-pressed',String(which==='help'));
}
function refresh(target){
  $('#question-box').innerHTML=tasks();
  if(row.help||row.outcome)switchFigure('help');
  if(row.evidence)$('#steps').innerHTML=tabs();
  if(target)mark(target);
}
function check(verdict){
  if(row.outcome)return;
  const earlier=store.get(current);
  if(earlier.help||earlier.missed)row={...row,help:row.help||earlier.help,missed:row.missed||earlier.missed};
  if(earlier.evidence&&!row.evidence){row=earlier;refresh('#result');return;}
  persist(M.grade(row,verdict));
  refresh(row.outcome?'#result':'#question-box .notice');
}
function tabs(){
  const records=rows(topic);
  return steps.map((s,i)=>{
    const r=records[i],state=M.labels[r.evidence]||'';
    return `<a href="#${path(topic,i)}" ${step===i?'aria-current="step"':''} aria-label="${s}${state?', '+state:''}" title="${state||s}">
      <b class="${state?r.evidence==='first'?'done':'visited':''}">${r.evidence==='first'?'✓':i+1}</b><span>${s}</span></a>`;
  }).join('');
}
function sourceLink([label,url,task]){
  return `<a class="source" href="${safe(url)}" data-destination ${url.includes('/shestakov-')?'rel="nofollow noopener" target="_blank"':''}>
    <span><b>${safe(label)}${url.includes('/shestakov-')?' · новая вкладка':''}</b><small>${safe(task)}</small></span><span aria-hidden="true">↗︎</span></a>`;
}
function more(){
  const data=P.examples[topic],fav=store.get('edition').path;
  const preferred=data.books.find(row=>row[1].split('#')[0]===fav);
  const selection=route();
  const match=selection==='proof'?/14|вектор|координат/i:selection==='short'?/№ 3\b/:selection==='base'?/базов/i:null;
  const exam=match&&data.exam.find(([s])=>match.test(s))||data.exam[0];
  const books=preferred||data.books[0];
  return `<section class="related" aria-label="Материалы темы"><div class="row"><div>${heading('Продолжить тему')}
    <h2>Другие способы разобраться</h2></div>${button('materials','Все материалы →','text-link')}</div>
    <div class="examples">${[data.study[0],books,exam||data.study[1]].map(sourceLink).join('')}</div></section>`;
}
function available(){
  const total=topics.flatMap(rows);
  return total.filter(r=>r.outcome||r.missed||r.help||r.note||r.input).length;
}
function header(){
  $('#actions').innerHTML=button('topics','<span aria-hidden="true">☰</span> Темы')+button('materials','Книги и ЕГЭ')+button('results','Мои решения');
}
function render(move){
  viewer?.destroy();
  header();
  const [routeName,order]=P.routes[route()],pos=order.indexOf(topic);
  const isIn=pos>=0;
  const plan=store.get('basis'),explainBack=valid(plan)&&plan.via===topic&&plan.topic!==topic;
  const resume=store.get('resume');
  const back=explainBack?href(plan.topic,plan.step,'← К задаче · '+P.names[plan.topic],'resume'):
    valid(resume)&&path(resume.topic,resume.step)!==current&&available()?href(resume.topic,resume.step,'Продолжить · '+P.names[resume.topic]+' →','resume'):'';
  const later=step===3&&!row.evidence;
  const date=rows(topic)[2].at;
  const wait=later&&date&&date+M.DAY<=Date.now();
  const repeats=topics.filter(k=>status(k).due&&!(step===3&&k===topic));
  work.innerHTML=`<div class="intro"><div>
  ${heading('Стереометрия · '+(isIn?routeName+' · '+nice(pos)+' / '+order.length:'10–11 классы'))}
  <h1>${P.names[topic]}</h1></div>
  <div class="context">${back}${repeats.length?button('results','Пора повторить · '+repeats.length,'due'):''}
  ${button('topics','Сменить тему или цель ↓','route')}</div></div>
  <div id="blocked" class="notice warm" ${store.isLocal()?'hidden':''}>Сохранение отключено. При уходе со страницы записи могут потеряться.</div>
  <section class="desk" aria-label="Задание">
    <div class="drawing">
      <div class="model-head"><span>${item.scene.planar?'Чертёж':'Модель · можно вращать'}</span><button id="view-switch" type="button" data-do="view" hidden></button></div>
      <div id="figure" class="task-scene"></div>
    </div>
    <div class="task">
      <nav id="steps" aria-label="Задачи темы">${tabs()}</nav>
      ${later?`<p class="delay">${wait?'Прошли сутки. Попробуй решить без подсказок.':'Новая задача. Можно оставить её до завтра для проверки по памяти.'}</p>`:''}
      <section id="question-box" aria-labelledby="question">${tasks()}</section>
      ${button('materials','Открыть разбор по этой теме ↗︎','go-books')}
    </div>
  </section>
  <div class="under"><p>${safe(units[topic].goal)}</p>${isIn&&order[pos+1]?href(order[pos+1],selected(order[pos+1]),'Дальше · '+P.names[order[pos+1]]+' →','text-link'):button('topics','Все темы →','text-link')}</div>
  <div id="more">${more()}</div>`;
  viewer=window.TaskSceneViewer.mount($('#figure'),item.scene,{compactPreview:true,savedCamera:row.camera,
    onChange:camera=>persist({camera})});
  switchFigure(row.help||row.outcome?'help':'neutral');
  document.title=P.names[topic]+' · '+steps[step]+' | Стереометрия · MathExam';
  if(move){work.focus({preventScroll:true});window.scrollTo(0,0);}
}
function navigate(){
  const raw=location.hash.slice(1);
  if(modal.open)modal.close();
  const latest=store.get('resume'),start=valid(latest)?latest:{topic:'reading',step:0};
  const [k,i]=raw.split('/');
  const found=P.isTopic(k)&&/^[a-z]+(?:\/[0-3])?$/.test(raw);
  topic=found?k:start.topic;
  step=found?(i===undefined?selected(topic):+i):start.step;
  current=path(topic,step);item=units[topic].items[step];row=store.get(current);
  if(!row.opened)row=store.put(current,{...row,opened:Date.now()});
  render(loaded);loaded=true;
  if(raw&&!found&&raw!=='work')openDrawer('topics');
}


function books(){
  const values=P.examples[topic];
  if(!values[showBook]?.length)showBook='books';
  const data=values[showBook],pref=store.get('edition').path;
  return `<p>${P.names[topic]} · ${safe(units[topic].goal)}</p>
    <div class="filters">${Object.keys(groups).filter(g=>values[g].length).map(g=>`<button type="button" data-section="${g}" aria-pressed="${g===showBook}">${groups[g]}</button>`).join('')}</div>
    <div class="book-list">${data.map(x=>{
      const primary=showBook==='books'&&x[1].split('#')[0]===pref;
      return `<div>${sourceLink(x)}${showBook==='books'?button('pin'+data.indexOf(x),primary?'✓ Мой учебник':'Выбрать учебником',primary?'fav chosen':'fav'):''}</div>`;
    }).join('')}</div>
    <p class="fine">Вернись по ссылке «К моей задаче» или закрой вкладку с разбором. Открытый до ответа разбор учитывается как помощь.</p>`;
}
function topicList(){
  const query=mask($('#topic-query').value);
  const order=query?topics:P.routes[route()][1];
  const matches=order.filter(k=>{
    const fields=mask([P.names[k],units[k].goal,units[k].key,...P.examples[k].books.map(r=>r[0]),...units[k].items.map(r=>r.ask)].join(' '));
    return query.split(' ').every(word=>fields.includes(word));
  });
  $('#topic-list').innerHTML=matches.map(k=>{
    const s=status(k);
    const extra=s.due?'Пора повторить':s.need>=0?'Продолжить с помощью':s.done?'Решения и разборы · '+s.done+' из 4':k===topic?'Сейчас':'';
    return href(k,selected(k),`<span class="serial">${nice(order.indexOf(k))}</span><span><b>${P.names[k]}</b><small>${safe(units[k].goal)}</small>
    ${extra?`<small class="recorded">${extra}</small>`:''}</span><span aria-hidden="true">→</span>`,'topic'+(k===topic?' current':''));
  }).join('')||'<p>Попробуй короче, например «сечен» или «объём».</p>';
}
function topicsPanel(){
  return `<fieldset><legend>Что хочется разобрать?</legend><div class="filters">${Object.entries(P.routes).map(([id,[name]])=>
    `<button type="button" data-route="${id}" aria-pressed="${id===route()}">${name}</button>`).join('')}</div></fieldset>
    <label class="search">Найти во всех темах<input type="search" id="topic-query" placeholder="Например, угол или сечение"></label>
    <div id="topic-list"></div>`;
}
function results(){
  const all=topics.flatMap(rows),first=all.filter(x=>x.evidence==='first').length;
  const records=topics.filter(k=>rows(k).some(r=>r.help||r.missed||r.note||r.input||r.evidence));
  const due=topics.filter(k=>status(k).due);
  return `<div class="summary"><strong>${first}</strong> из 60 задач решено верно с первой попытки без подсказок</div>
  <p class="fine">Учитываются только задачи этого раздела. У каждого учебника свои результаты. Просмотр решения можно повторить, первый итог сохранится.</p>
  ${due.length?`<h3>Проверить по памяти</h3>${due.map(k=>href(k,3,P.names[k]+' →','due')).join('')}`:''}
  ${records.length?records.map(k=>{
    const s=status(k),set=rows(k);
    const note=s.later?'Повтор через сутки или позже · '+M.labels[s.later]:set[2].at&&!set[3].opened&&!s.due?'Задача для повторения · с '+dates(set[2].at+M.DAY):'';
    return `<section class="log"><h3>${P.names[k]}</h3>${set.map((r,i)=>{
      const action=M.labels[r.evidence]||(r.help?'Взята подсказка':r.missed?'Нужно исправить':r.note||r.input?'Есть запись':'Открыть');
      return href(k,i,`<span>${steps[i]}</span><span class="${r.evidence==='first'?'positive':''}">${action} →</span>`);
    }).join('')}${note?`<p class="fine">${note}</p>`:''}</section>`;
  }).join(''):'<p>Здесь появятся записи, попытки и задания для повторения.</p>'}
  ${button('close','К задаче','primary')}`;
}
function openDrawer(mode){
  const titles={topics:'Выбери тему',materials:'Материалы по теме',results:'Мои решения'};
  modal.dataset.mode=mode;
  modal.innerHTML=`<div class="drawer-head"><h2 id="drawer-title">${titles[mode]}</h2>
  <button data-do="close" class="close" type="button" aria-label="Закрыть">×</button></div>
  <div class="drawer-body">${mode==='topics'?topicsPanel():mode==='materials'?books():results()}</div>`;
  if(mode==='topics')topicList();
  if(!modal.open)modal.showModal();
  modal.scrollTop=0;
}
function leaving(el){
  const url=el.getAttribute('href');
  if(!url.includes('/shestakov-'))P.remember(topic,step,url);
  if(!row.outcome){persist({help:true});refresh();}
  if(!store.isLocal()){el.target='_blank';el.rel='noopener noreferrer nofollow';}
}
document.addEventListener('click',e=>{
  const control=e.target.closest('a,button');
  if(!control||(!work.contains(control)&&!modal.contains(control)&&!$('#actions').contains(control)&&!control.matches('.skip')))return;
  if(control.classList.contains('skip')){e.preventDefault();mark('#question');return;}
  if(control.matches('[data-destination]')){leaving(control);return;}
  if(control.matches('a[href^="#"]')){
    if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
    if(modal.open)modal.close();
    if(control.hash===location.hash){e.preventDefault();navigate();}
    return;
  }
  const {route:goal,section,do:act}=control.dataset;
  if(goal){
    store.put('route',{id:goal});$('#topic-query').value='';
    for(const b of modal.querySelectorAll('[data-route]'))b.setAttribute('aria-pressed',String(b===control));
    topicList();return;
  }
  if(section){
    showBook=section;$('.drawer-body').innerHTML=books();
    modal.querySelector('[data-section="'+section+'"]').focus();return;
  }
  if(!act)return;
  if(/^pin\d+$/.test(act)){
    const link=P.examples[topic].books[+act.slice(3)][1].split('#')[0];
    store.put('edition',{path:store.get('edition').path===link?'':link});
    $('#more').innerHTML=more();$('.drawer-body').innerHTML=books();
    modal.querySelector('[data-do="'+act+'"]').focus();return;
  }
  if(['topics','materials','results'].includes(act)){openDrawer(act);return;}
  if(act==='close'){modal.close();return;}
  if(act==='basis'){
    store.put('basis',{topic,step,via:P.foundations[topic][0]});
    persist({help:true});const k=P.foundations[topic][0];take(k,selected(k));return;
  }
  if(act==='view'){switchFigure(figureView==='help'?'neutral':'help');return;}
  if(act==='focus-figure'){switchFigure('help');mark('.am-svg');return;}
  if(act==='again'){
    row=store.put(current,M.retry(store.get(current)));persist({});
    render(false);mark('#question');return;
  }
  if(row.outcome)return;
  if(act==='hint'){persist({help:true});refresh('#help');return;}
  if(act==='solution'&&(row.help||row.missed)){check('reveal');return;}
  if(/^opt[012]$/.test(act)){
    const value=[item.answer,...item.errors.map(e=>e[0])][+act.slice(-1)];
    check(M.assess(item,value));
  }
});
modal.addEventListener('close',()=>{
  if(modal.dataset.mode==='topics'){
    render(false);$('#actions [data-do="topics"]').focus({preventScroll:true});
  }
});
modal.addEventListener('input',e=>{if(e.target.id==='topic-query')topicList();});
work.addEventListener('submit',e=>{
  if(e.target.id!=='check')return;
  e.preventDefault();const value=$('#value').value;
  persist({input:value});check(M.assess(item,value));
});
work.addEventListener('input',e=>{
  if(e.target.id==='value')persist({input:e.target.value});
  if(e.target.id==='notes'){
    persist({note:e.target.value});
    $('#saved').textContent=store.isLocal()?'Сохранено в этом браузере':'Запись до закрытия страницы';
  }
});
window.addEventListener('pageshow',e=>{if(e.persisted)navigate();});
window.addEventListener('hashchange',navigate);
navigate();
})();
