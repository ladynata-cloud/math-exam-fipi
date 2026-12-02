'use strict';
// In-memory DOM contracts; visual browser review is recorded separately.
const {JSDOM}=require('jsdom'),fs=require('node:fs'),assert=require('node:assert/strict');
function boot(saved){const dom=new JSDOM(fs.readFileSync(__dirname+'/index.html','utf8'),{url:'https://makarychev.test/',runScripts:'outside-only',pretendToBeVisual:true});const w=dom.window;w.scrollTo=()=>{};const errors=[];w.console.error=(...args)=>errors.push(args.join(' '));if(saved)w.localStorage.setItem('mathexam.makarychev7.2024.v1',saved);for(const file of ['../peterson6/math.js','check.js','models.js','data.js','app.js'])w.eval(fs.readFileSync(__dirname+'/'+file,'utf8'));return {w,d:w.document,errors};}
function harness(){
const {w,d,errors}=boot(),api=w.MakarychevApp;
const nav=hash=>{w.history.replaceState(null,'',hash);api.route();};
const click=s=>{const el=d.querySelector(s);assert(el,'Missing '+s);el.click();};
const input=(s,v)=>{const el=d.querySelector(s);assert(el,'Missing '+s);el.value=v;el.dispatchEvent(new w.Event('input',{bubbles:true}));};
const submit=s=>{const el=d.querySelector(s);assert(el,'Missing '+s);el.dispatchEvent(new w.Event('submit',{cancelable:true,bubbles:true}));};
const state=()=>api.getState();
return {w,d,errors,nav,click,input,submit,state};
}
async function main(){
const {w,d,nav,input,submit,state}=harness();
assert(d.querySelector('h1').textContent.includes('Разобраться'));
const semester = d.querySelector('a[href="#semester"]');
assert(semester, 'The home page opens the semester practice');
nav(semester.hash);
const expected = [70+18*4-25, (36-12)/3, (54/2-5)/2, 3-2*3.5, 19-2*((19-13)/(2-1)), 3*20+2*6, 2**12/2**5, (3*2)**3, (3*2**2)*(2*2)];
const routes = [...d.querySelectorAll('.lesson-card')].map(a=>a.hash);
assert.equal(routes.length, expected.length);
assert.equal(new Set(routes).size, expected.length);
for(const [index, route] of routes.entries()){
 nav(route);
 const id = route.split('/')[1] + '-t07';
 assert(d.querySelector('.breadcrumb a[href="#semester"]'));
 input('#final-answer', String(expected[index]));
 submit('#answer-form');
 assert.equal(state().tasks[id].independent, true, id);
}
nav('#semester');
assert.equal([...d.querySelectorAll('.lesson-card .tag')].filter(el=>el.textContent==='Самостоятельно').length, 9);
// Use a fresh learner for the exhaustive guided traversal.
w.close();
return allGuided();
}
async function allGuided(){
const {w,d,errors,nav,click,input,submit,state}=harness();
let renders=0,walkedSteps=0;
for(const l of w.MakarychevCourse.lessons){for(let i=0;i<l.tasks.length;i++){
 const t=l.tasks[i];nav('#lesson/'+l.id+'/'+i);assert(d.querySelector('.prompt'),t.id);assert(!d.querySelector('.error-page'));assert(d.querySelector('#model').textContent.trim(),l.id+' model');assert(d.querySelector('.answer-form label').textContent.trim());
 click('[data-action="guided"]');
 for(let k=0;k<t.steps.length;k++){input('[data-step-input="'+k+'"]',t.steps[k].answer);submit('[data-step-form="'+k+'"]');assert.equal(state().tasks[t.id].step,k+1,t.id+' step '+k);assert.equal(d.querySelectorAll('.step.completed').length,k+1);walkedSteps++;}
 if(t.kind==='choice')click('[data-choice="'+t.choices.indexOf(t.answer)+'"]');else input('#final-answer',t.answer);submit('#answer-form');assert(state().tasks[t.id].correct,t.id);assert(!state().tasks[t.id].independent,t.id+' helped');renders++;
 // Let jsdom release detached render trees; retain every task and the same saved state.
 if(renders%20===0)await new Promise(resolve=>setImmediate(resolve));
 }}
// Draft, completed step and notebook survive detour and reload.
const lesson=w.MakarychevCourse.lessons.find(l=>l.tasks.some(t=>t.kind!=='choice'&&t.skills.length));const index=lesson.tasks.findIndex(t=>t.kind!=='choice'&&t.skills.length),task=lesson.tasks[index],route='#lesson/'+lesson.id+'/'+index;
nav(route);input('#notebook','Проверка сохранения записей');const old=state().tasks[task.id];click('[data-action="detour"]');assert(state().origin);nav(w.location.hash);assert(d.querySelector('.return-banner'));click('[data-action="new"]');click('[data-action="return"]');nav(w.location.hash);assert.equal(d.querySelector('#notebook').value,'Проверка сохранения записей');assert.equal(state().tasks[task.id].step,old.step);
const saved=w.localStorage.getItem('mathexam.makarychev7.2024.v1'),reloaded=boot(saved);assert.equal(reloaded.w.MakarychevApp.getState().tasks[task.id].note,'Проверка сохранения записей');assert.equal(reloaded.errors.length,0);reloaded.w.close();
// Index search endpoints and actual solution links.
for(const n of new Set(w.MakarychevCourse.sourceMap.sections.flatMap(s=>s.exerciseRange))){nav('#home');input('#exercise-number',String(n));submit('#number-form');assert(d.querySelector('#number-result').textContent.includes('№ '+n));}
for(const n of [0,1248,1.5]){nav('#home');input('#exercise-number',String(n));submit('#number-form');assert(d.querySelector('#number-result').textContent.includes('Введи целый номер'));}
const source=w.MakarychevCourse.lessons.flatMap(l=>l.tasks).find(t=>t.source.type==='textbook'),n=/№\s*(\d+)/.exec(source.source.reference)[1];nav('#home');input('#exercise-number',n);submit('#number-form');assert(d.querySelector('#number-result a.button:not(.quiet)'),'source solution link');
for(const hash of ['#lesson/unknown','#lesson/p01/9999','#practice/unknown/1','#skills','#progress','#home']){nav(hash);assert(!d.querySelector('.error-page'),hash);}
assert.deepEqual(errors,[]);
const malformed=boot('{bad');assert(!malformed.d.querySelector('#storage-warning').hidden);assert.equal(malformed.w.localStorage.getItem('mathexam.makarychev7.2024.v1'),'{bad');malformed.w.close();
console.log(JSON.stringify({status:'PASS',renders,walkedSteps,flows:['all task/step answers','sticky assistance','detour return','notebook reload','all source-map boundaries','invalid routes','corrupt storage preserved']}));w.close();
}
main().catch(error=>{console.error(error);process.exitCode=1;});
