'use strict';
// Non-deploying preview of the #976 migration. Never write into b/ or book/.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const ORIGIN='https://mathexam.space';
const PILOT=Object.freeze({
 '01':'/oge/',
 '05':'/trainers/oge-1-5-trainers/practice-1-5-entry-diagnostic-2026.html',
 '14':'/trainers/oge-basics/',
 '19':'/trainers/oge-basics/multiplication-division/',
 '42':'/trainers/oge-basics/percentages/',
 '52':'/trainers/oge-course/'
});
const ARCHIVE='/book/oge/2026-10-31/v2/';
function resolveEntries(record,manifest){
 assert.equal(record.edition,'18.11.2026');
 assert.equal(manifest.prefix,ARCHIVE.slice(1));
 assert.equal(manifest.aliasPrefix,'b/oge26-2/');
 const files=new Map(manifest.files.map(f=>[f.path,f]));
 return Object.entries(PILOT).map(([id,current])=>{
  const rows=record.rows.filter(r=>r.id===id);
  assert.equal(rows.length,1,'Unique printed entry '+id);
  const r=rows[0],printed='/b/oge26-2/'+id+'/';
  assert.equal(r.kind,'fixed-alias');
  assert.equal(r.printed,ORIGIN+printed);
  assert.equal(r.recommended,ORIGIN+current);
  const matches=manifest.entries.filter(e=>e.id===id);
  assert.equal(matches.length,1);
  const e=matches[0];
  assert.equal(e.bookUrl,r.printed);
  assert.equal(e.frozenUrl,r.expectedFrozen);
  const archived=ARCHIVE+(id==='01'?'':current.slice(1));
  assert.equal(e.frozenUrl,ORIGIN+archived);
  const aliasFile=printed.slice(1)+'index.html';
  const archiveFile=archived.slice(1)+(archived.endsWith('/')?'index.html':'');
  const currentFile=current.slice(1)+(current.endsWith('/')?'index.html':'');
  for(const f of [aliasFile,archiveFile])assert.match(files.get(f)?.sha256??'',/^[a-f0-9]{64}$/);
  assert(typeof r.title==='string'&&r.title.length>0);
  return {id,title:r.title,pages:r.pages,printed,current,archived,aliasFile,archiveFile,currentFile,aliasSha:files.get(aliasFile).sha256,archiveSha:files.get(archiveFile).sha256};
 });
}
function loadEntries(root){
 const read=p=>fs.readFileSync(path.join(root,p));
 const entries=resolveEntries(JSON.parse(read('docs/reports/oge-published-20261118-links.json')),JSON.parse(read('book/oge/2026-10-31/v2/manifest.json')));
 const digest=b=>crypto.createHash('sha256').update(b).digest('hex');
 for(const e of entries){
  assert.equal(digest(read(e.aliasFile)),e.aliasSha,'Historical alias '+e.id);
  assert.equal(digest(read(e.archiveFile)),e.archiveSha,'Historical exercise '+e.id);
  assert(read(e.currentFile).length>200,'Current target '+e.id);
 }
 return entries;
}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function renderEntry(e){
 assert.equal(PILOT[e.id],e.current);
 assert.equal(e.archived,ARCHIVE+(e.id==='01'?'':e.current.slice(1)));
 const title=esc(e.title);
 return '<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>'+title+' — MathExam</title>'+
 '<style>*{box-sizing:border-box}body{margin:0;background:#f4f7f4;color:#18372a;font:18px/1.5 system-ui,sans-serif}main{max-width:680px;margin:0 auto;padding:clamp(18px,5vw,44px)}.brand{color:#216342;font-size:.9rem;font-weight:750}h1{font-size:clamp(26px,6vw,40px);line-height:1.16;margin:16px 0}.panel{border:1px solid #ceddd2;background:white;border-radius:18px;padding:clamp(18px,5vw,30px)}p{margin:10px 0 18px}.primary,.archive{display:block;min-height:48px;padding:12px 16px;border-radius:9px;overflow-wrap:anywhere}.primary{background:#216342;color:white;text-align:center;font-weight:700;text-decoration:none}.archive{color:#215c40;border:1px solid #a5bba9;font-size:.93rem}.small{font-size:.86rem;color:#526c5c}a:focus-visible{outline:3px solid #875516;outline-offset:3px}</style></head><body><main>'+
 '<div class="brand">MathExam · Курс молодого ОГЭшника</div><h1>'+title+'</h1><div class="panel"><p class="small">Страницы книги: '+esc(e.pages.join(', '))+'</p><p>Открой актуальный материал по этой теме. Занимайся бесплатно, в своём темпе.</p>'+
 '<a id="practice" class="primary" href="'+esc(e.current)+'">Начать заниматься →</a><p class="small">Хочешь продолжить именно книжное упражнение или вернуться к сохранённым в нём результатам?</p>'+
 '<a id="archive" class="archive" href="'+esc(e.archived)+'">Исходная версия из книги →</a></div><p class="small">Результаты книжной и современной версий хранятся отдельно.</p>'+
 '<noscript><p class="small">Для сохранения параметров старой ссылки требуется JavaScript.</p></noscript>'+
 '<script>(function(){if(location.search||location.hash){const target=new URL(document.getElementById("archive").href);target.search=location.search;target.hash=location.hash;location.replace(target.href);}})();</script></main></body></html>';
}
module.exports={PILOT,resolveEntries,loadEntries,renderEntry};
