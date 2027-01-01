/* Route through the existing reviewed cards; no second bank or progress store. */
(function (root) {
  'use strict';
  const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'];
  const sequence = range => {
    if (!Array.isArray(range) || range.length !== 2 || !range.every(Number.isInteger) ||
        range[0] < 1 || range[1] < range[0] || range[1] > 1500) throw Error('Invalid source range');
    return Array.from({length:range[1]-range[0]+1}, (_,i)=>range[0]+i);
  };
  function plan(bundle, available) {
    const source = bundle.sourceInventory;
    if (source?.book?.id !== 'atanasyan-2023-7-9' || bundle.catalog.book.id !== source.book.id)
      throw Error('Unexpected source edition');
    function groups(range, collection, chapter = null) {
      const index = new Map(sequence(range).map(n=>[n,[]]));
      for (const entry of bundle.catalog.entries) {
        const s=entry.source;
        if(s.collection!==collection || (chapter!==null && s.chapter!==ROMAN[chapter])) continue;
        const n=Number(collection==='theory'?s.point:s.exercise);
        if(index.has(n)) index.get(n).push(entry);
      }
      return [...index].map(([number, entries])=>{
        const cards=entries.filter(e=>available.has(e.id)).sort((a,b)=>a.id.localeCompare(b.id,'ru',{numeric:true}));
        return {number,cards,complete:entries.length>0&&entries.length===cards.length};
      });
    }
    const count=items=>items.filter(item=>item.complete).length;
    return [7,8].map(grade=>{
      const chapters=source.chapters.filter(c=>c.grade===grade).map(c=>{
        const paragraphs=source.paragraphs.filter(p=>p.chapter===c.chapter).map(p=>({
          ...p, theory:groups(p.pointNumbers,'theory',c.chapter), tasks:groups(p.exerciseNumbers,'main',c.chapter)
        }));
        return {...c, roman:ROMAN[c.chapter], paragraphs,
          tasks:groups(c.exerciseNumbers,'main',c.chapter),
          additional:groups(c.additionalExerciseNumbers,'main',c.chapter),
          review:groups(c.reviewQuestions.numbers,'selfcheck',c.chapter)};
      });
      const extra=source.advanced.find(c=>c.grade===grade);
      const advanced=groups(extra.exerciseNumbers,'main');
      const tasks=chapters.flatMap(c=>c.tasks).concat(advanced);
      const theory=chapters.flatMap(c=>c.paragraphs.flatMap(p=>p.theory));
      return {grade,chapters,advanced,exerciseRange:[tasks[0].number,tasks.at(-1).number],
        theoryRange:[theory[0].number,theory.at(-1).number],
        exerciseCount:tasks.length,availableExercises:count(tasks),
        theoryCount:theory.length,availableTheory:count(theory)};
    });
  }
  // Keep the original ninth-grade URLs usable for bookmarks, lessons and
  // no-JS links. Load just the requested chapter into this same reader.
  const ninth = [
    [10,926,997,84,92], [11,998,1097,93,99], [12,1098,1166,100,112],
    [13,1167,1239,113,121], [14,1240,1295,122,129], [15,1296,1367,130,137],
    [16,1368,1431]
  ];
  function ninthRange(kind,n){
    return ninth.find(([,start,end,from,to])=>kind==='theory' ? n>=from&&n<=to : n>=start&&n<=end);
  }
  const ref=/^#atanasyan-7-9-(main|theory)-(\d+)-part-(\d+)$/;
  async function loadNinth(base){
    if(!/^https?:$/.test(root.location.protocol))return;
    const {hash,search}=root.location;
    const id=ref.exec(hash);
    const range=id?ninthRange(id[1],Number(id[2])):ninth.find(([n])=>String(n)===new URLSearchParams(search).get('chapter'));
    if(!range)return;
    const [chapter]=range;
    const source=base.sourceInventory.chapters.find(c=>c.chapter===chapter);
    const title=source?.title||'Задачи повышенной трудности';
    const request=await root.fetch('/learning/atanasyan-grade9/data/chapter-'+chapter+'.json');
    if(!request.ok)throw Error('Chapter unavailable');
    const [bank]=await Promise.all([request.json(),import('/learning/atanasyan-grade9/grid.js'),import('/learning/atanasyan-grade9/figure-marks.js')]);
    if(bank.book.id!==base.catalog.book.id)throw Error('Unexpected edition');
    const lessons=bank.lessons.concat(bank.supportingTheory);
    root.addGrade9RightAngles(lessons);
    const entries=lessons.map(({id,revision,kind,title,status,source})=>({id,revision,kind,title,status,source}));
    return {catalog:{schemaVersion:1,inventoryComplete:true,book:bank.book,entries},lessons,
      sceneViewer:root.GradeNineViewer,sourceInventory:bank.sourceInventory,
      ninth:{range,title,ownChapter:bank.lessons[0].source.chapter}};
  }
  function chapterUrl(chapter,id=''){
    return '?chapter='+chapter+(id?'#'+id:'');
  }
  function ninthNavigation(doc,main,bundle,available,el){
    const {title,range,ownChapter}=bundle.ninth;
    // Keep a deep link's chapter selected when returning to the catalogue.
    const search = new URLSearchParams(root.location.search);
    if (search.get('chapter') !== String(range[0])) {
      search.set('chapter',range[0]);
      root.history.replaceState(null,'','?'+search+root.location.hash);
    }
    const nav=el('nav',undefined,{class:'grade-route-links','aria-label':'По задачнику', 'data-ninth-nav':''});
    const link=(label,href)=>el('a',label,{href});
    main.before(nav);
    function update(){
      const hash=root.location.hash;
      const row=available.get(hash.slice(1));
      const home=link('← Все классы',root.location.pathname);
      nav.replaceChildren(home);
      const back=main.querySelector('.textbook-lesson-header button');
      if(row&&back){
        back.textContent='← К списку главы';
        const id=ref.exec(hash);
        if(!id||!ninthRange(id[1],+id[2]))return;
        try {root.localStorage.setItem('mathexam.atanasyan9.last.v1',row.id);} catch {}
        const kind=id[1],n=+id[2],part=+id[3],label=kind==='main'?'№ ':'п. ';
        const key=(number,p)=>'atanasyan-7-9-'+kind+'-'+number+'-part-'+p;
        const go=(text,number,p=1)=>{
          const group=ninthRange(kind,number);
          if(group)nav.append(link(text,chapterUrl(group[0],key(number,p))));
        };
        if(part>1)go('← Часть '+(part-1),n,part-1);
        else go('← '+label+(n-1),n-1);
        if(available.has(key(n,part+1)))go('Часть '+(part+1)+' →',n,part+1);
        else go(label+(n+1)+' →',n+1);
      }else{
        const heading=main.querySelector(':scope > h1');
        if(!heading)return;
        heading.textContent='9 класс · '+title;
        const count=main.querySelector('.course-coverage');
        count.textContent='Задачи № '+range[1]+'–'+range[2]+(range[3]?' · Теория, пункты '+range[3]+'–'+range[4]:'');
        if(count.nextElementSibling?.matches('p'))count.nextElementSibling.remove();
        main.querySelector('.book-inventory')?.remove();
        const filter=doc.getElementById('catalog-chapter');
        filter.value=ownChapter;
        filter.dispatchEvent(new root.Event('change'));
      }
    }
    update();
    new root.MutationObserver(update).observe(main,{childList:true});
  }
  function ninthEntry(doc,section,bundle,el){
    if(!/^https?:$/.test(root.location.protocol))return;
    const grade=el('details',undefined,{'data-grade-nine':''});
    grade.append(el('summary','9 класс · № 926–1431'));
    for(const [chapter,start,end,from,to] of ninth){
      const source=bundle.sourceInventory.chapters.find(c=>c.chapter===chapter);
      const name=source?.title||'Задачи повышенной трудности';
      const line=el('div',undefined,{class:'grade-route-links'});
      line.append(el('a',name+' · № '+start+'–'+end+(from?' · п. '+from+'–'+to:''),{href:chapterUrl(chapter)}));
      grade.append(line);
    }
    grade.append(el('a','Уроки и короткие проверки за 9 класс',{href:'/school/atanasyan9/'}));
    section.append(grade);
    // Preserve the old anchor destinations as a fallback and for new tabs.
    doc.addEventListener('click',event=>{
      const a=event.target.closest?.('a[href^="/school/atanasyan9/"]');
      if(!a||event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
      if(a.id==='grade9-course'){
        event.preventDefault();
        grade.open=true;
        grade.querySelector('summary').focus();
        grade.scrollIntoView({block:'start'});
      }else if(a.search.startsWith('?chapter=')){
        event.preventDefault();
        root.location.assign(a.search+a.hash);
      }
    });
  }
  function mount(container, bundle, app, available) {
    const doc=container.ownerDocument, main=container.querySelector('main');
    if(!main) return;
    const el=(tag,text,attrs={})=>{
      const n=doc.createElement(tag);
      if(text!==undefined)n.textContent=text;
      for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);
      return n;
    };
    root.addEventListener('hashchange',()=>{
      const id=ref.exec(root.location.hash);
      if(!id||available.has(id[0].slice(1)))return;
      const next=ninthRange(id[1],Number(id[2]));
      if(next&&next!==bundle.ninth?.range)root.location.assign(chapterUrl(next[0])+id[0]);
      else if(!next&&bundle.ninth)root.location.assign(root.location.pathname+id[0]);
    });
    if(bundle.ninth)return ninthNavigation(doc,main,bundle,available,el);
    const routes=plan(bundle,available);
    const section=el('section',undefined,{class:'grade-route','aria-label':'Маршруты по учебнику','data-grade-routes':''});
    section.append(el('h2','Выбери класс и тему'),el('p','Сначала теория, затем задачи. Все номера соответствуют изданию 2023 года.'));
    function links(parent,items,kind,title) {
      const heading=el('h4',title), grid=el('div',undefined,{class:'grade-route-links'});
      parent.append(heading,grid);
      for(const item of items) {
        const prefix=kind==='theory'?'п. ':'№';
        if(!item.cards.length) {
          grid.append(el('span',prefix+item.number+' — готовится',{class:'grade-route-pending'}));
          continue;
        }
        for(const [i,card] of item.cards.entries()) {
          const label=prefix+item.number+(card.source.subpart?' '+card.source.subpart:item.cards.length>1?' · '+(i+1):'');
          const a=el('a',label,{href:'#'+card.id,'data-route-card':card.id,title:root.GeometryTextbook.lessonTitle(card)});
          a.setAttribute('aria-label',a.title);
          a.addEventListener('click',event=>{
            if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||event.button!==0)return;
            if(app.open(card.id)) {
              event.preventDefault();
              main.scrollIntoView?.({block:'start'});
              const header=main.querySelector('h1');
              if(header){header.setAttribute('tabindex','-1');header.focus({preventScroll:true});}
            }
          });
          grid.append(a);
        }
        if(!item.complete)grid.append(el('span',prefix+item.number+' — не все части',{class:'grade-route-pending'}));
      }
    }
    const availableCount=items=>items.filter(i=>i.complete).length;
    const summary=(items,label)=>availableCount(items)+'/'+items.length+' '+label;
    for(const route of routes) {
      const grade=el('details',undefined,{'data-route-grade':route.grade});
      grade.append(el('summary',route.grade+' класс · №'+route.exerciseRange.join('–')),
        el('p',route.availableExercises+'/'+route.exerciseCount+' номеров задач · '+route.availableTheory+'/'+route.theoryCount+' пунктов теории доступны по каталогу.'));
      for(const ch of route.chapters) {
        const chapter=el('details',undefined,{'data-route-chapter':ch.roman});
        chapter.append(el('summary',ch.roman+'. '+ch.title+' · '+summary(ch.tasks,'номеров')));
        for(const p of ch.paragraphs) {
          const paragraph=el('details',undefined,{'data-route-paragraph':p.number});
          paragraph.append(el('summary','§'+p.number+'. '+p.title));
          links(paragraph,p.theory,'theory','1. Разбери теорию');
          links(paragraph,p.tasks,'main','2. Реши задачи');
          chapter.append(paragraph);
        }
        const extra=el('details');
        extra.append(el('summary','Дополнительные задачи главы'));
        links(extra,ch.additional,'main','Задачи для повторения');
        chapter.append(extra);
        const check=el('details');
        check.append(el('summary','Вопросы для самопроверки'));
        links(check,ch.review,'selfcheck','Ответь своими словами');
        chapter.append(check);grade.append(chapter);
      }
      const advanced=el('details',undefined,{'data-route-advanced':route.grade});
      advanced.append(el('summary','Задачи повышенной трудности · '+summary(route.advanced,'номеров')));
      links(advanced,route.advanced,'main','Задачи повышенной трудности');
      grade.append(advanced);
      section.append(grade);
    }
    ninthEntry(doc,section,bundle,el);
    function attach() {
      const heading=main.querySelector(':scope > h1');
      if(heading&&!section.isConnected)heading.after(section);
    }
    // The existing engine replaces the contents of main on entry and return.
    // Keep expanded chapters in this DOM node, not in a second progress store.
    attach();
    const observer=new root.MutationObserver(attach);
    observer.observe(main,{childList:true});
  }
  const api={plan,mount,loadNinth,ninthRange};
  root.GeometryGradeRoutes=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window==='undefined'?globalThis:window);
