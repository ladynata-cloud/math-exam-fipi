'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const {checkAnswer} = require('../../assets/profile-workshops/answer.js');
const {quick} = require('../../assets/profile-workshops/quick-data.js');
const {lesson:{bridge}} = require('../../assets/profile-workshops/18.js');
const {transfer} = require('../../ege-profil/masterskaya/transfer.js');
const card = code => transfer[18].find(t => t.code === code);

function verify(task, accepted, rejected) {
  for (const input of accepted) assert.equal(checkAnswer(task,input)[0],true,input);
  for (const input of rejected) assert.equal(checkAnswer(task,input)[0],false,input);
}

test('№ 18 · distinguish a number, a finite set and a bounded interval', () => {
  const {lesson: roots} = require('../../assets/profile-workshops/18-roots.js');
  const {lesson: symmetry} = require('../../assets/profile-workshops/18-symmetry.js');
  const {problems} = require('../../assets/profile-workshops/problems/18.js');
  verify(roots.transfer,
    ['а ∈ [4/2;8/2)', '8/2 > a ⩾ −4/−2'],
    ['а = [4/2;8/2)', 'a = 2 ≤ a < 4', '[2;3) ∪ [3;4)', '[4/2;8/0)']);
  assert.match(checkAnswer(roots.transfer,'a = [2;4)')[1], /∈/);
  verify(symmetry.transfer,['а = 10/2', 'a ∈ {5;10/2}'], ['а ∈ 5','{±5}']);
  verify(problems.find(p=>p.method==='domain'), ['а ∈ {±10/2;±9,0}'], ['±5;±9;0','±5;±9/0']);
});

test('№ 18 · integer endpoints, unambiguous separators and membership', () => {
  verify(quick[18],
    ['а ∈ [002; +006)', '[2.0, 6.0)', '[2,0;6,00)', '[+2,+6)', '2.0 <= a < 06', '6,00 > а ⩾ +02.000'],
    ['[2,0,6,0)', '[2,6;0)', '[2,0;6,01)', '[2.1,6)', '[2;6,01)', '[2;6.0000000000000001)',
     'а = [2; 6)', '[2,6]', '2 < a ≤ 6', '2 ≤ a > 6', 'a ∈ 2 ≤ a < 6', '[+ +2;6)', '[2;6) ∪ [6;7)']);
  assert.deepEqual(checkAnswer(quick[18],'[02.0;+06]'),[false,quick[18].mistakes['[2;6]']]);
});

test('К-42 · match the entire radical before comparing either bound', () => {
  verify(bridge,
    ['[3;2.00+√3)', '[3;√3+2.00)', '[3;2,0 + sqrt(03))', 'a ∈ [3; 02 + √(3,0))',
     '3 ≤ а < 2 + sqrt ( 3 )', '√(3) + 02 > a >= +03', '3 ≤ a < √3,0 + 2'],
    ['[3;2+sqrt(3).0)', '[3;2+√(3),00)', '3 ≤ a < 2 + sqrt(3) , 0', '[3;2+sqrt(3)0)',
     '[3;2+sqrt(3)', '[3;2+√3))', '[3;2++√3)', '[3;2+√3.01)', '[3;2+√(3.01))',
     '[3;2,1+√3)', '[3;2+√3]', '[3;3.7320508075688772)', '3 ≤ a < 2 + sqrt(3) + 0']);
  assert.deepEqual(checkAnswer(bridge,'(3;√(3)+2,0)'),[false,bridge.mistakes['(3;2+√3)']]);
});

test('К-39 and К-71 · a shared endpoint must belong to at least one piece', () => {
  for (const [code,lo,hi,start] of [['К-39',2,5,'['],['К-71',4,8,'(']]) {
    const t = card(code);
    for (let mid=lo+1;mid<hi;mid++) {
      for (const left of ['[','(']) for (const right of [']',')'])
      for (const stop of [']',')']) for (const resume of ['[','(']) {
        const a=left+lo+';'+mid+stop, b=resume+mid+';'+hi+right;
        const expected = left===start && right===']' && (stop===']'||resume==='[');
        for (const input of [a+' ∪ '+b,'а ∈ '+b+'∪'+a])
          assert.equal(checkAnswer(t,input)[0],expected,code+' '+input);
      }
    }
  }
  verify(card('К-71'),
    ['(8/2;16/2]', '12/3 < a ≤ 16/2', '(4;6] ∪ (6;8]', '(6,0;8,00] ∪ (+4;06]', '(4,6) ∪ [6,8]',
     '(4;6.5] ∪ (6.5;8]', '(4;6] ∪ (5;8]', '[6,5;8] ∪ (4;13/2)', '(4;8) ∪ [8;8]',
     '(4;8] ∪ [6;7)', '(4;6,5000000000000001) ∪ (13/2;8]', '(4;8) ∪ (4;8]'],
    ['(4;6) ∪ (6;8]', '(4;6) ∪ (7;8]', '(4;6,5) ∪ (13/2;8]', '(4;6] ∪ (6;8] ∪ (8;9]',
     'a=(4;6] ∪ (6;8]', '(4;6] ∪ а∈(6;8]', '(4;9] ∪ (9;8]', '(4;6.5] ∪ (6.5000000000000001;8]',
     '(4;6] ∪ (6;8] + 1', '(4;6] ∪ ', '(4;6] ∩ (6;8]', '(4;6] ∪ (6;8,0001]']);
  verify(card('К-39'),['[2;3) ∪ [3;5]'],['[2;3) ∪ (3;5]','[2;3] ∪ (3;5)']);
  verify(quick[18],[],['[2;4) ∪ [4;6)']);
});

test('Exact fractions and ratio notation only where the question asks for a ratio', () => {
  verify(quick[17].step,
    ['2:5','2 ∶ 5','+ 02 / +05','−2/−5','2.0 / 5,00','0,40','6⁄15'],
    ['2:0','2:5:1','0/0','2/-5','2/5.0001','0,40000000000000001','2/00,00','2:5/1','2 0/50']);
  verify(quick[14],['16/34'],['8:17','8 ∶ 17','8/0','0,47']);
  assert.deepEqual(checkAnswer(quick[17].step,'5 : 2'),[false,quick[17].step.mistakes['5/2']]);
});

test('К-71 · compare endpoint inclusion and every half-unit cell independently', () => {
  // All boundaries lie on the half-unit grid. Midpoints witness every open cell.
  const intervals=[];
  for (let a=8;a<=16;a++) for (let b=a;b<=16;b++)
    for (let l of [true,false]) for (let r of [true,false]) {
      if (a===b && !(l&&r)) continue;
      let mask=0;
      for (let x=16;x<=32;x++) if ((x>2*a || l&&x===2*a) && (x<2*b || r&&x===2*b))
        mask |= 1<<(x-16);
      intervals.push({mask,expr:(l?'[':'(')+(a/2)+';'+b+'/2'+(r?']':')')});
    }
  const wanted = (1<<17)-2;
  const task=card('К-71');
  for(const a of intervals) for(const b of intervals) {
    const expression = a.expr+' ∪ '+b.expr;
    assert.equal(checkAnswer(task,expression)[0],(a.mask|b.mask)===wanted,expression);
  }
});
