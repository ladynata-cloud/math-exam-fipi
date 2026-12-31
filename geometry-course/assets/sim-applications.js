/* Атанасян, VIII, § 3. Чертежи и наблюдения зависят только от положения
   инструментов. Прогноз, подсказки, повтор и записи ведёт урок. */
(function () {
  'use strict';

  const ink='#0c2638', mint='#76f1cc', sun='#ffcb6b', chalk='#f2f8ff', mist='#b2c8d9', coral='#ff948a';
  const fmt=n=>String(n).replace('.',',');
  // Keep each equality on a single line. The gutter between measurements
  // must not look like a multiplication sign.
  const strip=(...parts)=>parts.map(s=>s.replace(/ /g,'\u00a0')).join('\u2003');
  const add=([x,y],[u,v])=>[x+u,y+v];
  const sub=([x,y],[u,v])=>[x-u,y-v];
  const mul=([x,y],k)=>[x*k,y*k];
  const dot=([x,y],[u,v])=>x*u+y*v;
  const cross=([x,y],[u,v])=>x*v-y*u;
  const turn=([x,y])=>[-y,x];
  const norm=v=>Math.hypot(...v);
  const unit=v=>mul(v,1/norm(v));
  const along=(p,q,k)=>add(p,mul(sub(q,p),k));
  const mid=(p,q)=>along(p,q,.5);
  const direction=degrees=>[Math.cos(degrees*Math.PI/180),Math.sin(degrees*Math.PI/180)];
  function foot(p,a,b){
    const u=sub(b,a);
    return along(a,b,dot(sub(p,a),u)/dot(u,u));
  }

  function svg(alt,content,h=280){
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 448 ${h}" role="img" aria-label="${alt}" fill="none" stroke-linecap="round" stroke-linejoin="round">${content}</svg>`;
  }
  function path(d,color,width=2.6,attrs=''){
    return `<path d="${d}" stroke="${color}" stroke-width="${width}" ${attrs}/>`;
  }
  const line=(a,b,...args)=>path('M'+a+'L'+b,...args);
  const dashed=(a,b,color=mist,w=2.1)=>line(a,b,color,w,'stroke-dasharray="6 7"');
  const wash=(pts,color,alpha)=>`<polygon points="${pts.join(' ')}" fill="${color}" opacity="${alpha}"/>`;
  const round=([x,y],r,color,attrs='')=>`<circle cx="${x}" cy="${y}" r="${r}" stroke="${color}" stroke-width="2.4" ${attrs}/>`;
  function label([x,y],text,color=chalk,size=24){
    return `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" fill="${color}" stroke="${ink}" stroke-width="5" paint-order="stroke" font-weight="650" font-size="${size}">${text}</text>`;
  }
  const dotMark=(p,name,color=chalk,r=4.8)=>round(p,r,ink,`fill="${color}" data-point="${name}"`);
  function point(p,name,dx,dy,color=chalk){
    return dotMark(p,name,color)+label(add(p,[dx,dy]),name,color);
  }
  function square(o,a,b,id,s=11){
    const u=mul(unit(sub(a,o)),s),v=mul(unit(sub(b,o)),s);
    return path(`M${add(o,u)}L${add(add(o,u),v)}L${add(o,v)}`,chalk,2.2,`data-right-angle="${id}"`);
  }
  function ticks(a,b,n=1){
    const v=unit(sub(b,a)),u=mul(turn(v),6);
    return Array.from({length:n},(_,j)=>{
      const m=add(mid(a,b),mul(v,6*(j-(n-1)/2)));
      return line(sub(m,u),add(m,u),chalk,2.4);
    }).join('');
  }
  function arrow(a,b,t,color){
    const p=along(a,b,t),v=unit(sub(a,b)),u=mul(turn(v),6),q=add(p,mul(v,9));
    return path(`M${add(q,u)}L${p}L${sub(q,u)}`,color,2.6);
  }

  // The points travel the same fraction along CA and CB. The dotted pair of
  // midpoints stays attached to the sides even when the apex slides.
  const fractions=['1/4','1/3','1/2','2/3','3/4'];
  function parallel({fraction,apex}){
    const length=[3,4,6,8,9][fraction],t=length/12;
    const A=[44,236],B=[404,236],C=[104+30*apex,46];
    const M=along(C,A,t),N=along(C,B,t),P=mid(A,C),Q=mid(B,C);
    const center=mid(M,N),isMid=t===.5;
    let g=wash([A,B,C],mint,.06)+wash([M,N,C],sun,.2);
    if(!isMid)g+=dashed(P,Q,mist)+round(P,5,mist)+round(Q,5,mist);
    g+=path('M'+A+'L'+B+'L'+C+'Z',mint,3.2)
      +line(M,N,sun,4)+arrow(M,N,.54,sun)+arrow(A,B,.51,mint);
    if(isMid)g+=ticks(C,M)+ticks(M,A)+ticks(C,N,2)+ticks(N,B,2);
    g+=point(A,'A',-22,4)+point(B,'B',22,4)+point(C,'C',0,-22)
      +point(M,'M',-24,-10,sun)+point(N,'N',24,-10,sun)
      +label(fraction===0||fraction===3?add(center,[0,24]):along(center,C,24/(M[1]-C[1])),length,sun)
      +label([224,261],12,mint);
    return {
      svg:svg(`Треугольник ABC. Основание AB равно 12 см. MN параллелен AB, MN равен ${length} см. `+
        (isMid?'M и N — середины сторон AC и BC.':'Середины сторон соединены пунктиром.'),g,286),
      readout:strip(`CM/CA = CN/CB = ${fractions[fraction]}`,`MN = ${length} см`),
      note:isMid?'Штрихи отмечают равные отрезки. Передвинь C вбок и проследи за длиной MN.':
        `Пунктир соединяет середины. MN на ${Math.abs(length-6)} см ${t<.5?'короче':'длиннее'} средней линии. Обе линии параллельны AB.`
    };
  }

  // Use one triangle for every construction. In mathematical coordinates
  // H=(x,x(12−x)/h), O=(6,(h²−x(12−x))/(2h)). The circumcircle stays
  // fully visible in its own view. All transformations are similarities.
  const shapeNames=['Остроугольный','Прямоугольный','Тупоугольный','Равносторонний'];
  function centers({shape,tool}){
    const regular=shape===3,right=shape===1,obtuse=shape===2;
    const x=regular?6:4,h=[8,Math.sqrt(32),4,6*Math.sqrt(3)][shape];
    const yH=x*(12-x)/h,yO=(h-yH)/2;
    // Keep the equilateral case pixel-for-pixel fixed while switching
    // constructions. The four centres really do land on the same spot.
    const fullCircle=tool===3||regular;
    const k=fullCircle?110/Math.hypot(6,yO):23;
    const baseline=fullCircle?(regular?155:145)+k*yO:235;
    const plot=(u,v)=>[224+(u-6)*k,baseline-v*k];
    const A=plot(0,0),B=plot(12,0),C=plot(x,h),D=mid(A,B);
    const vertices=[A,B,C],names=['A','B','C'];
    const triples=vertices.map((p,i)=>[p,vertices[(i+1)%3],vertices[(i+2)%3]]);
    const O=plot(6,yO),H=right?C:plot(x,yH),G=plot((12+x)/3,h/3);
    const lengths=triples.map(([,p,q])=>norm(sub(p,q)));
    const I=vertices.reduce((sum,p,i)=>add(sum,mul(p,lengths[i]/(lengths[0]+lengths[1]+lengths[2]))),[0,0]);
    let g=wash(vertices,mint,.08)+path('M'+A+'L'+B+'L'+C+'Z',mint,3.2);
    let readout,note;
    if(tool===0){
      // When C is obtuse the two other altitudes end beyond C. Continue
      // both corresponding sides, then the three altitudes up to H.
      for(const [j,[p,q,r]] of triples.entries()){
        if(right&&j!==2){
          g+=line(p,C,sun,3);
          continue;
        }
        const F=foot(p,q,r);
        if(obtuse&&j!==2)g+=dashed(C,along(C,F,1.3),mint);
        g+=line(p,F,sun,2.8);
        if(obtuse)g+=dashed(j===2?C:F,H,sun,2.6);
        g+=square(F,p,j===0?(regular?C:B):A,'alt-'+names[j]);
      }
      readout=right?'H совпадает с вершиной C':obtuse?'H за пределами треугольника':'H внутри треугольника';
      note=right?'Катеты CA и CB сами служат высотами. Ещё одна высота идёт из C к гипотенузе AB.':
        obtuse?'Для высот из A и B пришлось продолжить стороны за C. Найди точку H на пересечении продолжений высот.':
        'H — ортоцентр. Это общая точка трёх прямых, на которых лежат высоты.';
    }else if(tool===1){
      for(const [j,[p,q,r]] of triples.entries()){
        const M=mid(q,r);
        const count=regular?1:j+1;
        g+=line(p,M,sun,2.7)+ticks(q,M,count)+ticks(M,r,count);
        if(regular)g+=square(M,p,j===0?C:q,'median-'+names[j]);
      }
      g+=point(D,'D',0,24);
      readout=strip('G · пересечение медиан','CG : GD = 2 : 1');
      note='Медиана CD идёт к середине AB. На отрезке CG укладываются две длины GD, каким бы ни был угол C.';
    }else if(tool===2){
      const radius=A[1]-I[1];
      g+=round(I,radius,chalk);
      for(const [j,[p,q,r]] of triples.entries()){
        // The angle bisector through p cuts qr in the ratio pq : pr.
        const a=norm(sub(q,p)),b=norm(sub(r,p)),F=foot(I,q,r);
        g+=line(p,along(q,r,a/(a+b)),sun,2.4);
        if(!regular)g+=dashed(I,F,chalk,2);
        g+=square(F,I,regular&&j===0?C:q,'touch-'+names[j],Math.min(10,radius*.35));
      }
      readout='I · центр вписанной окружности';
      note='Три биссектрисы проходят через I. Перпендикуляры из I к сторонам равны радиусу вписанной окружности.';
    }else{
      g+=round(O,norm(sub(A,O)),chalk);
      for(const [j,[p,q,r]] of triples.entries()){
        const M=mid(q,r),n=unit(turn(sub(r,q))),t=dot(sub(O,M),n);
        const P=add(M,mul(n,Math.min(t,0)-22)),Q=add(M,mul(n,Math.max(t,0)+22));
        g+=line(P,Q,sun,2.7)+square(M,t>0?Q:P,j===0||(right&&j===2)?r:q,'bisect-'+names[j],10);
        if(!regular&&(!right||j===2))g+=dashed(O,p,mist,1.9);
      }
      readout=right?'O · середина гипотенузы AB':strip(obtuse?'O вне треугольника':'O внутри','OA = OB = OC');
      note='Перпендикуляры проходят через середины сторон. Все три серединных перпендикуляра пересеклись в O — центре описанной окружности.';
    }
    if(right)g+=square(C,A,B,'ACB',12);
    const L=[H,G,I,O][tool],letter=['H','G','I','O'][tool];
    g+=point(A,'A',-22,4)+point(B,'B',22,4);
    if(right&&tool===0)g+=dotMark(C,'C',sun)+label(add(C,[0,-25]),'C = H',sun);
    else{
      // Place the label between the construction lines. The available
      // sectors change when the angle at C crosses 90 degrees.
      const cOffset=regular?[-30,-11]:tool===3?[-24,-6]:obtuse&&tool===0?[34,-4]:[0,-23];
      const offset=regular?[36,0]:[
        [[28,-4],[28,-4],[28,-4]],
        [[15,-29],[15,-29],[-28,-23]],
        [[-12,34],[21,25],[16,19]],
        [[32,-6],[-31,18],[-31,18]]
      ][tool][shape];
      g+=point(C,'C',...cOffset);
      if(!right||tool!==3)g+=round(L,11,sun,'opacity=".53"');
      g+=dotMark(L,letter,sun,6.3)+label(add(L,offset),letter,sun);
    }
    if(regular)note='В равностороннем треугольнике медианы служат высотами и биссектрисами. Они лежат на серединных перпендикулярах. G, I, O и H совпали.';
    return {svg:svg(`${shapeNames[shape]} треугольник ABC. ${readout}. ${note}`,g,290),readout,note};
  }

  function projection({split,segment}){
    const p=split+1,q=10-p,h=Math.sqrt(p*q);
    const A=[49,222],B=[399,222],H=[49+35*p,222],C=[H[0],222-35*h];
    const name=['CH','AC','BC'][segment];
    const n=[p*q,10*p,10*q][segment],root=Math.sqrt(n);
    const a=[p,10,10][segment],b=[q,p,q][segment];
    const f=segment===2?B:A;
    let g=path(`M${A}A175 175 0 0 1 ${B}`,mist,1.8,'stroke-dasharray="4 8"')
      +wash([A,C,H],mint,.16)+wash([B,C,H],mist,.08)
      +path('M'+A+'L'+C+'L'+B+'Z',mint,3.2)+line(C,H,chalk)
      +line(C,segment?f:H,sun,4);
    if(segment)g+=line(f,H,sun,4);
    g+=square(C,A,B,'ACB',14)+square(H,C,p>q?A:B,'CH',12);
    g+=point(A,'A',-22,4)+point(B,'B',22,4)+point(C,'C',0,-23)
      +point(H,'H',p===1?5:q===1?-5:0,40)+label(add(mid(A,H),[0,21]),p,segment===1?sun:mint)
      +label(add(mid(H,B),[0,21]),q,segment===2?sun:mint);
    const length=Number.isInteger(root)?root:'√'+n;
    const note=segment
      ?`Проекция катета ${name} — отрезок ${segment===1?'AH':'HB'}. Умножь его длину на всю гипотенузу AB.`
      :p===q?'Только при равных катетах высота CH делит AB пополам. Сравни результат для AH = 4 см и AH = 6 см.':
        `Отрезки AH и HB различны. Найди ещё одно положение H, при котором их произведение тоже равно ${n} см².`;
    return {
      svg:svg(`Угол C прямой, CH — высота к гипотенузе AB. AH = ${p} см, HB = ${q} см. Выделен отрезок ${name}.`,g,288),
      readout:strip(`${name}² = ${a} · ${b} = ${n} см²`,`${name} = ${length} см`),note
    };
  }

  // The two rays make angles of 135° and 60° with the positive screen x-axis.
  // Their internal bisector points at 97.5°. Intersect them with a line
  // through D, either parallel to the guide or perpendicular to the bisector.
  function construction({length,tilt}){
    const C=[250,47],v=direction(97.5),u=direction(7.5*tilt);
    const d=length+3,D=add(C,mul(v,27*d)),E=add(C,mul(v,27*6));
    function side(angle){
      const ray=direction(angle);
      return [
        add(C,mul(ray,cross(sub(D,C),u)/cross(ray,u))),
        add(C,mul(ray,81*v[1]/ray[1]))
      ];
    }
    const [A,A1]=side(135),[B,B1]=side(60);
    const arc=(deg,r)=>add(C,mul(direction(deg),r));
    let g=wash([A,B,C],mint,.09)+wash([A1,B1,C],mist,.1)
      +path(`M${arc(135,290)}L${C}L${arc(60,255)}`,mint,3)
      +path(`M${arc(135,33)}A33 33 0 0 0 ${arc(60,33)}`,sun,2.3);
    for(const a of [116.25,78.75])g+=line(arc(a,29),arc(a,37),sun,2.2);
    if(d!==3||tilt)g+=dashed(A1,B1,mist,2.3);
    if(d<6)g+=dashed(D,E,sun);
    g+=line(C,D,sun,2.8)+line(A,B,mint,4);
    if(tilt)g+=square(D,C,B,'CDB',11);
    g+=point(A,'A',-24,-9)+point(B,'B',24,-9)+point(C,'C',0,-22);
    if(d===6)g+=dotMark(D,'D',sun)+label(add(D,[0,24]),'D = E',sun);
    else g+=point(D,'D',-26,19,sun)+point(E,'E',27,0,sun);
    const angles=[`∠A = ${fmt(45+7.5*tilt)}°`,`∠B = ${fmt(60-7.5*tilt)}°`];
    const note=tilt?'Биссектриса стала и высотой. Получился равнобедренный треугольник. Сравни его углы с заданными.':
      d===6?'Метки D и E совпали. Сравни углы у нового основания с углами у пунктирного отрезка.':
        `Углы у основания подходят. Биссектриса CD на ${Math.abs(d-6)} см ${d<6?'короче':'длиннее'} заданной.`;
    return {
      svg:svg(`Треугольник ABC. ${angles.join(', ')}. Биссектриса CD равна ${d} см. Метка E на том же луче, CE = 6 см.`,g,286),
      readout:strip(`CD = ${d} см`,...angles),note
    };
  }

  // A small coastal landscape behind the measuring lines. All distances use
  // the same 21 units per metre, including the earlier reference measurement.
  function pine(){
    const ridge='M0 168L25 173L100 164L114 168L160 153L178 157L214 137L241 143L278 123L300 126L344 101L380 116L410 111L448 129';
    return `<g opacity=".55">
      <path d="${ridge}V208H0Z" fill="#1c444f"/>
      ${path(ridge,'#437780',1.7)}
      ${path('M0 189L92 184L170 187L204 176L285 173L312 169L368 175L448 153','#407079',1.8)}
      ${path('M4 199H65M181 194H247M257 194H265M364 199H403M417 199H432',mist,1.2)}
    </g>
    <path d="M66 40L40 94L51 90L24 139L42 132L10 178L32 169L32 176L64 166L87 174L85 168L118 176L94 143L109 149L82 108L96 114L75 79L81 81Z" fill="#205953" stroke="#4eaa93" stroke-width="2.3"/>
    ${path('M37 151L66 126L96 153M44 118L66 96L86 117M52 83L66 67L78 84','#65af99',1.9)}`;
  }
  function shadows({shadow,earlier}){
    const tree=4+shadow*2,rod=earlier?4:tree/4,estimate=2*tree/rod;
    const A=[66,40],B=[66,208],C=[66+21*tree,208];
    const D=[338,166],E=[338,208],F=[338+21*rod,208];
    const old=earlier?coral:sun;
    let g=pine()+wash([A,B,C],sun,.12)+wash([D,E,F],old,.17)
      +line([12,208],[436,208],mist,2)+line(A,B,mint,4)+line(D,E,mint,4)
      +line(B,C,sun,5)+line(E,F,old,5)+line(A,C,sun,2.7)
      +(earlier?dashed(D,F,old,2.6):line(D,F,old,2.7))
      +arrow(A,C,.58,sun)+(earlier?'':arrow(D,F,.56,old))
      +square(B,A,C,'ABC',13)+square(E,D,F,'DEF',9)
      +point(A,'A',-25,-6)+point(B,'B',-18,22)+point(C,'C',tree===12?0:9,-24,sun)
      +point(D,'D',-4,-22)+point(E,'E',-14,25)+point(F,'F',5,-24,old)
      +label(add(mid(B,C),[0,33]),tree+' м',sun)
      +label(add(mid(E,F),[16,51]),fmt(rod)+' м',old)
      +label([291,148],'2 м',mint);
    if(earlier)g+=label([363,74],'Раньше',coral);
    const readings=[`BC = ${tree} м`,`EF = ${fmt(rod)} м`];
    return {
      svg:svg(`Сосна AB и вертикальный шест DE длиной 2 м на горизонтальной площадке. Длины теней ${readings.join(', ')}. `+
        (earlier?'Тень шеста измерена раньше.':'Измерения одновременные.'),g,286),
      readout:strip(...readings,earlier?'разное время':'один момент'),
      note:earlier?`Подстановка даёт 2 · ${tree} : 4 = ${estimate} м. Оценка неверна. Лучи AC и DF наклонены по-разному. Измерь обе тени одновременно.`:
        tree===8?'Сравни наклон лучей AC и DF. Оба замера сделаны в один момент.':
        `Высота сосны AB = 2 · ${tree} : ${fmt(rod)} = 8 м. При любом положении Солнца в опыте BC в четыре раза длиннее EF.`
    };
  }

  window.SimApplications={
    69:{
      title:'Средняя или нет?',
      prompt:'M и N — середины сторон. Сдвинем их к C так, чтобы MN оставался параллельным AB. Останется ли MN средней линией?',
      choices:['Да, пока MN ∥ AB','Нет, середины ниже'],
      correct:1,action:'Поднять MN',
      controls:[
        {key:'fraction',label:'Доля каждой стороны от C',values:fractions,slider:true},
        {key:'apex',label:'Сдвиг C по горизонтали',values:['4 см влево','3 см влево','2 см влево','1 см влево','0 см','1 см вправо','2 см вправо','3 см вправо','4 см вправо'],slider:true}
      ],
      start:{fraction:2,apex:2},after:{fraction:0,apex:2},render:parallel,
      discovery:'Отрезок по-прежнему параллелен AB, но его длина уменьшилась с 6 до 3 см. Он проходит через четверти сторон, считая от C.',
      retry:'Проследи за серединой AC на пунктире. Совпадает ли с ней точка M после подъёма?',
      compare:'Выбери долю 1/2 и перемести C от левого края до правого. Затем, не трогая C, задай долю 2/3.',
      write:'По каким двум точкам ты узнаешь среднюю линию? Что останется прежним при движении C вбок?',
      reason:'У треугольников CMN и CAB общий угол C и равны отношения CM/CA и CN/CB. По второму признаку треугольники подобны. Значит, MN/AB = CM/CA, а из равенства соответственных углов CMN и CAB следует MN ∥ AB. Если M и N — середины, то MN = AB/2. При другой общей доле параллельность сохраняется, но середины уже не лежат на MN.'
    },
    70:{
      title:'Может ли центр выйти наружу?',
      prompt:'H — точка пересечения высот. Опустим C так, чтобы угол C стал тупым. Где окажется H?',
      choices:['Внутри','В вершине C','Снаружи'],
      correct:2,action:'Опустить вершину C',
      controls:[
        {key:'shape',label:'Треугольник',values:shapeNames},
        {key:'tool',label:'Построение',values:['Высоты','Медианы','Биссектрисы','Перпендикуляры']}
      ],
      start:{shape:0,tool:0},after:{shape:2,tool:0},render:centers,
      discovery:'При прямом угле C точка H совпадает с C. Когда угол становится тупым, H оказывается снаружи.',
      retry:'Выбери прямоугольный треугольник и найди две высоты на его сторонах. Затем перейди к тупоугольному и проследи за их продолжениями.',
      compare:'Оставь тупоугольный треугольник и по очереди выбери все четыре построения. Повтори с равносторонним.',
      write:'Какие две точки могут оказаться снаружи? Где они при прямом угле C?',
      reason:'Если угол C тупой, перпендикуляры из A и B к прямым BC и AC попадают на продолжения сторон за C. Прямые высот пересекаются за вершиной C. При прямом угле эти высоты лежат на катетах, поэтому H совпадает с C.<br><br>Три прямые, на которых лежат высоты, проходят через одну точку. Чтобы это доказать, проведи через каждую вершину прямую, параллельную противоположной стороне. Получится большой треугольник. В силу равенства противоположных сторон полученных параллелограммов A, B, C — середины его сторон. Прямые высот исходного треугольника стали серединными перпендикулярами большого. Они проходят через центр его описанной окружности.<br><br>В треугольнике ABC серединные перпендикуляры пересекаются в точке O, равноудалённой от вершин. В тупоугольном примере O и C по разные стороны от AB. При прямом угле C точка O совпадает с серединой AB. Центр вписанной окружности I равноудалён от сторон и лежит на внутренних биссектрисах. Точка G делит медианы в отношении 2 : 1 от вершины. Обе точки I и G всегда внутри.'
    },
    71:{
      title:'Важен ли порядок отрезков?',
      prompt:'Угол C прямой, CH — высота. Поменяем AH = 2 см и HB = 8 см местами. Угол C останется прямым. Что произойдёт с CH?',
      choices:['Станет длиннее','Длина сохранится','Станет короче'],
      correct:1,action:'Поменять 2 и 8 местами',
      controls:[
        {key:'split',label:'Отрезок AH',values:Array.from({length:9},(_,i)=>(i+1)+' см'),slider:true},
        {key:'segment',label:'Какой отрезок измерить',values:['Высоту CH','Катет AC','Катет BC']}
      ],
      start:{split:1,segment:0},after:{split:7,segment:0},render:projection,
      discovery:'Малые треугольники поменялись местами. Произведение 2 · 8 осталось тем же, поэтому и высота осталась равной 4 см.',
      retry:'Сравни произведения 2 · 8 и 8 · 2. Какая строка под чертежом связывает это произведение с высотой?',
      compare:'Поставь H в середину AB. Затем выбери AC и сдвинь H к вершине B. Какой из отрезков на AB растёт вместе с AC?',
      write:'Чем отличается формула для квадрата высоты от формулы для квадрата катета?',
      reason:'По двум углам △ABC ∼ △ACH ∼ △CBH. У большого треугольника с левым общий угол A, с правым — угол B. Угол при C в большом и углы при H в малых треугольниках прямые.<br><br>У малых треугольников AH/CH = CH/HB, поэтому CH² = AH · HB. Высота — среднее пропорциональное между частями гипотенузы. Сравни каждый малый треугольник с большим. Из AC/AB = AH/AC и BC/AB = HB/BC следуют AC² = AB · AH и BC² = AB · HB.'
    },
    72:{
      title:'Как увеличить, сохранив форму?',
      prompt:'Сохрани углы A и B. На луче CD отложили CE = 6 см. Как провести новое основание через E?',
      choices:['Параллельно AB','Под 90° к CE'],
      correct:0,action:'Удвоить CD',
      controls:[
        {key:'length',label:'Биссектриса CD',values:['3 см','4 см','5 см','6 см','7 см'],slider:true},
        {key:'tilt',label:'Новое основание',values:['Как у образца','Под 90° к CD']}
      ],
      start:{length:0,tilt:0},after:{length:3,tilt:0},render:construction,
      discovery:'Прямая через E, параллельная прежнему основанию, сохранила оба угла. Все длины, в том числе биссектриса, выросли вдвое.',
      retry:'Проведи через E перпендикуляр к CD. В строке под рисунком сравни новые углы A и B с заданными.',
      compare:'Оставь CD = 6 см и поверни основание. Затем верни параллельность и выбери CD = 7 см. Какие условия выполнены в каждом опыте?',
      write:'Какие данные определяют форму треугольника, а какие задают размер?',
      reason:'Два положительных угла с суммой меньше 180° задают форму. На произвольном основании построй эти углы в одной полуплоскости. Лучи пересекутся в C. Проведи биссектрису угла C и отложи от C на ней заданную положительную длину CE.<br><br>Через E проведи прямую, параллельную исходному основанию. В пересечении с лучами из C получатся новые вершины A и B. Соответственные углы равны, поэтому треугольники подобны. Биссектриса та же, теперь её конец D совпал с E. Любое решение подобно образцу по двум углам, а отношение длин биссектрис задаёт единственный масштаб. Решение единственно с точностью до равенства треугольников.'
    },
    73:{
      title:'Измерим сосну по тени?',
      prompt:'Сосна и шест стоят вертикально на горизонтальной площадке. Тень сосны сократится с 8 до 4 м. Какой станет тень шеста?',
      choices:['1 м','2 м','4 м'],
      correct:0,action:'Поднять Солнце',
      controls:[
        {key:'shadow',label:'Длина тени сосны',values:['4 м','6 м','8 м','10 м','12 м'],slider:true},
        {key:'earlier',label:'Когда измерили тень шеста',values:['Одновременно','Раньше']}
      ],
      start:{shadow:2,earlier:0},after:{shadow:0,earlier:0},render:shadows,
      discovery:'Обе тени укоротились вдвое. У сосны и шеста отношение высоты к длине тени в каждый момент одинаковое.',
      retry:'В начале длины теней равны 8 м и 2 м. Раздели 8 на 2. Во сколько раз тень шеста короче тени сосны?',
      compare:'Оставь тень сосны 4 м и возьми более ранний замер шеста. Сравни наклон лучей AC и DF. Откуда взялась другая высота?',
      write:'Какие условия надо проверить на месте, прежде чем использовать длины теней?',
      reason:'В один момент на одной площадке солнечные лучи считаем параллельными. Поэтому углы при C и F равны. Углы при B и E прямые, поскольку площадка горизонтальна, а сосна и шест вертикальны. По двум углам △ABC ∼ △DEF, откуда AB/DE = BC/EF. При одновременном измерении AB = DE · BC / EF = 2 · 4 / 1 = 8 м. При разных наклонах лучей равенство углов при C и F нарушено. Такая пара теней для расчёта не годится.'
    }
  };
})();
