'use strict';
// Run with node tests/test_pr1_tasks.js. Derive expected results from the
// displayed givens, not from the seed formulas or the supplied answer.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const {execFileSync} = require('node:child_process');
const T = require('../geometry-course/assets/tasks.js');
const P = require('../geometry-course/assets/practice.js');
const feedback = require('../geometry-course/assets/independent-practice-feedback.js');
const {units} = require('../geometry-course/data/course.json');
const root = path.resolve(__dirname,'..');
const kinds = new Set(units.map(u => u.calc));
const angles = new Set(), targets = new Set(), polygons = new Set(), cosineCases = new Set();
const binary = new Map(), variants = new Set(), formats = new Set();
const count = {guided:0, practice:0, answers:0, mistakes:0};
const bool = value => value ? 'да' : 'нет';
const radians = angle => angle*Math.PI/180;
const close = (a,b) => Math.abs(a-b)<1e-8;
const numbers = text => (text.replace(/−/g,'-').match(/-?\d+/g)||[]).map(Number);
function heron(a,b,c){
  const p = (a+b+c)/2;
  return Math.sqrt(p*(p-a)*(p-b)*(p-c));
}
function result(actual,expected){
  if(typeof expected==='number') assert.ok(Number.isFinite(actual)&&close(actual,expected),actual+' ≠ '+expected);
  else assert.deepEqual(actual,expected);
}
function mistake(kind,t,value,pattern){
  assert.equal(T.check(T.format(value),t.answer).status,'wrong','false calculation accepted');
  assert.match(feedback(kind,t,value),pattern);
  count.mistakes++;
}
function exercise(key,t){
  assert.ok(t.question.trim()&&t.steps.length>=1);
  assert.equal(t.meta.format,T.answerFormat(t.answer));
  if(t.meta.format==='boolean'){
    if(!binary.has(key)) binary.set(key,{'да':0,'нет':0});
    binary.get(key)[t.answer]++;
    assert.equal(T.check(bool(t.answer==='нет'),t.answer).status,'wrong');
  }
  const inputs = numbers(t.question);
  if(typeof t.answer==='number'&&inputs.length===1) assert.ok(!close(t.answer,inputs[0]),'only given number is the answer');
  for(const item of [t,...t.steps]){
    const a=item.answer;
    assert.ok(item.question.trim());
    if(item!==t) assert.ok(item.reason.trim());
    assert.equal(T.check(T.format(a),a).status,'correct','displayed answer must be accepted');
    formats.add(T.answerFormat(a));count.answers++;
    if(typeof a!=='number') continue;
    assert.ok(Number.isFinite(a));
    if(Number.isInteger(a)) continue;
    const coefficient=Math.round(a/Math.PI),square=Math.round(a*a);
    if(close(a,coefficient*Math.PI)){
      assert.equal(T.answerFormat(a),'pi');
      for(const value of [coefficient+'*pi',coefficient+'π']) assert.equal(T.check(value,a).status,'correct');
    }else if(close(a*a,square)){
      assert.equal(T.answerFormat(a),'radical');
      const sign=a<0?'-':'';
      for(const value of ['√'+square,'sqrt('+square+')']) assert.equal(T.check(sign+value,a).status,'correct');
    }
  }
}
function guided(kind,t){
  const q=t.question,[a,b,c,d,e,f]=numbers(q);
  const wrong=(value,pattern)=>mistake(kind,t,value,pattern);
  switch(kind){
    case 'segment':case 'isosceles':case 'locus':case 'midpoint':case 'tangent':case 'reflection':return 2*a;
    case 'radius':wrong(a,/хорд/);return 2*a;
    case 'inradius':return 3*a;
    case 'angle':case 'triangle-angle':return a+b;
    case 'compare':assert.notEqual(b-10*a,a);return b-10*a;
    case 'vector-add':case 'length':assert.notEqual(a,2*b);return a-b;
    case 'angle-sum':case 'rectangle':case 'central':case 'midline':case 'right30':return a/2;
    case 'adjacent':case 'parallel-angles':case 'cyclic':wrong(a,/угол/);return 180-a;
    case 'perimeter':return a+b+c;
    case 'congruence':return bool(!q.includes('не лежащий между'));
    case 'parallel':return bool(a===b);
    case 'distance':assert.ok(a<b);return a;
    case 'polygon':return (a-2)*180;
    case 'parallelogram':
      assert.notEqual(a,b);assert.notEqual(t.answer,a*b,'product of half-diagonals');
      return 2*(a+b);
    case 'trapezoid':return (a+b)/2;
    case 'rhombus':assert.notEqual(a,60);return 90-a/2;
    case 'area':assert.notEqual(a,b);wrong(a*b*100,/100/);return a*b*10000;
    case 'area-parallelogram':assert.notEqual(b,c);return a*b;
    case 'area-triangle':wrong(a*b,/копи/);return a*b/2;
    case 'area-trapezoid':wrong((a+b)*c,/копи/);return (a+b)*c/2;
    case 'area-sine':wrong(a*b*Math.sin(radians(c)),/копи/);return a*b*Math.sin(radians(c))/2;
    case 'pythagoras':return Math.sqrt(a*a-b*b);
    case 'heron':return heron(a,b,c);
    case 'similarity':wrong(b*a,/измерение/);return b*a*a;
    case 'similarity-signs':{
      const sorted=(x,y)=>[x,y,180-x-y].sort((u,v)=>u-v);
      const first=sorted(a,b),second=sorted(c,d);
      assert.ok(first[0]>0&&second[0]>0);
      return bool(first.every((n,i)=>n===second[i]));
    }
    case 'centroid':return 2*a/3;
    case 'projection':
      assert.notEqual(a,b);assert.ok(!close(t.answer,(a+b)/2),'arithmetic mean');
      wrong(a*b,/квадрат/);return Math.sqrt(a*b);
    case 'shadow':
      assert.notEqual(a,b);
      for(const n of [a,b,c,a+b]) assert.ok(!close(t.answer,n),'degenerate proportion');
      return a*c/b;
    case 'trig':return d/c;
    case 'circle-position':{
      const inner=Math.abs(a-b),outer=a+b;
      if(c<inner||c>outer)return 0;
      return c===inner||c===outer?1:2;
    }
    case 'inscribed':wrong(a,/дуги/);return a/2;
    case 'chord-angle':return (a-b)/2;
    case 'vector':return bool(q.includes('сонаправлены')&&a===b);
    case 'vector-scale':return Math.abs(a*b);
    case 'basis':return [e,f];
    case 'coordinates':return [(a+c)/2,(b+d)/2];
    case 'circle-equation':return [-a,-b];
    case 'trig-circle':return -Math.sqrt(1-(a/b)**2);
    case 'sine-rule':{
      const match=q.match(/a = (\d+)(?:√(\d+))? см.*?угла (\d+)°/u);
      assert.ok(match);
      const side=Number(match[1])*Math.sqrt(Number(match[2]||1)),alpha=Number(match[3]);
      const diameter=side/Math.sin(radians(alpha));
      const target=q.includes('Найди диаметр')?'diameter':q.includes('Найди радиус')?'radius':'side';
      angles.add(alpha);targets.add(target);
      assert.equal(t.meta.target,target);
      assert.ok(!close(t.answer,side),'given side copied');
      if(target==='side'){
        const beta=Number(q.match(/сторону b против угла (\d+)°/u)[1]);
        assert.ok(alpha+beta<180);
        return diameter*Math.sin(radians(beta));
      }
      wrong(target==='diameter'?diameter/2:diameter,/радиус|диаметр/);
      return target==='diameter'?diameter:diameter/2;
    }
    case 'cosine-rule':{
      assert.notEqual(a,b);
      if(q.includes('cos')){
        cosineCases.add('cos');
        assert.ok(Math.abs(a-b)<c&&c<a+b);
        return (a*a+b*b-c*c)/(2*a*b);
      }
      cosineCases.add(c);
      const correction=2*a*b*Math.cos(radians(c));
      assert.equal(Math.sign(t.meta.correction),c>90?1:-1);
      assert.ok(!close(t.answer,a)&&!close(t.answer,b));
      wrong(Math.sqrt(a*a+b*b+correction),/знак/);
      return Math.sqrt(a*a+b*b-correction);
    }
    case 'solve-triangle':return d*Math.sin(radians(180-a-b))/Math.sin(radians(c));
    case 'dot':return a*c+b*d;
    case 'regular':polygons.add(360/a);return 360/a*b;
    case 'arc':wrong(Math.PI*a*b/360,/диаметр/);return Math.PI*a*b/180;
    case 'movement':return bool(q.includes('−x')&&q.includes('−y'));
    case 'translation':return [a+c,b+d];
    case 'reflection-path':return Math.hypot(c-a,d+b);
    case 'scale-area':wrong(c*a/b,/периметр/);return c*Math.sqrt(a/b);
    case 'homothety':return [c*d,c*e];
    case 'similarity-method':return c*a/b;
    default:assert.fail('Missing guided assertion for '+kind);
  }
}
function practice(t){
  const [a,b,c,d,e,f]=numbers(t.question);
  const type=t.meta.learningType;
  variants.add(type);
  for(const point of Object.values(t.meta.scene.points))assert.ok(point.every(Number.isFinite));
  switch(type){
    case 'two-points':return 1;
    case 'included-angle':return t.question.includes('Достаточно ли')?'да':1;
    case 'distinct':case 'one-end':return 'да';
    case 'in-span':case 'outside-span':return bool(f===0);
    case 'unique':case 'nonunique':return bool(a*d!==b*c);
    case 'uniqueness':return bool(t.question.includes('Совпадают ли'));
    case 'sas-correspondence':return c;
    case 'asa':return t.question.includes('AB = DE')?'да':2;
    case 'sss':return 3;
    case 'missing-leg':return Math.sqrt(b*b-a*a);
    case 'method-choice':case 'hypotenuse':return Math.hypot(a,b);
    case 'converse':return bool(a*a+b*b===c*c);
    case 'scalene-area':case 'height-crosscheck':return heron(a,b,c);
    case 'existence':return bool(a+b>c);
    case 'sin':return b/c;
    case 'cos':return a/c;
    case 'tan':return b/a;
    case 'quadrant-0':return -Math.sqrt(1-(a/b)**2);
    case 'quadrant-1':return -Math.sqrt(1-(c/d)**2);
    case 'quadrant-2':return Math.sqrt(1-(c/d)**2);
    case 'scale-counterexample':return a*b;
    case 'reflection':return [a,-b];
    case 'minimum-length':case 'opposite-halfplanes':return Math.hypot(c-a,Math.abs(b)+Math.abs(d));
    case 'minimum-location':return c*b/(b+d);
    case 'length-angle':return a*b*Math.cos(radians(c));
    case 'coordinates':return a*c+b*d;
    case 'orthogonality':return 90;
    case 'basis-coefficients':return [e/a,f/d];
    case 'impossible-sss':assert.ok(a+b<=c);return 0;
    case 'ambiguous-ssa':assert.ok(a*Math.sin(radians(c))<b&&b<a);return 2;
    case 'coincident':case 'ssa-counterexample':case 'aaa-counterexample':
    case 'translation':return 'нет';
    default:assert.fail('Missing practice assertion for '+type);
  }
}
function parser(){
  for(const [text,value] of [['(6-2)*180',720],['4*4*10000',160000],['2+3',5],['8-2',6],['2^3',8],['sqrt(9)',3],['1 2',12]]){
    const check=T.check(text,value);
    assert.equal(check.status,'format',text);
    assert.match(check.message,/Вычисли выражение до конца/);
  }
  for(const [text,value] of [['720',720],['-1/20',-.05],['−0,05',-.05],['60*pi',12*Math.PI*5],['3√2',3*Math.sqrt(2)],['6*sqrt(2)/2',3*Math.sqrt(2)],['-1; 5',[-1,5]]]){
    assert.equal(T.check(text,value).status,'correct',text);
  }
  assert.equal(T.check('1/0',1).status,'domain');
  assert.equal(T.check('1+1; 2',[2,2]).status,'format');
  assert.equal(feedback('unknown',{answer:1},5),'');
}
// The generator writes the catalog and lesson HTML. Run a full build from a
// private copy of its inputs so the test never overwrites a working lesson.
function build(){
  const temp=fs.mkdtempSync(path.join(os.tmpdir(),'mathexam-pr1-'));
  try{
    for(const file of ['tools/geometry','tools/public_navigator_preservation.py','assets/assistant/page-rollout.json',
      'learning/qr.js','learning/vendor/qrcode-generator.LICENSE.txt','geometry-course/assets','geometry-course/data',
      'geometry-course/legacy7.html','geometry-course/trainers','geometry-course/textbook/data/course.json']){
      fs.cpSync(path.join(root,file),path.join(temp,file),{recursive:true});
    }
    execFileSync('python3',['tools/geometry/build_site.py'],{cwd:temp,stdio:'inherit'});
    for(const unit of units)assert.ok(fs.statSync(path.join(temp,'geometry-course/atlas',unit.id+'.html')).size>0);
  }finally{fs.rmSync(temp,{recursive:true,force:true});}
}
for(let seed=0;seed<=100;seed++){
  for(const [bank,ids,make] of [['guided',kinds,T.task],['practice',P.ids,P.task]]){
    for(const id of ids){
      const name=bank+'/'+id;
      try{
        const t=make(id,seed);
        exercise(name,t);
        result(t.answer,bank==='guided'?guided(id,t):practice(t));
        count[bank]++;
      }catch(error){throw new Error(name+' seed='+seed+' '+error.message,{cause:error});}
    }
  }
}
assert.equal(kinds.size,63);
// Avoid replacing an ambiguous condition with a duplicate from this cycle.
for(const kind of ['length','area','parallelogram','projection','compare','shadow','vector-add']){
 const prompts=new Set(Array.from({length:35},(_,n)=>T.task(kind,n).question));
 assert.equal(prompts.size,35,kind+' repeated in the first 35 seeds');
}
assert.equal(P.ids.length,12);
assert.equal(variants.size,40);
assert.deepEqual(new Set(binary.keys()),new Set([
  'guided/congruence','guided/parallel','guided/similarity-signs','guided/vector','guided/movement',
  'practice/segments','practice/triangle-sas','practice/triangle-signs','practice/pythagoras',
  'practice/heron','practice/movement','practice/vector-basis'
]));
for(const [name,answers] of binary){
  assert.ok(answers.да&&answers.нет,name+' must have both answers');
  if(['guided/parallel','guided/similarity-signs'].includes(name))assert.ok(answers.нет>=answers.да);
}
assert.deepEqual(angles,new Set([30,45,60,120,135,150]));
assert.deepEqual(targets,new Set(['radius','diameter','side']));
assert.deepEqual(cosineCases,new Set([60,120,'cos']));
assert.deepEqual(polygons,new Set([5,6,8,10,12]));
assert.deepEqual(formats,new Set(['rational','radical','pi','coords','boolean','text']));
parser();
build();
console.log('PR1_TASKS_OK',JSON.stringify({...count,kinds:kinds.size,families:P.ids.length,variants:variants.size,binary:binary.size}));
