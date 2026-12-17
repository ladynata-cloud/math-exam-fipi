'use strict';
(async function run(){
 const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
 const {JSDOM}=require('jsdom');
 const base=path.join(__dirname,'../ege-profil/trainers/parameters-18');
 const read=f=>fs.readFileSync(path.join(base,f),'utf8');
 const items=vm.runInNewContext(read('bank.js')+'\nparameterTasks;');
 assert.equal(items.length,60);
 assert.equal(new Set(items.map(t=>t.id)).size,60);
 const dom=new JSDOM(read('workshop.html'),{url:'https://mathexam.space/ege-profil/trainers/parameters-18/workshop.html#start',runScripts:'outside-only'});
 const w=dom.window,d=w.document;
 w.scrollTo=()=>{};w.HTMLElement.prototype.scrollIntoView=()=>{};
 const $=id=>d.getElementById(id);
 const goto=hash=>{w.history.replaceState(null,'','#'+hash);w.dispatchEvent(new w.Event('hashchange'));};
 const enter=s=>{const a=$('answer');assert.ok(a,'ожидалось поле ввода');a.value=s;a.dispatchEvent(new w.Event('input'));$('entry').requestSubmit();};
 w.localStorage.setItem('MathExam.p18.practice.v1.work.start','{"i":-100,"note":"</textarea><img src=x>","value":"\\" onmouseover=1","checked":"x"}');
 w.localStorage.setItem('mathExamCourseProgress.v1','{"preserve":17}');
 w.eval(['bank.js','checker.js','plots.js','workshop.js'].map(read).join('\n'));
 assert.ok(!d.querySelector('img,[onmouseover]'));
 if($('beginSteps'))$('beginSteps').click();
 assert.ok(!d.querySelector('img,[onmouseover]'));
 enter('2');assert.ok($('feedback').textContent.includes(items[0].steps[0][5]));
 $('hint').click();assert.ok($('show'));$('show').click();$('next').click();
 goto('map');assert.equal(d.querySelectorAll('.card').length,60);
 goto('start');assert.match($('step').textContent,/Шаг 2/);
 w.localStorage.removeItem('MathExam.p18.practice.v1.work.start');
 w.dispatchEvent(new w.Event('storage'));
 goto('methods');
 assert.equal(d.querySelector('[data-transfer18]').textContent,'Расширенная практика');
 assert.ok(d.querySelector('a[href="workshop.html?practice=mix18"]'));
 assert.equal(new Set([...mainLinks()].map(a=>a.hash)).size,60);
 function mainLinks(){return d.querySelectorAll('.methods a');}
 let count=0,plots=0,typed=0,comparisons=0;
 const proofs=new Set(),transfers=[];
 w.MathTransfer={open(...args){transfers.push(args);}};
 const clickTransfer=(...expected)=>{
  d.querySelector('[data-transfer18]').click();
  assert.deepEqual(transfers.at(-1),[18,...expected]);
 };
 for(const route of ['map','methods','review']){goto(route);clickTransfer();}
 const set=(id,value)=>{$(id).value=value;$(id).dispatchEvent(new w.Event('input'));};
 // Подсказку нельзя скрыть из журнала переходом по ссылке, вводом без плана или перезагрузкой.
 const result=id=>JSON.parse(w.localStorage.getItem('MathExam.p18.practice.v1.result.'+id));
 goto('fold');$('methodHint').click();$('methodHint').click();
 assert.equal($('plan').value,'');
 $('tryAlone').addEventListener('click',e=>e.preventDefault());
 $('tryAlone').click();
 w.dispatchEvent(new w.Event('storage'));goto('solo/fold');
 assert.match($('step').textContent,/После подсказки/);
 enter(items.find(t=>t.id==='fold').answer);
 assert.match(d.querySelector('.article .notice').textContent,/с опорой/);
 assert.equal(result('fold').exam,0);assert.equal(result('fold').assisted,1);
 goto('review');assert.match($('main').textContent,/После подсказки или разбора — 1 из 60/);
 goto('redo/solo/fold');
 assert.match($('step').textContent,/без подсказок/);
 enter(items.find(t=>t.id==='fold').answer);
 assert.equal(result('fold').exam,1);assert.equal(result('fold').assisted,1);
 goto('redo/solo/fold');
 for(const t of items){
  goto(t.id);
  assert.ok($('plan')&&$('beginSteps')&&$('methodHint')&&$('tryAlone'),t.id);
  assert.equal(d.querySelectorAll('#why,#question,#plot,#hint,.lines').length,0,t.id);
  assert.equal($('signal18').textContent,'');
  assert.ok(!$('main').textContent.includes(t.signal)&&!$('main').textContent.includes(t.steps[0][0]));
  clickTransfer(t.id);
  if(t.id==='geo11')assert.ok(d.querySelector('[data-romb18]'));
  if(t.id!=='start'){
   const plan='Мой замысел '+t.id+' </textarea><img src=x>';
   set('plan',plan);goto('map');goto(t.id);
   assert.equal($('plan').value,plan);assert.ok(!d.querySelector('img'));
   $('methodHint').click();assert.ok($('signal18').textContent.includes(t.signal));
   $('methodHint').click();assert.equal($('signal18').textContent,'');
  }
  $('beginSteps').click();
  assert.equal($('why').open,false);
  assert.equal($('question').textContent.length>0,true,t.id);
  if(d.querySelector('.pl-report')){plots++;for(const b of d.querySelectorAll('[data-pl-a]')){b.click();assert.ok(!/NaN|undefined|Infinity/.test($('plot').innerHTML));}}
  for(const s of t.steps){
   assert.ok([6,7].includes(s.length)&&s.every(v=>typeof v==='string'&&v.trim()),t.id);
   if(s.length===6){enter(s[4]);typed++;}
   else {assert.equal(new Set([s[1],s[4],s[6]]).size,3,t.id);d.querySelector('[data-choice="4"]').click();}
   assert.ok(!$('next'),t.id+' ошибочный ответ '+s[4]);
   assert.ok($('feedback').textContent.length>0);
   if(s.length===6)enter(s[1]);else d.querySelector('[data-choice="1"]').click();
   assert.ok($('next'),t.id+' '+s[0]+' '+$('feedback').textContent);
   $('next').click();count++;
  }
  assert.equal(d.querySelectorAll('.result .lines li').length,t.steps.length);
  assert.ok(!/NaN|undefined/.test(d.querySelector('figure').innerHTML));
  const boxes=[...d.querySelectorAll('[data-flag]')];
  assert.equal(boxes.length,4);
  proofs.add(boxes.slice(0,2).map(b=>b.parentNode.textContent).join(' '));
  assert.ok(!$('sample').open&&!$('alternative').open);
  if($('alternative').textContent.includes('Сравнить два способа'))comparisons++;
  const target=d.querySelector('.article a.primary').hash.split('/').pop();
  assert.ok(items.some(other=>other.id===target&&target!==t.id),t.id);
  if(t.id==='alg9')assert.ok(['alg7','fun8'].includes(target));
  clickTransfer(t.id);
  boxes.forEach(b=>b.click());assert.match($('proof').textContent,/4 из 4/);
  $('teacher18').click();
  set('note','Моё обоснование '+t.id);
  assert.ok(boxes.every(b=>!b.checked)&&!$('teacher18').checked);
  boxes.forEach(b=>b.click()); assert.match($('proof').textContent,/4 из 4/);
  goto('solo/'+t.id);
  assert.equal(d.querySelectorAll('.pl-report,.lines,#hint,#why').length,0);
  if(t.id==='start'){enter('x=4');assert.ok($('entry'));}
  enter('');assert.ok($('entry'));
  enter('1/0');assert.match($('feedback').textContent,/знаменател/);
  assert.equal(JSON.parse(w.localStorage.getItem('MathExam.p18.practice.v1.exam.'+t.id)).errors,0);
  assert.equal($('note').value,'');
  enter(t.answer);assert.ok($('again'),t.id);
  assert.equal(result(t.id).exam,t.id==='fold'?1:0,t.id);
  assert.equal(result(t.id).assisted,t.id==='fold'?2:1,t.id);
  assert.ok(result(t.id).due-Date.now()<=86400000,t.id);
  assert.match($('proof').textContent,/0 из 4/);
  assert.equal($('teacher18').checked,false);
  $('teacher18').click(); assert.ok($('date18').textContent);
  goto('map');goto('solo/'+t.id);assert.ok($('teacher18').checked);
  goto(t.id);assert.match($('proof').textContent,/4 из 4/);
  assert.equal($('note').value,'Моё обоснование '+t.id);
 }
 assert.equal(proofs.size,60);assert.ok(comparisons>=21);
 assert.equal(plots,7);assert.equal(count,323);assert.equal(typed,280);
 goto('review');assert.equal(d.querySelectorAll('.cards .card').length,0);
 goto('redo/solo/start');assert.ok($('answer'));assert.ok(!$('again'));
 goto('solo/q6');$('again').click();enter('a ∈ {−4} ∪ [−7/2;−3) ∪ (−3;−5/2) ∪ (5/2;3) ∪ (3;7/2] ∪ {4}');assert.ok($('again'));
 assert.equal(w.localStorage.getItem('mathExamCourseProgress.v1'),'{"preserve":17}');
 // Реальный диалог и отдельный документ srcdoc. JSDOM не исполняет srcdoc автоматически.
 const rombus=read('rombus.js');
 assert.ok(!rombus.toLowerCase().includes('</scr'+'ipt>'));
 w.eval(rombus);goto('geo11');d.querySelector('[data-romb18]').click();
 const dialog=$('p18rombus'),frame=dialog.querySelector('iframe');
 assert.ok(dialog.open);assert.equal(frame.getAttribute('sandbox'),'allow-scripts');
 $('p18rombusClose').click();assert.ok(!dialog.open);
 w.MathRomb.open();assert.equal(d.querySelectorAll('#p18rombus').length,1);
 dialog.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape',cancelable:true}));
 assert.ok(!dialog.open);
 const lab=new JSDOM(frame.srcdoc,{runScripts:'outside-only'});
 const lw=lab.window,ld=lw.document,el=id=>ld.getElementById(id);
 lw.scrollTo=()=>{};const geometry=lw.eval(ld.querySelector('script').textContent+'\ngeometry;');
 assert.equal(ld.querySelectorAll('[src],a[href]').length,0);
 for(let i=-9000;i<=9000;i++){
  const a=i/1000,t=Math.abs(a),n=t<1?6:t===1?4:t<8?2:t===8?1:0;
  const pts=geometry(a).pts;
  assert.equal(pts.length,n,'a='+a);
  for(const p of pts){
   assert.ok(Math.abs(p.x*p.x+p.y*p.y-16)<1e-8);
   assert.ok(Math.abs(4*Math.abs(p.x-a)+3*Math.abs(p.y)-16)<1e-8);
  }
 }
 assert.equal(geometry(0).pts.filter(p=>p.sides===2).length,2);
 for(const a of [-1,1])assert.equal(geometry(a).pts.filter(p=>p.tangent).length,2);
 for(const a of [-8,8])assert.equal(geometry(a).pts[0].sides,2);
 ld.querySelectorAll('.nums button')[8].click();assert.match(el('msg').textContent,/вершин/);
 ld.querySelectorAll('.nums button')[6].click();assert.equal(ld.querySelector('.resultnum').textContent,'6');
 el('attempt').click();el('ans').value='|a| < 1';ld.querySelector('[data-check]').click();
 assert.match(el('msg').textContent,/Ответ верен/);
 el('guided').click();
 for(const i of [1,2,1,1,0]){
  ld.querySelector('.options button[data-i="'+i+'"]').click();
  assert.equal(el('continue').hidden,false);
  el('continue').click();
 }
 el('ans').value='[-1;1]';ld.querySelector('[data-check]').click();assert.match(el('msg').textContent,/четыре/);
 el('ans').value='−1 < a < 1';
 el('ans').dispatchEvent(new lw.KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}));
 assert.match(el('algebra').textContent,/576/);assert.match(el('algebra').textContent,/28\/25/);
 el('again').click();assert.ok(el('attempt'));
 lab.window.close();dom.window.close();
 const index=read('index.html');
 const source=new JSDOM(index),actual=new JSDOM(index,{runScripts:'dangerously',url:'https://mathexam.space/ege-profil/trainers/parameters-18/'});
 const cards=x=>Array.from(x.window.document.querySelectorAll('.grid .tcard'),a=>[a.querySelector('.th').textContent,a.getAttribute('href')]);
 assert.ok(actual.window.document.querySelector('a[href="workshop.html?practice=mix18"]'));
 assert.doesNotMatch(index,/из всех глав/);
 assert.equal(cards(actual).length,12);assert.deepEqual(cards(source),cards(actual));
 assert.ok(cards(actual).every(([,u])=>!!u));
 source.window.close();actual.window.close();
 console.log('PROFILE18_OK',{tasks:items.length,steps:count,typed,plots,proofs:proofs.size,comparisons,rombus:18001});
})().catch(error=>{console.error(error);process.exitCode=1;});
