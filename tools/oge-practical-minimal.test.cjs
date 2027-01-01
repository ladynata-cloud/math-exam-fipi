'use strict';
const previousEngine=require('./classroom-scoring-preservation.cjs');
const {restoreBookSchool}=require('./oge-school-preservation.cjs');
const {restoreLitresEdits}=require('./oge-litres-preservation.cjs');
const {restoreTyreHints}=require('./oge-tyre-hints-preservation.cjs');
const retainedEngine=require('./oge-practical-retained-engine.cjs');
const {restoreHistoricalBytes}=require('./oge-book-exam-corrections.cjs');
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),vm=require('node:vm');
const {JSDOM,ResourceLoader,VirtualConsole}=require('jsdom');
const root=path.resolve(__dirname,'..'),dir=path.join(root,'trainers/oge-1-5-trainers');
const fallback=process.env.OGE_SOURCE_ROOT||root;
const files=fs.readdirSync(dir).filter(n=>n.endsWith('.html')&&n!=='index.html');
const tick=()=>new Promise(r=>setTimeout(r,25));
function inline(html){return [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)].filter(m=>! /\bsrc\s*=/.test(m[1])).map(m=>m[2]);}
function normalize(name,text){
 // Owner-requested season copy only; the original bank/engine hash stays pinned.
 text=text.replace('Входная диагностика ОГЭ-2027 по заданиям 1–5:', 'Входная диагностика ОГЭ-2026 по заданиям 1–5:')
  .replace('Тренажёр «Как читать план и условие» (ОГЭ-2027):', 'Тренажёр «Как читать план и условие» (ОГЭ-2026):')
  .replace('Проверочная работа «Планы и маршруты» (ОГЭ-2027):', 'Проверочная работа «Планы и маршруты» (ОГЭ-2026):');
 text=text.replace(/^  if\(window\.PracticalMinimal\) PracticalMinimal\.mountHint[^\n]*\n/gm,'')
  .replace(/^  if\(mode==='practice' && window\.PracticalMinimal\) PracticalMinimal\.mountHint[^\n]*\n/gm,'');
 if(name.includes('roads-grid'))text=text.replace("loadStoredSession()||catalogSession(0,0,'practice','off')","loadStoredSession()||catalogSession(0,0,'learn','off')").replace('id="hint-btn">Хочешь подсказку?','id="hint-btn">Подсказка');
 if(name.includes('stoves'))text=text.replace("mode: 'practice'","mode: 'learn'").replace("  card.classList.remove('hint-open','revealed');\n",'').replace('id="hint-btn">Хочешь подсказку?','id="hint-btn">Подсказка');
 if(name.includes('paper-sheets'))text=text.replace("mode:'practice', inst:null","mode:'learn', inst:null").replace('id="hintBtn">Хочешь подсказку?','id="hintBtn">Подсказка');
 if(name.includes('apartments'))text=text.replace("mode:'practice',solved:","mode:'learn',solved:").replace('id="bHint">Хочешь подсказку?','id="bHint">Подсказка');
 if(name.includes('tires'))text=text.replace("let state={ variantIdx:0, mode:'practice' };","let state={ variantIdx:0, mode:'learn' };").replace('Хочешь подсказку?</button>','показать подсказку</button>');
 if(name.includes('roads-schema'))text=text.replace("let mode='practice';","let mode='learn';");
 if(name.includes('percent-table'))text=text.replace("setView('practice');\n})();","setView('home');\n})();").replace("const hintLabels=['Хочешь подсказку?'","const hintLabels=['Подсказка 1: найти 100%'").replace('function renderPractice(options={}){','function renderPractice(){').replace("if(!options.preserveDraft)input.value='';","input.value='';").replace('}else if(!options.preserveDraft)setTimeout(()=>input.focus(),0);','}else setTimeout(()=>input.focus(),0);').replace('renderPractice({preserveDraft:true});save();','renderPractice();save();');
 if(name.includes('plan-reading'))text=text.replace("  start();\n  $('again').addEventListener","  $('again').addEventListener");
 return text;
}
// Strict snapshots of reviewed inline engines, after the UI normalizations above.
// OGE course audit on base 8e68183 updates only these eleven explicit entries:
// shared-mode store guards/native state hooks; two corrected diagnostic diagrams;
// strict finite-decimal grading (including whole packs/width lists); percent
// explanation precision and parser. Task banks, required rounding and independent
// math gates are retained. Evidence: practical-variant-board, diagnostic-board,
// percent-table-board, tire-exact-grading and the existing native/discovery suites.
// roads-grid and the map remain pinned to their previously reviewed engines.
// Litres: corrections without score inflation, zero last result and decimal/fraction input.
// The same normalization and full hashes apply. Browser coverage: tools/oge-plots-litres.py.
const ENGINE_HASHES={
  // Foundation practice audit, f55bfea: a link after a wrong packing answer.
  // The fingerprint still covers the entire normalized engine, including grading.
  "practice-1-5-entry-diagnostic-2026.html": "bab6ecd8fdda986c22f5efc4db7f52f02ee2661d79dd3a6e7c92c6490b16fe21",
  "practice-1-5-tariffs.html": "deed6a7414def62124615ee2e219b2919bb785de88bcb1bea2b5139752595c83",
  "practice-1-5-plan-reading.html": "afc72aa727686ec192a33aa1da16795a2056296e8e7549dac89920f9b490c5f5",
  "practice-1-5-roads-grid.html": "0a8b72fc4c1a3554291e7d31569fc941982a558d9d5441d11b325774b4f17256",
  "practice-1-5-paper-sheets.html": "05c5cc4d1b643cca59d030d61768f261b34be33e1ec42da731b22d4012300638",
  "practice-1-5-land-plots.html": "9a3bd36188abccdeed4f1b23098642c90b0b88c9c923d2ffa65226739b4b655c",
  "practice-1-5-roads-schema.html": "79e22555fac90ec073c59e08c111cb60efb1988f331a900b964f012f7046411d",
  "practice-1-5-map.html": "64e352f4a8c5739d26adf1876026b27f7affb2bb026097eda88e6767543f9462",
  "practice-1-5-tires.html": "7c9d25a566219e37698076db1e2e55083ea251f93aab2f948643b4d24c5c5501",
  // PERCENT_CHECK_RESUME_20261109: independently reviewed exact source
  // e258e438cd30e396c7741741384911f0a424581d; same normalization, new
  // navigation/help accounting only. All other engines stay pinned.
  "percent-table-trainer.html": "bb894316d96a9f0467214dbec873b4b666e37cdc52203a36aa1302d65be57e40",
  // Packing feedback and the two minimality checks, source 18b44244753ac806d449a2040ad4b8c8af9acaf3.
  "practice-1-5-apartments.html": "b3af7d3e165b2d812208a8fe02a2202b43cbbc6a4b4f842dcf7f9f445f2dbc00",
  "practice-1-5-stoves.html": "1efc4f134ee3e9df6fc8e705dd7a54e3ce8d56d7c155c212293c6021a1cb22aa",
  "practice-1-5-routes-checkpoint-2026.html": "cebdcffd0dd1ff43f8547ae5bf4bff4386d9da596ec20a651cc13183b6014584"
};
test('all inline engines match their reviewed snapshots outside explicit UI normalizations',()=>{
 for(const name of files){
  const live=fs.readFileSync(path.join(dir,name),'utf8');
  const html=restoreBookSchool('trainers/oge-1-5-trainers/'+name, live);
  assert.deepEqual(inline(live.replace(/<script type="application\/ld\+json">[^<]+<\/script>/, '')),inline(html),name+' live teaching engines unchanged');
  inline(html).forEach((s,i)=>new vm.Script(s,{filename:name+':'+i}));
  // Reverse only exact reviewed book corrections; historical hashes stay pinned.
  const file='trainers/oge-1-5-trainers/'+name;
  let original=/^(?:percent-table-trainer|practice-1-5-(?:roads-grid|land-plots|stoves|tariffs|tires))\.html$/.test(name)?restoreLitresEdits(file,html):html;
  // The reviewed paper engine already includes the stricter Litres parser.
  // Recover that exact revision for this gate, including the parser.
  if(name==='practice-1-5-paper-sheets.html'){
    const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
    assert.equal(hash(html),'b8eba50aca39768310eb2043d13acb0971d62f760490a66c5b3abd3fe3ecd54e');
    const edits=[
      {
        "offset": 36722,
        "before": "листов",
        "after": "'+plural(ans,'лист','листа','листов')+'"
      },
      {
        "offset": 47215,
        "before": "Пачка '+pack+' лист. — '+ru(totalG)+' г'+(unit==='кг'?' = <b>'+ru(value)+' кг</b>':' = ",
        "after": "Масса пачки из '+pack+' листов равна '+ru(perG)+' · '+pack+' = '+(unit==='кг'?ru(totalG)+' г = <b>'+ru(value)+' кг</b>':'"
      }
    ];
    let raw=Buffer.from(html);
    for(const {offset,before,after} of edits.reverse()){
      const end=offset+Buffer.byteLength(after);
      assert.equal(raw.subarray(offset,end).toString(),after);
      raw=Buffer.concat([raw.subarray(0,offset),Buffer.from(before),raw.subarray(end)]);
    }
    assert.equal(hash(raw),'87cb11c2ce535143dcb29dc4051824b50c769f85e2051241de0e840b49146530');
    original=raw.toString();
  }
  const historical=restoreHistoricalBytes(file,restoreTyreHints(file,original));
  const normalized=normalize(name,previousEngine(file,inline(historical).join('\n')));
  assert.equal(crypto.createHash('sha256').update(normalized).digest('hex'),ENGINE_HASHES[name],name);
 }
 new vm.Script(fs.readFileSync(path.join(dir,'practical-minimal.js'),'utf8'));
});
class Local extends ResourceLoader{fetch(url){const u=new URL(url);if(u.origin!=='https://mathexam.space')return null;for(const base of [root,fallback]){const f=path.join(base,u.pathname);if(fs.existsSync(f)&&fs.statSync(f).isFile())return Promise.resolve(fs.readFileSync(f));}return null;}}
async function open(name){
 const errors=[],vc=new VirtualConsole();vc.on('jsdomError',e=>{if(!/scrollTo|navigation|HTMLCanvasElement.prototype.getContext/.test(e.message))errors.push(e.message);});
 const dom=new JSDOM(retainedEngine(fs.readFileSync(path.join(dir,name),'utf8')),{url:'https://mathexam.space/trainers/oge-1-5-trainers/'+name,resources:new Local(),runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:vc,beforeParse(w){w.scrollTo=()=>{};w.confirm=()=>true;w.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){}});w.requestAnimationFrame=()=>1;w.cancelAnimationFrame=()=>{};}});
 await new Promise(r=>dom.window.addEventListener('load',r));await tick();assert.deepEqual(errors,[],name);return{dom,doc:dom.window.document,errors};
}
function shown(el){if(!el)return false;for(let n=el;n&&n.nodeType===1;n=n.parentElement){if(n.hidden)return false;if(n.tagName==='DETAILS'&&!n.open&&el!==n.querySelector(':scope > summary'))return false;const s=n.ownerDocument.defaultView.getComputedStyle(n);if(s.display==='none'||s.visibility==='hidden')return false;}return true;}
function click(doc,selector){const el=doc.querySelector(selector);assert.ok(el,selector);el.click();return el;}
const tasks={
 'practice-1-5-roads-grid.html':['#task-card .task-question','#task-card select:not([data-pd-key]),#answer-input'],
 'practice-1-5-roads-schema.html':['#app .qtext','#ans'],
 'practice-1-5-tires.html':['#section-2 .card-intro','#t1-final input','#tvl-main-model .t3d-stage','#master-table'],
 'practice-1-5-stoves.html':['#task-card .task-question','#task-card select:not([data-pd-key]),#answer-input'],
 'practice-1-5-land-plots.html':['#task-q','#in'],
 'practice-1-5-apartments.html':['#taskBody .question,#taskBody .q,#taskBody p','#taskBody input:not([data-pd-key]),#taskBody select:not([data-pd-key])'],
 'practice-1-5-tariffs.html':['#task-q','#in'],
 'practice-1-5-paper-sheets.html':['#taskCard .task-q','#matchAns'],
 'practice-1-5-plan-reading.html':['#question','#answer-area button'],
 'percent-table-trainer.html':['#practice-question','#practice-input']
};
for(const name of files)test('boots with optional controls and retained exercise: '+name,async()=>{const{dom,doc,errors}=await open(name);try{
 assert.equal(doc.documentElement.dataset.practicalMinimal,'ready');assert.ok(doc.querySelector('.pm-details'));
 if(tasks[name])for(const s of tasks[name])assert.ok(shown(doc.querySelector(s)),name+': '+s);
 if(!/diagnostic|checkpoint|map/.test(name))assert.ok([...doc.querySelectorAll('button,summary')].some(x=>x.textContent.trim()==='Хочешь подсказку?'),name+' hint action');
 assert.deepEqual(errors,[]);
}finally{dom.window.close();}});
for(const name of ['practice-1-5-land-plots.html','practice-1-5-tariffs.html','practice-1-5-roads-schema.html'])test('hint is contextual, optional and reset on next task: '+name,async()=>{const{dom,doc}=await open(name);try{
 const input=doc.querySelector('#in,#ans');input.value='123';const before=dom.window.localStorage.getItem('mathExamCourseProgress.v1');
 const b=click(doc,'.pm-context-hint button');assert.equal(b.getAttribute('aria-expanded'),'true');assert.equal(doc.querySelector('.pm-context-hint section').hidden,false);assert.equal(input.value,'123');assert.equal(dom.window.localStorage.getItem('mathExamCourseProgress.v1'),before);
 assert.ok(doc.querySelector('.pm-context-hint svg,.pm-context-hint .pm-model-step'));
 click(doc,name.includes('roads-schema')?'#next':'#task-tabs button:nth-child(2)');await tick();assert.equal(doc.querySelector('.pm-context-hint section').hidden,true);assert.equal(doc.querySelector('.pm-context-hint button').getAttribute('aria-expanded'),'false');
 assert.ok(shown(doc.querySelector(name.includes('tariffs')?'#graph':name.includes('land-plots')?'#plan':'#app svg')),'required problem diagram remains visible');
}finally{dom.window.close();}});
test('stoves clears explicit help and full answer on a new task',async()=>{const{dom,doc}=await open('practice-1-5-stoves.html');try{click(doc,'#hint-btn');click(doc,'#show-btn');assert.ok(doc.querySelector('#task-card').classList.contains('revealed'));click(doc,'#next-btn');await tick();assert.ok(!doc.querySelector('#task-card').classList.contains('hint-open'));assert.ok(!doc.querySelector('#task-card').classList.contains('revealed'));assert.equal(doc.querySelector('#hint-btn').getAttribute('aria-expanded'),'false');}finally{dom.window.close();}});
test('paper model is optional and closes for new numbers',async()=>{const{dom,doc}=await open('practice-1-5-paper-sheets.html');try{const model=doc.querySelector('#paper').closest('details');assert.equal(model.open,false);click(doc,'#hintBtn');assert.equal(model.open,true);click(doc,'#newBtn');await tick();assert.equal(model.open,false);assert.equal(doc.querySelector('#hintBtn').getAttribute('aria-expanded'),'false');}finally{dom.window.close();}});
test('percent help retains supported credit and resets aria state on next task',async()=>{const{dom,doc}=await open('percent-table-trainer.html');try{
 assert.equal(doc.querySelector('#view-practice').hidden,false);assert.equal(doc.querySelector('#hint-stack').children.length,0);click(doc,'#hint-btn');await tick();assert.equal(doc.querySelector('#hint-stack').children.length,1);assert.equal(doc.querySelector('#hint-btn').getAttribute('aria-expanded'),'true');
 click(doc,'#solution-btn');await tick();assert.match(doc.querySelector('#outcome-line').textContent,/разобран|решени/i);click(doc,'#next-task');await tick();assert.equal(doc.querySelector('#hint-stack').children.length,0);assert.equal(doc.querySelector('#hint-btn').getAttribute('aria-expanded'),'false');
}finally{dom.window.close();}});
for(const name of ['practice-1-5-entry-diagnostic-2026.html','practice-1-5-routes-checkpoint-2026.html'])test('assessment keeps explicit start, question navigation and private answers: '+name,async()=>{const{dom,doc}=await open(name);try{
 assert.equal(doc.querySelector('#intro').hidden,false);const diagnostic=name.includes('diagnostic');click(doc,diagnostic?'#start-btn':'#start');await tick();assert.ok(shown(doc.querySelector(diagnostic?'#question-text':'#question')));assert.ok(shown(doc.querySelector(diagnostic?'#question-visual':'#visual')));assert.equal(doc.querySelectorAll('.pm-context-hint').length,0);assert.ok(!shown(doc.querySelector(diagnostic?'#review-box':'#teacher-answer')));if(diagnostic){
  const total=doc.querySelectorAll('#stepper button').length;assert.equal(total,10);
  for(let number=1;number<=total;number++){assert.equal(doc.querySelector('#current-num').textContent,String(number));assert.equal(shown(doc.querySelector('#finish-btn')),number===total);assert.ok(!shown(doc.querySelector('#review-box')));assert.ok(shown(doc.querySelector('#question-text')));if(number<total){assert.ok(shown(doc.querySelector('#skip-btn')));click(doc,'#skip-btn');await tick();}}
 }else{click(doc,'#next');await tick();assert.ok(shown(doc.querySelector('#question')));}
 assert.ok(shown(doc.querySelector(diagnostic?'#finish-btn':'#finish')));click(doc,diagnostic?'#finish-btn':'#finish');await tick();assert.equal(doc.querySelector('#result').hidden,false);assert.ok(dom.window.localStorage.getItem('mathExamCourseProgress.v1'));
}finally{dom.window.close();}});
test('entry diagnostic recommends packing practice only after an entered wrong packing answer',async()=>{
 const {dom,doc}=await open('practice-1-5-entry-diagnostic-2026.html');
 const practice='a[href="../oge-basics/rounding.html?practice=packages"]';
 try{
  for(const [answer,recommend,score] of [['6',true,'0'],['7',false,'1'],['',false,'0']]){
   doc.querySelector('#variant-select').value='0';
   click(doc,'#start-btn');
   click(doc,'#stepper button:nth-child(6)');
   assert.equal(doc.querySelector('#question-title').textContent,'Упаковки покрытия');
   doc.querySelector('#answer-control').value=answer;
   assert.equal(doc.querySelector('#result').hidden,true);
   assert.equal(doc.querySelectorAll('#diagnostic '+practice).length,0,'practice stays hidden during the assessment');
   click(doc,'#stepper button:nth-child(10)');
   click(doc,'#finish-btn');
   assert.equal(doc.querySelector('#score-val').textContent,score);
   const resultLink=doc.querySelector('#topic-results '+practice);
   assert.equal(Boolean(resultLink),recommend);
   if(resultLink){
    assert.equal(resultLink.closest('.topic-result').querySelector('h4').textContent,'Квартиры');
    assert.equal(resultLink.target,'_blank');
    assert.equal(resultLink.rel,'noopener');
   }
   click(doc,'#review-btn');
   click(doc,'#stepper button:nth-child(6)');
   assert.equal(Boolean(doc.querySelector('#review-box '+practice)),recommend);
  }
 }finally{dom.window.close();}
});
test('all twelve map routes and topic IDs remain available',async()=>{const{dom,doc}=await open('practice-1-5-map.html');try{const cards=[...doc.querySelectorAll('a[data-topic]')];assert.equal(cards.length,12);assert.equal(new Set(cards.map(x=>x.dataset.topic)).size,12);for(const card of cards){assert.ok(shown(card));assert.ok(fs.existsSync(path.join(dir,card.getAttribute('href'))));}}finally{dom.window.close();}});
test('inverse tariff percentages restore the original base, and month matching follows the question',async()=>{const{dom,doc}=await open('practice-1-5-tariffs.html');try{
 const host=doc.querySelector('#task-q'), mount=dom.window.PracticalMinimal.mountHint;
 for(const [word,sign,other] of [['выросла','+','−'],['снизилась','−','+']]){
  mount(host,'tariffs','percent','В 2019 году абонплата (350 ₽) '+word+' на 50% по сравнению с 2018 годом. Сколько рублей она составляла в 2018 году?');
  const panel=doc.querySelector('.pm-context-hint section');assert.equal(panel.hidden,true);click(doc,'.pm-context-hint button');
  assert.match(panel.textContent,/восстановить прежнюю плату/);assert.ok(panel.textContent.includes('1 '+sign+' p : 100'));assert.ok(!panel.textContent.includes('1 '+other+' p : 100'));assert.doesNotMatch(panel.textContent,/700|175|233/);assert.equal(doc.querySelector('#in').value,'');
 }
 mount(host,'tariffs','match','По графику определите, какие месяцы соответствуют указанному трафику.');assert.match(doc.querySelector('.pm-model').textContent,/Для каждого значения из таблицы/);assert.match(doc.querySelector('.pm-model').textContent,/порядке столбцов/);
 mount(host,'tariffs','switch','Укажите ежемесячную абонплату выбранного тарифа.');assert.match(doc.querySelector('.pm-model').textContent,/12 месячных/);assert.match(doc.querySelector('.pm-model').textContent,/В ответ запиши ежемесячную абонплату/);
}finally{dom.window.close();}});
test('land economics distinguishes paint purchase from heating payback',async()=>{const{dom,doc}=await open('practice-1-5-land-plots.html');try{
 const host=doc.querySelector('#task-q'),mount=dom.window.PracticalMinimal.mountHint;
 mount(host,'land','econ','Нужно покрасить забор. Краску можно купить в одном из двух магазинов.');const paint=doc.querySelector('.pm-model').textContent;
 assert.match(paint,/площадь забора на расход краски/);assert.match(paint,/количество банок вверх/);assert.match(paint,/прибавь доставку/);assert.doesNotMatch(paint,/период|промежутке времени|окупаемост/);
 mount(host,'land','econ','Через сколько часов экономия от газа компенсирует разницу покупки и установки?');const heat=doc.querySelector('.pm-model').textContent;assert.match(heat,/разницу начальных расходов на экономию за один час/);assert.doesNotMatch(heat,/банок|краск/);
}finally{dom.window.close();}});
test('percentage comparison model supports increases greater than 100 percent',async()=>{const{dom,doc}=await open('practice-1-5-land-plots.html');try{
 dom.window.PracticalMinimal.mountHint(doc.querySelector('#task-q'),'land','percent','На сколько процентов площадь огорода больше площади сарая?');click(doc,'.pm-context-hint button');const input=doc.querySelector('.pm-model input[data-pd-key=p]');assert.ok(Number(input.max)>=400);input.value='400';input.dispatchEvent(new dom.window.Event('input',{bubbles:true}));assert.match(doc.querySelector('.pm-model .pd-reading').textContent,/400%/);assert.match(doc.querySelector('.pm-model').textContent,/разность площадей/);assert.equal(doc.querySelector('#in').value,'');
}finally{dom.window.close();}});
test('paper source data stays visible for every problem type without revealing ratios or areas',async()=>{const{dom,doc}=await open('practice-1-5-paper-sheets.html');try{
 const condition=doc.querySelector('.pm-paper-condition');assert.ok(shown(condition));assert.equal(condition.nextElementSibling,doc.querySelector('#taskCard'));assert.match(condition.textContent,/1 м²/);assert.match(condition.textContent,/1189 × 841 мм/);assert.match(condition.textContent,/пополам/);assert.match(condition.textContent,/подобны/);assert.doesNotMatch(condition.textContent,/√2|0,7|1,4/);
 for(const button of doc.querySelectorAll('#typeChips .step')){button.click();await tick();assert.ok(shown(condition));assert.ok(shown(doc.querySelector('#taskCard .task-q')));assert.equal(doc.querySelector('#paper').closest('details').open,false);assert.ok(!shown(doc.querySelector('#solution')));}
}finally{dom.window.close();}});

