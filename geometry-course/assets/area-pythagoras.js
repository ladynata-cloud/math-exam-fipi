/* Chapter VII, § 3, points 60–61. The course owns persistence and navigation.
   The two strips compare areas. The proof uses four congruent triangles. */
(function (root) {
  'use strict';
  const ink = '#102f3d', mint = '#62d7c3', gold = '#ffdf91', coral = '#ff925e', paper = '#fffefa';
  const fmt = n => String(Number(n.toFixed(4))).replace('.', ',');
  const short = n => String(Number(n.toFixed(2))).replace('.', ',');
  const exact = n => Math.abs(n - Number(n.toFixed(2))) < 1e-9;
  const number = n => (exact(n) ? '' : '≈') + short(n);
  const measure = n => (exact(n) ? '= ' : '≈ ') + short(n);
  const lerp = (a,b,t) => a.map((v,i) => v + t*(b[i]-v));
  const dist = (a,b) => Math.hypot(a[0]-b[0], a[1]-b[1]);
  const along = (o,p,r) => lerp(o,p,r/dist(o,p));

  // BC=a, CA=b, AB=c. The old sliders keep their original units and limits.
  // Rectangles with common width c have heights b²/c and a²/c respectively.
  function model(values) {
    const scene = root.GeoInvestigations.model('pythagoras',values);
    if (!scene.valid) return null;
    const {a,b,c} = scene.values;
    const sum = a*a + b*b, right = values.delta === 0;
    const area = right ? sum : c*c;
    const [triangle,base,bc,ca] = scene.polygons.map(names => names.map(n => scene.points[n]));
    const cut = b*b/c, end = sum/c;
    const strips = [[0,cut],[cut,end]].map(([u,v]) => [[0,-u],[c,-u],[c,-v],[0,-v]]);
    return {a,b,c,area,sum,right,triangle,base,bc,ca,strips,angle:scene.values.angleC};
  }

  // Construct an unfilled right-angle mark on the two actual incident rays.
  function rightAngle(o,p,q,name,size,color=ink) {
    const a=along(o,p,size), b=along(o,q,size), corner=a.map((v,i)=>v+b[i]-o[i]);
    return `<path data-right-angle="${name}" d="M${a}L${corner}L${b}" fill="none" stroke="${color}" stroke-width="2.1"/>`;
  }
  function poly(points,fill,stroke=paper,attrs='') {
    return `<polygon points="${points.map(p=>p.join(',')).join(' ')}" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round" ${attrs}/>`;
  }
  function label(x,y,text,color=ink,background='none',size=22) {
    return `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" fill="${color}" stroke="${background}" stroke-width="4" paint-order="stroke" font-size="${size}">${text}</text>`;
  }
  function svg(width,height,alt,content) {
    return `<svg class="research-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="${alt}" font-family="Georgia, serif" font-weight="600">${content}</svg>`;
  }
  function hatch(id) {
    return `<defs><pattern id="${id}-hatch" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(32)">
      <rect width="9" height="9" fill="${gold}"/><path d="M1 0V9" stroke="#b37c34" stroke-width="1.5" opacity=".55"/>
    </pattern></defs>`;
  }

  function drawing(m,t,showAngle,prefix) {
    const {a,b,c,ca,bc,base,area,triangle,strips}=m;
    // Include the complete excess strip even before it starts moving.
    const all=[...ca,...bc,...base,...strips[1]];
    const min=i=>Math.min(...all.map(p=>p[i])), max=i=>Math.max(...all.map(p=>p[i]));
    const k=Math.min(306/(max(0)-min(0)),244/(max(1)-min(1)));
    const pos=([x,y])=>[180+(x-(min(0)+max(0))/2)*k,138-(y-(min(1)+max(1))/2)*k];
    const [A,B,C]=triangle.map(pos);
    const hatchFill=`url(#${prefix}-hatch)`;
    let g=hatch(prefix)+`<defs><pattern id="${prefix}-grid" x="${A[0]}" y="${A[1]}" width="${k}" height="${k}" patternUnits="userSpaceOnUse">
      <circle cx="2" cy="2" r="1.4" fill="#62928f"/></pattern></defs>
      <rect width="360" height="276" fill="url(#${prefix}-grid)"/>`;
    g+=poly(ca.map(pos),mint)+poly(bc.map(pos),hatchFill);
    g+=poly(base.map(pos),t===1 && area>m.sum ? coral : '#244d59');
    if(t>0){
      for (const [j,strip] of strips.entries()){
        const [p,q,r,s]=strip;
        g+=poly([p,lerp(p,q,t),lerp(s,r,t),s].map(pos),j?hatchFill:mint,'none',`data-strip="${j}"`);
      }
      if(m.sum>area){
        const edge=base[3], last=strips[1][3];
        g+=poly([edge,[t*c,edge[1]],[t*c,last[1]],last].map(pos),coral,'none','fill-opacity=".85"');
      }
      g+=poly(base.map(pos),'none');
    }
    g+=poly([A,B,C],ink);
    for(const [name,square] of [['AC',ca],['BC',bc],['AB',base]]){
      const ps=square.map(pos);
      const size=Math.min(9,dist(ps[0],ps[1])*.16);
      for(const index of [2,3]){
        const bright=square===base && t<1 && (t===0||index===2);
        g+=rightAngle(ps[index],ps[(index+1)%4],ps[index-1],name+index,size,bright?paper:ink);
      }
    }
    if(showAngle && m.right)g+=rightAngle(C,A,B,'ACB',Math.min(11,k*Math.min(a,b)*.24),paper);
    else {
      const r=Math.min(19,k*Math.min(a,b)*.35);
      g+=`<path d="M${along(C,A,r)}A${r} ${r} 0 0 0 ${along(C,B,r)}" fill="none" stroke="${coral}" stroke-width="2.5"/>`;
    }
    // A small tilted square may not fit its area label. Give the value a
    // leader in the outside margin instead of shrinking the type.
    for(const [square,n,color,edge] of [[ca,b*b,mint,36],[bc,a*a,gold,324],[base,area,ink,314]]){
      const center=pos(lerp(square[0],square[2],.5));
      const text=number(n);
      const outside=(t>0&&square===base)||dist(square[0],square[1])*k<text.length*13+14;
      const x=outside?edge:center[0], y=outside&&square!==base?34:center[1];
      if(outside){
        const stop=lerp(center,[x,y],.92);
        g+=`<path d="M${center}L${stop}" fill="none" stroke="${paper}" stroke-width="1.8"/>`;
      }
      g+=label(x,y,text,outside||square===base?paper:ink,outside?ink:color);
    }
    // The space between the outer squares narrows as angle C grows.
    // Put the label on the bisector, clear of the two sloping edges.
    const inward=lerp(along(C,A,1),along(C,B,1),.5);
    const [cx,cy]=along(C,inward,-Math.max(23,14/dist(C,inward)));
    g+=label(A[0]-17,A[1]+17,'A',paper,ink)+label(B[0]+17,B[1]+17,'B',paper,ink)+label(cx,cy,'C',paper,ink);
    const alt=`Площади квадратов в см². На AC — ${number(b*b)}, на BC — ${number(a*a)}, на AB — ${number(area)}.`+
      (showAngle && m.right?' Угол ACB прямой.':'');
    return svg(360,276,alt,g);
  }

  function proofFigure(step=0) {
    // All four copies have the same orientation. The inner right angles
    // become available only after the learner justifies the first step.
    const outer=[[48,28],[272,28],[272,252],[48,252]];
    const inner=outer.map((p,i)=>lerp(p,outer[(i+1)%4],3/7));
    const prefix='ap-frame-'+step;
    let g=hatch(prefix)+poly(outer,'url(#'+prefix+'-hatch)');
    for(let i=0;i<4;i++){
      const p=outer[i], q=inner[i], r=inner[(i+3)%4];
      g+=poly([p,q,r],i%2?'#a1ebdd':mint,ink)+rightAngle(p,q,r,'corner-'+i,12);
    }
    g+=poly(outer,'none')+poly(inner,'none',ink);
    if(step>0)for(let i=0;i<4;i++)g+=rightAngle(inner[i],inner[(i+1)%4],inner[(i+3)%4],'inner-'+i,12);
    g+=label(96,14,'a',paper)+label(208,14,'b',paper)+label(31,92,'b',paper)+label(31,204,'a',paper);
    g+=label(82,77,'c')+label(160,140,step?'c²':'?',ink,gold,33);
    const captions=[
      'У внутренней фигуры четыре стороны длины c. Почему её углы прямые?',
      'При каждой вершине два острых угла вместе дают 90°. От развёрнутого угла остаётся 90°.',
      'В рамке четыре треугольника площадью ab/2 и квадрат площадью c².',
      'Площадь рамки равна a² + 2ab + b². Вместе треугольники занимают 2ab.',
      'После вычитания площадей четырёх треугольников остаётся c² = a² + b².'
    ];
    return `<figure class="as-proof" style="max-width:365px"><div>${svg(320,270,'Квадрат со стороной a + b и четыре одинаковых прямоугольных треугольника.',g)}</div><figcaption>${captions[Math.min(step,4)]}</figcaption></figure>`;
  }

  const style=`<style>
  .ap-lab .ap-values{display:flex;flex-wrap:wrap;justify-content:space-between;font-size:clamp(14px,1.35vw,19px);font-variant-numeric:tabular-nums;gap:4px}
  .ap-values b:first-child{color:#8ce5d5}
  .ap-values b:nth-child(2){color:#ffdf91}
  .ap-lab .as-caption{font-variant-numeric:tabular-nums}
  .ap-lab .as-film{margin:0}
  .ap-lab .as-film button,.ap-lab .as-actions button,.ap-test button{min-height:44px}
  .ap-lab .as-sliders{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:18px}
  .ap-lab .as-sliders label:first-child{grid-column:1/-1}
  .ap-lab .as-sliders input{width:100%;margin:0;height:40px;padding:0;cursor:ew-resize;accent-color:#086b61}
  .ap-lab .as-sliders output{font-weight:bold;font-variant-numeric:tabular-nums}
  .ap-lab .research-readout{margin:8px 0;padding:12px;background:#e6f4ec}
  .ap-lab .research-readout p{margin:4px 0 0}
  .ap-lab .as-equation{display:block;font-size:1.35rem}
  .ap-lab .as-lead{max-width:38ch}
  .ap-lab .research-figure{width:100%;align-self:center;max-width:445px}
  .ap-lab .research-figure svg,.ap-law svg{height:auto;max-height:none}
  .ap-lab .as-board{align-self:stretch}
  .ap-idea section{scroll-margin:20px}
  .ap-idea .as-rule{display:block;font-size:clamp(25px,2.4vw,32px);line-height:1.25;margin:10px 0}
  .ap-idea h3{margin:10px 0}
  .ap-idea p{margin:8px 0 12px}
  .ap-idea .as-board{padding:10px}
  .ap-law svg{width:100%;max-width:360px;align-self:center}
  .ap-idea .ap-rods{width:100%;align-self:center;max-width:392px}
  .ap-idea .ap-assemble{background:#ffdf91;color:#102f3d;align-self:center;min-height:44px;font-size:15px}
  .ap-idea .ap-assemble:focus-visible{outline-color:white}
  .ap-idea .ap-assemble:hover{background:#fff1b7}
  .ap-idea .ap-task{align-items:start}
  .ap-idea .ap-task .as-board{gap:6px}
  .ap-idea .ap-task h2{margin-top:0}
  .ap-test{padding:18px;background:#f8f6ed;border:1px solid #cbd9d1;border-radius:16px}
  .ap-test h3{margin-top:0}
  .ap-fields{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
  .ap-fields label{font-size:.87rem;font-weight:600;min-width:0;margin:0}
  .ap-fields input{margin:4px 0 0;width:100%;min-width:0;min-height:44px;font-size:1.15rem;line-height:1.1;font-weight:600;padding:6px 8px;text-align:center;background:#fff}
  .ap-test .as-actions{gap:6px;margin:12px 0 0}
  .ap-test .as-actions button{flex:auto}
  .ap-test button[aria-pressed=true]{background:#102f3d;color:#fff}
  .ap-idea .ap-verdict{padding:12px;border-left:4px solid #ff925e;background:#fffefa;margin-top:12px}
  .ap-idea .ap-verdict[data-state=right]{border-color:#086b61;background:#e6f4ec}
  .ap-idea .ap-verdict:empty{display:none}
  .ap-idea summary{font-weight:600;color:#076b61;padding:10px 0;cursor:pointer}
  .ap-idea .ap-more{min-height:44px;margin:0;padding:6px 0;text-decoration:underline;text-underline-offset:4px;color:#076b61;background:none;border:0}
  .ap-idea .ap-more:hover{color:#102f3d}
  @media(max-width:720px){
    .ap-lab .ap-values{font-size:clamp(14px,4.35vw,17px)}
    .ap-lab .as-film input{min-width:55px}
    .ap-lab .research-figure{max-width:278px}
    .ap-lab .as-board{gap:3px}
    .ap-lab .as-lead{line-height:1.32}
    .ap-lab .as-film button{font-size:14px}
    .ap-lab .as-sliders{column-gap:10px}
    .ap-test{padding:12px}
    .ap-idea .ap-law{margin-top:10px}
  }
  </style>`;

  let stop=()=>{};
  function pause(){stop();}

  function mount(host,id,saved,onChange){
    pause();
    const st=root.GeoInvestigations.clean(id,saved), v=st.values;
    const film=saved?.values?.film;
    v.film=st.opened?(Number.isInteger(film)&&film>=0&&film<=100?film:100):0;
    const controls=root.GeoInvestigations.controls[id];
    const sliders=['delta','b','a'].map(key=>{
      const c=controls.find(control=>control.key===key);
      const name={delta:'Длина AB',a:'BC',b:'AC'}[key];
      return `<label>${name} <output data-number="${key}"></output>
        <input type="range" min="${c.min}" max="${c.max}" step="${c.step}" data-value="${key}" aria-label="${name}, см"></label>`;
    }).join('');
    host.innerHTML=style+`<section class="topic-investigation as-lab ap-lab" data-topic="pythagoras">
      <div class="as-board">
        <div class="ap-values"></div>
        <div class="research-figure"></div>
        <div class="as-film" hidden>
          <button type="button" class="as-play"></button>
          <input type="range" min="0" max="100" step="1" value="0" aria-label="Заполнение квадрата на AB">
          <button type="button" class="as-rewind">В начало</button>
        </div>
        <div class="as-caption"></div>
      </div>
      <div class="as-work">
        <div class="as-tag">Пункты 60 и 61 · Пифагор</div>
        <h2>Угол без транспортира?</h2>
        <p class="as-lead">Площади квадратов на AC и BC в сумме дают площадь квадрата на AB. Какой угол C?</p>
        <form class="research-predict">
          <label>Мой прогноз
            <select aria-label="Мой прогноз">
              <option value="">Выбери предположение</option>
              <option value="b">Может быть любым</option>
              <option value="a">Прямой</option>
              <option value="unsure">Пока не знаю</option>
            </select>
          </label>
          <button type="submit" class="primary">Проверить опытом →</button>
        </form>
        <p class="research-feedback feedback" role="status"></p>
        <div class="research-controls" hidden>
          <div class="as-sliders">${sliders}</div>
          <div class="as-actions">
            <button type="button" class="as-example">Удлинить AB</button>
            <button type="button" class="ap-right">Угол 90°</button>
            <button type="button" class="as-retry">Другой прогноз</button>
          </div>
          <div class="research-readout" aria-live="polite"></div>
        </div>
      </div>
      <div class="as-notes" hidden>
        <p>Оставь AC и BC прежними. По очереди удлини и укороти AB. Что произойдёт с углом C и суммой двух площадей?</p>
        <label for="observation">Моё наблюдение</label>
        <textarea rows="2" id="observation" maxlength="5000" placeholder="Когда площади совпадают…"></textarea>
        <details class="research-conclusion">
          <summary>Сопоставить с объяснением</summary>
          <p>У полос ширина AB. Высоты равны AC² / AB и BC² / AB, поэтому каждая полоса занимает столько же места, сколько квадрат её цвета. Если полосы точно заполняют квадрат на AB, угол C прямой. Это обратная теорема Пифагора.</p>
          <p>При фиксированных AC и BC сумма их квадратов постоянна. Чем длиннее AB, тем больше угол C и тем больше площадь нижнего квадрата. Знак ≈ означает округление для показа. Общее доказательство разберём на следующих шагах.</p>
        </details>
      </div>
    </section>`;
    const q=s=>host.querySelector(s), form=q('form'), select=q('select'), note=q('#observation');
    const play=q('.as-play'), slider=q('.as-film input'), feedback=q('.research-feedback'), readout=q('.research-readout');
    const inputs=[...host.querySelectorAll('[data-value]')];
    select.value=st.prediction;
    note.value=st.observation;
    const snapshot=()=>JSON.parse(JSON.stringify(st));
    const emit=()=>onChange?.(snapshot());
    let frame=0;
    function draw(){
      const m=model(v), complete=v.film===100;
      q('.ap-values').innerHTML=`<b>AC ${measure(m.b)}</b><b>BC ${measure(m.a)}</b><b>AB ${measure(m.c)}</b>`;
      q('.research-figure').innerHTML=drawing(m,v.film/100,st.opened&&complete,'ap-lab');
      q('.as-caption').textContent=!v.film?'Длины в см · площади в см²':complete?
        '∠C '+measure(m.angle)+'° · '+(m.right?'точное заполнение':m.area>m.sum?'остался зазор':'полосы вышли за край'):
        'Заполнение · '+v.film+'%';
      slider.value=v.film;
      play.textContent=frame?'Пауза':complete?'Обратно':v.film?'Продолжить':'Заполнить';
      q('.as-example').textContent=v.delta>0?'Укоротить AB':'Удлинить AB';
      for(const input of inputs){
        const key=input.dataset.value;
        input.value=v[key];
        const shown=(key==='delta'?number(m.c):fmt(v[key]))+' см';
        q('[data-number="'+key+'"]').textContent=shown;
        input.setAttribute('aria-valuetext',key==='delta'?'AB '+measure(m.c)+' см':shown);
      }
    }
    function describe(){
      feedback.textContent='';
      if(!st.opened)return;
      if(v.film!==100||frame){
        readout.textContent='Заполни нижний квадрат двумя полосами. Площадь каждой равна площади квадрата того же цвета.';
        return;
      }
      const m=model(v);
      if(m.right)feedback.textContent=st.prediction==='a'?'Прогноз подтвердился.':st.prediction==='b'?'При равенстве площадей угол C всегда прямой.':'Сравни площади и угол C.';
      else feedback.textContent='Теперь сравни с прямым углом.';
      const sign=m.right?'=':m.area>m.sum?'&lt;':'&gt;';
      const question=m.right?'Угол C прямой. Измени только AB.':
        'Угол C уже не прямой. '+(m.area>m.sum?'Площадь зазора ':'Площадь избытка ')+measure(Math.abs(m.area-m.sum))+' см².';
      readout.innerHTML=`<strong class="as-equation">AC² + BC² ${sign} AB²</strong>
        <p>${fmt(m.b*m.b)} + ${fmt(m.a*m.a)} = ${fmt(m.sum)} см². AB² ${measure(m.area)} см².</p><p>${question}</p>`;
    }
    function display(){
      q('.research-controls').hidden=q('.as-film').hidden=q('.as-notes').hidden=!st.opened;
      form.hidden=q('.as-lead').hidden=st.opened;
      draw();describe();
    }
    function halt(){
      if(!frame)return;
      root.cancelAnimationFrame(frame);
      frame=0;draw();describe();emit();
    }
    stop=halt;
    function move(){
      if(frame){halt();return;}
      const start=v.film, end=start===100?0:100;
      const duration=root.matchMedia?.('(prefers-reduced-motion: reduce)').matches?0:Math.abs(end-start)*16;
      const begin=performance.now();
      function tick(now){
        if(!host.isConnected){frame=0;return;}
        const t=duration?Math.min(1,Math.max(0,(now-begin)/duration)):1;
        v.film=Math.round(start+(end-start)*t*t*(3-2*t));
        frame=t===1?0:root.requestAnimationFrame(tick);
        if(t===0||t===1)describe();
        draw();
        if(t===1)emit();
      }
      tick(begin);
    }
    function change(next){
      halt();Object.assign(v,next,{film:100});
      st.changed=st.changed||controls.some(c=>v[c.key]!==st.firstValues[c.key]);
      draw();describe();emit();
    }
    play.onclick=move;
    slider.oninput=()=>{const value=Number(slider.value);halt();v.film=value;draw();describe();emit();};
    q('.as-rewind').onclick=()=>{halt();v.film=0;draw();describe();emit();};
    for(const input of inputs)input.oninput=()=>change({[input.dataset.value]:Number(input.value)});
    q('.as-example').onclick=()=>change({delta:v.delta>0?-1:1});
    q('.ap-right').onclick=()=>change({delta:0});
    q('.as-retry').onclick=()=>{
      halt();
      st.prediction=select.value='';st.opened=st.changed=false;
      Object.assign(v,root.GeoInvestigations.defaults(id),{film:0});
      display();emit();select.focus();
    };
    form.onsubmit=event=>{
      event.preventDefault();
      if(!select.value){feedback.textContent='Сначала выбери прогноз или «Пока не знаю».';select.focus();return;}
      st.prediction=select.value;st.firstValues={...v};st.opened=true;
      display();emit();play.focus({preventScroll:true});move();
      if(q('.as-board').getBoundingClientRect().top<0)q('.as-board').scrollIntoView?.({block:'start'});
    };
    note.oninput=()=>{st.observation=note.value.slice(0,5000);emit();};
    display();
    return {getState:snapshot,destroy:halt};
  }

  // Work with exact integer lengths in the converse exercise. Sorting makes
  // the test independent of the order in which the pupil enters the data.
  function classify(raw){
    const inputs=raw.map(x=>String(x).trim());
    if(inputs.length!==3||inputs.some(x=>!/^\d{1,3}$/.test(x)||Number(x)===0))return null;
    const [x,y,z]=inputs.map(Number).sort((a,b)=>a-b);
    const kind=x+y<=z?'none':x*x+y*y===z*z?'right':'other';
    return {x,y,z,kind};
  }
  function comparison({x,y,z,kind}){
    if(kind==='none'){
      return `${x} + ${y} ${x+y===z?'=':'&lt;'} ${z}. Две меньшие стороны вместе должны быть длиннее третьей. `+
        (x+y===z?'Здесь они ложатся на один отрезок.':'Здесь они даже не встретятся.');
    }
    const check=`${x} + ${y} &gt; ${z}. Треугольник существует. ${x}² + ${y}² = ${x*x+y*y}, а ${z}² = ${z*z}. `;
    return check+(kind==='right'?
      `Угол против стороны ${z} см прямой. Числа ${x}, ${y} и ${z} образуют пифагорову тройку.`:
      'Квадраты не дали равенства. В прямоугольном треугольнике оно обязательно.');
  }

  // Keep the colour of each input through sorting. The scale may change
  // between views, but all three segments in a view use the same scale.
  function rods(raw,assemble){
    const result=classify(raw);
    const line=(p,q,color)=>`<path data-rod="" d="M${p}L${q}" stroke="${color}" stroke-width="4" stroke-linecap="round"/>`;
    const pin=p=>`<circle cx="${p[0]}" cy="${p[1]}" r="3.5" fill="${ink}" stroke="${paper}" stroke-width="1.5"/>`;
    const board=(text,g)=>({caption:text,svg:svg(320,208,text,g)});
    if(!result)return board('Введи три целые длины в сантиметрах.',label(160,104,'1 … 999 см',paper));
    const sides=raw.map((n,i)=>({n:Number(n),color:[mint,gold,paper][i]}));
    const {x,y,z,kind}=result;
    let g='';
    if(!assemble){
      for(const [i,{n,color}] of sides.entries()){
        const a=[20,44+60*i], b=[20+218*n/z,a[1]];
        g+=`<path d="M${a}H242" stroke="#719a9f" stroke-dasharray="4 5"/>`+
          line(a,b,color)+pin(a)+pin(b)+label(279,a[1],n,color);
      }
      return board('Длины в сантиметрах · один масштаб',g);
    }
    const [a,b,c]=sides.sort((u,v)=>u.n-v.n);
    if(kind==='none'){
      const k=248/z, left=[36,84], right=[284,84], p=[36+x*k,84], q=[284-y*k,84];
      g+=`<path d="M36 84V148 M284 84V148" stroke="#82b3b0" stroke-dasharray="4 5"/>
        <path d="M${p}L${q}" stroke="${coral}" stroke-width="3" stroke-dasharray="4 4"/>`;
      g+=line(left,p,a.color)+line(q,right,b.color)+line([36,148],[284,148],c.color);
      g+=[left,p,q,right,[36,148],[284,148]].map(pin).join('');
      g+=label((36+p[0])/2,57,x,a.color)+label((284+q[0])/2,57,y,b.color)+label(160,175,z,c.color);
      return board(x+y===z?'Три вершины на одной прямой':'Не хватает '+(z-x-y)+' см',g);
    }
    const {C:[cx,h]}=root.GeoInvestigations.helpers.fromSides(x,y,z).points;
    const k=Math.min(240/z,128/h), zoom=h*k<30, base=(zoom?143:104)+h*k/2;
    const A=[160-z*k/2,base], B=[160+z*k/2,base], C=[A[0]+cx*k,base-h*k];
    g+=poly([A,B,C],'#1c4d58','none')+line(A,B,c.color)+line(A,C,b.color)+line(C,B,a.color);
    // On very thin triangles the complete angle can be smaller than a pin.
    // Magnify its two rays separately, without changing the triangle's scale.
    let o=C, p=A, q=B;
    if(zoom){
      o=[228,50];
      const ray=D=>along(C,D,36).map((v,i)=>v-C[i]+o[i]);
      p=ray(A);q=ray(B);
      g+=`<path d="M${along(o,C,44)}L${C}" stroke="#82b3b0" stroke-dasharray="4 4"/>
        <circle cx="228" cy="50" r="44" fill="#1c4d58" stroke="#82b3b0" stroke-width="2"/>
        <path d="M${o}L${p}" stroke="${b.color}" stroke-width="4"/>
        <path d="M${o}L${q}" stroke="${a.color}" stroke-width="4"/>`;
      g+=label(91,50,'Угол крупнее',paper,'none',20);
    }
    if(kind==='right')g+=rightAngle(o,p,q,'triple',14,paper);
    else {
      const r=zoom?19:Math.min(23,x*k*.45,h*k*.65);
      g+=`<path d="M${along(o,p,r)}A${r} ${r} 0 0 0 ${along(o,q,r)}" stroke="${coral}" fill="none" stroke-width="2.5"/>`;
    }
    g+=[A,B,C].map(pin).join('');
    const mid=(base+C[1])/2;
    g+=label(160,base+22,z,c.color)+label((A[0]+C[0])/2-24,mid-22,y,b.color,ink)+
      label(Math.min(294,(B[0]+C[0])/2+24),mid-19,x,a.color,ink);
    const title=kind==='right'?'Прямой угол против '+z+' см':'Угол против '+z+' см не прямой';
    const fine=Math.min(h,x)*k<10?' · Вершины близко. Сверь длины по числам.':'';
    return board(title+fine,g);
  }

  // The ungraded try-out survives a switch of steps in this open lesson.
  // Never send its choices to the course store or to a presentation link.
  let trial;
  function idea(host,st){
    const values=root.GeoInvestigations.clean('pythagoras',st?.research).values;
    const m=model({...values,delta:0});
    const sets=[[13,5,12],[2,6,4],[9,6,8],[8,17,15],[3,8,4],[6,10,8]];
    const choices=[['right','Прямоугольный'],['other','Без прямого угла'],['none','Не построить']];
    host.innerHTML=style+`<div class="ap-idea">
      <section id="p60" class="as-idea ap-law" tabindex="-1">
        <div class="as-board">
          ${drawing(m,1,true,'ap-idea')}
          <div class="as-caption">AC = ${fmt(m.b)} см · BC = ${fmt(m.a)} см · ∠C = 90°</div>
        </div>
        <div>
          <div class="as-tag">Пункт 60 · От угла к длине</div>
          <h2>Теорема Пифагора</h2>
          <p>Если угол C прямой, то квадрат гипотенузы AB равен сумме квадратов катетов AC и BC.</p>
          <b class="as-rule">AB² = AC² + BC²</b>
          <p>В этом прямоугольном треугольнике AB² = ${fmt(m.b)}² + ${fmt(m.a)}² = ${fmt(m.sum)} см². Длина AB = √${fmt(m.sum)} ${measure(m.c)} см.</p>
          <p>Если ищем катет, вычитаем квадрат другого катета из квадрата гипотенузы. Например, AC² = ${fmt(m.sum)} − ${fmt(m.a*m.a)} = ${fmt(m.b*m.b)} см².</p>
        </div>
      </section>
      <section id="p61" tabindex="-1">
        <div class="as-tag">Пункт 61 · От длин к углу</div>
        <h2>Какой треугольник получится?</h2>
        <div class="as-idea ap-task">
          <div class="as-board"><div class="ap-rods"></div><div class="as-caption"></div>
            <button type="button" class="ap-assemble" hidden></button>
          </div>
          <div class="ap-test">
            <p>Проверь три длины или введи свои целые числа от 1 до 999 см в любом порядке.</p>
            <div class="ap-fields">${sets[0].map((n,i)=>`<label>${'xyz'[i]}, см
              <input type="text" inputmode="numeric" autocomplete="off" maxlength="8" value="${n}" aria-label="Длина стороны ${i+1} в сантиметрах"></label>`).join('')}</div>
            <div class="as-actions" role="group" aria-label="Проверь предположение">
              ${choices.map(([key,text])=>`<button type="button" data-ap-answer="${key}" aria-pressed="false">${text}</button>`).join('')}
            </div>
            <div class="ap-verdict" role="status"></div>
            <button type="button" class="ap-more">Другие числа →</button>
          </div>
        </div>
        <div>
          <h3>Обратная теорема Пифагора</h3>
          <p>Если квадрат одной стороны треугольника равен сумме квадратов двух других, то угол против первой стороны прямой.</p>
          <p>Сначала найди наибольшую длину. Сумма двух меньших длин должна быть больше неё. Затем сравни квадраты.</p>
          <details><summary>Почему это работает?</summary>
            <p>Пусть в треугольнике ABC выполнено AB² = AC² + BC². Построим прямоугольный треугольник с катетами, равными AC и BC. Квадрат его гипотенузы по прямой теореме равен AB². Длины положительны, значит, гипотенуза равна AB.</p>
            <p>Треугольники равны по трём сторонам. Поэтому в исходном треугольнике угол C тоже прямой.</p>
          </details>
          <details><summary>Что такое пифагорова тройка?</summary>
            <p>Это три натуральных числа a, b и c, для которых a² + b² = c². Например, 3² + 4² = 5². При удвоении всех длин квадраты увеличатся в четыре раза, и равенство сохранится.</p>
          </details>
        </div>
      </section>
    </div>`;
    const inputs=[...host.querySelectorAll('.ap-fields input')];
    const buttons=[...host.querySelectorAll('[data-ap-answer]')], verdict=host.querySelector('.ap-verdict');
    const toggle=host.querySelector('.ap-assemble');
    let index=trial?.index||0, assembled=!!trial?.assembled;
    if(trial)inputs.forEach((field,i)=>field.value=trial.values[i]);
    function render(choice){
      const values=inputs.map(field=>field.value), result=classify(values);
      const view=rods(values,assembled);
      trial={values,choice,index,assembled};
      host.querySelector('.ap-rods').innerHTML=view.svg;
      host.querySelector('.ap-task .as-caption').textContent=view.caption;
      toggle.hidden=!result||!choice;
      toggle.textContent=assembled?'Разложить отрезки':'Собрать ещё раз';
      verdict.textContent='';verdict.dataset.state='';
      for(const b of buttons)b.setAttribute('aria-pressed','false');
      if(!choice)return;
      if(!result){verdict.textContent='Для каждой стороны введи целое число от 1 до 999 см.';return;}
      buttons.find(b=>b.dataset.apAnswer===choice).setAttribute('aria-pressed','true');
      const ok=choice===result.kind;
      verdict.dataset.state=ok?'right':'retry';
      verdict.innerHTML='<strong>'+(ok?'Верно. ':'Проверь ещё раз. ')+'</strong>'+comparison(result);
    }
    for(const input of inputs)input.oninput=()=>{assembled=false;render();};
    for(const b of buttons)b.onclick=()=>{
      assembled=true;
      render(b.dataset.apAnswer);
    };
    toggle.onclick=()=>{assembled=!assembled;render(trial.choice);};
    host.querySelector('.ap-more').onclick=()=>{
      index=(index+1)%sets.length;
      inputs.forEach((field,i)=>field.value=sets[index][i]);
      assembled=false;render();
      buttons[0].focus({preventScroll:true});
    };
    render(trial?.choice);
  }
  root.AreaChapterLesson=Object.freeze({mount,idea,pause,proofFigure});
  if(typeof module!=='undefined'&&module.exports)module.exports={model,classify,drawing,proofFigure,rods};
})(typeof window!=='undefined'?window:globalThis);
