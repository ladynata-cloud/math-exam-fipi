/* Chapter VII, § 3, point 62. The lesson owns persistence and the manual
   drawing board. Only a snapshot of the experiment is handed back here. */
(function (root) {
  'use strict';
  const ink='#102f3d', mint='#68e1ca', gold='#ffdf91', paper='#fffefa';
  const initial={a:5,b:6,c:7}, proofSides={a:15,b:13,c:14};
  const fmt=(n,d=3)=>String(Number(n.toFixed(d))).replace('.',',');
  const copy=x=>JSON.parse(JSON.stringify(x));
  const approx=(n,d=3)=>(Math.abs(n-Number(n.toFixed(d)))<1e-10?'= ':'≈ ')+fmt(n,d);

  // BC=a, CA=b, AB=c. The altitude calculation uses the two circle
  // equations only. In particular it cannot "agree" by reusing Heron's area.
  function model({a,b,c}){
    const p=(a+b+c)/2;
    const largest=Math.max(a,b,c);
    const gap=2*(p-largest);
    const factors=[p,p-a,p-b,p-c];
    const m={a,b,c,p,gap,factors,largest};
    if(gap<=0)return {...m,kind:gap===0?'flat':'impossible'};
    const x=(b*b+c*c-a*a)/(2*c);
    const h=Math.sqrt(Math.max(0,(b-x)*(b+x)));
    const product=factors.reduce((u,v)=>u*v,1);
    return {...m,kind:'triangle',x,h,product,area:Math.sqrt(product),check:c*h/2};
  }

  const text=(x,y,s,color=paper)=>`<text x="${x}" y="${y}" text-anchor="middle" fill="${color}" stroke="${ink}" stroke-width="5" paint-order="stroke" stroke-linejoin="round">${s}</text>`;
  const line=(x,y,X,Y,color,extra='')=>`<path d="M${x} ${y}L${X} ${Y}" stroke="${color}" fill="none" ${extra}/>`;
  const dot=(x,y,color,r=6)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" stroke="${ink}" stroke-width="2"/>`;
  const px=(v,k)=>220+k*(v.x-v.c/2);
  function frame(title,contents){
    return `<svg class="research-svg ah-svg" viewBox="0 0 440 272" role="img" aria-label="${title}">
      <defs><pattern id="ah-grid" width="32" height="32" x="12" y="9" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.55" fill="#699098"/></pattern>
        <pattern id="ah-stripes" width="11" height="11" patternTransform="rotate(32)" patternUnits="userSpaceOnUse">
          <rect width="11" height="11" fill="#185954"/><path d="M1 0V11" stroke="#38a191" stroke-width="2"/></pattern></defs>
      <rect width="440" height="272" fill="url(#ah-grid)"/>
      <g stroke-width="4" stroke-linecap="round" stroke-linejoin="round" font-family="Georgia,serif" font-size="25">${contents}</g></svg>`;
  }
  function limitPicture(m){
    // Put the two shorter rods end to end above the longest one. When the
    // inequality fails the gap is drawn to the same scale as all three rods.
    const {a,b,c,largest,gap}=m;
    const [left,right,L,M,R,lc,rc,base]=largest===c?[b,a,'A','C','B',mint,paper,gold]:
      largest===a?[c,b,'B','A','C',gold,mint,paper]:[a,c,'C','B','A',paper,gold,mint];
    const k=340/largest, u=50+k*left, v=390-k*right;
    let art=line(50,82,50,195,'#78a69f','stroke-width="2" stroke-dasharray="4 6"')+
      line(390,82,390,195,'#78a69f','stroke-width="2" stroke-dasharray="4 6"')+
      line(50,106,u,106,lc,'stroke-width="8"')+line(v,106,390,106,rc,'stroke-width="8"')+
      line(50,191,390,191,base,'stroke-width="8"')+
      text((50+u)/2,77,fmt(left),lc)+text((390+v)/2,77,fmt(right),rc)+
      text(220,230,fmt(largest),base)+text(50,230,L)+text(390,230,R);
    if(gap===0){
      art+=line(u,106,u,191,base,'stroke-width="2" stroke-dasharray="4 6"')+
        dot(u,106,base)+dot(u,191,paper)+text(u,164,M,base);
    }else{
      art+=line(u,106,v,106,'#ff985e','stroke-dasharray="3 7"')+
        dot(u,106,lc)+dot(v,106,rc)+text(220,156,'Зазор '+fmt(-gap)+' см','#ffbc8f');
    }
    const desc=gap===0?`Точки ${L}, ${M}, ${R} лежат на одной прямой.`:
      `Для соединения в точке ${M} не хватает ${fmt(-gap)} см.`;
    return frame(`${L}${M} = ${fmt(left)}, ${M}${R} = ${fmt(right)}, ${L}${R} = ${fmt(largest)} см. ${desc}`,art);
  }
  function picture(m,step=null){
    if(m.kind!=='triangle')return limitPicture(m);
    const proof=step!==null;
    const {a,b,c,x,h}=m;
    // Keep scale fixed during the 5,6,c experiment. For every other triple
    // fit the entire projection, including the foot of an exterior altitude.
    const k=a===5&&b===6?30:Math.min(324/(2*Math.max(c/2,Math.abs(x-c/2))),157/h);
    const A=220-c*k/2,B=220+c*k/2,X=px(m,k),Y=201-h*k;
    const rightA=Math.abs(x)<1e-9, rightB=Math.abs(x-c)<1e-9;
    const rightC=Math.abs(a*a+b*b-c*c)<1e-9;
    const accent='stroke-width="2.4" stroke-dasharray="6 6"';
    let art=line(22,201,418,201,'#72999d',accent);
    if(!proof&&a===5&&b===6&&c>7){
      const original=model(initial);
      art+=`<path d="M115 201L${px(original,k)} ${201-original.h*k}L325 201" fill="none" stroke="#95b5bd" ${accent}/>`;
    }
    if(!proof&&201-Y>78){
      // Small compass arcs through C. Both radii are actual side lengths.
      for(const [center,radius,color] of [[A,b*k,mint],[B,a*k,paper]]){
        const t=Math.atan2(Y-201,X-center), d=Math.min(.48,40/radius);
        const point=u=>[center+radius*Math.cos(u),201+radius*Math.sin(u)].join(' ');
        art+=`<path d="M${point(t-d)}A${radius} ${radius} 0 0 1 ${point(t+d)}" fill="none" stroke="${color}" stroke-width="2.2" opacity=".8"/>`;
      }
    }
    art+=`<polygon points="${A},201 ${X},${Y} ${B},201" fill="url(#ah-stripes)"/>`+
      line(A,201,X,Y,mint)+line(X,Y,B,201,paper)+line(A,201,B,201,gold,'stroke-width="6"');
    if(X<A||X>B)art+=line(X,201,X<A?A:B,201,gold,accent);
    if(!rightA&&!rightB)art+=line(X,201,X,Y,gold,accent);
    const w=Math.min(13,(201-Y)*.48,Math.max(Math.abs(X-A),Math.abs(B-X))*.52);
    art+=`<path data-right-angle="H" d="M${X} ${201-w}h${X<=220?w:-w}v${w}" stroke="${gold}" stroke-width="2.5" fill="none"/>`;
    if(rightC){
      const dx=(A-X)/(b*k),dy=(201-Y)/(b*k),r=Math.min(13,a*k*.4,b*k*.4);
      art+=`<path data-right-angle="C" d="M${X+dx*r} ${Y+dy*r}l${dy*r} ${-dx*r}l${-dx*r} ${-dy*r}" stroke="${paper}" stroke-width="2.6" fill="none"/>`;
    }
    art+=dot(A,201,mint)+dot(B,201,paper)+dot(X,Y,gold,Math.min(6,(201-Y)/3));
    if(201-Y<78)art+=text(220,34,'CH '+approx(h)+' см',gold);
    // Keep letters apart even for a very short base or a nearly flat figure.
    const labelA=A-18,labelB=B+18;
    art+=text(labelA,230,rightA?'A=H':'A')+text(labelB,230,rightB?'B=H':'B')+
      text(X,Y-16,'C',gold)+text(220,260,fmt(c),gold);
    if(!rightA&&!rightB){
      const labelH=X<A?Math.min(X,labelA-23):X>B?Math.max(X,labelB+23):X;
      art+=text(labelH,230,'H',gold);
    }
    if(X>A&&X<B&&201-Y>85){
      art+=text((A+X)/2-27,(201+Y)/2,fmt(b),mint)+text((B+X)/2+27,(201+Y)/2,fmt(a));
    }
    if(proof){
      art+=text(X+23,131,step>=2?'12':'h',gold)+text((A+X)/2+5,186,step>=2?'5':'x',gold);
    }
    const altitude=rightA||rightB?'H совпадает с '+(rightA?'A':'B')+'.':
      x<0||x>c?'H на продолжении AB.':'H на отрезке AB.';
    return frame(`Треугольник ABC. BC = ${fmt(a)}, CA = ${fmt(b)}, AB = ${fmt(c)} см. CH перпендикулярна AB. ${altitude}`,art);
  }

  const css=`<style>
  .ah-lab .as-measures{justify-content:space-around;gap:4px;flex-wrap:wrap;font-size:clamp(15px,1.42vw,18px)}
  .ah-lab .as-measures b{color:#fffefa}
  .ah-lab .as-measures span{color:#68e1ca}
  .ah-lab .research-controls{border:0;padding:0}
  .ah-lab .ah-set{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
  .ah-lab .ah-set button,.ah-lab .as-actions button{min-height:44px;font-size:15px;line-height:1.15;padding:6px 10px}
  .ah-lab .ah-set .as-play{flex:1;font-weight:700}
  .ah-lab .as-board .ah-set button{border:1px solid #a7f6e5;color:#fffefa;background:transparent}
  .ah-lab .as-board .ah-set .as-play{border-color:#ffdf91;background:#ffdf91;color:#102f3d}
  .ah-lab .as-board button:focus-visible{outline-color:white}
  .ah-lab .as-board .ah-set button:hover{background:#e2eee7;color:#102f3d}
  .ah-lab .as-sliders label{display:grid;grid-template-columns:58px 1fr 72px;gap:8px;align-items:center}
  .ah-lab .as-sliders output{font-variant-numeric:tabular-nums;text-align:right}
  .ah-lab .as-sliders input[type=range]{min-height:44px;min-width:0}
  .ah-lab .as-sliders{margin-bottom:6px}
  .ah-lab .as-actions{margin-bottom:6px}
  .ah-lab .ah-set-caption{color:#a7f6e5;font-size:15px;text-align:center;margin:0}
  .ah-lab .research-readout{font-variant-numeric:tabular-nums}
  .ah-lab .research-readout p,.ah-lab .research-feedback{line-height:1.38}
  .ah-lab .ah-p,.ah-idea .ah-p{font:400 1.15rem/1.35 Georgia,serif}
  .ah-lab .as-equation{display:block;font-size:1.35rem}
  .ah-lab .ah-cross{color:#075b54;min-height:44px;font-size:.95rem;background:none;text-decoration:underline;border:none;padding:6px 0}
  .ah-lab .ah-check{margin-top:0}
  .ah-lab .as-caption strong{display:block;color:#ffdf91;font-weight:600}
  .ah-idea details summary{color:#086b61;cursor:pointer;min-height:44px;font-weight:bold;padding-block:10px}
  .ah-idea p{margin:8px 0}
  .ah-bars{display:grid;gap:10px;font-size:15px;font-variant-numeric:tabular-nums}
  .ah-bars>div{display:grid;grid-template-columns:100px 1fr;gap:8px;align-items:center}
  .ah-bars i{display:block;height:10px;border-radius:4px;background:#ffdf91}
  .ah-bars>div:first-child i{background:#68e1ca}
  .ah-lab:has(.research-controls:not([hidden])) .as-caption{min-height:2.7em;display:grid;align-content:center}
  @media(min-width:721px){
    .ah-lab:has(.research-controls:not([hidden])) .as-board{justify-content:flex-start;padding-top:32px}
    .area-unit #lesson .ah-lab:has(.research-controls:not([hidden])) .as-work h2{font-size:clamp(28px,2.4vw,36px);margin:8px 0}
    .ah-lab:has(.research-controls:not([hidden])) .as-work{padding:22px}
  }
  @media(max-width:720px){
    .area-unit .ah-lab .as-board{padding:9px}
    .area-unit .ah-lab .as-work h2{margin-block:4px}
    .ah-lab .ah-set{justify-content:center;gap:5px}
    .ah-lab .ah-set button{font-size:14px;padding-inline:8px}
    .ah-lab .ah-set .as-play{min-width:102px}
    .ah-lab .as-measures{font-size:15px}
    .ah-lab .as-lead{font-size:16px;line-height:1.32}
    .ah-lab .as-board .ah-set-caption{font-size:14px}
  }
  @media(max-width:720px) and (max-height:680px){
    .area-unit .ah-lab .as-lead{font-size:15px;line-height:1.24;margin-bottom:4px}
    .area-unit .ah-lab .research-predict label{font-size:0}
    .area-unit .ah-lab .research-predict select{min-height:44px;font-size:16px}
  }
  @media print{.ah-lab .ah-set,.ah-lab .ah-cross,.ah-lab .ah-set-caption{display:none!important}}
  </style>`;

  function caption(m){
    if(m.kind==='flat')return 'Три точки на одной прямой · высота равна нулю';
    if(m.kind==='impossible')return 'Два коротких звена не дотягиваются друг до друга';
    const pos=m.x<0||m.x>m.c?'H на продолжении AB':m.x===0?'H совпадает с A':m.x===m.c?'H совпадает с B':'CH ⟂ AB';
    if(m.a===5&&m.b===6&&m.c>7){
      return `Пунктиром показан исходный контур<strong>Было ≈ 14,697 → стало ${approx(m.area)} см²</strong>`;
    }
    return `${pos} · высота ${approx(m.h)} см`;
  }

  function result(m){
    const {a,b,c,p,factors,kind,gap,largest}=m;
    const sizes=[a,b,c].sort((x,y)=>x-y);
    const sum=fmt(sizes[0])+' + '+fmt(sizes[1]);
    if(kind==='impossible')return `<strong>${sum} &lt; ${fmt(largest)}. Треугольник не существует.</strong>
      <p>Самая длинная сторона больше суммы двух других на ${fmt(-gap)} см. Для треугольника выбери ${largest===a?'BC':largest===b?'CA':'AB'} больше ${fmt(sizes[1]-sizes[0])} см и меньше ${fmt(sizes[0]+sizes[1])} см.</p>`;
    if(kind==='flat')return `<strong>${sum} = ${fmt(largest)}. Треугольник выродился.</strong>
      <p>Площадь фигуры равна нулю. Здесь p = ${fmt(p)}, поэтому p − ${fmt(largest)} = 0. Немного уменьши самую длинную сторону.</p>`;
    return `<p>Полупериметр <b>p = (${fmt(a)} + ${fmt(b)} + ${fmt(c)}) / 2 = ${fmt(p)} см</b></p>
      <p class="ah-p">S² = p(p − a)(p − b)(p − c)<br>S² = ${factors.map(n=>fmt(n)).join(' · ')} ${approx(m.product,6)}</p>
      <strong class="as-equation">S ${approx(m.area)} см²</strong>
      <p>Из p вычитаем каждую сторону отдельно. ${a===5&&b===6?'Сейчас p − c = '+fmt(p-c)+' см.':''}</p>`;
  }
  function feedback(st,m){
    const prediction=st.prediction;
    if(!st.opened)return '';
    if(m.kind==='impossible')return 'Сравни длину нижнего звена с суммой двух верхних.';
    if(m.kind==='flat')return 'Проверь, можно ли соединить эти звенья иначе, чем на одной прямой.';
    if(m.a!==5||m.b!==6||m.c<10.9||m.c>11){
      return (prediction==='unsure'?'Проверь, что происходит с высотой.':
        'Твой прогноз · '+(prediction==='a'?'площадь стремится к нулю.':'площадь растёт без границы.'))+
      ' '+(m.a===5&&m.b===6&&m.c===7?'Выбери «Почти 11».':'');
    }
    return (prediction==='a'?'Прогноз подтвердился. ':prediction==='b'?'Сравни высоты на двух рисунках. ':'Сравни высоту с исходной. ')+
      'Когда AB приближается к 11 см снизу, высота и площадь стремятся к нулю.';
  }

  let pause=()=>{};
  function mount(host,id,saved,onChange){
    pause();
    const G=root.GeoInvestigations;
    const st=G.clean(id,saved),v=st.values;
    st.firstValues=G.clean(id,{values:st.firstValues}).values;
    const snapshot=()=>copy(st),emit=()=>onChange?.(snapshot());
    const inputs=G.controls[id].map(c=>{
      const side=c.label.split(' ').pop();
      // Retain every original half-centimetre value. AB also takes hundredths
      // so 10.99, 11 and 11.01 can be compared using the arrow keys.
      const step=c.key==='c'?0.01:c.step;
      return `<label>${c.key} · ${side}<input type="range" min="${c.min}" max="${c.max}" step="${step}" data-value="${c.key}" aria-label="${c.label}, см"><output data-number="${c.key}"></output></label>`;
    }).join('');
    host.innerHTML=css+`<section class="topic-investigation as-lab ah-lab" data-topic="heron">
      <div class="as-board">
        <div class="as-measures"></div><div class="research-figure"></div>
        <div class="as-caption"></div>
        <div class="ah-movie" hidden>
          <p class="ah-set-caption">Опыт с BC = 5 см и CA = 6 см · меняем AB</p>
          <div class="ah-set">
            <button type="button" class="as-rewind" aria-label="Вернуть AB к 7 см">7 см</button>
            <button type="button" class="as-play">Почти 11</button>
            <button type="button" class="as-example">11 см</button>
            <button type="button" class="ah-gap">12 см</button>
          </div>
        </div>
      </div>
      <div class="as-work">
        <div class="as-tag">Формула Герона · пункт 62</div>
        <h2>Что будет с площадью?</h2>
        <p class="as-lead">Стороны 5 и 6 см не меняем. Третью увеличим с 7 почти до 11 см.</p>
        <form class="research-predict">
          <label>Мой прогноз<select aria-label="Мой прогноз">
            <option value="">Выбери предположение</option>
            <option value="b">Растёт без границы</option><option value="a">Стремится к нулю</option>
            <option value="unsure">Пока не знаю</option>
          </select></label>
          <button type="submit" class="primary">Проверить опытом →</button>
        </form>
        <p class="research-feedback feedback" role="status"></p>
        <div class="research-controls" hidden>
          <div class="as-sliders">${inputs}</div>
          <div class="as-actions">
            <button type="button" class="ah-integer">Стороны 13, 14, 15</button>
            <button type="button" class="as-retry">Другой прогноз</button>
          </div>
          <div class="research-readout" aria-live="polite"></div>
          <button type="button" class="ah-cross" aria-expanded="false" aria-controls="ah-height">Сверить по высоте</button>
          <p id="ah-height" class="ah-check" hidden></p>
        </div>
      </div>
      <div class="as-notes" hidden>
        <p>Сравни 10,99 и 11 см. Затем выбери 12 см. В каком случае три звена ещё образуют треугольник?</p>
        <label for="observation">Что происходит с высотой и с разностью p − c?</label>
        <textarea rows="2" id="observation" maxlength="5000" placeholder="Моё наблюдение…"></textarea>
        <details class="research-conclusion">
          <summary>Сопоставить с объяснением</summary>
          <p>В опыте p − c = (11 − c) / 2. При c = 10,99 см эта разность равна 0,005 см. Один множитель под корнем становится всё меньше, остальные остаются ограниченными. Поэтому площадь стремится к нулю.</p>
          <p>У настоящего треугольника любая сторона меньше суммы двух остальных. При равенстве точки лежат на прямой. При c = 12 см звеньям не хватает 1 см, чтобы соединиться.</p>
        </details>
      </div>
    </section>`;
    const q=s=>host.querySelector(s), form=q('form'), select=q('select'), note=q('#observation');
    const play=q('.as-play'),cross=q('.ah-cross'),check=q('.ah-check');
    const response=q('.research-feedback'),read=q('.research-readout');
    let frameId=0, paused=false, checking=false;
    note.value=st.observation;
    select.value=st.prediction;
    function draw(){
      const m=model(v);
      q('.research-figure').innerHTML=picture(m);
      q('.research-figure').dataset.shape=m.kind;
      q('.as-measures').innerHTML=`<b>BC = ${fmt(v.a)}</b><span>CA = ${fmt(v.b)}</span>AB = ${fmt(v.c)}`;
      q('.as-caption').textContent='Длины в сантиметрах · CH ⟂ AB';
      if(!st.opened)return;
      q('.as-caption').innerHTML=caption(m);
      play.textContent=frameId?'Пауза':paused?'Продолжить':'Почти 11';
      if(!frameId)response.textContent=feedback(st,m);
      read.innerHTML=result(m);
      for(const {key} of G.controls[id]){
        const input=q(`[data-value="${key}"]`);
        input.value=v[key];
        input.setAttribute('aria-valuetext',fmt(v[key])+' см');
        q(`[data-number="${key}"]`).textContent=fmt(v[key])+' см';
      }
      cross.hidden=m.kind!=='triangle';
      check.hidden=cross.hidden||!checking;
      cross.setAttribute('aria-expanded',String(!check.hidden));
      cross.textContent=check.hidden?'Сверить по высоте':'Скрыть проверку';
      check.textContent=check.hidden?'':`CH ${approx(m.h)} см. По высоте S = AB · CH / 2 ${approx(m.check)} см². Оба способа дают одну площадь. При вычислении высоту не округляем.`;
    }
    function open(){
      q('.research-controls').hidden=q('.as-notes').hidden=q('.ah-movie').hidden=!st.opened;
      form.hidden=q('.as-lead').hidden=st.opened;
      q('h2').textContent=st.opened?'Три стороны дают площадь':'Что будет с площадью?';
      draw();
    }
    function stop(){
      if(frameId)root.cancelAnimationFrame(frameId);
      frameId=0;
      read.setAttribute('aria-live','polite');
    }
    function halt(){
      if(!frameId)return;
      stop();paused=true;draw();emit();
    }
    pause=halt;
    function set(next){
      Object.assign(v,next);
      if(Object.keys(v).some(k=>v[k]!==st.firstValues[k]))st.changed=true;
    }
    function change(next){
      stop();paused=false;set(next);draw();emit();
    }
    play.onclick=()=>{
      if(frameId){halt();return;}
      if(!root.matchMedia||root.matchMedia('(prefers-reduced-motion: reduce)').matches){
        change({...initial,c:10.99});return;
      }
      const start=paused?v.c:7;
      paused=false;
      const duration=2100*(10.99-start)/3.99;
      const begin=performance.now();
      read.setAttribute('aria-live','off');
      response.textContent='Следи за высотой CH.';
      function step(now){
        if(!host.isConnected){stop();return;}
        const t=duration<=0?1:Math.max(0,Math.min(1,(now-begin)/duration));
        if(t===1){change({...initial,c:10.99});return;}
        frameId=root.requestAnimationFrame(step);
        const c=Math.min(10.98,Math.round((start+(10.99-start)*(1-(1-t)**2))*100)/100);
        set({...initial,c});draw();
      }
      step(begin);
    };
    q('.as-rewind').onclick=()=>change(initial);
    q('.as-example').onclick=()=>change({...initial,c:11});
    q('.ah-gap').onclick=()=>change({...initial,c:12});
    q('.ah-integer').onclick=()=>change(proofSides);
    cross.onclick=()=>{checking=!checking;draw();};
    q('.as-retry').onclick=()=>{
      stop();paused=checking=false;
      Object.assign(v,initial);
      st.firstValues={...initial};st.changed=st.opened=false;
      st.prediction=select.value='';
      response.textContent='';
      open();emit();select.focus();
    };
    for(const {key} of G.controls[id])q(`[data-value="${key}"]`).oninput=e=>change({[key]:Number(e.target.value)});
    form.onsubmit=e=>{
      e.preventDefault();
      if(!select.value){
        response.textContent='Выбери прогноз или «Пока не знаю».';
        select.focus();return;
      }
      st.opened=true;st.prediction=select.value;st.firstValues={...v};
      open();emit();play.focus({preventScroll:true});
      const board=q('.as-board');
      if(board.getBoundingClientRect().top<0)board.scrollIntoView({block:'start'});
    };
    note.oninput=()=>{st.observation=note.value.slice(0,5000);emit();};
    open();
    return {getState:snapshot,destroy:halt};
  }

  function idea(host,st){
    const sample=model(root.GeoInvestigations.clean('heron',st?.research).values);
    const valid=sample.kind==='triangle', m=valid?sample:model(proofSides);
    const names=['p','p − a','p − b','p − c'];
    const bars=m.factors.map((n,i)=>`<div><span>${names[i]} = ${fmt(n)}</span>
      <i aria-hidden="true" style="width:${100*n/m.p}%"></i></div>`).join('');
    const start=valid?'':sample.kind==='flat'?'В опыте три вершины оказались на одной прямой. ':'В опыте звенья не соединились. ';
    host.innerHTML=css+`<div class="as-idea ah-idea">
      <div class="as-board"><div>${picture(m)}</div>
        <div class="ah-bars">${bars}</div>
      </div>
      <div>
        <h2>Откуда берутся четыре множителя?</h2>
        <p>${start}${valid?'Для этого треугольника':'Возьмём другой пример.'} a = BC = ${fmt(m.a)}, b = CA = ${fmt(m.b)}, c = AB = ${fmt(m.c)} см.</p>
        <p>Половина суммы сторон даёт первую полоску длины p. По очереди убери из неё длину каждой стороны. Останутся три другие полоски.</p>
        <p class="ah-p">p − c = (a + b − c) / 2 = ${fmt(m.p-m.c)} см</p>
        <p>Это половина запаса длины у сторон a и b по сравнению с c. Если c догонит их сумму, полоска исчезнет.</p>
        ${result(m)}
        <details><summary>Как получить формулу из теоремы Пифагора?</summary>
          <p>Пусть A имеет координату 0, а B — координату c на прямой AB. Обозначим координату H через x, а длину CH через h. Если H слева от A, то x отрицателен.</p>
          <p>По теореме Пифагора b² = x² + h² и a² = (c − x)² + h². Эти равенства сохраняются, когда H совпадает с A или B.</p>
          <p>Вычитая, получаем 2cx = b² + c² − a². Теперь заменим h² на b² − x² в выражении для квадрата площади.</p>
          <p class="ah-p">16S² = 4c²h² = (2bc)² − (b² + c² − a²)².</p>
          <p>Разность квадратов даёт два множителя. Разложим каждый ещё раз.</p>
          <p class="ah-p">(b + c)² − a² = 4p(p − a)</p>
          <p class="ah-p">a² − (b − c)² = 4(p − b)(p − c)</p>
          <p>Перемножь правые части и сократи 16. Площадь положительна, поэтому берём положительный корень.</p>
        </details>
      </div></div>`;
  }

  function proofFigure(step=0){
    const note=[
      'CH ⟂ AB. Слева катеты x и h. Как выразить длину HB через x?',
      'AH = x, HB = 14 − x. В обоих равенствах есть h². Вычти одно из другого.',
      'AH = 5, HB = 9, CH = 12. К какому основанию проведена эта высота?',
      'По высоте получилось 84. Проверь через полупериметр.',
      'По Герону и по высоте получено одно и то же значение площади.'
    ][Math.min(4,step)];
    return `<figure class="as-proof"><div>${picture(model(proofSides),step)}</div><figcaption>${note}</figcaption></figure>`;
  }
  root.AreaChapterLesson=Object.freeze({mount,idea,pause:()=>pause(),proofFigure});
  if(typeof module!=='undefined'&&module.exports)module.exports={model,picture,proofFigure};
})(typeof window!=='undefined'?window:globalThis);
