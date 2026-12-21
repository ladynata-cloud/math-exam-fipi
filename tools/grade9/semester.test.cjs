'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {topics,lessonId,numeric,accepts,readAnswer} = require('../../learning/atanasyan-grade9/semester.js');

test('each point 84–137 leads to its actual lesson and two distinct reviewed exercises', () => {
  const chapters = new Map(), problems = new Set();
  assert.deepEqual(topics.map(t=>t.theory),Array.from({length:54},(_,i)=>84+i));
  assert.equal(new Set(topics.map(t=>t.key)).size,54);
  for(const topic of topics) {
    if(!chapters.has(topic.chapter)) {
      const bank = require('../../learning/atanasyan-grade9/data/chapter-'+topic.chapter+'.json');
      chapters.set(topic.chapter,new Map(bank.lessons.map(card=>[card.id,card])));
    }
    for(const stage of ['theory','practice','independent']) {
      const id = lessonId(topic,stage);
      const lesson = chapters.get(topic.chapter).get(id);
      assert.equal(lesson?.status,'reviewed',id);
      assert.equal(lesson.source.collection,stage==='theory'?'theory':'main');
      assert.equal(Number(lesson.source[stage==='theory'?'point':'exercise']),topic[stage]);
      if(stage!=='theory') problems.add(topic[stage]);
    }
  }
  assert.equal(chapters.size,6);
  assert.equal(problems.size,108);
});

test('both checks for every point have a verified answer and reasoning', () => {
  const expected = [
    // X
    [3*2,4*3],[-4+6,1+2-7],[4-3,3+4],[-7+4,-3+8],[Math.hypot(3,4),6],
    [7,0],[9,-2-3],[4*3,10*.5],[18/2,6.5*2],
    // XI
    [3,-5/2],[3-(-2),-3-5],[3-5,1+3],[Math.hypot(3,4),Math.hypot(5,12)],
    [3**2+4**2,2],[-1+5,2+4],[12/2,-7/2],
    // XII
    [-4/5,-3/5],[-1/2,7/10],[14/2,8/2],[(8-2)/(4-1),(1-4)/(2+2)],
    [.5*8*5*.5,.5*6*10*.5],[5/.5,14*.5],[Math.sqrt(5**2+8**2-5*8),4**2+6**2-4*6],
    [9,(180-40)/2],[20+1.5,6/.4],[180/3,180-60],[4*7*.5,-3*8*.5],[2*3-4,-3+2*5],[5-2,3**2-2],
    // XIII
    [44/8,180-360/10],[360/12,360/24],[14/2,4.5*2],[6**2/4,6*4**2/4],
    [360/60,4*2**2],[7*2,18*80/360],[5*180/6,135/180],[(12/2)**2,8**2-5**2],[6**2/3,360*8/8**2],
    // XIV
    [-(-6),-(-4)],[12,180-34-71],[6,28-8-9],[-3+8,-2-6],[5,-7],[2,3+3],[360/8,(7-1)*6],
    [Math.hypot(4,3),Math.hypot(5,12)],
    // XV
    [12*10/8,6/24],[10*6/4,12*6/9],[3**2,Math.sqrt(16)*15],[-2*3,1+3*(5-1)],
    [8/2,-15/5],[4*3,2/5],[3/6,2**2/5**2],[24/(1+24/12),18/(1+2)]
  ];
  assert.equal(expected.length,topics.length);
  const prompts = new Set();
  for(const [index,topic] of topics.entries()) {
    assert(topic.hint.length>15);
    assert.equal(topic.checks.length,2);
    for(const [j,[question,answer,reason]] of topic.checks.entries()) {
      prompts.add(question);
      assert(question.length>25 && reason.length>15,topic.key);
      assert.equal(answer,expected[index][j],topic.key);
      assert(accepts(String(answer).replace('.',',').replace('-','−'),answer));
      assert(!accepts(String(answer+1),answer));
    }
  }
  assert.equal(prompts.size,108);
});

test('fractions, decimal comma and signs compare exactly, malformed or rounded answers never pass', () => {
  for(const token of ['−4/5',' -0,8 ', '-8 / 10','-1,2 / 1,5','+.8 / -1']) {
    assert.equal(numeric(token),-.8);
    assert(accepts(token,-.8));
  }
  for(const token of ['',' ','1/0','-0.8/','4//5','Infinity','NaN','1e-2','0,1.2','−4/0,0','9'.repeat(65)]) {
    assert(Number.isNaN(numeric(token)));
    assert(!accepts(token,0));
  }
  assert(accepts('4/25',.16));
  assert(accepts('0/3',0));
  assert(!accepts('−0.800000000000000000001',-.8));
  assert(!accepts('0.000000000000000001',0));
  assert(!accepts('9007199254740993 / 9007199254740992',1));
});

test('only recover saved success when the displayed answer is still valid', () => {
  assert.deepEqual(readAnswer(null,1),{draft:'',solved:false,helped:false,revealed:false});
  assert.equal(readAnswer({draft:'5/',solved:true},5).solved,false);
  assert.equal(readAnswer({draft:'2',solved:'true'},2).solved,false);
  const item = {draft:'−4/5',solved:true,helped:true,revealed:false};
  assert.deepEqual(readAnswer(item,-.8),item);
  assert.equal(readAnswer(item,.8).solved,false);
});
