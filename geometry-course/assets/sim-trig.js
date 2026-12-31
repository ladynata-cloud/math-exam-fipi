/* Атанасян, 8 класс, § 4. The board keeps one scale for each experiment.
   Gold always means opposite, mint adjacent. Both roles are also named. */
(function (root) {
  'use strict';

  const ink='#0c2638', mint='#76f1cc', sun='#ffcb6b', chalk='#f2f8ff', mist='#b2c8d9';
  const decimal=value=>String(value).replace('.',',');
  const strip=(...facts)=>facts.map(fact=>fact.replace(/ /g,'\u00a0')).join('\u2003');
  const at=([x,y],dx,dy)=>[x+dx,y+dy];
  const between=(a,b,t=.5)=>a.map((x,i)=>x+(b[i]-x)*t);
  const line=(a,b,color,width=3,attrs='')=>
    '<path d="M'+a+'L'+b+'" fill="none" stroke="'+color+'" stroke-width="'+width+'" '+attrs+'/>';
  const face=(points,opacity)=>
    '<polygon points="'+points.join(' ')+'" fill="'+mint+'" fill-opacity="'+opacity+'"/>';
  const text=([x,y],value,color=chalk,size=24,anchor='middle',width=0)=>
    '<text x="'+x+'" y="'+y+'" fill="'+color+'" font-size="'+size+'" font-weight="600" text-anchor="'+anchor+
    '" dominant-baseline="central" stroke="'+ink+'" stroke-width="3" paint-order="stroke"'+
    (width?' textLength="'+width+'" lengthAdjust="spacingAndGlyphs"':'')+'>'+value+'</text>';
  function vertex(point,name,dx,dy,active=false) {
    const [x,y]=point;
    const circle='<circle cx="'+x+'" cy="'+y+'"';
    return (active?circle+' r="12" fill="'+sun+'" opacity=".25"/>':'')+
      circle+' data-point="'+name+'" r="'+(active?5:3.5)+'" fill="'+(active?sun:chalk)+'"/>'+
      text(at(point,dx,dy),name,active?sun:chalk);
  }
  function right(point,name,dx=-13,dy=-13,color=chalk) {
    return '<path data-right-angle="'+name+'" d="M'+at(point,dx,0)+'l0,'+dy+'l'+(-dx)+',0" '+
      'fill="none" stroke="'+color+'" stroke-width="2.4"/>';
  }
  // The short arc runs clockwise in SVG coordinates, exactly from ray VP to VQ.
  function sector(v,p,q,r) {
    const end=t=>between(v,t,r/Math.hypot(t[0]-v[0],t[1]-v[1]));
    const arc=end(p)+'A'+r+','+r+' 0 0,1 '+end(q);
    return '<path d="M'+v+'L'+arc+'Z" fill="'+sun+'" fill-opacity=".28"/>'+
      '<path d="M'+arc+'" fill="none" stroke="'+sun+'" stroke-width="2.8"/>';
  }
  function fraction(x,y,top,bottom,width,topColor=chalk,bottomColor=chalk) {
    return text([x,y-20],top,topColor)+line([x-width/2,y],[x+width/2,y],mist,2)+
      text([x,y+20],bottom,bottomColor);
  }
  function board(description,content) {
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 448 276" role="img" aria-label="'+description+
      '" stroke-linejoin="round" stroke-linecap="round">'+content+'</svg>';
  }

  const factors=[1,1.25,1.5,1.75,2];
  const functions=['sin','cos','tg'];
  function ratios({scale,vertex:corner,ratio}) {
    const k=factors[scale], v=corner?'B':'A';
    // A fixed origin gives an actual dilation, including the old perpendicular.
    const A=[48,218], C=at(A,150*k,0), B=at(C,0,-80*k);
    const base=corner?sun:mint, upright=corner?mint:sun;
    const sides=corner?['AC','BC','AB']:['BC','AC','AB'];
    const lengths=corner?[15,8,17]:[8,15,17];
    const colors=[sun,mint,chalk];
    const terms=[[0,2],[1,2],[0,1]];
    const [n,d]=terms[ratio];
    const value=i=>decimal(k*lengths[i]);
    const result=strip(...terms.map(([a,b],i)=>functions[i]+' '+v+' = '+lengths[a]+'/'+lengths[b]));
    const formula=text([18,49],functions[ratio]+' '+v+' =',chalk,24,'start')+
      fraction(138,49,sides[n],sides[d],48,colors[n],colors[d])+text([181,49],'=',mist)+
      fraction(242,49,value(n),value(d),84,colors[n],colors[d]);

    const outerC=at(A,300,0), outerB=at(A,300,-160);
    const dash='stroke-dasharray="6 7" opacity=".55"';
    let plot=face([A,B,C],.12);
    if(k<2) {
      plot+=line(B,outerB,mist,2,dash)+line(C,outerC,mist,2,dash);
    }
    if(k>1) {
      const foot=at(A,150,0), peak=at(foot,0,-80);
      plot+=face([A,peak,foot],.11)+line(foot,peak,mist,2,dash)+right(foot,'C₀',-11,-11,mist);
    }
    plot+=corner?sector(B,C,A,31):sector(A,B,C,42);
    plot+=line(A,B,chalk)+line(A,C,base,4)+line(B,C,upright,4)+right(C,'C')+
      vertex(A,'A',-23,4,!corner)+vertex(B,'B',36,6,corner)+vertex(C,'C',0,27)+
      text(at(between(A,B,.42),-15,-33),decimal(17*k))+
      text(at(between(A,C),0,28),decimal(15*k),base)+text(at(between(B,C),30,0),decimal(8*k),upright);

    const note='Для ∠'+v+' катет '+sides[0]+' противолежащий, '+sides[1]+' прилежащий. '+
      ['Синус','Косинус','Тангенс'][ratio]+' получим, разделив '+sides[n]+' на '+sides[d]+'.'+
      (k>1?' Пунктир внутри показывает прежнее положение BC.':'');
    const description='Угол C прямой. Длины в сантиметрах. AC = '+decimal(15*k)+', BC = '+decimal(8*k)+
      ', AB = '+decimal(17*k)+'. Выбран угол '+v+'. '+functions[ratio]+' '+v+' = '+sides[n]+'/'+sides[d]+
      ' = '+value(n)+'/'+value(d)+'.';
    return {svg:board(description,plot+formula),readout:result,note};
  }

  function tick(a,b) {
    const [x,y]=between(a,b), k=7/Math.hypot(b[0]-a[0],b[1]-a[1]);
    const dx=k*(b[1]-a[1]), dy=k*(a[0]-b[0]);
    return line([x-dx,y-dy],[x+dx,y+dy],mist,2.4);
  }
  // The same 2-unit side is drawn as 204 board units in both constructions.
  // Standard exact forms are shown; the unsimplified radicals are in the readout.
  const exact=[
    {angle:30,heading:'60° : 2 = 30°',values:['?','?','?'],
      description:'Равносторонний треугольник ABD со стороной 2. Угол B равен 60°.',
      readout:'AB = BD = AD = 2',
      note:'Мысленно раздели угол B пополам. Где окажется основание высоты?'},
    {angle:30,heading:'∠ABC = 30°',values:[['1','2'],['√3','2'],['√3','3']],
      description:'Высота BC делит равносторонний ABD пополам. Выбран угол ABC. AB = 2, AC = 1, BC = √3.',
      readout:strip('AC = 2 : 2 = 1','BC = √(2² − 1²) = √3'),
      note:'Напротив угла 30° лежит AC, к углу прилежит катет BC. Получаем tg 30° = 1/√3 = √3/3.'},
    {angle:60,heading:'∠BAC = 60°',values:[['√3','2'],['1','2'],'√3'],
      description:'Высота BC делит равносторонний ABD пополам. Выбран угол BAC. AB = 2, AC = 1, BC = √3.',
      readout:strip('sin 60° = BC/AB = √3/2','tg 60° = √3/1 = √3'),
      note:'Напротив угла 60° лежит BC, к углу прилежит катет AC. Сравни cos 60° с sin 30°.'},
    {angle:45,heading:'∠BAC = 45°',values:[['√2','2'],['√2','2'],'1'],
      description:'Диагональ AB делит квадрат ACBD пополам. Выбран угол BAC. AC = BC = 2, AB = 2√2.',
      readout:strip('AB = √(2² + 2²) = 2√2','tg 45° = 2/2 = 1'),
      note:'Катеты AC и BC равны. Поэтому sin 45° = cos 45° = 2/(2√2) = 1/√2 = √2/2.'}
  ];
  function special({angle}) {
    const row=exact[angle], square=angle===3, atB=angle===1;
    const A=[40,228], C=at(A,square?204:102,0);
    const B=at(C,0,square?-204:-102*Math.sqrt(3)), D=square?at(A,0,-204):at(A,204,0);
    const base=atB?sun:mint, upright=atB?mint:sun;
    let plot=face([A,B,D],.055);
    if(!angle) {
      plot+=sector(B,D,A,37)+line(A,B,chalk)+line(B,D,chalk)+line(A,D,chalk)+
        tick(A,B)+tick(B,D)+tick(A,D)+text(at(B,0,64),'60°',sun)+
        text(at(between(A,D),0,28),'2');
    } else {
      plot+=face([A,B,C],.135)+(atB?sector(B,C,A,47):sector(A,B,C,39))+
        line(D,square?A:C,mist,2)+line(B,D,mist,2)+line(A,B,chalk)+
        line(A,C,base,4)+line(B,C,upright,4)+right(C,'C')+vertex(C,'C',square?20:0,square?0:28)+
        text(at(between(A,C),0,28),square?'2':'1',base)+
        text(at(between(B,C),square?21:29,square?0:14),square?'2':'√3',upright);
      if(square) {
        plot+=right(D,'D',13,13,mist)+right(A,'A',13,-13,mist)+right(B,'B',-13,13,mist);
      } else {
        plot+=tick(A,C)+tick(C,D)+text(at(between(C,D),0,28),'1',mist);
      }
    }
    plot+=vertex(A,'A',-20,0,angle>1)+vertex(B,'B',square?20:0,square?0:-26,atB)+
      vertex(D,'D',square?-20:20,0)+
      text(at(between(A,B),square?-26:-22,square?-25:-12),square?'2√2':'2');
    if(!square)plot+=text(at(between(B,D),22,-12),'2',angle?mist:chalk);

    // Fixed column widths keep the equals signs clear even with wide fallback fonts.
    const table=line([281,21],[281,256],mist,1,'opacity=".4"')+text([365,30],row.heading,sun,24,'middle',137)+
      row.values.map((value,i)=>{
        const y=85+75*i;
        return text([290,y],functions[i]+' '+row.angle+'°',chalk,24,'start',[75,79,65][i])+text([384,y],'=')+
          (Array.isArray(value)?fraction(418,y,...value,42):text([418,y],value));
      }).join('');
    const values=row.values.map((value,i)=>functions[i]+' '+row.angle+'° = '+
      (Array.isArray(value)?value.join('/'):value)).join(', ');
    return {svg:board(row.description+' '+values+'.',plot+table),readout:row.readout,note:row.note};
  }

  root.SimTrig={
    74:{
      title:'Удвоится ли синус?',
      prompt:'В прямоугольном ABC длины даны в сантиметрах. Удвоим все стороны, сохранив угол A. Что станет с sin A?',
      choices:['Удвоится','Не изменится','Уменьшится вдвое'],correct:1,action:'Удвоить стороны',
      controls:[
        {key:'scale',label:'Масштаб',values:factors.map(k=>'×'+decimal(k)),slider:true},
        {key:'vertex',label:'Вершина угла',values:['A','B']},
        {key:'ratio',label:'Отношение',values:functions}
      ],
      start:{scale:0,vertex:0,ratio:0},after:{scale:4,vertex:0,ratio:0},render:ratios,
      discovery:'Катет BC вырос с 8 до 16 см, гипотенуза AB с 17 до 34 см. Синус остался прежним, ведь 16/34 = 8/17.',
      retry:'Выбери масштаб ×2, угол A и sin. В дроби 16/34 раздели и числитель, и знаменатель на 2. Сравни результат с 8/17.',
      compare:'Выбери B и сравни sin B с cos A. Затем выбери tg и поменяй вершину ещё раз.',
      write:'Что меняется при выборе другого угла? Объясни, почему гипотенуза остаётся той же.',
      reason:'Прямоугольные треугольники с равным острым углом подобны по двум углам. Длины соответствующих сторон умножаются на один коэффициент, который сокращается в каждом отношении.<br><br>'+
        'Для угла A получаем sin A = BC/AB, cos A = AC/AB, tg A = BC/AC = sin A / cos A. Для угла B катеты меняются ролями. Гипотенуза AB всегда лежит напротив прямого угла C.<br><br>'+
        'По теореме Пифагора BC² + AC² = AB². Разделим обе части на AB² и получим sin² A + cos² A = 1.'
    },
    75:{
      title:'Откуда берётся синус 30°?',
      prompt:'В равностороннем треугольнике ABD со стороной 2 проведём высоту из B. Чему равен синус угла между высотой и BA?',
      choices:['1/2','√3/2','1'],correct:0,action:'Провести высоту',
      controls:[{key:'angle',label:'Построение',values:['До разреза','30°','60°','45°']}],
      start:{angle:0},after:{angle:1},render:special,
      discovery:'Высота BC делит угол B и сторону AD пополам. Против угла ABC в 30° лежит катет AC длины 1. Поэтому sin 30° = AC/AB = 1/2.',
      retry:'Выбери 30° и найди дугу у B. Какой катет лежит напротив неё? Раздели его длину на длину гипотенузы AB.',
      compare:'Выбери 60° и проследи, как поменялись роли катетов. Затем выбери 45° и найди на квадрате два равных катета.',
      write:'Как по двум чертежам восстановить sin 60° и tg 45° без таблицы?',
      reason:'В равностороннем треугольнике высота BC служит также медианой и биссектрисой. Поэтому AC = 1, ∠ABC = 30°, ∠BAC = 60°. По теореме Пифагора BC = √(4 − 1) = √3.<br><br>'+
        'Для угла 30° получаем sin 30° = 1/2, cos 30° = √3/2, tg 30° = 1/√3 = √3/3. При переходе к 60° катеты меняются ролями. Тогда sin 60° = √3/2, cos 60° = 1/2, tg 60° = √3.<br><br>'+
        'Диагональ AB квадрата делит его на два равнобедренных прямоугольных треугольника. Острые углы равны по 45°. При AC = BC = 2 по теореме Пифагора AB = 2√2. Значит, sin 45° = cos 45° = 1/√2 = √2/2, tg 45° = 1.'
    }
  };
})(window);
