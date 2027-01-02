// The HTML of historical trainers is hash-bound. Register its existing bootstrap,
// leave the checked page bytes alone. Never discover write targets by crawling.
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
const root=fileURLToPath(new URL('../',import.meta.url));
const read=f=>readFileSync(resolve(root,f),'utf8');
const hash=s=>createHash('sha256').update(s).digest('hex');
const registry=JSON.parse(read('scripts/bridge-registry.json'));
const args=process.argv.slice(2);
if(args.length>1 || args.some(x=>!['--write','--dry-run','--check'].includes(x)))
  throw Error('Use --dry-run (default), --check or --write');
const marker='data-mathexam-bridge="v1"';
const allowed=new Set(['books/ege/book-practice.js','books/ege/repeat/app.js','ege-profil/shared/profile-store.js','assets/oge-practical-week.js','assets/shell.js','ege-profil/exam-map.js','ege-baza/exam-map.js','books/ege/profile-extra.html']);
const seen=new Set();
function render(routes,modal=false){
  return `
// MathExam · return and help, registry v1
;(() => {
  if(typeof document==='undefined' || typeof window==='undefined' || window.self!==window.top ||
      ${modal?"!window.HTMLDialogElement?.prototype?.showModal || ":""}window.MATHEXAM_BRIDGE_OFF || window.MathExamBridge || !/^https?:$/.test(window.location.protocol)) return;
  const paths=${JSON.stringify(routes)};
  if(!paths.includes(window.location.pathname.replace(/index[.]html$/, '')) ||
     document.querySelector('script[${marker}]')) return;
  const script=document.createElement('script');
  script.dataset.mathexamBridge='v1';
  script.src='/assets/mathexam-bridge.js';
  document.head.append(script);
})();
`;
}
const changes=[];
const report={mode:args[0]||'--dry-run',entries:[],manual:registry.manualReview.map(file=>({file,status:'MANUAL_REVIEW'}))};
for (const {file,before,routes} of registry.hosts) {
  if (!allowed.has(file)||seen.has(file)||!routes.length||routes.some(r=>r.includes('trainer-board')||!/^\/[a-z0-9./-]+$/.test(r))) {
    report.entries.push({file,status:'MANUAL_REVIEW'});continue;
  }
  seen.add(file);
  const html=file.endsWith('.html'), raw=read(file);
  const insertion=html?'<script '+marker+' src="../../assets/mathexam-bridge.js"></script>\n':render(routes,file==='assets/shell.js');
  const count=raw.split(marker).length-1;
  const installed=count===1 && raw.includes(insertion);
  const unwrapped=installed ? raw.replace(insertion,'') : raw;
  const exact=hash(unwrapped)===before && (!html||raw.split('</head>').length===2);
  const status=!exact||count>0&&!installed?'MANUAL_REVIEW':installed?'CURRENT':'ADD';
  report.entries.push({file,sha256:hash(raw),routes,status});
  if(status==='ADD') changes.push([file,html?raw.replace('</head>',insertion+'</head>'):raw+insertion]);
}
// Early bootstraps run before the synchronous lesson. Only one literal
// suffix can be installed. A change to any prior byte needs a human review.
report.initial=[];
const boot=new Set(['trainers/oge-course-shared-mode.js','trainers/oge-geometry-board-mode.js','trainers/oge-learning.js']);
for(const {file,before,routes,deferred=[]} of registry.firstDraw) {
  if(!boot.delete(file)||!routes.every(url=>deferred.includes(url)||registry.hosts.some(row=>row.routes.includes(url))))throw Error(file);
  const raw=read(file);
  let insertion='\n'+read('scripts/first-draw.template.js').replace('ROUTES',JSON.stringify(routes));
  if(deferred.length) {
    if(file!=='trainers/oge-course-shared-mode.js' || !deferred.every(url=>
        /^\/trainers\/oge-1-5-trainers\/(percent-table-trainer|practice-1-5-plan-reading)[.]html$/.test(url))) throw Error(file);
    insertion+=`\nif(typeof window!=='undefined' && window.HTMLDialogElement?.prototype?.showModal)
  document.addEventListener('DOMContentLoaded',()=>{${render(deferred)}},{once:true});\n`;
  }
  const installed=raw.endsWith(insertion), clean=installed?raw.slice(0,-insertion.length):raw;
  const status=hash(clean)!==before?'MANUAL_REVIEW':installed?'CURRENT':'ADD';
  if(status==='ADD')changes.push([file,raw+insertion]);
  report.initial.push({file,status});
}
if(boot.size||report.initial.some(r=>r.status==='MANUAL_REVIEW'))process.exitCode=1;
else if(report.entries.some(r=>r.status==='MANUAL_REVIEW') || (args[0]==='--check'&&changes.length))process.exitCode=1;
else if(args[0]==='--write')for(const [file,result] of changes)writeFileSync(resolve(root,file),result);
console.log(JSON.stringify(report,null,2));
