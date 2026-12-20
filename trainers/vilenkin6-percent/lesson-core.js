'use strict';
globalThis.chocolateCore = function ({tasks, main, titles}, math) {
  const byId = new Map(tasks.map(t => [t.id,t]));
  const short = main.map(id => byId.get(id));
  const route = s => s.all ? tasks : short;
  const fresh = () => ({done:[], draft:'', misses:0, message:'', note:'', hint:false, helped:false, reveal:false, corrected:false});
  function initial(id,all=false) {
    const taskId = byId.has(id) ? id : main[0];
    return {lesson:'chocolate',taskId,all:all || !main.includes(taskId),summary:false,rule:false,
      work:Object.fromEntries(tasks.map(t=>[t.id,fresh()]))};
  }
  const current = s => {
    const task=byId.get(s.taskId), w=s.work[s.taskId];
    return {task,w,item:task.steps[w.done.length]};
  };
  const clean = (x,n) => String(x).replace(/[<>\u0000-\u0009\u000b-\u001f\ud800-\udfff]/g,'').slice(0,n);
  const parts = value => value ? value.split(',').map(Number) : [];
  function numeric(value,item) {
    let str=value.trim();
    if (item.unit==='%') str=str.replace(/\s*%$/,'');
    if (/^\d{1,3}(?:[ \u00a0\u202f]\d{3})+(?:[.,]\d+)?$/.test(str)) str=str.replace(/\s/g,'');
    return str;
  }
  const same=(a,b)=>math.check(a,b).ok;
  function validDraft(task,item,value) {
    if(typeof value!=='string') return false;
    if(!item) return value==='';
    if(item.kind==='mark' || item.kind==='ratio') {
      const indices=parts(value), max=item.kind==='mark'?task.grid:4;
      return value.length<=3*max && indices.join(',')===value && new Set(indices).size===indices.length &&
        indices.every(i=>Number.isInteger(i) && i>=0 && i<max);
    }
    if(item.kind==='choice') return value==='' || item.choices.some((_,i)=>String(i)===value);
    return clean(value,24)===value;
  }
  function result(task,item,value) {
    if (!value.trim()) return 'empty';
    if(item.kind==='mark') return parts(value).length===Number(item.answer)?'right':'wrong';
    if(item.kind==='choice') return item.answer===value?'right':'wrong';
    if(item.kind==='ratio') {
      const list=parts(value).map(i=>item.terms[i]);
      if(list.length!==4) return 'empty';
      // a/b = c/d iff a*d = b*c. Compare both pairs, including duplicates.
      const diagonal = terms => [[terms[0],terms[3]],[terms[1],terms[2]]]
        .map(pair=>pair.sort().join('|')).sort().join('=');
      return diagonal(list)===diagonal(item.terms)?'right':'wrong';
    }
    const answer=numeric(value,item);
    if(!math.parse(answer)) return 'format';
    if(!same(answer,item.answer)) return 'wrong';
    return math.check(answer,item.answer,item.format).ok?'right':'notation';
  }
  function validateState(s) {
    const exact=(obj,keys)=>obj && typeof obj==='object' && !Array.isArray(obj) &&
      Object.keys(obj).length===keys.length && keys.every(k=>Object.hasOwn(obj,k));
    const bool=x=>typeof x==='boolean';
    if(!exact(s,['lesson','taskId','all','summary','rule','work']) || s.lesson!=='chocolate' ||
        !bool(s.all)||!bool(s.summary)||!bool(s.rule)||!route(s).some(t=>t.id===s.taskId) ||
        !exact(s.work,tasks.map(t=>t.id))) return false;
    return tasks.every(t=>{
      const w=s.work[t.id];
      if(!exact(w,Object.keys(fresh()))||!Array.isArray(w.done)||w.done.length>t.steps.length||
         !Number.isInteger(w.misses)||w.misses<0||w.misses>99||![w.helped,w.corrected,w.hint,w.reveal].every(bool)||
         typeof w.note!=='string'||clean(w.note,160)!==w.note||w.hint&&!w.helped||w.reveal&&(!w.helped||w.misses<2)) return false;
      for(let i=0;i<w.done.length;i++){
        if(!validDraft(t,t.steps[i],w.done[i])||result(t,t.steps[i],w.done[i])!=='right')return false;
      }
      const item=t.steps[w.done.length];
      if(!validDraft(t,item,w.draft))return false;
      if(!item) return !w.hint&&!w.reveal&&!w.misses&&w.message==='right';
      if(w.message==='right') return w.done.length>0 && !w.draft;
      return w.message===''||w.message===result(t,item,w.draft);
    });
  }
  function normalize(s) {
    if(!validateState(s)) throw Error('INVALID_PERCENT_LESSON');
    return JSON.parse(JSON.stringify(s));
  }
  function change(state,action,value) {
    const next=normalize(state), {task,w,item}=current(next);
    const draft = val => {w.draft=val;w.message='';};
    if(action==='task'&&byId.has(value)){
      next.taskId=value;next.all ||= !main.includes(value);next.summary=false;
    } else if(action==='all'){
      next.all=!next.all;next.summary=false;
      if(!next.all&&!main.includes(next.taskId)){
        const near=short.find(t=>t.group===task.group&&!next.work[t.id].done.length);
        next.taskId=(near||short.find(t=>t.group===task.group)).id;
      }
    } else if(action==='summary') next.summary=!next.summary;
    else if(action==='rule') next.rule=!next.rule;
    else if(action==='note') w.note=clean(value,160);
    else if(action==='again') next.work[task.id]={...fresh(),note:w.note};
    else if(!item) return state;
    else if(action==='draft') draft(clean(value,24));
    else if(action==='pick') {
      const list=parts(w.draft);
      draft((list.includes(value)?list.filter(i=>i!==value):[...list,value]).join(','));
    } else if(action==='clear') draft('');
    else if(action==='hint'){w.helped=true; w.hint=!w.hint;}
    else if(action==='reveal'&&w.misses>=2){w.helped=true; w.reveal=!w.reveal;}
    else if(action==='check'){
      w.message=result(task,item,w.draft);
      if(w.message==='right'){
        w.done.push(w.draft);w.draft='';w.hint=false;w.reveal=false;w.misses=0;
      } else if(w.message==='wrong'){
        w.corrected=true; w.misses=Math.min(w.misses+1,99);
      }
    } else throw Error('UNKNOWN_LESSON_ACTION');
    return normalize(next);
  }
  function feedback({task,w,item}) {
    if(!w.message) return '';
    if(w.message==='right') return item?'Верно! Переходи к следующему шагу.':'Верно! Задание решено.';
    if(w.message==='empty') return ({mark:'Нажми на дольку, чтобы выделить её.',ratio:'Поставь все четыре карточки в пустые места.',choice:'Выбери один из вариантов.'})[item.kind]||'Введи ответ в поле.';
    if(w.message==='format')return 'Нужно число без названия единицы. Дробь можно записать через запятую или знак /.';
    if(w.message==='notation')return 'Значение верное. '+(item.format==='fraction'?'Запиши дробь через знак /.':'Теперь запиши десятичную дробь с запятой или точкой.');
    if(item.kind==='mark'){
      const n=parts(w.draft).length;
      return 'Сейчас выделено '+n+' из '+task.grid+' ('+String(100*n/task.grid).replace('.',',')+' %). '+
        (n>Number(item.answer)?'Убери лишние дольки повторным нажатием.':'Выдели ещё несколько долек.');
    }
    if(item.kind==='ratio') {
      const terms=parts(w.draft).map(i=>item.terms[i]);
      return 'Сейчас '+terms[0]+' · '+terms[3]+' и '+terms[1]+' · '+terms[2]+' не соответствуют условию. '+item.hint;
    }
    if(item.kind==='choice')return 'Проверь свой выбор «'+item.choices[Number(w.draft)]+'». '+item.hint;
    const value=numeric(w.draft,item);
    return Object.entries(item.errors||{}).find(([x])=>same(x,value))?.[1]||'Проверь вычисление. '+item.hint;
  }
  return {tasks,titles,main,parts,route,current,initial,validateState,normalize,change,feedback};
};
