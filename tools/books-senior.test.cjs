'use strict';
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const path=require('node:path');
const {runInNewContext}=require('node:vm');
const root=path.join(__dirname,'..','school');
const window={PetersonMath:require('../school/peterson6/math.js')};
const load=file=>runInNewContext(readFileSync(path.join(root,file),'utf8'),{window,location:{pathname:'/'+file}});
load('senior-practice.js');
const {feedback,entryError}=window.SeniorPractice;
const cases={
  'alimov10-11':[
    ['p70-transfer','0.37',/вычти промахи/],
    ['p70-transfer','28',/число попаданий/],
    ['p70-transfer','52/80',/частота промахов/],
    ['p15-book-3','16',/показатель степени/],
    ['p19-a3','16',/под логарифмом/],
    ['p25-a1','0,8',/второй четверти/],
    ['p58-book-3','0',/площади/],
    ['p59-book-3','0',/смены знака/]
  ],
  nikolsky10:[
    ['n10-8.4-2','pi/4',/второй четверти/],
    ['n10-8.6-1','−pi/4',/один период/],
    ['n10-5.2-1','6',/перед последним/],
    ['n10-1.1-3','7;7',/повторы/],
    ['n10-1.1-3','-6\/2',/неполный/],
    ['n10-1.6-3','42',/рукопожатие/],
    ['n10-5.1-2','3',/обратное число/],
    ['n10-12.1-2','2/36',/кости/],
    ['n10-12.2-3','9/10',/пересечение/],
    ['n10-13.2-3','0,36',/после первого/i]
  ]
};
for(const folder of Object.keys(cases)){
  const check=require(path.join(root,folder,'check.js')).check;
  load(folder+'/data.js');
  const course=folder==='nikolsky10'?window.NikolskyCourse:window.AlimovCourse;
  for(const l of course.lessons){
    assert.equal(new Set(l.tasks.map(t=>t.title)).size,l.tasks.length,l.id);
    for(const t of l.tasks){
      assert(!JSON.stringify(t).includes('√{{frac:2:2}}'),t.id);
      if(/[0-9]/.test(t.answer) && t.answer.length>2 && t.kind!=='choice'){
        assert(!t.finalLabel?.includes(t.answer),t.id);
      }
      for (const step of t.steps){
        assert(step.hint && step.hint!==step.explanation,t.id);
        assert.doesNotMatch(step.hint,/Выполни только действие, названное в этом шаге/,t.id);
      }
      for(const q of [t,...t.steps]){
        for(const a of [q.answer,...(q.accepts||[])]){
          assert.equal(entryError(String(a),q),'',t.id+' '+a);
        }
      }
    }
  }
  const tasks=course.lessons.flatMap(l=>l.tasks);
  for(const [id,answer,pattern] of cases[folder]){
    const t=tasks.find(t=>t.id===id);
    assert(t && !check(answer,t),id);
    assert.match(feedback(answer,t,check),pattern,id);
  }
  console.log('SENIOR_CONTENT_OK',course.edition,tasks.length,'tasks,',tasks.flatMap(t=>t.steps).length,'step hints, accepted formats and targeted feedback');
}
