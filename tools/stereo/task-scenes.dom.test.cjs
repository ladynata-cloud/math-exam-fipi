'use strict';
require('../geometry/right-angles.test.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {JSDOM}=require('jsdom');
const dir=path.resolve(__dirname,'../..'),dom=new JSDOM('<div id="mount"></div>',{runScripts:'dangerously'}),w=dom.window;
for(const f of ['stereo-course/assets/space.js','stereo-course/assets/tasks.js','stereo-course/assets/task-scene-viewer.js','stereo-course/assets/task-scenes.js'])w.eval(fs.readFileSync(path.join(dir,f),'utf8'));
const errors=[];w.addEventListener('error',e=>errors.push(e.message));let count=0;
// Textbooks declare neutral labels and optional aliases. A task mesh has
// a complete label map and may highlight an intentionally unnamed vertex.
{
 const target=w.document.getElementById('mount');
 const labels=()=>[...target.querySelectorAll('[data-label]')].map(node=>node.textContent).sort();
 const shape={points:{A:[0,2,0],H:[0,0,0],C:[3,0,0]},edges:[['A','C']],
  labelNames:['A','C'],views:{neutral:{},height:{segments:[['A','H']]}}};
 const original=w.TaskSceneViewer.mount(target,shape);
 assert.deepEqual(labels(),['A','C']);
 original.destroy();
 const book=w.TaskSceneViewer.mount(target,{...shape,labels:{C:'c'}});
 assert.deepEqual(labels(),['A','c']);
 book.setView('height');
 assert.deepEqual(labels(),['A','H','c']);
 book.setView('neutral');
 assert.deepEqual(labels(),['A','c']);
 book.destroy();
 const generated=Object.assign(w.StereoTaskScenes.helpers.model(),shape,{labels:{A:'A',C:'c'}});
 const mesh=w.TaskSceneViewer.mount(target,generated);
 mesh.setView('height');
 assert(target.querySelector('[data-segment="A-H"]'));
 assert.deepEqual(labels(),['A','c']);
 mesh.destroy();
}
for(const kind of w.StereoTaskScenes.families){const seeds=kind==='conic'?[0,1,2,3,4,5]:kind==='solid-angle'||kind==='ceva'?[0,1,2,3,5]:[0,5];for(const seed of seeds){const original=w.StereoTasks.make(kind,seed),copy=JSON.stringify(original),host=w.document.getElementById('mount');let changes=[];const api=w.StereoTaskScenes.mount(host,{kind,task:original,onChange:state=>changes.push(state)});assert(host.querySelector('svg'),kind+' SVG at start');assert(host.querySelector('.am-note').textContent.includes(api.scene.note),kind+' modeling limits visible');assert(host.querySelector('.task-scene-givens').textContent.includes('Дано'));assert(host.querySelector('.task-scene-find').textContent.includes('Найти:'));assert(!/NaN|Infinity/.test(host.innerHTML),kind+' finite projection');const before=api.getState();api.setStep(0);api.setStep(1);api.setStep(-1);assert.deepEqual(api.getState(),before,kind+' step toggle keeps camera');if(!api.scene.model.planar){host.querySelector('button[aria-label="Повернуть вправо"]').click();assert.notEqual(api.getState().yaw,before.yaw);assert.equal(changes.length,1);const camera=api.getState();api.destroy();const restored=w.StereoTaskScenes.mount(host,{kind,task:original,savedCamera:camera});assert(Math.abs(restored.getState().yaw-camera.yaw)<1e-10);restored.destroy();}else api.destroy();assert.equal(host.children.length,0,kind+' destroy cleanup');assert.equal(JSON.stringify(original),copy,kind+' bank task immutable');count++;}}
const host=w.document.getElementById('mount'),task=w.StereoTasks.make('vectors',3),api=w.StereoTaskScenes.mount(host,{kind:'vectors',task});assert(host.querySelector('[data-vector="B-A"][marker-end]'),'BA arrow goes B→A');api.destroy();
const unsupported=w.StereoTaskScenes.mount(host,{kind:'unknown-family',task});assert.equal(unsupported.scene.status,'unsupported');assert.match(host.textContent,/пока нет проверенной модели/);assert.equal(host.querySelectorAll('svg').length,0);unsupported.destroy();
const expanded=w.StereoTaskScenes.mount(host,{kind:'section',task:w.StereoTasks.make('section',2)}),camera=expanded.getState();host.querySelector('.am-expand').click();assert(host.querySelector('[role=dialog][aria-modal=true]'));assert.equal(w.document.body.style.overflow,'hidden');host.querySelector('.am-expand').dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));assert.equal(host.querySelector('[role=dialog]'),null);assert.equal(w.document.body.style.overflow,'');assert.deepEqual(expanded.getState(),camera,'expanded diagram preserves camera');host.querySelector('.am-expand').click();expanded.destroy();assert.equal(w.document.body.style.overflow,'','teardown closes overlay');
assert.deepEqual(errors,[]);console.log('TASK_SCENES_DOM_OK',count,'task/variant mounts, camera persistence, no task mutation, final/step rendering, vector direction, unsupported honesty');dom.window.close();