test('small-screen diagrams can be enlarged without cloning data or changing answers',async()=>{
 for(const [name,selector] of [['practice-1-5-roads-grid.html','#map'],['practice-1-5-apartments.html','#plan'],['practice-1-5-tariffs.html','#graph']]){
  const{dom,doc}=await open(name);try{const svg=doc.querySelector(selector),markup=svg.innerHTML,wrap=svg.closest('.pm-figure-scroll'),button=doc.querySelector('.pm-zoom-button');assert.ok(wrap);assert.equal(wrap.tabIndex,0);assert.equal(button.getAttribute('aria-pressed'),'false');button.click();assert.equal(button.getAttribute('aria-pressed'),'true');assert.ok(parseFloat(svg.style.width)>=600);assert.equal(svg.innerHTML,markup);assert.equal(doc.querySelectorAll(selector).length,1);assert.ok(shown(doc.querySelector('.pm-zoom-note')));button.click();assert.equal(button.getAttribute('aria-pressed'),'false');assert.equal(svg.style.width,'');assert.ok(!shown(doc.querySelector('.pm-zoom-note')));}finally{dom.window.close();}
 }
});
test('visible labels follow the actual practice mode and relocated stove data',async()=>{
 const apartment=await open('practice-1-5-apartments.html');try{assert.equal(apartment.doc.querySelector('#modeName').textContent,'тренировка');assert.ok(!shown(apartment.doc.querySelector('#bSol')));const teacher=apartment.doc.querySelector('[data-mode="teacher"]');teacher.click();await tick();assert.equal(apartment.doc.querySelector('#modeName').textContent,'учитель');}finally{apartment.dom.window.close();}
 const stoves=await open('practice-1-5-stoves.html');try{assert.match(stoves.doc.querySelector('.task-question').textContent,/карточках печей ниже/);}finally{stoves.dom.window.close();}
});

