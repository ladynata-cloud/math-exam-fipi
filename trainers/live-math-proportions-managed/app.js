(function(){
'use strict';
const C=window.LiveMathManaged,app=document.getElementById('app'),G={id:'space',title:'Далёкая планета — пропорции'};
let state=C.initial(),notify=()=>{},applying=false;
const embedded=window.MathExamLearning.managed;
if(embedded)document.body.classList.add('board-mode');
function art(g,n){const base={bridge:'#d9eceb',space:'#122e47',detective:'#e9dfcf',build:'#dce8f0'}[g.id];let shapes='';if(g.id==='bridge'){shapes='<path fill="#92c3c2" d="M0 116Q74 99 130 122T260 115T390 122V240H0Z"/><path fill="#659e8f" d="M0 96Q55 63 84 99L107 149H0ZM293 145Q333 66 390 96V149Z"/><path d="M0 150H390" stroke="#699f9c" stroke-dasharray="12 12" stroke-width="2"/>';for(let i=0;i<5;i++){let x=83+i*44;shapes+=`<path d="M${x} 128v40m40-40v40" stroke="#40736c" stroke-width="5" opacity="${i<n?1:.22}"/><rect x="${x}" y="116" width="43" height="13" rx="4" fill="${i<n?'#c48a4d':'#b5d3d3'}" stroke="${i<n?'#a56b36':'#8ab5b5'}"/>`;}shapes+='<circle cx="49" cy="72" r="17" fill="#f9d891"/>';}
if(g.id==='space'){shapes='<circle cx="315" cy="69" r="47" fill="#d0a36b"/><ellipse cx="315" cy="69" rx="69" ry="11" transform="rotate(-24 315 69)" fill="none" stroke="#edd7a2" stroke-width="4"/><g fill="#bdd6e8"><circle cx="23" cy="29" r="2"/><circle cx="107" cy="22" r="2"/><circle cx="187" cy="51" r="2"/><circle cx="353" cy="16" r="2"/><circle cx="54" cy="90" r="2"/><circle cx="271" cy="174" r="2"/><circle cx="362" cy="190" r="2"/></g><path d="M50 125H340" stroke="#8caac3" stroke-width="6"/>';for(let i=0;i<5;i++){let x=44+i*62;shapes+=`<rect x="${x}" y="96" width="52" height="59" rx="10" fill="${i<Math.floor(n/3)?'#65c6ba':'#304c65'}" stroke="#8fb3c7"/><rect x="${x+12}" y="110" width="28" height="17" rx="4" fill="${i<Math.floor(n/3)?'#f8de94':'#1a344d'}"/><path d="M${x+26} 155v20" stroke="#8caac3" stroke-width="3"/>`;}shapes+='<rect x="120" y="176" width="150" height="7" rx="3" fill="#668ba8"/>';}
if(g.id==='detective'){shapes='<rect x="26" y="27" width="338" height="166" rx="10" fill="#bc9f78"/><path d="M35 40H355V180H35Z" fill="#d6bb95"/><path d="M69 65L136 128 200 65 263 128 326 65" fill="none" stroke="#a44c42" stroke-width="2" stroke-dasharray="5 4"/>';for(let i=0;i<5;i++){let x=45+i*62,y=i%2?108:52;shapes+=`<rect x="${x}" y="${y}" width="52" height="55" rx="3" fill="${i<n?'#f9f0d8':'#aa9a85'}" transform="rotate(${i%2?5:-5} ${x+26} ${y+27})"/><circle cx="${x+25}" cy="${y+5}" r="4" fill="#a44c42"/><text x="${x+26}" y="${y+36}" font-size="22" font-weight="700" text-anchor="middle" fill="#453d32">${i<n?'✓':'?'}</text>`;}}
if(g.id==='build'){shapes='<g stroke="#bacbd9" stroke-width="1">'+Array.from({length:18},(_,i)=>`<path d="M${i*24} 0v220"/>`).join('')+Array.from({length:10},(_,i)=>`<path d="M0 ${i*24}h390"/>`).join('')+'</g><path d="M25 185H365" stroke="#537589" stroke-width="3"/>';for(let i=0;i<5;i++){let x=33+i*65,h=45+i*17;shapes+=`<g stroke="${i<n?'#266e78':'#9db2c4'}" stroke-width="${i<n?5:2}" fill="${i<n?'#a9d5d1':'none'}" ${i<n?'':'stroke-dasharray="5 4"'}><path d="M${x} 185v-${h}h52v${h}Z M${x} ${185-h}l52 ${h}"/></g>`;}}
return `<svg viewBox="0 0 390 220" role="img" aria-label="${g.title}: завершено ${n} из 15"><rect width="390" height="220" fill="${base}"/>${shapes}</svg>`}

function meter(n){return '<div class="progress" role="progressbar" aria-label="Прогресс" aria-valuemin="0" aria-valuemax="15" aria-valuenow="'+n+'"><i style="width:'+n/15*100+'%"></i></div>'}
function render(){
 const n=C.completed(state),q=C.tasks[state.index],correct=state.phase==='correct';
 app.innerHTML='<div class="topline"><span class="step-label">6 класс · Далёкая планета</span>'+meter(n)+'<span id="counter">'+n+'/15</span></div><div class="gamegrid"><aside class="panel world"><div id="world" class="art">'+art(G,n)+'</div><div class="world-body"><h3>Запусти пять модулей станции</h3><p class="muted">Каждые три решённые задачи включают один модуль. Ошибки не отнимают уже открытые модули.</p><div class="mission-meter">'+C.tasks.map((_,i)=>'<span class="'+(i<n?'done':i===state.index?'current':'')+'">'+(i<n?'✓':i+1)+'</span>').join('')+'</div><p class="counter" id="worldStatus">'+n+' из 15 этапов завершено</p></div></aside><section class="panel exercise" id="exercise">'+(q?'<p class="eyebrow" id="step">Этап '+(state.index+1)+' из 15</p><h2>Модуль «'+q.module+'»</h2><p class="task" id="condition">'+q.task+'</p><div id="answer-form"><div class="entry"><label class="sr" for="answer">Ответ</label><input id="answer" type="text" inputmode="decimal" maxlength="32" autocomplete="off" placeholder="Твой ответ" '+(correct?'disabled':'')+'>'+(q.unit?'<span>'+q.unit+'</span>':'')+'</div><div class="actions"><button type="button" class="primary" id="check" '+(correct?'disabled':'')+'>Проверить</button><button type="button" class="secondary" id="hint" '+(correct?'disabled':'')+'>'+(state.hintOpen?'Скрыть подсказку':'Подсказка')+'</button></div></div><div class="feedback tip" id="hint-text" '+(state.hintOpen?'':'hidden')+'>'+q.hint+'</div><div class="feedback" role="status" aria-live="polite" id="feedback"></div><button class="primary next" id="next" '+(correct?'':'hidden')+'>'+(state.index===14?'Завершить миссию':'Следующий этап →')+'</button>':'<p class="eyebrow">Миссия выполнена</p><h2>Станция готова!</h2><p>Все пятнадцать заданий решены. Пять модулей работают.</p><p>Вернись в кабинет, чтобы посмотреть сохранённую работу.</p>')+'</section></div><p class="foot">В кабинете ответы сохраняются в личной учебной истории. Завершение засчитывается после проверки всех 15 задач.</p>';
 if(!q)return;
 const answer=document.getElementById('answer');answer.value=state.answer;
 const feedback=document.getElementById('feedback');
 if(state.phase==='correct')feedback.textContent='Верно! '+q.why;
 else if(state.phase==='wrong')feedback.textContent='Пока не совпало. Попробуй ещё раз или открой подсказку.';
 else if(state.phase==='format')feedback.textContent='Введи число. Можно использовать запятую.';
 answer.oninput=()=>{
   if(applying)return;
   state=C.change(state,'input',answer.value);
   if(answer.value!==state.answer)answer.value=state.answer;
   feedback.textContent='';
   notify({kind:'input',details:{},state:C.normalize(state)});
 };
 document.getElementById('check').onclick=()=>act('check',undefined,'answer');
 answer.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();act('check',undefined,'answer')}};
 document.getElementById('hint').onclick=()=>act('hint',undefined,'hint');
 document.getElementById('next').onclick=()=>act('next',undefined,'answer');
}
function act(action,value,focus){
 if(applying)return;
 const next=C.change(state,action,value);
 if(JSON.stringify(next)===JSON.stringify(state))return;
 state=next;render();
 const kind=action==='check'?'check':action==='hint'?'hint':'navigate';
 const details=kind==='check'?{scope:'step',step:state.index,answer:state.answer}:kind==='hint'?{step:state.index}:{};
 notify({kind,details,state:C.normalize(state)});
 const el=document.getElementById(state.phase==='correct'?'next':focus);if(el&&!el.disabled&&!el.hidden)el.focus();
}
const getState=()=>C.normalize(state);
const applyState=({taskSpec,state:value})=>{
 C.verifySpec(taskSpec);
 const next=C.normalize(value);
 if(JSON.stringify(next)===JSON.stringify(state))return;
 applying=true;try{state=next;render()}finally{applying=false}
};
window.getLiveMathAssignmentState=getState;
render();
window.MathExamLearning.register({trainerId:C.trainerId,contentVersion:1,getState,applyState,subscribe(callback){notify=callback;return()=>{notify=()=>{}}}});
})();
