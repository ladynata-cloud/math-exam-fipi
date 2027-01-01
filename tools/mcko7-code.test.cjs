'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {encode, decode, extract} = require('../mcko/7-klass-baza-1/report-code.js');
const {buildVariant, evaluateTaskAgainst: grade} = require('../mcko/7-klass-baza-1/tasks.js');

const example = {seed:7001, elapsedSec:954, pauseUsed:true, name:'',
  answers:{1:'4,5',2:'32',3:'-4',4:'21',5:'1350',6:'21',7:{A:'4',B:'3',V:'2'},8:'32',9:'16',10:'42'},
  anchors:{5:1,8:2,9:1}, doubts:{10:true}};
const code = 'MX7-ARtZg7oCAC4ApEtfMvpPIfE1DyHzLxb0L_ng';

test('MX7 v1 exchanges answers, reasons, time, pause and uncertainty', () => {
  assert.equal(encode(example), code);
  assert.deepEqual(decode(code), example);
  const tasks = buildVariant(example.seed);
  for (const value of ['4 1/2','-9/2','невозможно','—4','–4','−4','你好','<img src=x>','0','']) {
    const attempt = {...example,name:'Группа А',answers:{1:value,3:value,7:{A:'5'}}};
    const copy = decode(encode(attempt));
    assert.equal(copy.name,attempt.name);
    for (const task of tasks) {
      assert.equal(grade(task,copy).status,grade(task,attempt).status);
      assert.equal(grade(task,copy).errorId,grade(task,attempt).errorId);
    }
  }
});

test('Damaged, truncated and duplicate codes never create extra work', () => {
  for (let i=0;i<code.length;i++) assert.equal(decode(code.slice(0,i)),null);
  for (const bad of [code+'0',code+'=',code.slice(0,-1)+'h','MX7-'+'a'.repeat(800)]) assert.equal(decode(bad),null);
  const data = {...example, name:'<svg onload=1>', answers:{...example.answers}};
  for (let i=1;i<=10;i++) if(i!==7) data.answers[i]='答'.repeat(16);
  const long = encode(data);
  assert.deepEqual(decode(long),data);
  assert.deepEqual(extract(`Работа ${code} · #review=${long}\n${code}`),[code,long]);
});
