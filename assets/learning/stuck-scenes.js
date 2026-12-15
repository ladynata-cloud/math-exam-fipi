// Short recovery tasks for the three existing exam courses.
(function(){
  "use strict";
  // Each experience lives in this browser only. No course points or remote writes.
  const css = `
.mxs-app{color:#163443;line-height:1.42;font:400 18px/1.42 "PT Sans",Arial,sans-serif;min-width:0;background:#fff;text-align:left;overflow-wrap:anywhere;letter-spacing:0;color-scheme:light}
.mxs-app *{box-sizing:border-box}
.mxs-app p{margin:0 0 10px;font:inherit;line-height:1.42;color:inherit;text-align:left}
.mxs-app .mxs-title{font-size:1.13em;font-weight:700;line-height:1.26}
.mxs-app .mxs-cap{color:#086757;font-size:16px;font-weight:bold;margin:0 0 8px;display:flex;align-items:center;gap:9px}
.mxs-app .mxs-dots{display:inline-flex;gap:4px}
.mxs-app .mxs-dots i{display:block;border-radius:5px;width:17px;height:6px;background:#dce8e6}
.mxs-app .mxs-dots i.mxs-active{background:#086757}
.mxs-app .mxs-caption{font-size:16px;color:#465e6c}
.mxs-app .mxs-bad{color:#853714;background:#fff2e8}
.mxs-app .mxs-good{color:#135744;background:#e9f6f0}
.mxs-app .mxs-tip{background:#eff5f9}
.mxs-app .mxs-card{padding:12px 14px;margin:12px 0;border-radius:12px}
.mxs-app .mxs-card p:last-child{margin-bottom:0}
.mxs-app .mxs-formula{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:.25em;text-align:center;font:normal 1.16em/1.4 Georgia,serif;background:#f1f6f6;padding:10px 6px;border-radius:12px;margin:8px 0 12px}
.mxs-app .mxs-f{display:inline-flex;flex-direction:column;vertical-align:middle;text-align:center;line-height:1.13;margin:.06em .08em;font-variant-numeric:lining-nums;align-items:stretch}
.mxs-app .mxs-f>span{padding:.07em .14em}
.mxs-app .mxs-f>span+span{border-top:1.5px solid}
.mxs-app .mxs-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(115px,100%),1fr));gap:8px;margin:9px 0}
.mxs-app .mxs-field{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;color:#163443;font-size:18px;margin:0;padding:4px 0}
.mxs-app .mxs-field input,.mxs-app .mxs-field select{color:#163443;font:inherit;height:auto;line-height:1.2;border:1.5px solid #799492;background:white;padding:9px 7px;border-radius:8px;min-width:0;width:4.5em;max-width:100%;margin:0;min-height:44px;text-align:center;box-shadow:none}
.mxs-app .mxs-field select{width:100%;text-align:left;white-space:normal;text-overflow:ellipsis;cursor:pointer;appearance:auto}
.mxs-app .mxs-field input[readonly],.mxs-app .mxs-field select:disabled{background:#e9f6f0;color:#135744;border-color:#92baa6;opacity:1}
.mxs-app .mxs-input-frac{display:inline-flex;flex-direction:column;text-align:center;gap:5px}
.mxs-app .mxs-input-frac>label+label{border-top:2px solid #163443;padding-top:8px}
.mxs-app .mxs-flex{display:flex;gap:10px;align-items:center;flex-wrap:wrap;justify-content:center;margin:10px 0}
.mxs-app .mxs-actions{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0 3px}
.mxs-app button.mxs-btn{display:inline-block;font:700 17px/1.25 "PT Sans",Arial,sans-serif;letter-spacing:0;text-transform:none;cursor:pointer;width:auto;min-width:0;height:auto;min-height:44px;border-radius:10px;padding:10px 14px;margin:0;border:1.5px solid #90bbb2;color:#086757;background:#f7fcfa;box-shadow:none;white-space:normal;text-align:center;max-width:100%}
.mxs-app button.mxs-btn.mxs-main{color:white;border-color:#086757;background:#086757}
.mxs-app button.mxs-btn:hover{filter:brightness(.95)}
.mxs-app :is(input,select,button):focus-visible{outline:3px solid #a54c22;outline-offset:2px}
.mxs-app .mxs-plot{width:100%;max-width:355px;height:auto;display:block;aspect-ratio:auto;margin:0 auto 6px;overflow:visible;background:#f5f9f8;border-radius:12px}
.mxs-app .mxs-plot text{font:16px "PT Sans",Arial,sans-serif;fill:#163443}
.mxs-app .mxs-slider{display:block;margin:7px auto 12px;max-width:355px;font-size:18px;color:#163443}
.mxs-app .mxs-slider input{display:block;width:100%;max-width:none;appearance:auto;padding:0;height:35px;accent-color:#086757;margin:0;cursor:pointer;background:transparent}
.mxs-app .mxs-table{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100px,100%),1fr));gap:5px}
.mxs-app .mxs-table .mxs-field{flex-direction:column;gap:3px;border:1px solid #d5e6e1;border-radius:9px;padding:5px}
.mxs-app .mxs-split{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:7px}
.mxs-app .mxs-split button.mxs-btn{padding:4px 8px;font-size:16px}
.mxs-app [hidden]{display:none!important}
`;
  const names=['Проба','Новое условие','Повторение'];
  const cache=Object.create(null), lessons=Object.create(null);
  const prefix='mx-stuck-v1-';
  const blank=()=>({stage:0,rows:[{}],repeatAt:0});
  function read(id){
    const validRow=(r,j,practice=false)=>{
      if(!r||typeof r!=='object'||Array.isArray(r))return false;
      if(r.k!=null&&![1,2,3,4].includes(r.k))return false;
      if(r.v!=null&&(!Number.isInteger(r.v)||r.v< -1||r.v>6))return false;
      if(r.branch!=null&&![1,2].includes(r.branch))return false;
      if(r.draft&&(typeof r.draft!=='object'||Array.isArray(r.draft)||
        Object.values(r.draft).some(v=>typeof v!=='string'||v.length>16)))return false;
      if(r.done&&!lessons[id].check(j,r.draft||{},r).good)return false;
      return !r.practice||(!practice&&r.done&&validRow(r.practice,j,true));
    };
    try{
      const s=JSON.parse(localStorage.getItem(prefix+id));
      if(s && [0,1,2].includes(s.stage) && Array.isArray(s.rows) && s.rows.length===s.stage+1 &&
         Number.isSafeInteger(s.repeatAt) && s.repeatAt>=0 && s.repeatAt<8640000000000000 &&
         s.rows.every((r,j)=>validRow(r,j)&&(j===s.stage||r.done)))return s;
    }catch(_){}
    return blank();
  }
  function state(id){return cache[id]||(cache[id]=read(id))}
  function status(id){
    if(!lessons[id])return null;
    const s=state(id),r=s.rows[s.stage],repeatAt=s.repeatAt||0;
    return {started:!!s.started,stage:s.stage,complete:s.stage===2&&!!r.done,repeatAt,
      due:s.stage===1&&!!r.done&&repeatAt>0&&Date.now()>=repeatAt};
  }
  function esc(t){return String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
  const F=(n,d)=>`<span class="mxs-f"><span>${n}</span><span>${d}</span></span>`;
  const math=text=>`<div class="mxs-formula">${text}</div>`;
  const btn=(act,txt,main=false)=>`<button type="button" class="mxs-btn${main?' mxs-main':''}" data-act="${act}">${txt}</button>`;
  const card=(kind,text)=>`<div class="mxs-card mxs-${kind}" tabindex="-1">${text}</div>`;
  const view=(desc,body,h=172)=>`<svg class="mxs-plot" viewBox="0 0 300 ${h}" role="img" aria-label="${esc(desc)}">${body}</svg>`;
  const segment=(x1,y1,x2,y2,color='#779995',w=1,extra='')=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${w}" ${extra}/>`;
  const textAt=(x,y,t,anchor='middle')=>`<text x="${x}" y="${y}" text-anchor="${anchor}">${t}</text>`;
  const dot=(x,y,r=4.8,color='#a54c22')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" stroke="#fff" stroke-width="1.5"/>`;
  const integer=x=>/^[+−-]?\d{1,6}$/.test(String(x??'').trim())?Number(String(x).trim().replace('−','-')):NaN;
  const field=(key,title,hint=title)=>`<label class="mxs-field">${title}<input data-key="${key}" aria-label="${esc(hint)}" type="text" maxlength="7" inputmode="numeric" autocomplete="off" spellcheck="false"></label>`;
  const choice=(key,title,opts)=>`<label class="mxs-field">${title}<select data-key="${key}"><option value="">Выбери ответ</option>${opts.map((t,i)=>`<option value="${i+1}">${t}</option>`).join('')}</select></label>`;
  const title=t=>`<p class="mxs-title">${t}</p>`;
  const range=(name,label,val,min,max)=>`<label class="mxs-slider">${label}<output>${val}</output><input aria-label="${label}" data-slider="${name}" type="range" value="${val}" min="${min}" max="${max}" step="1"></label>`;
  const fmt=text=>({error:text||'Заполни каждое поле целым числом. Попытка сохранится.'});
  const wrong=note=>({wrong:note});
  const good=explain=>({good:explain});
  const valid=(...a)=>a.every(Number.isSafeInteger);

  // The location of M on the paper stays fixed for the first two questions.
  const scales=[
    [3,2,1,5,'ч','л'],
    [3,2,2,10,'ч','л'],
    [2,3,5,3,'мин','л']
  ];
  function scaleDrawing([x,y,dx,dy,xu,yu]){
    const ox=45,oy=133,w=39,h=26;
    let grid='';
    for(let i=0;i<=6;i++){
      const px=ox+i*w;
      grid+=segment(px,oy-4*h,px,oy,i?'#ccdfdd':'#406f6c',i?1:1.7);
      if(i%2===0)grid+=textAt(px,oy+19,i*dx);
    }
    for(let i=0;i<=4;i++){
      const py=oy-i*h;
      grid+=segment(ox,py,ox+6*w,py,i?'#ccdfdd':'#406f6c',i?1:1.7);
      if(i%2===0&&i)grid+=textAt(ox-9,py+5,i*dy,'end');
    }
    const px=ox+x*w,py=oy-y*h;
    return view(`Время по горизонтали. Две клетки — ${2*dx} ${xu}. Объём по вертикали. Две клетки — ${2*dy} ${yu}. Точка M на ${x} клетки вправо и ${y} вверх от нуля.`,
      grid+textAt(46,20,`Объём, ${yu}`,'start')+textAt(280,174,`Время, ${xu}`,'end')+
      `<path d="M${ox} ${py} H${px} V${oy}" stroke="#086757" stroke-width="2" stroke-dasharray="5 4" fill="none"/>`+
      dot(px,py,6)+textAt(px+13,py-6,'M','start'),182);
  }
  lessons.scale={
    body(i){
      const spec=scales[i];
      return title(['В какой момент и сколько воды было в баке?','Точка M осталась на месте. А её координаты?','Время теперь в минутах. Прочитай показания.'][i])+
        scaleDrawing(spec)+`<div class="mxs-grid">${field('x',`Время, ${spec[4]}`)}${field('y','Объём, л')}</div>`;
    },
    check(i,d){
      const [x,y,dx,dy,xu]=scales[i],a=integer(d.x),b=integer(d.y);
      if(!valid(a,b))return fmt();
      if(a===y*dy&&b===x*dx)return wrong('Ты поменял местами показания. Время читают по горизонтали, объём — по вертикали.');
      if(i===1&&a===3&&b===10)return wrong('Положение точки прежнее. Сравни подписи у второй линии сетки с теми, что были раньше.');
      if(a===x&&b===y)return wrong('Это число клеток. Какую величину показывает одна клетка по каждой оси?');
      if(a!==x*dx)return wrong(`По горизонтали две клетки соответствуют ${2*dx} ${xu}. Чему равна одна клетка? Сосчитай от нуля до M.`);
      if(b!==y*dy)return wrong(`Время верно. На вертикальной оси ${2*dy} л занимают две клетки. Сколько литров в одной?`);
      return good(`Через ${a} ${xu} в баке было ${b} л. По горизонтали ${x} · ${dx} = ${a}, по вертикали ${y} · ${dy} = ${b}.`);
    },
    hint(){return 'Опусти из M перпендикуляры на оси. На каждой оси найди разность двух подписанных значений и раздели её на число клеток между ними.';}
  };

  function rhombus(k){
    const a=116,b=184,cy=57+k*34;
    return view(`A(0, 1), B(1, 0), C(0, −${k}), D(−1, 0).`,
      `<path d="M150 23 L${b} 57 L150 ${cy} L${a} 57 Z" fill="#d7eee8" stroke="#086757" stroke-width="2.4"/>`+
      segment(150,23,150,cy,'#557b7c',1.3,'stroke-dasharray="4 3"')+segment(a,57,b,57,'#557b7c',1.3,'stroke-dasharray="4 3"')+
      '<path d="M150 48 H159 V57" fill="none" stroke="#557b7c" stroke-width="1.3"/>'+
      textAt(150,17,'A (0, 1)')+textAt(b+9,62,'B (1, 0)','start')+textAt(a-9,62,'D (−1, 0)','end')+
      segment(150,cy,150,193,'#94b7ad',1.5,'stroke-dasharray="4 3"')+
      [1,2,3,4].filter(i=>i>k).map(i=>dot(150,57+34*i,4,'#628d80')).join('')+
      dot(150,cy,5)+textAt(161,cy+6,`C (0, −${k})`,'start'),210);
  }
  // k is the distance from the centre to C. Both axes use the same scale.
  lessons.rhombus={
    body(i,r){
      if(i===0)return title('Достаточно ли прямого угла между диагоналями для ромба?')+
        '<p>Сдвинь точку C так, чтобы AB и BC стали разными. Вычисли квадраты длин.</p>'+
        `<div data-plot>${rhombus(r.k||1)}</div>`+range('k','Расстояние от начала координат до C равно ',r.k||1,1,4)+
        `<div class="mxs-grid">${field('x','AB²')}${field('y','BC²')}</div>`;
      if(i===1)return title('Равные диагонали. Обязательно квадрат?')+
        '<p>Дострой прямоугольник со стороной 3 см. Подбери другую целую сторону от 1 до 9 см, чтобы квадрат не получился.</p>'+
        `<div class="mxs-grid">${field('x','Вторая сторона, см')}${field('y','Квадрат длины диагонали, см²')}</div>`;
      return title('Когда получится ромб?')+'<p>Даны вершины A(−3, 0), B(0, 2), C(3, 0), D(0, −k). Число k натуральное. Найди k и квадрат длины стороны ромба.</p>'+
        `<div class="mxs-grid">${field('x','k')}${field('y','AB²')}</div>`;
    },
    check(i,d,r){
      const a=integer(d.x),b=integer(d.y),k=r.k||1;
      if(!valid(a,b))return fmt();
      if(!i){
        if(k===1)return wrong('Точка C пока симметрична A относительно начала координат. Подвинь её ниже и пересчитай BC².');
        if(a!==2)return wrong('От A до B один шаг вправо и один вниз. Сложи квадраты этих двух чисел.');
        if(b!==1+k*k)return wrong(`AB² верно. От B до C по горизонтали 1, по вертикали ${k}. Примени теорему Пифагора.`);
        return good(`AB² = 2, BC² = ${b}. Диагонали лежат на осях и перпендикулярны, но соседние стороны различны. Одного прямого угла между диагоналями мало.`);
      }
      if(i===1){
        if(a<1||a>9)return fmt('Нужна целая длина от 1 до 9 см.');
        if(a===3)return wrong('Получился квадрат. Для контрпримера выбери соседнюю сторону другой длины.');
        if(b!==9+a*a)return wrong(`Диагональ — гипотенуза треугольника с катетами 3 и ${a}. Как найти квадрат гипотенузы?`);
        return good(`Обе диагонали имеют квадрат длины ${b} см². Стороны 3 и ${a} см различны. Так опровергается признак квадрата по равенству диагоналей.`);
      }
      if(a!==2)return wrong('Сравни AB² и AD². По горизонтали одно расстояние, поэтому сравни вертикальные отрезки.');
      if(b!==13)return wrong('Значение k верно. Для AB² сложи квадраты длин проекций на оси.');
      return good('Все четыре квадрата длин равны 3² + 2² = 13. Равенство 9 + k² = 13 при k > 0 даёт только k = 2.');
    },
    hint(i){return ['Пока C на вертикальной оси, угол между диагоналями не меняется. Прямоугольные треугольники над BD и под BD могут иметь разные высоты.','В любом прямоугольнике диагонали равны. Подбери разные длины соседних сторон.','Ромб должен иметь четыре равные стороны. Сравни квадраты расстояний от A до B и от A до D.'][i];}
  };

  const fx=F(3,5);
  lessons.fraction={
    body(i){
      const question=[
        'Какое число скрывается за x?',
        'Сначала восстанови произведение. Чему равен y?',
        'От двух третей числа вычли одну шестую. Получили пять шестых. Найди исходное число x.'
      ][i];
      return title(question)+(!i ? math(`${fx}x + ${F(1,2)} = 2`) : i===1 ? math(`${F(4,7)}y − ${F(2,3)} = 2`) : '')+
        `<div class="mxs-flex"><b>${i===1?'y':'x'} = </b><div class="mxs-input-frac">${field('x','Числитель')}${field('y','Знаменатель')}</div></div>`+
        '<p class="mxs-caption">Для целого ответа напиши 1 в знаменателе.</p>';
    },
    check(i,d){
      const a=integer(d.x), b=integer(d.y);
      if(!valid(a,b))return fmt('Нужны два целых числа. В верхнем поле укажи числитель, в нижнем — знаменатель.');
      if(b===0)return fmt('У дроби не бывает нулевого знаменателя. Проверь запись.');
      const [n,m]=[[5,2],[14,3],[3,2]][i];
      if(a*m===b*n)return good([
        `Подставим найденное число. ${fx} · ${F(5,2)} + ${F(1,2)} = ${F(3,2)} + ${F(1,2)} = 2.`,
        `При y = ${F(14,3)} получаем ${F(4,7)} · ${F(14,3)} − ${F(2,3)} = ${F(8,3)} − ${F(2,3)} = 2.`,
        `${F(2,3)} · ${F(3,2)} − ${F(1,6)} = 1 − ${F(1,6)} = ${F(5,6)}.`
      ][i]);
      if(i===0&&a*2===3*b)return wrong(`Твой ответ — ${F(3,2)}. Какую строку ты записал перед ответом?`);
      if(i===0&&a*10===9*b)return wrong(`Ты умножил ${F(3,2)} на ${fx}? Проверь, какое действие отменяет умножение.`);
      if(i===1&&a*3===8*b)return wrong(`Столько составляет ${F(4,7)} числа y. Как восстановить целое по его четырём седьмым?`);
      if(i===2&&a===b)return wrong('Единица — две трети числа. Сколько тогда составят три трети?');
      return wrong(['Сначала оставь слева только произведение. Вычти по половине из обеих частей.','Как отменить вычитание? Прибавь к обеим частям две трети.','Верни вычтенную шестую часть. Какая доля исходного числа теперь известна?'][i]);
    },
    hint(i,r){
      if(i)return i===1?`Получив ${F(4,7)}y, подели правую часть на 4 и умножь на 7.`:`Какое число при умножении на ${F(2,3)} даст ${F(5,6)} + ${F(1,6)}?`;
      const pick=r.branch;
      const branch=pick?`<p>${pick===1?`Чтобы отменить умножение на дробь, раздели на эту дробь. Отдельная проба — ${F(2,3)}y = 4. Чему равен y?`:
        `${fx}x означает ${fx} · x. Отдельная проба — сколько получится при x = 5?`}</p>`+
        field('aux','Целое число')+btn('try','Сверить пробу')+
        (r.sample?`<p aria-live="polite">${r.sample==='yes'?(pick===1?'Верно. Теперь примени обратное действие к исходному коэффициенту.':'Верно. Дробь и переменная перемножаются. Что отменит это умножение?'):(pick===1?'Раздели 4 на две равные доли и возьми три такие доли.':'Раздели 5 на пять частей и возьми три из них.')}</p>`:'') : '';
      return `<p>Выбери свой шаг.</p><div class="mxs-actions">${btn('inverse',`Получилось ${fx}x = ${F(3,2)}`)}${btn('read','Не понимаю дробь перед x')}</div>${branch}`;
    }
  };
  const pi=(n,d)=>F((n===1?'':n)+'π',d);
  const roots=`${pi(7,6)}, ${pi(11,6)} и ${pi(5,2)}`;
  lessons.denominator={
    body(i){
      if(i===0)return title('Какой корень исчезнет?')+
        `<p>Уравнение cos 2x + sin x = 0 на отрезке от π до ${pi(5,2)} имеет корни ${roots}. Теперь решаем</p>`+
        math(`${F('cos 2x + sin x','cos x')} = 0`)+
        `<p>Запиши исчезнувший корень как ${F('mπ','n')} при натуральных m и n.</p><div class="mxs-grid">${field('x','m')}${field('y','n')}</div>`;
      if(i===1)return title('Придумай знаменатель')+
        `<p>Те же три корня числителя — ${roots}. Подбери целое k так, чтобы на отрезке от π до ${pi(5,2)} остался только ${pi(5,2)}.</p>`+
        math(`${F('cos 2x + sin x','2 sin x + k')} = 0`)+field('x','k');
      return title('Убери ровно один корень')+
        `<p>Уравнение sin 2x − √3 · cos x = 0 на отрезке от −π до ${pi(1,2)} имеет корни −${pi(1,2)}, ${pi(1,3)} и ${pi(1,2)}. Сохрани только два крайних корня из этого списка.</p>`+
        math(`${F('sin 2x − √3 · cos x','2 cos x + k')} = 0`)+field('x','Целое k');
    },
    check(i,d){
      const a=integer(d.x), b=integer(d.y);
      if(!i){
        if(!valid(a,b)||a<=0||b<=0)return fmt('Для m и n нужны натуральные числа.');
        if(2*a===5*b)return good(`cos ${pi(5,2)} = 0. Исчезает именно этот корень. При двух других корнях косинус отличен от нуля.`);
        if(6*a===7*b||6*a===11*b)return wrong('В этой точке косинус отличен от нуля. Ищи точку пересечения окружности с вертикальной осью.');
        return wrong('Выбирай среди трёх корней числителя. Целый оборот даёт другую запись угла, которая может выйти за границы отрезка.');
      }
      if(!valid(a))return fmt('Запиши целое k. Если число отрицательное, поставь перед ним минус.');
      if(i===1){
        if(a===1)return good(`При первых двух корнях sin x = −${F(1,2)}, поэтому −1 + k = 0. При x = ${pi(5,2)} знаменатель равен 3. Оба условия выполнены.`);
        if(a===-2)return wrong(`При таком k знаменатель равен нулю в точке ${pi(5,2)}. Этот корень нужно сохранить.`);
        return wrong(`При x = ${pi(7,6)} получаем в знаменателе −1 + (${a}). Это значение должно стать нулём.`);
      }
      if(a===-1)return good(`При x = ${pi(1,3)} имеем 2 cos x = 1, поэтому k = −1. При x = ±${pi(1,2)} знаменатель равен −1. Оба крайних корня сохранились.`);
      if(a===0)return wrong('Нулевой k исключает оба крайних корня. У этих углов косинус равен нулю.');
      return wrong(`Проверь средний корень. При x = ${pi(1,3)} знаменатель равен 1 + (${a}). Нам нужен ноль.`);
    },
    hint(i){
      return ['У дроби, равной нулю, знаменатель обязан быть отличен от нуля. Подставь каждый из трёх углов в cos x.',
        `Первые два угла имеют одинаковый синус. Найди его, приравняй знаменатель к нулю и проверь последний угол.`,
        'Сначала приравняй знаменатель к нулю при среднем корне. Затем убедись, что на двух крайних корнях он отличен от нуля.'][i];
    }
  };

  function parabola(v){
    const X=x=>150+39*x,Y=y=>152-20*y;
    const values=v<0?[]:v===0?[4]:[4+v,4-v].filter(q=>q>=0);
    const xs=values.flatMap(q=>q===0?[0]:[-Math.sqrt(q),Math.sqrt(q)]);
    let paths='';
    for(let j=-3;j<=3;j++)paths+=segment(X(j),Y(-1),X(j),Y(6.5),'#d6e6e3');
    for(let j=-1;j<=6;j++)paths+=segment(X(-3.3),Y(j),X(3.3),Y(j),'#d6e6e3');
    paths+=segment(150,12,150,184,'#577974')+segment(12,152,288,152,'#577974')+
      textAt(283,143,'x')+textAt(165,18,'y')+textAt(140,168,'0')+
      textAt(X(-2),171,'−2')+textAt(X(2),171,'2')+textAt(139,Y(4)-4,'4','end');
    // Each quadratic Bézier control point is the intersection of the two endpoint tangents.
    const t=3.25,top=t*t-4;
    paths+=`<path d="M${X(-t)} ${Y(top)} Q${X((-t-2)/2)} ${Y(2*t-4)} ${X(-2)} 152 Q150 ${Y(8)} ${X(2)} 152 Q${X((t+2)/2)} ${Y(2*t-4)} ${X(t)} ${Y(top)}" fill="none" stroke="#086757" stroke-width="2.8"/>`;
    paths+=segment(15,Y(v),285,Y(v),'#a54c22',2.2);
    xs.forEach(x=>{paths+=dot(X(x),Y(v),5.1)});
    return view(`График модуля разности квадрата x и четырёх. Число точек пересечения с прямой y = ${v} равно ${xs.length}.`,paths,191)+
      `<p class="mxs-caption" aria-live="polite">При a = ${v} число точек пересечения равно ${xs.length}.</p>`;
  }
  const spans=['a &lt; 0','a = 0','0 &lt; a &lt; 1','a = 1','a &gt; 1'];
  lessons.param={
    body(i){
      if(!i)return title('Сколько корней при a = 4?')+math('|x² − 4| = a')+
        '<p>Сделай прогноз. После первой проверки можно будет двигать прямую y = a.</p>'+field('x','Разных корней');
      if(i===1)return title('Модуль теперь у x')+math('x² − 2|x| + a = 0')+
        '<p>Сколько различных действительных корней для каждого случая? Обоснуй в тетради, что меняется на границах.</p>'+
        `<div class="mxs-table">${spans.map((s,j)=>field('x'+j,s,s.replaceAll('&lt;','<').replaceAll('&gt;','>'))).join('')}</div>`;
      return title('Ровно три корня')+math('|x² − 9| = a + 4')+
        '<p>При каком значении параметра уравнение имеет три различных действительных корня? Объясни, почему других значений нет.</p>'+field('x','Значение a');
    },
    check(i,d){
      const a=integer(d.x);
      if(i!==1&&!valid(a))return fmt();
      if(i===0){
        if(a===3)return good('При a = 4 возможны x² = 8 и x² = 0. В первом случае два корня, во втором один. Всего три.');
        if(a===4)return wrong('У каждого ли уравнения для x² два корня? Проверь, что происходит при x² = 0.');
        return wrong('Проверь обе возможности. Подмодульное выражение может быть равно как 4, так и −4.');
      }
      if(i===1){
        const ns=spans.map((s,j)=>integer(d['x'+j]));
        if(!valid(...ns)||ns.some(n=>n<0))return fmt('Для каждого случая запиши целое число от нуля и выше.');
        const j=ns.findIndex((n,k)=>n!==[2,3,4,2,0][k]);
        if(j>=0)return wrong('Проверь случай '+spans[j]+'. '+[
          'У корней уравнения для |x| разные знаки. Подходит ли отрицательный корень?',
          'Разложи на множители |x| · (|x| − 2). Сколько значений x получится из нуля?',
          'Есть два разных положительных значения |x|. Вернись от каждого к x.',
          'Получается (|x| − 1)² = 0. Какой знак может иметь x?',
          'Запиши левую часть в виде (|x| − 1)² + a − 1. Может ли сумма стать нулём?'][j]);
        return good('Числа верны. Для самопроверки запиши (|x| − 1)² = 1 − a. При a ≤ 1 оставь неотрицательные значения 1 ± √(1 − a). Каждое положительное значение |x| даёт два x, ноль даёт один. Совпадения считай один раз. При a > 1 решений нет. Обоснование проверь с учителем.');
      }
      if(a===5)return good('Ненулевые корни возникают парами с противоположными знаками. Поэтому нужен x = 0. Тогда a + 4 = 9, откуда a = 5. Для проверки получаются x² = 0 и x² = 18.');
      if(a===9)return wrong('Ты нашёл высоту горизонтальной прямой. Справа записано a + 4. Чему равно само a?');
      return wrong('Если ненулевое число подходит, ему в пару подходит и противоположное. Какой корень может остаться без пары?');
    },
    hint(i){return ['Разбей модуль на две возможности и для каждой посчитай разные значения x. Ноль учитывай только один раз.',
      'Положи t = |x|. Реши t² − 2t + a = 0, отбрось отрицательные t. Вернись к x для каждого оставшегося значения.',
      'Подставь ноль, чтобы найти возможное значение параметра. Затем проверь, сколько решений при нём получается.'][i];}
  };
  lessons.witness={
    body(i){
      const statements=[
        'Если произведение двух натуральных чисел делится на 6, то хотя бы одно из них делится на 6.',
        'Если квадрат натурального числа делится на 12, то и само число делится на 12.',
        'Если сумма двух натуральных чисел чётная, то оба числа чётные.'
      ];
      const options=[
        ['Какое дополнительное условие сделает утверждение верным?',['Оба числа больше 6','Первое взаимно просто с 6','Числа различны']],
        ['На что из списка обязательно делится само число?',['На 4','На 12','На 6']],
        ['Какое заключение всегда верно?',['Числа одной чётности','Оба числа нечётные','Одно из чисел чётное']]
      ][i];
      return title('Опровергни и исправь')+`<p>«${statements[i]}»</p>`+
        `<p>Приведи контрпример. Возьми ${i===1?'число':'два числа'} от 1 до 100.</p>`+
        `<div class="mxs-grid">${field('x',i===1?'Число n':'Число m')}${i===1?'':field('y','Число n')}</div>`+
        choice('fix',options[0],options[1])+'<p class="mxs-caption">Запиши доказательство исправленной версии в тетради. Здесь проверяются только числа и выбор.</p>';
    },
    check(i,d){
      const a=integer(d.x),b=i===1?a:integer(d.y);
      if(!valid(a,b)||Math.min(a,b)<1||Math.max(a,b)>100)return fmt('Впиши натуральные числа от 1 до 100.');
      const premise=[a*b%6===0,a*a%12===0,(a+b)%2===0][i];
      const consequence=[a%6===0||b%6===0,a%12===0,a%2===0&&b%2===0][i];
      if(!premise)return wrong('Условие нарушено. '+[
        `Произведение ${a*b} не кратно 6. Проверь, есть ли множители 2 и 3.`,
        `Квадрат ${a*a} не делится на 12. В квадрате нужны множители 4 и 3.`,
        `Сумма ${a+b} нечётная. Какой чётности должны быть слагаемые?`
      ][i]);
      if(consequence)return wrong('Условие выполнено, но вывод тоже верен. '+[
        'Нужна пара, где ни один множитель по отдельности не делится на 6.',
        'Ищи число, у которого делимость на 12 появляется только при возведении в квадрат.',
        'Два чётных числа подтверждают вывод. Попробуй слагаемые другой чётности.'
      ][i]);
      if(!d.fix)return fmt('Контрпример подходит. Выбери также исправление.');
      if(Number(d.fix)!==[2,3,1][i])return wrong('Условие выполнено, вывод опровергнут. Исправление пока не годится. '+[
        'Проверь выбранную версию на числах 8 и 9.',
        'Проверь вывод для n = 6.',
        d.fix==='2'?'Проверь 2 и 4.':'Проверь 1 и 3.'
      ][i]);
      return good('Пример и исправление подходят. Сравни своё доказательство с рассуждением. '+[
        'Если первое число взаимно просто с 6, у него нет множителей 2 и 3. Оба этих простых множителя должны быть у второго числа.',
        'Квадрат кратен 2 и 3. Так как 2 и 3 простые, то само число кратно и 2, и 3. Значит, оно кратно 6.',
        'Сумма чётного и нечётного чисел нечётна. Для чётной суммы у слагаемых должна быть одинаковая чётность.'
      ][i]);
    },
    hint(i){return ['Раздели простые множители числа 6 между участниками пары. Как помешать такому разделению?',
      'Число 12 равно 2 · 2 · 3. При возведении в квадрат каждый множитель повторится дважды.',
      'Вспомни сумму двух нечётных чисел. Что у них общего с двумя чётными?'][i];}
  };

  const resultLabel=r=>r.hadHelp?'После подсказки':r.misses?'После исправления':'С первой попытки';
  function mount(host,id){
    if(!lessons[id]||!host)return;
    const lesson=lessons[id],s=state(id),root=document.createElement('div');
    let show=s.stage, message='',localOnly=false;
    const finished=()=>s.stage===2&&s.rows[2].done;
    const row=()=>s.rows[show].practice||s.rows[show];
    root.className='mxs-app';
    host.replaceChildren(root);
    function save(notify=false){
      s.started=true;
      try{localStorage.setItem(prefix+id,JSON.stringify(s))}catch(_){localOnly=true}
      if(notify)root.dispatchEvent(new CustomEvent('mx-scene-change',{bubbles:true,detail:{id,...status(id)}}));
    }
    function actionPanel(r){
      if(finished()&&!s.rows[show].practice)return btn('practice','Повторить для тренировки',true);
      if(finished()&&r.done)return btn('record','К первой записи',true);
      if(!finished()&&show!==s.stage)return btn('current','К текущему заданию',true);
      if(!r.done)return `<div class="mxs-actions">${btn('check','Проверить',true)}${r.hint?'':btn('help','Подсказка')}</div>`+
        (r.hint?card('tip',lesson.hint(show,r)+`<div class="mxs-actions">${btn('return','К моей записи')}</div>`):'');
      if(!show)return btn('next','Новое условие',true);
      if(show===1){
        if(!s.repeatAt)return `<p>Проверишь себя через три дня?</p><div class="mxs-actions">${btn('later','Отметить дату',true)}${btn('next','Решить сейчас')}</div>`+
          '<p class="mxs-caption">Отметка появится здесь, без уведомлений.</p>';
        const due=Date.now()>=s.repeatAt;
        const day=new Date(s.repeatAt).toLocaleDateString('ru-RU',{day:'numeric',month:'long'});
        return `<p>${due?'Пора вернуться к теме.':`Дата повторения — ${day}.`}</p>`+btn('next',due?'Начать повторение':'Решить раньше',true);
      }
      return `<p class="mxs-caption">Вернись к любой из трёх записей кнопками выше.</p>`;
    }
    function render(focus){
      const r=row(),d=r.draft||(r.draft={});
      const practice=s.rows[show].practice;
      if(r.lastWrong&&!message)message=lesson.check(show,d,r).wrong||'';
      const nav=s.rows.length>1?`<div class="mxs-split">${s.rows.map((rr,j)=>j===show?'':btn('step'+j,names[j])).join('')}</div>`:'';
      const dotbar=names.map((_,j)=>`<i class="${j<=show?'mxs-active':''}"></i>`).join('');
      const label=practice?'Знакомая задача':show===2&&s.early?'Ранее срока':show===2&&!s.repeatAt?'В том же занятии':'';
      const showPlot=id==='param'&&show===0&&(r.misses||r.done);
      const plot=showPlot?card('tip',`<b>Передвинь прямую</b>${range('v','a = ',r.v??4,-1,6)}<div data-plot>${parabola(r.v??4)}</div><p class="mxs-caption">Для исходной задачи верни a к 4. Для полной проверки обоснуй границы на бумаге.</p>`):'';
      const solved=r.done?lesson.check(show,d,r):null;
      const note=solved&&solved.good?card('good',`<p><b>${resultLabel(r)}${label?' · '+label:''}</b></p><p>${solved.good}</p>`):'';
      const history=finished()&&!practice&&show===2?
        card('tip',`<b>Как прошло занятие</b>`+s.rows.map((row,j)=>`<p>${names[j]} — ${resultLabel(row).toLowerCase()}${j===2&&label?' · '+label.toLowerCase():''}</p>`).join('')):'';
      root.innerHTML=`<style>${css}</style>
        <div class="mxs-cap" tabindex="-1"><span class="mxs-dots" aria-hidden="true">${dotbar}</span>${show+1} из 3 · ${names[show]}</div>
        ${nav}
        ${practice?'<p class="mxs-caption">Знакомая задача. Первая запись сохранена.</p>'+(r.done?'':btn('record','Выйти из тренировки')):''}
        ${lesson.body(show,r)}
        ${!r.done&&id==='denominator'&&show>0?btn('sign','± Сменить знак'):''}
        <div data-answer role="status" tabindex="-1">${note}${message?card('bad',message):''}</div>
        ${!r.done&&r.hadHelp?'<p class="mxs-caption">Эта попытка отмечена как работа с подсказкой.</p>':''}
        ${actionPanel(r)}${plot}${history}
        ${localOnly?'<p class="mxs-caption">Хранение в браузере недоступно. Черновик останется до закрытия страницы.</p>':''}`;
      root.querySelectorAll('[data-key]').forEach(el=>{
        const key=el.dataset.key;
        el.value=String(d[key]??'');
        if(r.done){
          if(el.tagName==='SELECT')el.disabled=true;
          else el.readOnly=true;
        }
      });
      if(id==='rhombus'&&r.done&&show===0)root.querySelector('[data-slider]').disabled=true;
      if(focus){
        const element=root.querySelector(focus);
        if(element){
          element.focus({preventScroll:true});
          if(element.getBoundingClientRect().top<0||element.getBoundingClientRect().bottom>innerHeight)element.scrollIntoView({block:'nearest'});
        }
      }
    }
    function edit(e){
      const el=e.target,r=row();
      if(el.dataset.slider){
        const k=el.dataset.slider;
        if(k==='k'&&r.done)return;
        const v=Number(el.value);
        r[k]=v;
        el.parentElement.querySelector('output').value=v;
        root.querySelector('[data-plot]').innerHTML=k==='k'?rhombus(v):parabola(v);
        if(k==='k'){r.lastWrong=false;message='';root.querySelector('[data-answer]').replaceChildren()}
        save();return;
      }
      const key=el.dataset.key;
      if(!key||r.done)return;
      r.draft[key]=el.value;
      if(key==='aux'){
        r.sample='';
        root.querySelector('[data-act=try] + p')?.remove();
      }else if(message||r.lastWrong){
        r.lastWrong=false;message='';root.querySelector('[data-answer]').replaceChildren();
      }
      save();
    }
    function act(name){
      const r=row(),d=r.draft;
      let focus='[data-answer]',notify=true;
      message='';
      if(/^step[012]$/.test(name)||name==='current'){
        show=name==='current'?s.stage:Number(name[4]);
        render('.mxs-cap');return;
      }
      if(finished()&&(name==='practice'||name==='record')){
        if(name==='practice')s.rows[show].practice={};
        else delete s.rows[show].practice;
        save();render('.mxs-cap');return;
      }
      if(r.done&&show===s.stage){
        if(name==='next'&&s.stage<2){
          if(show===1)s.early=!!s.repeatAt&&Date.now()<s.repeatAt;
          s.rows.push({});s.stage++;show=s.stage;focus='.mxs-cap';
        }else if(name==='later'&&show===1&&!s.repeatAt){
          const then=new Date();
          then.setDate(then.getDate()+3);
          then.setHours(0,0,0,0);
          s.repeatAt=then.getTime();
        }else return;
      }else if(r.done)return;
      else if(name==='check'){
        const out=lesson.check(show,d,r);
        r.lastWrong=!!out.wrong;
        if(out.good){
          r.done=true;r.hint=false;
        }else{
          message=out.error||out.wrong;
          if(out.wrong){
            r.misses=(r.misses||0)+1;
            r.hadHelp=true;
            if(!show&&id==='fraction'&&integer(d.x)*2===integer(d.y)*3)r.hint=true;
          }
        }
      }else if(name==='help'){
        r.hint=r.hadHelp=true;
        focus='.mxs-tip';
      }else if(name==='return'){
        r.hint=false;focus='[data-key=x],[data-key=x0]';
      }else if(name==='inverse'||name==='read'){
        r.branch=name==='inverse'?1:2;r.sample='';d.aux='';focus='[data-key=aux]';
      }else if(name==='try'){
        r.sample=integer(d.aux)===(r.branch===1?6:3)?'yes':'no';focus='[data-act=try]';
      }else if(name==='sign'){
        r.lastWrong=false;
        d.x=String(d.x||'').startsWith('-')?d.x.slice(1):'-'+String(d.x||'').replace(/^\+/,'');
        focus='[data-key=x]';notify=false;
      }else return;
      save(notify);render(focus);
    }
    root.addEventListener('input',edit);
    root.addEventListener('change',edit);
    root.addEventListener('click',e=>{
      const b=e.target.closest('button[data-act]');
      if(b&&root.contains(b)){e.preventDefault();act(b.dataset.act)}
    });
    root.addEventListener('keydown',e=>{
      if(e.key==='Enter'&&e.target.matches('input[data-key]')&&!e.isComposing){
        e.preventDefault();act(e.target.dataset.key==='aux'?'try':'check');
      }
    });
    render();
  }
  window.MathExamScene={mount,status};
})();
