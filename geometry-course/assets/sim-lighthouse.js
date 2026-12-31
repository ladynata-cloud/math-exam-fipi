/* Surveyor's field book. A, B, C are collinear. L, B, D are collinear.
   Distances and the scene use the same metric scale along both axes. */
(function () {
  'use strict';
  const sites=[
    {coast:60,distance:48,stations:[36,40,45,48],start:2,x:92,y:244},
    {coast:70,distance:36,stations:[35,42,45,56],start:1,x:72,y:218},
    {coast:60,distance:20,stations:[24],start:0,x:92,y:206}
  ];
  function survey(site,step){
    const {coast,distance,stations,x,y}=sites[site];
    const ab=stations[step],bc=coast-ab,cd=distance*bc/ab;
    return {site,step,ab,bc,cd,distance,coast,area:coast*distance/2,
      A:[x,y],L:[x,y-4*distance],B:[x+4*ab,y],C:[x+4*coast,y],D:[x+4*coast,y+4*cd]};
  }
  const chalk='#f5faff',sun='#ffcf71',mint='#75f4d1',sea='#0c293e';
  const label=(x,y,s,color=chalk,size=22)=>`<text x="${x}" y="${y}" fill="${color}" font-size="${size}" font-weight="650" text-anchor="middle" paint-order="stroke" stroke="${sea}" stroke-width="4">${s}</text>`;
  const pin=([x,y],c,r=5)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${sea}" stroke-width="2"/>`;
  // Decorative field symbols never encode measurements.
  function bay(y){
    let waves='',trees='';
    for(let j=0;j<9;j++)for(let i=0;i<6;i++){
      const x=8+82*i+(j%2)*29,b=13+24*j;
      if(b<y-15)waves+=`<path d="M${x} ${b}q5 4 10 0t10 0t10 0" stroke-opacity="${.09+((i+2*j)%3)*.04}"/>`;
    }
    for(const [x,b,h] of [[29,46,13],[51,63,17],[20,79,14],[395,59,14],[415,80,19],[390,93,12],[176,121,15],[147,111,10],[205,137,14],[108,144,10]]){
      trees+=`<g transform="translate(${x} ${y+b}) scale(${h/12})"><path d="M0 7v9" stroke="#629783" stroke-width="2"/><path d="M0-14L-7 0h3l-6 10H10L4 0H7Z" fill="#367365"/><path d="M0-14L7 0H4l6 10H0Z" fill="#4b917a"/></g>`;
    }
    return `<rect width="448" height="418" fill="url(#sm-water)"/>
      <g fill="none" stroke="#80d9ec" stroke-width="1.4">${waves}</g>
      <path fill="#1c4242" d="M0 ${y}H448V418H0Z"/>
      <path fill="#31564b" d="M0 ${y+20}Q100 ${y+11} 144 ${y+35}T350 ${y+42}Q413 ${y+22} 448 ${y+39}V418H0Z"/>
      <path fill="#244a44" d="M0 ${y+80}Q74 ${y+117} 154 ${y+73}T345 ${y+99}L448 ${y+82}V418H0Z"/>
      <path d="M0 ${y+42}Q73 ${y+126} 171 ${y+61}T448 ${y+61}M0 ${y+124}Q53 ${y+147} 145 ${y+109}T448 ${y+124}" fill="none" stroke="#9cd6b8" opacity=".23"/>
      ${trees}
      <path d="M0 ${y-5}H448" stroke="#4fa8af" opacity=".32" stroke-width="8"/>
      <path d="M0 ${y}H448" stroke="#bbd9c9" stroke-width="2"/>
      <g transform="translate(397,48)" fill="none" stroke="#b5d4d9" opacity=".86">
        <circle r="26" stroke-width="1.2" stroke-dasharray="1 5"/>
        <path d="M0-22L6 3L0 0L-6 3Z" fill="#c6dee1"/><path d="M0 22L6-3L0 0L-6-3ZM-17 0H17"/>
      </g>
      <g transform="translate(302,103) rotate(17)">
        <path d="M-27 7Q-12 14 20 7M-14 18Q0 22 19 13" stroke="#89bdce" opacity=".56" stroke-width="1.7" fill="none"/>
        <path d="M-18 1H20L11 8H-11Z" fill="#d59853"/>
        <path d="M-3-26V-2H-15Z" fill="#cce6e8"/><path d="M0-32L17-2H0Z" fill="#fff2c8"/>
      </g>`;
  }
  function beacon([x,y]){
    return `<g transform="translate(${x},${y})">
      <ellipse cy="4" rx="51" ry="12" fill="none" stroke="#78c0cd" opacity=".52"/>
      <path d="M-45 5L-27-7L-16-4L-7-12L14-7L24-9L39 5L30 8L-31 8Z" fill="#58717c"/>
      <path d="M-39 6H40L31 10H-23Z" fill="#849ca1"/>
      <g class="sm-light"><path d="M0-31L260-47V14Z" fill="url(#sm-lamp)"/></g>
      <path d="M-11-1L-6-26H6L11-1Z" fill="#fff1cd"/><path d="M-8-17H8L9-10H-9Z" fill="#ef7551"/>
      <rect x="-6" y="-35" width="12" height="9" fill="#ffdf81" stroke="#fff6d9"/>
      <path d="M-10-36L0-43L10-36ZM-10-28H10V-25H-10Z" fill="#ff8865"/>
      <circle cy="-31" r="26" fill="url(#sm-glow)"/>
    </g>`;
  }
  // The trial line runs from the pupil's mark through B. Only its visible
  // portion is drawn. A wrong attempt must never plot the true D.
  function sightLine(m,guess,h,solved){
    const {A,B,C,D,L,ab,bc}=m;
    const [x,y]=A;
    if(solved)return `<path class="sm-sight" d="M${D}L${L}" pathLength="1" stroke="${mint}" stroke-width="4" fill="none"/>`;
    if(!Number.isFinite(guess)||guess<=0)return '';
    const miss='#ffa48b',height=guess*ab/bc;
    const start=Math.min(4*guess,h-y),end=Math.min(4*height,y);
    const from=[B[0]+start*bc/guess,y+start],to=[B[0]-end*bc/guess,y-end];
    const hit=height*4<=y-8,mark=y+4*guess<h-10;
    // Keep the coral reading clear of L, the label for AL, and A.
    const readable=hit&&Number.isInteger(height)&&height>=8&&height<m.distance&&
      Math.abs(height-m.distance)>=8&&Math.abs(height-m.distance/2)>=8;
    const gap=4*(m.distance/2-height);
    const captionY=y-2*m.distance+6+Math.sign(gap)*Math.max(46,Math.abs(gap));
    return `<g data-ray>
       ${hit?`<path d="M${A}L${B}L${to}Z" fill="${miss}" fill-opacity=".08" stroke="${miss}" stroke-dasharray="5 6" stroke-width="2"/>`:''}
       <path class="sm-sight" d="M${from}L${to}" pathLength="1" stroke="${miss}" stroke-width="3.5" fill="none"/>
       ${hit?pin([x,to[1]],miss,6):''}
       ${readable?label(x-41,captionY,height+' м',miss,21):''}
       ${mark?`<g data-trial transform="translate(${C[0]},${y+4*guess})"><path d="M-8-8L8 8M8-8L-8 8" stroke="${miss}" stroke-width="5"/></g>`:''}
       </g>`;
  }
  // Keep the survey in metres. Rotate the whole construction, including
  // its angle marks, and use the same transform for the upright labels.
  function capeChart(m,opts={}){
    const {A,B,C,D,L,ab,bc,cd,distance}=m;
    const theta=-31, rad=theta*Math.PI/180, c=Math.cos(rad),s=Math.sin(rad);
    const point=([x,y])=>[109+c*(x-A[0])-s*(y-A[1]),241+s*(x-A[0])+c*(y-A[1])];
    const name=(p,dx,dy,t,color=chalk)=>{
      const [x,y]=point(p);
      return label(x+dx,y+dy,t,color,24);
    };
    const middle=(p,q)=>[(p[0]+q[0])/2,(p[1]+q[1])/2];
    const alpha=Math.atan2(distance,ab),bx=B[0],y=B[1];
    const arc=sign=>{
      const r=sign*25;
      return `M${bx+r} ${y}A25 25 0 0 1 ${bx+r*Math.cos(alpha)} ${y+r*Math.sin(alpha)}`;
    };
    const shore=`M${point([A[0]-155,y])}L${point(C)}Q341 100 369 108L391 123 389 135 402 141 409 176 396 194 404 203 390 231 364 246 343 244 321 265Q258 266 232 370`;
    const caption=`Прямой участок берега идёт от A через B к C вверх направо. AL и CD перпендикулярны AC. Из D маяк L виден через B. AB = ${ab} м, BC = ${bc} м, CD = ${cd} м.`+
      (opts.solved?' AL = '+distance+' м.':'');
    return `<svg viewBox="0 0 448 360" role="img" aria-label="${caption}" stroke-linecap="round" stroke-linejoin="round" font-family="system-ui, sans-serif">
      <defs>
        <linearGradient id="sm-strait" x2="0" y2="1"><stop stop-color="#0a223b"/><stop offset="1" stop-color="#136582"/></linearGradient>
        <linearGradient id="sm-lamp"><stop stop-color="#ffdc8a" stop-opacity=".68"/><stop offset="1" stop-color="#ffdc8a" stop-opacity="0"/></linearGradient>
        <radialGradient id="sm-glow"><stop stop-color="#ffea92"/><stop offset="1" stop-color="#ffda70" stop-opacity="0"/></radialGradient>
        <pattern id="sm-ripples" width="104" height="48" patternUnits="userSpaceOnUse" fill="none" stroke="#7be2ea" stroke-opacity=".20" stroke-width="1.5">
          <path d="M8 13q10-4 20 0t20 0m14 22q7-3 14 0t14 0"/>
        </pattern>
      </defs>
      <rect width="448" height="360" fill="url(#sm-strait)"/>
      <rect width="448" height="360" fill="url(#sm-ripples)"/>
      <g fill="none" stroke="#69d8cf"><path d="${shore}" opacity=".12" stroke-width="40"/><path d="${shore}" opacity=".28" stroke-width="14"/></g>
      <path d="${shore}H-30Z" fill="#2d604f" stroke="#c4d6b5" stroke-width="3"/>
      <path d="M-8 340Q90 296 143 276T301 201L340 166 368 175 375 204 351 231 304 239Q244 262 202 370H-8Z" fill="#214a43"/>
      <g fill="none" stroke="#a4d4b1" opacity=".32" stroke-width="1.7">
        <path d="M11 356Q119 289 180 307T244 277Q265 229 307 228T362 196"/>
        <path d="M61 368Q119 311 159 325T216 308M140 362Q171 339 189 351"/>
        <path d="M225 205Q260 196 278 172T345 127Q365 129 376 145"/>
      </g>
      <g transform="translate(251 52) rotate(-12)">
        <path d="M-67 11L-25 2M-68-11L-25-2M-46 1H-27" fill="none" stroke="#a4e5ed" stroke-width="2" opacity=".55"/>
        <path d="M-24-8Q9-12 26 0Q9 12-24 8Z" fill="#fef8de"/>
        <path d="M-19-6H7L13 0 7 6H-19Z" fill="#db7046"/><path d="M-5-6H5L8 0 5 6H-5Z" fill="#315776"/>
      </g>
      <path d="M333 302q10-6 17 2q7-7 16-4m14-24q7-4 12 2q5-5 12-3m-88 50q6-4 11 1q4-5 10-3" fill="none" stroke="#c9ece6" stroke-width="2.6"/>
      ${beacon(point(L))}
      <g data-cape transform="translate(109 241) rotate(${theta}) translate(${-A[0]} ${-A[1]})">
        <path d="M${L}L${A}L${B}Z" fill="${mint}" fill-opacity=".16" stroke="${mint}" stroke-width="3.4"/>
        <path d="M${D}L${C}L${B}Z" fill="${sun}" fill-opacity=".23" stroke="${sun}" stroke-width="3.4"/>
        <path d="M${A}H${C[0]}" stroke="${chalk}" stroke-width="3"/>
        <path d="M${A[0]} ${y-13}h13v13M${C[0]-13} ${y}v13h13" stroke="${chalk}" stroke-width="2.4" fill="none"/>
        <path d="${arc(-1)}${arc(1)}" stroke="${sun}" stroke-width="2.8" fill="none"/>
        ${pin(A,chalk)}${pin(C,chalk)}${pin(D,sun)}${pin(L,mint)}${pin(B,sun,7)}
      </g>
      ${name(A,-7,31,'A')}${name(B,1,-22,'B',sun)}${name(C,1,-16,'C')}${name(D,11,29,'D',sun)}${name(L,-30,-8,'L',mint)}
      ${name(middle(A,L),-25,15,opts.solved?distance:'?',mint)}${name(middle(A,B),12,29,ab)}
      ${name(middle(B,C),-14,-13,bc)}${name(middle(C,D),25,-4,cd,sun)}
    </svg>`;
  }

  function chart(m,opts={}){
    if(m.site===2)return capeChart(m,opts);
    const {site,A,B,C,D,L,ab,bc,cd,distance}=m;
    const [x,y]=A, bx=B[0],cx=C[0],ly=L[1],dy=D[1], h=site===0?414:398;
    const alpha=Math.atan2(distance,ab);
    const arc=sign=>{
      const r=21,xx=bx+sign*r*Math.cos(alpha),yy=y+sign*r*Math.sin(alpha);
      return `<path d="M${bx+sign*r} ${y}A${r} ${r} 0 0 1 ${xx} ${yy}" stroke="${sun}" stroke-width="2.5" fill="none"/>`;
    };
    const {predict,solved,guess,base}=opts;
    const hidden=predict&&!solved;
    const trial=hidden&&Number.isFinite(guess)&&guess>0;
    const caption='Вид сверху. A, B и C лежат на берегу. AL и CD перпендикулярны AC. Из D маяк L виден через B. '+
      'AB = '+ab+' м, BC = '+bc+' м, '+(hidden?'найди CD.':'CD = '+cd+' м.')+
      (solved||predict?' AL = '+distance+' м.':'')+
      (base?' Выделено основание AC.':'')+(trial?' Твоя отметка '+(guess<cd?'ближе к C, чем нужно.':'дальше от C, чем нужно.'):'');
    const ruler=hidden?
      `<path d="M${C}V${h-12}" stroke="${sun}" stroke-width="3" stroke-dasharray="6 7"/>`:
      `<path d="M${D}L${C}L${B}Z" fill="${sun}" fill-opacity=".22" stroke="${sun}" stroke-width="3"/>
       ${pin(D,sun)}${label(cx-8,dy+27,'D',sun)}${label(cx+29,(dy+y)/2+9,cd,sun)}`;
    const highlight=base?`<g data-base fill="none" stroke-width="7"><path d="M${A}H${bx}" stroke="${mint}"/><path d="M${B}H${cx}" stroke="${sun}"/>${pin(B,sun,9)}</g>`:'';
    const shore=`<path d="M${A}H${cx}" stroke="${chalk}" stroke-width="3"/>`;
    const marks=`<path d="M${x} ${y-13}h13v13M${cx-13} ${y}v13h13" stroke="${chalk}" stroke-width="2.2" fill="none"/>`;
    const distances=label(x-29,(ly+y)/2+6,solved||predict?distance:'?',mint,26)+label((bx+x)/2,y+31,ab)+
      label((bx+cx)/2+2,y-12,bc);
    return `<svg viewBox="0 0 448 ${h}" role="img" aria-label="${caption}" stroke-linecap="round" stroke-linejoin="round" font-family="system-ui, sans-serif">
      <defs>
        <linearGradient id="sm-water" x2="0" y2="1"><stop stop-color="#0a223b"/><stop offset="1" stop-color="#14607a"/></linearGradient>
        <linearGradient id="sm-lamp"><stop stop-color="#ffdb7b" stop-opacity=".69"/><stop offset="1" stop-color="#ffdd77" stop-opacity="0"/></linearGradient>
        <radialGradient id="sm-glow"><stop stop-color="#ffea92" stop-opacity=".91"/><stop offset="1" stop-color="#ffda70" stop-opacity="0"/></radialGradient>
      </defs>
      ${bay(y)}${beacon(L)}
      ${site===1?`<path d="M${L}L${C}L${A}Z" fill="${mint}" fill-opacity=".15" stroke="${mint}" stroke-width="2" stroke-dasharray="6 5"/>`:''}
      <path d="M${L}L${A}L${B}Z" fill="${mint}" fill-opacity=".16" stroke="${mint}" stroke-width="3"/>
      ${ruler}${shore}${highlight}${marks}${arc(-1)}${hidden?'':arc(1)}
      ${predict?sightLine(m,guess,h,solved):''}
      ${pin(A,chalk)}${pin(C,chalk)}${pin(L,mint)}
      <g data-station><circle cx="${bx}" cy="${y}" r="15" fill="${sun}" opacity=".22"/>${pin(B,sun,8)}</g>
      ${label(x-24,y+19,'A')}${label(cx+19,y-12,'C')}
      ${label(x-23,ly-9,'L',mint)}${label(bx-11,y+32,'B',sun)}
      ${distances}
    </svg>`;
  }
  function preview(){return chart(survey(0,sites[0].start));}
  function mount(host,journal,site=0){
    const plan=sites[site],area=site===1,cape=site===2;
    // Keep the original answer and note readable by previous releases.
    // A legacy "confirmed" flag is never evidence of a new calculation.
    const fields={station:plan.start,answer:'',tried:false,passed:false,help:false,reason:'',checkedAt:0,confirmed:false};
    const record=journal.open('coast.'+site,fields),v=record.state;
    if(!Object.hasOwn(plan.stations,v.station))v.station=plan.start;
    const model=()=>survey(site,v.station);
    const firstAnswer=area?model().area:plan.distance;
    const firstRight=v.tried&&SimRecords.response({answer:firstAnswer},v.answer)?.right;
    v.passed=!!(v.passed&&firstRight&&v.checkedAt>0&&v.checkedAt<=plan.stations.length);
    // A correct number without a valid measurement stays editable as a draft.
    if(firstRight&&!v.passed)v.tried=false;
    v.confirmed=false;
    const sighting=i=>journal.open('sighting.'+site+'.'+i,{answer:'',tried:false,help:false});
    // Exploration follows a checked prediction. Merely seeing the first
    // answer, including on an older release, never unlocks the slider.
    let free=!cape&&plan.stations.some((_,i)=>{
      const saved=sighting(i).state;
      return saved.tried&&SimRecords.response({answer:survey(site,i).cd},saved.answer)?.right;
    });
    function target(){
      const normal=area?3:1;
      // For a legacy start at AB = 56, reserve AB = BC for free exploration.
      return v.checkedAt===normal+1?(area?2:0):normal;
    }
    let entry;
    function select(){
      entry=v.passed&&v.checkedAt!==v.station+1?sighting(v.station):record;
    }
    select();
    const predict=()=>entry!==record;
    const check=()=>SimRecords.response({answer:predict()?model().cd:firstAnswer},entry.state.answer);
    const next=area?['#cape','Маяк у мыса']:cape?['#chapter','Ко всей главе']:['#bay','Второй план'];
    host.innerHTML=`<nav class="sm-pager sm-sites" aria-label="Участки съёмки">
        <a href="#chapter">← Глава</a>
        <a href="#final" ${site===0?'aria-current="page"':''}>1 · Маяк</a>
        <a href="#bay" ${area?'aria-current="page"':''}>2 · Площадь</a>
        <a href="#cape" ${cape?'aria-current="page"':''}>3 · Мыс</a></nav>
      <div class="sm-split sm-field">
        <div class="sm-question"><div class="sm-tag"></div><h2 tabindex="-1"></h2></div>
        <div class="sm-board">
          <div class="sm-instrument">План ${site+1} · вид сверху · метры</div>
          <figure class="sm-chart"></figure>
          <div class="sm-station" ${cape?'hidden':''}><output></output>
            <input type="range" min="0" max="${plan.stations.length-1}" step="1" aria-label="Положение точки B">
            <div><button data-left aria-label="Переместить B влево">←</button>
              <span>Двигай B вдоль берега</span>
              <button data-right aria-label="Переместить B вправо">→</button></div></div>
        </div>
        <div class="sm-copy">
          <p class="sm-givens" aria-live="polite"></p>
          <p class="sm-direct"></p>
          <form class="sm-response"><label><span></span>
            <input name="distance" inputmode="decimal" autocomplete="off" maxlength="80" placeholder="Твой ответ"></label>
            <div class="sm-buttons"><button type="submit" class="primary">Проверить</button>
            <button type="button" data-help aria-expanded="false" aria-controls="sm-field-hint">Подсказка</button></div>
          </form>
          <div class="sm-feedback" role="status"></div>
          <button type="button" data-move class="primary" hidden></button>
          <button type="button" data-return hidden>← К первому замеру</button>
          <div class="sm-hint" id="sm-field-hint" hidden></div>
          <div class="sm-warning" role="alert"></div>
          <details class="sm-calculation"><summary>Сверить расчёт</summary><div></div></details>
        </div>
        <div class="sm-notes">
          <label>${cape?'Какие стороны соответствуют друг другу? Объясни, почему ты выбрал именно такое отношение.':
            'Что остаётся неизменным при переносе B? Объясни по двум треугольникам.'}
            <textarea rows="2" maxlength="1800" placeholder="Углы при A и C…"></textarea></label>
          <details><summary>Проверить другим способом через тангенс</summary><p></p></details>
          <div class="sm-bottom"><a href="similarity-measure.html${journal.demo?'?demo=1':''}#p73">Измерения · п. 73</a>
            <a href="trig-right.html${journal.demo?'?demo=1':''}#p74">Тангенс · п. 74</a>
            <a class="sm-next" href="${next[0]}">${next[1]} →</a></div>
          <p class="sm-fine">${journal.demo?'Показ без сохранения.':'Эта запись хранится в браузере отдельно от файла прогресса.'} Обоснование проверь с учителем.</p>
        </div>
      </div>`;
    const q=s=>host.querySelector(s), range=q('input[type=range]'), map=q('figure');
    const answer=q('input[name=distance]'), message=q('.sm-feedback'), hint=q('.sm-hint');
    const advance=q('[data-move]'),back=q('[data-return]');
    const solution=q('.sm-calculation'), tangent=q('.sm-notes details');
    const warn=()=>{q('.sm-warning').textContent=record.warning||entry.warning;};
    const save=(target=entry)=>{target.save();warn();};
    function result(s,ok=false){
      message.hidden=!hint.hidden&&!ok;
      message.className='sm-feedback '+(ok?'sm-good':'sm-error');
      message.textContent=s;
      answer.classList.toggle('sm-accepted',ok);
      if(s&&!ok)answer.setAttribute('aria-invalid','true');
      else answer.removeAttribute('aria-invalid');
    }
    function explain(m){
      q('.sm-calculation div').innerHTML=solution.open?
        `<p>Углы при A и C прямые, а ∠ABL и ∠CBD вертикальные. По двум углам △LAB ∼ △DCB.</p>`+
        (predict()?`<p>CD/AL = BC/AB. Получаем CD = ${m.distance} · ${m.bc} / ${m.ab} = ${m.cd} м.</p>`:
          `<p>AL/CD = AB/BC. Получаем AL = ${m.cd} · ${m.ab} / ${m.bc} = ${m.distance} м.</p>`)+
        (area?`<p>AC = ${m.ab} + ${m.bc} = ${m.coast} м. Площадь LAC равна ${m.coast} · ${m.distance} / 2 = ${m.area} м².</p>`:''):'';
      q('.sm-notes details p').textContent=tangent.open?
        'Вертикальные углы при B равны. Их тангенс равен и AL/AB, и CD/BC. '+
        (predict()?'Вырази CD через остальные три длины.':'Вырази AL через остальные три длины.'):'';
    }
    function feedback(m,sub){
      if(!sub)return result('');
      const n=sub.value;
      if(sub.right){
        if(cape)return result('Верно. Объясни, почему расстояние до маяка меньше CD. Запиши пропорцию ниже.',true);
        if(predict())return result('Верно. Луч попал в маяк! '+(area?'Площадь осталась той же.':'Расстояние AL не изменилось.')+' Передвигай B и сравнивай замеры.',true);
        return result('Верно. Передвинь B и предскажи, где теперь должна стоять точка D.',true);
      }
      if(n<=0)return result('Здесь нужна положительная величина. Проверь знак и число.');
      if(predict()){
        const old=survey(site,v.checkedAt-1);
        if(area&&n===m.area)return result('Это площадь в м². Теперь ищем длину CD в метрах. Какая сторона ей соответствует?');
        const off=m.C[1]+4*n>=(area?398:414)-10;
        const height=n*m.ab/m.bc;
        const position=off?'Твоя отметка за краем плана.':
          Number.isInteger(height)&&height*4<m.A[1]-8?
          `Луч пересёк прямую AL в ${height} м от берега. Маяк в ${m.distance} м.`:
          n<m.cd?'Луч пересекает AL ближе к берегу, чем маяк.':'Луч проходит дальше маяка.';
        const cue=n===old.cd?'Это прежняя длина CD. ':n===m.distance?'Это длина AL. ':'';
        return result(cue+position+' Куда сдвинуть отметку относительно C?');
      }
      if(area&&n===m.distance)return result('36 м — длина. Нужна площадь в м². Из каких отрезков состоит всё основание AC?');
      if(area&&n===m.area*2)return result('Это площадь прямоугольника со сторонами AC и AL. Какую его часть занимает треугольник?');
      if(area&&n===m.ab*m.distance/2)return result('Это площадь треугольника LAB. Какой отрезок нужно добавить к AB, чтобы получить основание AC?');
      if(n===m.cd)return result('Это длина CD. Найди в другом треугольнике сторону, которая лежит напротив такого же угла при B.');
      if(Math.abs(n-m.cd*m.bc/m.ab)<1e-8&&m.ab!==m.bc)
        return result('Так получается при умножении на BC/AB. Идём от CD к AL. Что соответствует BC в треугольнике LAB?');
      result(area?'Проверь высоту AL по двум подобным треугольникам. Затем найди всю длину AC.':
        'Проверь порядок сторон. Напротив равных углов при B лежат AL и CD. Какая сторона соответствует BC?');
    }
    function clue(m,sub){
      if(sub?.right)return cape?'Назови равные углы и запиши вершины двух треугольников в соответствующем порядке.':
        predict()?'Сравни два положения. Сдвинулись ли точки A, C и L?':'Сравни прежнее и новое значения BC после переноса B.';
      if(predict())return `От AL переходим к CD. Для такого же перехода от AB к BC на что нужно умножить ${m.ab}, чтобы получить ${m.bc}?`;
      if(area&&sub?.value===m.distance)return `Сложи длины выделенных отрезков AB и BC. Сумма ${m.ab} + ${m.bc} даст длину основания AC.`;
      if(area&&sub?.value===m.area*2)return 'Проведи через L прямую, параллельную AC. Дострой прямоугольник и посмотри, как диагональ LC делит его.';
      if(area&&sub?.value===m.ab*m.distance/2)return `Дополни основание длиной ${m.ab} м отрезком BC. Высота AL останется прежней.`;
      if(sub&&cape)return 'Сопоставь стороны в пропорции AL/CD = AB/BC. Оставь 24/36 дробью и сократи её до умножения на 30.';
      if(sub)return m.ab===m.bc?'Здесь AB и BC равны. Сравни AL и CD. Как это поможет определить высоту LAC?':
        `BC соответствует AB. На что умножить ${m.bc}, чтобы получить ${m.ab}? Примени тот же множитель к длине CD.`;
      return 'Найди два прямых угла и вертикальные углы при B. Какие стороны лежат напротив этих вертикальных углов?';
    }
    // A separate attempt for each unknown. Keep the worked solution
    // available while editing a checked answer in this session.
    const attempted=new Set();
    let lastHint=null;
    function draw(){
      const m=model(),second=predict(),row=entry.state;
      const sub=row.tried?check():null;
      const question=second?'cd-'+m.step:'first';
      if(sub)attempted.add(question);
      solution.hidden=!attempted.has(question);
      if(solution.hidden)solution.open=false;
      if(hint.hidden||sub)lastHint=sub;
      const base=area&&!second&&!hint.hidden&&lastHint?.value===m.distance;
      const solved=!!sub?.right;
      map.innerHTML=chart(m,{predict:second,solved,guess:sub?.value,base});
      q('.sm-station').hidden=!free;
      advance.hidden=!v.passed||second||cape||free;
      if(!advance.hidden)advance.textContent='Передвинуть B до AB = '+plan.stations[target()]+' м →';
      back.hidden=!second||free;
      range.value=m.step;
      range.setAttribute('aria-valuetext','AB равно '+m.ab+' метров');
      const ab='AB = '+m.ab+' м';
      if(q('output').textContent!==ab)q('output').textContent=ab;
      q('[data-left]').disabled=m.step===0;
      q('[data-right]').disabled=m.step===plan.stations.length-1;
      q('.sm-question .sm-tag').textContent=second?'Второй замер':cape?'Новый пролив':'Финал главы VIII';
      q('h2').textContent=second?'Где поставить D? Найди CD':area?'Какова площадь △LAC?':
        cape?'Как далеко от берега маяк у мыса?':'Как далеко от берега стоит маяк?';
      const givens=`AB = ${m.ab} м · BC = ${m.bc} м · `+
        (second?`AL = ${m.distance} м`:`CD = ${m.cd} м`);
      if(q('.sm-givens').textContent!==givens)q('.sm-givens').textContent=givens;
      q('.sm-direct').textContent=second?
        'B сместилась. Найди точку D на перпендикуляре через C, из которой маяк виден через B.':
        area?'Из D маяк L виден через B. LC отмечено пунктиром.':
        'AL и CD перпендикулярны AC. Из D маяк L виден через B.';
      q('.sm-response label span').textContent=second?'Длина CD, м':area?'Площадь LAC, м²':'Расстояние AL, м';
      if(answer.value!==row.answer)answer.value=row.answer;
      hint.textContent=hint.hidden?'':clue(m,lastHint);
      q('[data-help]').setAttribute('aria-expanded',String(!hint.hidden));
      q('[data-help]').textContent=hint.hidden?'Подсказка':'Скрыть';
      explain(m);feedback(m,sub);warn();
    }
    function move(step,button=false){
      if(!button&&!free)return;
      if(step===v.station||step<0||step>=plan.stations.length)return;
      const focus=document.activeElement;
      v.station=step;
      if(!v.passed)v.tried=false;
      hint.hidden=true;
      solution.open=tangent.open=false;
      select();draw();save(record);
      if(button){
        q('h2').focus({preventScroll:true});
        q('.sm-field').scrollIntoView({block:'start',behavior:'instant'});
      }
      if((focus===q('[data-left]')||focus===q('[data-right]'))&&focus.disabled)range.focus({preventScroll:true});
    }
    advance.onclick=()=>move(target(),true);
    back.onclick=()=>move(v.checkedAt-1,true);
    let drag=null;
    map.onpointerdown=e=>{
      if(!free)return;
      const svg=q('figure svg'),p=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
      if(Math.hypot(p.x-model().B[0],p.y-model().B[1])>32)return;
      map.setPointerCapture(e.pointerId);drag=e.pointerId;
    };
    map.onpointermove=e=>{
      if(drag!==e.pointerId)return;
      const x=new DOMPoint(e.clientX,e.clientY).matrixTransform(q('figure svg').getScreenCTM().inverse()).x;
      const dx=plan.stations.map((_,j)=>Math.abs(survey(site,j).B[0]-x));
      move(dx.indexOf(Math.min(...dx)));
    };
    map.onlostpointercapture=()=>{drag=null;};
    range.oninput=()=>move(+range.value);
    q('[data-left]').onclick=()=>move(v.station-1);
    q('[data-right]').onclick=()=>move(v.station+1);
    function edit(){
      const row=entry.state;
      if(row.answer===answer.value)return;
      const wasChecked=row.tried;
      row.answer=answer.value;
      row.tried=false;
      if(!predict()){v.passed=false;v.checkedAt=0;}
      if(wasChecked)draw();
      else if(message.textContent)result('');
      save();
    }
    answer.oninput=edit;
    function reveal(el){
      const box=el.getBoundingClientRect();
      if(box.top<0||box.bottom>window.innerHeight)el.scrollIntoView({block:'nearest',behavior:'instant'});
    }
    q('form').onsubmit=e=>{
      e.preventDefault();edit();
      const sub=check();
      hint.hidden=true;
      if(!sub){draw();result('Введи число или дробь в указанных единицах.');reveal(message);return;}
      entry.state.tried=true;
      if(!predict()&&sub.right){v.checkedAt=v.station+1;v.passed=true;}
      if(predict()&&sub.right)free=true;
      draw();save();reveal(advance.hidden?message:advance);
    };
    q('[data-help]').onclick=()=>{
      hint.hidden=!hint.hidden;
      if(!hint.hidden){entry.state.help=true;save();}
      draw();
      if(!hint.hidden)reveal(hint);
    };
    q('textarea').value=v.reason;
    q('textarea').oninput=e=>{v.reason=e.target.value;save(record);};
    host.querySelectorAll('details').forEach(el=>el.ontoggle=()=>{
      if(el.open){entry.state.help=true;save();}
      explain(model());
    });
    draw();
  }
  window.SimLighthouse={preview,survey,chart,mount};
})();
