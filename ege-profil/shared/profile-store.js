// A small course summary. Never copy proofs, sketches or typed answers here.
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = factory;
  else {
    let storage;
    try { storage = root.localStorage; } catch {}
    root.ProfileStore = factory(storage);
  }
})(typeof globalThis === 'object' ? globalThis : this, function createStore(storage, now) {
  'use strict';
  now = now || Date.now;
  const key = 'mathexam:ege-profil:2027:v1';
  const delay = 72*3600000;
  const sources = ['bookHub','extra','notebook','lab','studio','course'];
  const count = n => Number.isSafeInteger(n) && n>0 ? n : 0;
  const valid = n => Number.isInteger(n) && n>=1 && n<=19;
  const obj = v => v && typeof v==='object' && !Array.isArray(v);
  const blank = n => ({
    status:'unseen', primaryScoreMax:n<=12 ? 1 : [2,3,2,2,3,4,4][n-13],
    cleanSolves:0, assistedSolves:0, transferPassedClean:false, revisitDueAt:null,
    revisitPassedClean:false, errorTags:[], sources:Object.fromEntries(sources.map(s=>[s,false])),
    recent:[], practice:{attempts:0,correct:0,points:0}
  });
  const empty = () => ({version:1, updatedAt:0, tasks:Object.fromEntries(
    Array.from({length:19},(_,i)=>[i+1,blank(i+1)]))});
  let persistent = !!storage;
  let memory;
  function read(k) {
    if (!persistent) return null;
    let raw;
    try { raw=storage.getItem(k); } catch { persistent=false; }
    try { return JSON.parse(raw || 'null'); } catch { return null; }
  }
  function save(state) {
    state.updatedAt=now();
    memory=state;
    if (persistent) try { storage.setItem(key,JSON.stringify(state)); } catch { persistent=false; }
  }
  // Legacy self-ratings cannot establish an unaided pass. Leave original data intact.
  function migrate() {
    const state=empty();
    function mark(n,source) {
      if (!valid(n)) return;
      const t=state.tasks[n];
      t.status='in_progress';
      t.sources[source]=true;
    }
    const start=read('mathexam.profileStart2027.v1');
    if (obj(start?.records)) {
      for (const [lesson,row] of Object.entries(start.records)) {
        if (!count(row?.attempts)) continue;
        const number=typeof globalThis==='object' && globalThis.ProfileExamMap?.forLesson(lesson)?.number;
        if (number) mark(number,'course');
      }
    }
    const old=read('MathExam:Profil:extra:2027:v3');
    if (valid(old?.currentId)) state.currentId=old.currentId;
    for (let n=1;n<=19;n++) {
      const row=old?.progress?.[n];
      if (count(row?.attempts)) {
        mark(n,'extra');
        state.tasks[n].legacyPractice={attempts:row.attempts,correct:Math.min(row.attempts,count(row.correct))};
      }
      for (const edition of [1,2]) {
        const book=read('mathExam:book:practice:'+edition+':profile:'+n);
        if (obj(book) && (book.input || book.correct || book.step || book.due || book.assisted)) mark(n,'bookHub');
      }
    }
    const items=read('mathExam:ege:profile:proof30:v1')?.items;
    if (obj(items)) for (const [id,row] of Object.entries(items)) {
      if (/^1[3-9]\.\d+$/.test(id) && obj(row)) mark(Number(id.split('.')[0]),'notebook');
    }
    const roots=read('mathexam:book:20261212:pro');
    if (roots?.index || Object.keys(roots?.work || {}).length) mark(13,'lab');
    const cards=read('mathexam-ege19-cards-lab-v1');
    if (cards?.idx || cards?.done?.length || cards?.proof || cards?.selected?.length) mark(19,'lab');
    const note = row => {
      const id=/^(?:lab|lesson|beyond|review)\/(1[3-9])(?:\/|$)/.exec(row?.id);
      if (id) mark(+id[1],'studio');
    };
    const notes=read('mathExam.studio.1.notes');
    if (Array.isArray(notes)) notes.forEach(note);
    if (persistent) try {
      for (let i=0;i<storage.length;i++) {
        const k=storage.key(i);
        if (k?.startsWith('mathExam.studio.1.note.')) note(read(k));
        const written=/^mathExam\.profile\.partTwo\.v1\.(p14|p2-15|p16|h12|p2-18|param|numbers)-/.exec(k);
        if (written && count(read(k)?.attemptCount)) {
          mark(['p14','p2-15','p16','h12','p2-18','param','numbers'].indexOf(written[1])+13,'course');
        }
        const due=/^mathExam\.studio\.1\.due(1[3-9])$/.exec(k);
        if (due && read(k)?.date) mark(+due[1],'studio');
      }
    } catch { persistent=false; }
    const course=read('mathExamCourseProgress.v1');
    const lines={'ege-t1-planimetry-generator':1,'ege-t1-yashchenko':1,'righttri-t1':1,
      'ege-t2-yashchenko':2,'derivative-t8':8,'stereo-t14':14,financeNonstandardTrainer:16,
      'planimetry-t17':17,'parameters-t18':18,'numbers-t19':19};
    for (const [id,n] of Object.entries(lines)) if (obj(course?.[id]) && Object.keys(course[id]).length) mark(n,'course');
    if (persistent) save(state);
    return state;
  }
  function status(t) {
    if (t.cleanSolves) return t.transferPassedClean && t.revisitPassedClean ? 'mastered' : 'clean_pass';
    if (t.assistedSolves) return 'assisted_pass';
    return Object.values(t.sources).some(Boolean) ? 'in_progress' : 'unseen';
  }
  function restore(state) {
    for (let n=1;n<=19;n++) {
      const t=task(state,n);
      t.primaryScoreMax=n<=12 ? 1 : [2,3,2,2,3,4,4][n-13];
      t.cleanSolves=count(t.cleanSolves);
      t.assistedSolves=count(t.assistedSolves);
      t.transferPassedClean=!!(t.cleanSolves && t.transferPassedClean===true &&
        count(t.revisitDueAt) && t.revisitDueAt<8640000000000000);
      if (!t.transferPassedClean) t.revisitDueAt=null;
      t.revisitPassedClean=!!(t.transferPassedClean && t.revisitPassedClean===true && now()>=t.revisitDueAt);
      for (const field of ['attempts','correct','points']) t.practice[field]=count(t.practice[field]);
      t.recent=t.recent.filter(x=>obj(x) && typeof x.id==='string').slice(-100);
      t.status=status(t);
    }
    return state;
  }
  function load() {
    if (!persistent && memory) return memory;
    const state=read(key);
    if (state?.version===1 && obj(state.tasks)) return memory=restore(state);
    if (!persistent && memory) return memory;
    if (state && state.version!==1) persistent=false; // do not overwrite a newer release
    return memory=migrate();
  }
  function task(state,n) {
    if (!valid(n)) throw new RangeError('Номер задания должен быть от 1 до 19.');
    const t=state.tasks[n];
    if (!obj(t) || !obj(t.sources) || !obj(t.practice) || !Array.isArray(t.recent) ||
        !Array.isArray(t.errorTags)) return state.tasks[n]=blank(n);
    return t;
  }
  function record(n,event) {
    if (!sources.includes(event.source) || !event.id) throw new TypeError('Укажите источник и код попытки.');
    const state=load(), t=task(state,n);
    const id=event.source+':'+String(event.id).slice(0,160);
    let prev=t.recent.find(item=>item?.id===id);
    if (prev?.passed) return t;
    if (!prev) {
      prev={id};
      t.recent.push(prev);
      if (t.recent.length>100) t.recent.shift();
    }
    t.sources[event.source]=true;
    if (event.source==='extra' && Number.isInteger(event.condition)) {
      if (!prev.seenCondition && (event.condition===t.lastCondition || event.condition===t.soloCondition)) prev.assisted=true;
      prev.seenCondition=true;
      t.lastCondition=event.condition;
    }
    if (event.errorTag && !t.errorTags.includes(event.errorTag)) {
      t.errorTags.push(String(event.errorTag).slice(0,64));
      t.errorTags=t.errorTags.slice(-24);
    }
    if (event.source==='extra' && !prev.counted && event.submitted!==false) {
      prev.counted=true;
      t.practice.attempts++;
      prev.awarded=0;
      if (!prev.assisted && !event.assisted) {
        prev.awarded=Math.min(t.primaryScoreMax,count(event.points));
        t.practice.points+=prev.awarded;
        if (event.correct) t.practice.correct++;
      }
    }
    const stage=event.stage;
    const early=stage==='revisit' && (!t.revisitDueAt || now()<t.revisitDueAt);
    prev.assisted=!!(prev.assisted || event.assisted || !event.correct || early || stage==='guided');
    if (event.correct===true) {
      prev.passed=true;
      if (prev.assisted) t.assistedSolves++;
      else if (['exam','hard'].includes(event.difficulty)) {
        if (stage==='solo') {
          t.cleanSolves++;
          if (Number.isInteger(event.condition)) t.soloCondition=event.condition;
        }
        if (stage==='transfer' && t.cleanSolves>0 && !t.transferPassedClean) {
          t.transferPassedClean=true;
          t.revisitDueAt=now()+delay;
        }
        if (stage==='revisit' && t.transferPassedClean) t.revisitPassedClean=true;
      }
    }
    t.status=status(t);
    save(state);
    return t;
  }
  function resetPractice() {
    const state=load();
    for (let n=1;n<=19;n++) task(state,n).practice=blank(n).practice;
    save(state);
  }
  function remember(n) {
    const state=load();
    if (valid(n) && state.currentId!==n) { state.currentId=n; save(state); }
  }
  return Object.freeze({key,record,remember,resetPractice,get:n=>task(load(),Number(n)),snapshot:load,
    get persistent(){return persistent;}});
});
