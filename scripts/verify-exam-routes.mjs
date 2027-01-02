// Read-only audit. The generator is the sole writer of the reviewed exam entries.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
const root = fileURLToPath(new URL('../',import.meta.url));
const read = file=>readFileSync(root+file,'utf8');
const map = createRequire(import.meta.url)('../ege-profil/exam-map.js');
const hub = read('zadaniya/index.html');
const starts = [...hub.matchAll(/href="(\/(?:oge|ege-baza|ege-profil)\/(\d+)-[a-z0-9-]+\/)"/g)].map(m=>m[1]);
assert.equal(starts.length,65);
assert.equal(new Set(starts).size,65);
const checks = [];
for (const path of ['/zadaniya/', ...starts, '/ege-profil/angle-to-proof.html']) {
  const file = path.slice(1)+(path.endsWith('/')?'index.html':'');
  const html = read(file);
  assert.equal(html.split('data-mathexam-bridge="v1"').length,2,file);
  assert.equal(html.split('/assets/mathexam-bridge.js').length,2,file);
  if (starts.includes(path)) {
    assert.ok(html.includes('data-exam-start="'+path+'"'));
    assert.equal(html.split('class="mx-pair"').length,3);
    assert.equal(html.includes('data-profile-question='),path.startsWith('/ege-profil/'));
    assert.ok(html.includes('class="mx-primary" href="/'));
  }
  checks.push({path,sha256:createHash('sha256').update(html).digest('hex')});
}
const landing = read('ege-profil/index.html');
assert.equal(map.entries.length,19);
for (let n=1; n<=19; n++) {
  const link = map.href(n).replace('/#','/index.html#');
  assert(landing.includes(link.replace('/ege-profil/','')),link);
  if(n===16)assert(landing.includes('part-two/index.html#fipi/2027/16'));
}
const schools = read('ege-profil/19-svojstva-chisel/index.html');
for (const route of ['first','H1/learn/0','explore/H1','more/H12','proof/51']) {
  assert(schools.includes('?route=schools#work19/'+route+'"'));
}
assert(schools.includes('index.html?practice=N26"'));
execFileSync(process.env.PYTHON||'python3',['tools/build_exam_starts.py','--check'],{cwd:root});
console.log(JSON.stringify({mode:'read-only',pairs:starts.length,profile:19,financialEntrances:2,
  manualReview:['trainers/trainer-board.html','trainers/oge-task6-fractions.html','books/ege/profile-extra.html'],
  pages:checks},null,2));
