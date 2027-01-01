'use strict';
// Recompute the mathematics from the values actually displayed in this edition.
// No access to the random generator's private state. The separate CI check
// verifies every field against the grading API, including forbidden roots.
const assert = require('node:assert/strict');
const bank = require('../../ege-profil/exam/2027/bank.js');
const parser = require('../../ege-profil/shared/math-parser.js');
const nums = s=>(s.replace(/−/g,'-').replace(/-\s+/g,'-').match(/-?\d+(?:,\d+)?/g)||[]).map(v=>Number(v.replace(',','.')));
const close = (a,b)=>Math.abs(a-b)<1e-7;
const seen = Array.from({length:19},()=>new Set());

function short(t,[a,b,c,d,e,f,g,h]) {
  const pts = [...t.visual.matchAll(/\((-?\d+); (-?\d+)\)/g)].map(m=>[+m[1],+m[2]]);
  const [[x,y]=[],[u,v]=[]] = pts;
  const byX = t.text.includes('абсциссу');
  switch (t.kind) {
    case 'height': return a*b/Math.hypot(a,b);
    case 'median': return Math.hypot(a,b)/2;
    case 'inscribed': return a/2;
    case 'tangent-secant': return Math.sqrt(a*(a+b));
    case 'trapezoid-area': return (a+b)*Math.sqrt(c*c-((a-b)/2)**2)/2;
    case 'cosine-rule': return Math.sqrt(a*a+b*b-2*a*b*Math.cos(c*Math.PI/180));
    case 'bisector': return c*a*b/2*a/(a+b);
    case 'vector-sum': return Math.hypot(a+c,b+d);
    case 'vector-square': return -((c-a)**2+(d-b)**2);
    case 'scalar': return (c-a)*(g-e)+(d-b)*(h-f);
    case 'orthogonal': return -(a*c+b*d)/(a*e+b*f);
    case 'cylinder': return 2*Math.sqrt(a/b);
    case 'sphere': return a**3/6;
    case 'corner': return a*b*c/6;
    case 'pour': return a-a/b**2;
    case 'complement': return (a-b)/a;
    case 'seating': return 2/(a-1);
    case 'draw': return (a/b-1)/(a-1);
    case 'disjoint': return Array.from({length:b},(_,i)=>i+1).filter(x=>x<c||x>=d).length/b;
    case 'parallel': return (1-a)*b+(1-b)*a+(1-a)*(1-b);
    case 'total': return (a*b+(100-a)*c)/10000;
    case 'weather': return 1-(a*b+(1-a)*c);
    case 'bayes': return Math.floor(100*a*b/(a*b+c*(100-a))+.500000001)/100;
    case 'power': return Math.log(c)/Math.log(a)-b;
    case 'simple-log': return a**c-b;
    case 'squaring': return (a-2*c+Math.sqrt(a*a-4*a*c+4*b))/2;
    case 'log-base': return (1+Math.sqrt(1+4*c))/2-a;
    case 'powers': return a**(b/c)-Math.log(e)/Math.log(d);
    case 'double-angle': case 'reduction': {
      const rad = Math.acos(a)*(b>=180?-1:1);
      return t.kind==='double-angle' ? d*Math.sin(2*rad) : d*Math.cos(Math.PI/2+2*rad)+Math.log(h)/Math.log(g);
    }
    case 'tangent': return (v-y)/(u-x);
    case 'sign-changes': return pts.slice(1).filter((p,i)=>p[1]*pts[i][1]<0).length;
    case 'maxima': return pts.slice(1).filter((p,i)=>pts[i][1]>0&&p[1]<0).length;
    case 'parallel-tangent': return x+(a-y)*(u-x)/(v-y);
    case 'integral': return (u-x)*(v+y)/2;
    case 'energy': return Math.sqrt(a*c/b);
    case 'half-life': return b/Math.log2(c);
    case 'doppler': return c-a*b/d;
    case 'river': {
      const time=c-b;
      return (a+Math.sqrt(a*a+time*time*d*d))/time;
    }
    case 'alloy': return c*(2*(d-a)/(b-a)-1);
    case 'pipes': return 1/(1/a-1/b);
    case 'teams': return 2*d/(1/a+1/b+1/c);
    case 'parabola': return a*a*(v-y)+y;
    case 'hyperbola': return y+(v-y)*(1/a-1/x)/(1/u-1/x);
    case 'root-graph': return y+(v-y)*Math.sqrt(a/(u-x));
    case 'log-graph': return a*Math.log(b+1-x)/Math.log(u+1-x);
    case 'exponential': return (v-y+1)**a+y-1;
    case 'intersection': return ((v-y)/(u-x))**2-1;
    case 'cubic': case 'exp-min': case 'exp-square': case 'log-max': case 'ratio-min': {
      const fn={
        'ratio-min':x=>(x*x+a)/x,
        'log-max':x=>Math.log(x+a)-x+b,
        'cubic':x=>x*x*(a-x)+b,
        'exp-min':x=>a*(x+b)*Math.exp(x+c),
        'exp-square':x=>a*((x+b)**2+c)*Math.exp(d-x)
      }[t.kind];
      const [l,r] = t.kind==='cubic' ? [c,d] : t.kind==='exp-min' ? [0,30] :
        t.kind==='ratio-min' ? [.5,30] : t.kind==='log-max' ? [.5-a,20] : [e,f];
      const minimum=['exp-min','ratio-min'].includes(t.kind);
      let best=l;
      for(let x=l;x<=r;x+=.5) if (minimum?fn(x)<fn(best):fn(x)>fn(best)) best=x;
      return byX ? best : fn(best);
    }
    default: throw new Error(t.kind);
  }
}

