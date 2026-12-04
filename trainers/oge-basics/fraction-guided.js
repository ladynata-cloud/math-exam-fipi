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
const stageFields = {
  pair: [], build: ['lcm'], multipliers: ['m', 'k'], convert: ['u', 'v'],
  operate: ['n'], reduce: ['rn', 'rd'], finish: []
};
const isIndex = (value, length) => Number.isInteger(value) && value >= 0 && value < length;
const isPlainText = (value, max) => typeof value === 'string' && value.length <= max && !/[<>]/.test(value);

function validateProgress(state) {
  const { index, rows, div, stage, chosen, pairs, pending, solved, help, draft, feedback } = state ?? {};
  function requireValid(condition) {
    if (!condition) throw new Error('Invalid common denominator trainer state');
  }
  requireValid(isIndex(index, exercises.length) && (stage === 'factor' || Object.hasOwn(stageFields, stage)));
  const exercise = plan(exercises[index]);
  requireValid(Array.isArray(rows) && rows.length === 2);
  const remainders = [exercise.b, exercise.d].map((denominator, column) => {
    requireValid(Array.isArray(rows[column]) && rows[column].length <= factors(denominator).length);
    return rows[column].reduce((remainder, divisor) => {
      requireValid(prime(divisor) && remainder % divisor === 0);
      return remainder / divisor;
    }, denominator);
  });
  const activeSide = remainders[0] === 1 ? 1 : 0;
  const complete = remainders.every(remainder => remainder === 1);
  requireValid((stage !== 'factor') === complete && (activeSide === 1 || rows[1].length === 0));
  requireValid(div === null || (stage === 'factor' && prime(div) && remainders[activeSide] % div === 0));

  requireValid(Array.isArray(pairs) && pairs.length <= Math.min(rows[0].length, rows[1].length));
  const paired = [new Set(), new Set()];
  for (const pair of pairs) {
    requireValid(Array.isArray(pair) && pair.length === 2 &&
      pair.every((i, j) => isIndex(i, rows[j].length) && !paired[j].has(i)) &&
      rows[0][pair[0]] === rows[1][pair[1]]);
    pair.forEach((i, j) => paired[j].add(i));
  }
  const pastPairs = stage !== 'factor' && stage !== 'pair';
  requireValid(stage !== 'factor' || pairs.length === 0);
  requireValid(!pastPairs || pairs.length === factors(gcd(exercise.b, exercise.d)).length);
  requireValid(Array.isArray(pending) && pending.length === 2 && pending.filter(i => i !== null).length <= 1 &&
    pending.every((i, j) => i === null || (stage === 'pair' && isIndex(i, rows[j].length) && !paired[j].has(i))));
  const smallerSide = exercise.b >= exercise.d ? 1 : 0;
  const smallerRow = rows[smallerSide];
  requireValid(Array.isArray(chosen) && new Set(chosen).size === chosen.length &&
    chosen.every(i => isIndex(i, smallerRow.length) && !paired[smallerSide].has(i)) &&
    (pastPairs || chosen.length === 0));
  requireValid(!pastPairs || stage === 'build' || chosen.length === smallerRow.length - paired[smallerSide].size);
  requireValid(stage !== 'reduce' || (exercise.op !== '<' && exercise.g > 1));
  requireValid(Array.isArray(solved) && new Set(solved).size === solved.length &&
    solved.every(i => isIndex(i, exercises.length)) && (stage !== 'finish' || solved.includes(index)));
  requireValid(typeof help === 'boolean' && (stage !== 'finish' || !help) && isPlainText(feedback, 160));

  const fields = stage === 'factor' ? [div === null ? 'div' : 'quot']
    : stage === 'operate' && exercise.op === '<' ? [] : stageFields[stage];
  requireValid(draft && typeof draft === 'object' && !Array.isArray(draft) &&
    Object.entries(draft).every(([key, value]) => fields.includes(key) && isPlainText(value, 8)));
  return { exercise, remainders, activeSide };
}

