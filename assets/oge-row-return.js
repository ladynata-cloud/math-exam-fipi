// Add a private return point to the current exercise. Keep the calculator,
// chart and grader native. Never replay a submission or deserialize markup.
(() => {
  'use strict';
  const bridge=window.MathExamBridge;
  const n=Number(document.currentScript.dataset.number);
  // In a browser without modal dialogs the return button cannot work.
  // Keep that browser on the native worksheet, as for the other OGE sheets.
  if(!bridge?.enabled()||self!==top||!window.HTMLDialogElement?.prototype?.showModal||
     document.querySelector('.pv-question'))return;
  const offline=location.protocol==='file:' || !!document.currentScript?.dataset.engine;
  const path=document.currentScript.dataset.engine||location.pathname, route=location.search+location.hash, key='oge:row:'+path;
  const find=(selector,root=document)=>root?.querySelector(selector);
  const visible=el=>!!el?.getClientRects().length && getComputedStyle(el).visibility!=='hidden';
  const first=(selector,root=document)=>[...root.querySelectorAll(selector)].find(visible);
  const node=(tag,text)=>{const el=document.createElement(tag);el.textContent=text;return el;};
  const button=(text,action)=>{
    const el=node('button',text);el.type='button';el.onclick=action;
    el.style.cssText='font:600 15px/1.4 system-ui;background:#eef8f3;color:#194c40;border:1px solid #9ec9b9;border-radius:10px;padding:10px 12px;min-height:44px;max-width:100%;text-align:left;white-space:normal;overflow-wrap:anywhere;cursor:pointer';
    return el;
  };
  const stable=text=>{
    let h=2166136261;
    for(const ch of text)h=Math.imul(h^ch.codePointAt(0),16777619);
    return (h>>>0).toString(36);
  };
  const routeId=new URLSearchParams(location.search).get('route');
  const proofTargets={circle16:'t10',tangent16:'t15',chord16:'t14',quad17:'t7',trap17:'t1',rhomb17:'t4'};
  if(n===24 && Object.hasOwn(proofTargets,routeId) && typeof startStudy==='function')startStudy(proofTargets[routeId]);
  const base='/trainers/oge-basics/', atlas='/geometry-course/atlas/';
  const practice={
    7:['Числа на прямой',base+'negative-number-line.html'],
    8:['Порядок действий',base+'order-of-operations.html'],
    10:['Смысл дроби',base+'fraction-meaning.html'],
    12:['Величины и единицы',base+'units-length-time.html'],
    13:['Координатная прямая',base+'negative-number-line.html'],
    15:['Теорема Пифагора',atlas+'pythagoras.html'],
    18:['Единицы площади',base+'units-area.html'],
    20:['Решение уравнений','/trainers/oge-task9-equations.html'],
    21:['Составить пропорцию',base+'percentages/proportion.html'],
    22:['Графики функций','/trainers/oge-task11-graphs-trainer.html'],
    23:['Высота, медиана, биссектриса',atlas+'cevians.html'],
    25:['Подобие треугольников',atlas+'similarity.html']
  };
  // Written work has no automatic grade. Restore only text, never recreate
  // an accepted first submission, a revealed solution or a teacher verdict.
  if(path==='/trainers/oge-written-practice.html'){
    const nav=find('#nav'), writing=find('#writing');
    if(!nav||!writing)return;
    const old=bridge.peek(key,path);
    const signature=()=>stable(nav.value+'|'+find('#condition').textContent);
    const save=()=>bridge.push(key,path,{route,task:nav.value,sig:signature(),draft:writing.value.slice(0,6000)});
    if(!location.hash && old?.route===route && typeof old.draft==='string' &&
      [...nav.options].some(o=>o.value===old.task) && !writing.value){
      if(nav.value!==old.task){nav.value=old.task;nav.dispatchEvent(new Event('change'));}
      if(old.sig===signature()&&!writing.value){
        writing.value=old.draft.slice(0,6000);
        writing.dispatchEvent(new Event('input',{bubbles:true}));
      }
    }
    writing.addEventListener('input',save);
    nav.addEventListener('change',save);
    for(const id of ['#next','#prev'])find(id).addEventListener('click',save);
    find('#controls').addEventListener('click',e=>{
      if(e.target.closest('button')&&find('#notice').textContent.startsWith('Открыта опора'))
        bridge.mark('oge:written:'+nav.value,'hint');
    });
    const notice=node('small','Черновик остаётся в этой вкладке при обновлении страницы. Обоснование требует сверки с учителем.');
    notice.dataset.bridgeUi='1';
    writing.after(notice);
    return;
  }
  const neutral=(n===13||n===22?'Пока не совпадает.':'Пока неверно.')+' Попробуй исправить ответ.';
  if(path.endsWith('/practice-1-5-tires.html')){tires();return;}
  const percent=path.endsWith('/percent-table-trainer.html'), reading=path.endsWith('/practice-1-5-plan-reading.html');
  const compact={
    'percent-table-trainer':['#practice-input','#practice-feedback','Проценты',base+'percentages/'],
    'practice-1-5-plan-reading':['#answer-area','#feedback','Единицы площади',base+'units-area.html']
  }[path.split('/').pop().split('.')[0]];
  // Diagnostics and final checks keep their own timed navigation.
  if(!n&&!compact)return;
  const map={
    7:['#marTask','.taskline','.msg'],8:['.mtask','.expr','.fb'],9:['.task-card','.task-q','.fb'],
    10:['#mar-root','.card','[id$="-fb"]'],11:['#m4','#m4-match','#m4-good,#m4-soft'],
    12:['#taskArea','.story','#fb'],13:['.main','#taskText','#msg'],14:['#m-task','.task-text','#m-fb'],
    15:['#main','#taskText','#fb'],16:['#main','.grid .task','#fb'],17:['#tzone','.qtext','#fb'],
    18:['#main .card','.task','#fb'],19:['.exercise','#statement','#answerPanel'],
    20:['#body .qbox','.prompt','.fb'],21:['#content .card','.problem','.fbk'],
    22:['#app .mode-host .statement','.st-expr','.fb'],23:['.train-host .card','.q-text','.fb'],
    24:['#view','.givens','#succ'],25:['#trFb','.cond','#trFb']
  };
  const [selector,promptSelector,feedbackSelector]=map[n]||[compact[0],percent?'#practice-question':'#question',compact[1]];
  const hintSelector=percent?'#hint-btn':reading?'#hint':'.minimal-hint button:not(.oca-button),button.minimal-hint,#m4-hint,#hintToggle,#courseHintToggle,#m-solve,#ladBtn,[id^="w"][id$="-steps"],.mrow .bs,#practice-hint';
  function rootOf(){
    const el=n===25?find(selector):first(selector);
    if(!el)return null;
    if(n===22)return el.closest('.mode-host');
    if(n===25)return el.closest('.task')||el.parentElement;
    if(!n)return el.closest('.task-card')||el.parentElement;
    return el;
  }
  const exclude='[data-mx-row],.oca-work,.ocp-writing,.ocr-sheet,.oca-reference,.ocg-controls,nav,.filters,.practice-settings';
  const fields=root=>[...root.querySelectorAll('input:not([type]),input[type=text],input[type=number],input[type=tel],input[type=radio],input[type=checkbox],textarea,select')]
    .filter(el=>!el.closest(exclude)&&visible(el));
  function signature(root){
    const p=promptSelector?find(promptSelector,root):find('#task-title')||root;
    if(!p)return '';
    const clone=p.cloneNode(true);
    clone.querySelectorAll('button,input,select,textarea,details,.oca-owned,.ocg-owned,[id$="-steps"],[id$="-help"],[id$="-after"],[id$="-fb"],#courseHintPanel,.ocg-figure-nav,[data-mx-row],.fb,.substep-feedback,#practice-feedback').forEach(el=>el.remove());
    const figure=[...clone.querySelectorAll('path,line,circle')].map(e=>['d','x1','x2','cx','cy'].map(k=>e.getAttribute(k)).join(',')).join('|');
    return stable([clone.textContent.trim(),figure,root.id,n===13?find('#taskPosition')?.textContent:''].join('|'));
  }
  const val=el=>['radio','checkbox'].includes(el.type)?el.checked:el.value.slice(0,1024);
  const kind=el=>[el.tagName,el.type,el.name,el.getAttribute('placeholder')].join('|');
  const resuming=['reload','back_forward'].includes(performance.getEntriesByType('navigation')[0]?.type)||
    ['circle16','quad17'].includes(history.state?.mxReturn);
  const info=resuming?bridge.peek(key,path):null;
  // The first three graphs are a special introduction. The quadrilateral
  // archive deliberately rotates even with the same draw. Rebuild both from
  // local, validated identifiers; never use saved expressions or SVG.
  function descriptor(){
    if(n===23)return {entry:window.MathExam23Archive?.()};
    if(n===11 && typeof M4!=='undefined' && M4.task?.starter)return {order:[...M4.task.order]};
    if(n===17 && typeof CUR!=='undefined' && CUR && !CUR.gen)
      return {index:ARCHIVE.findIndex(a=>a.sub===CUR.key&&JSON.stringify(a.p)===JSON.stringify(CUR.p))};
    if(n===16 && typeof trTask!=='undefined' && trTask)
      return {index:ARCHIVE.findIndex(a=>a.sub===trTask.k&&JSON.stringify(a.p)===JSON.stringify(trTask.p))};
  }
  function resumeNative(){
    const d=info?.native;
    if(!d||info.route!==route)return;
    if(n===11 && typeof M4!=='undefined' && typeof m4Starter==='function' &&
      Array.isArray(d.order) && d.order.length===3 && [0,1,2].every(i=>d.order.includes(i))){
      const task=m4Starter();
      task.order=d.order;
      task.key=[0,1,2].map(i=>d.order.indexOf(i)+1);
      Object.assign(M4,{task,form:renderMatch(task,find('#m4-match'),'m4')});
      find('#m4-title').textContent=task.title;
    }
    if((n===16||n===17)&&typeof ARCHIVE!=='undefined'&&Number.isInteger(d.index)&&ARCHIVE[d.index]&&descriptor()?.index!==d.index){
      const a=ARCHIVE[d.index];
      if(n===17){
        CUR=build(a.sub,a.p,{gen:false,srcLab:srcLabel(a,true),note:S17[a.sub].note});
        renderTrain(false);
      }else{
        trTask=buildArchive(a);
        renderTrain();
      }
    }
  }
  resumeNative();
  let active,initial,rehydrating=false,frame,previousField;
  const eligible=()=>bridge.enabled() && route===location.search+location.hash && !rehydrating;
  const ignore=()=>!eligible()||!active||!active.root.isConnected;
  function save(){
    if(ignore())return;
    const {root,id,sig,note,help}=active;
    const choices=n===13?[...root.querySelectorAll('#chips .chip,.choice')].map(el=>el.classList.contains('on')):[];
    const inputs=fields(root);
    const open=find(hintSelector,percent?document:root);
    const pieces=n===22?[...root.querySelectorAll('.abuilder')].filter(visible).map(group=>
      [...group.querySelectorAll('.ab-row')].map(part=>part.querySelector('.ab-bracket')?'interval':'point')):undefined;
    const selected=reading?[...root.querySelectorAll('.option')].map(el=>el.classList.contains('selected')):undefined;
    const fractions=n===22?[...root.querySelectorAll('.abuilder .vinput')].filter(visible)
      .map(el=>visible(find('.v-num',el))):undefined;
    const row={route,id,sig,help,choices,pieces,fractions,selected,native:descriptor(),openNote:note?.closest('.ocp-writing')?.open,opening:!!open&&(open.getAttribute('aria-expanded')==='true'||
      /Скрыть|Убрать/.test(open.textContent)),note:note?.value.slice(0,3000),focus:inputs.indexOf(previousField),
      cursor:previousField?.selectionStart,values:inputs.map(el=>[kind(el),val(el)]),
      draws:sig===initial?window.MathExamFirstDraw?.():undefined};
    active.edited=true;
    return bridge.push(key,path,row);
  }
  function restore(row){
    if(!row||row.route!==route||row.id!==active.id||row.sig!==active.sig||!Array.isArray(row.values))return;
    rehydrating=true;
    const {root,note}=active;
    try{
      if(note && !note.value && typeof row.note==='string')note.value=row.note.slice(0,3000);
      active.help=row.help===true;
      // Reading the function reference alone is not an answer draft.
      // A fresh graph opens with one portrait, as in the original book.
      const openHelp=n!==11||row.values.some(([kind,value])=>kind.startsWith('INPUT|text|')&&value);
      if(openHelp&&row.opening===true && active.help){
        const toggle=first(hintSelector,percent?document:root);
        if(toggle && toggle.getAttribute('aria-expanded')!=='true'&&!/Убрать|Скрыть/.test(toggle.textContent))toggle.click();
      }
      if(reading && Array.isArray(row.selected)){
        root.querySelectorAll('.option').forEach((b,i)=>{if(row.selected[i]===true&&!b.classList.contains('selected'))b.click();});
      }
      if(n===13&&Array.isArray(row.choices)){
        row.choices.slice(0,8).forEach((on,i)=>{
          const b=root.querySelectorAll('#chips .chip,.choice')[i];
          if(on===true && b && !b.classList.contains('on'))b.click();
        });

      }
      const fresh=new Set();
      if(n===22 && Array.isArray(row.pieces)){
        const groups=[...root.querySelectorAll('.abuilder')].filter(visible);
        groups.forEach((group,i)=>{
          const parts=row.pieces[i];
          if(group.querySelector('.ab-row')||!Array.isArray(parts)||parts.length>40)return;
          const add=group.querySelectorAll('.ab-add');
          for(const type of parts){
            if(type==='point')add[0]?.click();
            if(type==='interval')add[1]?.click();
          }
          group.querySelectorAll('select.ab-bracket').forEach(el=>fresh.add(el));
        });
        if(Array.isArray(row.fractions)){
          [...root.querySelectorAll('.abuilder .vinput')].filter(visible).forEach((el,i)=>{
            if(row.fractions[i]===true&&visible(find('.v-dec',el)))find('.v-tog',el)?.click();
          });
        }
      }
      const inputs=fields(root);
      if(inputs.length!==row.values.length||!inputs.every((el,i)=>kind(el)===row.values[i]?.[0]))return;
      for(const [i,el] of inputs.entries()){
        const value=row.values[i][1];
        if(el.disabled||el.readOnly||typeof value!==typeof val(el)||value===val(el))continue;
        if(typeof value==='boolean')el.checked=value;
        else if(value.length<=1024&&(!el.value||fresh.has(el))&&(!el.options||[...el.options].some(x=>x.value===value)))el.value=value;
        else continue;
        el.dispatchEvent(new Event(el.tagName==='SELECT'?'change':'input',{bubbles:true}));
      }
      const f=inputs[row.focus];
      if(f&&visible(f)&&!f.disabled){
        f.focus({preventScroll:true});
        if(Number.isInteger(row.cursor)&&f.selectionStart!=null)f.setSelectionRange(row.cursor,row.cursor);
      }
    }finally{rehydrating=false;}
  }
  function mark(event){
    if(ignore())return;
    const a=active;
    if(['step','hint','support','explanation'].includes(event)){
      a.help=true;
      // The original credit adapters also receive the explicit excursion.
      if(n===15&&window.__oge15){
        const t=window.__oge15.debug().tr?.t;
        if(t)bridge.mark('oge15:'+t.variantId+':'+JSON.stringify(t.p),event);
      }
      if(n===24&&typeof ST!=='undefined'&&ST?.queue?.[ST.qi]!=null)
        bridge.mark('oge24:'+ST.queue[ST.qi],event);
    }
    const r=bridge.mark(a.id,event,{proof:n>=20,assisted:a.help});
    if(event==='correct'&&r?.answer==='correct'){
      const label={clean:'Самостоятельно с первой попытки.',self_fixed:'Ошибка исправлена самостоятельно.',assisted:'Решено с помощью.'};
      a.status.textContent=label[r.method]+(n>=20?' Обоснование требует сверки.':'');
    }
    save();
  }
  function study(){
    if(ignore()||document.querySelector('dialog[open]'))return;

    const from=previousField, opener=active.open;
    mark('support');
    openTopic(active.practice,from,opener,save);
  }
  function openTopic(practice,from,opener,save){
    const [,src]=practice;
    const dlg=node('dialog',''), back=button(n?'← Вернуться к своей записи':'← Вернуться к своему варианту №1–5',()=>dlg.close());
    dlg.dataset.bridgeUi='1';dlg.dataset.mxStudy='v2';
    dlg.style.cssText='width:min(100vw,1050px);max-width:100vw;height:min(100dvh,950px);max-height:100dvh;border:0;margin:auto;padding:0;background:#fff';
    const wrap=node('div','');wrap.style.cssText='display:flex;flex-direction:column;height:100%';
    const iframe=node('iframe','');
    iframe.title=practice[0];iframe.src=src;iframe.referrerPolicy='no-referrer';
    iframe.style.cssText='width:100%;min-height:0;flex:1;border:0';
    wrap.append(back,iframe);dlg.append(wrap);document.body.append(dlg);dlg.showModal();
    const token=String(performance.now());
    try{history.pushState({...history.state,mxRow:token},'',location.href);}catch{}
    const pop=()=>dlg.open&&dlg.close();
    addEventListener('popstate',pop);
    dlg.onclose=()=>{
      removeEventListener('popstate',pop);
      dlg.remove();
      if(history.state?.mxRow===token)history.back();
      (visible(from)?from:opener).focus({preventScroll:true});
      save();
    };
  }
  // Five simultaneous answers share one variant and one session entry.
  // Keep the original checks and progress counters in charge of scoring.
  function tires(){
    const questions=()=>[...document.querySelectorAll('.substep[data-pd-main]')];
    const variant=()=>find('#variant-select')?.value;
    const permitted=()=>bridge.enabled()&&document.body.dataset.mode!=='teacher';
    const id=q=>'oge:tires:'+variant()+':'+q.id;
    const field=q=>find('.substep-input',q);
    const panel=q=>q.closest('.card');
    const toggle=q=>find('.pd-toggle',panel(q));
    const stamp=q=>stable([q.id,variant(),find('.card-intro',panel(q))?.textContent].join('|'));
    // Exploring a model alone must not change persistent credit. Carry the
    // hint across collapse, variant changes and reload in this tab, and
    // attach it to the same question on its next actual submission.
    const sheetKey=()=>key+':'+variant();
    const saved=bridge.peek(sheetKey(),path)||bridge.peek(key,path);
    const pending=new Set(saved?.route===route && Array.isArray(saved.pending)
      ?saved.pending.filter(x=>typeof x==='string'&&x.startsWith('oge:tires:')).slice(-105):[]);
    let current,loading=false;
    function persist(){
      if(!permitted()||loading||questions().length!==5)return;
      const parts=questions().map(q=>({
        stamp:stamp(q),value:field(q).value.slice(0,80),open:toggle(q)?.getAttribute('aria-expanded')==='true',
        steps:[...panel(q).querySelectorAll('.pd-original-steps input')].map(e=>e.value.slice(0,80)),
        expanded:!!find('.pd-original-steps',panel(q))?.open
      }));
      bridge.push(sheetKey(),path,{route,variant:variant(),parts,current:current?.id,pending:[...pending]});
    }
    function mountAll(){
      if(!permitted()||questions().length!==5)return;
      const old=bridge.peek(sheetKey(),path)||bridge.peek(key,path);
      if(old?.variant===variant()&&Array.isArray(old.pending)){
        for(const entry of old.pending)if(typeof entry==='string'&&entry.startsWith('oge:tires:'))pending.add(entry);
      }
      loading=true;
      for(const [i,q] of questions().entries()){
        if(q.dataset.mxOffline||find('[data-mx-row]',q))continue;
        const input=field(q), card=panel(q), feedback=find('.substep-feedback',q);
        const open=button('Повторить · Округление',()=>{
          current=q;
          bridge.mark(id(q),'support');persist();
          openTopic(['Округление',base+'rounding.html'],input,open,persist);
        });
        open.dataset.mxRow='v2';open.dataset.mxSupport='0';
        open.dataset.bridgeUi='1';if(!offline)q.append(open);
        else q.dataset.mxOffline='1';
        for(const event of ['focusin','input'])card.addEventListener(event,e=>{
          if(e.target.matches('input')){current=q;persist();}
        });
        card.addEventListener('click',e=>{
          if(!permitted()||loading)return;
          current=q;
          if(e.target.closest('.pd-toggle[aria-expanded="false"],.substep-hint-btn,.pd-original-steps:not([open]) summary')){
            pending.add(id(q));
            persist();
          }
          queueMicrotask(persist);
        },true);
        new MutationObserver(()=>{
          if(!permitted()||!q.isConnected)return;
          const msg=feedback.textContent.trim();
          if(!msg||msg===neutral||/^(Введи|Заполни|Сначала введи)/i.test(msg))return;
          if(feedback.matches('.correct,.warn')&&pending.delete(id(q)))bridge.mark(id(q),'hint');
          if(feedback.classList.contains('correct'))bridge.mark(id(q),'correct');
          else if(feedback.classList.contains('warn')&&!bridge.read(id(q))?.assisted){
            feedback.textContent=neutral;
            bridge.mark(id(q),'neutral');
          }
          current=q;persist();
        }).observe(feedback,{childList:true,subtree:true,characterData:true});
        const part=old?.parts?.[i];
        if(old?.route!==route||old.variant!==variant()||part?.stamp!==stamp(q))continue;
        if(typeof part.value==='string'&&!input.disabled&&!input.value)input.value=part.value.slice(0,80);
        if(part.open && toggle(q)?.getAttribute('aria-expanded')==='false')toggle(q).click();
        const notes=find('.pd-original-steps',card);
        if(part.expanded&&notes)notes.open=true;
        notes?.querySelectorAll('input').forEach((e,j)=>{
          const x=part.steps?.[j];
          if(typeof x==='string'&&!e.value&&!e.disabled&&e.type==='text')e.value=x.slice(0,80);
        });
        if(q.id===old.current){current=q;input.focus({preventScroll:true});}
      }
      loading=false;
    }
    mountAll();
    new MutationObserver(mountAll).observe(find('#section-2').parentElement,{childList:true,subtree:true});
    addEventListener('pagehide',persist);
  }
  const isProof=n===24&&Object.hasOwn(proofTargets,routeId);
  function linkProof(box){
    const topic=n===16?['circle16','tangent16','chord16']:['quad17','trap17','rhomb17'];
    const titles=n===16?['Вписанные углы','Касательная','Общая хорда']:['Параллелограмм','Трапеция','Равные стороны'];
    const details=node('details','');details.append(node('summary','Перейти к доказательству №24'));
    const parts=node('div','');parts.style.cssText='display:flex;flex-wrap:wrap;gap:6px;padding-top:8px';
    topic.forEach((t,i)=>{
      const a=node('a',titles[i]);
      a.href='/trainers/oge-task24-proofs.html?route='+t;
      a.style.cssText='padding:10px;color:#135445;text-decoration:underline';
      a.addEventListener('click',()=>{
        if(!eligible())return;
        save();
        try{history.replaceState({...history.state,mxReturn:n===16?'circle16':'quad17'},'',location.href);}catch{}
      });
      parts.append(a);
    });
    details.append(parts);box.append(details);
  }
  function mount(){
    if(!eligible())return;
    const root=rootOf();
    if(!root || !visible(root))return;
    if(active?.root===root && active.box.isConnected && active.anchor===find(promptSelector||'input',root)
      && (n&&![13,19].includes(n)||signature(root)===active.sig))return;
    const sig=signature(root);
    if(!sig)return;
    if(!initial)initial=sig;
    active?.box.remove();
    const box=node('section',''),status=node('span','');
    box.dataset.bridgeUi='1';box.dataset.mxRow='v2';box.className='noprint';
    box.style.cssText='display:grid;gap:8px;max-width:100%;min-width:0;box-sizing:border-box;margin:14px 0;font:15px/1.5 system-ui;color:#204039;overflow-wrap:anywhere;text-align:left';
    const statement=n===19&&window.Task19Data?.cards.find(c=>c.text===find('#statement')?.textContent);
    const id=statement?'oge19:statement:'+statement.id:'oge'+(n||':'+path.split('/').pop())+':row:'+sig;
    const row=resuming?bridge.peek(key,path):null;
    active={root,box,id,sig,status,anchor:find(promptSelector||'input',root),help:!!bridge.read(id)?.assisted,choices:[]};
    if(!offline&&(n===16||n===17))linkProof(box);
    if(isProof){
      const src=routeId.endsWith('16')?16:17;
      box.append(button('← Вернуться к чертежу №'+src,()=>{
        save();
        const url='/trainers/oge-task'+src+(src===16?'-circle':'-quadrilaterals')+'.html';
        if(document.referrer && new URL(document.referrer).origin===location.origin && new URL(document.referrer).pathname===url)history.back();
        else location.assign(url);
      }));
    }
    if(n>=20){
      // Native workbooks already resolve competing edits in different
      // tabs. Keep one editable draft, never replace a live notebook.
      let note=find('.oca-work textarea,.ocp-writing textarea',root);
      if(!note && routeId!=='bisector'){
        const label=node('label','Запись хода решения');
        note=node('textarea','');note.rows=3;note.maxLength=3000;
        note.placeholder='Что из чего следует и почему?';
        note.style.cssText='box-sizing:border-box;display:block;width:100%;min-width:0;font:inherit;margin:6px 0;padding:8px;border-radius:8px;border:1px solid #83aa9f';
        label.append(note);box.append(label);
      }
      if(note){
        if(row?.sig===sig&&row.openNote && note.closest('.ocp-writing'))note.closest('.ocp-writing').open=true;
        note.dataset.mxProof=String(n);
        note.addEventListener('input',save);
        active.note=note;
      }
      box.append(node('small','Ответ проверяется отдельно. Обоснование требует сверки с учителем.'));
    }
    active.practice=practice[n]||(n?['Задание №'+n+' по шагам','/oge/skills/?topic=n'+n]:compact.slice(2));
    active.open=button('Повторить · '+active.practice[0],study);
    active.open.dataset.mxSupport=String(n);
    if(!offline)box.append(active.open);
    box.append(status);
    status.role='status';
    // The book recorder reads these entire containers verbatim, including
    // their final line. The controls are siblings, never part of the oracle.
    if([7,11,22,24].includes(n))root.after(box);
    else root.append(box);
    if(n===25 && typeof trS!=='undefined' && trS?.fb && !trS.surrender){
      const result=find('#trFb',root);
      if(trS.done && !trS.shown)mark('correct');
      else if(!trS.done && trS.missed && !active.help && result){
        result.textContent=neutral;
        mark('neutral');
      }
    }
    // №19 already persists its own hint visibility and geometry. Never
    // reopen a hidden panel or move focus after a fresh card navigation.
    if(n!==19 && (!location.hash||row?.route===route))restore(row);
  }
  const schedule=()=>{if(!frame)frame=requestAnimationFrame(()=>{frame=null;mount();});};
  document.addEventListener('focusin',e=>{if(e.target.matches('input,select,textarea')&&active?.root.contains(e.target))previousField=e.target;});
  for(const event of ['input','change'])document.addEventListener(event,e=>{
    if(!ignore()&&active.root.contains(e.target))save();
  });
  // Expanding settings alone is neutral. An explicit support switch is help
  // even if its panel sits outside the current row.
  document.addEventListener('change',e=>{
    if(ignore() || !e.target.matches('input[type=checkbox]:checked,[role=switch][aria-checked=true]'))return;
    if(!e.target.closest('#settings,#courseSettings,.minimal-settings,.practice-settings'))return;
    const label=e.target.getAttribute('aria-label')||e.target.labels?.[0]?.textContent||'';
    if(/опор[ауые]|подсказк[иуа]|разбор по шагам/i.test(label))mark('support');
  });
  document.addEventListener('click',e=>{
    if(ignore())return;
    const b=e.target.closest('button,summary');
    if(!b||b.closest('[data-mx-row]'))return;
    if(percent&&['hint-btn','solution-btn'].includes(b.id)){mark('hint');return;}
    if(!active.root.contains(b))return;

    if(b.matches(hintSelector+',.function-help,#m4-show,#give,#giveBtn,#giveup,.oca-exploration button,.oca-work button,[id$="-hint"]')||
       /^(Показать (шаг|ответ|решение)|Сдаюсь|Подсказка|Разобрать по шагам)/.test(b.textContent.trim()))mark('hint');
    if(active?.edited||b.matches('.ab-add,.ab-rm,.v-tog'))save();
  });
  if(n===13)document.addEventListener('click',e=>{
    if(ignore()||!e.target.closest('#chips .chip,.choice'))return;
    queueMicrotask(()=>{
      if(ignore())return;

      save();
    });
  },true);
  // The graph-reading warm-up is a different exercise from the default
  // matching task. Do not transfer a hint or a failed choice between them.
  if(n===11)document.addEventListener('click',e=>{
    if(!eligible()||typeof M1==='undefined'||!M1.q)return;
    const b=e.target.closest('#m1-opts button,#m1-hint');
    if(!b)return;
    const id='oge11:warmup:'+stable(M1.q.title+'|'+M1.q.svg);
    if(b.id==='m1-hint'){bridge.mark(id,'hint');return;}
    if(b.classList.contains('good'))bridge.mark(id,'correct',{assisted:M1.hintStep>0});
    else if(b.classList.contains('picked')){
      if(!M1.hintStep){
        find('#m1-soft').textContent=neutral;
        bridge.mark(id,'neutral');
      }else bridge.mark(id,'explanation');
    }
  });
  addEventListener('pagehide',()=>{if(active?.edited)save();});
  // This one-shot worksheet already stores the first check. A retry
  // compares the new selection with the original grader's marked choices,
  // without awarding another native point or disclosing the correct option.
  function planRetry(){
    const card=active.root, options=[...card.querySelectorAll('.option')];
    const correct=options.map(b=>b.classList.contains('correct'));
    if(!correct.some(Boolean)||card.querySelector('[data-plan-retry]'))return;
    const retry=node('div',''),question=active;
    retry.dataset.planRetry='1';
    options.forEach((b,i)=>{
      b.classList.remove('correct','wrong');
      const pick=()=>{
        if(!bridge.enabled()||active!==question||!retry.isConnected)return;
        if(!b.closest('.multi'))options.forEach(o=>o.classList.remove('selected'));
        b.classList.toggle('selected');save();
      };
      b.addEventListener('click',pick);
    });
    const again=button('Проверить исправление',()=>{
      if(ignore()||question!==active)return;
      const ok=options.every((o,i)=>o.classList.contains('selected')===correct[i]);
      mark(ok?'correct':'neutral');
      find('#feedback',card).textContent=ok?'Исправлено. Первая попытка сохранена.':neutral;
      if(ok)retry.remove();
    });
    retry.dataset.bridgeUi='1';
    retry.append(again);
    active.box.before(retry);
  }
  function observe(records){
    if(!eligible())return;
    schedule();
    if(ignore())return;
    const {root}=active;
    if(n>=20&&n<=22){
      const retry=find('.oca-retry',root);
      if(retry && !active.help)retry.hidden=true;
    }
    if(n===19)return;
    if(n===24){
      if(typeof ST!=='undefined'&&ST?.solvedNow && !ST.gaveUp && !active.status.textContent)mark('correct');
      return;
    }
    for(const mutation of records){
      const feedback=mutation.target.closest?.(feedbackSelector);
      if(!feedback||!root.contains(feedback)||feedback.closest(exclude)||!visible(feedback))continue;
      const message=feedback.textContent.trim();
      // Keep the neutral aggregate from the three-way match, never the
      // misplaced letters, family, graph feature or native automatic hint.
      if(n===11 && feedback.id==='m4-soft' && !active.help && message.startsWith('Верно 1 из 3.')){
        const signal='Верно 1 из 3. '+neutral;
        if(message!==signal){
          feedback.textContent=signal;
          mark('neutral');
        }
        break;
      }
      if(n===8&&/^(Знаменатель не может|Между цифрами|Запись слишком длинная)/.test(message))continue;
      if(n===12&&/^(Килограммы измеряют|Найди в условии единицу|Проверь единицы по вопросу)/.test(message)){
        feedback.textContent='Введи только число, без обозначения единицы измерения.';
        continue;
      }
      if(reading&&message.startsWith('Исправлено.'))continue;
      if(reading&&feedback.id==='feedback'&&message.startsWith('Подсказка')){mark('hint');break;}
      if(reading&&message.includes('Сначала выберите или введите'))continue;
      if(percent){
        if(find('#practice-help')?.hidden===false&&!active.help)mark('hint');
        if(find('#practice-input').disabled){
          if(message.startsWith('Решение разобрано'))mark('step');
          else if(message)mark('correct');
          break;
        }
      }
      if(!message||message===neutral||/^(Введи|Впиши|Заполни|Сначала (?:введи|выбер|заполни|укажи|впиш)|Выбер|Укажи|Запиши число|Ответ не изменился|Каждый график|Нужен числовой|В ответе|Недопустим|Формат|Запишите)/i.test(message))continue;
      if(!feedback.matches('#m4-soft') && (feedback.matches('.ok,.good,.fb-ok,.correct,.success,#m4-good')||/^(?:✓\s*)?(?:верно|правильно|ответ принят)(?:[.!\s]|$)/i.test(message))){
        if(n===21 && find('.af:not(.ok)',root))continue;
        mark('correct');break;
      }
      if(feedback.matches('.peek,.diag')&&/Правильный ответ|Решение показано/.test(message)){mark('step');break;}
      if(feedback.matches('.bad,.no,.fb-bad,.warn,.error,.wrong,.soft,#m4-soft,#msg,#m-fb,#trFb,[id$="-fb"]')||
          /неверно|ошибк|пока не|проверь|не сходится|не совпал|ещё раз/i.test(message)){
        if(!active.help){
          if(/Правильный ответ|Разберём решение ниже/.test(message)){mark('step');break;}
          if(reading)planRetry();
          feedback.textContent=neutral;
          mark('neutral');
        }else mark('explanation');
        break;
      }
    }
  }
  new MutationObserver(observe).observe(document.body,{subtree:true,childList:true,characterData:true});
  mount();
})();
