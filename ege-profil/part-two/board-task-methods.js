/* Classroom state for the existing first-move and sign-recovery exercises.
 * The room records roles and choices for this task, never a personal history. */
(function(root){
  'use strict';
  const labs=root.ProfilePartTwoLabs;
  const roles={teacher:'Учитель',student:'Ученик',local:'Участник'};
  const keys=(object,names)=>!!object && typeof object==='object' && !Array.isArray(object) &&
    Object.keys(object).length===names.length && names.every(k=>Object.hasOwn(object,k));
  const sameChoice=(a,b)=>a?.option===b?.option && a?.by===b?.by;
  const entryOK=(a,count)=>keys(a,['option','by']) && Number.isInteger(a.option) && a.option>=0 &&
    a.option<count && typeof a.by==='string' && Object.hasOwn(roles,a.by);
  const emptyPair=()=>({first:null,last:null});
  const pairOK=(v,count)=>keys(v,['first','last']) && (v.first===null && v.last===null ||
    entryOK(v.first,count) && entryOK(v.last,count));
  function record(pair,option,by){
    const pick={option,by};
    pair.first??=pick;
    pair.last=pick;
  }
  const geometry=task=>task.meta?.kind==='altitude'?labs.altitudeIdea:
    task.meta?.kind==='projection'?labs.projectionIdea:null;
  const rational=task=>task.meta?.kind==='rational-repeated';
  const signResult=(t,v)=>root.ProfilePartTwoState.openAnswer(t.independentFinal,v.draft,t.meta.b-1);
  function empty(task){
    const idea=geometry(task);
    if(idea)return {picks:idea.steps.map(emptyPair)};
    if(rational(task))return {draft:'',checkedBy:'',open:false,sign:emptyPair()};
    return null;
  }
  function valid(task,v){
    const idea=geometry(task);
    if(idea){
      if(!keys(v,['picks']) || !Array.isArray(v.picks) || v.picks.length!==idea.steps.length)return false;
      let active=true;
      return v.picks.every((p,i)=>{
        const step=idea.steps[i];
        if(!pairOK(p,step.options.length) || !active && p.first!==null ||
          p.first?.option===step.correct && !sameChoice(p.first,p.last))return false;
        active=p.last?.option===step.correct;
        return true;
      });
    }
    if(!rational(task))return v===null;
    if(!keys(v,['draft','checkedBy','open','sign']) || typeof v.draft!=='string' || v.draft.length>240 ||
      !(v.checkedBy==='' || Object.hasOwn(roles,v.checkedBy)) || typeof v.open!=='boolean' || !pairOK(v.sign,3))return false;
    return v.open ? !!v.checkedBy && Number.isSafeInteger(signResult(task,v).leftProbe) : v.sign.first===null;
  }
  function add(parent,tag,text){
    const node=parent.ownerDocument.createElement(tag);node.textContent=text||'';parent.append(node);return node;
  }
  function choiceList(host,pairs,steps){
    const list=add(host,'ol');list.dataset.choices='';
    for(const [i,p] of pairs.entries()){
      if(!p.first)break;
      const step=steps[i],note=add(list,'li');
      const describe=c=>roles[c.by]+' — '+step.options[c.option]+' ('+(c.option===step.correct?'верно':'нужно исправить')+')';
      note.textContent=sameChoice(p.first,p.last)?describe(p.last):'Первый выбор: '+describe(p.first)+'. Последний выбор: '+describe(p.last)+'.';
    }
  }
  function mountGeometry(host,figure,idea,v,actor,send){
    const svg=figure.querySelector('svg');
    const vertices=idea===labs.altitudeIdea?labs.markTriangleAltitude(svg):null;
    function draw(){
      host.replaceChildren();
      add(host,'h3','Первый ход к доказательству');
      const unset=v.picks.findIndex((p,i)=>p.last?.option!==idea.steps[i].correct);
      const stage=unset<0?idea.steps.length:unset;
      if(stage>=idea.revealAt){
        if(vertices)labs.shadeAltitudeTriangles(svg,vertices);else labs.highlightProjection(svg);
      }
      const step=idea.steps[stage],prompt=add(host,'p',step?.prompt||idea.finish);
      prompt.dataset.methodPrompt='';
      if(step){
        const options=add(host,'div');options.className='stage-actions';
        step.options.forEach((label,index)=>{
          const button=add(options,'button',label);button.type='button';
          button.dataset.methodChoice=String(index);
          button.setAttribute('aria-pressed',String(v.picks[stage].last?.option===index));
          button.onclick=()=>{record(v.picks[stage],index,actor());draw();host.querySelector('[data-method-prompt]').focus({preventScroll:true});send();};
        });
      }
      prompt.tabIndex=-1;
      const last=v.picks[stage]?.last?stage:stage-1;
      const text=last<0?'':idea.steps[last].feedback[v.picks[last].last.option];
      const result=add(host,'p',text);result.setAttribute('role','status');result.dataset.methodFeedback='';
      choiceList(host,v.picks,idea.steps);
    }
    draw();
  }
  function mountSign(host,task,v,actor,send){
    add(host,'h3','Полное множество решений');
    const field=task.independentFinal,label=add(host,'label',field.label);
    label.htmlFor='sign-draft';
    const input=add(host,'input');Object.assign(input,{id:'sign-draft',type:'text',value:v.draft,maxLength:240,autocomplete:'off'});
    add(host,'p',field.format);
    const submit=add(host,'button','Проверить множество');submit.type='button';submit.id='sign-check';
    const outlet=add(host,'div');
    function draw(){
      outlet.replaceChildren();
      if(!v.checkedBy)return;
      const answer=signResult(task,v);
      const feedback=add(outlet,'p',roles[v.checkedBy]+'. '+
        (answer.correct?'Множество решений верно. Обсудите письменное обоснование.':answer.recognized?answer.hint:field.format));
      feedback.setAttribute('role','status');
      if(!Number.isSafeInteger(answer.leftProbe))return;
      if(!v.open){
        const button=add(outlet,'button','Проверить один промежуток на числовом примере');button.type='button';
        button.onclick=()=>{v.open=true;draw();outlet.querySelector('fieldset button').focus();send();};
        return;
      }
      const probe=labs.signProbe(host.ownerDocument,task,answer.leftProbe,v.sign.last?.option??-1,index=>{
        record(v.sign,index,actor());showChoices();send();
      });
      outlet.append(probe);
      const choices=add(outlet,'div');
      function showChoices(){choices.replaceChildren();choiceList(choices,[v.sign],[{options:['−','0','+'],correct:2}]);}
      showChoices();
    }
    input.oninput=()=>{v.draft=input.value;v.checkedBy='';v.open=false;v.sign=emptyPair();draw();send();};
    submit.onclick=()=>{v.checkedBy=actor();draw();send();};
    input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();submit.click();}};
    draw();
  }
  function emptyComparison(group){
    const pair=labs.methodComparisons[group];
    return pair?{open:false,at:0,picks:pair.cases.map(emptyPair)}:null;
  }
  function validComparison(group,v){
    const pair=labs.methodComparisons[group];
    if(!pair)return v===null;
    return keys(v,['open','at','picks']) && typeof v.open==='boolean' &&
      Number.isInteger(v.at) && v.at>=0 && v.at<pair.cases.length &&
      Array.isArray(v.picks) && v.picks.length===pair.cases.length && v.picks.every(p=>pairOK(p,pair.choices.length));
  }
  function mountComparison(host,group,v,actor,send,openTask){
    host.replaceChildren();host.hidden=!v;
    if(!v)return;
    const pair=labs.methodComparisons[group];
    function draw(focusSelector){
      host.replaceChildren();
      const toggle=add(host,'button',v.open?'Вернуться к рабочей задаче':'Сравнить два условия · №'+group);
      toggle.type='button';toggle.id='compare-toggle';toggle.setAttribute('aria-expanded',String(v.open));
      toggle.onclick=()=>{v.open=!v.open;draw('#compare-toggle');send();};
      if(v.open){
        const question=add(host,'h2',pair.question);question.id='compare-question';
        const cards=add(host,'div');cards.className='grid';cards.setAttribute('aria-label','Сравниваемые условия');
        pair.cases.forEach((item,i)=>{
          const card=add(cards,'div');card.className='panel';
          const letter=i===0?'А':'Б',label=add(card,'h3','Условие '+letter);label.id='compare-label-'+i;
          add(card,'p',item.text).dataset.compareText=String(i);
          const button=add(card,'button','Ответить для условия '+letter);button.type='button';
          button.dataset.compareCase=String(i);button.setAttribute('aria-pressed',String(v.at===i));
          button.onclick=()=>{v.at=i;draw('[data-compare-case="'+i+'"]');send();};
        });
        const item=pair.cases[v.at],p=v.picks[v.at],letter=v.at===0?'А':'Б';
        const groupLabel=add(host,'h3','Ваш ход для условия '+letter);groupLabel.id='compare-active';
        const buttons=add(host,'div');buttons.className='stage-actions';
        pair.choices.forEach((text,i)=>{
          const choice=add(buttons,'button',text);choice.type='button';choice.dataset.compareOption=String(i);
          choice.setAttribute('aria-pressed',String(p.last?.option===i));
          choice.onclick=()=>{record(p,i,actor());draw('[data-compare-option="'+i+'"]');send();};
        });
        const feedback=add(host,'p',p.last?(p.last.option===item.answer?'Верно. ':'Проверьте выбор. ')+item.why:'');
        feedback.id='compare-feedback';feedback.setAttribute('role','status');
        const history=add(host,'div');history.id='compare-history';
        choiceList(history,[p],[{options:pair.choices,correct:item.answer}]);
        const open=add(host,'button','Разобрать задачу '+letter+' на доске');open.type='button';open.id='compare-open-task';
        open.onclick=()=>{v.open=false;openTask(item.id);};
      }
      if(focusSelector)host.querySelector(focusSelector)?.focus({preventScroll:true});
    }
    draw();
  }
  function mount(host,figure,task,state,actor,send){
    host.replaceChildren();host.hidden=!state;
    if(!state)return;
    const idea=geometry(task);
    if(idea)mountGeometry(host,figure,idea,state,actor,send);
    else mountSign(host,task,state,actor,send);
  }
  root.ProfileBoardTaskMethods={empty,valid,mount,emptyComparison,validComparison,mountComparison};
})(window);
