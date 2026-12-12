'use strict';
// Recompute final answers from the rendered exercise data. This is a seeded
// regression (some exercises repeat), not a review of the text of the proofs.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const src = fs.readFileSync(path.join(__dirname, '../../books/ege/profile-extra.html'), 'utf8');
const from = src.indexOf('function mulberry32');
const to = src.indexOf('/* Хранилище отработки');
assert(from >= 0 && to > from, 'Locate the standalone generator before its UI and storage code');
const bank = vm.runInNewContext(src.slice(from, to) + ';({modules,bankSeed})', Object.create(null));
assert.equal(bank.modules.length, 19);

const numbers = s => (s.match(/-?\d+(?:,\d+)?/gu) || []).map(x=>Number(x.replace(',', '.')));
const close = (u,v) => Math.abs(u-v)<1e-8;
const compact = s => s.replace(/(?<=\d)\s(?=\d)/g, '');
function verifyBank(bank, source) {
const seen = Array.from({length:19},()=>new Set());
const families = new Set();

function checkParameter(text, vals, answer, values) {
  if (text.includes('не имеет корней')) {
    families.add('none');
    const [a,b,c,d]=vals, p=values[0];
    assert(a*p===b && c*p!==d);
  } else if (text.includes('бесконечно много')) {
    families.add('infinite');
    const [square,a]=vals, p=values[0];
    assert(a+p===0 && square===p*p);
  } else if (text.includes('ровно один действительный')) {
    families.add('tangent');
    const c=vals.at(-2);
    const roots=answer.split(';').map(x=>{
      if(!x.includes('√')) return numbers(x)[0];
      return (1+(x.includes('-')?-1:1)*Math.sqrt(Number(x.match(/√(\d+)/)[1])))/2;
    });
    assert(roots.length===2 && roots[0]!==roots[1] && roots.every(x=>close(x*x-x-c,0)));
  } else if (text.includes('сумма корней')) {
    families.add('sum');
    const a=values[0], square=vals[0];
    assert(a<0 && a*a===square);
  } else if (text.includes('разные стороны')) {
    families.add('sides');
    const [k,k2,,m]=vals;
    assert(k===k2 && k>m && values[0]===m && answer.includes('(-∞;') && answer.endsWith(').'));
  } else if (text.includes('ровно один корень')) {
    families.add('rational');
    const m=vals[0];
    assert.deepEqual(values,[-m,0,m]);
  } else if (text.includes('ровно два корня')) {
    families.add('absolute');
    const offset=text.split('|')[2].split('=')[0].replaceAll(' ','')||'0';
    assert(values[0]===Number(offset) && answer.includes('+∞)') && answer.includes('('));
  } else if (text.includes('отрезком длины')) {
    families.add('range');
    assert(values[0]>0 && values[0]**2===vals.at(-1));
  } else throw new Error('Unknown parameter problem');
}

function shortAnswer(id, task, text, vals) {
  switch(id) {
    case 1: return Math.hypot(...vals)/2;
    case 2: return vals[0]*vals[2]+vals[1]*vals[3];
    case 3: return 3*vals[0]**2;
    case 4: {
      const [num,den]=task.exactAnswer.split('/').map(Number);
      assert(den>0 && num*vals[0]===den*vals[1]);
      return vals[1]/vals[0];
    }
    case 5: return 2*vals[0]-2*vals[0]**2;
    case 6: return Math.log(vals[2])/Math.log(vals[0])-vals[1];
    case 7: return Math.log(vals[1]/vals[3])/Math.log(vals[0]);
    case 8: return 2*vals[0]*vals[2]+(text.includes('² -')?-1:1)*vals[1];
    case 9: return vals.reduce((a,b)=>a*b,1);
    case 10: return (vals[0]+vals[1])*vals[2];
    case 11: {
      const points=[...task.visual.matchAll(/\((-?\d+), (-?\d+)\)/g)].map(x=>+x[2]);
      assert.equal(points.length,7);
      return Math.max(...points);
    }
    case 12: {
      const c=text.split('²')[0].match(/x\s*([+-])\s*(\d+)/);
      const h=c?(c[1]==='+'?-1:1)*+c[2]:0;
      const k=vals.at(-3)*(text.includes('² -')?-1:1);
      const lo=vals.at(-2), hi=vals.at(-1);
      // These quadratics have integer vertices. Include both ends of the interval.
      return Math.min(...Array.from({length:hi-lo+1},(_,j)=>(lo+j-h)**2+k));
    }
    default: throw new Error('Unexpected short answer');
  }
}

function longAnswer(id, task, text, vals) {
  assert(task.answerLine && task.model.length>=2);
  const answer=compact(task.answerLine.replace(/−/g,'-'));
  const values=numbers(answer);
  switch(id){
    case 13: {
      const a=vals[2], b=vals.at(-2);
      assert(a*a>4*b && values.length===2 && values[0]!==values[1]);
      assert(values.every(x=>(2**x)**2-a*2**x+b===0));
      break;
    }
    case 14:
      assert(close(values[0],180*Math.atan2(vals[1]*Math.SQRT2,Math.hypot(vals[0],vals[0]))/Math.PI));
      break;
    case 15: {
      const [num,den]=text.split('неравенство ')[1].split(' ≥')[0].split('/');
      const f=(s,x)=>x+(s.includes(' + ')?1:-1)*Number(s.match(/\d+/)?.[0]||'0');
      assert.match(answer,/\(-∞; -?\d+\] ∪ \(-?\d+; \+∞\)/);
      // The generated critical points are integers in [-5,7]. Check each one,
      // both tails, and the signs on both sides of every such point.
      for(let j=-14;j<=16;j++){
        const x=j/2;
        assert.equal(Boolean(f(den,x) && f(num,x)/f(den,x)>=0), x<=values[0] || x>values[1]);
      }
      break;
    }
    case 16: {
      const [principal,years,rate]=numbers(compact(text));
      assert.equal(200*values[0],principal*(200+(years+1)*rate));
      break;
    }
    case 17:
      assert(values[0]>0 && values[0]**2===vals[0]*vals[1]);
      break;
    case 18: checkParameter(text,vals,answer,values); break;
    case 19: {
      const [d,c,shift]=vals;
      assert(d===shift && c+shift>0);
      // Beyond d + (c + shift), the fraction is strictly between one and two.
      const roots=Array.from({length:c+shift},(_,i)=>i+d+1).filter(n=>(n+c)%(n-shift)===0);
      assert.deepEqual(roots,values);
      break;
    }
    default: throw new Error('Unexpected written task');
  }
}

let count=0;
for(let seed=0;seed<2000;seed++){
  bank.bankSeed(seed);
  for(const module of bank.modules){
    const task=module.make();
    const text=task.text.replace(/<[^>]*>/g,' ').replace(/−/g,'-').replace(/\s+/g,' ');
    seen[module.id-1].add(text+' '+(task.visual||''));
    try{
      assert(!/NaN|undefined|Infinity/.test(JSON.stringify(task)));
      assert.equal(module.detailed,module.id>12);
      if(module.detailed) longAnswer(module.id,task,text,numbers(text));
      else assert(close(shortAnswer(module.id,task,text,numbers(text)),task.answer));
    }catch(e){
      throw new Error('seed '+seed+', №'+module.id+' '+text,{cause:e});
    }
    count++;
  }
}
assert.equal(count,38000);
assert.equal(families.size,8);
assert(seen.every(s=>s.size>=2));
console.log(JSON.stringify({source,answersChecked:count,distinctPromptsByNumber:seen.map(s=>s.size),parameterFamilies:families.size}));
}

verifyBank(bank, 'profile-extra.html');
verifyBank(require('../../ege-profil/exam/bank.js'), 'exam/bank.js');
