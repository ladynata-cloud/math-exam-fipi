'use strict';
// Preserve every historical UI/runtime assertion. The new learning layer is
// authorized only for the exact three public files in this manifest. Unknown
// bytes pass through unchanged and fail the previous historical checks.
const assert=require('node:assert/strict'),crypto=require('node:crypto'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..'),manifest=require('./early-route-migration.json');
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const names=["stereo-course/textbook/assets/engine.js","stereo-course/textbook/assets/style.css","stereo-course/textbook/index.html"];
// The 2024/2022 reader only extends the HTML shell and the personal catalogue.
// Require the current full hash, then invert each exact edit once. All earlier
// receipts, including the classroom engine's published set, remain unchanged.
const reader=require('./reader-migration.json');
// #1286 adds only the phone stylesheet suffix and two cache keys.
// Undo them before replaying the existing receipts. Unknown input stays raw.
const phoneHashes = {
 'stereo-course/textbook/assets/style.css': 'c7c3f67b07e0f48402f84c23387459e803082b9c6d69769d1912135405eafed6',
 'stereo-course/textbook/index.html': '465bf0c88595b68c350db931f0dd063991b7f8f9dc023668885bf6e342c256c6'
};
function beforePhone(file,raw){
 raw=require('../seo-preservation.cjs').beforeMetadata(file,raw);
 if(!Object.hasOwn(phoneHashes,file)||hash(raw)!==phoneHashes[file])return raw;
 let text=raw.toString('utf8');
 if(file===names[1]){
  const marker='\n/* Narrow reading pages.';
  assert.equal(text.split(marker).length,2);
  text=text.slice(0,text.indexOf(marker));
  assert.equal(hash(text),manifest.files[file].afterSHA256,'exact original stylesheet');
 }else{
  assert.equal(file,names[2]);
  for(const name of ['style.css','early-practice.js']){
   const url='assets/'+name+'?v=';
   assert.equal(text.split(url+'20261226').length,2);
   text=text.replace(url+'20261226',url+'20261201b');
  }
  assert.equal(hash(text),reader.files[file].after,'exact original reader shell');
 }
 return Buffer.from(text);
}
function beforeReader(file,raw){
 raw=beforePhone(file,raw);
 const change=reader.files[file];
 if(!change||hash(raw)!==change.after)return raw;
 assert.equal(reader.base,'80ca03e233b9130e4b04e2f66cde555a3f34d006');
 assert.deepEqual(Object.keys(reader.files),[names[0],names[2]]);
 assert.equal(change.before,manifest.files[file].afterSHA256);
 let text=raw.toString('utf8');
 for(const [before,after] of change.operations){
  assert.ok(after.length);
  assert.equal(text.split(after).length,2,'unique reader span '+file);
  text=text.replace(after,()=>before);
 }
 assert.equal(hash(text),change.before,'byte-exact early route before the reader');
 return Buffer.from(text);
}
function beforeEarlyRoute(file,raw,read=name=>fs.readFileSync(path.join(root,name))){
 raw=beforeReader(file,raw);
 const row=manifest.files[file];if(!row)return raw;
 assert.equal(manifest.schemaVersion,1);
 assert.equal(manifest.base,"00d4181548a8e60d24bcf26660fac2582dc5dda8");
 assert.deepEqual(Object.keys(manifest.files),names);
 if(hash(raw)!==row.afterSHA256)return raw;
 // #827 + #822: undo exactly the three early-route spans and preserve both parent receipts.
 if(file===names[2]){
  assert.equal(row.composedFromSHA256,'cfe6f23621deaafb0d1714f1c4b07858c4d0eddcd1c6ea37740c0ff56254501f','original early-route receipt');
  assert.equal(row.cubeParentSHA256,'945f39f913a7790ef5ab5a045b0d6010cb20284227c33b56b3ac84877a8ee2da','original cube receipt');
  let restored=raw.toString('utf8');
  for(const [before,after] of [["href=\"assets/style.css\"","href=\"assets/style.css?v=20261201b\""],["<script src=\"assets/engine.js\"></script>","<script src=\"assets/early-practice-data.js?v=20261201b\"></script><script src=\"assets/early-practice.js?v=20261201b\"></script><script src=\"assets/early-course.js?v=20261201b\"></script><script src=\"assets/engine.js?v=20261201b\"></script>"],["StereoTextbook.createApp(textbookRoot,bundle)","StereoTextbook.createApp(textbookRoot,{...bundle,earlyCourse:window.AtanasyanEarly})"]]){
   assert.equal(restored.split(after).length,2,'unique composed early-route span');
   restored=restored.replace(after,before);
  }
  assert.equal(hash(restored),row.cubeParentSHA256,'all remaining bytes equal the reviewed cube shell');
 }

 assert.equal(row.beforeFixture,'tools/stereo-textbook/fixtures/early-route-before/'+path.basename(file));
 const archived=read(row.beforeFixture);
 assert.equal(hash(archived),row.beforeSHA256,'exact reviewed companion migration / early route archived original: '+file);
 return archived;
}
module.exports={beforeEarlyRoute,beforeReader,beforePhone,phoneHashes};
