'use strict';
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {resolve}=require('node:path');
const {JSDOM}=require('jsdom');
const {test}=require('node:test');
const ROOT=resolve(__dirname,'..');
function fixture(scope = ''){
 const dom=new JSDOM(readFileSync(resolve(ROOT,'trainers/atanasyan-grade7.html'),'utf8'),{url:'https://local.example/trainers/atanasyan-grade7.html'+scope,runScripts:'outside-only',pretendToBeVisual:true});
 const w=dom.window;w.TextEncoder=TextEncoder;w.HTMLElement.prototype.scrollIntoView=()=>{};
 let config;w.MathExamBoard={register:c=>{config=c;return {destroy(){}};}};
 Object.defineProperty(w,'localStorage',{get(){throw Error('Private storage access');}});
 for(const p of ['geometry-course/textbook/assets/math-text.js','geometry-course/textbook/assets/planar-viewer.js','geometry-course/textbook/assets/grade7-board-engine.js','geometry-course/textbook/assets/additional-lessons.js','assets/geometry-step-views.js','geometry-course/textbook/assets/grade7-board-session.js'])w.eval(readFileSync(resolve(ROOT,p),'utf8'));
 let bundle=w.JSON.parse(readFileSync(resolve(ROOT,'geometry-course/textbook/data/course.json'),'utf8'));
 if(new URL(w.location.href).searchParams.get('scope')==='book'){
  for(const f of ['area-lessons','area-similarity-lessons','midpoint-lessons','circle-lessons']){
   const unit=w.JSON.parse(readFileSync(resolve(ROOT,'geometry-course/textbook/data/'+f+'.json'),'utf8'));
   bundle=w.GeometryAdditionalLessons.append(bundle,unit);
  }
 }
 const app=w.AtanasyanGrade7Board.boot(bundle,w.document.getElementById('textbook-app'));
 return {dom,w,app,get config(){return config;},async close(){
  app.app.destroy();app.session.destroy();
  // Flush the personal link observer before jsdom drops window.location.
  await new Promise(resolve=>setImmediate(resolve));
  w.close();
 }};
}
test('grade 7 textbook: 619 previous plus 136 chapter V cards, private isolation, catalog and reasoning round trip',async()=>{
 const f=fixture();try{
 assert.equal(f.app.app.coverage.available,755);assert.equal(f.app.app.issues.length,0);
 const raw=JSON.parse(readFileSync(resolve(ROOT,'geometry-course/textbook/data/course.json'),'utf8'));
 assert.equal(raw.lessons.filter(x=>['I','II','III','IV','7 класс · повышенная трудность'].includes(x.source.chapter)).length,619);
 assert.equal(raw.lessons.filter(x=>x.source.chapter==='V').length,136);
 assert.equal(f.app.app.coverage.availableExercises,461);
 assert.equal(f.app.app.coverage.availableTheoryPoints,45);
 assert.equal(f.app.app.open('atanasyan-7-9-main-462-part-1'),false);
 let s=f.config.getState();assert.equal(s.lessonId,null);assert(f.w.__atanasyanGrade7Board.validateState(s));
 const search=f.w.document.getElementById('catalog-search');search.value='161';search.dispatchEvent(new f.w.Event('input',{bubbles:true}));s=f.config.getState();f.config.applyState(s);assert.deepEqual(JSON.parse(JSON.stringify(f.config.getState())),JSON.parse(JSON.stringify(s)));
 for(const id of ['atanasyan-7-9-main-92-part-1','atanasyan-7-9-main-161-part-1','atanasyan-7-9-main-223-part-1','atanasyan-7-9-main-331-part-1','atanasyan-7-9-main-412-part-1','atanasyan-7-9-main-461-part-1']){
 assert(f.app.app.open(id),id);const input=f.w.document.getElementById('final-answer');input.value='Синтетическое рассуждение: равные стороны.';input.dispatchEvent(new f.w.Event('input',{bubbles:true}));
 s=f.config.getState();assert(f.w.__atanasyanGrade7Board.validateState(s),JSON.stringify(s));f.config.applyState(s);assert.deepEqual(JSON.parse(JSON.stringify(f.config.getState())),JSON.parse(JSON.stringify(s)));
 }
 }finally{await f.close();}
});
test('personal textbook opens the current exercise on the board', async () => {
 const dom = new JSDOM(readFileSync(resolve(ROOT,'geometry-course/textbook/index.html'),'utf8'), {
  url:'https://local.example/geometry-course/textbook/', runScripts:'outside-only'
 });
 try {
  const w = dom.window;
  w.eval(readFileSync(resolve(ROOT,'assets/geometry-step-views.js'),'utf8'));
  const link = w.document.getElementById('textbook-board-link');
  const destination = () => new URL(link.href).searchParams.get('trainer');
  assert.equal(destination(), '/geometry-course/textbook/');
  w.history.replaceState(null, '', '#atanasyan-7-9-main-841-part-1');
  w.document.getElementById('textbook-app').replaceChildren(w.document.createElement('article'));
  await new Promise(resolve => w.setTimeout(resolve,0));
  assert.equal(destination(), '/geometry-course/textbook/#atanasyan-7-9-main-841-part-1');
 } finally { dom.window.close(); }
});

