'use strict';

lessons[15] = function (v) {
  // Two simple roots and a distinct pole. The leading coefficient is positive.
  const [a,b,p,relation,base] = [
    [-2,3,1,'≥',0], [-1,4,-3,'<',0], [-3,2,4,'≤',0],
    [-2,2,1,'≥',2], [0,3,-2,'≤',3], [-1,3,2,'≥',0.5]
  ][v];
  const log = base !== 0, z = log ? 't' : 'x', down = base === 0.5;
  const positive = relation === '≥', inclusive = relation !== '<';
  const cuts = [a,b,p].sort((i,j)=>i-j);
  const [l,m,r] = cuts, from = l-2, to = r+2;
  const number = n => String(n).replace('.',',').replace('-','−');
  const term = (n,unit='') => !n ? '' : (n<0?' − ':' + ')+
    (Math.abs(n)===1 && unit ? '' : Math.abs(n))+unit;
  const factor = n => z+term(-n);
  const square = name => name+'²'+term(-a-b,name)+term(a*b);
  const logx = 'log<sub>'+number(base)+'</sub> x';
  const original = log ? '('+logx+')²'+term(-a-b,logx)+term(a*b) : square(z);
  const formula = frac(original,(log?logx:z)+term(-p))+' '+relation+' 0';
  const included = n => Number.isFinite(n) && n!==p && inclusive;
  const intervals = positive ? [[l,m],[r,Infinity]] : [[-Infinity,l],[m,r]];
  const power = n => Math.pow(base,n);
  function label(n,back,html) {
    if (back) {
      const w = power(n);
      if (!Number.isFinite(w)) return '+∞';
      if (w>0 && w<1) return html ? frac('1',String(Math.round(1/w))) : '1/'+Math.round(1/w);
      return number(w);
    }
    return Number.isFinite(n) ? number(n) : n<0 ? '−∞' : '+∞';
  }
  function solution(back,html=false) {
    const pairs = back && down ? [[intervals[1][1],intervals[1][0]],[intervals[0][1],intervals[0][0]]] : intervals;
    return pairs.map(([u,w])=>(included(u)?'[':'(')+label(u,back,html)+'; '+label(w,back,html)+(included(w)?']':')')).join(' ∪ ');
  }
  const steps = [];
  if (log) steps.push({
    q:'Какие x допустимы для самого логарифма? Пока не учитывай знаменатель.',
    a:'x > 0', choices:['x > 0','x ≥ 0','x ≠ 0','Любые x'],
    hint:'Если t — значение логарифма, то x = ('+number(base)+')<sup>t</sup>. Может ли эта степень равняться нулю или быть отрицательной?',
    mistakes:{'x ≥ 0':'В эту запись попал x = 0. Попробуй найти степень основания '+number(base)+', которая равна нулю.',
      'x ≠ 0':'По этому условию подошло бы x = −1. Может ли степень положительного основания равняться −1?',
      'Любые x':'Проверь x = 0. Какой показатель степени дал бы нуль?'},
    why:'Аргумент логарифма положителен, поэтому x > 0. Положим t = '+logx+'. Тогда t принимает все действительные значения. Получаем '+frac(square('t'),factor(p))+' '+relation+' 0.'
  });
  steps.push({
    q:'При каком '+z+' знаменатель '+factor(p)+' обращается в ноль?',
    a:String(p), mistakes:{[-p]:'Проверь знак. Подставь найденное число в знаменатель.'},
    hint:'Приравняй '+factor(p)+' к нулю. Перенеси свободный член в правую часть.',
    why:'Знаменатель '+factor(p)+' равен нулю при '+z+' = '+number(p)+'. Поэтому '+z+' ≠ '+number(p)+' даже при нестрогом неравенстве.'
  });
  const poleDone = steps.length;
  if (log) {
    const pole = power(p);
    steps.push({
      q:'Какое значение x исключает условие t ≠ '+number(p)+'? Дробь можно ввести через /.',
      a:pole===0.25 ? ['1/4', '0.25'] : label(p,true,false),
      hint:'Запиши равенство '+logx+' = '+number(p)+' в показательной форме. Основание возводится в степень '+number(p)+'.',
      why:'Из равенства x = ('+number(base)+')<sup>t</sup> следует дополнительное ограничение x ≠ '+label(p,true,true)+'.'
    });
  }
  steps.push({
    q:'Найди меньший корень уравнения '+square(z)+' = 0.',
    a:String(a), mistakes:{[b]:'Это больший корень. Найди второй и сравни их.'},
    hint:'Подбери два числа, которые в сумме дают '+number(a+b)+', а при умножении '+number(a*b)+'. Введи меньшее из них.',
    why:'По теореме Виета ищем два числа с суммой '+number(a+b)+' и произведением '+number(a*b)+'. Меньший корень равен '+number(a)+'.'
  });
  steps.push({
    q:'Чему равен больший корень числителя?',
    a:String(b), mistakes:{[a]:'Это найденный меньший корень. Сколько нужно к нему прибавить, чтобы получить '+number(a+b)+'?'},
    hint:'Из суммы корней '+number(a+b)+' вычти уже найденное число '+(a<0?'('+number(a)+')':number(a))+'.',
    why:'Второй корень равен '+number(b)+'. Проверяем разложение, раскрывая скобки. Получаем '+square(z)+' = ('+factor(a)+')('+factor(b)+').'
  });
  const rootsDone = steps.length;
  const points=[l-1,(l+m)/2,(m+r)/2,r+1];
  function signError(raw){
    const row=String(raw).replace(/[−–—]/g,'-').replace(/\s/g,'');
    if(!/^[+-]{4}$/.test(row))return -1;
    return Array.from(row).findIndex((s,i)=>s!=='-+-+'[i]);
  }
  steps.push({
    q:'Передвигай точку по оси. Введи знаки дроби на четырёх промежутках слева направо, подряд без пробелов.',
    a:'-+-+', check:s=>String(s).replace(/[−–—]/g,'-').replace(/\s/g,'')==='-+-+',
    hint:'Справа от '+number(r)+' все три множителя положительны. При переходе через каждую отметку знак меняет только один множитель.',
    probe:s=>points[signError(s)],
    diagnose:s=>{
      const i=signError(s);
      if(i<0)return 'Запиши четыре знака подряд, по одному для каждого промежутка. Начни с крайнего левого.';
      return 'Проверь '+(i+1)+'-й знак слева при '+z+' = '+number(points[i])+'. Посчитай отрицательные множители и в числителе, и в знаменателе. Их число чётное или нечётное?';
    },
    why:'Отметим '+cuts.map(number).join(', ')+' на оси '+z+'. Правее '+number(r)+' дробь положительна. На каждой границе ровно один линейный множитель меняет знак, поэтому слева направо получаем знаки −, +, −, +.'
  });
  const edgeWhy = inclusive ? 'Неравенство допускает равенство. Оба нуля числителя подходят, а точка '+number(p)+' исключена из области определения.' :
    'В строгом неравенстве нули числителя не подходят. В точке '+number(p)+' дробь не определена.';
  const edgeAnswers = [number(a)+' и '+number(b),'Ни одна','Только '+number(p),'Все три'];
  steps.push({
    q:'Какие из трёх отмеченных точек входят в решение по '+z+'?',
    a:edgeAnswers[inclusive?0:1], choices:edgeAnswers,
    hint:'Нуль числителя даёт значение 0. Нуль знаменателя всегда запрещён. Сравни 0 с правой частью по знаку '+relation+'.',
    mistakes:{
      [edgeAnswers[2]]:'Подставь '+number(p)+' в знаменатель '+factor(p)+'. Можно ли на него делить?',
      [edgeAnswers[3]]:'Проверь отдельно точку '+number(p)+'. Что обращается в нуль именно здесь?',
      [edgeAnswers[inclusive?1:0]]:'В точках '+number(a)+' и '+number(b)+' дробь равна нулю. Верно ли 0 '+relation+' 0?'
    },
    why:edgeWhy
  });
  const chosen = positive ? 'положительна' : 'отрицательна';
  const unionField = {
    setVariable:'x',
    q:'Введи ответ по x. Разделяй границы знаком «;», промежутки буквой U. Пример записи (−inf;0] U (2;inf). Дроби пиши через /.',
    a:solution(log), check:s=>compareNumberSets(s,solution(log),'x'),
    hint:log ? 'Перейди от t к x по формуле x = ('+number(base)+')<sup>t</sup>. '+(down?'Чем больше t, тем меньше x. Поменяй границы местами.':'Показательная функция возрастает. Помни, что x положителен.') :
      'Выбери промежутки, где дробь '+chosen+'. '+edgeWhy,
    diagnose:raw=>{
      if(log && (compareNumberSets(raw,solution(false),'x')||compareNumberSets(raw,solution(false),'t')))
        return 'Это ответ для t. Вернись к x = ('+number(base)+')<sup>t</sup>. '+(down?'Как меняется порядок концов?':'Чему равна степень на каждой границе?');
      const wrongPole=solution(log)+' ∪ {'+label(p,log,false)+'}';
      if(compareNumberSets(raw,wrongPole,'x'))return 'Проверь x = '+label(p,log,true)+'. Подставь его в исходный знаменатель. Какой скобкой исключишь эту точку?';
      if(log && compareNumberSets(raw,solution(log)+' ∪ {0}','x'))return 'Включён x = 0. Можно ли найти логарифм нуля? Проверь скобку у 0.';
      for(const u of [a,b]){
        const end=label(u,log,false);
        const closed='{'+end+'}';
        if(inclusive && compareNumberSets(raw+' ∪ '+closed,solution(log),'x') ||
           !inclusive && compareNumberSets(raw,solution(log)+' ∪ '+closed,'x'))
          return 'При x = '+label(u,log,true)+' числитель равен нулю. Проверь, выполняется ли 0 '+relation+' 0. Какую скобку выберешь?';
      }
    },
    why:log ? 'Функция x = ('+number(base)+')<sup>t</sup> '+(down?'убывает, поэтому при переходе к x границы каждого промежутка меняются местами':'возрастает, поэтому порядок границ сохраняется')+
      '. '+cuts.map(n=>'При t = '+number(n)+' получаем x = '+label(n,true,true)+'.').join(' ')+
      (down||!positive?' Ноль не входит, так как x > 0.':'')+' Получаем x ∈ '+solution(true,true)+'.' :
      'Берём промежутки, на которых дробь '+chosen+', с учётом проверки границ. Поэтому x ∈ '+solution(false)+'.'
  };
  if (log) steps.push({
    q:'Какое множество значений t получилось?',
    a:solution(false),
    choices:[solution(false), solution(false).replace(/[\[\]]/g,c=>c==='['?'(':')'),
      solution(false).replace('('+number(p)+';', '['+number(p)+';').replace('; '+number(p)+')','; '+number(p)+']')],
    hint:'Сопоставь нужный знак со строкой «Дробь». На месте выколотой точки нужна круглая скобка.',
    diagnose:s=>s.includes('['+number(p)+';')||s.includes('; '+number(p)+']')?
      'В ответ попало запрещённое значение t = '+number(p)+'. Как показать, что оно выколото?':
      'Проверь нули числителя. Допускает ли знак '+relation+' равенство нулю?',
    why:'Выбираем промежутки, на которых дробь '+chosen+', и добавляем допустимые нули. Таким образом, t ∈ '+solution(false)+'.'
  });
  steps.push(unionField);

  function draw(k,x) {
    const roots = k>=rootsDone, full = k>rootsDone, mark = k>rootsDone+1;
    const ink='#15354a', teal='#087869', red='#cd542f', blue='#415cbb', muted='#536875', light='#d6e3e7';
    const X = n=>92+(n-from)*344/(to-from), y0=226;
    const txt=(u,w,s,size=17,color=ink,anchor='middle',bold=false)=>
      '<text x="'+u+'" y="'+w+'" font-size="'+size+'" fill="'+color+'" text-anchor="'+anchor+'" font-weight="'+(bold?700:500)+'">'+s+'</text>';
    const line=(u,w,j,y,color=light,width=1,dash='')=>'<line x1="'+u+'" y1="'+w+'" x2="'+j+'" y2="'+y+'" stroke="'+color+'" stroke-width="'+width+'" stroke-dasharray="'+dash+'"/>';
    const circle=(u,w,radius,fill,stroke)=>'<circle cx="'+u+'" cy="'+w+'" r="'+radius+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="2.5"/>';
    const sign=n=>n===null?'×':n===0?'0':n>0?'+':'−';
    const color=s=>s==='+'?teal:s==='−'?red:ink;
    const quotient=n=>n===p?null:(n-a)*(n-b)/(n-p);
    const val=quotient(x);
    const state=val===null?'Деление на ноль':val===0?'Значение равно 0':val>0?'Дробь положительна':'Дробь отрицательна';
    const ax=log ? 't = '+number(x)+'   ·   x '+(Number.isInteger(x)?'= '+label(x,true,false):'≈ '+number(+power(x).toFixed(3))) : 'x = '+number(x);
    const rows = roots ? [[factor(a),n=>n-a],[factor(b),n=>n-b],[factor(p),n=>n-p],['Дробь',quotient]] :
      [['Числ.',n=>(n-a)*(n-b)],['Знам.',n=>n-p],['Дробь',quotient]];
    const shown = roots ? cuts : [k>=poleDone?p:null,k===rootsDone-1?a:null].filter(t=>t!==null);
    const span=[from,...cuts,to];
    let body=txt(10,25,ax,17,blue,'start',true)+txt(450,25,state,17,val===null?red:color(sign(val)),'end',true);
    if (full) body+=txt(84,253,'−∞',17,muted)+txt(444,253,'+∞',17,muted);
    if (mark) {
      for (const [u,w] of intervals) {
        const first=X(Math.max(from,u)), last=X(Math.min(to,w));
        body+='<rect class="appear" x="'+first+'" y="173" width="'+(last-first)+'" height="53" fill="#ddf4ed"/>';
        body+=line(first,y0,last,y0,teal,8);
        if (u===-Infinity) body+='<path d="M94 217 L78 226 L94 235Z" fill="'+teal+'"/>';
        if (w===Infinity) body+='<path d="M434 217 L450 226 L434 235Z" fill="'+teal+'"/>';
      }
    }
    for (const n of shown) body+=line(X(n),43,X(n),y0,n===p?red:muted,1.4,'4 4');
    body+=line(X(x),40,X(x),219,full?'#aabce9':blue,2);
    rows.forEach(([name,f],idx)=>{
      const y=roots?62+idx*43:72+idx*56;
      const last=idx===rows.length-1;
      body+=txt(68,y+6,name,17,ink,'end',last);
      if(last) body+=line(8,y-22,449,y-22,muted,1.5);
      if(full) {
        for(let i=0;i<4;i++){
          const mid=(span[i]+span[i+1])/2, s=sign(f(mid));
          if (x>span[i] && x<span[i+1]) body+=circle(X(mid),y,15,'white',blue);
          body+=txt(X(mid),y+7,s,22,color(s),'middle',true);
        }
      } else {
        const s=sign(f(x));
        body+=circle(X(x),y,15,'#fff',blue)+txt(X(x),y+7,s,22,color(s),'middle',true);
      }
    });
    body+=line(81,y0,448,y0,ink,1.8)+'<path d="M442 221 L450 226 L442 231" fill="none" stroke="'+ink+'" stroke-width="2"/>';
    body+=txt(68,y0+6,z,18,ink,'end',true);
    for(let j=from;j<=to;j++) {
      if (!shown.includes(j) && (!full || (j!==from && j!==to))) body+=line(X(j),y0-3,X(j),y0+3,muted,1.4);
      if(shown.includes(j) || (!full && (j===from || j===to))) body+=txt(X(j),y0+27,number(j),17,shown.includes(j)?ink:muted,'middle',shown.includes(j));
    }
    for (const n of shown) {
      if (!mark && n!==p) body+=line(X(n),y0-5,X(n),y0+5,teal,3);
      else body+=circle(X(n),y0,6,mark && included(n)?teal:'#fff',n===p?red:teal);
    }
    body+='<path d="M'+(X(x)-5)+' 213h10l-5 7z" fill="'+blue+'"/>';
    const note=mark ? 'Зелёным отмечено решение по '+z : full ? 'Проверь нули и запрещённую точку' :
      roots ? 'Проверь знаки между соседними отметками' : 'Синяя линия показывает пробную точку';
    body+=txt(230,287,note,17,muted);
    return '<svg viewBox="0 0 460 310" role="img" aria-label="Ось '+z+'. '+ax+'. '+state+'">'+body+'</svg>';
  }
  return {
    method:{
      q:log?'Какая замена превратит дробь в рациональную и сохранит все ограничения?':'Как проверить знак дроби, если знаменатель может быть отрицательным?',
      a:log?'Заменить повторяющийся логарифм на t, сохранив ограничения на x и t':'Нанести нули числителя и знаменателя на ось и проверить знаки между ними',
      hint:log?'Какое одно выражение повторяется и в числителе, и в знаменателе?':'Вычисли '+factor(p)+' при x = '+number(from)+' и при x = '+number(to)+'. Совпадут ли знаки?',
      mistakes:log?{
        'Заменить логарифм на t и требовать t > 0':'Положительным должен быть аргумент. Проверь x = 1. Какое значение t ему соответствует?',
        'Умножить на знаменатель, сохранив знак для всех x':'При разных x знаменатель может менять знак. Как это влияет на знак неравенства?'
      }:{
        'Сразу умножить обе части на знаменатель, сохранив знак':'При отрицательном знаменателе знак пришлось бы сменить. Попробуй x = '+number(p-1)+'.',
        'Проверить только знак числителя':'Выбери x = '+number(from)+'. Как знаменатель повлияет на знак дроби?'
      },
      why:log?'При x > 0 заменим '+logx+' на t. Любое действительное t возможно, но из дроби нужно исключить нуль знаменателя.':'Внутри каждого промежутка ни один множитель не меняет знак. Достаточно проверить по одной точке, а границы рассмотреть отдельно.'
    },
    title:log?'Логарифм и смена переменной':'Знаки дроби на промежутках',
    task:'Реши неравенство <b>'+formula+'</b>.',
    steps, answer:'x ∈ '+solution(log,true), final:unionField, draw,
    control:{name:'Пробная точка',min:from,max:to,step:0.5,start:k=>k>=rootsDone?to-1:from+1,format:x=>z+' = '+number(x)}
  };
};
