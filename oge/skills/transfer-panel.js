/* One optional panel in the existing solved task. Native answers, grades,
   review schedules and the return path always belong to the skill engine. */
(function () {
  "use strict";
  if (typeof window === "undefined" || !window.OGE_TRANSFER) return;
  const {lesson,grade,parse}=window.OGE_TRANSFER;
  const prefix="mathexam.skillLab.transfer.v1.";
  const drafts=new Map(), snapshots=new Map();
  const day=24*60*60*1000;
  const ink="var(--ink)", paper="var(--paper)", faint="var(--rule)";
  const blue="var(--pos)", berry="var(--neg)", accent="var(--accent)";
  const inside=(v,low,high)=>Number.isInteger(v)&&v>=low&&v<=high;

  // A 300-unit drawing scales with the native task card. All annotations
  // come from the problem, previously checked steps or the learner's input.
  function draw(model,values,passed,ui) {
    const {esc,fmt,svgWrap,line}=ui;
    const label=(x,y,s,anchor="middle")=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" font-size="17" fill="'+ink+'">'+esc(s)+'</text>';
    const dot=(x,y,r,fill,stroke=ink)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" stroke="'+stroke+'" stroke-width="2" fill="'+fill+'"/>';
    const rect=(x,y,w,h,fill,stroke)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="1.5"/>';
    const point=(x,y,color=ink)=>'<path d="M'+(x-7)+' '+(y-5)+'l7 5 -7 5" fill="none" stroke="'+color+'" stroke-width="2"/>';
    const row=fn=>Array.from({length:9},(_,i)=>fn(i)).join("");
    if(model.kind==="strips"){
      const strip=(y,n,d)=>{
        const t=model.partition?model.m:d;
        let body=label(21,y+21,n+"/"+d)+rect(47,y,240,30,paper,ink)+rect(47,y,240*n/d,30,accent,ink);
        for(let j=1;j<t;j++)body+=line(47+240*j/t,y,47+240*j/t,y+30,j/t<n/d?paper:ink,j*d%t===0?2.5:1);
        return body;
      };
      return svgWrap(300,94,strip(8,model.a,model.b)+strip(54,model.c,model.d),
        "Две полоски одинаковой длины. Закрашены доли "+model.a+"/"+model.b+" и "+model.c+"/"+model.d+
        (model.partition?". Каждая полоска разбита на "+model.m+" равных частей.":"."));
    }
    if(model.kind==="scale"){
      const {a,b,unit,zero,origin,distances}=model,X=i=>30+30*i;
      const coord=i=>fmt(Math.round((i-zero)*unit*100)/100);
      let body=line(7,42,294,42,ink,2)+point(294,42)+row(i=>line(X(i),35,X(i),49,ink,2));
      body+=label(X(0),69,coord(0))+label(X(4),69,coord(4));
      if(origin)body+=label(X(zero),69,"0")+line(X(zero),32,X(zero),50,accent,3);
      for(const [name,i,color,y] of [["A",a,blue,88],["B",b,berry,105]]){
        body+=dot(X(i),42,5,color,color)+label(X(i),23,name);
        if(distances) body+=line(X(i),y,X(zero),y,color,4)+line(X(i),y-6,X(i),y+6,color,2)+line(X(zero),y-6,X(zero),y+6,color,2);
      }
      return svgWrap(300,distances?118:78,body,"Слева направо девять рисок с одинаковым шагом. Под первой "+coord(0)+
        ", под пятой "+coord(4)+". От первой риски до A вправо "+a+" дел., до B вправо "+b+" дел."+(origin?" Ноль на риске номер "+(zero+1)+".":""));
    }
    if(model.kind==="mirror"){
      const b=model.b;
      let body=line(9,54,290,54,ink,2)+point(290,54)+line(42,34,150,34,berry,4)+line(150,34,258,34,blue,4);
      for(const [x,v] of [[42,-b],[150,0],[258,b]]){
        body+=line(x,27,x,62,ink,2)+label(x,84,v===b&&!passed?"?":fmt(v));
      }
      return svgWrap(300,95,body,"От "+fmt(-b)+" до нуля такое же расстояние, как от нуля до симметричной точки справа.");
    }
    if(model.kind==="equation"){
      return '<div class="transfer-equation" role="img" aria-label="Дробь с числителем '+esc(model.numerator)+' и знаменателем '+esc(model.denominator)+' равна нулю."><span><span>'+esc(model.numerator)+'</span><span>'+esc(model.denominator)+'</span></span> = 0</div>';
    }
    if(model.kind==="bag"){
      const {red,blue:other,out,pair}=model;
      const balls=(y,away)=>{
        let body="";
        for(let i=0;i<red+other;i++){
          const x=150+29*(i-(red+other-1)/2);
          if(!i&&away){
            body+=dot(x,y,11,paper,faint)+line(x-7,y+7,x+7,y-7,ink,2);
          }else{
            body+=dot(x,y,11,i<red?berry:blue,i<red?berry:blue);
            body+=i<red?line(x-5,y,x+5,y,paper,2)+line(x,y-5,x,y+5,paper,2):dot(x,y,2,paper,paper);
          }
        }
        return body;
      };
      return svgWrap(300,pair?118:62,label(150,19,pair?"Без возврата":out?"Первый красный отложен":"Красные отмечены плюсом")+
        balls(42,pair||out)+(pair?label(150,78,"С возвратом")+balls(99,false):""),
        pair?"После первого красного без возврата его место пустует. С возвратом все шары снова в мешке.":
          out?"Из набора убран один красный шар. Синие остались на месте.":"Два цвета шаров. Красные отмечены плюсом, синие точкой.");
    }
    if(model.kind==="lines"){
      const {ux,uy,heights,guide}=model;
      const X=i=>45+i*48,Y=i=>190-i*28;
      let body="";
      for(let i=0;i<=6;i++)body+=line(X(0),Y(i),X(4),Y(i),faint,1.5)+(i>0&&i%2===0?label(33,Y(i)+6,i*uy,"end"):"");
      for(let i=0;i<=4;i++)body+=line(X(i),Y(0),X(i),Y(6),faint,1.5)+label(X(i),213,i*ux);
      body+=line(45,195,45,5,ink,1.8)+line(40,190,277,190,ink,1.8)+point(277,190)+
        line(45,5,41,12,ink,1.8)+line(45,5,49,12,ink,1.8)+label(63,22,"y")+label(289,196,"x");
      heights.forEach(([start,end],i)=>{
        const color=i?berry:blue;
        body+=line(X(0),Y(start),X(4),Y(end),color,3,i?"8 5":"")+label(258,Y(end)+5,i?"B":"A");
        if(i===guide){
          body+=line(X(0),Y(start),X(4),Y(start),ink,1.8,"3 4")+line(X(4),Y(start),X(4),Y(end),ink,1.8,"3 4")+
            dot(X(0),Y(start),5,color,color)+dot(X(4),Y(end),5,color,color);
        }
      });
      return svgWrap(300,223,body,"Сетка от x = 0 до x = "+4*ux+" за четыре клетки. На второй горизонтали выше нуля подпись "+2*uy+
        ". Для сплошной A высоты слева и справа в клетках "+heights[0].join(" и ")+". Для пунктирной B — "+heights[1].join(" и ")+".");
    }
    if(model.kind==="ray"){
      const [edge,dir,end]=model.fixed===undefined?values:[model.fixed,...values];
      const X=n=>150+n*30;
      let body=line(12,41,289,41,ink,2)+point(289,41);
      body+=row(i=>line(X(i-4),35,X(i-4),48,ink,1.8)+label(X(i-4),70,fmt(i-4)));
      let note="Шкала от −4 до 4.";
      if(inside(edge,-4,4)){
        if(dir){
          const left=dir==="Влево", tail=left?10:290;
          body+=line(X(edge),41,tail,41,accent,5)+line(tail,41,tail+(left?9:-9),33,accent,4)+line(tail,41,tail+(left?9:-9),49,accent,4);
        }
        body+=end?dot(X(edge),41,7,end==="Пустая"?paper:accent,accent):line(X(edge),28,X(edge),52,berry,3);
        note="Твоя граница "+fmt(edge)+(dir?", луч "+dir.toLowerCase():"")+(end?", точка "+end.toLowerCase():"")+".";
      }else if(Number.isFinite(edge)){
        note="Введённая граница за показанной частью прямой.";
      }
      if(inside(edge,-4,4)&&dir&&end){
        const symbol=dir==="Влево" ? (end==="Пустая"?"<":"≤") : (end==="Пустая"?">":"≥");
        note+=" Твой луч задаёт x "+symbol+" "+fmt(edge)+".";
      }
      return svgWrap(300,80,body,note)+'<p class="status-note">'+esc(note)+'</p>';
    }
    if(model.kind==="days"){
      const {a,d,n,bars,values:show}=model,X=i=>24+i*250/n;
      let body=line(9,133,290,133,ink,2);
      for(let i=0;i<=n;i++){
        const x=X(i),value=a+i*d,h=94*value/(a+n*d);
        body+=label(x,156,i);
        if(bars)body+=rect(x-11,131-h,22,h,i===n?berry:accent,ink)+(show||!i?label(x,122-h,value):"");
        else {
          body+=dot(x,132,5,accent,accent);
          if(i<n)body+=line(x+8,132,X(i+1)-9,132,ink,2)+point(X(i+1)-9,132);
        }
      }
      return svgWrap(300,bars?169:56,bars?body:'<g transform="translate(0 -105)">'+body+'</g>',
        "Дни от нулевого до "+n+" по порядку. "+(bars?"Высоты столбиков показывают выработку за каждый день.":"Стрелка означает один переход между днями."));
    }
    if(model.kind==="triangle"){
      const [a,b]=model.a ? [model.a,model.b] : values;
      if(!inside(a,1,12)||!inside(b,1,12)){
        const sides="AB = AC = "+(inside(a,1,12)?a:"?"), base="BC = "+(inside(b,1,12)?b:"?");
        return svgWrap(300,183,label(150,53,sides)+label(150,86,base)+
          line(50,106,250,106,faint,2)+label(150,141,"Введи длины для чертежа"),sides+". "+base+". Введи длины для чертежа.");
      }
      if(2*a<=b) {
        const size=210/b;
        const [first,last]=2*a===b?["Вершины оказались","на одной прямой."]:["Стороны не дотягиваются","друг до друга."];
        return svgWrap(300,183,line(45,65,255,65,ink,1.5)+line(45,53,45+a*size,53,blue,4)+line(255,53,255-a*size,53,berry,4)+
          label(45,89,"B")+label(255,89,"C")+label(150,128,first)+label(150,153,last),first+" "+last);
      }
      const h=Math.sqrt(a*a-b*b/4), scale=Math.min(216/b,111/h), top=150-h*scale, l=150-b*scale/2, r=300-l;
      return svgWrap(300,183,line(l,150,150,top,blue,3)+line(150,top,r,150,blue,3)+line(l,150,r,150,berry,3)+
        label(150,top-11,"A")+label(l-11,172,"B")+label(r+11,172,"C")+
        label((l+150)/2-13,(top+150)/2,a,"end")+label((r+150)/2+13,(top+150)/2,a,"start")+label(150,174,b),
        "Треугольник по твоим длинам. Боковые стороны "+a+" см, основание "+b+" см.");
    }
    if(model.kind==="rectangles"){
      const {side}=model, [a,b]=values;
      const ready=inside(a,1,12)&&inside(b,1,12);
      const scale=95/(ready?Math.max(side,a,b):side);
      const shape=(center,u,v,color)=>{
        const x=center-scale*u/2, y=140-scale*v;
        return rect(x,y,u*scale,v*scale,"none",color)+label(center,163,u)+label(x-6,(y+140)/2+5,v,"end");
      };
      return svgWrap(300,174,label(82,25,"Квадрат")+label(232,25,"Твоя фигура")+shape(82,side,side,blue)+
        (ready?shape(232,a,b,berry):label(232,97,(inside(a,1,12)?a:"?")+" × "+(inside(b,1,12)?b:"?"))),
        ready?"В одном масштабе показаны квадрат со стороной "+side+" и твой прямоугольник "+a+" на "+b+".":
          "Дан квадрат со стороной "+side+". Введи длины прямоугольника для чертежа.");
    }
    return "";
  }

  function element(tag,cls,text) {
    const el=document.createElement(tag);
    if(cls)el.className=cls;
    if(text!==undefined)el.textContent=text;
    return el;
  }
  function mathLine(cls,text){
    const p=element("p",cls);
    let start=0;
    for(const found of text.matchAll(/(\d+)\/(\d+)/g)){
      p.append(text.slice(start,found.index));
      const ratio=element("span","transfer-ratio");
      ratio.append(element("span","",found[1]),element("span","transfer-slash","/"),element("span","",found[2]));
      p.append(ratio);
      start=found.index+found[0].length;
    }
    p.append(text.slice(start));
    return p;
  }
  function button(name,text,act,style=""){
    const b=element("button",("cursor-interaction "+style).trim(),text);
    b.type="button"; b.dataset.transfer=name;
    if(act)b.addEventListener("click",act);
    return b;
  }
  function move(el,block="nearest") {
    el.focus({preventScroll:true});
    el.scrollIntoView?.({block});
  }
  function fresh(owner,seed){
    return {owner,seed,answers:[],draft:[],passed:false,checked:false,tip:false,corrected:false,due:0,began:0};
  }
  function current(topic,record){
    const accepted=[];
    let course=lesson(topic,record.seed), result;
    for (const row of record.answers) {
      const item=course.steps[accepted.length];
      if(!item || row.length!==item.fields.length)return null;
      result=grade(item,row);
      if(!result.ok)return null;
      accepted.push(result.values);
      course=lesson(topic,record.seed,accepted);
    }
    const pos=accepted.length-Number(record.passed), item=course.steps[pos];
    if(!item)return null;
    return {item,result,pos,accepted,title:course.title,final:pos===course.steps.length-1,count:course.steps.length-1};
  }
  function load(topic){
    if(drafts.has(topic))return drafts.get(topic);
    try{
      const raw=localStorage.getItem(prefix+topic);
      snapshots.set(topic,raw);
      const r=JSON.parse(raw||"null");
      const row=a=>Array.isArray(a)&&a.length<=4&&a.every(s=>typeof s==="string"&&s.length<=24);
      if(!r||typeof r.owner!=="string"||r.owner.length>512||!inside(r.seed,0,5)||!Array.isArray(r.answers)||
         r.answers.length>4||!r.answers.every(row)||!row(r.draft)||
         !["passed","checked","tip","corrected"].every(key=>typeof r[key]==="boolean")||
         ![r.due,r.began].every(n=>inside(n,0,8640000000000000))||!current(topic,r))return null;
      drafts.set(topic,r);
      return r;
    }catch(_){return null;}
  }
  if(window.self!==window.top)return;
  // The main page normalises its URL on render. Keep these entries isolated
  // on reload too, without storing any launch parameters or changing links.
  function externalEntry(){
    const params=new URLSearchParams(location.search);
    const external=["board","learning","embed","embedded","groupLesson","exam","room","teacher"].some(k=>params.has(k))||
      params.getAll("mode").includes("exam");
    try{
      const prior=history.state;
      if(prior?.ogeSkillsNoTransfer===true)return true;
      if(external&&(prior===null||Object.getPrototypeOf(prior)===Object.prototype))
        history.replaceState({...prior,ogeSkillsNoTransfer:true},"");
    }catch(_){ /* Some embedded browsers disallow changes to history. */ }
    return external;
  }
  let isolated=externalEntry();
  const launch=new URLSearchParams(location.search);
  let repeat=launch.get("repeat")==="1"&&!launch.has("route")&&!isolated?launch.get("topic"):null;
  window.addEventListener("popstate",()=>{isolated=externalEntry();});

  // A short detour for the eight opening tasks. The native engine already
  // records an incorrect answer as guided and restores the unfinished attempt.
  // This form never writes to its score, draft, attempt count or review queue.
  const foundations={
    "base-q-place":{
      title:"Десятые и сотые",path:"decimal-add-subtract.html",
      question:"Сколько сотых в числе 0,4?",answer:40,trap:4,
      cue:"Это число десятых. В каждой десятой десять сотых.",
      hint:"Запиши 0,4 с двумя знаками после запятой. Сколько теперь сотых?",
      proof:"0,4 = 0,40. Четыре десятых — это 40 сотых. В своём примере тоже вырази оба числа в сотых."
    },
    "base-q-groups":{
      title:"Умножение по группам",path:"multiplication-division/multiplication-meaning.html",
      question:"В четырёх коробках по 6 карандашей. Сколько карандашей всего?",answer:24,trap:10,
      cue:"Сложены разные величины — коробки и карандаши. Возьми 6 карандашей четыре раза.",
      hint:"Сложи четыре равных слагаемых. Каждое равно числу карандашей в одной коробке.",
      proof:"6 + 6 + 6 + 6 = 6 · 4 = 24. Теперь умножь число групп на размер одной группы."
    },
    "base-q-division":{
      title:"Деление на равные части",path:"multiplication-division/tabular-division.html",
      question:"Разложи 24 карточки поровну в 6 стопок. Сколько в одной?",answer:4,trap:18,
      cue:"После первого круга осталось 18 карточек. Продолжи делить их между шестью стопками поровну.",
      hint:"Какое число надо взять 6 раз, чтобы получить 24?",
      proof:"6 · 4 = 24, значит, в стопке 4 карточки. Для 84 карточек сначала раздели 60, затем оставшиеся 24."
    },
    "base-q-sign":{
      title:"Сложение чисел со знаком",path:"negative-add-subtract.html",
      question:"От числа −5 сделай два единичных шага вправо. Где остановишься?",answer:-3,trap:-7,
      cue:"Так получилось бы при движении влево. Вправо число становится больше.",
      hint:"Сначала прибавь к −5 единицу. Затем прибавь ещё одну.",
      proof:"−5 → −4 → −3. Положительное слагаемое сдвигает точку вправо. Проверь направление в своём примере."
    },
    "n6-q-subtract":{
      title:"Общий знаменатель",path:"fraction-common-denominator.html",
      question:"Сколько восьмых в 1/2 целого?",answer:4,trap:1,
      cue:"Число 1 относится к половинам. Восьмые меньше, поэтому их понадобится больше.",
      hint:"Раздели восемь равных долей на две одинаковые группы. Сколько долей в каждой?",
      proof:"1/2 = 4/8. Числитель и знаменатель умножили на одно число. В своём примере тоже вырази обе дроби в восьмых."
    },
    "n6-q-decimal":{
      title:"Деление на десятичную дробь",path:"multiplication-division/decimal-divisor-shift.html",
      question:"В примере 1,2 ÷ 0,04 делитель увеличили до 4. Чему равно новое делимое, если частное сохранилось?",answer:120,trap:12,
      cue:"Запятая передвинулась на одно место. Сколько разрядов отделяет 0,04 от 4?",
      hint:"На какое число умножили делитель? Умножь на него и делимое.",
      proof:"1,2 ÷ 0,04 = 120 ÷ 4. Оба числа умножили на 100, поэтому частное сохранилось. Сделай делитель целым и в своём примере."
    },
    "n6-q-actions":{
      title:"Порядок действий",path:"order-of-operations.html",
      question:"В выражении (−3) · 2 + 5 найди только произведение.",answer:-6,trap:6,
      cue:"Множители разных знаков. Каким будет знак произведения?",
      hint:"Представь произведение как сумму двух одинаковых отрицательных чисел. Пока не прибавляй 5.",
      proof:"(−3) · 2 = −3 + (−3) = −6. В своём примере тоже сначала выполни умножение с учётом знака."
    },
    "n6-q-fraction-division":{
      title:"Умножение дробей",path:"/trainers/drobi-oge-trainer.html#practice=fraction-multiply",
      question:"Замени деление 1/2 ÷ 3/7 умножением. На какую дробь надо умножить 1/2?",answer:7/3,trap:3/7,
      cue:"Пока дробь не изменилась. При переходе от деления к умножению делитель заменяют обратной дробью.",
      hint:"Произведение делителя и обратной дроби должно быть равно единице. Поменяй местами числитель и знаменатель делителя.",
      proof:"3/7 · 7/3 = 1. Поэтому 1/2 ÷ 3/7 = 1/2 · 7/3. В своём примере переверни только делитель."
    }
  };

  function foundationReturn(root,owner,bookHref){
    const lab=window.OGESkillLab;
    if(!lab||lab.state.activeRun||!Object.prototype.hasOwnProperty.call(foundations,owner))return;
    const task=root.querySelector(".task"),attempt=lab.state.taskStates[owner],progress=lab.progress[owner];
    if(!task||task.querySelector(".after")||!attempt?.helpUsed||!progress?.guided||
       !(progress.feedbackHints>=2)||(!attempt.answer&&!attempt.selected?.length))return;
    const item=foundations[owner];
    const original=task.querySelector("#skill-answer,button[data-action=option][aria-pressed=true]")||
      task.querySelector("button[data-action=option]");
    if(!original)return;
    const host=element("section","transfer-box foundation-return");
    host.setAttribute("aria-labelledby","foundation-return-title");
    const title=element("h3","","Попробуй одно действие");
    title.id="foundation-return-title";
    const form=element("form","transfer-form");
    const label=element("label");
    label.htmlFor="foundation-answer";
    label.append(...mathLine("",item.question).childNodes);
    const fraction=!Number.isInteger(item.answer);
    const format=element("p","status-note",fraction?"Введи дробь через /, например 5/4.":"Введи целое число без единиц.");
    format.id="foundation-format";
    const row=element("div","transfer-input");
    const input=element("input");input.type="text";input.inputMode="decimal";input.autocomplete="off";
    input.maxLength=24;input.id="foundation-answer";
    input.setAttribute("aria-describedby","foundation-format foundation-status");
    row.append(input);
    const status=element("div","transfer-status");
    status.id="foundation-status";status.hidden=true;status.setAttribute("role","status");
    function clear(){
      input.removeAttribute("aria-invalid");status.hidden=true;status.replaceChildren();
    }
    input.addEventListener("input",clear);
    if(fraction||item.answer<0){
      const key=button("foundation-key",fraction?"/":"±",()=>{
        const text=input.value.trim();
        const value=fraction?(text.includes("/")?text:text+"/"):/^[-−]/.test(text)?text.slice(1):"−"+text.replace(/^\+/,"");
        if(value.length<=input.maxLength){input.value=value;clear();}
        input.focus();input.setSelectionRange(input.value.length,input.value.length);
      },"transfer-key");
      key.setAttribute("aria-label",fraction?"Добавить дробную черту":"Изменить знак");
      row.append(key);
    }
    const check=button("foundation-check","Проверить действие",null,"primary");
    check.type="submit";
    const back=button("foundation-back","К своему примеру",()=>{
      move(original,"center");
      if(original.tagName==="INPUT")original.select();
    },"ghost");
    const link=element("a","foundation-link","Тренажёр · "+item.title+" ↗");
    link.href=item.path.startsWith("/")?item.path:bookHref("/trainers/oge-basics/"+item.path);
    link.target="_blank";link.rel="noopener noreferrer";
    link.setAttribute("aria-describedby","foundation-return-note");
    const note=element("p","status-note","Тренажёр откроется в новой вкладке. Реши один пример и закрой её. Твой ответ останется здесь.");
    note.id="foundation-return-note";
    form.append(label,format,row,check);
    host.append(title,form,status,back,link,note);
    const response=task.querySelector(".feedback");
    if(response)response.after(host);else task.append(host);
    form.addEventListener("submit",event=>{
      event.preventDefault();
      if(!form.isConnected)return;
      const result=parse({kind:fraction?"number":"integer"},input.value);
      status.hidden=false;
      if(result.error||result.value!==item.answer){
        input.setAttribute("aria-invalid","true");
        status.textContent=result.error||(result.value===item.trap?item.cue:item.hint);
        input.focus();input.select();status.scrollIntoView?.({block:"nearest"});return;
      }
      form.remove();
      title.textContent="Действие получилось";
      status.className="transfer-success";
      status.append(mathLine("",item.proof));
      move(back,"center");
    });
    host.addEventListener("keydown",event=>{
      if(event.key==="Escape"){event.preventDefault();event.stopPropagation();back.click();}
      if(event.key==="Enter"&&event.target===input){
        event.stopPropagation();event.preventDefault();
        if(!event.repeat&&!event.isComposing)form.requestSubmit();
      }
    });
  }

  window.OGE_TRANSFER_PANEL=function ({root,topic,owner,ui}){
    if(isolated)return;
    if(topic==="base"||topic==="n6")foundationReturn(root,owner,ui.bookHref);
    const course=lesson(topic,0);
    if(!course)return;
    const after=root.querySelector(".task .after");
    let record=load(topic), opened=false, saved=true;
    const done=()=>record&&record.passed&&current(topic,record).final;
    if(!after&&(!record||done()))return;
    const host=element("section","transfer-box");
    host.setAttribute("aria-label","Ещё по теме");
    const toggle=button("toggle","",()=>opened?close():open(),"transfer-open");
    const panel=element("div","transfer-panel");
    panel.id="transfer-panel"; panel.hidden=true;
    toggle.setAttribute("aria-controls",panel.id);
    const note=element("p","status-note transfer-note");
    const privacy=element("p","status-note");
    privacy.setAttribute("role","status");
    host.append(toggle,note,panel,privacy);
    if(after)after.after(host);else root.querySelector(".stage").append(host);

    function persist(){
      drafts.set(topic,record);
      // A lesson may still be open in an older tab when the check finishes.
      // Keep its draft in memory and leave the newer persisted answer alone.
      let changed=false;
      try{
        const key=prefix+topic;
        changed=localStorage.getItem(key)!==snapshots.get(topic);
        saved=false;
        if(!changed){
          const raw=JSON.stringify(record);
          localStorage.setItem(key,raw);
          snapshots.set(topic,raw);
          saved=true;
        }
      }catch(_){saved=false;}
      privacy.textContent=saved?"":changed?
        "В другой вкладке есть изменения. Обнови страницу, чтобы их увидеть. Ответ этой вкладки не сохранён.":
        "Продолжение доступно только в этой открытой вкладке.";
      privacy.hidden=saved;
    }
    function caption(){
      const complete=done();
      const title=!record||(complete&&owner!==record.owner)?"Ещё по теме":complete?"Твоя проверка":
        record.due&&!record.began?"Вернуться к проверке":"Продолжить";
      toggle.textContent=opened?"Свернуть упражнение":title+" · "+course.title;
      toggle.setAttribute("aria-expanded",String(opened));
      note.hidden=true;
      if(!opened&&record&&record.due&&!record.began){
        note.hidden=false;
        note.textContent=Date.now()>=record.due?"После перерыва можно проверить себя без подсказок.":
          "Проверка после перерыва с "+new Date(record.due).toLocaleString("ru-RU",{day:"numeric",month:"long",hour:"2-digit",minute:"2-digit"})+". Можно решить раньше.";
      }
    }
    function close(){
      opened=false;panel.hidden=true;panel.replaceChildren();caption();move(toggle);
    }
    function open(again=false){
      if(!record||again||(done()&&owner!==record.owner))record=fresh(owner||record?.owner||topic,record?(record.seed+1)%6:0);
      if(record.due&&!record.began)record.began=Date.now();
      opened=true;panel.hidden=false;
      persist();caption();render();
    }
    function advance(postpone){
      record.passed=false;
      record.checked=false;
      record.tip=false;
      record.corrected=false;
      record.draft=[];
      record.due=postpone?Date.now()+day:0;record.began=0;
      persist();
      if(postpone)close();else render();
    }
    function continuePractice(){
      const next=after?.querySelector('button[data-action="next"]');
      if(next&&next.isConnected){next.click();return;}
      host.remove();
      const target=root.querySelector(".task-prompt,.completed h2");
      if(target){target.tabIndex=-1;move(target,"start");}
    }

    function render(){
      const {item,result,pos,final,count}=current(topic,record);
      const {passed}=record;
      const afterPause=!!record.due&&record.began>=record.due;
      const lead=final?(record.corrected?"Новая задача · исправление":afterPause?"После перерыва · без подсказок":"Новая задача · без подсказок"):
        "Шаг "+(pos+1)+" из "+count;
      const heading=element("h2","transfer-title",lead);
      heading.tabIndex=-1;
      const given=mathLine("transfer-given",item.given);
      const picture=element("div","transfer-picture");
      const question=mathLine("transfer-question",item.question);
      let lastDrawing="";
      function refresh(values){
        const html=item.figure?draw(item.figure,values,passed,ui):"";
        picture.hidden=!html;
        if(html!==lastDrawing){picture.innerHTML=html;lastDrawing=html;}
      }
      panel.replaceChildren(heading,given,picture);
      if(final&&record.due&&!afterPause)heading.after(element("p","status-note","Начали раньше срока. Это тренировка на других числах."));
      if(passed){
        refresh(result.values);
        const success=element("div","transfer-success");
        success.setAttribute("role","status");
        success.append(element("strong","",final?(record.corrected?"Получилось после исправления.":"Верно без подсказки по решению."):"Верно."),mathLine("",result.proof));
        const controls=element("div","controls");
        if(final){
          const next=after?.querySelector('button[data-action="next"]');
          controls.append(button("continue",next?.textContent||"Вернуться к практике",continuePractice,"primary"),
            button("new","Решить другой вариант",()=>open(true),"ghost"));
        }else{
          const last=pos===count-1;
          controls.append(button("advance",last?"Проверить себя без подсказок":"Следующий шаг",()=>advance(false),"primary"));
          if(last){
            controls.append(button("later",saved?"Отложить до завтра":"Отложить в этой вкладке",()=>advance(true),"ghost"));
            success.append(element("p","status-note","Дальше будет задача на других числах. К ней можно вернуться в этой теме."));
          }
        }
        panel.append(success,controls);
        move(heading,"start");
        return;
      }
      panel.append(question);
      const form=element("form","transfer-form"), fields=element("div","transfer-fields");
      const hasFraction=item.fields.some(f=>f.kind==="number");
      const instruction=topic==="n6"&&hasFraction?"Результат запиши через /, например 3/7.":
        topic==="n10"&&hasFraction?"Вероятность можно ввести как 0,125 или 1/8. Не округляй.":
        hasFraction?"Можно ввести 0,125 или 1/8. Дроби не округляй.":"Вводи целые числа без единиц.";
      const help=element("p","status-note",instruction);
      help.hidden=!item.fields.some(f=>!f.options);help.id="transfer-format";
      const status=element("div","transfer-status");
      status.id="transfer-status";status.hidden=true;status.setAttribute("role","status");
      const tip=element("p","transfer-tip",item.hint);
      tip.id="transfer-tip";tip.hidden=!record.tip||final;
      function edit(){
        record.draft=controls.map(el=>el.value);
        record.checked=false;status.hidden=true;status.textContent="";
        controls.forEach(el=>el.removeAttribute("aria-invalid"));
        refresh(item.fields.map((field,i)=>parse(field,record.draft[i]).value));
        persist();
      }
      const controls=item.fields.map((field,i)=>{
        const box=element("div","field");
        const label=element("label","",field.label);
        const row=element("div","transfer-input");
        const input=element(field.options?"select":"input");
        input.id="transfer-field-"+i;label.htmlFor=input.id;
        input.setAttribute("aria-describedby",field.options?"transfer-status":"transfer-format transfer-status");
        if(field.options){
          for(const word of ["",...field.options]){
            const option=element("option","",word||"Выбери");option.value=word;input.append(option);
          }
        }else{
          input.type="text";input.inputMode="decimal";input.maxLength=24;input.autocomplete="off";
        }
        input.value=record.draft[i]||"";
        input.addEventListener("input",edit);
        if(field.options)input.addEventListener("change",edit);
        row.append(input);
        function key(name,symbol,aria,convert){
          const ctl=button(name,symbol,()=>{
            const updated=convert(input.value.trim());
            if(updated.length<=input.maxLength){input.value=updated;edit();}
            input.focus();input.setSelectionRange(input.value.length,input.value.length);
          },"transfer-key");
          ctl.setAttribute("aria-label",aria+" · "+field.label);
          row.append(ctl);
        }
        if(field.signed)key("sign","±","Изменить знак",s=>/^[-−]/.test(s)?s.slice(1):"−"+s.replace(/^\+/,""));
        if(field.kind==="number")key("slash","/","Добавить дробную черту",s=>s.includes("/")?s:s+"/");
        box.append(label,row);fields.append(box);return input;
      });
      function report(error,focus){
        const field=controls[error.index];
        field.setAttribute("aria-invalid","true");
        status.hidden=false;
        status.textContent=error.message;
        if(final&&record.corrected)heading.textContent="Новая задача · исправление";
        if(focus){
          move(field);
          if(field.tagName==="INPUT")field.select();
          status.scrollIntoView?.({block:"nearest"});
        }
      }
      const check=button("check",final?"Проверить решение":"Проверить шаг",null,"primary");
      check.type="submit";
      const actions=element("div","controls");
      actions.append(check);
      if(!final){
        const hint=button("hint","Подсказка",()=>{
          record.tip=!record.tip;tip.hidden=!record.tip;
          hint.setAttribute("aria-expanded",String(record.tip));
          persist();if(record.tip)tip.scrollIntoView?.({block:"nearest"});
        },"ghost");
        hint.setAttribute("aria-expanded",String(record.tip));
        hint.setAttribute("aria-controls",tip.id);
        actions.append(hint);
      }
      form.append(help,fields,actions,status,tip);panel.append(form);
      form.addEventListener("submit",event=>{
        event.preventDefault();
        if(record.passed||!form.isConnected)return;
        const answers=controls.map(field=>field.value);
        const checked=grade(item,answers);
        record.draft=answers;
        if(!checked.ok){
          record.checked=true;
          if(!checked.format)record.corrected=true;
          persist();report(checked,true);return;
        }
        record.answers.push(answers);
        record.passed=true;record.checked=false;record.tip=false;
        persist();render();
      });
      refresh(item.fields.map((field,i)=>parse(field,record.draft[i]).value));
      if(record.checked){
        const error=grade(item,record.draft);
        if(!error.ok)report(error,false);
      }
      move(heading,"start");
    }

    host.addEventListener("keydown",event=>{
      if(event.key==="Escape"&&opened){event.stopPropagation();close();return;}
      // Native form submission must not invoke the original task checker.
      if(event.key==="Enter"&&event.target.tagName==="INPUT"){
        event.stopPropagation();event.preventDefault();
        if(!event.repeat&&!event.isComposing)event.target.form.requestSubmit();
      }
    });
    privacy.hidden=true;
    caption();
    // The map may be stale in another tab. Only open an actual due control,
    // after validating the previously entered answers with the lesson itself.
    if(repeat===topic){
      repeat=null;
      if(record&&record.due>0&&record.due<=Date.now()&&!record.began&&!record.passed&&current(topic,record).final)open();
    }
  };
}());
