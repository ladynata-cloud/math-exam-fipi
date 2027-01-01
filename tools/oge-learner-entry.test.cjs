'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),{execFileSync}=require('node:child_process'),{JSDOM}=require('jsdom');
const {createHash}=require('node:crypto');
const {restoreBookSchool}=require('./oge-school-preservation.cjs');
const {pages:schoolPages}=require('../scripts/oge-book-edition/online-school.json');
const {restoreLitresEdits}=require('./oge-litres-preservation.cjs');
const bookEdits=require('./fixtures/oge-litres-native-edits.json');
const {restoreNumberInput}=require('./oge-number-input-preservation.cjs');
const {restoreRootTeaching}=require('./oge8-root-domains-preservation.cjs');
const {restoreRootAcceptance}=require('./oge8-root-acceptance-preservation.cjs');
const {restoreOge7Input}=require('./oge7-number-input-preservation.cjs');
const {restoreTask6Scoring}=require('./task6-assessment-preservation.cjs');
const {restoreFractionMultiplicationStep}=require('./task6-numerator-instruction.cjs');
const {restoreReviewedDrawing}=require('./oge-video-models-preservation.cjs');
const independentLessons=require('./fixtures/oge-independent-lessons.json');
const {restorePercentPartScript}=require('./oge-book-corrections.cjs');
const {tyrePage,restoreTyreHints}=require('./oge-tyre-hints-preservation.cjs');
// Published homework support from PR459 is part of the preserved source; keep
// this immutable default aligned with the workflow's fetched baseline.
const root=path.resolve(__dirname,'..'),routes=require('./oge-learner-routes.json'),base=process.env.OGE_ENTRY_BASE||'955c83154eed49554b648c03b66e1eba16932222';
// Explicit reviewed task sources bind the free-equation and percent-resume
// changes. The apartment exercise has a reviewed new feedback engine. Other pages
// and link metrics retain the published baseline.
const taskSources={"trainers/oge-1-5-trainers/practice-1-5-apartments.html":"18b44244753ac806d449a2040ad4b8c8af9acaf3","trainers/oge-task16-circle.html":"7a7169c35c54351ace4f7844b7730899b4a61831","trainers/oge-task17-quadrilaterals.html":"7a7169c35c54351ace4f7844b7730899b4a61831","trainers/task19-trainer.html":"7a7169c35c54351ace4f7844b7730899b4a61831","trainers/oge13-inequalities-series.html":"7a7169c35c54351ace4f7844b7730899b4a61831","trainers/oge-task18-grid.html":"7a7169c35c54351ace4f7844b7730899b4a61831",'trainers/simple-equations-stepwise.html':'7d4c3d03f833c1ceae43d18f3b62d15a7ec9e74a','trainers/oge-1-5-trainers/percent-table-trainer.html':'e258e438cd30e396c7741741384911f0a424581d'};
// WORK-07 / #765: the algebra factory has a reviewed new lesson and legacy-mode engine.
// Compare its complete inline scripts and teaching controls to the immutable source.
taskSources['trainers/like-terms-factory.html']='72b8c03dcdd824979500c02ed662344394e8ee65';
// The fraction controls were reviewed on this immutable published source. Keep
// the complete inline engine and static controls comparison, including fixes.
taskSources['trainers/oge-basics/fraction-meaning.html']='7a876fa9b80f22df458348d5460fdd940dc8cac3';
// Exact reviewed source for number-line state and hint expiry. Preserve
// the complete inline engine and controls; this is not a generic exemption.
taskSources['trainers/negative-numbers-line.html']='6dd70649627297a7a7d94a2317c937a272c23677';
// PR #539/#548 behavior plus the reviewed explanation-only accuracy correction.
// Exact source: 679421ce3057ffbcdab89b80fcd591337f67f9e8.
// Evidence: docs/tasks/OGE9_EXPLANATION_ACCURACY_20261116.md and its report.
// Prior bracket source: 88d8eb2cd8fdefa95b0aae7d6954a60c914e118d;
// earlier mathematics review: docs/reports/OGE9_EXPANDED_REVIEW_20261110.md.
// Controls retain the baseline; the complete inline engine remains pinned.
const reviewedSingleScripts={
  // Exact decimal comparison and single-attempt accounting, including board replay.
  'trainers/linear-inequalities-stepwise.html':'a9a1fef59221e5271d1930831ecf2ca1fef27231d74ae272bae255a3c8f13efe',
  // One shared Learn example and two solution routes. Original controls remain pinned.
  'trainers/oge-task21-word-problems.html':'aa89d76def388d7458aa54a151068a60a38017df05286798963aed69df30a5dd',
  // Complete reviewed crossing/tangency engine at 889f5460. Existing controls stay pinned below.
  'trainers/bisector-trainer-v2.html':'b1df9ca81468eb455a60ea63d85a903493d6779abdb4b574faa2203475215f05',
  // Checked quotient rendering. All historical controls are still compared below.
  'trainers/oge-basics/multiplication-division/decimal-division-natural.html':'2554edf86f5564457c5ffa896b31eb8a699a0f5f5bf504e6486783f802bb1a23',
  // Reviewed decimal feedback at fbefba35; the historical controls remain pinned.
  'trainers/oge-basics/multiplication-division/decimal-divisor-shift.html':'6882a30fe90de790d4f3102f63b8fa493bb1c422c9728f5b42143915d46859a7',
  // Reviewed interactive ruler and notebook. The historic HTML controls stay pinned;
  // the full arithmetic path, boundary positions and assistance are exercised in the standalone/browser suites.
  'trainers/oge-basics/multiplication-division/long-division-quotient-digit.html':'327e80f5188efa65bea0404e701c56342beae47766dd2f846ce708e2f7653941',
  // The requested first percentage uses the existing table, visual model and grading.
  // The normal random route and the article example are exercised separately.
  'trainers/percent-part-whole-trainer.html':'1b1e2bbd1bc8a3f3ff60a584b183131ea1311ed2285d913f315266183ea0c631',
  // Mixed numbers keep the separator between the whole and fractional parts.
  'trainers/oge-task9-equations.html':'1776c826091e27ebc1d27ed6c1f377f0c7ce01a59809ee953b653608169f204e',
  // Accepted external-angle transfer: bind its complete engine before the
  // historical no-control page is compared below.
  'oge/geometry/task-15-external-angle.html':'83c19ec398a577d779c7514e97ab76d6d033fb6d2be161459a8356225cf23bf3',
  // The labelled bisector, median and equal halves in d26f2e8. Original controls stay pinned.
  'trainers/oge-task25-geometry.html':'fe246b1d188a53ff3e88245a483edc3cb7321bac034fa9068d8dd2d7cad8e133'
};
// Reviewed results-to-practice UI. The model is still compared to its baseline.
const analogue='trainers/oge-2027-analogue-1.html';
const analogueReviewedApp='593d785fa27ad62d4b073066e414e029fbe283437f47b8e64f59cb1e08830b01';
// Exact script bytes for the reviewed foundation audit.
const foundationAuditScripts={
  // PR #1014 tracks a shown hint separately from independent rounding success.
  'trainers/rounding-stepwise.html':'555961b2a62728567e15a1b338b79732bc5cf5e8d0cd63bee7e1e387fbf8afa8',
  "trainers/oge-1-5-trainers/practice-1-5-entry-diagnostic-2026.html": "1fd0ad712d475a8ec0d209df540ccb547ca6d9a4947bc5cf3977598af6a3d69a",
  "trainers/oge-basics/decimal-add-subtract.html": "5b29dec7331f20a06d1b4d2f13e3b1cc1e8037176c61875e63cf22f9d5d35e82",
  // The four introductory fraction steps follow the unchanged saved-task generator.
  "trainers/oge-basics/fraction-common-denominator.html": "f7524d2473636c578377c45a38a83904c3d616364211dceb37b8730eba2365ca",
  "trainers/oge-basics/fraction-meaning.html": "0de77144d86640682f0134832c4ac4ea26583ca6f08c55a8b9cde89b55e9f50b",
  "trainers/oge-basics/index.html": "bf06d6a1e1b657d1db183168bf9b8f647369b401a84e314e9b89543a7b3826bc",
  "trainers/oge-basics/multiplication-division.html": "13d8c60bdaadb67805ee7bc642af7a733d5c56a6782ea3fc60da0fc35a9ac193",
  "trainers/oge-basics/multiplication-division/column-multiplication-one-digit.html": "f88b8b368ef68bc871c66b33ee387550eecf00148cfa7b76d829e6e9be311d94",
  "trainers/oge-basics/multiplication-division/column-multiplication-two-digit.html": "9b6588088205b6194c9ce80be0919a70e8300ab997d80c34dfc6579952b40da3",
  "trainers/oge-basics/multiplication-division/division-with-remainder.html": "de0d00d21f7d0437a8b6181cf1c766d5d8b4e45b81b6785920a2b719545a633c",
  "trainers/oge-basics/multiplication-division/multiplication-ladder.html": "0241ecb25b52c794f8d1ea82939f753c3cb19abc10607b4c58d4e32be7881e14",
  "trainers/oge-basics/multiplication-division/multiplication-meaning.html": "c446d09f2b9daf65d837c771e26e7f1e2a26c5457993dd28224dafd6ebda4565",
  "trainers/oge-basics/multiplication-division/multiplication-mixed.html": "1857bb69d8c3ec5fde402623725f3bab095da9c35e97442e6e0ed49f4d905efc",
  "trainers/oge-basics/multiplication-division/multiplication-pythagoras-table.html": "3f0321aaf0c6416c4907eb8c346d9deabc8beebba87d6d37d7f5d550bdc7fe8e",
  "trainers/oge-basics/multiplication-division/multiplication-tricks.html": "af1044919b0c9d98094aba52bfb6d3366a83388f9358e7c896fa7edd0ba73b84",
  "trainers/oge-basics/multiplication-division/tabular-division.html": "db1c26b98a54a38dcd461feb05b27df508d8d3c90f58d357a4bd028b267e6ca3",
  "trainers/oge-basics/negative-add-subtract.html": "544876c7cd3afe09325897a33a856d8bdcab51c1c8479fee9e9e9db780ac5bc6",
  "trainers/oge-basics/negative-number-line.html": "684aafc6f79aa1d2ecf6e5d523ba440eaef41990723835c49e65c401355598ff",
  "trainers/oge-basics/order-of-operations.html": "31809bfb5ec6f25865cc9b5e6f64adec7a43e6b5f15875da688a62cf91708958",
  "trainers/oge-basics/rounding.html": "b55415ff9db22b14147ed725f9fabca9f7196acb3c5946fb923a45ea04d50c23",
  "trainers/oge-basics/units-area.html": "9af5c76291c5a38a1580068efc05ac4b6c211c083e024679ad4a8d12540055f2",
  "trainers/oge-basics/units-length-time.html": "8cfa0c0556040ac07e629010814d0c5e8fc93558c6277e5cc0bad94017cf2a51"
};
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const parse=(source,p)=>new JSDOM(source,{url:'https://mathexam.space/'+p});
const exportsByPage=new Map(JSON.parse(read('downloads/trainers-manifest.json')).trainers
 .filter(entry=>entry.public&&entry.adaptation).map(entry=>[entry.sourceHtml.slice(1),entry]));
