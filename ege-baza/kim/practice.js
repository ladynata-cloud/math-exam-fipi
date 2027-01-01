(() => {
  'use strict';
  const M=window.EgeMatch,G=window.EgeContrast,P=window.EgeProgress;
  const $=s=>document.querySelector(s),root=$('#practice');
  const params=new URLSearchParams(location.search),projector=params.get('mode')==='class';
  const request=params.get('exercise')||params.get('mode');
  const kind=G?(['match','audit'].includes(request)?request:'pairs'):'match';
  const pos=G?7:params.get('task')==='18'?18:2;
  const length=G?(kind==='match'?3:5):1;
  const match=kind==='match';
  const link=n=>'/ege-baza/#task?pos='+n;
  const label=key=>M.letters[key];
  const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  let index=Number(params.get('n'))-1;
  if(!Number.isInteger(index)||index<0||index>=length)index=0;
  let exam=params.get('format')==='4x4',variant=params.get('v')==='1'?1:0;
  let task,state;
  document.body.classList.toggle('classroom',projector);
  $('#course').href=link(pos);
  $('#course').textContent='← Задание №'+pos;
  document.querySelector(G?'[data-exercise="'+kind+'"]':'[data-task="'+pos+'"]').setAttribute('aria-current','page');
  function cleanUrl(url,mode) {
    const u=new URL(url,location.href);
    if(mode==='class'){
      u.searchParams.set('mode','class');
      if(!G)u.searchParams.set('task',pos);
      else if(kind!=='pairs')u.searchParams.set('exercise',kind);
    }else if(G)u.searchParams.set('mode',kind);
    else u.searchParams.set('task',pos);
    if(index)u.searchParams.set('n',index+1);
    if(variant)u.searchParams.set('v',1);
    if(exam&&match)u.searchParams.set('format','4x4');
    return u;
  }
  function share() {
    const path='/ege-baza/'+(G?'contrast-7/':'kim/');
    const clean=cleanUrl(path);
    const classroom=cleanUrl('https://mathexam.space'+path,'class');
    const qr=window.QR?.encode(classroom.href);
    $('#share').innerHTML='<summary>Для занятия · QR-код</summary><figure>'+
      (qr?window.QR.svg(qr,{label:'QR-код тренировки №'+pos}):'')+
      '<figcaption>Ссылка для класса без личных данных. Порядок вариантов у каждого свой.</figcaption>'+
      '<a data-class-link href="'+esc(classroom.href)+'">'+esc(classroom.href)+'</a></figure>'+
      '<a href="'+esc(projector?clean.pathname+clean.search:classroom.pathname+classroom.search)+'">'+
      (projector?'Режим ученика':'На проектор')+'</a>';
  }
  if(!P.personal)document.querySelectorAll('nav a,footer>a').forEach(a=>{
    const url=new URL(a.href);
    if(projector&&a.closest('nav')) {
      if(url.searchParams.has('mode'))url.searchParams.set('exercise',url.searchParams.get('mode'));
      url.searchParams.set('mode','class');
    } else url.searchParams.set('clean','1');
    a.href=url.href;
  });
  function save(status,answer,reason) {
    const old=P.personal?P.read()[task.id]:null;
    const details={pos,title:task.title,mode:task.mode,status,answer,usedHint:state.usedHint,usedRefSheet:state.usedRefSheet,
      updatedAtISO:new Date().toISOString()};
    if(answer)details.reason=reason||null;
    if(match) {
      details.firstAttemptCode=old?.firstAttemptCode??answer??null;
      details.lastAttemptCode=answer??old?.lastAttemptCode??null;
    }
    if(!P.record(task.id,details)&&P.personal)$('#storage-warning').hidden=false;
  }
  function setup() {
    const previous=task?.code;
    if(match) {
      const source=G?G.matrix(index,variant):pos===2?M.units(variant):M.logs(variant);
      task=M.prepare(source,exam,previous);
    } else task=kind==='pairs'?G.pair(index,variant):G.audit(index);
    state={usedHint:false,usedRefSheet:false,active:0,slots:['','','',''],answers:['',''],choice:null,
      lens:false,target:'',locked:false,awaiting:false};
    const modes=match?'<div class="modes"><button data-format="5" aria-pressed="'+!exam+'">Тренировка 4×5</button>'+
      '<button data-format="4" aria-pressed="'+exam+'">Бланк ЕГЭ 4×4</button></div>':'';
    const step=G?'<div class="variant"><span><b>'+(index+1)+' / '+length+'</b> · '+esc(task.title)+'</span>'+
      '<button data-index="'+((index+1)%length)+'">'+(kind==='pairs'?'Другая пара':kind==='audit'?'Другой черновик':'Другой тип')+' →</button></div>':'';
    root.classList.toggle('matrix',Boolean(G&&match));
    root.innerHTML=step+modes+'<p class="prompt">'+esc(task.prompt)+'</p>'+
      (match?'<p class="notice">'+(exam?'После верного кода объясни один выбор.':'Один из пяти вариантов лишний.')+'</p>':'')+
      (G?'<div class="graph"></div>':'')+controls()+
      '<div class="actions"><button data-sheet aria-label="Справочный лист КИМ">Лист КИМ</button><button class="help" data-hint'+(G?' aria-pressed="false" aria-label="Прицел · подсказка"':'')+'>'+
      (G?'Прицел':'Трудный шаг')+'</button><button class="primary" data-check>Проверить</button></div>'+
      '<p class="notice" id="lens-note" hidden>Нажми на точку. Пунктир показывает высоту, стрелка — наклон. Прицел считается подсказкой.</p>'+
      '<div id="reply" role="status" class="reply"></div>'+
      '<div class="secondary-controls">'+(match?'<button data-solve>Полный разбор</button>':'')+
      '<button data-new>↻ '+(G&&kind!=='audit'?'Другой график':'Новое условие')+'</button></div>'+
      '<p class="notice" id="storage-warning" hidden>Браузер не сохранил результат. Можно продолжать на этой странице.</p>';
    update();
    save('viewed');
    share();
  }
  function choices(list,key) {
    return '<div class="options">'+list.map((c,i)=>'<button data-'+key+'="'+c.id+'"><b>'+(i+1)+'</b> '+esc(c.label)+'</button>').join('')+'</div>';
  }
  function controls() {
    if(kind==='pairs')return '<div class="pairs">'+task.labels.map((text,i)=>
      '<div class="pair"><button data-row="'+i+'">'+(i+1)+'. '+esc(text)+'</button><div class="points">'+
      G.marked(task.nodes).map(p=>'<button data-select="'+i+p.tag+'" aria-label="Строка '+(i+1)+', '+p.tag+'">'+p.tag+'</button>').join('')+
      '</div></div>').join('')+'</div>';
    if(kind==='audit')return choices(task.choices,'choice');
    const options='<div class="options'+(G?' graph-options'+(index===1?' numbers':''):'')+'">'+
      task.order.map((k,i)=>'<button data-option="'+(i+1)+'"><b>'+(i+1)+'</b> '+esc(task.options[k])+'</button>').join('')+'</div>';
    return (G?options:'<div class="columns"><div>'+task.rows.map((row,i)=>'<button data-left="'+i+'"><b>'+label(i)+'</b> '+esc(row.label)+'</button>').join('')+'</div>'+options+'</div>')+
      '<div class="slots">'+task.rows.map((_,i)=>'<button data-slot="'+i+'"></button>').join('')+'</div>'+
      '<div class="digits">'+task.order.map((_,i)=>'<button data-digit="'+(i+1)+'">'+(i+1)+'</button>').join('')+
      '<button data-back aria-label="Стереть цифру">⌫</button></div>';
  }
  function update() {
    const pressed=(b,on)=>b.setAttribute('aria-pressed',String(on));
    if(G){
      const selected=kind==='pairs'?state.answers[state.active]:match?label(state.active):'';
      $('.graph').innerHTML=G.draw(task.nodes,selected,state.lens?state.target:'',state.lens||kind!=='audit'&&!state.locked&&!state.awaiting);
      pressed($('[data-hint]'),state.lens);
      $('#lens-note').hidden=!state.lens;
    }
    if(match) {
      root.querySelectorAll('[data-slot]').forEach((b,i)=>{
        b.innerHTML='<b>'+label(i)+'</b> '+(state.slots[i]||'—');
        pressed(b,i===state.active);
      });
      root.querySelectorAll('[data-left]').forEach((b,i)=>pressed(b,i===state.active));
      root.querySelectorAll('[data-option]').forEach(b=>b.classList.toggle('used',state.slots.includes(b.dataset.option)));
    } else if(kind==='pairs'){
      root.querySelectorAll('[data-row]').forEach((b,i)=>{
        b.parentElement.classList.toggle('active',state.active===i);
        pressed(b,state.active===i);
      });
      root.querySelectorAll('[data-select]').forEach(b=>{
        const [i,tag]=b.dataset.select;
        pressed(b,state.answers[i].includes(tag));
      });
    } else root.querySelectorAll('[data-choice]').forEach(b=>pressed(b,b.dataset.choice===state.choice));
    root.querySelectorAll('[data-check],[data-left],[data-slot],[data-option],[data-digit],[data-back],[data-select],[data-row],[data-choice],[data-solve]').forEach(b=>b.disabled=state.locked||state.awaiting);
    $('[data-hint]').disabled=state.locked||state.awaiting;
  }
  function reply(html,ok=false) {
    const box=$('#reply');
    box.classList.toggle('ok',ok);
    box.innerHTML=html;
    if(html)box.scrollIntoView({block:'nearest'});
  }
  function finish(answer,error,details='',caught=false) {
    const status=error?'needs_review':state.usedHint?'solved_with_hint':'solved_independent';
    state.locked=!error||caught;
    state.awaiting=false;
    save(status,answer,caught?'elimination_caught':null);
    update();
    const result=error||(state.usedHint?'Верно, с подсказкой.':'Верно, самостоятельно.');
    reply('<strong>'+esc(result)+'</strong> '+esc(details)+
      (state.locked?'<button data-next>'+(caught?'Сравнить с похожей задачей':'Следующее задание')+' →</button>':''),!error);
  }
  function check() {
    if(state.locked||state.awaiting)return;
    if(match){
      const missing=state.slots.indexOf('');
      if(missing>=0){
        state.active=missing;
        update();
        $('[data-slot="'+missing+'"]').focus();
        return reply('Выбери вариант для '+label(missing)+'.');
      }
      const code=state.slots.join(''),error=M.grade(task,code);
      if(error||!exam)return finish(code,error);
      state.awaiting=true;
      update();
      reply('<h2>Код верный. Проверь один шаг.</h2>'+esc(task.anchor.question)+choices(task.anchor.choices,'anchor'),true);
      $('[data-anchor]').focus({preventScroll:true});
    } else if(kind==='pairs') {
      const missing=state.answers.indexOf('');
      if(missing>=0){
        state.active=missing;
        update();
        return reply('Отметь хотя бы одну точку в строке '+(missing+1)+'.');
      }
      finish(state.answers.join('/'),G.diagnose(task,state.answers));
    } else {
      const picked=task.choices.find(c=>c.id===state.choice);
      if(!picked)return reply('Выбери разбор рассуждения.');
      finish(picked.id,picked.id===task.correct?null:'Проверь рассуждение.',picked.why);
    }
  }
  function help() {
    if(state.locked||state.awaiting)return;
    if(G){
      state.lens=!state.lens;
      if(state.lens){
        state.usedHint=true;
        state.target='';
        save();
      }
      update();
    }else {
      const row=task.rows.find(r=>r.key===task.trap);
      window.EgeKim.open(pos,{mode:'challenge',summary:label(task.rows.indexOf(row))+'. '+row.label,
        steps:task.steps,onHint:()=>{state.usedHint=true;save();}});
    }
  }
  function select(i,tag) {
    state.active=i;
    const current=state.answers[i],on=current.includes(tag);
    state.answers[i]=on?current.replace(tag,''):task.single?tag:[...M.letters].filter(c=>c===tag||current.includes(c)).join('');
  }
  function put(value) {
    if(value===''){
      if(!state.slots[state.active]&&state.active>0)state.active--;
      state.slots[state.active]='';
    }else{
      state.slots[state.active]=value;
      const next=state.slots.findIndex((s,i)=>i>state.active&&!s);
      if(next>=0)state.active=next;
      else if(state.slots.includes(''))state.active=state.slots.indexOf('');
    }
  }
  function action(e) {
    const button=e.target.closest('button,[data-point]');
    if(!button)return;
    const d=button.dataset;
    if(d.sheet!==undefined) {
      const summary=match&&!G?task.rows.map((r,i)=>label(i)+'. '+r.label).join(' · '):task.labels?.join(' / ')||task.prompt;
      return window.EgeKim.open(pos,{summary,onLookup:()=>{state.usedRefSheet=true;save();}});
    }
    if(d.hint!==undefined)return help();
    if(d.check!==undefined)return check();
    if(d.format){
      if(exam===(d.format==='4'))return;
      exam=d.format==='4';
      const hint=state.usedHint,looked=state.usedRefSheet;
      setup();
      state.usedHint=hint;
      state.usedRefSheet=looked;
      return;
    }
    if(d.index!==undefined||d.new!==undefined||d.next!==undefined) {
      if(d.index!==undefined)index=Number(d.index);
      else if(kind==='audit'||(d.next!==undefined&&length>1))index=(index+1)%length;
      else variant=1-variant;
      setup();
      root.scrollIntoView({block:'start'});
      return;
    }
    if(d.anchor&&state.awaiting) {
      const choice=task.anchor.choices.find(c=>c.id===d.anchor);
      const caught=choice.id!==task.anchor.correct;
      return finish(state.slots.join(''),caught?'Этот шаг стоит повторить.':null,choice.feedback,caught);
    }
    if(d.point&&state.lens) {
      state.target=d.point;
      update();
      $('[data-point="'+d.point+'"]')?.focus({preventScroll:true});
      return;
    }
    if(state.locked||state.awaiting)return;
    if(d.solve!==undefined) {
      state.usedHint=true;
      state.locked=true;
      save();
      update();
      return reply('<h2>Разбор соответствий</h2><ol>'+task.rows.map((r,i)=>'<li>'+label(i)+' → '+task.code[i]+'. '+esc(r.reason)+'</li>').join('')+'</ol><button data-new>Перерешать с другими вариантами</button>');
    }
    if(d.point) {
      if(match)state.active=M.letters.indexOf(d.point);
      else select(state.active,d.point);
    }
    if(d.select)select(Number(d.select[0]),d.select[1]);
    if(d.slot!==undefined||d.left!==undefined||d.row!==undefined)state.active=Number(d.slot??d.left??d.row);
    if(d.digit||d.option)put(d.digit||d.option);
    if(d.back!==undefined)put('');
    if(d.choice)state.choice=d.choice;
    reply('');
    update();
    if(d.point)$('[data-point="'+d.point+'"]')?.focus({preventScroll:true});
  }
  root.addEventListener('click',action);
  root.addEventListener('keydown',e=>{
    if(e.target.dataset.point&&['Enter',' '].includes(e.key)){
      e.preventDefault();
      action(e);
    }
  });
  setup();
})();
