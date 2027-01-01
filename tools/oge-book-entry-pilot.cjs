'use strict';
// The 65 printed entries gain a practice link. Preserve the original previews and historical book targets.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const ORIGIN='https://mathexam.space';
const PILOT=Object.freeze({
 "10": "/trainers/oge-1-5-trainers/practice-1-5-roads-schema.html",
 "11": "/trainers/oge-1-5-trainers/practice-1-5-stoves.html",
 "12": "/trainers/oge-1-5-trainers/practice-1-5-tariffs.html",
 "13": "/trainers/oge-1-5-trainers/practice-1-5-tires.html",
 "14": "/trainers/oge-basics/",
 "15": "/trainers/oge-basics/decimal-add-subtract.html",
 "16": "/trainers/oge-basics/fraction-common-denominator.html",
 "17": "/trainers/oge-basics/fraction-meaning.html",
 "18": "/trainers/oge-basics/multiplication-division.html",
 "19": "/trainers/oge-basics/multiplication-division/",
 "20": "/trainers/oge-basics/multiplication-division/column-multiplication-one-digit.html",
 "21": "/trainers/oge-basics/multiplication-division/column-multiplication-two-digit.html",
 "22": "/trainers/oge-basics/multiplication-division/decimal-division-natural.html",
 "23": "/trainers/oge-basics/multiplication-division/decimal-divisor-shift.html",
 "24": "/trainers/oge-basics/multiplication-division/division-append-zeros.html",
 "25": "/trainers/oge-basics/multiplication-division/division-with-remainder.html",
 "26": "/trainers/oge-basics/multiplication-division/long-division-from-simple-to-decimals.html",
 "27": "/trainers/oge-basics/multiplication-division/long-division-mixed-checkpoint.html",
 "28": "/trainers/oge-basics/multiplication-division/long-division-one-digit.html",
 "29": "/trainers/oge-basics/multiplication-division/long-division-quotient-digit.html",
 "30": "/trainers/oge-basics/multiplication-division/long-division-two-digit.html",
 "31": "/trainers/oge-basics/multiplication-division/long-division-with-remainder.html",
 "32": "/trainers/oge-basics/multiplication-division/long-division-zero-in-quotient.html",
 "33": "/trainers/oge-basics/multiplication-division/multiplication-ladder.html",
 "34": "/trainers/oge-basics/multiplication-division/multiplication-meaning.html",
 "35": "/trainers/oge-basics/multiplication-division/multiplication-mixed.html",
 "36": "/trainers/oge-basics/multiplication-division/multiplication-pythagoras-table.html",
 "37": "/trainers/oge-basics/multiplication-division/multiplication-tricks.html",
 "38": "/trainers/oge-basics/multiplication-division/tabular-division.html",
 "39": "/trainers/oge-basics/negative-add-subtract.html",
 "40": "/trainers/oge-basics/negative-number-line.html",
 "41": "/trainers/oge-basics/order-of-operations.html",
 "42": "/trainers/oge-basics/percentages/",
 "43": "/trainers/oge-basics/percentages/percent-change.html",
 "44": "/trainers/oge-basics/percentages/percent-choose-question.html",
 "45": "/trainers/oge-basics/percentages/percent-final-checkpoint.html",
 "46": "/trainers/oge-basics/percentages/percent-meaning.html",
 "47": "/trainers/oge-basics/percentages/percent-of-number-and-whole.html",
 "48": "/trainers/oge-basics/percentages/proportion.html",
 "49": "/trainers/oge-basics/rounding.html",
 "50": "/trainers/oge-basics/units-area.html",
 "51": "/trainers/oge-basics/units-length-time.html",
 "52": "/trainers/oge-course/",
 "53": "/trainers/oge-task10-probability.html",
 "55": "/trainers/oge-task12-formulas-trainer.html",
 "56": "/trainers/oge13-inequalities-series.html",
 "57": "/trainers/oge-task14-progressions.html",
 "59": "/trainers/oge-task17-quadrilaterals.html",
 "60": "/trainers/oge-task18-grid.html",
 "61": "/trainers/oge-task20-equations.html",
 "62": "/trainers/oge-task21-word-problems.html",
 "63": "/trainers/oge-task22-functions-graphs.html",
 "64": "/trainers/oge-task23-geometry-calculations.html",
 "67": "/trainers/oge-task6-fractions.html",
 "69": "/trainers/oge-task8-powers-roots.html",
 "71": "/trainers/task19-trainer.html",
 "01": "/oge/",
 "02": "/oge/geometry/task-15-external-angle.html",
 "03": "/trainers/oge-1-5-trainers/percent-table-trainer.html",
 "04": "/trainers/oge-1-5-trainers/practice-1-5-apartments.html",
 "05": "/trainers/oge-1-5-trainers/practice-1-5-entry-diagnostic-2026.html",
 "06": "/trainers/oge-1-5-trainers/practice-1-5-land-plots.html",
 "07": "/trainers/oge-1-5-trainers/practice-1-5-map.html",
 "08": "/trainers/oge-1-5-trainers/practice-1-5-paper-sheets.html",
 "09": "/trainers/oge-1-5-trainers/practice-1-5-roads-grid.html"
});
const DIRECT=Object.freeze([
 "/geometry-course/atlas/chords-tangent.html",
 "/geometry-course/atlas/inscribed.html",
 "/geometry-course/trainers/ch2-p1-t3-proof-sas.html",
 "/oge/",
 "/trainers/oge-basics/multiplication-division/quotient-estimate.html",
 "/trainers/oge-task11-graphs-trainer.html",
 "/trainers/oge-task9-equations.html",
 "/trainers/rounding-stepwise.html",
 "/trainers/rounding-stepwise.html?place=1",
 "/trainers/rounding-stepwise.html?place=2"
]);
const ARCHIVE='/book/oge/2026-10-31/v2/';
function resolveEntries(record,manifest){
 assert.equal(record.edition,'18.11.2026');
 assert.deepEqual(record.stats,{pages:75,uniqueLinks:76,internal:75,aliases:65,qr:34,annotations:89});
 assert.equal(record.rows.length,76);
 assert.equal(new Set(record.rows.map(r=>r.printed)).size,76);
 assert.equal(record.rows.filter(r=>r.kind==='fixed-alias').length,65);
 assert.equal(record.rows.filter(r=>r.kind==='direct').length,10);
 assert.equal(record.rows.filter(r=>r.kind==='external').length,1);
 assert.equal(record.rows.reduce((n,r)=>n+r.qrPages.length,0),34);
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
  const source=id==='01'?'/':id==='56'?'/trainers/oge-task13-inequalities.html':current;
  assert.equal(e.sourceUrl,ORIGIN+source);
  const archived=ARCHIVE+source.slice(1);
  assert.equal(e.frozenUrl,ORIGIN+archived);
  const aliasFile=printed.slice(1)+'index.html';
  const archiveFile=archived.slice(1)+(archived.endsWith('/')?'index.html':'');
  const currentFile=current.slice(1)+(current.endsWith('/')?'index.html':'');
  for(const f of [aliasFile,archiveFile])assert.match(files.get(f)?.sha256??'',/^[a-f0-9]{64}$/);
  assert(typeof r.title==='string'&&r.title.length>0);
  return {id,title:r.title,pages:r.pages,qrPages:r.qrPages,printed,current,archived,aliasFile,archiveFile,currentFile,aliasSha:files.get(aliasFile).sha256,archiveSha:files.get(archiveFile).sha256};
 });
}
function directEntries(record){
 const rows=record.rows.filter(r=>r.kind==='direct');
 assert.equal(rows.length,DIRECT.length);
 return DIRECT.map(current=>{
  const matches=rows.filter(r=>r.printed===ORIGIN+current);
  assert.equal(matches.length,1,'Direct address '+current);
  const r=matches[0];
  assert.equal(r.recommended,r.printed);
  const p=current.split('?')[0].slice(1);
  return {title:r.title,pages:r.pages,current,currentFile:p+(p.endsWith('/')?'index.html':'')};
 });
}
function isActive(root){
 const raw=fs.readFileSync(path.join(root,'docs/book-archive/oge26-2-live-contract.json'),'utf8');
 const expected=status=>JSON.stringify({schema:1,status,edition:'18.11.2026',anchor:'d4266fceadedcf8d41c964f7bcaf3be053ff73b6',ids:Object.keys(PILOT).sort()},null,2)+'\n';
 if(raw===expected('active'))return true;
 assert.equal(raw,expected('rolled-back'),'Missing or invalid book edition state');
 return false;
}
function loadEntries(root){
 const active=isActive(root);
 const read=p=>fs.readFileSync(path.join(root,p));
 const entries=resolveEntries(JSON.parse(read('docs/reports/oge-published-20261118-links.json')),JSON.parse(read('book/oge/2026-10-31/v2/manifest.json')));
 const digest=b=>crypto.createHash('sha256').update(b).digest('hex');
 for(const e of entries){
  assert.equal(digest(read('docs/book-archive/oge26-2-original/'+e.id+'.html.txt')),e.aliasSha,'Historical alias backup '+e.id);
  if(active)assert.deepEqual(read(e.aliasFile),Buffer.from(renderEntry(e)),'Active alias '+e.id);
  else assert.equal(digest(read(e.aliasFile)),e.aliasSha,'Restored alias '+e.id);
  if(e.id==='24'){
   // The public v2 exercise fixes only quotient display. Pin both byte streams.
   assert.equal(e.archiveFile,'book/oge/2026-10-31/v2/trainers/oge-basics/multiplication-division/division-append-zeros.html');
   assert.equal(e.archiveSha,'ff44f57fe367496f3e6f44b56f9b3df7badf66c25d7832ea106a0a5ca5eda321','Original v2 exercise 24 manifest');
   assert.equal(digest(read('docs/book-archive/oge26-2-originals/v2/division-append-zeros.html.txt')),e.archiveSha,'Original v2 exercise 24 backup');
   assert.equal(digest(read(e.archiveFile)),'28b39043e88c42c79b415c7ca8de27004894750c9bd7cb6fee8cd1426fcb702a','Reviewed v2 exercise 24');
  }else assert.equal(digest(read(e.archiveFile)),e.archiveSha,'Historical exercise '+e.id);
  assert(read(e.currentFile).length>200,'Current target '+e.id);
 }
 for(const e of directEntries(JSON.parse(read('docs/reports/oge-published-20261118-links.json'))))assert(read(e.currentFile).length>200,'Direct target '+e.current);
 return entries;
}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function renderPreview(e){
 assert.equal(PILOT[e.id],e.current);
 assert.equal(e.archived,ARCHIVE+(e.id==='01'?'':e.id==='56'?'trainers/oge-task13-inequalities.html':e.current.slice(1)));
 const title=esc(e.title);
 return '<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>'+title+' — MathExam</title>'+
 '<style>*{box-sizing:border-box}body{margin:0;background:#f4f7f4;color:#18372a;font:18px/1.5 system-ui,sans-serif}main{max-width:680px;margin:0 auto;padding:clamp(18px,5vw,44px)}.brand{color:#216342;font-size:.9rem;font-weight:750}h1{font-size:clamp(26px,6vw,40px);line-height:1.16;margin:16px 0}.panel{border:1px solid #ceddd2;background:white;border-radius:18px;padding:clamp(18px,5vw,30px)}p{margin:10px 0 18px}.primary,.archive{display:block;min-height:48px;padding:12px 16px;border-radius:9px;overflow-wrap:anywhere}.primary{background:#216342;color:white;text-align:center;font-weight:700;text-decoration:none}.archive{color:#215c40;border:1px solid #a5bba9;font-size:.93rem}.small{font-size:.86rem;color:#526c5c}a:focus-visible{outline:3px solid #875516;outline-offset:3px}</style></head><body><main>'+
 '<div class="brand">MathExam · Курс молодого ОГЭшника</div><h1>'+title+'</h1><div class="panel"><p class="small">Страницы книги: '+esc(e.pages.join(', '))+'</p><p>Открой актуальный материал по этой теме. Занимайся бесплатно, в своём темпе.</p>'+
 '<a id="practice" class="primary" href="'+esc(e.current)+'">Начать заниматься →</a><p class="small">Хочешь продолжить именно книжное упражнение или вернуться к сохранённым в нём результатам?</p>'+
 '<a id="archive" class="archive" href="'+esc(e.archived)+'">Исходная версия из книги →</a></div><p class="small">Результаты книжной и современной версий хранятся отдельно.</p>'+
 '<noscript><p class="small">Для сохранения параметров старой ссылки требуется JavaScript.</p></noscript>'+
 '<script>(function(){if(location.search||location.hash){const target=new URL(document.getElementById("archive").href);target.search=location.search;target.hash=location.hash;location.replace(target.href);}})();</script></main></body></html>';
}
const editionCSS='main{padding:clamp(14px,4vw,36px)}h1{font-size:clamp(24px,5vw,36px);text-wrap:balance}.panel{padding:clamp(14px,4vw,26px)}.editions{display:grid;grid-template-columns:1fr 1fr;gap:6px;position:relative}.editions input{position:absolute;clip-path:inset(50%);width:1px;height:1px}.editions label{display:grid;align-content:center;min-height:46px;padding:6px 2px;border:1px solid #a5bba9;border-radius:9px;font-size:.91rem;text-align:center;font-weight:650;cursor:pointer}.editions input:checked+label{background:#e3f4e9;border-color:#216342;box-shadow:inset 0 0 0 1px #216342;color:#15452b}.editions input:focus-visible+label{outline:3px solid #875516;outline-offset:2px}.route{grid-column:1/-1}#litres:checked~.pdf,#pdf:checked~.litres{display:none}.route p{margin:6px 0 10px}.route .more{display:flex;gap:4px;align-items:center;flex-wrap:wrap;font-size:1rem;line-height:1.2}.more a{padding:12px 8px;color:#155737;font-weight:650}.route .next .primary{background:#e3f4e9;color:#155437;margin-top:10px}.panel>p.small{margin:18px 0 8px}.archive{font-weight:600}.route .primary{font-size:1rem;text-wrap:balance;padding-inline:10px}';
function renderEntry(e){
 const overview=e.id==='01'||e.id==='52';
 const page=e.qrPages[0]??e.pages[0];
 assert(Number.isInteger(page)&&page>=1&&page<=75&&e.pages.includes(page),'Printed page '+e.id);
 const short={'05':'Масштаб на плане','07':'Форматы бумаги','14':'Порядок действий','19':'Умножение и деление','40':'Стр. 31 · Корни на прямой','42':'Проценты и пропорции'};
 const long={'01':'Все 25 заданий ОГЭ','05':'Пройти диагностику №1–5','07':'Выбрать сюжет','14':'Выбрать навык','19':'Выбрать навык','40':'Стр. 11 и 13 · Отрицательные числа','42':'Выбрать навык','52':'Открыть карту заданий','61':'Задание №20 целиком','62':'Задание №21 целиком','63':'Задание №22 целиком','64':'Задание №23 целиком'};
 const text=overview?'Найти страницу книги':short[e.id]||(Number(e.id)>=61&&Number(e.id)<=64?'Разминка · три задачи':'Три задачи по теме');
 function route(pdf){
  const n=pdf?'79':'75',suffix=pdf?'79':'';
  const pages=pdf&&overview?(e.id==='01'?[4]:[5,79]):e.pages;
  const practice=p=>'/books/oge-practice/?edition='+n+(overview?'':'&t='+e.id+'&p='+p);
  const also=overview?[]:pages.filter(p=>p!==page);
  const more=also.length?'<div class="more">Ещё в книге'+also.map(p=>'<a href="'+esc(practice(p))+'">с. '+p+'</a>').join('')+'</div>':'';
  const brief='<a id="brief'+suffix+'" class="primary" href="'+esc(practice(page))+'">'+text+' →</a>';
  const lesson='<a id="practice'+suffix+'" class="primary" href="'+esc(e.current+(pdf?'?edition=79':''))+'">'+(long[e.id]||'Открыть тренажёр')+' →</a>';
  // The book promises a specific diagnostic or map here. Keep the warm-up available below it.
  const mainFirst=['05','07','14','19','42'].includes(e.id);
  const links=mainFirst?lesson+'<div class="next">'+brief+'</div>'+more:brief+more+'<div class="next">'+lesson+'</div>';
  return '<div class="route '+(pdf?'pdf':'litres')+'"><p class="small">'+(pages.length===1?'Страница ':'Страницы ')+pages.join(', ')+'</p>'+links+'</div>';
 }
 const preview=renderPreview(e);
 const start=preview.indexOf('<p class="small">Страницы книги: ');
 const end=preview.indexOf('<a id="archive"');
 assert(start>0&&end>start);
 const chooser='<div class="editions" role="group" aria-label="Издание книги">'+
  '<input type="radio" name="edition" id="litres" checked><label for="litres">Литрес · 75 стр.</label>'+
  '<input type="radio" name="edition" id="pdf"><label for="pdf">PDF · 79 стр.</label>'+route(false)+route(true)+'</div>';
 return preview.slice(0,start).replace('</style>',editionCSS+'</style>')+chooser+
  '<p class="small">Уже решал в прежней версии? Твои результаты остались там.</p>'+preview.slice(end);
}
function renderIndex(entries,direct){
 const rows=[...entries,...direct].sort((a,b)=>Math.min(...a.pages)-Math.min(...b.pages)||a.title.localeCompare(b.title,'ru'));
 return '<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>75 книжных входов ОГЭ — MathExam</title><style>*{box-sizing:border-box}body{margin:0;background:#f4f7f4;color:#18372a;font:17px/1.5 system-ui,sans-serif}main{max-width:940px;margin:auto;padding:24px}li{padding:12px 0;border-bottom:1px solid #d2e0d6}a{color:#216342;font-weight:650}small{display:block;color:#526c5c}</style><script defer src="/learning/site-return.js"></script>\n</head><body><main><p><a href="/books/oge-links.html">← Книжный навигатор</a></p><h1>75 входов из «Курса молодого ОГЭшника»</h1><p>Все 75 адресов из книги. Номера страниц указаны по изданию Литрес. Для поиска по странице PDF откройте <a href="/books/oge-links.html?edition=79">указатель PDF</a>.</p><ol>'+rows.map(e=>'<li><a href="'+esc(e.id?e.printed:e.current)+'">'+esc(e.title)+'</a><small>Страницы: '+esc(e.pages.join(', '))+' · '+(e.id?'Короткая ссылка из книги':'Прямое упражнение')+'</small></li>').join('')+'</ol></main></body></html>';
}
function stage(root,out){
 const entries=loadEntries(root),record=JSON.parse(fs.readFileSync(path.join(root,'docs/reports/oge-published-20261118-links.json')));
 const direct=directEntries(record);
 // Reject any output under the two protected namespaces, and refuse overwrite.
 const expected=path.join(root,'artifacts','oge-book-entry-migration');
 assert.equal(path.resolve(out),path.resolve(expected));
 fs.mkdirSync(path.dirname(out),{recursive:true});
 fs.mkdirSync(out);
 const write=(rel,data)=>{const p=path.join(out,rel);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,data,{flag:'wx'});};
 for(const e of entries){
  write('candidate/'+e.aliasFile,renderEntry(e));
  write('original/'+e.aliasFile,fs.readFileSync(path.join(root,'docs/book-archive/oge26-2-original',e.id+'.html.txt')));
 }
 write('route-manifest.json',JSON.stringify({edition:record.edition,internal:75,aliases:65,direct,entries},null,2)+'\n');
 console.log('BOOK_ENTRY_MIGRATION_STAGED — 65 exact replacement paths, 65 original backups, 10 direct entries; checkout: '+(isActive(root)?'active':'rolled-back')+'.');
}
module.exports={isActive,PILOT,DIRECT,resolveEntries,directEntries,loadEntries,renderPreview,renderEntry,renderIndex,stage};
if(require.main===module){
 const root=path.resolve(__dirname,'..');
 assert.equal(process.argv[2],'--stage');
 stage(root,path.join(root,'artifacts','oge-book-entry-migration'));
}
