/* Scope the studio to the chapter VIII builds. Keep the six lesson stages,
   their tasks, proof ids, drawing area and offline checkpoint protocol. */
window.SimStudy=(function () {
  'use strict';
  const cfg=window.COURSE_CONFIG, unit=cfg.unit, id=unit.id;
  const demo=new URLSearchParams(location.search).get('demo')==='1';
  const records=SimRecords.session(demo),chapter=SimChapter(cfg,demo,records);
  const models={...SimFoundations,...SimApplications,...SimTrig};
  const q=(selector,root=document)=>root.querySelector(selector);
  const points=unit.points;
  const valid=n=>points.includes(n);
  const hashPoint=()=>Number(/^#p(\d{2})$/.exec(location.hash)?.[1]);
  const classic=()=>location.hash==='#classic';
  const extra=()=>/^#(chapter|pairs|final|bay|cape|(?:practice|repeat|reserve)(?:6[3-9]|7[0-5]))$/.test(location.hash);
  let presenter,current=points[0],journal=null,requested=valid(hashPoint())?hashPoint():0,ready=false;
  function openStore(allowed,notify,key){
    if(demo)return {get:()=>GeoStore.fresh(),put:(_,s)=>s,checkpoint(){},export:()=>({version:1,units:{}})};
    return journal=GeoStore.open(allowed,m=>{
      if(m.includes('старый журнал')&&!q('#storage-notice').hidden)return;
      notify(m);
      protect();
    },key);
  }
  function protect(){
    if(demo||q('#storage-notice').hidden)return;
    document.querySelectorAll('.container a[href*=".html"],.topbar a').forEach(a=>{a.target='_blank';a.rel='noopener';});
  }
  function dock(){
    const widget=q('#maxexam-public-assistant');
    if(!widget?.shadowRoot||widget.closest('.topbar'))return;
    const style=document.createElement('style');
    style.textContent=`
      .launcher{position:static;display:flex;min-height:44px;height:44px;min-width:106px;width:auto;padding:5px 14px;border-radius:24px;box-shadow:none;justify-content:center}
      .launcher-label{position:static;width:auto;height:auto;clip-path:none;overflow:visible}
      .launcher-label strong{font-size:15px}.launcher-label>span{display:none}
      .launcher-mark{width:27px;height:27px;font-size:20px;border:none}
      @media(max-width:950px){.launcher{padding:5px 10px}.launcher-mark{display:none}}
    `;
    widget.shadowRoot.append(style);
    q('.topbar').append(widget);
  }
  function setup(){
    ready=true;
    document.body.classList.add('sm-lesson');
    const links=q('.toplinks');
    const menu=document.createElement('button');
    menu.className='sm-menu';
    menu.setAttribute('aria-expanded','false');
    menu.setAttribute('aria-controls','sm-links');
    menu.textContent='Меню';
    links.id='sm-links';
    links.before(menu);
    menu.onclick=()=>menu.setAttribute('aria-expanded',String(menu.getAttribute('aria-expanded')!=='true'));
    const bar=q('.lesson-head');
    bar.innerHTML=`<div class="sm-title">
       <h1><a href="#chapter" title="Карта главы VIII"><em>Подобные треугольники</em><span>VIII ▾</span></a></h1>
       <div class="sm-sharelinks">
        <a href="#final" class="sm-beacon" aria-label="Финал главы, маяк"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 21l3-14h4l3 14M7 21h10M9 7V4l3-2 3 2v3zm0 6h6m-9-9L1 2m5 5L1 9m17-5 5-2m-5 5 5 2" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>Маяк</a>
        <button type="button" class="sm-share" aria-label="Ссылка для показа классу" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 6l2-2a4 4 0 0 1 6 6l-4 4q-3 3-6 0m0 4-2 2a4 4 0 0 1-6-6l4-4q3-3 6 0M9 15l6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>Показ классу</button>
       </div></div>
       <div class="sm-sharing" hidden></div>
       ${demo?'<div class="sm-demo">Показ без сохранения <a class="sm-own">В свой урок →</a></div>':''}
       ${chapter.tabs()}`;
    q('.container').setAttribute('role','main');
    q('.container > footer').setAttribute('role','none');
    q('.sidebar').setAttribute('aria-label','Связанные темы и помощь');
    const panel=document.createElement('div');
    panel.className='sm-panel';panel.hidden=true;
    bar.after(panel);
    presenter=SimScreen(chapter,unit,demo,()=>current);
    const closeShare=presenter.close;
    if(demo){
      q('#export-progress').hidden=true;
      q('.container>footer').textContent='Показ без сохранения. При перезагрузке опыт начнётся заново.';
      document.querySelectorAll('.sidebar a[href$=".html"]').forEach(a=>{
        if(cfg.simUnits.some(u=>a.getAttribute('href')===u.id+'.html'))a.href+='?demo=1';
        else {a.target='_blank';a.rel='noopener';}
      });
    }
    // Fallback for engines whose native select element clips a long answer.
    if(!window.CSS?.supports('appearance','base-select')){
      document.addEventListener('change',event=>{
        const control=event.target;
        if(control.tagName!=='SELECT'||!control.closest('#lesson'))return;
        let full=control.nextElementSibling;
        if(!full?.matches('[data-caption]')){
          full=document.createElement('output');
          full.setAttribute('data-caption','');
          control.after(full);
        }
        full.textContent=control.selectedOptions[0]?.textContent||'';
        full.hidden=full.textContent.length<23;
      });
    }
    const side=q('.sidebar');
    side.insertAdjacentHTML('afterbegin','<div class="sm-bottom"><a href="#chapter">Все пункты и задачи главы VIII</a><a href="#final">Маяк за проливом →</a></div>');
    const nav=q('.stage-nav'),sections=[q('.sm-points'),nav,q('.layout')];
    function route(){
      closeShare();
      const hash=location.hash;
      const wasOpen=!panel.hidden;
      const hidden=extra();
      sections.forEach(x=>x.hidden=hidden);
      panel.hidden=!hidden;
      if(demo)q('.sm-own').href=id+'.html'+hash.replace('#reserve','#repeat');
      const coast=['#final','#bay','#cape'].indexOf(hash);
      q('.sm-beacon').hidden=coast>=0;
      panel.replaceChildren();
      q('.fin [data-close]')?.click();
      if(hidden){
        if(hash==='#chapter')panel.innerHTML=chapter.map(journal);
        else if(hash==='#pairs')SimOrder.mount(panel,records,chapter);
        else if(coast>=0)SimLighthouse.mount(panel,records,coast);
        else SimRecords.practice(panel,records,Number(hash.slice(-2)),Number(!hash.startsWith('#practice')),chapter.link,demo&&hash.startsWith('#reserve'));
        window.scrollTo(0,0);
        const heading=q('h2',panel);
        const focus=heading&&heading.getBoundingClientRect().bottom<window.innerHeight
          ?heading:q('.sm-pager [aria-current]',panel)||q('.sm-pager a',panel)||heading;
        focus?.focus({preventScroll:true});
      }else if(valid(hashPoint())||classic()){
        requested=hashPoint();
        q('[data-stage="1"]',nav).click();
        window.scrollTo(0,0);
      }else if(wasOpen){
        q('[aria-current]',nav)?.focus({preventScroll:true});
        nav.scrollIntoView?.({block:'start'});
      }
      presenter.refresh();
      if(!hidden&&(valid(hashPoint())||!hash)&&window.innerHeight<890){
        const submit=q('.research-predict button');
        if(submit&&submit.getBoundingClientRect().bottom>window.innerHeight){
          q('#topic-investigation .sm-board')?.scrollIntoView?.({block:'start'});
          focusQuestion();
        }
      }
      protect();
    }
    function leavePoint(event){
      if(!event.isTrusted||!event.target.closest('.stage-nav button,.stage-footer button'))return;
      closeShare();
      if(!valid(hashPoint())&&!classic())return;
      try{history.replaceState(history.state,'',location.pathname+location.search);}catch(_){}
      if(demo)q('.sm-own').href=id+'.html';
      requested=0;
    }
    document.addEventListener('click',leavePoint,true);
    window.addEventListener('hashchange',route);
    window.addEventListener('load',()=>{dock();route();},{once:true});
  }

  // A short landscape screen can fit the diagram but not the heading.
  // Keep the current focus visible and let Tab move on to the prediction.
  function focusQuestion(){
    const figure=q('#topic-investigation .research-figure');
    if(!figure||document.activeElement===document.body)return;
    const bounds=document.activeElement.getBoundingClientRect();
    if(bounds.top>=innerHeight||bounds.bottom<=0){
      figure.tabIndex=-1;
      figure.setAttribute('aria-label',q('.sm-copy h2')?.textContent||'Чертёж опыта');
      figure.focus({preventScroll:true});
    }
  }

  // A notebook belongs to one lesson. Each point remembers its own prediction,
  // control positions and opened state. Preserve the previous model's parameters.
  function observed(research){
    return !!(research?.opened&&research.changed&&research.observation.trim().length>=10&&
      (!research.values?.simPoint||research.values['s'+research.values.simPoint+'note']));
  }
  function markExperience(complete){
    const button=q('[data-stage="1"]'), icon=q('span',button);
    if(!icon)return;
    icon.textContent=complete?'✓':'1';
    button.setAttribute('aria-label','1 Опыт'+(complete?' · выполнено':''));
  }
  // Keep the original research drawing. Construct each square from the
  // displayed endpoints including when the pupil moves the old controls.
  function markRightAngles(svg){
    if(!svg||svg.querySelector('[data-square]'))return;
    const corners={
      'trig-right':['ACB'],
      'similarity-measure':['BAC','EDF'],
      'projections':['ACB','BHC']
    }[id];
    if(!corners)return;
    const points={};
    svg.querySelectorAll('circle + text').forEach(t=>{
      const c=t.previousElementSibling;
      points[t.textContent]=[+c.getAttribute('cx'),+c.getAttribute('cy')];
    });
    if(id==='similarity-measure'&&points.A&&points.B&&points.C){
      const ac=points.C[0]-points.A[0],ab=points.A[1]-points.B[1];
      // The original drawing uses the same scale for a stick and a tall
      // tree. A short shadow can be just three screen pixels on a phone.
      if(ac>0&&ac<15&&ab>0){
        const k=Math.max(2,Math.min(5,Math.floor(98/ab)));
        const w=k*ac,h=k*ab,r=Math.min(12,w*.35);
        const inset=document.createElementNS('http://www.w3.org/2000/svg','g');
        const left=(112-w)/2;
        inset.setAttribute('data-magnifier',String(k));
        inset.innerHTML='<rect x="3" y="2" width="106" height="152" rx="10" fill="#fff" stroke="#9bb7b8"/>'+
          '<g transform="translate('+left+' 114)"><path d="M0 0V-'+h+'L'+w+' 0Z" fill="#e1f2ed" stroke="#08695e" stroke-width="2"/>'+
          '<path d="M0 -'+r+'H'+r+'V0" fill="none" stroke="#08695e" stroke-width="2"/></g>'+
          '<text x="56" y="144" text-anchor="middle" font-size="24" fill="#183247">ABC ×'+k+'</text>';
        svg.append(inset);
      }
      svg.querySelectorAll('circle + text').forEach(t=>{
        const name=t.textContent,[x,y]=points[name];
        if(name==='B'&&ac<15){
          t.setAttribute('x',String(x+9));
          t.setAttribute('y',String(y-5));
        }
        if(name!=='C'&&name!=='F')return;
        if(name==='C'&&ac<10)t.previousElementSibling.setAttribute('r',String(ac/4));
        const below=name==='C'&&ac>=25;
        const dx=below?-10:5;
        t.setAttribute('x',String(Math.min(411,x+dx)));
        t.setAttribute('y',String(Math.min(214,y+(below?28:22))));
      });
    }
    if(id==='projections'){
      // Put labels outside the base even when AH is very short.
      svg.querySelectorAll('circle + text').forEach(t=>{
        const name=t.textContent,point=points[name];
        const dx={A:-27,B:7,H:-10,C:-10}[name];
        if(!point||dx===undefined)return;
        t.setAttribute('x',String(point[0]+dx));
        t.setAttribute('y',String(name==='C'?Math.max(29,point[1]-9):Math.min(214,point[1]+28)));
      });
    }
    for(const [a,v,b] of corners){
      const o=points[v];
      if(!o||!points[a]||!points[b])continue;
      const arm=p=>points[p].map((k,j)=>k-o[j]);
      const u=arm(a),w=arm(b),lu=Math.hypot(...u),lw=Math.hypot(...w);
      const width=Math.min(13,lu*.28,lw*.28);
      if(!width||Math.abs(u[0]*w[0]+u[1]*w[1])>1e-6)continue;
      const edge=(x,y)=>o.map((z,j)=>z+width*(x*u[j]/lu+y*w[j]/lw)).join(',');
      const mark=document.createElementNS('http://www.w3.org/2000/svg','path');
      mark.setAttribute('d','M'+edge(1,0)+'L'+edge(1,1)+' '+edge(0,1));
      mark.setAttribute('style','fill:none;stroke:#0c635e;stroke-width:2.5');
      mark.setAttribute('data-square',v);
      svg.append(mark);
      const t=[...svg.querySelectorAll('circle + text')].find(t=>t.textContent===v);
      if(t&&['trig-right','similarity-measure'].includes(id)){
        if(v==='A'&&lu>0&&lw<10)t.previousElementSibling.setAttribute('r',String(lw/4));
        t.setAttribute('x',String(Math.max(7,o[0]-(v==='D'?18:29))));
        t.setAttribute('y',String(Math.min(214,o[1]+28)));
      }
    }
  }

  function mount(host,unused,saved,onChange){
    const old=GeoInvestigations.clean(id,saved);
    const original=saved?.values||{};
    current=valid(requested)?requested:valid(original.simPoint)?original.simPoint:points[0];
    const isLegacy=!!saved?.opened&&!original.simPoint&&!valid(requested);
    if(classic()||isLegacy){
      const prior=original.simPoint?{...old,opened:!!original.oldOpened,
        prediction:original.oldPrediction,changed:!!original.oldChanged}:old;
      GeoInvestigations.mount(host,id,prior,s=>{
        const values={...original,...s.values,oldPrediction:s.prediction,oldOpened:+s.opened,oldChanged:+s.changed};
        markRightAngles(q('.research-svg',host));
        delete values.simPoint;
        onChange({...s,values});
      });
      markRightAngles(q('.research-svg',host));
      host.insertAdjacentHTML('afterbegin',`<div class="sm-bottom"><b>Прежняя модель и записи</b><a href="${chapter.link(current)}">Новый опыт →</a></div>`);
      return;
    }
    const n=current, data=models[n], base='s'+n;
    const v={...old.values};
    for(const [key,val] of Object.entries(original)){
      if(/^s(6[3-9]|7[0-5])[a-zA-Z]+$/.test(key))v[key]=val;
    }
    v.oldOpened=original.simPoint?Number(!!original.oldOpened):+old.opened;
    v.oldPrediction=original.simPoint?original.oldPrediction||'':old.prediction;
    v.oldChanged=original.simPoint?Number(!!original.oldChanged):+old.changed;
    v.simPoint=n;
    const state={...old,values:v};
    let chosen=String(v[base+'predict']||'');
    if(chosen!=='unsure'&&!data.choices.some((_,i)=>String(i)===chosen))chosen='';
    let opened=!!(chosen&&v[base+'opened']);
    const params={...data.start};
    if(opened)for(const c of data.controls){
      const k=v[base+c.key];
      if(Number.isInteger(k)&&k>=0&&k<c.values.length)params[c.key]=k;
    }
    function emit(){
      state.opened=opened;
      state.prediction=chosen;
      state.changed=opened;
      v[base+'predict']=chosen;
      v[base+'opened']=+opened;
      for(const [key,val] of Object.entries(params))v[base+key]=val;
      markExperience(observed(state));
      onChange(JSON.parse(JSON.stringify(state)));
    }
    function input(c){
      const tag=`<span>${c.label}</span>`;
      return c.slider||c.values.length>4?
        `<label class="sm-range">${tag}<output data-number="${c.key}"></output>
        <input type="range" min="0" step="1" max="${c.values.length-1}" data-value="${c.key}" aria-label="${c.label}"></label>`:
        `<label class="sm-choice">${tag}<select data-value="${c.key}">${c.values.map((x,j)=>`<option value="${j}">${x}</option>`).join('')}</select></label>`;
    }
    host.innerHTML=`<section class="topic-investigation sm-split" data-topic="${id}" data-experience="${n}">
      <div class="sm-board">
        <div class="sm-instrument"><span>§ ${chapter.section(n)+1} · Пункт ${n}</span><span>${chapter.pointName(n)}</span></div>
        <figure class="research-figure"></figure><div class="sm-scale" aria-live="polite"></div>
      </div>
      <div class="sm-copy">
        <p class="sm-tag">Опыт ${n-62} из 13 · 8 класс</p><h2>${data.title}</h2>
        <p class="sm-prompt">${data.prompt}</p>
        <form class="research-predict">
          <label>Мой прогноз<select aria-label="Мой прогноз"><option value="">Выбери предположение</option>
            ${data.choices.map((s,i)=>`<option value="${i}">${s}</option>`).join('')}<option value="unsure">Пока не знаю</option></select></label>
          <button type="submit" class="primary">${data.action} →</button>
        </form>
        <p class="research-feedback" role="status"></p>
        <div class="research-controls" hidden>
          ${data.controls.map(input).join('')}
          <div class="sm-buttons"><button type="button" data-compare>Было</button><button type="button" data-after>Стало</button>
          <button type="button" data-restart>Новый прогноз</button></div>
          <div class="research-readout" aria-live="polite"></div>
        </div>
      </div>
      <div class="sm-notes" hidden>
        <div class="sm-discover"><strong></strong><p>${data.discovery}</p><p class="sm-retry" hidden>${data.retry}</p></div>
        <p><b>Второй опыт.</b> ${data.compare}</p>
        <label for="observation">${data.write}</label>
        <textarea rows="2" id="observation" maxlength="5000" placeholder="Мои наблюдения…"></textarea>
        <p class="sm-fine">Блокнот урока · ${points.length>1?'для всех пунктов '+chapter.first+'–'+chapter.last:'пункт '+n}. ${demo?'Записи исчезнут при перезагрузке.':'Сохраняется в файле прогресса.'}</p>
        <details class="research-conclusion"><summary>Почему это работает</summary><p>${data.reason}</p></details>
      </div>
      <div class="sm-bottom">${n===66?'<a href="#pairs">Шесть пар · проверь порядок вершин</a>':''}<a href="#practice${n}">Новая задача · п. ${n}</a>${chapter.next(n)}</div>
    </section>
    <div class="sm-legacy"><a href="#classic">Прежняя модель урока</a></div>`;
    const get=s=>q(s,host), form=get('form'), select=get('.research-predict select'), note=get('#observation'), controls=get('.research-controls');
    const figure=get('.research-figure');
    note.value=old.observation;
    select.value=chosen;
    const motion=SimMotion(figure,n,data,params,(key,value)=>{
      params[key]=value;draw();emit();
    });
    function draw(previous=null){
      const output=data.render(params);
      figure.innerHTML=output.svg;
      q('svg',figure).classList.add('research-svg');
      motion.drawn(opened);
      if(previous)motion.animate(previous);
      get('.sm-scale').innerHTML=output.readout;
      get('.research-readout').innerHTML=opened?output.note:'';
      for(const c of data.controls){
        const field=get('[data-value="'+c.key+'"]');
        field.value=params[c.key];
        if(field.type==='range'){
          get('[data-number="'+c.key+'"]').textContent=c.values[params[c.key]];
          field.setAttribute('aria-valuetext',c.values[params[c.key]]);
        }
      }
      for(const [button,preset] of [['compare',data.start],['after',data.after]]){
        const isHere=Object.keys(preset).every(k=>preset[k]===params[k]);
        get('[data-'+button+']').setAttribute('aria-pressed',String(isHere));
      }
      form.hidden=opened;
      controls.hidden=!opened;
      get('.sm-notes').hidden=!opened;
      get('.sm-prompt').hidden=opened;
      get('.research-feedback').textContent=opened?(motion.hint||'Задай свои значения или сравни два положения.'):'';
      const right=Number(chosen)===data.correct;
      get('.sm-discover strong').textContent=chosen==='unsure'?'Что показал первый опыт':right?'Первый опыт подтвердил прогноз':'Сверь прогноз с первым опытом';
      get('.sm-retry').hidden=chosen==='unsure'||right;
    }
    function compare(preset){
      const previous={...params};
      Object.assign(params,preset);
      draw(previous);emit();
    }
    form.onsubmit=e=>{
      e.preventDefault();
      chosen=select.value||'unsure';
      opened=true;
      compare(data.after);
      if(figure.getBoundingClientRect().top<0)figure.scrollIntoView?.({block:'start'});
      const first=get('[data-value]');
      if(first.getBoundingClientRect().top>=innerHeight){
        figure.tabIndex=-1;
        figure.setAttribute('aria-label','Результат опыта. Далее можно изменить параметры.');
        figure.focus({preventScroll:true});
      }else first.focus({preventScroll:true});
    };
    select.onchange=()=>{chosen=select.value;emit();};
    controls.querySelectorAll('[data-value]').forEach(field=>{
      const change=()=>{params[field.dataset.value]=+field.value;draw();emit();};
      field.addEventListener(field.type==='range'?'input':'change',change);
    });
    get('[data-compare]').onclick=()=>compare(data.start);
    get('[data-after]').onclick=()=>compare(data.after);
    get('[data-restart]').onclick=()=>{
      opened=false;select.value=chosen='';
      compare(data.start);
      select.focus({preventScroll:true});
      if(select.getBoundingClientRect().top<0||select.getBoundingClientRect().bottom>innerHeight)
        figure.scrollIntoView?.({block:'start'});
      focusQuestion();
    };
    note.onfocus=()=>{
      const bounds=note.getBoundingClientRect();
      if(bounds.bottom>innerHeight||bounds.top<0)note.scrollIntoView?.({block:'center'});
    };
    note.oninput=()=>{
      state.observation=note.value;
      v[base+'note']=Number(note.value.trim().length>=10);
      emit();
    };
    draw();
    // Selecting a point before answering must survive the next stage and Back.
    if(valid(requested)&&original.simPoint!==n)emit();
  }

  // In the classic atlas the same cursor is used for two different questions.
  // Keep the current task and credit in GeoStore. Park the earlier example,
  // with its step and draft, locally when the pupil first starts independent work.
  const template={seed:0,taskStep:0,draft:'',practiceVersion:0,errors:0,exists:false};
  // Snapshot before this tab can leave its guided example. A later call
  // to park must not overwrite a draft created by a second tab meanwhile.
  const example=records.open('example.'+id,template);
  function guided(state){
    if(!state.currentTaskKey)return state;
    const row=example.state;
    if(!row.exists||row.seed>100000000||row.practiceVersion>1||row.taskStep>20){
      // An imported progress file contains only the active problem. Opening
      // another example must neither expose that draft nor mark it assisted.
      // Preserve a guided cursor from older, single-problem lessons.
      const legacy=state.stage===3&&state.assisted&&state.taskStep>0;
      Object.assign(row,template,{exists:true,practiceVersion:state.practiceVersion,
        seed:legacy?state.seed:state.seed===1?2:1,taskStep:legacy?state.taskStep:0,
        draft:legacy?state.draft:''});
      example.save();
    }
    return row;
  }
  function park(state){
    if(state.currentTaskKey)return;
    for(const k of Object.keys(template))example.state[k]=k==='exists'?true:state[k];
    example.save();
  }
  function flush(work){
    if(work!==example.state)return;
    const message=example.save();
    const warning=q('[data-example-warning]');
    if(warning)warning.textContent=message;
  }
  function draft(state,value){
    const active=state.stage===3?guided(state):state;
    active.draft=value.slice(0,300);
    flush(active);
  }
  function focusStage(host){
    const heading=q('h2',host);
    heading?.focus({preventScroll:true});
    const nav=q('.stage-nav');
    const before=nav.getBoundingClientRect();
    if(before.top<0||before.bottom>innerHeight/2)nav.scrollIntoView?.({block:'start'});
  }
  function focusStep(host){
    q('[data-proof],#answer,[data-action=independent-start],.stage-footer [data-action=next]',host)?.focus();
  }
  function freshAttempt(state){
    if(state.checked)return false;
    if(demo)return true;
    const remote=journal.all().units[id];
    if(!remote)return true;
    // Another tab may already have shown a solution for this exact task.
    // Reading the journal with all() leaves our merge baseline intact.
    return remote.currentTaskKey===state.currentTaskKey&&
      !remote.assisted&&!remote.checked&&!remote.repeatedTask;
  }
  function scored(host,state){
    const count=q('[data-own-count]',host), button=q('[data-stage="4"]');
    if(demo){
      if(count)count.textContent='Показ без зачёта.';
      const result=q('#answer-feedback.good',host);
      if(result)result.textContent='Верно. Это показ без зачёта.';
      return;
    }
    const result=q('#answer-feedback.good',host);
    if(result&&state._conflict)result.textContent='В другой вкладке уже есть новая запись. Проверь текущее условие перед следующей попыткой.';
    else if(result&&state.assisted)result.textContent='Верно. Это ответ после помощи или исправления. Для самостоятельной проверки возьми другую задачу.';
    if(count)count.textContent='С первого раза без подсказки — '+state.independent+'.';
    if(button&&state.independent){
      q('span',button).textContent='✓';
      button.setAttribute('aria-label','5 Самому · выполнено');
    }
  }
  function notebook(input){
    const entry=records.open('diagnosis.'+id,{text:''});
    input.maxLength=2000;
    input.value=entry.state.text;
    const note=document.createElement('p');
    note.className='sm-fine';
    input.closest('label').after(note);
    const info=demo?'Показ без сохранения.':'Этот черновик хранится в браузере отдельно от файла прогресса.';
    note.textContent=entry.warning||info;
    input.oninput=()=>{
      entry.state.text=input.value;
      note.textContent=entry.save()||info;
    };
  }

  function render(host,state){
    if(!ready)setup();
    if(state.stage!==1)current=valid(state.research?.values?.simPoint)?state.research.values.simPoint:points[0];
    document.querySelectorAll('[data-sm-point]').forEach(link=>{
      if(+link.dataset.smPoint===current)link.setAttribute('aria-current','page');
      else link.removeAttribute('aria-current');
    });
    const steps=['Идея','Опыт','Доказать','С опорой','Самому','Объяснить'];
    const research=state.research;
    const noted=observed(research);
    const passed=[false,noted,state.proof,state.guided,state.independent>0,false];
    document.querySelectorAll('.stage-nav button').forEach((b,j)=>{
      const index=Number(b.dataset.stage);
      b.title=b.textContent;
      b.setAttribute('aria-label',(j+1)+' '+steps[index]+(passed[index]?' · выполнено':''));
      b.innerHTML='<span>'+(passed[index]?'✓':j+1)+'</span><b> '+steps[index]+'</b><small>'+['Идея','Опыт','Довод','Шаги','Задача','Запись'][index]+'</small>';
    });
    const short=['Идея','Опыт','Довод','Шаги','Задача','Запись'];
    const order=[1,0,2,3,4,5];
    for(const button of host.querySelectorAll('.stage-footer button')){
      const next=button.dataset.action==='next';
      if(!next&&button.dataset.action!=='prev')continue;
      const target=order[order.indexOf(state.stage)+(next?1:-1)];
      button.title=button.textContent;
      button.textContent=next?short[target]+' →':'← '+short[target];
    }
    const figure=q(':scope > figure',host);
    if(figure&&[3,4,5].includes(state.stage)){
      const question=q('.task-question',host)||q(':scope > p:not(.step-label)',host);
      if(question)question.before(figure);
    }
    if(id==='midline'&&(state.stage===3||state.stage===4)){
      const base=host.querySelector('.midline-computing text:last-child');
      const given=host.querySelector('.task-question')?.textContent.match(/AB = \d+ см/);
      if(base&&given)base.textContent=given[0];
    }

    if(state.stage===0)markRightAngles(q('.research-svg',host));
    if(state.stage===0&&id==='similarity'){
      const bridge=q(':scope > .callout p',host);
      if(bridge)bridge.textContent='Поставь A в пару с K, B с L, C с M. От ABC к KLM коэффициент равен KL/AB. При движении обратно получишь AB/KL. При k = 1 треугольники равны.';
    }
    if(state.stage===2&&id==='similarity'&&state.proof){
      q('.stage-footer',host)?.insertAdjacentHTML('beforebegin',
        '<details><summary>Как доказать это до изучения признаков?</summary><p>У треугольников ABC и DEF углы при A и D равны. Отношение площадей треугольников с равным углом равно отношению произведений сторон, образующих этот угол. Здесь DE/AB = DF/AC = k, поэтому S₂/S₁ = k · k = k². В доказательстве с высотами использован первый признак подобия из пункта 66.</p></details>');
    }
    const diagnosis=q('#diagnosis',host);
    if(diagnosis)notebook(diagnosis);
    if(state.stage===3&&guided(state)!==state){
      const foot=q('.stage-footer',host);
      foot.insertAdjacentHTML('beforebegin','<p class="sm-fine"></p><p class="sm-warning" data-example-warning role="alert"></p>');
      foot.previousElementSibling.textContent=example.warning;
      foot.previousElementSibling.previousElementSibling.textContent=demo?'Показ без сохранения.':
        'Начатый разбор хранится в этом браузере. В файле прогресса останется черновик самостоятельной задачи.';
      const back=q('[data-action="independent-start"]',host);
      if(back){
        back.textContent='К самостоятельной задаче';
        const guide=q('p',back.previousElementSibling);
        if(guide)guide.textContent='Вернись к своей задаче. Для новой попытки выбери другой вариант.';
      }
    }
    if(state.stage===4){
      if(demo)q('.score-note p',host).textContent='Попробуй без подсказки. На экране для показа зачёта нет.';
      q('#hint-box + .muted',host)?.setAttribute('data-own-count','');
      scored(host,state);
    }
    if(state.stage===5&&demo)q('.rubric + .muted',host).textContent='Это самопроверка. В режиме показа записи не сохранятся.';
    const format=q('#answer-form + .muted',host);
    if(format){
      const own=state.stage===4;
      const step=own?null:guided(state).taskStep;
      const yesNo=id==='similarity-signs'&&(own||step>0);
      const side=id==='trig-right'&&step===0&&guided(state).practiceVersion===1;
      format.textContent=yesNo?'Запиши «да» или «нет».':side?'Введи название катета двумя буквами.':
        'Дробь запиши через /. В десятичной записи можно поставить точку или запятую. Достаточно трёх знаков после запятой.';
      q('#answer',host).placeholder=yesNo?'Да или нет':side?'Две буквы':'Число или дробь';
      q('#answer',host).maxLength=300;
    }
    const answer=q('#answer',host);
    if(answer)answer.oninput=()=>{
      const box=q('#answer-feedback',host);
      box.textContent='';box.className='feedback';
    };
    if(state.stage===4||state.stage===5){
      q('.stage-footer',host).insertAdjacentHTML('afterend',`<div class="sm-bottom">${id==='similarity-signs'?'<a href="#pairs">Сравнить шесть пар треугольников</a>':''}<a href="#practice${current}">Задача на перенос · п. ${current}</a>${chapter.next(chapter.last)}</div>`);
    }
    if(demo)host.querySelectorAll('[data-action="download"]').forEach(b=>b.hidden=true);
    presenter.refresh();
    protect();
  }

  function finish(overlay){
    q('.row',overlay).insertAdjacentHTML('beforeend',chapter.next(chapter.last));
    const count=q('.summary-grid>div:nth-child(3) p',overlay);
    const total=parseInt(count.textContent,10);
    count.textContent=demo?'Показ без зачёта.':'С первого раза без подсказки — '+total+'.';
    overlay.setAttribute('role','dialog');
    overlay.setAttribute('aria-modal','true');
    overlay.setAttribute('aria-labelledby','sm-result');
    const heading=q('h1',overlay);
    heading.id='sm-result';
    heading.tabIndex=-1;
    overlay.onkeydown=e=>{
      if(e.key==='Escape')q('[data-close]',overlay).click();
      if(e.key!=='Tab')return;
      const buttons=[...overlay.querySelectorAll('a,button')].filter(b=>!b.hidden);
      const first=buttons[0],last=buttons[buttons.length-1];
      if(e.shiftKey&&(e.target===heading||e.target===first)){e.preventDefault();last.focus();}
      else if(!e.shiftKey&&e.target===last){e.preventDefault();first.focus();}
    };
    overlay.addEventListener('click',e=>{
      if(e.target.closest('[data-close]'))q('[data-action="finish"]')?.focus();
    });
    if(!demo)return;
    q('[data-export]',overlay).hidden=true;
    for(const el of overlay.querySelectorAll('p')){
      if(el.textContent.includes('Сохранено для проверки учителем'))el.textContent='Есть текст для обсуждения.';
      if(el.textContent.includes('Результат занятия записан'))el.textContent='Показ без сохранения. Ответы останутся только до перезагрузки.';
    }
  }
  function proof(key,step){
    if(!['trig','similarity','shadow','centroid','similarity-signs'].includes(key))
      return GeoProofDiagrams.figure(key,step);
    const model=GeoProofDiagrams.model(key,step);
    if(key==='centroid'){
      // G belongs below MN. There is little room between MN and the crossing.
      model.pointOffsets={M:[23,-7],N:[-23,-7],G:[0,34]};
      model.caption=step===0?'M — середина BC, N — середина AC. Медианы AM и BN пересекаются в G.':
        'Средняя линия MN параллельна AB. Сравни треугольники GAB и GMN.';
    }else if(key==='similarity-signs'){
      model.pointOffsets={M:[-23,-7],N:[23,-7]};
      model.caption='По условию MN ∥ AB. Общая вершина треугольников — C.';
    }else{
      model.pointOffsets={A:[-6,32],B:[0,32],C:[0,-10],D:[0,32],E:[0,32],F:[0,-10]};
      if(key==='trig'){
        const start=180-Math.atan2(3,4)*180/Math.PI;
        model.labels=[];
        model.arcs=['B','E'].map(center=>({center,radius:.97,start,end:180}));
        model.caption='Равные острые углы при B и E отмечены дугами. Сопоставь противолежащие катеты и гипотенузы.';
      }else if(key==='shadow'){
        model.labels=[];
        model.caption='AB и DE — тени на горизонтальной земле в один момент. BC и EF показывают направления солнечных лучей.';
      }else if(step>=2){
        Object.assign(model.pointOffsets,{H:[0,32],K:[0,32]});
        model.rightAngles=[{vertex:'H',a:'B',b:'C'},{vertex:'K',a:'E',b:'F'}];
        model.caption='A ↔ D, B ↔ E, C ↔ F. Высоты CH и FK перпендикулярны основаниям.';
      }
    }
    return GeoProofDiagrams.render(model,{id:key,step,kind:'proof'});
  }
  function prepareTask(task){
    // Read only givens. Keep the generated question and answer intact.
    const modern=id==='trig-right'&&['sin','cos','tan'].includes(task.meta?.learningType);
    if(modern){
      const adjacent=task.meta.learningType==='cos';
      task.steps[0].question=adjacent?'Какой катет прилежит к углу A, AC или BC?':
        'Какой катет лежит напротив угла A, AC или BC?';
      task.steps[0].reason=adjacent?'Найди катет с концом в A. Гипотенуза AB не подходит.':
        'Выбери из двух катетов тот, который не касается вершины A.';
    }
    if(id==='midline'||!window.GeoTaskDiagrams?.model)return task;
    const scene=GeoTaskDiagrams.model(unit,task);
    if(!scene)return task;
    const p=scene.points;
    const [a,b,c,f]=(task.question.match(/\d+/g)||[]).map(Number);
    const note=(x,y,text)=>({at:[x,y],text});
    const gap=g=>{
      const dx=p.B[0]+g-p.D[0];
      for(const n of 'DEF')p[n][0]+=dx;
    };
    const arc=(center,radius,start,end)=>({center,radius,start,end});
    if(id==='similarity'){
      gap(3.6);
      scene.pointOffsets={A:[-18,19],B:[16,19],D:[-16,19],E:[18,19],C:[0,-10],F:[0,-10]};
      scene.caption='Площадь ABC равна '+b+' см². Стороны DEF в '+a+' раза длиннее соответствующих сторон ABC.';
    }
    if(id==='similarity-signs'){
      // The renderer uses 296 × 170 units for the plot. Leave a row
      // above F and a row below AB even in the tallest pair.
      gap(Math.max(3,2.16*p.F[1]-p.B[0]-(p.E[0]-p.D[0])));
      scene.labels=[];
      scene.arcs=[arc('A',.72,0,a),arc('B',.72,180-b,180),arc('D',.9,0,c)];
      if(a+b===90)scene.rightAngles=[{vertex:'C',a:'A',b:'B'}];
      if(f===90)scene.rightAngles.push({vertex:'F',a:'D',b:'E'});
      else scene.arcs.push(arc('F',.7,180+c,180+c+f));
      // Keep each value attached to its vertex when the renderer moves labels.
      scene.pointLabels={A:'A '+a+'°',B:'B '+b+'°',D:'D '+c+'°',F:'F '+f+'°'};
      scene.pointOffsets={A:[0,35],B:[-4,35],D:[6,35],E:[17,22],C:[0,-9],F:[0,-9]};
      scene.caption='В ABC известны углы A и B, в DEF — углы D и F.';
    }
    if(id==='centers'){
      scene.pointOffsets={G:[0,-17],M:[23,-7],N:[-22,-7]};
      scene.labels[0].text='AM = '+a+' см';
      scene.caption='G — пересечение медиан. Найди длину отрезка AG.';
    }
    if(id==='projections'){
      const full=a+b;
      scene.pointOffsets={A:[-17,18],B:[17,18],C:[18,-8],H:[0,34]};
      scene.labels=[note(.23*full,-.32*full,'AH='+a),note(.77*full,-.32*full,'HB='+b)];
      scene.caption='Длины даны в сантиметрах. Выделена высота CH к гипотенузе AB.';
    }
    if(id==='similarity-measure'){
      // Reserve room between B and D even for tall objects and short shadows.
      gap(Math.max(.2*(b+c),.4*p.F[1]));
      scene.pointOffsets={A:[-18,20],B:[9,32],C:[-18,-10],D:[-9,32],E:[17,20],F:[-18,-10]};
      // A short leg can be only 11 px tall. Name all three given lengths
      // in the caption and highlight the unknown segment, without a value.
      scene.labels=[];
      scene.segments=[{a:'D',b:'F',accent:true}];
      scene.caption='Высота шеста AC = '+a+' м. Его тень AB = '+b+' м. Тень дерева DE = '+c+' м. Найди высоту DF.';
    }
    if(id==='trig-right'){
      // In a saved task the acute angle α is at B. In the current family it is at A.
      const [x,y,u,v]=modern?[a,b,'A','B']:[b,a,'B','A'];
      scene.rightAngles=[{vertex:'C',a:'A',b:'B'}];
      scene.pointOffsets={C:[-18,19],[u]:[18,19],[v]:[-18,-7]};
      scene.arcs=[arc(u,x*.14,180-Math.atan2(y,x)*180/Math.PI,180)];
      scene.labels=[note(-.24*y,y/2,y),note(x/2,-.25*y,x),note(.63*x,.63*y,c)];
      if(!modern)scene.labels.push(note(.71*x,.098*y,'α'));
      scene.caption=modern?'Дуга отмечает угол A.':'Дуга отмечает угол α при вершине B.';
    }
    task.meta.scene=scene;
    return task;
  }

  // A segment is undirected. Accept the corresponding glyphs from a
  // Russian keyboard without changing the rules for numbers or for angles.
  function check(value,expected){
    if(id==='trig-right'&&(expected==='AC'||expected==='BC')){
      const letters=value.toUpperCase().replace(/\s/g,'').replace(/[АВС]/g,c=>({А:'A',В:'B',С:'C'})[c]);
      if(!letters)return GeoTasks.check('',expected);
      if(!/^(AC|CA|BC|CB|AB|BA)$/.test(letters))
        return {status:'format',message:'Введи две разные буквы треугольника ABC.'};
      value=letters[0]==='C'?letters[1]+'C':letters;
    }
    return GeoTasks.check(value,expected);
  }
  function feedback(t,value,fallback){
    const intermediate=t.steps[0].answer;
    switch(id){
      case 'similarity':return value===t.answer/Math.sqrt(intermediate)?
        'Ты увеличил площадь как длину. Измени в том же отношении ещё и высоту.':
        'Сначала возведи в квадрат отношение длин. Во столько раз увеличится площадь.';
      case 'similarity-signs':return 'Вычти из 180° два известных угла второго треугольника. Сравни пары углов независимо от порядка.';
      case 'midline':return value===2*t.answer?'Это длина основания. Найди её половину.':'Мысленно продолжи AM до C. Сравни AC и CM, затем AB и MN.';
      case 'centers':return value===t.answer/2?'Ты нашёл GM. Для AG от вершины возьми две такие части.':'Раздели AM на три равные части. От A до G отсчитай две из них.';
      case 'projections':return value===intermediate?'Это квадрат высоты. Извлеки положительный корень.':'Найди произведение проекций на гипотенузу. Как оно связано с квадратом высоты?';
      case 'similarity-measure':return value===intermediate?'Это отношение теней. Примени его к высоте шеста.':'Раздели тень дерева на тень шеста. Во столько же раз возрастают высоты.';
      case 'trig-right':return /косинус/.test(t.question)?'Раздели прилежащий к углу A катет на гипотенузу.':
        /тангенс/.test(t.question)?'Раздели противолежащий катет на прилежащий.':'Раздели противолежащий катет на гипотенузу.';
      default:return fallback;
    }
  }
  return {demo,proof,check,freshAttempt,focusStage,mount,openStore,render,finish,feedback,prepareTask,observed,guided,park,flush,draft,focusStep,scored};
})();
