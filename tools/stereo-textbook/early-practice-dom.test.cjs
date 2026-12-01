'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{JSDOM}=require('jsdom');
const root=path.resolve(__dirname,'../..'),bundle=require(root+'/stereo-course/textbook/data/course.json');
const dom=new JSDOM('<div id="app"></div>',{url:'https://example.test/stereo-course/textbook/',runScripts:'outside-only'}),w=dom.window,doc=w.document;
w.eval(fs.readFileSync(root+'/stereo-course/assets/task-scene-viewer.js','utf8'));
w.TaskSceneViewer.mount=node=>{node.append(doc.createElement('svg'));return {destroy(){node.replaceChildren();},setView(){},getState(){return {yaw:0,pitch:0};}};};
for(const name of ['stereo-course/assets/math-text.js','stereo-course/textbook/assets/engine.js','stereo-course/textbook/assets/early-practice-data.js','stereo-course/textbook/assets/early-practice.js','stereo-course/textbook/assets/early-course.js'])w.eval(fs.readFileSync(root+'/'+name,'utf8'));
let app=w.StereoTextbook.createApp(doc.querySelector('#app'),{...bundle,earlyCourse:w.AtanasyanEarly});
assert.equal(doc.querySelectorAll('.early-stage').length,8);
doc.querySelector('[data-early-lesson="atanasyan2024-theory-001"]').click();
assert.ok(doc.querySelector('#early-practice'));
const boardLink=doc.querySelector('.early-lesson-nav a');
assert.equal(new URL(boardLink.href).pathname,'/trainers/trainer-board.html');
assert.equal(new URL(boardLink.href).searchParams.get('trainer'),'/stereo-course/textbook/#atanasyan2024-theory-001');
function submit(value){
 const input=doc.querySelector('#ep-answer');input.value=value;input.dispatchEvent(new w.Event('input',{bubbles:true}));
 doc.querySelector('.ep-form').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));
}
function byText(selector,value){return [...doc.querySelectorAll(selector)].find(b=>b.textContent.trim()===value);}
function clickPoint(name){doc.querySelector('[data-ep-point="'+name+'"]').dispatchEvent(new w.MouseEvent('click',{bubbles:true}));}
function preview(){return doc.querySelector('[data-ep-selection]');}
function assertStroke(line,dashed){
 assert.ok(line,'Expected an SVG line');
 assert.equal(line.getAttribute('stroke-dasharray'),dashed?'6 5':'none');
 if(dashed)assert.equal(line.getAttribute('stroke-linecap'),'butt','Keep dash gaps open');
}
byText('.ep-point-buttons button','A').click();byText('.ep-point-buttons button','A1').click();
assert.equal(doc.querySelector('#ep-answer').value,'AA1');
doc.querySelector('.ep-form').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));
assert.match(doc.querySelector('.ep-correct').textContent,/самостоятельно/);
byText('.ep-control>button','Следующее действие →').click();submit('7');assert.match(doc.querySelector('.ep-feedback').textContent,/не совпало/);
submit('6');assert.match(doc.querySelector('.ep-complete').textContent,/после исправления/);
app.home();app.open('atanasyan2024-theory-001');assert.match(doc.querySelector('.ep-complete').textContent,/после исправления/);
byText('.ep-complete button','Повторить с начала').click();submit('AA1');byText('.ep-control>button','Следующее действие →').click();submit('6');
assert.match(doc.querySelector('.ep-complete').textContent,/повторено/);
app.open('theory-022');assert.ok(doc.querySelector('.early-lab'));assert.ok(doc.querySelector('#early-practice'));
// The two sides already supplied by CD and OA/OB complete a 3D square in each face.
const dihedralLab = doc.querySelector('details.early-lab');
const labSvg = dihedralLab.querySelector('svg');
assert.equal(labSvg.querySelector('polyline[data-perpendicular-ray]'), null);
byText('details.early-lab button', 'Построить линейный угол').click();
const project = ([x,y,z]) => [173 + 38*x - 29*y, 176 - 16*x - 12*y - 33*z];
function changeControl(label, value) {
 const control = dihedralLab.querySelector('[aria-label="' + label + '"]');
 control.value = String(value);
 control.dispatchEvent(new w.Event('input', {bubbles: true}));
}
for (const degrees of [15, 45, 90, 120, 144, 165]) {
 changeControl('Раскрытие граней, °', degrees);
 const radians = degrees * Math.PI / 180;
 for (const offset of [-15, 0, 15]) {
  changeControl('Положение O на ребре', offset);
  const x = offset / 10, side = .24;
  for (const [ray,sign,y,z] of [['OA', 1, 1, 0], ['OB', -1, Math.cos(radians), Math.sin(radians)]]) {
   const mark = labSvg.querySelector('[data-perpendicular-ray="' + ray + '"]');
   assert.equal(mark.getAttribute('fill'), 'none');
   const actual = mark.getAttribute('points').split(' ').map(pair => pair.split(',').map(Number));
   const expected = [[x+sign*side,0,0], [x+sign*side,side*y,side*z], [x,side*y,side*z]].map(project);
   assert.equal(actual.length, 3);
   for (let i=0;i<3;i++) assert.ok(Math.hypot(actual[i][0]-expected[i][0],actual[i][1]-expected[i][1]) < 1e-8);
  }
 }
}
const pointButton=label=>doc.querySelector(`.ep-point-buttons [aria-label="Точка ${label}"]`);
pointButton('B').click();
byText('.ep-hint button','Подсказка').click();
assert.equal(pointButton('B').getAttribute('aria-pressed'),'true');
assert.equal(doc.querySelector('#ep-answer').value,'B');
app.destroy();app=w.StereoTextbook.createApp(doc.querySelector('#app'),{...bundle,earlyCourse:w.AtanasyanEarly});
app.open('theory-022');
assert.equal(pointButton('B').getAttribute('aria-pressed'),'true');
pointButton('A').click();
assert.equal(doc.querySelector('#ep-answer').value,'BA');
doc.querySelector('.ep-form').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));
assert.match(doc.querySelector('.ep-correct').textContent,/с опорой/);
byText('.ep-control>button','Следующее действие →').click();submit('BC');
byText('.ep-control>button','Следующее действие →').click();
assert.ok(pointButton('C1'));
assert.doesNotMatch(doc.querySelector('.ep-prompt').textContent,/C₁/);
submit('C1B');assert.match(doc.querySelector('.ep-feedback').textContent,/не совпало/);
pointButton('B').click();pointButton('C1').click();
doc.querySelector('.ep-form').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));
assert.match(doc.querySelector('.ep-correct').textContent,/после исправления/);
byText('.ep-switch button','2. Сечение поперёк ребра').click();
assert.match(doc.querySelector('.ep-given').textContent,/перпендикуляр AO на ребро/);
submit('30');assert.ok(doc.querySelector('.ep-correct'));
const construction=doc.querySelector('[data-dihedral-construction]');
assert.ok(construction);
const choice=name=>[...construction.querySelectorAll('button')].find(b=>b.textContent===name);
const checkConstruction=()=>choice('Проверить построение').click();
const constructionFeedback=()=>construction.querySelector('[role=status]').textContent;
function chooseRays(edge,blue,red){
 for(const name of [edge,blue,red])choice(name).click();
 checkConstruction();
}
chooseRays('CA1','A1','B2');assert.match(constructionFeedback(),/общая прямая/);
chooseRays('CD','A3','B2');assert.match(constructionFeedback(),/начинаться в O/);
chooseRays('CD','A2','B2');assert.match(constructionFeedback(),/наклонён/);
assert.equal(choice('Перенести O').disabled,true);
chooseRays('CD','A1','B2');assert.match(constructionFeedback(),/120°/);
choice('Перенести O').click();assert.match(constructionFeedback(),/120°.*120°/);
choice('Новая конфигурация').click();assert.equal(construction.querySelectorAll('[aria-pressed="true"]').length,0);
chooseRays('CD','A1','B2');assert.equal(choice('Перенести O').disabled,true);
chooseRays('CD','A3','B1');assert.match(constructionFeedback(),/65°/);
choice('Перенести O').click();assert.match(constructionFeedback(),/65°.*65°/);
app.open('ex-main-0175');assert.match(doc.querySelector('#early-practice h2').textContent,/175/);
submit('3');assert.ok(doc.querySelector('.ep-correct'));
app.open('theory-014');
for(const [edge,dashed] of [['M N',false],['N P',true],['P M',true]]){
 assertStroke(doc.querySelector('[data-ep-edge="'+edge+'"]'),dashed);
}
const squareBtn=[...doc.querySelectorAll('.ep-switch button')].find(b=>b.textContent.includes('по параллельным граням'));assert.ok(squareBtn);squareBtn.click();
for(const [edge,dashed] of [['M1 M2',false],['M2 M3',false],['M3 M4',true],['M4 M1',true]]){
 assertStroke(doc.querySelector('[data-ep-edge="'+edge+'"]'),dashed);
}
const sectionBtn=[...doc.querySelectorAll('.ep-switch button')].find(b=>b.textContent.includes('шестистороннее сечение'));assert.ok(sectionBtn);sectionBtn.click();
assert.equal(doc.querySelectorAll('[data-ep-built]').length,0);
clickPoint('M');clickPoint('Q');
assertStroke(preview(),true); // a wrong pair gives a diagonal through the cube
doc.querySelector('.ep-form').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));
assert.match(doc.querySelector('.ep-feedback').textContent,/не совпало/);
assert.equal(doc.querySelectorAll('[data-ep-built]').length,0);
const input=doc.querySelector('#ep-answer');
input.value='';input.dispatchEvent(new w.Event('input',{bubbles:true}));
assert.equal(preview(),null);
for(const [i,edge] of ['M N','N P','P Q','Q R','R S','S M'].entries()){
 if(i)byText('.ep-control>button','Следующее действие →').click();
 const [a,b]=edge.split(' ');
 clickPoint(b);assert.equal(preview(),null);clickPoint(a);
 assert.equal(doc.querySelector('#ep-answer').value,b+a);
 const selected=preview();
 assertStroke(selected,i<3);
 assert.equal(doc.querySelectorAll('[data-ep-built]').length,i);
 doc.querySelector('.ep-form').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));
 assert.equal(preview(),null);
 assert.equal(doc.querySelectorAll('[data-ep-built]').length,i+1);
 const built=doc.querySelector('[data-ep-built="'+edge+'"]');
 assertStroke(built,i<3);
 for(const attribute of ['x1','y1','x2','y2','stroke-dashoffset']){
  assert.ok(Math.abs(Number(selected.getAttribute(attribute))-Number(built.getAttribute(attribute)))<1e-5,edge+' '+attribute);
 }
}
assert.ok(doc.querySelector('.ep-complete'));
app.open('theory-022');byText('.ep-switch button','1. Линейный угол на кубе').click();
assert.equal(doc.querySelector('[data-ep-edge="B C1"]').getAttribute('stroke-dasharray'),'none');
app.open('theory-020');assert.match(doc.querySelector('.ep-scene svg').textContent,/l/);
app.open('ex-main-0177');assert.equal(doc.querySelector('#early-practice'),null);assert.equal(doc.querySelector('.early-lesson-nav'),null);
app.destroy();console.log('Early route DOM: point selection, retry, retained work, repeat, hints, late exercises, boundary passed.');
