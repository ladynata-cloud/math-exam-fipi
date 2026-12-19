'use strict';
// Answer strings are compared as exact rationals. Spaces in a mixed number are significant.
function rational(s) {
  const m = /^([+-]?)(?:(?:(\d+)\s+)?(\d+)\s*\/\s*(\d+)|(\d+)(?:[.,](\d+))?)$/.exec(s.trim().replace(/−/g,'-'));
  if (!m) return null;
  const d = m[4] ? BigInt(m[4]) : 10n ** BigInt((m[6]||'').length);
  if (!d) return null;
  const n = m[4] ? BigInt(m[2]||0)*d+BigInt(m[3]) : BigInt(m[5]+(m[6]||''));
  if (m[2] && BigInt(m[3])>=d) return null;
  return [m[1]==='-' ? -n:n,d];
}
function eq(a,b) {
  const x=rational(a),y=rational(b);
  return !!x && !!y && x[0]*y[1]===x[1]*y[0];
}
function grade(t,s) {
  const a=t.a; s=s.trim().toLowerCase();
  if (!s||s.length>100||t.kind==='manual') return false;
  if (t.kind==='code') return s.replace(/\s/g,'')===a;
  if(t.kind==='mixed'&&!/^\d+\s+\d+\s*\/\s*\d+$/.test(s))return false;
  if(t.kind==='sequence'){
    const xs=s.split(';').map(x=>x.trim()),ys=a.split(';');
    return xs.length===ys.length&&ys.every((y,i)=>y===xs[i]||eq(y,xs[i]));
  }
  if (t.kind==='set') {
    const xs=s.split(';'),ys=a.split(';');
    return xs.length===ys.length&&ys.every(y=>xs.some(x=>eq(x,y)));
  }
  if(t.kind==='interval') {
    if(a[0]!==s[0]||a.at(-1)!==s.at(-1))return false;
    const xs=s.slice(1,-1).split(';'),ys=a.slice(1,-1).split(';');
    return xs.length===2&&xs.every((x,i)=>eq(x,ys[i]));
  }
  if(t.kind==='reduced') {
    const n=rational(s);
    if(!n||!s.includes('/')||s.includes(' ')&&/\d\s+\d/.test(s))return false;
    if(n[1]!==rational(a)[1])return false;
  }
  return a==='да'||a==='нет' ? s===a : eq(s,a);
}
function axis(g) {
 const X=i=>32+i*296/g.gaps;
 let p='<path d="M8 40H353l-8 -5m8 5-8 5" fill="none" stroke="#294567" stroke-width="2"/>';
 for(let i=0;i<=g.gaps;i++)p+='<path d="M'+X(i)+' 34v12" stroke="#294567"/><text x="'+X(i)+'" y="65">'+(g.labels[i]||'')+'</text>';
 const dot=(i,solid)=>'<circle cx="'+X(i)+'" cy="40" r="5" fill="'+(solid?'#086456':'white')+'" stroke="#086456" stroke-width="3"/>';
 if(g.point)p+=dot(g.point.tick,true)+'<text x="'+X(g.point.tick)+'" y="24">'+g.point.label+'</text>';
 if(g.segment)p+='<path stroke="#086456" stroke-width="4" d="M32 40h296"/>'+dot(0,g.segment.leftClosed)+dot(g.gaps,g.segment.rightClosed);
 return '<svg role="img" aria-label="'+g.alt+'" class="axis" viewBox="0 0 360 74" font-size="16" text-anchor="middle">'+p+'</svg>';
}
function graph(f,[a,b],index){
 let p='';
 for(let n=10;n<=210;n+=20)p+='<path d="M'+n+' 10V210M10 '+n+'H210" stroke="#cdddeb"/>';
 p+='<path fill="none" stroke="#27445e" stroke-width="1.6" d="M10 110H213l-6 -4m6 4-6 4M110 210V7l-4 6m4-6 4 6"/>';
 const c=(x,y)=>(110+20*x).toFixed(2)+' '+(110-20*y).toFixed(2);
 const F=x=>f==='line'?a*x+b:f==='parabola'?a*(x-b)**2:a/(x-b);
 if(f==='inverse')p+='<path d="M'+c(b,-5)+'V10" stroke="#bc6317" stroke-dasharray="4 3"/>';
 let pen=false,d='';
 for(let i=-200;i<=200;i++){
   let x=i/40,y=F(x);
   if(Math.abs(y)>5){pen=false;continue}
   d+=(pen?'L':'M')+c(x,y);pen=true;
 }
 p+='<path d="'+d+'" fill="none" stroke="#056658" stroke-width="2.6"/>';
 const points=f==='line'?[0,1]:f==='inverse'?[b-1,b+1]:[b,b+1];
 points.forEach(x=>{p+='<circle r="3.2" fill="#076658" cx="'+(110+20*x)+'" cy="'+(110-20*F(x))+'"/>'});
 const name='АБВ'[index],desc='График '+name+'. Точки '+points.map(x=>'('+x+'; '+F(x)+')').join(', ')+(f==='inverse'?'. Вертикальная асимптота x = '+b:'');
 return '<svg aria-label="'+desc+'" role="img" viewBox="0 0 220 235" font-size="13">'+p+'<text x="130" y="126">1</text><text x="98" y="92">1</text><text x="206" y="126">x</text><text x="96" y="14">y</text><text x="105" y="230" font-size="16">'+name+'</text></svg>';
}
function formula(f,[a,b]){
 const sign=x=>(x<0?' − ':' + ')+Math.abs(x),k=a===1?'':a===-1?'−':String(a).replace('.',',');
 return 'y = '+(f==='line'?k+'x'+sign(b):f==='parabola'?k+'(x'+sign(-b)+')²':'<span class="frac"><span>'+a+'</span><span>x'+sign(-b)+'</span></span>');
}
function render(t){
 let q=t.q;
 if(t.axis)q+=axis(t.axis);
 let opts=t.options;
 if(t.family){
   q+='<div class="graphs">'+[...t.a].map((n,i)=>graph(t.family,t.opts[n-1],i)).join('')+'</div>';
   opts=t.opts.map(v=>formula(t.family,v));
 }
 if(opts)q+='<div class="grid">'+opts.map((o,i)=>'<div>'+(i+1)+') '+o+'</div>').join('')+'</div>';
 return q;
}
function readHash(h) {
 const [topic,part,extra]=h.replace(/^#/,'').split(':');
 if(!Object.hasOwn(HW_SETS,topic)||extra!==undefined)return null;
 const ids=part===undefined?Array.from({length:12},(_,i)=>i+1):part.split(',').map(x=>/^([1-9]|1[0-2])$/.test(x)?Number(x):0);
 return !ids.includes(0)&&new Set(ids).size===ids.length?{topic,ids}:null;
}
(function init(){
 const $=id=>document.getElementById(id), all=()=>Array.from({length:12},(_,i)=>i+1);
 let ids=all(),topic=Object.keys(HW_SETS)[0],pos=0,state=[],current;
 for (const [key,set] of Object.entries(HW_SETS)) $('topic').add(new Option(set.title,key));
 const hash=()=> '#'+topic+(ids.join()===all().join()?'':':'+ids.join());
 const base=location.protocol==='file:'?'https://mathexam.space/praktika/domashka/':location.href.split(/[?#]/)[0];
 const storageKey=()=> 'mathexam:domashka:v1:'+topic+':'+ids.join(',');
 function save(){
   try{
     sessionStorage.setItem(storageKey(),JSON.stringify({pos,state,finished:!$('results').hidden}));
     $('storage').textContent='Ответы сохраняются в этой вкладке. В ссылке их нет.';
   }catch{
     $('storage').textContent='Сохранение недоступно. При обновлении страницы ответы исчезнут.';
   }
 }
 function restore(){
   try{
     const data=JSON.parse(sessionStorage.getItem(storageKey()));
     if(!data||!Number.isInteger(data.pos)||!ids[data.pos]||
        !Array.isArray(data.state)||data.state.length!==ids.length)return false;
     const rows=data.state.map((row,i)=>{
       const value=row.value??'';
       if(typeof value!=='string'||value.length>100)throw new Error('Invalid draft');
       const s={value,hint:row.hint===true,shown:row.shown===true,saw:row.saw===true,retry:row.retry===true};
       if(row.msg){
         const t=HW_SETS[topic].tasks[ids[i]-1];
         s.ok=grade(t,value);
         s.msg=feedback(t,s);
       }
       return s;
     });
     pos=data.pos;state=rows;
     return data.finished===true;
   }catch{return false}
 }
 function reset(){
   pos=0;state=ids.map(()=>({}));
   try{sessionStorage.removeItem(storageKey())}catch{}
   view();
 }
 $('reset').onclick=()=>{
   if(window.confirm('Стереть ответы и начать этот набор заново?'))reset();
 };
 function paint(){
   $('topic').value=topic;
   $('pick').innerHTML=all().map(n=>'<button aria-pressed="'+ids.includes(n)+'">'+n+'</button>').join('');
   $('toggle').textContent=ids.length===12?'Снять выделение':'Выбрать все';
   $('note').textContent=ids.length?'Отмечено заданий — '+ids.length+'.':'Выберите хотя бы одно задание.';
   $('share').value=ids.length?base+hash():'';
   for(const id of ['start','copy','print'])$(id).disabled=!ids.length;
   paper();
 }
 function paper(){
   const set=HW_SETS[topic];
   $('paper').innerHTML='<h1>'+set.title+'</h1>'+ids.map(id=>'<article><b>№ '+id+'.</b> '+render(set.tasks[id-1])+'</article>').join('');
 }
 function pick(){
   $('setup').hidden=false;
   $('lesson').hidden=$('bottom').hidden=$('results').hidden=true;
   paint();
 }
 $('pick').onclick=e=>{
   const b=e.target.closest('button');if(!b)return;
   const n=Number(b.textContent);
   ids=ids.includes(n)?ids.filter(x=>n!==x):[...ids,n].sort((a,b)=>a-b);paint();
   $('pick').children[n-1].focus();
 };
 $('topic').onchange=e=>{topic=e.target.value;paint()};
 $('toggle').onclick=()=>{ids=ids.length===12?[]:all();paint()};
 $('start').onclick=()=>{if(ids.length)location.hash=hash()};
 $('copy').onclick=async()=>{
   try{await navigator.clipboard.writeText($('share').value);$('note').textContent='Ссылка скопирована.'}
   catch{$('share').focus();$('share').select();$('note').textContent='Ссылка выделена. Скопируйте её.'}
 };
 $('print').onclick=$('print2').onclick=()=>window.print();
 $('change').onclick=()=>{location.hash=''};
 function view(){
   $('lesson').hidden=false;$('results').hidden=true;
   const set=HW_SETS[topic],t=set.tasks[ids[pos]-1];current=t;
   const s=state[pos];
   $('position').textContent='Задание '+(pos+1)+' из '+ids.length+' · № '+ids[pos]+' в наборе';
   $('name').textContent=set.title;$('task').innerHTML=render(t);
   $('entry').value=s.value||'';
   $('feedback').textContent=s.msg||'';
   $('feedback').className=s.ok?'ok':'';
   $('form').hidden=t.kind==='manual';$('manual').hidden=t.kind!=='manual';
   $('format').textContent=t.kind==='code'?'Запиши номер или последовательность цифр.':t.kind==='sequence'?'Разделяй части ответа точкой с запятой.':t.kind==='interval'?'Концы раздели точкой с запятой. Сохрани скобки.':t.kind==='set'?'Разделяй числа точкой с запятой.':t.a==='да'||t.a==='нет'?'Да или нет.':'Введи только число. Для дробей подойдут записи 3/4, 1 1/2 или 0,75.';
   $('help').innerHTML=t.h;$('help').hidden=!s.hint;
   $('key').innerHTML='<strong>Ответ</strong> '+t.a+(t.s?'<p>'+t.s+'</p>':'');$('key').hidden=!s.shown;
   $('back').disabled=pos===0;$('next').textContent=pos===ids.length-1?'К итогам':'Далее';
   $('name').focus();save();
 }
 $('entry').oninput=()=>{let s=state[pos];s.value=$('entry').value;s.ok=false;s.msg='';$('feedback').textContent='';save()};
 function feedback(t,s){
   return s.ok?'Верно!':t.kind==='reduced'&&eq(s.value,t.a)?'Значение верное. Сократи дробь.':'Пока не совпало. Проверь запись и попробуй ещё раз.';
 }
 $('form').onsubmit=e=>{
   e.preventDefault();
   let s=state[pos];s.value=$('entry').value;
   if(!s.value.trim())return;
   s.ok=grade(current,s.value);
   if(!s.ok)s.retry=true;
   s.msg=feedback(current,s);save();
   $('feedback').textContent=s.msg;$('feedback').className=s.ok?'ok':'';
   if(!s.ok){$('entry').focus();$('entry').select()}
 };
 $('hint').onclick=()=>{if(!state[pos].ok)state[pos].hint=true;$('help').hidden=false;save()};
 $('reveal').onclick=()=>{let s=state[pos];s.shown=true;if(!s.ok)s.saw=true;$('key').hidden=false;save()};
 $('back').onclick=()=>{if(pos){pos--;view()}};
 $('next').onclick=()=>{
   if(pos+1<ids.length){pos++;view();return}
   finish();
 };
 function finish(){
   $('lesson').hidden=true;$('results').hidden=false;save();
   let done=state.filter(s=>s.ok&&!s.saw).length;
   const todo=ids.filter((_,i)=>!state[i].ok||state[i].saw);
   $('stat').textContent='Верно до просмотра ответа — '+done+' из '+ids.length+'. С первого раза без подсказки — '+state.filter(s=>s.ok&&!s.saw&&!s.hint&&!s.retry).length+'.';
   $('review').textContent=todo.length?'Повторить или проверить с учителем — № '+todo.join(', ')+'.':'Все задания решены.';
   $('retry').textContent=todo.length?'Повторить отмеченные':'Решить ещё раз';
   $('retry').onclick=()=>{
     if(!todo.length||todo.length===ids.length){reset();return}
     freshRoute='#'+topic+':'+todo.join();
     location.hash=freshRoute;
   };
   $('finish').focus();
 };
 $('restart').onclick=()=>{pos=0;view()};
 let freshRoute=null;
 function run(){
   const route=readHash(location.hash);
   if(!route){pick();if(location.hash)$('note').textContent='Неверная ссылка. Выберите задания заново.';return}
   topic=route.topic;ids=route.ids;pos=0;state=ids.map(()=>({}));paper();
   $('setup').hidden=true;$('bottom').hidden=false;
   const fresh=freshRoute===location.hash;
   freshRoute=null;
   if(fresh)reset();
   else if(restore())finish();
   else view();
 }
 window.addEventListener('hashchange',run);run();
})();
