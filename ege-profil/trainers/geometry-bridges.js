(() => {
'use strict';
const $ = id => document.getElementById(id);
const tasks = [
  {
    name:'Пирамида',
    statement:'В правильной четырёхугольной пирамиде SABCD точка M делит SA в отношении SM ∶ MA = 1 ∶ 2. Плоскость α проходит через M и B параллельно AC и пересекает SD в точке P. Докажи, что SP ∶ PD = 1 ∶ 4.',
    steps:[
      ['O — центр основания. Как провести след α в плоскости SAC?', [
        ['Соединить M и O', 'Точка O лежит на AC. Что случится с параллельностью AC и α, если O попадёт в α?'],
        ['Через M параллельно AC'],
        ['Соединить M и B', 'B лежит в плоскости α. Принадлежит ли B диагональной плоскости SAC?']
      ]],
      ['След пересёк SO в точке T. Каково отношение ST ∶ TO?', [
        ['1 ∶ 2'],
        ['1 ∶ 3', 'Третью часть всей оси занимает ST. Сколько таких частей осталось в TO?'],
        ['2 ∶ 1', 'M ближе к S, чем к A. Какой из отрезков ST и TO короче?']
      ]],
      ['В треугольнике SOD прямая BTP пересекает продолжение DO. Какой множитель входит в формулу Менелая DB/BO · OT/TS · SP/PD = 1?', [
        ['DB/BO = 1, тогда SP ∶ PD = 1 ∶ 2', 'По симметрии равны DO и OB. Сколько таких отрезков помещается в DB?'],
        ['DB/BO = ½', 'Проверь порядок букв в дроби. В числителе вся диагональ или половина?'],
        ['DB/BO = 2']
      ]]
    ],
    proof:[
      'Пусть O — центр квадрата. Через M в плоскости SAC проведём MT ∥ AC, T ∈ SO. Эта прямая лежит в α. По теореме о пропорциональных отрезках ST ∶ TO = SM ∶ MA = 1 ∶ 2.',
      'В плоскости SBD след α проходит через B и T, поэтому P лежит на BT. По теореме Менелая для △SOD и прямой BTP имеем DB/BO · OT/TS · SP/PD = 1.',
      'Так как DB = 2BO и OT = 2TS, получаем 2 · 2 · SP/PD = 1. Значит, SP ∶ PD = 1 ∶ 4.'
    ]
  },
  {
    name:'Сечение куба',
    statement:'В кубе ABCDA₁B₁C₁D₁ точки E и F — середины рёбер A₁B₁ и B₁C₁. Докажи, что сечение куба плоскостью AEF — равнобедренная трапеция.',
    steps:[
      ['EF соединяет середины двух сторон треугольника A₁B₁C₁. Как проходит след сечения в нижней грани?', [
        ['По AB', 'EF должна быть параллельна следу в нижней грани. Параллельна ли EF ребру A₁B₁?'],
        ['По AD', 'Какой стороне треугольника A₁B₁C₁ параллельна средняя линия EF? Сравни её с AD.'],
        ['По AC']
      ]],
      ['Основания AEFC параллельны и различны. Какие треугольники сравнить по катетам, чтобы получить AE = CF?', [
        ['AA₁E и CC₁F'],
        ['AA₁E и BB₁F', 'У второго треугольника гипотенуза BF. Какую вершину нижнего основания надо соединить с F?'],
        ['AEF и ACF', 'Сравни EF и AC. Какие два равных катета в этих треугольниках ты можешь обосновать?']
      ]]
    ],
    proof:[
      'EF — средняя линия △A₁B₁C₁, поэтому EF ∥ A₁C₁ ∥ AC и EF = AC/2.',
      'Параллельные грани пересекаются секущей плоскостью по параллельным прямым. След через A проходит через C. Отрезки AE, EF, FC и CA лежат на гранях и образуют трапецию.',
      'В прямоугольных треугольниках AA₁E и CC₁F равны катеты AA₁ = CC₁ и A₁E = C₁F. Поэтому AE = CF, трапеция равнобедренная.'
    ]
  },
  {
    name:'Проекции',
    statement:'В кубе ABCDA₁B₁C₁D₁ проведена диагональ B₁D. Докажи, что B₁D перпендикулярна плоскости ACD₁.',
    steps:[
      ['На какую прямую проектируется B₁D при ортогональном проектировании на основание ABCD?', [
        ['На AC', 'Точка D уже лежит в основании. На какой диагонали есть D?'],
        ['На BD'],
        ['На AD', 'Опусти перпендикуляр из B₁ на нижнюю грань. В какую вершину он попадёт?']
      ]],
      ['Теперь спроектируй B₁D на грань ADD₁A₁. Какая прямая станет проекцией?', [
        ['AD₁', 'Точка D остаётся на месте. Совпадают ли D и D₁?'],
        ['BD', 'Проверяй грань ADD₁A₁. Лежит ли на ней точка B?'],
        ['A₁D']
      ]],
      ['В каждой грани ты нашёл диагональ. Какие две пересекающиеся прямые плоскости ACD₁ будут перпендикулярны B₁D?', [
        ['AC и AD₁'],
        ['AC и A₁D', 'A₁D — проекция самой наклонной. Какую вторую диагональ той же грани она пересекает под прямым углом?'],
        ['AC и BD', 'BD лежит в основании. Принадлежит ли точка B плоскости ACD₁?']
      ]]
    ],
    proof:[
      'Проекция B₁D на ABCD — BD. Прямая через D, параллельная AC, перпендикулярна BD как параллельная второй диагонали квадрата. По теореме о трёх перпендикулярах она перпендикулярна B₁D. Поэтому B₁D ⟂ AC.',
      'На грань ADD₁A₁ диагональ B₁D проектируется в A₁D. Через D проведём прямую, параллельную AD₁. Она перпендикулярна A₁D, а по той же теореме и B₁D. Значит, B₁D ⟂ AD₁.',
      'Прямые AC и AD₁ пересекаются в A и лежат в плоскости ACD₁, поэтому B₁D ⟂ (ACD₁). На рисунке H — точка пересечения диагонали с этой плоскостью.'
    ]
  },
  {
    name:'Касательная',
    statement:'Касательная в A к описанной окружности треугольника ABC пересекает продолжение BC за B в точке K. Отрезок AD — биссектриса угла BAC, D лежит на BC. Докажи, что KA = KD.',
    steps:[
      ['Какой вписанный угол равен углу KAB между касательной и хордой AB?', [
        ['∠ABC', 'Назови концы хорды, на которую опирается угол ABC. Это A и B?'],
        ['∠ACB'],
        ['∠BAC', 'Впиши угол с вершиной на окружности так, чтобы его стороны проходили через A и B. Остаётся ли вершина в A?']
      ]],
      ['∠KAB = ∠ACB = θ, а ∠BAD = ∠DAC = γ. Как выразить внешний угол KDA треугольника ADC?', [
        ['θ − γ', 'Внешний угол больше каждого из двух внутренних, не смежных с ним. Может ли разность быть больше θ?'],
        ['180° − θ − γ', 'Так вычитают из 180° для внутреннего угла ADC. На какой луч надо заменить DC?'],
        ['θ + γ']
      ]]
    ],
    proof:[
      'По теореме об угле между касательной и хордой ∠KAB = ∠ACB = θ. Обозначим ∠BAD = ∠DAC = γ.',
      'Тогда ∠KAD = θ + γ. По теореме о внешнем угле △ADC получаем ∠KDA = ∠DAC + ∠ACD = γ + θ.',
      'В △KAD против равных углов лежат равные стороны. Значит, KA = KD.'
    ]
  },
  {
    name:'Биссектрисы',
    statement:'В трапеции ABCD с основаниями BC и AD биссектрисы углов A и B пересекаются в точке F. Точка M — середина AB. Докажи, что MF = AB/2.',
    steps:[
      ['Сколько составляют вместе ∠FAB и ∠FBA?', [
        ['90°'],
        ['180°', 'Такова сумма углов при боковой стороне AB. Какие их части взяты в треугольнике AFB?'],
        ['45°', 'Каждая биссектриса делит свой угол пополам. Сколько раз надо делить общую сумму на два?']
      ]],
      ['Угол AFB прямой. Какую роль играет FM в треугольнике AFB?', [
        ['Высота к AB', 'Известно равенство AM и MB. Что дополнительно нужно доказать для высоты?'],
        ['Медиана к гипотенузе'],
        ['Биссектриса угла F', 'Какие два отрезка равны по условию о точке M? Дано ли равенство углов при F?']
      ]]
    ],
    proof:[
      'Так как BC ∥ AD, ∠BAD + ∠ABC = 180°. Биссектрисы дают ∠FAB + ∠FBA = 90°.',
      'По сумме углов △AFB получаем ∠AFB = 90°.',
      'Точка M — середина гипотенузы AB. Медиана к гипотенузе прямоугольного треугольника равна её половине, поэтому MF = AB/2.'
    ]
  },
  {
    name:'Секущие',
    statement:'Четырёхугольник ABCD вписан в окружность. Прямые AB и DC пересекаются в P. На одной секущей точки идут в порядке P, B, A, на другой — P, C, D. Докажи, что △PBC ∼ △PDA.',
    steps:[
      ['Как начать доказательство с угла PBC?', [
        ['∠PBC = ∠PAD, так как BC ∥ AD', 'Направления BC и AD могут быть разными. Какие лучи с началом в B противоположны по условию?'],
        ['∠PBC = ∠ABC', 'Отметь на одной прямой лучи BP и BA. Они совпадают или направлены в разные стороны?'],
        ['∠PBC = 180° − ∠ABC']
      ]],
      ['Какой угол большого треугольника равен 180° − ∠ABC по свойству вписанного четырёхугольника?', [
        ['∠PAD', 'Проследи порядок вершин ABCD. Какая вершина расположена напротив B?'],
        ['∠PDA'],
        ['∠DPA', 'Точка P лежит за окружностью. Где должна находиться вершина противоположного вписанного угла?']
      ]]
    ],
    proof:[
      'Углы PBC и ABC смежны, поэтому ∠PBC = 180° − ∠ABC.',
      'Вписанный четырёхугольник даёт ∠ADC = 180° − ∠ABC. Лучи DP и DC совпадают, значит ∠PDA = ∠PBC.',
      'Также ∠BPC = ∠DPA. По двум углам △PBC ∼ △PDA, причём вершине B соответствует D.'
    ]
  }
];

// Affine projections. Use lengths in the original figure for the two arms
// of a right-angle mark, so the small square is projected with its face.
const mix = (a,b,t) => a.map((v,i) => v+(b[i]-v)*t);
function sketch(index, step) {
  let svg = '<svg viewBox="0 0 340 248" class="sketch" role="img" aria-label="'+tasks[index].name+'">';
  function line(points, cls='', fill='none') {
    svg += '<polyline stroke="currentColor" stroke-width="2.2" class="'+cls+'" fill="'+fill+'" points="'+points.join(' ')+'"/>';
  }
  function label([x,y],name,dx,dy,cls='') {
    svg += '<g class="'+cls+'"><circle cx="'+x+'" cy="'+y+'" r="3" fill="currentColor"/>'+
      '<text x="'+(x+dx)+'" y="'+(y+dy)+'" text-anchor="middle">'+name+'</text></g>';
  }
  function circle(x,y,r) {
    svg += '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="none" stroke="currentColor" stroke-width="1.8"/>';
  }
  function square(o,u,v,first,second,cls='found') {
    const a=mix(o,u,first), b=mix(o,v,second);
    line([a,a.map((x,i)=>x+b[i]-o[i]),b],cls);
  }
  function arc(o,a,b,r,cls) {
    const onRay = p => mix(o,p,r/Math.hypot(p[0]-o[0],p[1]-o[1]));
    const cross = (a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
    svg += '<path fill="none" stroke-width="2" stroke="currentColor" class="'+cls+'" d="M'+onRay(a)+' A'+r+' '+r+' 0 0 '+Number(cross>0)+' '+onRay(b)+'"/>';
  }
  if (index===0) {
    const A=[43,189], B=[210,212], C=[295,139], D=[128,116], O=[169,164], S=[169,18];
    const M=mix(S,A,1/3), T=mix(S,O,1/3), P=mix(S,D,1/5), N=mix(S,C,1/3);
    line([A,D,C],'hidden-edge');
    line([S,D,B],'hidden-edge');
    line([A,C],'light hidden-edge');
    line([S,O],'hidden-edge');
    line([S,A,B,C,S,B]);
    // SO is the chosen auxiliary axis. Normalize its height as 1.5 OA.
    square(O,S,A,.05,.075,'light');
    if (step>=1) {
      line([M,N],'found');
      label(T,'T',-13,16,'found');
    }
    if (step>=2) {
      line([M,P,N,B,M],'found','rgba(0,114,96,.08)');
      line([P,B],'found');
    }
    label(A,'A',-12,6); label(B,'B',3,17); label(C,'C',13,5);
    label(D,'D',-14,-1); label(S,'S',13,1); label(O,'O',-13,17);
    label(M,'M',-15,0,'given'); label(P,'P',-14,1,'given');
  } else if (index===1 || index===2) {
    const A=[50,225],B=[220,225],C=[281,169],D=[111,169];
    const a=[50,85],b=[220,85],c=[281,29],d=[111,29];
    line([A,D,C],'hidden-edge'); line([D,d],'hidden-edge');
    line([A,B,C,c,b,a,A]); line([a,d,c]); line([b,B]);
    if (index===1) {
      const E=mix(a,b,.5), F=mix(b,c,.5);
      if (step>=1) {
        line([a,c],'light hidden-edge');
        line([A,E,F,C,A],'found','rgba(0,114,96,.09)');
      }
      line([A,E,F],'given');
      square(a,A,E,.08,.16,'light'); square(c,C,F,.09,.18,'light');
      label(E,'E',9,17,'given'); label(F,'F',16,11,'given');
    } else {
      line([A,C,d,A],'','rgba(32,68,99,.08)');
      line([D,b],'given');
      if (step>=1) {
        line([B,D],'found');
        square(mix(B,D,.5),B,A,.14,.14);
        square(B,b,D,.09,.09/Math.SQRT2);
      }
      if (step>=2) {
        line([a,D],'found');
        square(mix(a,D,.5),a,A,.14,.14);
        square(a,b,D,.08,.08/Math.SQRT2);
      }
      if (step>=3) {
        const H=mix(D,b,1/3);
        line([H,C],'found');
        square(H,b,C,.11*Math.sqrt(3)/2,.11*Math.sqrt(1.5));
        label(H,'H',-8,-11,'found');
      }
    }
    label(A,'A',-10,17); label(B,'B',3,18); label(C,'C',14,4); label(D,'D',-11,-6);
    label(a,'A₁',-15,-6); label(b,'B₁',16,6); label(c,'C₁',11,-10); label(d,'D₁',-5,-11);
  } else if (index===3) {
    // Centre (209,122), radius 90. D divides BC in the ratio AB : AC.
    const K=[29,32], A=[209,32], B=[137,68], C=[299,122], D=mix(B,C,Math.sqrt(2)/(Math.sqrt(2)+Math.sqrt(5)));
    circle(209,122,90);
    line([K,C,A,B]); line([K,A,D],'given');
    arc(A,B,D,23,'given'); arc(A,D,C,23,'given');
    arc(A,B,D,27,'given'); arc(A,D,C,27,'given');
    if(step>=1) {
      arc(A,K,B,37,'found'); arc(C,A,B,36,'found');
    }
    if(step>=2) arc(D,K,A,25,'found');
    label(K,'K',0,-10); label(A,'A',3,-10); label(B,'B',-14,13);
    label(C,'C',14,7); label(D,'D',0,20);
  } else if (index===4) {
    const A=[35,202],B=[131,74],C=[270,74],D=[297,202],M=[83,138],F=[163,138];
    line([A,B,C,D,A]);
    line([A,F,B],'given'); if(step<2) line([M,F],'light');
    arc(A,B,F,30,'given'); arc(A,F,D,30,'given');
    for(const r of [18,22]) {
      arc(B,A,F,r,'given'); arc(B,F,C,r,'given');
    }
    if(step>=1) square(F,A,B,.075,.15);
    if(step>=2) line([M,F],'found');
    label(A,'A',-9,18); label(B,'B',-1,-10); label(C,'C',3,-10);
    label(D,'D',8,18); label(M,'M',-15,3); label(F,'F',14,4,'given');
  } else {
    // Exact intersections of rays from P with a circle. Two unequal angles
    // ensure BC and AD are visibly non-parallel.
    const P=[25,120], R=96, L=177;
    function secant(deg) {
      const t=deg*Math.PI/180, dx=Math.cos(t),dy=Math.sin(t);
      const d=Math.sqrt(R*R-(L*dy)**2);
      return [L*dx-d,L*dx+d].map(k=>[P[0]+k*dx,P[1]+k*dy]);
    }
    const [B,A]=secant(-11), [C,D]=secant(27);
    circle(P[0]+L,P[1],R);
    line([A,B,C,D,A]); line([B,P,C],'given');
    if(step>=1) arc(B,P,C,20,'found');
    if(step>=2) {
      arc(D,C,A,20,'found'); arc(P,B,C,34,'given');
    }
    label(P,'P',-12,2); label(B,'B',-8,-11); label(A,'A',14,0);
    label(C,'C',-11,16); label(D,'D',11,16);
  }
  return svg+'</svg>';
}

const key='ege_geometry_bridges_v1';
const exam=i=>i<3?14:17;
const code=i=>(i<3?'С':'П')+(i%3+1);
const params = new URLSearchParams(location.search);
let saved={};
try { saved=JSON.parse(localStorage.getItem(key)) || {}; } catch {}
const steps=tasks.map((t,i)=>{
  const n=saved.steps?.[i];
  return Number.isInteger(n) && n>=0 && n<=t.steps.length ? n : 0;
});
const valid=i=>Number.isInteger(i) && !!tasks[i];
const entry=tasks.findIndex((_,i)=>String(exam(i))===params.get('task'));
let current=entry>=0 ? entry : valid(saved.current) ? saved.current : 0;
const offset=Number(params.get('scene'))-1;
if(entry>=0 && [0,1,2].includes(offset)) current+=offset;
const completed=i=>steps[i]===tasks[i].steps.length;
function select(i,initial=false) {
  current=i;
  const url=new URL(location.href);
  url.searchParams.set('task',exam(i));
  url.searchParams.set('scene',i%3+1);
  try {history.replaceState(null,'',url);} catch {}
  render();
  if(!initial) $('heading').scrollIntoView({block:'nearest'});
}
function render() {
  const i=current, n=steps[i], t=tasks[i];
  let storage=true;
  try {localStorage.setItem(key,JSON.stringify({current,steps}));} catch {storage=false;}
  $('progress').textContent='Готово '+tasks.filter((_,j)=>completed(j)).length+' из 6. '+
    (storage?'Шаги сохранены в этом браузере.':'Сохранение недоступно. Шаги видны до закрытия страницы.');
  $('bridges').innerHTML=tasks.map((item,j)=>
    '<button aria-pressed="'+(i===j)+'">'+code(j)+' · '+item.name+(completed(j)?' ✓':'')+'</button>').join('');
  [...$('bridges').children].forEach((b,j)=>b.onclick=()=>select(j));
  $('heading').textContent='№'+exam(i)+'а · '+code(i)+' · '+t.name;
  $('condition').textContent=t.statement;
  $('drawing').innerHTML=sketch(i,n);
  $('reason').textContent='';
  if(completed(i)) {
    const next=tasks.findIndex((_,k)=>!completed((i+k+1)%tasks.length));
    $('step').innerHTML='<p class="eyebrow success">Верно · Запиши на бумаге</p><ol id="record">'+
      t.proof.map(s=>'<li>'+s+'</li>').join('')+'</ol><div class="row">'+
      (next>=0?'<button id="next" class="primary">Следующая задача</button>':'')+
      '<button id="again">Повторить</button></div><p><a href="../part-two/index.html#fipi/2027/'+exam(i)+'">Полное задание №'+exam(i)+' →</a></p>';
    if(next>=0) $('next').onclick=()=>select((i+next+1)%tasks.length);
    $('again').onclick=()=>{steps[i]=0;render();$('step').focus();};
    return;
  }
  const [question,options]=t.steps[n];
  $('step').innerHTML='<p class="eyebrow">Шаг '+(n+1)+' из '+t.steps.length+'</p>'+
    '<p><strong>'+question+'</strong></p><div id="choices">'+options.map(([title])=>'<button>'+title+'</button>').join('')+'</div>';
  [...$('choices').children].forEach((b,j)=>b.onclick=()=>{
    if(options[j][1]) {
      $('reason').textContent=options[j][1];
      $('reason').scrollIntoView({block:'nearest'});
    } else {
      steps[i]++;
      render();
      $('step').focus({preventScroll:true});
      $('step').scrollIntoView({block:'nearest'});
    }
  });
}
$('tasks').innerHTML=tasks.map((t,i)=>'<article>'+sketch(i,0)+'<p><strong>'+code(i)+' · </strong>'+t.statement+'</p></article>').join('');
select(current,true);
})();