function mount(host){
 if(!host||host.dataset.fgMounted)return;host.dataset.fgMounted='1';
 const doc=host.ownerDocument;const style=doc.createElement('style');style.textContent=css;doc.head.append(style);
 let index=0,p,rows,rem,div,side,stage,chosen,pairs,pending,solved=new Set(),help=false,draft={},feedback='';
 let notify = () => {};
 const $=id=>host.querySelector('#fg-'+id);
 function reset(i){index=i;p=plan(exercises[i]);rows=[[],[]];rem=[p.b,p.d];div=null;side=0;stage='factor';chosen=new Set();pairs=[];pending=[null,null];help=false;draft={};render()}
 function paintFeedback() {
   const box = $('feedback');
   box.textContent = feedback;
   box.classList.toggle('fg-error', Boolean(feedback));
 }
 function result(message) {
   feedback = message;
   paintFeedback();
   notify();
 }
 function getState() {
   return structuredClone({ index, rows, div, stage, chosen: [...chosen], pairs, pending,
     solved: [...solved], help, draft, feedback });
 }
 function applyState(state) {
   const { exercise, remainders, activeSide } = validateProgress(state);
   const next = structuredClone(state);
   ({ index, rows, div, stage, pairs, pending, help, draft, feedback } = next);
   p = exercise;
   rem = remainders;
   side = activeSide;
   chosen = new Set(next.chosen);
   solved = new Set(next.solved);
   render(false, true);
 }
 function value(id){const raw=$(id)?.value.trim()||'';return /^\d+$/.test(raw)?Number(raw):NaN}
 function col(j){let n=j?p.d:p.b;let r=rows[j].map(f=>{const html=`<tr><td>${n}</td><td>${f}</td></tr>`;n/=f;return html}).join('');return `<div class="fg-column ${stage==='factor'&&side===j?'active':''}"><table aria-label="Разложение числа ${j?p.d:p.b}">${r}<tr><td>${n}</td><td>${stage==='factor'&&side===j&&div!==null?div:''}</td></tr></table></div>`}
 function advance(next){stage=next;draft={};help=false;pending=[null,null];render(true)}
 function render(focus=false, fromRoom=false){const step={factor:1,pair:2,build:3,multipliers:4,convert:5,operate:6,reduce:7,finish:7}[stage];let body='',title='',hint='',action='Проверить шаг';const fs=rows[0],gs=rows[1];const big=p.b>=p.d?fs:gs,small=p.b>=p.d?gs:fs;const common=`${frac(p.u,p.L)} <span>${p.op==='<'?'□':p.op}</span> ${frac(p.v,p.L)}`;
 if(stage==='factor'){title='Разложи знаменатели столбиком';body=`<div class="fg-columns">${col(0)}${col(1)}</div>`;if(div===null){body+=`<p>На какой простой делитель разделим <b>${rem[side]}</b>?</p><div class="fg-primes">${[2,3,5,7,11,13].map(q=>`<button type="button" data-prime="${q}">${q}</button>`).join('')}${blank('div','Простой делитель')}</div>`;hint=`Проверь делимость ${rem[side]} на простые числа, начиная с 2.`}else{body+=`<div class="fg-math">${rem[side]} : ${div} = ${blank('quot','Частное')}</div>`;hint=`Какое число при умножении на ${div} даёт ${rem[side]}?`}}
 if(stage==='pair'){title='Найди одинаковые множители';const row=(j)=>`<div class="fg-pair-row"><b>${j?p.d:p.b}</b><div class="fg-chips">${rows[j].map((v,i)=>{const pair=pairs.findIndex(q=>q[j]===i);return `<button type="button" data-pair-side="${j}" data-pair-index="${i}" ${pair>=0?'disabled':''} aria-pressed="${pending[j]===i}" ${pair>=0?`class="fg-paired" style="--fg-pair-color:${['#dcebd7','#ffebc8','#e2e8fc','#f4dce9','#d6eeee'][pair%5]}"`:''}>${v}${pair>=0?' ✓':''}</button>`}).join('')}</div></div>`;body=`<div class="fg-columns">${col(0)}${col(1)}</div><p>Соедини одинаковые простые множители: нажми число в одной строке, затем такое же в другой.</p>${row(0)}${row(1)}`;hint='Каждое вхождение простого множителя участвует не более чем в одной паре. Если в одной строке одинаковые множители закончились, оставшиеся в другой не имеют пары.';action='Все пары найдены'}
 if(stage==='build'){title='Собери НОК';body=`<div class="fg-columns">${col(0)}${col(1)}</div><p>Берём большее число <b>${p.base}</b>. Выбери множители меньшего числа, которые остались без пары.</p><div class="fg-math">${p.base}${[...chosen].map(i=>' · '+small[i]).join('')}</div><div class="fg-chips">${small.map((v,i)=>`<button type="button" data-chip="${i}" ${pairs.some(q=>q[p.b>=p.d?1:0]===i)?'disabled class="fg-paired"':''} aria-pressed="${chosen.has(i)}">${v}${pairs.some(q=>q[p.b>=p.d?1:0]===i)?' ✓':''}</button>`).join('')}</div><div class="fg-math">НОК = ${blank('lcm','Наименьшее общее кратное')}</div>`;hint=`У большего числа множители: ${big.join(' · ')}. У меньшего: ${small.join(' · ')}. Сопоставь одинаковые по одному; добавь только оставшиеся у меньшего.`}
 if(stage==='multipliers'){title='Найди дополнительные множители';body=`<div class="fg-math">НОК(${p.b}; ${p.d}) = ${p.L}</div><div class="fg-math">${p.L} : ${p.b} = ${blank('m','Первый дополнительный множитель')}</div><div class="fg-math">${p.L} : ${p.d} = ${blank('k','Второй дополнительный множитель')}</div>`;hint='Общий знаменатель раздели по очереди на каждый старый знаменатель.'}
 if(stage==='convert'){title='Приведи обе дроби к общему знаменателю';body=`<div class="fg-math">${frac(p.a+' · '+p.m,p.b+' · '+p.m)} = ${frac(blank('u','Новый числитель первой дроби'),p.L)}</div><div class="fg-math">${frac(p.c+' · '+p.k,p.d+' · '+p.k)} = ${frac(blank('v','Новый числитель второй дроби'),p.L)}</div>`;if(p.L<=36&&p.a<=p.b&&p.c<=p.d)body+=`<div aria-label="Две дробные полоски с общей сеткой">${[p.a/p.b,p.c/p.d].map((f,i)=>`<div class="fg-bar" style="--fg-parts:${p.L}"><span style="width:${100*f}%;${i?'background:#d8a070':''}"></span></div>`).join('')}</div>`;hint='Умножь числитель на тот же дополнительный множитель, на который умножили знаменатель.'}
 if(stage==='operate'){title=p.op==='<'?'Сравни числители':p.op==='+'?'Сложи числители':'Вычти числители';if(p.op==='<'){body=`<div class="fg-math">${common}</div><div class="fg-chips">${['<','=','>'].map(q=>`<button type="button" data-sign="${esc(q)}">${esc(q)}</button>`).join('')}</div>`;hint='Знаменатели одинаковые. Больше та дробь, у которой больше числитель.';action=''}else{body=`<div class="fg-math">${common} = ${frac(blank('n','Числитель результата'),p.L)}</div>`;hint='Знаменатель не меняется. Выполни действие только над числителями.'}}
 if(stage==='reduce'){title='Сократи результат';body=`<div class="fg-math">${frac(p.N,p.L)} = ${frac(blank('rn','Числитель сокращённой дроби'),blank('rd','Знаменатель сокращённой дроби'))}</div>`;hint='Найди общий делитель числителя и знаменателя. Раздели оба числа на него.'}
 if(stage==='finish'){title='Пример решён!';body=`<div class="fg-math">${p.op==='<'?`${frac(p.a,p.b)} ${esc(p.compare)} ${frac(p.c,p.d)}`:`${common} = ${frac(p.N,p.L)}${p.g>1?' = '+frac(p.N/p.g,p.L/p.g):''}`}</div><p class="fg-mark">Все шаги выполнены.</p>`;action='Следующий пример →'}
 host.innerHTML=`<div class="fg-top"><span class="fg-count">Пример ${index+1} из ${exercises.length} · решено ${solved.size}</span><select id="fg-select" aria-label="Выбрать пример">${exercises.map((_,i)=>`<option value="${i}" ${i===index?'selected':''}>Пример ${i+1}${i>=8&&i<=9?' · большие знаменатели':''}</option>`).join('')}</select></div><div class="fg-math fg-expression" aria-label="Исходные дроби">${eq(p)}</div><section class="fg-panel"><p class="fg-stage">${stage==='finish'?'Готово':`Шаг ${step} из ${p.op==='<'?6:p.g>1?7:6}`}</p><h2>${title}</h2>${body}<p id="fg-feedback" class="fg-feedback" role="status" aria-live="polite"></p><div class="fg-actions">${action?`<button type="button" class="primary" id="fg-check">${action}</button>`:''}${stage!=='finish'?`<button type="button" id="fg-help" aria-expanded="${help}">${help?'Скрыть подсказку':'Подсказка'}</button>`:''}</div><p id="fg-hint" class="fg-note" ${help?'':'hidden'}>${hint}</p></section>`;
 for(const [id,v] of Object.entries(draft))if($(id))$(id).value=v;
 host.querySelectorAll('input').forEach(el=>{el.oninput=()=>{
   if (host.hasAttribute('data-board-trainer') && /[<>]/.test(el.value)) {
     el.value = el.value.replaceAll('<', '＜').replaceAll('>', '＞');
   }
   draft[el.id.slice(3)] = el.value;
   notify();
 };el.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();check()}}});
 $('select').onchange=()=>reset(Number($('select').value));if($('check'))$('check').onclick=check;if($('help'))$('help').onclick=()=>{help=!help;$('hint').hidden=!help;$('help').textContent=help?'Скрыть подсказку':'Подсказка';$('help').setAttribute('aria-expanded',String(help));notify()};
 host.querySelectorAll('[data-prime]').forEach(b=>b.onclick=()=>{const n=Number(b.dataset.prime);choosePrime(n)});host.querySelectorAll('[data-chip]').forEach(b=>b.onclick=()=>{const i=Number(b.dataset.chip);if(chosen.has(i))chosen.delete(i);else chosen.add(i);render();host.querySelector('[data-chip="'+i+'"]').focus()});host.querySelectorAll('[data-pair-side]').forEach(b=>b.onclick=()=>pairClick(Number(b.dataset.pairSide),Number(b.dataset.pairIndex)));host.querySelectorAll('[data-sign]').forEach(b=>b.onclick=()=>{if(b.dataset.sign!==p.compare){result('Сравни новые числители ещё раз.');return}finish()});
 if(focus)host.querySelector('input:not([disabled]),[data-sign],#fg-check')?.focus({preventScroll:true});
 if (!fromRoom) feedback = '';
 paintFeedback();
 if (!fromRoom) notify();
 }
 function choosePrime(n){if(!prime(n)){result('Нужно простое число.');return}if(rem[side]%n!==0){result(`${rem[side]} не делится на ${n} без остатка.`);return}div=n;draft={};render(true)}
 function pairClick(j,i){if(pairs.some(q=>q[j]===i))return;pending[j]=pending[j]===i?null:i;if(pending.every(x=>x!==null)){if(rows[0][pending[0]]!==rows[1][pending[1]]){pending=[null,null];render();result('Для пары нужны одинаковые простые множители.');return}pairs.push(pending.slice());pending=[null,null]}render();host.querySelector('[data-pair-side="'+j+'"]:not([disabled])')?.focus({preventScroll:true})}
 function finish(){solved.add(index);advance('finish')}
 function check(){if(stage==='finish'){reset((index+1)%exercises.length);return}if(stage==='factor'){if(div===null){choosePrime(value('div'));return}if(value('quot')!==rem[side]/div){result('Проверь частное: умножь свой ответ на делитель.');return}rows[side].push(div);rem[side]/=div;div=null;draft={};if(rem[side]===1){if(side===0)side=1;else{advance('pair');return}}render(true);return}
 if(stage==='pair'){const left=rows[0].filter((_,i)=>!pairs.some(q=>q[0]===i)),right=rows[1].filter((_,i)=>!pairs.some(q=>q[1]===i));if(left.some(v=>right.includes(v))){result('Ещё остались одинаковые множители в обеих строках.');return}advance('build');return}
 if(stage==='build'){const big=p.b>=p.d?rows[0]:rows[1],small=p.b>=p.d?rows[1]:rows[0],need=missing(big,small).sort((a,b)=>a-b),picked=[...chosen].map(i=>small[i]).sort((a,b)=>a-b);if(need.join(',')!==picked.join(',')){result('Выбери только недостающие множители. Общие второй раз не берём.');return}if(value('lcm')!==p.L){result('Перемножь большее число и выбранные множители.');return}advance('multipliers');return}
 if(stage==='multipliers'){if(value('m')!==p.m||value('k')!==p.k){result('Проверь оба деления общего знаменателя.');return}advance('convert');return}
 if(stage==='convert'){if(value('u')!==p.u||value('v')!==p.v){result('Проверь умножение каждого числителя.');return}advance('operate');return}
 if(stage==='operate'){if(p.op==='<')return;if(value('n')!==p.N){result('Проверь действие над числителями.');return}if(p.g>1)advance('reduce');else finish();return}
 if(stage==='reduce'){if(value('rn')!==p.N/p.g||value('rd')!==p.L/p.g){result('Дробь должна быть равной исходной и несократимой.');return}finish()}}
 reset(0);
 return {
   getState,
   applyState,
   subscribe(callback) {
     notify = callback;
     return () => { notify = () => {}; };
   }
 };
}
// Turn visible textual fraction notation into stacked notation, without changing source strings or inputs.
function typeset(container){const doc=container.ownerDocument;function scan(node){if(node.nodeType===3){const s=node.nodeValue;if(!/\d+\s*\/\s*\d+/.test(s))return;const frag=doc.createDocumentFragment();let end=0;for(const m of s.matchAll(/(?<![\w/])([−-]?\d+)\s*\/\s*(\d+)(?![\w/])/g)){frag.append(doc.createTextNode(s.slice(end,m.index)));const span=doc.createElement('span');span.className='fg-frac';span.setAttribute('role','math');for(const [i,v] of [m[1],'/',m[2]].entries()){const a=doc.createElement('span');a.textContent=v;if(i===1)a.className='fg-slash';span.append(a)}frag.append(span);end=m.index+m[0].length}if(end){frag.append(doc.createTextNode(s.slice(end)));node.replaceWith(frag)}return}if(node.nodeType!==1||node.matches('script,style,input,textarea,select,svg,.fg-frac,#fraction-guided,#homePct,#statBest,#statLearn,#resultScore,#practiceTarget,.check-progress,.meter-top'))return;[...node.childNodes].forEach(scan)}scan(container)}
function boot(){if(root.MathExamRemediationManaged||root.self!==root.top||new URLSearchParams(root.location.search).get('board')==='1'||root.MathExamBookEdition)return;const doc=root.document,practice=doc.getElementById('view-practice');if(!practice||practice.querySelector('#fraction-guided'))return;const host=doc.createElement('section');host.id='fraction-guided';host.setAttribute('aria-label','Пошаговое приведение к общему знаменателю');const toggle=doc.createElement('button');toggle.id='fg-toggle';toggle.type='button';toggle.textContent='Отдельные упражнения и самостоятельная проверка';practice.prepend(host,toggle);practice.dataset.fgMode='guided';mount(host);toggle.onclick=()=>{const guided=practice.dataset.fgMode==='guided';practice.dataset.fgMode=guided?'legacy':'guided';toggle.textContent=guided?'Вернуться к пошаговой тренировке':'Отдельные упражнения и самостоятельная проверка'};if(practice.hidden)doc.querySelector('[data-route="practice"]')?.click();const main=doc.querySelector('main');if(main){typeset(main);new MutationObserver(records=>{for(const record of records){if(record.type==='characterData'){if(!record.target.parentElement?.closest('#fraction-guided,.fg-frac,script,style,textarea,select,#homePct,#statBest,#statLearn,#resultScore,#practiceTarget,.check-progress,.meter-top'))typeset(record.target.parentElement)}else for(const node of record.addedNodes){const el=node.nodeType===1?node:node.parentElement;if(el&&!el.closest('#fraction-guided,.fg-frac,script,style,textarea,select,#homePct,#statBest,#statLearn,#resultScore,#practiceTarget,.check-progress,.meter-top'))typeset(el)}}}).observe(main,{childList:true,subtree:true,characterData:true})}}
function start() {
  const boardHost = root.document.querySelector('#fraction-guided[data-board-trainer]');
  if (!boardHost) {
    boot();
    return;
  }
  const adapter = mount(boardHost);
  root.MathExamBoard.register({
    id: 'fraction-common-denominator',
    version: '1.0.0',
    stateSchemaVersion: 1,
    parentOrigin: root.location.origin,
    ...adapter
  });
}
root.MathExamFractionGuided={mount,plan,factors,missing,exercises};if(root.document){if(root.document.readyState==='loading')root.document.addEventListener('DOMContentLoaded',start,{once:true});else start()}
})(typeof window==='undefined'?globalThis:window);
