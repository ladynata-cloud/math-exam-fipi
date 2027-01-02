'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {canonicalProfileLearningScripts}=require('./public-page-script.cjs');
const shared=['../exam-map.js?v=20261115-fipi-map'];
const map=['../skill-map-data.js?v=20261115-fipi-map','../azbuka-metodov/catalog.js?v=20261115-fipi-map','../skill-map.js?v=20261115-fipi-map','journey.js?v=20261115-fipi-map',
 'second-part.js?v=20261117-equation-sets','practice-feedback.js?v=20261215-space','practice-coach.js?v=20261109-integrity',
 'vector-basics-data.js?v=20261215-vectors','vector-basics-models.js?v=20261215-vectors','/assets/trainer-skill-gif.js?v=20261117-research'];
const publicCourseLinks='course-links.js?v=20261117-h12';
const boardCourseLinks='course-links.js?v=20261115-fipi-map';
const extreme='extreme-practice.js?v=20261213',app='app.js?v=20261215-vectors',functions='functions-data.js?v=20261213-extreme';
const runtime=['geometry-data.js?v=20261112-vectors','state.js?v=20261215-vectors',functions,publicCourseLinks,'calm-data.js?v=20261115-fipi-map','calm-ui.js?v=20261215-space',extreme,app,'checks.js?v=20261114-numeric-domain'];
const boardRuntime=[...shared,'geometry-data.js','state.js?v=20261101-trainer-repair','functions-data.js?v=20261007',boardCourseLinks,'calm-data.js?v=20261115-fipi-map','calm-ui.js?v=20261115-fipi-map','app.js?v=20261115-fipi-map','checks.js?v=20261101-trainer-repair'].map(src=>'/ege-profil/start/'+src);
const html=sources=>sources.map(src=>'<script defer src="'+src+'"></script>').join('\n');
const canonical=html([...shared,...map,...runtime]),wrapper=html(boardRuntime);
function parity(page=canonical,board=wrapper){
 const actual=[...board.matchAll(/<script\b[^>]*\bsrc="([^"]+)"[^>]*><\/script>/g)].map(match=>match[1]);
 assert.deepEqual(actual,canonicalProfileLearningScripts(page,board).map(src=>'/ege-profil/start/'+src));
}

test('board contract excludes public-only modules and permits only the reviewed runtime stamps',()=>{
 parity();
 assert.deepEqual(canonicalProfileLearningScripts(canonical,wrapper),boardRuntime.map(src=>src.slice('/ege-profil/start/'.length)));
});
test('adding, removing or reordering any learning script breaks parity in either page',()=>{
 for(const changed of [
  [...runtime,'unreviewed.js'], runtime.filter(src=>!src.startsWith('state.js')),
  runtime.filter(src=>src!==publicCourseLinks), [...runtime,publicCourseLinks],
  [runtime[1],runtime[0],...runtime.slice(2)]
 ])assert.throws(()=>parity(html([...shared,...map,...changed]),wrapper));
 for(const changed of [
  [...boardRuntime,'/ege-profil/start/unreviewed.js'],boardRuntime.slice(1),
  [boardRuntime[1],boardRuntime[0],...boardRuntime.slice(2)]
 ])assert.throws(()=>parity(canonical,html(changed)));
});
test('unknown cache queries are rejected for reviewed and ordinary learning scripts',()=>{
 for(const src of runtime)assert.throws(()=>parity(canonical.replace(src,src.split('?')[0]+'?v=unreviewed'),wrapper));
 for(const src of boardRuntime)assert.throws(()=>parity(canonical,wrapper.replace(src,src.split('?')[0]+'?v=unreviewed')));
});
test('public-only modules must appear once, first, in order and as exact deferred includes',()=>{
 for(const changed of [
  html([...shared,...map.slice(1),...runtime]),html([...shared,...map,...map,...runtime]),html([...shared,...map.slice().reverse(),...runtime]),
  html([...shared,runtime[0],...map,...runtime.slice(1)])
 ])assert.throws(()=>canonicalProfileLearningScripts(changed,wrapper));
 for(const src of map){
  assert.throws(()=>canonicalProfileLearningScripts(canonical.replace(src,src.split('?')[0]+'?v=unreviewed'),wrapper));
  assert.throws(()=>canonicalProfileLearningScripts(canonical.replace('<script defer src="'+src,'<script async src="'+src),wrapper));
 }
});
test('personal extremum practice is required exactly once, deferred and immediately before the reviewed app',()=>{
 const tag=html([extreme]);
 for(const changed of [
  canonical.replace(tag,''),canonical+tag,canonical+html(['./'+extreme]),
  canonical+tag.replaceAll('"',"'"),canonical.replace('defer src="'+extreme,'async src="'+extreme),
  canonical.replace(tag,tag.replace(' defer','')),canonical.replace(tag,tag.replace(' defer',' defer defer')),
  canonical.replace(html([extreme,app]),html([app,extreme])),
  canonical.replace(tag,tag+'<script></script>'),
  canonical.replace(extreme,extreme+'-other'),canonical.replace(extreme,'./'+extreme),
  canonical.replace(app,'app.js?v=20261213-extreme'),canonical.replace(app,'app.js?v=20261118-opposites'),canonical.replace(functions,'functions-data.js?v=20261007'),
  canonical+html([app]),canonical+html([functions]),canonical.replace(html([functions]),'')
 ])assert.throws(()=>canonicalProfileLearningScripts(changed,wrapper));
 for(const injected of [tag.replaceAll('"',"'"),'<script src='+extreme+'></script>'])
  assert.throws(()=>canonicalProfileLearningScripts(canonical,wrapper+injected),/reviewed include syntax/);
});
test('board wrappers explicitly reject any public-only module, including equivalent local paths',()=>{
 for(const src of [...map,extreme]){
  const filename=src.split('?')[0];
  const aliases=filename.startsWith('/')?[filename,'../../'+filename.slice(1)]:[new URL(src,'https://mathexam.space/ege-profil/start/index.html').pathname,'./'+filename,'../start/'+filename];
  for(const alias of aliases)
   assert.throws(()=>canonicalProfileLearningScripts(canonical,wrapper+html([alias])),/Board wrappers must not load public-only modules/);
 }
});

