/* Guided common-denominator practice. Existing standalone checks and managed bank are retained. */
(function(root){
'use strict';
const exercises=[[7,16,3,8,'+'],[7,8,5,6,'−'],[14,75,13,30,'<'],[17,20,7,25,'+'],[25,42,55,147,'−'],[13,55,3,22,'+'],[13,105,17,42,'+'],[17,80,4,56,'−'],[21,225,14,375,'+'],[13,750,7,450,'−'],[3,20,1,4,'+'],[5,18,1,6,'−']];
// Keep the same denominators and operation. The learner now decides how to
// get to the answer. These short exercises do not enter the five-question check.
const variants=[
  [[5,1],[3,3]], [[5,1],[7,1]], [[37,11],[25,10]], [[13,9],[7,12]],
  [[17,32],[23,47]], [[17,1],[19,7]], [[11,7],[17,1]], [[19,5],[23,9]],
  [[12,13],[24,17]], [[19,11],[23,11]], [[7,1],[1,3]], [[7,1],[13,1]]
];
function gcd(a,b){while(b){[a,b]=[b,a%b]}return Math.abs(a)}
function prime(n){if(!Number.isInteger(n)||n<2)return false;for(let p=2;p*p<=n;p++)if(n%p===0)return false;return true}
function factors(n){const out=[];for(let p=2;p*p<=n;p++)while(n%p===0){out.push(p);n/=p}if(n>1)out.push(n);return out}
function missing(a,b){const available=a.slice();return b.filter(p=>{const i=available.indexOf(p);if(i<0)return true;available.splice(i,1);return false})}
function plan(t){const [a,b,c,d,op]=t,L=b/gcd(b,d)*d,m=L/b,k=L/d,u=a*m,v=c*k,N=op==='+'?u+v:u-v,g=gcd(N,L);return {a,b,c,d,op,L,m,k,u,v,N,g,compare:u===v?'=':u<v?'<':'>',base:Math.max(b,d)}}
const css=`
#fraction-guided{--fg-ink:#183d32;--fg-green:#205e4b;--fg-line:#c6dacb;--fg-soft:#e6f1e9;color:var(--fg-ink);font:18px/1.45 system-ui,sans-serif;margin:12px 0 22px;min-width:0}
#fraction-guided *{box-sizing:border-box}#fraction-guided [hidden]{display:none!important}
#fraction-guided h2{font-size:clamp(22px,4vw,30px);line-height:1.25;margin:0 0 12px;letter-spacing:0}#fraction-guided p{margin:7px 0}
.fg-panel{padding:clamp(14px,3vw,28px);background:#fffdf8;border:1px solid var(--fg-line);border-radius:20px;margin-top:14px}
.fg-top,.fg-actions{display:flex;flex-wrap:wrap;align-items:center;gap:10px;justify-content:space-between}.fg-actions{justify-content:center;margin-top:18px}
#fraction-guided button,#fraction-guided select,#fraction-guided input{font:inherit;min-height:46px;border:1px solid #91b49e;border-radius:10px;color:inherit;background:white;padding:8px 12px}#fraction-guided button{cursor:pointer;font-weight:650}#fraction-guided button.primary{background:var(--fg-green);color:white;border-color:var(--fg-green);min-width:min(230px,100%)}#fraction-guided button:disabled{opacity:.65;cursor:default}#fraction-guided :focus-visible{outline:3px solid #bb793a;outline-offset:3px}
.fg-top select{max-width:100%;min-width:0;flex:1}.fg-count{font-size:16px;color:#45675a}.fg-stage{font-weight:700;color:var(--fg-green);font-size:17px}.fg-math{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:clamp(6px,1.8vw,18px);font:clamp(25px,5vw,39px)/1.16 Georgia,serif;margin:16px 0;min-width:0}.fg-frac{display:inline-flex;vertical-align:middle;align-items:stretch;flex-direction:column;text-align:center;line-height:1.16;white-space:nowrap;margin:0 .1em;font-family:Georgia,serif}.fg-frac>span:first-child{padding:0 .15em .08em;border-bottom:1.8px solid currentColor}.fg-frac>span:last-child{padding:.08em .15em 0}.fg-slash{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}#heroSymbol{font-size:clamp(26px,4vw,38px)}.fg-blank{width:clamp(57px,13vw,108px);max-width:100%;text-align:center;font-family:Georgia,serif!important;padding:4px!important;font-size:clamp(22px,4vw,32px)!important}.fg-frac input.fg-blank{min-height:40px}.fg-expression{background:var(--fg-soft);padding:12px;border-radius:14px;min-height:100px}.fg-columns{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:14px auto;max-width:490px}.fg-column{text-align:center;background:#f4f7f2;padding:9px;border-radius:12px}.fg-column.active{outline:2px solid #4c9875}.fg-column table{border-collapse:collapse;margin:0 auto;font:clamp(20px,4vw,29px)/1.35 Georgia,serif}.fg-column td{padding:1px 8px;text-align:right}.fg-column td+td{border-left:2px solid #285a46;color:#905326;text-align:left}.fg-primes,.fg-chips{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin:12px 0}.fg-pair-row{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin:8px 0}.fg-pair-row .fg-chips{justify-content:flex-start;flex:1;min-width:0}.fg-chips button.fg-paired:disabled{background:var(--fg-pair-color,#dcebd7);color:#325d40;opacity:1;border-color:#8ba891}.fg-chips button[aria-pressed=true]{background:#205e4b;color:white}.fg-note{background:#fff0d8;color:#734417;border-radius:12px;padding:12px;margin-top:12px!important;white-space:pre-line}.fg-feedback{min-height:27px;text-align:center;margin:10px 0!important;font-weight:600}.fg-ok{color:#206b44}.fg-error{color:#a03624}.fg-rule{font-size:16px;color:#426357}.fg-mark{color:#246b52;font-weight:700}
#fraction-guided .fg-extra{display:block;margin:12px auto 0;font-size:16px}
#fraction-guided .fg-bar{position:relative;height:29px;outline:1px solid #447764;border-radius:4px;overflow:hidden;background:#fff}
.fg-bar>span{display:block;height:100%;background:#7ab99f}
.fg-strip+.fg-strip .fg-bar>span{background:#e2a566}
.fg-bar::before,.fg-bar::after{content:'';position:absolute;inset:0;background:repeating-linear-gradient(to right,transparent 0 calc(100% / var(--fg-parts) - 1px),#315847 calc(100% / var(--fg-parts) - 1px) calc(100% / var(--fg-parts)))}
.fg-bar::after{opacity:0;--fg-parts:var(--fg-fine)}
.fg-divided .fg-bar::after{opacity:.7}
@media(prefers-reduced-motion:no-preference){.fg-bar::after{transition:opacity .25s ease-in}}
.fg-strip{display:grid;grid-template-columns:auto minmax(0,1fr);align-items:center;gap:12px;margin:8px auto}
.fg-strip>span{display:inline-flex;align-items:center;justify-content:center;gap:4px;min-width:2.4em;font-size:20px}
.fg-strips{background:var(--fg-soft);border-radius:12px;padding:8px 12px;margin:12px auto;max-width:520px}
.fg-strips p{font-size:16px}
#fraction-guided .fg-computation{display:inline-flex;gap:6px;align-items:center}
#fraction-guided .fg-feedback:empty{display:none}
#fraction-guided [data-sign]{min-width:56px;font-size:24px;line-height:1.2}
#fraction-guided input.fg-blank{min-height:44px}
#fraction-guided .fg-panel,#fraction-guided .fg-expression{scroll-margin-top:76px}
#fraction-guided .fg-top select{min-width:140px}
@media(min-width:800px){
 .fg-convert{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;align-items:center}
 .fg-convert .fg-strips{width:100%}
}
@media(max-width:380px){#fraction-guided .fg-top{gap:6px}#fraction-guided .fg-top select{flex:1 0 100%}}
#view-practice[data-fg-mode=guided]>:not(#fraction-guided):not(#fg-toggle){display:none!important}#view-practice[data-fg-mode=legacy] #fraction-guided{display:none!important}#fg-toggle{display:block;margin:10px auto 16px;color:#205e4b;background:white;padding:8px 12px;border:1px solid #91b49e;border-radius:10px;min-height:44px;font:inherit;cursor:pointer}
@media(max-width:450px){#fraction-guided{font-size:17px}.fg-panel{padding:12px}.fg-top{justify-content:flex-start}.fg-math{gap:6px}.fg-column td{padding:0 5px}.fg-actions button.primary{width:100%}}
`;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const frac=(n,d)=>`<span class="fg-frac" role="math"><span>${n}</span><span class="fg-slash">/</span><span>${d}</span></span>`;
const blank=(id,label)=>`<input class="fg-blank" id="fg-${id}" aria-label="${esc(label)}" inputmode="numeric" autocomplete="off" maxlength="8">`;
const eq=p=>`${frac(p.a,p.b)} <span>${p.op==='<'?'□':p.op}</span> ${frac(p.c,p.d)}`;
// A whole strip for small denominators. For a very fine grid, magnify one
// part of each whole by the same factor. This keeps the new units equal.
function strips(p){
 const zoom=p.L>36;
 const strip=(n,d,k)=>{
   const width=zoom?100*k/Math.max(p.m,p.k):100;
   const parts=zoom?1:d, fine=zoom?k:p.L;
   return `<div class="fg-strip"><span>${frac(zoom?1:n,d)}</span>
     <div aria-hidden="true"><div class="fg-bar" style="width:${width}%;--fg-parts:${parts};--fg-fine:${fine}">
       <span style="width:${zoom?100:100*n/d}%"></span></div></div></div>`;
 };
 return `<div class="fg-strips" id="fg-strips">
    <p>${zoom?'По одной доле каждой дроби. Масштаб одинаковый.':'На равных полосках закрашены части из примера.'}</p>
    ${strip(p.a,p.b,p.m)}${strip(p.c,p.d,p.k)}
    <p id="fg-units" aria-live="polite"></p>
    <button type="button" class="fg-extra" id="fg-split" aria-controls="fg-units">Разделить на равные доли</button>
 </div>`;
}
function mount(host){
 if(!host||host.dataset.fgMounted)return;host.dataset.fgMounted='1';
 const doc=host.ownerDocument;const style=doc.createElement('style');style.textContent=css;doc.head.append(style);
 let index=0,p,rows,rem,div,side,stage,chosen,pairs,pending,solved=new Set(),help=false,draft={};
 let variant,assisted,missed,fast;
 const $=id=>host.querySelector('#fg-'+id);
 // Only the standalone page owns a series. A guided completion must never
 // be added to the five-question assessment or to the independent tally.
 const standalone=host.id==='fraction-guided'&&host.parentElement?.id==='view-practice'
   &&root.self===root.top&&!root.MathExamBookEdition&&!root.MathExamRemediationManaged;
 const ownerKey='mathExamBasics.fraction-common-denominator.v1';
 const seriesKey='mathExamBasics.fraction-common-denominator.guided.v1';
 const ids=exercises.map(t=>t.join('|'));
 function saveSeries(){
   if(!standalone)return;
   try{
     root.localStorage.setItem(seriesKey,JSON.stringify({
       solved:[...solved].map(i=>ids[i]), current:ids[index], variant,
       finished:stage==='finish', assisted, missed
     }));
   }catch{} // Storage can be disabled. Keep the in-memory session usable.
 }
 function resumeSeries(){
   let saved;
   if(standalone)try{saved=JSON.parse(root.localStorage.getItem(seriesKey))}catch{}
   if(!Array.isArray(saved?.solved))return reset(0,0,false,false);
   solved=new Set(saved.solved.map(id=>ids.indexOf(id)).filter(i=>i>=0));
   const i=ids.indexOf(saved.current);
   if(i<0)return reset(0,0,false,false);
   const n=Number.isInteger(saved.variant)&&saved.variant>0&&saved.variant<=variants[i].length
     &&solved.has(i)?saved.variant:0;
   reset(i,n,n!==0&&saved.assisted===true,false,saved);
 }
 function reset(i,number=0,guide=false,focus=true,resume=null){
   index=i;
   variant=number;
   assisted=guide;
   missed=fast=false;
   const task=exercises[i].slice();
   if(number)[task[0],task[2]]=variants[i][number-1];
   p=plan(task);
   rows=[[],[]];rem=[p.b,p.d];div=null;side=0;chosen=new Set();pairs=[];pending=[null,null];
   stage=number&&!guide?'trial':'factor';
   if(resume?.finished===true&&solved.has(i))stage='finish';
   if(number&&resume?.missed===true)missed=true;
   help=false;draft={};render(focus);
   saveSeries();
 }
 const result=(s,ok=false)=>{const box=$('feedback');box.textContent=s;box.className='fg-feedback '+(ok?'fg-ok':'fg-error')};
 function value(id){const raw=$(id)?.value.trim()||'';return /^\d+$/.test(raw)?Number(raw):NaN}
 function unpaired(j) {
   return rows[j].filter((_,i) => !pairs.some(pair => pair[j] === i));
 }
 function checkDenominator(n) {
   if (!Number.isSafeInteger(n)||n<1) return 'Введи целое число больше нуля.';
   if (n===p.L) return '';
   if (!(n%p.b||n%p.d)) return 'Это общий знаменатель. Попробуй уменьшить его так, чтобы он по-прежнему делился на оба числа.';
   if (n%p.b===0||n%p.d===0) {
     const [yes,no]=n%p.b===0?[p.b,p.d]:[p.d,p.b];
     return `${n} делится на ${yes}, но при делении на ${no} остаётся ${n%no}. Нужны два деления без остатка.`;
   }
   return `${n} не делится нацело ни на ${p.b}, ни на ${p.d}. Перебери кратные числа ${p.base}.`;
 }
 function nextHint() {
   if (stage==='fast') return `Проверь, делится ли ${p.base} на ${Math.min(p.b,p.d)}. Если есть остаток, прибавляй по ${p.base} и проверяй снова.`;
   if (stage === 'factor') {
     const n = rem[side];
     if (div !== null) return 'Какое число при умножении на ' + div + ' даёт ' + n + '?';
     if (prime(n)) return n + ' — простое число. На какое число, кроме единицы, оно делится?';
     if (n%2 === 0) return 'Последняя цифра числа ' + n + ' чётная. Проверь делимость на 2.';
     if (n%3 === 0) return 'Сложи цифры числа ' + n + '. Делится ли их сумма на 3?';
     if (n%5 === 0) return 'Проверь последнюю цифру числа ' + n + '. Делится ли оно на 5?';
     return 'Проверь делимость числа ' + n + ' на ' + factors(n)[0] + '.';
   }
   if (stage === 'pair') {
     const selected = pending.findIndex(i => i !== null);
     if (selected >= 0) {
       const v = rows[selected][pending[selected]];
       return unpaired(1-selected).includes(v) ? 'Выбрано ' + v + '. Найди свободное такое же число в другой строке.' :
         'Для числа ' + v + ' свободной пары нет. Нажми на него ещё раз, чтобы снять выбор.';
     }
     const same = unpaired(0).find(v => unpaired(1).includes(v));
     return same ? 'В обеих строках ещё есть ' + same + '. Выбери по одному такому множителю в каждой строке.' :
       'Одинаковых свободных множителей в двух строках уже нет. Нажми «Все пары найдены».';
   }
   if (stage === 'build') {
     const j = p.b >= p.d ? 1 : 0;
     const extra = unpaired(j);
     if (!extra.length) return p.base + ' уже делится на ' + Math.min(p.b,p.d) + '. Дополнительных множителей нет. Запиши большее число.';
     const missingIndex = rows[j].findIndex((_,i) => !chosen.has(i) && !pairs.some(pair => pair[j] === i));
     if (missingIndex >= 0) return 'В разложении числа ' + Math.min(p.b,p.d) + ' остался множитель ' + rows[j][missingIndex] + ' без пары. Выбери его.';
     return 'Всё нужное выбрано. Вычисли ' + p.base + ' · ' + extra.join(' · ') + '.';
   }
   if (stage === 'multipliers' || stage === 'convert') {
     const divide = stage === 'multipliers';
     const first = divide ? value('m') !== p.m : value('u') !== p.u;
     if (!first && (divide ? value('k') === p.k : value('v') === p.v)) return 'Оба числа подходят. Нажми «Проверить шаг».';
     const start = first ? 'Первая дробь. ' : 'Первая строка верна. Вторая дробь. ';
     const [n,d,k] = first ? [p.a,p.b,p.m] : [p.c,p.d,p.k];
     const v=value(divide?(first?'m':'k'):(first?'u':'v'));
     if(v===p.L)return start+(divide?
       'Это общий знаменатель. На какое число надо умножить '+d+', чтобы получить '+p.L+'?':
       'Это число под чертой. Каким станет числитель '+n+', если каждую долю разделили на '+k+' частей?');
     if(divide&&v===(first?p.k:p.m)&&p.m!==p.k)return start+'Этот множитель подходит для другой дроби. Проверь, чему равно '+p.L+' : '+d+'.';
     if(!divide&&v===k&&n>1)return start+'Это дополнительный множитель. Во сколько раз нужно увеличить числитель '+n+'?';
     if (divide) return start + 'На что умножить ' + d + ', чтобы получить ' + p.L + '? Вычисли ' + p.L + ' : ' + d + '.';
     if (k!==1 && value(first?'u':'v')===n)
       return start + `Каждую из ${n} долей разделили на ${k} равных частей. Теперь посчитай все части, ${n} · ${k}.`;
     return start + (k === 1 ? 'Знаменатель уже равен ' + p.L + '. Оставь числитель без изменения.' :
       'Знаменатель умножили на ' + k + '. Вычисли новый числитель: ' + n + ' · ' + k + '.');
   }
   if (stage === 'operate') {
     if (p.op === '<') return 'Обе дроби со знаменателем ' + p.L + '. Сравни ' + p.u + ' и ' + p.v + '. '+
       (p.u===p.v?'Что ставят между одинаковыми числами?':'Направь острый угол знака к меньшему числу.');
     if(value('n')===p.L&&p.N!==p.L)return 'Это общий знаменатель, он остаётся под чертой. Над чертой вычисли ' + p.u + ' ' + p.op + ' ' + p.v + '.';
     if(value('n')===(p.op==='+'?p.u-p.v:p.u+p.v)&&value('n')!==p.N)
       return 'Сверь знак между дробями. Какое действие надо выполнить с новыми числителями?';
     if (value('n')===(p.op==='+'?p.a+p.c:p.a-p.c) && value('n')!==p.N)
       return `В исходных дробях доли разного размера. Теперь они одинаковые. Вычисли ${p.u} ${p.op} ${p.v}.`;
     return 'Под чертой остаётся ' + p.L + '. Над чертой вычисли ' + p.u + ' ' + p.op + ' ' + p.v + '.';
   }
   if (stage === 'reduce') {
     const a = value('rn'), b = value('rd');
     if (b === 0) return 'Знаменатель не может быть нулём.';
     if (a > 0 && b > 0 && a*p.L === b*p.N) {
       if (gcd(a,b) === 1) return 'Дробь сокращена до конца. Нажми «Проверить шаг».';
       return 'Значение верно. Раздели ещё раз оба введённых числа, ' + a + ' и ' + b + ', на ' + factors(gcd(a,b))[0] + '.';
     }
     return 'Попробуй разделить ' + p.N + ' и ' + p.L + ' на ' + factors(p.g)[0] + '. Проверь, можно ли сократить ещё.';
   }
   return '';
 }
 function col(j){let n=j?p.d:p.b;let r=rows[j].map(f=>{const html=`<tr><td>${n}</td><td>${f}</td></tr>`;n/=f;return html}).join('');return `<div class="fg-column ${stage==='factor'&&side===j?'active':''}"><table aria-label="Разложение числа ${j?p.d:p.b}">${r}<tr><td>${n}</td><td>${stage==='factor'&&side===j&&div!==null?div:''}</td></tr></table></div>`}
 function advance(next){stage=next;draft={};help=false;render(true)}
 function render(focus=false){
 const step={factor:1,fast:1,pair:2,build:3,multipliers:4,convert:5,operate:6,reduce:7}[stage];
 const offset=fast&&stage!=='fast'?2:0;
 const total=(p.op==='<'||p.g===1?6:7)-(fast?2:0);
 const marker=stage==='finish'?'Готово':stage==='trial'?'Самостоятельно':`Шаг ${step-offset} из ${total}`;
 let body='',title='',action='Проверить шаг',extra='';
 const fs=rows[0],gs=rows[1],small=p.b>=p.d?gs:fs;
 const common=`<span class="fg-computation">${frac(p.u,p.L)} <span>${p.op==='<'?'□':p.op}</span> ${frac(p.v,p.L)}</span>`;
 const signs=()=>`<div class="fg-chips">${['<','=','>'].map((q,i)=>`<button type="button" aria-label="${['Меньше','Равно','Больше'][i]}" data-sign="${esc(q)}">${esc(q)}</button>`).join('')}</div>`;
 if(stage==='trial'){
   title=p.op==='<'?'Сравни дроби':'Запиши ответ дробью';
   if(p.op==='<'){body=signs();action=''}
   else{
     action='Проверить ответ';
     body=`<p>Если можно, сократи до конца.</p><div class="fg-math">${frac(blank('top','Числитель ответа'),blank('bottom','Знаменатель ответа'))}</div>`;
   }
   extra='<button type="button" id="fg-repair">Разобрать по шагам</button>';
 }
 if(stage==='fast'){
   title='Найди наименьший общий знаменатель';
   body=`<p>Какое самое маленькое положительное число делится и на ${p.b}, и на ${p.d} без остатка?</p>
       <div class="fg-math">НОК = ${blank('fast','Наименьшее общее кратное')}</div>`;
   extra='<button type="button" id="fg-long">Разложить столбиком</button>';
 }

 if(stage==='factor'){
   title='Разложи знаменатели столбиком';
   body=`<button type="button" class="fg-extra" id="fg-short">Сразу ввести НОК</button>
     <div class="fg-columns">${col(0)}${col(1)}</div>`;
   if(div===null){
     const options=[2,3,5,7,11,13].map(q=>`<button type="button" data-prime="${q}">${q}</button>`).join('');
     body+=`<p>На какой простой делитель разделим <b>${rem[side]}</b>?</p>
       <div class="fg-primes">${options}${blank('div','Простой делитель')}</div>`;
   }else body+=`<div class="fg-math">${rem[side]} : ${div} = ${blank('quot','Частное')}</div>`;
 }
 if(stage==='pair'){title='Найди одинаковые множители';const row=(j)=>`<div class="fg-pair-row"><b>${j?p.d:p.b}</b><div class="fg-chips">${rows[j].map((v,i)=>{const pair=pairs.findIndex(q=>q[j]===i);return `<button type="button" data-pair-side="${j}" data-pair-index="${i}" ${pair>=0?'disabled':''} aria-pressed="${pending[j]===i}" ${pair>=0?`class="fg-paired" style="--fg-pair-color:${['#dcebd7','#ffebc8','#e2e8fc','#f4dce9','#d6eeee'][pair%5]}"`:''}>${v}${pair>=0?' ✓':''}</button>`}).join('')}</div></div>`;body=`<div class="fg-columns">${col(0)}${col(1)}</div><p>Соедини одинаковые простые множители: нажми число в одной строке, затем такое же в другой.</p>${row(0)}${row(1)}`;action='Все пары найдены'}
 if(stage==='build'){title='Собери НОК';body=`<div class="fg-columns">${col(0)}${col(1)}</div><p>Берём большее число <b>${p.base}</b>. Выбери множители меньшего числа, которые остались без пары.</p><div class="fg-math">${p.base}${[...chosen].map(i=>' · '+small[i]).join('')}</div><div class="fg-chips">${small.map((v,i)=>`<button type="button" data-chip="${i}" ${pairs.some(q=>q[p.b>=p.d?1:0]===i)?'disabled class="fg-paired"':''} aria-pressed="${chosen.has(i)}">${v}${pairs.some(q=>q[p.b>=p.d?1:0]===i)?' ✓':''}</button>`).join('')}</div><div class="fg-math">НОК = ${blank('lcm','Наименьшее общее кратное')}</div>`}
 if(stage==='multipliers'){title='Найди дополнительные множители';body=`<div class="fg-math">НОК(${p.b}; ${p.d}) = ${p.L}</div><div class="fg-math">${p.L} : ${p.b} = ${blank('m','Первый дополнительный множитель')}</div><div class="fg-math">${p.L} : ${p.d} = ${blank('k','Второй дополнительный множитель')}</div>`}
 if(stage==='convert'){
   title='Приведи обе дроби к общему знаменателю';
   body=`<div class="fg-convert"><div>
      <div class="fg-math">${frac(p.a+' · '+p.m,p.b+' · '+p.m)} = ${frac(blank('u','Новый числитель первой дроби'),p.L)}</div>
      <div class="fg-math">${frac(p.c+' · '+p.k,p.d+' · '+p.k)} = ${frac(blank('v','Новый числитель второй дроби'),p.L)}</div>
    </div>${strips(p)}</div>`;
 }
 if(stage==='operate'){
   title=p.op==='<'?'Сравни числители':p.op==='+'?'Сложи числители':'Вычти числители';
   body=`<div class="fg-math">${common}${p.op==='<'?'':`<span class="fg-computation">= ${frac(blank('n','Числитель результата'),p.L)}</span>`}</div>`;
   if(p.op==='<'){body+=signs();action=''}
 }
 if(stage==='reduce'){title='Сократи результат';body=`<div class="fg-math">${frac(p.N,p.L)} = ${frac(blank('rn','Числитель сокращённой дроби'),blank('rd','Знаменатель сокращённой дроби'))}</div>`}
 if(stage==='finish'){
   title='Пример решён!';
   const final=p.op==='<'?`${frac(p.a,p.b)} ${esc(p.compare)} ${frac(p.c,p.d)}`:
     `${common}<span class="fg-computation">= ${frac(p.N,p.L)}</span>${p.g>1?`<span class="fg-computation">= ${frac(p.N/p.g,p.L/p.g)}</span>`:''}`;
   const message=assisted?'Выполнено с помощью. Попробуй следующий пример без подсказки.':
     variant?(missed?'Ошибка исправлена.':'Получилось с первой попытки!'):'Все шаги выполнены. Теперь проверь себя на другом примере.';
   body=`<div class="fg-math">${final}</div><p class="fg-mark">${message}</p>`;
   action=solved.size===exercises.length?'Решить пять заданий без подсказок':'Следующий пример →';
   if(variant<variants[index].length)
     extra='<button type="button" id="fg-try">Похожий пример без подсказки</button>';
 }
 const hint=stage!=='finish'&&stage!=='trial';
 const options=exercises.map((_,i)=>{
   const option=`<option value="${i}" ${i===index?'selected':''}>Пример ${i+1}</option>`;
   return (i===8?'<optgroup label="Большие знаменатели">':'')+option+(i===9?'</optgroup>':'');
 }).join('');
 host.innerHTML=`<div class="fg-top">
    <span class="fg-count">${variant?'К примеру '+(index+1):'Пример '+(index+1)+' из '+exercises.length} · решено ${solved.size}</span>
    <select id="fg-select" aria-label="Выбрать пример">${options}</select>
  </div>
  <div class="fg-math fg-expression" aria-label="Исходные дроби">${eq(p)}</div>
  <section class="fg-panel"><p class="fg-stage">${marker}</p><h2>${title}</h2>${body}
    <p id="fg-feedback" class="fg-feedback" role="status" aria-live="polite"></p>
    <div class="fg-actions">
      ${action?`<button type="button" class="primary" id="fg-check">${action}</button>`:''}
      ${hint?`<button type="button" id="fg-help" aria-expanded="${help}">${help?'Скрыть подсказку':'Подсказка'}</button>`:''}
      ${extra}
    </div>
    ${hint?`<p id="fg-hint" class="fg-note" ${help?'':'hidden'}></p>`:''}
  </section>`;
 for(const [id,v] of Object.entries(draft))if($(id))$(id).value=v;
 if(help)$('hint').textContent=nextHint();
 const fields=[...host.querySelectorAll('input')];
 fields.forEach((el,i)=>{
   const next=fields[i+1];
   el.setAttribute('enterkeyhint',next?'next':'done');
   el.oninput=()=>{draft[el.id.slice(3)]=el.value;if(help)$('hint').textContent=nextHint()};
   el.onkeydown=e=>{
     if(e.key!=='Enter'||e.isComposing||e.repeat)return;
     e.preventDefault();
     if(next&&!next.value){next.focus();return}
     check();
   };
 });
 $('select').onchange=()=>reset(Number($('select').value));
 if($('check'))$('check').onclick=check;
 if($('help'))$('help').onclick=()=>{
   help=!help;
   if(help)assisted=true;
   $('hint').textContent=nextHint();
   $('hint').hidden=!help;
   $('help').textContent=help?'Скрыть подсказку':'Подсказка';
   $('help').setAttribute('aria-expanded',String(help));
 };
 if($('try'))$('try').onclick=()=>reset(index,variant+1);
 if($('repair'))$('repair').onclick=()=>reset(index,variant,true);
 if($('short'))$('short').onclick=()=>{fast=true;stage='fast';help=false;render(true)};
 if($('long'))$('long').onclick=()=>{fast=false;stage='factor';help=false;render(true)};
 if($('split'))$('split').onclick=()=>{
   const fine=$('strips').classList.toggle('fg-divided');
   $('split').textContent=fine?'Вернуть исходные доли':'Разделить на равные доли';
   $('units').innerHTML=fine?`Длина та же. Теперь каждая маленькая доля равна ${frac(1,p.L)} целого.`:'';
 };
 host.querySelectorAll('[data-prime]').forEach(b=>b.onclick=()=>choosePrime(Number(b.dataset.prime)));
 host.querySelectorAll('[data-chip]').forEach(b=>b.onclick=()=>{
   const i=Number(b.dataset.chip);
   if(chosen.has(i))chosen.delete(i);else chosen.add(i);
   render();
   host.querySelector('[data-chip="'+i+'"]').focus();
 });
 host.querySelectorAll('[data-pair-side]').forEach(b=>b.onclick=()=>pairClick(Number(b.dataset.pairSide),Number(b.dataset.pairIndex)));
 host.querySelectorAll('[data-sign]').forEach(b=>b.onclick=()=>{
   if(b.dataset.sign===p.compare){finish();return}
   if(stage==='trial'){
     missed=true;saveSeries();
     result(`Сначала найди общее кратное чисел ${p.b} и ${p.d}. Сравни числители после приведения к этому знаменателю.`);
   }else result(nextHint());
 });
 if(focus){
   const target=host.querySelector('input,[data-sign],[data-pair-side]:not(:disabled),[data-chip]:not(:disabled),#fg-check');
   target?.focus({preventScroll:true});
   const panel=host.querySelector('.fg-panel');
   const top=stage==='trial'||stage==='fast'||stage==='factor'&&!rows[0].length&&div===null?host.querySelector('.fg-expression'):panel;
   if(target&&(target.getBoundingClientRect().bottom>doc.defaultView.innerHeight||top.getBoundingClientRect().top<0))
     top.scrollIntoView?.({block:'start'});
 }
 }
 function choosePrime(n){if(!prime(n)){result((Number.isInteger(n)?'Нужно простое число. ':'Введи делитель или выбери его кнопкой. ')+nextHint());return}if(rem[side]%n!==0){result(`${rem[side]} не делится на ${n} без остатка. `+nextHint());return}div=n;draft={};help=false;render(true)}
 function pairClick(j,i){
   if(pairs.some(q=>q[j]===i))return;
   pending[j]=pending[j]===i?null:i;
   const ready=pending.every(x=>x!==null);
   const mismatch=ready&&rows[0][pending[0]]!==rows[1][pending[1]];
   if(ready){
     if(!mismatch)pairs.push(pending.slice());
     pending=[null,null];
   }
   render();
   if(mismatch)result('Для пары нужны одинаковые простые множители. '+nextHint());
   const target=unpaired(0).some(v=>unpaired(1).includes(v))
     ?host.querySelector('[data-pair-side="'+(pending[j]===null?0:1-j)+'"]:not(:disabled)'):$('check');
   target?.focus({preventScroll:true});
 }
 function finish(){if(!variant)solved.add(index);advance('finish');saveSeries()}
 function checkTrial(){
   if(p.op==='<')return;
   const a=value('top'),b=value('bottom');
   if(!Number.isInteger(a)||!Number.isInteger(b)){result('Введи два целых числа. Числитель сверху, знаменатель снизу.');return}
   missed=missed||a!==p.N/p.g||b!==p.L/p.g;
   if(missed)saveSeries();
   if(!b){result('Знаменатель не может быть нулём.');return}
   if(a*p.L===b*p.N){
     if(gcd(a,b)===1){finish();return}
     result('Значение верно. На какое число ещё можно разделить и числитель, и знаменатель?');
   }else if(b===p.b+p.d||p.op==='−'&&b===p.b-p.d){
     result(`Знаменатель показывает размер доли. Найди число, которое делится и на ${p.b}, и на ${p.d}.`);
   }else if(b===p.L && a===(p.op==='+'?p.a+p.c:p.a-p.c)){
     result('Знаменатель верный. При изменении размера долей нужно пересчитать и числители. Во сколько раз изменилась каждая доля?');
   }else if(b===p.L && a===(p.op==='+'?p.u-p.v:p.u+p.v)){
     result('Проверь знак между дробями. Что нужно сделать с новыми числителями?');
   }else if(b===p.L){
     const [n,d]=p.k>1?[p.c,p.d]:[p.a,p.b];
     result(`Общий знаменатель верный. Во сколько раз увеличили ${d}? Во столько же раз увеличь ${n}.`);
   }else if(b===p.L/p.g){
     result('Проверь сокращение. На какое число ты разделил знаменатель? На него же раздели числитель.');
   }else result(`Приведи дроби к общему знаменателю. Начни с числа ${p.base} и перебирай его кратные, пока число не разделится на ${Math.min(p.b,p.d)} без остатка.`);
 }
 function check(){if(stage==='finish'){
   const assessment = doc.querySelector('#view-practice [data-route="check"]');
   if(solved.size === exercises.length && assessment) assessment.click();
   else reset((index+1)%exercises.length);
   return;
 }
 if(stage==='trial'){checkTrial();return}
 if(stage==='fast'){
   const reason=checkDenominator(value('fast'));
   if(reason){result(reason);$('fast').select();return}
   advance('multipliers');return;
 }
 if(stage==='factor'){if(div===null){choosePrime(value('div'));return}if(value('quot')!==rem[side]/div){result(nextHint());return}rows[side].push(div);rem[side]/=div;div=null;draft={};help=false;if(rem[side]===1){if(side===0)side=1;else{advance('pair');return}}render(true);return}
 if(stage==='pair'){const left=rows[0].filter((_,i)=>!pairs.some(q=>q[0]===i)),right=rows[1].filter((_,i)=>!pairs.some(q=>q[1]===i));if(left.some(v=>right.includes(v))){result('Одинаковые множители ещё остались. '+nextHint());return}advance('build');return}
 if(stage==='build'){const big=p.b>=p.d?rows[0]:rows[1],small=p.b>=p.d?rows[1]:rows[0],need=missing(big,small).sort((a,b)=>a-b),picked=[...chosen].map(i=>small[i]).sort((a,b)=>a-b);if(need.join(',')!==picked.join(',')){result(nextHint());return}if(value('lcm')!==p.L){result(checkDenominator(value('lcm'))+' '+nextHint());return}advance('multipliers');return}
 if(stage==='multipliers'){if(value('m')!==p.m||value('k')!==p.k){result(nextHint());$(value('m')!==p.m?'m':'k').select();return}advance('convert');return}
 if(stage==='convert'){if(value('u')!==p.u||value('v')!==p.v){result(nextHint());$(value('u')!==p.u?'u':'v').select();return}advance('operate');return}
 if(stage==='operate'){if(p.op==='<')return;if(value('n')!==p.N){result(nextHint());return}if(p.g>1)advance('reduce');else finish();return}
 if(stage==='reduce'){if(value('rn')!==p.N/p.g||value('rd')!==p.L/p.g){result(nextHint());return}finish()}}
 if(standalone)doc.getElementById('resetAll')?.addEventListener('click',()=>{
   // The page removes its own record only after the learner confirms.
   try{
     if(root.localStorage.getItem(ownerKey)!==null)return;
     solved.clear();
     reset(0,0,false,false);
     root.localStorage.removeItem(seriesKey);
   }catch{}
 });
 resumeSeries();
}
// Turn visible textual fraction notation into stacked notation, without changing source strings or inputs.
function typeset(container){const doc=container.ownerDocument;function scan(node){if(node.nodeType===3){const s=node.nodeValue;if(!/\d+\s*\/\s*\d+/.test(s))return;const frag=doc.createDocumentFragment();let end=0;for(const m of s.matchAll(/(?<![\w/])([−-]?\d+)\s*\/\s*(\d+)(?![\w/])/g)){frag.append(doc.createTextNode(s.slice(end,m.index)));const span=doc.createElement('span');span.className='fg-frac';span.setAttribute('role','math');for(const [i,v] of [m[1],'/',m[2]].entries()){const a=doc.createElement('span');a.textContent=v;if(i===1)a.className='fg-slash';span.append(a)}frag.append(span);end=m.index+m[0].length}if(end){frag.append(doc.createTextNode(s.slice(end)));node.replaceWith(frag)}return}if(node.nodeType!==1||node.matches('script,style,input,textarea,select,svg,.fg-frac,#fraction-guided,#homePct,#statBest,#statLearn,#resultScore,#practiceTarget,.check-progress,.meter-top'))return;[...node.childNodes].forEach(scan)}scan(container)}
function boot(){if(root.MathExamRemediationManaged||root.self!==root.top||new URLSearchParams(root.location.search).get('board')==='1'||root.MathExamBookEdition)return;const doc=root.document,practice=doc.getElementById('view-practice');if(!practice||practice.querySelector('#fraction-guided'))return;const host=doc.createElement('section');host.id='fraction-guided';host.setAttribute('aria-label','Пошаговое приведение к общему знаменателю');const toggle=doc.createElement('button');toggle.id='fg-toggle';toggle.type='button';toggle.textContent='Отдельные упражнения и самостоятельная проверка';practice.prepend(host,toggle);practice.dataset.fgMode='guided';mount(host);toggle.onclick=()=>{const guided=practice.dataset.fgMode==='guided';practice.dataset.fgMode=guided?'legacy':'guided';toggle.textContent=guided?'Вернуться к пошаговой тренировке':'Отдельные упражнения и самостоятельная проверка'};if(practice.hidden)doc.querySelector('[data-route="practice"]')?.click();const main=doc.querySelector('main');if(main){typeset(main);new MutationObserver(records=>{for(const record of records){if(record.type==='characterData'){if(!record.target.parentElement?.closest('#fraction-guided,.fg-frac,script,style,textarea,select,#homePct,#statBest,#statLearn,#resultScore,#practiceTarget,.check-progress,.meter-top'))typeset(record.target.parentElement)}else for(const node of record.addedNodes){const el=node.nodeType===1?node:node.parentElement;if(el&&!el.closest('#fraction-guided,.fg-frac,script,style,textarea,select,#homePct,#statBest,#statLearn,#resultScore,#practiceTarget,.check-progress,.meter-top'))typeset(el)}}}).observe(main,{childList:true,subtree:true,characterData:true})}}
root.MathExamFractionGuided={mount,plan,factors,missing,exercises};if(root.document){if(root.document.readyState==='loading')root.document.addEventListener('DOMContentLoaded',boot,{once:true});else boot()}
})(typeof window==='undefined'?globalThis:window);