test('whole textbook mirrors grade 8 drafts and filtered catalog pages into another window', async () => {
 const teacher = fixture('?scope=book');
 const pupil = fixture('?scope=book');
 try {
  const book = JSON.parse(readFileSync(resolve(ROOT,'geometry-course/textbook/data/course.json'),'utf8'));
  const supplements=['area-lessons','area-similarity-lessons','midpoint-lessons','circle-lessons'].map(f=>JSON.parse(readFileSync(resolve(ROOT,'geometry-course/textbook/data/'+f+'.json'),'utf8')).lessons.length);
  assert.equal(teacher.app.app.coverage.available, book.lessons.length+supplements.reduce((a,b)=>a+b,0));
  assert.equal(teacher.app.app.coverage.availableExercises,925);
  assert.equal(teacher.app.app.issues.length, 0);
  const mirror = () => {
   const snapshot = JSON.stringify(teacher.config.getState());
   pupil.config.applyState(pupil.w.JSON.parse(snapshot));
   assert.deepEqual(JSON.parse(JSON.stringify(pupil.config.getState())), JSON.parse(snapshot));
  };
  const doc = teacher.w.document;
  const search = doc.getElementById('catalog-search');
  search.value = 'окружность';
  search.dispatchEvent(new teacher.w.Event('input',{bubbles:true}));
  doc.querySelector('[data-catalog-ready] nav button:last-child').click();
  assert.equal(teacher.config.getState().catalog.readyPage, 1);
  mirror();
  for (const n of [462, 488, 823, 841, 842, 878, 925]) {
   const id = 'atanasyan-7-9-main-'+n+'-part-1';
   assert(teacher.app.app.open(id), id);
   const draft = doc.getElementById('final-answer');
   draft.value = 'Моя запись к задаче №'+n;
   draft.dispatchEvent(new teacher.w.Event('input',{bubbles:true}));
   mirror();
   assert.equal(pupil.w.document.getElementById('final-answer').value, draft.value);
   assert.equal(pupil.config.getState().lessonId,id);
  }
  assert(teacher.app.app.open('atanasyan-7-9-main-62-part-1'));
  mirror();
  assert.match(pupil.w.document.querySelector('.textbook-condition').textContent, /∠ABC = 111°/u);
  assert.equal(doc.querySelector('[data-numeric-form]'), null, 'Individual numerical feedback stays out of the shared room');
  assert(teacher.app.app.open('atanasyan-7-9-main-108-part-1'));
  mirror();
  assert.deepEqual([...pupil.w.document.querySelectorAll('.planar-label')].map(n=>n.textContent).sort(), [...'ABCMNP']);
  assert(teacher.app.app.open('atanasyan-7-9-main-885-part-1'));
  doc.querySelector('[data-main-help]>summary').click();
  for(let i=0;i<2;i++) doc.querySelector('[data-steps] + button').click();
  const field = doc.querySelector('[data-step] form input');
  for(const [answer,result] of [['8 / 3','wrong'],['8 / 2','correct']]){
   field.value=answer;
   field.dispatchEvent(new teacher.w.Event('input',{bubbles:true}));
   field.form.querySelector('button').click();
   mirror();
   const output=pupil.w.document.querySelector('[data-step] form [role="status"]');
   assert.equal(output.dataset.boardFeedback,result);
   assert.equal(output.textContent,doc.querySelector('[data-step] form [role="status"]').textContent);
  }
  const invalid = pupil.w.JSON.parse(JSON.stringify(teacher.config.getState()));
  invalid.lessonId = 'unpublished-card';
  assert.equal(pupil.w.__atanasyanGrade7Board.validateState(invalid), false);
 } finally { await Promise.all([teacher.close(),pupil.close()]); }
});

