// Small experiments. No answer or progress from the practice is used here.
(function () {
  'use strict';
  const join = (n, draw) => Array.from({length:n},(_,i)=>draw(i)).join('');
  const line = (x,y,u,v,style='grid') => '<line class="'+style+'" x1="'+x+'" y1="'+y+'" x2="'+u+'" y2="'+v+'"/>';
  const dot = (x,y) => '<circle class="marker" cx="'+x+'" cy="'+y+'" r="4.7"/>';
  const label = (x,y,t) => '<text x="'+x+'" y="'+y+'">'+t+'</text>';
  const rect = (x,y,w,h,k) => '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="1.5" class="'+k+'"/>';
  const number = x => String(+x.toFixed(5)).replace('-', '−').replace('.', ',');
  const sign = x => x===0 ? '' : (x>0?' + ':' − ')+Math.abs(x);
  function graph(f,x,y,tangent) {
    // Same scale along both axes. Sample finely enough for a smooth parabola.
    const X = n=>100+17*n, Y=n=>80-17*n;
    const path=join(241,i=>{
      const a=i/20-6;
      return (i?'L':'M')+X(a)+' '+Y(f(a));
    });
    return join(11,i=>line(X(i-5),0,X(i-5),160))+join(9,i=>line(0,Y(i-4),200,Y(i-4)))+
      line(0,80,200,80,'axis')+line(100,0,100,160,'axis')+
      '<path class="curve" d="'+path+'"/>'+label(191,73,'x')+label(110,12,'y')+
      label(90,94,'0')+label(117,94,'1')+label(90,67,'1')+(tangent?line(X(-6),Y(tangent(-6)),X(6),Y(tangent(6)),'tangent'):'')+dot(X(x),Y(y));
  }
  const models = {
    derivative: {
      title:'Наклон касательной',ask:'Где касательная к y = x²/2 горизонтальна?',
      range:[-2,2,1],knob:'Абсцисса точки касания',
      show:n=>[graph(x=>x*x/2,n,n*n/2,x=>n*x-n*n/2),
               'f′('+number(n)+') = '+number(n),'Производная f′(x) = x']
    },
    percent: {
      to:37, title:'Сотая часть', ask:'Что изменится, если закрасить ещё один ряд?',
      range:[0,100,35], knob:'Закрашено клеток',
      show:n=>[join(100,i=>rect(26+i%10*15,6+Math.floor(i/10)*15,13,13,i<n?'ink':'pale')),
               n+'% = '+number(n/100), n+' из 100 клеток']
    },
    ratio: {
      to:21, title:'Часть и целое', ask:'Сколько процентов составят 15 из 20?',
      range:[0,20,8],knob:'Число закрашенных долей',
      show:n=>[join(20,i=>rect(6+(i%5)*38,11+Math.floor(i/5)*35,35,32,i<n?'ink':'pale')),
               n+' из 20',n+' ÷ 20 · 100% = '+n*5+'%']
    },
    line: {
      to:23, title:'Наклон прямой', ask:'Когда прямая идёт вниз слева направо?',
      range:[-3,3,2],knob:'Коэффициент k',
      show:k=>[graph(x=>k*x+1,1,k+1),'y = '+(k===0?'1':k===1?'x + 1':k===-1?'−x + 1':number(k)+'x + 1'),'При x = 1 получим y = '+number(k+1)]
    },
    root: {
      to:12, title:'Квадратный корень', ask:'Какая сторона у квадрата из 49 клеток?',
      range:[1,10,5],knob:'Длина стороны',
      show:n=>[join(n*n,i=>rect(26+i%n*15,141-Math.floor(i/n)*15,13,13,'ink')),
               '√'+(n*n)+' = '+n,'Площадь равна '+n+' · '+n+' = '+(n*n)]
    },
    squared: {
      title:'График квадрата', ask:'Что станет с высотой точки при смене знака x?',
      range:[-2,2,-1],knob:'Значение x',
      show:n=>[graph(x=>x*x,n,n*n),'y = x²','При x = '+number(n)+' получим y = '+n*n]
    },
    shift: {
      to:11,title:'Вершина параболы', ask:'При каком сдвиге будет два нуля функции?',
      range:[-4,4,-2],knob:'Сдвиг по вертикали',
      show:n=>[graph(x=>x*x+n,0,n),'y = x²'+sign(n),'Вершина (0, '+number(n)+')']
    },
    mixed: {
      title:'Собери целые метры',ask:'Сколько шестых не хватает в неполном ряду до целого метра?',
      range:[1,36,14],knob:'Полоски по 1/6 м',
      show:n=>[join(36,i=>rect(10+(i%6)*30,5+Math.floor(i/6)*25,28,21,i>=n?'pale':i<n-n%6?'ink':'gold')),
        'Полосок по 1/6 м — '+n,'Один ряд — метр. '+(n%6?'Осталось полосок — '+n%6+'.':'Все полоски уложены в полные ряды. Остатка нет.')]
    },
    twelfths: {
      title:'Доли одного целого',ask:'Сначала оцени, вместе это больше или меньше половины. Затем проверь по нижней полоске.',
      range:[0,4,1],knob:'Четвертей',
      show:n=>{
        const row=(y,d,count)=>join(d,i=>rect(10+i*180/d,y,180/d-1.6,20,i<count?'ink':'pale'));
        return [label(100,16,n+'/4')+row(23,4,n)+label(100,61,'1/6')+row(67,6,1)+
          label(100,104,'Двенадцатые')+join(12,i=>rect(10+i*15,110,13.4,20,i<3*n?'ink':i<3*n+2?'gold':'pale'))+
          (n===4?join(2,i=>rect(10+i*15,134,13.4,20,'gold')):''),
          n+'/4 + 1/6',n===4?'Целая полоска заполнена. Ещё две доли лежат ниже.':'Сколько мелких долей в каждой четверти? А в одной шестой?'];
      }
    },
    radical: {
      title:'Точка на графике',ask:'Пусть x > 0. Если высота точки увеличится вдвое, во сколько раз изменится x?',
      range:[0,36,9],knob:'Значение x',
      show:n=>{
        const X=x=>24+x*4.4,Y=y=>136-y*19;
        const arc=join(121,i=>(i?'L':'M')+X((i/20)**2)+' '+Y(i/20));
        return [join(7,i=>line(24,Y(i),186,Y(i))+line(X(i*6),19,X(i*6),136))+
          line(24,8,24,136,'axis')+line(24,136,193,136,'axis')+label(12,13,'y')+label(193,151,'x')+
          label(14,150,0)+label(X(36),151,36)+label(12,Y(6)+4,6)+'<path class="curve" d="'+arc+'"/>'+
          line(X(n),136,X(n),Y(Math.sqrt(n)),'tangent')+line(24,Y(Math.sqrt(n)),X(n),Y(Math.sqrt(n)),'tangent')+dot(X(n),Y(Math.sqrt(n))),
          'y = √'+n,'Высота '+(Number.isInteger(Math.sqrt(n))?'равна ':'примерно равна ')+number(Math.sqrt(n))];
      }
    },
    substitution: {
      title:'Вход и выход функции',ask:'Что произойдёт при x = 2? Можно ли взять полученный результат как новый вход?',
      range:[-4,10,6],knob:'Вход x',
      show:n=>{
        const d=n-2, result=d===0?'нет значения':24%d===0?number(24/d):(d<0?'−':'')+'24/'+Math.abs(d);
        return [rect(12,6,176,35,'pale')+label(100,28,'x = '+number(n))+line(100,41,100,62,'axis')+
          rect(12,62,176,35,'pale')+label(100,84,'x − 2 = '+number(d))+line(100,97,100,118,'axis')+
          rect(12,118,176,35,'gold')+label(100,140,result),
          'f(x) = 24/(x − 2)',d===0?'Знаменатель равен нулю. Деление не определено.':'Раздели 24 на '+number(d)+'. Выход функции равен '+result+'.'];
      }
    },
    fraction: {
      title:'Восьмые доли',ask:'Сколько восьмых составят половину целого?',
      range:[0,8,3],knob:'Число частей',
      show:n=>[join(8,i=>rect(10+i%4*46,35+Math.floor(i/4)*46,43,43,i<n?'ink':'pale')),
               n+'/8 = '+number(n/8),'Целое разделено на 8 равных долей']
    },
    signed: {
      title:'Расстояние до нуля', ask:'У каких двух чисел модуль равен 4?',
      range:[-5,5,-3],knob:'Координата точки',
      show:n=>[line(5,80,195,80,'axis')+line(100,80,100+n*17,80,'strong')+
                join(11,i=>line(15+i*17,75,15+i*17,85,'axis'))+dot(100+n*17,80)+
                label(15,102,'−5')+label(100,102,'0')+label(185,102,'5')+label(100+n*17,64,number(n)),
               '|'+number(n)+'| = '+Math.abs(n),'От точки до нуля '+Math.abs(n)+' ед.']
    },
    square: {
      title:'Квадрат суммы',ask:'Найди два прямоугольника со сторонами a и 2.',
      range:[1,8,4],knob:'Сторона a',
      show:a=>[rect(25,5,15*a,15*a,'ink')+rect(25+15*a,5,30,15*a,'gold')+
             rect(25,5+15*a,15*a,30,'gold')+rect(25+15*a,5+15*a,30,30,'pale'),
             '('+a+' + 2)² = '+(a+2)**2,a*a+' + 2 · '+(2*a)+' + 4 = '+(a+2)**2]
    },
    growth: {
      title:'Два изменения цены', ask:'Вернётся ли цена к 100 ₽ после одинаковых по величине повышения и скидки?',
      range:[0,50,20],knob:'Изменение в процентах',
      show:n=>{
        const end=(100+n)*(1-n/100);
        return [rect(7,20,100,30,'pale')+rect(7,65,100+n,30,'gold')+rect(7,110,end,30,'ink')+
          label(139,40,'100')+label(179,85,100+n)+label(146,130,number(end)),number(end)+' ₽','Сначала +'+n+'%, затем −'+n+'%'];
      }
    }
  };
  const main = {5:'percent',6:'ratio',7:'line',8:'root',9:'shift'};
  function pick(g,n) {
    if (g===11) {
      if (!n) return 'derivative';
      const topic=window.MathExamNikolsky[11].topics[n-1];
      if (['4.1','4.5','5.1','5.2'].includes(topic.code))return 'derivative';
      return null;
    }
    if (!n) return main[g];
    if (g===5 && n>=37) return 'percent';
    if (g===6 && n>=19 && n<=21) return 'ratio';
    if (g===5 && n===29) return 'mixed';
    if (g===6 && n===10) return 'twelfths';
    if (g===8 && n===18) return 'radical';
    if (g===9 && n===7) return 'substitution';
    if ((g===5 && n>=25 && n<=28)||(g===6 && n>=7 && n<=15)) return 'fraction';
    if (g===6 && n>=29 && n<=36) return 'signed';
    if (g===7 && [16,17].includes(n)) return 'square';
    if (g===7 && [20,21,22,23,25].includes(n)) return 'line';
    if (g===8 && n===11) return 'squared';
    if (g===8 && [12,16,17].includes(n)) return 'root';
    if (g===9 && [8,10,11,12].includes(n)) return 'shift';
    if (g===9 && n===15) return 'growth';
    return null;
  }
  window.topicExperiment = (host,g,n) => {
    const m=models[pick(g,n)];
    if (!m) {host.hidden=true;return;}
    const [min,max,value]=m.range;
    host.innerHTML='<div class="experiment"><div class="figure"><svg viewBox="0 0 200 160" aria-hidden="true"></svg></div>'+
      '<div class="numbers"><h2>'+m.title+'</h2><p>'+m.ask+'</p><strong></strong><output></output></div>'+
      '<label><span>'+m.knob+' <b></b></span><input type="range" min="'+min+'" max="'+max+'" value="'+value+'"></label>'+
      (g===11&&!n?'<a href="#u4.1">К теме 4.1 →</a>':!n?'<a href="#g'+g+'/p'+m.to+'">К теме § '+m.to+' →</a>':'')+'</div>';
    const input=host.querySelector('input');
    function paint() {
      const [drawing,title,readout]=m.show(Number(input.value));
      host.querySelector('svg').innerHTML=drawing;
      host.querySelector('strong').textContent=title;
      host.querySelector('output').textContent=readout;
      host.querySelector('b').textContent=number(+input.value);
      input.setAttribute('aria-valuetext',number(+input.value)+'. '+title+'. '+readout);
    }
    input.addEventListener('input',paint);
    paint();
  };
})();
