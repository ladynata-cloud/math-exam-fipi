(function(root){
  'use strict';
  const S=root.MERepeatSchedule,B=root.MERepeat;
  const draft=()=>({plan:'',paper:false,input:'',wrong:0,assisted:false,at:0,
    hint:false,explained:false,compare:false,ticks:[],confirmSkip:false,trouble:null});
  function begin(s,now,signals,part,sheet) {
    if (s.active) return;
    if (sheet) {
      if (sheet.level!==s.level || (s.sheet && sheet.id!==s.sheet)) throw Error('Worksheet mismatch');
      s.sheet=sheet.id;
      s.last=null;
    }
    const items=sheet?sheet.items:S.select(s,now,signals,part);
    s.active={items,pos:0,done:[],draft:draft(),printed:false,part};
    s.round++;
  }
  function current(s) {
    const a=s.active;
    const item=a.items[a.pos];
    const task=B.get(s.level,item.n,item.index);
    const d=a.draft;
    return {item,task,d,step:d.assisted && !d.compare ? task.steps[d.at]||task.end : task.end};
  }
  function finish(s,result,now) {
    const a=s.active;
    if (a.done.length>a.pos) return;
    const {item,d,task}=current(s);
    if (['solo','retry','guided'].includes(result)) {
      const checked=task.rubric ? d.compare && task.rubric.every((_,k)=>d.ticks[k]) : true;
      const direct=(d.paper || d.plan.trim()) && B.check(d.input,task.end).ok;
      const guided=d.at===task.steps.length && (d.explained || B.check(d.input,task.end).ok);
      const expected=d.assisted?'guided':d.wrong?'retry':'solo';
      if (!checked || result!==expected || !(d.assisted?guided:direct)) return;
    }
    const trouble=result==='gap'?{at:-1,missing:task.rubric.map((_,i)=>!d.ticks[i])}:d.trouble;
    let due=null;
    // A classroom sheet may use any of the three variants. It never advances a personal queue.
    if (!s.sheet) {
      const row=S.record(s.by[item.n],item,result,now);
      if (row!==s.by[item.n]) row.trouble=trouble;
      s.by[item.n]=row;
      due=row.due;
    }
    a.done.push({n:item.n,index:item.index,known:item.known,reason:item.reason,result,due,trouble});
    a.draft=draft();
  }
  function advance(s) {
    const a=s.active;
    if (!a || a.done.length!==a.pos+1) return;
    if (a.pos+1===a.items.length) {
      s.last=a.done;
      s.active=null;
    } else a.pos++;
  }
  function endEarly(s,now) {
    const a=s.active;
    if (!a) return;
    // The print preview exposes the remaining questions. Otherwise leave unopened
    // conditions alone so a change of section does not consume a whole round.
    if (!a.printed) a.items=a.items.slice(0,a.pos+1);
    while (s.active) {
      if (a.pos===a.done.length) finish(s,'later',now);
      advance(s);
    }
  }
  const inRange=(n,l)=>S.integer(n,1,S.max(l));
  function valid(s,l,sheet) {
    if (!s || s.v!==1 || s.level!==l || !S.validBy(s.by,l) || !S.integer(s.round,0,1e9)) return false;
    if (sheet ? (sheet.level!==l || s.sheet!==sheet.id || Object.keys(s.by).length ||
        (s.active===null)===(s.last===null)) : s.sheet!==undefined) return false;
    const row=i=>i && inRange(i.n,l) && S.integer(i.index,0,2) &&
      (sheet ? i.reason==='sheet' && i.known===false :
        typeof i.known==='boolean' && ['new','past','due','help','known'].includes(i.reason));
    const matches=(i,k)=>row(i) && sheet.items[k]?.n===i.n && sheet.items[k].index===i.index;
    const trouble=(i,t)=>{
      if (t==null) return true;
      const task=B.get(l,Number(i.n),i.index);
      if (t.at===-1) return !!(task.rubric && Array.isArray(t.missing) && t.missing.length===task.rubric.length &&
        t.missing.every(x=>typeof x==='boolean'));
      return S.integer(t.at,0,task.steps.length) && S.integer(t.diagnostic,-1,99);
    };
    if (Object.entries(s.by).some(([n,r])=>!trouble({n,index:r.index},r.trouble))) return false;
    const completed=(i,k)=>(sheet ? matches(i,k) && i.due===null :
      row(i) && s.by[i.n] && i.index<s.by[i.n].seen && (i.due===null || S.integer(i.due,0,1e6))) &&
      trouble(i,i.trouble) && S.outcomes.includes(i.result);
    if (s.last!==null && !(Array.isArray(s.last) && S.integer(s.last.length,sheet?3:1,3) && s.last.every(completed))) return false;
    const a=s.active;
    if (a===null) return true;
    if (!(a && (a.printed===undefined || typeof a.printed==='boolean') && ['all','one','two'].includes(a.part) && Array.isArray(a.items) && S.integer(a.items.length,1,3) &&
      S.integer(a.pos,0,a.items.length-1) && a.items.every(i=>row(i) && typeof i.scheduled==='boolean') &&
      new Set(a.items.map(i=>i.n)).size===a.items.length && Array.isArray(a.done) &&
      S.integer(a.done.length,a.pos,a.pos+1) && a.done.every((i,k)=>completed(i,k) &&
        a.items[k].n===i.n && a.items[k].index===i.index))) return false;
    if (sheet) {
      if (a.items.length!==3 || a.part!=='all' ||
          !a.items.every((i,k)=>matches(i,k) && i.scheduled===false)) return false;
    } else for (const i of a.items.slice(a.done.length)) {
      if (i.known ? s.by[i.n]?.index!==i.index || (i.scheduled && s.by[i.n]?.seen!==3) :
          (s.by[i.n]?.seen||0)!==i.index) return false;
    }
    const {task,d}=current(s);
    const string=(x,len)=>typeof x==='string' && x.length<=len;
    return !!(task && d && string(d.plan,1800) && string(d.input,600) &&
      ['paper','assisted','hint','explained','compare','confirmSkip'].every(k=>typeof d[k]==='boolean') &&
      S.integer(d.wrong,0,1e9) && S.integer(d.at,0,task.steps.length) &&
      (d.assisted || !(d.at || d.hint || d.explained)) && trouble(a.items[a.pos],d.trouble) &&
      Array.isArray(d.ticks) && d.ticks.length<10 && d.ticks.every(x=>typeof x==='boolean') &&
      (!d.compare ? d.ticks.length===0 : task.rubric && d.ticks.length===task.rubric.length &&
        (d.assisted ? d.at===task.steps.length && (d.explained || B.check(d.input,task.end).ok) :
          (d.paper || d.plan.trim()) && B.check(d.input,task.end).ok)));
  }
  // Store only this level. Do not replace a broken snapshot or another tab's progress.
  function open(l,storage,report,sheet) {
    const key=sheet?sheet.key:S.key(l);
    let saved=null,state=S.fresh(l),blocked=false;
    function stop(reason) {
      blocked=true;
      report(reason);
    }
    try {
      saved=storage.getItem(key);
      if (saved!==null) {
        const parsed=JSON.parse(saved);
        if (!valid(parsed,l,sheet)) stop('broken');
        else state=parsed;
      }
    } catch(e){stop(saved===null?'private':'broken');}
    function save() {
      if (blocked) return;
      try {
        if (storage.getItem(key)!==saved) return stop('changed');
        const next=JSON.stringify(state);
        storage.setItem(key,next);
        saved=next;
      } catch(e){stop('private');}
    }
    return {state,save};
  }
  const api=Object.freeze({begin,current,finish,advance,endEarly,valid,open});
  root.MERepeatSession=api;
  if (typeof module!=='undefined' && module.exports) module.exports=api;
})(globalThis);
