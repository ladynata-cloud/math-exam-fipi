'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const {lessons} = require('./content/full_data.json');
const Core = global.VPRCore = require('./core.js');
global.VPRPracticeData = require('./practice-data.js');
require('./practice.js');
const Practice = global.VPRPractice;

// Use the numbers in the learner's prompt, independently of answer, oracle and solution.
function numbers(prompt) {
  return prompt.replace(/(\d)[\s\u202f](?=\d{3}\b)/g, '$1')
    .match(/\d+(?:,\d+)?/g).map(s => Number(s.replace(',', '.')));
}
const percent = (n,p) => n*p/100;
const cmPerKm = 100*1000;
const library = (n,p) => [[p/100,percent(n,p)], [p===15 ? p/10 : p,percent(n,100-p)]];
const increase = (n,p,q) => {
  const raised = percent(n,100+p);
  return [[raised,percent(raised,100-q)], [percent(n,p),percent(n,100+p-q)]];
};
const decrease = (n,p,q) => {
  const lower = percent(n,100-p);
  return [[lower,percent(lower,100+q)], [percent(n,p),percent(n,100-p+q)]];
};
const mixture = (n,p,w) => [percent(n,p),n+w,n*p/(n+w)];
const change = (n,p,q) => {
  const [raised,final] = increase(n,p,q)[0];
  return [raised,final,(final-n)*100/n];
};

// Each pair gives the step results and the particular misconception diagnosed at each step.
const solve = {
  'g5-parts': [
    (a,b,n) => [[n/b,n*a/b], [b,n/b]],
    (n,a,b) => [[n/b,n*a/b], [b,n*(b-a)/b]],
    (a,b,n) => [[n/a,n*b/a], [n/b,n*b]],
    (a,b,n) => [[n/a,n*b/a,n*(b-a)/a], [n/b,n*b,n*b/a]],
    (a,b,n,c,d) => {
      const sold = n*a/b, left = n-sold;
      return [[sold,left,left*c/d,left*(d-c)/d], [n/b,sold,n*c/d,sold+left*c/d]];
    },
    (a,b,n,c,d) => [[n/a,n*b/a,n*b*(d-c)/(a*d)], [a,n,n*b*c/(a*d)]]
  ],
  'g6-ratio': [
    (a,b,n) => [[a+b,n/(a+b),n*b/(a+b)], [b,n/b,n*a/(a+b)]],
    (a,n,b) => [[n/a,n*b/a], [n*a,n+b-a]],
    (a,scale,cm) => [[scale/a,cm*scale/a,cm*scale/(a*cmPerKm)],
                      [scale/cmPerKm,cm*scale/10,cm*scale/100]],
    (a,n,b) => [[n/a,n*b/a], [n/b,n+b-a]],
    (hours,machines) => [[3*hours,3*hours/machines], [hours,3*hours]], // Три станка
    (a,b,n) => [[b-a,n/(b-a),n*(a+b)/(b-a)], [a+b,n/(a+b),n*b/(b-a)]]
  ],
  'g6-percent': [
    (p,n) => [[n/100,percent(n,p)], [n/10,p]],
    (n,p) => [[p/100,percent(n,p)], [p/10,p]],
    (p,n) => [[n/p,n*100/p], [n/100,n*p]],
    (n,p) => [[percent(n,p),percent(n,100-p)], [p,percent(n,p)]],
    (n,p,q) => {
      const raised = percent(n,100+p);
      return [[raised,percent(raised,q),percent(raised,100-q)], [percent(n,p),percent(n,q),n]];
    },
    (n,p,q) => {
      const sold = percent(n,p), left = n-sold;
      return [[sold,left,percent(left,q),percent(left,100-q)], [p,sold,percent(n,q),left-percent(n,q)]];
    }
  ],
  'g7-percent': [
    library, library,
    (n,p) => [[n/p,n*100/p], [n/100,percent(n,p)]],
    (n,p) => [[n/p,n*100/p], [n/100,n*(100-p)/p]],
    increase, increase
  ],
  'g8-percent': [
    decrease, decrease,
    (n,p,w) => [mixture(n,p,w), [percent(n+w,p),percent(n,p)+w,percent(n,p)/(n+w)]],
    (n,p,w) => [mixture(n,p,w), [percent(n+w,p),n+percent(n,p)+w,p]],
    (a,b) => [[b-a,(b-a)*100/a], [a-b,b*100/a]],
    (a,b) => [[a-b,(a-b)*100/a], [b-a,(b-a)*100/a]]
  ],
  'g10-percent': [
    (n,p) => [[percent(n,p),percent(n,100-p)], [n/100,percent(n,100+p)]],
    (n,p) => [[percent(n,p),percent(n,100-p)], [p,percent(n,p)]],
    (p,n) => [[100-p,n*100/(100-p)], [p,percent(n,100+p)]],
    (p,n) => [[100-p,n*100/(100-p)], [(100-p)/100,percent(n,100+p)]],
    (n,p,q) => [change(n,p,q), [percent(n,p),n,Math.abs(change(n,p,q)[2])]],
    (n,p,q) => [change(n,p,q), [percent(n,p),percent(n,100+p-q),p-q]]
  ]
};

