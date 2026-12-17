(function(){
  'use strict';
  const {element:el, action, title} = window.BookReader;
  const view = document.getElementById('book');
  const topics = [
    'Как задать плоскость и доказать, что прямые не пересекаются',
    'Как различить параллельные и скрещивающиеся прямые',
    'Как построить перпендикуляр и найти расстояние',
    'Как перевести чертёж на язык чисел',
    'Как построить сечение и увидеть двугранный угол',
    'Как исследовать цилиндр, конус и шар',
    'Как выбрать основание и высоту многогранника',
    'Как связать площадь сечения с объёмом тела',
    'Как использовать теоремы о треугольниках и окружностях'
  ];
  const norm = text => text.toLowerCase().replace(/ё/g,'е').replace(/\s+/g,' ').trim();
  function start(data) {
    let storage;
    try { storage = localStorage; } catch { /* private browsing */ }
    const reader = BookReader.create({data, storage, math: StereoTextbook, open, home});
    const all = [...reader.cards.values()];
    let filter = {section:'',kind:'',status:'',query:'',limit:18};
    let origin = '', scroll = 0, active = '';
    function open(id) {
      if (!reader.cards.has(id)) return false;
      if (!active) { origin = id; scroll = window.scrollY; }
      active = id;
      history.replaceState(null, '', '#'+id);
      document.title = title(reader.cards.get(id))+' · '+reader.cards.get(id).chapter+' · Погорелов 10–11';
      reader.show(view,id);
      return true;
    }
    function home() {
      reader.close();
      active='';
      history.replaceState(null,'',location.pathname+location.search);
      document.title = 'Погорелов · Геометрия 10–11 | MathExam';
      const page=el('div',undefined,'br br-home');
      view.replaceChildren(page);
      const hero=el('section',undefined,'br-hero');
      const lead=el('div');
      lead.append(el('p','А. В. Погорелов   /   10–11 классы   /   2022','br-kicker'),
        el('h1','Геометрия в пространстве'),
        el('p','У шара радиус 5. Передвинь плоскость так, чтобы радиус круга в сечении стал равен 4. На каком расстоянии от центра остановишься?'));
      const model=BookFigures.mount({id:'intro',model:'sphere'});
      const range=model.querySelector('input');
      range.value=1;
      range.dispatchEvent(new Event('input'));
      const response=el('p','', 'br-feedback');
      response.setAttribute('role','status');
      const check=action('Проверить положение',()=>{
        const d=Number(range.value);
        response.textContent=d===3?'Да! У прямоугольного треугольника OHP катеты 3 и 4, а гипотенуза 5.':
          d<3?'Сечение пока слишком большое. Отодвинь плоскость от центра.':'Круг слишком мал. Приблизь плоскость к центру шара.';
      },'br-primary');
      range.addEventListener('input',()=>{response.textContent='';});
      lead.append(check,action('Разобрать № 29 из § 6 →',()=>open('pog-ex-6-29'),'br-link'),response);
      hero.append(lead,model);
      const nav=el('nav',undefined,'br-shortcuts');
      nav.setAttribute('aria-label','Вход в курс');
      const last=reader.last();
      if(last)nav.append(action('Продолжить · § '+last.section+' · '+title(last),()=>open(last.id),'br-primary'));
      nav.append(action('Найти номер',()=>focusSearch()),action('Главы по классам',()=>chapters.focus()),
        action('Начать с аксиом →',()=>open('pog-theory-1')));
      const marks = new Map(all.map(c=>[c.id,reader.mark(c.id)]));
      const review = [...marks.values()].filter(v=>v==='review').length;
      if(review)nav.append(action('Повторить · '+review,()=>{
        filter={section:'',kind:'',status:'review',query:'',limit:18};
        refresh();focusSearch();
      }));
      page.append(nav,hero);
      const chapters=el('section',undefined,'br-chapters');
      chapters.tabIndex=-1;
      chapters.append(el('h2','По параграфам учебника'),el('p','Базовый и углублённый уровни · 18-е издание, «Просвещение», 2022'));
      const byGrade=el('div',undefined,'br-grades');
      for(const grade of [10,11]){
        const group=el('div');
        group.append(el('h3',grade+' класс'));
        data.chapters.forEach((name,i)=>{
          if((grade===10)!==(i<4))return;
          const items=all.filter(c=>c.section===i+1);
          const done=items.filter(c=>['help','self','retry','solo'].includes(marks.get(c.id))).length;
          const btn=action('',()=>{
            filter={section:String(i+1),kind:'',status:'',query:'',limit:18};
            refresh();focusSearch();
          },'br-topic');
          const text=el('span');
          text.append(el('strong',name),el('small',topics[i]));
          if(done)text.append(el('small','Завершено '+done+' из '+items.length));
          btn.append(el('span','§ '+(i+1)),text,el('span','→'));
          group.append(btn);
        });
        byGrade.append(group);
      }
      chapters.append(byGrade);
      page.append(chapters);
      const section=el('section',undefined,'br-search');
      const head=el('h2','Найти в учебнике');
      const form=el('div',undefined,'br-filters');
      const search=el('input');
      search.type='search';
      search.placeholder='Например, 29, § 6 № 29, с. 105 или шар';
      search.setAttribute('aria-label','Номер, страница или тема');
      search.addEventListener('input',()=>{
        filter.query=search.value;
        filter.limit=18;
        render();
      });
      form.append(search);
      const selects={};
      function select(key, label, list) {
        const control=el('select');
        selects[key]=control;
        control.setAttribute('aria-label',label);
        for(const [k,v] of [['',label],...list])control.add(new Option(v,k));
        control.addEventListener('change',()=>{filter[key]=control.value;filter.limit=18;render();});
        form.append(control);
      }
      select('section','Все параграфы',data.chapters.map((name,i)=>[i+1,'§ '+(i+1)+'. '+name]));
      select('kind','Все материалы',[['main','Задачи'],['theory','Теория'],['selfcheck','Контрольные вопросы']]);
      select('status','Любая сложность и прогресс',[['easier','Обычные задачи'],['hard','Повышенная сложность'],['review','Повторить'],['work','В работе'],['fresh','Ещё не решал'],['done','Завершено']]);
      const list=el('div',undefined,'br-results');
      const count=el('p','', 'br-count');
      count.setAttribute('role','status');
      form.append(action('Сбросить',()=>{filter={section:'',kind:'',status:'',query:'',limit:18};refresh();}));
      section.append(head,form,count,list);
      page.append(section);
      const ordered=all.map(c=>({c,keywords:norm([c.heading,c.task,c.chapter,data.points[c.point-1]].join(' '))}));
      function render(){
        const q=norm(filter.query);
        const address=q.match(/^(?:§\s*(\d+)\s*[.,]?\s*)?(№|задача|п\.?|пункт|вопрос|с\.?|стр\.?)?\s*(\d+)$/u);
        const chapter=q.match(/^§\s*(\d+)$/u);
        const matches=ordered.filter(({c,keywords})=>{
          if(filter.section&&c.section!==Number(filter.section)||filter.kind&&filter.kind!==c.kind)return false;
          const key=filter.status, mark=marks.get(c.id);
          if(key==='hard'&&!c.advanced||key==='easier'&&(c.kind!=='main'||c.advanced))return false;
          if(key==='fresh'&&mark||key==='done'&&!['help','retry','solo','self'].includes(mark))return false;
          if((key==='review'||key==='work')&&key!==mark)return false;
          if(chapter)return c.section===Number(chapter[1]);
          if(!address)return keywords.includes(q);
          const [,part,kind,n]=address;
          if(part&&+part!==c.section)return false;
          if(kind?.startsWith('с'))return c.page===+n;
          const type=kind?.startsWith('п')?'theory':kind==='вопрос'?'selfcheck':kind||part?'main':filter.kind||'main';
          return c.kind===type&&c.number===+n;
        });
        count.textContent=matches.length?'Найдено материалов — '+matches.length:'Нет совпадений. Измени номер, параграф или фильтр.';
        list.replaceChildren();
        for(const {c} of matches.slice(0,filter.limit)){
          const btn=action('',()=>open(c.id),'br-item');
          btn.dataset.bookEntry=c.id;
          const meta='§ '+c.section+' · '+title(c)+' · с. '+c.page;
          btn.append(el('small',meta),el('strong',c.heading));
          if(c.advanced)btn.append(el('span','Повышенная сложность','br-hard'));
          if(marks.get(c.id))btn.append(el('span',reader.outcome(c.id),'br-mark'));
          list.append(btn);
        }
        if(matches.length>filter.limit)list.append(action('Показать ещё',()=>{
          const start=filter.limit;filter.limit+=18;
          render();list.children[start]?.focus();
        }));
      }
      function refresh(){
        search.value=filter.query;
        for(const [key,s] of Object.entries(selects))s.value=filter[key];
        render();
      }
      function focusSearch(){search.focus({preventScroll:true});section.scrollIntoView({block:'start'});}
      refresh();
      if(origin){
        list.querySelector('[data-book-entry="'+origin+'"]')?.focus({preventScroll:true});
        window.scrollTo(0,scroll);
        origin='';
      }
    }
    const initial=location.hash.slice(1);
    if(!open(initial))home();
    window.addEventListener('hashchange',()=>{if(!open(location.hash.slice(1)))home();});
    window.PogorelovCourse={open,home};
  }
  fetch('../reader/pogorelov.json',{cache:'no-cache'}).then(res=>{
    if(!res.ok)throw Error('course');
    return res.json();
  }).then(start).catch(()=>{
    const status=el('p','Не удалось открыть материалы. Проверь соединение и обнови страницу.');
    status.append(action('Повторить',()=>location.reload()));
    view.replaceChildren(status);
  });
})();
