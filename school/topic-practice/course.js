(function () {
  'use strict';
  const senior=document.body.dataset.edition==='nikolsky11';
  const books=senior?window.MathExamNikolsky:window.MathExamMerzlyak;
  const author=senior?'Никольский':'Мерзляк';
  const path=senior?'/school/nikolsky11/':'/school/merzlyak/';
  const $=s=>document.querySelector(s);
  const esc=value=>String(value).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  const key=senior?'mathexam.nikolsky11.2022.v1.':'mathexam.merzlyak.2022.v1.';
  const memory=new Map();
  const filters=new Map();
  // The choice belongs to this browser tab. A shared URL must open its topic.
  try {if(senior && sessionStorage.getItem(key+'basic')==='1')filters.set('basic',true);}catch {}
  function basicOnly(on) {
    filters.set('basic',on);
    try {sessionStorage.setItem(key+'basic',on?'1':'0');}catch {}
  }
  const inTrack=t=>!senior||!filters.get('basic')||!t.code.endsWith('*');
  const link=(g,n)=>senior?(n?'#u'+books[11].topics[n-1].code.replace('*',''):'#contents'):'#g'+g+(n?'/p'+n:'');
  const code=t=>senior?t.code:'§ '+t.n;
  const tag=n=>code(book.topics[n-1]);
  const course=g=>(g<=6?'Математика':'Алгебра')+' · '+g+' класс';
  let g, book, section, previous;
  function offline() {
    $('#storage-note').textContent='Сохранение отключено в браузере. Можно заниматься до закрытия этой страницы.';
  }
  function read(k) {
    if(memory.has(k))return memory.get(k);
    try {return JSON.parse(localStorage.getItem(key+k));}
    catch {offline();return memory.get(k);}
  }
  function write(k,value) {
    try {localStorage.setItem(key+k, JSON.stringify(value));memory.delete(k);}
    catch {memory.set(k,typeof value==='object'?{...value}:value);offline();}
  }
  function record(n) {
    const data=read(g+'.'+n);
    // solved can never increase just by revisiting a page. Keep the first
    // transfer attempt separate from subsequent practice on the same question.
    return {
      round:Number.isSafeInteger(data?.round)&&data.round>=0?data.round:0,
      solved:Number.isInteger(data?.solved) && data.solved>=0 && data.solved<=3?data.solved:0,
      help: data?.help===true, error:data?.error===true,
      first:['clean','help','error'].includes(data?.first)?data.first:null,
      done:data?.done===true
    };
  }
  const norm=s=>s.toLowerCase().replaceAll('ё','е').trim();
  const matches=(t,q)=>{
    if(!q)return true;
    const p=q.match(/^(?:с|стр|страница)\.?\s*(\d+)$/);
    if(p) {
      // Use the nearest starting page, explicitly labelled in results.
      const closest=book.topics.filter(x=>x.page<=Number(p[1])).pop();
      return Number(p[1])<=({5:264,6:290,7:226,8:202,9:251,11:409})[g] && closest===t;
    }
    const num=q.match(/^(?:(?:§|параграф|п\.)\s*)?(\d+)$/);
    if(num)return (senior?t.chapter:t.n)===Number(num[1]);
    if(senior && /^(?:п(?:ункт|\.)?\s*)?\d+\.\d+\*?$/.test(q))return t.code.replace('*','')===q.replace(/^п(?:ункт|\.)?\s*/,'').replace('*','');
    const str=norm(t.title+' '+t.idea).replaceAll('%',' процент ');
    return q.split(/\s+/).every(w=>str.includes(w.replace(/^процент[а-я]*$|^%$/,'процент')));
  };
  const status=t=>t.solved===3?'Готово':t.solved?'Шаг '+(t.solved+1):t.done?'Повторение':'';
  function gradeMenu() {
    if(senior)return '<nav class="grades line" aria-label="Курсы Никольского"><span>Класс</span><a href="../nikolsky10/" aria-label="10 класс">10</a><a aria-label="11 класс" href="#contents" aria-current="page">11</a></nav>';
    return '<nav class="grades line" aria-label="Выбери класс"><span>Класс</span>'+
      [5,6,7,8,9].map(i=>'<a aria-label="'+i+' класс" '+(g===i?'aria-current="page"':'')+' href="'+link(i)+'">'+i+'</a>').join('')+'</nav>';
  }
  function resourceLinks() {
    const anchors={
      11:[['/school/nikolsky10/','Никольский, 10 класс'],['/school/nelin/?grade=11','Нелин и Лазарев, 11 класс'],['/ege-profil/','Профильный ЕГЭ']],
      5:[['/trainers/prosto-procenty-6.html','Проценты с нуля'],['/courses/vilenkin-5/','Виленкин, 5 класс']],
      6:[['/learning/grade6-percent-proportions/index.html','Проценты через пропорцию'],['/trainers/vilenkin6-proportion/','Отношения и пропорции']],
      7:[['/school/makarychev7/','Алгебра по Макарычеву'],['/geometry-merzlyak/','Геометрия по Мерзляку']],
      8:[['/school/#book/source-64','Тренажёры к параграфам'],['/trainers/merzlyak8-2022/','Пять работ для самопроверки'],['/geometry-merzlyak/','Геометрия по Мерзляку']],
      9:[['/trainers/merzlyak9-2014/','Алгебра, издание 2014 года'],['/geometry-merzlyak/','Геометрия по Мерзляку']]
    };
    return '<nav class="related line" aria-label="Ещё по предмету">'+anchors[g].map(([url,label])=>'<a href="'+url+'">'+label+' ↗</a>').join('')+'</nav>';
  }
  function shelf(restore) {
    document.title=course(g)+' · '+author+' | MathExam';
    const topics=book.topics;
    const info=topics.map(t=>record(t.n));
    const done=info.filter(t=>t.done).length;
    function resume() {
      const track=topics.filter(inTrack);
      const last=track.find(t=>t.n===read('last.'+g));
      const next=last&&info[last.n-1].solved<3?last:
        track.find(t=>t.n>(last?.n||0)&&!info[t.n-1].done)||track.find(t=>!info[t.n-1].done)||last||track[0];
      const title=track.every(t=>info[t.n-1].done)?'Повторить':last?'Продолжить':'Начать';
      $('#start').href=link(g,next.n);
      $('#start').textContent=title+' с '+tag(next.n)+' →';
    }
    $('#view').innerHTML=gradeMenu()+
      '<div class="hero"><section><p class="overline">'+(senior?'Никольский · Потапов · Решетников · Шевкин':'Мерзляк · Полонский · Якир')+'</p><h1 tabindex="-1">'+course(g)+'</h1>'+
      '<p class="lede">Реши задачу по шагам, затем попробуй самостоятельно на новом примере.</p>'+
      '<div class="line"><a class="primary" id="start"></a>'+
      '<a href="#topics" id="jump">К оглавлению</a></div>'+
      '<div class="meter"><span>Пройдено тем на этом устройстве</span><b>'+done+' из '+topics.length+'</b></div>'+
      '<progress value="'+done+'" max="'+topics.length+'" aria-label="Пройдено тем"></progress></section>'+
      '<aside id="lab" aria-label="Попробуй на модели"></aside></div>'+
      '<section id="topics"><div class="toolbar"><div><h2>Оглавление</h2><p>Издание 2022 года · '+(senior?'звёздочкой отмечено углубление':'страницы начала параграфов')+'</p></div>'+
      '<label class="find"><span>Найти тему, параграф или страницу</span>'+
      '<input type="search" id="find" placeholder="'+(senior?'Например, 5.10 или § 6':'Например, § 5 или стр. 26')+'"  maxlength="75" autocomplete="off" class="ym-disable-keys"></label></div>'+
      ''+(senior?'<label class="basic"><input type="checkbox" id="basic"> Только базовые пункты</label>':'')+'<div id="results"></div></section>'+resourceLinks();
    window.topicExperiment?.($('#lab'),g);
    const find=$('#find');
    find.value=filters.get(g)||'';
    function show() {
      const q=norm(find.value);
      filters.set(g,find.value);
      const basic=$('#basic')?.checked;
      const chosen=topics.filter(t=>matches(t,q)&&(!basic||!t.code.endsWith('*')));
      const byChapter=book.chapters.map((chapter,i)=>{
        const rows=chosen.filter(t=>t.chapter===i+1);
        if(!rows.length)return '';
        return '<section class="chapter"><h3>'+esc(chapter)+'</h3>'+rows.map(t=>{
          const r=info[t.n-1];
          return '<a id="p'+t.n+'" href="'+link(g,t.n)+'" class="entry'+(r.done?' complete':'')+'">'+
            '<span class="para">'+code(t)+'</span><span>'+esc(t.title)+'</span>'+
            '<small>'+status(r)+'</small><span class="page">с. '+t.page+'</span><span aria-hidden="true">→</span></a>';
        }).join('')+'</section>';
      }).join('');
      const found=chosen.length?(/^(с|стр|страница)\.?\s*\d+$/.test(q)?'Ближайшее начало темы':'Найдено тем — '+chosen.length):'Попробуй другое слово, номер § или страницу.';
      $('#results').innerHTML=(q||basic?'<div class="line notice"><span role="status">'+found+'</span><button class="text" id="all">Сбросить поиск</button></div>':'')+byChapter;
      if(q||basic)$('#all').onclick=()=>{find.value='';if(senior){$('#basic').checked=false;basicOnly(false);resume();}show();find.focus();};
    }
    find.oninput=show;
    if(senior) {
      $('#basic').checked=filters.get('basic')||false;
      $('#basic').onchange=()=>{basicOnly($('#basic').checked);resume();show();};
    }
    resume();show();
    $('#jump').onclick=e=>{e.preventDefault();find.focus();$('#topics').scrollIntoView();};
    if(restore && $('#p'+restore)) {
      const target=$('#p'+restore);
      target.focus({preventScroll:true});
      target.scrollIntoView({block:'center'});
    }
  }
  function parse(raw) {
    const s=raw.trim().replace(/−/g,'-').replace(/,/g,'.').replace(/⁄/g,'/');
    if(/^[+-]?\d{1,3}(?:[ \u00a0\u202f]\d{3})+$/.test(s))return Number(s.replace(/\s/g,''));
    const decimal=s.match(/^([+-]?)(\d+(?:\.\d*)?|\.\d+)$/);
    if(decimal)return Number(s);
    const frac=s.match(/^([+-]?)(?:(\d+)\s+)?(\d+)\s*\/\s*(\d+)$/);
    if(frac && Number(frac[4]))return (frac[1]==='-'?-1:1)*(Number(frac[2]||0)+Number(frac[3])/Number(frac[4]));
    return NaN;
  }
  function same(x,y) {
    return Number.isFinite(x) && Math.abs(x-y)<=Number.EPSILON*8*Math.abs(y);
  }
  // Recognise intermediate results only in the question where they have that meaning.
  const intermediate={
    '5.29.2':[[9,'Столько седьмых в дробных частях. Сколько целых метров можно составить из них?']],
    '6.10.0':[[3,'Это четверть кувшина в двенадцатых. Сколько ещё двенадцатых занимает шестая часть?'],[5/12,'Доля найдена. Сколько в ней отдельных двенадцатых?']],
    '6.10.2':[[21,'Это длина до разреза в двадцать четвёртых. Сколько таких долей отрезали?'],[13/24,'Длина в метрах найдена. Укажи число долей по 1/24 м.']],
    '6.21.1':[[0.25,'Доля найдена. Как записать её в процентах, если единица — это 100%?'],[600,'Это экономия в рублях. Какая из двух цен соответствует 100%?']],
    '6.21.2':[[5,'На столько человек вырос кружок. Какую часть прежней группы составляет эта прибавка?'],[0.2,'Это доля прироста. Сколько сотых в этой доле?'],[1.2,'Таково отношение нового числа участников к прежнему. Выдели только прирост и вырази его в процентах.']],
    '8.18.1':[[6,'Это высота B. Найди её абсциссу, затем сравни с абсциссой A.']],
    '8.20.0':[[-25,'Сверь порядок вычитания. Какое из чисел нужно записать первым в выражении b² − 4ac?'],[49,'Это квадрат коэффициента при x. Какое произведение осталось вычесть?']],
    '9.7.0':[[3,'Это знаменатель. Какое число надо разделить на него?']],
    '9.7.1':[[6,'Знаменатель при второй подстановке найден. Что стоит над чертой?']],
    '9.7.2':[[-3,'Это выход функции. В какой части дроби находится неизвестный вход?']],
    '11.4.1.1':[[7,'Это мгновенная скорость. На сколько больше неё средняя скорость?']]
  };
  function diagnose(t,i,value,previous) {
    const [,answer,hint,,wrong,reaction]=t.steps[i];
    const patterns=intermediate[g+'.'+(t.code||t.n)+'.'+i]||[];
    const matched=patterns.find(([x])=>same(value,x));
    if(previous!==null && same(value,previous)){
      const prompt=same(value,wrong)||matched?hint:'Подчеркни, какую величину нужно найти. Что обозначает число в последней строке?';
      return 'Снова получилось то же число. Запиши в тетради действие перед ответом. '+prompt;
    }
    if(same(value,wrong))return reaction;
    if(matched)return matched[1];
    if(answer!==0 && same(value,-answer))return 'Модуль верный. От чего зависит знак результата в твоей записи?';
    if(answer!==0 && [10,100].some(k=>same(value*k,answer)||same(value,answer*k)))
      return 'Проверь разряд числа. Во сколько раз должен измениться результат? '+hint;
    return 'Сверь свой ход с условием. '+hint;
  }
  // An optional new problem has its own check. It cannot change the first
  // result, confer course credit or set an automatic grade for reasoning.
  const followUps={
    '5.29':['В коробке несколько целых лент и ещё 2/5 м. Длина целой ленты 1 м. Из всех лент и остатка получили 32 куска по 1/5 м. Сколько целых лент было в коробке?',6,
      'Какие кусочки получились из короткой ленты?', 'Отложи две пятых. Из 30 пятых получаются шесть целых метров.'],
    '6.10':['Из полного бака взяли 1/3 первоначального объёма. Затем взяли ещё немного. В баке осталось 3/8 первоначального объёма. Какую часть полного бака взяли во второй раз?',7/24,
      'Какую часть вместе занимают первая порция и остаток?', 'На вторую порцию приходится 1 − 1/3 − 3/8 = (24 − 8 − 9)/24 = 7/24 объёма бака.'],
    '6.21':['После снижения цены на 20% рюкзак стоит 960 ₽. Сколько рублей нужно прибавить к новой цене, чтобы вернуть прежнюю?',240,
      'Какому проценту старой цены соответствуют 960 ₽?', '960 ₽ — это 80%. Прежняя цена равна 960 : 0,8 = 1200 ₽. Прибавить нужно 1200 − 960 = 240 ₽.'],
    '7.23':['Прямая проходит через точки (−2, 5) и (4, −4). Чему равно изменение y с учётом знака, если x увеличить на 4?',-6,
      'Сравни изменение x между данными точками с новым шагом.', 'На шаге 6 значение y уменьшается на 9. Шаг 4 составляет две трети от 6, поэтому изменение равно −6.'],
    '8.18':['На графике y = √x отмечены точки с целым x и высотой 3 < y ≤ 4. Чему равна сумма наименьшего и наибольшего x среди этих точек?',26,
      'Какой конец промежутка включён?', 'Получаем 9 < x ≤ 16. Крайние целые значения 10 и 16. Их сумма равна 26.'],
    '8.20':['При каком значении c уравнение x² − 6x + c = 0 имеет ровно один действительный корень?',9,
      'Что известно о дискриминанте при одном корне?', '36 − 4c = 0, поэтому c = 9. Получается (x − 3)² = 0.'],
    '9.7':['Функцию h(x) = 12/(x + 1) применили два раза подряд и получили 4. С какого числа начали?',5,
      'Обозначь промежуточный результат буквой и восстанови его по последнему выходу.', 'Для выхода 4 нужен знаменатель 3, значит, промежуточное число равно 2. Чтобы получить 2, нужен знаменатель 6. Начали с 5.'],
    '11.4.1':['Приращение пути за h секунд от выбранного момента равно 6h + 2h² метров. За сколько секунд от этого момента средняя скорость превысит мгновенную скорость в начале промежутка на 0,8 м/с? Укажи длину промежутка.',0.4,
      'Какая величина стремится к мгновенной скорости при h → 0?', 'При h ≠ 0 отношение равно 6 + 2h. Его предел равен 6. Превышение равно 2h, поэтому 2h = 0,8 и h = 0,4 с.']
  };
  // Match a value, never assume how the pupil obtained it. On a repeated
  // result give a different way to check the work, without supplying the answer.
  const reviewChecks={
    '5.29':[
      [30,'Столько кусочков дали целые ленты. Сколько таких кусочков в одном метре?'],
      [32/5,'Это длина всех лент в метрах. Какая её часть приходится на остаток?'],
      'Нарисуй 32 отметки. Отложи две для короткой ленты. Сколько полных групп по пять осталось?'],
    '6.10':[
      [17/24,'Это первая порция вместе с остатком. Какой части бака недостаёт до целого?'],
      [5/8,'Столько взяли за оба раза. Как выделить вторую порцию?'],
      'Сложи свой ответ, первую порцию и остаток. Должен получиться полный бак. Сравни в двадцать четвёртых.'],
    '6.21':[
      [1200,'Это прежняя цена. Сколько рублей отделяют её от цены после снижения?'],
      [192,'Это 20% от новой цены. От какой цены считали скидку?'],
      'Прибавь свой ответ к 960 и снизь получившуюся цену на 20%. Вернулись ли исходные 960 рублей?'],
    '7.23':[
      [-9,'Так изменился y между данными точками. На сколько между ними изменился x?'],
      [-3/2,'Так меняется y за единичный шаг по x. Сколько таких шагов в вопросе?'],
      'Увеличь x на 12. Сравни два шага по 6 и три шага по 4. Совпадает ли итоговое изменение y?'],
    '8.18':[
      [25,'Проверь, подходит ли точка с x = 9. Допускает ли нижняя граница равенство?'],
      [16,'Это наибольшая подходящая абсцисса. Какую абсциссу к ней нужно прибавить?'],
      'Отметь на оси квадраты обеих границ. Выбери для каждой точки пустой или закрашенный кружок и укажи крайние целые внутри промежутка.'],
    '8.20':[
      [3,'При таком ответе проверь, различаешь ли ты корень x и коэффициент c. Что требуется найти?'],
      [36,'Это квадрат коэффициента при x. Что ещё входит в дискриминант?'],
      'Раскрой скобки в (x − 3)². Сравни постоянное слагаемое с неизвестным коэффициентом уравнения.'],
    '9.7':[
      [2,'Это число даёт 4 за один шаг. Как получить само это число?'],
      [6,'Если это знаменатель, где находится вход функции? Сверь два последовательных выхода.'],
      'Начни со своего числа. Прибавь единицу и раздели 12 на сумму. Повтори эти два действия с результатом. Какой выход получился после второго шага?'],
    '11.4.1':[
      [6,'Это мгновенная скорость в начале. В каких единицах нужно дать ответ?'],
      [6.8,'Это нужная средняя скорость. На каком промежутке она достигается?'],
      'Раздели приращение пути на h при h > 0. Вычти предел полученного отношения при h → 0. При каком h разность равна 0,8?']
  };
  function reviewTask(t){
    const code=g+'.'+(t.code||t.n);
    const variant=followUps[code];
    if(!variant)return;
    const [question,answer,hint,why]=variant;
    const box=document.createElement('details');
    box.className='solved';box.id='follow-up';
    box.innerHTML='<summary>Новая задача на повторение через 2–3 дня</summary><p>'+esc(question)+'</p>'+
      '<p>Запиши первый ход в тетради и объясни свой выбор. Здесь проверяется только число, без изменения результата урока.</p>'+
      '<form><label for="review-number">Ответ</label><div class="response"><input id="review-number" class="ym-disable-keys ym-hide-content" autocomplete="off" maxlength="40" required>'+
      '<button class="primary" type="submit">Проверить</button></div></form><p role="status"></p>';
    const form=box.querySelector('form'), out=box.querySelector('[role=status]'), input=box.querySelector('input');
    let previousWrong=null;
    form.onsubmit=e=>{
      e.preventDefault();
      const value=parse(input.value);
      if(!Number.isFinite(value)){out.textContent='Введи одно число или дробь с ненулевым знаменателем.';return;}
      if(!same(value,answer)){
        const [one,two,check]=reviewChecks[code];
        const match=[one,two].find(([x])=>same(value,x));
        const repeat=previousWrong!==null&&same(value,previousWrong);
        out.textContent=repeat?check:match?match[1]:previousWrong!==null?check:hint;
        previousWrong=value;
        input.select();return;
      }
      out.textContent=(previousWrong!==null?'После исправления ответ верный. ':'Число верное. ')+why;
      form.hidden=true;box.querySelector('summary').focus();
    };
    $('#work .finish').before(box);
  }
  function teacher(t) {
    const buttons='<button class="text" id="copy">Скопировать ссылку</button><button class="text" id="print">Лист для печати</button><a class="teacher-tools" href="/pedagogam/#materialy">Материалы для учителя →</a>';
    $('#share').innerHTML='<div class="line">'+buttons+'</div><div role="status" id="copied"></div>';
    $('#copy').onclick=async()=>{
      const url=new URL(path+link(g,t.n),location.origin).href;
      const out=$('#copied');
      try {await navigator.clipboard.writeText(url);out.textContent='Ссылка на тему '+code(t)+' скопирована. В ней нет ответов и прогресса.';}
      catch {
        const input=document.createElement('input');
        input.value=url;input.readOnly=true;input.setAttribute('aria-label','Ссылка на этот параграф');
        out.replaceChildren('Выделите и скопируйте адрес ',input);input.focus();input.select();
      }
    };
    $('#worksheet').innerHTML='<p>MathExam · '+course(g)+' · '+author+', 2022 · с. '+t.page+'</p><h1>'+code(t)+'. '+esc(t.title)+'</h1>'+
      '<p>Имя ___________________________________ &nbsp; Дата ___________</p>'+
      t.steps.map(([prompt],i)=>'<section><h2>'+['Первый шаг','Заверши решение','Реши самостоятельно'][i]+'</h2><p>'+esc(prompt)+'</p><div class="lines"></div></section>').join('');
    $('#print').onclick=()=>window.print();
  }
  function lesson(t) {
    document.title=code(t)+'. '+t.title+' · '+course(g)+' | MathExam';
    if(!inTrack(t))basicOnly(false);
    const track=book.topics.filter(inTrack);
    const previousTopic=track.filter(x=>x.n<t.n).pop()?.n;
    const nextTopic=track.find(x=>x.n>t.n)?.n;
    const state=record(t.n);
    // A stale tab can never reset a later step or erase the first result.
    const persist=()=>{
      const prior=record(t.n);
      if(prior.round>state.round || (prior.round===state.round && prior.solved>state.solved))return;
      if(prior.round===state.round && prior.solved===state.solved){
        state.help=state.help||prior.help;
        state.error=state.error||prior.error;
      }
      state.done=prior.done||state.done;
      state.first=prior.first||state.first;
      write(g+'.'+t.n,state);
      write('last.'+g,t.n);write('grade',g);
    };
    write('last.'+g,t.n);write('grade',g);
    $('#view').innerHTML='<nav class="crumbs line" aria-label="Путь к теме"><a href="'+link(g)+'">← '+course(g)+'</a><span>'+author+' · с. '+t.page+'</span></nav>'+
      '<h1 class="topic-title" tabindex="-1">'+code(t)+'. '+esc(t.title)+'</h1>'+
      '<div class="practice"><div><section class="card" id="work" aria-label="Практика"></section>'+
      '<nav class="neighbors line" aria-label="Соседние параграфы">'+
      (previousTopic?'<a href="'+link(g,previousTopic)+'">← '+tag(previousTopic)+'</a>':'')+
      '<a href="'+link(g)+'">Оглавление</a>'+
      (nextTopic?'<a href="'+link(g,nextTopic)+'">'+tag(nextTopic)+' →</a>':'')+'</nav></div>'+
      '<aside><details id="idea"><summary>Вспомнить правило</summary><p>'+esc(t.idea)+'</p></details>'+
      '<div id="lab"></div><section class="share"><h2>Для занятия</h2><div id="share"></div></section></aside></div>';
    teacher(t);
    window.topicExperiment?.($('#lab'),g,t.n);
    $('#idea').ontoggle=()=>{
      if($('#idea').open && state.solved<3) {state.help=true;persist();}
    };
    function progress(i) {
      return '<ol class="steps">'+['Начало','Решение','Проверка'].map((name,j)=>
        '<li'+(i===j?' aria-current="step"':'')+' class="'+(state.solved>j?'passed':'')+'"><b>'+(state.solved>j?'✓':j+1)+'</b>'+name+'</li>').join('')+'</ol>';
    }
    function completed(count) {
      return t.steps.slice(0,count).map((s,j)=>'<details class="solved" '+(j===count-1 && j===0 && count===1?'open':'')+'>'+
        '<summary>Шаг '+(j+1)+' · разбор</summary><p>'+esc(s[0])+'</p><p>'+esc(s[3])+'</p></details>').join('');
    }
    function finish() {
      const next=nextTopic;
      const first=state.first==='clean'?'При первом прохождении самостоятельная задача получилась сразу, без подсказки.':
        state.first==='help'?'При первой проверке помогла подсказка. Объясни решение своими словами.':
        'В первой проверке удалось исправить ошибку. Сравни первый ход с разбором.';
      $('#work').innerHTML=progress(3)+'<h2 tabindex="-1">Все три шага пройдены</h2><p>'+first+'</p>'+
        completed(3)+'<div class="line finish"><a class="primary" href="'+link(g,next)+'">'+
        (next?'Перейти к '+tag(next)+' →':'Вернуться к темам')+'</a><button class="text" id="repeat">Повторить те же задания</button></div>';
      reviewTask(t);
      $('#repeat').onclick=()=>{state.round++;state.solved=0;state.help=false;state.error=false;persist();draw(true);};
    }
    function draw(focus=false) {
      const i=state.solved;
      if(i===3){finish();if(focus)$('#work h2').focus();return;}
      const [q,answer,hint,explain]=t.steps[i];
      $('#work').innerHTML=progress(i)+completed(i)+
        '<h2 tabindex="-1">'+['С чего начать','Доведи решение до конца','Попробуй самостоятельно'][i]+'</h2>'+
        '<p id="question">'+esc(q)+'</p><form novalidate><label for="answer">Ответ</label>'+
        '<div class="response"><input id="answer" name="answer" type="text" inputmode="text" class="ym-disable-keys ym-hide-content" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="40" aria-describedby="question format feedback">'+
        '<button class="primary" type="submit">Проверить</button></div>'+
        '<small id="format">Подойдут целые числа, десятичные и обычные дроби.</small></form>'+
        '<div id="feedback" role="status"></div><button class="text" id="hint" aria-controls="tip" aria-expanded="false">Подсказка</button><p id="tip" hidden></p>';
      const input=$('#answer'), feedback=$('#feedback');
      if(focus)$('#work h2').focus();
      $('#hint').onclick=()=>{
        const tip=$('#tip');
        tip.hidden=!tip.hidden;
        $('#hint').setAttribute('aria-expanded',String(!tip.hidden));
        $('#hint').textContent=tip.hidden?'Подсказка':'Скрыть подсказку';
        tip.textContent=hint;
        state.help=true;persist();
      };
      let previousWrong=null;
      const form=$('#work form');
      form.onsubmit=e=>{
        e.preventDefault();
        if(i!==state.solved)return;
        const value=parse(input.value);
        if(!Number.isFinite(value)) {
          feedback.textContent='Запиши одно число, например 0,5 или 1/2. Делить на ноль нельзя.';
          input.setAttribute('aria-invalid','true');input.focus();return;
        }
        if(!same(value,answer)) {
          state.error=true;persist();
          feedback.textContent=diagnose(t,i,value,previousWrong);
          previousWrong=value;
          input.setAttribute('aria-invalid','true');input.focus();input.select();return;
        }
        if(i===2 && !state.first) {
          const prior=record(t.n);
          state.first=prior.first || ((state.help||prior.help||$('#idea').open)?'help':(state.error||prior.error)?'error':'clean');
        }
        state.solved++;state.help=false;state.error=false;
        if(state.solved===3)state.done=true;
        persist();
        form.hidden=true;$('#hint').hidden=true;$('#tip').hidden=true;
        feedback.className='right';
        feedback.textContent='Верно! '+explain;
        const next=document.createElement('button');
        next.id='next';next.className='primary';
        next.textContent=['К решению →','К самостоятельной задаче →','Подвести итог →'][i];
        $('#work').append(next);
        next.onclick=()=>{if(i===1)$('#idea').open=false;draw(true);};
        next.focus();
      };
    }
    draw();
  }
  function route(initial) {
    const parts=location.hash.match(/^#g([5-9])(?:\/p([1-9]\d?))?$/);
    const saved=read('grade');
    g=senior?11:parts?Number(parts[1]):Number.isInteger(saved)&&saved>=5&&saved<=9?saved:5;
    book=books?.[g];
    if(!book) {
      $('#view').innerHTML=gradeMenu()+'<p>Не удалось открыть темы. Обнови страницу или выбери другой класс.</p>';
      return;
    }
    $('#library').href='/courses/#class-'+(senior?'10-11':g);
    section=senior?book.topics.find(t=>link(g,t.n)===location.hash):
      parts?.[2]?book.topics[Number(parts[2])-1]:null;
    const restore=previous?.grade===g&&previous.n&&!section?previous.n:0;
    if(section)lesson(section);
    else {$('#worksheet').replaceChildren();shelf(restore);}
    if(!restore||!$('#p'+restore)){
      window.scrollTo(0,0);
      if(!initial)($('#view h1')||$('#content')).focus({preventScroll:true});
    }
    previous={grade:g,n:section?.n};
  }
  $('.skip').onclick=e=>{e.preventDefault();$('#content').focus();};
  window.addEventListener('hashchange',()=>route(false));
  window.addEventListener('pageshow',e=>{if(e.persisted)route(true);});
  route(true);
})();