test('all native entries and board metadata are complete',()=>{
 const catalog=JSON.parse(readFileSync(resolve(ROOT,'geometry-course/board/catalog.json')));assert.equal(catalog.length,70);assert.equal(new Set(catalog.map(x=>x.id)).size,70);
 for(const x of catalog){const text=readFileSync(resolve(ROOT,'geometry-course/trainers/'+x.id+'.html'),'utf8');assert(text.includes('/geometry-course/board/native-session.js'));assert(text.includes('/geometry-course/board/learning-support.js'));assert(!/addEventListener\(['"](?:mousedown|touchstart)/.test(text),'All '+x.id+' canvas input uses captured pointer events');}
 const registry=JSON.parse(readFileSync(resolve(ROOT,'trainers/board-compat.json')));for(const id of ['atanasyan-grade7','geometry7-practice'])assert.equal(registry.trainers.find(x=>x.trainerId===id).allowLegacyHtml,false);
});
test('all managed grade 7 geometry families use the existing board and preserve model snapshots',()=>{
 const dom=new JSDOM(readFileSync(resolve(ROOT,'trainers/geometry7-rebuild.html'),'utf8'),{url:'https://local.example/trainers/geometry7-rebuild.html',runScripts:'outside-only',pretendToBeVisual:true});const w=dom.window;w.TextEncoder=TextEncoder;w.HTMLElement.prototype.scrollIntoView=()=>{};let config;
 Object.defineProperty(w,'localStorage',{get(){throw Error('Private store touched');}});w.MathExamBoard={register:c=>{config=c;return {destroy(){}};}};
 try{
  for(const el of w.document.querySelectorAll('script[src]')){const file=new URL(el.src).pathname;if(file!=='/trainers/board-bridge.js')w.eval(readFileSync(resolve(ROOT,'.'+file),'utf8'));}
  assert(config);assert.equal(config.id,'geometry7-rebuild');const families=w.BazaBoard.LESSONS[7];assert(families.length>=103);
  for(const id of families){w.__bazaBoard.navigate('#lesson='+id);assert(!w.document.querySelector('.task-first-heading .eyebrow').textContent.includes('ЕГЭ'));assert.equal(w.document.querySelector('#typeSelect').options.length,families.length);assert([...w.document.querySelector('#typeSelect').options].every(o=>families.includes(o.value)));const state=config.getState();assert(w.__bazaBoard.validateState(state),id);config.applyState(state);assert.deepEqual(JSON.parse(JSON.stringify(config.getState())),JSON.parse(JSON.stringify(state)),id);}
  console.log('Managed geometry families:',families.length);
 }finally{dom.window.close();}
});

test('board-only engine projection tracks the reviewed personal engine',()=>{
 const base=readFileSync(resolve(ROOT,'geometry-course/textbook/assets/engine.js'));
 const board=readFileSync(resolve(ROOT,'geometry-course/textbook/assets/grade7-board-engine.js'),'utf8');
 assert.equal(board.match(/Reviewed source SHA-256: ([a-f0-9]{64})/)[1],require('node:crypto').createHash('sha256').update(base).digest('hex'),'Review and port engine changes deliberately; do not change public review receipts');
});
test('native typed snapshot rejects malformed state atomically and retains mathematical text',async()=>{
 const dom=new JSDOM(readFileSync(resolve(ROOT,'trainers/geometry7-practice.html'),'utf8'),{url:'https://local.example/trainers/geometry7-practice.html',runScripts:'outside-only'}),w=dom.window;
 w.TextEncoder=TextEncoder;w.fetch=async()=>({ok:true,json:async()=>w.JSON.parse(readFileSync(resolve(ROOT,'geometry-course/board/catalog.json'),'utf8'))});w.MathExamBoard={register(){}};
 try{w.eval(readFileSync(resolve(ROOT,'geometry-course/board/practice.js'),'utf8'));await new Promise(r=>setTimeout(r,0));
 const api=w.Geometry7Practice,initial=api.getState(),copy=x=>w.JSON.parse(JSON.stringify(x));assert(api.validateState(initial));
 for(const mutate of [s=>s.activity='../../private',s=>s.version=2,s=>s.actions=[[0,'script',0,'button',null]],s=>s.actions=[[0,'input',0,'textarea','<img src=x>']],s=>s.actions=[[0,'click',999,'button',null]],s=>s.time=86400001,s=>s.extra=true]){const s=copy(initial);mutate(s);assert.equal(api.validateState(s),false);assert.throws(()=>api.applyState(s));assert.deepEqual(api.getState(),initial);}
 const good=copy(initial);good.actions=[[0,'input',0,'textarea','~g7-text~'+JSON.stringify('a<b>c').replace(/</g,'\\u003c').replace(/>/g,'\\u003e')]];assert(api.validateState(good));
 }finally{w.close();}
});
