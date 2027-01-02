'use strict';
// Historical gates keep their existing receipts. Only this exact, hash-bound
// pair of public navigation includes can be inverted; unknown bytes stay raw.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const rollout=require('../assets/assistant/page-rollout.json');
const snippet='\n<script defer src="/assets/assistant/navigator-data.js?v=20261105-site1"></script>\n<script defer src="/assets/assistant/navigator-widget.js?v=20261105-site1"></script>\n';
assert.equal(rollout.schemaVersion,1);
assert.equal(rollout.snippet,snippet,'Only the two existing exact deferred navigator includes may be inverted');
const hash=raw=>crypto.createHash('sha256').update(raw).digest('hex');
function restorePublicNavigator(file,input){
  const bytes=Buffer.isBuffer(input)?input:Buffer.from(input);
  const name=path.isAbsolute(file)?path.relative(root,file).split(path.sep).join('/'):file;
  const raw=require('./seo-preservation.cjs').beforeMetadata(name,bytes);
  let row=rollout.addedPages[name];
  const digest=hash(raw);
  // The early-course migration projects its exact new HTML to the archived
  // navigator-bearing predecessor before older release gates run. Preserve
  // that predecessor's frozen receipt independently of the live binding.
  // The live-page test still requires the CURRENT exact hash and source.
  if(name==='stereo-course/textbook/index.html'&&
     digest==='c0bb328d34008c12b721d0cd1e4efb8fa95aa56c75747335cbf5246c56c46e11'){
    const updates=rollout.sourceBindingUpdates.filter(x=>x.task==='PR #806'&&
      x.changedPaths.length===1&&x.changedPaths[0]===name);
    assert.equal(updates.length,1,'One explicit early-route navigator binding');
    row=updates[0].previousBinding;
    assert.equal(row.afterSha256,digest,'Frozen predecessor with navigator');
    assert.equal(row.beforeSha256,'9539a3f97374f41fd9caa49b6d25c4922096afd7d52d5010184f66536839fb3c','Frozen predecessor without navigator');
  }
  if(!row||digest!==row.afterSha256)return raw;
  const text=raw.toString('utf8');
  assert.equal(text.split(snippet).length,2,'One exact navigator include pair: '+name);
  const restored=Buffer.from(text.replace(snippet,''));
  assert.equal(hash(restored),row.beforeSha256,'The full original document must be recovered: '+name);
  return restored;
}
module.exports={restorePublicNavigator,snippet,rollout};
