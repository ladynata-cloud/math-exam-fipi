'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const check=require('../ege-profil/start/checks.js');
const feedback=require('../ege-profil/start/practice-feedback.js');
const lessons=['equations','probability','functions','algebra','applied'].flatMap(name=>require('../ege-profil/start/'+name+'-data.js'));
const tasks=new Map(lessons.flatMap(lesson=>lesson.tasks.map(task=>[task.id,{task,lesson}])));
// Receipts computed independently from the authored conditions. Index -1
// denotes a final-answer error that also applies outside guided practice.
const cases=[
  ['prob-count-1',0,6,10,/синие/],
  ['prob-count-1',1,10,6,/красных/],
  ['prob-count-1',-1,6,'3/5',/общее число/],
  ['prob-complement-count-1',-1,12,'0,3',/количество неразобранных/],
  ['prob-complement-chance-2',-1,'0,92','0,08',/вовремя/],
  ['prob-range-1',-1,'0,85','0,5',/меньшего диапазона/],
  ['prob-both-1',-1,'1,7','0,72',/независимых/],
  ['prob-atleast-2',2,'0,7','0,12',/промаха/],
  ['prob-atleast-2',-1,'0,12','0,88',/двух промахов/],
  ['prob-sequence-3',-1,'0,64','0,0256',/последующих/],
  ['prob-afterdraw-1',1,3,2,/Вынутый/],
  ['prob-full-2',-1,'0,09','0,135',/исправной/],
  ['prob-conditional-6',-1,'0,14','0,35',/робототехники/],
  ['prob-exact-1',-1,'1/8','3/8',/одного порядка/],
  ['eq-linear-1',1,16,12,/свободного/],
  ['eq-rational-1',-1,2,6,/нулю/],
  ['eq-quadratic-1',-1,2,5,/другой корень/],
  ['eq-quadratic-2',1,49,7,/дискриминант/],
  ['eq-root-1',2,3,9,/квадрат/],
  ['algebra-exponential-1',-1,3,2,/показатель/],
  ['algebra-logarithmic-4',-1,'1/2','5/6',/аргумента/],
  ['expr-powers-3',-1,-1,'1/5',/показатель/],
  ['expr-roots-1',-1,144,12,/общим корнем/],
  ['expr-roots-3',-1,0,14,/модулю/],
  ['expr-fractions-1',-1,5,11,/сокращения/],
  ['expr-logarithms-3',-1,3,'3/2',/первый логарифм/],
  ['algebra-cosine-2',-1,'12/13','-12/13',/четверти/],
  ['algebra-double-angle-2',-1,3,6,/двойного угла/],
  ['calc-tangent-1',0,6,3,/изменился y.*первые координаты.*горизонтали/],
  ['calc-tangent-1',1,3,6,/изменился x.*вторые координаты/],
  ['calc-tangent-2',0,-4,4,/первые координаты/],
  ['calc-tangent-2',1,4,-4,/вторые координаты/],
  ['calc-tangent-6',0,0,5,/горизонтали/],
  ['calc-tangent-6',1,5,0,/вторые координаты/],
  ['calc-tangent-6',-1,3,0,/наклон касательной/],
  ['calc-sign-1',-1,-2,3,/минимума/],
  ['calc-sign-3',-1,1,0,/точке касания/],
  ['calc-graph-1',0,3,1,/слева от нуля/],
  ['calc-graph-1',-1,5,3,/горизонтальной/],
  ['calc-integral-1',-1,-12,12,/порядок вычитания/],
  ['calc-integral-2',-1,0,4,/интеграл со знаком/],
  ['calc-integral-3',-1,10,11,/постоянной/],
  ['applied-formula-heat',-1,8400,126000,/температуры/],
  ['applied-formula-pressure',-1,180000,180,/килопаскали/],
  ['applied-formula-power',-1,14400,600,/сопротивление/],
  ['applied-limit-braking',-1,16,4,/остановки/],
  ['applied-limit-voltage',-1,10000,100,/корень/],
  ['applied-limit-decay',-1,3,15,/коэффициент/],
  ['applied-motion-fast',-1,12,18,/медленного/],
  ['applied-work-production',-1,24,20,/мастера/],
  ['applied-work-joint',-1,'1/2',2,/доля бассейна/],
  ['applied-work-missing',-1,'1/6',6,/второй трубой/],
  ['applied-mixture-water',-1,40,16,/исходную/],
  ['applied-mixture-mix',-1,30,10,/крепкого/],
  ['applied-mixture-two',-1,50,'17,5',/исходных растворов/],
  ['fn-parabola-1',-1,2,4,/коэффициент/],
  ['fn-hyperbola-1',-1,12,4,/числитель/],
  ['fn-explog-1',-1,8,9,/сдвига/],
  ['fn-explog-2',-1,3,2,/сдвига/],
  ['calc-extreme-1',-1,2,3,/абсцисса/],
  ['calc-extreme-5',-1,2,6,/отрезку/],
  ['calc-extreme-6',-1,-2,18,/наибольшее/]
];
function request(id,index,input,mode='guided'){
  const {task,lesson}=tasks.get(id);
  const step=mode==='guided'?(index<0?task.steps.length-1:index):0;
  const question=mode==='guided'?task.steps[step]:{answer:task.answer};
  return {task,lesson,question,input:String(input),mode,step};
}
test('real lessons, intermediate and final misconceptions, no disclosure or state edits',()=>{
  for(const [id,index,wrong,correct,marker] of cases){
    for(const mode of index<0?['guided','plan','independent']:['guided']){
      const input=request(id,index,wrong,mode),before=JSON.stringify(input);
      assert.equal(check.check(input.question.answer,correct),true,id);
      assert.equal(check.check(input.question.answer,wrong),false,id);
      const message=feedback.forAnswer(input);
      assert.match(message,marker,id);
      assert.doesNotMatch(message,/\d|<[^>]+>/,id);
      assert.equal(feedback.forAnswer({...input,input:'('+wrong+')*2/2'}),message,id);
      for(const value of [correct,'('+correct+')*2/2','1/0','0/0','',null,'bad','-9999999'])
        assert.equal(feedback.forAnswer({...input,input:value}),null,id);
      assert.equal(JSON.stringify(input),before,id);
    }
  }
});
test('incorrectly reused, changed or incomplete metadata fails closed',()=>{
  for(const [id,index,wrong] of cases){
    const req=request(id,index,wrong);
    for(const edit of [r=>r.task.meta.kind='unknown',r=>r.task.steps[0].answer='changed',
      r=>r.lesson.id+='-extra',r=>r.task.id+='-extra',r=>r.task.answer++,r=>r.task.steps.pop()]){
      const copy=structuredClone(req);
      edit(copy);assert.equal(feedback.forAnswer(copy),null,id);
    }
  }
});
test('a valid intermediate answer never triggers a final correction, and vice versa',()=>{
  for(const [id,step,x] of [['prob-count-1',1,6],['prob-count-1',0,10],['calc-tangent-6',2,0],
    ['calc-extreme-1',2,3],['applied-mixture-mix-new',4,30],['eq-root-6',4,'1.2']])
    assert.equal(feedback.forAnswer(request(id,step,x)),null,id);
  assert.equal(feedback.forAnswer(request('prob-count-1',0,10,'independent')),null);
});

