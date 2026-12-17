/* Independent constructions in the №19 workshop. The checker verifies only
   a witness, not the accompanying written proof or an exam score. */
(function (root) {
'use strict';

const styles = `
:host{display:block;--ink:#172f42;--soft:#466274;--green:#08685c;--pale:#e4f4ed;--line:#d0ddd9;--sand:#fff2d9;--ochre:#824112;--bg:#f3f6f3}
*{box-sizing:border-box}
.wrap{max-width:1030px;overflow-wrap:anywhere;margin:0 auto;padding:0 22px 42px;font:18px/1.46 system-ui,-apple-system,"Segoe UI",sans-serif;color:var(--ink);background:var(--bg);font-variant-numeric:tabular-nums}
header,.bar,.line,.tools{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
header{position:sticky;top:0;z-index:2;background:var(--bg);padding:9px 0;border-bottom:1px solid var(--line);font-size:15px;color:var(--soft);font-weight:650}
.logo{display:flex;gap:9px;align-items:center;color:var(--ink);font-weight:800;font-size:21px;letter-spacing:-.7px}
.logo svg{width:33px;height:33px}
h1,h2,h3,p{margin:0}
h1,h2,h3{line-height:1.18;letter-spacing:-.03em}
h1{font-size:clamp(30px,4vw,45px);margin:19px 0 10px}
h2{font-size:clamp(22px,3vw,26px)}
h3{font-size:20px}
.statement{max-width:855px;line-height:1.48}
.question{font-weight:740;margin:7px 0 20px}
section{border:1px solid var(--line);border-radius:19px;background:white;padding:22px;margin:16px 0}
.num{display:inline-block;font-size:16px;line-height:1.85;min-width:30px;text-align:center;color:var(--green);background:var(--pale);border-radius:9px;vertical-align:3px;margin-right:10px}
.dim,small{font-size:16px;color:var(--soft)}
p+p{margin-top:7px}
button,input,textarea{font:inherit;color:inherit;border:1.5px solid #afc3bf;background:#fff;border-radius:11px}
button{font-size:16px;min-height:45px;padding:9px 14px;font-weight:680;line-height:1.24;cursor:pointer;touch-action:manipulation}
button:disabled{opacity:.52;cursor:default}
button:not(:disabled):hover{background:#eef6f3;border-color:var(--green)}
button:focus-visible,input:focus-visible,textarea:focus-visible{outline:3px solid #c0801b;outline-offset:3px}
.primary{color:#fff;background:var(--green);border-color:var(--green)}
.primary:not(:disabled):hover{background:#07554d}
.plain{background:transparent;color:var(--green);border-color:transparent;padding-inline:7px}
.tools{justify-content:flex-start;gap:9px}
form{margin:15px 0 0}
form label{font-weight:650}button{max-width:100%;white-space:normal}
input{min-height:46px;text-align:center;font-weight:bold;width:75px;font-size:20px}
textarea{width:100%;resize:vertical;display:block;margin:10px 0;font-size:17px;min-height:112px;padding:12px}
[hidden]{display:none!important}
.call{background:var(--sand);color:var(--ochre);padding:12px 15px;border-radius:11px;line-height:1.42;margin-top:12px;font-size:17px;overflow-wrap:anywhere}
.call:empty{display:none}
.call.win{background:var(--pale);color:#075e51}
.call.note{background:#edf3f6;color:#23465b}
#board{margin-top:19px;padding-top:14px;border-top:1px solid var(--line)}
#stats{display:flex;justify-content:space-between;gap:5px 12px;flex-wrap:wrap;font-size:16px;color:var(--soft);font-weight:600}
#stats strong{color:var(--ink)}
.guide{font-size:16px;margin:12px 0 13px}
.stage{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.04fr);gap:18px;align-items:start}
#bags{display:grid;gap:7px;max-height:400px;overflow:auto;padding:4px}
.bag{display:grid;min-width:0;grid-template-columns:minmax(44px,auto) 1fr auto;align-items:center;text-align:left;gap:3px 8px;padding:10px 12px;width:100%;min-height:65px}
.bag[aria-pressed=true]{border-color:var(--green);box-shadow:inset 0 0 0 1px var(--green);background:var(--pale)}
.bag .tag{grid-row:1/3;display:grid;place-items:center;color:var(--ink);font-weight:800;border:1.5px solid #a4bcb6;border-radius:7px;padding:7px 3px}
.bag[aria-pressed=true] .tag{background:var(--green);color:white;border-color:var(--green)}
.bag .values{grid-column:2/4;font-weight:500;font-size:15px;color:var(--soft);overflow-wrap:anywhere}
.bag .warn{color:var(--ochre);font-weight:800}
.bag .ok{color:var(--green)}
#cards{display:grid;grid-template-columns:repeat(6,1fr);gap:7px}
.card{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:4px 0;min-height:57px;min-width:0;font-size:20px;line-height:1;font-weight:740}
.card small{font-size:13px;line-height:1.15;font-weight:600;color:inherit}
.card.taken{background:#edf1f4;border-color:#d6e0e5;color:#476174}
.card.chosen,.card.chosen:hover{color:white;background:var(--green)}
#active{font-size:16px;color:var(--green);font-weight:740;margin:0 0 8px}
#checkbar{margin-top:15px;gap:6px}
#proof .dim{margin:10px 0}
.case{margin:14px 0 0;border-top:1px solid var(--line);padding-top:16px}
.case label{display:block;font-weight:700;font-size:18px}
.case textarea{min-height:84px}
.case .call{margin:10px 0}
.case input{width:22px;height:22px;min-height:22px;accent-color:var(--green);vertical-align:middle;margin:0 7px 0 0}
.case label.self{font-size:16px;font-weight:600;cursor:pointer}
#summary{border-left:4px solid var(--green);background:var(--pale);padding:12px 14px;margin-top:17px;border-radius:0 10px 10px 0}
footer{font-size:14px;line-height:1.4;color:var(--soft);padding:0 4px}
@media(max-width:730px){
.wrap{padding:0 12px 24px;font-size:17px}section{padding:15px;margin:12px 0}header{padding:7px 0;gap:6px;font-size:13px}.logo{font-size:19px}.logo svg{width:28px;height:28px}h1{margin-top:16px}
.stage{grid-template-columns:1fr;gap:12px}
#bags{max-height:236px;gap:5px}.bag{min-height:52px;padding:7px 9px;gap:2px 7px}
#cards{gap:5px}.card{font-size:18px;min-height:50px}.card small{font-size:12px}
.bar{gap:6px}.bar .plain{padding:6px 0;min-height:35px}button{padding:9px 10px}form label{width:100%}#check{flex-grow:1}.dim,small,.guide{font-size:15px}
}
@media(max-width:365px){.wrap{padding-inline:8px}section{padding:12px}#cards{grid-template-columns:repeat(5,1fr)}.bag{font-size:15px}.logo svg{display:none}.num{margin-right:6px}header{font-size:12px}}
header{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px}
header strong{color:var(--green)}
header button{padding:7px 11px;min-height:40px;font-size:15px}
h1{font-size:clamp(25px,3.7vw,38px)}
summary{font-weight:700;cursor:pointer;color:var(--green);padding:10px 0;line-height:1.35}
details{margin-top:9px}
details p{font-size:17px}
label.draft{display:block;font-weight:650;margin:10px 0}
.call+.tools,.tools+.tools{margin-top:12px}
#matrix{display:grid;grid-template-columns:.64fr repeat(8,minmax(0,1fr)) .7fr;align-items:center;gap:4px;max-width:590px;margin:12px auto;text-align:center;line-height:1.19}
#matrix button{padding:0;min-height:43px;min-width:0;font-size:20px;border-radius:8px}
#matrix button[aria-pressed=true],#numbers button[aria-pressed=true],#factors button[aria-pressed=true],.modes button[aria-pressed=true]{color:white;background:var(--green);border-color:var(--green)}
#matrix span{font-size:16px;font-weight:700;color:var(--soft)}
#matrix .ok{background:var(--pale);color:var(--green);border-radius:6px;padding:3px 0}
#matrix .over{background:var(--sand);color:var(--ochre);border-radius:6px;padding:3px 0}
#matrix button.hit{background:#984906;border-color:#984906;outline:2px solid #f3ca9c}
#matrix button:focus-visible{outline:3px solid #493d9e;outline-offset:1px}
#pairs{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:5px}
#pairs button{padding:8px 2px;font-size:16px}
#pairs button[aria-pressed=true]{background:var(--sand);border-color:var(--ochre);color:var(--ochre)}
#pairs small{display:block;font-size:13px}
#numbers,#factors{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px;margin:14px 0}
#numbers button,#factors button{padding:7px 0;min-width:0;font-size:22px;line-height:1.2}
#numbers small{display:block;color:inherit;font-size:14px;font-weight:500}
#groups{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
#groups div{border:1px solid var(--line);padding:12px;border-radius:12px;min-width:0;line-height:1.5}
#groups div:first-child{background:var(--pale);color:var(--green)}
#groups b{display:block;font-size:23px}
.panel{margin-top:12px}
#target{margin:12px 0 8px;font-weight:700}
.modes{justify-content:flex-start}
.modes button{min-height:43px}
#pairInfo{font-weight:650;margin:12px 0}
#idea{margin-top:13px}
button,summary,textarea,input{scroll-margin-top:78px}
#factors button{font-size:18px}
#factors+button{margin-bottom:2px}
.compute input{width:90px}
.compute label{font-size:16px;font-weight:550;display:grid;gap:5px}
.compute{align-items:end}
@media(max-width:540px){
 #matrix{gap:3px}
 #matrix button{min-height:37px;font-size:17px;border-radius:6px}
 #matrix span{font-size:14px}
 #matrix button.hit{outline-width:1px}
 #numbers,#factors{gap:4px}
 #numbers button,#factors button{font-size:19px}
 #groups div{padding:8px;font-size:16px}
 #pairs button{font-size:14px}
 #pairs small{font-size:12px}
 section.matrix{padding-inline:8px}
 .modes{gap:6px}.modes button{font-size:15px;padding:8px}
 .compute{display:grid;grid-template-columns:1fr}
 .compute label{display:flex;align-items:center;justify-content:space-between}
 .compute input{flex-shrink:0;width:80px}
}
@media(max-width:365px){
 .wrap{padding-inline:7px}header button{padding:7px;font-size:14px}
 #matrix{gap:2px}
 #matrix button{font-size:16px;min-height:36px}
}
`;

function verified(id) {
  root.dispatchEvent(new CustomEvent('math-constructed',{detail:{id}}));
}

function revealHints(el, hints) {
  let index=0;
  el('hint').onclick=()=>{
    const tip=el('advice');
    tip.textContent=index<hints.length ? hints[index++] : '';
    if (!tip.textContent) index=0;
    el('hint').textContent=index===hints.length ? 'Скрыть подсказку' : index ? 'Ещё подсказка' : 'Нужна подсказка';
  };
}

function feedback(el, text, success=false) {
  el('result').className='call'+(success ? ' win' : '');
  el('result').textContent=text;
}

function envelopes(el) {
  el('activity').innerHTML=`
<h1>Конверты с номерами</h1>
<p class="statement">Карточки с числами от 1 до 24, по одной каждого номера, разложили по непустым конвертам. Суммы чисел во всех конвертах одинаковы, а количества карточек в любых двух конвертах различны.</p>
<p class="question">Какое наибольшее число конвертов можно получить?</p>
<section>
<div class="bar"><h2><span class="num">1</span>Построй пример</h2><button type="button" class="plain" id="hint">Нужна подсказка</button></div>
<form id="start" class="tools" novalidate>
<label for="count">Сколько конвертов возьмёшь?</label>
<input type="text" inputmode="numeric" autocomplete="off" maxlength="4" id="count" aria-describedby="warning">
<button class="primary" type="submit" id="make">Начать раскладку</button></form>
<div class="call" id="warning" role="status"></div>
<div class="call note" id="advice" role="status"></div>
<div id="board" hidden>
<div id="stats"></div>
<p class="guide">Выбери конверт, затем нажимай на номера. Повторное нажатие вернёт карточку на стол. Если она в другом конверте, она перейдёт в выбранный.</p>
<div class="stage">
<div id="bags" role="group" aria-label="Конверты"></div>
<div>
<p id="active" aria-live="polite"></p>
<div id="cards" role="group" aria-label="Карточки"></div>
</div></div>
<div class="tools" id="checkbar"><button class="primary" id="check">Проверить пример</button><button id="undo">Отменить ход</button><button id="clear" class="plain">Очистить</button></div>
<div role="status" id="result" class="call"></div>
</div>
<div id="best" class="call win" hidden></div>
</section>
<section id="proof">
<h2><span class="num">2</span>Почему больше нельзя?</h2>
<p class="dim">Даже удачный пример показывает только то, что такое число конвертов возможно. Объясни, как ты исключаешь все большие значения.</p>
<label for="draft"><b>Мой довод</b></label>
<textarea id="draft" placeholder="Если взять больше конвертов, то…" spellcheck="false"></textarea>
<button id="compare" aria-expanded="false" aria-controls="cases">Разобрать случаи и сверить довод</button>
<div id="cases" hidden>
<p class="call note">Разбираем верхнюю границу. Сначала запиши свой довод в каждом случае. После сверки отмечай только те шаги, которые можешь объяснить.</p>
<div id="caseList"></div>
<div id="summary" role="status"></div>
</div>
</section>`;
  const N=24, total=N*(N+1)/2;
  const cards=Array.from({length:N},(_,i)=>i+1);
  const sum=a=>a.reduce((s,x)=>s+x,0);
  const variants=new Map();
  let k=0, state=null, best=null, help=0;
  function info(id,text,kind=''){
    el(id).className='call '+kind;
    el(id).textContent=text;
  }
  function summarize(places,n){
    const groups=Array.from({length:n},()=>[]);
    const left=[];
    places.forEach((slot,i)=>{if(slot===-1)left.push(i+1);else groups[slot].push(i+1)});
    const sums=groups.map(sum),sizes=groups.map(a=>a.length);
    return {groups,left,sums,sizes};
  }
  function inspect(places,n){
    const {left,sums,sizes}=summarize(places,n);
    const target=total/n;
    if(total%n!==0)return [false,'Сумма всех карточек равна '+total+'. При делении на '+n+' остаётся '+total%n+'. Равные целые суммы невозможны. Выбери другое число конвертов.'];
    const over=sums.findIndex(v=>v>target);
    if(over>=0)return [false,'В конверте №'+(over+1)+' сумма '+sums[over]+'. Нужно '+target+'. Уменьши её на '+(sums[over]-target)+', вернув или заменив карточки.'];
    const empty=sizes.indexOf(0);
    if(empty>=0)return [false,'Конверт №'+(empty+1)+' пуст. Положи в него хотя бы одну карточку. В каждом конверте должна получиться сумма '+target+'.'];
    for(let i=0;i<n;i++){
      if(sums[i]!==target)continue;
      const j=sums.findIndex((v,j)=>j<i&&v===target&&sizes[j]===sizes[i]);
      if(j>=0)return [false,'У конвертов №'+(j+1)+' и №'+(i+1)+' совпали и суммы, и размеры ('+sizes[i]+' шт.). Измени число карточек в одном из них, сохранив сумму. Попробуй обмен одной карточки на две.'];
    }
    if(left.length){
      const i=sums.findIndex(v=>v<target),d=target-sums[i];
      const tip=left.includes(d)?'На столе есть карточка '+d+'. Проверь, подойдёт ли новый размер.':d<left[0]?'Даже самая маленькая свободная карточка больше. Нужно что-то переложить.':'Подбери сумму из свободных номеров или замени уже выбранные.';
      return [false,'На столе осталось '+left.length+' шт. В конверте №'+(i+1)+' до '+target+' не хватает '+d+'. '+tip];
    }
    return [true,'Все 24 карточки использованы по одному разу. Сумма в каждом конверте равна '+target+'. Размеры различны ('+sizes.join(', ')+').'];
  }
  function update(){
    const {groups,left,sums,sizes}=summarize(state.places,k);
    const target=total/k;
    el('stats').textContent='Конвертов '+k+'  ·  На столе '+left.length+' из 24  ·  Сумма на конверт '+(total%k===0?target:'300 / '+k+' (нецелая)');
    const active=state.active;
    Array.from(el('bags').children).forEach((b,i)=>{
      const gap=target-sums[i],match=sizes[i]>0&&sizes.some((v,j)=>i!==j&&v===sizes[i]);
      b.setAttribute('aria-pressed',String(i===active));
      const count=b.querySelector('.size'),score=b.querySelector('.score');
      count.textContent=sizes[i]+' шт.'+(match?' · повтор':'');
      count.className='size'+(match?' warn':'');
      score.textContent='Σ '+sums[i]+(gap===0?' ✓':'');
      score.className='score'+(gap<0?' warn':gap===0?' ok':'');
      b.querySelector('.values').textContent=groups[i].join(' + ')||'Пусто';
    });
    const gap=target-sums[active];
    el('active').textContent='Выбран №'+(active+1)+' · '+(total%k?'равная сумма невозможна':gap>0?'не хватает '+gap:gap<0?'лишних '+(-gap):'сумма набрана');
    Array.from(el('cards').children).forEach((b,i)=>{
      const g=state.places[i];
      b.className='card'+(g===-1?'':g===active?' chosen':' taken');
      b.querySelector('small').textContent=g===-1?'·':'№'+(g+1);
      b.setAttribute('aria-label','Карточка '+(i+1)+(g===-1?', на столе':', в конверте №'+(g+1))+(g===active?', вернуть на стол':', положить в №'+(active+1)));
    });
    el('undo').disabled=!state.history.length;
    el('clear').disabled=left.length===N;
  }
  function action(){
    info('result','');
    update();
  }
  function snapshot(){
    state.history.push({places:state.places.slice(),active:state.active});
    if(state.history.length>500)state.history.shift();
  }
  function move(i){
    snapshot();
    state.places[i]=state.places[i]===state.active?-1:state.active;
    action();
  }
  function openBoard(n){
    k=n;
    if(!variants.has(k))variants.set(k,{places:Array(N).fill(-1),active:0,history:[]});
    state=variants.get(k);
    el('bags').replaceChildren();
    for(let i=0;i<k;i++){
      const b=document.createElement('button');
      b.className='bag';
      b.innerHTML='<span class="tag">№'+(i+1)+'</span><span class="size"></span><span class="score"></span><span class="values"></span>';
      b.onclick=()=>{state.active=i;update()};
      el('bags').append(b);
    }
    el('board').hidden=false;
    el('make').textContent='Открыть раскладку';
    action();
    if(total%k)info('result',inspect(state.places,k)[1]);
  }
  el('start').onsubmit=e=>{
    e.preventDefault();
    const raw=el('count').value.trim();
    if(!/^\d+$/.test(raw)||+raw<1||+raw>N){
      info('warning','Введи целое число от 1 до 24. Пустые конверты запрещены.');
      el('count').focus();return;
    }
    info('warning','');
    openBoard(+raw);
    el('count').value=String(k);
  };
  cards.forEach((v,i)=>{
    const b=document.createElement('button');
    b.className='card';b.innerHTML=v+'<small></small>';b.onclick=()=>move(i);el('cards').append(b);
  });
  el('undo').onclick=()=>{
    const prev=state.history.pop();
    if(prev){state.places=prev.places;state.active=prev.active;action()}
  };
  el('clear').onclick=()=>{snapshot();state.places.fill(-1);state.active=0;action()};
  el('check').onclick=()=>{
    if (el('count').value.trim()!==String(k)) { info('result','Ты изменил число конвертов. Открой новую раскладку или верни прежнее число — '+k+'.'); return; }
    const [valid,msg]=inspect(state.places,k);
    info('result',msg,valid?'win':'');
    if(valid&&(!best||best.n<=k)){
      best={n:k,groups:summarize(state.places,k).groups};
      el('best').hidden=false;
      el('best').textContent='Лучший подтверждённый пример · '+k+' конв.  '+best.groups.map(a=>'('+a.join(', ')+')').join('  ') + '. '+(k<4?'Попробуй увеличить число конвертов.':'Осталось обосновать верхнюю границу.');
      summary();
    }
    if(valid&&k===4)verified('D5');
  };
  const hints=[
   'Общую сумму можно найти, составив пары 1 + 24, 2 + 23 и так далее. На сколько равных целых частей она делится?',
   'В каждом конверте своё число карточек. Расположи конверты по размеру. Сколько карточек нужно хотя бы для семи конвертов?',
   'Для пяти конвертов сумма в каждом равна 60. Две самые большие карточки дают только 47. С каких пяти разных размеров придётся начать? Отдельно проверь шесть конвертов.',
   'Испытай четыре конверта с суммой 75 в каждом. Попробуй заполнить самый маленький, используя 22, 23 и 24. Какого номера недостаёт?',
   'Одна из возможных четвёрок размеров — 4, 5, 6, 9. Положи в первый 6, 22, 23, 24, а во второй 1, 14, 19, 20, 21. Подбери шесть карточек для третьего.',
   'Полный пример для сверки — (6, 22, 23, 24), (1, 14, 19, 20, 21), (2, 7, 15, 16, 17, 18), (3, 4, 5, 8, 9, 10, 11, 12, 13). Подойдёт и любая другая верная раскладка.'
  ];
  el('hint').onclick=()=>{
    if(help===hints.length){help=0;info('advice','');el('hint').textContent='Нужна подсказка';return;}
    info('advice',hints[help++],'note');
    el('hint').textContent=help===hints.length?'Скрыть разбор':help===hints.length-1?'Показать целый пример':'Ещё подсказка';
  };
  const cases=[
   ['Пять конвертов','Какой будет сумма в каждом? Скольких карточек требует самый маленький конверт?','В каждом сумма 300 ÷ 5 = 60. Даже 23 + 24 = 47 < 60, поэтому в каждом хотя бы три карточки. Для разных размеров нужно не меньше 3 + 4 + 5 + 6 + 7 = 25 карточек. Есть всего 24.','Связал сумму с минимальным размером и учёл разные размеры.'],
   ['Шесть конвертов','Почему запрет для пяти конвертов сам по себе недостаточен?','Теперь сумма в каждом равна 300 ÷ 6 = 50. Одной карточки заведомо мало, поэтому нужно хотя бы 2 + 3 + 4 + 5 + 6 + 7 = 27 карточек. Можно усилить оценку, ведь и двух карточек не хватит.','Заново оценил размеры для новой суммы.'],
   ['Семь конвертов и больше','Сколько карточек займут семь самых маленьких непустых конвертов?','Семь попарно различных положительных размеров требуют хотя бы 1 + 2 + 3 + 4 + 5 + 6 + 7 = 28 карточек. Любая раскладка с большим числом конвертов тоже содержит семь таких конвертов.','Объяснил сразу все случаи от семи и выше.']
  ];
  cases.forEach(([name,question,answer,check],i)=>{
    const block=document.createElement('div');
    block.className='case';
    block.innerHTML='<label for="why'+i+'">'+name+'</label><p class="dim">'+question+'</p><textarea id="why'+i+'" placeholder="Моё объяснение" spellcheck="false"></textarea><button aria-expanded="false" aria-controls="ref'+i+'">Сверить с разбором</button><div id="ref'+i+'" hidden><p class="call note">'+answer+'</p><label class="self"><input type="checkbox">'+check+'</label></div>';
    const btn=block.querySelector('button'),ref=block.querySelector('#ref'+i);
    btn.onclick=()=>{ref.hidden=!ref.hidden;btn.setAttribute('aria-expanded',String(!ref.hidden));btn.textContent=ref.hidden?'Сверить с разбором':'Скрыть разбор'};
    block.querySelector('input').onchange=summary;
    el('caseList').append(block);
  });
  function summary(){
    const count=el('caseList').querySelectorAll('input:checked').length;
    const progress='По собственной оценке сверено '+count+' из 3 случаев. ';
    const done=best&&best.n===4;
    el('summary').textContent=progress+(done&&count===3?'В раскладке есть четыре конверта. Если твои доводы исключают все большие значения, максимум равен четырём. Покажи полное решение преподавателю.':done?'Пример для четырёх конвертов есть. Проверь все три запрета.':'Верхняя граница — четыре. Чтобы доказать максимум, построй и проверь раскладку для четырёх конвертов.');
  }
  el('compare').onclick=()=>{
    const panel=el('cases');panel.hidden=!panel.hidden;
    el('compare').setAttribute('aria-expanded',String(!panel.hidden));
    el('compare').textContent=panel.hidden?'Разобрать случаи и сверить довод':'Скрыть разбор случаев';summary();
  };
}

// Each 1 in a column is paired with every other 1 in that column.
// Calculate all pair counts independently of the order of the rows.
function matrixStats(bits) {
  const rows=Array(6).fill(0),cols=Array(8).fill(0);
  const pairs=[];
  for(let i=0;i<48;i++){
    rows[Math.floor(i/8)]+=bits[i];
    cols[i%8]+=bits[i];
  }
  for(let r=0;r<6;r++) for(let t=r+1;t<6;t++){
    const matches=[];
    for(let col=0;col<8;col++)if(bits[r*8+col]&&bits[t*8+col])matches.push(col);
    pairs.push({r,t,matches});
  }
  const peak=Math.max(...pairs.map(p=>p.matches.length));
  return {rows,cols,pairs,peak,valid:rows.every(n=>n===4)&&cols.every(n=>n===3)};
}

function matrix(el) {
  el('activity').innerHTML=`
  <h1>Распредели единицы</h1>
  <p class="statement">В каждой из шести строк должно быть четыре единицы, в каждом из восьми столбцов — три. Если в одном столбце у двух строк стоят единицы, это одно совпадение для этой пары строк.</p>
  <p class="question">У какой пары больше всего совпадений? Сделай это число как можно меньше.</p>
  <section class="matrix">
    <div class="bar"><h2><span class="num">1</span>Собери таблицу</h2><button class="plain" id="hint">Нужна подсказка</button></div>
    <p class="guide">Нажми на клетку, чтобы поменять 0 и 1. Справа и снизу видны суммы. Можно двигаться стрелками.</p>
    <div class="call note" id="advice" role="status"></div>
    <div id="matrix" role="group" aria-label="Шесть строк, восемь столбцов"></div>
    <p id="pairInfo"></p>
    <div class="tools">
      <button class="primary" id="check">Проверить таблицу</button>
      <button id="undo">Отменить ход</button><button class="plain" id="clear">Очистить</button>
    </div>
    <div id="result" role="status" class="call"></div>
    <details id="pairList"><summary>Сравнить все пары строк</summary>
    <p class="guide">Выбери пару. Подсветятся клетки, в которых совпали единицы.</p>
    <div id="pairs"></div><p class="dim" id="highlight" aria-live="polite"></p></details>
  </section>
  <section id="proofBox">
    <h2><span class="num">2</span>Почему меньше нельзя?</h2>
    <label class="draft" for="draft">Что можно посчитать двумя способами?</label>
    <textarea id="draft" placeholder="В любой допустимой таблице…" maxlength="6000"></textarea>
    <details><summary>Проверить мою оценку по шагам</summary>
      <p>Посчитай все совпадения по столбцам. Какую сумму надо распределить по парам разных строк?</p>
      <form class="tools compute" id="compute" novalidate>
        <label>Совпадений в столбце<input inputmode="numeric" id="one" maxlength="3"></label>
        <label>Во всей таблице<input inputmode="numeric" id="total" maxlength="3"></label>
        <label>Пар строк<input inputmode="numeric" id="pairsCount" maxlength="3"></label>
        <button>Проверить подсчёт</button>
      </form>
      <div id="bound" class="call" role="status"></div>
    </details>
    <details><summary>Сверить доказательство и построение</summary>
      <p>Три единицы в каждом столбце образуют три пары, поэтому всего 8 · 3 = 24 совпадения. Между шестью строками 6 · 5 / 2 = 15 пар. Если бы у каждой было не больше одного совпадения, сумма не превысила бы 15. Значит, найдётся пара хотя бы с двумя.</p>
      <p>Один способ достичь двух — разбить строки на двойки (1, 2), (3, 4), (5, 6). В каждом столбце выбираем по одной строке из каждой двойки. Берём все восемь вариантов по одному разу.</p>
      <p>В каждой строке окажется четыре единицы, так как выбор в двух остальных двойках свободен. Внутри двойки совпадений нет. Для двух строк из разных двоек есть два выбора в третьей двойке. Поэтому наибольшее число совпадений равно двум. Это и есть минимум.</p>
    </details>
  </section>`;
  const bits=Array(48).fill(0), history=[];
  const cells=[], rowEnds=[], colEnds=[], picks=[];
  let selected=-1;
  const grid=el('matrix');
  function note(text) {
    const node=document.createElement('span');
    node.textContent=text;
    grid.append(node);
    return node;
  }
  note('');
  for(let j=1;j<=8;j++)note(j);
  note('Σ');
  for(let r=0;r<6;r++){
    note(r+1);
    for(let j=0;j<8;j++){
      const pos=r*8+j;
      const cell=document.createElement('button');
      cell.dataset.cell=String(pos);
      cell.setAttribute('aria-label','Строка '+(r+1)+', столбец '+(j+1));
      cell.tabIndex=pos===0?0:-1;
      cell.onfocus=()=>cells.forEach(b=>{b.tabIndex=b===cell?0:-1});
      cell.onclick=()=>{snapshot();bits[pos]=1-bits[pos];draw()};
      cell.onkeydown=e=>{
        const shift={ArrowLeft:j>0?-1:0,ArrowRight:j<7?1:0,ArrowUp:r>0?-8:0,ArrowDown:r<5?8:0}[e.key];
        if(shift){e.preventDefault();cells[pos+shift].focus()}
      };
      grid.append(cell);
      cells.push(cell);
    }
    rowEnds.push(note(''));
  }
  note('Σ');
  for(let j=0;j<8;j++)colEnds.push(note(''));
  note('');
  for(let i=0;i<15;i++){
    const pick=document.createElement('button');
    pick.onclick=()=>{selected=selected===i?-1:i;showPair(matrixStats(bits))};
    picks.push(pick);
    el('pairs').append(pick);
  }
  function showPair({pairs}){
    const p=pairs[selected];
    for(let i=0;i<48;i++){
      const row=Math.floor(i/8);
      cells[i].classList.toggle('hit',!!p&&(p.r===row||p.t===row)&&p.matches.includes(i%8));
    }
    for(let i=0;i<15;i++)picks[i].setAttribute('aria-pressed',String(selected===i));
    el('highlight').textContent=!p?'':p.matches.length?'Столбцы с совпадением — '+p.matches.map(c=>c+1).join(', ')+'.':'У этой пары пока нет совпадений.';
  }
  function snapshot(){
    history.push(bits.slice());
    if(history.length>500)history.shift();
  }
  function draw(){
    const s=matrixStats(bits);
    cells.forEach((node,i)=>{
      node.textContent=bits[i];
      node.setAttribute('aria-pressed',String(!!bits[i]));
    });
    function counts(nodes,values,goal){
      nodes.forEach((node,i)=>{
        node.textContent=values[i];
        node.className=values[i]===goal?'ok':values[i]>goal?'over':'';
      });
    }
    counts(rowEnds,s.rows,4);
    counts(colEnds,s.cols,3);
    s.pairs.forEach(({r,t,matches},i)=>{
      picks[i].innerHTML='<small>'+(r+1)+' и '+(t+1)+'</small>'+matches.length;
      picks[i].setAttribute('aria-label','Строки '+(r+1)+' и '+(t+1)+'. Совпадений — '+matches.length);
    });
    const first=s.pairs.find(p=>p.matches.length===s.peak);
    el('pairInfo').textContent='Строк с нужной суммой — '+s.rows.filter(n=>n===4).length+' из 6, столбцов — '+s.cols.filter(n=>n===3).length+' из 8. '+(s.peak?'Сейчас максимум — '+s.peak+' у строк '+(first.r+1)+' и '+(first.t+1)+'.':'');
    el('undo').disabled=!history.length;
    el('clear').disabled=!bits.some(Boolean);
    showPair(s);feedback(el,'');
  }
  el('undo').onclick=()=>{if(history.length){bits.splice(0,48,...history.pop());draw()}};
  el('clear').onclick=()=>{snapshot();bits.fill(0);draw()};
  el('check').onclick=()=>{
    const s=matrixStats(bits);
    if(!s.valid){
      const r=s.rows.findIndex(n=>n!==4),j=s.cols.findIndex(n=>n!==3);
      let msg='';
      if(r!==-1)msg+='В строке '+(r+1)+' сейчас '+s.rows[r]+' вместо 4. ';
      if(j!==-1)msg+='В столбце '+(j+1)+' сейчас '+s.cols[j]+' вместо 3. ';
      if(r===-1)msg+='Попробуй в одной строке переместить единицу из переполненного столбца в неполный.';
      else if(j===-1)msg+='Попробуй в одном столбце переместить единицу из переполненной строки в неполную.';
      feedback(el,msg);return;
    }
    if(s.peak>2){
      selected=s.pairs.findIndex(p=>p.matches.length===s.peak);
      const p=s.pairs[selected];
      showPair(s);
      feedback(el,'Суммы верны. У строк '+(p.r+1)+' и '+(p.t+1)+' совпадений '+s.peak+'. Попробуй поменять в двух строках и двух столбцах блок из 10 и 01 на 01 и 10. Суммы сохранятся.');return;
    }
    feedback(el,'Все суммы верны. У каждой из 15 пар не более двух совпадений. Пример проверен. Объясни, почему добиться меньшего максимума невозможно.',true);
    verified('F4');
  };
  el('compute').onsubmit=e=>{
    e.preventDefault();
    const read=id=>{const x=el(id).value.trim();return /^\d+$/.test(x)?Number(x):null};
    const a=read('one'),b=read('total'),d=read('pairsCount');
    const node=el('bound');
    node.className='call';
    if([a,b,d].includes(null))node.textContent='Запиши три целых неотрицательных числа.';
    else if(a!==3)node.textContent=a===6?'Перестановка двух строк в паре не даёт нового совпадения.':'Отметь три единицы в одном столбце. Сколько разных пар можно из них выбрать?';
    else if(b!==24)node.textContent='В каждом из восьми столбцов одинаковое число пар. Сложи их количества.';
    else if(d!==15)node.textContent=d===30?'Пары (1, 2) и (2, 1) совпадают.':'Выбери из шести строк две разные. Порядок выбора не важен.';
    else {node.textContent='Подсчёт верен. Могут ли 15 пар дать в сумме 24 совпадения, если у каждой не больше одного? Запиши вывод.';node.className='call win'}
  };
  revealHints(el,[
    'Все суммы можно выполнить, даже если три верхние строки одинаковы. Попробуй так. Что получилось с совпадениями?',
    'Сделай две строки противоположными в каждом столбце. Сколько совпадений возникнет между ними?',
    'Собери три пары противоположных строк. Перебери все способы выбрать по одной единице из каждой пары для очередного столбца.'
  ]);
  draw();
}

// Evaluating the original operation also lets the student test a partition
// before discovering the multiplication rule for the shifted labels.
function combine(group) {
  if(!group.length)return null;
  return group.reduce((a,b)=>a*b+a+b);
}
function partition(mask) {
  const first=[],second=[];
  for(let i=0;i<7;i++)(mask & (1<<i)?first:second).push(i+1);
  const values=[combine(first),combine(second)];
  const valid=values.every(v=>v!==null);
  return {first,second,values,valid,total:valid?values[0]+values[1]:null};
}
function mergeLab(el) {
  el('activity').innerHTML=`
  <h1>Какие две записи останутся?</h1>
  <p class="statement">На доске числа от 1 до 7, каждое ровно один раз. За один ход две записи a и b заменяют числом ab + a + b. Остановись, когда останутся две записи.</p>
  <section>
    <div class="tools modes">
      <button id="targetB">б) 8 и 4479</button><button id="contrast">Проверить 7 и 5039</button><button id="targetC">в) Минимум суммы</button>
    </div>
    <p id="target"></p>
    <p class="guide">Нажми на число, чтобы перевести его из группы Б в А или обратно. В каждой группе объединим записи слева направо. Должны остаться две непустые группы.</p>
    <div id="numbers" role="group" aria-label="Выбор исходных чисел для группы А"></div>
    <div id="groups"><div id="groupA"></div><div id="groupB"></div></div>
    <p id="total" class="question" aria-live="polite"></p>
    <div class="tools">
      <button id="check" class="primary">Проверить разбиение</button>
      <button id="undo">Отменить ход</button><button class="plain" id="clear">Очистить</button>
    </div>
    <div id="result" class="call" role="status"></div>
    <div id="record" class="call win"></div>
    <details><summary>Увидеть все ходы</summary><div id="rollup"></div></details>
    <details id="idea"><summary>Как избавиться от сложения при каждом ходе?</summary>
      <p>Прибавь к результату единицу. Получится ab + a + b + 1 = (a + 1)(b + 1). Назовём x + 1 меткой записи x. Тогда метки перемножаются.</p>
      <div class="call note" id="marks"></div>
      <p>Порядок объединений можно менять. Метки каждой группы входят в её произведение ровно по одному разу. На каждом шаге сливаются две непересекающиеся группы.</p>
    </details>
    <button class="plain" id="hint">Нужна подсказка</button>
    <div class="call note" id="advice" role="status"></div>
  </section>
  <section>
    <div id="proofB">
      <h2>б) Отдельный пример или общий запрет?</h2>
      <label class="draft" for="draftB">Почему две цели с одинаковым произведением меток могут отличаться по достижимости?</label>
      <textarea id="draftB" maxlength="6000" placeholder="Нужно получить метку… Для неё понадобятся…"></textarea>
      <details><summary>Проверить, хватит ли множителей для метки 9</summary>
        <p>Чтобы получить запись 8, нужна метка 9. Выбери все исходные метки, которые делят 9 без остатка.</p>
        <div id="factors" role="group" aria-label="Делители девяти среди исходных меток"></div>
        <button id="divisors">Проверить выбор</button>
        <div id="divNote" class="call" role="status"></div>
        <div id="possible" hidden>
          <p class="guide">Можно ли получить 9, использовав каждую из выбранных меток не более раза?</p>
          <div class="tools"><button id="yes">Да</button><button id="no">Нет</button></div>
          <div class="call" id="why" role="status"></div>
        </div>
      </details>
      <details><summary>Сверить довод про 8 и 4479</summary>
        <p>Общее произведение меток 2 · 3 · 4 · 5 · 6 · 7 · 8 = 40 320. Для двух заданных записей 9 · 4480 = 40 320. Это необходимое условие выполнено.</p>
        <p>Но метка 9 должна быть произведением целых исходных меток. Из чисел 2, …, 8 только 3 делит 9, а тройка одна. Получить 9 нельзя. Значит, ответ «нет» при любом порядке ходов.</p>
      </details>
      <details><summary>Сравнить с парой 7 и 5039</summary>
        <p>Оставь исходную семёрку отдельно. Её метка 8. Все остальные метки дают 2 · 3 · 4 · 5 · 6 · 7 = 5040. После объединения этих записей останется 5039. В этом случае ответ «да».</p>
      </details>
    </div>
    <div id="proofC">
      <h2>в) Почему меньшая сумма невозможна?</h2>
      <label class="draft" for="draftC">Запиши оценку для любых двух непустых групп, затем предъяви свои группы.</label>
      <textarea id="draftC" maxlength="6000" placeholder="Если обозначить две метки через u и v, то…"></textarea>
      <details><summary>Проверить вычисления в оценке</summary>
        <p>Пусть s = u + v. Из (u − v)² ≥ 0 следует s² ≥ 4uv. Найди самое маленькое целое положительное s, которое удовлетворяет этой оценке. Затем вернись к исходным записям.</p>
        <form class="tools compute" id="estimate" novalidate>
          <label>Произведение uv<input inputmode="numeric" id="product" maxlength="8"></label>
          <label>Наименьшее s по оценке<input inputmode="numeric" id="smallest" maxlength="6"></label>
          <label>Граница для суммы записей<input inputmode="numeric" id="limit" maxlength="6"></label>
          <button>Проверить оценку</button>
        </form>
        <div class="call" id="estimateNote" role="status"></div>
      </details>
      <details><summary>Сверить нижнюю границу</summary>
        <p>У меток u и v произведение uv = 40 320. Тогда (u + v)² = (u − v)² + 4uv ≥ 161 280, а 401² = 160 801. Сумма меток — целое число, значит, она хотя бы 402. Для записей вычитаем две единицы. Получаем нижнюю границу 400.</p>
        <p>Из оценки ещё не следует, что её можно достичь. Подбери в конструкторе разбиение с этой суммой.</p>
      </details>
      <details><summary>Открыть достигающий пример</summary>
        <p>Собери вместе записи 3, 5, 7, их метка равна 4 · 6 · 8 = 192. У остальных записей 1, 2, 4, 6 общая метка 2 · 3 · 5 · 7 = 210. Получатся записи 191 и 209 с суммой 400. Вместе с оценкой это доказывает минимум.</p>
      </details>
    </div>
  </section>`;
  const picked=new Set();
  for(let n=2;n<=8;n++){
    const b=document.createElement('button');
    b.textContent=String(n);
    b.setAttribute('aria-pressed','false');
    b.onclick=()=>{
      if(picked.has(n))picked.delete(n);else picked.add(n);
      b.setAttribute('aria-pressed',String(picked.has(n)));
      el('divNote').textContent='';
      el('why').textContent='';
      el('possible').hidden=true;
    };
    el('factors').append(b);
  }
  el('divisors').onclick=()=>{
    const note=el('divNote');
    const extra=[...picked].find(n=>9%n!==0);
    note.className='call';
    if(extra)note.textContent='При делении 9 на '+extra+' остаток равен '+9%extra+'. Такой множитель взять нельзя.';
    else if(!picked.size)note.textContent='Разложи 9 на простые множители. Какой из них есть на доске среди меток?';
    else{
      note.className='call win';
      note.textContent='Верно. Подходит только одна метка 3.';
      el('possible').hidden=false;
    }
    el('why').textContent='';
  };
  el('yes').onclick=()=>{
    el('why').className='call';
    el('why').textContent='В произведении 3 · 3 метка 3 нужна дважды. За какой ещё исходной записью она закреплена?';
  };
  el('no').onclick=()=>{
    el('why').className='call win';
    el('why').textContent='Верно. Метка 3 есть только у исходной записи 2. Поскольку никакие другие метки не делят 9, добиться пары 8 и 4479 невозможно.';
  };
  el('estimate').onsubmit=e=>{
    e.preventDefault();
    const note=el('estimateNote');
    const fields=['product','smallest','limit'].map(id=>el(id).value.replace(/\s/g,''));
    const [p,s,l]=fields.map(Number);
    note.className='call';
    if(!fields.every(x=>/^\d+$/.test(x)))note.textContent='Заполни все поля целыми неотрицательными числами.';
    else if(p!==40320)note.textContent='Каждая исходная метка входит в произведение один раз. Начни с 2 и закончи числом 8.';
    else if(s*s<4*p)note.textContent='Квадрат выбранного s равен '+s*s+'. Он меньше 4uv = '+4*p+'. Увеличь s.';
    else if((s-1)*(s-1)>=4*p)note.textContent='Даже число '+(s-1)+' подходит по оценке. Попробуй уменьшить s.';
    else if(l!==s-2)note.textContent='Ты нашёл границу для суммы двух меток. На сколько каждая из них больше своей записи?';
    else{
      note.className='call win';
      note.textContent='Расчёт верен. Меньше 400 получить нельзя. Чтобы назвать эту границу минимумом, предъяви разбиение с суммой 400.';
    }
  };
  const modes=['targetB','contrast','targetC'];
  const questions=[
    'Можно ли получить одновременно записи 8 и 4479?',
    'Теперь попробуй оставить 7 и 5039. В чём разница между этими задачами?',
    'Добейся как можно меньшей суммы двух записей.'
  ];
  const tips=[
    ['Составь разные группы, дающие маленькие числа. Какую метку нужно получить для записи 8?', 'Какие исходные метки делят 9? Можно ли использовать одну метку дважды?'],
    ['Какая из двух записей уже есть на доске?', 'Оставь эту запись отдельно и объедини все остальные.'],
    ['Меняй группы так, чтобы две последние записи были ближе друг к другу.', 'Покажи, что произведение меток неизменно. Сравни квадрат суммы меток с учетверённым произведением.', 'Ищи произведение вблизи 200. Какие три чётные метки удобно взять вместе?']
  ];
  const drafts=modes.map(()=>({mask:0,history:[],help:0}));
  let mode=0,best=Infinity;
  function target(i){
    mode=i;
    modes.forEach((id,j)=>el(id).setAttribute('aria-pressed',String(i===j)));
    el('target').textContent=questions[i];
    el('proofB').hidden=i===2;
    el('proofC').hidden=i!==2;
    el('record').hidden=i!==2;
    drafts[i].help=0;
    el('advice').textContent='';
    el('hint').textContent='Нужна подсказка';
    draw();
  }
  function move(next){
    const state=drafts[mode];
    state.history.push(state.mask);
    if(state.history.length>500)state.history.shift();
    state.mask=next;draw();
  }
  for(let i=0;i<7;i++){
    const b=document.createElement('button');
    b.dataset.number=String(i+1);
    b.onclick=()=>move(drafts[mode].mask ^ (1<<i));
    el('numbers').append(b);
  }
  modes.forEach((id,i)=>el(id).onclick=()=>target(i));
  function trace(g){
    if(!g.length)return 'Пока пусто.';
    if(g.length===1)return 'Оставляем '+g[0]+' без изменений.';
    const steps=[];
    g.reduce((a,b)=>{
      const n=a*b+a+b;
      steps.push(a+' · '+b+' + '+a+' + '+b+' = '+n);
      return n;
    });
    return steps.join('<br>');
  }
  function draw(){
    const {mask,history}=drafts[mode];
    const {first,second,values,valid,total}=partition(mask);
    Array.from(el('numbers').children).forEach((b,i)=>{
      const a=!!(mask & (1<<i));
      b.innerHTML=(i+1)+'<small>'+(a?'А':'Б')+'</small>';
      b.setAttribute('aria-pressed',String(a));
      b.setAttribute('aria-label','Число '+(i+1)+', группа '+(a?'А':'Б')+'. Перенести в '+(a?'Б':'А'));
    });
    function describe(name,nums,value){
      return name+' · '+(nums.join(', ')||'пусто')+'<b>'+(value===null?'—':value)+'</b>';
    }
    el('groupA').innerHTML=describe('А',first,values[0]);
    el('groupB').innerHTML=describe('Б',second,values[1]);
    el('total').textContent=valid?'Сумма записей — '+total:'Перенеси хотя бы одно число в пустую группу.';
    el('rollup').innerHTML='<p><b>А</b><br>'+trace(first)+'</p><p><b>Б</b><br>'+trace(second)+'</p>';
    const label=(g,i)=>g.length?g.map(x=>x+1).join(' · ')+' = '+(values[i]+1):'пустая группа';
    el('marks').textContent='А — '+label(first,0)+'. Б — '+label(second,1)+'.';
    el('undo').disabled=!history.length;
    el('clear').disabled=!mask;
    feedback(el,'');
  }
  el('clear').onclick=()=>move(0);
  el('undo').onclick=()=>{const d=drafts[mode];if(d.history.length){d.mask=d.history.pop();draw()}};
  el('hint').onclick=()=>{
    const d=drafts[mode],h=tips[mode];
    el('advice').textContent=d.help<h.length?h[d.help++]:'';
    if(!el('advice').textContent)d.help=0;
    el('hint').textContent=d.help===h.length?'Скрыть подсказку':d.help?'Ещё подсказка':'Нужна подсказка';
  };
  el('check').onclick=()=>{
    const {first,second,values,valid,total}=partition(drafts[mode].mask);
    if(!valid){feedback(el,'Одна группа пуста. После объединений должна остаться запись в каждой группе.');return}
    const [lo,hi]=values.slice().sort((a,b)=>a-b);
    if(mode===0){
      const group=values[0]===lo?first:second;
      const wrong=group.find(x=>9%(x+1)!==0);
      feedback(el,'Получились '+lo+' и '+hi+'. '+(wrong?'Запись '+wrong+' в меньшей группе даёт метку '+(wrong+1)+'. Она не делит 9. Какие метки вообще можно взять для получения 9?':'У тебя есть метка 3. Для произведения 9 нужна ещё одна. Можно ли её получить из оставшихся меток?')+' Одна неудача ещё не доказывает невозможность.');
    }else if(mode===1){
      if(lo===7&&hi===5039)feedback(el,'Получилось. Этого разбиения достаточно для доказательства существования. Открой ходы и объясни, почему каждая запись использована ровно один раз.',true);
      else feedback(el,'Сейчас '+lo+' и '+hi+'. Для записи 7 нужна метка 8. Проверь произведение меток меньшей группы.');
    }else{
      if(total<best){
        best=total;
        el('record').textContent='Лучшая проверенная сумма — '+best+'. Группы ('+first.join(', ')+') и ('+second.join(', ')+').';
      }
      if(total===400){
        feedback(el,'Построение верно. Сумма '+lo+' + '+hi+' = 400 достигается. Осталось доказать границу для всех разбиений.',true);
        verified('E7');
      }else feedback(el,'Разбиение допустимо. Разность меток сейчас '+(hi-lo)+'. При постоянном произведении меньшая разность положительных меток даёт меньшую сумму. Попробуй сблизить их.');
    }
  };
  return i=>target(i===1?0:2);
}

// Keep one dialog per construction. A pupil can go back to the exercise
// without discarding a draft, even when browser storage is disabled.
const labs=new Map();
const names={D5:'№26 · Конверты',F4:'№39 · Таблица',E7:'№35 · Записи'};
const factories={D5:envelopes,F4:matrix,E7:mergeLab};
function make(id) {
  const dialog=document.createElement('dialog');
  dialog.setAttribute('aria-label',names[id]);
  dialog.dataset.construction=id;
  dialog.style.cssText='box-sizing:border-box;width:min(100%,1030px);max-width:100%;max-height:96vh;max-height:96dvh;padding:0;margin:auto;border:0;border-radius:16px;background:#f3f6f3;box-shadow:0 8px 55px #092e4655;overflow:auto;overscroll-behavior:contain';
  const host=document.createElement('div');
  const view=host.attachShadow({mode:'open'});
  view.innerHTML='<style>'+styles+'</style><div class="wrap"><header><strong>ЕГЭ №19 · '+names[id]+'</strong><button type="button" data-close-construction id="close">К задаче ×</button></header><main id="activity"></main><footer>Программа проверяет построение. Обоснование сверь самостоятельно и покажи преподавателю. Раскладка и черновик сохраняются до обновления страницы.</footer></div>';
  const el=name=>view.getElementById(name);
  el('close').onclick=()=>dialog.close();
  const select=factories[id](el);
  dialog.append(host);
  document.body.append(dialog);
  return {dialog,select};
}
function closeAll(){
  labs.forEach(({dialog})=>{if(dialog.open)dialog.close()});
}
function open(id,i=2) {
  if(!Object.prototype.hasOwnProperty.call(factories,id))return;
  closeAll();
  if(!labs.has(id))labs.set(id,make(id));
  const {dialog,select}=labs.get(id);
  if(select)select(i);
  dialog.showModal();
  dialog.scrollTop=0;
}
root.addEventListener?.('hashchange',closeAll);
root.MathConstruct={open};
})(globalThis);