// Result and two plausible errors. The fractions 3/5 and 4/5 and the four
// machines in the first, fourth and seventh mini are written out in words.
const retry = {
  'g5-parts-3': n => [n*5/3,n/3,n*2/3],
  'g5-parts-4': (a,b,n) => [n*(b-a)/a,n*b/a,n/a],
  'g5-parts-5': (n,a,b,c,d) => [n*(b-a)*(d-c)/(b*d),n-n*a/b-n*c/d,n*(b-a)*c/(b*d)],
  'g5-parts-6': (n,a,b) => [n*5*(b-a)/(4*b),n*5*a/(4*b),n*(b-a)/b],
  'g6-ratio-1': (a,b,n) => [n*b/(a+b),n/(a+b),a+b],
  'g6-ratio-3': (a,s,d) => [d*s/(a*cmPerKm),d*s/(a*100),s/(a*cmPerKm)],
  'g6-ratio-5': (t,m) => [t*4/m,t*m/4,t*4],
  'g6-ratio-6': (a,b,n) => [n*(a+b)/(b-a),n/(b-a),n*b/(b-a)],
  'g6-percent-3': (p,n) => [n*100/p,n/p,percent(n,p)],
  'g6-percent-4': (n,p) => [percent(n,100-p),percent(n,p),percent(n,100+p)],
  'g6-percent-5': (n,p,q) => [percent(percent(n,100+p),100-q),n,percent(percent(n,100+p),q)],
  'g6-percent-6': (n,p,q) => {
    const left = percent(percent(n,100-p),100-q);
    return [left,percent(n,100-p-q),n-left];
  },
  'g7-percent-3': (n,p) => [n*100/p,n/p,n*(100-p)/p],
  'g7-percent-4': (n,p) => [n*100/p,n/p,n*(100-p)/p],
  'g8-percent-5': (a,b) => [(b-a)*100/a,b-a,b*100/a],
  'g8-percent-6': (a,b) => [(a-b)*100/a,a-b,b*100/a]
};

// Step index, correct choice by meaning (independent of button order) and
// [whole, highlighted part, optional number of equal divisions] on a common scale.
const guides = {
  'g5-parts': [
    [0,'Сколько в одной доле',[4,1,4]],
    [1,'Две доли',[5,2,5]],
    [0,'Двум',[3,2,3]],
    [0,'Разделить 24 на 3',[8,3,8]],
    [2,'Оставшиеся 60',[84,60],[60,60/3,3]],
    [2,'В светлой части',[4,3,4]]
  ],
  'g6-ratio': [
    [1,'Все пять',[5,2,5]],
    [0,'Разделить на 4',[4,1,4]],
    [2,'Один километр',[1000/100,1,10]],
    [1,'Крупа на одну порцию',[6,6,6],[10,6,10]],
    [1,'Уменьшится',[24,24/3,3],[24,24/4,4]],
    [1,'Только двум лишним',[3,3,3],[5,3,5]]
  ],
  'g6-percent': [
    [1,'Умножить 3,5 на 20',[100,20]],
    [1,'Ко всему классу',[100,40,10]],
    [0,'К выделенным 15%',[100,15]],
    [1,'Светлый остаток',[100,25,4]],
    [1,'От 1200 ₽',[1000,1000/5,5],[1200,1200/5,5]],
    [2,'156 тетрадей',[240,156],[156,156/4,4]]
  ],
  'g7-percent': [
    [1,'Справочники',[100,15]],
    [1,'Справочники',[100,20]],
    [0,'36 : 30',[100,30]],
    [0,'42 : 35',[100,35]],
    [1,'1500 ₽',[1200,1200],[1500,1500/5]],
    [1,'2200 ₽',[2000,2000],[2200,2200/10]]
  ],
  'g8-percent': [
    [1,'1200 ₽',[1500,1200],[1200,1200/10]],
    [1,'1800 ₽',[2400,1800],[1800,1800/5]],
    [2,'300 г раствора',[200,30],[200+100,30]],
    [2,'500 г раствора',[300,60],[300+200,60]],
    [1,'800 ₽',[800,800],[920,800]],
    [1,'1200 ₽',[1200,1020],[1020,1020]]
  ],
  'g10-percent': [
    [1,'Светлая часть',[100,15]],
    [1,'Светлая часть',[100,25]],
    [1,'Разделить на 0,80',[100,100-20]],
    [1,'Разделить на 0,85',[100,100-15]],
    [2,'1000 ₽',[1000,990],[1100,990],[990,990]],
    [2,'2000 ₽',[2000,1800],[2400,1800],[1800,1800]]
  ]
};

