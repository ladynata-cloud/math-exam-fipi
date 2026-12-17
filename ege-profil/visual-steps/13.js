'use strict';

// Все углы храним в единицах π/6. Так концы отрезка сравниваются точно.
lessons[13] = function(v) {
  const [eq,fn,sign,left,right,b,c,extra] = [
    ['2 sin x = 1','sin',1,1,13],
    ['2 cos x = −1','cos',-1,-8,6],
    ['2 sin x = −1','sin',-1,-6,9],
    ['2 sin² x − 5 sin x + 2 = 0','sin',1,-7,5,-5,2,2],
    ['cos 2x + 3 cos x − 1 = 0','cos',1,-12,-2,3,-2,-2],
    ['cos 2x + 3 sin x + 1 = 0','sin',-1,11,24,-3,-2,2]
  ][v];
  const isSin = fn === 'sin', lab = fn+' x', which = isSin ? 'ордината' : 'абсцисса';
  const val = sign/2, sh = sign===1 ? '' : '−';
  const target = sh + frac('1','2');
  const signed = n=>String(n).replace('-','−');
  function angle(m,html=true) {
    if (m===0) return '0';
    const p=Math.abs(m),g=p%6===0 ? 6 : p%3===0 ? 3 : p%2===0 ? 2 : 1;
    const num=(p/g===1 ? '' : p/g)+'π',den=6/g;
    return (m<0?'−':'') + (den===1 ? num : (html ? frac(num,String(den)) : num+'/'+den));
  }
  const segment='['+angle(left)+'; '+angle(right)+']';
  const branches = isSin ? (sign===1 ? [1,5] : [7,11]) : (sign===1 ? [2,10] : [4,8]);
  const sets = branches.map(u=>{
    const ns=[];
    for(let n=Math.ceil((left-u)/12);n<=Math.floor((right-u)/12);n++) ns.push(n);
    return ns;
  });
  const roots=branches.flatMap((u,j)=>sets[j].map(n=>u+12*n)).sort((a,b)=>a-b);
  const show=arr=>arr.map(m=>angle(m)).join('; ');
  const general=branches.map(m=>'x = '+angle(m)+' + 2πn').join(' или ') + ', n ∈ ℤ';
  // Допускаются либо номера делений, либо углы. Не смешиваем их в одной записи.
  function listCheck(values,angles=false) {
    return raw=>{
      const t=String(raw).trim().toLowerCase().replace(/[−–—]/g,'-').replace(/pi|пи/g,'π')
        .replace(/(\d)\s*[·*×]?\s*π/g,'$1π').replace(/\s*\/\s*/g,'/');
      const items=t.split(';').map(s=>s.trim());
      if (items.length!==values.length) return false;
      const radians=angles && t.includes('π');
      const unused=values.slice();
      for(const part of items){
        let p,d=1n;
        if(radians){
          const angle=part.match(/^([+-]?)(\d{0,20})π(?:\/(\d{1,20}))?$/);
          if(!angle)return false;
          p=(angle[1]==='-'?-6n:6n)*BigInt(angle[2]||1);
          d=BigInt(angle[3]||1);
          if(!d)return false;
        }else{
          if(!/^[+-]?\d{1,20}$/.test(part))return false;
          p=BigInt(part);
        }
        const i=unused.findIndex(u=>BigInt(u)*d===p);
        if(i===-1)return false;
        unused.splice(i,1);
      }
      return true;
    };
  }
  const steps=[];
  if(v>=3){
    const rule= v===3 ? '' : v===4 ? 'Подставим cos 2x = 2 cos² x − 1. ' :
      'Подставим cos 2x = 1 − 2 sin² x и умножим уравнение на −1. ';
    const poly='2t² '+(b<0?'− ':'+ ')+Math.abs(b)+'t '+(c<0?'− ':'+ ')+Math.abs(c)+' = 0';
    steps.push({
      q:'Пусть t = '+lab+'. Приведи уравнение к виду 2t² + bt + c = 0. Введи b и c через точку с запятой.',
      a:b+';'+c,
      check:s=>{
        const pair=String(s).trim().replace(/[−–—]/g,'-').split(/\s*;\s*/);
        return pair.length===2 && pair.every((x,i)=>/^[+-]?\d{1,10}$/.test(x)&&Number(x)===[b,c][i]);
      },
      hint:v===3?'Коэффициент b стоит перед t. Запиши его вместе со знаком.':v===4?'Вырази cos 2x через cos x. Затем сложи свободные члены.':'Вырази cos 2x через sin x. Чтобы получить +2t², смени знак у всех слагаемых.',
      why:rule+'При t = '+lab+' получаем '+poly+'.',
      mistakes:[
        {'5;2':'Сохрани минус перед 5 sin x. Коэффициент входит в уравнение вместе со знаком.'},
        {'3;-1':'Ещё одна единица вычитается при замене cos 2x. Сложи два свободных члена.'},
        {'3;2':'После умножения на −1 меняются знаки у всех слагаемых, в том числе у 3t и у свободного члена.'}
      ][v-3]
    });
    steps.push({
      q:'Реши квадратное уравнение. Какой из его корней лежит за пределами [−1; 1]?',
      a:String(extra),
      hint:'Вычисли дискриминант D = b² − 8c. Сравни оба корня с границами отрезка [−1; 1].',
      why:'Из равенства (2t '+(sign===1?'−':'+')+' 1)(t '+(extra>0?'−':'+')+' 2) = 0 получаем t = '+target+' или t = '+signed(extra)+'. Так как |'+lab+'| ≤ 1, корень '+signed(extra)+' не подходит.',
      mistakes:{[sign+'/2']:'Значение лежит между −1 и 1. Какой корень имеет модуль больше единицы?',[String(-extra)]:'Проверь знак. Произведение корней равно свободному члену, делённому на 2.'}
    });
  }
  const before=steps.length;
  steps.push({
    q:(v>=3?'Какое значение осталось у ':'Чему равен ')+lab+'? Введи дробь или десятичное число.',
    a:[sign+'/2',String(val)],
    hint:(v>=3?'Оставь только допустимое значение t.':'Раздели обе части равенства на 2.')+' На окружности это '+which+' точки ('+(isSin?'высота':'координата по горизонтали')+').',
    why:(v>=3?'Остаётся уравнение ':'Делим обе части на 2 и получаем ')+lab+' = '+target+'. На единичной окружности это '+which+' точки.',
    mistakes:{[String(-sign)+'/2']:'Проверь знак. Точка должна быть '+(isSin?(sign===1?'выше':'ниже')+' горизонтальной оси.':(sign===1?'справа от':'слева от')+' вертикальной оси.')}
  });
  const origin=branches[0],other=branches[1];
  const reference=isSin?angle(1):angle(2);
  steps.push({
    q:'На одном обороте 0 ≤ x &lt; 2π найди оба угла. Представь их как '+frac('mπ','6')+' и введи два значения m через точку с запятой.',
    a:branches.join(';'),check:listCheck(branches,true),
    hint:'Для угла '+reference+' имеем '+fn+' '+reference+' = '+frac('1','2')+'. Определи четверти по знаку '+(isSin?'синуса. Сравни высоту точек.':'косинуса. Сравни положение точек по горизонтали.'),
    why:'Поскольку '+fn+' '+reference+' = '+frac('1','2')+', а '+lab+' '+(sign===1?'&gt;':'&lt;')+' 0, подходят '+(isSin?(sign===1?'I и II':'III и IV'):(sign===1?'I и IV':'II и III'))+' четверти. Получаем углы '+angle(origin)+' и '+angle(other)+'. В единицах '+angle(1)+' это '+origin+' и '+other+'.',
    mistakes:{[String(origin)]:'Есть ещё вторая точка с той же координатой. Отрази первую относительно '+(isSin?'вертикальной':'горизонтальной')+' оси.'}
  });
  steps.push({
    q:'Какой положительный шаг в единицах '+angle(1)+' возвращает точку в то же положение впервые?',
    a:['12','2π','2*π','2·π'],hint:'Полный оборот равен 2π. Сколько раз в нём помещается '+angle(1)+'?',
    why:'Полный оборот равен 2π = 12 · '+angle(1)+'. Добавляя целое число оборотов к каждому исходному углу, получаем все решения. '+general+'.',
    mistakes:{'6':'Шесть шагов дают только π. Точка окажется на противоположном конце диаметра.','2':'Нужно выразить 2π в шестых долях π.'}
  });
  branches.forEach((u,j)=>{
    const ns=sets[j],min=left-u,max=right-u;
    steps.push({
      q:'Серия '+(j+1)+'. Для x = '+angle(u)+' + 2πn найди все целые n, при которых x лежит на отрезке '+segment+'. Если их несколько, раздели точкой с запятой.',
      a:ns.join(';'),check:listCheck(ns),
      hint:'В единицах '+angle(1)+' имеем '+signed(left)+' ≤ '+u+' + 12n ≤ '+signed(right)+'. Вычти '+u+' из всех трёх частей. Границы включены.',
      why:'Для x = '+angle(u)+' + 2πn условие даёт '+signed(left)+' ≤ '+u+' + 12n ≤ '+signed(right)+', то есть '+signed(min)+' ≤ 12n ≤ '+signed(max)+'. Отсюда '+ns.map(n=>'n = '+signed(n)).join(' или ')+'. Получаем '+ns.map(n=>'x = '+angle(u+12*n)).join(' и ')+'.',
      mistakes:ns.length>1 ? Object.fromEntries(ns.map(n=>[String(n),'Это значение подходит. Проверь ещё соседний целый номер оборота, включая границы отрезка.'])) : {}
    });
  });
  const final={
    q:'Запиши общее решение в тетради. Введи все корни на отрезке. Выбери одну запись для всего списка — углы с π или числа m из x = '+frac('mπ','6')+'. Разделяй значения точкой с запятой.',
    a:roots.join(';'),check:listCheck(roots,true),
    hint:'Объедини обе серии. Проверь концы отрезка и учти, что разным углам может отвечать одна точка.',
    why:'После объединения обеих серий на заданном отрезке остаются '+show(roots)+'. Каждый из этих углов принадлежит отрезку и удовлетворяет исходному уравнению.',
    mistakes:{[branches.join(';')]:'Ты указал два угла первого оборота. Для каждого проверь все сдвиги на 2π с учётом границ.'}
  };
  for (let i=0;i<roots.length;i++) {
    const missed=roots[i];
    final.mistakes[roots.filter(m=>m!==missed).join(';')]=
      missed===left?'Проверь левый конец. Квадратная скобка включает его в отрезок.':
      missed===right?'Проверь правый конец. Углы, которые отличаются на полный оборот, остаются разными корнями.':
      'Есть ещё один корень между концами отрезка. Проверь по очереди обе серии.';
  }
  steps.push(final);

  function draw(k,x) {
    x=Number(x);
    const teal='#087869',ink='#15354a',blue='#415cbb',orange='#cd542f',line='#d6e3e7';
    const cx=120,cy=114,r=73, index=(x%12+12)%12,phase=k-before;
    const point=m=>[cx+r*Math.cos(m*Math.PI/6),cy-r*Math.sin(m*Math.PI/6)];
    const [X,Y]=point(index);
    const match=branches.includes(index);
    const txt=(x,y,s,col=ink,size=18,w=500,anchor='middle')=>'<text x="'+x+'" y="'+y+'" fill="'+col+'" font-size="'+size+'" font-weight="'+w+'" text-anchor="'+anchor+'">'+s+'</text>';
    const seg=(a,b,c,d,col,width=2,dash='')=>'<line x1="'+a+'" y1="'+b+'" x2="'+c+'" y2="'+d+'" stroke="'+col+'" stroke-width="'+width+'" stroke-dasharray="'+dash+'"/>';
    const dot=(x,y,col,w=5)=>'<circle cx="'+x+'" cy="'+y+'" fill="'+col+'" r="'+w+'"/>';
    const label=(x,y,str,color=ink,size=17,w=500)=>{
      if(!str.includes('/')) return txt(x,y+size*0.34,str,color,size,w);
      const minus=str[0]==='−', [p,q]=str.replace('−','').split('/');
      const half=size*(0.3*p.length+0.12),ox=x+(minus?size*0.3:0);
      return (minus?txt(ox-half-size*0.4,y+size*0.34,'−',color,size,w):'')+
        txt(ox,y-size*0.19,p,color,size,w)+seg(ox-half,y,ox+half,y,color,1.6)+txt(ox,y+size*0.91,q,color,size,w);
    };
    const cvals=['1','√3/2','1/2','0','−1/2','−√3/2','−1','−√3/2','−1/2','0','1/2','√3/2'];
    const value=cvals[(index+(isSin?9:0))%12];
    let svg='<svg viewBox="0 0 460 310" role="img" aria-label="Угол '+angle(x,false)+', '+lab+' равно '+value+'. Внизу показан отрезок отбора." xmlns="http://www.w3.org/2000/svg">';
    svg+=seg(25,cy,215,cy,line)+seg(cx,36,cx,192,line);
    svg+='<circle cx="120" cy="114" r="73" fill="none" stroke="'+ink+'" stroke-width="2.2"/>';
    for(let i=0;i<12;i++) svg+=dot(...point(i),ink,3);
    svg+=txt(221,120,'0')+label(120,18,'π/2')+txt(17,120,'π')+label(120,210,'3π/2');
    if(phase>=1) {
      svg+=isSin?seg(31,cy-val*r,209,cy-val*r,teal,2,'5 4'):seg(cx+val*r,20,cx+val*r,200,teal,2,'5 4');
      if(phase>=2) branches.forEach(u=>{svg+=dot(...point(u),teal,6);});
    }
    if(index) {
      const clockwise=x<0,arc=clockwise?12-index:index;
      const ax=cx+21*Math.cos(index*Math.PI/6),ay=cy-21*Math.sin(index*Math.PI/6);
      svg+='<path d="M141 114 A21 21 0 '+(arc>6?1:0)+' '+(clockwise?1:0)+' '+ax+' '+ay+'" stroke="'+blue+'" stroke-width="3" fill="none"/>';
    }
    svg+=seg(cx,cy,X,Y,blue,3)+dot(cx,cy,ink,3);
    if(index%3!==0){
      const a=isSin?cx:X,d=isSin?Y:cy,dx=X>cx?8:-8,dy=Y>cy?8:-8;
      svg+=seg(X,Y,a,d,blue,1.8,'3 3');
      svg+='<path d="M '+(a+(isSin?dx:-dx))+' '+d+' v '+(isSin?-dy:dy)+' h '+(isSin?-dx:dx)+'" fill="none" stroke="'+blue+'" stroke-width="1.6"/>';
    }
    svg+=dot(X,Y,'white',8)+dot(X,Y,match&&phase>=1?teal:orange,6);
    svg+='<rect x="248" y="17" width="204" height="189" rx="15" fill="#f3f7fa"/>';
    svg+=txt(315,65,'x =',ink,21,700)+label(375,58,angle(x,false),blue,20,700);
    svg+=txt(315,116,lab+' =',ink,20,600)+label(375,109,value,phase>=1&&match?teal:ink,19,700);
    svg+=txt(350,156,(phase>=1?(match?'Координата верна':'Другая координата'):(isSin?'Смотрим на высоту':'Смотрим на абсциссу')),phase>=1&&match?teal:ink,16);
    svg+=txt(350,184,x>=left&&x<=right?'На отрезке':'Вне отрезка',x>=left&&x<=right?teal:orange,17,600);
    const at=m=>42+376*(m-left)/(right-left);
    svg+=txt(230,234,'Отбор корней',ink,17,600)+seg(42,264,418,264,line,5);
    for(let m=left;m<=right;m++)svg+=seg(at(m),260,at(m),268,'#90a6b0',1.4);
    svg+=dot(42,264,ink,4)+dot(418,264,ink,4)+label(42,292,angle(left,false))+label(418,292,angle(right,false));
    branches.forEach((u,j)=>{
      if(phase>=4+j) for(const n of sets[j]) svg+='<g class="appear">'+dot(at(u+12*n),264,teal,6)+'</g>';
    });
    if(x>=left&&x<=right) svg+='<circle cx="'+at(x)+'" cy="264" r="9" fill="none" stroke="'+orange+'" stroke-width="3"/>';
    const caption=phase<1?'Меняй угол по '+angle(1)+'. Смотри, как меняется '+which+' точки.':
      phase<3?'Зелёный пунктир показывает нужную координату. Совмести с ним точку.':
      'При сдвиге на 2π точка на окружности та же, а число на прямой меняется.';
    return svg+'</svg><p class="caption">'+caption+'</p>';
  }
  return {method:v<3 ? {
     q:'Как найти все углы, если известно значение '+(isSin?'синуса':'косинуса')+'?',
     a:'Найти все точки с нужной координатой и учесть полные обороты',
     hint:'Передвинь радиус. Может ли у двух точек быть одна и та же '+which+'?',
     mistakes:{'Взять только угол, который выдаёт калькулятор':'Найди на окружности вторую точку с той же координатой. Отрази первую относительно '+(isSin?'вертикальной':'горизонтальной')+' оси.',
       'Повторять первый угол через π':'Поверни радиус на пол-оборота. Сохранился ли знак ненулевой координаты?'},
     why:'На окружности ищем все точки с нужной координатой. Полный оборот добавляет 2π к углу и сохраняет обе координаты.'
   } : {
     q:'Как получить квадратное уравнение с одной переменной?',
     a:v===3?'Заменить sin x буквой t':'Выразить cos 2x через '+lab+', затем заменить '+lab+' буквой t',
     hint:v===3?'Какая величина есть и в квадрате, и в первой степени?':'Для cos 2x можно взять 2 cos² x − 1 или 1 − 2 sin² x. Какая функция уже есть в уравнении?',
     mistakes:{'Считать t = x и убрать обозначения функций':'Сравни x и '+lab+' при x = π. Буквой t нужно заменить целое повторяющееся выражение.',
       'Искать только углы от 0 до 2π и на этом закончить':'В пункте а) нужны все решения. Как учесть повторы через полный оборот?'},
     why:'Берём t = '+lab+'. Если в уравнении встречается двойной угол, выражаем его через ту же функцию. Проверим, что найденные t лежат в [−1; 1].'
   },
    title:v<3?'Две серии корней':v===3?'Квадратное уравнение и отбор':'Двойной угол и отбор',
    task:'а) Реши уравнение <b>'+eq+'</b>.<br>б) Найди все его корни на отрезке '+segment+'.',
    steps,final,answer:'а) '+general+'.<br>б) '+show(roots)+'.',
    control:{name:'Угол x',min:Math.min(left,0),max:Math.max(right,12),step:1,start:k=>k===steps.length?roots[0]:0,format:x=>angle(x,false)},draw};
};
