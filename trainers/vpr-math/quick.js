/* Short individual check. Separate from the full one-question-per-lesson run. */
(function installQuick(root) {
  'use strict';
  const base7 = ['g7-equations','g7-linear-function','g7-data','g7-triangles'];
  const base8 = ['g8-quadratics','g8-percent','g8-pythagoras','g8-probability'];
  const topics = {
    g5: ['g5-order','g5-parts','g5-volume','g5-geometry','g5-logic'],
    g6: ['g6-fractions','g6-percent','g6-coordinates','g6-geometry','g6-motion'],
    g7: [...base7,'g7-logic'], g7u: [...base7,'g7u-counting'],
    g8: [...base8,'g8-similarity'], g8u: [...base8,'g8u-rational-equations'],
    g10: ['g10-powers','g10-trig-values','g10-graphs-read','g10-stereometry','g10-conditional']
  };
  const ru = {
    prompt: 'Что стоит повторить?',
    intro: 'Пять задач примерно на 10 минут. Записывай решение в тетради. Если сомневаешься, пропусти вопрос. Разбор откроется в конце.',
    next: 'Сохранить ответ', skip: 'Пропустить', finish: 'Составить план',
    start: 'Начать проверку', resume:'Продолжить проверку', restart:'Другой набор',
    transfer: 'Взять четыре ответа из другого уровня',
    common: 'Первые четыре темы общие для двух уровней. Пятое задание зависит от выбранного уровня.',
    progress: ({index,total}) => 'Задание '+index+' из '+total,
    summary: ({right,total}) => 'Верных ответов — '+right+' из '+total,
    result: 'Мой план повторения', ok:'Верно', missed:'Пропуск', wrong:'Нужно проверить',
    note:'Это проба по пяти темам. Она не даёт школьной отметки и не засчитывает самостоятельное решение в курсе.',
    compare:'Сверить с решением', answer:'Твой ответ', all:'Задания получились. Попробуй решить новую задачу без подсказки.',
    priorities:'Сначала разбери ошибки, потом вернись к пропускам. Открой тему и проверь способ на новой задаче.',
    course:'К программе курса', try:'Новая задача', review:'Разобрать задачу', full:'Проверить все темы',
    short:'Быстрая проверка · 10 минут', plan:'Открыть план повторения'
  };
  const sibling = {g7:'g7u',g7u:'g7',g8:'g8u',g8u:'g8'};
  function options(lesson) {
    // Prefer intermediate problems, with a different structure on repeat.
    return [2,1,3,0,4,5].map(i=>lesson.tasks[i]).filter(t=>t.steps.at(-1).answer.kind!=='choice'&&!t.assessAllSteps);
  }
  function create(route,store,lessons,common) {
    const prior=store.quick[route];
    const ids=topics[route].map((key,i)=>{
      if(common && i<4) return common.ids[i];
      const choices=options(lessons.get(key));
      const pos=choices.findIndex(t=>t.id===prior?.ids[i]);
      const cycle=choices.slice(pos+1).concat(choices.slice(0,pos+1));
      return (cycle.find(t=>!store.learning.exposed[t.id]&&!store.attempts['solo:'+t.id]&&t.id!==prior?.ids[i])||cycle[0]).id;
    });
    const answers=ids.map((_,i)=>common && i<4?common.answers[i]:null);
    return {ids, index:common?4:0, answers, started:Math.max(Date.now(),(prior?.started||0)+1)};
  }
  function sanitize(input,lessons) {
    const clean={};
    for(const [route,keys] of Object.entries(topics)) {
      const s=input?.[route];
      if (!s||!Number.isSafeInteger(s.started)||s.started<1||s.started>8640000000000000||
          !Number.isInteger(s.index)||s.index<0||s.index>keys.length||
          !Array.isArray(s.ids)||s.ids.length!==keys.length||
          !Array.isArray(s.answers)||s.answers.length!==keys.length) continue;
      if (!keys.every((key,i)=>{
        const task=options(lessons.get(key)).find(t=>t.id===s.ids[i]);
        const value=s.answers[i];
        return task&&(value===null||(i<s.index&&typeof value==='string'&&value.length<=160&&
          root.VPRCore.judge(task.steps.at(-1).answer,value).valid));
      })) continue;
      clean[route]={ids:[...s.ids],answers:[...s.answers],index:s.index,started:s.started};
    }
    return clean;
  }
  function merge(saved,other) {
    for(const [route,s] of Object.entries(other)) {
      const old=saved[route];
      if(!old||old.started<s.started||(old.started===s.started&&old.index<s.index)) saved[route]=s;
    }
  }
  const done = s => s && s.index===s.ids.length;
  function mount(ctx) {
    const {store,lessons,tasks,routes,esc,taskStatement,taskButton,routeButton,crumb,renderAnswer,save,render,markExposure,written,solutionModel}=ctx;
    const C=root.VPRCore;
    const btn=(key,text,style='')=>'<button type="button" class="btn '+style+'" data-quick="'+key+'">'+text+'</button>';
    function results(route,s) {
      const rows=s.ids.map((id,i)=>{
        const {lesson,task}=tasks.get(id);
        const value=s.answers[i];
        const state=value===null?'missed':C.judge(task.steps.at(-1).answer,value).correct?'ok':'wrong';
        return {lesson,task,value,state,rank:['wrong','missed','ok'].indexOf(state)};
      }).sort((a,b)=>a.rank-b.rank);
      const right=rows.filter(r=>r.state==='ok').length;
      return '<section class="result-hero"><div class="eyebrow">'+esc(routes.get(route).title)+'</div><h1>'+ru.result+'</h1><h2>'+
        ru.summary({right,total:rows.length})+'</h2><p>'+(right===rows.length?ru.all:ru.priorities)+'</p></section>'+
        '<div class="result-list">'+rows.map(({lesson,task,value,state})=>{
          const fresh=root.VPRLearningProgress?.freshTask(store,lesson,task)||root.VPRLearningProgress?.freshTask(store,lesson,null);
          const link=state==='ok'?(fresh?taskButton(route,lesson.id,fresh.id,ru.try,'solo','btn small secondary','fresh'):''):
            taskButton(route,lesson.id,task.id,ru.review,'learn','btn small');
          const model=solutionModel(lesson,task);
          return '<article class="result-item" data-quick-result="'+state+'"><div class="result-item-head"><h3>'+esc(lesson.title)+
            '</h3><span class="'+(state==='ok'?'badge-ok':'badge-review')+'">'+ru[state]+'</span></div>'+
            (value===null?'':'<p>'+ru.answer+' — '+esc(value)+'</p>')+'<details><summary>'+ru.compare+'</summary>'+
            taskStatement(lesson,task,'',false)+(written(lesson,task,model)||model)+'</details>'+link+'</article>';
        }).join('')+'</div><p class="inline-note">'+ru.note+'</p><div class="route-actions">'+
        routeButton(route,ru.course)+btn('start',ru.restart,'secondary')+
        (ctx.onlineLink?ctx.onlineLink({view:'diagnostic',route},ru.full):
          '<a class="btn tertiary" href="#view=diagnostic&route='+route+'">'+ru.full+'</a>')+'</div>';
    }
    function page(route) {
      const r=routes.get(route),s=store.quick[route];
      const header=crumb(r)+'<div class="quick-vpr assessment" data-quick-route="'+route+'">';
      const back='<div class="quick-back">'+routeButton(route,ru.course,'text-btn')+'</div>';
      if(done(s))return header+results(route,s)+'</div>';
      if(!s) return header+'<section class="quick-start"><div class="eyebrow">'+esc(r.title)+'</div><h1>'+ru.prompt+'</h1><p>'+ru.intro+
        '</p><ol>'+topics[route].map(id=>'<li>'+esc(lessons.get(id).title)+'</li>').join('')+'</ol>'+
        (sibling[route]?'<p>'+ru.common+'</p>':'')+'<div class="route-actions">'+btn('start',ru.start)+
        (done(store.quick[sibling[route]])?btn('common',ru.transfer,'secondary'):'')+'</div></section>'+back+'</div>';
      const {lesson,task}=tasks.get(s.ids[s.index]),step=task.steps.at(-1);
      // In a short check the pupil hasn't seen the prompts of earlier guided steps.
      const field=step.answer.kind==='number'?{...step,prompt:ru.answer}:step;
      return header+'<div class="assessment-head"><div><div class="eyebrow">'+esc(r.title)+'</div><h1>'+
        ru.progress({index:s.index+1,total:s.ids.length})+'</h1></div><span class="quick-meter" aria-hidden="true">'+
        s.ids.map((_,i)=>'<i class="'+(i<s.index?'past':i===s.index?'here':'')+'"></i>').join('')+'</span></div>'+
        '<article class="task-card">'+taskStatement(lesson,task)+'</article><form class="step current" data-quick-form><h3>'+
        esc(field.prompt)+'</h3>'+renderAnswer(field,'','quick',s.index,lesson)+
        '<div class="feedback" role="status" hidden></div><div class="route-actions"><button class="btn" type="submit">'+
        (s.index===s.ids.length-1?ru.finish:ru.next)+'</button>'+btn('skip',ru.skip,'secondary')+'</div></form>'+back+'</div>';
    }
    function proceed(el,action) {
      const host=el.closest('[data-quick-route]');
      if(!host||!host.isConnected)return;
      const route=host.dataset.quickRoute, s=store.quick[route];
      if(action==='start'||action==='common') {
        const common=store.quick[sibling[route]];
        if(action==='common'&&!done(common))return;
        store.quick[route]=create(route,store,lessons,action==='common'?common:null);
      } else {
        if(!s||done(s))return;
        const value=action==='skip'?null:host.querySelector('input[data-answer=quick]').value.trim();
        if(value!==null) {
          const check=C.judge(tasks.get(s.ids[s.index]).task.steps.at(-1).answer,value);
          if(!check.valid) {
            const feedback=host.querySelector('.feedback');
            feedback.hidden=false;
            feedback.textContent=check.message;
            host.querySelector('input').focus();
            return;
          }
        }
        s.answers[s.index++]=value;
        if(done(s))s.ids.forEach(id=>markExposure(id));
      }
      save();
      render();
      const heading=document.querySelector('.quick-vpr h1');
      if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});}
      window.scrollTo(0,0);
    }
    document.addEventListener('click',e=>{
      const el=e.target.closest('[data-quick]');
      if(el)proceed(el,el.dataset.quick);
    });
    document.addEventListener('submit',e=>{
      if(!e.target.matches('[data-quick-form]'))return;
      e.preventDefault();
      proceed(e.target,'answer');
    });
    return {page, label:route=>done(store.quick[route])?ru.plan:store.quick[route]?ru.resume:ru.short};
  }
  root.VPRQuick={mount,sanitize,merge,topics,create,options,install:installQuick};
})(window);
