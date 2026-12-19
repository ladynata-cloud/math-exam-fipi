'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),Check=require('./check.js');const ctx={window:{}};vm.runInNewContext(fs.readFileSync(__dirname+'/data.js','utf8'),ctx);const D=ctx.window.AlimovCourse;
// Independently calculated final answers for every authored base condition.
const expected={
1:['5/4','9/4','13/4'],2:[2,3,4],3:[8,16,24],4:[-1,-1,-1],5:[4,9,16],6:[4,-8,16],7:[3,4,5],8:['x<-3','x<-4','x<-5'],9:[3,7,13],10:['[1;5)','[2;11)','[3;19)'],11:['1/4','1/9','1/16'],12:[2,3,4],13:['x<2','x<3','x<4'],14:['2;1','3;2','4;3'],15:[2,3,4],16:[3,5,7],17:[1,1,1],18:[4,8,16],19:[5,10,19],20:['(1;5)','(2;10)','(3;19)'],21:['1/3','1/2','2/3'],22:['0;1','-1;0','0;-1'],23:['3/5','3/5','3/5'],24:['-','-','+'],25:['-4/5','-12/13','-15/17'],26:[1,2,3],27:['-1/2',-1,'-1/2'],28:['3/5','4/5','-4/5'],29:['24/25','120/169','240/289'],30:['1/4','1/2','3/4'],31:['1/2','-1/2',0],32:[1,2,-1],33:['0;2','1/2;3/2',1],34:['0;1;2','1/2','3/2'],35:[0,'1/4','3/4'],36:['0;1/2','0;1/3','0;1/4'],37:['(0;1)','(1/6;5/6)','(1;2)'],38:['[-1;3]','[-1;5]','[-1;7]'],39:[1,'2/3','1/2'],40:[1,1,1],41:[-1,-1,-1],42:['1/2','1/3','1/4'],43:['-1/6',0,'1/6'],44:[4,6,8],45:[4,12,32],46:[12,24,40],47:[2,3,4],48:[4,6,8],49:[2,3,4],50:[1,2,3],51:[16,54,128],52:[4,9,16],53:[2,3,4],54:[3,7,13],55:[2,3,4],56:[2,6,12],57:[3,8,15],58:[2,4,6],59:[2,12,36],60:[6,12,20],61:[2,6,24],62:[12,20,30],63:[6,10,15],64:[6,10,15],65:['да','нет','да'],66:['3/10','1/5','1/10'],67:['2/5','3/7','4/9'],68:['3/5','7/10','4/5'],69:['1/5','3/10','2/5'],70:['37/100','37/100','37/100'],71:[3,6,9],72:[3,4,5],73:[1,1,1],74:[3,4,5],75:['истина','ложь','истина'],76:[2,3,4],77:[-1,-2,-3],78:['да','да','да']};
assert.equal(D.lessons.length,78);assert.equal(D.chapters.length,14);const all=D.lessons.flatMap(l=>l.tasks);assert.equal(all.length,308);assert.equal(all.filter(t=>t.source.type==='textbook').length,48);assert.equal(new Set(all.map(t=>t.id)).size,all.length);let steps=0;
for(const [index,l]of D.lessons.entries()){assert.equal(l.order,index+1);assert(l.page>0&&l.page<=395);assert.equal(l.theory.length,3);assert(l.theory.every(p=>p.text.length>30));assert(l.tasks.length>=3);for(let j=0;j<3;j++)assert(Check.check(String(expected[l.order][j]),l.tasks[j]),l.id+' independently calculated '+j);for(const t of l.tasks){assert(t.finalLabel&&t.hint&&t.explanation);assert(t.steps.length>=2);assert(Check.check(t.answer,t),t.id);assert(!Check.check('',t));assert(!Check.check('<img src=x onerror=alert(1)>',t));for(const q of t.steps){assert(Check.check(q.answer,q),t.id+' step');assert(q.prompt&&q.hint&&q.explanation);steps++;}if(t.source.type==='textbook')assert(t.source.page&&t.source.reference);}}
// Book calculations with distinct, explicit external oracles.
const ref=r=>all.find(t=>t.source.reference===r);for(const [r,a]of [['§ 1, задача 2','12/55'],['№ 277(3)',-3],['№ 277(5)','11/2'],['№ 407(5)','8/45'],['№ 410','2/5'],['№ 696(3)','[1/4;1]'],['№ 1058(1)',52],['№ 1058(2)',156],['№ 1117(2)','нет']])assert(Check.check(String(a),ref(r)),r);
// Enumerate source combinatorics independently (no factorial formula).
for(const digits of [3,4]){let count=0;for(let n=10**(digits-1);n<10**digits;n++){const s=String(n);if(n%2===0&&/^[0-5]+$/.test(s)&&new Set(s).size===digits)count++;}assert.equal(count,Number(ref('№ 1058('+(digits-2)+')').answer));}
const badRoots=all.find(t=>t.title==='Не потерять проверку');assert(Check.check('3',badRoots));assert(!Check.check('0;3',badRoots));assert(!Check.check('0',badRoots));
assert(Check.check('3/4',{answer:'0.75',kind:'number'}));assert(!Check.check('1;0',{answer:'0;1',kind:'text'}));assert(Check.check('2;0',{answer:'0;2',kind:'set'}));assert(!Check.check('2;2',{answer:'0;2',kind:'set'}));
console.log(JSON.stringify({status:'PASS',topics:78,independentAnswerOracles:234,sourceCards:48,steps,sourceEnumeration:true}));
assert(Check.check('pi/2+pi*n',{answer:'π/2+πn',kind:'text'}));
assert(Check.check('(0;0,5)',{answer:'(0;1/2)',kind:'text'}));
assert(!Check.check('[0;0,5)',{answer:'(0;1/2)',kind:'text'}));
assert(Check.check('x<0,5',{answer:'x<1/2',kind:'text'}));
assert(!Check.check('x>0,5',{answer:'x<1/2',kind:'text'}));

// A computation detour should address the operation actually used.
assert(D.lessons[0].tasks[0].skills.includes('fraction-reduce'));
assert(D.lessons[65].tasks[0].skills.includes('decimal-subtract'));
assert.equal(D.lessons[74].tasks[0].skills.length,0,'logical implication needs no fraction detour');

const transferAnswers={4:'5',17:'-3',23:'12/13',40:'7',41:'-3',70:'0.35',73:'9',78:'нет'};
for(const [topic,expectedAnswer] of Object.entries(transferAnswers)){
 const lesson=D.lessons[topic-1], t=lesson.tasks.at(-1);
 assert.equal(t.id,lesson.id+'-transfer');
 assert(Check.check(expectedAnswer,t),t.id);
 assert(!Check.check(t.mistake.value,t),t.id);
 for(const q of lesson.tasks.slice(0,3)){
  assert.equal(q.practiceGroup,lesson.id);
  assert(!Check.check(q.answer,t),t.id+' requires a different result');
 }
}
