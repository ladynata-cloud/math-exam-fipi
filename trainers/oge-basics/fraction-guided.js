/* Guided common-denominator practice. Existing standalone checks and managed bank are retained. */
(function(root){
'use strict';
const exercises=[[7,16,3,8,'+'],[7,8,5,6,'−'],[14,75,13,30,'<'],[17,20,7,25,'+'],[25,42,55,147,'−'],[13,55,3,22,'+'],[13,105,17,42,'+'],[17,80,4,56,'−'],[21,225,14,375,'+'],[13,750,7,450,'−'],[3,20,1,4,'+'],[5,18,1,6,'−']];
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
.fg-top select{max-width:100%;min-width:0;flex:1}.fg-count{font-size:16px;color:#45675a}.fg-stage{font-weight:700;color:var(--fg-green);font-size:17px}.fg-math{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:clamp(6px,1.8vw,18px);font:clamp(25px,5vw,39px)/1.16 Georgia,serif;margin:16px 0;min-width:0}.fg-frac{display:inline-flex;vertical-align:middle;align-items:stretch;flex-direction:column;text-align:center;line-height:1.16;white-space:nowrap;margin:0 .1em;font-family:Georgia,serif}.fg-frac>span:first-child{padding:0 .15em .08em;border-bottom:1.8px solid currentColor}.fg-frac>span:last-child{padding:.08em .15em 0}.fg-slash{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}#heroSymbol{font-size:clamp(26px,4vw,38px)}.fg-blank{width:clamp(57px,13vw,108px);max-width:100%;text-align:center;font-family:Georgia,serif!important;padding:4px!important;font-size:clamp(22px,4vw,32px)!important}.fg-frac input.fg-blank{min-height:40px}.fg-expression{background:var(--fg-soft);padding:12px;border-radius:14px;min-height:100px}.fg-columns{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:14px auto;max-width:490px}.fg-column{text-align:center;background:#f4f7f2;padding:9px;border-radius:12px}.fg-column.active{outline:2px solid #4c9875}.fg-column table{border-collapse:collapse;margin:0 auto;font:clamp(20px,4vw,29px)/1.35 Georgia,serif}.fg-column td{padding:1px 8px;text-align:right}.fg-column td+td{border-left:2px solid #285a46;color:#905326;text-align:left}.fg-primes,.fg-chips{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin:12px 0}.fg-pair-row{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin:8px 0}.fg-pair-row .fg-chips{justify-content:flex-start;flex:1;min-width:0}.fg-chips button.fg-paired:disabled{background:var(--fg-pair-color,#dcebd7);color:#325d40;opacity:1;border-color:#8ba891}.fg-chips button[aria-pressed=true]{background:#205e4b;color:white}.fg-note{background:#fff0d8;color:#734417;border-radius:12px;padding:12px;margin-top:12px!important;white-space:pre-line}.fg-feedback{min-height:27px;text-align:center;margin:10px 0!important;font-weight:600}.fg-ok{color:#206b44}.fg-error{color:#a03624}.fg-rule{font-size:16px;color:#426357}.fg-mark{color:#246b52;font-weight:700}.fg-bar{height:30px;position:relative;border:1px solid #729382;border-radius:4px;overflow:hidden;background:#eef2ee;margin:6px 0 12px}.fg-bar>span{height:100%;display:block;background:#65a68c}.fg-bar:after{content:'';position:absolute;inset:0;background:repeating-linear-gradient(to right,transparent 0 calc(100% / var(--fg-parts) - 1px),#557a6b88 calc(100% / var(--fg-parts) - 1px) calc(100% / var(--fg-parts)))}
#view-practice[data-fg-mode=guided]>:not(#fraction-guided):not(#fg-toggle){display:none!important}#view-practice[data-fg-mode=legacy] #fraction-guided{display:none!important}#fg-toggle{display:block;margin:10px auto 16px;color:#205e4b;background:white;padding:8px 12px;border:1px solid #91b49e;border-radius:10px;min-height:44px;font:inherit;cursor:pointer}
@media(max-width:450px){#fraction-guided{font-size:17px}.fg-panel{padding:12px}.fg-top{justify-content:flex-start}.fg-math{gap:6px}.fg-column td{padding:0 5px}.fg-actions button.primary{width:100%}}
`;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const frac=(n,d)=>`<span class="fg-frac" role="math"><span>${n}</span><span class="fg-slash">/</span><span>${d}</span></span>`;
const blank=(id,label)=>`<input class="fg-blank" id="fg-${id}" aria-label="${esc(label)}" inputmode="numeric" autocomplete="off" maxlength="8">`;
const eq=p=>`${frac(p.a,p.b)} <span>${p.op==='<'?'□':p.op}</span> ${frac(p.c,p.d)}`;
function mount(host){
 if(!host||host.dataset.fgMounted)return;host.dataset.fgMounted='1';
 const doc=host.ownerDocument;const style=doc.createElement('style');style.textContent=css;doc.head.append(style);
 let index=0,p,rows,rem,div,side,stage,chosen,pairs,pending,solved=new Set(),help=false,draft={};
 const $=id=>host.querySelector('#fg-'+id);
 function reset(i){index=i;p=plan(exercises[i]);rows=[[],[]];rem=[p.b,p.d];div=null;side=0;stage='factor';chosen=new Set();pairs=[];pending=[null,null];help=false;draft={};render()}
 const result=(s,ok=false)=>{const box=$('feedback');box.textContent=s;box.className='fg-feedback '+(ok?'fg-ok':'fg-error')};
 function value(id){const raw=$(id)?.value.trim()||'';return /^\d+$/.test(raw)?Number(raw):NaN}
 function unpaired(j) {
   return rows[j].filter((_,i) => !pairs.some(pair => pair[j] === i));
 }
 function nextHint() {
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
     if (divide) return start + 'На что умножить ' + d + ', чтобы получить ' + p.L + '? Вычисли ' + p.L + ' : ' + d + '.';
     return start + (k === 1 ? 'Знаменатель уже равен ' + p.L + '. Оставь числитель без изменения.' :
       'Знаменатель умножили на ' + k + '. Вычисли новый числитель: ' + n + ' · ' + k + '.');
   }
   if (stage === 'operate') {
     if (p.op === '<') return 'Обе дроби со знаменателем ' + p.L + '. Сравни ' + p.u + ' и ' + p.v + '. Направь острый угол знака к меньшему числу.';
     return 'Под чертой остаётся ' + p.L + '. Над чертой вычисли ' + p.u + ' ' + p.op + ' ' + p.v + '.';
   }
   if (stage === 'reduce') {
     const a = value('rn'), b = value('rd');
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
 function render(focus=false){const step={factor:1,pair:2,build:3,multipliers:4,convert:5,operate:6,reduce:7,finish:7}[stage];let body='',title='',action='Проверить шаг';const fs=rows[0],gs=rows[1];const big=p.b>=p.d?fs:gs,small=p.b>=p.d?gs:fs;const common=`${frac(p.u,p.L)} <span>${p.op==='<'?'□':p.op}</span> ${frac(p.v,p.L)}`;
 if(stage==='factor'){title='Разложи знаменатели столбиком';body=`<div class="fg-columns">${col(0)}${col(1)}</div>`;if(div===null){body+=`<p>На какой простой делитель разделим <b>${rem[side]}</b>?</p><div class="fg-primes">${[2,3,5,7,11,13].map(q=>`<button type="button" data-prime="${q}">${q}</button>`).join('')}${blank('div','Простой делитель')}</div>`}else{body+=`<div class="fg-math">${rem[side]} : ${div} = ${blank('quot','Частное')}</div>`}}
 if(stage==='pair'){title='Найди одинаковые множители';const row=(j)=>`<div class="fg-pair-row"><b>${j?p.d:p.b}</b><div class="fg-chips">${rows[j].map((v,i)=>{const pair=pairs.findIndex(q=>q[j]===i);return `<button type="button" data-pair-side="${j}" data-pair-index="${i}" ${pair>=0?'disabled':''} aria-pressed="${pending[j]===i}" ${pair>=0?`class="fg-paired" style="--fg-pair-color:${['#dcebd7','#ffebc8','#e2e8fc','#f4dce9','#d6eeee'][pair%5]}"`:''}>${v}${pair>=0?' ✓':''}</button>`}).join('')}</div></div>`;body=`<div class="fg-columns">${col(0)}${col(1)}</div><p>Соедини одинаковые простые множители: нажми число в одной строке, затем такое же в другой.</p>${row(0)}${row(1)}`;action='Все пары найдены'}
 if(stage==='build'){title='Собери НОК';body=`<div class="fg-columns">${col(0)}${col(1)}</div><p>Берём большее число <b>${p.base}</b>. Выбери множители меньшего числа, которые остались без пары.</p><div class="fg-math">${p.base}${[...chosen].map(i=>' · '+small[i]).join('')}</div><div class="fg-chips">${small.map((v,i)=>`<button type="button" data-chip="${i}" ${pairs.some(q=>q[p.b>=p.d?1:0]===i)?'disabled class="fg-paired"':''} aria-pressed="${chosen.has(i)}">${v}${pairs.some(q=>q[p.b>=p.d?1:0]===i)?' ✓':''}</button>`).join('')}</div><div class="fg-math">НОК = ${blank('lcm','Наименьшее общее кратное')}</div>`}
 if(stage==='multipliers'){title='Найди дополнительные множители';body=`<div class="fg-math">НОК(${p.b}; ${p.d}) = ${p.L}</div><div class="fg-math">${p.L} : ${p.b} = ${blank('m','Первый дополнительный множитель')}</div><div class="fg-math">${p.L} : ${p.d} = ${blank('k','Второй дополнительный множитель')}</div>`}
 if(stage==='convert'){title='Приведи обе дроби к общему знаменателю';body=`<div class="fg-math">${frac(p.a+' · '+p.m,p.b+' · '+p.m)} = ${frac(blank('u','Новый числитель первой дроби'),p.L)}</div><div class="fg-math">${frac(p.c+' · '+p.k,p.d+' · '+p.k)} = ${frac(blank('v','Новый числитель второй дроби'),p.L)}</div>`;if(p.L<=36&&p.a<=p.b&&p.c<=p.d)body+=`<div aria-label="Две дробные полоски с общей сеткой">${[p.a/p.b,p.c/p.d].map((f,i)=>`<div class="fg-bar" style="--fg-parts:${p.L}"><span style="width:${100*f}%;${i?'background:#d8a070':''}"></span></div>`).join('')}</div>`}
 if(stage==='operate'){title=p.op==='<'?'Сравни числители':p.op==='+'?'Сложи числители':'Вычти числители';if(p.op==='<'){body=`<div class="fg-math">${common}</div><div class="fg-chips">${['<','=','>'].map(q=>`<button type="button" data-sign="${esc(q)}">${esc(q)}</button>`).join('')}</div>`;action=''}else{body=`<div class="fg-math">${common} = ${frac(blank('n','Числитель результата'),p.L)}</div>`}}
 if(stage==='reduce'){title='Сократи результат';body=`<div class="fg-math">${frac(p.N,p.L)} = ${frac(blank('rn','Числитель сокращённой дроби'),blank('rd','Знаменатель сокращённой дроби'))}</div>`}
 if(stage==='finish'){title='Пример решён!';body=`<div class="fg-math">${p.op==='<'?`${frac(p.a,p.b)} ${esc(p.compare)} ${frac(p.c,p.d)}`:`${common} = ${frac(p.N,p.L)}${p.g>1?' = '+frac(p.N/p.g,p.L/p.g):''}`}</div><p class="fg-mark">Все шаги выполнены.</p>`;action=solved.size===exercises.length?'Решить пять заданий без подсказок':'Следующий пример →'}
 host.innerHTML=`<div class="fg-top"><span class="fg-count">Пример ${index+1} из ${exercises.length} · решено ${solved.size}</span><select id="fg-select" aria-label="Выбрать пример">${exercises.map((_,i)=>`<option value="${i}" ${i===index?'selected':''}>Пример ${i+1}${i>=8&&i<=9?' · большие знаменатели':''}</option>`).join('')}</select></div><div class="fg-math fg-expression" aria-label="Исходные дроби">${eq(p)}</div><section class="fg-panel"><p class="fg-stage">${stage==='finish'?'Готово':`Шаг ${step} из ${p.op==='<'?6:p.g>1?7:6}`}</p><h2>${title}</h2>${body}<p id="fg-feedback" class="fg-feedback" role="status" aria-live="polite"></p><div class="fg-actions">${action?`<button type="button" class="primary" id="fg-check">${action}</button>`:''}${stage!=='finish'?`<button type="button" id="fg-help" aria-expanded="${help}">${help?'Скрыть подсказку':'Подсказка'}</button>`:''}</div><p id="fg-hint" class="fg-note" ${help?'':'hidden'}>${nextHint()}</p></section>`;
 for(const [id,v] of Object.entries(draft))if($(id))$(id).value=v;
 host.querySelectorAll('input').forEach(el=>{el.oninput=()=>{draft[el.id.slice(3)]=el.value;if(help)$('hint').textContent=nextHint()};el.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();check()}}});
 $('select').onchange=()=>reset(Number($('select').value));if($('check'))$('check').onclick=check;if($('help'))$('help').onclick=()=>{help=!help;$('hint').textContent=nextHint();$('hint').hidden=!help;$('help').textContent=help?'Скрыть подсказку':'Подсказка';$('help').setAttribute('aria-expanded',String(help))};
 host.querySelectorAll('[data-prime]').forEach(b=>b.onclick=()=>{const n=Number(b.dataset.prime);choosePrime(n)});host.querySelectorAll('[data-chip]').forEach(b=>b.onclick=()=>{const i=Number(b.dataset.chip);if(chosen.has(i))chosen.delete(i);else chosen.add(i);render();host.querySelector('[data-chip="'+i+'"]').focus()});host.querySelectorAll('[data-pair-side]').forEach(b=>b.onclick=()=>pairClick(Number(b.dataset.pairSide),Number(b.dataset.pairIndex)));host.querySelectorAll('[data-sign]').forEach(b=>b.onclick=()=>{if(b.dataset.sign!==p.compare){result(nextHint());return}finish()});
 if(focus)host.querySelector('input:not([disabled]),[data-sign],#fg-check')?.focus({preventScroll:true});
 }
 function choosePrime(n){if(!prime(n)){result((Number.isInteger(n)?'Нужно простое число. ':'Введи делитель или выбери его кнопкой. ')+nextHint());return}if(rem[side]%n!==0){result(`${rem[side]} не делится на ${n} без остатка. `+nextHint());return}div=n;draft={};help=false;render(true)}
 function pairClick(j,i){if(pairs.some(q=>q[j]===i))return;pending[j]=pending[j]===i?null:i;if(pending.every(x=>x!==null)){if(rows[0][pending[0]]!==rows[1][pending[1]]){pending=[null,null];render();result('Для пары нужны одинаковые простые множители. '+nextHint());return}pairs.push(pending.slice());pending=[null,null]}render();host.querySelector('[data-pair-side="'+j+'"]:not([disabled])')?.focus({preventScroll:true})}
 function finish(){solved.add(index);advance('finish')}
 function check(){if(stage==='finish'){
   const assessment = doc.querySelector('#view-practice [data-route="check"]');
   if(solved.size === exercises.length && assessment) assessment.click();
   else reset((index+1)%exercises.length);
   return;
 }if(stage==='factor'){if(div===null){choosePrime(value('div'));return}if(value('quot')!==rem[side]/div){result(nextHint());return}rows[side].push(div);rem[side]/=div;div=null;draft={};help=false;if(rem[side]===1){if(side===0)side=1;else{advance('pair');return}}render(true);return}
 if(stage==='pair'){const left=rows[0].filter((_,i)=>!pairs.some(q=>q[0]===i)),right=rows[1].filter((_,i)=>!pairs.some(q=>q[1]===i));if(left.some(v=>right.includes(v))){result('Одинаковые множители ещё остались. '+nextHint());return}advance('build');return}
 if(stage==='build'){const big=p.b>=p.d?rows[0]:rows[1],small=p.b>=p.d?rows[1]:rows[0],need=missing(big,small).sort((a,b)=>a-b),picked=[...chosen].map(i=>small[i]).sort((a,b)=>a-b);if(need.join(',')!==picked.join(',')){result(nextHint());return}if(value('lcm')!==p.L){result(nextHint());return}advance('multipliers');return}
 if(stage==='multipliers'){if(value('m')!==p.m||value('k')!==p.k){result(nextHint());$(value('m')!==p.m?'m':'k').select();return}advance('convert');return}
 if(stage==='convert'){if(value('u')!==p.u||value('v')!==p.v){result(nextHint());$(value('u')!==p.u?'u':'v').select();return}advance('operate');return}
 if(stage==='operate'){if(p.op==='<')return;if(value('n')!==p.N){result(nextHint());return}if(p.g>1)advance('reduce');else finish();return}
 if(stage==='reduce'){if(value('rn')!==p.N/p.g||value('rd')!==p.L/p.g){result(nextHint());return}finish()}}
 reset(0);
}
// Turn visible textual fraction notation into stacked notation, without changing source strings or inputs.
function typeset(container){const doc=container.ownerDocument;function scan(node){if(node.nodeType===3){const s=node.nodeValue;if(!/\d+\s*\/\s*\d+/.test(s))return;const frag=doc.createDocumentFragment();let end=0;for(const m of s.matchAll(/(?<![\w/])([−-]?\d+)\s*\/\s*(\d+)(?![\w/])/g)){frag.append(doc.createTextNode(s.slice(end,m.index)));const span=doc.createElement('span');span.className='fg-frac';span.setAttribute('role','math');for(const [i,v] of [m[1],'/',m[2]].entries()){const a=doc.createElement('span');a.textContent=v;if(i===1)a.className='fg-slash';span.append(a)}frag.append(span);end=m.index+m[0].length}if(end){frag.append(doc.createTextNode(s.slice(end)));node.replaceWith(frag)}return}if(node.nodeType!==1||node.matches('script,style,input,textarea,select,svg,.fg-frac,#fraction-guided,#homePct,#statBest,#statLearn,#resultScore,#practiceTarget,.check-progress,.meter-top'))return;[...node.childNodes].forEach(scan)}scan(container)}
function boot(){if(root.MathExamRemediationManaged||root.self!==root.top||new URLSearchParams(root.location.search).get('board')==='1'||root.MathExamBookEdition)return;const doc=root.document,practice=doc.getElementById('view-practice');if(!practice||practice.querySelector('#fraction-guided'))return;const host=doc.createElement('section');host.id='fraction-guided';host.setAttribute('aria-label','Пошаговое приведение к общему знаменателю');const toggle=doc.createElement('button');toggle.id='fg-toggle';toggle.type='button';toggle.textContent='Отдельные упражнения и самостоятельная проверка';practice.prepend(host,toggle);practice.dataset.fgMode='guided';mount(host);toggle.onclick=()=>{const guided=practice.dataset.fgMode==='guided';practice.dataset.fgMode=guided?'legacy':'guided';toggle.textContent=guided?'Вернуться к пошаговой тренировке':'Отдельные упражнения и самостоятельная проверка'};if(practice.hidden)doc.querySelector('[data-route="practice"]')?.click();const main=doc.querySelector('main');if(main){typeset(main);new MutationObserver(records=>{for(const record of records){if(record.type==='characterData'){if(!record.target.parentElement?.closest('#fraction-guided,.fg-frac,script,style,textarea,select,#homePct,#statBest,#statLearn,#resultScore,#practiceTarget,.check-progress,.meter-top'))typeset(record.target.parentElement)}else for(const node of record.addedNodes){const el=node.nodeType===1?node:node.parentElement;if(el&&!el.closest('#fraction-guided,.fg-frac,script,style,textarea,select,#homePct,#statBest,#statLearn,#resultScore,#practiceTarget,.check-progress,.meter-top'))typeset(el)}}}).observe(main,{childList:true,subtree:true,characterData:true})}}
root.MathExamFractionGuided={mount,plan,factors,missing,exercises};if(root.document){if(root.document.readyState==='loading')root.document.addEventListener('DOMContentLoaded',boot,{once:true});else boot()}
})(typeof window==='undefined'?globalThis:window);