// This shared engine's default course is EGE; retain full return coverage while
// validating its reviewed parent instead of adding an unrelated OGE bar.
const courseParents={'ege-baza/path/index.html':{href:'/ege-baza/index.html',label:'← Курс ЕГЭ база'}};
assert.deepEqual(routes.courseParents,courseParents,'only the reviewed EGE parent override is allowed');
for(const p of Object.keys(courseParents)){
 assert(routes.pages.includes(p),p+' remains in page coverage');
 assert(!routes.wayfinding.includes(p),p+' uses its existing course header');
}
let links=0,beforeDirect=0,beforeHome=0;
for(const p of routes.pages){
 const dom=parse(read(p),p),d=dom.window.document,old=parse(execFileSync('git',['show',base+':'+p],{cwd:root,encoding:'utf8',maxBuffer:8e6}),p),od=old.window.document;
 const destinations=[...d.querySelectorAll('a[href]')].map(a=>new URL(a.href));
 const parent=courseParents[p],isCourse=u=>parent?u.pathname===parent.href:/\/trainers\/oge-course\/(?:index\.html)?$/.test(u.pathname),isHome=u=>/^\/(?:index\.html)?$/.test(u.pathname);
 const redirect=d.querySelector('meta[http-equiv="refresh"]');
 if(!redirect){assert(destinations.some(isCourse),p+' course return');assert(destinations.some(isHome),p+' home return');}
 beforeDirect+=Number([...od.querySelectorAll('a[href]')].some(a=>isCourse(new URL(a.href))));
 beforeHome+=Number([...od.querySelectorAll('a[href]')].some(a=>isHome(new URL(a.href))));
 for(const u of destinations){if(u.origin!=='https://mathexam.space')continue;let local=decodeURIComponent(u.pathname).slice(1);if(!local||local.endsWith('/'))local+='index.html';assert(fs.existsSync(path.join(root,local)),p+' missing '+u.pathname);links++;}
 if(parent){
  const nav=d.querySelector('header nav[aria-label="Учебная навигация"]');assert(nav,p+' course navigation');
  const back=[...nav.querySelectorAll('a[href]')].filter(a=>isCourse(new URL(a.href)));
  assert.equal(back.length,1,p+' one exact course return');assert.equal(back[0].textContent,parent.label);
  assert.equal(d.querySelectorAll('nav.oge-wayfinding').length,0,p+' no unrelated OGE bar');
  assert(d.querySelector('header a.path-home[href="/"]'),p+' visible home link remains in header');
 }
 if(routes.wayfinding.includes(p)){
  assert.equal(d.querySelectorAll('nav.oge-wayfinding').length,1,p+' one return bar');
  const nav=d.querySelector('nav.oge-wayfinding');assert.equal(nav.querySelector('a').textContent,'← Все темы ОГЭ');assert.equal(nav.querySelectorAll('a').length,2);
  assert([...d.scripts].some(s=>new URL(s.src||'https://mathexam.space/').pathname==='/assets/oge-wayfinding.js'));
  assert(d.querySelector('link[href^="/assets/oge-wayfinding.css"]'));
 }
 if(p==='trainers/negative-numbers-line.html'){
  const nodes=['head > #walk-style','main.page > .walk-entry','main.page > #walk-lesson','body > script#walk-author-route'].map(selector=>{
   const matches=d.querySelectorAll(selector);
   assert.equal(matches.length,1,p+' one reviewed signed-walk element '+selector);
   return matches[0];
  });
  assert.equal(createHash('sha256').update(nodes.map(node=>node.outerHTML).join('\n')).digest('hex'),
   '633a3c38086a12a01b9047804b09fc7f9be0997ce0622bbdff4036d1d681986a',p+' exact optional signed-walk lesson');
  nodes.forEach(node=>node.remove());
 }
 if(routes.wayfinding.includes(p)||parent){
  // Adding navigation must not alter the actual exercise, saved-work keys or controls.
  const scripts=doc=>[...doc.scripts].filter(s=>!s.src).map(s=>s.textContent.replace(/\r\n/g,'\n'));
  const taskSource=taskSources[p]?parse(execFileSync('git',['show',taskSources[p]+':'+p],{cwd:root,encoding:'utf8',maxBuffer:8e6}),p):null;
  const baseline=taskSource?taskSource.window.document:od;
  // Keep route/link checks on the live document. The historical teaching
  // comparison runs on the exact pre-book bytes, including every other edit.
  const live=read(p), rawBook=restoreBookSchool(p,live);
  if(Object.hasOwn(schoolPages,p)){
    assert.notEqual(live,rawBook,p+' exact online lesson edits');
    assert.equal(restoreBookSchool(p,live+' '),live+' ',p+' preserve unknown bytes');
  }
  const restoredBook=restoreLitresEdits(p,rawBook);
  let reviewed;
  if(Object.hasOwn(bookEdits,p)){
    assert.equal(createHash('sha256').update(rawBook).digest('hex'),bookEdits[p].afterSha256,p+' exact live Litres page');
    assert.notEqual(restoredBook,rawBook,p+' book edits must be reversible');
    assert.equal(createHash('sha256').update(restoredBook).digest('hex'),bookEdits[p].beforeSha256,p+' exact prior Litres page');
    // This CI checkout is shallow. The source release fixture pins the full
    // hash on each side, followed by the original, separately pinned gate.
    reviewed=parse(restoredBook,p);
  }
  const teachingDoc=reviewed?reviewed.window.document:live===rawBook?d:parse(rawBook,p).window.document;
  const engines=scripts(teachingDoc);
  if(Object.hasOwn(independentLessons,p)){
    // Pin all three graph engines and the proof engine before inverting the
    // exact reviewed edits. Historical controls and engines are still checked.
    assert.deepEqual(engines.map(script=>createHash('sha256').update(script).digest('hex')),
      independentLessons[p].scripts.map(script=>script.afterSha256),p+' reviewed lesson engines in order');
  }
  const actualScripts=engines.map(script=>restoreReviewedDrawing(p,script));
  if(p==='trainers/arifmetika.html'){
    // Check the complete counting lesson before reversing its eight edits.
    // Every original engine byte and every original control are then compared
    // against the same immutable baseline as the other learner routes.
    const previous=scripts(baseline);
    assert.equal(previous.length,1,p+' one historical engine');
    assert.equal(actualScripts.length,1,p+' one current engine');
    const digest=source=>createHash('sha256').update(source).digest('hex');
    assert.equal(digest(previous[0]),'e7866a1e52d551cd84c2607f8b2acea48ca4f7054884d5ada4d7e47fad64bc0f',p+' exact historical arithmetic engine');
    assert.equal(digest(actualScripts[0]),'67686d3c3e5adccf1fe07f0a97283f0e85931086d73e384c38b25c8aea497101',p+' exact counting engine');
    const board=d.querySelectorAll('section#counters');
    assert.equal(board.length,1,p+' one transfer model');
    assert.equal(digest(board[0].outerHTML),'7525f1f062c7be9e7da8a4a0dcd0e395d79f9b0be3de2aeab82979ed5d56e7c9',p+' exact chip controls');
    board[0].remove();
    function slice(source,start,end){
      const first=source.indexOf('\n'+start), last=source.indexOf('\n'+end,first);
      assert(first>=0&&last>=first,p+' missing edit at '+start);
      return source.slice(first,last);
    }
    for(const [start,end,former=start] of [
      ["/* The two trays model","function setInstr()","function setInstr()"],
      [" el('ans').value='';","function foundationMathText("],
      [" if(counting.handles(task)){counting.showResponse();return}"," msg('Готово! '+resultText()"," msg('Готово! '+resultText()"],
      [" var raw=el('ans').value.trim();"," if(phase==='fshadeq'||phase==='fsame'){"],
      ["function hint(){"," if(phase==='vis'){var sq="],
      [" if(counting.handles(task)){phase='done';"," if(task.mode==='compose'){seqIdx=task.N-1;"," if(task.mode==='compose'){seqIdx=task.N-1;"],
      ["function next(){"," el('course-next').hidden=true;updateCourse();"],
      [" if(task.mode==='simple'){"," if(task.mode==='mulvis'){phase='vis';"]
    ]){
      const current=slice(actualScripts[0],start,end);
      assert(current && actualScripts[0].split(current).length===2,p+' single edit at '+start);
      actualScripts[0]=actualScripts[0].replace(current,()=>slice(previous[0],former,end));
    }
  }
  if(p==='trainers/oge-basics/multiplication-division/division-append-zeros.html'){
    // Main 3d9c4724 changed only the quotient display. Pin the same implementation
    // as decimal-division-natural in division-lab.test.cjs. Restore only that
    // function for the existing complete engine and controls comparisons below.
    const previous=scripts(baseline);
    assert.equal(previous.length,1,p+' one historical engine');
    assert.equal(actualScripts.length,1,p+' one live engine');
    const display=/\nfunction builtQuotient\(\)[\s\S]*?(?=\nfunction renderDigits\()/g;
    const old=previous[0].match(display),now=actualScripts[0].match(display);
    assert.equal(old?.length,1,p+' one historical quotient display');
    assert.equal(now?.length,1,p+' one live quotient display');
    assert.equal(createHash('sha256').update(now[0]).digest('hex'),
      'ddafc50194f1a58d24c46def4b9754cb6afd03e880ab4782f6530b31d12d78bc',
      p+' exact reviewed decimal placement');
    const render=new vm.Script(now[0]+'\nbuiltQuotient()');
    for(const [quotient,boundary,commaPlaced,expected] of [
      ['',1,false,'—'],['0',1,true,'0,'],['01',1,true,'0,1'],['0125',1,true,'0,125'],
      ['175',1,true,'1,75'],['1234',2,true,'12,34'],['3,2',1,true,'3,2'],['12',-1,false,'12']
    ]){
      const state={quotient,task:{commaBefore:boundary},commaPlaced};
      assert.equal(render.runInNewContext({state}),expected,p+' stable comma in '+expected);
    }
    // Verify the complete current source before reversing the exact reviewed
    // blocks. Still compare every other byte and every control to the old page.
    assert.equal(createHash('sha256').update(actualScripts[0]).digest('hex'),
      'c74956f92e6b58fc7bb693d80cd9cdd52e4045d2ecc60426eee37c59886f7381',p+' exact reviewed explicit-zero script');
    actualScripts[0]=actualScripts[0].replace(display,()=>old[0]);
    function section(source,first,last){
      const start=source.indexOf('\nfunction '+first+'('),end=source.indexOf('\nfunction '+last+'(',start+1);
      assert(start>=0&&end>start,p+' missing '+first+' or '+last);
      return source.slice(start,end);
    }
    for(const [start,previousStart,end] of [
      ['stepNumber','stepMatches','finalMatches'],
      ['chooseDigit','chooseDigit','checkPhase'],
      ['checkPhase','checkPhase','bringNext'],
      ['currentHint','showHint','startCheck']
    ]){
      const current=section(actualScripts[0],start,end);
      actualScripts[0]=actualScripts[0].replace(current,()=>section(previous[0],previousStart,end));
    }
  }
  if(p==='trainers/oge-basics/percentages/percent-of-number-and-whole.html'){
    assert.equal(actualScripts.length,1,p+' one reviewed inline engine');
    actualScripts[0]=restorePercentPartScript(actualScripts[0]);
  }
  if(p===tyrePage){
    assert.equal(actualScripts.length,1,p+' one reviewed inline engine');
    actualScripts[0]=restoreTyreHints(p,actualScripts[0]);
  }
  if(p==='trainers/oge-task6-fractions.html'||p==='trainers/drobi-oge-trainer.html'){
    assert.equal(actualScripts.length,1,p+' one reviewed inline engine');
    if(p==='trainers/oge-task6-fractions.html')actualScripts[0]=restoreTask6Scoring(actualScripts[0]);
    actualScripts[0]=restoreFractionMultiplicationStep(actualScripts[0]);
  }
  if(p==='trainers/oge-task7-number-line.html'){
    assert.equal(actualScripts.length,1,p+' one reviewed inline engine');
    actualScripts[0]=restoreOge7Input(actualScripts[0]);
  }
  if(p==='trainers/linear-inequalities-stepwise.html'){
    // Pin the responsive ray, then verify the complete pre-layout engine too.
    assert.equal(actualScripts.length,1,p+' one inequalities engine');
    assert.equal(createHash('sha256').update(actualScripts[0]).digest('hex'),
      '89f030113eaac75374b9c98df3c5d3efc92bdcd94b07055827b2e0d0508f8ed9',p+' reviewed responsive number line');
    const current="const root=el('line'),axis=document.createElement('div'),ray=document.createElement('div'),dot=document.createElement('div'),label=document.createElement('div');\naxis.className='axis';ray.className='ray';\nray.style.left=sign==='lt'||sign==='lte'?'20px':'50%';\nray.style.width='calc(50% - 20px)';\ndot.className='dot '+(sign==='lte'||sign==='gte'?'closed':'');dot.style.left='50%';\nlabel.className='label';label.style.left='50%';";
    const previous="var x=250,root=el('line'),axis=document.createElement('div'),ray=document.createElement('div'),dot=document.createElement('div'),label=document.createElement('div');axis.className='axis';ray.className='ray';ray.style.left=(sign==='lt'||sign==='lte'?20:x)+'px';ray.style.width=(sign==='lt'||sign==='lte'?x-20:480-x)+'px';dot.className='dot '+(sign==='lte'||sign==='gte'?'closed':'');dot.style.left=x+'px';label.className='label';label.style.left=x+'px';";
    assert.equal(actualScripts[0].split(current).length,2,p+' one number line layout');
    actualScripts[0]=actualScripts[0].replace(current,()=>previous);
  }
  if(p==='trainers/oge-task8-powers-roots.html'){
    assert.equal(actualScripts.length,6,p+' six inline scripts');
    actualScripts.forEach((script,i)=>{actualScripts[i]=restoreNumberInput(p,script,i)});
    const reference=actualScripts.filter(script=>script.includes('window.sqSearch=function'));
    assert.equal(reference.length,1,p+' reviewed reference script');
    actualScripts[actualScripts.indexOf(reference[0])]=restoreRootAcceptance(reference[0],'reference');
    const matches=actualScripts.filter(script=>script.includes('(при a ≥ 0 и натуральном n). Почему?'));
    assert.equal(matches.length,1,p+' reviewed teaching script');
    const index=actualScripts.indexOf(matches[0]);
    actualScripts[index]=restoreRootTeaching(restoreRootAcceptance(matches[0],'learning'));
  }
  if(Object.hasOwn(reviewedSingleScripts,p)){
    assert.equal(actualScripts.length,1,p+' one reviewed inline engine');
    assert.equal(createHash('sha256').update(actualScripts[0]).digest('hex'),reviewedSingleScripts[p],p+' exact reviewed inline engine');
  }else if(p===analogue){
    assert.equal(actualScripts.length,2,p+' one model and one app');
    assert.equal(actualScripts[0],scripts(baseline)[0],p+' task data and grading preserved');
    assert.equal(createHash('sha256').update(actualScripts[1]).digest('hex'),analogueReviewedApp,p+' exact reviewed practice route');
  }else if(p==='trainers/simple-equations-stepwise.html'){
    // Only the numeric-entry script changed. Free equation work still has its complete historic engine.
    const historicalScripts=scripts(baseline);
    const scriptHash=script=>createHash('sha256').update(script).digest('hex');
    assert.equal(scriptHash(historicalScripts[0]),'59de8a35c7af564ca783da2d5d325b9ef83294924c325e837cc4b6ddd3ed914a',p+' historic numeric-entry script');
    assert.equal(scriptHash(actualScripts[0]),'ea0ff835f55c1ed183e1c3806d2caf1e73ff833fadeeeb86f1dc2984b5207066',p+' exact reviewed numeric-entry script');
    assert.deepEqual(actualScripts.slice(1),historicalScripts.slice(1),p+' free equation engines preserved');
  }else if(Object.hasOwn(foundationAuditScripts,p)){
    const foundation=scripts(teachingDoc);
    if(p==='trainers/oge-basics/order-of-operations.html'){
      assert.equal(foundation.length,1,p+' one inline script');
      foundation[0]=restoreNumberInput(p,foundation[0],0);
    }
    assert.equal(createHash('sha256').update(JSON.stringify(foundation)).digest('hex'),foundationAuditScripts[p],p+' exact reviewed foundation scripts');
  }else{
    assert.deepEqual(actualScripts,scripts(baseline),p+' inline engines preserved');
  }
  const entry=exportsByPage.get(p);
  const panel=entry?d.querySelector('body > .download-panel[data-trainer-download="'+entry.slug+'"]'):null;
  if(entry){
    assert(panel,p+' one external download panel');
    assert.deepEqual([...panel.querySelectorAll('a[download]')].map(a=>a.getAttribute('href')),
      [entry.downloadHtml,entry.prompt,entry.package]);
    assert.deepEqual([...panel.querySelectorAll('input,select,textarea,button')].map(e=>[e.tagName,e.className]),
      [['TEXTAREA','download-wish'],['BUTTON','download-copy'],['TEXTAREA','download-prompt-text']]);
  }
  const controls=(doc,externalPanel)=>[...doc.querySelectorAll('input,select,textarea,button')]
    .filter(e=>!externalPanel?.contains(e)).map(e=>[e.tagName,e.id,e.getAttribute('name'),e.getAttribute('type')]);
  if(p==='soviet-math/index.html'){
    // J10 has its own eight controls. Validate the complete reviewed fragment
    // before comparing every other teaching control to the unchanged baseline.
    const exercises=d.querySelectorAll('#practice-area > #ten-exchange-host');
    assert.equal(exercises.length,1,p+' one integer regrouping exercise');
    assert.equal(createHash('sha256').update(exercises[0].outerHTML).digest('hex'),
      '86cbbb8d8fa46489a1d714311c51ff4df4f3d9caa90f8f781a6676e92a519ae5',p+' exact reviewed J10 exercise');
    exercises[0].remove();
  }
  if(p==='oge/geometry/task-15-external-angle.html'){
    // The accepted practice scene is the only addition to the historical
    // static example. Pin the whole fragment, then require every older control
    // outside it to remain byte-for-byte absent as before.
    const practices=d.querySelectorAll('main > #practiceSection');
    assert.equal(practices.length,1,p+' one reviewed external-angle practice');
    assert.equal(createHash('sha256').update(practices[0].outerHTML).digest('hex'),
      'fbcc20b0f1ca58d0de42a360a4a6f3fce52c5e1faddc6e1a809a7af9d10c58fb',p+' exact reviewed external-angle practice');
    practices[0].remove();
  }
  const oldControls=controls(baseline);
  if(p==='trainers/bisector-trainer-v2.html'){
    const undoIndex=oldControls.findIndex(([,id])=>id==='undoBtn');
    assert(undoIndex>=0,p+' original undo control');
    assert.equal(d.querySelector('#halfAB')?.outerHTML,'<button id="halfAB" hidden="">Взять раствор ½ AB</button>',p+' exact compass opening control');
    oldControls.splice(undoIndex,0,['BUTTON','halfAB',null,null]);
  }
  if(p===analogue){
    const oldCheck=oldControls.findIndex(([,id])=>id==='check-all');
    assert(oldCheck>=0,p+' original check button');
    const [button]=oldControls.splice(oldCheck,1);
    const pagerEnd=oldControls.findIndex(([,id])=>id==='next-task');
    assert(pagerEnd>=0,p+' original task pager');
    oldControls.splice(pagerEnd+1,0,button);
    assert(d.querySelector('#variant-results #check-all'),p+' check button in results');
  }
  if(reviewed){
    const historicPanel=teachingDoc.querySelector('body > .download-panel[data-trainer-download]');
    assert.deepEqual(controls(teachingDoc,historicPanel),oldControls,p+' prior teaching controls preserved');
    reviewed.window.close();
  } else assert.deepEqual(controls(d,panel),oldControls,p+' teaching controls preserved');
  if(taskSource)taskSource.window.close();
 }
 dom.window.close();old.window.close();
}
const course=parse(read('trainers/oge-course/index.html'),'trainers/oge-course/index.html');
assert.equal(course.window.document.querySelectorAll('.learner-start .entry').length,3);
assert.equal(course.window.document.querySelector('#how-to-learn').open,false);
assert.equal(course.window.document.querySelectorAll('#how-to-learn li').length,4);
assert.match(course.window.document.querySelector('.learner-start').textContent,/Диагностика только по №1–5/);
const source=read('assets/oge-wayfinding.js');
for(const [embedded,search,hidden] of [[false,'',false],[false,'?board=1',true],[true,'',true],[false,'?board=0',false]]){
 const nav={hidden:false},self={},window={self,top:embedded?{}:self};
 vm.runInNewContext(source,{document:{querySelector:()=>nav},window,location:{search},URLSearchParams});assert.equal(nav.hidden,hidden);
}
console.log('OGE_LEARNER_ENTRY_STATIC_OK',JSON.stringify({documents:routes.pages.length,bars:routes.wayfinding.length,courseParents:Object.keys(courseParents).length,links,beforeDirectCourse:beforeDirect,beforeHome}));

// Progressive-enhancement acceptance; original navigation and preservation gates above stay intact.
execFileSync(process.execPath,[path.join(__dirname,'oge-learner-live-search.browser.cjs')],{stdio:'inherit'});
