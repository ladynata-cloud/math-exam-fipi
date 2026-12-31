/* The park is its own notebook. An answer never changes a grade or a proof. */
window.AreaPark = (function(){
  'use strict';
  const plans=[
    {base:14,left:13,right:15,x:5,y:12,bottom:7,short:1,top:84,low:84,
     proof:'Для треугольника p = 21 м. По формуле Герона S = √(21 · 8 · 7 · 6) = 84 м². Для проверки опусти высоту из C. Отрезки основания длиной 5 и 9 м дают одну высоту 12 м, так как 13² − 5² = 15² − 9² = 144.'},
    {base:12,left:10,right:10,x:6,y:8,bottom:6,short:0,top:48,low:72,
     proof:'В равнобедренном треугольнике высота из C делит AB пополам. Она равна √(10² − 6²) = 8 м. Площадь равна 12 · 8 : 2 = 48 м². По Герону получим √(16 · 6 · 6 · 4) = 48 м².'}
  ];
  const mint='#a7f6e5', gold='#ffdf91';
  const fmt=n=>String(n).replace('.',',');
  function picture(v,x=v.x,y=v.y,solved=false,preview=false){
    // One metre = 13 SVG units. H is the foot of D on AB, HB = 6.
    const a=150-v.base*6.5,b=300-a,c=a+x*13,t=212-y*13,d=b-78,e=a+v.short*13;
    const label=(X,Y,str,color='white')=>'<text x="'+X+'" y="'+Y+'" fill="'+color+'" text-anchor="middle">'+str+'</text>';
    const desc='Треугольник ABC над трапецией ABDE. AB и DE параллельны. DH перпендикулярна AB. Все размеры в метрах. '+
      'AB = '+v.base+', DE = '+v.bottom+', HB = 6, BD = 10. '+
      (solved?'Основание высоты из C в '+x+' м от A, высота '+y+' м.':'AC = '+v.left+', BC = '+v.right+'.');
    const k=preview?'avMini':'avBig';
    return `<svg viewBox="0 0 300 344" role="img" aria-label="${desc}">
      <defs>
        <pattern id="${k}Dots" width="13" height="13" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r=".95" fill="#c2f7ed" opacity=".23"/></pattern>
        <pattern id="${k}Hatch" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M0 8L8 0" stroke="${gold}" opacity=".24"/></pattern>
      </defs>
      <rect width="300" height="343" fill="url(#${k}Dots)"/>
      <g stroke-linejoin="round" stroke-width="${preview?4:2.4}" fill="none">
        <path d="M${a} 212L${c} ${t}L${b} 212Z" fill="#155861" stroke="${mint}"/>
        <path d="M${a} 212H${b}L${d} 316H${e}Z" stroke="${gold}" fill="#5b503b"/>
        <path d="M${a} 212H${b}L${d} 316H${e}Z" fill="url(#${k}Hatch)"/>
        <path d="M${a} 212H${b}" stroke="white" stroke-width="4"/>
        <path d="M${d} 212V316" stroke="white" stroke-dasharray="5 5"/>
        <path d="M${d+10} 212v10h-10M${d} 306h-10v10" stroke="white" stroke-width="1.7"/>
        ${v.short?'':`<path d="M${a} 222h10v-10M${a} 306h10v10" stroke="white" stroke-width="1.7"/>`}
        ${solved?`<path stroke="${mint}" stroke-dasharray="4 5" d="M20 ${t}H280M${c} ${t}V212"/>
          <path stroke="white" d="M${c} 202h10v10M${c+10} ${t}v10h-10" stroke-width="1.7"/>`:''}
        ${[[a,212],[b,212],[c,t],[d,316],[e,316]].map(([X,Y])=>`<circle cx="${X}" cy="${Y}" r="5" stroke="#102f3d" fill="white"/>`).join('')}
        ${solved&&x*(v.base-x)===y*y?`<path stroke="white" stroke-width="1.7" d="M${c-10} ${t+10}l10 10l10 -10"/>`:''}
        ${solved?`<circle cx="${c}" cy="${t}" r="8" fill="#fffefa" stroke="#086b61"/><circle data-drag-c="" cx="${c}" cy="${t}" r="25" fill="transparent" style="cursor:grab;touch-action:none"/>`:''}
      </g>
      ${preview?'':label(a-17,217,'A')+label(b+17,217,'B')+label(c,t-13,'C',mint)+
        label(d+13,323,'D',gold)+label(e-14,323,'E',gold)+label(d-14,235,'H')+
        label(b-38,236,6)+label(b-14,276,10,gold)+label((d+e)/2,338,v.bottom,gold)+
        (solved?label(c+(x>v.base/2?-17:17),(t+212)/2+5,y,mint)+label(d-15,276,8,gold):
          label((a+c)/2-19,(t+212)/2,v.left,mint)+label((b+c)/2+20,(t+212)/2,v.right,mint))}
    </svg>`;
  }
  const blank=()=>({choice:'',a:'',b:'',attempts:0,hints:0,checked:false,retry:false});
  function clean(o){
    if(!o||!['','top','low','tie'].includes(o.choice)||![o.a,o.b].every(s=>typeof s==='string'&&s.length<=16)||
      !Number.isSafeInteger(o.attempts)||o.attempts<0||![0,1,2].includes(o.hints))return blank();
    return {...blank(),choice:o.choice,a:o.a,b:o.b,attempts:o.attempts,hints:o.hints,checked:o.checked===true,retry:o.retry===true,
      x:Number.isInteger(o.x)?o.x:null,y:Number.isInteger(o.y)?o.y:null};
  }
  function value(s){
    const m=/^([0-9]+(?:[.,][0-9]+)?)(?:\s*\/\s*([1-9][0-9]*))?\s*(?:[мm](?:²|\^?2))?$/.exec(s.trim());
    return m?Number(m[1].replace(',','.'))/Number(m[2]||1):NaN;
  }
  const memory=new Map();
  function mount(host,demo){
    const q=selector=>host.querySelector(selector);
    const start=()=>({active:0,pages:[blank(),blank()]});
    const key='mx-area-park-v1';
    let state=start(),before=null,offline=false;
    function load(){
      if(demo)return;
      const pending=memory.get(key);
      try{
        before=localStorage.getItem(key);
        // An unsaved draft only belongs to the disk revision it was based on.
        if(pending && pending.before!==before)memory.delete(key);
        offline=memory.has(key);
        const saved=offline?pending.state:JSON.parse(before);
        state={active:saved?.active===1?1:0,pages:[0,1].map(i=>clean(saved?.pages?.[i]))};
      }catch(_){offline=true;state=pending?.state||start();if(pending)before=pending.before;}
    }
    load();
    function save(){
      if(demo)return;
      try{
        if(localStorage.getItem(key)!==before){
          memory.delete(key);
          load();draw();
          q('.av-status').textContent='В другой вкладке изменился план. Восстановлена последняя запись.';
          return;
        }
        const raw=JSON.stringify(state);
        localStorage.setItem(key,raw);
        before=raw;memory.delete(key);
        if(offline)q('.av-status').textContent='Работа сохранена в этом браузере.';
        offline=false;
      }catch(_){
        offline=true;
        memory.set(key,{before,state});
        q('.av-status').textContent='Работа останется только на этой странице. Запиши ответ в тетрадь.';
      }
    }
    function draw(){
      const i=state.active, v=plans[i], row=state.pages[i];
      const x=value(row.a),y=value(row.b);
      const good=row.checked && x===v.top && y===v.low;
      const names={top:'Север',low:'Юг',tie:'Поровну'};
      const hint=['','Найди DH в прямоугольном треугольнике HBD. На севере известны три стороны. Как получить площадь без высоты?',
        'DH² = 10² − 6². Для юга умножь DH на полусумму оснований. Для севера найди полупериметр p и вычисли √(p(p − AC)(p − AB)(p − BC)).'];
      const result=good?(row.retry?'Повтор.':row.hints?'С подсказкой.':row.attempts===1?'С первой попытки без подсказок.':'После исправления.'):'';
      const detail=v.top===v.low?'Дорожка делит парк поровну.':'Южный участок больше на '+(v.low-v.top)+' м².';
      host.innerHTML=`<div class="as-board"><div class="as-measures">AB = ${v.base} м <span>План ${i+1} из 2</span></div>
        <div class="av-plot">${picture(v,v.x,v.y,good)}</div><div class="as-caption">Север △ ABC · Юг ABDE<br>Все длины в метрах</div>
        <div class="av-bars" ${good?'':'hidden'}></div></div>
        <section class="av-park"><div class="as-tag">Финал главы VII</div>
        <h2 tabindex="-1">Парк на двоих</h2>
        <p ${good?'hidden':''}>Дорожка AB делит парк на два участка. AB ∥ DE, DH ⟂ AB.</p>
        <p>${row.choice?'Твой прогноз — '+names[row.choice].toLowerCase()+'.':'Кому досталось больше земли?'}</p>
        ${!row.choice?`<div class="av-choices">${Object.entries(names).map(([key,label])=>'<button data-guess="'+key+'">'+label+'</button>').join('')}</div>`:
          good?`<p class="av-mark" data-good="true">Площади верны. ${result} На исходном плане ${detail.charAt(0).toLowerCase()+detail.slice(1)}</p>
          <details><summary>Два решения для исходного плана</summary><p>${v.proof}</p><p>DH = √(10² − 6²) = 8 м. На юге S = (${v.base} + ${v.bottom}) · 8 : 2 = ${v.low} м².</p></details>
          <h3>Как сохранить равновесие?</h3><p>Перетащи точку C или используй ползунки. Какое движение меняет площадь?</p>
          <label>От A до основания высоты <output></output><input class="av-x" type="range" min="2" max="${v.base-2}" value="${v.x}"></label>
          <label>Высота севера <output></output><input class="av-y" type="range" min="3" max="14" value="${v.y}"></label>
          <p role="status" class="av-balance"></p><button class="av-back">Вернуть исходный план</button>`:
          `<form><label>Север, м²<input class="av-a" maxlength="16" inputmode="decimal" autocomplete="off"></label>
            <label>Юг, м²<input class="av-b" maxlength="16" inputmode="decimal" autocomplete="off"></label>
            <button class="primary">Проверить площади</button><button class="av-hint" type="button">${!row.hints?'Подсказка':row.hints===1?'Ещё подсказка':'К подсказке'}</button>
          </form><p role="status" class="av-mark"></p><p class="av-help">${hint[row.hints]}</p>`}
        <div class="av-modes"><button class="av-switch">${i?'Первый план':'Другой план'} →</button>
        ${row.choice?'<button class="av-reset">Сначала</button>':''}</div>
        <p class="av-note av-status" role="status">${demo?'Показ без сохранения.':offline?'Работа останется только на этой странице.':'Черновик хранится в этом браузере. Обоснование проверь с учителем.'}</p></section>`;
      function rerender(selector){
        draw();save();
        q(selector)?.focus({preventScroll:true});
        if(selector==='h2')host.scrollIntoView?.({block:'start'});
        else q(selector)?.scrollIntoView?.({block:'nearest'});
      }
      q('.av-switch').onclick=()=>{state.active=1-i;rerender('h2');};
      host.querySelectorAll('[data-guess]').forEach(b=>b.onclick=()=>{row.choice=b.dataset.guess;rerender('.av-a');});
      if(!row.choice)return;
      q('.av-reset').onclick=()=>{state.pages[i]={...blank(),retry:true};rerender('[data-guess]');};
      if(!good){
        const a=q('.av-a'),b=q('.av-b');
        a.value=row.a;b.value=row.b;
        function feedback(){
          const m=q('.av-mark');
          if(!row.checked){m.textContent='';return;}
          const a=value(row.a),b=value(row.b);
          m.textContent=![a,b].every(Number.isFinite)?'Нужны две площади. Впиши числа в м².':
            b===5*(v.base+v.bottom)?'10 м — наклонная сторона BD. Какая линия перпендикулярна AB?':
            b===v.low*2?'Вспомни, сколько одинаковых трапеций образуют параллелограмм.':
            a===(v.base+v.left+v.right)/2?'На севере ты нашёл полупериметр в метрах. Какие множители ещё нужны для площади?':
            a===2*v.top?'На севере проверь множитель ½ в формуле площади треугольника.':
            a===v.top?'Север верно. Проверь высоту и полусумму оснований на юге.':
            b===v.low?'Юг верно. Проверь вычисление площади по трём сторонам.':'Проверь север по трём сторонам, а юг по двум основаниям и высоте.';
        }
        feedback();
        q('form').oninput=()=>{row.a=a.value;row.b=b.value;row.checked=false;feedback();save();};
        q('form').onsubmit=event=>{
          event.preventDefault();row.checked=true;
          const valid=[value(row.a),value(row.b)].every(Number.isFinite);
          if(valid)row.attempts++;
          if(value(row.a)===v.top&&value(row.b)===v.low)rerender('h2');
          else{feedback();save();}
        };
        q('.av-hint').onclick=()=>{
          if(row.hints===2){q('.av-help').scrollIntoView({block:'nearest'});return;}
          row.hints++;rerender('.av-hint');
        };
      }else{
        const X=q('.av-x'),Y=q('.av-y');
        if(row.x>=2&&row.x<=v.base-2)X.value=row.x;
        if(row.y>=3&&row.y<=14)Y.value=row.y;
        const plot=q('.av-plot');
        function move(persist=true){
          const x=Number(X.value),y=Number(Y.value),s=v.base*y/2;
          X.previousElementSibling.textContent=x+' м';Y.previousElementSibling.textContent=y+' м';
          q('.av-plot').innerHTML=picture(v,x,y,true);
          q('.av-bars').innerHTML=[s,v.low].map((m,j)=>'<div><i style="width:'+m*.58+'%"></i>'+(j?'Юг ':'Север ')+fmt(m)+' м²</div>').join('');
          q('.av-balance').textContent=(s===v.low?'Поровну.':s>v.low?'Больше на севере.':'Больше на юге.')+
            ' Север занимает '+v.base+' × '+y+' : 2 = '+fmt(s)+' м². '+(s===v.low?'Сохрани высоту и проверь другие положения C.':'Подбери высоту для равенства.');
          if(persist){
            row.x=x;row.y=y;save();
          }
        }
        function drag(event){
          if(!plot.hasPointerCapture(event.pointerId))return;
          const svg=plot.firstElementChild;
          const p=new DOMPoint(event.clientX,event.clientY).matrixTransform(svg.getScreenCTM().inverse());
          X.value=Math.round((p.x-150)/13+v.base/2);
          Y.value=Math.round((212-p.y)/13);
          if(+X.value!==row.x||+Y.value!==row.y)move();
        }
        plot.onpointerdown=event=>{
          if(event.button!==0||!event.isPrimary||!event.target.hasAttribute('data-drag-c'))return;
          plot.setPointerCapture(event.pointerId);
        };
        plot.onpointermove=drag;
        X.oninput=Y.oninput=()=>move();
        q('.av-back').onclick=()=>{X.value=v.x;Y.value=v.y;move();};
        move(false);
      }
    }
    draw();
  }
  return {preview:()=>picture(plans[0],5,12,false,true),mount};
})();