test('single-column road diagram stays in normal flow above task controls',async()=>{const{dom,doc}=await open('practice-1-5-roads-schema.html');try{const map=doc.querySelector('.mapwrap');assert.ok(map);assert.equal(dom.window.getComputedStyle(map).position,'static');click(doc,'.pm-context-hint button');await tick();assert.equal(dom.window.getComputedStyle(map).position,'static');assert.ok(shown(doc.querySelector('#next')));click(doc,'#next');await tick();assert.equal(dom.window.getComputedStyle(doc.querySelector('.mapwrap')).position,'static');}finally{dom.window.close();}});

test('percentage hint preserves the learner draft and keyboard focus instead of scrolling back to the input',async()=>{const{dom,doc}=await open('percent-table-trainer.html');try{const input=doc.querySelector('#practice-input'),hint=doc.querySelector('#hint-btn');input.value='12,5';hint.focus();assert.equal(doc.activeElement,hint);hint.click();await tick();assert.equal(input.value,'12,5');assert.equal(doc.activeElement,hint);assert.equal(doc.querySelector('#hint-stack').children.length,1);hint.click();await tick();assert.equal(input.value,'12,5');assert.equal(doc.activeElement,hint);assert.equal(doc.querySelector('#hint-stack').children.length,2);assert.match(doc.querySelector('#credit-chip').textContent,/подсказкой/);}finally{dom.window.close();}});

