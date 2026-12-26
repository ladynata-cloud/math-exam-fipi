'use strict';
// Each diagram is built in a separate local frame. The same three stages go to the page and the print generator.
const {diagram,out,ink,accent,red,muted,wash,mist}=require('./soviet-math-space-art.cjs')();
{
diagram('axis-point',[
  'Вид сверху. Проекции A₁ и B₁ находятся над осью x, обе исходные точки имеют высоту 3.',
  'Перпендикуляры к оси x имеют длины 2 и 1. Их основания стоят на отметках 1 и −2.',
  'C совпадает с началом координат. Катеты двух треугольников равны 1 и 2 в разном порядке, поэтому гипотенузы равны.'
],({step,path,line,point,text,square})=>{
  const O=[228,158],A=[278,58],B=[128,108],H=[278,158],K=[128,158];
  text(210,24,'Вид сверху · плоскость xy',muted,15);
  line([32,158],[388,158],ink,2);
  path([[379,153],[388,158],[379,163]],ink,2);
  text(395,180,'x');
  point(A,'A₁ (1, 2)',46,4,accent);
  point(B,'B₁ (−2, 1)',-53,4,accent);
  if(step>=2){
    line(K,B,muted,2);line(H,A,muted,2);
    square(B,K,O,8);square(O,H,A,8);
    text(111,139,'1',muted);text(295,112,'2',muted);
    text(128,181,'−2');text(278,181,'1');
  }
  if(step===3){
    path([A,O,B],accent,2.7);square(B,O,A,10);
    text(210,215,'CA₁² = CB₁² = 5',accent,17);
  }else text(210,215,step===1?'C (x, 0, 0) на оси x':'Высота обеих точек равна 3',muted,16);
  point(O,step===3?'C = O':'O',0,23,step===3?red:ink);
});

diagram('midpoint',[
  'На прямой отмечены A и середина C. Переход от A к C меняет координаты на −1, −2 и 2.',
  'Продолжаем прямую от C к B. Шаг вдоль прямой в точности повторяется.',
  'Точки A и B равноудалены от C. Полусумма их координат совпадает с координатами C.'
],({step,line,path,point,text})=>{
  const A=[66,113],C=[210,113],B=[354,113];
  text(210,29,step===3?'Проверка середины':'Прямая AB',muted,16);
  function jump(x,col){
    line([x+9,75],[x+135,75],col,2);
    path([[x+126,70],[x+135,75],[x+126,80]],col,2);
    text(x+72,61,'(−1, −2, 2)',col,16);
  }
  line(A,C);jump(A[0],ink);
  if(step>=2){line(C,B,accent);jump(C[0],accent);}
  if(step===3){
    for(const x of [138,282])line([x-3,121],[x+3,105],red,2.3);
    text(210,203,'AC = CB',red,18);
  }
  for(const [p,s,t,color] of [[A,'A','(2, 3, −1)',ink],[C,'C','(1, 1, 1)',ink],[B,'B','(0, −1, 3)',accent]]){
    if(p===B&&step===1)continue;
    point(p,s,0,24,color);
    if(p!==B||step===3)text(p[0],161,t,color,16);
    else text(p[0],161,'(x, y, z)',accent,16);
  }
});

diagram('fourth-vertex',[
  'В плоскости ABC проведена диагональ AC. M делит её пополам.',
  'Прямая BM продолжена за середину M на длину BM, получена вершина D.',
  'Четырёхугольник ABCD достроен. Направление и длина отрезка AD такие же, как у BC.'
],({step,path,line,point,text})=>{
  // |AB|=3. In a frame along AB, BC has components (−5, √8).
  const a=40,z=167-a*Math.sqrt(8),A=[250,167],B=[370,167],C=[170,z],D=[50,z],M=[210,(167+z)/2];
  path([A,B,C]);line(C,A,muted,2);
  if(step>=2)path([B,D],red,2.2,'none',false,'6 4');
  if(step===3){
    path([A,D,C],accent,2.5);
    line(B,C,accent,2.5);
    for(const p of [A,B]){
      const x=p[0]-100,y=M[1];
      path([[x+4.54,y+8.31],[x,y],[x+9.47,y-.4]],accent,2.3);
    }
  }
  point(A,'A',-3,23);point(B,'B',14,7);point(C,'C',0,-13);
  point(M,'M',0,-16,red);
  if(step>=2)point(D,'D',-15,4,accent);
  text(210,218,['M (3, 2, 1)','BM = MD','D (6, 2, −2)'][step-1],step===3?accent:muted,17);
});

diagram('translation',[
  'На трёх шкалах координат точки A отмечены 1, 0 и 2.',
  'Новые отметки для A′ равны 2, 1 и 0. Стрелки показывают направление переноса по каждой оси.',
  'Прибавки к координатам равны 1, 1 и −2. Стрелка на последней шкале направлена влево.'
],({step,line,path,text,circle})=>{
  text(204,22,step===1?'Координаты A':'От A к A′',muted,16);
  for(const [i,[name,from,to,change]] of [['x',1,2,'a = 1'],['y',0,1,'b = 1'],['z',2,0,'c = −2']].entries()){
    const y=61+i*64,x=k=>84+84*k;
    text(29,y+5,name);
    line([56,y],[278,y],muted,1.5);
    for(let k=0;k<3;k++){
      line([x(k),y-4],[x(k),y+4],muted,1.5);
      text(x(k),y+22,String(k),muted,15);
    }
    circle([x(from),y],4,ink,ink);
    if(step>=2){
      const sign=Math.sign(to-from),tip=x(to)-6*sign;
      line([x(from)+6*sign,y],[tip,y],accent,3);
      path([[tip-9*sign,y-5],[tip,y],[tip-9*sign,y+5]],accent,2.5);
      circle([x(to),y],4,accent,wash);
    }
    if(step===3)text(345,y+6,change,red,17);
  }
});
}
{
{
  // Use intrinsic coordinates in the plane of the two generating vectors.
  // This preserves the angles and every length ratio, even for the diagonals.
  const plus = ([x, y], [u, v]) => [x + u, y + v];
  const dot3 = (a, b) => a.reduce((t, n, i) => t + n * b[i], 0);
  function frame(A, u, v, scale) {
    const len = Math.sqrt(dot3(u, u)), proj = dot3(u, v) / len;
    const base = [scale * len, 0];
    const side = [scale * proj, -scale * Math.sqrt(dot3(v, v) - proj * proj)];
    return [A, plus(A, base), plus(plus(A, base), side), plus(A, side)];
  }
  function arrow(path, from, to, color, t = 0.6, width = 2.6) {
    const dx = to[0] - from[0], dy = to[1] - from[1], len = Math.hypot(dx, dy);
    const a = dx / len, b = dy / len;
    const tip = plus(from, [t * dx, t * dy]);
    const wing = k => plus(tip, [-10 * a - k * b, -10 * b + k * a]);
    path([from, to], color, width);
    path([wing(-5), tip, wing(5)], color, width);
  }
  diagram('equal-vectors', [
    'Шесть стрелок между точками A, B, C и D. На верхней стороне направление от D к C.',
    'Стрелки AB и DC имеют одно направление и одинаковую длину. То же верно для BC и AD.',
    'Две пары равных векторов на сторонах. Векторы AC и BD на диагоналях имеют разные координаты.'
  ], ({step:s, path, point, text}) => {
    const [A, B, C, D] = frame([42, 127], [-1, -7, 6], [-4, -4, 2], 24);
    const base = s === 1 ? ink : accent, side = s === 1 ? ink : red;
    const diag = s === 3 ? ink : muted;
    arrow(path, A, C, diag, 0.68, 2);
    arrow(path, B, D, diag, 0.72, 2);
    arrow(path, A, B, base);
    arrow(path, D, C, base);
    arrow(path, B, C, side);
    arrow(path, A, D, side);
    point(A, 'A', -13, 6);
    point(B, 'B', 12, 12);
    point(C, 'C', 13, 5);
    point(D, 'D', -10, -8);
    if (s === 1) {
      text(210, 178, 'AB = B − A');
      text(210, 205, 'AB = (−1, −7, 6)', accent);
    } else if (s === 2) {
      text(210, 178, 'AB = DC = (−1, −7, 6)', base);
      text(210, 205, 'BC = AD = (−4, −4, 2)', side);
    } else {
      text(257, 26, 'DC', base);
      text(128, 149, 'AB', base);
      text(71, 72, 'AD', side);
      text(350, 105, 'BC', side);
      text(210, 182, 'AC = (−5, −11, 8)');
      text(210, 209, 'BD = (−3, 3, −4)');
    }
  });
  diagram('vector-end', [
    'Вектор AB и новая начальная точка C. Справа разности координат B и A.',
    'Стрелка из C повторяет вектор AB. Справа координаты C и изменения по трём осям.',
    'Сумма координат C и вектора AB даёт D с координатами минус два, три и нуль.'
  ], ({step:s, path, point, line, text}) => {
    const [A, B, D, C] = frame([39, 163], [-2, 1, 1], [-1, 2, -2], 43);
    if (s > 1) {
      path([A, C], muted, 1.7, 'none', false, '5 5');
      path([B, D], muted, 1.7, 'none', false, '5 5');
      arrow(path, C, D, accent);
      point(D, s === 2 ? '?' : 'D', 12, 4, accent);
    }
    arrow(path, A, B, accent);
    point(A, 'A', -13, 6);
    point(B, 'B', 13, 6);
    point(C, 'C', -14, 4);
    const row = (y, label, entries, color = ink) => {
      if (label) text(242, y, label, color);
      entries.forEach((v, i) => text(285 + 52 * i, y, v, color));
    };
    row(40, null, ['x', 'y', 'z'], muted);
    row(74, s === 1 ? 'B' : 'C', s === 1 ? ['−1', '1', '2'] : ['0', '2', '−1']);
    row(107, s === 1 ? 'A' : 'AB', s === 1 ? ['1', '0', '1'] : ['−2', '1', '1'], s === 1 ? ink : accent);
    text(214, 107, s === 1 ? '−' : '+', red, 19);
    line([211, 121], [401, 121], muted, 1.6);
    if (s === 1) row(150, 'AB', ['−2', '1', '1'], accent);
    if (s === 2) row(150, 'D', ['?', '?', '?'], muted);
    if (s === 3) row(150, 'D', ['−2', '3', '0'], accent);
    text(210, 207, ['AB = B − A', 'CD = AB', 'D = C + AB'][s - 1], ink, 18);
  });
  diagram('collinear', [
    'В плоскости прямой OB и оси z точка B проектируется на отметку 3.',
    'Перпендикуляр от отметки 2 к оси z пересекает OB в точке A. Высоты относятся как два к трём.',
    'Вектор OA составляет две трети OB. У A координаты четыре, шесть, два.'
  ], ({step:s, path, point, text, square}) => {
    // In this vertical plane B is 3√13 units from the z-axis and 3 units above O.
    const O = [52, 154], top = [52, 24], h = 27;
    const at = k => plus(O, [k * h * Math.sqrt(13), -k * h]);
    const B = at(3), A = at(2);
    arrow(path, O, top, ink, 1, 2);
    text(34, 30, 'z');
    const project = (p, label) => {
      const foot = [O[0], p[1]];
      path([foot, p], muted, 1.8, 'none', false, '5 4');
      square(O, foot, p, 9);
      text(35, p[1] + 5, label);
    };
    project(B, '3');
    if (s > 1) project(A, '2');
    arrow(path, O, B, accent, 0.91, 3);
    if (s > 1) {
      arrow(path, O, A, red, 0.84, 3);
      point(A, 'A', 8, 23, red);
    }
    point(B, 'B', 14, 4, accent);
    point(O, 'O', -14, 7);
    if (s === 1) {
      text(210, 199, 'OB = b = (6, 9, 3)', accent, 17);
    } else if (s === 2) {
      text(210, 180, 'OA = a = (m, n, 2)', red);
      text(147, 209, 'a = k · b');
      text(273, 209, '2 = k · 3');
    } else {
      text(210, 180, 'OA = (2/3) · OB');
      text(210, 209, 'a = (4, 6, 2)', red, 18);
    }
  });
  diagram('unit-vector', [
    'Вектор a идёт из начала O в точку A с координатами два, один, минус два.',
    'Отрезок OA длины три разделён на три равные части. Первая стрелка OU имеет длину один.',
    'Стрелки OU и OV длины один направлены в противоположные стороны по одной прямой.'
  ], ({step:s, path, point, text, circle}) => {
    const at = k => [141 + k * 74, 118 - k * 22];
    const O = at(0), U = at(1), A = at(3), V = at(-1);
    arrow(path, O, A, s === 1 ? ink : muted, 0.94);
    point(A, 'A', 14, 5);
    if (s >= 2) {
      arrow(path, O, U, accent, 0.85, 3);
      point(U, 'U', 6, 23, accent);
      circle(at(2), 2.5, muted, muted, 1);
      for (let k = 0; k < 3; k++) {
        const [x, y] = at(k + 0.5);
        text(x - 5, y - 10, '1', k ? muted : accent);
      }
    }
    if (s === 3) {
      arrow(path, O, V, red, 0.85, 3);
      point(V, 'V', -13, 3, red);
      text(99, 119, '1', red);
    }
    point(O, 'O', 3, 23);
    text(130, 35, 'a = (2, 1, −2)');
    if (s === 1) text(210, 190, '|a| = √(2² + 1² + (−2)²) = 3');
    if (s === 2) text(210, 190, 'OU = a/3 = (2/3, 1/3, −2/3)', accent);
    if (s === 3) {
      text(210, 181, 'OU = (2/3, 1/3, −2/3)', accent);
      text(210, 209, 'OV = (−2/3, −1/3, 2/3)', red);
    }
  });
}
}
{
{
// Arrow tips are the actual endpoints. The open wings lie behind them.
function vector(path, a, b, color, width=2.8) {
  const x=b[0]-a[0], y=b[1]-a[1], d=Math.hypot(x,y);
  const wing=k=>[b[0]-(10*x+k*y)/d,b[1]-(10*y-k*x)/d];
  path([a,b],color,width);
  path([wing(4.5),b,wing(-4.5)],color,width);
}
diagram('dot-zero',[
  'Из O выходят перпендикулярные векторы a и b. В таблице координаты расположены по парам.',
  'Под каждой парой координат записано произведение. Сумма трёх произведений равна нулю.',
  'При n = 1/3 третье слагаемое равно единице. Угол между векторами прямой.'
],({step:s,path,line,point,text,square})=>{
  // |b| / |a| at the solution is sqrt(91/9) / sqrt(14).
  const O=[40,183], A=[205,183], B=[40,183-165*Math.sqrt(13/18)];
  vector(path,O,A,accent);
  vector(path,O,B,ink);
  square(A,O,B,15);
  point(O,'O',-15,20);
  text(125,208,'a',accent,19);
  text(20,117,'b',ink,19);
  text(121,117,'a ⊥ b',ink,20);
  if(s>1) text(121,147,'a · b = 0',red,18);
  const cols=[266,318,370];
  text(226,63,'a',accent,18);
  text(226,96,'b',ink,18);
  cols.forEach((x,i)=>{
    text(x,31,['x','y','z'][i],muted);
    text(x,63,['2','−1','3'][i],accent,18);
    text(x,96,['1','3',s<3?'n':'1/3'][i],ink,18);
    if(s>1) text(x,135,['2','−3',s<3?'3n':'1'][i],red,18);
  });
  line([211,42],[397,42],muted,1.3);
  if(s>1){
    line([211,109],[397,109],muted,1.3);
    text(310,171,s===2?'2 − 3 + 3n = 0':'2 − 3 + 1 = 0',ink,17);
  }
  if(s===3) text(310,206,'n = 1/3',accent,20);
});

diagram('dot-angle',[
  'Векторы направлены от A к B и от C к D. Справа указаны разности координат.',
  'При переносе к O направления сохранены. Дуга показывает острый угол φ между AB и CD.',
  'Скалярное произведение равно 10. Для косинуса делим его на произведение длин √14 и √18.'
],({step:s,path,point,text})=>{
  // Work in the span of AB and CD, using AB as the positive horizontal.
  const length=154, dx=length*10/14, dy=length*Math.sqrt(18/14-(10/14)**2);
  const A=s===1?[36,188]:[36,177], C=s===1?[44,159]:A;
  const B=[A[0]+length,A[1]], D=[C[0]+dx,C[1]-dy];
  vector(path,A,B,accent);
  vector(path,C,D,ink);
  if(s===1){
    point(A,'A',-15,6,accent);
    point(C,'C',-15,5);
    text(B[0]+15,B[1]+6,'B',accent);
    text(D[0]+16,D[1]+4,'D');
  }else{
    point(A,'O',-15,19);
    text(124,202,'AB',accent,18);
    text(90,79,'CD',ink,18);
    const theta=Math.atan2(dy,dx);
    path(Array.from({length:25},(_,i)=>[A[0]+43*Math.cos(theta*i/24),A[1]-43*Math.sin(theta*i/24)]),red,2);
    text(A[0]+65*Math.cos(theta/2),A[1]-65*Math.sin(theta/2)+6,'φ',red,20);
  }
  text(308,34,'AB = (1, −2, 3)',accent,17);
  text(308,65,'CD = (−1, −4, 1)',ink,17);
  if(s>1){
    text(308,102,'AB · CD = 10',red,17);
    text(308,130,s===2?'−1 + 8 + 3 = 10':'|AB| = √14',ink,17);
  }
  if(s===3){
    text(308,158,'|CD| = √18',ink,17);
    text(308,201,'cos φ = 10/√252',accent,18);
  }
});

diagram('normal-plane',[
  'Точка A лежит в плоскости. Знак прямого угла стоит между лучом AB и лучом AM в плоскости.',
  'Нормаль BA направлена к A. Вектор AM лежит в плоскости и перпендикулярен BA.',
  'Коэффициенты уравнения взяты из BA. Точка A даёт правую часть 15.'
],({step:s,path,line,point,text,square,poly})=>{
  // Face-on view of ABM for M=(3,0,3). Project the rest of the plane obliquely.
  // AB and AM have lengths 3√2 and 2√2, so the scale in this face is common.
  const A=[118,148], B=[118,32.5], M=[195,148];
  poly([[14,188],[184,188],[222,108],[52,108]],wash);
  vector(path,B,A,ink);
  if(s===1) line(A,M,accent,2.8);
  else vector(path,A,M,accent);
  square(B,A,M,13);
  point(B,'B',-17,5);
  point(A,'A',-12,20);
  point(M,'M',-20,23,accent);
  text(62,173,'α',accent,19);
  if(s===1){
    text(310,63,'A(1, 2, 3)',ink,18);
    text(310,99,'B(0, 1, −1)',ink,18);
    text(310,148,'AB ⊥ α',accent,19);
  }else{
    text(310,46,'BA = (1, 1, 4)',ink,17);
    text(310,80,'M(x, y, z)',accent,17);
    text(310,122,'BA · AM = 0',red,18);
  }
  if(s===3){
    text(310,165,'x + y + 4z = 15',ink,18);
    text(310,199,'1 + 2 + 12 = 15',accent,16);
  }
});

diagram('plane-meet',[
  'На оси абсцисс отложена координата y. По вертикали отмечена разность x − z для точек первых двух плоскостей.',
  'График x − z = 2y + 1 пересекает горизонталь x − z = 4 в единственной точке.',
  'Из точки встречи опущен перпендикуляр на ось y. Его основание даёт y = 3/2.'
],({step:s,path,point,text,square,circle})=>{
  const xy=(y,h)=>[48+84*y,185-29*h];
  const O=xy(0,0), U=xy(0,1), V=xy(1,3), L=xy(0,4), P=xy(1.5,4), H=xy(1.5,0);
  const right=[233,O[1]], up=[48,16];
  vector(path,O,right,ink,2.1);
  vector(path,O,up,ink,2.1);
  text(248,191,'y',ink,18);
  text(85,26,'x − z',ink,17);
  square(up,O,right,8);
  text(34,204,'0');
  path([U,xy(2,5)],accent,3);
  point(U,'1',-17,5,accent);
  point(V,'(1, 3)',-32,-9,accent);
  text(334,52,'x = y + 3',ink,17);
  text(334,81,'z = 2 − y',ink,17);
  text(334,117,'x − z = 2y + 1',accent,17);
  if(s>1){
    path([L,[233,L[1]]],red,2.4);
    square(up,L,P,8);
    text(31,L[1]+6,'4',red,17);
    text(334,153,'2y + 1 = 4',red,17);
    circle(P,4,red,red,1);
  }
  if(s===3){
    path([P,H],muted,1.8,'none',false,'5 5');
    square(P,H,right,9);
    square([233,L[1]],P,H,9);
    point(H,'3/2',0,23,red);
    text(334,190,'y = 3/2',ink,19);
  }
});
}
}
module.exports=out;
