/* A portable, blank copy of the short check. Embed only public exercises and
 * the same three functions used online. Never serialize a learner's page. */
(function(root){
 'use strict';
 const online='https://mathexam.space/trainers/vpr-math/index.html';
 function standalone(bank,initial,course){
  'use strict';
  const byId=list=>new Map(list.map(x=>[x.id,x]));
  const routes=byId(bank.routes),lessons=byId(bank.lessons);
  const tasks=new Map(bank.lessons.flatMap(lesson=>lesson.tasks.map(task=>[task.id,{lesson,task}])));
  const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const store={version:1,quick:{},learning:{exposed:{}},attempts:{}};
  const by=id=>document.getElementById(id);
  const select=by('route');
  const onlineLink=(params,label)=>'<a class="btn secondary" href="'+course+'?'+esc(new URLSearchParams(params))+'" target="_blank" rel="noopener noreferrer">'+esc(label)+' ↗</a>';
  const show=()=>{
   by('app').innerHTML=check.page(select.value);
   by('progress').hidden=!Object.keys(store.quick).length;
  };
  const check=window.VPRQuick.mount({
   store,routes,tasks,lessons,esc,render:show,save:()=>{},onlineLink,
   crumb:()=>'', markExposure:id=>{store.learning.exposed[id]=true;},
   routeButton:(route,label)=>onlineLink({route},label),
   taskButton:(route,lesson,task,label,mode)=>onlineLink({route,lesson,task,mode},label),
   taskStatement:(lesson,task)=>'<p>'+esc(task.prompt)+'</p>'+(task.svg||''),
   renderAnswer:(field,value,context,index)=>'<label>Ответ<input class="answer-input" maxlength="160" data-answer="quick" autocomplete="off"></label><small>'+
     (field.answer.kind==='number'?'Например, 2,5 или 3/4. Без единиц.':'Запиши числа через точку с запятой.')+'</small>',
   written:window.VPRWritten.render,
   solutionModel:(lesson,task)=>'<ol>'+task.steps.map(step=>'<li>'+esc(step.solution)+'</li>').join('')+'</ol>'+
     (task.finalExplanation===task.steps.at(-1).solution?'':'<p>'+esc(task.finalExplanation)+'</p>')
  });
  for(const r of bank.routes)select.add(new Option(r.title,r.id));
  select.value=initial;
  select.onchange=show;
  by('progress').onclick=()=>{
   const a=document.createElement('a');
   a.href=URL.createObjectURL(new Blob([JSON.stringify({version:1,quick:store.quick,attempts:{}})],{type:'application/json'}));
   a.download='mathexam-vpr-progress.json';
   a.click();
   setTimeout(()=>URL.revokeObjectURL(a.href),10000);
  };
  show();
 }
 const css=`
 :root{--line:#cbdfd4;--paper:white;--ink:#143c31;--soft:#eef6e8;--dark:#123e30;--green:#166447;--text:#203f35}
 *{box-sizing:border-box}[hidden]{display:none!important}body{background:#f6f7f0;color:var(--ink);font:17px/1.5 system-ui,sans-serif;margin:0 auto;padding:16px;max-width:760px;overflow-wrap:anywhere}
 header,footer{font-size:15px}header strong{display:block;letter-spacing:.04em;margin-bottom:12px}
 h1,h2,h3{line-height:1.18}h1{font-size:clamp(25px,6vw,36px)}h2{font-size:22px}h3{font-size:19px}
 article,.quick-start,.step,.result-hero{background:white;border:1px solid var(--line);border-radius:18px;padding:16px;margin:14px 0}
 .result-hero{background:var(--ink);color:white}.result-hero h2{color:#def394}
 select,input:not([type=checkbox]){margin-top:6px;width:100%;min-height:46px;border:1px solid #77a999;border-radius:10px;padding:10px;background:white;color:var(--ink);font:inherit}
 svg{display:block;width:100%;height:auto;max-height:55vh}
 .btn,button{display:inline-block;font:inherit;font-weight:600;font-size:15px;min-height:44px;border:1px solid #39705a;background:#145942;color:#fff;padding:10px 12px;border-radius:10px;text-decoration:none;cursor:pointer;margin:8px 6px 5px 0;text-align:left}
 .secondary,.tertiary,.written-peer button,.written-choices button{background:white;color:var(--ink)}
 button[aria-pressed=true]{background:#e6f4ba;outline:2px solid #1b7654}
 button:disabled{opacity:.55}input[type=checkbox]{width:20px;height:20px;vertical-align:middle;flex:none}
 .written-check label{display:flex;gap:8px;margin:10px 0}fieldset{border:1px solid var(--line);min-width:0}
 .feedback,.vpr-normalize{display:block;background:#fff2d7;padding:10px;margin:8px 0;color:#794708}
 .written-feedback:not(:empty),.written-fix,.badge-ok,.badge-review{background:#edf6da;padding:6px;border-radius:7px}
 .badge-review{background:#ffebd3}summary{cursor:pointer;color:#146246;font-weight:bold;padding:10px 0}
 :focus-visible{outline:3px solid #ce7407;outline-offset:2px}footer{border-top:1px solid var(--line);margin-top:24px}
 @media print{button,select,.btn{display:none}}
 `;
 function build(route){
  const kit=root.VPRQuick;
  if(!Object.hasOwn(kit.topics,route))throw Error('Unknown course');
  const included=new Set(Object.values(kit.topics).flat());
  const bank={
   routes:root.VPR_DATA.routes.map(({id,title})=>({id,title})),
   lessons:root.VPR_DATA.lessons.filter(l=>included.has(l.id)).map(l=>({
    id:l.id,title:l.title,
    // Keep the original task order for rotation, retaining the public data only.
    tasks:l.tasks.map(({id,prompt,steps,svg,finalExplanation,assessAllSteps})=>
      ({id,prompt,steps,svg,finalExplanation,assessAllSteps}))
   }))
  };
  const safe=value=>JSON.stringify(value).replaceAll('<','\\u003c');
  const modules=[root.VPRCore.install,kit.install,root.VPRWritten.install].map(fn=>'('+fn.toString()+')(window);').join('\n');
  return '<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+
   '<title>ВПР 2027 · Диагностика без интернета · MathExam</title><style>'+css+'</style><body>'+
   '<header><strong>MathExam · ВПР 2027 · Без интернета</strong><label>Выбери класс и уровень<select id="route"></select></label></header>'+
   '<main id="app"></main><footer><p>До закрытия файла скачай результат. На сайте открой «Мой прогресс» и загрузи этот JSON-файл. Ссылки со стрелкой ↗ ведут на сайт и требуют интернета.</p>'+
   '<button id="progress" hidden>Сохранить результат</button></footer><script>'+modules+
   '\n('+standalone.toString()+')('+safe(bank)+','+safe(route)+','+safe(online)+');<\/script></body></html>';
 }
 function control(route){
  if(!root.VPRCore?.install||!root.VPRQuick?.install||!root.VPRWritten?.install)return '';
  return '<div class="quick-download"><button type="button" class="text-btn" data-vpr-download="'+route+'">Скачать диагностику без интернета</button> '+
   '<span>Один HTML-файл для всех классов. Открой его в браузере. Твои ответы и личные записи в копию не входят.</span></div>';
 }
 document.addEventListener('click',e=>{
  const button=e.target.closest('[data-vpr-download]');
  if(!button||root.VPRBoardMode)return;
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([build(button.dataset.vprDownload)],{type:'text/html;charset=utf-8'}));
  a.download='mathexam-vpr-2027.html';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),10000);
 });
 root.VPROffline={control,build};
})(window);
