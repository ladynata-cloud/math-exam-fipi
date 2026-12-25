// One family per calculation in geo-right. The order of the vertices and the
// projection change between rounds. All lengths are drawn to a common scale.
(function(root) {
  'use strict';
  const ink='#294965', teal='#006960', clay='#a34219';
  const add=([x,y],[u,v])=>[x+u,y+v];
  const sub=([x,y],[u,v])=>[x-u,y-v];
  const scale=([x,y],k)=>[x*k,y*k];
  const unit=p=>scale(p,1/Math.hypot(...p));
  const mid=(p,q)=>scale(add(p,q),.5);
  const fix=x=>+x.toFixed(3);
  const point=xy=>xy.map(fix).join(',');
  const length=x=>String(x).replace('.',',');
  function label([x,y],text,color=ink) {
    return `<text x="${fix(x)}" y="${fix(y+5)}" text-anchor="middle" fill="${color}" stroke="#f4f8fa" stroke-width="3" paint-order="stroke">${text}</text>`;
  }
  function line(points,color=ink,width=2) {
    return `<polyline points="${points.map(point).join(' ')}" fill="none" stroke="${color}" stroke-width="${width}"/>`;
  }

  function drawing(i,a,b,names,labels,target,angle) {
    const [A,B,C]=names;
    const c=Math.hypot(a,b);
    // The last drawing rests on the hypotenuse.
    const raw=[ [[-a,0],[0,-b]], [[0,a],[b,0]], [[a*a/c,a*b/c],[-b*b/c,a*b/c]] ][i];
    raw.push([0,0]);
    const cols=[0,1].map(k=>raw.map(p=>p[k]));
    const lo=cols.map(v=>Math.min(...v)), hi=cols.map(v=>Math.max(...v));
    const k=Math.min(228/(hi[0]-lo[0]),118/(hi[1]-lo[1]));
    const pts=raw.map(p=>add([156,95],scale(sub(p,mid(lo,hi)),k)));
    const [p,q,r]=pts;
    const u=scale(unit(sub(p,r)),11),v=scale(unit(sub(q,r)),11);
    const alt=`Прямой угол при ${C} отмечен квадратом.`+
      (angle?` Дуга у вершины ${A}.`:'')+
      (target<3?` Знаком вопроса отмечена сторона ${[A+C,B+C,A+B][target]}.`:' Все три стороны образуют периметр.');
    let body=`<polygon points="${pts.map(point).join(' ')}" fill="#d9efed"/>`;
    if(angle) {
      const t=unit(sub(r,p)), s=unit(sub(q,p));
      const radius=Math.min(k*a*.44,30), sweep=t[0]*s[1]>t[1]*s[0]?1:0;
      body+=`<path d="M${point(add(p,scale(t,radius)))} A${fix(radius)} ${fix(radius)} 0 0 ${sweep} ${point(add(p,scale(s,radius)))}" stroke="${clay}" stroke-width="2.5" fill="none"/>`;
    }
    const sides=[[p,r,q],[q,r,p],[p,q,r]];
    for (const [j,[from,to]] of sides.entries()) {
      body+=target===j||target===3?line([from,to],teal,3.2):line([from,to]);
    }
    body+='<g data-right-angle="true">'+line([add(r,u),add(add(r,u),v),add(r,v)],clay)+'</g>';
    for (let j=0;j<3;j++) {
      const [from,to,other]=sides[j];
      const [dx,dy]=unit(sub(to,from)), normal=[-dy,dx];
      const toward=sub(other,from), flip=toward[0]*normal[0]+toward[1]*normal[1]>0?-1:1;
      if(labels[j]!==null)body+=label(add(mid(from,to),scale(normal,flip*17)),labels[j],target===j?teal:ink);
      const vertex=pts[j], w=pts[(j+1)%3], z=pts[(j+2)%3];
      const outside=unit(add(unit(sub(vertex,w)),unit(sub(vertex,z))));
      body+=label(add(vertex,scale(outside,18)),names[j],angle&&j===0?clay:ink);
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${alt}" viewBox="0 0 312 190" font-family="system-ui,sans-serif" font-size="17" font-weight="600" stroke-linejoin="round"><rect width="312" height="190" rx="12" fill="#f4f8fa"/>${body}</svg>`;
  }

  const letters=['ABC','MPN','KLH'];
  function sides(i,kind,legs) {
    const [a,b]=legs[i],c=Math.sqrt(a*a+b*b);
    const [A,B,C]=letters[i];
    const left=A+C,right=B+C,hyp=A+B;
    const whole=kind==='hyp', perimeter=kind==='perimeter';
    const target=whole?2:perimeter?3:1;
    const unknown=whole?hyp:right;
    const n=whole?c*c:b*b, root=whole?c:b;
    const answer=perimeter?a+b+c:root;
    const calculation=whole?`${a}² + ${b}²`:`${c}² − ${a}²`;
    const steps=[
      [`Чему равен квадрат стороны ${unknown}?`,
        whole?`Сторона ${hyp} лежит напротив прямого угла. Сложи квадраты катетов ${left} и ${right}.`:
          `Против прямого угла лежит ${hyp}. Из квадрата её длины вычти квадрат длины ${left}.`,
        n,`${unknown}² = ${calculation} = ${n}.`],
      [`Найди длину ${unknown} в сантиметрах.`,`Какое положительное число при возведении в квадрат даёт ${n}?`,
        root,`${unknown} = √${n} = ${root} см.`]
    ];
    if(perimeter)steps.push([
      'Чему равен периметр в сантиметрах?',
      `Обойди треугольник от ${A} через ${C} и ${B} обратно к ${A}. Сложи все три длины.`,
      answer,`P = ${a} + ${b} + ${c} = ${answer} см.`
    ]);
    return {
      title:whole?'Гипотенуза по катетам':perimeter?'Периметр треугольника':'Второй катет',
      unit:'см', answer,
      prompt:`В треугольнике ${letters[i]} угол ${C} прямой. ${left} = ${a} см, ${whole?right:hyp} = ${whole?b:c} см. Найди ${perimeter?'периметр треугольника':unknown}.`,
      figure:drawing(i,a,b,letters[i],[a,whole?b:perimeter?null:'?',whole?'?':c],target,false),
      mistake:perimeter?[b,`Это только длина ${right}. Какие ещё две стороны войдут в периметр?`]:
        [n,`Получился квадрат длины ${unknown}. Перейди от квадратных сантиметров к длине стороны, извлекая корень.`],
      recovery:{
        trap:whole?[a+b,`Это длина пути через ${C}. Прямой отрезок ${hyp} короче. Найди его квадрат, сложив квадраты длин ${left} и ${right}.`]:
          perimeter?[a+c,`Это сумма длин ${left} и ${hyp}. Чтобы замкнуть контур, нужна ещё сторона ${right}. Найди квадрат этого катета по теореме Пифагора.`]:
          [c-a,`Это разность длин ${hyp} и ${left}. Для квадрата катета нужна разность квадратов. Найди ${hyp}² − ${left}².`],
        resume:perimeter?[
          `Таков квадрат длины ${right}. Извлеки корень, чтобы найти длину недостающей стороны в сантиметрах.`,
          `Это длина ${right}. Проследи весь контур и прибавь длины ${left} и ${hyp}, чтобы получить периметр.`
        ]:[`Это квадрат длины ${unknown}. Какое положительное число даёт этот квадрат? Именно оно показывает длину стороны в сантиметрах.`]
      },
      methods:[
        whole?['Сложить квадраты катетов и извлечь корень',`Гипотенуза ${hyp} лежит напротив вершины ${C}.`]:
          [perimeter?'Найти второй катет и сложить три длины':'Вычесть квадрат катета из квадрата гипотенузы и извлечь корень',
            `По теореме Пифагора ${hyp}² = ${left}² + ${right}². Вырази ${right}².`],
        whole?['Вычесть меньший квадрат из большего','Разность используют для поиска катета, когда известна гипотенуза.']:
          ['Сложить квадраты данных сторон',`Сторона ${hyp} уже является гипотенузой. Найденный катет должен быть короче неё.`],
        perimeter?['Удвоить сумму данных длин','Обойди контур треугольника. В нём три стороны и каждую нужно учесть один раз.']:
          whole?['Сложить длины катетов','Сумма длин двух сторон больше третьей. По теореме Пифагора складывают квадраты.']:
            ['Вычесть длину катета из гипотенузы','В теореме Пифагора связаны квадраты длин. Возведи обе данные длины в квадрат.']
      ],
      steps,
      solution:`Напротив прямого угла ${C} лежит ${hyp}. По теореме Пифагора ${unknown}² = ${calculation} = ${n}. Значит, ${unknown} = ${root} см.` +
        (perimeter?` Складываем все стороны. P = ${a} + ${b} + ${c} = ${answer} см.`:'')
    };
  }
  function ratio(i,kind,triples) {
    // n:d is the reduced ratio. Each part measures m centimetres.
    const [n,d,m]=triples[i],cos=kind==='cos',sin=kind==='sin';
    const [A,B,C]=letters[i], left=A+C, right=B+C, hyp=A+B;
    const known=cos?n*m:d*m,answer=cos?d*m:n*m;
    const a=sin?Math.sqrt(known*known-answer*answer):known;
    const b=cos?Math.sqrt(answer*answer-known*known):answer;
    const side=sin?hyp:left,unknown=cos?hyp:right;
    const factor=n+'/'+d,display=(10*n)%d===0?length(n/d):factor;
    const ratioName=kind+' '+A;
    const formula=`${ratioName} = ${cos?left:right}/${sin||cos?hyp:left}`;
    const times=cos?n:d, rest=cos?d:n;
    const operation=cos?'раздели':'умножь';
    const equation=cos?`${known} / (${factor})`:`${known} · (${factor})`;
    const explanation=cos?`Косинус связывает прилежащий катет ${left} с гипотенузой ${hyp}.`:
      sin?`Синус связывает противолежащий катет ${right} с гипотенузой ${hyp}.`:
      `Тангенс связывает противолежащий катет ${right} с прилежащим катетом ${left}.`;
    const description=cos?'косинус':sin?'синус':'тангенс';
    const reverse=cos?known*n/d:known*d/n;
    return {
      title:cos?'Гипотенуза по косинусу':sin?'Катет по синусу':'Катет по тангенсу',
      unit:'см',answer,
      prompt:`В треугольнике ${letters[i]} угол ${C} прямой. ${side} = ${known} см, ${ratioName} = ${display}. Найди ${unknown}.`,
      figure:drawing(i,a,b,letters[i],[sin?null:known,cos?null:'?',cos?'?':sin?known:null],cos?2:1,true),
      mistake:[reverse, cos?
        `После умножения длина уменьшилась. Гипотенуза должна быть длиннее ${left}. Где стоит ${hyp} в дроби для косинуса?`:
        `Ты разделил длину на ${description}. Запиши ${formula} и посмотри, где стоит ${unknown}.`],
      recovery:{
        trap:[known*rest,`Так получится, если принять всю длину ${side} за одну долю. В отношении ${factor} число долей для ${side} равно ${times}. Найди длину одной доли.`],
        resume:[`Это длина одной доли. По отношению ${formula} = ${factor} определи, сколько таких долей входит в ${unknown}, и умножь на это число.`]
      },
      methods:[
        [`${cos?'Разделить':'Умножить'} ${side} на ${description} угла ${A}`,`${explanation} Запиши ${formula}.`],
        [`${cos?'Умножить':'Разделить'} ${side} на ${description} угла ${A}`,
          cos?`Вырази знаменатель из равенства ${formula}. Проверь, что ответ больше длины катета.`:
            `В дроби для ${ratioName} искомая длина стоит в числителе. Вырази её из отношения.`],
        ['Применить теорему Пифагора сразу','Дана длина только одной стороны. Сначала свяжи стороны через указанный угол.']
      ],
      steps:[
        [`В отношении ${factor} сколько сантиметров приходится на одну долю?`,
          `${formula} = ${factor}. Длина ${side} соответствует ${times} долям. Раздели ${known} на ${times}.`,
          m,`Для ${side} одна доля равна ${known} / ${times} = ${m} см.`],
        [`Найди длину ${unknown} в сантиметрах.`,
          `В отношении ${factor} стороне ${unknown} соответствует число ${rest}. Умножь на него длину одной доли.`,
          answer,`${unknown} = ${m} · ${rest} = ${answer} см.`]
      ],
      solution:`${formula} = ${factor}. Чтобы найти ${unknown}, ${operation} длину ${side} на ${description} угла ${A}. Получаем ${unknown} = ${equation} = ${answer} см.`
    };
  }
  const bank={
    gHyp:i=>sides(i,'hyp',[[3,4],[12,5],[20,21]]),
    gLeg:i=>sides(i,'leg',[[6,8],[10,24],[21,28]]),
    gPerimeter:i=>sides(i,'perimeter',[[45,28],[20,48],[9,40]]),
    gCos:i=>ratio(i,'cos',[[4,5,4],[3,5,7],[12,13,3]]),
    gTan:i=>ratio(i,'tg',[[3,2,6],[3,7,3],[7,4,2]]),
    gSin:i=>ratio(i,'sin',[[3,5,12],[4,5,8],[5,13,5]])
  };
  if(typeof module!=='undefined'&&module.exports)module.exports=bank;
  else Object.assign(root.ProfileRehearsals ||= {},bank);
})(globalThis);
