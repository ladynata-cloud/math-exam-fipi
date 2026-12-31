/* Surveyor's field book. A, B, C are collinear. L, B, D are collinear.
   Distances and the scene use the same metric scale along both axes. */
(function () {
  'use strict';
  const sites=[
    {coast:60,distance:48,stations:[36,40,45,48],start:2,x:92,y:244},
    {coast:70,distance:36,stations:[35,42,45,56],start:1,x:72,y:218}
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
  function chart(m,opts={}){
    const {site,A,B,C,D,L,ab,bc,cd,distance}=m;
    const [x,y]=A, bx=B[0],cx=C[0],ly=L[1],dy=D[1], h=site===0?414:398;
    const alpha=Math.atan2(distance,ab);
    const arc=sign=>{
      const r=21,xx=bx+sign*r*Math.cos(alpha),yy=y+sign*r*Math.sin(alpha);
      return `<path d="M${bx+sign*r} ${y}A${r} ${r} 0 0 1 ${xx} ${yy}" stroke="${sun}" stroke-width="2.5" fill="none"/>`;
    };
    const caption='Маяк L напротив A. На берегу A, B, C. Прямые AL и CD перпендикулярны AC. Через L и B проходит прямая LD. В метрах AB = '+ab+', BC = '+bc+', CD = '+cd+'.';
    const shore=`<path d="M${A}H${cx}" stroke="${chalk}" stroke-width="3"/>`;
    const marks=`<path d="M${x} ${y-13}h13v13M${cx-13} ${y}v13h13" stroke="${chalk}" stroke-width="2.2" fill="none"/>`;
    const distances=label(x-29,(ly+y)/2+6,opts.solved?distance:'?',mint,26)+label((bx+x)/2,y+31,ab)+
      label((bx+cx)/2+2,y-12,bc)+label(cx+29,(dy+y)/2+9,cd,sun);
    return `<svg viewBox="0 0 448 ${h}" role="img" aria-label="${caption}" stroke-linecap="round" stroke-linejoin="round" font-family="system-ui, sans-serif">
      <defs>
        <linearGradient id="sm-water" x2="0" y2="1"><stop stop-color="#0a223b"/><stop offset="1" stop-color="#14607a"/></linearGradient>
        <linearGradient id="sm-lamp"><stop stop-color="#ffdb7b" stop-opacity=".69"/><stop offset="1" stop-color="#ffdd77" stop-opacity="0"/></linearGradient>
        <radialGradient id="sm-glow"><stop stop-color="#ffea92" stop-opacity=".91"/><stop offset="1" stop-color="#ffda70" stop-opacity="0"/></radialGradient>
      </defs>
      ${bay(y)}${beacon(L)}
      ${site?`<path d="M${L}L${C}L${A}Z" fill="${mint}" fill-opacity=".15" stroke="${mint}" stroke-width="2" stroke-dasharray="6 5"/>`:''}
      <path d="M${L}L${A}L${B}Z" fill="${mint}" fill-opacity=".16" stroke="${mint}" stroke-width="3"/>
      <path d="M${D}L${C}L${B}Z" fill="${sun}" fill-opacity=".22" stroke="${sun}" stroke-width="3"/>
      ${shore}${marks}${arc(-1)}${arc(1)}
      ${pin(A,chalk)}${pin(C,chalk)}${pin(D,sun)}${pin(L,mint)}
      <g data-station><circle cx="${bx}" cy="${y}" r="15" fill="${sun}" opacity=".22"/>${pin(B,sun,8)}</g>
      ${label(x-24,y+19,'A')}${label(cx+19,y-12,'C')}${label(cx-8,dy+27,'D',sun)}
      ${label(x-23,ly-9,'L',mint)}${label(bx-11,y+32,'B',sun)}
      ${distances}
    </svg>`;
  }
  function preview(){return chart(survey(0,sites[0].start));}
  function mount(host,journal,start=0){
    let site=start;
    const fields={station:sites[site].start,answer:'',tried:false,passed:false,help:false,reason:'',checkedAt:0,confirmed:false};
    const record=journal.open('coast.'+site,fields),v=record.state;
    if(!Object.hasOwn(sites[site].stations,v.station)||v.station>=sites[site].stations.length)v.station=fields.station;
    const model=()=>survey(site,v.station);
    const surveyLabel=site?'Площадь треугольника LAC, м²':'Расстояние AL, м';
    const check=()=>SimRecords.response({answer:site?model().area:model().distance},v.answer);
    v.passed=!!(v.passed&&check()?.right);
    host.innerHTML=`<nav class="sm-pager" aria-label="Участки съёмки">
        <a href="#chapter">← Глава</a>
        <a href="#final" ${site?'':'aria-current="page"'}>1 · Расстояние</a>
        <a href="#bay" ${site?'aria-current="page"':''}>2 · Площадь</a></nav>
      <div class="sm-split sm-field">
        <div class="sm-board">
          <div class="sm-instrument">План ${site+1} · вид сверху · метры</div>
          <figure class="sm-chart"></figure>
          <div class="sm-station"><label>Положение B <output></output>
            <input type="range" min="0" max="3" step="1" aria-label="Положение точки B"></label>
            <div><button data-left aria-label="Переместить B влево">←</button>
              <span>Двигай B вдоль берега</span>
              <button data-right aria-label="Переместить B вправо">→</button></div></div>
        </div>
        <div class="sm-copy">
          <div class="sm-tag">Финал главы VIII</div>
          <h2 tabindex="-1">${site?'Какова площадь акватории?':'Маяк за проливом'}</h2>
          <p>${site?'Другой пролив. Найди площадь треугольника LAC на плане. Его граница LC отмечена пунктиром.':'Как далеко от берега стоит маяк L? До него нельзя доплыть, зато можно измерить три отрезка на суше.'}</p>
          <p>Берег AC прямой. AL и CD перпендикулярны берегу. Из D маяк виден точно через B.</p>
          <p class="sm-givens" aria-live="polite"></p>
          <form class="sm-response"><label>${surveyLabel}
            <input name="distance" inputmode="decimal" autocomplete="off" maxlength="80" placeholder="Твой ответ"></label>
            <div class="sm-buttons"><button type="submit" class="primary">Проверить</button>
            <button type="button" data-help>С чего начать?</button></div>
          </form>
          <div class="sm-feedback" role="status"></div>
          <div class="sm-hint" hidden></div>
          <div class="sm-warning" role="alert"></div>
          <details class="sm-calculation"><summary>Сверить расчёт</summary><div></div></details>
        </div>
        <div class="sm-notes">
          <label>Что останется неизменным, если переставить B? Объясни по двум треугольникам.
            <textarea rows="2" maxlength="1800" placeholder="Углы при A и C…"></textarea></label>
          <details><summary>Проверить другим способом через тангенс</summary><p></p></details>
          <div class="sm-bottom"><a href="similarity-measure.html${journal.demo?'?demo=1':''}#p73">Измерения · п. 73</a>
            <a href="trig-right.html${journal.demo?'?demo=1':''}#p74">Тангенс · п. 74</a>
            <a class="sm-next" href="${site?'#chapter':'#bay'}">${site?'Ко всей главе':'Второй план'} →</a></div>
          <p class="sm-fine">${journal.demo?'Показ без сохранения.':'Эта запись хранится в браузере отдельно от файла прогресса.'} Обоснование проверь с учителем.</p>
        </div>
      </div>`;
    const q=s=>host.querySelector(s), range=q('input[type=range]'), map=q('figure'), answer=q('input[name=distance]'), message=q('.sm-feedback');
    const save=()=>{q('.sm-warning').textContent=record.save();};
    const result=(s,ok=false)=>{message.className='sm-feedback '+(ok?'sm-good':'sm-error');message.textContent=s;};
    const explain=()=>{
      const m=model();
      q('.sm-calculation div').innerHTML=q('.sm-calculation').open?
        `<p>Углы при A и C прямые, а ∠ABL и ∠CBD вертикальные. По двум углам △LAB ∼ △DCB.</p>
          <p>AL/CD = AB/BC. Отсюда AL = ${m.cd} · ${m.ab} / ${m.bc} = ${m.distance} м.</p>`+
        (site?`<p>AC = ${m.ab} + ${m.bc} = ${m.coast} м. Площадь LAC равна ${m.coast} · ${m.distance} / 2 = ${m.area} м².</p>`:''):'';
      q('.sm-notes details p').textContent=q('.sm-notes details').open?
        'Вертикальные углы при B равны. Их тангенс равен и AL/AB, и CD/BC. Значит, AL = AB · CD / BC. После переноса B меняется сам угол. Проверь, меняется ли AL.':'';
    };
    function giveFeedback(){
      const m=model();
      if(v.passed)return result(v.confirmed?
        (site?'Проверено с другой позиции. Площадь и расстояние те же. Объясни почему.':'Проверено с другой позиции. Расстояние то же. Объясни почему.'):
        'Верно. Передвинь B, пересчитай по новым длинам и проверь свой ответ ещё раз.',true);
      const sub=check();
      if(!v.tried||!sub){result('');return;}
      const number=sub.value;
      if(number===m.distance&&site)return result('Ты нашёл высоту AL в метрах. Теперь возьми всё основание AC и вычисли площадь.');
      if(site&&number===m.area*2)return result('Это площадь прямоугольника со сторонами AC и AL. Какую часть занимает треугольник?');
      if(Math.abs(number-m.cd*m.bc/m.ab)<1e-8&&m.ab!==m.bc)return result('Ты перешёл от большего треугольника к меньшему. Чтобы получить AL из CD, умножай на AB/BC.');
      if(!site&&number===m.cd)return result('Это длина CD. Сравни AB и BC. Во столько же раз отличаются AL и CD.');
      result(site?'Проверь сначала AL по пропорции AL/CD = AB/BC. Для площади нужна вся длина AC.':'Умножь свой ответ на BC. Должно получиться столько же, сколько AB · CD.');
    }
    function draw(){
      const m=model();
      map.innerHTML=chart(m,{solved:v.passed});
      range.value=m.step;
      range.setAttribute('aria-valuetext','AB равно '+m.ab+' метров');
      q('output').textContent='AB = '+m.ab+' м';
      q('[data-left]').disabled=m.step===0;
      q('[data-right]').disabled=m.step===3;
      q('.sm-givens').textContent='AB = '+m.ab+' м · BC = '+m.bc+' м · CD = '+m.cd+' м';
      q('.sm-hint').textContent='Найди два прямых угла и вертикальные углы при B. Поставь в пару AB и BC, затем AL и CD. Чему равно '+m.ab+' / '+m.bc+'?';
      explain();giveFeedback();
    }
    function move(step){
      if(step===v.station||step<0||step>3)return;
      v.station=step;
      if(!v.passed)v.tried=false;
      draw();save();
    }
    let drag=null;
    map.onpointerdown=e=>{
      const svg=q('figure svg'),p=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
      if(Math.hypot(p.x-model().B[0],p.y-model().B[1])>32)return;
      map.setPointerCapture(e.pointerId);drag=e.pointerId;
    };
    map.onpointermove=e=>{
      if(drag!==e.pointerId)return;
      const x=new DOMPoint(e.clientX,e.clientY).matrixTransform(q('figure svg').getScreenCTM().inverse()).x;
      const dx=sites[site].stations.map((_,j)=>Math.abs(survey(site,j).B[0]-x));
      move(dx.indexOf(Math.min(...dx)));
    };
    map.onlostpointercapture=()=>{drag=null;};
    range.oninput=()=>move(+range.value);
    q('[data-left]').onclick=()=>move(v.station-1);
    q('[data-right]').onclick=()=>move(v.station+1);
    answer.value=v.answer;
    answer.oninput=()=>{v.answer=answer.value;v.tried=v.passed=v.confirmed=false;draw();save();};
    q('form').onsubmit=e=>{
      e.preventDefault();
      if(!check())return result('Запиши длину или площадь числом в указанных единицах.');
      v.tried=true;
      if(check().right){
        if(v.checkedAt&&v.checkedAt!==v.station+1)v.confirmed=true;
        v.checkedAt=v.station+1;
        v.passed=true;
      }
      draw();save();
    };
    q('[data-help]').onclick=e=>{
      const hint=q('.sm-hint');
      hint.hidden=!hint.hidden;
      e.currentTarget.setAttribute('aria-expanded',String(!hint.hidden));
      if(!hint.hidden){v.help=true;save();}
    };
    q('textarea').value=v.reason;
    q('textarea').oninput=e=>{v.reason=e.target.value;save();};
    q('.sm-warning').textContent=record.warning;
    host.querySelectorAll('details').forEach(el=>el.ontoggle=()=>{
      if(el.open){v.help=true;save();}
      explain();
    });
    draw();
  }
  window.SimLighthouse={preview,survey,chart,mount};
})();
