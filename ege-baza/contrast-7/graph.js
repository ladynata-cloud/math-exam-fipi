// Mathematical coordinates. A fourth component marks a selectable node.
// Change the whole curve for a new attempt, then derive every key from the same nodes.
(() => {
  'use strict';
  const {letters,question,shuffle}=window.EgeMatch;
  const curves={
    signs:[
      [[.3,-1.7,1],[1.2,-.7,1.1,1],[2.7,.95,1.1,1],[3.7,1.7,0],[4.8,.9,-1.2,1],[6.6,-.9,-1,1],[7.7,-1.7,0],[8.9,-.8,1.1,1],[10.3,1.6,0],[11.3,.7,-1,1],[12.3,-.5,-1]],
      [[.3,1.5,-1],[1.2,.6,-1,1],[2.3,-1.3,0],[3.4,-.6,1,1],[4.8,1,.9,1],[5.8,1.7,0],[7,.7,-1.1,1],[8.5,-1,-.9,1],[9.6,-1.6,0],[10.9,-.6,1.1,1],[12.2,.9,1]]
    ],
    zeros:[
      [[.3,.4,1.3],[1.4,1.5,0,1],[2.8,0,-1.4,1],[4.4,-1.4,0,1],[6,0,1.25,1],[7.4,1,.7,1],[8.5,1.5,0],[10.6,-1.25,0,1],[12,.5,1.2]],
      [[.4,-1,1.1],[1.3,0,1.1,1],[2.7,1.4,0,1],[3.9,.7,-.9,1],[5,0,-1.1,1],[6.5,-1.5,0,1],[8,0,1.2,1],[9.6,1.4,0],[11.8,-.8,-1]]
    ],
    maxima:[
      [[.35,-2,.7],[1.5,-1,2.3,1],[3.3,1.9,0,1],[5.2,.7,-1.1,1],[7.5,-1.5,0,1],[8.6,-.85,.95,1],[10,.5,.6,1],[12,1.2,.2]],
      [[.3,.3,.5],[2,1,.5,1],[3.5,1.55,0,1],[4.7,.6,-1.1,1],[6.5,-1.9,0,1],[7.7,-.8,2.3,1],[9.6,1.9,0,1],[12,-.55,-1.2]]
    ],
    signs4:[[[.4,-1.4,.5],[1.6,-.7,1.1,1],[3.3,1.2,1,1],[4.5,1.8,0],[6.1,.8,-1.1,1],[8.1,-1,-.9,1],[9.7,-1.7,0],[11.8,.4,1.1]]],
    slopes4:[[[.4,-1.2,.9],[2,.7,2.2,1],[3.3,2,0],[4.9,1.3,-.4,1],[7.3,-.6,-1.8,1],[8.8,-1.8,0],[10.7,-1,.7,1],[12.2,.3,.9]]],
    zeros4:[[[.5,.4,1.1],[2,1.6,0,1],[3.8,0,-1.3,1],[5.8,-1.5,0,1],[7.8,-.7,1.1,1],[9.2,.8,1],[11.8,1.7,.1]]]
  };
  function graph(family,variant) {
    const source=curves[family];
    // Alternate grids preserve the distinction between the four slopes/signs
    // and the extra distractor. Reflections must transform the tangent too.
    let nodes=source[variant]||source[0];
    if(!source[variant]) {
      if(family==='slopes4')nodes=nodes.map(([x,y,k,d])=>[x,y*.85,k*.85,d]);
      else if(family==='zeros4')nodes=nodes.map(([x,y,k,d])=>[12.6-x,-y,k,d]).reverse();
      else nodes=nodes.map(([x,y,k,d])=>[12.6-x,y,-k,d]).reverse();
    }
    let n=0;
    return nodes.map(([x,y,k,dot])=>({x,y,k,tag:dot?letters[n++]:''}));
  }
  const marked=nodes=>nodes.filter(p=>p.tag);
  const conditions=[
    ['Положительные значения','f(x) > 0','f′(x) > 0','signs',p=>p.y>0,p=>p.k>0],
    ['Отрицательные значения','f(x) < 0','f′(x) < 0','signs',p=>p.y<0,p=>p.k<0],
    ['Нули','f(x) = 0','f′(x) = 0','zeros',p=>p.y===0,p=>p.k===0],
    ['Разные знаки','f(x) > 0 и f′(x) < 0','f(x) < 0 и f′(x) > 0','signs',p=>p.y>0&&p.k<0,p=>p.y<0&&p.k>0],
    ['Наибольшее значение','Максимум f(x)','Максимум f′(x)','maxima',
      (p,i,all)=>p.y===Math.max(...all.map(t=>t.y)),(p,i,all)=>p.k===Math.max(...all.map(t=>t.k))]
  ];
  const set=(points,pred)=>points.filter(pred).map(p=>p.tag).join('');
  function pair(index,variant) {
    const [title,a,b,family,predA,predB]=conditions[index],nodes=graph(family,variant),dots=marked(nodes);
    return {mode:'pairs',id:'pair-7-'+index+'-'+variant,pos:7,nodes,title,labels:[a,b],type:['positive','negative','zeros','opposite','maxima'][index],single:index===4,
      prompt:index===4?'Выбери по одной точке среди отмеченных.':'Выбери все подходящие точки для каждой строки.',
      answers:[set(dots,predA),set(dots,predB)]};
  }
  function diagnose(task,answers) {
    const dots=marked(task.nodes);
    const idx=answers.findIndex((s,i)=>s!==task.answers[i]);
    if(idx<0)return null;
    const picked=answers[idx],other=task.answers[1-idx];
    const same=pred=>set(dots,pred)===picked;
    let text;
    if(task.single)text=idx?'Сравни крутизну подъёма в отмеченных точках. В самой высокой точке касательная горизонтальна.':'Сравни высоты точек по вертикали.';
    else if(task.type==='opposite')text='Сначала отфильтруй точки по высоте, затем проверь направление касательной в каждой из них.';
    else if(task.type==='zeros')text=picked===other?'Различай пересечение оси Ox и горизонтальную касательную.':idx?'Найди места, где касательная горизонтальна.':'Ищи точки на самой оси Ox.';
    else if(picked===other)text=idx?'Ты отметил высоту. Теперь проведи пальцем по графику слева направо и следи за наклоном.':'Ты выбрал по наклону. Для f(x) сравни высоту точки с осью Ox.';
    else if(idx&&task.type==='positive'&&same(p=>p.y>0&&p.k>0))text='Проверь точки ниже оси Ox. Где кривая уже поднимается?';
    else if(idx&&same(p=>task.type==='positive'?p.k<0:p.k>0))text='Проверь направление чтения. Двигайся слева направо, как показывает стрелка Ox.';
    else {
      const miss=dots.find(p=>picked.includes(p.tag)!==task.answers[idx].includes(p.tag));
      text='Посмотри на точку '+miss.tag+'. '+(idx?'Куда наклонена касательная слева направо?':'С какой стороны от оси Ox она расположена?');
    }
    return 'Строка '+(idx+1)+'. '+text;
  }
  const sign=x=>x>0?'> 0':x<0?'< 0':'= 0';
  const num=x=>String(Number(x.toFixed(3))).replace('.',',').replace('-','−');
  const signs=p=>'f(x) '+sign(p.y)+',  f′(x) '+sign(p.k);
  function matrix(index,variant) {
    const nodes=graph(['signs4','slopes4','zeros4'][index],variant),dots=marked(nodes);
    const trap=dots.find(p=>index===0?p.y>0&&p.k<0:index===1?p.y<0&&p.k>0:p.y===0);
    const explanation=p=>(p.y===0?'На оси Ox':p.y>0?'Выше оси Ox':'Ниже оси Ox')+', '+
      (p.k===0?'касательная горизонтальна':p.k>0?'касательная поднимается':'касательная опускается')+'.';
    const rows=dots.map(p=>({key:p.tag,label:'Точка '+p.tag,reason:explanation(p),
      hint:index===1?'Определи направление наклона и сравни крутизну с другой точкой того же направления.':'Проверь отдельно высоту относительно Ox и наклон касательной.'}));
    const options=Object.fromEntries(dots.map(p=>[p.tag,index===1?num(p.k):signs(p)]));
    options.twin=index===1?num(-trap.k):signs(index?{y:0,k:1}:{y:1,k:0});
    const anchor=question('В точке '+trap.tag+' от чего зависит знак производной?',[
      ['slope','От наклона касательной слева направо',explanation(trap)],
      ['height','От высоты точки над осью Ox','Высота определяет значение f(x). '+explanation(trap)],
      ['x','От положения слева или справа от Oy','Сравни разные наклоны справа от оси Oy. '+explanation(trap)]
    ]);
    return {pos:7,id:'match-7-'+index+'-'+variant,title:['Знаки','Значения производной','Нули и знаки'][index],nodes,
      prompt:index===1?'Сопоставь точки и значения f′(x).':'Сопоставь точки и знаки f(x), f′(x).',
      options,rows,trap:trap.tag,twinHint:'Посмотри чуть левее и правее точки. Куда идёт касательная?',anchor};
  }
  // The draft alternates between a correct observation and a plausible mistake.
  function audit(index) {
    const nodes=graph(['signs','signs','zeros','signs','maxima'][index],0);
    const tag=['А','В','Г','Д','Б'][index],p=marked(nodes).find(point=>point.tag===tag);
    const assertion=index%2===1?p.k:index===4?1:index===2?0:-1;
    const trueClaim=sign(assertion)===sign(p.k);
    const quote='«В точке '+tag+' '+['график ниже Ox, поэтому','график идёт вниз, значит','график пересекает Ox, поэтому','график поднимается, значит','функция достигает максимума, поэтому'][index]+' f′(x) '+sign(assertion)+'».';
    const verdict=trueClaim?'Верно. ':'Ошибка. ';
    const observation=p.k===0?'На гладкой вершине касательная горизонтальна.':p.k>0?'Касательная поднимается слева направо.':'Касательная опускается слева направо.';
    const choices=shuffle([
      {id:'tangent',label:verdict+observation,why:signs(p)+'. '+observation},
      {id:'height',label:(p.y===0?'Верно. ':'Ошибка. ')+'Знак производной совпадает со знаком f(x).',why:'Высота определяет f(x). Проследи отдельно направление движения кривой.'},
      {id:'x',label:'Верно. Производная положительна, если x > 0.',why:'Все отмеченные точки справа от Oy. Сравни наклоны хотя бы двух из них.'},
      {id:'mirror',label:'Ошибка. Смотри на наклон справа налево.',why:'Стрелка оси Ox показывает направление возрастания x.'}
    ]);
    return {pos:7,mode:'audit',id:'audit-7-'+index,title:'Чужое рассуждение',nodes,prompt:quote,choices,correct:'tangent'};
  }
  // One square unit in both directions keeps tangent angles and slopes faithful.
  function draw(nodes,selected='',lens='',interactive=true) {
    const xy=(x,y)=>(16+26*x).toFixed(3)+' '+(77-26*y).toFixed(3);
    let d='M'+xy(nodes[0].x,nodes[0].y);
    for(let i=1;i<nodes.length;i++) {
      const p=nodes[i-1],q=nodes[i],dx=(q.x-p.x)/3;
      d+=' C'+xy(p.x+dx,p.y+p.k*dx)+' '+xy(q.x-dx,q.y-q.k*dx)+' '+xy(q.x,q.y);
    }
    const t=marked(nodes).find(p=>p.tag===lens);
    let aid='';
    if(t) {
      const delta=Math.min(1.15,1.45/Math.hypot(1,t.k),(2.8-Math.abs(t.y))/(Math.abs(t.k)||1));
      aid='<path stroke="#99551a" stroke-width="2" stroke-dasharray="3 3" d="M'+xy(t.x,t.y)+' V77"/>'+
        '<path stroke="#b44118" stroke-width="2.5" marker-end="url(#arrow)" d="M'+xy(t.x-delta,t.y-t.k*delta)+' L'+xy(t.x+delta,t.y+t.k*delta)+'"/>';
    }
    return '<svg viewBox="0 0 360 154" role="group" aria-label="График y = f(x). Ось x направлена вправо, ось y вверх.">'+
      '<defs><pattern id="grid" x="16" y="77" width="26" height="26" patternUnits="userSpaceOnUse"><path d="M26 0H0V26" fill="none" stroke="#dbe6e1" stroke-width="1.5"/></pattern>'+
      '<marker id="arrow" markerWidth="5" markerHeight="5" refX="4" refY="2.5" orient="auto"><path d="M0 0L5 2.5L0 5Z" fill="#b44118"/></marker></defs>'+
      '<rect width="360" height="154" fill="url(#grid)"/><path d="M6 77H355l-6 -3m6 3l-6 3M16 149V5l-3 6m3-6l3 6" fill="none" stroke="#526d67" stroke-width="1.4"/>'+
      '<g fill="#314d49" font-size="12"><text x="345" y="95">x</text><text x="3" y="13">y</text><text x="3" y="91">0</text></g>'+
      '<path d="'+d+'" stroke="#12685c" stroke-width="2.7" fill="none"/>'+aid+
      marked(nodes).map(p=>{
        const on=selected.includes(p.tag),active=p.tag===lens;
        const labelDy=p.y>=0?-12:22;
        return '<g transform="translate('+xy(p.x,p.y)+')" '+(interactive?'data-point="'+p.tag+'" role="button" aria-pressed="'+on+'" tabindex="0" aria-label="Точка '+p.tag+'"':'')+'>'+
          (active||on?'<circle r="9" fill="#ffc959" stroke="#452906"/>':'')+
          '<circle r="4.5" fill="#123d35" stroke="white"/><text y="'+labelDy+'" text-anchor="middle" font-size="14" font-weight="800" fill="#103d35" stroke="white" stroke-width="3" paint-order="stroke">'+p.tag+'</text>'+
          '<circle r="14" fill="transparent"/></g>';
      }).join('')+'</svg>';
  }
  window.EgeContrast={graph,marked,pair,diagnose,matrix,audit,draw};
})();
