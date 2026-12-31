/* Four consequences of the triangle area formula, after the investigation in § 2. */
(function (root) {
  'use strict';

  const ink = '#102f3d', teal = '#076b61', paper = '#f8f6ed';
  const gold = '#ffdf91', orange = '#ff925e', mint = '#a4ded1';
  const css = `
    .atr-root { container-type:inline-size; color:${ink}; margin:1.6rem 0; line-height:1.48; font-size:16px }
    .atr-root * { box-sizing:border-box }
    .atr-root h3 { font-size:1.22em; line-height:1.2; margin:.6em 0 }
    .atr-root p { margin:0 0 .65em }
    .atr-tabs,.atr-options,.atr-answers { display:grid; gap:6px; grid-template-columns:repeat(2,minmax(0,1fr)) }
    .atr-options,.atr-answers { grid-template-columns:repeat(3,minmax(0,1fr)); margin:.7em 0 }
    .atr-root button { min-width:0; min-height:44px; padding:7px 3px; border-radius:10px;
      color:${ink}; background:white; border:1px solid #90b4af; font:inherit; font-size:15px;
      line-height:1.24; font-weight:650; cursor:pointer; overflow-wrap:anywhere }
    .atr-root button:hover { border-color:${teal}; background:#ebf7f5 }
    .atr-root button[aria-selected="true"] { color:white; background:${ink}; border-color:${ink} }
    .atr-root button[aria-pressed="true"] { color:white; background:${teal}; border-color:${teal} }
    .atr-root :focus-visible { outline:3px solid #b34a10; outline-offset:2px }
    .atr-panel { display:grid; gap:12px; grid-template-columns:minmax(0,1fr); align-items:center }
    .atr-image { border-radius:14px; background:${paper}; padding:4px 0 }
    .atr-image svg { display:block; margin:auto; width:100%; max-width:352px; height:auto }
    .atr-image svg text { fill:${ink}; text-anchor:middle; font:bold 15px system-ui,sans-serif }
    .atr-feedback { border-left:4px solid ${teal}; padding:8px 11px; background:#edf7f4; border-radius:0 10px 10px 0 }
    .atr-feedback:empty { display:none }
    .atr-check:not(:empty) { margin-top:.65em }
    .atr-equation { display:inline-block; white-space:nowrap; font-size:16px }
    .atr-feedback p:last-child { margin-bottom:0 }
    .atr-root details { margin-top:.75em }
    .atr-root summary { cursor:pointer; color:${teal}; font-weight:650; padding:.45em 0 }
    .atr-frac { display:inline-grid; grid-template-rows:auto auto; text-align:center;
      vertical-align:middle; line-height:1.1; padding:0 .06em; margin:.12em 0 }
    .atr-frac span:first-child { border-bottom:1px solid; padding:0 .14em .1em }
    .atr-frac span:last-child { padding-top:.1em }
    @container (min-width:540px) {
      .atr-tabs { grid-template-columns:repeat(4,minmax(0,1fr)) }
      .atr-panel { grid-template-columns:minmax(242px,43%) minmax(0,1fr); gap:18px }
    }
    @media print { .atr-root button { color:${ink} !important } .atr-panel { break-inside:avoid } }`;

  const frac = (top, bottom) =>
    `<span class="atr-frac"><span>${top}</span><span>${bottom}</span></span>`;
  const line = (a,b,stroke=ink,width=1.6,dash='') =>
    `<path d="M${a}L${b}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-dasharray="${dash}"/>`;
  const poly = (points,fill) =>
    `<polygon points="${points.join(' ')}" fill="${fill}" stroke="${ink}" stroke-width="1.5" stroke-linejoin="round"/>`;
  const label = (x,y,text) => `<text x="${x}" y="${y}">${text}</text>`;
  const dot = p => `<circle cx="${p[0]}" cy="${p[1]}" r="2.5" fill="${ink}"/>`;
  const foot = ([x,y],[a,b],[c,d]) => {
    const u=c-a, v=d-b, k=((x-a)*u+(y-b)*v)/(u*u+v*v);
    return [a+k*u,b+k*v];
  };

  // Build the two inner edges along the actual rays, including sloping tangents.
  function right(o,a,b) {
    const along = ([x,y]) => {
      const dx=x-o[0], dy=y-o[1], k=8/Math.hypot(dx,dy);
      return [dx*k,dy*k];
    };
    const [x,y]=along(a), [u,v]=along(b);
    return `<path data-right-angle="" d="M${o[0]+x},${o[1]+y}l${u},${v}l${-x},${-y}" fill="none" stroke="${ink}" stroke-width="1.5"/>`;
  }

  const stories = [
    {
      tab:'Медиана', title:'Когда две части равновелики?',
      given:'AB = 6 см, CH = 4 см. Площадь ABC равна 12 см².',
      prompt:'Выбери длины AM и MB в сантиметрах. Когда площади двух частей совпадут?',
      group:'Длины AM и MB в сантиметрах', options:['2 и 4','3 и 3','4 и 2'],
      draw(i) {
        const a=[26,152], b=[218,152], c=[53,24], h=[53,152];
        const left=2+Math.max(i,0), m=[26+32*left,152];
        const fig=poly([a,m,c],gold)+poly([m,b,c],mint)+line(c,h,teal,1.8,'4 3')+
          right(h,m,c)+line(c,m,ink,2.2)+dot(m)+label(20,172,'A')+label(53,172,'H')+
          label(m[0],172,'M')+label(224,172,'B')+label(53,17,'C')+label(65,121,'4');
        const result=i<0?'':`<p>У треугольников AMC и MBC общая высота CH. Каждый сантиметр основания даёт 4 : 2 = 2 см² площади.</p>
          <p>Слева ${left} · 2 = ${left*2} см², справа ${6-left} · 2 = ${(6-left)*2} см².</p>
          <p>${left===3?'<b>CM — медиана.</b> Она делит основание пополам, поэтому равны и площади.':'Пока площади разные. Как передвинуть M, чтобы получить по 6 см²?'}</p>`;
        return {fig,result,desc:`Точка M делит AB на ${left} и ${6-left} см. CH перпендикулярна AB.`};
      },
      why:'Почему достаточно сравнить основания?',
      reason:`Если высоты двух треугольников равны h, обе площади получаются умножением основания на одно и то же число ${frac('h',2)}. Поэтому отношение площадей равно отношению оснований. Это верно и для разных треугольников с равными высотами.`
    },
    {
      tab:'Катеты', title:'Где высота без нового построения?',
      given:'В прямоугольном треугольнике ABC катеты AB = 6 см и AC = 4 см.',
      prompt:'Возьми AB за основание. Какая сторона уже служит высотой к нему?',
      group:'Выбери высоту к AB', options:['AB','BC','AC'],
      draw(i) {
        const a=[26,152], b=[218,152], c=[26,24], d=[218,24];
        const fig=(i===2?poly([b,d,c],mint)+right(d,c,b)+label(223,18,'D'):'')+
          poly([a,b,c],gold)+line(a,b,teal,3)+
          (i>=0?line(...[[a,b],[b,c],[a,c]][i],i===2?teal:'#b34a10',3):'')+
          right(a,b,c)+label(19,170,'A')+label(223,170,'B')+label(20,17,'C')+
          label(122,171,'6')+label(12,93,'4');
        const result=[
          'AB — выбранное основание. Высота выходит из противоположной вершины C. Какая сторона проходит через неё под прямым углом к AB?',
          'BC идёт из C, но образует с AB острый угол. У какой вершины стоит знак прямого угла?',
          '<b>Верно, AC ⟂ AB.</b> Диагональ BC делит прямоугольник на два равных треугольника. На каждый приходится половина площади. Получаем 6 · 4 : 2 = 12 см².'
        ][i]||'';
        return {fig,result,desc:'Прямой угол при A. AB лежит горизонтально, AC вертикально.'+(i===2?' Треугольник дополнен до прямоугольника ABDC.':'')};
      },
      why:'Что изменится, если выбрать AC?',
      reason:`Теперь высотой служит AB. В прямоугольном треугольнике каждый катет перпендикулярен другому. Площадь равна половине произведения катетов.`
    },
    {
      tab:'Равный угол', title:'Как уменьшить треугольник в два шага?',
      given:'№ 577а. Точка D лежит на AB, точка E — на AC. AB = 5 см, AC = 6 см, AD = 3 см, AE = 2 см. Площадь ABC равна 10 см².',
      prompt:'Найди площадь ADE. Сначала замени B на D, потом C на E. Откуда каждый раз проводить общую высоту?',
      group:'Сравнить площади треугольников', options:['ABC','ADC','ADE'],
      draw(i) {
        // With AB = 5 the height of ABC is 4. Use scale 36 and AC = 6.
        const a=[25,164], b=[205,164], c=[25+36*Math.sqrt(20),20], d=[133,164], e=[25+12*Math.sqrt(20),116];
        const h=foot(c,a,b), k=foot(d,a,c);
        const fig=poly([a,b,c],gold)+(i>0?poly([a,d,c],mint):'')+
          (i===1?line(c,h,teal,1.8,'4 3')+right(h,d,c):'')+
          (i===2?poly([a,d,e],orange)+line(d,k,teal,1.8,'4 3')+right(k,c,d):'')+
          `<path d="M46,164 A21,21 0 0 0 ${25+7*Math.sqrt(5)},150" fill="none" stroke="${ink}" stroke-width="1.6"/>`+
          dot(d)+dot(e)+label(16,181,'A')+label(214,181,'B')+label(193,15,'C')+
          label(133,181,'D')+label(62,112,'E');
        const result=[
          'У большого и малого треугольников общий угол A. Для первого сравнения оставь C на месте и укороти только AB.',
          `Высота из C к AB у обоих треугольников одна. Основание AD составляет ${frac(3,5)} от AB. Площадь ADC равна 10 · ${frac(3,5)} = <b>6 см²</b>.`,
          `У ADC и ADE общая высота из D к прямой AC. Какую часть от AC составляет AE? Чтобы найти площадь ADC, выбери «ADC».`
        ][i]||'';
        return {fig,result,desc:['Угол A общий для ABC и ADE.','У ABC и ADC общая высота из C к прямой AB.','У ADC и ADE общая высота из D к прямой AC.'][Math.max(i,0)]};
      },
      check:{
        question:'Чему равна площадь ADE в см²?', options:['4','2','6'],
        feedback:[
          '4 см² — площадь оставшейся части EDC. Для ADE возьми основание AE длиной 2 см.',
          `Верно. AE составляет ${frac(2,6)} от AC. Площадь ADE равна 6 · ${frac(2,6)} = <b>2 см²</b>.`,
          '6 см² — площадь промежуточного треугольника ADC. Сделай второй шаг. Вместо AC возьми AE при той же высоте.'
        ]
      },
      why:'Как сравнить любые два треугольника с равным углом?',
      reason:`Совмести равные углы так, чтобы их стороны шли по одним лучам. Сначала сравни площади ADC и ABC по общей высоте из C, затем ADE и ADC по общей высоте из D. Перемножь отношения и сократи площадь ADC. Получишь <span class="atr-equation">${frac('S(ADE)','S(ABC)')} = ${frac('AD · AE','AB · AC')}.</span> Бери стороны, между которыми лежат равные углы.`
    },
    {
      tab:'Окружность', title:'Где спрятаны три равные высоты?',
      given:'В треугольник со сторонами 13, 14 и 15 см вписана окружность. Её центр O, радиус 4 см.',
      prompt:'Соедини O с вершинами, затем проведи радиусы к точкам касания. Что можно сложить?',
      group:'Дополнительные построения', options:['Начало','Три части','Радиусы'],
      draw(i) {
        // A 13–14–15 triangle at 12 pixels per unit. The incenter is 6 units right and 4 up from A.
        const a=[36,164], b=[204,164], c=[96,20], o=[108,116];
        const sides=[[a,b],[b,c],[c,a]];
        const fig=(i>0?sides.map(([u,v],j)=>poly([u,v,o],[gold,mint,orange][j])).join(''):poly([a,b,c],'none'))+
          `<circle cx="108" cy="116" r="48" stroke="${teal}" stroke-width="2" fill="none"/>`+
          (i===2?sides.map(([u,v])=>{
            const h=foot(o,u,v);
            return line(o,h,ink,1.6,'4 2')+right(h,u,o)+dot(h);
          }).join(''):'')+
          dot(o)+label(126,120,'O')+label(26,179,'A')+label(214,179,'B')+label(96,15,'C')+
          label(120,181,'14')+label(46,91,'13')+label(171,89,'15');
        const result=[
          'Три стороны касаются окружности. Как получить по треугольнику с каждой из этих сторон в основании?',
          'Треугольники AOB, BOC и COA вместе заполняют ABC. Их основания разные. Что общего у расстояний от O до этих сторон?',
          `Радиус к точке касания перпендикулярен стороне. У каждой части высота 4 см. Найди три площади и сложи.`
        ][i]||'';
        return {fig,result,desc:['Окружность касается трёх сторон ABC.','Треугольник разбит отрезками OA, OB и OC на три части.','Высоты трёх частей проведены из O в точки касания.'][Math.max(i,0)]};
      },
      check:{
        question:'Чему равна площадь ABC в см²?', options:['42','168','84'],
        feedback:[
          '42 см — сумма длин сторон. Как из периметра и общей высоты получить площадь?',
          '168 — произведение периметра на радиус. Для каждой части нужно взять половину произведения основания на высоту.',
          'Верно. Площади треугольников AOB, BOC и COA равны 28, 30 и 26 см². Вместе <b>84 см²</b>.'
        ]
      },
      why:'Почему площадь равна pr?',
      reason:`При основаниях a, b и c высота всех трёх частей равна r. Сложи их площади. Получится <span class="atr-equation">S = ${frac('ar + br + cr',2)}.</span> Вынеси r за скобки и обозначь полупериметр через p. Тогда <span class="atr-equation">S = ${frac('a + b + c',2)} · r = pr.</span> На рисунке p = 21 см.`
    }
  ];

  let count=0;
  function mount(el) {
    const uid='atr-'+(++count), choices=stories.map(()=>-1), answers=stories.map(()=>-1);
    el.innerHTML=`<style>${css}</style><section class="atr-root">
      <h3>Четыре опыта с площадью треугольника</h3>
      <div class="atr-tabs" role="tablist" aria-label="Выбери опыт">
        ${stories.map(({tab},i)=>`<button role="tab" id="${uid}-${i}" aria-controls="${uid}-story" type="button">${tab}</button>`).join('')}
      </div>
      <div role="tabpanel" id="${uid}-story" tabindex="0"></div>
    </section>`;
    const tabs=[...el.querySelectorAll('[role=tab]')], panel=el.querySelector('[role=tabpanel]');
    function open(index) {
      tabs.forEach((tab,i)=>{
        tab.setAttribute('aria-selected',String(index===i));
        tab.tabIndex=index===i?0:-1;
      });
      const s=stories[index];
      panel.setAttribute('aria-labelledby',tabs[index].id);
      panel.innerHTML=`<h3>${s.title}</h3><div class="atr-panel">
        <div class="atr-image"></div>
        <div><p>${s.given}</p><p><strong>${s.prompt}</strong></p>
          <div class="atr-options" role="group" aria-label="${s.group}">
            ${s.options.map(t=>`<button type="button">${t}</button>`).join('')}
          </div>
          <div class="atr-feedback" role="status" aria-atomic="true"></div>
          <div class="atr-check"></div>
          <details><summary>${s.why}</summary>${s.reason}</details>
        </div></div>`;
      const options=[...panel.querySelectorAll('.atr-options button')];
      function display(choice) {
        choices[index]=choice;
        options.forEach((b,j)=>b.setAttribute('aria-pressed',String(choice===j)));
        const {fig,result,desc}=s.draw(choice);
        panel.querySelector('.atr-image').innerHTML=`<svg viewBox="0 -6 246 200" role="img" aria-label="${desc}">${fig}</svg>`;
        panel.querySelector('.atr-feedback').innerHTML=result;
        const check=panel.querySelector('.atr-check');
        check.replaceChildren();
        if (choice!==2 || !s.check) return;
        const {question, options:items, feedback}=s.check;
        check.innerHTML=`<strong>${question}</strong>
          <div class="atr-answers" role="group" aria-label="${question}">
            ${items.map(t=>`<button type="button">${t}</button>`).join('')}
          </div><div class="atr-feedback" role="status" aria-atomic="true"></div>`;
        const buttons=[...check.querySelectorAll('button')];
        function answer(j) {
          answers[index]=j;
          buttons.forEach((b,k)=>b.setAttribute('aria-pressed',String(j===k)));
          check.querySelector('.atr-feedback').innerHTML=feedback[j]||'';
        }
        buttons.forEach((b,j)=>b.onclick=()=>answer(j));
        answer(answers[index]);
      }
      options.forEach((b,i)=>b.onclick=()=>display(i));
      display(choices[index]);
    }
    tabs.forEach((tab,i)=>{
      tab.onclick=()=>open(i);
      tab.onkeydown=e=>{
        const target={ArrowRight:(i+1)%tabs.length,ArrowLeft:(i+tabs.length-1)%tabs.length,Home:0,End:tabs.length-1}[e.key];
        if(target===undefined)return;
        e.preventDefault();
        open(target);tabs[target].focus();
      };
    });
    open(0);
  }
  root.AreaTriangleRelations={mount};
})(window);
