const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {JSDOM} = require('jsdom');
const html=fs.readFileSync(path.join(__dirname,'../part-two/planimetry-school.html'),'utf8');
const url='https://mathexam.space/ege-profil/part-two/planimetry-school.html?route=power';
const dom=new JSDOM(html,{url,runScripts:'dangerously'});
const w=dom.window,d=w.document;
assert.equal(d.querySelectorAll('[data-node]').length,10);
const home=d.querySelector('[data-mathexam-home-link]');
assert.equal(home.getAttribute('href'),'/');
assert.equal(home.getAttribute('target'),'_self');
assert.equal(d.querySelectorAll('script[src*="navigator-data.js"]').length,1);
assert.equal(d.querySelectorAll('script[src*="navigator-widget.js"]').length,1);
assert.equal(d.querySelectorAll('.question').length,20);
assert.equal(d.querySelectorAll('.route').length,7);
assert.equal(d.querySelectorAll('.route a[href*="#lesson/"]').length,6);
assert.equal(d.querySelectorAll('.route a[href*="/independent"]').length,6);
assert.equal(d.querySelector('[data-route="power"]').getAttribute('aria-pressed'),'true');
assert.equal(d.querySelector('#next-link').getAttribute('href'),'#skill-angles');
const q=d.querySelector('#q-angles-0'), buttons=q.querySelectorAll('button');
buttons[0].click();
assert.equal(d.querySelector('#next-link').getAttribute('href'),'#q-angles-0');
buttons[1].click();
const storageKey='mathexam.profile.planimetry-school.v1';
assert.equal(JSON.parse(w.localStorage.getItem(storageKey))['angles:0'].first,false);
assert.equal(q.querySelector('.feedback').hidden,false);
d.querySelector('#q-angles-1 button').click();
assert.match(d.querySelector('[data-node="angles"] .status').textContent,/Исправлено после разбора/);
assert.equal(d.querySelector('#next-link').getAttribute('href'),'#skill-similarity');
d.querySelector('[data-route="all"]').click();
assert.match(d.querySelector('#progress').textContent,/2 \/ 20/);
const copy=new JSDOM(html,{url,runScripts:'dangerously',beforeParse(win){win.localStorage.setItem(storageKey,w.localStorage.getItem(storageKey));}});
assert.match(copy.window.document.querySelector('[data-node="angles"] .status').textContent,/Исправлено после разбора/);
const answers={angles:[1,0],similarity:[2,0],area:[0,1],cyclic:[2,0],tangent:[1,2],
  power:[1,0],bisector:[2,0],cevians:[1,2],altitude:[0,1],proof:[1,2]};
for(const [id,pair] of Object.entries(answers)){
  pair.forEach((answer,i)=>d.querySelectorAll('#q-'+id+'-'+i+' button')[answer].click());
}
assert.match(d.querySelector('#progress').textContent,/20 \/ 20.*19 верных с первой попытки/);
assert.equal(d.querySelector('#next-link').getAttribute('href'),'#routes');
d.querySelector('[data-route="power"]').click();
assert.equal(d.querySelector('#next-link').getAttribute('href'),'#route-power');
d.querySelector('#q-power-1 button:nth-child(2)').click();
assert.equal(d.querySelector('#next-link').getAttribute('href'),'#q-power-1');
assert.equal(d.querySelector('[data-node="power"]').classList.contains('passed'),false);
d.querySelector('#q-power-1 button').click();
assert.equal(d.querySelector('#next-link').getAttribute('href'),'#route-power');
const geo=require('../part-two/content-geometry.js');
const ids=new Set(geo.flatMap(l=>l.tasks.map(t=>t.id)));
for(const a of d.querySelectorAll('.route a[href*="#task/"]')){
 const id=new URL(a.href).hash.split('/')[1];assert(ids.has(id),id);
}
copy.window.close();w.close();console.log('planimetry school: routes, links, first attempts, recovery and reload OK');
