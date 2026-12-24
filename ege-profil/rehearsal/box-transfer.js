// Rectangular boxes. Keep the same physical scale along the front edges
// and use a single oblique projection for all the receding segments.
(function (root) {
  'use strict';
  const ink='#213f57', teal='#007367', clay='#a34219';
  const fix=x=>+x.toFixed(3);
  const coords=pts=>pts.map(([x,y])=>fix(x)+','+fix(y)).join(' ');
  const face=(pts,fill)=>`<polygon points="${coords(pts)}" fill="${fill}"/>`;
  const line=(pts,color=ink,dash='none')=>`<polyline points="${coords(pts)}" fill="none" stroke="${color}" stroke-width="2.2" stroke-dasharray="${dash}"/>`;
  const label=(x,y,n,color=ink)=>`<text x="${fix(x)}" y="${fix(y)}" fill="${color}" text-anchor="middle">${n}</text>`;
  function box(a,b,h,kind,mirror) {
    const surface=kind==='surface', missing=kind==='height', sign=mirror?-1:1;
    const dx=.62,dy=.36,k=Math.min(226/(a+dx*b),130/(h+dy*b));
    const at=(x,y,z)=>[156+sign*k*(x+dx*y-(a+dx*b)/2),151-k*(z+dy*y)];
    const A=at(0,0,0),B=at(a,0,0),C=at(a,b,0),D=at(0,b,0);
    const U=at(0,0,h),V=at(a,0,h),W=at(a,b,h),T=at(0,b,h);
    const step=13/k,corner=19/k;
    const alt=(surface?'Видны верхняя, передняя и одна боковая грань.':'Выделено нижнее основание.')+
      ` Длина ${a} см, ширина ${b} см. `+(missing?'Высота отмечена вопросительным знаком.':`Высота ${h} см.`);
    const shading=surface?face([A,B,V,U],'#d2ece8')+face([B,C,W,V],'#c4daef')+face([U,V,W,T],'#fbe5be'):
      face([A,B,C,D],'#ccebe4');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 312 186" role="img" aria-label="${alt}" font-family="system-ui,sans-serif" font-size="18" font-weight="600" stroke-linejoin="round"><rect width="312" height="186" rx="12" fill="#f4f8fa"/>`+
      shading+line([A,D,C],ink,'4 4')+line([D,T],ink,'4 4')+
      line([A,B,C,W,T,U,V,B])+line([V,W])+line([A,U],missing?clay:ink)+
      line([at(step,0,h),at(step,0,h-step),at(0,0,h-step)],teal)+
      line([at(a-corner,0,0),at(a-corner,corner,0),at(a,corner,0)],teal)+
      label((A[0]+B[0])/2,A[1]+22,a)+label((B[0]+C[0])/2+sign*10,(B[1]+C[1])/2+20,b)+
      label(A[0]-sign*17,(A[1]+U[1])/2+6,missing?'?':h,missing?clay:ink)+'</svg>';
  }

  function layers(i,missing) {
    const [a,b,h]=(missing?[[10,4,7],[8,6,3],[7,5,11]]:[[9,5,4],[7,3,8],[12,6,5]])[i];
    const area=a*b,volume=area*h;
    const base=`Длина основания прямоугольного параллелепипеда ${a} см, ширина ${b} см.`;
    const first=['Какова площадь нижнего основания в см²?',
      `Основание — прямоугольник. Сколько квадратов со стороной 1 см поместится в ${b} рядах по ${a} квадратов?`,
      area,`Площадь основания равна ${a} · ${b} = ${area} см².`];
    const figure=box(a,b,h,missing?'height':'volume',i===1);
    if(missing) return {
      title:'Высота по объёму',unit:'см',answer:h,figure,
      prompt:`${base} Объём равен ${volume} см³. Найди высоту в сантиметрах.`,
      mistake:[volume/a,`Ты разделил объём только на длину. Получилась площадь боковой грани. Как учесть ширину ${b} см?`],
      methods:[['Разделить объём на площадь основания','Каждый слой высотой 1 см занимает столько кубических сантиметров, сколько квадратных сантиметров в основании.'],
        ['Разделить объём на периметр основания','Периметр измеряет границу. Сколько единичных кубиков покроют всё основание в один слой?'],
        ['Извлечь кубический корень из объёма','Так можно найти ребро куба. Здесь длина и ширина основания разные.']],
      steps:[first,['Какова высота в сантиметрах?',
        `Один слой высотой 1 см занимает ${area} см³. Сколько таких слоёв в объёме ${volume} см³?`,
        h,`Высота равна ${volume} : ${area} = ${h} см.`]],
      solution:`Из равенства V = S · h получаем h = ${volume} : (${a} · ${b}) = ${h} см. Проверка даёт ${a} · ${b} · ${h} = ${volume} см³.`
    };
    return {
      title:'Объём по трём измерениям',unit:'см³',answer:volume,figure,
      prompt:`${base} Высота равна ${h} см. Найди объём в кубических сантиметрах.`,
      mistake:[area,`Столько кубиков с ребром 1 см поместится в одном слое. Сколько слоёв нужно до высоты ${h} см?`],
      methods:[['Умножить площадь основания на высоту','Сначала посчитай кубики в одном слое, затем учти все слои.'],
        ['Сложить длину, ширину и высоту','Сумма длин измеряется в сантиметрах. Как посчитать кубические сантиметры внутри?'],
        ['Сложить площади всех граней','Это поможет узнать площадь обёртки. Нужно выяснить, сколько единичных кубиков внутри.']],
      steps:[first,['Каков объём в см³?',
        `В каждом слое по ${area} кубиков с ребром 1 см. Высота равна ${h} см. Сосчитай кубики во всех слоях.`,
        volume,`V = ${area} · ${h} = ${volume} см³.`]],
      solution:`Каждый слой содержит ${a} · ${b} = ${area} единичных кубиков. Объём всех слоёв равен ${area} · ${h} = ${volume} см³.`
    };
  }
  function surface(i) {
    const [a,b,h]=[[8,3,5],[6,4,9],[11,7,3]][i];
    const top=a*b,front=a*h,side=b*h,half=top+front+side,answer=2*half;
    return {
      title:'Все шесть граней',unit:'см²',answer,figure:box(a,b,h,'surface',i===1),
      prompt:`Длина прямоугольного параллелепипеда ${a} см, ширина ${b} см, высота ${h} см. Найди площадь всей поверхности в квадратных сантиметрах.`,
      mistake:[half,'Получилась сумма площадей трёх видимых граней. Какая грань находится напротив каждой из них?'],
      methods:[['Собрать грани в три пары','Каждая видимая грань равна противоположной. Достаточно найти по одной площади из каждой пары.'],
        ['Умножить площадь верхней грани на шесть',`Сравни размеры верхней и передней граней. У них общая длина, но ширина равна ${b} см, а высота — ${h} см.`],
        ['Перемножить три длины','Так находится объём. Сколько измерений нужно, чтобы найти площадь одной грани?']],
      steps:[
        ['Какова площадь верхней грани в см²?',`Возьми длину ${a} см и ширину ${b} см. Высота здесь не нужна.`,top,`Верхняя грань занимает ${a} · ${b} = ${top} см².`],
        ['Какова площадь передней грани в см²?',`У передней грани горизонтальное ребро длиной ${a} см. Умножь эту длину на высоту.`,front,`Площадь передней грани равна ${a} · ${h} = ${front} см².`],
        ['Какова площадь видимой боковой грани в см²?',`На боковой грани наклонное ребро рисунка показывает ширину ${b} см. Второе измерение — высота.`,side,`Площадь боковой грани равна ${b} · ${h} = ${side} см².`],
        ['Найди площадь всей поверхности в см².','Сложи три найденные площади и учти три равные им скрытые грани.',answer,`S = 2 · (${top} + ${front} + ${side}) = ${answer} см².`]
      ],
      solution:`Три видимые грани занимают ${a} · ${b} + ${a} · ${h} + ${b} · ${h} = ${half} см². Столько же приходится на три скрытые. Всего ${half} · 2 = ${answer} см².`
    };
  }
  const bank={sVolume:i=>layers(i,false),sSurface:surface,sHeight:i=>layers(i,true)};
  if(typeof module!=='undefined'&&module.exports)module.exports=bank;
  else Object.assign(root.ProfileRehearsals ||= {},bank);
})(globalThis);
