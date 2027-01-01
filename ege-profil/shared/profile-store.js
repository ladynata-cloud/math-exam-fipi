// Summary only. Never copy proof text, drawings or personal notes into the task counters.
(function (root) {
  'use strict';
  const KEY='mathexam:ege-profil:2027:v1', DELAY=72*3600000;
  const oldKeys={
    extra:'MathExam:Profil:extra:2027:v3',notebook:'mathExam:ege:profile:proof30:v1',
    lesson13:'mathexam:book:20261212:pro',lab:'mathexam-ege19-cards-lab-v1',
    mixed:'mathexam.ege.mixed.2027.v1.profile'
  };
  function blank(no) {
    return {status:'unseen',primaryScoreMax:no<=12?1:[2,3,2,2,3,4,4][no-13],
      cleanSolves:0,assistedSolves:0,attempts:0,lastScore:null,transferPassedClean:false,
      revisitDueAt:null,revisitPassedClean:false,errorTags:[],sources:{},recent:[]};
  }
  const object=v=>v && typeof v==='object' && !Array.isArray(v);
  const valid=n=>Number.isInteger(n)&&n>=1&&n<=19;
  const count=v=>Number.isSafeInteger(v)&&v>=0?v:0;
  function create(storage,clock=Date.now) {
    let memory, writable=!!storage;
    function read(key) {
      try {return JSON.parse(storage?.getItem(key)||'null');}catch{return null;}
    }
    function persist(state) {
      memory=state;
      state.updatedAt=clock();
      try {if(writable) storage.setItem(KEY,JSON.stringify(state));}
      catch {writable=false;}
      return writable;
    }
    function migrate() {
      const tasks=Object.fromEntries(Array.from({length:19},(_,i)=>[i+1,blank(i+1)]));
      // The old formats do not certify an exam-level clean transfer and a timed revisit.
      function importTask(no,source,attempts=0,solved=0,assisted=0) {
        if (!valid(no)) return;
        const t=tasks[no];
        t.sources[source]=true;
        t.status='in_progress';
        t.attempts+=count(attempts);
        t.assistedSolves+=count(assisted);
        t.legacySolves=(t.legacySolves||0)+count(solved);
      }
      for(let i=1;i<=2;i++)for(let n=1;n<=19;n++) {
        const v=read('mathExam:book:practice:'+i+':profile:'+n);
        if(!object(v)) continue;
        const records=Array.isArray(v.record)?v.record.filter(x=>typeof x==='string'&&x):[];
        if(records.length||v.input||v.retry||v.shown||v.hints||v.rootList?.submitted)
          importTask(n,'bookHub',Math.max(records.length,Number(!!v.retry)),records.length);
      }
      for(const [id,v] of Object.entries(read(oldKeys.extra)?.progress||{}))
        if(count(v?.attempts)) importTask(+id,'extra',v.attempts,Math.min(v.attempts,count(v.correct)));
      for(const [id,v] of Object.entries(read(oldKeys.notebook)?.items||{}))
        if(object(v))importTask(+id.split('.')[0],'notebook',1,Number(v.stage==='done'));
      if(Object.keys(read(oldKeys.lesson13)?.work||{}).length)importTask(13,'lesson13');
      if(read(oldKeys.lab)?.done?.length)importTask(19,'lab');
      for(const [id,v] of Object.entries(read(oldKeys.mixed)?.by||{}))
        if(count(v?.seen))importTask(+id,'mixed',v.seen,Math.min(v.seen,count(v.solo)));
      try {
        for(let i=0;i<storage.length;i++){
          const key=storage.key(i);
          if(!key?.startsWith('mathExam.studio.1.')||key.startsWith('mathExam.studio.1.draft.'))continue;
          const value=read(key);
          for(const entry of Array.isArray(value)?value:[value]) {
            const path=entry?.id||entry?.code||key;
            const match=/(?:due|lab\/|lesson\/|beyond\/|review\/)(1[3-9])(?:\/|$)/.exec(path);
            const repeat=/repeat\/(\d+)$/.exec(path);
            const topic=repeat&&({39:18,71:18,46:19,93:19,72:14,48:14,65:17,52:17})[repeat[1]];
            if(match||topic)importTask(topic||Number(match[1]),'studio');
          }
        }
      } catch { /* A restricted browser can still use an in-memory record. */ }
      const state={version:1,tasks,modules:{}};
      persist(state);
      return state;
    }
    function current() {
      const data=writable&&read(KEY);
      if(data?.version===1 && object(data.tasks) && object(data.modules)) return data;
      return memory||migrate();
    }
    function task(data,no) {
      const t=data.tasks[no];
      if(!object(t)||!object(t.sources)||!Array.isArray(t.errorTags)||!Array.isArray(t.recent))return blank(no);
      return t;
    }
    function record(no,event={}) {
      no=Number(no);
      if(!valid(no)) return null;
      const data=current(),t=task(data,no),source=event.source||'bookHub',stage=event.stage||'solo';
      const id=event.id ? [source,stage,event.id].join(':').slice(0,180) : null;
      const earlier=id&&t.recent.find(v=>v.id===id);
      if(earlier?.solved)return t;
      t.sources[source]=true;
      if (!earlier) t.attempts++;
      if (id && !earlier) t.recent=[{id,solved:!!event.correct},...t.recent.slice(0,63)];
      if(earlier && event.correct)earlier.solved=true;
      if (event.errorTag && !t.errorTags.includes(event.errorTag)) t.errorTags.push(event.errorTag);
      if(Number.isFinite(event.score)) t.lastScore=Math.max(0,Math.min(event.score,t.primaryScoreMax));
      if(t.status==='unseen') t.status='in_progress';
      const clean=event.correct===true&&!earlier&&!event.assisted&&!event.earlyRevisit
        &&['exam','hard'].includes(event.difficulty||'exam')&&stage!=='guided';
      if(event.correct && !clean && (earlier||event.assisted||stage==='guided')){
        t.assistedSolves++;
        if(t.status==='in_progress') t.status='assisted_pass';
      }
      if(clean && stage==='solo') t.cleanSolves++;
      if(clean && stage==='transfer' && t.cleanSolves>0) {
        t.transferPassedClean=true;
        if(!t.revisitDueAt)t.revisitDueAt=clock()+DELAY;
      }
      if(clean && stage==='revisit' && t.revisitDueAt && clock()>=t.revisitDueAt && t.transferPassedClean)
        t.revisitPassedClean=true;
      if(t.cleanSolves>0) t.status=t.transferPassedClean&&t.revisitPassedClean?'mastered':'clean_pass';
      data.tasks[no]=t;
      persist(data);
      return t;
    }
    return Object.freeze({key:KEY,record,
      get(no){return valid(+no)?task(current(),+no):null;},
      load(source,fallback){
        const modules=current().modules;
        if(Object.hasOwn(modules,source))return modules[source]??fallback;
        return Object.hasOwn(oldKeys,source)?(read(oldKeys[source])??fallback):fallback;
      },
      save(source,value){const d=current();d.modules[source]=value;return persist(d);},
      get persistent(){return writable;}
    });
  }
  if(typeof module==='object' && module.exports) module.exports={create,KEY};
  if(typeof window!=='undefined') {
    let storage;
    try {storage=root.localStorage;}catch{}
    root.ProfileStore=create(storage);
  }
})(typeof window==='undefined'?globalThis:window);
