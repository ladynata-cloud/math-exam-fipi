// OGE practice inside the first, already requested hint. The parent keeps
// the condition, the active form, the variant and all native grading state.
(() => {
  'use strict';
  const bridge=window.MathExamBridge;
  if (!bridge?.enabled() || self!==top || !window.HTMLDialogElement?.prototype.showModal ||
      ['preview','offline','selftest','projector','homework'].some(k=>new URLSearchParams(location.search).has(k))) return;

  const foundations='/trainers/oge-basics/';
  const atlas='/geometry-course/atlas/';
  const trainer='/trainers/';
  const units=['Длина и время',foundations+'units-length-time.html'];
  const area=['Единицы площади',foundations+'units-area.html'];
  const plan=['Чтение плана',trainer+'oge-1-5-trainers/practice-1-5-plan-reading.html'];
  const arithmetic=['Порядок действий',foundations+'order-of-operations.html'];
  const discount=['Изменение на несколько процентов',foundations+'percentages/percent-change.html'];
  const portion=['Часть числа и целое',foundations+'percentages/percent-of-number-and-whole.html'];
  const ratio=['Пропорция',foundations+'percentages/proportion.html'];
  const round=['Округление и упаковки',foundations+'rounding.html'];
  const line=['Числа на прямой',foundations+'negative-number-line.html'];
  const fractions=['Что показывает дробь',foundations+'fraction-meaning.html'];
  const pythagoras=['Теорема Пифагора · Атанасян',atlas+'pythagoras.html'];
  const graphs=['Чтение графиков',trainer+'oge-task11-graphs-trainer.html'];
  const eq=['Уравнения',trainer+'oge-task9-equations.html'];
  const starts={
    1:plan,2:area,3:units,4:discount,5:round,7:line,
    8:['Степени и корни',trainer+'oge-task8-powers-roots.html'],
    9:eq,10:fractions,11:graphs,12:units,13:line,
    14:['Прогрессии',trainer+'oge-task14-progressions.html'],
    20:eq,21:['Общий знаменатель',foundations+'fraction-common-denominator.html'],
    22:graphs,23:['Медиана, биссектриса и высота · Атанасян',atlas+'cevians.html'],
    25:['Подобные треугольники · Атанасян',atlas+'similarity.html']
  };
  // No generic fallback when a worksheet has no corresponding skill.
  const sheets={
    'roads-grid':[plan,units,pythagoras,units,arithmetic],
    'roads-schema':[plan,units,pythagoras,units,arithmetic],
    apartments:[plan,round,area,portion,arithmetic],
    land:[plan,area,round,portion,arithmetic],
    tariffs:[graphs,arithmetic,arithmetic,discount,arithmetic],
    'paper-sheets':[units,arithmetic,area,ratio,ratio],
    stoves:[units,units,arithmetic,discount,pythagoras]
  };

  const bundled=!!document.currentScript?.dataset.engine;
  const path=document.currentScript?.dataset.engine||location.pathname.replace(/\/index\.html$/, '/');
  const bookmark=()=>'oge:practice:'+path+':'+(window.PracticalNativeVariant?.get()?.variant??'main');
  const active=new WeakMap();
  const cardOf=el=>el.closest('.pv-question');
  const question=card=>card?.__practicalQuestion;
  const identity=card=>{
    const o=question(card)?.options;
    if (!o) return null;
    // Mirror the public sheet's variant key, not the transient DOM serial
    // (paper and stove cards are remounted on reload).
    let id=o.attemptId;
    if(!id && ['land','tariffs'].includes(o.page)){
      const variant=window.PracticalNativeVariant?.get()?.variant;
      if(variant!=null)id=variant+'-'+o.number;
    }
    if(!id && o.page?.startsWith('roads-'))id=o.id;
    if(!id)id=JSON.stringify([o.number,o.helpType,prompt(card),o.fields.map(f=>f.label)]);
    return 'oge:sheet:'+o.page+':'+o.number+':'+id;
  };
  const prompt=card=>card.querySelector('.pv-question-condition').textContent.trim();
  const fieldOf=card=>active.get(card) || [...(question(card)?.fields.values()||[])].find(f=>!f.disabled);
  function restoreFocus(field,caret) {
    if(!field?.isConnected || field.disabled || !field.getClientRects().length)return;
    field.focus({preventScroll:true});
    if (Number.isInteger(caret) && field.selectionStart!=null) field.setSelectionRange(caret,caret);
    field.scrollIntoView({block:'center',behavior:'instant'});
  }
  const sheetsOnPage=()=>[...document.querySelectorAll('.pv-question')];
  const editable=card=>question(card)&&card.dataset.result!=='correct' &&
    [...question(card).fields.values()].every(input=>!input.disabled);
  const number=v=>typeof v==='string' && v.length<=64 && /^[0-9.,+/\s−-]*$/.test(v);
  function snapshot(card){
    const q=question(card);
    const {helpOpen,details,answers}=q.capture();
    if(!Object.values(answers).every(number))return null;
    return {id:identity(card),prompt:prompt(card),answers,helpOpen,details};
  }
  function recover(card,row){
    if(!editable(card) || !row || row.id!==identity(card) || row.prompt!==prompt(card))return;
    const q=question(card);
    if(!row.answers || Object.keys(row.answers).length!==q.fields.size ||
      ![...q.fields].every(([k,f])=>number(row.answers[k]) && (!f.value || f.value===row.answers[k]) &&
        (f.tagName!=='SELECT'||!row.answers[k]||[...f.options].some(o=>o.value===row.answers[k]))))return;
    for(const [k,f] of q.fields)if(!f.value&&row.answers[k]){
      f.value=row.answers[k];
      f.dispatchEvent(new Event('input',{bubbles:true}));
    }
    if(row.helpOpen===true && card.querySelector('.pv-help-panel')?.hidden){
      card.querySelector('.pv-help-button').click();
      card.querySelectorAll('.pv-help-panel details').forEach((d,i)=>{if(row.details?.[i]===true)d.open=true;});
    }
  }
  function save(card) {
    if(!bridge.enabled() || !identity(card) || !editable(card))return;
    const field=fieldOf(card), q=question(card);
    if(!field || field.disabled)return;
    const entries=[...q.fields].map(([key,f])=>[key,f.value]);
    if(entries.some(([,v])=>v.length>64 || !/^[0-9.,+/\s−-]*$/.test(v)))return false;
    return bridge.push(bookmark(),path,{id:identity(card),prompt:prompt(card),entries,
      active:field.dataset.pvField,caret:field.selectionStart,rows:sheetsOnPage().filter(editable).map(snapshot)});
  }
  function resume() {
    // Defer to the worksheet's own replay. Never write over an existing
    // value or restore a different variant, submitted card or an old deep link.
    if (location.hash || !bridge.enabled())return;
    const row=bridge.peek(bookmark(),path)||bridge.peek('oge:practice:'+path,path);
    if(!row || !Array.isArray(row.entries))return;
    const card=[...document.querySelectorAll('.pv-question')].find(c=>identity(c)===row.id);
    const q=question(card);
    if(!q || !row.id || !editable(card) || prompt(card)!==row.prompt ||
       row.entries.length!==q.fields.size || !q.fields.has(row.active))return;
    if (!row.entries.every((pair,i)=>{
      if(!Array.isArray(pair))return false;
      const [k,v]=pair, f=q.fields.get(k);
      return f && [...q.fields.keys()][i]===k && !f.disabled && typeof v==='string' &&
        v.length<=64 && /^[0-9.,+/\s−-]*$/.test(v) && (!f.value || f.value===v);
    }))return;
    if(Array.isArray(row.rows))for(const c of sheetsOnPage())recover(c,row.rows.find(r=>r?.id===identity(c)));
    for(const [key,value] of row.entries){
      const field=q.fields.get(key);
      if(!field.value && value){
        field.value=value;
        field.dispatchEvent(new Event('input',{bubbles:true}));
      }
    }
    bridge.take('oge:practice:'+path,path);
    restoreFocus(q.fields.get(row.active),row.caret);
  }

  function study(link,lesson,card) {
    if(!bridge.enabled() || document.querySelector('dialog[open]'))return;
    const field=card ? fieldOf(card) : document.querySelector('#mx-note-1 textarea');
    const caret=field?.selectionStart;
    const stored=card ? save(card) : true;
    const dlg=document.createElement('dialog');
    dlg.dataset.bridgeUi='1';
    dlg.dataset.ogeStudy='v1';
    dlg.setAttribute('aria-label',lesson[0]);
    dlg.style.cssText='margin:auto;padding:0;border:0;max-width:100vw;width:min(100vw,1050px);height:min(100dvh,980px);max-height:100dvh;background:#f7fbf9;box-shadow:0 0 0 100vmax #152b3abb;overflow:hidden';
    const wrap=document.createElement('div');
    wrap.style.cssText='display:flex;flex-direction:column;height:100%';
    const close=document.createElement('button');
    close.type='button';
    close.textContent=card?'← Вернуться к своему варианту №1–5':'Вернуться к задаче';
    close.style.cssText='width:100%;min-height:48px;padding:9px;color:white;background:#16493f;font:600 16px/1.4 system-ui;cursor:pointer;border:0';
    wrap.append(close);
    if(stored===false){
      const warning=document.createElement('small');
      warning.textContent='Запись останется в этом окне до перезагрузки.';
      wrap.append(warning);
    }
    const frame=document.createElement('iframe');
    frame.title=lesson[0];
    frame.referrerPolicy='no-referrer';
    frame.style.cssText='width:100%;flex:1;min-height:0;border:0';
    frame.src=lesson[1];
    wrap.append(frame);
    dlg.append(wrap);
    document.body.append(dlg);
    dlg.showModal();
    // One same-URL entry makes Back close the lesson before leaving the task.
    const token=String(performance.now());
    let pushed=false;
    try {
      history.pushState({...history.state,mxStudy:token},'',location.href);
      pushed=true;
    } catch {}
    const back=()=>{if (dlg.open)dlg.close();};
    window.addEventListener('popstate',back);
    close.onclick=back;
    dlg.addEventListener('close',()=>{
      window.removeEventListener('popstate',back);
      dlg.remove();
      if(pushed && history.state?.mxStudy===token)history.back();
      if(card && stored)save(card);
      restoreFocus(field?.getClientRects().length?field:link,caret);
    },{once:true});
  }

  function offer(panel,lesson,card) {
    if(bundled || location.protocol==='file:' || !lesson || !panel || panel.querySelector('[data-oge-study-open]'))return;
    const button=document.createElement('button');
    button.type='button';
    button.dataset.bridgeUi='1';
    button.dataset.ogeStudyOpen='v1';
    button.className='noprint';
    button.textContent='Повторить · '+lesson[0];
    button.style.cssText='display:block;max-width:100%;white-space:normal;overflow-wrap:anywhere;text-align:left;padding:10px 14px;margin:12px 0;border:1px solid #8dbca7;border-radius:10px;color:#16493f;background:#edfaf3;cursor:pointer;font:600 16px/1.45 system-ui;min-height:44px';
    button.addEventListener('click',()=>study(button,lesson,card));
    panel.append(button);
  }
  const start=document.querySelector('main.mx-start[data-exam-start]');
  if(start){
    const n=Number(path.split('/')[2].split('-')[0]);
    // The bridge already records this disclosure once and keeps the second
    // task independent. Do not mark the act of following a link as a hint.
    offer(start.querySelector('.mx-pair > details'),starts[n],null);
    return;
  }
  for(const type of ['focusin','input','change'])document.addEventListener(type,e=>{
    if(e.target.matches('[data-pv-field]') && cardOf(e.target))active.set(cardOf(e.target),e.target);
  });
  async function record(card,id,event,assisted=false){
    // Label the attempt without retaining question text or field contents
    // in the persistent journal. The native worksheet still owns credit.
    const o=question(card).options;
    const bytes=new TextEncoder().encode(JSON.stringify([id,prompt(card)]));
    const digest=await crypto.subtle.digest('SHA-256',bytes);
    const suffix=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
    bridge.mark('oge:sheet:'+o.page+':'+o.number+':'+suffix,event,{assisted});
  }
  function onHint(card){
    const o=question(card)?.options, panel=card?.querySelector('.pv-help-panel');
    if (!o || !panel || panel.hidden || !bridge.enabled())return;
    const id=identity(card);
    if(id && card.dataset.result!=='correct' && window.crypto?.subtle)record(card,id,'hint');
    const route=o.helpType==='diag' ? pythagoras : sheets[o.page]?.[o.number-1];
    offer(panel,route,card);
  }
  document.addEventListener('click',e=>{
    if(e.target.closest('.pv-help-button'))onHint(cardOf(e.target));
  });
  // Two legacy sheets deliberately close a submitted answer. Keep that mark
  // immutable. A second, ungraded check uses the same native engine in its
  // storage-free board mode. Never send the answer in a URL.
  async function retry(card,raw,output){
    const engine=window.PracticalNativeVariant, descriptor=engine.get();
    const frame=document.createElement('iframe');
    frame.hidden=true;
    try{
      await new Promise((resolve,reject)=>{
        const timer=setTimeout(()=>reject(Error('timeout')),8000);
        frame.onload=()=>{clearTimeout(timer);resolve();};
        frame.src=path+'?board=1';
        document.body.append(frame);
      });
      const w=frame.contentWindow;
      if(!w.OgeCourseSharedMode || !w.PracticalNativeVariant || !bridge.enabled() || !card.isConnected)return;
      w.PracticalNativeVariant.set(descriptor);
      const d=w.document;
      d.getElementById('task-tabs').children[question(card).options.number-1].click();
      const input=d.getElementById('in');
      if(input.disabled || descriptor.variant!==engine.get().variant)throw Error('stale');
      input.value=raw;
      d.getElementById('check-btn').click();
      if(!input.disabled)throw Error('format');
      const ok=d.getElementById('fb').classList.contains('good');
      record(card,identity(card),ok?'correct':'neutral',question(card).capture().helpUsed);
      output.textContent=ok?'Исправлено. Для зачёта реши новый вариант.':'Пока неверно. Попробуй ещё раз.';
    }catch{output.textContent='Проверь запись числа или начни новый вариант.';}
    finally{frame.remove();}
  }
  function correction(card){
    if(!['tariffs','land'].includes(question(card).options.page))return;
    const box=document.createElement('div'), input=document.createElement('input'), btn=document.createElement('button'), out=document.createElement('p');
    input.setAttribute('aria-label','Исправленный ответ');
    input.maxLength=64;
    input.style.cssText='max-width:100%;width:8em;font:inherit';
    btn.type='button';btn.textContent='Проверить без зачёта';
    out.role='status';
    btn.onclick=async()=>{
      if(!number(input.value)||!input.value.trim()||btn.disabled)return;
      btn.disabled=true;await retry(card,input.value,out);btn.disabled=false;
    };
    input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();btn.click();}};
    box.dataset.bridgeUi='1';
    box.append(input,btn,out);
    card.querySelector('.pv-follow').prepend(box);
  }
  // Observe the native verdict before the browser paints. The existing
  // one-attempt rule, typed fields, recovery and positive grading stay native.
  const watched=new WeakSet();
  let last;
  function watch(card){
    if(watched.has(card)||!question(card))return;
    watched.add(card);
    onHint(card);
    new MutationObserver(()=>{
      if(!bridge.enabled()||!card.isConnected||!card.dataset.result)return;
      const ok=card.dataset.result==='correct', assisted=question(card).capture().helpUsed;
      if(window.crypto?.subtle)record(card,identity(card),ok?'correct':'neutral',assisted);
      if(!ok&&!assisted){
        card.querySelector('.pv-feedback').textContent='Пока неверно. Попробуй исправить ответ.';
        card.querySelector('.pv-original')?.remove();
        const related=card.querySelector('.pv-recovery');
        if(related)related.querySelector('summary').textContent='Потренироваться на похожей задаче';
        correction(card);
      }
    }).observe(card,{attributes:true,attributeFilter:['data-result']});
  }
  for(const type of ['focusin','input','change','submit','click'])document.addEventListener(type,e=>{
    const c=cardOf(e.target);
    if(!c||!question(c))return;
    watch(c);
    if(editable(c))last=c;
    if(type==='click' && e.target.closest('.pv-recovery summary') && c.querySelector('.pv-recovery').open &&
       window.crypto?.subtle)record(c,identity(c),'step');
    if(type==='input'||type==='change'||e.target.closest('.pv-help-button,.pv-help-panel'))save(c);
  });
  addEventListener('pagehide',()=>{if(last?.isConnected)save(last);});
  sheetsOnPage().forEach(watch);
  // Chromium restores form focus during navigation. Wait for native replay
  // before applying our bookmark, also when this adapter loads asynchronously.
  const afterReplay=()=>requestAnimationFrame(resume);
  if(document.readyState==='complete') afterReplay();
  else addEventListener('pageshow',afterReplay,{once:true});
})();