test('the six tangent tasks distinguish changes in x and y from the final slope',()=>{
  const changes=[[3,6],[4,-4],[4,2],[3,9],[4,-2],[5,0]];
  changes.forEach(([dx,dy],i)=>{
    const id='calc-tangent-'+(i+1);
    assert.match(feedback.forAnswer(request(id,0,dy)),/горизонтали/);
    assert.match(feedback.forAnswer(request(id,1,dx)),/ординаты B/);
    assert.equal(feedback.forAnswer(request(id,0,dx)),null);
    assert.equal(feedback.forAnswer(request(id,1,dy)),null);
    for(const mode of ['guided','independent','plan']){
      assert.equal(feedback.forAnswer(request(id,-1,dy/dx,mode)),null);
      for(const value of [dx,dy])assert.doesNotMatch(feedback.forAnswer(request(id,-1,value,mode))||'',/первые координаты|вторые координаты/);
    }
  });
});

test('graph help stays with coordinates and slope while power lessons remain available in algebra',()=>{
  const readiness=require('../ege-profil/start/readiness.js');
  const current=require('../ege-profil/start/calm-data.js').official.find(e=>e.number===8);
  const links=require('../ege-profil/start/course-links.js');
  const graph=links.banks.find(b=>b.path.endsWith('/derivative-t8.html'));
  const axes=['bridge-coordinates','fn-line'];
  assert.deepEqual(readiness.prerequisites['calc-tangent'],axes);
  assert.deepEqual(graph.help,axes);
  assert.deepEqual(current.prerequisites,[...axes,'calc-value','calc-special']);
  for(const id of current.lessonIds)assert(!readiness.prerequisites[id].includes('expr-powers'),id);
  assert(readiness.prerequisites['algebra-exponential'].includes('expr-powers'));
});
