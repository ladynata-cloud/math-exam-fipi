'use strict';
const {restoreLitresEdits} = require('./oge-litres-preservation.cjs');

const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {createHash} = require('node:crypto');
const {restoreGraphScale, restoreVideoModels} = require('./oge-video-models-preservation.cjs');
const {file, sourceBlob, fragments} = require('./fixtures/oge22-height-lesson.json');
const html = fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const script = html.match(/<script>([\s\S]+?)<\/script>/)[1];
let seed = 22;
const math = Object.create(Math);
math.random = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 2 ** 32;
const scope = {Math:math, window:{}};
vm.runInNewContext(script
  .replace('const stepHosts={};', 'window.testApi={demoM1,stepPlan,Fr,countH,solveTarget,memberPoint,genPiecewise,genPieceHyp,Grapher,pieceVal};const stepHosts={};'),scope);
const {demoM1,stepPlan,Fr,countH,solveTarget,memberPoint,genPiecewise,genPieceHyp,Grapher,pieceVal}=scope.window.testApi;

test('22: the open ray endpoint at m=2 is compatible with two intersections, the filled endpoint at m=0 is incompatible with one',()=>{
  const {pieces}=demoM1(), two=solveTarget(pieces,2);
  for(const [m,count] of [[-1,1],[0,2],[1,2],[2,2],[3,3],[4,2],[5,1]]){
    assert.equal(countH(pieces,Fr(m)),count);
    assert.equal(memberPoint(two,Fr(m)),count===2);
  }
  assert.equal(countH([pieces[1]],Fr(2)),0);
  assert.equal(memberPoint(solveTarget(pieces,1),Fr(0)),false);
  assert.equal(two.length,2);
  assert(two[0].loCl && two[0].hiCl && two[0].lo.eq(Fr(0)) && two[0].hi.eq(Fr(2)));
  assert(two[1].type==='point' && two[1].v.eq(Fr(4)));
  assert.match(html,/m ∈ \[0; 2\] ∪ \{4\}/);
  assert.doesNotMatch(html,/Закрашенная точка входит в график ⇒|Выколотая точка в график не входит ⇒|закрашенный конец →/);
});

test('22: the new step uses this exact graph, both numerical roots and exact domain restrictions agree',()=>{
  const graph=new Grapher({setAttribute(){}});
  const outcomes=new Set();
  for (const generate of [genPiecewise,genPieceHyp]) {
    for(let i=0;i<48;i++){
      const p=generate();
      assert(p);
      const other=p.pieces.find(s=>s.kind!=='quad');
      const m=p.variant==='parhyp'?other.coef[2]:pieceVal(other,p.bp);
      const step=stepPlan(p).at(-2);
      assert.equal(step.kind,'value');
      assert(step.promptHtml.includes('y = '+m));
      const expected=graph.intersectH(p.pieces,m.toNum()).length;
      assert.equal(step.answer.toNum(),expected);
      assert.equal(countH([other],m),0);
      assert.equal(step.showHtml.includes('не подходит'),expected!==p.target);
      assert.equal(memberPoint(p.atoms,m),expected===p.target);
      outcomes.add(expected===p.target);
    }
  }
  assert.equal(outcomes.size,2);
});

test('22: only the exact teaching changes round-trip to the previous Git blob and the historical engine hash',()=>{
  const teaching=restoreLitresEdits(file,html);
  const before=fragments.reduce((s,f)=>s.replace(f.after,()=>f.before),teaching);
  assert.equal(createHash('sha1').update('blob '+Buffer.byteLength(before)+'\0'+before).digest('hex'),sourceBlob);
  const native=s=>createHash('sha256').update(restoreGraphScale(file,restoreVideoModels(file,s))).digest('hex');
  const pin=require('./fixtures/oge-video-models-native-bytes.json').pages[file].sha256;
  assert.equal(native(html),pin);
  assert.equal(native(teaching),pin);
  assert.equal(native(before),pin);
  for(const {before,after} of fragments){
    // The latest feedback also handles modulus tasks. Check its live branch
    // and the entire previous feedback fragment on the recovered revision.
    const live=after.startsWith("else if(problem.kind==='piecewise'){")
      ? "else if(problem.kind==='piecewise'||problem.kind==='modulus'){" : after;
    assert.equal(html.split(live).length,2);
    assert.equal(teaching.split(after).length,2);
    for(const replacement of [before,after+after,'unreviewed']){
      assert.notEqual(native(html.replace(live,()=>replacement)),pin);
      assert.notEqual(native(teaching.replace(after,()=>replacement)),pin);
    }
  }
  assert.notEqual(native(html.replace('s+=segCount(p,m)','s+=2*segCount(p,m)')),pin);
});