function long(t,[a,b,c,d,e]) {
  const data=Object.fromEntries(t.fields.map(f=>[f.id,f.answer]));
  const value=id=>parser.parseRadicalExpr(data[id]).value;
  const final=value('final'), ratio=value('model');
  const intervals=parser.parseIntervalSet(data.set).intervals;
  const contains=x=>intervals.some(s=>(x>s.l.value||s.lc&&x===s.l.value)&&(x<s.r.value||s.rc&&x===s.r.value));
  switch(t.no){
    case 13: {
      const numbers=s=>parser.parseAngleSet(s).coefficients.map(v=>v.split('/').map(Number).reduce((a,b)=>a/b));
      const shift=numbers(t.text.match(/x − (.+?)\./)[1])[0];
      const [_,expression,left,right,end]=t.text.match(/уравнение (.+?)\. Отберите корни на \[(.+?); (.+?)(\]|\))\./);
      const fn=expression.includes(' / cos t')||expression.startsWith('cos t ·') ? 'sin' : 'cos';
      const den=fn==='cos'?'sin':'cos';
      const positive=expression.includes(' − 1) = 0')||expression.includes(' + '+fn+' t = 1')||expression.includes(' − 1/4)');
      const sign=positive?1:-1;
      const bounds=[Math.round(numbers(left)[0]*12),Math.round(numbers(right)[0]*12)+Number(end===']')];
      for (const [field,l,r] of [['base',0,24],['selected',...bounds]]) {
        const actual=numbers(data[field]);
        const roots=[];
        for (let i=l;i<r;i++) {
          const x=i/12, angle=(x-shift)*Math.PI;
          const value=Math[fn](angle), divisor=Math[den](angle);
          const match=t.kind==='factors'?close(divisor*(2*value-sign),0):!close(divisor,0)&&close(value,sign/2);
          if(match) roots.push(i);
        }
        assert.deepEqual(actual.map(x=>Math.round(x*12)),roots);
        assert(actual.every((x,i)=>close(x,roots[i]/12)));
      }
      return;
    }
    case 14:
      if(t.kind==='prism') assert(close(ratio,a/Math.hypot(a,b))&&close(final,b/a));
      if(t.kind==='section') assert(close(ratio,b/a)&&close(final,b/Math.sqrt(3)));
      if(t.kind==='skew') assert(close(ratio,b/a)&&close(final,Math.sqrt(c*c-b*b)));
      return;
    case 15:
      for(let i=-12;i<100;i++) {
        const x=i/2;
        const match=t.kind==='power-inequality'?c**x+d!==0&&(a**x+b)/(c**x+d)<=0:
          t.kind==='even-zero'?x+b!==0&&(x+a)**2/(x+b)>=0:
          t.kind==='log-difference'?x+d>0&&(x+b)/(x+d)>=2:
          x+a>0&&x+a!==1&&Math.log((x+b)**2+1)/Math.log(x+a)<=0;
        assert.equal(contains(x),match,'x='+x);
      }
      return;
    case 16: {
      let debt=a, paid=0;
      if (t.kind==='annuity') {
        assert(close(ratio,a*(1+b/100)));
        const years=t.text.includes('четырьмя')?4:3;
        for(let i=0;i<years;i++) {
          assert(debt>0);
          debt=debt*(1+b/100)-final;
        }
        assert(close(debt,0));
      } else {
        const linear=t.kind==='linear';
        const schedule=linear ? Array.from({length:b},(_,i)=>a*(b-1-i)/b) : [c,d,e,0].map(v=>a*v/100);
        schedule.forEach((target,i)=>{
          const due=debt*(1+(linear?c:b)/100);
          if(linear && i===1) assert(close(ratio,due-debt));
          if(!linear && i===2) assert(close(ratio,due-target));
          paid+=due-target;
          debt=target;
        });
        assert(close(final,linear?paid-a:paid));
      }
      return;
    }
    case 17:
      if(t.kind==='trapezoid') assert(close(ratio,a/b)&&close(final,c*a/b));
      if(t.kind==='secant') assert(close(ratio,a/(a+b))&&close(final**2,a*(a+b)));
      if(t.kind==='two-circles') assert(close(ratio,(a-b)/(a+b))&&close(final**2,4*a*b));
      return;
    case 18: {
      const first=value('first'), second=value('second');
      if(t.kind==='quadratic') assert(first===0&&second===a*a/4);
      if(t.kind==='circle') assert(close(first,-Math.sqrt(b/(a-b)))&&first===-second);
      if(t.kind==='even-hole') assert(first===a*a&&second===(a-b)**2);
      for(const p of [0,first,second,first/2,second/2,(first+second)/2,first+1,second+1]) {
        const valid=t.kind==='quadratic'?p>0&&a*a>4*p:
          t.kind==='circle'?a*p*p<b*(1+p*p):
          p>0&&Math.sqrt(p)<-a&&p!==(a-b)**2;
        assert.equal(contains(p),valid);
      }
      return;
    }
    case 19: {
      const [r,mod,sum,other,limit]=t.kind==='odd'?[1,2,a*3,b,c]:t.kind==='board'?[1,a,b,c,d]:[a,b,c,d,e];
      const valid=(triple,total)=>new Set(triple).size===3 && triple.every(x=>x>0&&x%mod===r) &&
        triple.reduce((s,v)=>s+v)===total;
      const witness=nums(data.c), first=nums(data.a);
      assert(valid(first,sum)&&t.verifyWitnessA(first));
      assert((other-3*r)%mod!==0 && +data.mod===mod);
      assert.equal(data.possible,'yes');
      assert.equal(data.next,'no');
      // Enumerate all distinct triples compatible with the bound in part (c).
      let best=0;
      for(let i=r;3*i<=limit;i+=mod) for(let j=i+mod;i+2*j<limit;j+=mod)
        for(let z=j+mod;i+j+z<=limit;z+=mod)
          if(t.kind==='residue-bound'||i+j+z===limit) best=Math.max(z,best);
      const attained=witness.reduce((s,v)=>s+v);
      assert(attained!==sum && attained<=limit && valid(witness,attained));
      if(t.kind!=='residue-bound') assert.equal(attained,limit);
      assert.equal(Math.max(...witness),best);
      assert(t.verifyWitnessC(best,witness));
      assert(!t.verifyWitnessA(witness)&&!t.verifyWitnessC(best,first));
      assert.equal(best,value('max'));
      return;
    }
    default: throw new Error(t.kind);
  }
}

let count=0;
for(let seed=0;seed<2000;seed++) for(let n=1;n<=19;n++) for(const level of bank.levels) {
  const t=bank.generate(n,level,seed);
  const vals=nums(t.text.replace(/<\/?(?:sub|sup)>/g,' '));
  if(seed<100) seen[n-1].add(t.text+' '+(t.visual||''));
  try {
    if(n<=12) assert(close(short(t,vals),Number(t.answer.replace(',','.'))));
    else long(t,vals);
  } catch(cause) {
    throw new Error(JSON.stringify({seed,n,level,text:t.text,vals,key:t.answer}),{cause});
  }
  count++;
}
assert.equal(count,114000);
assert(seen.every(s=>s.size>=8));
console.log(JSON.stringify({answersChecked:count,distinctPromptsByNumber:seen.map(s=>s.size)}));
