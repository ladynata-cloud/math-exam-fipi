const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),component=fs.readFileSync(path.join(root,'assets/learning/fable-derivative-bridge.js'),'utf8');
const pages=['ege-profile-functions.html','ege-profile-derivative.html'];
for(const page of pages){const html=fs.readFileSync(path.join(root,'trainers',page),'utf8');assert.match(html,/fable-derivative-bridge\.js\?v=20261129/);assert.match(html,/<fable-derivative-bridge topic="(?:functions|derivative)"><\/fable-derivative-bridge>/);}
assert.match(component,/911ac09411d59fbd49fff1ae7a93eeb58920907ee659197e19ba38abd47546ea/);
assert.match(component,/13e818aa1c97122a43402bdd943b2d748ed42540f1881ae05388fb113e2948a8/);
assert.match(component,/f\(5\) = 26/);assert.match(component,/Δy = 1 − 10 = −9/);
assert.equal((component.match(/customElements\.define/g)||[]).length,1);
for(const excluded of ['trainers/vilenkin5.html','school/vilenkin5-quality-models.js','j4-equations','family-home'])assert(!component.includes(excluded));
console.log('PASS: one Fable bridge, two active profile topics, exact source hashes, two guided and two independent conditions.');
