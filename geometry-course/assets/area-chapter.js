/* One chapter, six canonical lessons. All links work in the extracted course. */
window.AreaChapter = function(config, demo) {
  'use strict';
  const id = config.unit.id;
  const sections = [
    {title:'Измерение', question:'Что считать единицей?', range:[541,554], points:['Площадь многоугольника','Квадрат','Прямоугольник']},
    {title:'Фигуры', question:'Где провести высоту?', range:[555,580], points:['Параллелограмм','Треугольник','Трапеция']},
    {title:'Пифагор', question:'Как обойтись без высоты?', range:[581,604], points:['Теорема Пифагора','Обратная теорема','Формула Герона']}
  ];
  const lessons = [
    ['area-basics',54,56,1,4,'Превратить параллелограмм в прямоугольник'],
    ['area-parallelogram',57,57,5,5,'Узнать, откуда берётся половина'],
    ['area-triangle',58,58,6,7,'Сложить площади двух треугольников'],
    ['area-trapezoid',59,59,8,8,'Сравнить квадраты на сторонах треугольника'],
    ['pythagoras',60,61,9,11,'Найти площадь по трём сторонам'],
    ['heron',62,62,12,12,'Решить задачу о парке']
  ];
  const at = lessons.findIndex(row=>row[0]===id);
  const [,first,last,q1,q2,action] = lessons[at];
  const file = name=>name+'.html'+(demo?'?demo=1':'');
  const pointURL = n=>file(lessons.find(([,a,b])=>n>=a && n<=b)[0])+'#p'+n;
  const book = (key,label,part=1)=>'<a target="_blank" rel="noopener" href="../textbook/'+
    (location.protocol==='file:'?'index.html':'')+'#atanasyan-7-9-'+key+'-part-'+part+'">'+label+'</a>';
  const exercises = filter=>config.areaCards.filter(([n])=>filter(n)).map(([n,p,sub])=>book('main-'+n,n+sub,p)).join('');
  const range = (a,b,render)=>Array.from({length:b-a+1},(_,j)=>render(j+a)).join('');
  const theory = n=>book('theory-'+n,'Теория · п. '+n);
  const self = n=>book('selfcheck-chapter-7-'+n,'Вопрос '+n);
  const nums = html=>'<div class="as-numbers">'+html+'</div>';
  const reg = /^#p(5[4-9]|6[0-2])$/;
  function nav(){
    const seq = at ? [60,61,62] : [54,57,60];
    const titles = at ? ['Пифагор','Обратная','Герон'] : sections.map(s=>s.title);
    const icons = at ? ['M4 19V3L30 19ZM4 14H9V19','M4 19L25 3V19ZM20 19V14H25','M2 19L12 3L32 19Z'] :
      ['M6 3H28V19H6ZM6 11H28M17 3V19','M2 19L10 3H25L32 19Z','M4 19V3L30 19ZM4 14H9V19'];
    return '<nav class="as-topics av-nav" aria-label="'+(at?'Темы параграфа':'Параграфы главы')+'">'+
      seq.map((n,j)=>'<a data-point="'+n+'" href="'+pointURL(n)+'" '+(n===first?'aria-current="page"':'')+
        '><svg viewBox="0 0 34 22" aria-hidden="true"><path d="'+icons[j]+'"/></svg><span><b>'+
        (at?n:'§ '+(j+1))+'</b> '+titles[j]+'</span></a>').join('')+'</nav>';
  }
  function library(){
    const [a,b]=[[541,554],[555,563],[564,577],[578,580],[581,604],[590,629]][at];
    const numbers=at===5?'590, 612, 620, 622, 629':a+'–'+b;
    const entries=exercises(n=>at===5?[590,612,620,622,629].includes(n):n>=a&&n<=b);
    const check = at===1?'560в':at===2?'570':'';
    return '<details class="as-book"><summary>Задачи № '+numbers+' и вопросы главы</summary>'+
      '<p>Задачник откроется в соседней вкладке. Здесь останется твой чертёж.</p>'+nums(entries)+
      (check?'<p>В № '+check+' проверь, может ли существовать фигура с такими данными.</p>':'')+
      nums(range(first,last,theory)+range(q1,q2,self))+'</details>'+
      '<nav class="av-tools" aria-label="Вся глава"><a href="#chapter">Все пункты и задачи</a>'+
      '<a href="#final">Парк на двоих →</a>'+
      (at===4?'<a target="_blank" rel="noopener" href="https://mathexam.space/trainers/pythagoras-lab.html'+
        (demo?'?demo=1':'')+'">Четыре треугольника · онлайн ↗</a>':'')+'</nav>';
  }
  function next(attrs){
    const nextUnit=lessons[at+1];
    return nextUnit?'<a class="as-next"'+attrs+' href="'+file(nextUnit[0])+'">'+action+' · '+nextUnit[1]+' →</a>':
      '<a class="as-next" href="#final">'+action+' →</a>';
  }
  // Reopen the stored stage via a plain lesson link. Point links deliberately
  // jump to a specific experiment. A presentation never asks for the journal.
  function progress(units){
    if(!units)return '';
    const count=lessons.filter(([key])=>units[key]?.independent>0).length;
    const rows=lessons.map(([key,a,b])=>{
      const s=units[key];
      const name=a===54?'Измерение':a===60?'Теорема Пифагора и обратная':sections[Math.floor((a-54)/3)].points[(a-54)%3];
      const done=[];
      if(s?.research?.changed&&s.research.observation?.trim().length>=10)done.push('записан вывод');
      if(s?.proof)done.push('собрано доказательство');
      if(s?.guided)done.push('решено с опорой');
      if(s?.independent>0)done.push('решено самостоятельно');
      if(s?.written?.trim())done.push('есть запись для учителя');
      return '<a href="'+file(key)+'"><strong>'+a+(b>a?'–'+b:'')+' · '+name+'</strong><span>'+
        (done.join(', ')||'нет отмеченных шагов')+' →</span></a>';
    }).join('');
    return '<details class="av-resume"><summary>Продолжить с места остановки · самостоятельно решено в '+
      count+' из 6 уроков</summary><p>Здесь видны этапы курса в этом браузере. Дополнительные задачи и парк учитываются отдельно.</p>'+
      rows+'</details>';
  }
  function map(units){
    const group=(text,links)=>'<details><summary>'+text+'</summary>'+nums(links)+'</details>';
    return '<div class="av-intro"><div><div class="as-tag">Атанасян · 8 класс · глава VII</div>'+
      '<h2 tabindex="-1">От клетки до плана парка</h2><p>Начни с разреза. Можно сразу выбрать пункт или проверить себя в финале.</p>'+
      '<a class="button primary" href="'+pointURL(54)+'">К первому опыту →</a></div>'+
      '<a class="av-invite" href="#final">'+AreaPark.preview()+'<span><small>Финал главы</small>Парк на двоих<b>Кому досталось больше? →</b></span></a></div>'+
      '<div class="av-sections">'+sections.map(({title,question,points},j)=>
        '<section><span class="as-tag">§ '+(j+1)+' · '+title+'</span><h3>'+question+'</h3>'+
        points.map((name,k)=>{const n=54+j*3+k;
          return '<a class="av-point" href="'+pointURL(n)+'"><b>'+n+'</b>'+name+'</a>';}).join('')+'</section>'
      ).join('')+'</div>'+progress(units)+'<div class="av-book"><h3>Задачник к главе</h3><p>Откроется отдельно. Здесь можно продолжить урок.</p>'+
      group('Теория и 12 вопросов для самопроверки',range(54,62,theory)+range(1,12,self))+
      sections.map(({title,range:[a,b]},j)=>group('§ '+(j+1)+' · '+title+' · № '+a+'–'+b,exercises(n=>n>=a&&n<=b))).join('')+
      group('Дополнительные задачи · № 605–637',exercises(n=>n>=605&&n<=637))+
      group('На клетчатой бумаге · № 638–639',exercises(n=>n>=638))+'</div>';
  }
  function shareHash(){
    if(['#chapter','#final','#three'].includes(location.hash))return location.hash;
    const chosen=document.querySelector('[data-af-point][aria-pressed=true]')?.dataset.afPoint;
    if(chosen>54)return '#p'+chosen;
    if(at===4 && document.getElementById('p61'))return '#p61';
    return reg.test(location.hash)?location.hash:'';
  }
  function attach(bar,pause,protect,journal){
    const panel=document.createElement('div');
    panel.className='av-panel';panel.hidden=true;
    bar.after(panel);
    const nav=document.querySelector('.stage-nav');
    const sections=[bar.querySelector('.as-topics'),nav,document.querySelector('.layout')];
    function route(){
      const hash=location.hash;
      const isMap=hash==='#chapter', active=isMap||hash==='#final';
      const wasActive=!panel.hidden;
      bar.querySelector('.as-copy').hidden=true;
      if(demo)bar.querySelector('.av-own').href=id+'.html'+shareHash();
      sections.forEach(node=>node.hidden=active);
      panel.hidden=!active;
      if(active){
        document.querySelector('.fin [data-close]')?.click();
        pause();
        panel.innerHTML='<nav class="av-tools"><a href="#lesson">← К уроку · п. '+first+(last===first?'':'–'+last)+'</a>'+
          (isMap?'<a href="#final">Финал главы →</a>':'<a href="#chapter">Все пункты и задачи</a>')+'</nav>'+
          (isMap?map(demo?null:journal()):'<div class="av-final"></div>');
        if(!isMap)AreaPark.mount(panel.querySelector('.av-final'),demo);
        protect();
        panel.querySelector('h2').focus({preventScroll:true});
        window.scrollTo?.(0,0);
        return;
      }
      panel.replaceChildren();
      const point=Number(reg.exec(hash)?.[1]);
      if(point>=first && point<=last){
        nav.querySelector('[data-stage="'+(point===61?0:1)+'"]').click();
        const focus=point===61?document.getElementById('p61'):nav;
        focus?.scrollIntoView?.({block:'start'});
        if(point===61)focus?.focus({preventScroll:true});
      }else if(wasActive){
        nav.querySelector('[aria-current]')?.focus({preventScroll:true});
        nav.scrollIntoView?.({block:'start'});
      }
    }
    window.addEventListener('hashchange',route);
    window.addEventListener('load',route,{once:true});
    // After leaving a direct point, reload the actual saved stage.
    document.addEventListener('click',e=>{
      if(!e.isTrusted || !reg.test(location.hash) ||
        !e.target.closest('.stage-nav button,.stage-footer button,[data-af-point]'))return;
      try{history.replaceState(history.state,'',location.pathname+location.search);}catch(_){}
      if(demo)bar.querySelector('.av-own').href=id+'.html';
    },true);
  }
  return {first,nav,library,attach,next,shareHash};
};
