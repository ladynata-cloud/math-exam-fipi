// This is also the mathematics gate behind tools/ege-books-1028/generator.cjs.
// Use the givens on the page, not the generator's internal parameters, to check
// the keys. Every template must have an explicit independent check below.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import bank from '../ege-profil/exam/profile-bank.js';
import math from '../ege-profil/shared/math-parser.js';

const html=fs.readFileSync(new URL('../books/ege/profile-extra.html',import.meta.url),'utf8');
assert.match(html,/src="[^"]*\/exam\/profile-bank\.js/);
const levels=['warmup','exam','hard'];
const weights=[...Array(12).fill(1),2,3,2,2,3,4,4];
assert.deepEqual(bank.modules.map(x=>x.maxPoints),weights);
const nums=s=>(s.replace(/<[^>]*>/g,' ').replaceAll('−','-').match(/-?\d+(?:,\d+)?/g)||[]).map(n=>Number(n.replace(',','.')));
const near=(v,w)=>Math.abs(v-w)<1e-7;
const equal=(v,w)=>assert(near(v,w),v+' ≠ '+w);
const exact=s=>math.parseRadicalExpr(s).value;
const pairNodes=t=>[...t.visual.matchAll(/\((-?\d+); (-?\d+)\)/g)].map(m=>[Number(m[1]),Number(m[2])]);
function checkShort(t) {
  const [a,b,c,d,e,f,g,h]=nums(t.text);
  const y=Number(t.answer.replace(',','.'));
  assert.match(t.answer,/^-?\d+(?:[.,]\d{1,6})?$/);
  if ([1,8,11].includes(t.id)||t.family==='dot') assert.match(t.visual,/<svg .*?aria-label="/);
  if (t.trap) assert.equal(bank.grade(t,{answer:t.trap.value}).tag,t.trap.tag);
  switch(t.family) {
    case 'median':return equal(2*y,Math.hypot(a,b));
    case 'inradius':return equal(y*(a+b+Math.hypot(a,b)),a*b);
    case 'trapezoid':return equal(b*(c+y)/2,a);
    case 'arc':return equal(2*y,a);
    case 'cosine':return equal(y,(b*Math.cos(Math.PI*c/180)-a)**2+(b*Math.sin(Math.PI*c/180))**2);
    case 'vector-length':return equal(y,Math.hypot(a+c,b+d));
    case 'dot':return equal(y,(c-a)*(g-e)+(d-b)*(h-f));
    case 'orthogonal':return equal(a*(c+y*e)+b*(d+y*f),0);
    case 'cylinder':return equal(4*y,a*a*b);
    case 'corner-pyramid':return equal(6*y,a*b*c);
    case 'pour':return equal(3*y*c*c,a*a*b);
    case 'complement':return equal(b+y*a,a);
    case 'table':return equal(y*(a-1),2);
    case 'tournament':return equal(y*(a-1),a/b-1);
    case 'disjoint':return equal(y*b,b-(d-c));
    case 'backup':return equal(y,(1-a)+a*(1-b));
    case 'mixture':return equal(1e4*y,a*b+(100-a)*c);
    case 'bayes':
      assert.match(t.text,/округлите до сотых/);
      return equal(y*100,Math.round(100*a*b/(a*b+(100-a)*c)+1e-10));
    case 'power':return equal(a**(y+b),c);
    case 'extraneous': {
      const z=t.trap.value;
      assert(z+c<0 && y+c>=0);
      equal((z+c)**2,a*z+b);
      return equal(Math.sqrt(a*y+b),y+c);
    }
    case 'base':
      assert(t.trap.value+a<0 && y+a>0 && y+a!==1);
      equal((t.trap.value+a)**c,b);
      return equal(Math.log(b)/Math.log(y+a),c);
    case 'rational-power':return equal(a**(b/c),y);
    case 'double-angle':case 'reduction': {
      const angle=Math.acos(a)*(/в (III|IV) четверти/.test(t.text)?-1:1);
      return equal(y,b*(t.family==='reduction'?Math.cos(3*Math.PI/2-2*angle):Math.sin(2*angle)));
    }
    case 'slope':{
      const [[x,u],[z,v]]=pairNodes(t);
      return equal((z-x)*y,v-u);
    }
    case 'extrema-count':{
      const nodes=pairNodes(t);
      assert.equal(b,nodes.length-1);
      return equal(y,nodes.filter(([,val],i)=>i>0 && val*nodes[i-1][1]<0).length);
    }
    case 'parallel-integral':{
      const [[,u],[,v]]=pairNodes(t), x=(a-u)/(v-u);
      return equal(y,(v-u)*x*x/2+u*x);
    }
    case 'kinetic':return equal(y*y*c/a,b);
    case 'half-life':return equal(a*b**(-y/c),d);
    case 'launch':{
      const angles=Array.from({length:91-a},(_,i)=>i).filter(x=>near(c*c*Math.sin(d*(x+e)*Math.PI/180)/f,g));
      assert.equal(angles.length,2);
      return equal(y,angles.at(t.text.includes('наибольшем')?-1:0));
    }
    case 'boat':
      assert(y>d && Number.isInteger(Math.sqrt(a*a+(c-b)**2*d*d)));
      return equal(a/(y+d)+a/(y-d)+b,c);
    case 'pipes':
      assert(y>b && Number.isInteger(Math.sqrt((b-2*a)**2+4*a*b)));
      return equal(1/y+1/(y-b),1/a);
    case 'teams':return equal(1/y,(1/a+1/c-1/b)/2);
    case 'parabola':{
      const [[,u],[,v]]=pairNodes(t);
      return equal(y,u+(v-u)*a*a);
    }
    case 'translated-root':{
      const [[l,u],,[r,v]]=pairNodes(t);
      return equal(y,u+(v-u)*Math.sqrt((a-l)/(r-l)));
    }
    case 'intersection':{
      const [[,u],[,v]]=pairNodes(t), x=(y-u)/(v-u);
      assert(x>1);
      return equal(y,x*x+u);
    }
    case 'reciprocal': case 'linear-exp': case 'quadratic-exp': {
      const positive=!t.text.includes('y = −');
      assert.equal(positive,t.text.includes('наименьше'));
      const f=x=>t.family==='reciprocal'?(x*x+c)/x:
        t.family==='linear-exp'?Math.abs(c)*(x-d)*Math.exp(x-e):(x*x-c*x+d)*Math.exp(e-x);
      const sample=Array.from({length:81},(_,i)=>a+(b-a)*i/80);
      const best=sample.reduce((l,r)=>f(l)<f(r)?l:r);
      equal(y,t.text.includes('При каком')?best:(positive?1:-1)*f(best));
      assert(best>a && best<b);
      return;
    }
    default:throw Error('Unexpected short task '+t.family);
  }
}

function checkRoots(t) {
  assert.notEqual(t.solution.period,t.solution.selected);
  const shift=t.text.match(/u = x(?: − ([^.]+))?\./)[1]||'0';
  const delta=math.parseAngleSet(shift).value[0];
  const [l,r]=math.parseAngleSet(t.text.split('[').at(-1).slice(0,-2)).value;
  const interval=k=>k>=l-1e-7 && (t.family==='exp-domain'?k<r-1e-7:k<r+1e-7);
  for (const [key,inside] of [['period',x=>x>=0&&x<2],['selected',interval]]) {
    const roots=math.parseAngleSet(t.solution[key]).value;
    const found=[],bad=[];
    for(let i=-72;i<=96;i++) {
      const x=i/12;
      if (!inside(x)) continue;
      const u=Math.PI*(x-delta), c=Math.cos(u), s=Math.sin(u);
      if (t.family==='product') {if (near(s*(2*c-1),0)) found.push(x); continue;}
      const numerator=t.family==='trig-domain'?2*c*c+c-1:4**c-3*2**c+2;
      if (near(numerator,0)) (near(s,0)?bad:found).push(x);
    }
    assert.equal(roots.length,found.length);
    roots.forEach((v,i)=>equal(v,found[i]));
    if (t.family!=='product') {
      assert(bad.length);
      const extra=bad.map(x=>Math.round(x*12)+'π/12').join(';');
      const wrong=bank.grade(t,{...t.solution,[key]:t.solution[key]+';'+extra});
      assert(!wrong.isCorrect);
      assert.equal(wrong.tag,'odz_lost');
    }
  }
}

function checkSet(answer,cuts,predicate) {
  const parsed=math.parseIntervalSet(answer);
  assert(parsed.ok);
  const points=[...cuts,...parsed.value.flatMap(piece=>[piece.l.value,piece.r.value])].filter(Number.isFinite).sort((a,b)=>a-b);
  for (const x of points.flatMap((x,i)=>[x-0.01,x,x+0.01,i?(points[i-1]+x)/2:x])) {
    const belongs=parsed.value.some(({l,r,lc,rc})=>(near(x,l.value)?lc:x>l.value) && (near(x,r.value)?rc:x<r.value));
    assert.equal(belongs,predicate(x),'x = '+x+', '+answer);
  }
}

function checkLong(t) {
  const [a,b,c,d,...others]=nums(t.text);
  const s=t.solution;
  if (t.id===13) return checkRoots(t);
  if (t.id===14||t.id===17) {
    assert.equal(t.fields.length,5);
    for (const f of t.fields.slice(0,3)) {
      assert.equal(new Set(f.options.map(x=>x.value)).size,6);
      assert(f.options.some(x=>x.value===s[f.id]));
    }
    assert.equal(bank.grade(t,{answer:s.answer}).points,2);
    assert.equal(bank.grade(t,{...s,answer:''}).points,1);
    assert.equal(bank.grade(t,{...s,a:s.b}).points,2);
    const exchanged=bank.grade(t,{...s,a:s.b,b:s.a});
    const independent=['diagonals','secant'].includes(t.family);
    assert.equal(exchanged.isCorrect,independent);
    assert.equal(exchanged.points,independent?3:2);
    if (independent) assert.deepEqual(exchanged.correctIds.slice().sort(),Object.keys(s).sort());
    const y=exact(s.answer), z=exact(s.invariant);
    assert(y>0 && z>0);
    switch (t.family) {
      case 'line-plane':equal(z,Math.hypot(a,a)); return equal(y*z,b);
      case 'section':
        equal(z/(1-z),c/d);
        return equal(y,(a*a+a*a*z+(a*z)**2)*b*(1-z)/3);
      case 'skew':equal(z*b,a); return equal(1/(y*y),1/a**2+1/b**2);
      case 'diagonals':equal(z,a/b); return equal(Math.sqrt(c/y),z);
      case 'secant':equal(z,b*c); return equal(y*y+((c-b)/2)**2,a*a);
      case 'external-contact':
        equal(z*(a+b),b-a);
        return equal((2*y/(a+b))**2+(b-a)**2,(a+b)**2);
      default:throw Error(t.family);
    }
  }
  if (t.id===15) {
    assert.equal(bank.grade(t,{answer:t.partial}).points,1);
    assert.equal(bank.grade(t,{answer:'(-∞; +∞)'}).points,0);
    if (t.family==='even-root') return checkSet(s.answer,[a,b], x=>x!==b&&(x-a)**2/(x-b)>=0);
    if (t.family==='log-difference') return checkSet(s.answer,[a,b,2*b-a],x=>x>b&&Math.log2(x-a)-Math.log2(x-b)>=1-1e-9);
    assert.equal(t.family,'variable-base');
    return checkSet(s.answer,[a,b,b+1,c],x=>x>b&&x!==b+1&&(x-a)**2*Math.log(x-c)/Math.log(x-b)<=0);
  }
  if (t.id===16) {
    const total=Number(s.answer), key=Number(s.model);
    assert.equal(bank.grade(t,{model:s.model}).points,1);
    let debt=a, payments=0;
    for (let year=1; year<=b; year++) {
      const interest=debt*c/100;
      const payment=t.family==='debt'?a/b+interest:t.family==='annuity'?total:debt+interest-[d,...others][year-1];
      if (t.family==='annuity' && year===1) equal(debt+interest,key);
      if (t.family==='debt' && year===2) equal(interest,key);
      if (t.family==='schedule' && year===2) equal(payment,key);
      payments+=payment;
      debt+=interest-payment;
      if (year!==b) assert(debt>0);
    }
    equal(debt,0);
    return equal(payments,t.family==='debt'?total+a:t.family==='annuity'?total*b:total);
  }
  if (t.id===18) {
    const checks=[s.case0,s.case1,s.case2].map(exact);
    if (t.family==='positive-roots') {
      const bound=a+b*b/(4*c);
      assert.deepEqual(checks,[a,bound,1]);
      return checkSet(s.answer,[a,bound],v=>{
        const delta=b*b-4*c*(v-a);
        return v!==a&&delta>0&&[b+Math.sqrt(delta),b-Math.sqrt(delta)].every(n=>n/(2*(v-a))>0);
      });
    }
    if (t.family==='pencil') {
      const k=b/Math.sqrt(a*a-b*b);
      [-k,k,0].forEach((n,i)=>equal(n,checks[i]));
      return checkSet(s.answer,[-k,k,0],v=>!near(v,0) && a*a-(1+v*v)*(a*a-b*b)>1e-7);
    }
    assert.equal(t.family,'even-hole');
    assert.deepEqual(checks,[0,(a-b)**2,a*a]);
    return checkSet(s.answer,[0,(a-b)**2,a*a],v=>{
      if (v<0) return false;
      const squares=[...new Set([a+Math.sqrt(v),a-Math.sqrt(v)])];
      return squares.reduce((n,x)=>n+(x<0||x===b?0:x===0?1:2),0)===2;
    });
  }
  assert.equal(t.id,19);
  const x=nums(s.exampleA), z=nums(s.exampleC), peak=Number(s.answer);
  assert.equal(Math.max(...z),peak);
  assert.equal(t.fields.find(f=>f.id==='reason').options.length,5);
  assert.equal(bank.grade(t,{a:'yes',b:'no',answer:s.answer}).points,0);
  assert.equal(bank.grade(t,{...s,exampleC:'1; 2'}).points,2);
  if (t.family==='mean') {
    for (const row of [x,z]) {
      assert.equal(new Set(row).size,4);
      assert.equal(row.reduce((q,r)=>q+r),4*a);
    }
    assert.equal(Math.min(...x),b);
    assert.equal(4*a-peak,6);
    assert(bank.grade(t,{...s,exampleA:[a-3,a-2,a+2,a+3].join(';')}).isCorrect);
  } else if (t.family==='moves') {
    assert.equal(a%b,1);
    assert.equal(Math.max(...x),d);
    assert.notEqual(others[0]%b,a%b);
    assert.equal(peak,3*a-2);
    assert(bank.grade(t,{...s,exampleA:[a-2*b,a,d].join(';')}).isCorrect);
    for (const row of [x,z]) {
      assert.equal(row.reduce((q,r)=>q+r),3*a);
      assert(row.every(n=>n>0&&n%b===a%b));
    }
  } else {
    assert.equal(t.family,'progression');
    assert.equal(x[2],c);
    assert.notEqual(d%(2*b),0);
    for (const [l,m,r] of [x,z]) {
      assert(l>0&&l<m&&m<r&&l+m+r===a&&m-l===r-m&&(m-l)%b===0);
    }
    assert(z[0]<=b);
  }
}

let count=0;
const families=new Set(),distinct=[];
for (const m of bank.modules) {
  const levelsSeen=new Set();
  for (const level of levels) {
    const answers=new Set(),templates=new Set();
    for (let seed=0;seed<2000;seed++) {
      const t=m.make(level,seed);
      try {
        assert.equal(t.maxPoints,weights[t.id-1]);
        assert.doesNotMatch(JSON.stringify(t),/undefined|NaN|Infinity/);
        assert(t.hint.length>25 && t.model.length>0);
        if (seed===0) {
          assert.deepEqual(t,bank.generate(m.id,level,seed));
          assert(bank.grade(t,{}).formatError);
          if (t.id<=12) assert(bank.grade(t,{answer:'1/4'}).formatError);
          const reworded={...t,fields:t.fields.map(f=>({...f,label:'другая подпись',options:f.options?.slice().reverse()}))};
          assert(bank.grade(reworded,t.solution).isCorrect);
        }
        const check=bank.grade(t,t.solution);
        assert(check.isCorrect && check.points===t.maxPoints,check.message);
        if (m.detailed) checkLong(t);
        else checkShort(t);
        if (seed<500) answers.add(t.solution.answer??t.solution.selected);
        families.add(t.family);
        assert(!levelsSeen.has(t.family));
        templates.add(t.family);
        count++;
      } catch (error) {
        throw new Error(JSON.stringify({seed,level,id:m.id,text:t.text,key:t.solution}),{cause:error});
      }
    }
    assert(answers.size>=(m.id===14?10:8),'No variety in '+level+' #'+m.id);
    distinct.push(answers.size);
    for (const f of templates) levelsSeen.add(f);
  }
}
assert.equal(count,114000);
console.log(JSON.stringify({answersChecked:count,templates:families.size,minDistinctIn500:Math.min(...distinct)}));
