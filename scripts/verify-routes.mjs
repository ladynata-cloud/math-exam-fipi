import {beforeMetadata} from '../tools/seo-preservation.cjs';
// Retain all public files, the protected checker, teacher canvas and QR targets.
// Actual query/hash navigation and storage are exercised by exam-return.browser.py.
import {restoreTask6Neutral,restoreTask6V2Shell} from '../tools/task6-assessment-preservation.cjs';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const cwd=fileURLToPath(new URL('../',import.meta.url));
const run=(cmd,...args)=>execFileSync(cmd,args,{cwd,encoding:'utf8',maxBuffer:64*1024*1024});
const read=file=>readFileSync(cwd+file,'utf8');
const legacy='807a0b3d8596bc7ad974fcc00e825b61516848ef';
const registry=JSON.parse(run(process.execPath,'scripts/apply-bridge-registry.mjs','--check'));
assert.equal(registry.entries.length,8);
assert.equal(createHash('sha256').update(read('assets/oge-wayfinding.js')).digest('hex'),'e82bf75f1d9337be38d87e7bb60e48b2457c957cc1da6d8d8af5c69c8b6ffbac');
const links=registry.entries.find(e=>e.file==='assets/shell.js');
assert.equal(new Set(links.routes).size,21);
for(const url of links.routes)assert.ok(read(url.slice(1)).includes('/assets/assistant/navigator-widget.js'),url);
const practical=registry.entries.find(entry=>entry.file==='assets/oge-practical-week.js');
assert.equal(new Set(practical.routes).size,10);
for (const route of practical.routes) {
  assert.ok(route.startsWith('/trainers/oge-1-5-trainers/practice-1-5-'));
  assert.ok(read(route.slice(1)).includes('/assets/oge-practical-week.js'));
}
assert.equal(practical.routes.filter(r=>read(r.slice(1)).includes('practical-variant.js')).length,7);
const compact=JSON.parse(read('scripts/bridge-registry.json')).firstDraw[0].deferred;
assert.equal(new Set(compact).size,2);
for(const url of compact)assert.ok(read(url.slice(1)).includes('oge-course-shared-mode.js'));
assert.ok(registry.entries.every(e=>e.status==='CURRENT'));
assert.ok(registry.manual.some(m=>m.file==='trainers/trainer-board.html'));
const first=run(process.execPath,'scripts/apply-bridge-registry.mjs');
assert.deepEqual(JSON.parse(first).entries,registry.entries);
const routes=JSON.parse(run(process.execPath,'scripts/verify-exam-routes.mjs'));
assert.equal(routes.pairs,65);
assert.equal(routes.profile,19);
for (const {file,sha256} of registry.entries)
  assert.equal(createHash('sha256').update(read(file)).digest('hex'),sha256,file);
for(const group of JSON.parse(read('scripts/bridge-registry.json')).offline){
  const html=read('downloads/trainers/'+group+'/'+group+'.html');
  assert.equal(html.split('<script data-mathexam-bridge="v1"').length,2,group);
  assert.ok(html.includes(read('assets/mathexam-bridge.js')),group);
}
if(process.argv.includes('--compare-base')){
 const historical=run('git','ls-tree','-r','-z','--name-only',legacy).split('\0').filter(f=>f.endsWith('.html'));
 const tracked=new Set(run('git','ls-files','-z').split('\0'));
 assert.deepEqual(historical.filter(f=>!tracked.has(f)),[]);
 const core=['trainers/trainer-board.html','ege-profil/part-two/equation-answers.js',
   'trainers/oge-task6-fractions.html','trainers/oge-task15-triangles.html','trainers/oge-task24-proofs.html'];
 for(const f of core){
  if(f==='trainers/oge-task6-fractions.html'){
   const page=restoreTask6V2Shell(beforeMetadata(f,read(f)).toString()), engine=page.split('<script>')[1].split('</script>')[0];
   assert.equal(page.replace(engine,()=>restoreTask6Neutral(engine)),run('git','show',legacy+':'+f),f);
  }else assert.equal(execFileSync('git',['hash-object','--stdin'],{input:beforeMetadata(f,read(f))}).toString().trim(),run('git','rev-parse',legacy+':'+f).trim(),f);
 }
 const refs=s=>[...s.matchAll(/\bhref=["']([^"'\s]*[?#][^"']+)["']/gi)].map(m=>m[1]);
 for(const p of routes.pages){
  const f=p.path.slice(1)+(p.path.endsWith('/')?'index.html':'');
  if(!historical.includes(f))continue;
  const current=new Set(refs(read(f)));
  const links=refs(run('git','show',legacy+':'+f));
  assert.deepEqual(links.filter(u=>!current.has(u)),[],f);
 }
 console.log('Retained HTML paths:',historical.length,'and preserved hosts:',core.length);
}
console.log('Profile 1–19, both finance routes, 65 pairs, registry and offline bridge OK');
