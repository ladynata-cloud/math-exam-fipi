/* Chapter VII, § 1. Keep the original prediction and notebook for points 54–56.
   The course owns persistence. Extra controls use the same research.values. */
(function (root) {
  'use strict';

  const ink='#102f3d', mint='#68dfc7', gold='#ffdf91', coral='#ff9867', white='#fffefa';
  const style=`<style>
    .af-lab [hidden],.af-idea [hidden]{display:none!important}
    .af-lab .af-nav{grid-column:1/-1;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;padding:8px;background:#e6f4ec;border-radius:20px 20px 0 0}
    .af-nav button{min-width:0;font-size:15px;color:#0b645c;border:0;background:transparent;min-height:44px;padding:5px}
    .af-nav button[aria-pressed=true]{color:white;background:#086b61}
    .af-nav b{font-weight:500;display:inline-block;margin-right:4px}
    .af-lab .af-nav:not([hidden])+.as-board{border-top-left-radius:0;border-top-right-radius:0}
    .af-lab .as-measures,.af-idea .as-measures{flex-wrap:wrap;gap:4px 10px}
    .af-lab .as-board{justify-content:center}
    .af-lab .as-board .as-film{justify-content:center;flex-wrap:wrap;gap:6px}
    .af-lab .as-board .as-film button{white-space:normal;min-height:44px}
    .af-lab .as-board .as-film .af-unit{background:#d6f7ed}
    .af-lab .as-board .as-film button:focus-visible{outline-color:white}
    .af-lab .as-equation{font-size:clamp(20px,2.1vw,26px)}
    .af-lab svg,.af-idea svg{font:600 25px "Segoe UI",Arial,sans-serif}
    .af-lab .af-drag svg{touch-action:pan-y;cursor:ew-resize}
    .af-lab .af-drag{user-select:none;-webkit-user-select:none}
    .af-lab .as-sliders input,.af-idea input{display:block;width:100%;padding:0;min-height:44px;accent-color:#086b61}
    .af-lab .af-try{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px;align-items:end;margin:10px 0}
    .af-lab .af-try label{font-size:15px;margin:0}
    .af-lab .af-try input{width:100%;min-height:44px;margin:3px 0 0;font-size:17px}
    .af-lab .af-try button{font-size:15px;padding:6px 12px}
    .af-lab .research-readout{font-size:16px}
    .af-lab .research-readout[data-state=wrong]{background:#fff0d6;border-color:#da652f}
    .af-lab .af-continue{display:block;margin:12px 0 0;color:#086b61;padding:7px 12px;font-size:16px}
    .af-lab .as-notes{padding-block:10px}
    .af-lab .as-notes p,.af-idea p{font-size:16px}
    .af-lab .as-notes summary,.af-idea summary{color:#086b61;cursor:pointer;font-weight:650;min-height:44px;padding:10px 0}
    .af-idea .af-rule{display:block;color:#076b61;font:400 1.35rem/1.35 Georgia,serif;font-variant-numeric:tabular-nums}
    .af-idea .af-bounds{font-size:17px;line-height:1.55;color:#ffdf91;text-align:center;font-variant-numeric:tabular-nums}
    .af-idea .af-bounds span{display:block;color:#fff}
    .af-idea h3{margin:0}
    @media(prefers-reduced-motion:no-preference){
      .af-lab .af-turn{transition:transform .65s cubic-bezier(.25,.68,.4,1)}
      .af-lab .af-fade{transition:opacity .32s ease}
      .af-lab .af-shift{transition:transform .42s ease-in-out}
    }
    @media(max-width:720px) and (max-height:765px){
      .af-lab:has(.research-controls[hidden]) .as-caption{display:none}
    }
    @media(max-width:540px){
      .af-lab .af-nav{gap:0;padding:4px;grid-template-columns: .8fr .85fr 1.35fr}
      .af-lab .af-nav button{font-size:14px;line-height:1.15;padding:6px 1px}
      .af-nav b{display:block;margin:0 0 3px}
      .af-lab .research-readout{font-size:15px}
      .af-lab .as-work .as-lead{font-size:16px}
      .af-lab .as-actions button{min-height:44px}
      .af-idea .af-bounds{font-size:15px}
    }
  </style>`;

  const fmt=x=>String(Math.round(x*1e8)/1e8).replace('.',',');
  const label=(x,y,s,color=white)=>`<text x="${x}" y="${y}" text-anchor="middle" fill="${color}">${s}</text>`;
  const path=(d,color=ink,width=2,extra='')=>`<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" ${extra}/>`;
  const rect=(x,y,w,h,fill,stroke=white)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" stroke="${stroke}" stroke-width="2.3"/>`;
  const stamp=(x,y,w,h,color=ink)=>{
    const r=Math.min(w*.18,h*.18,10);
    return [[x,y,1,1],[x+w,y,-1,1],[x,y+h,1,-1],[x+w,y+h,-1,-1]]
      .map(([u,v,a,b])=>path(`M${u} ${v+b*r}h${a*r}v${-b*r}`,color,2.4,'data-right-angle=""')).join('');
  };
  function grid(x,y,w,h,unit,color='rgba(16,47,61,.64)',width=1.6){
    let d='';
    for(let i=1;i*unit<w-1e-6;i++)d+=`M${x+i*unit} ${y}v${h}`;
    for(let i=1;i*unit<h-1e-6;i++)d+=`M${x} ${y+i*unit}h${w}`;
    return d?path(d,color,width):'';
  }
  const svg=(name,title,content)=>`<svg xmlns="http://www.w3.org/2000/svg" class="research-svg" viewBox="0 0 440 270" role="img" aria-label="${title}">
    <defs>
      <pattern id="${name}Dot" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.6" fill="#48737c"/></pattern>
      <pattern id="${name}Hatch" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(32)">
        <rect width="10" height="10" fill="${gold}"/><path d="M1 0V10" stroke="#d7a757" stroke-width="1.25"/></pattern>
    </defs><rect width="440" height="270" fill="url(#${name}Dot)"/>${content}</svg>`;

  // Two rigid congruent 2 × 3 pieces. The frame grows by 3d, the paper does not.
  const cell=49;
  function paper(v,opened){
    const w=2*cell,h=3*cell,x=220-w,y=58,shift=v.separate*cell/2;
    const piece=i=>{
      const dx=x+w*i;
      return `<g data-af-piece="${i}" style="transform:translateX(${i?shift:-shift}px)">`+
        rect(dx,y,w,h,i?'url(#afPaperHatch)':mint)+
        (v.fine?grid(dx,y,w,h,cell/10,'rgba(16,47,61,.47)',.85):'')+
        grid(dx,y,w,h,cell,ink,1.8)+stamp(dx,y,w,h)+
        label(dx+w/2,36,'2 см',i?gold:mint)+
        (i?'':label(dx-23,139,'3 см').replace('<text ',`<text transform="rotate(-90 ${dx-23} 131)" `))+'</g>';
    };
    return svg('afPaper',paperTitle(v),
      `<rect x="${220-shift}" y="${y}" width="${2*shift}" height="${h}" fill="#506071" fill-opacity=".29" stroke="${coral}" stroke-width="2" stroke-dasharray="6 6" data-af-gap=""/>`+
      piece(0)+piece(1)+
      `<g data-af-cut ${v.separate?'visibility="hidden"':''}>`+
        path('M220 46V216',ink,5)+path('M220 46V216',white,2.5,'stroke-dasharray="7 6"')+'</g>'+
      (opened?'':path('M190 238H95l11-10M95 238l11 10 M250 238H345l-11-10M345 238l-11 10',gold,3.8))+
      (opened?label(220,248,'Зазор '+fmt(v.separate)+' см',gold).replace('<text ','<text data-af-gap-text '):''));
  }
  const paperTitle=v=>'Две части по 2 на 3 см. Зазор '+fmt(v.separate)+' см. Сетка через 1 '+(v.fine?'мм':'см')+'.';
  function movePaper(holder,v,animate){
    const shift=v.separate*cell/2;
    holder.querySelectorAll('[data-af-piece]').forEach((group,i)=>{
      group.classList.toggle('af-shift',animate);
      group.style.transform='translateX('+(i?shift:-shift)+'px)';
    });
    const gap=holder.querySelector('[data-af-gap]');
    gap.setAttribute('x',220-shift);gap.setAttribute('width',shift*2);
    holder.querySelector('[data-af-cut]').setAttribute('visibility',shift?'hidden':'visible');
    holder.querySelector('[data-af-gap-text]').textContent='Зазор '+fmt(v.separate)+' см';
    holder.querySelector('svg').setAttribute('aria-label',paperTitle(v));
  }

  // A square of side m/n cm and a 1 cm² reference, always at the same scale.
  function squareFacts(side){
    const n=Number.isInteger(2*side)?2:4,m=side*n;
    return {m,n,area:side*side};
  }
  function square(v){
    const a=v.side,{n}=squareFacts(a),k=Math.min(105,195/a),w=a*k;
    const x=296-w/2,y=139-w/2,left=89-k/2,top=139-k/2,full=Math.floor(a)*k;
    const mesh=(u,t,s)=>grid(u,t,s,s,k,ink,2.6)+
      (v.net?grid(u,t,s,s,k/n,'#204854',1.25):'')+stamp(u,t,s,s);
    return svg('afSquare','Слева единичный квадрат. Справа квадрат со стороной '+fmt(a)+' см.'+
      (v.net?' Шаг сетки '+fmt(1/n)+' см.':''),
      rect(left,top,k,k,mint)+mesh(left,top,k)+label(89,top-12,'1 см',mint)+label(89,top+k+37,'1 см²')+
      rect(x,y,w,w,'url(#afSquareHatch)')+rect(x,y,full,full,mint)+
      (a%1?rect(x+full,y+full,w-full,w-full,coral):'')+
      mesh(x,y,w)+label(296,y-12,fmt(a)+' см',gold));
  }

  // The striped b × a rectangle is rigidly rotated through 90° about its
  // centre and translated onto the a × b rectangle. It is never rescaled.
  function block(v){
    const k=202/(v.a+v.b),a=k*v.a,b=k*v.b,x=129,y=34;
    const tx=x+a+b/2,ty=y+a/2,fx=x+a/2,fy=y+a+b/2;
    const tile=(u,t,s,n)=>rect(u,t,s,s,'#39716f')+stamp(u,t,s,s,white)+label(u+s/2,t+s/2+8,n);
    return svg('afBlock',blockTitle(v),
      `<rect x="${x}" y="${y}" width="202" height="202" fill="none" stroke="#9ec6c7" stroke-width="2" stroke-dasharray="6 5"/>`+
      label(x+a/2,y-9,'a',mint)+label(x+a+b/2,y-9,'b',gold)+
      label(x-24,y+a/2+8,'a',mint)+label(x-24,y+a+b/2+8,'b',gold)+
      label(x+101,263,'a + b')+
      `<g class="af-fade" data-af-squares style="opacity:${v.stack?0:1}">`+
      tile(x,y,a,'a²')+tile(x+a,y+a,b,'b²')+'</g>'+
      rect(x,y+a,a,b,mint)+stamp(x,y+a,a,b)+
      `<g data-af-fixed style="display:${v.stack===2?'none':'inline'}">${label(fx,fy+8,'?',ink)}</g>`+
      rect(x+a,y,b,a,'none','#7296a5')+
      `<g class="af-turn" data-af-rect style="transform:${pose(v.stack,tx,ty,fx,fy)}">`+
      rect(-b/2,-a/2,b,a,'url(#afBlockHatch)')+stamp(-b/2,-a/2,b,a)+
      label(0,8,'?',ink).replace('<text ',`<text data-af-question transform="rotate(${v.stack===2?-90:0})" `)+
      '</g>');
  }
  const pose=(stage,tx,ty,fx,fy)=>stage===2?`translate(${fx}px,${fy}px) rotate(90deg)`:`translate(${tx}px,${ty}px) rotate(0deg)`;
  const blockTitle=v=>'Большой квадрат со стороной '+fmt(v.a+v.b)+' см. '+
    ['Два квадрата и два прямоугольника.','Квадраты убраны, осталось два прямоугольника.','После поворота прямоугольники совместились.'][v.stack];
  function moveBlock(holder,v){
    const a=202*v.a/(v.a+v.b),b=202-a;
    holder.querySelector('[data-af-squares]').style.opacity=v.stack?0:1;
    holder.querySelector('[data-af-fixed]').style.display=v.stack===2?'none':'inline';
    holder.querySelector('[data-af-rect]').style.transform=pose(v.stack,129+a+b/2,34+a/2,129+a/2,34+a+b/2);
    holder.querySelector('[data-af-question]').setAttribute('transform','rotate('+(v.stack===2?-90:0)+')');
    holder.querySelector('svg').setAttribute('aria-label',blockTitle(v));
  }

  const topics=['Разрез','Квадрат','Прямоугольник'];
  const titles=['Больше места. Больше бумаги?','Как посчитать неполные клетки?','Как обойтись без сетки?'];
  const prompts=[
    'Раздвинем части листа. Что будет с общей площадью бумаги?',
    'Слева мерка в 1 см². Найди площадь квадрата справа. Попробуй разделить оба квадрата на одинаковые мелкие клетки.',
    'Убери два квадрата из большого. Как найти площадь одного оставшегося прямоугольника?'
  ];
  const defaults={point:54,fine:0,side:2.5,net:0,a:3,b:2,stack:0,answer55:'',answer56:'',checked55:0,checked56:0};
  const ranges={point:[54,56,1],fine:[0,1,1],side:[1.25,3.75,.25],net:[0,1,1],a:[1.5,4.5,.5],b:[1.5,4.5,.5],stack:[0,2,1],checked55:[0,1,1],checked56:[0,1,1]};
  function restore(saved){
    const v=saved?.values||{},extra={...defaults};
    for(const [key,[lo,hi,step]] of Object.entries(ranges)){
      const n=v[key];
      if(Number.isFinite(n)&&n>=lo&&n<=hi&&Number.isInteger((n-lo)/step))extra[key]=n;
    }
    for(const key of ['answer55','answer56'])if(typeof v[key]==='string')extra[key]=v[key].slice(0,36);
    return extra;
  }
  function parse(raw){
    const t=raw.trim().replace(/\s*(см|cm)\s*(²|\^?2)$/i,'').replace(',','.');
    if(/^\d{1,8}(?:\.\d{1,8})?$/.test(t))return Number(t);
    const f=t.match(/^(\d{1,8})\s*\/\s*(\d{1,8})$/);
    return f&&Number(f[2])?Number(f[1])/Number(f[2]):null;
  }
  function check(v){
    const isSquare=v.point===55,raw=v['answer'+v.point],n=parse(raw);
    if(n===null)return [false,'Запиши площадь числом или дробью. В знаменателе должно быть ненулевое число.'];
    if(isSquare){
      const {m,n:d,area}=squareFacts(v.side);
      if(n===area)return [true,`Верно! В каждом ряду ${m} маленьких квадратов. Всего ${m*m}, а в 1 см² их ${d*d}. Получаем ${m*m} : ${d*d} = ${fmt(area)} см².`];
      if(n===m*m)return [false,(v.net?'Ты посчитал все маленькие квадраты.':'Проведи сетку и сравни свой ответ с числом клеток справа.')+' Сколько таких клеток в 1 см² слева?'];
      if(n===v.side*4)return [false,'Это длина границы квадрата. Сколько маленьких квадратов покрывают его целиком?'];
      if(v.side%1&&n===area-(v.side%1)**2)return [false,'Полоски учтены. Прибавь площадь оранжевого квадратика в углу.'];
      if(n===Math.floor(v.side)**2&&v.side%1)return [false,'Ты учёл только целые сантиметровые квадраты. Какие части остались справа и снизу?'];
      if(n===area*d)return [false,'Деление на '+d+' меняет только одну длину. Сколько маленьких квадратов в каждом ряду мерки слева и сколько рядов?'];
      return [false,v.net?'Сравни число маленьких клеток справа и слева. Раздели первое число на второе.':'Проведи мелкую сетку. Сколько её клеток в одном ряду справа?'];
    }
    const {a,b}=v;
    if(n===a*b)return [true,`Верно! От ${fmt((a+b)**2)} отнимаем ${fmt(a*a)} и ${fmt(b*b)}. Остаётся ${fmt(2*a*b)} см² на двоих. Один прямоугольник занимает ${fmt(a*b)} см².`];
    if(n===2*a*b)return [false,'Это площадь обоих прямоугольников. Совмести их и реши, как найти площадь одного.'];
    if(n===(a+b)**2)return [false,'Это площадь большого квадрата. Вычти площади двух квадратов со сторонами a и b.'];
    if(n===a*a+b*b)return [false,'Ты сложил площади убранных квадратов. Сколько осталось от площади большого?'];
    return [false,`Сторона большого квадрата равна ${fmt(a+b)} см. Сначала возведи её в квадрат. Затем вычти a² и b². Сколько прямоугольников осталось?`];
  }

  function explanation(v){
    if(v.point===54)return 'Выбираем единицу площади. Квадрат со стороной 1 см занимает 1 см². Равные фигуры имеют равные площади. Если части не перекрываются, их площади складываются. Зазор между ними в сумму не входит. В 1 см² десять рядов по десять квадратов со стороной 1 мм.';
    if(v.point===55){
      const {m,n,area}=squareFacts(v.side);
      return `Сторона равна ${m}/${n} см. В 1 см² помещается ${n} × ${n} маленьких клеток, значит, одна занимает 1/${n*n} см². В правом квадрате ${m} × ${m} таких клеток. Его площадь равна ${m*m}/${n*n} = ${fmt(area)} см². Так для любой положительной дроби m/n получается S = m²/n². Как быть с бесконечной дробью, увидишь на этапе «Идея».`;
    }
    return 'У прямоугольников одинаковые стороны a и b. После поворота на 90° и переноса они совпадают. Если площадь каждого равна S, то (a + b)² = a² + b² + 2S. Раскрой скобки и сократи a² и b². Получится 2ab = 2S, то есть S = ab. Подсчёт клеток здесь не нужен.';
  }

  function mount(host,id,saved,onChange){
    const st=root.GeoInvestigations.clean(id,saved),v=Object.assign(st.values,restore(saved));
    const direct=/^#p5[456]$/.test(root.location.hash);
    if(direct)v.point=Number(root.location.hash.slice(2));
    const emit=()=>onChange(JSON.parse(JSON.stringify(st)));
    const q=s=>host.querySelector(s);
    host.innerHTML=style+`<section class="topic-investigation as-lab af-lab" data-topic="area-basics">
      <nav class="af-nav" aria-label="Опыты с площадью" hidden>${topics.map((name,j)=>`<button type="button" data-af-point="${54+j}"><b>${54+j}</b>${name}</button>`).join('')}</nav>
      <div class="as-board"><div class="as-measures"></div><div class="research-figure"></div><div class="as-caption"></div>
        <div class="as-film" hidden><button type="button" class="as-example"></button><button type="button" class="af-unit"></button></div>
      </div>
      <div class="as-work"><div class="as-tag"></div><h2></h2><p class="as-lead"></p>
        <form class="research-predict"><label>Мой прогноз
          <select aria-label="Мой прогноз"><option value="">Выбери предположение</option>
            <option value="b">Площадь увеличится</option><option value="a">Не изменится</option><option value="unsure">Пока не знаю</option>
          </select></label><button class="primary" type="submit">Проверить опытом →</button></form>
        <p class="research-feedback feedback" role="status"></p>
        <div class="research-controls" hidden>
          <div class="as-sliders"></div><div class="as-actions">
            <button type="button" class="as-retry"></button>
          </div>
          <form class="af-try" hidden><label>Площадь, см²<input type="text" inputmode="decimal" autocomplete="off" maxlength="36" placeholder="Ответ"></label>
            <button type="submit" class="primary">Проверить</button></form>
          <div class="research-readout" role="status"></div><button type="button" class="af-continue"></button>
        </div>
      </div>
      <div class="as-notes" hidden><label for="observation">Моё открытие</label>
        <textarea id="observation" rows="2" maxlength="5000" placeholder="Что я изменил, что заметил и почему так получилось…"></textarea>
        <details class="research-conclusion"><summary>Сопоставить с объяснением</summary><p></p></details>
      </div>
    </section>`;
    const form=q('.research-predict'),select=q('select'),note=q('#observation'),answer=q('.af-try input');
    const figure=q('.research-figure'),feedback=q('.research-feedback'),example=q('.as-example'),fine=q('.af-unit');
    const readout=q('.research-readout'),next=q('.af-continue'),reset=q('.as-retry'),measure=q('.as-measures');
    const nav=q('.af-nav'),choices=Array.from(nav.querySelectorAll('button'));
    select.value=st.prediction;note.value=st.observation;
    function write(){
      feedback.textContent='';
      readout.removeAttribute('data-state');
      if(v.point===54){
        measure.innerHTML='Лист 4 × 3 см<span>Шаг 1 '+(v.fine?'мм':'см')+'</span>';
        q('.as-caption').textContent=!st.opened?'Разрез по пунктиру':v.fine?'В 1 см² теперь 10 × 10 клеток':'Одна клетка занимает 1 см²';
        example.textContent=v.separate?'Соединить':'Раздвинуть';
        fine.textContent=v.fine?'Вернуть см':'Сетка в мм';
        if(v.separate){
          feedback.textContent=st.prediction==='a'?'Прогноз подтвердился.':st.prediction==='b'?'Рамка стала шире. Пересчитай только цветные клетки.':'Сравни площадь листа и площадь рамки.';
        }
        readout.innerHTML=!v.separate&&!v.fine?'<p>Потяни любую часть в сторону или сдвинь ползунок. Сколько клеток осталось в каждой?</p>':
          `<strong class="as-equation">${v.fine?'600 + 600 = 1 200 мм²':'6 + 6 = 12 см²'}</strong><p>${v.fine?'Сторона клетки стала в 10 раз меньше. Самих клеток стало в 100 раз больше. Это те же 12 см².':`Пустая полоса занимает ${fmt(v.separate*3)} см². Вместе с ней внутри рамки ${fmt(12+3*v.separate)} см². А сколько занимает сама бумага?`}</p>`;
      }else{
        const sq=v.point===55;
        const {n}=squareFacts(v.side);
        measure.innerHTML=sq?'Мерка<span>Сторона '+fmt(v.side)+' см</span>':'a = '+fmt(v.a)+' см<span>b = '+fmt(v.b)+' см</span>';
        q('.as-caption').textContent=sq?(v.net?'Сторона маленькой клетки '+fmt(1/n)+' см':'Жёлтым отмечены полоски по краям'):
          ['Два прямоугольника со сторонами a и b','Какая часть приходится на каждый?','Поворот и перенос · детали совпали'][v.stack];
        if(sq&&Number.isInteger(v.side)&&!v.net)q('.as-caption').textContent='Сторона делится на целые сантиметры';
        example.textContent=sq?(v.net?'Скрыть сетку':'Провести сетку'):['Убрать квадраты','Совместить','Вернуть квадраты'][v.stack];
        if(v['checked'+v.point]){
          const [ok,msg]=check(v);
          readout.dataset.state=ok?'right':'wrong';
          readout.textContent=msg;
        }else readout.textContent=sq?(v.net?'Сколько маленьких клеток помещается слева? А справа?':'Попробуй измерить оба квадрата одной и той же маленькой клеткой.'):
          ['Чему равна сторона большого квадрата?','Вычти два квадрата из большого. Что осталось?','До совмещения прямоугольники занимали поровну. Как найти площадь одного?'][v.stack];
      }
      q('.research-conclusion p').textContent=explanation(v);
      for(const field of host.querySelectorAll('.as-sliders input')){
        const key=field.dataset.value;
        field.value=v[key];
        q('[data-number="'+key+'"]').textContent=fmt(v[key])+' см';
        field.setAttribute('aria-valuetext',fmt(v[key])+' см');
      }
    }
    function draw(){
      figure.innerHTML=v.point===54?paper(v,st.opened):v.point===55?square(v):block(v);
      write();
    }
    function change(key,n,animate=false){
      if(n===v[key])return;
      v[key]=n;st.changed=true;
      if(['side','a','b'].includes(key)){
        v['checked'+v.point]=0;v['answer'+v.point]=answer.value='';
        if(key!=='side')v.stack=0;
      }
      if(key==='separate'){
        movePaper(figure,v,animate);write();
      }else if(key==='stack'){
        moveBlock(figure,v);write();
      }else draw();
      emit();
    }
    function slider(key,text){
      const [min,max,step]=key==='separate'?[0,3,.25]:ranges[key];
      return `<label>${text}<output data-number="${key}"></output><input type="range" min="${min}" max="${max}" step="${step}" data-value="${key}" aria-label="${text}"></label>`;
    }
    function show(){
      const i=v.point-54;
      choices.forEach((button,j)=>button.setAttribute('aria-pressed',String(i===j)));
      q('.as-tag').textContent='Опыт '+(i+1)+' из 3 · пункт '+v.point;
      q('h2').textContent=titles[i];
      q('.as-lead').textContent=prompts[i];
      q('.as-lead').hidden=st.opened&&!i;
      nav.hidden=!st.opened&&!direct&&!i;
      q('.as-film').hidden=q('.research-controls').hidden=q('.as-notes').hidden=!st.opened&&!i;
      form.hidden=st.opened||!!i;
      q('.research-conclusion').open=false;
      figure.classList.toggle('af-drag',st.opened&&!i);
      q('.af-try').hidden=!i;fine.hidden=!!i;
      reset.textContent=i?'Сначала':'Другой прогноз';
      next.textContent=i===2?'Записать вывод ↓':'Дальше · '+topics[i+1]+' →';
      q('.as-sliders').innerHTML=[slider('separate','Зазор между частями'),slider('side','Сторона квадрата'),
        slider('a','Сторона a')+slider('b','Сторона b')][i];
      for(const field of host.querySelectorAll('.as-sliders input'))field.oninput=()=>change(field.dataset.value,Number(field.value));
      answer.value=v['answer'+v.point]||'';
      draw();
    }
    function switchTo(n){
      // A direct link is for entry only. The actual choice is stored with
      // the drawing. It never invents a pupil's prediction for point 54.
      if(direct&&root.location.hash)try{root.history.replaceState(root.history.state,'',root.location.pathname+root.location.search);}catch{}
      v.point=n;show();emit();
      choices[n-54].focus({preventScroll:true});
      if(nav.getBoundingClientRect().top<0)nav.scrollIntoView?.({block:'start'});
    }
    choices.forEach(button=>button.onclick=()=>switchTo(Number(button.dataset.afPoint)));
    form.onsubmit=e=>{
      e.preventDefault();
      if(!select.value){feedback.textContent='Выбери прогноз или «Пока не знаю».';select.focus();return;}
      st.prediction=select.value;st.firstValues={...v};st.opened=true;
      show();emit();q('.as-sliders input').focus({preventScroll:true});
      if(nav.getBoundingClientRect().top<0)nav.scrollIntoView?.({block:'start'});
    };
    next.onclick=()=>v.point===56?note.focus():switchTo(v.point+1);
    note.oninput=()=>{st.observation=note.value.slice(0,5000);emit();};
    answer.oninput=()=>{
      v['answer'+v.point]=answer.value.slice(0,36);v['checked'+v.point]=0;
      write();emit();
    };
    q('.af-try').onsubmit=e=>{
      e.preventDefault();v['checked'+v.point]=1;
      if(v.point===55&&!v.net&&check(v)[0]){v.net=1;draw();}else write();
      emit();
    };
    fine.onclick=()=>change('fine',1-v.fine);
    example.onclick=()=>{
      if(v.point===54)change('separate',v.separate?0:2,true);
      if(v.point===55)change('net',1-v.net);
      if(v.point===56)change('stack',(v.stack+1)%3);
    };
    reset.onclick=()=>{
      if(v.point===54){
        st.opened=false;st.changed=false;select.value=st.prediction='';v.separate=0;v.fine=0;
      }else{
        const keys=v.point===55?['side','net','answer55','checked55']:['a','b','stack','answer56','checked56'];
        for(const key of keys)v[key]=defaults[key];
      }
      show();emit();(v.point===54?select:q('.as-sliders input')).focus();
    };
    let drag;
    figure.onpointerdown=e=>{
      if(!st.opened||v.point!==54||e.button!==0||!e.isPrimary)return;
      const r=figure.querySelector('svg').getBoundingClientRect();
      drag={x:e.clientX,scale:(e.clientX<r.left+r.width/2?-1:1)*880/(cell*r.width),gap:v.separate};
      figure.setPointerCapture(e.pointerId);
    };
    figure.onpointermove=e=>{
      if(!drag||v.point!==54||!figure.hasPointerCapture(e.pointerId))return;
      const n=drag.gap+(e.clientX-drag.x)*drag.scale;
      change('separate',Math.max(0,Math.min(3,Math.round(n*4)/4)));
    };
    figure.onlostpointercapture=()=>{drag=null;};
    show();
  }

  // Show the same lower and upper bounds for the unknown area and for a².
  // Only rational side lengths are used to compute the areas of the frames.
  function bounds(digits){
    const scale=10**digits,n=Math.floor(Math.SQRT2*scale);
    return {lo:n/scale,hi:(n+1)/scale};
  }
  function idea(host,st){
    const v=restore(st?.research),{a,b}=v;
    host.innerHTML=style+`<section class="af-idea">
      <h2>А если сторона не укладывается в сетку?</h2>
      <div class="as-idea">
        <div class="as-board"><div class="as-measures">a = √2 см<span>Квадрат</span></div>
          <div class="af-frame"></div><div class="af-bounds" aria-live="polite"></div></div>
        <div><h3>Зажми площадь между двумя числами</h3>
          <p>Площадь квадрата со стороной m/n см равна m²/n² см². Но √2 нельзя точно записать обыкновенной дробью.</p>
          <p>У всех трёх квадратов общий левый нижний угол. Внутренний помещается в белый контур, а внешний охватывает его. Сдвинь ползунок. Что происходит с разницей площадей?</p>
          <label>Знаков после запятой <output>0</output><input type="range" min="0" max="3" value="0" step="1" aria-label="Число знаков после запятой"></label>
          <strong class="af-rule"></strong>
        </div>
      </div>
      <details><summary>Почему S = a² при любой длине?</summary>
        <p>Для любой стороны a &gt; 0 можно подобрать две десятичные дроби p и q, между которыми она лежит. Например, округлить вниз и вверх до сотых. Если длина записывается точно, мы уже знаем площадь.</p>
        <p>По вложению квадратов p² ≤ S ≤ q². И число a² лежит в тех же границах. Ширина промежутка q² − p² = (q − p)(q + p). С каждой новой цифрой q − p уменьшается в 10 раз, а сумма q + p остаётся меньше 2a + 2.</p>
        <p>Промежуток можно сделать меньше любой положительной разницы. Значит, S и a² не могут различаться.</p>
      </details>
      <details><summary>Как получить площадь любого прямоугольника?</summary>
        <div class="as-idea"><div class="as-board"><div class="as-measures">a = ${fmt(a)} см<span>b = ${fmt(b)} см</span></div>
          ${block({...v,stack:0})}<div class="as-caption">У каждого прямоугольника площадь S</div></div>
          <div><p>Разрежь квадрат со стороной a + b. Убери квадраты со сторонами a и b. Два оставшихся прямоугольника можно совместить поворотом и переносом.</p>
            <strong class="af-rule">2S = (a + b)² − a² − b² = 2ab</strong>
            <p>Для любых положительных a и b получаем S = ab. В нашем примере S = ${fmt(a)} · ${fmt(b)} = ${fmt(a*b)} см².</p></div></div>
      </details>
    </section>`;
    const q=s=>host.querySelector(s),field=q('input');
    function update(){
      const {lo,hi}=bounds(+field.value),k=106,low=k*lo,high=k*hi,actual=k*Math.SQRT2;
      const x=114,y=241;
      const upper=rect(x,y-high,high,high,'url(#afBoundsHatch)',gold);
      const inner=rect(x,y-low,low,low,mint,mint);
      const outline=path(`M${x} ${y-actual}h${actual}v${actual}`,white,3.8);
      q('.af-frame').innerHTML=svg('afBounds','Внутренний квадрат со стороной '+fmt(lo)+' см и внешний со стороной '+fmt(hi)+' см. Между ними белый контур.',
        upper+inner+outline+stamp(x,y,low,low)+label(x+low/2,y-low/2+7,fmt(lo),ink)+
        label(x+high+43,y-high+14,fmt(hi),gold));
      q('output').textContent=field.value;
      q('.af-bounds').innerHTML=fmt(lo)+' &lt; √2 &lt; '+fmt(hi)+'<span>'+fmt(lo*lo)+' &lt; S &lt; '+fmt(hi*hi)+' см²</span>';
      q('.af-rule').textContent='Разница '+fmt(hi*hi-lo*lo)+' см²';
    }
    field.oninput=update;update();
  }

  // The old course proof is about 1 m². Its main panel contains 100 real
  // intervals in each direction and the magnifier shows a 10 × 10 corner.
  function proofFigure(step){
    const n=Math.max(0,Math.min(3,Number(step)||0)),side=200,x=28,y=33;
    const caption=[
      'Один метр по горизонтали и по вертикали. Справа увеличен угол квадрата. Сколько сантиметров помещается вдоль всей стороны?',
      'На каждой стороне 100 отрезков по 1 см. Сколько таких клеток в каждом ряду и сколько рядов?',
      'Сто рядов по сто клеток. Какую площадь занимает одна клетка?',
      'В каждой клетке 1 см². Получаем 1 м² = 100 · 100 см² = 10 000 см².'
    ][n];
    const main=rect(x,y,side,side,mint)+grid(x,y,side,side,2,'#357e77',.6)+grid(x,y,side,side,20,ink,1.35);
    const zoom=rect(283,72,132,132,gold)+grid(283,72,132,132,13.2,ink,1.6)+stamp(283,72,132,132);
    const focus=rect(x+180,y,20,20,gold)+grid(x+180,y,20,20,2,'#947238',.7)+
      path('M228 33L283 72M228 53L283 204',gold,1.7,'stroke-dasharray="6 4"');
    return `<figure class="as-proof"><div style="font:600 25px Arial,sans-serif">${svg('afProof',caption,
      main+focus+stamp(x,y,side,side)+zoom+label(128,260,n?'100 см':'1 м')+
      label(349,58,'Угол',gold)+label(349,237,'10 см',gold)+
      (n>=2?path('M28 211H228',coral,3):''))}</div><figcaption>${caption}</figcaption></figure>`;
  }
  root.AreaChapterLesson={mount,idea,proofFigure};
})(window);
