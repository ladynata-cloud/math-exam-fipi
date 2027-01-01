/* Enhancements for the six existing chapter VII units. Course state,
   proofs, free constructions, export and guided steps still belong to lesson.js. */
(function(root){
  'use strict';
  const {para,tri,trap,model,svg,fmt}=AreaModel;
  const ids=[para,tri,trap], id=COURSE_CONFIG.unit.id, i=ids.indexOf(id);
  const title=['Параллелограмм','Треугольник','Трапеция'];
  const demo=new URLSearchParams(location.search).get('demo')==='1';
  const url=j=>ids[j]+'.html'+(demo?'?demo=1':'');
  const data=[
    {question:'Наклон сильнее. Площадь больше?',prompt:'Сдвинем верхнюю сторону вправо. Основание и высота те же. Что будет с площадью?',
     options:['Не изменится','Увеличится'],action:'Перенести часть',inputs:['Сдвиг','Высота'],
     compare:'Поставь сдвиг −3. Какую часть теперь нужно перенести? Затем измени только высоту.',
     write:'Какие два размера нужно сохранить, чтобы площадь осталась прежней?',
     explain:'Отрезанный треугольник точно заполняет место у противоположной стороны. Если сдвиг больше основания, раздели фигуру на узкие горизонтальные полосы и примени тот же приём к каждой.',
     start:{shift:2,height:4}, quick:'Наклон влево'},
    {question:'Высота снаружи. Что с площадью?',prompt:'Двигаем C параллельно AB. Как изменится площадь, когда C окажется левее A?',
     options:['Не изменится','Уменьшится'],action:'Повернуть копию',inputs:['Положение C'],
     compare:'Верни C внутрь полосы над AB. Затем совмести основание высоты с A. Что осталось прежним?',
     write:'Почему треугольник по-прежнему занимает половину параллелограмма?',
     explain:'Поверни копию на 180° вокруг середины AC. Две равные части образуют параллелограмм. Высота — расстояние от C до прямой AB. Основание высоты может лежать и на продолжении стороны.',
     start:{x:3},quick:'Высота снаружи'},
    {question:'Как сложить две трапеции?',prompt:'Копию повернём на 180° вокруг середины CD. Какой длины основание параллелограмма?',
     options:['Сумма AD и BC','Только большее основание'],action:'Повернуть копию',inputs:['Основание AD','Основание BC','Высота'],
     compare:'При одной высоте сравни три пары оснований AD и BC. Сначала 6 и 3, потом 3 и 6, затем 5 и 4. Что происходит с площадью?',
     write:'Откуда в формуле берётся сумма и почему её делят на два?',
     explain:'К AD присоединяется отрезок длины BC. Получен параллелограмм из двух равных трапеций. Другой способ — разделить одну трапецию диагональю AC. Оба треугольника имеют высоту h.',
     start:{a:6,b:3,height:4},quick:'Поменять основания'}
  ][i];
  const ranges=GeoInvestigations.controls[id];
  const chapter=AreaChapter(COURSE_CONFIG,demo);
  const point=chapter.first;
  let journal;
  const el=(html)=>{const slot=document.createElement('div');slot.innerHTML=html;return slot.firstElementChild};
  const get=(host,sel)=>host.querySelector(sel);
  function openStore(catalog,notify,unit){
    // No reads, writes, legacy events or history checkpoints during a presentation.
    if(!demo)return journal=GeoStore.open(catalog,message=>{
      // A problem updating the legacy journal must not mask a failed save.
      if(message.includes('старый журнал')&&!document.querySelector('#storage-notice').hidden)return;
      notify(message);
      protectLinks();
    },unit);
    return {get:()=>GeoStore.fresh(),put:(_,s)=>s,checkpoint(){},export:()=>({version:1,units:{}})};
  }
  function protectLinks(){
    if(demo||document.getElementById('storage-notice').hidden)return;
    for(const a of document.querySelectorAll('.as-topics a,.sidebar a,.as-next,.stage-footer a,.topbar a,.av-panel a[href*=".html"]')){
      a.target='_blank';a.rel='noopener';
    }
  }
  let frame=0, stopMotion=()=>{};
  // Keep the shared navigator accessible without obscuring answer buttons.
  function dockNavigator(){
    const host=document.getElementById('maxexam-public-assistant');
    if(!host?.shadowRoot)return;
    const style=document.createElement('style');
    style.textContent=`
      .launcher{position:static;display:flex;min-height:44px;height:44px;min-width:106px;width:auto;padding:5px 14px;border-radius:24px;box-shadow:none;justify-content:center}
      .launcher-label{position:static;width:auto;height:auto;clip-path:none;overflow:visible}
      .launcher-label strong{font-size:15px}
      .launcher-label>span{display:none}
      .launcher-mark{width:27px;height:27px;font-size:20px;border:none}
      @media(max-width:940px){.launcher{padding:5px 10px}.launcher-mark{display:none}}
    `;
    host.shadowRoot.append(style);
    document.querySelector('.toplinks').append(host);
  }
  // One fixed triangle and a second with a variable base. Keep this resettable
  // classroom challenge separate from the pupil's checked course exercises.
  function synthesis(){
    const block=el(`<details id="three" class="as-three">
      <summary>Финал § 2 · Три фигуры одним движением</summary>
      <div class="as-idea">
        <div class="as-board"><div class="as-measures">a = 6 см <span>h = 4 см</span></div>
          <div class="as-shape"></div><div class="as-caption"></div></div>
        <div class="as-goal">
          <div class="as-tag">Задача на весь параграф</div>
          <h2>Поймай 18 см²</h2>
          <p>Потяни белую точку или сдвинь ползунок. Найди фигуру площадью 18 см². Какая часть рисунка остаётся на месте?</p>
          <label>Верхняя сторона <output></output>
            <input type="range" min="0" max="6" step=".5" value="6" aria-label="Длина верхней стороны в сантиметрах"></label>
          <div class="as-actions"><button type="button" class="primary">Проверить площадь</button>
            <button type="button" class="as-retry">Сначала</button></div>
          <div role="status" class="as-result"></div>
        </div>
      </div>
      <a class="as-clean" target="_blank" rel="noopener" href="${id}.html?demo=1#three">Показать классу с начала →</a>
    </details>`);
    document.querySelector('.sidebar').before(block);
    const q=s=>get(block,s), slider=q('input'), verdict=q('.as-result');
    function draw(check=false){
      const b=Number(slider.value), m=model(trap,{a:6,b,height:4},0);
      const points=(...list)=>list.map(([x,y])=>[68+44*x,224-44*y].join(',')).join(' ');
      const name=b===0?'Треугольник':b===6?'Параллелограмм':'Трапеция';
      const alt=name+', нижняя сторона 6 см, высота 4 см'+(b?', верхняя сторона '+fmt(b)+' см':'');
      q('output').textContent=fmt(b)+' см';
      q('.as-caption').textContent=name+(b===0?' · осталась одна часть':b===6?' · основания равны':' · основания разные');
      q('.as-shape').innerHTML=`<svg class="research-svg" role="img" aria-label="${alt}" viewBox="0 0 440 272">
        <defs><pattern id="threeGrid" width="44" height="44" x="68" y="48" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.8" fill="#709895"/></pattern>
          <pattern id="threeStripe" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(32)"><rect width="10" height="10" fill="#ffdf91"/><path d="M1 0V10" stroke="#c79b50"/></pattern></defs>
        <rect width="440" height="272" fill="url(#threeGrid)"/>
        <g stroke-width="2.6" stroke-linejoin="round" fill="none">
          <path d="M20 48H420M20 224H420" stroke="#83afa9" stroke-dasharray="5 6"/>
          <polygon points="${points(m.A,m.B,m.D)}" fill="#62d7c3" stroke="#fff"/>
          ${b?`<polygon points="${points(m.B,m.C,m.D)}" fill="url(#threeStripe)" stroke="#ffdf91"/>
            <path d="M112 48L332 224" stroke="#102f3d"/><path d="M112 61h12V48" stroke="#102f3d"/>`:''}
          <path d="M112 48V224" stroke="#102f3d" stroke-dasharray="6 5"/><path d="M112 211h13v13" stroke="#102f3d"/>
          ${b===5?'<path d="M319 48v13h13M319 224v-13h13" stroke="#102f3d"/>':''}
          <circle cx="${112+44*b}" cy="48" r="10" stroke="#102f3d" fill="#fff"/><circle class="as-handle" cx="${112+44*b}" cy="48" r="38" fill="transparent"/>
        </g><g font-family="Georgia,serif" font-size="24" text-anchor="middle" fill="#fff">
          <text x="200" y="256">6</text><text x="${112+22*b}" y="29">${fmt(b)}</text><text x="130" y="172" fill="#102f3d">4</text>
        </g></svg>`;
      verdict.textContent='';
      if(!check)return;
      const sol=m.area===18, missing=m.area<18;
      verdict.innerHTML='<strong>'+(sol?'Получилось! ':missing?'Пока меньше. ':'Пока больше. ')+
        '12 + '+fmt(2*b)+' = '+fmt(m.area)+' см²</strong><p>'+
        (sol?'Бирюзовый треугольник даёт 6 · 4 / 2 = 12 см². Второй добавляет 3 · 4 / 2 = 6 см². Сдвинь ползунок к обоим краям. Почему там получается 12 и 24 см²?':
        'Площадь бирюзового треугольника равна 12 см². Каждый сантиметр сверху добавляет 2 см². Попробуй '+(missing?'увеличить':'уменьшить')+' верхнюю сторону.')+'</p>';
    }
    const board=q('.as-shape');
    function drag(e){
      if(!board.hasPointerCapture(e.pointerId))return;
      const rect=q('.as-shape svg').getBoundingClientRect();
      const b=((e.clientX-rect.left)*440/rect.width-112)/44;
      slider.value=Math.max(0,Math.min(6,Math.round(b*2)/2));
      draw();
    }
    board.onpointerdown=e=>{
      if(!e.target.closest('.as-handle')||e.button!==0||!e.isPrimary)return;
      board.setPointerCapture(e.pointerId);
    };
    board.onpointermove=drag;
    slider.oninput=()=>draw();
    q('.primary').onclick=()=>draw(true);
    q('.as-retry').onclick=()=>{slider.value=6;draw();slider.focus();};
    draw();
    function show(){
      if(location.hash!=='#three')return;
      block.open=true;block.scrollIntoView({block:'start'});
    }
    root.addEventListener('load',show,{once:true});
    root.addEventListener('hashchange',show);
  }
  function header(){
    document.addEventListener('DOMContentLoaded',dockNavigator,{once:true});
    document.body.classList.add('area-unit');
    const icons=['M2 19L10 3H32L24 19Z','M2 19L14 3L32 19Z','M2 19L9 3H23L32 19Z'];
    const menu=el('<details class="as-menu"><summary>Меню</summary><div></div></details>');
    for(const a of document.querySelectorAll('.toplinks > a'))get(menu,'div').append(a.cloneNode(true));
    document.querySelector('.toplinks').prepend(menu);
    menu.onkeydown=e=>{if(e.key==='Escape'){menu.open=false;get(menu,'summary').focus();}};
    document.addEventListener('click',e=>{if(!menu.contains(e.target))menu.open=false;});
    const progress=document.getElementById('export-progress');
    progress.title='Скачать прогресс';
    get(progress,'.progress-compact').innerHTML='<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3V15M7 10l5 5 5-5M4 16v5h16v-5"/></svg>';
    const bar=document.querySelector('.lesson-head');
    bar.innerHTML='<div class="as-top"><h1><a class="av-home" href="#chapter">Площадь <span>8 класс · Глава VII ▾</span></a></h1>'+
      '<button class="as-share" type="button"><svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M10 7l3-3a5 5 0 017 7l-3 3m-3 3l-3 3a5 5 0 01-7-7l3-3m1 6l8-8"/></svg>Ссылка для показа</button></div><div class="as-copy" role="status" hidden></div>'+
      (i<0?chapter.nav():'<nav class="as-topics" aria-label="Темы параграфа">'+ids.map((n,j)=>
        '<a href="'+url(j)+'" '+(i===j?'aria-current="page"':'')+'><svg viewBox="0 0 34 22" aria-hidden="true"><path d="'+icons[j]+'"/></svg><span><b>'+(57+j)+'</b> '+title[j]+'</span></a>').join('')+'</nav>');
    document.querySelector('.sidebar').insertAdjacentHTML('afterbegin',chapter.library());
    for(const a of document.querySelectorAll('.as-book a')){a.target='_blank';a.rel='noopener';}
    document.querySelector('.as-share').onclick=async()=>{
      const clean='https://mathexam.space/geometry-course/atlas/'+id+'.html?demo=1'+chapter.shareHash();
      const box=get(bar,'.as-copy');box.hidden=false;
      box.innerHTML='<label>Показ с начала, без личных ответов<input readonly aria-label="Ссылка на показ"></label><button type="button">Закрыть</button>';
      const input=get(box,'input');input.value=clean;
      get(box,'button').onclick=()=>{box.hidden=true;get(bar,'.as-share').focus();};
      try{await navigator.clipboard.writeText(clean);input.before(' · Скопировано');}
      catch{input.focus();input.select();}
    };
    if(demo){
      document.body.classList.add('area-demo');
      document.querySelector('#export-progress').hidden=true;
      get(bar,'.as-top').insertAdjacentHTML('afterend','<p class="as-demo">Показ без сохранения · <a class="av-own" href="'+id+'.html">В свой урок</a></p>');
      document.querySelector('.container>footer').textContent='Режим показа. В этом уроке ответы остаются только до перезагрузки.';
    }
    const nav=document.querySelector('.stage-nav');
    nav.addEventListener('click',pause);
    window.addEventListener('pagehide',pause);
    chapter.attach(bar,pause,protectLinks,()=>journal?.all().units);
  }
  function pause(){
    stopMotion();
    root.AreaChapterLesson?.pause?.();
  }
  function reasoning(m){
    if(id===trap&&m.a===m.b)return 'При равных основаниях получился параллелограмм. К его основанию прибавилась такая же длина. После деления на два получаем S = a · h. Верни разные основания, чтобы снова увидеть трапецию.';
    if(id===para&&m.H[0]===0)return 'Сейчас перед тобой прямоугольник. Площадь равна произведению его сторон. Сдвинь верхнюю сторону, чтобы увидеть, как работает разрезание.';
    return data.explain;
  }
  function measures(m,final=false){
    return (id===trap?'AD = '+fmt(m.a)+' · BC = '+fmt(m.b):id===para&&final&&m.H[0]!==0?'HK = AB = 6':'AB = 6')+'<span>h = '+fmt(m.h)+' см</span>';
  }
  function equation(m){
    if(id===para)return '6 × '+fmt(m.h)+' = '+fmt(m.area);
    if(id===tri)return '6 × 4 : 2 = 12';
    return '('+fmt(m.a)+' + '+fmt(m.b)+') × '+fmt(m.h)+' : 2 = '+fmt(m.area);
  }
  function explanation(m){
    if(id===para)return m.H[0]===0?'Боковая сторона перпендикулярна основанию. Уже получился прямоугольник.':
      'Получился прямоугольник. Мы переложили часть и сохранили площадь.';
    if(id===tri)return 'AC — диагональ. Обе половины равны, площадь каждой вдвое меньше площади параллелограмма.';
    return 'Длина AE равна AD + BC. Диагональ AC показывает второй способ — сложить площади двух треугольников.';
  }
  function mount(host,unused,saved,onChange){
    if(i<0)return AreaChapterLesson.mount(host,id,saved,onChange);
    stopMotion();
    const st=GeoInvestigations.clean(id,saved),v=st.values;
    if(!st.opened)Object.assign(v,data.start);
    const film=saved?.values?.film;
    v.film=st.opened&&Number.isInteger(film)&&film>=0&&film<=100?film:0;
    const emit=()=>onChange(JSON.parse(JSON.stringify(st)));
    const opts=data.options.map((s,n)=>'<option value="'+(n?'b':'a')+'">'+s+'</option>');
    if(i!==1)opts.reverse();
    const inputs=ranges.map((c,j)=>'<label>'+data.inputs[j]+' <output data-number="'+c.key+'"></output>'+
      '<input type="range" min="'+c.min+'" max="'+c.max+'" step="'+c.step+'" data-value="'+c.key+'" aria-label="'+data.inputs[j]+'"></label>').join('');
    host.innerHTML='<section class="topic-investigation as-lab" data-topic="'+id+'">'+
      '<div class="as-board"><div class="as-measures"></div><div class="research-figure"></div>'+
      '<div class="as-film" hidden><button type="button" class="as-play"></button><input type="range" min="0" max="100" step="1" value="0" aria-label="Ход перестановки"><button type="button" class="as-rewind">В начало</button></div>'+
      '<div class="as-caption"></div></div>'+
      '<div class="as-work"><div class="as-tag">Опыт '+(i+1)+' из 3 · пункт '+point+'</div><h2>'+data.question+'</h2>'+
      '<p class="as-lead">'+data.prompt+'</p><form class="research-predict"><label>Мой прогноз<select aria-label="Мой прогноз"><option value="">Выбери предположение</option>'+
      opts.join('')+'<option value="unsure">Пока не знаю</option></select></label><button type="submit" class="primary">Проверить опытом →</button></form>'+
      '<p class="research-feedback feedback" role="status"></p><div class="research-controls" hidden>'+
      '<div class="as-sliders">'+inputs+'</div><div class="as-actions"><button type="button" class="as-example">'+data.quick+'</button><button type="button" class="as-retry">Другой прогноз</button></div>'+
      '<div class="research-readout" aria-live="polite"></div></div></div>'+
      '<div class="as-notes" hidden><p>'+data.compare+'</p><label for="observation">'+data.write+'</label><textarea rows="2" id="observation" maxlength="5000" placeholder="Моё наблюдение…"></textarea>'+
      '<details class="research-conclusion"><summary>Сопоставить с объяснением</summary><p>'+data.explain+'</p></details></div></section>';
    const q=s=>get(host,s), predict=q('form'),select=q('select'),note=q('textarea'),controls=q('.research-controls');
    const play=q('.as-play'),slider=q('.as-film input'),feedback=q('.research-feedback'),readout=q('.research-readout');
    note.value=st.observation;select.value=st.prediction;
    function draw(){
      const t=v.film/100,m=model(id,v,t);
      q('.research-figure').innerHTML=svg(id,v,t);
      q('.as-measures').innerHTML=measures(m,t===1);
      q('.research-conclusion p').textContent=reasoning(m);
      q('.as-caption').textContent=t===1?(id===para?'Прямоугольник той же площади':'Две равные фигуры составили параллелограмм'):
        t>0?'Перемещение · '+v.film+'%':id===para?v.shift===0?'Сдвиг равен нулю':v.shift<0?'Высота CH · штриховка справа':'Высота DH · штриховка слева':
        id===tri?v.x===0||v.x===6?'H совпала с '+(v.x?'B':'A')+' · высота равна катету':v.x<0||v.x>6?'H лежит на продолжении AB':'CH перпендикулярна AB':
        v.a===v.b?'Равные основания · параллелограмм':'AD и BC параллельны · BH — высота';
      if(st.opened&&id!==trap){
        const original=model(id,st.firstValues,0).area;
        const caption=q('.as-caption');
        caption.innerHTML+='<span class="as-delta">Было '+fmt(original)+' · стало '+fmt(m.area)+' см²</span>';
      }
      if(id===tri)q('.as-example').textContent=v.x<0||v.x>6?'Высота внутри':data.quick;
      if(id===para)q('.as-example').textContent=v.shift<0?'Наклон вправо':data.quick;
      slider.value=v.film;
      play.textContent=frame?'Пауза':v.film===100?'Вернуть':v.film>0?'Продолжить':data.action;
      for(const c of ranges){
        q('[data-value="'+c.key+'"]').value=v[c.key];
        q('[data-number="'+c.key+'"]').textContent=fmt(v[c.key]);
      }
    }
    function describe(){
      const compared=id===para?v.shift>st.firstValues.shift&&v.height===st.firstValues.height:
        id===tri?v.x<0:v.film===100;
      let result='';
      if(v.film===100){
        const m=model(id,v,1);
        const compare=id===para&&v.height!==st.firstValues.height;
        result='<strong class="as-equation">'+equation(m)+' см²</strong><p>'+
          (id===trap&&v.a===v.b?'При AD = BC получился параллелограмм. Формула даёт и его площадь. ': '')+
          (compare?'Сейчас изменилась и высота. Для сравнения наклонов верни высоту '+fmt(st.firstValues.height)+' см. ': '')+
          explanation(m)+'</p>';
      }else if(v.film>0)result='<p>Доведи перестановку до конца, чтобы сравнить площади.</p>';
      else result='<p>'+[v.shift===0?'Вертикальные стороны уже образуют прямоугольник. Измени сдвиг.':'Перенеси заштрихованную часть на другую сторону.','Поверни копию вокруг середины AC. Сравни площадь копии с исходной.',v.a===v.b?'Сейчас перед тобой параллелограмм. Выбери разные основания, чтобы получить трапецию.':'Поверни копию. Найди на рисунке обе части нового основания.'][i]+'</p>';
      readout.innerHTML=result;
      feedback.textContent=!st.opened?'':compared?
        st.prediction==='unsure'?'Сравни фигуры и сформулируй вывод.':st.prediction==='a'?'Прогноз подтвердился.':[
          'Сравни наклоны при одной высоте. Площадь останется прежней.',
          'Высота всё ещё равна 4 см. Изменилась форма, площадь сохранилась.',
          'Заметь, что к AD прибавился отрезок длины BC.'
        ][i]:'Твой прогноз · '+select.options[select.selectedIndex].text;
    }
    function open(){
      controls.hidden=q('.as-film').hidden=q('.as-notes').hidden=!st.opened;
      q('.as-lead').hidden=predict.hidden=st.opened;
      draw();describe();
    }
    function halt(){
      if(frame){cancelAnimationFrame(frame);frame=0;draw();describe();emit();}
    }
    stopMotion=halt;
    function move(end){
      if(frame){halt();return;}
      const start=v.film;
      const duration=matchMediaSafe()?0:Math.abs(end-start)*17;
      const begin=performance.now();
      function tick(now){
        if(!host.isConnected){frame=0;return;}
        const t=duration?Math.min(1,Math.max(0,(now-begin)/duration)):1;
        v.film=Math.round(start+(end-start)*(t*t*(3-2*t)));
        if(t===1){frame=0;v.film=end;st.changed=st.changed||end===100;describe();emit();}
        else frame=requestAnimationFrame(tick);
        draw();
      }
      tick(begin);
    }
    play.onclick=()=>move(v.film===100?0:100);
    q('.as-rewind').onclick=()=>{halt();v.film=0;draw();describe();emit();};
    slider.oninput=()=>{const value=Number(slider.value);halt();v.film=value;st.changed=st.changed||value===100;draw();describe();emit();};
    function change(next){
      halt();Object.assign(v,next);
      st.changed=st.changed||ranges.some(c=>v[c.key]!==st.firstValues[c.key]);
      draw();describe();emit();
    }
    for(const c of ranges)q('[data-value="'+c.key+'"]').oninput=e=>change({[c.key]:Number(e.target.value)});
    q('.as-example').onclick=()=>change(id===trap?{a:v.b,b:v.a}:id===tri?{x:v.x<0||v.x>6?3:-2}:{shift:v.shift<0?2:-3});
    q('.as-retry').onclick=()=>{
      halt();st.prediction=select.value='';st.opened=false;st.changed=false;
      Object.assign(v,data.start,{film:0});open();emit();select.focus();
    };
    predict.onsubmit=e=>{
      e.preventDefault();
      if(!select.value){feedback.textContent='Выбери прогноз или «Пока не знаю».';select.focus();return;}
      st.prediction=select.value;st.firstValues={...v};st.opened=true;
      // Carry out the comparison in the question before discussing the answer.
      if(id===para)v.shift=4;
      if(id===tri)v.x=-2;
      st.changed=id!==trap;
      open();emit();play.focus({preventScroll:true});
      if(q('.as-board').getBoundingClientRect().top<0)q('.as-board').scrollIntoView?.({block:'start'});
    };
    note.oninput=()=>{st.observation=note.value;emit();};
    open();
  }
  function matchMediaSafe(){return !root.matchMedia||root.matchMedia('(prefers-reduced-motion: reduce)').matches;}
  function proofFigure(step){
    if(COURSE_CONFIG.topicProof?.id==='heron-general')return GeoProofDiagrams.figure('heron-general',step);
    if(i<0)return AreaChapterLesson.proofFigure?.(step)||
      GeoProofDiagrams.figure((COURSE_CONFIG.topicProof||COURSE_CONFIG.proof).id,step);
    const v=data.start;
    const caption=id===para?
      ['DH и CK — перпендикуляры к прямой AB. Как заполнить треугольник BCK?',
       'Перенесли ADH в BCK. Отрезок AH равен BK.',
       'Получен прямоугольник HDCK. У него та же площадь.'][Math.min(2,step)]:
      ['Расстояние между прямыми AD и BC равно h. Как свести задачу к двум треугольникам?',
       'Диагональ AC делит трапецию на ABC и ACD.',
       'У треугольников разные основания, но высоты к ним равны h.'][Math.min(2,step)];
    return '<figure class="as-proof"><div>'+svg(id,v,id===para&&step?1:0,{prefix:'proof',proof:true,diagonal:step>=1})+'</div><figcaption>'+caption+'</figcaption></figure>';
  }
  function taskFigure(unit,task,opts){
    if(i<0)return GeoTaskDiagrams.figure(unit,task,opts);
    const scene=GeoTaskDiagrams.model(unit,task,opts);
    if(id===para){
      // H may lie at or beyond B. The ray HA always exists.
      scene.rightAngles=[{vertex:'H',a:'A',b:'D'},{vertex:'D',a:'C',b:'H'}];
      const {B,C,D,H}=scene.points,h=D[1],scale=Math.min(296/C[0],110/h);
      const external=B[0]<H[0];
      // Reserve a separate row for the base when B and H are very close.
      scene.pointOffsets={A:[-12,26],B:[external?-12:12,26],H:[external?12:-12,26]};
      scene.labels[2].at=[D[0]/2-23/scale,h/2+9/scale];
      scene.labels[0].at=[B[0]/2,-56/scale];
      scene.labels[1].at=external?[H[0]-29/scale,h*.22]:[H[0]+34/scale,h/2-7/scale];
      scene.labels[1].text='h='+fmt(h);
    }
    if(id===trap){
      // Drop the perpendicular from B onto the longer base, with marks
      // at both ends. The generic drawing extends the altitude past C.
      const {A,B,D}=scene.points;
      const H=[B[0],A[1]];
      scene.segments=scene.segments.filter(s=>!s.dashed);
      GeoProofDiagrams.helpers.segment(scene,'B',H,{dashed:true,accent:true});
      scene.rightAngles=[{vertex:'B',a:'C',b:H},{vertex:H,a:'D',b:'B'}];
      // Keep measurements apart on the renderer's 360 × 230 drawing, even
      // when the shorter base is only 2 cm and the longer is 16 cm.
      scene.pointOffsets={B:[-24,-8],C:[24,-8]};
      const d=D[0],h=B[1],scale=Math.min(296/d,87/h);
      const shortTop=(scene.points.C[0]-B[0])*scale<65;
      const inset=shortTop?Math.max(7,32-h*scale/2):7;
      scene.labels[0].at=[d/2,-42/scale];
      scene.labels[1].at=[d/2,h+40/scale];
      scene.labels[2].at=[B[0]+34/scale,h/2-inset/scale];
      scene.labels[2].text='h='+fmt(h);
    }
    return GeoProofDiagrams.render(scene,{kind:'practice',id,step:opts.step,title:task.question});
  }
  function nextLink(){
    const attrs=!demo&&!document.getElementById('storage-notice').hidden?' target="_blank" rel="noopener"':'';
    return chapter.next(attrs);
  }
  function render(host,st){
    const n=st.stage;
    if(id==='pythagoras'){
      const links=document.querySelectorAll('.av-nav [data-point]');
      links.forEach(link=>link.removeAttribute('aria-current'));
      links[n===0?1:0]?.setAttribute('aria-current','page');
    }
    // Keep sibling lessons available when storage is disabled.
    protectLinks();
    if(demo)host.querySelectorAll('[data-action="download"]').forEach(button=>button.hidden=true);
    const steps=['Идея','Опыт','Доказать','С опорой','Самому','Объяснить'];
    const completed=[false,st.research?.changed&&st.research?.observation?.trim().length>=10,st.proof,st.guided,st.independent>0,false];
    document.querySelectorAll('.stage-nav button').forEach((btn,idx)=>{
      const s=Number(btn.dataset.stage);
      btn.title=btn.textContent;
      btn.setAttribute('aria-label',(idx+1)+' '+steps[s]+(completed[s]?' · выполнено':''));
      btn.innerHTML='<span>'+(completed[s]?'✓':idx+1)+'</span> '+steps[s];
    });
    if(n===0&&i<0){
      const place=el('<div class="av-lesson-idea"></div>');
      get(host,':scope > .research-svg').replaceWith(place);
      AreaChapterLesson.idea(place,st);
      if(get(place,'h2'))get(host,':scope > h2').remove();
      const extra=get(host,'#extra-model');
      if(extra?.childElementCount){
        const more=el('<details><summary>Ещё одна модель из курса</summary></details>');
        extra.before(more);more.append(extra);
      }
    }
    if(n===0&&i>=0){
      const v=st.research?GeoInvestigations.clean(id,st.research).values:data.start;
      const m=model(id,v,1);
      const law=get(host,'.law');
      get(host,'h2').textContent=['Почему важна высота','Откуда берётся половина','Два способа найти площадь'][i];
      const picture=el('<div class="as-idea"><div class="as-board"><div class="as-measures">'+measures(m,true)+'</div>'+
        svg(id,v,1,{prefix:'idea'})+'<div class="as-caption">'+equation(m)+' см²</div></div>'+
        '<div><p class="as-rule">'+['S = a · h','S = a · h / 2','S = (a + b) · h / 2'][i]+'</p><p>'+reasoning(m)+'</p></div></div>');
      get(host,':scope > .research-svg').replaceWith(picture);
      picture.lastElementChild.append(law);
      const extra=get(host,'#extra-model');
      if(extra?.childElementCount){
        const more=el('<details><summary>Ещё одна модель из курса</summary></details>');
        extra.before(more);more.append(extra);
      }
      if(id===tri){
        const mini=document.createElement('div');
        picture.after(mini);
        AreaTriangleRelations.mount(mini);
      }
    }
    if(n===3||n===4){
      const task=get(host,'.task-question'), figure=get(host,':scope > figure');
      if(task&&figure)task.before(figure);
      const input=get(host,'#answer'),feedback=get(host,'#answer-feedback');
      if(input){
        // Some independent tasks require a yes/no answer or an expression.
        if(i>=0)input.setAttribute('inputmode','decimal');
        input.oninput=()=>{feedback.textContent='';};
      }
    }
    if(n===4){
      const place=document.createElement('div');place.className='atx-place';
      get(host,'.stage-footer').before(place);
      AreaTransfer.mount(place,id,demo);
    }
    if(n===5)host.insertAdjacentHTML('beforeend',nextLink());
    if(n!==1)stopMotion=()=>{};
  }
  function finish(box){
    const row=get(box,'.row');
    row.insertAdjacentHTML('afterbegin',nextLink());
    if(demo){
      get(box,'#success').textContent='Режим показа. Ответы не записаны.';
      get(box,'[data-export]').hidden=true;
      const written=get(box,'.summary-grid>div:last-child p');
      if(written)written.textContent='Для проверки учителем запиши рассуждение в тетрадь.';
    }
  }
  header();
  if(i>=0)synthesis();
  root.AreaStudio={pause,openStore,mount,proofFigure,taskFigure,render,finish};
})(window);
