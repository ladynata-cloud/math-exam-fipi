'use strict';
// Public geometry smoke check for the main-branch run, after the local model
// tests. The site and the checks start in parallel. Give Pages time to publish.
// Only static GETs on the school domain. No account, room or learner data.
const path=require('node:path');
const fs=require('node:fs');
const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const {setTimeout:pause}=require('node:timers/promises');

const files=[
  'trainers/oge-course-geometry.js','trainers/oge-geometry-board.js','ege-baza/path/app.js',
  'assets/assistant/planimetry.js','assets/assistant/planimetry-proof.js',
  'assets/assistant/planimetry.css','assets/assistant/planimetry-textbook.js',
  'assets/assistant/navigator-data.js','assets/assistant/navigator-widget.js','assets/assistant/school-return.js',
  'geometry-merzlyak/assets/lesson.js','geometry-pogorelov/assets/lesson.js',
  'ege-baza/path/task-first.js','ege-baza/path/plane-practice-figures.js',
  'ege-profil/start/practice-feedback.js','ege-profil/part-two/content-geometry.js'
];
const digest=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
const expected=new Map(files.map(file=>[file,digest(fs.readFileSync(path.join(__dirname,'..',file)))]));
const entries=['geometry-course/','geometry-course/textbook/','geometry-merzlyak/','geometry-pogorelov/',
  'topics/oge-geometriya/','ege-baza/','ege-profil/'];
async function probe(file,round) {
  try {
    const url=new URL(file,'https://mathexam.space/');
    if(expected.has(file)) url.searchParams.set('v',expected.get(file).slice(0,12)+'-'+round);
    const response=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(10000)});
    if(!response.ok) return 'HTTP '+response.status;
    if(expected.has(file)) return digest(Buffer.from(await response.arrayBuffer()))===expected.get(file)?'':'different bytes';
    return (await response.text()).includes('/assets/assistant/navigator-widget.js')?'':'missing widget';
  } catch (_) {return 'unavailable';}
}
async function verify(){
  const start=Date.now();
  let left=['trainers/oge-course-geometry.js'],round=0,expanded=false;
  const checks=files.concat(entries);
  while(left.length && Date.now()-start<390000){
    round++;
    const retry=[];
    for(let i=0;i<left.length;i+=4){
      const group=left.slice(i,i+4);
      const results=await Promise.all(group.map(file=>probe(file,round)));
      group.forEach((file,j)=>{
        if(results[j]) retry.push(file);
        else console.log('PLANIMETRY_PUBLIC_OK',file,expected.get(file)?.slice(0,12)||'entry');
      });
    }
    left=retry;
    if (!expanded && !left.length) {expanded=true;left=checks.slice(1);continue;}
    if (left.length) await pause(20000);
  }
  assert.deepEqual(left,[],'Public resources still pending at mathexam.space');
  console.log('PLANIMETRY_PUBLIC_VERIFIED',files.length,'matching source files and',entries.length,'course entries');
}
module.exports={verify,files,entries,expected};
