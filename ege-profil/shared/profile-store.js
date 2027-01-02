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
          const written=/^mathExam\.profile\.partTwo\.v1\.(p14|p2-15|p16|h12|p2-18|param|numbers)-/.exec(key);
          if(written) {
            const attempts=count(read(key)?.attemptCount);
            if(attempts)importTask(13+['p14','p2-15','p16','h12','p2-18','param','numbers'].indexOf(written[1]),'course',attempts);
            continue;
          }
          if(!key?.startsWith('mathExam.studio.1.')||key.startsWith('mathExam.studio.1.draft.'))continue;
          const value=read(key);
          for(const entry of Array.isArray(value)?value:[value]) {
            const path=entry?.id||entry?.code||key;
            const match=/(?:due|lab\/|experiment\/|lesson\/|beyond\/|review\/)(1[3-9])(?:\/|$)/.exec(path);
            const repeat=/repeat\/(\d+)$/.exec(path);
            const topic=repeat&&({39:18,71:18,46:19,93:19,72:14,48:14,65:17,52:17})[repeat[1]];
            if(match||topic)importTask(topic||Number(match[1]),'studio');
          }
        }
      } catch { /* A restricted browser can still use an in-memory record. */ }
      // Use actual written and start records as evidence of activity only.
      for (const [lesson,row] of Object.entries(read('mathexam.profileStart2027.v1')?.records||{})) {
        const no=root.ProfileExamMap?.forLesson?.(lesson)?.number;
        if (valid(no) && count(row?.attempts)) importTask(no,'course',row.attempts);
      }
      const course=read('mathExamCourseProgress.v1');
      const lines={'ege-t1-planimetry-generator':1,'ege-t1-yashchenko':1,'righttri-t1':1,
        'ege-t2-yashchenko':2,'derivative-t8':8,'stereo-t14':14,financeNonstandardTrainer:16,
        'planimetry-t17':17,'parameters-t18':18,'numbers-t19':19};
      for(const [id,no] of Object.entries(lines))
        if(object(course?.[id]) && Object.keys(course[id]).length) importTask(no,'course');
      const state={version:1,tasks,modules:{}};
      persist(state);
      return state;
    }
    function current() {
      if (!writable && memory) return memory;
      const data=writable&&read(KEY);
      if (data?.version===1 && object(data.tasks)) {
        // Early v1 exports have per-task practice scores and no modules.
        if (!object(data.modules)) {
          const practice={};
          for (let no=1;no<=19;no++) {
            const old=data.tasks[no]?.practice;
            if (count(old?.attempts)) practice[no]={tries:old.attempts,score:count(old.points)};
          }
          data.modules={extra:{practice,currentId:valid(data.currentId)?data.currentId:1}};
          persist(data);
        }
        return data;
      }
      // Do not overwrite a profile saved by a newer application.
      if (data && data.version!==1) writable=false;
      return memory||migrate();
    }
    function task(data,no) {
      const t=data.tasks[no];
      if(!object(t)||!object(t.sources)||!Array.isArray(t.errorTags)||!Array.isArray(t.recent))return blank(no);
      t.recent=t.recent.filter(row=>object(row)&&typeof row.id==='string').slice(0,100);
      t.primaryScoreMax=blank(no).primaryScoreMax;
      t.attempts=count(t.attempts??t.practice?.attempts);
      t.cleanSolves=count(t.cleanSolves);
      t.assistedSolves=count(t.assistedSolves);
      t.transferPassedClean=!!(t.cleanSolves && t.transferPassedClean===true &&
        count(t.revisitDueAt) && t.revisitDueAt<8640000000000000);
      if (!t.transferPassedClean) t.revisitDueAt=null;
      t.revisitPassedClean=!!(t.transferPassedClean && t.revisitPassedClean===true && clock()>=t.revisitDueAt);
      t.status=t.cleanSolves ? (t.revisitPassedClean?'mastered':'clean_pass') :
        t.assistedSolves?'assisted_pass':t.attempts||Object.values(t.sources).some(Boolean)?'in_progress':'unseen';
      return t;
    }
    function record(no,event={}) {
      no=Number(no);
      if(!valid(no)) return null;
      const data=current(),t=task(data,no),source=event.source||'bookHub',stage=event.stage||'solo';
      const id=event.id ? [source,stage,event.id].join(':').slice(0,180) : null;
      if(id && (source==='lab'||source==='lesson13') && root.MathExamBridge?.enabled() &&
         ['/books/ege/profile-13.html','/books/ege/profile-19.html'].includes(root.location?.pathname)){
        root.MathExamBridge.mark('book:'+id,event.correct?'correct':event.assisted?'hint':'neutral',
          {proof:true,assisted:!!event.assisted});
      }
      const earlier=id&&t.recent.find(v=>v.id===id);
      if(earlier?.solved || earlier?.passed)return t;
      const condition=source==='extra' && Number.isInteger(event.condition) ? event.condition : null;
      // Two tabs can receive an identical task. Only a new condition counts for transfer.
      const duplicate=condition!==null && !earlier &&
        (condition===t.lastCondition || condition===t.soloCondition || condition===t.transferCondition);
      if (condition!==null && (event.correct || event.assisted)) t.lastCondition=condition;
      const corrected=condition!==null && !!(event.corrected||earlier);
      const assisted=!!(event.assisted||duplicate||earlier?.assisted||stage==='guided');
      t.sources[source]=true;
      if (!earlier) t.attempts++;
      if (id && !earlier) t.recent=[{id,solved:!!event.correct,assisted},...t.recent.slice(0,63)];
      if(earlier && event.correct)earlier.solved=true;
      if (event.errorTag && !t.errorTags.includes(event.errorTag)) t.errorTags.push(event.errorTag);
      if(Number.isFinite(event.score)) t.lastScore=assisted?0:Math.max(0,Math.min(event.score,t.primaryScoreMax));
      if(t.status==='unseen') t.status='in_progress';
      const clean=event.correct===true&&!earlier&&!assisted&&!corrected&&!event.earlyRevisit
        &&['exam','hard'].includes(event.difficulty||'exam')&&stage!=='guided';
      if(event.correct && corrected && !assisted){
        t.correctedSolves=count(t.correctedSolves)+1;
      }else if(event.correct && !clean && (earlier||assisted||event.earlyRevisit)){
        t.assistedSolves++;
        if(t.status==='in_progress') t.status='assisted_pass';
      }
      if(clean && stage==='solo') {
        t.cleanSolves++;
        if (condition!==null) t.soloCondition=condition;
      }
      if(clean && stage==='transfer' && t.cleanSolves>0) {
        t.transferPassedClean=true;
        if (condition!==null) t.transferCondition=condition;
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

// MathExam · return and help, registry v1
;(() => {
  if(typeof document==='undefined' || typeof window==='undefined' || window.self!==window.top ||
      window.MATHEXAM_BRIDGE_OFF || window.MathExamBridge || !/^https?:$/.test(window.location.protocol)) return;
  const paths=["/books/ege/profile-13.html","/books/ege/profile-19.html"];
  if(!paths.includes(window.location.pathname.replace(/index[.]html$/, '')) ||
     document.querySelector('script[data-mathexam-bridge="v1"]')) return;
  const script=document.createElement('script');
  script.dataset.mathexamBridge='v1';
  script.src='/assets/mathexam-bridge.js';
  document.head.append(script);
})();
