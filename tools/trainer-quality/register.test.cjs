'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {score,reviews,stamp,render}=require('./register.cjs');

test('a missing criterion is unknown and a single 1 prevents acceptance even at 13',()=>{
  assert.equal(score(), null);
  assert.equal(score([3,3,null,2,2]), null);
  assert.deepEqual(score([3,3,3,3,1]), {sum:13,threshold:false});
  assert.deepEqual(score([3,3,3,2,2]), {sum:13,threshold:true});
  assert.deepEqual(score([0,3,3,2,2]), {sum:10,threshold:false});
  assert.throws(()=>score([4,3,3,3,3]));
});

test('apply evidence only to its own activity and source bytes',()=>{
  const sources=['tools/trainer-quality/register.cjs'];
  const note={scope:'one exercise',next:'another one',tests:'known',sources,sha256:stamp(sources)};
  const rows=['u-a-1','u-a-2','u-b-1','x'].map(url=>({url}));
  reviews(rows, {'u-a-*': note, 'u-b-1':{...note,sha256:'stale'}});
  assert(rows[0].review&&rows[1].review);
  assert(rows[2].stale&&!rows[2].review);
  assert(!rows[3].review&&!rows[3].stale);
  assert.throws(()=>reviews(rows,{'u-z-*':note}));
  assert.throws(()=>reviews(rows,{'u-a-2':note}));
});

test('the register serializes a literal HTML title as text',()=>{
  const tricky = '</script><script>throw new Error(1)</script>';
  const html = render({title:tricky});
  assert(!html.includes(tricky));
  assert.equal(html.split('<script>').length,2);
  assert.equal(html.split('</script>').length,2);
});
