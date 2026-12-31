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
  function chart(m,opts={}){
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
    const shown=trial&&y+4*guess<h-10;
    const caption='Вид сверху. A, B и C лежат на берегу. AL и CD перпендикулярны AC. Из D маяк L виден через B. '+
      'AB = '+ab+' м, BC = '+bc+' м, '+(hidden?'найди CD.':'CD = '+cd+' м.')+
      (solved||predict?' AL = '+distance+' м.':'')+
      (base?' Выделено основание AC.':'')+(trial?' Твоя отметка '+(guess<cd?'ближе к C, чем нужно.':'дальше от C, чем нужно.'):'');
    // Until a prediction, display the perpendicular, without the intersection.
    // If a trial misses, put the cross at the submitted distance, never clamp it.
    const ruler=hidden?
      `<path d="M${C}V${h-12}" stroke="${sun}" stroke-width="3" stroke-dasharray="6 7"/>
       ${trial?`<path d="M${B}L${D}" stroke="${mint}" stroke-width="3"/>${pin(D,mint)}`:''}
       ${shown?`<g data-trial transform="translate(${cx},${y+4*guess})"><path d="M-8-8L8 8M8-8L-8 8" stroke="#ff9e82" stroke-width="5"/></g>`:''}
       ${label(cx+42,y+75,'CD?',sun)}`:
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
      ${ruler}${shore}${highlight}${marks}${arc(-1)}${hidden&&!trial?'':arc(1)}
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
    v.passed=!!(v.passed&&v.tried&&v.checkedAt>0&&v.checkedAt<=plan.stations.length&&
      SimRecords.response({answer:firstAnswer},v.answer)?.right);
    v.confirmed=false;
    let entry;
    function select(){
      entry=v.passed&&v.checkedAt!==v.station+1?
        journal.open('sighting.'+site+'.'+v.station,{answer:'',tried:false,help:false}):record;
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
    const solution=q('.sm-calculation'), tangent=q('.sm-notes details');
    const warn=()=>{q('.sm-warning').textContent=record.warning||entry.warning;};
    const save=(target=entry)=>{target.save();warn();};
    const result=(s,ok=false)=>{message.className='sm-feedback '+(ok?'sm-good':'sm-error');message.textContent=s;};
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
        if(predict())return result('Верно. Из новой точки D маяк виден через B. '+(area?'Площадь осталась той же.':'Расстояние AL не изменилось.')+' Почему?',true);
        return result('Верно. Передвинь B и предскажи, где теперь должна стоять точка D.',true);
      }
      if(n<=0)return result('Здесь нужна положительная величина. Проверь знак и число.');
      if(predict()){
        const old=survey(site,v.checkedAt-1);
        if(area&&n===m.area)return result('Это площадь в м². Теперь ищем длину CD в метрах. Какая сторона ей соответствует?');
        const off=m.C[1]+4*n>=(area?398:414)-10;
        const position=off?'Твоя отметка за краем плана.':n<m.cd?'Крестик ближе к C, чем нужно.':'Крестик дальше от C, чем нужно.';
        const cue=n===old.cd?'Это прежняя длина CD. ':n===m.distance?'Это длина AL. ':'';
        return result(cue+position+' Сравни BC с AB. Как изменится CD по сравнению с AL?');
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
        predict()?'Сравни два положения. Сдвинулись ли точки A, C и L?':'Передвинь B на один шаг и сравни прежнее и новое значения BC.';
      if(predict())return `От AL переходим к CD. Для такого же перехода от AB к BC на что нужно умножить ${m.ab}, чтобы получить ${m.bc}?`;
      if(area&&sub?.value===m.distance)return `Сложи длины выделенных отрезков AB и BC. Сумма ${m.ab} + ${m.bc} даст длину основания AC.`;
      if(area&&sub?.value===m.area*2)return 'Проведи через L прямую, параллельную AC. Дострой прямоугольник и посмотри, как диагональ LC делит его.';
      if(area&&sub?.value===m.ab*m.distance/2)return `Дополни основание длиной ${m.ab} м отрезком BC. Высота AL останется прежней.`;
      if(sub)return m.ab===m.bc?'Здесь AB и BC равны. Сравни AL и CD. Как это поможет определить высоту LAC?':
        `BC соответствует AB. На что умножить ${m.bc}, чтобы получить ${m.ab}? Примени тот же множитель к длине CD.`;
      return 'Найди два прямых угла и вертикальные углы при B. Какие стороны лежат напротив этих вертикальных углов?';
    }
    let lastHint=null;
    function draw(){
      const m=model(),second=predict(),row=entry.state;
      const sub=row.tried?check():null;
      if(hint.hidden||sub)lastHint=sub;
      const base=area&&!second&&!hint.hidden&&lastHint?.value===m.distance;
      const solved=!!sub?.right;
      map.innerHTML=chart(m,{predict:second,solved,guess:sub?.value,base});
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
      q('.sm-direct').textContent=second?'Из D на перпендикуляре к берегу в точке C нужно видеть маяк через B.':
        cape?'Прямые AL и CD перпендикулярны берегу AC. Из D маяк L виден через B.':
        'Двигай B. Точка D смещается так, чтобы из неё маяк был виден через B.'+(area?' LC — пунктир.':'');
      q('.sm-response label span').textContent=second?'Длина CD, м':area?'Площадь LAC, м²':'Расстояние AL, м';
      if(answer.value!==row.answer)answer.value=row.answer;
      hint.textContent=hint.hidden?'':clue(m,lastHint);
      q('[data-help]').setAttribute('aria-expanded',String(!hint.hidden));
      q('[data-help]').textContent=hint.hidden?'Подсказка':'Скрыть';
      explain(m);feedback(m,sub);warn();
    }
    function move(step){
      if(step===v.station||step<0||step>=plan.stations.length)return;
      const focus=document.activeElement;
      v.station=step;
      if(!v.passed)v.tried=false;
      hint.hidden=true;
      solution.open=tangent.open=false;
      select();draw();save(record);
      if((focus===q('[data-left]')||focus===q('[data-right]'))&&focus.disabled)range.focus({preventScroll:true});
    }
    let drag=null;
    map.onpointerdown=e=>{
      if(cape)return;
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
      if(!sub){result('Введи число или дробь в указанных единицах.');reveal(message);return;}
      entry.state.tried=true;
      if(!predict()&&sub.right){v.checkedAt=v.station+1;v.passed=true;}
      draw();save();reveal(message);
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
