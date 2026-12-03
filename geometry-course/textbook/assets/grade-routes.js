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
  function mount(container, bundle, app, available) {
    const doc=container.ownerDocument, main=container.querySelector('main');
    if(!main) return;
    const routes=plan(bundle,available);
    const el=(tag,text,attrs={})=>{
      const n=doc.createElement(tag);
      if(text!==undefined)n.textContent=text;
      for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);
      return n;
    };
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
    const teacherGuide = el('p');
    teacherGuide.append(el('a', 'Для преподавателя. Как найти вспомогательную линию в задаче о серединах сторон', {
      href: '/articles/samostoyatelnoe-reshenie/serediny/'
    }));
    section.append(teacherGuide);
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
  const api={plan,mount};
  root.GeometryGradeRoutes=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window==='undefined'?globalThis:window);
