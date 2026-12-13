/* Локальные модели. Точки пересечения считаются отдельно от отрисовки кривых. */
function mountPlot(element, taskId) {
  'use strict';
  const plots = {
    start: [-1, 7, .1, 2, [-1, 0, 2, 4, 6], 'y = |x² − 4|', 'y = a'],
    fold:  [-1, 5, .1, 1, [-1, 0, 1, 2, 4], 'y = |x² − 2|', 'y = a'],
    cubic: [-4, 4, .1, 0, [-3, -2, 0, 2, 3], 'y = x³ − 3x', 'y = a'],
    geo2: [-18, 13, .5, 4, [-15, -2.5, 10, 12], 'x² + y² = 25', '3x + 4y = 2a + 5'],
    geo5: [-2, 20, .2, 12, [-1, 0, 8, 12, 16, 18], '|x| + |y| = 4', 'x² + y² = a'],
    geo8: [-3, 5, .05, 1, [-2, 0, 2, 3, 4.25, 5], 'x² + y² = 4', 'y = x² − a'],
    length: [-3, 7, .1, 0, [-3, .5, 2, 3.5, 6], '|x − 1|', '|2x − a|']
  };
  if (!Object.hasOwn(plots, taskId)) return false;
  const [lo, hi, step, initial, stops, fixed, moving] = plots[taskId];
  const ink = '#132f46', teal = '#007567', gold = '#c25312';
  const fmt = n => String(+n.toFixed(5)).replace('.', ',').replace('-', '−');
  function fraction(n, d) {
    n = Math.round(n);
    let x = Math.abs(n), y = d;
    while (y) [x, y] = [y, x % y];
    return fmt(n / x) + (x === d ? '' : '/' + d / x);
  }
  element.innerHTML = `
    <div class="pl-lab">
      <style>
        .pl-lab {color:#132f46;line-height:1.4;max-width:480px;margin:auto;font-size:16px}
        .pl-lab .pl-legend,.pl-lab .pl-stops,.pl-lab .pl-range {display:flex;align-items:center;flex-wrap:wrap;gap:4px 10px;justify-content:center}
        .pl-lab .pl-legend {font-size:15px;font-weight:650}
        .pl-lab .pl-legend span::before {display:inline-block;content:"";width:16px;margin-right:5px;border-top:3px solid currentColor;vertical-align:middle}
        .pl-lab .pl-legend span+span::before {border-top-style:dashed}
        .pl-lab .pl-drawing svg {display:block;max-height:266px;width:100%;margin:4px auto}
        .pl-lab .pl-range {flex-wrap:nowrap;font-size:18px;justify-content:space-between}
        .pl-lab .pl-range input {flex:1;min-width:0;width:45%;margin:0;padding:0;cursor:pointer;accent-color:#c25312;height:36px}
        .pl-lab .pl-value {min-width:5em;color:#a8460e;font-variant-numeric:tabular-nums}
        .pl-lab .pl-stops {gap:5px;margin:4px 0 9px}
        .pl-lab .pl-stops button {box-sizing:border-box;background:#fff;color:#183d52;border:1px solid #afc5ca;border-radius:9px;cursor:pointer;font:600 15px/1 system-ui;padding:7px 9px;min-width:36px;min-height:36px;width:auto;box-shadow:none}
        .pl-lab .pl-stops button:hover {background:#f3f8f9}
        .pl-lab .pl-stops button[aria-pressed=true] {color:#fff;border-color:#a8460e;background:#a8460e}
        .pl-lab :focus-visible {outline:3px solid #007567;outline-offset:2px}
        .pl-lab .pl-report {font-size:15px;overflow-wrap:anywhere}
        .pl-lab .pl-report strong {display:block;font-size:16px;margin-bottom:3px}
      </style>
      <div class="pl-legend"><span style="color:${teal}">${fixed}</span><span style="color:${gold}">${moving}</span></div>
      <div class="pl-drawing"></div>
      <label class="pl-range"><strong class="pl-value"></strong>
        <input aria-label="Изменить параметр a" type="range" min="${lo}" max="${hi}" step="${step}" value="${initial}">
      </label>
      <div class="pl-stops" role="group" aria-label="Установить значение a">${stops.map(n =>
        `<button type="button" data-pl-a="${n}" aria-label="a = ${fmt(n)}">${fmt(n)}</button>`).join('')}</div>
      <div class="pl-report" role="status" aria-atomic="true"></div>
    </div>`;
  const root = element.querySelector('.pl-lab');
  const range = root.querySelector('input');
  const buttons = root.querySelectorAll('button');
  const isGeo = taskId.startsWith('geo');
  const isLength = taskId === 'length';
  const W = 336, H = 216;
  const ymax = {geo2:6.4,geo5:5.4,geo8:2.75}[taskId];
  const sy = isGeo ? H/(2*ymax) : taskId==='cubic' ? 22 : taskId==='start' ? 22.5 : 26;
  const sx = isGeo ? sy : taskId==='cubic' ? 63 : isLength ? 26 : 44;
  const X = x => W/2 + sx*(isLength ? x-1 : x);
  const Y = y => (isGeo || taskId==='cubic' ? H/2 : H-39) - sy*y;
  const xy = (x,y) => X(x).toFixed(2)+','+Y(y).toFixed(2);
  const edge = (x,y,u,v,c,w=1,d='') => `<line x1="${X(x)}" y1="${Y(y)}" x2="${X(u)}" y2="${Y(v)}" stroke="${c}" stroke-width="${w}" stroke-dasharray="${d||'none'}"/>`;
  const curve = (pts, c, dash=false) => `<polyline points="${pts.map(([x,y])=>xy(x,y)).join(' ')}" fill="none" stroke="${c}" stroke-width="2.8" stroke-linejoin="round" stroke-dasharray="${dash?'7 3':'none'}"/>`;
  const dot = (x,y) => `<circle cx="${X(x)}" cy="${Y(y)}" r="4.7" stroke="white" fill="${ink}" stroke-width="1.55"/>`;
  const circle = (r,c,dash=false) => `<circle cx="${X(0)}" cy="${Y(0)}" r="${r*sx}" stroke="${c}" stroke-width="2.8" fill="none" stroke-dasharray="${dash?'7 3':'none'}"/>`;
  const label = (x,y,t) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="14" font-family="system-ui" fill="#405e70" stroke="#fff" stroke-width="3" paint-order="stroke">${t}</text>`;
  const samples = (f, extra=[]) => [...Array.from({length:281},(_,i)=>(i-140)/35), ...extra].sort((a,b)=>a-b).map(x=>[x,f(x)]);
  function axes() {
    let g = '<rect width="100%" height="100%" fill="#fff"/>', ticks = '';
    const by = taskId==='geo2' ? 5 : taskId==='geo5' ? 4 : 2;
    for(let i=-10;i<=10;i++){
      if (i) {
        g += edge(i,-10,i,10,'#e1ebed')+edge(-14,i,14,i,'#e1ebed');
        if(i%by===0 && X(i)>15 && X(i)<W-23) ticks+=label(X(i),Y(0)+17,fmt(i));
        if(i%by===0 && Y(i)>24 && Y(i)<H-10) ticks+=label(X(0)-14,Y(i)+5,fmt(i));
      }
    }
    return g+edge(-14,0,14,0,'#8099a2',1.3)+edge(0,-10,0,10,'#8099a2',1.3)+
      ticks+label(W-9,Y(0)-7,'x')+label(X(0)+12,14,'y')+label(X(0)-10,Y(0)+17,'0');
  }
  const grid = axes();
  function draw(){
    const a = +range.value;
    const points = [];
    function add(x,y) {
      if(!points.some(([u,v])=>Math.hypot(u-x,v-y)<1e-7)) points.push([x,y]);
    }
    let graph = '', why = '', result = '';
    if(taskId==='start'||taskId==='fold'){
      const c = taskId==='start'?4:2;
      graph = curve(samples(x=>Math.abs(x*x-c),[-Math.sqrt(c),Math.sqrt(c)]),teal)+edge(-5,a,5,a,gold,2.6,'7 3');
      if(a>=0) for(const t of [c+a,c-a]) if(t>=0){add(Math.sqrt(t),a);add(-Math.sqrt(t),a)}
      why = a<0 ? 'Горизонталь ниже оси x. Модуль не бывает отрицательным.' :
        a===0 ? 'Обе ветви дают одно и то же уравнение x² = '+c+'. Каждую точку считаем один раз.' :
        a===c ? 'Внутренние точки совпали при x = 0. На внешних ветвях осталось ещё две точки.' :
        a<c ? 'Оба числа '+fmt(c+a)+' и '+fmt(c-a)+' положительны. Каждому значению x² отвечают два корня.' :
        'Вершина средней дуги ниже прямой. Остались только внешние пересечения.';
    } else if(taskId==='cubic'){
      const f=x=>x*x*x-3*x;
      graph = curve(samples(f),teal)+edge(-4,a,4,a,gold,2.6,'7 3');
      // На каждом промежутке монотонности берём ровно один корень, если уровень достигнут.
      for(const [b,e] of [[-3,-1],[-1,1],[1,3]]){
        if(a===f(b)) add(b,a);
        else if(a===f(e)) add(e,a);
        else if((f(b)-a)*(f(e)-a)<0) {
          let l=b,r=e;
          for(let i=0;i<50;i++){
            const m=(l+r)/2;
            if ((f(l)-a)*(f(m)-a)<=0) r=m; else l=m;
          }
          add((l+r)/2,a);
        }
      }
      why = Math.abs(a)===2 ? 'В точке касания один корень, хотя он кратный. Есть ещё одно пересечение.' :
        Math.abs(a)<2 ? 'Горизонталь проходит между экстремумами и пересекает все три участка монотонности.' :
        'Оба экстремума по одну сторону от прямой. Она пересекает только одну ветвь.';
    } else if(taskId==='geo2'){
      const d=(2*a+5)/5, u=.6*d, v=.8*d, r=Math.abs(d);
      graph=circle(5,teal)+curve([[-12,(2*a+41)/4],[12,(2*a-31)/4]],gold,true);
      if (r>0) graph+=edge(0,0,u,v,ink,1.6,'3 3');
      if (r>1.25) {
        const m=Math.sign(d)*.54;
        graph+=curve([[u-.6*m,v-.8*m],[u+.2*m,v-1.4*m],[u+.8*m,v-.6*m]],ink);
      }
      if(r<=5){
        const k=Math.sqrt(25-d*d);
        add(u+.8*k,v-.6*k);add(u-.8*k,v+.6*k);
      }
      why='Расстояние от центра до прямой равно '+fmt(r)+'. '+(r===5?'Оно равно радиусу. Это касание.':r>5?'Это больше радиуса. Прямая проходит снаружи.':'Оно меньше радиуса. Прямая пересекает окружность дважды.');
    } else if(taskId==='geo5'){
      graph=curve([[-4,0],[0,4],[4,0],[0,-4],[-4,0]],teal);
      if (a>0) graph+=circle(Math.sqrt(a),gold,true);
      if (a===0) graph+=`<circle cx="${X(0)}" cy="${Y(0)}" r="3.2" fill="${gold}"/>`;
      if (a>=8&&a<=16) for (const k of [-1,1]){
        const x=2+k*Math.sqrt((a-8)/2);
        for (const i of [-1,1]) for (const j of [-1,1]) add(i*x,j*(4-x));
      }
      why=a<0 ? 'Сумма квадратов не может быть отрицательной.' : a===0 ? 'Второе уравнение задаёт только начало координат. Оно внутри ромба.' :
        a<8 ? 'Вся окружность внутри ромба.' : a===8 ? 'Окружность касается середины каждой стороны.' :
        a<16 ? 'На каждой из четырёх сторон по два пересечения.' :
        a===16 ? 'Вершина принадлежит двум сторонам, но даёт только одно решение.' : 'Весь ромб внутри окружности.';
    } else if(taskId==='geo8'){
      graph=circle(2,teal)+curve(samples(x=>x*x-a),gold,true);
      const D=17-4*a;
      if(D>=0) for(const k of [-1,1]){
        const y=(-1+k*Math.sqrt(D))/2;
        if(Math.abs(y)<=2){
          const x=Math.sqrt(4-y*y);
          add(x,y); add(-x,y);
        }
      }
      why=a<-2 ? 'Вершина параболы выше окружности.' : a===-2 ? 'Вершина касается окружности сверху. Получили только x = 0.' :
        a<2 ? 'Вершина внутри окружности. Каждая ветвь выходит из неё один раз.' :
        a===2 ? 'Одна точка на оси y и две симметричные точки вне оси.' :
        a<4.25 ? 'Два допустимых значения y, каждому отвечают два противоположных x.' :
        a===4.25 ? 'Единственному значению y = −1/2 соответствуют две точки касания.' :
        'Уравнение y² + y + a − 4 = 0 не имеет действительных корней.';
    } else if(isLength){
      const l=Math.min(a-1,(a+1)/3), r=Math.max(a-1,(a+1)/3);
      const V=(k,b)=>[[-6,Math.abs(-6*k-b)],[b/k,0],[8,Math.abs(8*k-b)]];
      graph=curve(V(1,1),teal)+curve(V(2,a),gold,true);
      for(const x of [l,r]){
        graph+=edge(x,0,x,Math.abs(x-1),ink,1.5,'3 3');
        add(x,Math.abs(x-1));
      }
      graph+=edge(l,0,r,0,ink,5)+dot(l,0)+dot(r,0);
      result=a===2 ? 'x = 1. Длина равна 0' :
        'x ∈ ['+fraction(30*l,30)+'; '+fraction(30*r,30)+']. Длина равна '+fraction(30*(r-l),30);
      why=a===2?'Вершины совпали. При остальных x оранжевый график выше.' :
        'На выделенном отрезке оранжевый график не выше зелёного. Оба конца входят в ответ.';
    }
    if(!result) result=(isGeo?'Число общих точек':'Число разных корней')+' при a = '+fmt(a)+' — '+points.length;
    root.querySelector('.pl-drawing').innerHTML=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" overflow="hidden" role="img" aria-label="${fixed} и ${moving}. ${result}">${grid}${graph}${points.map(p=>dot(...p)).join('')}</svg>`;
    root.querySelector('.pl-value').textContent='a = '+fmt(a);
    root.querySelector('.pl-report').innerHTML='<strong>'+result+'</strong>'+why;
    buttons.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.plA===a)));
  }
  range.addEventListener('input',draw);
  buttons.forEach(b=>b.addEventListener('click',()=>{range.value=b.dataset.plA;draw()}));
  draw();
  return true;
}