const input = n => String(n).replace('.', ',');
const all = Object.keys(solve).map(id => lessons.find(lesson => lesson.id===id));
function checkMistake(mistake, expected, final, id) {
  assert.equal(mistake.value, expected, id);
  assert.match(mistake.message, /[а-яё]{3}/i, id);
  assert.deepEqual(Core.judge(final,input(expected)),{valid:true,correct:false},id);
}

test('36 quantity tasks: 86 independently recomputed steps and valid, incorrect diagnostic answers', () => {
  let count = 0;
  for (const lesson of all) {
    const methods = solve[lesson.id];
    assert.deepEqual(lesson.tasks.map(t=>t.id), methods.map((_,i)=>lesson.id+'-'+(i+1)));
    lesson.tasks.forEach(({id,prompt,steps},i) => {
      const [answers,errors] = methods[i](...numbers(prompt));
      assert.equal(steps.length,answers.length,id);
      assert.equal(steps.length,errors.length,id);
      steps.forEach(({answer,hint,mistake},j) => {
        const label = id+' step '+(j+1);
        assert.equal(answer.value,answers[j],label);
        assert.deepEqual(Core.judge(answer,input(answers[j])),{valid:true,correct:true},label);
        checkMistake(mistake,errors[j],steps.at(-1).answer,label);
        assert.deepEqual(Core.judge(answer,input(errors[j])),{valid:true,correct:false},label);
        assert.match(hint,/[а-яё]{3}/i,label);
        assert.notEqual(hint,mistake.message,label);
        count++;
      });
    });
  }
  assert.equal(count,86);
});

test('36 quantity guides: correct question step, choice, scale, parts and divisions', () => {
  let count = 0;
  for (const lesson of all) {
    lesson.tasks.forEach(({id,steps},i) => {
      const [at,expected,...bars] = guides[lesson.id][i];
      assert.deepEqual(steps.flatMap((s,j)=>s.quantityGuide?[j]:[]),[at],id);
      const {choices,question,correct,bars:actual} = steps[at].quantityGuide;
      assert.match(question,/\?$/,id);
      assert.ok(correct===0 || correct===1,id);
      assert.equal(choices.length,2,id);
      assert.equal(choices[correct].text,expected,id);
      for (const key of ['text','reply']) {
        for (const choice of choices) assert.match(choice[key],/\S/,id);
        assert.notEqual(choices[0][key],choices[1][key],id);
      }
      assert.equal(actual.length,bars.length,id);
      actual.forEach(({label,extent,part,units},j) => {
        assert.match(label,/\S/,id);
        const divisions = units===true ? extent : units;
        const [whole,filled,cuts] = bars[j];
        assert.deepEqual([extent,part,divisions],[whole,filled,cuts],id);
        assert.ok(part>0 && part<=extent,id);
        if (cuts) assert.ok(Number.isInteger(part*cuts/extent),id);
      });
      count++;
    });
  }
  assert.equal(count,36);
});

test('16 independent minis, 32 diagnosed errors and no carry-over of old answers into any retry', () => {
  let minis = 0, mistakes = 0;
  for (const lesson of all) for (const {id,prompt,steps,retryMistakes} of lesson.tasks) {
    const row = Practice.group(id);
    assert.ok(row,id);
    const final = steps.at(-1).answer;
    if (!retry[id]) {
      assert.equal(row.prompt,undefined,id);
      assert.equal(retryMistakes,undefined,id);
      const peers = lesson.tasks.filter(t => t.id!==id && Practice.group(t.id)===row);
      assert.equal(peers.length,1,id);
      assert.notDeepEqual(numbers(peers[0].prompt),numbers(prompt),id);
      assert.deepEqual(Core.judge(peers[0].steps.at(-1).answer,input(final.value)),
                       {valid:true,correct:false},id);
      continue;
    }
    const data = numbers(row.prompt);
    assert.notDeepEqual(data,numbers(prompt),id);
    const [expected,...errors] = retry[id](...data);
    assert.deepEqual(Practice.judge(row.answer,input(expected)),{valid:true,correct:true},id);
    assert.deepEqual(Practice.judge(row.answer,input(final.value)),{valid:true,correct:false},id);
    assert.deepEqual(Core.judge(final,input(expected)),{valid:true,correct:false},id);
    assert.equal(retryMistakes.length,2,id);
    assert.notEqual(errors[0],errors[1],id);
    assert.notEqual(retryMistakes[0].message,retryMistakes[1].message,id);
    retryMistakes.forEach((mistake,j) => {
      checkMistake(mistake,errors[j],final,id);
      assert.deepEqual(Practice.judge(row.answer,input(errors[j])),{valid:true,correct:false},id);
      mistakes++;
    });
    minis++;
  }
  assert.equal(minis,16);
  assert.equal(mistakes,32);
});
