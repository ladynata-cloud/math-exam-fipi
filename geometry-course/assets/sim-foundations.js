/* Chapter VIII, §§ 1–2. The models have no DOM or storage dependencies. */
(function () {
  'use strict';
  const mint='#76f1cc', sun='#ffcb6b', chalk='#f2f8ff', mist='#b2c8d9', coral='#ff948a', ink='#0c2638';
  const rad=d=>d*Math.PI/180;
  const tag=(caption,body,h=270)=>`<svg viewBox="0 0 448 ${h}" role="img" aria-label="${caption}" font-family="system-ui, sans-serif" stroke-linejoin="round" stroke-linecap="round">${body}</svg>`;
  const txt=(x,y,s,color=chalk,size=22,align='middle')=>`<text x="${x}" y="${y}" font-size="${size}" font-weight="600" fill="${color}" text-anchor="${align}" stroke="${ink}" stroke-width="4" paint-order="stroke">${s}</text>`;
  const dot=([x,y],c,r=4.6)=>`<circle cx="${x}" cy="${y}" r="${r}" stroke="${ink}" stroke-width="1.4" fill="${c}"/>`;
  const path=(d,c,attr='',w=2.8)=>`<path d="${d}" stroke="${c}" fill="none" stroke-width="${w}" ${attr}/>`;
  const poly=(points,c,fill=c,opacity=.13)=>`<polygon points="${points.join(' ')}" stroke="${c}" stroke-width="2.8" fill="${fill}" fill-opacity="${opacity}"/>`;
  const mid=(p,q)=>[(p[0]+q[0])/2,(p[1]+q[1])/2];
  // Always use the internal angle, including after a reflection.
  function arc([x,y],a,b,r,c,count=1){
    const u=Math.atan2(a[1]-y,a[0]-x),v=Math.atan2(b[1]-y,b[0]-x);
    const dir=Math.sin(v-u)>0?1:0, at=(t,z)=>[x+z*Math.cos(t),y+z*Math.sin(t)];
    let d='';
    for(let n=0;n<count;n++,r+=5)d+='M'+at(u,r)+'A'+r+' '+r+' 0 0 '+dir+' '+at(v,r);
    return path(d,c,'',2.4);
  }

  function rulers({change}){
    const [i,j]=[[3,5],[5,7],[6,10],[9,15]][change];
    const line=(label,y,length,c,old)=>{
      const x=73, end=x+length*21;
      let parts=txt(15,y+7,label,c,21,'start');
      const extend=Number.isFinite(old)&&old!==length;
      if(extend)parts+='<g data-extension="'+old/length+'">';
      parts+=path('M'+x+' '+y+'H'+end,c,'',9);
      for(let k=0;k<=length;k++){
        const a=x+k*21;
        parts+=path('M'+a+' '+(y-10)+'v20',k===0||k===length?chalk:ink,'',2);
      }
      if(extend)parts+='</g>'+path('M'+(x+old*21)+' '+(y-22)+'v44',mist,'stroke-dasharray="3 4"',2);
      return parts+txt(end+14,y+7,length,c,22,'start');
    };
    // A surveyor's reel and winding crank distinguish the original length from the extension.
    const reel='<g transform="translate(335 77)" stroke-width="2" stroke="'+mint+'">'+
      '<path d="M-112 24 H-55 Q-38 24 -35 10 A36 36 0 1 1 -28 24" stroke-dasharray="5 6" fill="none" opacity=".65"/>'+
      '<circle r="36" fill="#173b4b"/><circle r="28" fill="none"/><circle r="21" fill="none"/>'+
      '<path d="M-24 -27 Q-3 -56 25 -27 M-8 0 H18" stroke-width="6" fill="none"/>'+
      '<circle r="7" fill="'+ink+'"/><circle cx="18" r="4" fill="'+sun+'" stroke="none"/></g>';
    const figure=reel+txt(18,28,'Образец',mist,21,'start')+txt(424,28,'см',mist,21,'end')+
      line('AB',56,3,mint)+line('CD',101,5,mint)+path('M18 136H430','#4d6876','',1.4)+
      txt(18,166,['Копия','Прибавили 2 см','Удвоили','Утроили'][change],sun,21,'start')+
      line('EF',195,i,sun,3)+line('GH',240,j,sun,5);
    return {svg:tag('В сантиметрах. AB = 3, CD = 5. EF = '+i+', GH = '+j+'.',figure),
      readout:'AB : CD = 3 : 5  EF : GH = '+i+' : '+j,
      note:['Сделаны две точные копии. Одно деление равно 1 см.','Сравни произведения 3 · 7 и 5 · 5. Получились 21 и 25.','6 : 10 можно сократить на 2. Короткий отрезок по-прежнему составляет 3/5 длинного.','Длины выросли втрое. Если каждую разделить на 3, вернутся те же 3 и 5.'][change]};
  }

  function compass({turn,scale}){
    const k=[1,1.25,1.5][scale];
    const triangle=(cx,position,m,names)=>{
      const points=[[-62,49],[62,49],[-21,-49]].map(([x,y])=>[
        cx+m*x*(position===1?1:-1),135+m*y*(position===0?-1:1)]);
      const [a,b,c]=points;
      const outward=(p,i)=>[p[0]+(i===2?0:Math.sign(p[0]-cx)*10),p[1]+(p[1]<135?-12:28)];
      const colors=[mint,sun,coral];
      return poly(points,names==='ABC'?mint:sun)+arc(a,b,c,21,mint)+arc(b,a,c,21,sun,2)+
        points.map((p,i)=>dot(p,colors[i])+txt(...outward(p,i),names[i],colors[i])).join('');
    };
    const body=triangle(104,1,1,'ABC')+'<g data-copy-triangle="">'+triangle(326,turn,k,'KLM')+'</g>';
    return {svg:tag('Треугольники ABC и KLM. Равны углы A и K, B и L. Вторая фигура '+['повёрнута на пол-оборота','ориентирована как первая','зеркально отражена'][turn]+'.',body),
      readout:'AB = 8 см  KL = '+(8*k)+' см',
      note:['Начни с дуг. Один штрих у A и K, два — у B и L.','У обеих фигур соответствующие стороны направлены одинаково. Сравни AC с KM.','Теперь вершина K справа. Изменилось ли число дуг у неё?'][turn]};
  }

  function tiles({factor,cut}){
    const k=factor+1, a=[155,224],b=[417,224],c=[243,39];
    const unit=(i,j)=>[a[0]+((b[0]-a[0])*i+(c[0]-a[0])*j)/k,a[1]+(c[1]-a[1])*j/k];
    // Show the unit at its real scale. For a single copy there is no need for a duplicate.
    let body='';
    if(k>1){
      const left=[[12,224],[12+262/k,224],[12+88/k,224-185/k]];
      body+=poly(left,mint,mint,.28)+txt(12+131/k,255,'1',mint);
      body+=txt(12+131/k,202-185/k,'S',mint,24);
    }
    if(cut){
      for(let j=0;j<k;j++)for(let i=0;i+j<k;i++){
        body+=poly([unit(i,j),unit(i+1,j),unit(i,j+1)],mint,mint,.27);
        if(i+j+1<k)body+=poly([unit(i+1,j),unit(i,j+1),unit(i+1,j+1)],sun,sun,.42);
      }
    }
    body+=poly([a,b,c],sun,sun,cut?0:.12)+txt(286,255,k,sun);
    if(!cut)body+=txt(263,166,k===1?'S':'?',chalk,34);
    return {svg:tag('Основание образца принято за единицу. Коэффициент подобия '+k+'. '+(cut?'Фигура разбита на '+k*k+' равных частей.':'Разбиение скрыто.'),body),
      readout:cut?'k = '+k+'  S копии = '+(k*k===1?'S':k*k+'S'):'Масштаб длин ×'+k,
      note:!cut?'За единицу длины взято основание образца. Его площадь обозначена S.':k===1?'При k = 1 фигура совпадает с образцом.':'Вверх смотрят '+(k*(k+1)/2)+', вниз — '+(k*(k-1)/2)+'. У всех частей одинаковая площадь.'};
  }

  function angles({angle,size}){
    const beta=[60,70,80][angle], base=[118,152,180][size];
    // AB is horizontal. AC / AB = sin B / sin C.
    const triangle=(cx,b,B,names,color)=>{
      const d=b*Math.sin(rad(B))/Math.sin(rad(130-B));
      const a=[cx-b/2,222],q=[cx+b/2,222],c=[a[0]+d*Math.cos(rad(50)),222-d*Math.sin(rad(50))];
      return poly([a,q,c],color)+arc(a,q,c,22,mint)+arc(q,a,c,21,B===60?sun:coral,B===60?2:3)+
        txt(a[0],250,names[0],mint)+txt(q[0],250,names[1],B===60?sun:coral)+txt(c[0],c[1]-12,names[2])+
        txt(a[0]+14,168,'50°',mint)+txt(q[0]-(B===80?40:B===70?52:9),B===60?168:194,B+'°',B===60?sun:coral);
    };
    const body=triangle(100,126,60,'ABC',mint)+triangle(330,base,beta,'KLM',sun);
    return {svg:tag('Углы A и K по 50°, B равен 60°, L равен '+beta+'°.',body),
      readout:'∠A = ∠K  ∠B '+(beta===60?'=':'≠')+' ∠L',
      note:beta===60?'Проверь оставшуюся пару по сумме углов. Можно менять основание KL.':'Угол M теперь равен '+(130-beta)+'°. Сравни весь набор углов с 50°, 60°, 70°.'};
  }

  function ambiguity({show,ray}){
    // AC = 8, angle A = 30°, BC = 5 or 6. Two positive intersections with the same ray.
    const l=5+ray, a=[42,213], c=[42+224*Math.cos(rad(30)),101];
    const rho=28*l, dx=28*Math.sqrt(l*l-16),near=[c[0]-dx,213],far=[c[0]+dx,213];
    const nearOn=show!==0,farOn=show!==2;
    let body=path('M42 213H431',mist,'',1.7)+path('M420 207l11 6-11 6',mist,'',2);
    const span=Math.asin(4/l);
    const on=t=>[c[0]+rho*Math.cos(t),c[1]+rho*Math.sin(t)];
    // Only the visible part of the compass arc is needed.
    body+=path('M'+on(span-.21)+'A'+rho+' '+rho+' 0 0 1 '+on(show===0?Math.PI/2:Math.PI-span+.21),sun,'stroke-dasharray="4 6" data-sweep=""',1.9);
    if(farOn)body+=poly([a,c,far],mint);
    if(nearOn)body+='<g data-second="">'+poly([a,c,near],sun,sun,.25)+'</g>';
    body+=arc(a,c,far,27,chalk)+txt(72,181,'30°',chalk,21)+dot(a,chalk)+txt(38,241,'A')+dot(c,chalk)+txt(c[0],87,'C')+
      txt(130,137,'8',chalk)+txt(22,30,'см',mist,21,'start');
    if(farOn)body+=dot(far,mint)+txt(far[0]+1,243,'B',mint)+txt(mid(far,c)[0]+18,153,l,mint);
    if(nearOn)body+='<g data-second="">'+dot(near,sun)+txt(near[0]+5,235,'D',sun)+txt(mid(near,c)[0]+19,172,l,sun)+'</g>';
    return {svg:tag('Луч из A. AC = 8, угол у A равен 30°. '+(farOn?'BC = '+l+'. ':'')+(nearOn?'DC = '+l+'.':''),body,290),
      readout:show===1?'BC = DC = '+l+'  AD < AB':'AC = 8  '+(nearOn?'DC':'BC')+' = '+l,
      note:show===1?'Циркуль с центром C засекает на луче две точки. Сравни углы ACB и ACD.':'Золотая дуга — след циркуля с центром C. Проследи её до встречи с лучом.'};
  }

  function sides({third,factor}){
    const k=[1.5,2][factor], t=[4,5,6][third];
    function triangle(x,y,m,n,unit,hue){
      const run=(25+36-n*n)/12, rise=Math.sqrt(25-run*run);
      const a=[x,y],b=[x+6*m,y],c=[x+run*m,y-rise*m];
      const ab=mid(a,b),ac=mid(a,c),bc=mid(b,c);
      const number=s=>String(s*unit).replace('.',',');
      return poly([a,b,c],hue)+txt(ab[0],y+30,number(6),mint)+txt(ac[0]-21,ac[1]-2,number(5),mint)+
        txt(bc[0]+22,bc[1]-3,number(n),hue)+[a,b,c].map(p=>dot(p,hue)).join('');
    }
    const body=txt(15,28,'см',mist,21,'start')+triangle(37,213,17,4,1,mint)+triangle(197,213,17*k,t,k,sun);
    const display=s=>String(s).replace('.',',');
    const factorText=display(k);
    return {svg:tag('Стороны образца 6, 5 и 4 см. Стороны второй фигуры '+6*k+', '+display(5*k)+' и '+display(t*k)+' см.',body),
      readout:'Масштаб двух сторон ×'+factorText,
      note:t===4?'Возьми каждую длину справа и раздели на соответствующую слева.':'Третье отношение равно '+display(t*k)+' : 4. Проверь, равно ли оно '+factorText+'.'};
  }

  window.SimFoundations={
    63:{
      title:'Одинаковая прибавка. А пропорция?',
      prompt:'Шнуры длиной 3 и 5 см удлиним на 2 см каждый. Сохранится ли отношение их длин?',
      choices:['Да, прибавка одинаковая','Нет, отношение изменится'],correct:1, action:'Удлинить оба шнура',
      controls:[{key:'change',label:'Что сделать с образцом',values:['Копия','+2 см','×2','×3']}],
      start:{change:0},after:{change:1},render:rulers,
      discovery:'Из 3 : 5 получилось 5 : 7. Для пропорции нужны равные отношения, а 3 · 7 ≠ 5 · 5.',
      retry:'Посчитай, во сколько раз вырос каждый шнур. Сравни 5/3 и 7/5.',
      compare:'Теперь удвой обе длины. Почему 6 : 10 сокращается до 3 : 5?',
      write:'Как изменить обе длины, чтобы их отношение сохранилось?',
      reason:'Отношение отрезков — частное их длин в одной единице измерения. AB и CD пропорциональны EF и GH, если AB/CD = EF/GH. При умножении числителя и знаменателя на одно и то же положительное число k оно сокращается. Значит, пропорция сохраняется.'
    },
    64:{
      title:'Куда повернулась вершина A?',
      prompt:'Второй треугольник — увеличенная и повёрнутая копия первого. Какая вершина соответствует A?',
      choices:['K','L','M'],correct:0,action:'Развернуть копию',
      controls:[{key:'turn',label:'Положение копии',values:['Поворот','Прямо','Зеркало']},{key:'scale',label:'Масштаб',values:['×1','×1,25','×1,5']}],
      start:{turn:0,scale:1},after:{turn:1,scale:1},render:compass,
      discovery:'A соответствует K, B соответствует L, C соответствует M. Это и есть порядок вершин в записи △ABC ∼ △KLM.',
      retry:'Проследи за углом с одной дугой при повороте.',
      compare:'Отрази копию. Затем измени масштаб. Какая сторона по-прежнему соответствует BC?',
      write:'Почему отношение KL/AB при увеличении больше единицы, а AB/KL меньше?',
      reason:'У подобных треугольников соответствующие углы равны, а сходственные стороны пропорциональны. Здесь KL/AB = LM/BC = KM/AC = k. При повороте и отражении длины и углы сохраняются. Для перехода от копии к образцу коэффициент равен 1/k.'
    },
    65:{
      title:'Сколько парусов в одном?',
      prompt:'Все стороны треугольного паруса удвоили. Сколько маленьких парусов той же формы и исходного размера поместится без зазоров?',
      choices:['Два','Три','Четыре'],correct:2,action:'Разметить парус',
      controls:[{key:'factor',label:'Масштаб длин',values:['×1','×2','×3','×4']},{key:'cut',label:'Швы',values:['Скрыть','Показать']}],
      start:{factor:1,cut:0},after:{factor:1,cut:1},render:tiles,
      discovery:'Три части смотрят вверх, ещё одна перевёрнута. Площадь выросла в четыре раза.',
      retry:'Проверь, какие части ты уже посчитал. Не пропусти перевёрнутый парус в середине.',
      compare:'Выбери ×3. Сосчитай части в каждом ряду, двигаясь от вершины к основанию.',
      write:'Во сколько раз вырастет площадь, если все длины умножить на k?',
      reason:'У подобных треугольников равны соответствующие углы. Для двух треугольников с равным углом отношение площадей равно отношению произведений сторон, заключающих этот угол. Длина каждой стороны копии равна длине соответствующей стороны образца, умноженной на k. Значит, S₂/S₁ = k · k = k². Это верно и для дробного k.'
    },
    66:{
      title:'Достаточно одного угла?',
      prompt:'Сейчас совпадают две пары углов. Оставим ∠K равным 50°, а ∠L увеличим до 80°. Останутся ли треугольники подобными?',
      choices:['Да, один угол сохранился','Нет, изменится форма'],correct:1,action:'Изменить второй угол',
      controls:[{key:'angle',label:'Угол L',values:['60°','70°','80°']},{key:'size',label:'Длина KL',values:['Короче AB','Длиннее AB','Ещё длиннее']}],
      start:{angle:0,size:1},after:{angle:2,size:1},render:angles,
      discovery:'Углы первого треугольника 50°, 60°, 70°. После изменения у второго 50°, 80°, 50°. Одного совпадения мало.',
      retry:'Вычти из 180° сначала 50° и 60°, затем 50° и 80°. Сравни наборы углов.',
      compare:'Поставь 70°. Углы совпали в другом порядке. Какая вершина теперь соответствует B? Измени длину KL.',
      write:'Как найти соответствие вершин, если равные углы стоят в разных местах?',
      reason:'Первый признак подобия. Если два угла одного треугольника соответственно равны двум углам другого, третьи углы тоже равны по сумме углов. Чтобы проверить стороны, возьмём отношение площадей сначала по сторонам при первой паре равных углов, потом при второй. Произведения двух отношений равны, у них один общий множитель — отношение сторон между этими углами. Сокращение даёт равенство двух других отношений. Повторив сравнение при третьей паре, получим пропорциональность всех трёх сторон.'
    },
    67:{
      title:'Куда поставить вторую ножку?',
      prompt:'AC = 8 см, BC = 5 см, ∠A = 30°. Есть ли на луче AB ещё одна точка на расстоянии 5 см от C?',
      choices:['Да, есть второе решение','Нет, этих данных хватает'],correct:0,action:'Продолжить дугу',
      controls:[{key:'show',label:'Треугольник',values:['ABC','Оба','ADC']},{key:'ray',label:'Радиус дуги',values:['5 см','6 см']}],
      start:{show:0,ray:0},after:{show:1,ray:0},render:ambiguity,
      discovery:'Угол A один и тот же, AC общая, BC = DC. Но AB длиннее AD. Заданный угол лежит напротив одной из данных сторон.',
      retry:'Проследи дугу от B к A. Где расстояние до C снова равно 5 см?',
      compare:'Сравни два положения при радиусе 6 см. Для второго признака нужно было бы задать угол между какими отрезками?',
      write:'Какой угол нужен, чтобы по AC и BC однозначно определить форму?',
      reason:'Второй признак требует пропорциональности двух пар сторон и равенства углов <strong>между</strong> ними. Построим копию первого треугольника по стороне, равной соответствующей стороне второго, и двум прилежащим углам первого. По первому признаку копия подобна первому. Из пропорции получаем равенство второй стороны копии и второй заданной стороны. По двум сторонам и углу между ними копия равна второму треугольнику. Здесь углы ACB и ACD разные. При соответствии B ↔ D общий отрезок AC задаёт коэффициент 1, но AB ≠ AD.'
    },
    68:{
      title:'Какая сторона выдаст подмену?',
      prompt:'Стороны 6, 5 и 4 см удвоили. Теперь заменим только 8 см на 10 см. Сохранится ли подобие?',
      choices:['Сохранится','Подобие нарушится'],correct:1,action:'Заменить третью сторону',
      controls:[{key:'third',label:'Третья длина до увеличения',values:['4 см','5 см','6 см']},{key:'factor',label:'Масштаб',values:['×1,5','×2']}],
      start:{third:0,factor:1},after:{third:1,factor:1},render:sides,
      discovery:'12/6 = 10/5 = 2, но 10/4 = 2,5. К тому же у копии две стороны равны, а у образца все стороны разные.',
      retry:'Расположи стороны каждой фигуры от меньшей к большей. Сопоставь самые короткие.',
      compare:'Выбери ×1,5. Подбери третью длину так, чтобы все три отношения стали одинаковыми.',
      write:'Почему двух отношений без угла между заданными сторонами недостаточно?',
      reason:'Третий признак. Если все три стороны одного треугольника пропорциональны трём сторонам другого, треугольники подобны. Построим копию первого с теми же углами и одной стороной, равной сходственной стороне второго. По первому признаку копия подобна первому. По условию обе оставшиеся стороны копии равны соответствующим сторонам второго. По трём сторонам копия равна второму, что и требовалось.'
    }
  };
})();
