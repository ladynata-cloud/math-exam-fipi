'use strict';
const assert=require('node:assert/strict');
const {test}=require('node:test');
const {variations,witness}=require('../../ege-profil/masterskaya/variations.js');
const {roots,loan,logCase}=require('../../ege-profil/masterskaya/experiments.js');
const {bracketError}=require('../../ege-profil/masterskaya/progress.js');
const parser=require('../../ege-profil/shared/math-parser.js');
const {checkAnswer}=require('../../assets/profile-workshops/answer.js');

test('13 · all 42 windows agree with the unsimplified trigonometric equation',()=>{
  for(let a=-6;a<=0;a++)for(let b=1;b<=6;b++){
    const {valid,excluded,forbidden}=roots(a,b);
    for(let n=a;n<=b;n++){
      const x=n*Math.PI/3,num=Math.sin(2*x)*Math.cos(x),den=Math.sin(x);
      assert.equal(valid.includes(n),Math.abs(den)>1e-8&&Math.abs(num/den+Math.cos(x)-1)<1e-8);
      assert.equal(forbidden.includes(n),Math.abs(den)<1e-8);
      assert.equal(excluded.includes(n),Math.abs(den)<1e-8&&Math.abs(Math.cos(x)+1)<1e-8);
    }
  }
  const [domain,answer]=variations['13'].fields;
  for(let i=-12;i<0;i++){
    const x=i*Math.PI/6;
    const key=parser.parseAngleSet(i+'π/6').key;
    assert.equal(parser.parseAngleSet(domain[3]).coefficients.includes(key),Math.abs(Math.cos(x))<1e-8);
    assert.equal(parser.parseAngleSet(answer[3]).coefficients.includes(key),Math.abs(Math.cos(x))>1e-8&&
      Math.abs(Math.sin(2*x)*Math.sin(x)/Math.cos(x)+Math.sin(x)-1)<1e-8);
  }
});

test('15 · domain, change of sign and isolated double zero',()=>{
  for(let t=1;t<=4;t++)for(let x=-1.5;x<=4.5;x+=.5){
    const y=Math.log(1+(x-t)**2)/Math.log(x+1);
    assert.equal(logCase(t,x),x<=-1||!x?'undefined':y<0?'negative':y>0?'positive':'zero');
  }
  assert(parser.equal('intervals',variations['15'].fields[1][3],'{5} U (2;3)'));
  assert(!parser.equal('intervals',variations['15'].fields[1][3],'(2;3)'));
});

test('16 · 210 schedules fully repay the loan, annuities have constant instalments',()=>{
  for(let rate=5;rate<=25;rate++)for(let years=2;years<=6;years++)for(const same of [false,true]){
    const row=loan(rate,years,same);
    let due=600;
    for(const x of row){
      assert(Math.abs(x.fee-rate*due/100)<1e-9);
      assert(Math.abs(x.paid-row[0].paid+(same?x.fee-row[0].fee:0))<1e-9);
      due-=x.paid;
    }
    assert(Math.abs(due)<1e-9);
  }
});

test('14, 17–19 · independent keys, witness and equivalent exact radical endpoints',()=>{
  assert.equal(Object.keys(variations).length,11);
  for(const [key,task] of Object.entries(variations)){
    assert(task.problem.length>=2&&task.fields.length>=2&&task.solution.length>=2,key);
    for(const [,label,mode,answer,hint] of task.fields){
      assert(label&&hint,key);
      if(mode!=='witness')assert(parser.equal(mode,answer,answer),key+' '+answer);
    }
  }
  const values=id=>variations[id].fields.map(f=>parser.parseRadicalExpr(f[3]).value);
  const near=(x,y)=>assert(Math.abs(x-y)<1e-10);
  const [edge,area]=values('14/section');
  near(edge,Math.hypot(4,4));near(area,edge*Math.sqrt(edge**2-8)/2);
  const [dist,angle]=values('14/skew');
  near(dist,6);near(angle,Math.cos(Math.PI/4));
  const [leg,side]=values('17/tangent');
  near(leg,9-4);near(Math.hypot(leg,side),9+4);
  const [deg,chord]=values('17/arc');
  near(deg,(360-120)/2);near(chord,20*Math.sin(deg*Math.PI/180));
  const [slope]=values('18/circle');
  near(2*slope/Math.hypot(slope,1),1);
  assert(parser.equal('intervals',variations['18/circle'].fields[1][3],'(-1/√3;1/√3)'));
  assert(parser.equal('intervals',variations['18/symmetry'].fields[1][3],'(2;+inf)'));
  const [a,b]=values('19/digits');
  assert.equal(b-a,27);assert.equal(+String(a)[0]+a%10,11);
  assert.equal(String(a),String(b).split('').reverse().join(''));
  assert(witness('57; 1; 3; 4; 2; 5'));
  assert(!witness('57;1;1;3;4;6'));assert(!witness('56;1;2;3;4;6'));
  globalThis.ProfileMath=parser;
  try{
    const task={answer:'[2-√3;(3+√5)/2)',mistakes:{}};
    const accepted=v=>checkAnswer(task,v)[0];
    assert(accepted('[(4-2√3)/2; (6+√20)/4)'));
    assert(!accepted('[2-√3; (3+√5)/2]'));
    assert(bracketError('[2-√3; (3+√5)/2]',accepted));
    assert(!bracketError('[2+√3; (3+√5)/2]',accepted));
  }finally{delete globalThis.ProfileMath;}
});
