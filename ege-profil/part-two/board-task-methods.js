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
  const targeted=task=>['cyclic','variable-log-inequality'].includes(task.meta?.kind);
  function empty(task){
    const idea=geometry(task);
    if(idea)return {picks:idea.steps.map(emptyPair)};
    if(targeted(task))return {draft:'',checkedBy:'',firstError:null,error:null,mask:0,maskChecked:false,picks:emptyPair()};
    if(rational(task))return {draft:'',checkedBy:'',open:false,sign:emptyPair()};
    return null;
  }
  function restoreRecovery(task,v){
    if(v===undefined||v===null&&targeted(task))return empty(task);
    if(targeted(task)&&v&&Object.hasOwn(v,'error')&&!Object.hasOwn(v,'firstError'))return {...v,firstError:v.error};
    return v;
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
    if(targeted(task))return validCorrection(task,v);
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
  function correctionTarget(task,value){
    if(task.meta.kind==='cyclic')return labs.trapezoidProjectionPart(task,value,root.ProfileCheck);
    const points=labs.logDomainPoints(task);
    const answer=root.ProfilePartTwoState.openAnswer(task.independentFinal,value,null,points);
    return Number.isInteger(answer.domainIndex)?answer.domainIndex:null;
  }
  function validCorrection(task,v){
    if(!keys(v,['draft','checkedBy','firstError','error','mask','maskChecked','picks'])||typeof v.draft!=='string'||v.draft.length>240||
      !(v.checkedBy===''||Object.hasOwn(roles,v.checkedBy))||!Number.isInteger(v.mask)||v.mask<0||v.mask>7||typeof v.maskChecked!=='boolean')return false;
    const isTrap=task.meta.kind==='cyclic';
    if(!pairOK(v.picks,isTrap?2:8)||isTrap&&(v.mask!==0||v.maskChecked)||v.maskChecked&&v.mask!==v.picks.last?.option)return false;
    if(v.error===null)return v.firstError===null&&!v.mask&&!v.maskChecked&&v.picks.first===null;
    const knownError=entry=>keys(entry,['text','by'])&&typeof entry.text==='string'&&entry.text.length<=240&&
      Object.hasOwn(roles,entry.by)&&correctionTarget(task,entry.text)!==null;
    return knownError(v.firstError)&&knownError(v.error);
  }
  function mountCorrection(host,figure,task,v,actor,send){
    const isTrap=task.meta.kind==='cyclic';
    const source=isTrap?task.steps[2]:task.independentFinal;
    add(host,'h3',isTrap?'Длина проекции диагонали':'Проверка области определения');
    const form=add(host,'form'),label=add(form,'label',isTrap?source.prompt:source.label);
    label.htmlFor='repair-draft';
    const input=add(form,'input');Object.assign(input,{id:'repair-draft',type:'text',value:v.draft,maxLength:240,autocomplete:'off'});
    if(!isTrap)add(form,'p',source.format);
    const button=add(form,'button',isTrap?'Проверить длину':'Проверить множество');button.type='submit';button.id='repair-check';
    const outlet=add(host,'div');
    function draw(){
      outlet.replaceChildren();host.querySelector('#trapezoid-projection-repair')?.remove();
      if(v.checkedBy){
        let result;
        if(isTrap){
          const valid=root.ProfilePartTwoState.recognize(source,v.draft,root.ProfileCheck);
          const correct=root.ProfilePartTwoState.matches(source.answers,v.draft,root.ProfileCheck);
          result=correct?'Длина проекции верна.':valid.recognized?'Сверьте проекции концов диагонали.':valid.format;
        }else{
          const check=root.ProfilePartTwoState.openAnswer(source,v.draft,null,labs.logDomainPoints(task));
          result=check.correct?'Множество решений верно.':check.recognized?check.hint:source.format;
        }
        const feedback=add(outlet,'p',roles[v.checkedBy]+'. '+result);
        feedback.setAttribute('role','status');feedback.dataset.repairResult='';
      }
      if(!v.error)return;
      const target=correctionTarget(task,v.error.text);
      add(outlet,'p','Исходная попытка · '+roles[v.firstError.by]+' · '+v.firstError.text).dataset.repairOriginal='';
      if(v.firstError.text!==v.error.text||v.firstError.by!==v.error.by)
        add(outlet,'p','Сейчас разбираем · '+roles[v.error.by]+' · '+v.error.text).dataset.repairCurrent='';
      const status=add(outlet,'p');status.dataset.repairActions='';
      function trace(){
        if(!v.picks.first)return;
        const show=pick=>roles[pick.by]+' — '+(isTrap?(target==='side'?['H','K']:['H','B'])[pick.option]
          :labs.logDomainChoiceLabels(task,target,pick.option));
        status.textContent='Первый выбор: '+show(v.picks.first)+'. Последний выбор: '+show(v.picks.last)+'.';
      }
      trace();
      if(isTrap){
        labs.trapezoidProjectionRepair(form,figure.querySelector('svg'),target,false,{
          selected:v.picks.last?.option,onChoice:index=>{record(v.picks,index,actor());trace();send();}
        });
      }else{
        const points=labs.logDomainPoints(task);
        outlet.append(labs.logDomainCheck(host.ownerDocument,task,target,points[target],{
          mask:v.mask,checked:v.maskChecked?v.picks.last?.option:undefined,
          onSelect:mask=>{v.mask=mask;v.maskChecked=false;send();},
          onCheck:mask=>{v.maskChecked=true;record(v.picks,mask,actor());trace();send();}
        }));
      }
    }
    input.oninput=()=>{v.draft=input.value;v.checkedBy='';draw();send();};
    form.onsubmit=event=>{
      event.preventDefault();v.checkedBy=actor();
      if(correctionTarget(task,v.draft)!==null&&v.error?.text!==v.draft){
        v.error={text:v.draft,by:actor()};v.firstError??=v.error;v.picks=emptyPair();v.mask=0;v.maskChecked=false;
      }
      draw();send();
    };
    draw();
  }

  function emptyArgument(){
    return {open:false,choice:-1,draft:'',hintBy:'',revealBy:'',first:null,last:null,count:0};
  }
  const knownRole=value=>typeof value==='string'&&Object.hasOwn(roles,value);
  function validArgument(item,v){
    if(!keys(v,Object.keys(emptyArgument()))||typeof v.open!=='boolean'||![-1,0,1].includes(v.choice)||
      typeof v.draft!=='string'||v.draft.length>120||![v.hintBy,v.revealBy].every(by=>by===''||knownRole(by))||
      !Number.isSafeInteger(v.count)||v.count<0)return false;
    if(v.count===0)return v.first===null&&v.last===null&&!v.revealBy;
    const attemptOK=a=>keys(a,['choice','evidence','by','correct','helped'])&&knownRole(a.by)&&typeof a.correct==='boolean'&&
      typeof a.helped==='boolean'&&labs.judgeArgument(item,a.choice,a.evidence)===a.correct;
    if(!attemptOK(v.first)||!attemptOK(v.last)||v.first.helped&&!v.hintBy||v.last.helped&&!v.hintBy&&!v.revealBy)return false;
    if(v.count===1&&!Object.keys(v.first).every(k=>v.first[k]===v.last[k]))return false;
    if(v.first.correct&&v.count>1)return false;
    return !v.last.correct||v.choice===v.last.choice&&v.draft.trim()===v.last.evidence;
  }
  function mountArgument(host,item,v,actor,send,active,openTask){
    function draw(focus){
      host.replaceChildren();
      const toggle=add(host,'button',v.open?'Свернуть проверку':'Проверить чужое рассуждение');
      toggle.type='button';toggle.id='argument-toggle';toggle.setAttribute('aria-expanded',String(v.open));
      toggle.onclick=()=>{if(active()){v.open=!v.open;draw(v.open?'#argument-heading':'#argument-toggle');send();}};
      if(v.open){
        const heading=add(host,'h3','Проверка чужого рассуждения');heading.id='argument-heading';heading.tabIndex=-1;
        add(host,'p',item.statement);
        const form=add(host,'form'),choices=add(form,'fieldset');add(choices,'legend','Какая запись верна?');
        const editable=()=>active()&&host.contains(form)&&!v.last?.correct;
        for(const [choice,text] of item.records.entries()){
          const label=add(choices,'label');label.className='argument-option';
          const radio=add(label,'input');Object.assign(radio,{type:'radio',name:'argument-record',value:String(choice),required:true,
            checked:v.choice===choice,disabled:Boolean(v.last?.correct)});
          add(label,'span',(choice?'Б. ':'А. ')+text);
          radio.onchange=()=>{if(editable()&&radio.checked){v.choice=choice;send();}};
        }
        const label=add(form,'label',item.probe);label.htmlFor='argument-value';
        const input=add(form,'input');Object.assign(input,{id:'argument-value',type:'text',required:true,
          maxLength:120,autocomplete:'off',value:v.draft,readOnly:Boolean(v.last?.correct)});
        input.oninput=()=>{if(editable()){v.draft=input.value;input.setCustomValidity('');send();}};
        const actions=add(form,'div');actions.className='stage-actions';
        const submit=add(actions,'button','Проверить запись и вычисление');submit.type='submit';submit.disabled=Boolean(v.last?.correct);
        form.onsubmit=event=>{
          event.preventDefault();if(!editable())return;
          const evidence=v.draft.trim(),correct=labs.judgeArgument(item,v.choice,evidence);
          if(correct===null){input.setCustomValidity('Введите число или числовое выражение.');input.reportValidity();return;}
          const attempt={choice:v.choice,evidence,by:actor(),correct,helped:Boolean(v.hintBy||v.revealBy)};
          v.first??=attempt;v.last=attempt;v.count++;draw('#argument-history');send();
        };
        if(!v.hintBy&&!v.revealBy&&!v.last?.correct){
          const tip=add(actions,'button','Взять подсказку');tip.type='button';tip.id='argument-help';
          tip.onclick=()=>{if(editable()){v.hintBy=actor();draw('#argument-hint');send();}};
        }
        if(v.hintBy){
          const tip=add(host,'p','Подсказку открыл участник «'+roles[v.hintBy]+'». '+item.hint);
          tip.id='argument-hint';tip.className='hint';tip.tabIndex=-1;
        }
        const result=add(host,'div');result.id='argument-history';result.setAttribute('role','status');result.tabIndex=-1;
        const describe=a=>roles[a.by]+' · запись '+(a.choice?'Б':'А')+' · '+a.evidence+' · '+
          (a.helped?'с помощью':'без подсказки')+'. '+(a.correct?'Обе части верны.':'Ответ требует исправления.');
        if(v.first)add(result,'p','Первая попытка. '+describe(v.first));
        if(v.count>1)add(result,'p','Последняя попытка. '+describe(v.last));
        if(v.first&&!v.last.correct&&!v.revealBy){
          const reveal=add(host,'button','Посмотреть разбор моей попытки');reveal.type='button';reveal.id='argument-reveal';
          reveal.onclick=()=>{if(editable()){v.revealBy=actor();draw('#argument-explanation');send();}};
        }
        if(v.last?.correct||v.revealBy){
          const title=add(host,'h4','Разбор');title.id='argument-explanation';title.tabIndex=-1;
          if(v.revealBy)add(host,'p','Разбор по просьбе участника «'+roles[v.revealBy]+'».');
          add(host,'p',item.explanation);
          const source=add(host,'button','Разобрать исходную задачу на доске');source.type='button';source.id='argument-source';
          source.onclick=()=>{if(active()&&host.contains(source)){v.open=false;openTask(item.anchor);}};
        }
      }
      if(focus)host.querySelector(focus)?.focus({preventScroll:true});
    }
    draw();
  }
  function emptyComparison(group){
    const pair=labs.methodComparisons[group];
    return pair?{open:false,at:0,picks:pair.cases.map(emptyPair)}:null;
  }
  function validArgumentChecks(checks){
    return !!checks&&typeof checks==='object'&&!Array.isArray(checks)&&Object.entries(checks).every(([group,value])=>
      Object.hasOwn(labs.methodComparisons,group)&&validArgument(labs.methodComparisons[group].argumentCheck,value));
  }
  function validComparison(group,v){
    const pair=labs.methodComparisons[group];
    if(!pair)return v===null;
    return keys(v,['open','at','picks']) && typeof v.open==='boolean' &&
      Number.isInteger(v.at) && v.at>=0 && v.at<pair.cases.length &&
      Array.isArray(v.picks) && v.picks.length===pair.cases.length && v.picks.every(p=>pairOK(p,pair.choices.length));
  }
  function mountComparison(host,group,v,actor,send,openTask,argumentSession){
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
        const argument=add(host,'section');argument.id='room-argument';
        mountArgument(argument,pair.argumentCheck,argumentSession.work,actor,argumentSession.save,()=>argumentSession.active()&&host.contains(argument),id=>{
          v.open=false;openTask(id);
        });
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
    else if(targeted(task))mountCorrection(host,figure,task,state,actor,send);
    else mountSign(host,task,state,actor,send);
  }
  root.ProfileBoardTaskMethods={empty,restoreRecovery,valid,mount,emptyArgument,validArgumentChecks,emptyComparison,validComparison,mountComparison};
})(window);
