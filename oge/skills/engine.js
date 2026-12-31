(function () {
  "use strict";
  function evaluate(source, variables) {
    var s = String(source).replace(/[−–]/g, "-").replace(/,/g, ".").replace(/[×·]/g, "*").replace(/÷/g, "/").replace(/\s+/g, "");
    if (!s || s.length > 256) throw new Error("Введите число или короткую запись вычисления.");
    var tokens = s.match(/(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|[A-Za-z_]\w*|[()+*/^−-]/g) || [];
    if (tokens.join("") !== s) throw new Error("Используйте числа, дробь через / и обычные знаки действий.");
    var pos = 0, depth = 0, vars = Object.assign({pi: Math.PI}, variables || {});
    function finite(x) { if (!Number.isFinite(x)) throw new Error("Эта запись не даёт допустимого конечного числа."); return x; }
    function atom() {
      if (++depth > 50) throw new Error("Слишком сложная запись.");
      var t = tokens[pos++], v;
      if (t === "(") { v = add(); if (tokens[pos++] !== ")") throw new Error("Проверьте скобки."); }
      else if (t === "sqrt" || t === "abs") {
        if (tokens[pos++] !== "(") throw new Error("После функции нужны скобки.");
        v = add(); if (tokens[pos++] !== ")") throw new Error("Проверьте скобки.");
        v = t === "sqrt" ? Math.sqrt(v) : Math.abs(v);
      } else if (t !== undefined && /^(?:\d|\.)/.test(t)) {
        v=Number(t);
        if(v===0&&/[1-9]/.test(t.split(/[eE]/)[0]))throw new Error("Это число слишком мало для численной проверки. Выберите другое значение.");
      }
      else if (t !== undefined && Object.prototype.hasOwnProperty.call(vars, t) && typeof vars[t] === "number") v = vars[t];
      else throw new Error("Не удалось прочитать число или обозначение.");
      depth--; return finite(v);
    }
    function power() { var v = atom(); if (tokens[pos] === "^") { pos++; var base=v;v = Math.pow(v, unary());if(v===0&&base!==0)throw new Error("Результат степени слишком мал для численной проверки."); } return finite(v); }
    function unary() { if (tokens[pos] === "+") { pos++; return unary(); } if (tokens[pos] === "-") { pos++; return -unary(); } return power(); }
    function mul() { var v = unary(); while (tokens[pos] === "*" || tokens[pos] === "/") { var op = tokens[pos++], r = unary(); if (op === "/" && r === 0) throw new Error("На ноль делить нельзя."); var before=v;v = op === "*" ? v * r : v / r;if(v===0&&before!==0&&r!==0)throw new Error("Результат слишком мал для численной проверки."); } return finite(v); }
    function add() { var v = mul(); while (tokens[pos] === "+" || tokens[pos] === "-") { var op = tokens[pos++], r = mul(); v = op === "+" ? v + r : v - r; } return finite(v); }
    var result = add(); if (pos !== tokens.length) throw new Error("Проверьте запись действия."); return finite(result);
  }
  function close(a, b) { return Number.isFinite(a) && Number.isFinite(b) && Math.abs(a-b) <= 1e-8 * Math.max(1, Math.abs(a), Math.abs(b)); }
  function relativeClose(a,b){return a===b || Math.abs(a-b)<=32*Number.EPSILON*Math.max(Math.abs(a),Math.abs(b),Number.MIN_VALUE);}
  function gcd(a,b) { a=Math.abs(a); b=Math.abs(b); while(b){var t=a%b;a=b;b=t;} return a; }
  function fmt(x) { if (!Number.isFinite(x)) return "—"; return String(Number(x.toPrecision(10))).replace(/-/g, "−").replace(".", ","); }
  function compare(a, op, b) {
    if(op==="eq") return close(a,b);
    if(op==="lt") return a<b && !relativeClose(a,b);
    if(op==="gt") return a>b && !relativeClose(a,b);
    if(op==="lte") return a<b || relativeClose(a,b);
    if(op==="gte") return a>b || relativeClose(a,b);
    throw new Error("Неизвестное условие задания.");
  }
  function buildValues(t,input){
    var values=Object.assign({},t.constants||{});
    (t.fields||[]).forEach(function(f){
      var value=evaluate((input.values||{})[f.name]);
      if((f.min!==undefined&&value<f.min&&!relativeClose(value,f.min))||(f.max!==undefined&&value>f.max&&!relativeClose(value,f.max)))throw new Error("Значение «"+f.label+"» должно быть в указанном диапазоне.");
      if(f.integer&&!Number.isInteger(value))throw new Error("Здесь нужно целое число.");
      if(f.step!==undefined&&f.step>0){var steps=(value-(f.min||0))/f.step;if(!close(steps,Math.round(steps)))throw new Error("Для «"+f.label+"» используйте шаг "+fmt(f.step)+".");}
      values[f.name]=value;
    });
    return values;
  }
  function checkTask(t, input) {
    input = input || {};
    var x, n, p, vars, detail;
    if(t.type==="experiment"){
      var probes=Array.isArray(input.probes)?Array.from(new Set(input.probes)):[];
      if(probes.some(function(v){return t.probeValues.indexOf(v)<0;}))throw new Error("Выберите значение x из предложенных.");
      if(!probes.length)throw new Error("Сначала выберите значение x и получите значение функции.");
      var secret=t.models.find(function(m){return m.id===t.secretModelId;});
      if(!secret)throw new Error("В задании не указана функция для проверки.");
      var distinguished=t.models.every(function(m){return m.id===secret.id||probes.some(function(v){
        var variables={};variables[t.variable||"x"]=v;
        return !close(evaluate(m.expression,variables),evaluate(secret.expression,variables));
      });});
      if(t.requireDistinguishingProbe&&!distinguished)throw new Error("При выбранных значениях x обе формулы дают одинаковый результат. Выберите другое значение x.");
      if(!t.models.some(function(m){return m.id===input.modelId;}))throw new Error("Выберите формулу, которая соответствует полученным значениям.");
      return {ok:input.modelId===secret.id};
    }
    if (["number","numberline","tiltArea"].indexOf(t.type)>=0) {
      x=evaluate(input.answer);
      var expected=t.type==="tiltArea"?t.base*t.height:t.answer;
      return {ok:close(x,expected)};
    }
    if(t.type==="choice" || t.type==="multi"){
      var chosen=(input.selected||[]).slice().sort(function(a,b){return a-b;});
      if(!chosen.length) throw new Error("Выберите ответ.");
      var wanted=t.options.map(function(o,i){return o.correct?i:-1;}).filter(function(i){return i>=0;});
      return {ok:JSON.stringify(chosen)===JSON.stringify(wanted)};
    }
    if(t.type==="order") return {ok:JSON.stringify(input.order)===JSON.stringify(t.answer)};
    if(t.type==="match"){
      if(t.pairs.some(function(_,i){return input.matches[i]===undefined || input.matches[i]==="";})) throw new Error("Подберите пару к каждой строке.");
      return {ok:t.pairs.every(function(pair,i){return String(input.matches[i])===pair.right;})};
    }
    if(t.type==="build"){
      vars=buildValues(t,input);
      detail=t.conditions.map(function(c){var l=evaluate(c.left,vars),r=evaluate(c.right,vars);return {left:l,right:r,op:c.op,ok:compare(l,c.op,r)};});
      return {ok:detail.every(function(c){return c.ok;}),details:detail};
    }
    if(t.type==="counterexample"){
      x=evaluate(input.answer); vars=Object.assign({},t.constants||{});vars[t.field||"x"]=x;
      if(t.domain && t.domain.min!==undefined && x<t.domain.min) throw new Error("Проверьте допустимые значения.");
      if(t.domain && t.domain.max!==undefined && x>t.domain.max) throw new Error("Проверьте допустимые значения.");
      var certified=Array.isArray(t.counterexampleWhen)&&t.counterexampleWhen.length>0,criterion;
      if(certified)criterion=t.counterexampleWhen.every(function(c){
        var left=evaluate(c.left,vars),right=evaluate(c.right,vars);
        return c.op==="lt"?left<right:c.op==="gt"?left>right:c.op==="lte"?left<=right:c.op==="gte"?left>=right:left===right;
      });
      var l,r;
      try{l=evaluate(t.comparisonLeft||t.left,vars);r=evaluate(t.comparisonRight||t.right,vars);}
      catch(error){if(!certified)throw error;}
      return {ok:certified?criterion:!relativeClose(l,r),certified:certified,
        details:Number.isFinite(l)&&Number.isFinite(r)?[{left:l,right:r}]:null,counterexample:x};
    }
    if(t.type==="battle") {
      if(!input.sign)throw new Error("Сначала выберите предполагаемый знак результата.");
      x=evaluate(input.answer);
      var wantedSign=t.a+t.b<0?"−":t.a+t.b>0?"+":"0",signOK=input.sign===wantedSign;
      return {ok:close(x,t.a+t.b)&&signOK,signMismatch:!signOK,sumOK:close(x,t.a+t.b)};
    }
    if(t.type==="graph") return {ok:close(Number(input.k),t.k)&&close(Number(input.b),t.b)};
    if(t.type==="fraction"){
      n=Number(input.partition);
      if(!Number.isSafeInteger(n)||n<=0||n%t.denominatorA!==0||n%t.denominatorB!==0) throw new Error("Выберите положительное целое число одинаковых долей, подходящее для обеих дробей.");
      x=evaluate(input.answer);
      return {ok:close(x/n,t.numeratorA/t.denominatorA+t.numeratorB/t.denominatorB)};
    }
    if(t.type==="probability"){
      n=(input.red||[]).length;
      return {ok:n*t.denominator===t.total*t.numerator};
    }
    if(t.type==="triangleGate"){
      x=evaluate(input.answer);
      return {ok:x>Math.abs(t.sideA-t.sideB) && x<t.sideA+t.sideB};
    }
    throw new Error("Этот вид задания пока не поддерживается.");
  }
  var api={evaluate:evaluate,close:close,checkTask:checkTask,compare:compare,fmt:fmt};
  if(typeof module!=="undefined" && module.exports) module.exports=api;
  if(typeof document==="undefined") return;
  var root=document.getElementById("mathexam-skill-lab");
  if(!root || !window.OGE_DATA) return;
  var data=window.OGE_DATA, topics=data.topics, progress={}, storageAvailable=true;
  var answerFormat=window.OGE_ANSWER_FORMAT;
  try{progress=JSON.parse(localStorage.getItem("mathexam.skillLab.v1")||"{}");if(!progress||typeof progress!=="object"||Array.isArray(progress))progress={};}catch(_){progress={};storageAvailable=false;}
  var series=window.OGE_SERIES || {families:[],routes:[],familyIndex:{},routeIndex:{},taskIndex:{}};
  var state={topic:"n11",mode:"quick",indices:{},creativeIndices:{},map:false,skill:null,taskStates:{},feedback:null,teacher:false,runs:{},activeRun:null,seedCounter:0,backStack:[],reviews:{},seriesPicker:false};
  var renderedView=null;
  if(!topics.some(function(t){return t.id===state.topic;})) state.topic=topics[0].id;
  function owns(index,key){return !!index&&Object.prototype.hasOwnProperty.call(index,key);}
  function routeEntry(id){
    if(typeof id!=="string")return null;
    if(owns(series.routeIndex,id))return {id:id,kind:"route",target:id,topicId:series.routeIndex[id].topicId};
    var target=id.slice(7);
    if(id.indexOf("family:")===0&&owns(series.familyIndex,target))return {id:id,kind:"family",target:target,topicId:series.familyIndex[target].topicId};
    target=id.slice(5);
    if(id.indexOf("task:")===0&&owns(series.taskIndex,target))return {id:id,kind:"task",target:target,topicId:series.taskIndex[target].topicId};
    return null;
  }
  // Only the current history entry can opt into the PDF numbering.
  var pdfEdition=false;
  function applyLocation(){
    var params;
    pdfEdition=false;
    try{params=new URL(window.location.href).searchParams;}catch(_){return;}
    pdfEdition=params.get("edition")==="79"&&params.getAll("edition").length===1
      && window.self===window.top&&/^https?:$/.test(window.location.protocol)
      && /^\/oge\/skills\/(?:index\.html)?$/.test(window.location.pathname)
      && !window.history?.state?.ogeSkillsNoTransfer
      && !["board","learning","embed","embedded","room","groupLesson","g7-board","practice","training","training-only","exam","teacher","preview","offline","print"].some(function(k){return params.has(k);})
      && params.getAll("mode").every(function(m){return m==="quick"||m==="creative";});
    var selected=topics.find(function(t){return t.id===params.get("topic");});
    var entry=routeEntry(params.get("route")),mode=params.get("mode"),map=params.get("map");
    var validMode=mode==="quick"||mode==="creative";
    if(entry){
      var sameRun=state.activeRun===entry.id;
      if(owns(state.runs,entry.id)){
        if(!sameRun)rememberContext();
        state.activeRun=entry.id;state.topic=entry.topicId;
      }else if(entry.kind==="route")openRoute(entry.target,false);
      else if(entry.kind==="family")openVariant(entry.target);
      else openTask(entry.target);
      state.map=false;if(!sameRun)state.skill=null;state.seriesPicker=false;state.feedback=null;
    }else if(selected||validMode){
      if(selected&&selected.id!==state.topic)state.skill=null;
      if(selected)state.topic=selected.id;
      state.mode=validMode?mode:"quick";state.activeRun=null;state.map=false;state.seriesPicker=false;state.feedback=null;
    }
    if(map==="1"||map==="0")state.map=map==="1";
  }
  // Keep only a same-origin return to the two EGE Base work surfaces. All
  // other unknown parameters are still removed by the public URL normalizer.
  var courseReturn=(function(){
    try{
      var values=new URL(window.location.href).searchParams.getAll("returnTo");
      if(values.length!==1||!values[0]||values[0].length>300)return "";
      var target=new URL(values[0],window.location.origin),separate=target.pathname==="/ege-baza/path/index.html"&&target.search==="?practice=recovery";
      if(target.origin!==window.location.origin||(target.search&&!separate)||!["/ege-baza/path/index.html","/ege-baza/work-rate/index.html"].includes(target.pathname))return "";
      if(!/^#(?:lesson=[a-z]+(?:-[a-z]+)*|learn|practice|map)$/.test(target.hash))return "";
      return target.pathname+target.search+target.hash;
    }catch(_){return "";}
  })();
  function syncLocation(){
    try{
      var url=new URL(window.location.href),params=new URLSearchParams();
      if(url.protocol!=="https:"&&url.protocol!=="http:")return;
      params.set("topic",state.topic);
      if(routeEntry(state.activeRun))params.set("route",state.activeRun);
      else if(state.mode==="creative")params.set("mode","creative");
      if(state.map)params.set("map","1");
      if(pdfEdition)params.set("edition","79");
      if(courseReturn)params.set("returnTo",courseReturn);
      url.search=params.toString();url.hash="";
      if(url.href!==window.location.href)window.history.replaceState(window.history.state,"",url.href);
    }catch(_){}
  }
  function trainerHref(){
    var href=topic().sourceHref;
    return typeof href==="string"&&/^\/trainers\/[a-z0-9/_-]+(?:\.html)?$/i.test(href)?href:"/trainers/oge-course/";
  }
  function bookHref(href){
    if(!pdfEdition)return href;
    var url=new URL(href,window.location.href);
    url.searchParams.set("edition","79");
    return url.pathname+url.search+url.hash;
  }
  function supportHref(href){
    if(!pdfEdition)return href;
    if(topics.some(function(t){return t.sourceHref===href;})
        || /^\/trainers\/oge-1-5-trainers\/practice-1-5-[a-z-]+\.html$/.test(href)
        || /^\/trainers\/oge-basics\/multiplication-division\/(?:multiplication-meaning|long-division-quotient-digit|quotient-estimate)\.html$/.test(href)
        || href==="/trainers/oge-basics/multiplication-division/quotient-estimate.html?round=hundreds"
        || /^\/trainers\/rounding-stepwise\.html\?place=[12]&from=division$/.test(href))return bookHref(href);
    return href;
  }
  function updateNavigation(){
    var link=document.querySelector('[data-skill-link="trainer"]');
    if(link)link.setAttribute("href",bookHref(trainerHref()));
    var back=document.querySelector('[data-skill-link="course"]');
    if(back)back.setAttribute("href",bookHref("/trainers/oge-course/"));
    syncLocation();
  }
  function esc(s){return String(s===undefined?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");}
  function supportLinksHTML(links){
    return (Array.isArray(links)?links:[]).filter(function(link){
      return link&&typeof link.label==="string"&&typeof link.href==="string"&&/^\/trainers\/[a-z0-9/_-]+(?:\.html)?(?:\?[a-z0-9_.~=&%-]+)?(?:#[a-z0-9_-]+)?$/i.test(link.href);
    }).map(function(link){
      var newTab=link.newTab||!storageAvailable;
      return '<a class="support-link cursor-interaction" href="'+esc(supportHref(link.href))+'"'+(newTab?' target="_blank" rel="noopener"':'')+'>'+esc(link.label)+(newTab?'<span class="support-link-note">Новая вкладка</span>':'')+'</a>';
    }).join("");
  }
  // syncLocation normalizes the URL after the first render.
  var publicPracticeAllowed=(function(){
    if(window.self!==window.top||!/^https?:$/.test(window.location?.protocol))return false;
    var params=new URLSearchParams(window.location.search);
    return !['board','learning','embed','embedded','room','groupLesson','practice','exam','teacher'].some(function(k){return params.has(k);})
      && !params.getAll('mode').includes('exam');
  })();
  function percentSupport(t){
    if(!['n4-percent-base','n4-discount','n4-successive-percent','n4-original-price','n21-mixture'].includes(t.skillId)
        || !publicPracticeAllowed)return "";
    var args=new URLSearchParams({from:"oge-skills",topic:state.topic});
    if(routeEntry(state.activeRun))args.set("route",state.activeRun);
    else if(state.mode==="creative")args.set("mode","creative");
    if(state.map)args.set("map","1");
    return '<div class="support-links">'+supportLinksHTML([{
      label:"Просто проценты с нуля · что принять за 100%?",
      href:"/trainers/prosto-procenty-6.html?"+args.toString()
    }])+'</div>';
  }
  // A detour opens separately so the starting task and its draft survive
  // even when the browser refuses storage. Do not forward the entry query.
  var baseDivisionAllowed=publicPracticeAllowed&&!window.MathExamBookEdition&&
    /^\/oge\/skills\/(?:index\.html)?$/.test(window.location.pathname)&&
    Array.from(new URLSearchParams(window.location.search)).every(function(pair){
      return pair[0]==="mode"?["quick","creative"].includes(pair[1]):["topic","edition","map","route"].includes(pair[0]);
    });
  function baseDivisionHTML(){
    if(!baseDivisionAllowed||state.topic!=="base"||state.mode!=="quick"||state.activeRun)return "";
    return '<div class="support-links">'+supportLinksHTML([{
      label:"Деление десятичных дробей · сдвиг запятой",newTab:true,
      href:bookHref("/trainers/oge-basics/multiplication-division/decimal-divisor-shift.html?skillReturnMode=tab")
    }])+'</div>';
  }
  function sourceLinksHTML(top){
    var links=supportLinksHTML(top.sourceLinks);
    return links?'<details class="topic-sources"><summary>'+esc(top.sourceLinksTitle||"Продолжить в тренажёрах")+'</summary><div class="support-links">'+links+'</div></details>':"";
  }
  function topic(){return topics.find(function(t){return t.id===state.topic;});}
  function overview(top){
    return Array.isArray(top.overviewTaskIds)?top.overviewTaskIds.map(function(id){return top.quick.find(function(t){return t.id===id;});}).filter(Boolean):top.quick;
  }
  function run(){return state.activeRun?state.runs[state.activeRun]:null;}
  function list(){return run()?series.materialize(run()):(state.mode==="quick"?overview(topic()):(topic()[state.mode]||[]));}
  function index(){return run()?run().cursor:(state.mode==="quick"?(state.indices[state.topic]||0):(state.creativeIndices[state.topic]||0));}
  function task(){return list()[index()];}
  function setIndex(n){if(run())run().cursor=n;else if(state.mode==="quick")state.indices[state.topic]=n;else state.creativeIndices[state.topic]=n;}
  function ts(t){
    var prior=state.taskStates[t.id],presentationId=t.presentationId||null;
    if(!prior||prior.presentationId!==presentationId) state.taskStates[t.id]={answer:"",selected:[],matches:{},order:(t.items||[]).slice(),values:Object.fromEntries((t.fields||[]).map(function(f){return [f.name,f.initial===undefined?"":String(f.initial)];})),k:t.k===0?1:0,b:0,red:[],cancel:0,sign:null,partition:0,skew:0,hint:false,revealed:false,helpUsed:!!((prior&&prior.helpUsed)||(progress[t.id]&&(progress[t.id].guided||progress[t.id].hints||progress[t.id].solutions))),successFingerprint:null,presentationId:presentationId};
    if(progress[t.id]&&(progress[t.id].guided||progress[t.id].hints||progress[t.id].solutions))state.taskStates[t.id].helpUsed=true;
    if(!Array.isArray(state.taskStates[t.id].probes))state.taskStates[t.id].probes=[];
    return state.taskStates[t.id];
  }
  function markStorageUnavailable(){
    storageAvailable=false;
    var notice=root.querySelector(".footer > span");
    if(notice)notice.textContent="Ответы и подсказки доступны в этой открытой вкладке.";
    root.querySelectorAll("a.support-link").forEach(function(link){
      link.setAttribute("target","_blank");link.setAttribute("rel","noopener");
      if(!link.querySelector(".support-link-note")){
        var note=document.createElement("span");note.className="support-link-note";note.textContent="Новая вкладка";link.appendChild(note);
      }
    });
  }
  // Different lessons share these two historical keys. Read current counters
  // immediately before recording an action, including help from another tab.
  function refreshProgress(){
    if(progressWriteFailed)return;
    try{
      var latest=JSON.parse(localStorage.getItem("mathexam.skillLab.v1")||"{}");
      if(latest&&typeof latest==="object"&&!Array.isArray(latest)){
        // The public API and the recovery panel retain this object by reference.
        Object.keys(progress).forEach(function(id){if(!owns(latest,id))delete progress[id];});
        Object.keys(latest).forEach(function(id){
          Object.defineProperty(progress,id,{value:latest[id],enumerable:true,writable:true,configurable:true});
        });
      }
    }catch(_){markStorageUnavailable();}
  }
  var progressWriteFailed=false;
  function save(){
    try{localStorage.setItem("mathexam.skillLab.v1",JSON.stringify(progress));progressWriteFailed=false;}
    catch(_){progressWriteFailed=true;markStorageUnavailable();}
  }
  var lastLocal={},draftConflict=false;
  function sessionMap(value){
    return value&&typeof value==="object"&&!Array.isArray(value)?value:{};
  }
  function combineDrafts(previous,local,stored){
    var out=Object.assign(Object.create(null),stored);
    // Apply only local edits. A change to the same item in another tab wins.
    // Deleting an unchanged item on lesson restart is also a local edit.
    new Set(Object.keys(previous).concat(Object.keys(local))).forEach(function(key){
      var before=JSON.stringify(previous[key]),now=JSON.stringify(local[key]);
      if(now===before)return;
      var other=JSON.stringify(stored[key]);
      if(other!==before&&other!==now){draftConflict=true;return;}
      if(owns(local,key))out[key]=local[key];
      else delete out[key];
    });
    return out;
  }
  function saveSession(){
    try{
      var here={
        topic:state.topic,mode:state.mode,indices:state.indices,creativeIndices:state.creativeIndices,
        map:state.map,skill:state.skill,taskStates:state.taskStates,runs:state.runs,
        activeRun:state.activeRun,seedCounter:state.seedCounter,backStack:state.backStack,reviews:state.reviews
      };
      var next=Object.assign({},here);
      var raw=localStorage.getItem("mathexam.skillLab.session.v2"),stored;
      try{stored=sessionMap(JSON.parse(raw||"{}"));}catch(_){stored={};}
      ["indices","creativeIndices","taskStates","runs","reviews"].forEach(function(k){
        next[k]=combineDrafts(sessionMap(lastLocal[k]),here[k],sessionMap(stored[k]));
      });
      localStorage.setItem("mathexam.skillLab.session.v2",JSON.stringify(next));
      lastLocal=JSON.parse(JSON.stringify(here));
      if(draftConflict&&!root.querySelector(".draft-conflict")){
        var note=document.createElement("p");note.className="draft-conflict";note.setAttribute("role","status");
        note.textContent="Часть записей изменилась в другой вкладке. Сохранился её вариант. Скопируй нужные ответы из этой вкладки и обнови страницу.";
        var box=root.querySelector(".task")||root;
        box.insertBefore(note,box.firstChild);
      }
    }catch(_){markStorageUnavailable();}
  }
  function restoreSession(){
    try{
      var saved=JSON.parse(localStorage.getItem("mathexam.skillLab.session.v2")||"null");
      if(!saved||typeof saved!=="object")return;
      lastLocal=JSON.parse(JSON.stringify(saved));
      if(topics.some(function(t){return t.id===saved.topic;}))state.topic=saved.topic;
      if(saved.mode==="quick"||saved.mode==="creative")state.mode=saved.mode;
      ["indices","creativeIndices","taskStates","reviews"].forEach(function(key){
        if(saved[key]&&typeof saved[key]==="object"&&!Array.isArray(saved[key]))state[key]=saved[key];
      });
      state.seedCounter=Number.isInteger(saved.seedCounter)?((saved.seedCounter%1000)+1000)%1000:0;
      state.map=saved.map===true;state.skill=typeof saved.skill==="string"?saved.skill:null;
      if(Array.isArray(saved.backStack))state.backStack=saved.backStack.slice(-8).filter(function(c){
        return c&&topics.some(function(t){return t.id===c.topic;})&&(c.mode==="quick"||c.mode==="creative");
      });
      if(saved.runs&&typeof saved.runs==="object")Object.keys(saved.runs).forEach(function(key){
        try{
          var candidate=saved.runs[key];series.materialize(candidate);
          if(!topics.some(function(t){return t.id===candidate.topicId;}))return;
          candidate.cursor=Math.max(0,Math.min(candidate.refs.length,Math.trunc(Number(candidate.cursor)||0)));
          candidate.skipped=Array.isArray(candidate.skipped)?candidate.skipped:[];
          state.runs[key]=candidate;
        }catch(_){}
      });
      if(typeof saved.activeRun==="string"&&state.runs[saved.activeRun]){
        state.activeRun=saved.activeRun;state.topic=run().topicId;
      }
      topics.forEach(function(t){
        state.indices[t.id]=Math.max(0,Math.min(overview(t).length,Math.trunc(Number(state.indices[t.id])||0)));
        state.creativeIndices[t.id]=Math.max(0,Math.min(t.creative.length-1,Math.trunc(Number(state.creativeIndices[t.id])||0)));
      });
    }catch(_){storageAvailable=false;}
  }
  function nextSeed(){state.seedCounter=(state.seedCounter+71)%1000;return state.seedCounter;}
  function seenTasks(){return Object.keys(progress).concat(Object.keys(state.taskStates));}
  function rememberContext(saveCurrentRun){
    var context={topic:state.topic,mode:state.mode,activeRun:state.activeRun,map:state.map,skill:state.skill};
    // A single-family URL is reused for each new seed. Retain its previous
    // reference when that same URL will be replaced by a practice example.
    if(saveCurrentRun&&run())context.savedRun=run();
    state.backStack.push(context);
    if(state.backStack.length>8)state.backStack.shift();
  }
  function returnContext(){
    var previous=state.backStack.pop();
    if(previous){
      state.topic=previous.topic;state.mode=previous.mode;state.map=previous.map;state.skill=previous.skill;
      if(previous.savedRun&&previous.activeRun===previous.savedRun.routeId&&previous.savedRun.topicId===previous.topic&&
        routeEntry(previous.activeRun)?.kind==="family"){
        try{
          var saved=series.materialize(previous.savedRun);
          if(saved.length===1&&saved[0].familyId===previous.activeRun.slice(7)&&previous.savedRun.cursor===0){
            // The URL is shared. Retain just the new seed's reference, not a
            // second copy of its answer or a chain of nested histories.
            if(state.activeRun===previous.activeRun&&run().fresh&&run().cursor===0)
              previous.savedRun.resumeRef=run().refs[0];
            state.runs[previous.activeRun]=previous.savedRun;
          }
        }catch(_){}
      }
      state.activeRun=previous.activeRun&&state.runs[previous.activeRun]?previous.activeRun:null;
    }else{state.activeRun=null;state.mode="quick";state.map=false;}
    state.feedback=null;
  }
  function openRoute(id,fresh){
    if(!owns(series.routeIndex,id))return;
    if(!state.runs[id]||fresh)state.runs[id]=series.start(id,nextSeed(),seenTasks());
    if(state.activeRun!==id)rememberContext();
    state.activeRun=id;state.topic=run().topicId;state.map=false;state.skill=null;state.seriesPicker=false;
  }
  function cleanDraft(id){
    var draft=state.taskStates[id],entry=progress[id];
    return !!draft&&!draft.helpUsed&&!draft.successFingerprint&&!entry?.guided&&!entry?.successful;
  }
  function pendingPractice(key,source){
    var saved=state.runs[key];
    return !!source&&!!saved&&saved.followUpFor===source&&saved.cursor===0&&saved.fresh&&
      saved.refs.length===1&&cleanDraft(saved.refs[0].taskId);
  }
  function resumedVariant(t){
    var ref=run()?.resumeRef;
    if(!ref||!t?.familyId||ref.familyId!==t.familyId||!Number.isInteger(ref.seed)||!cleanDraft(ref.taskId))return null;
    var restored=series.single(ref.familyId,ref.seed,[]);
    return restored.refs[0].taskId===ref.taskId?restored:null;
  }
  function openTask(id,origin){
    if(!owns(series.taskIndex,id))return;
    var key="task:"+id;
    if(state.activeRun!==key&&!(origin&&run()?.followUpFor===origin))rememberContext();
    // A pupil may return to the condition before attempting the new
    // example. The unfinished attempt keeps both its draft and eligibility.
    if(!pendingPractice(key,origin))state.runs[key]=series.singleTask(id,seenTasks());
    state.activeRun=key;state.topic=run().topicId;state.map=false;state.skill=null;state.seriesPicker=false;
  }
  function similarPractice(t){
    var source=t.sourceId||t.id,ids=(window.OGE_SIMILAR||{})[source];
    if(!ids)return null;
    var resume=ids.find(function(key){return key!==t.id&&pendingPractice("task:"+key,source);});
    var id=resume||ids.find(function(key){return key!==t.id&&!owns(progress,key)&&!owns(state.taskStates,key);});
    return {source:source,next:id&&series.taskIndex[id],resume:!!resume};
  }
  function similarButton(similar,label){
    if(!similar.next)return '<span class="status-note">Все похожие примеры уже открывались.</span>';
    if(similar.resume)label="Продолжить похожий пример";
    return '<button type="button" class="cursor-interaction" data-action="open-task" data-task="'+esc(similar.next.id)+
      '" data-follow-up="'+esc(similar.source)+'">'+label+'</button>';
  }
  function variantFamily(t){
    if(!t)return null;
    if(t.familyId)return series.familyIndex[t.familyId]||null;
    var available=series.families.filter(function(f){return f.skillId===t.skillId&&f.topicId===state.topic;});
    // Several activities share a skill. Keep reading a graph and substituting x distinct.
    var preferred={"n11-q1":"func-graph-formula","n11-q2":"func-substitution"}[t.id];
    return available.find(function(f){return f.id===preferred;})||available.find(function(f){return f.mode==="quick";})||available[0]||null;
  }
  // A generated ID need not match the fixed card even for identical maths.
  // Filter new single examples only. Saved seeds and mixed routes stay intact.
  function retryFilter(familyId,origin,current){
    var fixed=series.taskIndex;
    function formula(t){return t.prompt.split(/\.(?:\s|$)/,1)[0].replace(/\s/g,"");}
    if(familyId==="func-graph-formula"){
      var line=fixed["n11-q1"].visual;
      var previous=current&&current.familyId===familyId?current.visual:null;
      return function(t){
        var v=t.visual;
        return (v.k!==line.k||v.b!==line.b)&&(!previous||v.k!==previous.k||v.b!==previous.b);
      };
    }
    if(familyId==="func-substitution"){
      return function(t){return t.prompt!==fixed["n11-q2"].prompt;};
    }
    var repeat=current&&current.familyId===familyId;
    // A second attempt after help should ask for the same operation.
    // Mixed sets and links to a whole family keep their original range.
    if(repeat&&(familyId==="arith-signed-plain"||familyId==="arith-division-plain"||familyId==="eq-brackets"||familyId==="eq-quadratic-roots")){
      return function(t){
        if(current.variant)return t.variant===current.variant;
        return t.verification.kind===current.verification.kind&&t.verification.request===current.verification.request;
      };
    }
    if(familyId==="arith-decimal-plain"){
      return function(t){
        return (!repeat||t.variant===current.variant)&&
          (origin!=="n6-q-decimal"||(t.variant==="decimal-divide"&&t.answer!==fixed[origin].answer))&&formula(t)!==formula(fixed["n6-q-decimal"]);
      };
    }
    if(familyId==="arith-fraction-plain"){
      return function(t){
        return (!repeat||t.variant===current.variant)&&
          (origin!=="n6-q-subtract"||(t.variant==="subtract-different-denominators"&&t.answer>0&&t.answer!==fixed[origin].answer))&&
          formula(t)!==formula(fixed["n6-q-subtract"]);
      };
    }
    if(familyId==="eq-linear-balance"){
      return function(t){
        if(formula(t)===formula(fixed["n9-q-linear"])||formula(t)===formula(fixed["n9-q-fraction"]))return false;
        if(origin==="n9-q-linear")return t.verification.kind==="linear-equation"&&t.verification.rightA!==0&&t.answer!==fixed[origin].answer;
        if(origin==="n9-q-fraction")return t.verification.kind==="constant-denominator-linear"&&!Number.isInteger(t.answer)&&t.answer!==fixed[origin].answer;
        if(repeat)return t.verification.kind===current.verification.kind&&!!t.verification.rightA===!!current.verification.rightA;
        return true;
      };
    }
    return null;
  }
  function singleExample(familyId,seed,seen,accept,previousAnswer){
    if(!accept&&!Number.isFinite(previousAnswer))return series.single(familyId,seed,seen);
    var excluded=new Set(seen),firstMatch,sameAnswer;
    // Prefer a different answer so copying the preceding result won't work.
    // Some cases, e.g. subtracting equal fractions, must always give zero.
    for(var i=0;i<series.maxSeeds;i++){
      var t=series.task(familyId,seed+i);
      if(accept&&!accept(t))continue;
      if(!excluded.has(t.id)){
        if(!close(t.answer,previousAnswer))return series.single(familyId,t.variantSeed,[]);
        if(!sameAnswer)sameAnswer=t;
      }
      if(!firstMatch)firstMatch=t;
    }
    if(sameAnswer)return series.single(familyId,sameAnswer.variantSeed,[]);
    if(!firstMatch)throw new Error("Missing practice case for "+familyId);
    var repeat=series.single(familyId,firstMatch.variantSeed,[]);
    repeat.fresh=false;
    return repeat;
  }
  function openVariant(familyId,review,sourceId,independent){
    if(!owns(series.familyIndex,familyId))return;
    var current=task(),key="family:"+familyId;
    if(state.activeRun!==key){
      rememberContext();
      if(!review&&pendingPractice(key,sourceId)&&!!state.runs[key].independent===!!independent){
        state.activeRun=key;state.topic=run().topicId;state.map=false;state.skill=null;state.seriesPicker=false;
        return;
      }
    }else if(current&&sourceId&&!run().followUpFor&&!review){
      var pending=resumedVariant(current);
      rememberContext(true);
      if(pending){
        if(independent)pending.independent=true;
        state.runs[key]=pending;state.map=false;state.skill=null;state.seriesPicker=false;
        return;
      }
    }
    // Existing seed 501 is the transfer example y = 2x − 3 at x = −2.
    // Skip it if the learner has already encountered it.
    var seen=seenTasks().concat(current?[current.id]:[]),seed=independent?501:nextSeed();
    var origin=sourceId||(review&&review.anchorTaskId);
    var previous=sourceId&&current&&current.type==="number"?current:null;
    var next=singleExample(familyId,seed,seen,retryFilter(familyId,origin,sourceId?current:null),previous?.answer);
    if(independent&&next.fresh)next.independent=true;
    state.runs[key]=next;
    if(review)state.runs[key].reviewContext=Object.assign({},review);
    state.activeRun=key;state.topic=run().topicId;state.map=false;state.skill=null;state.seriesPicker=false;
  }
  function queueReview(t){
    var family=variantFamily(t);if(!family)return;
    var now=Date.now();
    state.reviews[family.id]=Object.assign({},state.reviews[family.id]||{},{familyId:family.id,skillId:family.skillId,anchorTaskId:t.id,scheduledAt:now,dueAt:now+24*60*60*1000,pending:true,completedCount:((state.reviews[family.id]||{}).completedCount||0)});
    saveSession();
  }
  function pauseAfterHelp(t){
    var now=Date.now();
    Object.keys(state.reviews).forEach(function(key){
      var item=state.reviews[key];
      if(!item.pending || item.skillId!==t.skillId)return;
      item.anchorTaskId=t.id;item.scheduledAt=now;item.dueAt=now+24*60*60*1000;
      item.result="with_help";item.lastHelpAt=now;
    });
  }
  function recordReview(t,ok,alreadySolved){
    var current=run(),context=current&&current.reviewContext;
    if(!context||!ok||!t.familyId)return;
    var item=state.reviews[context.familyId];
    if(!item||!item.pending||item.anchorTaskId!==context.anchorTaskId||item.scheduledAt!==context.scheduledAt)return;
    var now=Date.now(),independent=!ts(t).helpUsed;
    if(independent&&!alreadySolved&&current.fresh&&t.id!==context.anchorTaskId&&now>=context.dueAt){
      item.pending=false;item.completedAt=now;item.completedTaskId=t.id;
      item.completedCount=(item.completedCount||0)+1;item.result="independent_after_pause";
    }else if(!independent){
      item.anchorTaskId=t.id;item.scheduledAt=now;item.dueAt=now+24*60*60*1000;
      item.result="with_help";item.pending=true;
    }else item.result="practice_before_pause";
  }
  function record(t,ok){
    var p=progress[t.id]||{attempts:0,successful:0,independent:0,helped:0,hints:0,solutions:0};
    p.attempts++;p.last=new Date().toISOString();p.mode=run()?"series":state.mode;p.learningMode=t.learningMode||state.mode;p.skillId=t.skillId;if(t.familyId)p.familyId=t.familyId;
    if(!ok){p.guided=true;p.feedbackHints=(p.feedbackHints||0)+1;}
    if(ok){p.successful++;if(ts(t).helpUsed){p.helped++;}else p.independent++;}
    progress[t.id]=p;save();
  }
  function noteHelp(t,solution){
    refreshProgress();
    var p=progress[t.id]||{attempts:0,successful:0,independent:0,helped:0,hints:0,solutions:0};
    ts(t).helpUsed=true;p.guided=true;
    p.skillId=t.skillId;p.learningMode=t.learningMode||state.mode;if(t.familyId)p.familyId=t.familyId;
    if(solution)p.solutions++;else p.hints++;
    progress[t.id]=p;pauseAfterHelp(t);save();
  }
  function skillLabel(id){for(var ti=0;ti<topics.length;ti++){var s=topics[ti].skills.find(function(v){return v.id===id;});if(s)return s.label;}return id;}
  function stateForSkill(id){
    var keys=Object.keys(progress).filter(function(key){return progress[key].skillId===id;});
    var independent=keys.filter(function(k){return progress[k].independent>0;}),helped=keys.filter(function(k){return progress[k].helped>0;}).length;
    var creative=independent.filter(function(k){var p=progress[k],f=series.familyIndex[p.familyId];return (p.learningMode||(f&&f.mode)||p.mode)==="creative";}).length;
    var ordinary=independent.length-creative;
    var later=Object.keys(state.reviews).map(function(key){return state.reviews[key];}).filter(function(r){return r.skillId===id&&r.completedCount>0;}).reduce(function(n,r){return n+r.completedCount;},0);
    var observed=independent.length?"Без подсказки приложения: обычных задач — "+ordinary+", мастерских — "+creative+". Считаются разные карточки.":"";
    if(later)return observed+" Успешных проверок другого варианта после паузы: "+later+". Это наблюдения по выбранным заданиям, а не по всей теме.";
    if(independent.length)return observed+" После перерыва ещё не проверяли.";
    if(helped)return "Есть решения с помощью в разных карточках: "+helped+". Можно попробовать другой пример без подсказки приложения.";
    return "Выполнение без подсказки приложения здесь ещё не проверяли.";
  }
  function mapHTML(){
    var top=topic(), local=new Set(top.skills.map(function(s){return s.id;})),depths={};
    function depth(id,seen){if(depths[id]!==undefined)return depths[id];if(seen.has(id))return 0;var next=new Set(seen);next.add(id);var sk=top.skills.find(function(s){return s.id===id;});var req=(sk.requires||[]).filter(function(x){return local.has(x);});return depths[id]=req.length?Math.max.apply(null,req.map(function(x){return depth(x,next); }))+1:0;}
    top.skills.forEach(function(s){depth(s.id,new Set());});
    var max=Math.max.apply(null,Object.values(depths)),levels="";
    for(var i=0;i<=max;i++)levels+='<div class="map-level">'+top.skills.filter(function(s){return depths[s.id]===i;}).map(function(s){return '<button type="button" class="cursor-interaction" data-action="skill" data-skill="'+esc(s.id)+'" data-map-node="'+esc(s.id)+'" aria-pressed="'+(state.skill===s.id)+'">'+esc(s.label)+'</button>';}).join("")+"</div>";
    var selected=top.skills.find(function(s){return s.id===state.skill;}),detail="";
    if(selected){
      var related=top.creative.map(function(t,i){return t.skillId===selected.id||(selected.relatedTasks||[]).indexOf(t.id)>=0?{t:t,i:i}:null;}).filter(Boolean);
      detail='<div class="skill-detail"><strong>'+esc(selected.label)+'</strong><span><span class="map-note">Что здесь можно проверить:</span> '+esc(selected.evidence)+'</span>'+((selected.requires||[]).length?'<div class="help-links"><span class="map-note">Можно вернуться к опоре:</span>'+selected.requires.map(function(id){return '<button type="button" class="cursor-interaction" data-action="prerequisite" data-skill="'+esc(id)+'">'+esc(skillLabel(id))+'</button>';}).join("")+"</div>":"")+'<span class="skill-state">'+esc(stateForSkill(selected.id))+'</span>'+(selected.separateCheck===false?'<span class="map-note">Отдельная проверка этого навыка пока не выделена. В связанных заданиях он используется как часть решения.</span>':"")+'<div class="help-links">'+related.map(function(o){return '<button type="button" class="cursor-interaction" data-action="open-creative" data-index="'+o.i+'">'+esc(o.t.title)+'</button>';}).join("")+series.families.filter(function(f){return f.skillId===selected.id||(selected.relatedFamilies||[]).indexOf(f.id)>=0;}).map(function(f){return '<button type="button" class="cursor-interaction" data-action="variant" data-family="'+esc(f.id)+'">'+esc(f.title)+' · новый вариант</button>';}).join("")+"</div></div>";
      var ordinary=top.quick.filter(function(t){return t.skillId===selected.id||(selected.relatedTasks||[]).indexOf(t.id)>=0;});
      if(ordinary.length)detail+='<div class="help-links ordinary-links"><span class="map-note">Выбрать одну обычную задачу:</span>'+ordinary.map(function(t){return '<button type="button" class="cursor-interaction" data-action="open-task" data-task="'+esc(t.id)+'">'+esc(t.title)+'</button>';}).join("")+'</div>';
      var supportLinks=supportLinksHTML(selected.supportLinks);
      if(supportLinks)detail+='<div class="support-links skill-support-links"><span class="map-note">Потренировать этот навык:</span>'+supportLinks+'</div>';
    }
    return '<section class="map" aria-label="Карта навыков темы"><h3>Куда можно пойти дальше</h3><p class="map-note">Выбирайте интересную ветку. Дополнительные занятия не увеличивают объём выбранной практики.</p><div class="map-drawing"><svg class="map-links" aria-hidden="true"></svg>'+levels+'</div>'+detail+'</section>';
  }
  function practiceResult(q){
    var entry=progress[q.id],s=state.taskStates[q.id];
    if(!entry||!entry.successful)return "";
    if(run()&&q.sourceId&&run().followUpFor){
      if(!s||!hasCheckedAnswer(q,s))return "";
      return s.helpUsed?"guided":"independent";
    }
    if(run())return entry.independent?"independent":"guided";
    // The map keeps cumulative results. The four dots describe this pass only.
    if(!s)return "";
    if(s.overviewResult==="independent"||s.overviewResult==="guided")return s.overviewResult;
    if(!hasCheckedAnswer(q,s))return "";
    return s.helpUsed?"guided":"independent";
  }
  function nextTrainer(top,q){
    if(top.id==="base"){
      if(q&&q.id==="base-q-groups")return {label:"Разобрать умножение по группам",href:"/trainers/oge-basics/multiplication-division/multiplication-meaning.html"};
      return {label:"Попробовать №6 · Дроби и вычисления",href:"/trainers/oge-task6-fractions.html"};
    }
    if(/^n[1-5]$/.test(top.id)){
      var plot={grid:"roads-grid",road:"roads-schema",tire:"tires",stove:"stoves",plot:"land-plots",apartment:"apartments",tariff:"tariffs",paper:"paper-sheets"}[q.id.split("-")[2]];
      var story=top.sourceLinks.find(function(link){return link.href.endsWith("/practice-1-5-"+plot+".html");});
      if(story)return {label:"Решить задачи по сюжету «"+story.label+"»",href:story.href};
    }
    return {label:(top.assessment==="written-steps"?"Записать решение задачи №":"Перейти к задачам №")+top.id.slice(1),href:trainerHref()};
  }
  function followUpHTML(top,practice){
    var first=practice.find(function(q){
      return practiceResult(q)==="guided"&&!state.taskStates[q.id].followUpDone;
    });
    var action="",title="";
    if(first){
      title='<p><strong>'+esc(first.title)+'</strong><br>'+esc(first.id==="n11-q1"?"Найди пересечение с осью y. Проверь, растёт ли y при движении вправо.":first.hint)+'</p>';
      var family=variantFamily(first);
      var workshop=top.creative.find(function(q){return q.skillId===first.skillId&&!(progress[q.id]&&progress[q.id].successful);});
      var retry=series.taskIndex["retry-"+first.id];
      var similar=similarPractice(first);
      // Keep a pending original one-off retry and its saved work available.
      // Once used with help, advance to fresh numbers instead of disclosing
      // the same solution again.
      // Geometry retries are written for the exact operation that was just
      // helped. A generated family or workshop may share a broad skill while
      // asking for a different construction or proof, so keep those as the
      // fallback in topics 15–19 and 23–25. Preserve the accepted order in
      // the already released foundation and algebra topics.
      var exactGeometry=/^n(?:1[5-9]|2[3-5])-/.test(first.id);
      var choice=exactGeometry&&retry?retry:family||retry||workshop;
      if(similar&&(similar.resume||!retry||state.taskStates[retry.id]?.helpUsed)){
        action=similarButton(similar,"Проверить себя на новом примере");
      }else if(choice){
        var generated=choice===family;
        var target=generated?'data-action="variant" data-family="'+esc(choice.id)+'"':'data-action="open-task" data-task="'+esc(choice.id)+'"';
        var label=generated?"Другой пример":choice===workshop?"Мастерская":(progress[choice.id]||state.taskStates[choice.id]?"Повторить пример":"Другой пример");
        action='<button type="button" class="primary cursor-interaction" data-follow-up="'+esc(first.id)+'" '+target+'>'+
          label+' · '+esc(choice.title)+'</button>';
      }
    }
    var link=nextTrainer(top,first||practice[practice.length-1]);
    return '<div class="study-next'+(action?"":" trainer-next")+'">'+title+action+supportLinksHTML([link])+'</div>';
  }
  function seriesPickerHTML(){
    var routes=series.routes.filter(function(r){return r.topicId===state.topic;}),families=series.families.filter(function(f){return f.topicId===state.topic;});
    if(!routes.length&&!families.length)return "";
    return '<details class="series-picker"'+(state.seriesPicker?" open":"")+'><summary>Выбрать короткую серию по одной цели</summary><div class="series-content"><p class="status-note">Можно сразу решать обычные задачи. Исследовательские шаги внутри серий разрешено пропускать.</p><div class="route-list">'+routes.map(function(r){
      var previous=state.runs[r.id],complete=previous&&previous.cursor>=previous.refs.length,started=previous&&previous.cursor>0&&!complete;
      return '<article class="route-card"><h3>'+esc(r.title)+'</h3><p>'+esc(r.goal)+'</p><div class="route-footer"><span class="status-note">Шагов: '+r.steps.length+(started?' · остановились на '+(previous.cursor+1):"")+'</span><button type="button" class="cursor-interaction" data-action="route" data-route="'+esc(r.id)+'" data-fresh="'+!!complete+'">'+(started?"Продолжить":complete?(r.steps.some(function(step){return !!step.taskId;})?"Повторить":"Другие задания"):"Начать")+'</button></div></article>';
    }).join("")+'</div><details class="family-picker"><summary>Отдельные навыки и варианты</summary><div class="family-list">'+families.map(function(f){return '<button type="button" class="cursor-interaction" data-action="variant" data-family="'+esc(f.id)+'">'+esc(f.title)+'</button>';}).join("")+'</div></details></div></details>';
  }
  function reviewsHTML(){
    var items=Object.keys(state.reviews).map(function(key){return state.reviews[key];}).filter(function(r){return r.pending&&series.familyIndex[r.familyId];});
    if(!items.length)return "";
    return '<details class="review-queue"><summary>Темы, к которым вы решили вернуться</summary><div class="series-content"><p class="status-note">Повторение по желанию. Здесь нет просроченных заданий и штрафов.</p>'+items.map(function(r){
      var family=series.familyIndex[r.familyId],due=Date.now()>=r.dueAt,date=new Date(r.dueAt).toLocaleDateString("ru-RU",{day:"numeric",month:"long"});
      return '<article class="review-row"><div><strong>'+esc(family.title)+'</strong><p class="status-note">'+(due?"Можно попробовать другой вариант после паузы.":"Запланировано с "+esc(date)+". Можно попробовать и раньше.")+'</p></div><button type="button" class="cursor-interaction" data-action="review" data-family="'+esc(family.id)+'">'+(due?"Проверить себя":"Попробовать раньше")+'</button></article>';
    }).join("")+"</div></details>";
  }
  function teacherHTML(){
    return '<details class="teacher"'+(state.teacher?" open":"")+'><summary>Для преподавателя: темы и мастерские</summary><div class="teacher-content"><p>Обзор помогает выбрать навык и мастерскую для занятия. Короткая практика в каждой теме начинается с четырёх заданий; дополнительные занятия остаются по желанию.</p>'+topics.map(function(t){return '<article class="overview-topic"><h3>'+esc(t.title)+'</h3><p>'+esc(t.goal)+'</p><ul>'+t.skills.map(function(s){return "<li>"+esc(s.label)+"</li>";}).join("")+'</ul><p>Мастерские: '+t.creative.map(function(a){return esc(a.title);}).join(" · ")+'.</p><button type="button" class="ghost cursor-interaction" data-action="topic" data-topic="'+esc(t.id)+'">Открыть тему</button></article>';}).join("")+'</div></details>';
  }
  function answerFingerprint(s){
    return JSON.stringify({answer:s.answer,selected:s.selected,matches:s.matches,order:s.order,values:s.values,k:s.k,b:s.b,red:s.red,partition:s.partition,sign:s.sign,probes:s.probes,modelId:s.modelId});
  }
  function hasCheckedAnswer(t,s){
    if(!s.successFingerprint||s.successFingerprint!==answerFingerprint(s)||!progress[t.id]||!progress[t.id].successful)return false;
    // Restoring the controls is not another attempt or another successful task.
    try{var guide=substitution(t);return (guide?guide.check(s.answer):checkTask(t,s)).ok===true;}catch(_){return false;}
  }
  function substitution(t){
    return window.OGE_SUBSTITUTION&&window.OGE_SUBSTITUTION(t,fmt);
  }
  function clearAnswerFeedback(){
    state.feedback=null;
    var changed=task();
    if(changed&&ts(changed).diagnosedAnswer){
      delete ts(changed).diagnosedAnswer;
      var advice=root.querySelector("[data-current-hint]");
      if(advice)advice.textContent=changed.hint;
    }
    if(lastGeometryError){
      lastGeometryError=null;
      var hint=root.querySelector("[data-current-hint]"),current=task();
      if(hint&&current&&geometryTask(current))hint.textContent=firstGeometryStep(current);
    }
    root.querySelectorAll(".task .feedback,.task .after,.task .after-options,.task .transfer-box").forEach(function(node){node.remove();});
  }
  function captureFocus(){
    var active=document.activeElement;
    if(!active||!root.contains(active))return null;
    var names=["id","data-action","data-field","data-route","data-family","data-task","data-index","data-mode","data-topic","data-skill","data-value","data-name"];
    return {tag:active.tagName,attributes:names.map(function(name){return [name,active.getAttribute(name)];}),
      summaryParent:active.tagName==="SUMMARY"?active.parentElement.className:null,
      selection:typeof active.selectionStart==="number"?[active.selectionStart,active.selectionEnd,active.selectionDirection]:null};
  }
  function visibleFocusTarget(node){
    if(!node||node.disabled||node.closest("[hidden]"))return false;
    for(var ancestor=node;ancestor&&ancestor!==root;ancestor=ancestor.parentElement){
      if(ancestor.tagName==="DETAILS"&&!ancestor.open){
        var summary=ancestor.querySelector("summary");
        if(!summary||!summary.contains(node))return false;
      }
    }
    return true;
  }
  function restoreFocus(previous,changedView){
    if(!previous&&!changedView)return;
    var target;
    if(previous&&!changedView){
      target=Array.from(root.querySelectorAll("button,input,select,summary,a,[tabindex]")).find(function(node){
        return node.tagName===previous.tag&&previous.attributes.every(function(pair){return node.getAttribute(pair[0])===pair[1];})&&
          (previous.summaryParent===null||node.parentElement.className===previous.summaryParent)&&visibleFocusTarget(node);
      });
    }
    if(!target)target=root.querySelector(".task-prompt")||root.querySelector(".completed h2")||root.querySelector(".heading h1");
    if(!target)return;
    if(!target.matches("button,input,select,summary,a"))target.setAttribute("tabindex","-1");
    try{
      target.focus({preventScroll:!changedView});
      if(previous&&!changedView&&previous.selection&&target.setSelectionRange)target.setSelectionRange.apply(target,previous.selection);
    }catch(_){}
  }
  // Only these fixed cards use the slash for a quotient. A tyre marking
  // such as 195/60 and unit names must stay literal. Preserve inline text
  // (including the slash) for copy/paste and accessible names.
  function overviewMath(t,value){
    var text=esc(value);
    if(!t.step&&!["arith-fraction-plain","eq-linear-balance","eq-rational-solve","bridge-algebraic-fraction","func-inverse-coefficient"].includes(t.familyId)&&
      !/^(?:n6-q-(?:subtract|fraction-division)|n7-q-order|n9-q-(?:fraction|rational)|n10-q[24]|n11-q4|n12-q[124]|n20-q-domain|n21-q-(?:movement|work)|n22-q-hole|n23-q-similarity|n25-q-scale)$/.test(t.id))return text;
    return text.replace(/(\([x² +−·0-9]+\)|\d+(?:,\d+)?|ah|AD|DE|[a-zA-Zρ])\/(\([x +−0-9]+\)|\d+(?:,\d+)?|AB|BC|[a-zA-Zρ])/g,
      '<span class="math-ratio"><span>$1</span><span class="ratio-bar">/</span><span>$2</span></span>');
  }
  function stepFor(t){
    if(!t)return null;
    var row=t.step||(t.familyId?window.OGE_SERIES_HELP?.step(t):window.OGE_FIRST_STEP?.[t.id]);
    if(!row)return null;
    // Keep positions stable through feedback, reload and keyboard navigation.
    var hash=Array.from(t.id).reduce(function(h,c){return (Math.imul(h,31)+c.charCodeAt(0))>>>0;},0);
    var right=(hash^(hash>>>5))&1;
    return {question:row[0],choices:right?[row[2],row[1]]:[row[1],row[2]],right:right,error:row[3],next:row[4]};
  }
  function helpHTML(t,s,step){
    var advice=currentHint(t,s);
    var cue='<div data-current-hint>'+overviewMath(t,advice)+'</div>';
    if(!step)return '<div class="hint" data-current-hint>'+esc(advice)+'</div>';
    var chosen=s.stepChoice,answered=chosen===0||chosen===1,correct=chosen===step.right;
    var correction=s.diagnosedAnswer===answerFingerprint(s)||
      (geometryTask(t)&&lastGeometryError&&lastGeometryError.id===t.id&&lastGeometryError.fingerprint===answerFingerprint(s));
    var buttons=step.choices.map(function(choice,i){
      return '<button type="button" class="cursor-interaction" data-action="try-step" data-index="'+i+'" aria-pressed="'+(chosen===i)+'">'+overviewMath(t,choice)+'</button>';
    }).join("");
    return '<section class="hint first-step" aria-labelledby="step-question">'+
      (correction?cue:"")+
      '<p id="step-question">'+overviewMath(t,step.question)+'</p><div class="step-choices'+(step.choices.some(function(c){return c.length>13;})?" long-choices":"")+'">'+buttons+'</div>'+
      '<div class="step-result" role="status" aria-live="polite">'+
      (answered?'<p class="'+(correct?"step-ok":"step-error")+'">'+(correct?"Верно. "+overviewMath(t,step.next):overviewMath(t,step.error))+'</p>':"")+
      '</div>'+(correct?'<button type="button" class="cursor-interaction step-return" data-action="step-return">К ответу ↑</button>':
        (correction?"":'<details><summary>Ещё подсказка</summary>'+cue+'</details>'))+'</section>';
  }
  function render(showHelp){
    var teacher=root.querySelector("details.teacher");
    // Native open changes before its queued toggle event is delivered.
    if(teacher)state.teacher=teacher.open;
    var top=topic(),current=run(),t=task(),practice=current?list():overview(top),ordinaryPractice=current?practice.filter(function(q){return q.learningMode!=="creative";}):practice,total=ordinaryPractice.length,content;
    var count=ordinaryPractice.filter(practiceResult).length;
    var previousFocus=captureFocus(),view=JSON.stringify([state.topic,state.mode,state.activeRun,t?t.id:null,t?t.presentationId:null]);
    if(!t){
      var independent=ordinaryPractice.filter(function(q){return practiceResult(q)==="independent";}).length;
      var workshops=current?practice.filter(function(q){return q.learningMode==="creative"&&progress[q.id]&&progress[q.id].successful>0;}).length:0;
      var skipped=current?(current.skipped||[]).length:0;
      content='<section class="completed"><h2>'+(current?"Выбранная работа завершена":"Короткая практика завершена")+'</h2>'+(total?'<p class="ordinary-result">'+(top.assessment==="written-steps"?"Учебные шаги: проверено ":"Обычная практика: решено ")+count+' из '+total+'. Без подсказки приложения — '+independent+'.</p>':"")+(current?'<p class="workshop-result">'+(total?"Дополнительно исследовано мастерских: ":"Решено мастерских: ")+workshops+'.'+(skipped?' Остальные мастерские можно оставить на потом.':"")+'</p>':"")+(top.assessment==="written-steps"?'<p class="written-work-note">Здесь проверены выбранные учебные шаги. Полное письменное решение с обоснованием разберите отдельно.</p>':"")+'<p class="status-note">Можно закончить здесь или продолжить.</p><div class="controls">';
      if(current){
        content+='<button type="button" class="primary cursor-interaction" data-action="return">'+(current.followUpFor&&state.indices[top.id]===overview(top).length?"К результатам практики":"К прежнему заданию")+'</button>';
        if(current.routeId.indexOf("family:")===0)content+='<button type="button" class="cursor-interaction" data-action="variant" data-family="'+esc(current.refs[0].familyId)+'">Другой вариант</button>';
        else if(current.routeId.indexOf("task:")!==0)content+='<button type="button" class="cursor-interaction" data-action="route" data-route="'+esc(current.routeId)+'" data-fresh="true">'+(series.routeIndex[current.routeId].steps.some(function(step){return !!step.taskId;})?"Повторить эти задания":"Другие задания этой серии")+'</button>';
      }else{
        if(independent<count)content+='<p class="status-note">Для тех же заданий учитываются и подсказки прошлых попыток. Для самостоятельной проверки возьми новый пример.</p>';
        content+=followUpHTML(top,practice)+'<button type="button" class="cursor-interaction" data-action="restart">Повторить эти 4 задания</button>';
      }
      content+='</div></section>';
    }else{
      var st=ts(t),family=variantFamily(t),ordinary=current||state.mode==="quick",checkedAnswer=hasCheckedAnswer(t,st);
      var sub=substitution(t),alone=sub&&current&&current.independent&&!st.helpUsed;
      var step=!checkedAnswer&&!sub&&stepFor(t);
      content='<div class="stage-head"><div><span class="stage-count">'+(current?"Шаг "+(index()+1)+" из "+list().length:state.mode==="quick"?"Задание "+(index()+1)+" из "+list().length:"Мастерская по выбору")+'</span>';
      if(ordinary&&total)content+='<div class="progress-dots" aria-label="'+(top.assessment==="written-steps"?"Учебные шаги: проверено ":"Обычная практика: решено ")+count+' из '+total+'">'+ordinaryPractice.map(function(q){
        var done=practiceResult(q),passed=current&&(current.skipped||[]).indexOf(q.id)>=0;
        return '<span class="'+(done?"done":passed?"passed":q.id===t.id?"current":"")+'"></span>';
      }).join("")+"</div>";
      var single=current&&current.refs.length===1;
      var similar=similarPractice(t);
      var linked=current&&current.followUpFor;
      var confirmed=st.followUpDone&&st.helpUsed;
      var resumeLabel=family&&(resumedVariant(t)||pendingPractice("family:"+family.id,t.id))?"Продолжить похожий пример":"";
      content+='</div><span class="stage-count'+(top.assessment==="written-steps"?' written-step-label':'')+'">'+(top.assessment==="written-steps"?"Учебные шаги. Полное решение запиши отдельно.":current&&!single?esc(current.refs[index()].label):linked&&current.fresh?(st.helpUsed?"Новый пример · с помощью":checkedAnswer?"Новый пример":"Попробуй без подсказки"):ordinary?"":"Можно вернуться к практике в любой момент")+'</span></div>';
      if(current&&(!single||!current.fresh))content+='<div class="route-current"><strong>'+esc(current.title)+'</strong><p class="status-note">'+esc(current.goal)+'</p>'+(!current.fresh?'<p class="status-note">Некоторые примеры в этой серии уже встречались. Можно повторить их или выбрать другой навык.</p>':"")+"</div>";
      if(!current&&state.mode==="creative")content+='<details class="creative-picker"><summary>Выбрать мастерскую · '+top.creative.length+'</summary><nav class="creative-menu" aria-label="Выбор мастерской">'+top.creative.map(function(q,i){
        return '<button type="button" class="cursor-interaction" data-action="creative" data-index="'+i+'" aria-pressed="'+(i===index())+'">'+esc(q.title)+'</button>';
      }).join("")+"</nav></details>";
      content+='<section class="task" aria-label="'+esc(t.title)+'"><div class="task-title">'+esc(t.title)+'</div><p class="task-prompt">'+(sub?sub.prompt:overviewMath(t,t.prompt.replace(/ Можно ввести дробь или десятичное число\.$/u,'')))+'</p>'+activityHTML(t,st);
      content+='<div class="task-actions"><button type="button" class="primary cursor-interaction" data-action="check">Проверить</button>';
      if(alone){
        if(!checkedAnswer)content+='<span class="status-note">Самостоятельная проба. Сначала реши без подсказок.</span>';
      }
      else content+='<button type="button" class="ghost cursor-interaction" data-action="hint" aria-expanded="'+st.hint+'">'+(sub?(st.hint?"Скрыть шаги":"По шагам"):step?(st.hint?"Скрыть шаг":"Первый шаг"):"Подсказка")+'</button><button type="button" class="ghost cursor-interaction" data-action="solution" aria-expanded="'+st.revealed+'">Разобрать</button>';
      content+='</div>';
      if(!sub&&st.hint&&!(st.revealed&&geometryTask(t)))content+=helpHTML(t,st,!st.revealed&&step);
      if((st.hint||st.revealed)&&!checkedAnswer)content+=percentSupport(t);
      if(st.revealed)content+='<div class="hint"><strong>Разбор.</strong> '+overviewMath(t,t.explanation)+'<div class="status-note">После разбора можно попробовать другой пример самостоятельно.</div></div>';
      if(state.feedback)content+='<div class="feedback '+esc(state.feedback.kind)+'" role="'+(state.feedback.kind==="invalid"?"alert":"status")+'" aria-live="polite">'+overviewMath(t,state.feedback.text)+'</div>';
      if(sub&&st.hint&&!st.revealed)content+=sub.steps(st);
      if(checkedAnswer){
        if(sub)content+=sub.coordinates(st)+'<div class="after-options"><button type="button" class="cursor-interaction" data-action="sub-independent">Новый пример без подсказок</button></div>';
        var last=index()+1>=list().length,nextLabel=current?(last?"Завершить серию":"Следующий шаг"):last?(state.mode==="quick"?"Завершить практику":"К практике"):"Следующее задание";
        var status=st.helpUsed?"Получилось с помощью.":"Получилось без подсказки приложения.";
        if(confirmed)status+=" На другом примере уже получилось самостоятельно.";
        if(single&&linked)nextLabel=t.step&&state.backStack.length?
          (state.indices[top.id]===overview(top).length?"К результатам практики":"К исходному заданию"):"Завершить пример";
        content+='<div class="after"><button type="button" class="primary cursor-interaction" data-action="next">'+nextLabel+'</button><span class="status-note">'+status+'</span>'+
          (similar&&!confirmed?similarButton(similar,st.helpUsed?"Проверить себя на новом примере":"Ещё один похожий пример"):"")+'</div>';
        if(family)content+='<div class="help-links after-options">'+(sub||similar?"":'<button type="button" class="cursor-interaction" data-action="variant" data-family="'+esc(family.id)+'">'+(resumeLabel||(st.helpUsed?"Проверить себя на новом примере":"Другой вариант"))+'</button>')+((state.reviews[family.id]||{}).pending?'<span class="status-note">К этой идее уже запланировано возвращение.</span>':'<button type="button" class="cursor-interaction" data-action="queue-review">Вернуться к этой идее позже</button>')+"</div>";
      }else if(st.revealed&&similar){
        content+=confirmed?'<p class="status-note">Похожий пример уже получился самостоятельно. Здесь ещё нужно ответить.</p>':
          '<div class="help-links">'+similarButton(similar,"Попробовать похожий пример самостоятельно")+'</div>';
      }else if(st.revealed&&family){
        content+='<div class="help-links"><button type="button" class="cursor-interaction" data-action="variant" data-family="'+esc(family.id)+'">'+(resumeLabel||"Попробовать другой пример")+'</button></div>';
      }
      if(current&&t.learningMode==="creative")content+='<div class="optional-step"><span class="status-note">Это исследовательский шаг по желанию.</span><button type="button" class="ghost cursor-interaction" data-action="skip-workshop">Пропустить мастерскую</button></div>';
      if(top.assessment!=="written-steps"&&(t.learningMode||state.mode)!=="creative"&&answerFormat&&practiceResult(t)){
        var specification=answerFormat.specification(t,state.topic);
        if(specification)content+=examFormatHTML(t,st,specification);
      }
      content+='</section>';
    }
    root.innerHTML='<div class="topic-picker"><label for="skill-topic">Тема ОГЭ</label><select id="skill-topic" data-field="topic">'+topics.map(function(q){
      return '<option value="'+esc(q.id)+'"'+(q.id===state.topic?" selected":"")+'>'+esc(q.title)+'</option>';
    }).join("")+'</select></div><div class="heading"><h1>'+esc(top.title)+'</h1></div>'+
    (state.backStack.length?'<button type="button" class="ghost return-link cursor-interaction" data-action="return">Вернуться к прежнему заданию</button>':"")+
    baseDivisionHTML()+'<div class="stage">'+content+'</div><details class="topic-about"><summary>Что разберём в этой теме</summary><p class="goal">'+esc(top.goal)+'</p>'+(top.writtenWorkNote?'<p class="written-work-note">'+esc(top.writtenWorkNote)+'</p>':"")+'</details>'+sourceLinksHTML(top)+
    '<nav class="modes" aria-label="Как заниматься"><button type="button" class="cursor-interaction" data-action="mode" data-mode="quick" aria-pressed="'+(!current&&state.mode==="quick")+'">Потренироваться</button><button type="button" class="cursor-interaction" data-action="mode" data-mode="creative" aria-pressed="'+(!current&&state.mode==="creative")+'">Разобраться в теме</button></nav>'+
    '<button type="button" class="ghost map-toggle cursor-interaction" data-action="map" aria-expanded="'+state.map+'">'+(state.map?"Свернуть карту навыков":"Открыть карту навыков")+'</button>'+(state.map?mapHTML():"")+seriesPickerHTML()+
    reviewsHTML()+'<footer class="footer"><span>'+(storageAvailable?"Ответы и подсказки сохраняются в этом браузере. В кабинет они не передаются.":"Ответы и подсказки доступны в этой открытой вкладке.")+'</span></footer>'+teacherHTML();
    if(window.OGE_TRANSFER_PANEL&&(!t||(t.learningMode||state.mode)!=="creative")){
      window.OGE_TRANSFER_PANEL({root:root,topic:top.id,owner:t&&t.id,ui:{esc:esc,fmt:fmt,svgWrap:svgWrap,line:line,bookHref:bookHref}});
    }
    saveSession();
    updateNavigation();
    restoreFocus(previousFocus,renderedView!==null&&renderedView!==view);
    renderedView=view;
    var notes=showHelp===true&&root.querySelectorAll(".task .hint");
    var result=root.querySelector(".feedback.invalid")||root.querySelector(".sub-steps")||root.querySelector(".feedback")||(notes&&notes[notes.length-1]);
    requestAnimationFrame(function(){
      drawAll();
      if(!result||!result.isConnected||!result.scrollIntoView)return;
      var graph=t&&t.id==="n11-q1"&&root.querySelector(".figure");
      if(graph&&graph.getBoundingClientRect().top<0)result.scrollIntoView({block:"end"});
      else {
        var bounds=result.getBoundingClientRect();
        // Re-rendering a second attempt can move the cue above the visible area.
        // Leave the input and the check button above the cue when space permits.
        if(bounds.top<0||bounds.bottom>window.innerHeight)result.scrollIntoView({block:bounds.height>window.innerHeight?"start":"end"});
      }
    });
  }

  function answerField(st,label,unit){
    var field='<input id="skill-answer" type="text" inputmode="decimal" autocomplete="off" data-field="answer" value="'+esc(st.answer)+'" aria-describedby="answer-format">';
    if(stepFor(task())){
      field='<div class="step-input">'+field+
        '<button type="button" class="cursor-interaction" data-action="step-sign" aria-label="Поменять знак числа">±</button>'+
        '<button type="button" class="cursor-interaction" data-action="step-fraction" aria-label="Вставить дробную черту">/</button></div>';
    }
    return '<div class="controls"><div class="field"><label for="skill-answer">'+esc(label||"Ваш ответ")+(unit?" · "+esc(unit):"")+'</label>'+field+'<span class="status-note" id="answer-format">Можно ввести дробь через / или десятичное число.</span></div></div>';
  }
  function examFormatHTML(t,s,spec){
    var html='<details class="exam-format"'+(s.examOpen?" open":"")+'><summary>Потренировать запись ответа</summary><p class="status-note">Это запись уже найденного ответа. Она учитывается отдельно от решения задачи.</p><p>'+esc(spec.instruction)+'</p>';
    if(spec.choices)html+='<ol class="format-options">'+spec.choices.map(function(c){return '<li value="'+c.number+'">'+esc(c.text)+'</li>';}).join("")+'</ol>';
    html+='<div class="controls"><div class="field"><label for="exam-answer">Ответ одной строкой</label><input id="exam-answer" type="text" inputmode="decimal" autocomplete="off" data-field="exam-answer" value="'+esc(s.examAnswer||"")+'"></div><button type="button" class="cursor-interaction" data-action="check-format">Проверить запись</button></div>';
    if(s.examFeedback)html+='<div class="format-feedback '+(s.examFeedback.ok?"good":"invalid")+'" role="status" aria-live="polite">'+esc(s.examFeedback.message)+'</div>';
    return html+'</details>';
  }
  function checkExamFormat(){
    var t=task();if(!t||!answerFormat||topic().assessment==="written-steps")return;
    var s=ts(t),spec=answerFormat.specification(t,state.topic);if(!spec)return;
    s.examFeedback=answerFormat.check(spec,s.examAnswer,evaluate);s.examOpen=true;
    s.formatChecks=(s.formatChecks||0)+1;
    if(s.examFeedback.ok)s.formatSucceeded=true;
    render();
  }
  function activityHTML(t,s){
    var h="";
    if(t.visual)h+='<div class="figure" data-figure="custom"></div>';
    if(t.table&&Array.isArray(t.table.headers)&&Array.isArray(t.table.rows))h+='<div class="task-table"><table><thead><tr>'+t.table.headers.map(function(v){return '<th scope="col">'+esc(v)+'</th>';}).join("")+'</tr></thead><tbody>'+t.table.rows.map(function(row){return '<tr>'+row.map(function(v){return '<td>'+esc(typeof v==="number"?fmt(v):v)+'</td>';}).join("")+'</tr>';}).join("")+'</tbody></table></div>';
    if(t.type==="experiment"){
      var secret=t.models.find(function(m){return m.id===t.secretModelId;});
      var rows=(t.known||[]).map(function(p){return [p.x,p.y,"Из условия"];}).concat(s.probes.map(function(v){var variables={};variables[t.variable||"x"]=v;return [v,evaluate(secret.expression,variables),"Выбрано вами"];}));
      return h+'<div class="task-table"><table><thead><tr><th scope="col">x</th><th scope="col">y</th><th scope="col">Данные</th></tr></thead><tbody>'+rows.map(function(r){return '<tr><td>'+fmt(r[0])+'</td><td>'+fmt(r[1])+'</td><td>'+esc(r[2])+'</td></tr>';}).join("")+'</tbody></table></div><div class="probe-controls"><span>Выберите значение x для проверки:</span><div class="controls">'+t.probeValues.map(function(v){return '<button type="button" class="cursor-interaction" data-action="probe" data-value="'+v+'"'+(s.probes.indexOf(v)>=0?' disabled':'')+'>x = '+fmt(v)+'</button>';}).join("")+'</div></div><div class="options" aria-label="Выберите формулу">'+t.models.map(function(m){return '<button type="button" class="cursor-interaction" data-action="model" data-value="'+esc(m.id)+'" aria-pressed="'+(s.modelId===m.id)+'">'+esc(m.label)+'</button>';}).join("")+'</div>';
    }
    if(substitution(t)){
      return h+'<div class="sub-answer"><label for="skill-answer">y =</label><input id="skill-answer" aria-label="Значение y" type="text" inputmode="decimal" autocomplete="off" data-field="answer" value="'+esc(s.answer)+'" aria-describedby="answer-format">'+
        '<button type="button" class="cursor-interaction" data-action="sub-minus" aria-label="Добавить или убрать минус в начале">−</button></div>'+
        '<span class="status-note" id="answer-format">Введи число. Кнопка «−» меняет знак.</span>';
    }
    if(t.type==="number")return h+answerField(s,"Ответ",t.unit);
    if(t.type==="choice"||t.type==="multi")return h+(t.type==="multi"?'<span class="status-note">Можно выбрать несколько вариантов.</span>':"")+'<div class="options">'+t.options.map(function(o,i){return '<button type="button" class="cursor-interaction" data-action="option" data-index="'+i+'" aria-pressed="'+(s.selected.indexOf(i)>=0)+'">'+overviewMath(t,o.text)+'</button>';}).join("")+"</div>";
    if(t.type==="order")return h+'<div class="order-list">'+s.order.map(function(text,i){return '<div class="order-row"><span class="step">'+overviewMath(t,text)+'</span><button type="button" class="cursor-interaction" data-action="up" data-index="'+i+'" aria-label="Поднять шаг '+(i+1)+'"'+(i===0?" disabled":"")+'>↑</button><button type="button" class="cursor-interaction" data-action="down" data-index="'+i+'" aria-label="Опустить шаг '+(i+1)+'"'+(i===s.order.length-1?" disabled":"")+'>↓</button></div>';}).join("")+"</div>";
    if(t.type==="match"){
      var rights=(t.matchOptions||t.pairs.map(function(p){return p.right;})).slice();
      if(!t.matchOptions){var random=0;String(t.id).split("").forEach(function(c){random=(Math.imul(random,31)+c.charCodeAt(0))>>>0;});for(var q=rights.length-1;q>0;q--){random=(Math.imul(random,1664525)+1013904223)>>>0;var j=random%(q+1),temp=rights[q];rights[q]=rights[j];rights[j]=temp;}}
      return h+'<div>'+t.pairs.map(function(p,i){return '<div class="match-row"><label for="match-'+i+'">'+esc(p.left)+'</label><select id="match-'+i+'" data-field="match" data-index="'+i+'"><option value="">Выберите пару</option>'+rights.map(function(r){return '<option value="'+esc(r)+'"'+(s.matches[i]===r?" selected":"")+'>'+esc(r)+'</option>';}).join("")+"</select></div>";}).join("")+"</div>";
    }
    if(t.type==="build")return h+'<div class="controls">'+t.fields.map(function(f){return '<div class="field"><label for="build-'+esc(f.name)+'">'+esc(f.label)+'</label><input id="build-'+esc(f.name)+'" type="text" inputmode="decimal" autocomplete="off" data-field="build" data-name="'+esc(f.name)+'" value="'+esc(s.values[f.name]===undefined?"":s.values[f.name])+'">'+(f.min!==undefined||f.max!==undefined?'<span class="status-note">'+(f.min!==undefined?"от "+fmt(f.min)+" ":"")+(f.max!==undefined?"до "+fmt(f.max):"")+(f.integer||f.step===1?" · целое":f.step?" · шаг "+fmt(f.step):"")+"</span>":"")+"</div>";}).join("")+"</div>";
    if(t.type==="counterexample")return h+answerField(s,"Значение "+(t.field||"x"),"");
    if(t.type==="numberline")return h+'<div class="figure" data-figure="numberline"></div>'+answerField(s,"Координата","");
    if(t.type==="battle"){
      var neg=Math.abs(Math.min(t.a,t.b)),pos=Math.max(t.a,t.b),rows="";
      [{count:neg,kind:"neg",sign:"−1",label:"Отрицательные единицы"},{count:pos,kind:"pos",sign:"+1",label:"Положительные единицы"}].forEach(function(g){rows+='<div><div class="army-label"><span>'+g.label+'</span><span>'+g.count+'</span></div><div class="army">'+Array.from({length:g.count},function(_,i){return '<span class="token '+g.kind+(i<s.cancel?" cancelled":"")+'">'+(i<s.cancel?"0":g.sign)+'</span>';}).join("")+"</div></div>";});
      return h+'<div class="battle"><div class="battle-signs"><span>Сначала предположите знак:</span>'+["−","0","+"].map(function(v){return '<button type="button" class="cursor-interaction" data-action="sign" data-value="'+v+'" aria-pressed="'+(s.sign===v)+'">'+v+'</button>';}).join("")+'</div>'+rows+'<div><button type="button" class="cursor-interaction" data-action="cancel"'+(s.cancel>=Math.min(neg,pos)?" disabled":"")+'>Погасить пару −1 и +1</button></div><span class="status-note">Убрано противоположных пар: '+s.cancel+'. Каждая пара имеет сумму 0.</span></div>'+answerField(s,"Сумма","");
    }
    if(t.type==="graph")return h+'<div class="figure" data-figure="graph"></div><div class="formula" id="graph-formula">'+esc(lineFormula(s.k,s.b))+'</div><div class="graph-controls"><div><label for="graph-k">Угловой коэффициент k: <output id="k-output">'+fmt(s.k)+'</output></label><input id="graph-k" type="range" min="'+Math.min(-5,t.k-1)+'" max="'+Math.max(5,t.k+1)+'" step="0.25" value="'+s.k+'" data-field="k"></div><div><label for="graph-b">Значение y при x = 0, b: <output id="b-output">'+fmt(s.b)+'</output></label><input id="graph-b" type="range" min="'+Math.min(-6,t.b-1)+'" max="'+Math.max(6,t.b+1)+'" step="0.25" value="'+s.b+'" data-field="b"></div></div>';
    if(t.type==="fraction"){
      var lcm=t.denominatorA*t.denominatorB/gcd(t.denominatorA,t.denominatorB),parts=Array.from(new Set([t.denominatorA,t.denominatorB,lcm,lcm*2])).sort(function(a,b){return a-b;});
      function strip(n,d){return '<div class="fraction-row"><div class="fraction-label">'+n+"/"+d+'</div><div class="fraction-strip"><div class="fraction-fill" style="width:'+(n/d*100)+'%"></div>'+(s.partition?Array.from({length:s.partition-1},function(_,i){return '<span class="fraction-mark" style="left:'+((i+1)/s.partition*100)+'%"></span>';}).join(""):"")+"</div></div>";}
      return h+strip(t.numeratorA,t.denominatorA)+strip(t.numeratorB,t.denominatorB)+'<span class="status-note">Обе полоски — одинаковое целое.</span><div class="controls">'+parts.map(function(n){return '<button type="button" class="cursor-interaction" data-action="partition" data-value="'+n+'" aria-pressed="'+(s.partition===n)+'">Разделить на '+n+'</button>';}).join("")+'</div>'+answerField(s,s.partition?"Сколько частей размера 1/"+s.partition+" в сумме?":"Сначала выберите общую мерку","");
    }
    if(t.type==="probability")return h+'<div class="ball-field" aria-label="Выбор благоприятных исходов">'+Array.from({length:t.total},function(_,i){return '<button type="button" class="cursor-interaction '+(s.red.indexOf(i)>=0?"red":"")+'" data-action="ball" data-index="'+i+'" aria-pressed="'+(s.red.indexOf(i)>=0)+'" aria-label="Шар '+(i+1)+': '+(s.red.indexOf(i)>=0?"красный":"обычный")+'">'+(s.red.indexOf(i)>=0?"К":"○")+'</button>';}).join("")+'</div><span class="status-note">Красных: '+s.red.length+' из '+t.total+'. Нажмите на шар, чтобы изменить цвет.</span>';
    if(t.type==="tiltArea")return h+'<div class="figure" data-figure="area"></div><div class="field"><label for="area-skew">Измените наклон фигуры</label><input id="area-skew" type="range" min="-2" max="2" step="0.1" value="'+s.skew+'" data-field="skew"></div>'+answerField(s,"Площадь",t.unit||"кв. ед.");
    if(t.type==="triangleGate")return h+'<div class="figure" data-figure="triangle"></div>'+answerField(s,"Третья сторона",t.unit||"ед.");
    return '<p>Описание этого занятия находится в карте.</p>';
  }
  function lineFormula(k,b){var a=k===0?"":k===1?"x":k===-1?"−x":fmt(k)+"x";return "y = "+(a?(a+(b>0?" + "+fmt(b):b<0?" − "+fmt(-b):"")):fmt(b));}
  function svgWrap(w,h,body,label){return '<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'" role="img" aria-label="'+esc(label)+'"><title>'+esc(label)+'</title>'+body+'</svg>';}
  function line(x1,y1,x2,y2,color,width,dash){return '<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+(color||"var(--rule)")+'" stroke-width="'+(width||1)+'"'+(dash?' stroke-dasharray="'+dash+'"':"")+'/>';}
  function text(x,y,content,anchor){return '<text x="'+x+'" y="'+y+'" text-anchor="'+(anchor||"middle")+'" fill="var(--ink)" font-family="system-ui,sans-serif" font-size="12">'+esc(content)+'</text>';}
  function width(el){return Math.max(220,Math.floor(el.getBoundingClientRect().width));}
  function plotFrame(el,options){
    var w=width(el),h=options.compact||w<360?235:270,L=42,R=w-18,T=20,B=h-30;
    var xmin=options.xMin,xmax=options.xMax,ymin=options.yMin,ymax=options.yMax;
    var xSpan=xmax-xmin,ySpan=ymax-ymin,xUnits=options.differentAxisScales?2:1;
    var yScale=Math.min((R-L)/(xSpan*xUnits),(B-T)/ySpan),xScale=xUnits*yScale;
    L+=(R-L-xSpan*xScale)/2;
    B-=(B-T-ySpan*yScale)/2;
    R=L+xSpan*xScale;T=B-ySpan*yScale;
    function X(x){return L+(x-xmin)*xScale;}
    function Y(y){return B-(y-ymin)*yScale;}
    function tickStep(raw){
      var scale=Math.pow(10,Math.floor(Math.log10(raw))),n=raw/scale;
      return (n<=1?1:n<=2?2:n<=2.5?2.5:n<=5?5:10)*scale;
    }
    function forTicks(min,max,step,draw){
      var labelEvery=Math.ceil(29/(step*yScale));
      var first=Math.ceil(min/step-1e-8),last=Math.floor(max/step+1e-8);
      for(var i=first;i<=last;i++)draw(i*step,options.differentAxisScales||i%labelEvery===0);
    }
    var body="",gridStep=tickStep(14/yScale);
    var xStep=options.differentAxisScales?tickStep(xSpan/(w<380?4:6)):gridStep;
    var yStep=options.differentAxisScales?tickStep(ySpan/6):gridStep;
    forTicks(xmin,xmax,xStep,function(x,label){body+=line(X(x),T,X(x),B);if(label)body+=text(X(x),B+19,fmt(x));});
    forTicks(ymin,ymax,yStep,function(y,label){body+=line(L,Y(y),R,Y(y));if(label)body+=text(L-8,Y(y)+4,fmt(y),"end");});
    if(ymin<=0&&ymax>=0)body+=line(L,Y(0),R,Y(0),"var(--soft)",1.5);
    if(xmin<=0&&xmax>=0)body+=line(X(0),T,X(0),B,"var(--soft)",1.5);
    body+=text(R+7,ymin<=0&&ymax>=0?Y(0)+4:B,"x","start");
    body+=text(xmin<=0&&xmax>=0?X(0):L,T-6,"y");
    var clipId="plot-"+String(options.id||"figure").replace(/[^a-zA-Z0-9]/g,"");
    body+='<defs><clipPath id="'+clipId+'"><rect x="'+L+'" y="'+T+'" width="'+(R-L)+'" height="'+(B-T)+'"/></clipPath></defs>';
    return {w:w,h:h,L:L,R:R,T:T,B:B,xmin:xmin,xmax:xmax,ymin:ymin,ymax:ymax,X:X,Y:Y,body:body,clipId:clipId};
  }
  function markedPoints(frame,points,showGuide){
    var body="",labels=[];
    (points||[]).forEach(function(p,index){
      var px=frame.X(p[0]),py=frame.Y(p[1]);
      if(px<frame.L||px>frame.R||py<frame.T||py>frame.B)return;
      var content=(showGuide?"":String.fromCharCode(65+index)+" ")+"("+fmt(p[0])+"; "+fmt(p[1])+")",estimated=content.length*6.5;
      var anchor=px>frame.w*.55?"end":"start",x=px+(anchor==="end"?-9:9),y=py>frame.h/2?py-10:py+19;
      if(showGuide){anchor=index?"start":"end";x=px+(index?9:-9);y=py+4;}
      var left=anchor==="end"?x-estimated:x;
      if(left<4){x=4;anchor="start";left=4;}
      if(left+estimated>frame.w-4){x=frame.w-4;anchor="end";left=x-estimated;}
      for(var attempt=0;attempt<5;attempt++){
        var overlap=labels.some(function(r){return left<r.right&&left+estimated>r.left&&y-12<r.bottom&&y>r.top;});
        if(!overlap)break;
        y+=py>frame.h/2?-16:16;
      }
      y=Math.max(15,Math.min(frame.h-8,y));
      labels.push({left:left,right:left+estimated,top:y-12,bottom:y});
      body+='<circle cx="'+px+'" cy="'+py+'" r="5" fill="var(--neg)" stroke="var(--paper)" stroke-width="2"/>'+text(x,y,content,anchor);
    });
    return body;
  }
  function drawGraph(el,t,s){
    var pts=t.points||[[0,t.b],[2,2*t.k+t.b]],xs=pts.map(function(p){return p[0];}),ys=pts.map(function(p){return p[1];});
    var options={
      id:t.id||"line",compact:t.compact,differentAxisScales:t.differentAxisScales,
      xMin:Number.isFinite(t.xMin)?t.xMin:Math.min(-6,Math.min.apply(null,xs)-1),
      xMax:Number.isFinite(t.xMax)?t.xMax:Math.max(6,Math.max.apply(null,xs)+1),
      yMin:Number.isFinite(t.yMin)?t.yMin:Math.min(-4,Math.min.apply(null,ys)-1),
      yMax:Number.isFinite(t.yMax)?t.yMax:Math.max(6,Math.max.apply(null,ys)+1)
    };
    var f=plotFrame(el,options),body=f.body+'<g clip-path="url(#'+f.clipId+')">'+line(f.X(f.xmin),f.Y(s.k*f.xmin+s.b),f.X(f.xmax),f.Y(s.k*f.xmax+s.b),"var(--accent)",3)+'</g>'+markedPoints(f,pts,t.showGuide);
    if(t.comparison){
      var c=t.comparison;
      body+='<g clip-path="url(#'+f.clipId+')">'+line(f.X(f.xmin),f.Y(c.k*f.xmin+c.b),f.X(f.xmax),f.Y(c.k*f.xmax+c.b),"var(--bad)",2.5,"7 5")+'</g>';
    }
    var label=t.ariaLabel||t.label;
    if(!label)label=t.type==="graph"?"Текущая прямая: "+lineFormula(s.k,s.b)+". Заданные точки отмечены.":"Прямая проходит через точки (0; "+fmt(t.b)+") и (1; "+fmt(t.k+t.b)+"). Масштаб осей подписан.";
    el.innerHTML=svgWrap(f.w,f.h,body,label);
    if(t.differentAxisScales)el.innerHTML+='<p class="status-note">На осях X и Y разный масштаб.</p>';
  }
  function drawFunction(el,v){
    var f=plotFrame(el,{
      id:v.id||"function",compact:v.compact,
      xMin:Number.isFinite(v.xMin)?v.xMin:-5,xMax:Number.isFinite(v.xMax)?v.xMax:5,
      yMin:Number.isFinite(v.yMin)?v.yMin:-6,yMax:Number.isFinite(v.yMax)?v.yMax:6
    });
    function value(x){return v.family==="quadratic"?v.a*x*x+v.b*x+v.c:v.k/x;}
    var path="",connected=false,previousX=null,steps=Math.max(160,Math.ceil(f.R-f.L));
    for(var i=0;i<=steps;i++){
      var x=f.xmin+(f.xmax-f.xmin)*i/steps,y=value(x);
      if(v.family==="inverse"&&(Math.abs(x)<1e-10||(previousX!==null&&previousX*x<0)))connected=false;
      if(!Number.isFinite(y)||Math.abs(y)>1e6){connected=false;previousX=x;continue;}
      path+=(connected?"L":"M")+f.X(x).toFixed(3)+","+f.Y(y).toFixed(3);
      connected=true;previousX=x;
    }
    var body=f.body+'<g clip-path="url(#'+f.clipId+')"><path d="'+path+'" fill="none" stroke="var(--accent)" stroke-width="2.6"/></g>'+markedPoints(f,v.points||[]);
    var label=v.ariaLabel||v.label||(v.family==="quadratic"?"График квадратичной функции с подписанными осями и отмеченными точками.":"Две ветви гиперболы с подписанными осями.");
    el.innerHTML=svgWrap(f.w,f.h,body,label);
  }

  function drawNumberline(el,t,s){
    var w=width(el),h=90,L=20,R=w-20,Y=39,min=t.min,max=t.max,X=function(x){return L+(x-min)/(max-min)*(R-L);},body=line(L,Y,R,Y,"var(--soft)",2),span=max-min,step=span>15?5:span>8?2:1;
    for(var n=Math.ceil(min/step)*step;n<=max;n+=step)body+=line(X(n),Y-6,X(n),Y+6,"var(--soft)",1)+text(X(n),Y+27,fmt(n));
    var val;try{val=evaluate(s.answer);}catch(_){val=null;}
    if(val!==null && val>=min && val<=max)body+='<circle cx="'+X(val)+'" cy="'+Y+'" r="7" fill="var(--accent)"/>'+text(X(val),Y-16,fmt(val));
    el.innerHTML=svgWrap(w,h,body,"Числовая прямая от "+min+" до "+max+". Введите координату под рисунком.");
  }
  // A square marks a known fact or a justified construction. Coordinates
  // are only a guard against drawing a false mark, never a source of facts.
  function rightAngle(a,o,b,limit){
    var ux=a[0]-o[0],uy=a[1]-o[1],vx=b[0]-o[0],vy=b[1]-o[1];
    var u=Math.hypot(ux,uy),v=Math.hypot(vx,vy);
    if(!u||!v||Math.abs(ux*vx+uy*vy)>1e-7*u*v)return "";
    var d=Math.min(limit||10,u*.36,v*.36);
    ux*=d/u;uy*=d/u;vx*=d/v;vy*=d/v;
    var p=[o[0]+ux,o[1]+uy],q=[p[0]+vx,p[1]+vy],r=[o[0]+vx,o[1]+vy];
    return '<path data-mark="right" d="M'+p+' L'+q+' L'+r+'" stroke="var(--ink)" stroke-width="1.8" fill="none"/>';
  }
  function geometryLayer(v,t,s,X,Y){
    var layer="",note="",label="";
    if(!t)return {svg:"",note:""};
    var answer=s.revealed||hasCheckedAnswer(t,s),guide=s.hint||answer;
    var id=t.familyId||t.id,focus="var(--neg)",second="var(--good)";
    function project(p){return [X(p[0]),Y(p[1])];}
    var p=v.points.map(project),a=p[0],b=p[1],c=p[2],d=p[3];
    function stroke(from,to,color,dash){
      layer+=line(from[0],from[1],to[0],to[1],color||focus,2.5,dash);
    }
    function square(from,at,to,limit){layer+=rightAngle(from,at,to,limit);}
    function height(top,left,right,externalLabel){
      var foot=[top[0],left[1]],end=Math.abs(left[0]-foot[0])>Math.abs(right[0]-foot[0])?left:right;
      if(foot[0]<left[0]||foot[0]>right[0]){
        var near=foot[0]<left[0]?left:right;
        layer+='<g data-construction="extension">'+line(near[0],near[1],foot[0],foot[1],"var(--ink)",1.8,"4 3")+'</g>';
      }
      stroke(top,foot,focus,"6 3");
      square(top,foot,end);
      if(externalLabel)layer+=text(foot[0]-7,foot[1]+17,externalLabel,"end");
    }
    function tick(from,to,count){
      var dx=to[0]-from[0],dy=to[1]-from[1],len=Math.hypot(dx,dy);
      if(!len)return;
      dx/=len;dy/=len;
      for(var i=0;i<count;i++){
        var step=(i-(count-1)/2)*5,x=(from[0]+to[0])/2+step*dx,y=(from[1]+to[1])/2+step*dy;
        layer+=line(x+dy*5,y-dx*5,x-dy*5,y+dx*5,"var(--ink)",2);
      }
    }
    function arc(from,at,to,color){
      var a1=Math.atan2(from[1]-at[1],from[0]-at[0]),a2=Math.atan2(to[1]-at[1],to[0]-at[0]);
      var r=Math.min(23,.38*Math.hypot(from[0]-at[0],from[1]-at[1]),.38*Math.hypot(to[0]-at[0],to[1]-at[1]));
      function point(angle){return [at[0]+r*Math.cos(angle),at[1]+r*Math.sin(angle)];}
      layer+='<path data-mark="arc" d="M'+point(a1)+' A'+r+','+r+' 0 0 '+(Math.sin(a2-a1)>0?1:0)+' '+point(a2)+'" fill="none" stroke="'+(color||focus)+'" stroke-width="3"/>';
    }
    switch(id){
      case "n3-q-grid-diagonal":case "n3-c-road-comparison":
      case "n18-q-diagonal":case "n18-c-scale-debug":
        square(a,b,c);break;
      case "n3-q-plot-grass":
        square(b,a,d,7);
        var house=v.polygons[0].points.map(project);
        square(house[1],house[2],house[3],7);break;
      case "exp-n8-cut-workshop":case "n18-q-cell-scale":
        square(b,a,p[p.length-1]);break;
      case "n15-q-pythagoras":
        square(b,a,c);
        if(guide){stroke(b,c);note="Гипотенуза лежит напротив прямого угла.";}
        break;
      case "n15-q-isosceles":case "retry-n15-q-isosceles":case "n19-c-picture-vs-condition":
        // The first two points are the ends of the base. Only two sides are given equal.
        tick(a,c,1);tick(b,c,1);
        if(answer){arc(b,a,c);arc(a,b,c);note="Против равных сторон лежат равные углы. Их величина в условии не задана.";}
        break;
      case "exp-n15-right-entry":case "exp-n15-right-exit":
        if(guide)stroke(a,b);
        if(answer){square(a,c,b);note="Равенство AC² + BC² = AB² доказывает, что угол C прямой.";}
        break;
      case "n15-c-outside-height":
        height(c,a,b,"D");
        if(guide){stroke(a,b,second);note="Высота CD опирается на продолжение AB. В площадь входит длина самого основания AB.";}
        break;
      case "exp-n15-area-entry":case "exp-n15-area-exit":case "exp-n15-area-creative":
        if(guide){height(a,b,d);stroke(b,c);stroke(c,d,second);note="У треугольников ABD и ACD общая высота. Их основания BD и DC выделены разными цветами.";}
        break;
      case "exp-n16-center-entry":case "exp-n16-center-exit":case "exp-n16-center-creative":
        if(guide){
          stroke(a,b);
          if(c)stroke(a,c,second);
          note=id==="exp-n16-center-entry"?"Центр лежит на серединном перпендикуляре к AB.":"Центр лежит на серединных перпендикулярах к AB и AC.";
        }
        if(answer){
          var midAB=[(a[0]+b[0])/2,a[1]],midAC=c&&[a[0],(a[1]+c[1])/2];
          var target=[midAB[0],c?midAC[1]:Y(v.segments[1].from[1])];
          stroke(midAB,target,focus,"6 3");square(a,midAB,target);
          if(c){
            stroke(midAC,target,second,"6 3");
            square(a,midAC,target);square(b,a,c);
          }
          square(midAB,target,midAC||project(v.segments[1].from));
          layer+='<circle cx="'+target[0]+'" cy="'+target[1]+'" r="4" fill="'+focus+'"/>';
          note=c?"Пересечение двух серединных перпендикуляров даёт искомый центр. Проверь равенство расстояний до A, B и C.":"Центр находится на пересечении серединного перпендикуляра к AB и прямой y = 4.";
          label=note;
        }
        break;
      case "exp-n16-tangents-entry":case "exp-n16-tangents-exit":case "exp-n16-tangents-creative":
        if(guide){
          // A, F, B, D, C, E. Each same-vertex pair has its own tick count.
          tick(a,b,1);tick(a,p[5],1);tick(c,b,2);tick(c,d,2);tick(p[4],d,3);tick(p[4],p[5],3);
          note="У отрезков касательных из одной вершины одинаковые засечки. Например, AF = AE.";
        }
        break;
      case "n17-q-parallelogram-area":case "n17-c-side-not-height":
        if(guide){
          height(d,a,b);square(c,d,[d[0],a[1]]);
          note="Высота соединяет параллельные прямые под прямым углом.";
        }
        break;
      case "n17-c-diagonals-counterexample":
        if(guide){
          var baseLength=v.points[1][0],shift=v.points[3][0],h=v.points[3][1];
          stroke(a,c);stroke(b,d,second);
          if(shift===0)square(b,a,d,7);
          note="AC² = "+fmt(Math.pow(baseLength+shift,2)+h*h)+", BD² = "+fmt(Math.pow(baseLength-shift,2)+h*h)+". Сравни значения при разных сдвигах.";
        }
        break;
      case "exp-n17-trapezoid-entry":case "exp-n17-trapezoid-exit":case "exp-n17-trapezoid-creative":
        var top=p[p.length-1],base=[top[0],a[1]];
        square(a,base,top);square(base,top,p[p.length-2]);break;
      case "n18-q-triangle-area":case "n18-c-move-apex":
        if(guide){height(c,a,b);note="Высота — расстояние от C до прямой AB, в том числе за концами отрезка AB.";}
        break;
      case "exp-n18-complement-entry":case "exp-n18-complement-exit":case "exp-n18-complement-creative":
        if(guide||id==="exp-n18-complement-creative"){
          var br=[b[0],a[1]],tr=[b[0],c[1]],tl=[a[0],c[1]];
          if(guide){
            [a,br,tr,tl].forEach(function(start,i){stroke(start,[br,tr,tl,a][i],focus,"5 4");});
            note="Прямоугольник состоит из ABC и трёх внешних прямоугольных треугольников.";
          }
          square(a,br,b);square(b,tr,c);square(c,tl,a);
        }
        break;
      case "exp-n18-distance-entry":case "exp-n18-distance-exit":case "exam-grid-distance":
        if(guide){
          var corner=[b[0],a[1]];
          stroke(a,corner,focus,"6 3");stroke(corner,b,focus,"6 3");square(a,corner,b);
          note="Пунктиром показаны два катета по линиям сетки.";
        }
        break;
      case "exp-n18-distance-creative":
        if((a[0]===b[0]&&b[1]===c[1])||(a[1]===b[1]&&b[0]===c[0]))square(a,b,c);
        break;
      case "exp-n19-converse-creative":
        arc(b,a,c);arc(p[4],d,p[5]);
        if(guide){stroke(b,c,second);stroke(p[4],p[5],second);note="На рисунке одинаковые центральные углы, но разные радиусы.";}
        break;
      case "n23-q-height":case "n23-x-height":case "n23-c-area":
        // The authored order here is A, H, B, C.
        if(guide){
          stroke(a,d);stroke(d,c);stroke(a,c,second);stroke(d,b,second,"6 3");
          note="Пары AC и BC, AB и CH задают одну и ту же площадь.";
        }
        square(a,d,c);square(d,b,c);break;
      case "n23-q-similarity":case "retry-n23-q-similarity":
        if(guide){
          stroke(b,p[4]);stroke(c,d);
          if(answer){arc(a,b,p[4],second);arc(a,c,d,second);}
          note="Отрезку DE малого треугольника соответствует BC большого.";
        }
        break;
      case "n23-q-chord":case "n23-x-chord":case "n23-c-chord":
        if(guide){
          stroke(a,c);stroke(d,c,second,"6 3");tick(a,c,1);tick(c,b,1);
          note="Перпендикуляр из центра делит хорду на равные части AM и MB.";
        }
        square(a,c,d);break;
      case "n23-q-tangent":case "retry-n23-q-tangent":
        if(guide){stroke(a,c);stroke(c,b);square(a,c,b);note="Радиус OT перпендикулярен касательной в точке касания T.";}
        break;
      case "retry-n24-q-given":
        if(guide)stroke(a,c);
        if(answer){tick(b,c,1);tick(c,d,1);note="Медиана соединяет вершину N с серединой MK. Поэтому MP = PK.";}
        break;
      case "n24-q-congruence":case "n24-c-proof-order":
        tick(a,b,1);tick(a,d,1);tick(b,c,2);tick(c,d,2);
        if(guide){stroke(a,c);note="У треугольников ABD и ACD есть общая сторона AD.";}
        if(id==="n24-c-proof-order"&&answer){
          square(a,c,d);note="Равные смежные углы при D дают в сумме 180°. Каждый из них равен 90°.";
        }
        break;
      case "n24-x-congruence":
        tick(a,b,1);tick(a,d,1);tick(c,b,2);tick(c,d,2);
        if(guide){stroke(a,c);note="Отрезок AC принадлежит обоим треугольникам.";}
        if(answer){arc(b,a,c);arc(c,a,d);}
        break;
      case "n24-q-parallel":case "n24-c-reasons":case "n24-x-parallel":
        if(guide){
          var trapezoid=id==="n24-x-parallel",first=trapezoid?d:b,last=trapezoid?b:d;
          stroke(a,first,second);stroke(c,last,second);stroke(a,c);
          if(answer){arc(first,a,c);arc(a,c,last);}
          note="Диагональ AC пересекает две выделенные параллельные стороны.";
        }
        break;
      case "n24-q-circle":case "retry-n24-q-circle":
        if(guide){
          var radius=Math.abs(X(v.circles[0].radius)-X(0));
          // On both drawings the short arc from A to B is counterclockwise.
          layer+='<path data-mark="shared-arc" d="M'+a+' A'+radius+','+radius+' 0 0 0 '+b+'" fill="none" stroke="'+focus+'" stroke-width="4"/>';
          if(answer){arc(a,c,b,second);arc(a,d,b,second);}
          note="Выделена дуга AB, на которую опирается угол ACB.";
        }
        break;
      case "n25-q-bisector":case "retry-n25-q-bisector":
        arc(b,a,c);arc(c,a,d);
        if(guide){
          stroke(a,b);stroke(b,c);stroke(a,d,second);stroke(c,d,second);
          note="Пары AB и BD, AC и DC выделены по разные стороны от биссектрисы AD.";
        }
        break;
      case "n25-q-height":case "n25-x-trapezoid":case "n25-c-trapezoid":
        var footB=[b[0],a[1]],footC=[c[0],a[1]];
        if(guide){
          stroke(a,footB);stroke(footC,d);tick(a,footB,1);tick(footC,d,1);
          note="Боковые прямоугольные треугольники равны по гипотенузе и катету, поэтому отмеченные отрезки равны.";
        }
        square(a,footB,b);square(d,footC,c);square(footB,b,c);square(footC,c,b);break;
      case "n25-q-inradius":case "n25-x-inradius":case "n25-c-incircle":
        if(d)square(a,c,b);else square(b,a,c,7);
        if(guide){
          var center=project(v.circles[0].center);
          [a,b,d||c].forEach(function(vertex){stroke(center,vertex,focus,"5 3");});
          // Draw a single radius to the tangent AB. Construct its foot from the side,
          // so that the mark also lies on the sloping AB of the 13–14–15 triangle.
          var ux=b[0]-a[0],uy=b[1]-a[1],k=((center[0]-a[0])*ux+(center[1]-a[1])*uy)/(ux*ux+uy*uy);
          var contact=[a[0]+k*ux,a[1]+k*uy];
          stroke(center,contact,second);square(center,contact,b,7);
          note="Радиус к точке касания — высота AOB к стороне AB. Такие же высоты есть у BOC и COA.";
        }
        break;
      case "n25-c-vertex":
        if(guide){height(a,b,c);note="Расстояния от основания высоты до B и C равны x и 14 − x.";}
        break;
    }
    return {svg:layer?'<g data-geometry-step="'+(answer?"solution":guide?"hint":"given")+'">'+layer+'</g>':"",note:note,label:label};
  }
  function drawPolygon(el,visual,t,s){
    var pts=visual.points,w=width(el),h=235,xs=pts.map(function(p){return p[0];}),ys=pts.map(function(p){return p[1];}),bounds=visual.bounds||{},xmin=bounds.xMin===undefined?Math.min.apply(null,xs)-1:bounds.xMin,xmax=bounds.xMax===undefined?Math.max.apply(null,xs)+1:bounds.xMax,ymin=bounds.yMin===undefined?Math.min.apply(null,ys)-1:bounds.yMin,ymax=bounds.yMax===undefined?Math.max.apply(null,ys)+1:bounds.yMax;
    var scale=Math.min((w-44)/(xmax-xmin),(h-40)/(ymax-ymin)),ox=(w-(xmax-xmin)*scale)/2,oy=(h-(ymax-ymin)*scale)/2,X=function(x){return ox+(x-xmin)*scale;},Y=function(y){return h-oy-(y-ymin)*scale;},body="";
    if(visual.grid){for(var x=Math.ceil(xmin);x<=xmax;x++)body+=line(X(x),Y(ymin),X(x),Y(ymax));for(var y=Math.ceil(ymin);y<=ymax;y++)body+=line(X(xmin),Y(y),X(xmax),Y(y));}
    var shape=pts.length>2?"polygon":"polyline";
    if(!visual.pointsOnly)body+='<'+shape+' points="'+pts.map(function(p){return X(p[0])+","+Y(p[1]);}).join(" ")+'" fill="'+(pts.length>2?"var(--accent)":"none")+'" fill-opacity=".15" stroke="var(--accent)" stroke-width="2"/>';
    (visual.polygons||[]).forEach(function(extra){body+='<polygon points="'+extra.points.map(function(p){return X(p[0])+","+Y(p[1]);}).join(" ")+'" fill="var(--pos)" fill-opacity=".10" stroke="var(--pos)" stroke-width="1.6"/>';});
    (visual.circles||[]).forEach(function(c){
      body+='<circle data-geometry-circle="true" cx="'+X(c.center[0])+'" cy="'+Y(c.center[1])+'" r="'+(c.radius*scale)+'" fill="none" stroke="var(--soft)" stroke-width="1.8"/>';
      if(c.showCenter)body+='<circle cx="'+X(c.center[0])+'" cy="'+Y(c.center[1])+'" r="3" fill="var(--soft)"/>'+text(X(c.center[0])+8,Y(c.center[1])-8,c.label||"O","start");
    });
    var segmentLabels="";
    (visual.segments||[]).forEach(function(segment){
      body+=line(X(segment.from[0]),Y(segment.from[1]),X(segment.to[0]),Y(segment.to[1]),"var(--soft)",1.5,segment.dashed?"5 4":null);
      if(segment.label){
        var x=X((segment.from[0]+segment.to[0])/2),y=Y((segment.from[1]+segment.to[1])/2);
        var vertical=segment.from[0]===segment.to[0],horizontal=segment.from[1]===segment.to[1];
        var side=vertical&&x+72<=w?1:-1;
        segmentLabels+=horizontal?text(x,y-8,segment.label):text(x+side*9,y+4,segment.label,side===1?"start":"end");
      }
    });
    (visual.diagonals||[]).forEach(function(pair){var a=pts[pair[0]],b=pts[pair[1]];if(a&&b)body+=line(X(a[0]),Y(a[1]),X(b[0]),Y(b[1]),"var(--soft)",1.5,"5 4");});
    var marks=geometryLayer(visual,t,s,X,Y);
    body+=marks.svg;
    if(segmentLabels)body+='<g stroke="var(--paper)" stroke-width="3" paint-order="stroke">'+segmentLabels+'</g>';
    var cx=xs.reduce(function(a,b){return a+b;},0)/pts.length,cy=ys.reduce(function(a,b){return a+b;},0)/pts.length;
    // An entered vertex can temporarily coincide with a fixed point.
    // Merge labels only at equal coordinates. Keep distinct nearby points distinct.
    var moving=t&&(t.id==="exp-n17-vertex-creative"||t.id==="exp-n18-distance-creative")?visual.dynamic.index:-1;
    var near=moving<0?-1:pts.findIndex(function(p,i){
      return i!==moving&&Math.abs(X(p[0])-X(pts[moving][0]))<16&&Math.abs(Y(p[1])-Y(pts[moving][1]))<18;
    });
    var joined=near>=0&&pts[near][0]===pts[moving][0]&&pts[near][1]===pts[moving][1];
    if(joined){
      var pointName=visual.labels[moving],fixedName=visual.labels[near];
      marks.note="Точка "+pointName+" совпала с "+fixedName+". "+(pointName==="P"?
        "Сдвинь P так, чтобы у пути было два ненулевых участка.":"Перемести D, чтобы у четырёхугольника было четыре разные вершины.");
    }
    pts.forEach(function(p,i){
      if(joined&&i===moving)return;
      var dx=p[0]>=cx?9:-9,dy=p[1]>=cy?-9:17;
      var name=(visual.labels||[])[i]||String.fromCharCode(65+i);
      if(joined&&i===near)name=pointName+"="+fixedName;
      if(i===moving&&near>=0)dx=pts[near][0]>=cx?-10:10;
      body+='<circle cx="'+X(p[0])+'" cy="'+Y(p[1])+'" r="3" fill="var(--accent)"/>'+text(X(p[0])+dx,Math.max(13,Math.min(h-4,Y(p[1])+dy)),name,dx>0?"start":"end");
    });
    var label=marks.label||visual.ariaLabel||visual.label||"Чертёж фигуры по данным задания. "+(visual.grid?"Сторона клетки равна единичному отрезку.":"Масштаб изображения сам по себе не является условием.");
    if(t&&t.id==="n15-c-outside-height")label="D лежит на продолжении AB за точкой A. Высота CD перпендикулярна прямой AB.";
    if(t&&t.id==="n23-q-tangent"&&!marks.note)label="Точка A вне окружности. OA = 13, OT = 5, AT касается окружности в точке T.";
    el.innerHTML=svgWrap(w,h,body,label)+(marks.note?'<p class="status-note" data-geometry-note>'+esc(marks.note)+'</p>':"");
  }
  function resolveVisual(t,s){
    var v=t.visual;if(!v.dynamic)return v;
    var d=v.dynamic,result=Object.assign({},v),keys=d.fields||Object.keys(d).filter(function(k){return ["kind","index"].indexOf(k)<0;}).map(function(k){return d[k];});
    var fields=(t.fields||[]).filter(function(f){return keys.indexOf(f.name)>=0;});
    var values=buildValues(Object.assign({},t,{fields:fields}),s);
    if(d.kind==="parallelogram"){
      var a=values[d.a],h=values[d.h],shift=values[d.shift];
      result.points=[[0,0],[a,0],[a+shift,h],[shift,h]];
    }else if(d.kind==="vertex"){
      result.points=v.points.map(function(p){return p.slice();});
      result.points[d.index]=[values[d.x],values[d.y]];
    }else if(d.kind==="rectangle")result.current=[values[d.a],values[d.b]];
    else if(d.kind==="circumcircle")result.circles=(v.circles||[]).concat([{center:[values[d.x],values[d.y]],radius:values[d.r],showCenter:true,label:"O"}]);
    else if(d.kind==="calibration")result.candidate={origin:values[d.origin],step:values[d.step]};
    else if(d.kind==="formula")result.variables=values;
    return result;
  }
  function drawCalibration(el,v){
    var w=width(el),h=v.candidate?165:110,L=34,R=w-34,extent=v.extent||[0,v.ticks.length-1],X=function(x){return L+(x-extent[0])/(extent[1]-extent[0])*(R-L);};
    var body=line(L,45,R,45,"var(--soft)",1.5);
    (v.ticks||[]).forEach(function(t){body+=line(X(t.position),38,X(t.position),52,"var(--soft)",1.5)+text(X(t.position),72,t.label===null||t.label===undefined?"?":t.label);});
    if(v.candidate){
      body+=text(L,103,"Ваши значения:","start");
      (v.ticks||[]).forEach(function(t){body+=text(X(t.position),132,fmt(v.candidate.origin+t.position*v.candidate.step));});
    }
    el.innerHTML=svgWrap(w,h,body,v.ariaLabel||"Равноотстоящие отметки числовой прямой. Данные подписи расположены в верхнем ряду; выбранные значения — ниже.");
  }
  function drawNumberlinePoints(el,v){
    var w=width(el),h=125,L=34,R=w-27,Y=48,X=function(x){return L+(x-v.min)/(v.max-v.min)*(R-L);},body=line(L,Y,R,Y,"var(--soft)",1.4);
    var step=v.tickStep||1,count=Math.round((v.max-v.min)/step),previous=-Infinity;
    for(var i=0;i<=count;i++){
      var value=v.min+i*step,x=X(value),low=x-previous<38;
      body+=line(x,Y-6,x,Y+6,"var(--soft)",1.2)+text(x,low?94:77,fmt(value));previous=x;
    }
    var lastPoint=-Infinity;
    (v.points||[]).forEach(function(point){
      var px=X(point.x),labelY=px-lastPoint<25?14:28;
      body+='<circle data-numberline-point="'+esc(point.label)+'" data-coordinate="'+point.x+'" cx="'+px+'" cy="'+Y+'" r="4" fill="var(--accent)"/>'+text(px,labelY,point.label);lastPoint=px;
    });
    el.innerHTML=svgWrap(w,h,body,v.ariaLabel||"На числовой прямой отмечены четыре точки. Подписи шкалы определяют масштаб.");
  }
  function drawPiecewise(el,v){
    var f=plotFrame(el,{id:v.id||"piecewise",xMin:v.xDomain[0],xMax:v.xDomain[1],yMin:v.yDomain[0],yMax:v.yDomain[1]}),body=f.body;
    var paths="",ends=[];
    v.segments.forEach(function(segment,index){
      var from=Math.max(segment.from,f.xmin),to=Math.min(segment.to,f.xmax),path="",count=Math.max(2,Math.ceil((to-from)/(f.xmax-f.xmin)*(f.R-f.L)));
      if(from>to)return;
      for(var i=0;i<=count;i++){
        var x=from+(to-from)*i/count,y=evaluate(segment.expression,Object.assign({},v.variables||{},{x:x}));
        path+=(i?"L":"M")+f.X(x).toFixed(3)+","+f.Y(y).toFixed(3);
      }
      paths+='<path data-piecewise-segment="'+index+'" d="'+path+'" fill="none" stroke="var(--accent)" stroke-width="2.5"/>';
      [{x:segment.from,closed:segment.leftClosed},{x:segment.to,closed:segment.rightClosed}].forEach(function(p){
        if(p.x<f.xmin||p.x>f.xmax)return;
        var y=evaluate(segment.expression,Object.assign({},v.variables||{},{x:p.x}));
        if(y>=f.ymin&&y<=f.ymax)ends.push({x:p.x,y:y,closed:!!p.closed});
      });
    });
    // Draw open endpoints first; a closed endpoint at the same coordinate wins.
    ends.sort(function(a,b){return Number(a.closed)-Number(b.closed);});
    body+='<g clip-path="url(#'+f.clipId+')">'+paths+'</g>'+ends.map(function(p){return '<circle data-endpoint="'+(p.closed?"closed":"open")+'" cx="'+f.X(p.x)+'" cy="'+f.Y(p.y)+'" r="4" fill="'+(p.closed?"var(--accent)":"var(--paper)")+'" stroke="var(--accent)" stroke-width="1.7"/>';}).join("");
    el.innerHTML=svgWrap(f.w,f.h,body,v.ariaLabel||"График функции, заданной разными формулами на разных промежутках.");
    if(v.xLabel||v.yLabel)el.innerHTML+='<div class="status-note">'+esc((v.xLabel?"x: "+v.xLabel:"")+(v.yLabel?"; y: "+v.yLabel:""))+'</div>';
  }
  function drawRectangles(el,v){
    var w=width(el),stack=w<460,panelW=stack?w:w/2,h=stack?550:270,scale=Math.min(panelW-64,180)/v.maxSide,body="";
    [v.reference,v.current||v.reference].forEach(function(sides,i){
      var px=stack?0:i*panelW,py=stack?i*275:0,a=sides[0],b=sides[1],x=px+(panelW-a*scale)/2,y=py+217;
      body+=text(px+panelW/2,py+19,i===0?"A · исходный":"B · ваш пример");
      body+='<rect x="'+x+'" y="'+(y-b*scale)+'" width="'+(a*scale)+'" height="'+(b*scale)+'" fill="var(--accent)" fill-opacity=".12" stroke="var(--accent)" stroke-width="2"/>';
      body+=rightAngle([x+a*scale,y],[x,y],[x,y-b*scale],8);
      body+=text(x+a*scale/2,y+18,fmt(a))+text(x-9,y-b*scale/2+4,fmt(b),"end");
      body+=text(px+panelW/2,py+263,"S = "+fmt(a*b)+";  P = "+fmt(2*(a+b)));
    });
    el.innerHTML=svgWrap(w,h,body,v.label||"Два прямоугольника в одном масштабе; подписаны длины сторон, площади и периметры.");
  }
  function drawCircleSquare(el,v,guide){
    var w=width(el),h=250,cx=w/2,cy=113,r=Math.min(80,(w-70)/2),half=v.mode==="outer"?r:r/Math.sqrt(2);
    var body='<circle cx="'+cx+'" cy="'+cy+'" r="'+r+'" fill="var(--accent)" fill-opacity=".07" stroke="var(--soft)" stroke-width="1.6"/>';
    body+='<rect x="'+(cx-half)+'" y="'+(cy-half)+'" width="'+(2*half)+'" height="'+(2*half)+'" fill="none" stroke="var(--accent)" stroke-width="2"/>';
    var outer=v.mode==="outer";
    body+=rightAngle([cx-half,cy-half],[cx+half,cy-half],[cx+half,cy+half]);
    if(outer)body+=rightAngle([cx,cy],[cx+r,cy],[cx+r,cy+half]);
    if(guide){
      var rise=outer?0:half;
      body+=line(cx-half,cy-rise,cx+half,cy+rise,"var(--neg)",2.5);
      if(outer)body+=rightAngle([cx,cy],[cx-r,cy],[cx-r,cy+half]);
    }
    body+=line(cx,cy,cx+r,cy,"var(--soft)",1.5)+text(cx-7,cy+17,"O","end")+text(cx+(outer?r/2:r/3),cy-10,"r = "+fmt(v.radius));
    body+=text(cx,h-17,v.mode==="outer"?"Квадрат описан около окружности":"Квадрат вписан в окружность");
    el.innerHTML=svgWrap(w,h,body,v.label||"Квадрат и окружность. Отмечен радиус "+fmt(v.radius)+". Отношение фигур указано в условии.");
  }
  function drawIntervals(el,v){
    var w=width(el),rowH=86,h=v.rows.length*rowH+8,L=42,R=w-27,X=function(x){return L+(x-v.min)/(v.max-v.min)*(R-L);},body="",descriptions=[];
    function arrow(x,y,right,color){return '<path d="M'+(x+(right?-6:6))+','+(y-4)+' L'+x+','+y+' L'+(x+(right?-6:6))+','+(y+4)+'" fill="none" stroke="'+color+'" stroke-width="1.8"/>';}
    v.rows.forEach(function(row,i){
      var y=i*rowH+30,marks=[],description=[];
      body+=text(13,y+4,row.label)+line(L,y,R,y,"var(--soft)",1.2)+arrow(R,y,true,"var(--soft)")+text(R,y+24,"x");
      if(!row.segments.length){body+=text((L+R)/2,y-10,"Нет решений");description.push("пустое множество");}
      row.segments.forEach(function(s){
        var left=s.from===null?L:X(s.from),right=s.to===null?R:X(s.to);
        body+=line(left,y,right,y,"var(--accent)",4);
        if(s.from===null)body+=arrow(L,y,false,"var(--accent)");
        if(s.to===null)body+=arrow(R,y,true,"var(--accent)");
        [{value:s.from,closed:s.fromClosed},{value:s.to,closed:s.toClosed}].forEach(function(p){
          if(p.value===null)return;
          body+='<circle cx="'+X(p.value)+'" cy="'+y+'" r="5" fill="'+(p.closed?"var(--accent)":"var(--paper)")+'" stroke="var(--accent)" stroke-width="2"/>';
          if(marks.indexOf(p.value)<0)marks.push(p.value);
        });
        description.push((s.fromClosed&&s.from!==null?"[":"(")+(s.from===null?"−∞":fmt(s.from))+"; "+(s.to===null?"+∞":fmt(s.to))+(s.toClosed&&s.to!==null?"]":")"));
      });
      marks.sort(function(a,b){return a-b;});
      var lastLabel=-Infinity;
      marks.forEach(function(value,j){var x=X(value),closeLabel=x-lastLabel<38,labelY=y+24+(closeLabel?17:0);body+=text(x,labelY,fmt(value));lastLabel=x;});
      descriptions.push("Рисунок "+row.label+": "+description.join(" или "));
    });
    el.innerHTML=svgWrap(w,h,body,descriptions.join(". ")+". Закрашенная точка включена, пустая точка исключена.");
  }
  function drawArea(el,t,s){
    var w=width(el),h=220,scale=Math.min((w-70)/(t.base+4),145/t.height),x=(w-t.base*scale)/2,y=175,dx=s.skew*scale;
    var pts=[[x,y],[x+t.base*scale,y],[x+t.base*scale+dx,y-t.height*scale],[x+dx,y-t.height*scale]],body='<polygon points="'+pts.map(function(p){return p.join(",");}).join(" ")+'" fill="var(--accent)" fill-opacity=".18" stroke="var(--accent)" stroke-width="2"/>';
    var foot=[x+dx,y];
    if(dx<0)body+='<g data-construction="extension">'+line(x,y,foot[0],y,"var(--ink)",1.8,"4 3")+'</g>';
    body+=line(foot[0],y,foot[0],pts[3][1],"var(--neg)",2,"5 3");
    body+=rightAngle(pts[3],foot,pts[1])+rightAngle(foot,pts[3],pts[2]);
    body+=text(x+t.base*scale/2,y+24,"Основание "+fmt(t.base))+text(x+dx+8,y-t.height*scale/2,"h = "+fmt(t.height),"start");
    el.innerHTML=svgWrap(w,h,body,"Параллелограмм. Основание "+t.base+", высота "+t.height+". При изменении наклона основание и высота сохраняются.");
  }
  function drawTriangle(el,t,s){
    var c;try{c=evaluate(s.answer);}catch(_){c=(Math.abs(t.sideA-t.sideB)+t.sideA+t.sideB)/2;}
    if(c<=Math.abs(t.sideA-t.sideB)||c>=t.sideA+t.sideB||c<=0){el.innerHTML=svgWrap(width(el),110,text(width(el)/2,40,"Стороны не замыкаются")+text(width(el)/2,62,"в треугольник."),"При выбранной длине невырожденный треугольник не получается.");return;}
    var u=(t.sideA*t.sideA+c*c-t.sideB*t.sideB)/(2*c),v=Math.sqrt(Math.max(0,t.sideA*t.sideA-u*u));
    drawPolygon(el,{points:[[0,0],[c,0],[u,v]],labels:["A","B","C"],grid:false});
  }
  function drawCustom(el,v,t,s){
    if(v.kind==="polygon"&&v.points)drawPolygon(el,v,t,s);
    else if(v.kind==="rectangles")drawRectangles(el,v);
    else if(v.kind==="circleSquare")drawCircleSquare(el,v,t&&(s.hint||s.revealed||hasCheckedAnswer(t,s)));
    else if(v.kind==="intervals")drawIntervals(el,v);
    else if(v.kind==="calibration")drawCalibration(el,v);
    else if(v.kind==="numberlinePoints")drawNumberlinePoints(el,v);
    else if(v.kind==="piecewise")drawPiecewise(el,v);
    else if(v.kind==="circle"){
      var w=width(el),h=210,cx=w/2,cy=100,r=75;
      el.innerHTML=svgWrap(w,h,'<circle cx="'+cx+'" cy="'+cy+'" r="'+r+'" fill="var(--accent)" fill-opacity=".10" stroke="var(--accent)" stroke-width="2"/>'+line(cx,cy,cx+r,cy,"var(--soft)",1.5)+text(cx,cy+18,"O")+text(cx+r/2,cy-10,v.radius!==undefined?"r = "+fmt(v.radius):"r"),"Окружность с обозначенным радиусом.");
    }else if(v.kind==="graph")drawGraph(el,Object.assign({id:"custom",points:[]},v),{k:v.k,b:v.b});
    else if(v.kind==="function")drawFunction(el,v);
    else if(v.kind==="graphs"){
      el.classList.add("graph-gallery");
      el.innerHTML=v.plots.map(function(plot,index){return '<section class="graph-panel"><h3>'+esc(plot.label||String.fromCharCode(65+index))+'</h3><div data-plot-index="'+index+'"></div></section>';}).join("");
      el.querySelectorAll("[data-plot-index]").forEach(function(target){
        var index=Number(target.dataset.plotIndex),plot=v.plots[index];
        drawCustom(target,Object.assign({},plot,{id:"gallery-"+index,compact:true}));
      });
    }
  }
  function drawMap(){
    var container=root.querySelector(".map-drawing"),svg=root.querySelector(".map-links");if(!container||!svg)return;
    var box=container.getBoundingClientRect(),w=box.width,h=box.height,html="";
    topic().skills.forEach(function(s){
      var target=root.querySelector('[data-map-node="'+s.id+'"]');if(!target)return;var b=target.getBoundingClientRect();
      (s.requires||[]).forEach(function(id){var origin=root.querySelector('[data-map-node="'+id+'"]');if(!origin)return;var a=origin.getBoundingClientRect();html+=line(a.left+a.width/2-box.left,a.bottom-box.top,b.left+b.width/2-box.left,b.top-box.top,"var(--rule)",1.5);});
    });
    svg.setAttribute("viewBox","0 0 "+w+" "+h);svg.innerHTML=html;
  }
  function drawAll(){
    drawMap();var t=task();if(!t)return;var s=ts(t);
    root.querySelectorAll("[data-figure]").forEach(function(el){
      var kind=el.dataset.figure;
      if(kind==="graph")drawGraph(el,t,s);if(kind==="numberline")drawNumberline(el,t,s);
      if(kind==="area")drawArea(el,t,s);if(kind==="triangle")drawTriangle(el,t,s);
      if(kind==="custom"){
        try{
          var visual=resolveVisual(t,s);
          // This exercise asks learners to read a deliberately unequal scale.
          if(t.familyId==="func-axis-scale")visual=Object.assign({},visual,{differentAxisScales:true});
          if(t.id==="n11-q1"){
            if(state.feedback&&state.feedback.comparison)visual=Object.assign({},visual,{comparison:state.feedback.comparison});
            else if(s.hint||s.revealed)visual=Object.assign({},visual,{showGuide:true,points:[[0,-2],[3,1]],ariaLabel:"Отмечены точки прямой (0; −2) и (3; 1)."});
          }
          drawCustom(el,visual,t,s);
        }
        catch(error){
          if(t.visual.dynamic&&t.visual.dynamic.kind==="circumcircle"){
            var initial=Object.assign({},t.visual,{circles:t.visual.circles||[]});delete initial.dynamic;drawCustom(el,initial);
            el.innerHTML+='<div class="figure-placeholder" role="status">'+esc(error.message)+' Для окружности введите допустимые координаты центра и радиус.</div>';
          }else if(t.visual.dynamic&&t.visual.dynamic.kind==="calibration"){
            var original=Object.assign({},t.visual);delete original.dynamic;drawCustom(el,original);
            el.innerHTML+='<div class="figure-placeholder" role="status">'+esc(error.message)+'</div>';
          }else el.innerHTML='<div class="figure-placeholder" role="status">'+esc(error.message)+' Чертёж появится после ввода допустимых значений.</div>';
        }
      }
    });
  }
  // Only keep feedback for the checked attempt. Never check a new answer on input
  // or persist an explanation in progress. Edited fields return to the first cue.
  var lastGeometryError=null;
  function geometryTask(t){
    return t.type==="tiltArea"||t.visual&&["polygon","circleSquare","rectangles"].indexOf(t.visual.kind)>=0;
  }
  function firstGeometryStep(t){
    switch(t.id){
      case "n3-q-grid-diagonal":return "Сторона клетки равна 1 км. Найди AB² по катетам 3 и 4 км.";
      case "retry-n3-q-grid-diagonal":return "Сколько клеточных единиц в AB, если катеты занимают 8 и 6 клеток?";
      case "n3-c-road-comparison":return "Из двух дорог 6 и 8 км получаются катеты. Составь по ним равенство для AC².";
      case "exp-n8-cut-workshop":return "Стороны исходного и вырезанного квадратов равны 17 и 13. Найди ширину оставшейся полосы.";
      case "n15-q-pythagoras":return "Найди квадрат длины AB по катетам 6 и 8 см.";
      case "n15-q-isosceles":case "n19-c-picture-vs-condition":return "На AB и AC одинаковые засечки. Какие углы лежат напротив этих сторон?";
      case "exp-n15-right-entry":return "Сравни 5² + 12² с квадратом самой длинной стороны AB.";
      case "exp-n15-right-exit":return "Сравни 7² + 24² с квадратом стороны, лежащей напротив C.";
      case "n15-c-outside-height":return "Какая из длин 4 и 5 см измеряет расстояние от C до прямой AB? Проверь по знаку прямого угла.";
      case "exp-n15-area-creative":return "При отношении BD к DC как 1 к 3 сколько равных долей составляют все 48 см²?";
      case "exp-n16-center-entry":return "Найди середину отрезка AB на оси x. На какой вертикали расстояния до A и B равны?";
      case "exp-n16-center-exit":return "У хорды AC концы на уровнях 1 и 5. На какой высоте пройдёт её серединный перпендикуляр?";
      case "exp-n16-center-creative":return "Подбери абсциссу O так, чтобы расстояния до A(0; 0) и B(6; 0) совпали.";
      case "exp-n16-tangents-entry":return "По засечкам BF = BD и CE = CD. Какие два равных отрезка останутся, если из AB + AC вычесть BC?";
      case "exp-n16-tangents-exit":return "В сумме AB + BC найди по засечкам два отрезка, которые вместе равны AC.";
      case "exp-n16-tangents-creative":return "На стороне AB лежат отрезки x и y. Запиши равенство для их суммы.";
      case "n17-q-parallelogram-area":return "Проведи высоту между основаниями. На какую длину нужно умножить основание 12?";
      case "n17-c-side-not-height":return "Какой отрезок задаёт высоту трапеции? Выбери между наклонной стороной 5 см и расстоянием 3 см.";
      case "exp-n17-vertex-creative":return "Середины AC и BD должны совпасть. Приравняй суммы абсцисс концов диагоналей.";
      case "n17-c-diagonals-counterexample":return "При s = 0 диагонали прямоугольника равны. Измени только s и сравни квадраты длин.";
      case "exp-n17-trapezoid-entry":case "exp-n17-trapezoid-exit":return "Какая длина лежит ровно посередине между длинами двух оснований? Она нужна для вычисления площади по высоте.";
      case "exp-n17-trapezoid-creative":return "Какая строка объясняет, почему после соединения двух фигур можно применять формулу площади параллелограмма?";
      case "n17-c-tilt-area":return "Подвигай верхнюю сторону. Какие две длины остаются постоянными и задают площадь?";
      case "n18-q-diagonal":return "Найди квадрат AB по катетам в 3 и 4 клетки. Чем он отличается от самой длины?";
      case "n18-c-scale-debug":return "В каких единицах выражено число 5 до умножения на длину стороны клетки?";
      case "n18-q-triangle-area":return "Основание AB горизонтально. Сколько вертикальных шагов по сетке от C до прямой AB?";
      case "n18-c-move-apex":return "Какая координата C отвечает за высоту над AB? Оставь её без изменения.";
      case "exp-n18-complement-entry":case "exp-n18-complement-exit":return "Сосчитай площадь всего прямоугольника по крайним линиям сетки. Какие части лежат вне ABC?";
      case "exp-n18-complement-creative":return "Найди два катета нижнего треугольника по линиям сетки. Как получить его площадь?";
      case "exp-n18-distance-entry":case "exp-n18-distance-exit":return "Вычисли длины катетов по разностям координат концов AB. Используй положительные длины.";
      case "exp-n18-distance-creative":return "Если сначала идти горизонтально из A, какую координату точки P надо оставить равной нулю?";
      case "exp-n19-converse-creative":return "В первой паре утверждений радиус одинаков. Сравни треугольники, образованные двумя радиусами и хордой.";
      case "n23-q-height":case "n23-x-height":return "Чтобы выразить площадь через CH, нужна длина AB. Как найти её по двум катетам?";
      case "n23-c-area":return "Возьми один катет за основание. Как получить площадь, если второй катет — высота?";
      case "retry-n23-q-similarity":return "Сложи AD и DB. Какая сторона большого треугольника получилась?";
      case "n23-q-tangent":return "Какая сторона лежит напротив прямого угла T? Запиши для неё теорему Пифагора.";
      case "n23-q-chord":case "n23-x-chord":case "n23-c-chord":return "В треугольнике OMA гипотенуза — радиус. Как найти квадрат AM по радиусу и расстоянию OM?";
      case "retry-n23-q-tangent":return "В условии дан диаметр 16 см. Какая его часть нужна для радиуса OT?";
      case "n24-q-congruence":case "n24-x-congruence":return "Сосчитай пары равных сторон. Не забудь общую сторону треугольников.";
      case "n24-c-proof-order":return "Найди шаг, который следует сразу из того, что D — середина BC.";
      case "n24-c-reasons":return "Начни с AB и CD. Как расположены эти стороны в параллелограмме?";
      case "retry-n24-q-circle":return "Какая из двух дуг AB не содержит вершину C? Проверь, через какую из остальных точек она проходит.";
      case "n25-q-bisector":return "Биссектриса делит основание в отношении 13 к 15. Сколько равных долей составляют 14 см?";
      case "retry-n25-q-bisector":return "Чтобы сравнить обе части основания, найди DC по длинам BC и BD.";
      case "n25-q-height":case "n25-x-trapezoid":case "n25-c-trapezoid":return "Посмотри на два равных отрезка по краям большого основания. Как найти длину одного по разности оснований?";
      case "n25-q-inradius":case "n25-x-inradius":return "Формула S = pr связывает площадь, полупериметр и радиус. Начни с площади по двум катетам.";
      case "n25-c-incircle":return "Возьми основание 14 см и проведённую к нему высоту 12 см. Чему равна площадь треугольника?";
      case "n25-c-vertex":return "Запиши выражения для квадратов расстояний от A до B и C. Как убрать из них одинаковое h²?";
      default:return t.hint;
    }
  }
  function currentHint(t,s){
    // Reopen the authored question for this exact attempt, including after a reload.
    if(s.diagnosedAnswer&&s.diagnosedAnswer===answerFingerprint(s))return mistakeQuestion(t,s)||t.hint;
    if(!geometryTask(t))return t.hint;
    if(!state.feedback&&lastGeometryError&&lastGeometryError.id===t.id&&lastGeometryError.fingerprint===answerFingerprint(s))return lastGeometryError.message;
    return firstGeometryStep(t);
  }
  function geometryCorrection(t,s,result){
    var id=t.id;
    if(t.type==="build"){
      var i=result.details.findIndex(function(d){return !d.ok;}),d=result.details[i],v=buildValues(t,s);
      if(!d)return "";
      var value=fmt(d.left);
      // Conditions are in the same order as the independent checks on the card.
      switch(id){
        case "n3-c-road-comparison":return [
          "Квадрат твоей длины AC равен "+value+". Сравни его с 6² + 8².",
          "Для пути через B нужны оба участка. Проверь, равно ли "+value+" сумме 6 и 8 км.",
          "Длины уже верны. Сравни "+value+" мин со временем на AC, для этого раздели длину AC на 20 и переведи часы в минуты.",
          "Время через B получилось "+value+" мин. Сложи времена 6/30 и 8/40 часа перед переводом в минуты."
        ][i];
        case "exp-n8-cut-workshop":return i===2?"Указанная площадь "+value+" не совпала с произведением выбранных сторон. Перемножь их.":"С выбранными сторонами "+(i===0?"сумма длин ":"площадь ")+value+" не подходит. Проверь ширину полосы по разности 17 − 13.";
        case "exp-n15-area-creative":return i<2?"Площадь каждой части положительна. Проверь, обе ли части получили долю.":i===2?"Сумма площадей равна "+value+" см². Сравни её со всей площадью 48 см².":"Сумма верна. Сравни вторую площадь "+value+" с утроенной первой.";
        case "exp-n16-center-creative":return !close(v.ox,3)?"При x = "+fmt(v.ox)+" центр не равноудалён от A и B. Проверь середину AB.":!close(v.oy,4)?"Абсцисса верна. Проверь высоту центра по середине AC.":"Центр найден. Сравни квадрат выбранного радиуса с OA².";
        case "exp-n16-tangents-creative":return i<3?"Точки касания лежат между вершинами. Проверь, положительны ли x, y и z.":"Сейчас "+["x + y","x + z","y + z"][i-3]+" = "+value+". Сравни сумму с длиной стороны "+["AB","AC","BC"][i-3]+".";
        case "exp-n17-vertex-creative":return i===0?"Сумма абсцисс B и D равна "+value+". Сравни её с суммой абсцисс A и C.":"Абсцисса D верна. Сравни сумму ординат B и D с суммой ординат A и C.";
        case "n17-c-diagonals-counterexample":return "Разность квадратов равна нулю. Прямоугольник подтверждает равенство. Сдвинь верхнюю сторону, чтобы проверить другой параллелограмм.";
        case "n18-c-move-apex":return i===2?"Площадь верна, но при x = 2 вершина осталась на месте. Перемести её вдоль горизонтали.":"При выбранной высоте площадь равна "+value+". Какую высоту нужно вернуть, чтобы 6 · y / 2 равнялось 12?";
        case "exp-n18-complement-creative":return i===3?"Сумма четырёх площадей равна "+value+". Сравни её с площадью прямоугольника 5 × 4.":"Для "+["нижнего","правого","левого"][i]+" треугольника ты получил "+value+". Сравни удвоенную площадь с произведением катетов "+["5 · 1","3 · 3","2 · 4"][i]+".";
        case "exp-n18-distance-creative":return i===0?"AP наклонён. Оставь одной из координат P значение соответствующей координаты A.":i===1?"PB наклонён. Совмести P с B по одной координате, сохранив направление AP.":i===4?"Путь длиной "+value+" должен включать оба участка. Сложи AP и PB.":"Положение P верно. Сравни квадрат прямого расстояния с суммой 3² + 4².";
        case "n23-c-area":return i===0?"По твоему ответу 2S = "+value+". Сравни это число с произведением катетов 5 и 12.":"Площадь верна. Произведение 13h = "+value+" должно совпасть с удвоенной площадью. Проверь деление на 13.";
        case "n23-c-chord":return i===0?"Для выбранной половины хорды сумма a² + 8² равна "+value+". Сравни её с квадратом радиуса 10 см.":"Половина хорды найдена. Сравни длину "+value+" с удвоенной половиной.";
        case "n25-c-trapezoid":return ["При этом d основание 2d + 6 равно "+value+". Сравни его с 16.","Отрезок d верен. Сравни d² + h² = "+value+" с 13².","Высота верна. Сравни 2S = "+value+" с произведением высоты на сумму оснований."][i];
        case "n25-c-incircle":return ["При этой площади 2S = "+value+". Сравни с произведением 14 · 12.","Площадь верна. Сравни 2p = "+value+" с суммой 13 + 14 + 15.","Площадь и полупериметр верны. Сравни pr = "+value+" с найденной площадью."][i];
        case "n25-c-vertex":return ["При этих координатах AB² = "+value+". Сравни x² + h² с 13².","Длина AB верна. Сравни AC² = "+value+" с 15². Горизонтальный отрезок равен 14 − x.","Обе стороны верны. Сравни 2S = "+value+" с произведением 14h."][i];
        case "n5-c-road-schedule":return "Получилось "+value+" мин от 9 часов до прибытия. На сколько минут нужно сократить ожидание до выхода или остановку, чтобы уложиться в 90 мин?";
        case "n18-c-area-perimeter-counterexample":return i===3?"Площадь подходит, но периметр "+value+" должен быть меньше 20. Сблизь длины сторон.":"Получилась площадь "+value+". По условию нужно больше 16. Попробуй увеличить меньшую сторону.";
      }
    }
    if(id==="retry-n15-q-isosceles"){
      if(s.selected.includes(0)||s.selected.includes(4))return "Так будет в равностороннем треугольнике. Есть ли в условии равенство третьей стороны двум другим?";
      if(s.selected.includes(2))return "Угол B может быть прямым. Сохранится ли равенство сторон, если угол B станет острым?";
      return s.selected.includes(1)?"Равенство углов отмечено верно. Что делает биссектриса из B с основанием AC?":"Какие углы лежат напротив равных сторон AB и BC?";
    }
    if(t.type==="choice"){
      var choice=s.selected[0];
      switch(id){
        case "retry-n1-q-road-signs":return "Отрезок "+(choice===0?"BC":"AC")+" показан пунктиром. Сравни его с обозначением шоссе.";
        case "retry-n24-q-given":return ["Условие не требует равенства боковых сторон. Серединой какого отрезка служит P?","Ты выбрал свойство биссектрисы. Какое свойство точки P даёт медиана?","Проверь, лежат ли оба выбранных отрезка на стороне MK."][choice];
        case "exp-n15-right-entry":return [
          "Напротив A лежит BC длины 5. Какая сторона должна оказаться самой длинной в прямоугольном треугольнике?",
          "Напротив B лежит AC длины 12. Найди вершину напротив самой длинной стороны.",null,
          "Проверь предположение об отсутствии прямого угла. Сравни 5² + 12² с 13²."
        ][choice];
        case "n15-c-outside-height":return [null,
          "В 6 · 5 / 2 вместо высоты взята AC. Проверь по угольнику, какой отрезок перпендикулярен AB.",
          "24 см² — площадь прямоугольника 6 на 4. Какую часть этой площади имеет треугольник?",
          "30 — произведение AB и AC. Сначала найди на чертеже перпендикуляр из C к прямой AB."
        ][choice];
        case "n17-c-side-not-height":return [null,
          "5 см — боковая сторона BC. Найди расстояние между параллельными основаниями по перпендикуляру.",
          "8 · 3 даёт площадь параллелограмма. Как учесть и второе основание 4 см?",
          "8 и 4 — оба основания. Найди, какое расстояние между ними пропущено в этой записи."
        ][choice];
        case "n18-c-scale-debug":return [null,
          "Сумма 3 и 4 измеряет путь по катетам. Какой отрезок ученик нашёл с помощью квадратов?",
          "5 — число клеточных единиц. Сколько сантиметров приходится на каждую?",
          "Известны оба катета в клетках. Как перевести найденную гипотенузу в сантиметры?"
        ][choice];
        case "n19-c-picture-vs-condition":return choice===3?"Засечки стоят только на AB и AC. Есть ли условие для BC?":"Такой угол при A возможен. Проверь, сохранится ли AB = AC при угле A, равном 80°.";
        case "n24-x-congruence":return [null,
          "Общая сторона даёт одну пару равных сторон. Найди ещё две пары по засечкам.",
          "В произвольном прямоугольнике диагональ может не делить угол пополам. Сравни три стороны ABC и ADC.",
          "Одной пары AB = AD недостаточно. Как использовать равенство CB = CD и общую AC?"
        ][choice];
        case "n24-x-parallel":return [null,
          "Оба угла при A. Где секущая AC пересекает второе основание BC?",
          "В выбранных углах нет луча вдоль AC. Найди два угла с этой стороной.",
          "Угол ADC образован без AC. Найди на основании BC угол с лучом CA."
        ][choice];
        case "retry-n24-q-circle":return choice===0?"Точка E на дуге AB без C. Какую другую дугу высекают лучи EA и EB?":"Проверь концы дуги выбранного угла. Нужны лучи к A и B.";
      }
    }
    if(t.type==="order"){
      var j=t.answer.findIndex(function(item,k){return s.order[k]!==item;});
      if(id==="n24-c-proof-order")return [
        "Первый вывод пока без основания. Какое равенство следует из определения середины BC?",
        "Равенство BD = DC получено. В каком шаге оно используется для сравнения треугольников?",
        "Равенство треугольников уже доказано. Какие два угла при D можно теперь сравнить?"
      ][j];
      if(id==="exp-n17-trapezoid-creative")return [
        "Вычисления опережают построение. Из какой фигуры берётся общая высота 3?",
        "Параллелограмм уже получен. Как составить его основание AE из двух отрезков?",
        "Основание известно. Найди площадь целого, прежде чем делить его пополам."
      ][j];
    }
    if(t.type==="match"){
      var row=t.pairs.findIndex(function(p,i){return s.matches[i]!==p.right;});
      if(id==="n24-c-reasons")return "Проверь строку «"+t.pairs[row].left+"». "+[
        "Какое свойство противоположных сторон даёт это равенство?",
        "Чем являются AB и CD по отношению к секущей AC?",
        "Изменяется ли длина отрезка при чтении обозначения с другого конца?",
        "Установлены две пары равных сторон и углы между ними. Какой признак подходит?",
        "Равенство двух треугольников уже доказано. Сопоставь в них вершины C и A."
      ][row];
      if(id==="exp-n19-converse-creative")return "Проверь утверждение "+(row+1)+". "+[
        "В одной окружности радиусы равны. Какой признак равенства треугольников применим при равных хордах?",
        "Радиусы одинаковы, равны и углы между ними. Сравни третьи стороны треугольников.",
        "На рисунке равны оба угла. Совпадают ли длины хорд при разных радиусах?",
        "Пусть равные хорды в двух окружностях имеют длину 4. В одной это диаметр, в другой — нет. Сравни центральные углы."
      ][row];
    }
    if(t.type==="number"||t.type==="tiltArea"){
      var x=evaluate(s.answer);
      switch(id){
        case "retry-n1-q-apartment-plan":return "Помещение "+fmt(x)+" не подходит. Проверь, кто находится прямо под комнатой 2 и слева от комнаты 3.";
        case "retry-n3-q-grid-diagonal":return close(x,10)?"Это длина AB в клетках. Сколько метров получится при масштабе 400 м на клетку?":"Проверь единицы длины. В одном километре 1000 метров, а в одной клетке 400 метров.";
        case "exp-n15-right-exit":return "Ответ нужен в градусах. Проверь, получится ли для сторон 7, 24 и 25 равенство из обратной теоремы Пифагора.";
        case "exp-n15-area-entry":case "exp-n15-area-exit":
          if(close(2*x,t.answer))return "Это площадь одной доли. Сколько таких долей приходится на "+(id.endsWith("entry")?"BD":"DC")+"?";
          if(close(2*x,3*t.answer))return "Столько приходится на три доли. Какая из частей лежит на основании длиной в две доли?";
          break;
        case "exp-n16-center-entry":return "При x = "+fmt(x)+" сравни расстояния по горизонтали до 0 и 6. Они должны быть равны.";
        case "exp-n16-center-exit":return "При y = "+fmt(x)+" сравни расстояния по вертикали до 1 и 5. Они должны быть равны.";
        case "exp-n16-tangents-entry":if(close(x,8))return "Получилась сумма AF и AE. Сравни их длины по засечкам.";break;
        case "exp-n16-tangents-exit":if(close(x,14))return "Получилась сумма BF и BD. Как найти только BF по двум одинаковым отрезкам?";break;
        case "exp-n17-vertex-entry":return "При этой абсциссе сумма для BD равна "+fmt(4+x)+". Сравни с суммой для AC.";
        case "exp-n17-vertex-exit":return "При этой ординате сумма для BD равна "+fmt(x-1)+". Сравни с суммой для AC.";
        case "exp-n17-trapezoid-entry":case "exp-n17-trapezoid-exit":
          if(close(x,2*t.answer))return "Столько занимает параллелограмм из двух одинаковых трапеций. Какая часть приходится на одну?";
          if(close(4*x,t.answer))return "Это полусумма оснований. Как учесть высоту 4 см?";
          break;
        case "n17-c-tilt-area":if(close(x,20))return "20 — половина произведения основания на высоту. Найди площадь всего параллелограмма.";break;
        case "exp-n18-complement-entry":case "exp-n18-complement-exit":
          var rectangle=id.endsWith("entry")?12:25;
          if(close(x,rectangle))return "Это площадь всего прямоугольника. Какие три треугольника остались снаружи ABC?";
          if(close(x,rectangle-t.answer))return "Получилась площадь внешних частей. Как найти остаток внутри прямоугольника?";
          break;
        case "exp-n18-distance-entry":case "exp-n18-distance-exit":
          if(close(x,1.4*t.answer))return "Сумма катетов даёт длину пути по сетке. Сравни её с расстоянием по прямой AB.";
          if(close(x,t.answer*t.answer))return "Найден квадрат AB. Какой положительный корень ему соответствует?";
          break;
        case "n23-x-height":
          if(close(x,15))return "Ты нашёл гипотенузу AB. Как выразить высоту CH из AB · CH = 9 · 12?";
          if(close(x,54))return "54 см² — площадь. Как получить из неё высоту к гипотенузе?";
          break;
        case "retry-n23-q-similarity":if(close(x,8))return "Так получится при сравнении DB с AD. Как найти всю сторону AB большого треугольника?";break;
        case "n23-x-chord":
          if(close(x,8))return "Это длина AM. Сколько равных частей образуют хорду AB?";
          if(close(x,64))return "Это квадрат длины AM. Начни с извлечения корня.";
          break;
        case "retry-n23-q-tangent":
          if(close(x,8))return "Радиус OT найден. Как выразить AT² из OA² = OT² + AT²?";
          if(close(x,225))return "Это квадрат AT. Найди положительное значение длины.";
          break;
        case "retry-n25-q-bisector":if(close(x,7.5))return "Ты нашёл DC. Сопоставь BD с AB и DC с AC в отношении сторон.";break;
        case "n25-x-trapezoid":
          if(close(x,12))return "Высота найдена. На какую полусумму оснований её нужно умножить?";
          if(close(x,5))return "Это горизонтальный катет. Найди второй катет по гипотенузе 13 см.";
          break;
        case "n25-x-inradius":
          if(close(x,60))return "Это площадь S. На что нужно разделить её по формуле S = pr?";
          if(close(x,20))return "Это полупериметр p. Как получить r из S = pr?";
          if(close(x,1.5))return "Так получается при делении на весь периметр. Какой множитель обозначает p в S = pr?";
          break;
      }
    }
    return "";
  }
  // Called only for a complete but incorrect answer. Report one observable
  // difference. An extra selection takes priority over an omitted one.
  function mistakeQuestion(t,s){
    var rows=t.diagnostics||(window.OGE_MISTAKES||{})[t.id];
    if(!Array.isArray(rows)){
      if(t.familyId&&t.type==="choice")return window.OGE_SERIES_HELP?.mistake(t,s.selected[0],evaluate)||"";
      return "";
    }
    var row;
    if(t.type==="number"||t.type==="numberline"){
      var value=evaluate(s.answer);
      row=rows.find(function(d){return typeof d.value==="number"&&close(d.value,value);});
    }else if(t.type==="choice"||t.type==="multi"){
      var extra=t.options.findIndex(function(o,i){return !o.correct&&s.selected.includes(i);});
      var index=extra>=0?extra:t.options.findIndex(function(o,i){return o.correct&&!s.selected.includes(i);});
      row=rows.find(function(d){return d.option===index;});
    }else if(t.type==="match"){
      row=rows.find(function(d){return d.pair>=0&&t.pairs[d.pair]&&String(s.matches[d.pair])!==t.pairs[d.pair].right;});
    }else if(t.type==="order"){
      // If the order is wrong, some adjacent pair in the required order is inverted.
      row=rows.find(function(d){
        return s.order.indexOf(t.answer[d.before])>s.order.indexOf(t.answer[d.before+1]);
      });
    }
    return row?row.message:"";
  }
  function check(){
    refreshProgress();
    var t=task();if(!t)return;var s=ts(t),result;
    var sub=substitution(t);
    try{result=sub?sub.check(s.answer):checkTask(t,s);}catch(e){state.feedback={kind:"invalid",text:e.message,ok:false};render();return;}
    var alreadySolved=!!(progress[t.id]&&progress[t.id].successful>0);
    var fingerprint=answerFingerprint(s);
    if(!result.ok || s.successFingerprint!==fingerprint) record(t,result.ok);
    if(result.ok) s.successFingerprint=fingerprint;
    else {s.helpUsed=true;pauseAfterHelp(t);}
    recordReview(t,result.ok,alreadySolved);
    var message=result.ok?(t.explanation||"Получилось."):t.hint;
    var diagnostic=!result.ok&&(sub ?
      ((window.OGE_MISTAKES||{})[t.id]||[]).find(function(row){return row.value===result.value;})?.message :
      mistakeQuestion(t,s));
    if(diagnostic)message=diagnostic;
    if(diagnostic&&!sub&&!geometryTask(t))s.diagnosedAnswer=fingerprint;
    else delete s.diagnosedAnswer;
    if(s.diagnosedAnswer||sub||stepFor(t)){s.hint=false;s.revealed=false;}
    if(sub){
      delete s.subPoint;
      if(!result.ok){
        sub.begin(s,result.value);
        if(t.familyId)message="Значение y пока не совпало. Сверь одну строку своего решения.";
      }
    }
    if(t.type==="counterexample"&&result.details){
      var d=result.details[0];
      if(result.ok&&result.certified&&fmt(d.left)===fmt(d.right))message="Контрпример найден. При округлении разница не видна, но равенство нарушается. "+t.explanation;
      else message=result.ok?"Найден контрпример: слева "+fmt(d.left)+", справа "+fmt(d.right)+". "+t.explanation:"При этом значении равенство выполняется. Одно совпадение не доказывает общее правило. Попробуйте другое число.";
    }
    if(t.type==="counterexample"&&result.certified&&!result.details)message=(result.ok?"Контрпример найден. ":"При этом значении равенство выполняется. ")+(t.criterionExplanation||t.explanation);
    if(t.type==="build"&&result.details&&!result.ok){
      var wrong=result.details.find(function(d){return !d.ok;});
      if(wrong&&wrong.op==="eq")message="Получились разные значения: "+fmt(wrong.left)+" и "+fmt(wrong.right)+". "+t.hint;
    }
    if(t.type==="triangleGate"&&!result.ok)message="Три стороны должны образовать фигуру, которая не лежит на одной прямой. "+t.hint;
    if(t.type==="battle"&&result.signMismatch)message=(result.sumOK?"Сумма найдена верно. ":"")+(t.a+t.b===0?"Положительных и отрицательных единиц поровну: сумма равна нулю. Выберите ноль.":"Проверьте выбранный знак: он должен совпадать со знаком оставшихся единиц. Прогноз можно изменить после работы с парами.");
    if(geometryTask(t)){
      // Authored diagnostics on the four overview cards take precedence.
      if(!result.ok&&!diagnostic)message=geometryCorrection(t,s,result)||message;
      lastGeometryError=result.ok?null:{id:t.id,fingerprint:fingerprint,message:message};
    }
    state.feedback={kind:result.ok?"good":"bad",text:message,ok:result.ok};
    if(!result.ok&&t.id==="n11-q1"){
      var selected=t.options[s.selected[0]];
      if(selected&&selected.text===lineFormula(-1,-2)){
        state.feedback.comparison={k:-1,b:-2};
        state.feedback.text="Пунктиром показана выбранная прямая. Она убывает, когда x растёт. Как идёт сплошная прямая слева направо?";
      }else if(selected&&selected.text===lineFormula(1,2)){
        state.feedback.comparison={k:1,b:2};
        state.feedback.text="Пунктиром показана выбранная прямая. При x = 0 она пересекает ось y выше нуля. Где пересекает её сплошная прямая?";
      }
    }
    var linked=run()&&run().followUpFor;
    if(linked&&owns(state.taskStates,linked)&&run().fresh&&!alreadySolved&&result.ok&&!s.helpUsed)state.taskStates[linked].followUpDone=true;
    render();
  }
  root.addEventListener("click",function(e){
    var b=e.target.closest("button[data-action]");if(!b)return;var action=b.dataset.action,t=task(),s=t?ts(t):null,i=Number(b.dataset.index);
    if(action==="check"){check();return;}
    if(action==="step-sign"||action==="step-fraction"){
      var answer=root.querySelector(".step-input input");
      if(!answer)return;
      if(action==="step-sign"){
        answer.value=/^[−–-]/.test(answer.value)?answer.value.slice(1):"−"+answer.value;
        answer.setSelectionRange(answer.value.length,answer.value.length);
      }else{
        answer.setRangeText("/",answer.selectionStart,answer.selectionEnd,"end");
      }
      answer.dispatchEvent(new Event("input",{bubbles:true}));
      answer.focus();return;
    }
    if(action==="step-return"){
      var field=root.querySelector('#skill-answer, [data-action="option"], .match-row select, .order-row button:not(:disabled)');
      if(field){
        field.focus({preventScroll:true});
        if(field.scrollIntoView)field.scrollIntoView({block:"center"});
      }
      return;
    }
    if(action==="try-step"){
      if(!s||!s.hint||s.revealed||!stepFor(t)||(i!==0&&i!==1))return;
      s.stepChoice=i;
      // Opening help already recorded the hint. Never submit an intermediate
      // choice as a main attempt or overwrite the learner's own answer.
      render(true);return;
    }
    if(action.startsWith("sub-")&&t){
      var guide=substitution(t);if(!guide)return;
      if(action==="sub-minus"){
        var field=root.querySelector("#skill-answer");
        field.value=/^[−–-]/.test(field.value)?field.value.slice(1):"−"+field.value;
        field.dispatchEvent(new Event("input",{bubbles:true}));
        field.focus();return;
      }
      if(action==="sub-independent"){
        if(!hasCheckedAnswer(t,s))return;
        var source=run()&&run().followUpFor||t.id;
        openVariant("func-substitution",null,source,true);
        run().followUpFor=source;
        state.feedback=null;render();return;
      }
      guide.move(s,action.slice(4));
      state.feedback=null;
      render();
      var panel=root.querySelector(".sub-steps,.sub-coordinates");
      if(panel&&!panel.contains(document.activeElement))panel.focus({preventScroll:true});
      return;
    }
    if(action==="check-format"){checkExamFormat();return;}
    if(action==="route"){openRoute(b.dataset.route,b.dataset.fresh==="true");state.feedback=null;render();return;}
    if(action==="open-task"||action==="variant"){
      var origin=b.dataset.followUp;
      if(action==="variant"&&t&&b.closest(".task")){
        if((!run()&&state.mode==="quick")||(state.activeRun==="task:"+t.id&&topic().overviewTaskIds.includes(t.id)))origin=t.id;
        else if(run()&&run().followUpFor)origin=run().followUpFor;
      }
      if(origin&&action==="open-task"&&b.dataset.task==="retry-"+origin){
        // A completed replay starts with empty controls. Keep the guidance record in progress.
        var priorRun=state.runs["task:"+b.dataset.task];
        if(priorRun&&priorRun.cursor===1)delete state.taskStates[b.dataset.task];
      }
      if(action==="open-task")openTask(b.dataset.task,origin);else {
        var card=origin||(t&&b.closest(".task")?t.id:null);
        openVariant(b.dataset.family,null,card);
      }
      if(origin&&run())run().followUpFor=origin;
      state.feedback=null;render();return;
    }
    if(action==="review"){openVariant(b.dataset.family,state.reviews[b.dataset.family]);state.feedback=null;render();return;}
    if(action==="return"){returnContext();render();return;}
    if(action==="queue-review"){if(t)queueReview(t);render();return;}
    if(action==="skip-workshop"){
      if(run()&&t&&t.learningMode==="creative"){
        var skipped=run().skipped||(run().skipped=[]);
        if(!(progress[t.id]&&progress[t.id].successful>0)&&skipped.indexOf(t.id)<0)skipped.push(t.id);
        setIndex(index()+1);state.feedback=null;render();
      }
      return;
    }
    if(action==="prerequisite"){
      var targetTopic=topics.find(function(top){return top.skills.some(function(sk){return sk.id===b.dataset.skill;});});
      if(targetTopic){
        rememberContext();state.activeRun=null;state.topic=targetTopic.id;state.skill=b.dataset.skill;state.map=true;
        var chosen=targetTopic.creative.findIndex(function(q){return q.skillId===b.dataset.skill;});
        if(chosen>=0){state.mode="creative";state.creativeIndices[targetTopic.id]=chosen;}else state.mode="quick";
        state.feedback=null;render();
      }
      return;
    }
    if(action==="topic"){state.topic=b.dataset.topic;state.skill=null;state.map=false;state.activeRun=null;state.seriesPicker=false;}
    if(action==="mode"){state.mode=b.dataset.mode;state.activeRun=null;}
    if(action==="map"){state.map=!state.map;}
    if(action==="skill"){state.skill=b.dataset.skill;}
    if(action==="creative"||action==="open-creative"){if(run()||action==="open-creative")rememberContext();state.activeRun=null;state.mode="creative";state.creativeIndices[state.topic]=i;}
    if(action==="restart"){state.activeRun=null;state.indices[state.topic]=0;overview(topic()).forEach(function(q){delete state.taskStates[q.id];});}
    if(action==="next"){
      if(t&&t.step&&run()?.followUpFor&&state.backStack.length){returnContext();render();return;}
      if(!run()&&state.mode==="quick"&&s)s.overviewResult=s.helpUsed?"guided":"independent";
      if(!run()&&state.mode==="creative" && index()+1>=list().length)state.mode="quick";else setIndex(index()+1);
    }
    if(!s){state.feedback=null;render();return;}
    if(action==="hint"){
      s.hint=!s.hint;
      if(s.hint){
        noteHelp(t,false);
        var guided=substitution(t);
        if(stepFor(t))s.revealed=false;
        if(guided){
          if(!s.subStep)guided.begin(s);
          s.revealed=false;
        }
      }
    }
    if(action==="solution"){s.revealed=!s.revealed;if(s.revealed){noteHelp(t,true);if(substitution(t)||stepFor(t))s.hint=false;}}
    if(["option","probe","model","up","down","sign","cancel","partition","ball"].indexOf(action)>=0){s.examFeedback=null;s.formatSucceeded=false;}
    if(action==="option"){
      if(t.type==="choice")s.selected=[i];
      else{s.selected=s.selected.indexOf(i)>=0?s.selected.filter(function(v){return v!==i;}):s.selected.concat([i]);}
    }
    if(action==="probe"&&t.type==="experiment"){
      var value=Number(b.dataset.value);
      if(t.probeValues.indexOf(value)>=0&&s.probes.indexOf(value)<0)s.probes.push(value);
    }
    if(action==="model"&&t.type==="experiment")s.modelId=b.dataset.value;
    if(action==="up"||action==="down"){var j=i+(action==="up"?-1:1);if(j>=0&&j<s.order.length){var v=s.order[i];s.order[i]=s.order[j];s.order[j]=v;}}
    if(action==="sign")s.sign=b.dataset.value;
    if(action==="cancel")s.cancel=Math.min(Math.abs(t.a),Math.abs(t.b),s.cancel+1);
    if(action==="partition")s.partition=Number(b.dataset.value);
    if(action==="ball")s.red=s.red.indexOf(i)>=0?s.red.filter(function(v){return v!==i;}):s.red.concat([i]);
    state.feedback=null;render((action==="hint"&&s.hint)||(action==="solution"&&s.revealed));
  });
  root.addEventListener("input",function(e){
    var el=e.target,field=el.dataset.field,t=task();if(!field||!t)return;var s=ts(t);
    if(field==="exam-answer"){
      s.examAnswer=el.value;s.examFeedback=null;s.formatSucceeded=false;
      root.querySelectorAll(".format-feedback").forEach(function(n){n.remove();});saveSession();return;
    }
    if(s.examFeedback){s.examFeedback=null;s.formatSucceeded=false;root.querySelectorAll(".format-feedback").forEach(function(n){n.remove();});}
    clearAnswerFeedback();
    if(field==="answer")s.answer=el.value;
    if(field==="build")s.values[el.dataset.name]=el.value;
    if(field==="k"||field==="b"){
      s[field]=Number(el.value);
      var out=root.querySelector("#"+field+"-output");if(out)out.textContent=fmt(s[field]);
      var f=root.querySelector("#graph-formula");if(f)f.textContent=lineFormula(s.k,s.b);
    }
    if(field==="skew")s.skew=Number(el.value);
    if(["k","b","skew","answer","build"].indexOf(field)>=0)drawAll();
    saveSession();
  });
  root.addEventListener("change",function(e){
    var el=e.target,field=el.dataset.field;
    if(field==="topic"){state.topic=el.value;state.skill=null;state.map=false;state.feedback=null;state.activeRun=null;state.seriesPicker=false;render();}
    if(field==="match"&&task()){
      ts(task()).matches[el.dataset.index]=el.value;
      ts(task()).examFeedback=null;ts(task()).formatSucceeded=false;
      root.querySelectorAll(".format-feedback").forEach(function(n){n.remove();});
      clearAnswerFeedback();
      saveSession();
    }
  });
  root.addEventListener("keydown",function(e){if(e.key==="Enter"&&e.target.tagName==="INPUT"&&e.target.type==="text"){e.preventDefault();if(e.target.dataset.field==="exam-answer")checkExamFormat();else check();}});
  root.addEventListener("toggle",function(e){if(e.target.matches(".teacher"))state.teacher=e.target.open;if(e.target.matches(".series-picker"))state.seriesPicker=e.target.open;if(e.target.matches(".exam-format")&&task()){ts(task()).examOpen=e.target.open;saveSession();}},true);
  var resize=new ResizeObserver(function(){drawAll();});resize.observe(root);
  window.OGESkillLab=Object.assign(api,{state:state,progress:progress,render:render,task:task,taskState:ts,data:data,series:series,openRoute:openRoute,openTask:openTask,openVariant:openVariant,returnContext:returnContext});
  topics.forEach(function(t){state.indices[t.id]=0;state.creativeIndices[t.id]=0;});
  restoreSession();
  applyLocation();
  window.addEventListener("popstate",function(){applyLocation();render();});
  render();
}());
