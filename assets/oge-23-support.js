/* Load after the inline OGE 23 task registry, before its DOMContentLoaded.
   The shared classroom uses its own controls and progress contract. */
(() => {
  'use strict';
  if (typeof SUBS==='undefined'||!SUBS.trapLeg||!SUBS.rhombAng||
      typeof GUIDE==='undefined'||typeof CONSTRUCT==='undefined'||
      window.OgeCourseSharedMode||window.MathExamLearning?.managed||
      document.documentElement.dataset.oge23Support) return;
  document.documentElement.dataset.oge23Support='1';

  const trap=SUBS.trapLeg, rhomb=SUBS.rhombAng;
  const radians=a=>a*Math.PI/180;
  // BC is free. Choose it so B, projection of A, C, projection of D
  // occur in this order for all six pairs of angles in the bank.
  function shape({al,be,CD}) {
    const h=CD*Math.sin(radians(be)),x=h/Math.tan(radians(al)),z=x+0.92*h;
    return {A:{x,y:0},B:{x:0,y:h},C:{x:z,y:h},D:{x:z-CD*Math.cos(radians(be)),y:0}};
  }
  function trapezoid(p,construction=false) {
    const {A,B,C,D}=shape(p),f=mkFig(410,272,38);
    f.poly([A,B,C,D],{fill:CO.bluefill,col:CO.ink,w:2.2});
    f.ang(B,C,A,{txt:p.al+'°',r:28,fs:16});
    if(!construction)f.ang(C,D,B,{txt:p.be+'°',r:23,fs:16});
    f.slbl(C,D,String(p.CD),{side:-1,off:18,fs:16});
    f.slbl(A,B,'?',{side:-1,off:18,col:CO.blue,fs:18});
    f.lbl(A,'A',{dx:-5,dy:15,fs:16});f.lbl(B,'B',{dx:-12,dy:-7,fs:16});
    f.lbl(C,'C',{dx:10,dy:-14,fs:16});f.lbl(D,'D',{dx:8,dy:14,fs:16});
    f.assert('Обе высоты внутри трапеции',B.x<A.x&&A.x<C.x&&C.x<D.x);
    f.nearAssert('∠B',V.angDeg(B,C,A),p.al,1e-6);
    f.nearAssert('∠C',V.angDeg(C,D,B),p.be,1e-6);
    f.nearAssert('Основания параллельны',(C.y-B.y)*(D.x-A.x)-(D.y-A.y)*(C.x-B.x),0,1e-6);
    f.nearAssert('CD',V.dist(C,D),p.CD,1e-6);
    f.nearAssert('AB',V.dist(A,B),trap.calc(p),1e-6);
    return f;
  }
  trap.fig=p=>trapezoid(p);
  trap.refWhy='Опусти из C перпендикуляр на AD. Чему равен угол при D, если сумма углов C и D равна 180°?';
  trap.sol=p=>[
    `Опустим CH ⟂ AD. Углы при C и D в сумме дают 180°. Поэтому ∠D = 180° − ${p.be}° = ${180-p.be}°. В △CHD высота CH = CD · sin D = ${p.CD} · sin ${180-p.be}°.`,
    `Опустим AK ⟂ BC. Между параллельными основаниями AK = CH. В △ABK получаем AK = AB · sin ${p.al}°.`,
    `AB = (${p.CD} · sin ${180-p.be}°) / sin ${p.al}° = <b>${trap.ansStr(p)}</b>.`
  ];
  const legSteps=GUIDE.trapLeg;
  GUIDE.trapLeg=p=>{
    const steps=legSteps(p),a=180-p.be,h=p.CD*Math.sin(radians(a));
    Object.assign(steps[0],{
      accept:v=>Number.isFinite(v)&&Math.abs(v-h)<=0.005000001,
      q:`Углы C и D при стороне CD в сумме дают 180°. Угол D равен 180° − ${p.be}° = ${a}°. Чему равна высота CH в △CHD? Можно округлить её до сотых.`,
      tip:`В △CHD отрезок CH лежит напротив угла D. Умножь гипотенузу ${p.CD} на sin ${a}°.`,
      ok:`CH = CD · sin D = ${p.CD} · sin ${a}°.`,
      res:'CH '+(isDec2(h)?'= ':'≈ ')+fmt(h)
    });
    Object.assign(steps[1],{
      q:`Проведи из A перпендикуляр AK к BC. Тогда AK = CH и AK = AB · sin ${p.al}°. Найди точную длину AB. Корень можно записать как 3√2 или 3sqrt(2).`,
      tip:`Возьми точное выражение для CH. Раздели ${p.CD} · sin ${a}° на sin ${p.al}°.`
    });
    return steps;
  };

  // Use the same points and fit as the initial figure. CH is only marked
  // perpendicular when its foot is on AD directly below C.
  CONSTRUCT.trapLeg=function(holder,p,onDone){
    const f=trapezoid(p,true),{B,C,D}=shape(p),pad=f.pad;
    const s=Math.min((f.W-2*pad)/D.x,(f.H-2*pad)/B.y);
    const x=(f.W-s*D.x)/2+s*C.x,y=(f.H-s*B.y)/2,base=f.H-y;
    holder.innerHTML=f.svg();
    const svg=holder.querySelector('svg');
    svg.style.cssText='touch-action:none;max-width:560px;width:100%;display:block;margin:auto';
    svg.setAttribute('aria-label','Проведи высоту из C к основанию AD.');
    function add(tag,props){
      const node=document.createElementNS(svg.namespaceURI,tag);
      for(const [k,val] of Object.entries(props))node.setAttribute(k,String(val));
      svg.append(node);return node;
    }
    const segment=add('line',{x1:x,y1:y,x2:x,y2:y,stroke:CO.blue,'stroke-width':2.7});
    const handle=add('circle',{cx:x,cy:y,r:11,fill:CO.blue,stroke:'#fff','stroke-width':2,
      cursor:'grab',tabindex:0,role:'button','aria-label':'Стрелками перемести конец высоты. Нажми Enter для проверки.'});
    // A transparent hit area keeps the blue point small without requiring
    // a precise touch on narrow screens. Keyboard events use the same handle.
    const hit=add('circle',{cx:x,cy:y,r:32,fill:'transparent',cursor:'grab','aria-hidden':'true'});
    const fb=el('div','fb');fb.setAttribute('role','status');holder.append(fb);
    let hx=x,hy=y,active=null,done=false;
    function draw(a,b){
      if(done)return;
      hx=Math.max(14,Math.min(f.W-14,a));hy=Math.max(14,Math.min(f.H-14,b));
      if(Math.abs(hy-base)<14)hy=base;
      if(hy===base&&Math.abs(hx-x)<14)hx=x;
      for(const item of [handle,hit]){item.setAttribute('cx',hx);item.setAttribute('cy',hy);}
      segment.setAttribute('x2',hx);segment.setAttribute('y2',hy);
    }
    function finish(){
      if(done)return;
      if(hx!==x||hy!==base){
        fb.className='fb warn';
        fb.textContent=hy!==base?'Конец высоты должен лежать на основании AD.':'Смести точку прямо под C. Как получить прямой угол с AD?';
        return;
      }
      done=true;handle.remove();hit.remove();
      segment.setAttribute('stroke',CO.ok);
      for(const d of [`M${x-11} ${y}v11h11`,`M${x} ${base-11}h11v11`])
        add('path',{d,fill:'none',stroke:CO.red,'stroke-width':2,'data-right-angle':1});
      add('text',{x,y:base+21,'font-size':16,'font-weight':700,'text-anchor':'middle',fill:CO.ink}).textContent='H';
      svg.setAttribute('aria-label','Проведена высота CH. Прямые углы отмечены при C и H.');
      fb.className='fb good';fb.textContent='CH перпендикулярна обоим основаниям. Найди на рисунке треугольник CHD.';
      if(onDone)onDone();
    }
    function move(e){
      if(active!==e.pointerId||done)return;
      const matrix=svg.getScreenCTM();
      if(matrix){const pos=new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse());draw(pos.x,pos.y);}
    }
    svg.addEventListener('pointerdown',e=>{
      if(done||![handle,hit].includes(e.target))return;
      if(active!==null)return;
      active=e.pointerId;handle.setPointerCapture(active);e.preventDefault();
    });
    handle.addEventListener('pointermove',move);
    handle.addEventListener('pointerup',e=>{
      if(active!==e.pointerId)return;
      move(e);active=null;finish();
    });
    handle.addEventListener('pointercancel',()=>{active=null;draw(x,y);});
    handle.addEventListener('keydown',e=>{
      const delta={ArrowUp:[0,-18],ArrowDown:[0,18],ArrowLeft:[-18,0],ArrowRight:[18,0]}[e.key];
      if(delta)draw(hx+delta[0],hy+delta[1]);
      else if(e.key==='Enter'||e.key===' ')finish();
      else return;
      e.preventDefault();
    });
    return {showAnswer(){draw(x,base);finish();},position:()=>[hx,hy],moveTo(a,b,check){draw(a,b);if(check)finish();}};
  };

  const originalRhomb=rhomb.fig;
  rhomb.fig=p=>{
    const f=originalRhomb.call(rhomb,p),[,B,C]=f.ops.find(o=>o.t==='poly').P;
    const O=f.ops.find(o=>o.t==='dot').p;
    const atB=f.ops.findIndex(o=>o.t==='ang'&&o.v===B);
    if(atB>=0){
      f.ops.splice(atB,1);
      f.rt(O,B,C,{col:CO.red});
    }
    return f;
  };
  rhomb.text=p=>`В ромбе <b>ABCD</b> диагональ AC равна <b>${p.D}</b>. Точка O пересечения диагоналей удалена от стороны AB на <b>${p.d}</b>. Найди <b>острый угол</b> ромба. Введи одно число в градусах.`;
  const rhombSolution=rhomb.sol;
  rhomb.sol=p=>[...rhombSolution.call(rhomb,p).slice(0,2),
    `Диагональ AC делит угол BAD пополам. Поэтому острый угол BAD равен 2 · ${fmt(rhomb.calc(p)/2)}° = <b>${fmt(rhomb.calc(p))}°</b>.`];
  rhomb.ansEqCustom=(v,p)=>ansEq(v,rhomb.calc(p));
  rhomb.traps=p=>[
    {v:rhomb.calc(p)/2,m:'Это угол OAH. Сколько таких углов составляют весь угол BAD?'},
    {v:90,m:'Прямой угол образуют диагонали. Какой угол ромба делит пополам диагональ AC?'},
    {v:180-rhomb.calc(p),m:'Получился тупой угол. Сколько градусов составляют вместе два соседних угла ромба?'}
  ];
  const rhombSteps=GUIDE.rhombAng;
  GUIDE.rhombAng=p=>{
    const steps=rhombSteps(p);
    steps[1].tip='Найди в таблице синусов отношение OH к AO. Какому острому углу оно соответствует?';
    Object.assign(steps[2],{
      accept:v=>rhomb.ansEqCustom(v,p),tip:'Вспомни, какая часть угла BAD получилась на предыдущем шаге.',
      ok:'Диагональ AC делит угол BAD пополам. Значит, острый угол вдвое больше угла OAH.',
      res:'∠BAD = '+fmt(rhomb.calc(p))+'°'
    });
    return steps;
  };
  RECOG.rhombAng.cue='Даны диагональ ромба и расстояние от центра до стороны. Требуется острый угол.';
  const display=ansDisplay;
  ansDisplay=(sub,p)=>sub==='rhombAng'?fmt(rhomb.calc(p))+'°':display(sub,p);
  SUBS.secKP1.refWhy='Вписанный четырёхугольник KBCP даёт ∠AKP = ∠ACB. Угол A общий, поэтому △AKP ∼ △ACB и AK / AC = KP / CB. Как выразить KP, если AC = k · BC?';
  SUBS.secKP2.refWhy='Точки K, B, C и P лежат на окружности. Поэтому ∠APK = ∠ABC. Угол A общий, следовательно, △APK ∼ △ABC и AP / AB = KP / BC. Подставь AB = m · BC и вырази KP.';

  // The native task announces changes before its positive journal writes.
  // Block only an undeserved positive record. Real mistakes still reach CP.
  if(CP.RO)return;
  const shownKey='mathExam.oge23.shownConditions.v1';
  const shown=new Set();
  function readShown() {
    try {
      const entries=JSON.parse(localStorage.getItem(shownKey)||'[]');
      if(Array.isArray(entries))for(const entry of entries.slice(-200)){
        if(typeof entry==='string'&&entry.length<=1000)shown.add(entry);
      }
      while(shown.size>200)shown.delete(shown.values().next().value);
    } catch {}
  }
  function markHelp(active) {
    active.help=true;
    readShown();
    const {condition}=active;
    shown.delete(condition);
    shown.add(condition);
    if(shown.size>200)shown.delete(shown.values().next().value);
    try {localStorage.setItem(shownKey,JSON.stringify([...shown]));} catch {}
  }
  let current=null;
  // Resume a personal archive entry before nextTask marks a different
  // question as seen. Never accept formulas, coordinates or scores from storage.
  if(window.MathExamFirstDraw && !window.MATHEXAM_BRIDGE_OFF && typeof nextTask==='function'){
    window.MathExam23Archive=()=>current?.mode==='train'&&current.task.fromArch?current.task.id:null;
    const choose=nextTask;
    const page=location.pathname;
    let first=true;
    nextTask=function(filter){
      if(first && !window.MATHEXAM_BRIDGE_OFF){
        first=false;
        try{
          const kind=performance.getEntriesByType('navigation')[0]?.type;
          const rows=JSON.parse(sessionStorage.getItem('mathexam.return.v1')||'[]');
          const row=rows.find(r=>r?.path===page && r.id==='oge:row:'+page)?.draft;
          if(['reload','back_forward'].includes(kind) && row?.route===location.search+location.hash){
            const it=archivePool(filter).find(a=>a.id===row.native?.entry);
            if(it)return {sub:it.sub,p:it.p,id:it.id,fromArch:true,justExhausted:false};
          }
        }catch{}
      }
      return choose(filter);
    };
  }
  const nativeBuild=buildTask,nativeGuide=buildGuided;
  function run(mount,task,mode) {
    const condition=task.sub+':'+SUBS[task.sub].text(task.p);
    if(mode!=='quiz')readShown();
    return {mount,task,mode,condition,help:false,miss:false,
      repeated:mode!=='quiz'&&shown.has(condition),wrongSteps:new Map()};
  }
  buildTask=function(mount,task,mode,onDone){
    current=run(mount,task,mode);
    const result=nativeBuild(mount,task,mode,onDone);
    const input=mount.querySelector('.ans-inp');
    if(input&&!isDec2(SUBS[task.sub].calc(task.p))){
      input.inputMode='text';input.placeholder=task.sub==='trapLeg'?'например, 3√2':'например, 60/13';
    }
    // The desktop engine focuses the answer eagerly. On a phone this
    // used to place the top half of the diagram outside the viewport.
    if(mode==='train'&&input&&matchMedia('(max-width:540px)').matches){
      const card=mount.querySelector('.card');
      requestAnimationFrame(()=>{
        if(!card?.isConnected||document.activeElement!==input||input.value)return;
        const question=card.querySelector('.q-text');
        if(question){
          question.tabIndex=-1;question.focus({preventScroll:true});
          card.scrollIntoView({block:'start'});
        }
      });
    }
    return result;
  };
  buildGuided=function(mount,task,onDone,options={}){
    const prior=current?.task===task?current:null;
    current=run(mount,task,'guided');
    if(prior?.help||options.initialShown)markHelp(current);
    current.miss=!!(prior?.miss||options.initialMissed);
    return nativeGuide(mount,task,onDone,{...options,initialShown:current.help,initialMissed:current.miss});
  };
  const assisted=sub=>current?.task.sub===sub&&current.mode!=='quiz'&&(current.help||current.miss||current.repeated);
  const solved=CP.solvedOne,log=CP.mlog,clean=recordClean,emit=ev;
  CP.solvedOne=sub=>{if(!assisted(sub))solved(sub);};
  CP.mlog=(sub,ok)=>{if(!ok||!assisted(sub))log(sub,ok);};
  recordClean=sub=>{if(!assisted(sub))clean(sub);};
  ev=function(event,data){
    if(current&&current.mode!=='quiz'&&data?.sub===current.task.sub){
      if(['hint','step_hint','construct_shown','gaveup'].includes(event))markHelp(current);
      if(['recog_wrong','opt_wrong'].includes(event)){
        current.miss=true;
        if(current.mode==='guided'){
          const step=event==='recog_wrong'?'method':data.step;
          const mistakes=(current.wrongSteps.get(step)||0)+1;
          current.wrongSteps.set(step,mistakes);
          if(mistakes===2)markHelp(current);
        }
      }
      if((event==='solved'||event==='solved_hint')&&assisted(data.sub)){
        const guided=current.mode==='guided';
        const status=current.mount.querySelector(guided?'.guide-done .gd-h':'.fb.good');
        if(status){
          const message=current.help?'Верно с помощью.':
            current.repeated?'Верно. Это условие уже разобрано.':'Верно, ошибка исправлена.';
          status.textContent=message+' Для самостоятельного зачёта реши другую задачу с первой попытки.';
        }
        event='solved_hint';
      }
    }
    return emit(event,data);
  };
  // Theory opened on a live step is also help. Opening a blank draft,
  // expanding the diagram or reading a completed step changes no score.
  document.addEventListener('toggle',e=>{
    const t=e.target;
    if(!t.open||!current||current.mode==='quiz'||!current.mount.contains(t))return;
    if(t.matches('.ocp-references details, .step:not(.done) details.ocp-step-reason'))markHelp(current);
  },true);
  const nativeTrain=renderTrain;
  renderTrain=function(main){
    nativeTrain(main);
    const note=document.querySelector('.pnote');
    if(note){
      note.querySelector('summary').textContent='Как учитывается решение';
      note.querySelector('div').textContent='В тренировке засчитывается решение с первой попытки без подсказок и показа решения. При работе по шагам это относится ко всем шагам, включая выбор приёма. После ошибки потренируйся и проверь себя на другой задаче. Ошибки остаются в журнале до трёх верных решений подряд.';
    }
  };
  const style=document.createElement('style');
  style.textContent=`@media(max-width:540px){
    .minimal-course .train-host .card>.q-text{margin-bottom:10px;line-height:1.45;font-size:18px}
    .minimal-course .train-host .card>.q-text:focus{outline:none}
    .minimal-course .train-host .card>.minimal-hint-toggle{margin:10px 0}
    .minimal-course .train-host .card>.ans-row{margin-top:10px}
    .minimal-course .train-host .card>.ocp-references details:not([open]){margin:4px 0}
    .minimal-course .train-host .ocp-primary-figure:has(.ocp-figure-zoom[aria-pressed=false]) .ocp-figure-note{display:none}
  }`;
  document.head.append(style);
  new MutationObserver(()=>{
    // Keep the full trainer's large, readable labels at first sight.
    // Its own zoom toggle switches between the large and full drawings.
    if(current?.mode!=='guided'||current.task.sub!=='trapLeg')return;
    for(const input of current.mount.querySelectorAll('.step:not(.done) .ans-inp')){
      input.inputMode='text';
    }
  }).observe(document.getElementById('main'),{subtree:true,childList:true});
})();
