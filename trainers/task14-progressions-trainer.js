(() => {
  'use strict';
  // Shared only by the two historical forms. Keep the public bank immutable.
  const el=id=>document.getElementById(id);
  const pictures={
    snake:'Из центра по линиям сетки идёт спираль. Длины звеньев по порядку равны 1, 1, 2, 2, 3, 3 и так далее до двух звеньев по 10 клеток.',
    tables:'В ряд стоят три квадрата. На каждой длинной стороне три места, на торцах по одному. Вдоль стыков мест нет.',
    logs:'В нижнем ряду пять брёвен, выше четыре, затем три, два и одно. Каждое верхнее бревно лежит между двумя нижними.'
  };
  const n=x=>String(x).replace('.',',');
  const guides=new Map();
  function add(id,answer,step,method,solution,trap,diagnosis){
    guides.set(id,{answer,step,method,solution,trap,diagnosis});
  }
  for(const [id,a,k] of [[1,25,8],[2,20,10]])
    add(id,a+3*(k-1),'Отметь первый ряд. Сколько переходов от него до ряда №'+k+'?',
      'Запиши первые три ряда, начиная с '+a+'. Над стрелками между рядами поставь +3.',
      'До нужного ряда '+(k-1)+' переходов. Получаем '+a+' + 3 · '+(k-1)+'.',
      a+3*k,'Ты прибавил 3 уже в первом ряду. Начни счёт переходов со второго.');
  for(const [id,a,time] of [[3,640,42],[6,240,28]])
    add(id,a/2**(time/7),'Раздели '+time+' минут на 7. Столько раз нужно делить массу пополам.',
      'Составь таблицу времени от 0 до '+time+' с шагом 7. Над нулём запиши '+a+'.',
      'Прошло '+time+' : 7 = '+time/7+' периодов. Масса равна '+a+' : 2^'+time/7+'.',
      time/7,'Это число периодов. Теперь найди оставшуюся массу в миллиграммах.');
  for(const [id,a,k] of [[4,13,3],['growth',5,4]])
    add(id,a*3**k,'Узнай число равных промежутков по 30 минут. Утроение происходит в конце каждого.',
      'Запиши начальное значение '+a+' в момент 0. На каждой следующей отметке умножай на 3.',
      'Промежутков '+k+'. Получаем '+a+' · 3^'+k+'.',a*3*k,'При каждом утроении меняется всё текущее количество. Построй цепочку умножений.');
  for(const [id,a,k] of [[5,160,5],['removed',96,3]])
    add(id,a-a/2**k,'Сначала найди остаток после всех делений пополам. Что именно нужно узнать по условию?',
      'Записывай в две строки остаток и выбывшую часть. Вместе они всегда дают '+a+'.',
      'После '+k+' делений остаётся '+a+' : 2^'+k+' = '+a/2**k+'. Вычитаем остаток из '+a+'.',
      a/2**k,'Это остаток. Вычти его из начального количества.');
  for(const [id,k] of [[7,120],[8,90]])
    add(id,k*(k+1),'Проведи пальцем от центра «змейки». Сколько раз встречается каждая длина?',
      'Сгруппируй одинаковые звенья. В одной копии последовательности сложи первое число с последним.',
      'Каждая длина от 1 до '+k+' встречается дважды. Удвоенная сумма равна 2 · '+k+' · '+(k+1)+' : 2.',
      k*(k+1)/2,'Ты учёл по одному звену каждой длины. Посмотри на первые два поворота.');
  for(const [id,k] of [[9,16],[10,25]])
    add(id,2*k+2,'Посчитай на рисунке места вдоль двух длинных сторон и отдельно места на торцах.',
      'Начни с четырёх мест. При каждом новом стыке два места из четырёх добавленных теряются.',
      'Вдоль каждой длинной стороны '+k+' мест. На торцах по одному. Всего 2 · '+k+' + 2.',
      4*k,'Ты посчитал и места на стыках. Сколько мест исчезает при соединении двух столиков?');
  for(const [id,a,d,k] of [[11,-7,6,4],[12,8,5,7]])
    add(id,a-d*k,'Отметь на шкале '+a+' °C. Пройди влево '+k+' шагов по '+d+' градусов.',
      'Вычисли величину падения за нужное время. Вычти её из начальной температуры с учётом знака.',
      'За '+k+' мин температура падает на '+d*k+' °C. Искомая температура равна '+a+' − '+d*k+' °C.',
      d*k,'Ты нашёл, на сколько градусов стало холоднее. Какая температура была в начале?');
  for(const [id,a,d,limit] of [[13,360,3,15],[14,560,2,20]]){
    const heights=[a];
    while(heights.at(-1)>=limit)heights.push(heights.at(-1)/d);
    add(id,heights.length,'Запиши '+a+' см под номером 1. Дели высоту на '+d+' до первого значения строго ниже '+limit+' см.',
      'Проверь свой номер и соседний предыдущий. Только у второго из этих двух отскоков высота должна быть ниже порога.',
      'Высоты с первого отскока в сантиметрах — '+heights.map((v,i)=>Number.isInteger(v*2)?n(v):heights[i-1]+'/'+d).join(', ')+'. Считаем все записанные высоты.',
      heights.length-1,'Ты мог посчитать деления. Первая высота соответствует уже первому отскоку.');
  }
  for(const [id,a,d,k] of [[15,9,10,5],[16,11,12,7]]){
    const last=a+(k-1)*d;
    add(id,k*(a+last)/2,'Найди расстояние за последнюю из '+k+' секунд. Для всего пути сложи расстояния за каждую секунду.',
      'Выпиши '+k+' слагаемых, начиная с '+a+' и прибавляя по '+d+'. Сложи первое с последним.',
      'Последний отрезок равен '+a+' + '+(k-1)+' · '+d+' = '+last+' м. Путь равен ('+a+' + '+last+') · '+k+' : 2.',
      last,'Это путь только за последнюю секунду. Прибавь путь за предыдущие секунды.');
  }
  for(const [id,a,d,top,days,size] of [[17,10,10,60,5,130],[18,6,5,36,4,110]]){
    const side=(top-a)/d*(a+top-d)/2,total=2*side+days*top;
    add(id,Math.ceil(total/size),'Разбей числовой ряд на рост, '+days+' одинаковых значений и спад. Не включай '+top+' в боковые части.',
      'Выпиши значения до максимума. Удвой их сумму и добавь середину. Проверь, хватит ли целого числа пузырьков.',
      'С одной стороны сумма равна '+side+'. Всего 2 · '+side+' + '+days+' · '+top+' = '+total+'. Делим на '+size+' и округляем вверх.',
      total,'Это общее количество капель. По условию нужно найти число целых пузырьков.');
  }
  for(const [id,a,b,from,to,target,unit] of [[19,62000,69070,2012,2019,2015,'год'],[20,42900,51810,2007,2018,2015,'год'],
    [33,999,1064,7,12,25,'день'],[34,444,516,9,13,20,'день']]){
    const d=(b-a)/(to-from);
    add(id,a+(target-from)*d,'Раздели изменение от '+a+' до '+b+' на число переходов между отметками '+from+' и '+to+'.',
      'Проверь вторым способом. От значения '+b+' двигайся по шкале от '+to+' к '+target+'. Определи направление.',
      'За один '+unit+' изменение равно ('+b+' − '+a+') : '+(to-from)+' = '+d+'. Для отметки '+target+' получаем '+a+' + '+d+' · '+(target-from)+'.',
      d,'Это изменение за один '+unit+'. Найди значение в указанной точке шкалы.');
  }
  for(const [id,h] of [[21,2415],[22,1890]]){
    const change=(h-2205)/10.5;
    add(id,550-change,'Сравни высоту '+h+' м с 2205 м. При подъёме давление падает, при спуске растёт.',
      'Раздели расстояние по вертикали на 10,5. Выбери знак поправки к 550.',
      'Изменение высоты по модулю равно '+Math.abs(h-2205)+' м. Это '+Math.abs(change)+' шагов. Давление равно 550 '+(change>0?'−':'+')+' '+Math.abs(change)+'.',
      550+change,'Направление изменения давления выбрано наоборот. Сравни конечную и начальную высоту.');
  }
  for(const [id,start,end,lag,hours] of [[23,11,21,20,24],[24,7,22,60,17]])
    add(id,lag*hours/(end-start),'Сколько часов прошло от '+start+' до '+end+' часов? Раздели '+lag+' минут отставания на это время.',
      'Запиши пропорцию между прошедшими часами и минутами отставания. Считай от момента поломки.',
      'За час теряется '+lag+' : '+(end-start)+' = '+lag/(end-start)+' мин. Умножаем на '+hours+'.',
      lag/(end-start),'Это отставание за час. Учти всё время от поломки.');
  for(const [id,k] of [[25,12],[26,15]])
    add(id,k*(k+1)/2,'Проследи ряды от вершины вниз. На сколько брёвен увеличивается каждый следующий ряд?',
      'Дополни такую же перевёрнутую кладку до прямоугольной схемы. Сколько мест в каждом объединённом ряду?',
      'Суммируем от 1 до '+k+'. Среднее число брёвен в ряду равно (1 + '+k+') : 2. Умножаем на '+k+'.',
      k*(k+1),'Это две одинаковые кладки. Найди число брёвен в одной.');
  for(const [id,a,k] of [[27,320,6],[28,480,5]])
    add(id,a/2**k,'Иди от '+a+' назад по цепочке удвоений. Какое действие отменяет удвоение?',
      'Запиши уравнение для начального числа x. Умножь x на 2 ровно '+k+' раз и приравняй к известному результату.',
      'Множитель равен 2^'+k+' = '+2**k+'. Начальное число равно '+a+' : '+2**k+'.',
      a/2,'Ты отменил только последнее удвоение. Сколько ещё переходов осталось?');
  for(const [id,a,d,m] of [[29,15,6,75],[30,10,10,80]])
    add(id,1+(m-a)/d,'Переведи всё время в минуты. Вычти начальные '+a+' минут из '+m+'.',
      'Составь ряд длительностей с шагом '+d+'. Первое значение соответствует дню №1.',
      'Число прибавлений равно ('+m+' − '+a+') : '+d+' = '+(m-a)/d+'. Номер дня на единицу больше.',
      (m-a)/d,'Это число прибавлений. Под каким номером записан первый день?');
  for(const [id,goal] of [[31,30000],[32,10000]]){
    let k=0,total=0;
    while(total<goal)total+=2**(++k);
    add(id,k,'Веди две строки. В одной удваивай прибавку 2, 4, 8, …, в другой накапливай сумму.',
      'Сравни с '+goal+' сумму 2 + 4 + … + 2ⁿ. Вычти исходную сумму из удвоенной, чтобы сократить одинаковые члены.',
      'После k минут накоплено 2^(k+1) − 2. Соседние суммы у порога — '+(total-2**k)+' и '+total+'. Последняя прибавка равна 2^'+k+'.',
      k+1,'Проверь сумму минутой раньше. Важен общий счёт, а не только последняя прибавка.');
  }
  for(const [id,s,total] of [[35,9.5,57],['walk',12,48]])
    add(id,2*total/s,'Первый и последний дни вместе дают '+n(s)+' м. Найди средний путь за один день.',
      'Соедини крайние дни в пары, затем второй и предпоследний. Суммы в парах одинаковы.',
      'Среднее за день равно '+n(s)+' : 2. Число дней равно '+total+' : ('+n(s)+' : 2).',
      total/s,'Ты посчитал пары. В каждой паре два дня.');
  for(const [id,total,days,a,k] of [[36,270,12,6,6],[41,570,15,10,8],[42,972,18,20,7]]){
    const last=2*total/days-a,d=(last-a)/(days-1);
    add(id,a+d*(k-1),'Найди среднее за день, разделив '+total+' на '+days+'. Оно равно полусумме первого и последнего значений.',
      'Запиши '+days+' членов от '+a+' с неизвестной разностью. Между первым и последним '+(days-1)+' переходов.',
      'Последний член равен 2 · '+total+' : '+days+' − '+a+' = '+last+'. Разность равна ('+last+' − '+a+') : '+(days-1)+' = '+d+'. В день №'+k+' получаем '+a+' + '+(k-1)+' · '+d+'.',
      last,'Ты нашёл последний член. От первого дня до нужного посчитай переходы.');
  }
  for(const [id,tenths,k] of [[37,5,8],[38,6,7]])
    add(id,tenths*k/10,'За минуту прибавляется '+n(tenths/10)+' г. Сколько таких прибавок за '+k+' минут?',
      'Считай в десятых долях грамма и вернись к граммам в конце.',
      'Всего '+tenths+' · '+k+' = '+tenths*k+' десятых грамма. Разделим на 10.',
      tenths*k,'Получилось число десятых долей грамма. Вернись к граммам.');
  for(const [id,start,fixed,minutes,price,duration] of [[39,5,159,10,80,60],[40,2,99,20,120,52]]){
    const rate=price/minutes;
    add(id,fixed+(duration-start)*rate,'Посчитай минуты с '+(start+1)+'-й по '+(start+minutes)+'-ю включительно. Раздели '+price+' рублей на их число.',
      'Отметь на оси первые '+start+' мин. Они уже входят в фиксированную часть. Остальные оплачиваются по минутам.',
      'Тариф равен '+price+' : '+minutes+' = '+rate+' руб. за минуту. Полная цена равна '+fixed+' + ('+duration+' − '+start+') · '+rate+'.',
      fixed+duration*rate,'Начальные минуты посчитаны дважды. Исключи их из поминутной части.');
  }
  for(const [id,count,first,sum] of [[43,20,2,11],[44,30,1,13.5]]){
    const terms=[];let total=0;
    while(total<sum){terms.push(first+terms.length/2);total+=terms.at(-1);}
    add(id,count-terms.length,'Начни с '+first+' и увеличивай каждое слагаемое на 0,5. Остановись, когда сумма станет '+n(sum)+'.',
      'Сумма штрафов определяет число промахов. Как из него получить число попаданий?',
      terms.map(n).join(' + ')+' = '+n(sum)+'. Промахов '+terms.length+'. Из '+count+' вычитаем '+terms.length+'.',
      terms.length,'Это число промахов. Сколько осталось попаданий?');
  }

  // Three unpaired skills have a separate, explicitly labelled rehearsal.
  const extras=[
    ['growth',4,'На первом кадре узора 5 точек. Каждые 30 минут число точек утраивается. Сколько точек будет через 120 минут?'],
    ['removed',5,'В коробке 96 карточек. Три раза подряд из неё забирают половину оставшихся карточек. Сколько карточек всего забрали?'],
    ['walk',35,'Каждый день робот проходил на одно и то же расстояние больше, чем накануне. В первый и последний дни вместе он прошёл 12 м. За сколько дней он прошёл 48 м?']
  ];
  const peers=new Map();
  for(const group of [[1,2],[3,6],[4,'growth'],[5,'removed'],[7,8],[9,10],[11,12],[13,14],[15,16],[17,18],
    [19,20],[21,22],[23,24],[25,26],[27,28],[29,30],[31,32],[33,34],[35,'walk'],[36,42,41],[37,38],[39,40],[43,44]])
    group.forEach((id,i)=>peers.set(id,group[(i+1)%group.length]));

  function parse(value){
    const s=value.trim().replace(/−/g,'-').replace(/,/g,'.');
    if(!/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)(?:\s*\/\s*[+-]?(?:\d+(?:\.\d+)?|\.\d+))?$/.test(s))return NaN;
    const [a,b=1]=s.split('/').map(Number);
    return b!==0&&Number.isFinite(a)&&Number.isFinite(b)?a/b:NaN;
  }

  const input=el('answerInput'),check=el('checkBtn'),result=el('resultBlock');
  const list=el('hintList'),header=document.querySelector('.hint-header');
  const filter=el('topicSelect'),mode=el('modeSelect');
  const cache=new Map(),key='mathExam.legacy.progressions.v1.';
  const tasks=new Map();
  let current,attempt,storageOK=true;
  const node=(tag,id,text='')=>{
    const v=document.createElement(tag);v.id=id;v.textContent=text;return v;
  };
  function button(id,text,parent){
    const b=el(id)||node('button',id);b.textContent=text;b.type='button';parent.append(b);return b;
  }
  const image=el('taskImage')||node('img','taskImage');
  el('taskText').after(image);
  const caption=node('p','figureText');
  image.after(caption);
  image.onerror=()=>{if(image.alt){image.hidden=true;caption.textContent=image.alt;caption.hidden=false;}};
  const hint=button('hintBtn','Подсказка',header);
  const method=button('otherMethod','Другой способ',header);
  document.querySelector('.hint-block').before(result);
  const panel=node('div','progressionActions');
  panel.className='answer-row';document.querySelector('.hint-block').after(panel);
  const solve=button('solutionBtn','Показать разбор',panel);
  const similar=button('similarTask','Похожая задача',panel);
  const solution=el('solutionBlock')||node('div','solutionBlock');
  const steps=el('solutionList')||node('ol','solutionList');
  if(!el('solutionList'))solution.append(steps);
  panel.after(solution);
  const note=node('p','progressionNote'),storage=node('p','progressionStorage');
  el('taskText').before(note);solution.after(storage);
  note.tabIndex=-1;
  input.setAttribute('aria-label','Ответ числом или дробью');input.maxLength=80;
  input.inputMode='text';input.autocomplete='off';
  el('resultLine').setAttribute('role','status');
  list.tabIndex=solution.tabIndex=-1;
  hint.setAttribute('aria-controls','hintList');
  method.setAttribute('aria-controls','hintList');
  solve.setAttribute('aria-controls','solutionBlock');
  el('resetBtn').textContent='Очистить ввод';
  const style=node('style','progressionFit');
  style.textContent=`
    #trainerCard [hidden]{display:none!important}
    #trainerCard .task-header .pill{color:#273453;background:#eef1f7;border-color:#cdd7e8}
    #trainerCard button:disabled{opacity:1;color:#58637a;background:#edf0f5;border-color:#ced4df}
    #trainerCard,.panel__block,.task-card,.layout>*{min-width:0;overflow-wrap:anywhere}
    #trainerCard button,#trainerCard select,#trainerCard input,.panel__block{max-width:100%}
    #trainerCard button{white-space:normal;min-height:44px}
    .panel__actions,.hint-header{flex-wrap:wrap}
    #taskImage{align-self:center;max-width:100%;height:auto}
    #progressionNote,#progressionStorage,#figureText{margin:0;line-height:1.45}
    #progressionStorage:empty{display:none}
    #trainerCard :focus-visible{outline:3px solid #18589a;outline-offset:2px}
    #trainerCard .result-line,#trainerCard li{line-height:1.5}
    #trainerCard .result-line:first-child{font-weight:600}
    @media(max-width:450px){.wrap{padding:0 12px}.card{padding:14px}.panel__block{width:100%}
     .panel__actions{margin:0}.task-text{font-size:18px}}
  `;
  document.head.append(style);
  function warn(){
    storageOK=false;
    storage.textContent='Работа доступна, но восстановление после закрытия страницы не гарантируется.';
  }
  function get(k){
    if(storageOK)try{return JSON.parse(localStorage.getItem(key+k));}catch(_){warn();}
    return cache.get(k);
  }
  function put(k,v){
    cache.set(k,v);
    if(storageOK)try{localStorage.setItem(key+k,JSON.stringify(v));}catch(_){warn();}
  }
  function blank(familiar=false){
    return {draft:'',hint:false,method:false,review:false,after:false,wrong:false,checked:false,familiar};
  }
  function read(id,repeat=false){
    const v=get((repeat?'repeat.':'task.')+id);
    if(!v||typeof v.draft!=='string'||v.draft.length>80||
       Object.keys(blank()).some(k=>k!=='draft'&&typeof v[k]!=='boolean'))return null;
    return v;
  }
  // The bank has integer answers and one terminating decimal. Compare
  // decimal fractions by cross products so a near miss stays a miss.
  function exact(value,answer){
    if(!Number.isFinite(parse(value)))return false;
    function fraction(raw){
      const [whole,part='']=raw.trim().split('.');
      return [BigInt(whole+part),10n**BigInt(part.length)];
    }
    const [left,right='1']=value.replace(/−/g,'-').replace(/,/g,'.').split('/');
    const [a,b]=fraction(left),[c,d]=fraction(right),[x,y]=fraction(String(answer));
    return a*d*y===x*b*c;
  }
  function correct(id,a){
    return a.checked&&exact(a.draft,guides.get(id).answer);
  }
  function save(){
    const old=read(current.id,attempt.familiar);
    if(old){
      if(correct(current.id,old)){
        old.after||=attempt.after;attempt=old;
      }else for(const flag of ['hint','method','review','wrong'])attempt[flag]||=old[flag];
    }
    put((attempt.familiar?'repeat.':'task.')+current.id,attempt);
  }
  function stats(){
    if(!el('statAccuracy'))return;
    const finished=Array.from(tasks.values()).filter(t=>typeof t.id==='number'&&
      typeof get('first.'+t.id)==='boolean');
    const hits=finished.filter(t=>get('first.'+t.id));
    el('statAccuracy').textContent=hits.length+' / '+finished.length;
    const run=get('run')||{};
    el('statStreak').textContent=Number.isInteger(run.count)?run.count:0;
    el('statBestStreak').textContent=Number.isInteger(run.best)?run.best:0;
    el('statTypesList').replaceChildren(...Array.from(new Set(finished.map(t=>t.topic)),topic=>{
      const li=document.createElement('li');
      li.textContent=topic+' — '+hits.filter(t=>t.topic===topic).length+' из '+finished.filter(t=>t.topic===topic).length;
      return li;
    }));
  }
  function recordFirst(){
    const id=current.id;
    if(attempt.familiar||typeof id!=='number'||typeof get('first.'+id)==='boolean')return;
    const ok=correct(id,attempt)&&!attempt.hint&&!attempt.method&&!attempt.review&&!attempt.wrong;
    put('first.'+id,ok);
    const prev=get('run')||{},count=ok?(Number.isInteger(prev.count)?prev.count:0)+1:0;
    put('run',{count,best:Math.max(count,Number.isInteger(prev.best)?prev.best:0)});
  }
  function paint(){
    const id=current.id,g=guides.get(id),a=attempt,ok=correct(id,a);
    const helped=a.review||a.hint||a.method;
    const extra=typeof id!=='number';
    note.textContent=(extra?'Авторская тренировка без зачёта. ':'')+
      (a.familiar?'Знакомое условие. Без нового зачёта.':helped?'С помощью.':a.wrong?'Исправление ошибки.':'Реши самостоятельно.');
    if(input.value!==a.draft)input.value=a.draft;
    input.readOnly=ok;check.disabled=ok;el('resetBtn').disabled=ok;
    hint.disabled=a.hint||ok||a.review;
    hint.textContent='Подсказка';
    if(mode&&mode.value==='standard'&&!a.checked&&!a.wrong&&!helped){
      hint.disabled=true;hint.textContent='После попытки';
    }
    method.hidden=!a.wrong&&!a.hint;
    method.disabled=a.method||ok||a.review;
    if(a.wrong&&!a.hint)hint.textContent='Первый шаг';
    list.replaceChildren();
    const val=parse(a.draft);
    const direct=!ok&&a.wrong&&a.checked&&val!==g.trap&&Math.abs(val-g.answer)>=1e-8;
    hint.hidden=direct&&!a.hint;
    for(const text of [a.hint&&!direct&&g.step,a.method&&g.method]){
      if(text){const li=document.createElement('li');li.textContent=text;list.append(li);}
    }
    list.hidden=!list.childElementCount;
    result.hidden=!a.checked&&!a.review;
    const feedback=ok?(a.review?'Верно после разбора.':helped?'Верно с помощью.':a.wrong?'Ошибка исправлена.':
      a.familiar?'Верно на знакомом условии.':extra?'Верно. Тренировка без зачёта.':'Верно с первой попытки.'):
      a.checked?(val===g.trap?g.diagnosis:Math.abs(val-g.answer)<1e-8?'Проверь последние цифры. Здесь нужен точный ответ без округления.':g.step):'';
    el('resultLine').textContent=feedback;
    el('userAnswerText').parentElement.hidden=!a.checked;
    el('userAnswerText').textContent=a.checked?a.draft:'';
    el('correctAnswerText').parentElement.hidden=!ok&&!a.review;
    el('correctAnswerText').textContent=ok||a.review?n(g.answer):'';
    solve.hidden=!a.wrong&&!ok;solve.disabled=a.review||a.after;
    similar.hidden=!a.wrong&&!ok&&!a.review;
    solution.hidden=!a.review&&!a.after;
    steps.replaceChildren();
    if(a.review||a.after){
      for(const text of [g.solution,'Ответ — '+n(g.answer)+'.']){
        const li=document.createElement('li');li.textContent=text;steps.append(li);
      }
    }
  }
  function start(id,restore=false){
    current=tasks.get(id);
    const old=read(id);
    const repeat=!!old&&(restore?get('position')?.repeat===true:correct(id,old)||old.review);
    if(repeat){
      const previous=read(id,true);
      if(!restore&&previous&&correct(id,previous))put('repeat.'+id,blank(true));
      attempt=read(id,true)||blank(true);
    }else attempt=old||blank();
    if(filter&&filter.value&&filter.value!==current.topic)filter.value='';
    put('position',{id,repeat:attempt.familiar,topic:filter?.value||'',mode:mode?.value||'basic'});
    const title=el('taskTopic')||el('taskTypePill'),subtitle=el('taskSubtype')||el('taskModePill');
    title.textContent=current.topic;
    subtitle.textContent=typeof id==='number'?'Задача '+id:'Дополнительная задача';
    el('taskText').textContent=current.text;
    const picture=[7,8].includes(id)?'snake':[9,10].includes(id)?'tables':[25,26].includes(id)?'logs':'';
    caption.hidden=true;image.hidden=!picture;
    if(picture){image.alt=pictures[picture];image.src='../assets/task14/'+picture+'.jpeg';}
    else{image.removeAttribute('src');image.alt='';}
    save();paint();stats();
    if(!restore)note.focus({preventScroll:!old&&document.activeElement===document.body});
  }
  function next(){
    const all=Array.from(tasks.values()).filter(t=>typeof t.id==='number'&&t.id!==current?.id&&
      (!filter?.value||t.topic===filter.value));
    const unseen=all.filter(t=>!read(t.id));
    const unsolved=all.filter(t=>!correct(t.id,read(t.id)||blank()));
    const pool=unseen.length?unseen:unsolved.length?unsolved:all;
    start(pool[Math.floor(Math.random()*pool.length)].id);
  }
  function checkNow(){
    if(!current||correct(current.id,attempt))return;
    const raw=input.value.trim();
    if(!raw||!Number.isFinite(parse(raw))){
      result.hidden=false;
      el('resultLine').textContent=raw?'Введи одно число или дробь с ненулевым знаменателем.':'Сначала введи ответ. Пустое поле не считается попыткой.';
      input.focus();return;
    }
    attempt.draft=input.value;attempt.checked=true;
    if(!correct(current.id,attempt))attempt.wrong=true;
    save();recordFirst();paint();stats();
    if(correct(current.id,attempt))similar.focus();else input.focus();
  }
  function edit(){
    if(!current||correct(current.id,attempt))return;
    attempt.draft=input.value;attempt.checked=false;
    save();paint();
  }
  function disclose(flag){
    if(!current||flag==='review'&&!attempt.wrong&&!correct(current.id,attempt))return;
    if(!correct(current.id,attempt))attempt[flag]=true;
    else if(flag==='review'){
      // Reading a worked solution after a finished attempt cannot change its outcome.
      attempt.after=true;
    }
    save();paint();
    (flag==='review'?solution:list).focus();
  }
  async function boot(){
    input.disabled=check.disabled=hint.disabled=el('newTaskBtn').disabled=true;
    similar.hidden=solve.hidden=method.hidden=solution.hidden=result.hidden=true;
    const response=await fetch('../data/task14-progressions-2022-2025.json');
    if(!response.ok)throw Error('Bank unavailable');
    const bank=(await response.json()).tasks;
    for(const t of bank){
      if(!guides.has(t.id)||!exact(t.answer.canonical,guides.get(t.id).answer))throw Error('Unexpected answer '+t.id);
      tasks.set(t.id,t);
    }
    for(const [id,parent,text] of extras)tasks.set(id,{id,text,topic:tasks.get(parent).topic});
    if(tasks.size!==guides.size)throw Error('Incomplete bank');
    const pos=get('position');
    if(filter){
      mode.parentElement.append(node('small','modeHelp','В режиме «Стандарт» подсказка доступна после первой попытки.'));
      filter.add(new Option('Все темы',''));
      for(const topic of new Set(bank.map(t=>t.topic)))filter.add(new Option(topic,topic));
      filter.value=pos?.topic||'';
      if(filter.selectedIndex<0)filter.value='';
      filter.onchange=next;
      mode.value=pos?.mode==='standard'?'standard':'basic';
      mode.onchange=()=>{put('position',{id:current.id,repeat:attempt.familiar,topic:filter.value,mode:mode.value});paint();};
      document.querySelector('.stats-card h2').textContent='Первая попытка без помощи';
    }
    input.disabled=check.disabled=el('newTaskBtn').disabled=false;
    input.oninput=edit;
    input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();checkNow();}};
    check.onclick=checkNow;hint.onclick=()=>disclose('hint');method.onclick=()=>disclose('method');
    solve.onclick=()=>disclose('review');similar.onclick=()=>start(peers.get(current.id));
    el('resetBtn').onclick=()=>{input.value='';edit();input.focus();};
    el('newTaskBtn').onclick=next;
    if(tasks.has(pos?.id))start(pos.id,true);else next();
  }
  boot().catch(()=>{
    el('taskText').textContent='Не удалось открыть задания. Обнови страницу, чтобы повторить загрузку.';
    input.disabled=check.disabled=hint.disabled=el('newTaskBtn').disabled=true;
  });
})();
