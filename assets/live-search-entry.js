/* Five small, self-contained mathematical experiences. No personal data, no API. */
(function(){
'use strict';
const esc=s=>String(s);
const frac=(n,d)=>'<span class="me-live-fraction" aria-label="'+n+'/'+d+'"><span>'+n+'</span><span>'+d+'</span></span>';
const button=(label,id)=>'<button type="button" data-action="'+id+'">'+label+'</button>';
const status=(el,txt)=>{el.querySelector('.me-live-answer').textContent=txt;};
function fraction(el,w){
 let cut=false;
 const bars=(n,k)=>'<div class="me-live-strip" aria-hidden="true">'+Array.from({length:n},(_,i)=>'<i class="'+(i<k?'filled':'')+'"></i>').join('')+'</div>';
 function render(){w.innerHTML='<div class="me-live-example">'+frac(1,2)+' + '+frac(1,3)+(cut?' = '+frac(3,6)+' + '+frac(2,6):'')+'</div><div class="me-live-strip-row"><span>'+frac(cut?3:1,cut?6:2)+'</span>'+bars(cut?6:2,cut?3:1)+'</div><div class="me-live-strip-row"><span>'+frac(cut?2:1,cut?6:3)+'</span>'+bars(cut?6:3,cut?2:1)+'</div><div class="me-live-controls">'+(cut?'<label>Сколько шестых вместе? <input type="number" inputmode="numeric" data-n min="0" max="12"></label>'+button('Проверить','sum'):button('Разделить обе полоски на шестые','cut'))+button('Заново','reset')+'</div>';
 w.querySelector('[data-action=cut]')?.addEventListener('click',()=>{cut=true;render();status(el,'Доли стали одинаковыми: три шестых и две шестых.');w.querySelector('input').focus();});
 const check=()=>{const i=w.querySelector('[data-n]');if(i&&i.value.trim()!==''&&Number(i.value)===5){status(el,'Верно! 5 шестых. Сложили только количество одинаковых долей.');}else{status(el,'Посчитай закрашенные шестые в обеих полосках: 3 и 2.');}};
 w.querySelector('[data-action=sum]')?.addEventListener('click',check);w.querySelector('input')?.addEventListener('keydown',e=>{if(e.key==='Enter')check();});w.querySelector('[data-action=reset]').addEventListener('click',()=>{cut=false;render();status(el,'Сначала найдём общий размер долей: НОК(2, 3) = 6.');w.querySelector('[data-action=cut]').focus();});
 }render();
}
function division(el,w){
 const stages=[['276 │ 12\n27  ├────\n    │ ?','Сколько раз 12 помещается в 27?',2,'12 × 2 = 24, а 12 × 3 = 36 — слишком много.'],['276 │ 12\n24  ├────\n──  │ 2\n ?','Вычти 24 из 27.',3,'27 − 24 = 3. Остаток меньше 12.'],['276 │ 12\n24  ├────\n──  │ 2\n 3  \n ?','Снеси следующую цифру 6. Какое число получилось?',36,'Рядом с 3 записываем 6: получается 36.'],['276 │ 12\n24  ├────\n──  │ 2?\n 36','Сколько раз 12 помещается в 36?',3,'36 : 12 = 3.']];
 let step=0;
 function render(){if(step===stages.length){w.innerHTML='<div class="me-live-example">276 : 12 = 23</div><pre class="me-live-math">276 │ 12\n24  ├────\n──  │ 23\n 36\n 36\n ──\n  0</pre>'+button('Решить ещё раз','reset');w.querySelector('button').addEventListener('click',()=>{step=0;render();status(el,'');w.querySelector('input').focus();});return;}
 const [diagram,prompt,answer,hint]=stages[step];w.innerHTML='<div class="me-live-columns"><pre class="me-live-math" aria-hidden="true">'+diagram+'</pre><div><p>Шаг '+(step+1)+' из 4</p><label>'+prompt+' <input type="number" data-n inputmode="numeric"></label><div class="me-live-controls">'+button('Проверить шаг','check')+button('Подсказка','hint')+'</div></div></div>';
 const check=()=>{const i=w.querySelector('input');if(i.value.trim()!==''&&Number(i.value)===answer){step++;render();status(el,step===stages.length?'Верно. Проверка: 23 × 12 = 276.':hint);w.querySelector('input,button').focus();}else{status(el,'Попробуй ещё: '+hint);}};
 w.querySelector('[data-action=check]').addEventListener('click',check);w.querySelector('[data-action=hint]').addEventListener('click',()=>status(el,hint));w.querySelector('input').addEventListener('keydown',e=>{if(e.key==='Enter')check();});
 }render();
}
function percent(el,w){
 w.innerHTML='<div class="me-live-columns"><div class="me-live-grid" aria-hidden="true">'+('<i></i>'.repeat(100))+'</div><div><div class="me-live-example">2 000 ₽</div><label>Скидка: <strong data-p>0%</strong><br><input type="range" min="0" max="100" step="1" value="0" aria-label="Размер скидки в процентах"></label><div class="me-live-legend">Оранжевая клетка — 1% скидки (20 ₽). Зелёные — оставшаяся цена.</div><div class="me-live-controls">'+button('Поставить 25%','target')+button('Заново','reset')+'</div></div></div>';
 const range=w.querySelector('input'),cells=[...w.querySelectorAll('i')];function render(){const n=Number(range.value);cells.forEach((c,i)=>c.classList.toggle('discount',i<n));w.querySelector('[data-p]').textContent=n+'%';status(el,'Скидка: '+(20*n).toLocaleString('ru-RU')+' ₽. Платим '+(2000-20*n).toLocaleString('ru-RU')+' ₽. '+(n===25?'25% — четверть цены.':''));}range.addEventListener('input',render);w.querySelector('[data-action=target]').addEventListener('click',()=>{range.value=25;render();});w.querySelector('[data-action=reset]').addEventListener('click',()=>{range.value=0;render();});render();
}
function equation(el,w){
 let step=0;
 const weights=(n,x=0)=>'<div class="me-live-pan">'+('<b class="variable">x</b>'.repeat(x))+('<b>1</b>'.repeat(n))+'</div>';
 function render(){w.innerHTML='<div class="me-live-example">'+['2x + 3 = 9','2x = 6','x = 3'][step]+'</div><div class="me-live-balance" role="img" aria-label="'+['Два неизвестных и три единицы равны девяти единицам','Два неизвестных равны шести единицам','Одно неизвестное равно трём единицам'][step]+'">'+weights(step===0?3:0,step===2?1:2)+'<b>=</b>'+weights([9,6,3][step])+'</div><div class="me-live-controls">'+(step===0?button('Убрать по 3 с обеих сторон','next'):step===1?button('Разделить обе стороны на 2','next'):'')+button('Заново','reset')+'</div>';
 w.querySelector('[data-action=next]')?.addEventListener('click',()=>{step++;render();status(el,step===1?'Равенство сохранилось: убрали одинаковое число с обеих сторон.':'x = 3. Проверка: 2 × 3 + 3 = 9.');w.querySelector('button').focus();});w.querySelector('[data-action=reset]').addEventListener('click',()=>{step=0;render();status(el,'Чтобы сохранить равенство, меняй обе стороны одинаково.');w.querySelector('button').focus();});}render();
}
function geometry(el,w){
 w.innerHTML='<div class="me-live-columns"><svg class="me-live-geometry" viewBox="0 0 340 225" role="img" aria-label="Треугольник с изменяемым углом B"><polygon data-tr fill="#c8e8e2" stroke="#256f66" stroke-width="3" stroke-linejoin="round"/><g font-size="16" font-family="system-ui" fill="#193d40" font-weight="600"><text x="14" y="211">A: 48°</text><text x="235" y="211" data-b></text><text data-c></text></g></svg><div><label>Измени угол B: <b data-bval>67°</b><br><input type="range" min="30" max="85" value="67" step="1" aria-label="Угол B в градусах"></label><div class="me-live-example" data-expr></div>'+button('Заново','reset')+'</div></div>';
 const input=w.querySelector('input');function render(){const b=Number(input.value),c=132-b;const rad=n=>n*Math.PI/180;const A=[42,185],B=[288,185];const side=(B[0]-A[0])*Math.sin(rad(b))/Math.sin(rad(c));const C=[A[0]+side*Math.cos(rad(48)),A[1]-side*Math.sin(rad(48))]; // fit triangle into viewBox without distorting angles
 const minY=Math.min(C[1],A[1]),factor=Math.min(1,155/Math.max(1,185-minY));const map=p=>[165+(p[0]-165)*factor,185+(p[1]-185)*factor];const a=map(A),bb=map(B),cc=map(C);w.querySelector('[data-tr]').setAttribute('points',[a,bb,cc].map(p=>p.join(',')).join(' '));w.querySelector('[data-b]').textContent='B: '+b+'°';const t=w.querySelector('[data-c]');t.textContent='C: '+c+'°';t.setAttribute('x',Math.min(265,Math.max(10,cc[0]-30)));t.setAttribute('y',Math.max(16,cc[1]-7));w.querySelector('[data-bval]').textContent=b+'°';w.querySelector('[data-expr]').textContent='48° + '+b+'° + '+c+'° = 180°';status(el,'Форма меняется, а сумма углов остаётся 180°. Это наблюдение; почему так — разберём в доказательстве.');}input.addEventListener('input',render);w.querySelector('button').addEventListener('click',()=>{input.value=67;render();});render();
}
const modes={fraction,division,percent,equation,geometry};
document.querySelectorAll('[data-live-lesson]').forEach(el=>{const w=el.querySelector('.me-live-work'),fn=modes[el.dataset.liveLesson];if(!w||!fn)return;if(el.hasAttribute('data-root-only')){const visibility=()=>{el.hidden=Boolean(location.hash&&location.hash!=='#home'&&location.hash!=='#book');};visibility();window.addEventListener('hashchange',visibility);}try{fn(el,w);el.classList.add('is-ready');}catch(e){console.warn('MathExam: preview unavailable');}});
})();
