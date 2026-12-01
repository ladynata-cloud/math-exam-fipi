'use strict';
// Preserve every historical UI/runtime assertion. The new learning layer is
// authorized only for the exact three public files in this manifest. Unknown
// bytes pass through unchanged and fail the previous historical checks.
const assert=require('node:assert/strict'),crypto=require('node:crypto'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..'),manifest=require('./early-route-migration.json');
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const names=["stereo-course/textbook/assets/engine.js","stereo-course/textbook/assets/style.css","stereo-course/textbook/index.html"];
function beforeEarlyRoute(file,raw,read=name=>fs.readFileSync(path.join(root,name))){
 const row=manifest.files[file];if(!row)return raw;
 assert.equal(manifest.schemaVersion,1);
 assert.equal(manifest.base,"00d4181548a8e60d24bcf26660fac2582dc5dda8");
 assert.deepEqual(Object.keys(manifest.files),names);
 if(hash(raw)!==row.afterSHA256)return raw;
 assert.equal(row.beforeFixture,'tools/stereo-textbook/fixtures/early-route-before/'+path.basename(file));
 const archived=read(row.beforeFixture);
 assert.equal(hash(archived),row.beforeSHA256,'exact reviewed companion migration / early route archived original: '+file);
 return archived;
}
module.exports={beforeEarlyRoute};
