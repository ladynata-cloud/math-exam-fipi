'use strict';
(() => {
 const $=id=>document.getElementById(id);
 const {topics,norm,equal}=firstPractice;
 const names=['Уравнения','Стереометрия','Неравенства','Кредит','Планиметрия','Параметры','Целые числа'];
 const prefix='mx.firstPractice.1.';
 const mem=new Map();
 let n,v,id,T,S,P,sequence,q,range,writeOK,stamp;
 const initial=()=>({pos:0,value:'',error:false,hint:false,shown:false,help:false,correct:false,done:false,attempts:0,proof:'',paper:false,marks:[false,false]});
 const newTask=()=>({mode:v?'whole':0,seen:!v,x:null,slice:false,paths:[initial(),initial()],whole:initial()});
 const independent=()=>S.mode==='whole';
 const depth=()=>P.done?sequence.length:independent()?0:P.pos+(P.correct?1:0);
 const button=(a,t,style='plain')=>'<button type="button" data-action="'+a+'" class="'+style+'">'+t+'</button>';
 const tab=(key,index,txt,chosen)=>'<button data-'+key+'="'+index+'" aria-pressed="'+chosen+'">'+txt+'</button>';
 const selected=()=>T.paths[independent()?0:S.mode];
 function restore(){
   writeOK=true;
   let raw=null;
   try{raw=localStorage.getItem(prefix+id)}catch{writeOK=false}
   stamp=raw;
   const obj=mem.get(id)||JSON.parse(raw||'null');
   if(!obj||(!Number.isInteger(obj.mode)&&obj.mode!=='whole')||
      (obj.mode!=='whole'&&!T.paths[obj.mode])||!Array.isArray(obj.paths))return newTask();
   for(const [i,p] of [obj.whole,...obj.paths].entries()){
     const length=i?T.paths[i-1]?.steps.length||1:1;
     if(!p||!Number.isInteger(p.pos)||p.pos<0||p.pos>=length||
       typeof p.value!=='string'||typeof p.proof!=='string'||!Array.isArray(p.marks))return newTask();
   }
   return obj;
 }
 function save(){
   mem.set(id,S);
   if(writeOK){
     try{
       // Вторая вкладка не перезаписывает чужую попытку.
       if(localStorage.getItem(prefix+id)!==stamp)writeOK=false;
       else{stamp=JSON.stringify(S);localStorage.setItem(prefix+id,stamp)}
     }catch{writeOK=false}
   }
   const message=writeOK?'Сохранено на устройстве':'Изменения только в этой вкладке';
   if($('saved').textContent!==message)$('saved').textContent=message;
   $('saved').classList.toggle('warning',!writeOK);
 }
 function load(){
   const m=/^#(1[3-9])(?:\/([01]))?$/.exec(location.hash);
   n=m?+m[1]:13;v=+(m?.[2]||0);id=n+'/'+v;T=topics[n][v];
   try{S=restore()}catch{S=newTask()}
   document.title='№'+n+' · '+T.title+' | MathExam';
   $('title').textContent=T.title;
   $('task').innerHTML=T.task;
   $('figtitle').textContent=T.model;
   $('subjects').innerHTML=names.map((a,i)=>tab('num',13+i,'<b>'+(13+i)+'</b> <span>'+a+'</span>',n===13+i)).join('');
   $('variants').innerHTML=[0,1].map(i=>tab('variant',i,'Задача '+(i?'Б':'А'),i===v)).join('');
   const params=new URLSearchParams(location.search),origin=params.get('lesson');
   const valid=key=>params.get('number')===String(n)&&/^[a-z0-9-]{1,100}$/.test(params.get(key)||'');
   const task=valid('task')?params.get('task'):null,from=valid('lesson');
   const offline=location.protocol==='file:';
   $('back').href=offline?'Start.html':'../part-two/index.html'+(task?'#task/'+task+'/guided':from?'#lesson/'+origin:'#fipi/2027/'+n);
   $('back').textContent=offline?'← К началу':(task?'← К заданию №':from?'← К уроку №':'← К разделу №')+n;
   const methodLink=$('method-link');
   if(methodLink){
    methodLink.href=(offline?'https://mathexam.space/ege-profil/visual-steps/':'')+'method.html#'+n+'/1/'+v;
    methodLink.textContent='С чего начать №'+n+'? · 3 пары задач';
   }
   $('share').href='https://mathexam.space/ege-profil/visual-steps/first.html#'+id;
   render();
   window.scrollTo(0,0);
 }
 function figure(){
   const solo=independent()&&!P.done;
   // Условие задачи по геометрии сохраняет исходный чертёж. Подсказки модели —
   // только в разборе или после проверки самостоятельной попытки.
   const hide=solo && n!==14 && n!==17;
   $('workspace').classList.toggle('solo',hide);
   $('picture').closest('.visual').hidden=hide;
   if(hide)return;
   $('caption').hidden=solo;
   const probe=n===19&&q===T.last?P.value:'';
   const [pic,msg]=firstModels.draw(n,v,depth(),S.x,probe,S.slice);
   $('picture').innerHTML=pic;
   $('caption').innerHTML=msg;
   $('readout').textContent=firstModels.caption(n,v,S.x);
   $('x').value=S.x;
   $('x').setAttribute('aria-valuetext',$('readout').textContent);
   $('less').disabled=S.x<=range.min;$('more').disabled=S.x>=range.max;
   $('ctrl').hidden=solo||n===19&&probe.includes(';')&&!v;
   $('resetFig').hidden=solo;
   $('slice').hidden=n!==14||v!==1||depth()<3;
   $('slice').textContent=S.slice?'Вернуться к пирамиде':'Показать сечение SAM';
   $('slice').setAttribute('aria-pressed',!!S.slice);
   $('ctrl').querySelector('.row').hidden=!!S.slice;
   $('ctrl').querySelector('.line').hidden=!!S.slice;
 }
 function move(x){
   S.x=Math.min(range.max,Math.max(x,range.min));figure();save();
 }
 function control(){
   range=firstModels.settings(n,v,depth());
   if(!Number.isFinite(S.x)||S.x<range.min||S.x>range.max)S.x=range.start;
   if(depth()<3||n!==14||v!==1)S.slice=false;
   $('control').textContent=range.name;
   const r=$('x');r.min=range.min;r.max=range.max;r.step=range.step;
   figure();
 }
 function formatError(){
   if(!P.value.trim())return '';
   if(q.setVariable&&!compareNumberSets(P.value,P.value,q.setVariable))return q.format;
   if(q.numeric&&!stepNumber(P.value))return 'Введи одно число. Дробь запиши через /, десятичную часть отдели запятой. В знаменателе нужен ненулевой делитель.';
   if(q.keys?.includes(';')&&!q.keys.includes('∪')&&/;\s*;|^;|;$/.test(P.value.trim()))return 'Между значениями ставь один знак «;». После последнего числа знак не нужен.';
   return '';
 }
 function diagnostic(){
   if((q.written||independent())&&!P.proof.trim()&&!P.paper)return 'Добавь свою запись или отметь, что решение есть в тетради.';
   if(!P.value.trim())return 'Введи свой ответ.';
   if(formatError())return formatError();
   if(independent())return 'Ответ пока не совпал. Проверь вычисления или перейди в режим «По шагам».';
   const raw=norm(P.value);
   if(q.errors)for(const [key,help] of Object.entries(q.errors))if(raw===key||q.numeric&&equal(raw,key))return help;
   if(n===13&&!v&&P.pos===0&&/^sin\s*\(?x\)?$/.test(raw))return 'Проверь правую часть. Есть ли sin x в отдельном слагаемом −cos x? Раскрой sin 2x и сравни множители.';
   if(n===13&&v&&P.pos===1&&raw==='-1;1/2')return 'Сравни сумму твоих корней с коэффициентами. Разложи 2t² − t − 1 на множители, сохрани знак перед t.';
   if(n===14&&!v&&P.pos===0&&/^(sb|bs)$/.test(raw))return 'SB — сама наклонная. Точка B уже в основании. Найди второй конец проекции, опустив перпендикуляр из S.';
   if(n===14&&v&&P.pos===2&&/^(∠)?(asm|msa)$/.test(raw))return 'В этой записи вершина S. Найди общую точку наклонной SM и её проекции AM. Её буква должна стоять посередине.';
   if(n===16&&!v&&P.pos===1){
     const row=raw.split(';');
     if(row.length!==3)return 'Введи три остатка по порядку лет, разделяя их знаком «;».';
     const i=row.findIndex((x,j)=>!equal(x,1200-400*j));
     if(i===0)return 'До первого января ещё не было платежей. Начни с полной суммы кредита.';
     if(i>0)return 'Проверь '+(i+1)+'-й год. Из предыдущего остатка вычти 400 тыс. рублей основного долга. Проценты погашены отдельно.';
   }
   if(n===16&&v&&P.pos===0&&/^3310\s*[-−]\s*[pр]$/.test(raw))return 'Из кредита уже вычтен платёж. Сначала увеличь 3310 на 10%, только затем вычитай P.';
   if(n===17&&!v&&P.pos===1&&/^(δ|△)?(ahc|ach)$/.test(raw))return 'Ты нашёл нужный треугольник. Запиши вершины по порядку. Углу B соответствует угол A, прямому углу H — угол H.';
   if(n===17&&v&&P.pos===3&&/^(ab|ba)$/.test(raw))return 'AB — диаметр окружности. Рассмотри только BKC. Какая сторона лежит напротив угла K?';
   if(n===13&&q.keys?.includes('π')){
     if(new Set(raw.split(';').map(s=>s.trim())).size!==raw.split(';').length)return 'Одно значение записано несколько раз.';
     if(raw.split(';').length<q.key.split(';').length)return 'Не все корни отобраны. Проверь границы и все серии.';
     return 'Проверь длину периода и единицы измерения. Записывай либо все k, либо сами углы с π.';
   }
   if(n===15){
     if(!v&&P.pos===0&&(equal(raw,'-3')||equal(raw,'1')))return 'В этой точке обнулился числитель. Проверь значение знаменателя x − 4. Когда деление невозможно?';
     if(v&&P.pos===0&&(equal(raw,'-2')||equal(raw,'2')))return 'Один запрет найден. Какое ещё число при возведении в квадрат даёт 4?';
     if(P.pos===2&&/^[+\-]{4}$/.test(raw)){
       const i=Array.from(raw).findIndex((x,i)=>x!==q.key[i]);
       const point=(v?[-3,-1.5,0,3]:[-4,0,2,5])[i];
       return 'Проверь '+(i+1)+'-й знак слева при x = '+String(point).replace('.',',').replace('-','−')+'. Сравни знаки числителя и знаменателя.';
     }
   }
   if(n===15&&q===T.last){
     if(v&&compareNumberSets(raw,'(-∞;-2)∪[-1;+∞)','x'))return 'При сокращении потерян запрет x = 2. Проверь исходный знаменатель.';
     if(!v&&compareNumberSets(raw,'(-∞;-3]∪(4;+∞)','x'))return 'Проверь нуль чётной кратности. При нестрогом знаке это отдельное решение.';
   }
   if(n===18&&q===T.last){
     if(!v&&compareNumberSets(raw,'[2;+∞)','a'))return 'При a = 2 два корня совпадают. Нужны различные корни.';
     if(v&&compareNumberSets(raw,'(4;8)','a'))return 'При a = 8 левый корень совпал с концом отрезка. Он разрешён?';
   }
   if(n===19&&q===T.last){
     const a=raw.split(';').map(Number);
     if(a.length!==(v?11:8))return 'Разделяй числа знаком «;». Сейчас позиций '+a.length+', нужно '+(v?11:8)+'.';
     if(a.some(z=>!Number.isInteger(z)||z<1||z>(v?11:82))||new Set(a).size!==a.length)return 'Нужны разные натуральные числа в пределах условия.';
     if(v&&a[0]+a[10]>13)return 'Проверь сумму последнего и первого чисел. Они тоже соседи.';
     if(v){
       const i=a.findIndex((z,j)=>z+a[(j+1)%11]>13);
       if(i>=0)return 'Пара '+a[i]+' и '+a[i+1]+' даёт '+(a[i]+a[i+1])+'. Попробуй поставить рядом с большим числом меньшего соседа.';
     }else{
       const sum=a.reduce((s,b)=>s+b,0);
       if(sum!==82)return 'Сумма равна '+sum+'. До нужной суммы разница '+Math.abs(82-sum)+'. Какие числа можно изменить, сохранив их различными?';
       if(Math.max(...a)>14)return 'Сумма подходит. Проверь, можно ли уменьшить максимум. Начни с восьми чисел от 7 до 14 и сравни сумму с 82.';
     }
     return 'Запиши каждое натуральное число цифрами, без десятичной части.';
   }
   return q.hint;
 }
 function feedback(){
   if(!$('feedback'))return;
   $('feedback').innerHTML=(P.error?'<div class="fb bad"><strong>Проверь ещё раз</strong>'+diagnostic()+'</div>':'')+
     (P.hint&&!independent()&&(!P.error||diagnostic()!==q.hint)?'<div class="fb tip"><strong>Подсказка</strong>'+q.hint+'</div>':'');
 }
 function solution(path,count){
   return '<ol>'+path.steps.slice(0,count).map(s=>'<li>'+s.why+'</li>').join('')+'</ol>';
 }
 function notes(){
   const count=P.done?sequence.length:independent()?0:P.pos+(P.correct?1:0);
   const prior=count>0?'<details id="sol" '+(P.done?'open':'')+'><summary>'+(P.done?'Письменное решение · '+selected().name:'Пройденные шаги · '+count)+'</summary>'+solution(selected(),count)+'</details>':'';
   $('notes').innerHTML=prior+(!P.done?'':'<details open><summary>Сверь доказательство</summary><div class="proof" hidden></div>'+
     T.review.map((r,i)=>'<label><input type="checkbox" data-mark="'+i+'" '+(P.marks[i]?'checked':'')+'>'+r+'</label>').join('')+
     '<p class="small" id="review"></p></details>'+
     (T.paths.length===2?'<details><summary>Второй способ · '+T.paths[1-(independent()?0:S.mode)].name+'</summary>'+solution(T.paths[1-(independent()?0:S.mode)],sequence.length+2)+'</details>':''));
   if(P.done){
     const area=$('notes').querySelector('.proof');
     area.hidden=!P.proof.trim();area.textContent=P.proof;
     review();
   }
 }
 function review(){
   $('review').textContent=P.marks.every(Boolean)?'Ты отметил оба пункта сам. Оценку доказательства можно обсудить с учителем.':'Сверь оба пункта с собственной записью. Текст программа не оценивает.';
 }
 function render(){
   P=independent()?S.whole:S.paths[S.mode];
   sequence=selected().steps;
   q=independent()?T.last:sequence[P.pos];
   const state=independent()?'Решение целиком':'Шаг '+(P.pos+1)+' из '+sequence.length;
   const dots=independent()?'':'<span class="dots" aria-hidden="true">'+sequence.map((_,i)=>'<i class="'+(i<P.pos||P.correct&&i===P.pos?'past':i===P.pos?'here':'')+'"></i>').join('')+'</span>';
   $('modes').innerHTML=tab('mode','steps','По шагам',!independent())+tab('mode','whole','Решить целиком',independent());
   $('methods').innerHTML=independent()||T.paths.length===1?'':T.paths.map((path,i)=>tab('mode',i,path.name,S.mode===i)).join('');
   $('status').textContent='Задача '+(v?'Б':'А')+' · '+(S.seen?'Режим «По шагам» открывался.':'Условие без разбора.')+' Записи для каждого способа хранятся отдельно.';
   $('draft').hidden=P.done||P.correct;
   $('draft').open=!!(q.written||independent()||P.proof);
   $('proof').value=P.proof;
   $('paper').checked=P.paper;
   $('submission').innerHTML='';
   control();
   if(P.done){
     $('work').innerHTML='<div class="label">'+(P.help?'С подсказкой или разбором':independent()?(P.attempts?'Исправлено самостоятельно':'Ответ совпал с первой попытки'):'Все шаги пройдены')+'</div>'+
       '<h3>Сверь своё обоснование</h3><div class="fb">'+T.last.why+'</div>'+
       '<p class="small">Образец ниже. Программа не ставит балл за доказательство.</p>'+
       '<div class="actions">'+button('solution','К решению ↓')+button('other',v?'К задаче А':'К задаче Б →','primary')+'</div>';
   }else{
     $('work').innerHTML='<div class="line"><span class="label">'+state+'</span>'+dots+'</div>'+
       '<h3 id="question" tabindex="-1">'+q.q+'</h3>'+
       (P.correct?'':q.format?'<p class="small" id="format">'+q.format+'</p>':'');
     if(P.correct){
       $('submission').innerHTML='<div role="status" class="fb"><strong>'+(P.shown?'Разбор шага':q.written?'Сверь с образцом':'Верно')+'</strong>'+
         q.why+'</div><div class="actions">'+button('prev','Повторить шаг')+button('next',P.pos===sequence.length-1?'Сверить решение →':'Следующий шаг →','primary')+'</div>';
     }else{
       const keys=q.keys?'<div class="keys">'+Array.from(q.keys).map(k=>'<button type="button" data-key="'+k+'">'+k+'</button>').join('')+'</div>':'';
       const field=q.written?'':'<input id="entry" type="text" autocomplete="off" maxlength="230" aria-labelledby="question" '+(q.format?'aria-describedby="format" ':'')+'class="'+(q.keys?.length>3||n===19?'long':'')+'" placeholder="Твой ответ">';
       $('submission').innerHTML='<form id="form"><div class="row entry">'+field+'<button class="primary" id="check">'+(q.written?'Сверить доказательство':'Проверить')+'</button></div>'+keys+'</form>'+
         '<div id="feedback" aria-live="polite"></div><div class="actions">'+(!independent()&&P.pos?button('prev','← Шаг назад'):'')+
         (independent()?button('guided','Разобрать по шагам'):P.hint?button('reveal','Показать этот шаг'):button('hint','Подсказка'))+'</div>';
       if($('entry')){$('entry').value=P.value;$('entry').oninput=update}
       $('form').onsubmit=check;
       feedback();
     }
   }
   notes();save();
 }
 function update(){
   P.value=$('entry').value;
   if(P.error){P.error=false;feedback()}
   if(n===19)figure();
   save();
 }
 function focusStep(){
   const el=$('work');
   if(el.getBoundingClientRect().top<8||$('submission').getBoundingClientRect().bottom>innerHeight)el.scrollIntoView({block:'start'});
   ($('question')||el.querySelector('button'))?.focus({preventScroll:true});
 }
 function check(e){
   e.preventDefault();
   if($('entry'))P.value=$('entry').value;
   const missing=(q.written||independent())&&!P.proof.trim()&&!P.paper;
   if(missing||(!q.written&&!q.check(P.value))){
     P.error=true;
     if(!missing&&P.value.trim()&&!formatError()){
       P.attempts++;
       if(!independent()){
         P.help=true;
         // Показываем первую точку, где расходятся знак в записи и знак на прямой.
         if(n===15&&P.pos===2&&/^[+\-]{4}$/.test(norm(P.value))){
           const i=Array.from(norm(P.value)).findIndex((x,i)=>x!==q.key[i]);
           if(i>=0)move((v?[-3,-1.5,0,3]:[-4,0,2,5])[i]);
         }
         if(n===16&&!v&&P.pos===1){
           const row=norm(P.value).split(';');
           const i=row.findIndex((x,j)=>!equal(x,1200-400*j));
           if(row.length===3&&i>=0)move(i+1);
         }
       }
     }
     feedback();save();
     if(missing)$('draft').open=true;
     if($('feedback').getBoundingClientRect().bottom>innerHeight)$('feedback').scrollIntoView({block:'nearest'});
     return;
   }
   P.error=P.hint=false;
   if(independent()){P.done=true;P.help=S.seen}
   else P.correct=true;
   render();focusStep();
 }
 function resetAnswer(){
   P.correct=P.error=P.shown=P.hint=false;P.value='';P.attempts=0;
 }
 function switchMode(mode){
   if(mode==='whole')S.mode='whole';
   else{S.mode=mode==='steps'?(independent()?0:S.mode):Number(mode);S.seen=true}
   S.slice=false;
 }
 function navigate(a,b){location.hash='#'+a+'/'+b}
 document.addEventListener('click',e=>{
   const b=e.target.closest('button');if(!b)return;
   const data=b.dataset;
   if(data.num){navigate(+data.num,0);return}
   if(data.variant!==undefined){navigate(n,+data.variant);return}
   if(data.key){
     const field=$('entry');
     if(field.value.length<field.maxLength)field.setRangeText(data.key,field.selectionStart,field.selectionEnd,'end');
     field.focus();update();return;
   }
   if(data.mode!==undefined)switchMode(data.mode);
   else switch(data.action){
     case 'other':navigate(n,1-v);return;
     case 'solution':$('sol').open=true;$('sol').scrollIntoView();return;
     case 'guided':switchMode('steps');break;
     case 'hint':P.hint=P.help=true;break;
     case 'reveal':P.correct=P.help=P.shown=true;break;
     case 'next':if(P.pos===sequence.length-1)P.done=true;else{P.pos++;resetAnswer()}break;
     case 'prev':if(!P.correct&&P.pos>0)P.pos--;resetAnswer();break;
     default:return;
   }
   render();focusStep();
 });
 $('proof').oninput=e=>{P.proof=e.target.value;save()};
 $('paper').onchange=e=>{P.paper=e.target.checked;save()};
 $('notes').onchange=e=>{if(e.target.dataset.mark!==undefined){P.marks[+e.target.dataset.mark]=e.target.checked;review();save()}};
 $('less').onclick=()=>move(S.x-range.step);
 $('more').onclick=()=>move(S.x+range.step);
 $('x').oninput=e=>move(+e.target.value);
 $('resetFig').onclick=()=>{S.slice=false;move(range.start)};
 $('slice').onclick=()=>{S.slice=!S.slice;figure();save()};
 $('jump').onclick=()=>{$('modes').scrollIntoView({block:'start'});focusStep()};
 $('retry').onclick=()=>{$('confirm').returnValue='';$('confirm').showModal()};
 $('confirm').onclose=()=>{if($('confirm').returnValue==='yes'){S=newTask();render();focusStep()}};
 $('print').onclick=()=>window.print();
 window.addEventListener('beforeprint',()=>{
   const d=P.done?sequence.length:0;
   const [pic]=!P.done&&independent()&&n!==14&&n!==17 ? [''] : firstModels.draw(n,v,d,range.start);
   $('prints').innerHTML='<section class="printPage"><div class="phead"><b>MathExam</b>ЕГЭ · №'+n+' · Задача '+(v?'Б':'А')+'</div>'+
     '<h2>'+T.title+'</h2><p>'+T.task+'</p><div class="mini">'+pic+'</div>'+
     (P.done?solution(selected(),d):'<div class="lines">'+'<div></div>'.repeat(12)+'</div>')+
     '<p class="pfoot">Первый шаг самостоятельно · mathexam.space/ege-profil/visual-steps/first.html#'+id+'</p></section>';
 });
 window.addEventListener('afterprint',()=>{$('prints').innerHTML=''});
 window.addEventListener('hashchange',load);
 load();
})();
