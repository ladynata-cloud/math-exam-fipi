(function(root,factory){'use strict';if(typeof module==='object'&&module.exports)module.exports=factory;else root.VilenkinPercentCore=factory;})(typeof globalThis==='undefined'?this:globalThis,function(unit,math){
  'use strict';
  if(unit?.id!==2||unit.tasks?.length!==8)throw Error('PERCENT_SOURCE_MISMATCH');
  const tasks=unit.tasks,byId=new Map(tasks.map(task=>[task.id,task]));
  const clone=value=>JSON.parse(JSON.stringify(value));
  const fail=()=>{throw Error('INVALID_PERCENT_STATE');};
  const object=(value,keys)=>{if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(key=>!keys.includes(key))||keys.some(key=>!Object.hasOwn(value,key)))fail();};
  const text=(value,max)=>{if(typeof value!=='string'||value.length>max||/[<>\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value))fail();};
  const clean=(value,max)=>String(value).replace(/[<>\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').slice(0,max);
  const fresh=task=>({mode:task.role==='learn'?'guided':'independent',step:0,answers:task.steps.map(()=>''),final:'',wrong:Array(task.steps.length+1).fill(0),hints:Array(task.steps.length+1).fill(false),complete:false,feedback:'',notes:''});
  const initial=id=>({schema:1,taskId:byId.has(id)?id:tasks[0].id,works:Object.fromEntries(tasks.map(task=>[task.id,fresh(task)])),rulesOpen:false});
  function normalize(value){
    object(value,['schema','taskId','works','rulesOpen']);if(value.schema!==1||!byId.has(value.taskId)||typeof value.rulesOpen!=='boolean')fail();object(value.works,tasks.map(t=>t.id));
    for(const task of tasks){
      const p=value.works[task.id],n=task.steps.length;object(p,['mode','step','answers','final','wrong','hints','complete','feedback','notes']);
      if(!['guided','independent'].includes(p.mode)||!Number.isInteger(p.step)||p.step<0||p.step>n||typeof p.complete!=='boolean'||!['','wrong','format','correct'].includes(p.feedback))fail();
      if(!Array.isArray(p.answers)||p.answers.length!==n||!Array.isArray(p.wrong)||p.wrong.length!==n+1||!Array.isArray(p.hints)||p.hints.length!==n+1)fail();
      p.answers.forEach(answer=>text(answer,180));text(p.final,180);text(p.notes,1200);
      if(p.wrong.some(count=>!Number.isInteger(count)||count<0||count>10000)||p.hints.some(hint=>typeof hint!=='boolean'))fail();
      for(let index=0;index<p.step;index++)if(!math.check(p.answers[index],task.steps[index].answer,task.steps[index].answerType||'number').ok)fail();
      if(p.mode==='guided'&&p.complete!==(p.step===n))fail();
      if(p.mode==='independent'&&p.complete&&!math.check(p.final,task.answer,task.answerType||'number').ok)fail();
    }
    return clone(value);
  }
  function current(state){const task=byId.get(state.taskId),work=state.works[state.taskId],index=work.mode==='guided'?Math.min(work.step,task.steps.length-1):task.steps.length;return{task,work,index,item:work.mode==='guided'?task.steps[index]:task};}
  function change(state,action,value){
    const next=normalize(state),{task,work:p,index,item}=current(next);
    if(action==='task'){if(!byId.has(value))fail();next.taskId=value;}
    else if(action==='input'&&!p.complete){if(p.mode==='guided')p.answers[index]=clean(value,180);else p.final=clean(value,180);p.feedback='';}
    else if(action==='notes')p.notes=clean(value,1200);
    else if(action==='rules')next.rulesOpen=value===true;
    else if(action==='mode'&&!p.complete){if(!['guided','independent'].includes(value))fail();p.mode=value;p.feedback='';if(value==='guided'&&p.step===task.steps.length)p.complete=true;}
    else if(action==='check'&&!p.complete){
      const answer=p.mode==='guided'?p.answers[index]:p.final,result=math.check(answer,item.answer,item.answerType||'number');
      p.feedback=result.ok?'correct':!result.format?'format':'wrong';
      if(result.ok){if(p.mode==='guided')p.step++;p.complete=p.mode==='independent'||p.step===task.steps.length;}
      else p.wrong[index]=Math.min(10000,p.wrong[index]+1);
    }
    else if(action==='hint'&&!p.complete&&p.wrong[index]>=2)p.hints[index]=!p.hints[index];
    else if(action==='repeat')next.works[task.id]=fresh(task);
    else fail();
    return normalize(next);
  }
  // Each prompt describes an intermediate quantity, in the order of the source
  // steps. Match its value against the actual task instead of copying operands.
  const quantities = {
    'v6-book-2-1-47': ['площадь, которую составляет один процент поля. Сколько таких долей убрали?'],
    'v6-book-2-1-42-d': ['доля, записанная числом. Сколько в этой доле сотых?'],
    'v6-book-2-1-54': ['число посетителей в одном проценте. Сколько таких групп составляют всю выставку?'],
    'v6-book-2-1-60': ['доля экспонатов робототехники. Теперь вырази её в сотых долях.'],
    'v6-book-2-1-49': ['процент оставшейся воды. Проверь, просит ли вопрос процент или объём в литрах.', 'объём одного процента воды. Сколько таких долей осталось в бочке?'],
    'v6-book-2-1-87': ['число страниц в одном проценте книги. Сколько таких частей приходится на целую книгу?'],
    'v6-book-2-1-93': ['количество непишущих ручек. Сравни эту часть со всей партией.', 'доля непишущих ручек. Сколько это процентов от всей партии?']
  };

  function feedbackText(state) {
    const {task,work,index,item} = current(state);
    const guided = work.mode === 'guided';
    if (work.complete) {
      if (guided) return 'Верно. Все шаги выполнены.';
      return work.wrong[index] ? 'Верно. Итоговый ответ принят после исправления.' : 'Верно. Итоговый ответ принят с первой проверки.';
    }
    if (work.feedback === 'correct') return 'Верно. Продолжим.';
    if (!work.feedback) return '';
    const answer = guided ? work.answers[index] : work.final;
    const sameValue = value => math.check(answer, value, 'number').ok;
    if (work.feedback === 'format' && sameValue(item.answer)) {
      return 'Величина верная. ' + math.formats[item.answerType];
    }

    // Consider only completed concepts. A number from a future step must
    // never confirm its result before the learner has reached it.
    const prior = (quantities[task.id] || []).slice(0, index);
    const matched = prior.findIndex((_, i) => sameValue(task.steps[i].answer));
    if (matched >= 0) return 'Это ' + prior[matched];

    const target = math.parse(item.answer);
    const finalQuestion = !guided || index === task.steps.length - 1;
    if (target && task.id === 'v6-book-2-1-41-v') {
      if (sameValue((100n * target.n) + '/' + target.d)) return 'Это число процентов. Их меньше ста, поэтому доля целого должна быть меньше единицы.';
      if (sameValue((10n * target.n) + '/' + target.d)) return 'Запятая сдвинулась на один разряд. Процент — сотая часть: сколько разрядов нужно пройти?';
    }
    if (target && finalQuestion && task.unit === '%' && sameValue(target.n + '/' + (100n * target.d))) {
      return 'Ты нашёл долю от единицы. Сколько это сотых, то есть процентов от целого?';
    }
    if (target && (task.id === 'v6-book-2-1-60' || task.id === 'v6-book-2-1-93') &&
        guided && index === task.steps.length - 2 && sameValue(target.d + '/' + target.n)) {
      return 'Получилось больше единицы, хотя предметов в части меньше, чем во всей группе. Что должно стоять в знаменателе?';
    }
    if (task.id === 'v6-book-2-1-49' && (finalQuestion || index === 0)) {
      const percent = math.parse(task.steps[0].answer), onePercent = math.parse(task.steps[1].answer);
      const used = 100n * percent.d - percent.n;
      const amount = finalQuestion ? (used * onePercent.n) + '/' + (percent.d * onePercent.d) : used + '/' + percent.d;
      if (sameValue(amount)) return 'Ты нашёл, сколько воды израсходовали. Вопрос об оставшейся воде: как связаны эти две части?';
    }
    if (target && task.id === 'v6-book-2-1-93' && finalQuestion && sameValue((100n * target.d - target.n) + '/' + target.d)) {
      return 'Это процент пишущих ручек. Какую часть от ста процентов займут остальные?';
    }
    return work.feedback === 'format' ? math.formats[item.answerType || 'number'] : 'Проверь, какое количество в этой задаче принято за 100 %.';
  }
  return Object.freeze({tasks,initial,normalize,current,change,clone,feedbackText});
});