test('practice week has seven days, ten unique reading notes and a complete two-way loop without JavaScript',()=>{
 const map='practice-1-5-map.html',prefix='trainers/oge-1-5-trainers/';
 function page(name){
  assert.match(name,/^practice-1-5-[a-z0-9-]+\.html$/);
  const source=fs.readFileSync(path.join(dir,name),'utf8');
  const original=restoreBookSchool(prefix+name,source);
  assert.notEqual(original,source,name+' is bound to its complete reviewed source');
  assert.equal(restoreBookSchool(prefix+name,source+'!'),source+'!',name+' preserves unknown bytes');
  assert.doesNotMatch(original,/mx-oge-week|oge-practical-week/);
  const doc=new JSDOM(source).window.document;
  assert.equal(doc.querySelector('link[rel="canonical"]').href,'https://mathexam.space/'+prefix+name);
  assert.equal(doc.querySelectorAll('meta[name="description"]').length,1);
  assert.equal(doc.querySelectorAll('.mx-oge-week').length,1);
  return doc;
 }
 const doc=page(map);
 assert.equal(doc.querySelectorAll('#week ol li').length,7);
 assert.ok(doc.querySelector('a[href="#week"]'));
 const names=[...doc.querySelectorAll('#week ol a')].map(a=>a.getAttribute('href'));
 assert.equal(names.length,10);
 assert.equal(new Set(names).size,10);
 const notes=new Set(),titles=new Set();
 for(const [i,name] of names.entries()){
  const item=page(name),guide=item.getElementById('minute');
  assert.equal(guide.querySelector('a[rel=prev]').getAttribute('href'),names[(i+9)%10]);
  assert.equal(guide.querySelector('a[rel=next]').getAttribute('href'),names[(i+1)%10]);
  assert.ok(guide.querySelector('a[href="'+map+'#week"]'));
  assert.equal(guide.querySelectorAll('input,button,script').length,0);
  assert.match(guide.querySelector('.mx-oge-check').textContent,/\?/);
  const [resource,crumbs,faq]=JSON.parse(item.querySelector('script[type="application/ld+json"]').textContent);
  assert.equal(resource['@type'],'LearningResource');
  assert.equal(resource.isAccessibleForFree,true);
  assert.equal(resource.name,item.title);
  assert.equal(resource.url,item.querySelector('link[rel="canonical"]').href);
  assert.equal(crumbs['@type'],'BreadcrumbList');
  assert.equal(crumbs.itemListElement[3].item,resource.url);
  assert.equal(faq['@type'],'FAQPage');
  const questions=[...guide.querySelectorAll('details')];
  assert.equal(questions.length,2);
  assert.deepEqual(faq.mainEntity.map(q=>[q.name,q.acceptedAnswer.text]),
    questions.map(d=>[d.querySelector('summary').textContent,d.querySelector('p').textContent]));
  for(const [key,value] of Object.entries({title:item.title,type:'website',url:resource.url,image:resource.image,description:resource.description})){
    assert.equal(item.querySelector('meta[property="og:'+key+'"]').content,value);
  }
  assert.match(fs.readFileSync(path.join(root,new URL(resource.image).pathname),'utf8'),/width="1200" height="630"/);
  notes.add(guide.querySelector('.mx-oge-trap').textContent);
  titles.add(item.title);item.defaultView.close();
 }
 assert.equal(notes.size,10);assert.equal(titles.size,10);
 doc.defaultView.close();
});