test('the shared official registry is required once, first and deferred on both surfaces',()=>{
 for(const [page,board] of [
  [canonical.replace(html(shared),'') ,wrapper],
  [canonical,html(boardRuntime.slice(1))],
  [canonical+html(shared),wrapper],
  [canonical,wrapper+html([boardRuntime[0]])],
  [canonical.replace(shared[0],shared[0].replace('20261115-fipi-map','unknown')),wrapper],
  [canonical,wrapper.replace(boardRuntime[0],boardRuntime[0].replace('20261115-fipi-map','unknown'))],
  [canonical.replace('defer','async'),wrapper],
  [canonical,wrapper.replace('defer','async')],
  [html([...map,...shared,...runtime]),wrapper],
  [canonical,html([...boardRuntime.slice(1),boardRuntime[0]])]
 ])assert.throws(()=>parity(page,board));
});

// The live START entry adds a public download panel. Its full-page navigator
// receipt is checked first; only the exact committed panel can then be inverted.
function downloadFixture(t){
 const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
 const root=path.resolve(__dirname,'..'),name='ege-profil/start/index.html';
 const source=fs.readFileSync(path.join(root,name),'utf8');
 const entry=require('../downloads/trainers-manifest.json').trainers.find(item=>item.sourceHtml==='/'+name);
 assert.ok(entry?.adaptation,'START has its reviewed standalone download');
 const begin='<!-- download-panel:start:'+entry.slug+' -->';
 const end='<!-- download-panel:end:'+entry.slug+' -->\n';
 const from=source.indexOf(begin),to=source.indexOf(end,from);
 assert.ok(from>=0&&to>from,'one complete generated START download panel');
 const panel=source.slice(from,to+end.length);
 const includes='<link rel="stylesheet" href="/assets/download-panel.css">\n'
  +'<link rel="stylesheet" href="/assets/download-adaptation.css">\n'
  +'<script defer src="/assets/download-adaptation.js"></script>\n';
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'profile-download-source-'));
 fs.mkdirSync(path.join(temp,path.dirname(name)),{recursive:true});
 t.after(()=>fs.rmSync(temp,{recursive:true,force:true}));
 const restore=require('./trainer-download-preservation.cjs').restoreTrainerDownload;
 const forBoard=require('./public-page-script.cjs').sourceForProfileBoard;
 return {root,name,source,panel,includes,restore,forBoard,
  checkChanged(changed){
   assert.notEqual(changed,source,'effective source mutation');
   fs.writeFileSync(path.join(temp,name),changed);
   assert.throws(()=>forBoard(temp,''),'an unreviewed complete page cannot become a board source');
  }};
}

test('START board source accepts only its exact reviewed public download controls',t=>{
 const f=downloadFixture(t),{snippet}=require('./public-navigator-preservation.cjs');
 const restored=f.forBoard(f.root,'');
 const bound=require('./seo-preservation.cjs').beforeMetadata(f.name,f.source).toString('utf8');
 assert.equal(require('node:crypto').createHash('sha256').update(bound).digest('hex'),
  require('./public-navigator-preservation.cjs').rollout.addedPages[f.name].afterSha256,
  'exact complete pre-SEO page, including public controls');
 assert.equal(restored,bound.replace(snippet,'').replace(f.includes,'').replace(f.panel,''),
  'all teaching markup, inline scripts, styles and learning includes are retained byte for byte');
 assert.doesNotMatch(restored,/data-trainer-download|\/assets\/download-adaptation\.|\/assets\/assistant\/navigator-/);
 assert.ok(restored.includes('id="main"'),'the learner surface remains present');
});

test('altered, duplicate or relocated download panels and assets are rejected',t=>{
 const f=downloadFixture(t);
 for(const changed of [
  f.source.replace(f.panel,f.panel.replace('\n','\n<!-- altered panel -->\n')),
  f.source.replace(f.panel,f.panel+f.panel),
  f.source.replace(f.includes,f.includes+f.includes),
  f.source.replace('/assets/download-adaptation.js','/assets/download-adaptation.js?v=unreviewed'),
  f.source.replace(f.includes,f.includes+'<!-- moved head boundary -->\n'),
  f.source.replace(f.panel,f.panel+'<!-- moved body boundary -->\n')
 ]){
  assert.throws(()=>f.restore(f.name,changed),'exact generated-panel validation rejects mutation');
  f.checkChanged(changed);
 }
 // Missing controls must still fail the full current-page receipt, even when
 // the inverse operation has no panel left to recognize.
 f.checkChanged(f.source.replace(f.panel,''));
 f.checkChanged(f.source.replace(f.includes,'').replace(f.panel,''));
});

test('download inversion cannot conceal unrelated learner or script changes',t=>{
 const f=downloadFixture(t);
 for(const [before,after] of [
  ['id="main"','id="unreviewed-main"'],
  ['geometry-data.js?v=20261112-vectors','geometry-data.js?v=unreviewed']
 ]){
  const changed=f.source.replace(before,after),restored=f.restore(f.name,changed);
  assert.ok(restored.includes(after),'unrelated mutation survives the download inverse');
  assert.doesNotMatch(restored,/data-trainer-download/);
  f.checkChanged(changed);
 }
});
