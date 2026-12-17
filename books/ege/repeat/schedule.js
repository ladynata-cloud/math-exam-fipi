/* Local calendar and selection for the book's mixed exercises. No browser access on import. */
(function (root) {
  'use strict';
  const days = 86400000;
  const max = level => level === 'base' ? 21 : 19;
  const key = level => 'mathexam.ege.mixed.2027.v1.' + level;
  const integer = (v,min,max) => Number.isInteger(v) && min <= v && v <= max;
  const day = (d = new Date()) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / days;
  function date(d) {
    return new Date(d * days).toLocaleDateString('ru-RU',{day:'numeric',month:'long',timeZone:'UTC'});
  }
  const outcomes = ['solo','retry','guided','gap','later','review'];
  const fresh = level => ({v:1,level,by:{},active:null,last:null,round:0});
  function validBy(by,level) {
    return !!by && Object.getPrototypeOf(by) === Object.prototype && Object.entries(by).every(([id,r]) =>
      String(+id)===id && integer(+id,1,max(level)) && r && integer(r.seen,1,3) && integer(r.solo,0,r.seen) &&
      integer(r.series,0,r.solo) && integer(r.day,0,1000000) && r.index===r.seen-1 &&
      (r.due===null ? r.seen===3 : integer(r.due,r.day+1,r.day+7)) &&
      outcomes.includes(r.result) && typeof r.reviewed==='boolean');
  }
  function summary(s,today) {
    const records = Object.values(s.by);
    const due = records.filter(r=>r.due!==null && r.due<=today).length;
    const next = records.map(r=>r.due).filter(d=>d!==null && d>today).sort((a,b)=>a-b)[0];
    const solo = records.reduce((a,r)=>a+r.solo,0);
    const seen = records.reduce((a,r)=>a+r.seen,0);
    return {due,next,solo,seen,topics:records.length,waiting:!!s.active};
  }
  const due = (r,now) => !!r && r.due!==null && r.due<=now;
  const choice = (n,r,now) => {
    if (!r) return {n,index:0,known:false};
    if (due(r,now) && r.seen<3) return {n,index:r.seen,known:false};
    return {n,index:r.index,known:true};
  };
  // A voluntary early visit only reopens the latest condition. It must neither reveal
  // the next variant nor move the scheduled date, even across midnight.
  function record(previous,item,result,now) {
    if (!outcomes.includes(result)) throw new Error('Unknown result');
    if (item.known) {
      if (!previous) throw new Error('Unknown previous condition');
      if (!item.scheduled) return previous;
      // All three variants were used. A revision can close a reminder but cannot
      // create evidence of success on a previously unseen task.
      return {...previous,reviewed:true,day:now,due:result==='solo'?null:now+1,result:'review',series:0};
    }
    if (item.index!==(previous?.seen||0) || item.index>2) throw new Error('Exercise out of order');
    const clean = result==='solo';
    const seen=item.index+1,series=clean?(previous?.series||0)+1:0;
    const next=clean ? (seen===3 ? null : now+(series===1?3:7)) : now+1;
    return {seen,solo:(previous?.solo||0)+Number(clean),series,day:now,due:next,
      index:item.index,result,reviewed:false};
  }
  function group(level,n) {
    if(level==='base')return [0,1,1,2,3,4,1,2,4,5,5,5,5,5,3,1,3,3,3,4,1,4][n];
    return [0,1,1,1,2,2,3,3,4,3,2,4,4,3,1,3,2,1,4,5][n];
  }
  // One short round. Due work takes priority, prior course difficulties guide the
  // choice of new numbers, and new conditions precede familiar warm-ups.
  function select(s,now,history=[],part='all',random=Math.random) {
    const level=s.level, signals=new Map();
    for (const h of history) {
      if (!h || !integer(h.n,1,max(level))) continue;
      const priority=h.help===true?2:h.independent===true?1:0;
      if (priority>(signals.get(h.n)||0)) signals.set(h.n,priority);
    }
    const pool=[];
    for (let n=1;n<=max(level);n++) {
      if (level==='profile' && ((part==='one'&&n>12)||(part==='two'&&n<=12))) continue;
      const r=s.by[n],ready=due(r,now),item=choice(n,r,now);
      pool.push({...item,scheduled:ready,priority:ready?5:!r?2+(signals.get(n)||0):r.due===null?1:0,
        weight:ready ? now-r.due+random() : random(), group:group(level,n)});
    }
    const chosen=[],groups=new Set();
    const reason = p => p.scheduled?'due':p.known?'known':p.priority===4?'help':p.priority===3?'past':'new';
    const original=pool.length;
    while (chosen.length<3 && pool.length) {
      // Variety is a tie breaker. A hard deadline wins over a new card.
      const score=p=>p.priority*100 + (p.scheduled ? p.weight : 0) + (groups.has(p.group)?0:2)
        + (level==='profile' && part==='all' && chosen.some(c=>c.n>12) && p.n>12 && !p.scheduled?-30:0)
        + (level==='profile' && part==='all' && chosen.length===2 && !chosen.some(c=>c.n>12) && p.n>12 && !p.scheduled?5:0)
        + (chosen.length===0 && !p.scheduled && level==='profile' && part==='all' && p.n>12?-20:0)
        + (p.scheduled?0:p.weight);
      pool.sort((a,b)=>score(b)-score(a));
      const p=pool.shift();
      if (p.known && !p.scheduled && chosen.length && chosen.some(c=>!c.known || c.scheduled)) break;
      chosen.push({n:p.n,index:p.index,known:p.known,scheduled:p.scheduled,reason:reason(p)});
      groups.add(p.group);
    }
    if (!original) throw new Error('No tasks');
    return chosen;
  }
  const api=Object.freeze({max,key,integer,day,date,fresh,validBy,summary,choice,record,select,due,outcomes});
  if (typeof module!=='undefined' && module.exports) module.exports=api;
  root.MERepeatSchedule=api;
})(globalThis);
