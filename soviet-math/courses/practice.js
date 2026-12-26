'use strict';
(() => {
  const answerLimit=48;
  // Compare integers, decimals, ordinary and mixed fractions without rounding.
  function rational(text) {
    let s = text.trim().replace(/−/g, '-').replace(',', '.');
    if (s.length > answerLimit) return null;
    // The primary course groups the digits of whole numbers into thousands.
    if (/^[+-]?\d{1,3}(?:[ \u00a0\u202f]\d{3})+$/.test(s)) s=s.replace(/[ \u00a0\u202f]/g,'');
    let m = s.match(/^([+-]?)(?:(\d+)\s+)?(\d+)\s*\/\s*(\d+)$/);
    if (m) {
      const d = BigInt(m[4]), n = BigInt(m[3]);
      if (!d || (m[2] && n >= d)) return null;
      return [(m[1]==='-' ? -1n : 1n) * (BigInt(m[2] || '0') * d + n), d];
    }
    m = s.match(/^([+-]?)(\d*)(?:\.(\d+))?$/);
    if (!m || !(m[2] || m[3])) return null;
    return [(m[1]==='-' ? -1n : 1n) * BigInt(m[2]+(m[3] || '')), 10n ** BigInt((m[3] || '').length)];
  }
  const same = (x,y) => !!(x && y && x[0]*y[1]===x[1]*y[0]);
  const normalize=s=>s.toLowerCase().replaceAll('ё','е').replace(/\s+/g,' ').trim();
  // The citation above each construction can be copied into either search.
  const constructionCourses=['cuts','volumes','coordinates','angles','rotation','spheres','polyhedra'];
  const construction=course=>constructionCourses.includes(course);
  function constructionQuery(q) {
    return q.replace(/·/g,' ').replace(/\s+/g,' ').trim()
      .replace(/^(?:(?:(?:а\.\s*в\.\s*)?погорелов|геометрия|1982)(?=$|[\s,])[, ]*)+/,'')
      // Keep a printed page followed by an exercise out of the free-text
      // fallback. A partial number like 2 would otherwise match page 235.
      .replace(/^((?:§\s*\d+[, ]+)?)(?:с(?:тр)?\.?|(?:на )?страниц[ае])\s*(\d+(?:\s*[–−-]\s*\d+)?)(?:,\s*|\s+)((?:№|номер)\s*\d+(?:\s*\((?:[а-яa-z]|\d+)\))?)$/, '$1$3, с. $2');
  }
  function buildIndex(link) {
    const entries=buildReferences(link);
    if(link.dataset.part)for(const entry of entries)entry.headings.push('часть '+link.dataset.part);
    return entries;
  }
  function buildReferences(link) {
    // Each bridge card cites three editions. Match a combined query within
    // one edition and one source block, even when two books share a page.
    if(link.dataset.books){
      return JSON.parse(link.dataset.books).flatMap(({name,title,source})=>{
        const book=normalize(name);
        const author=book.split(/[, ]/)[0];
        return buildReferences({
          dataset:{source},textContent:link.dataset.source+' '+title
        }).map(entry=>{
          entry.author=author;
          entry.label=book+' '+entry.label;
          entry.headings.push(...(book.match(/часть ii?\b/g)||[]));
          return entry;
        });
      });
    }
    const source=normalize(link.dataset.source);
    const title=normalize(link.textContent).replace(source,' ')+' '+normalize(link.dataset.topics||'');
    // Keep a worked example from one section and a numbered problem from
    // the next on their own pages (Larichev, §§ 28–29).
    if(/ · с\. \d+ · § \d+ · /.test(source)){
      return source.split(/\s*·\s*(?=§)/).map(ref=>indexReferences(ref,title+' '+ref));
    }
    // Nikitin can refer to figures from different printed pages within
    // one lesson. Keep each drawing with its own paragraph and pages.
    if(source.startsWith('§') && source.includes('черт.')){
      const refs=[];
      for(const block of source.split(/\s*·\s*(?=§)/)){
        const header=block.match(/^§ \d+(?: · п\. \d+)?/)[0];
        let detail='';
        for(const piece of block.slice(header.length).split(' · ')){
          if(!piece)continue;
          detail+=' '+piece;
          if(/с\. \d+/.test(piece)){
            refs.push(header+detail);
            detail='';
          }
        }
      }
      if(refs.length)return refs.map(ref=>indexReferences(ref,title+' '+ref));
    }
    // Theory may cite both volumes. A later exercise can refer back to
    // the first one, so collect every fragment of the same volume.
    const volumes=new Map();
    for(const fragment of source.split(/(?=часть ii?\b)/)){
      const part=fragment.match(/^часть ii?\b/)?.[0] || '';
      volumes.set(part,(volumes.get(part)||'')+fragment);
    }
    return Array.from(volumes.values(),text=>indexReferences(text,title+' '+text));
  }
  function indexReferences(source,label) {
    const headings=source.match(/(?:группа [абв]|глава (?:\d+|[ivx]+)|часть ii?)(?=$|[^0-9а-яa-z])/g)||[];
    const index={label,exercises:new Map(),pages:[],points:[],sections:[],figures:[],headings};
    // An exercise can have a subitem and its own printed page. The pages
    // of the accompanying theorem or figure do not identify the exercise.
    const exercise=/№\s*(\d+(?:\.\d+)?)(?:\s*\(([а-яa-z]|\d+)\))?(?:\s*(?:[,·]\s*с\.|на странице)\s*(\d+)(?:–(\d+))?)?/g;
    for(const [,num,letter,start,end] of source.matchAll(exercise)){
      index.exercises.set(num,{letter,first:Number(start),last:Number(end||start)});
    }
    // Require a word boundary so "рис. 10" cannot be read as "с. 10".
    const pattern=/(?:^|[^а-яa-z])(рис\.|черт\.|с\.|стр\.|страниц[еаы]?|§§?|пп?\.)\s*(\d+(?:\s*[–−-]\s*\d+)?(?:,\s*\d+(?:\s*[–−-]\s*\d+)?)*)/g;
    for(const [,prefix,ranges] of source.matchAll(pattern)) {
      const list=prefix.startsWith('с')?index.pages:prefix.startsWith('§')?index.sections:
        prefix.startsWith('п')?index.points:index.figures;
      for(const pair of ranges.split(',')){
        const [a,b]=pair.trim().split(/\s*[–−-]\s*/).map(Number);
        list.push([a,b||a]);
      }
    }
    return index;
  }
  function matchesText(volumes,q) {
    if(!q)return true;
    q=q.replace(/(^|\s)(?:часть\s+|ч\.\s*)(ii?|[12])\b,?/g,(_,space,part)=>space+'часть '+(part==='1'?'i':part==='2'?'ii':part)+' ').replace(/[,·.]+$/,'').trim();
    return volumes.some(index=>matchesVolume(index,q));
  }
  function matchesVolume(index,q) {
    const within=(list,num)=>list.some(([a,b])=>num>=a && num<=b);
    // Match compound references exactly. In Makarychev a paragraph can
    // contain several points. Earlier courses use only one numbering system.
    if(index.author){
      const authors=q.match(/(?:^|\s)(?:ларичев|сканави)(?=[,\s]|$)/g)||[];
      if(authors.some(a=>a.trim()!==index.author))return false;
      q=q.replace(/(?:^|\s)(?:ларичев|сканави)(?=[,\s]|$),?/g,' ').trim();
    }
    let exact=true;
    q=q.replace(/(?:^|\s)(группа [абв]|глава (?:\d+|[ivx]+)|часть ii?)(?=\s|[,·]|$)[,·]?/g,(_,ref)=>{
      if(!index.headings.includes(ref))exact=false;
      return ' ';
    }).replace(/(?:^|\s)(§|п\.?|пункт|рис\.?|черт\.?)\s*(\d+)(?=$|[,·\s])[,·]?/g,(_,prefix,num)=>{
      let list=index.figures;
      if(prefix==='§')list=index.sections.length?index.sections:index.points;
      if(prefix.startsWith('п'))list=index.points.length?index.points:index.sections;
      if(!within(list,Number(num)))exact=false;
      return ' ';
    }).trim().replace(/\s+/g,' ');
    if(!exact || !q)return exact;
    const number=q.match(/^(?:№|номер)\s*(\d+(?:\.\d+)?)(?:\s*\(([а-яa-z]|\d+)\))?(?:\s*[,·]?\s*(?:с(?:тр)?\.?|(?:на )?страниц[ае])\s*(\d+)(?:\s*[–−-]\s*(\d+))?)?$/) || q.match(/^(\d+\.\d+)$/);
    if(number){
      const task=index.exercises.get(number[1]);
      if(!task || (number[2] && task.letter!==number[2]))return false;
      if(!number[3])return true;
      const start=Number(number[3]),end=Number(number[4]||number[3]);
      return task.first<=start && start<=end && end<=task.last;
    }
    const page=q.match(/^(?:с(?:тр)?\.?|страница)\s*(\d+)$/);
    if(page)return within(index.pages,Number(page[1]));
    if(/^\d+$/.test(q))return within(index.pages,Number(q))||within(index.points,Number(q))||
      within(index.sections,Number(q))||index.exercises.has(q);
    return q.split(' ').every(word=>index.label.includes(word));
  }
  if (typeof module === 'object' && module.exports) {
    module.exports = {rational,same,buildIndex,matchesText,normalize};
    return;
  }
  const one = (selector,root=document) => root.querySelector(selector);
  const all = (selector,root=document) => Array.from(root.querySelectorAll(selector));
  const id = document.body.dataset.course;
  const solidGeometry=id==='rotation'||id==='spheres'||id==='polyhedra';
  const companion=id==='mistakes'||id==='bridge'||construction(id);
  const checkFullEntry=!id || companion || id==='larichev' || id==='larichev-ii' || id==='pogorelov-space' || id==='berezanskaya';
  const prefix = 'mathExam.sovietBooks.v1.';
  const notice = one('#storage');
  const memory = new Map();
  const fileKeys=location.protocol==='file:'?new Set():null;
  // A different key per exercise keeps unrelated attempts from colliding.
  let local = true;
  function fallback() {
    local = false;
    notice.hidden=false;
    // The page notice can be several screens away from the current answer.
    all('.task form').forEach(form=>{
      const input=one('input',form);
      const warning=one('.week-warning',form.closest('.week')||form) || document.createElement('p');
      warning.id='warning-'+input.id;
      warning.className='week-warning';
      warning.textContent='Браузер не сохраняет новые ответы. Запиши их в тетради до ухода со страницы.';
      warning.hidden=false;
      form.append(warning);
      input.setAttribute('aria-describedby',input.getAttribute('aria-describedby')+' '+warning.id);
    });
    notice.textContent='Браузер не сохраняет ответы. Можно заниматься до закрытия страницы.';
  }
  function read(key,fresh=false) {
    fileKeys?.add(key);
    if (!fresh && memory.has(key)) return memory.get(key);
    if (local) try {
      const value = localStorage.getItem(prefix+key);
      if (!value) {memory.delete(key);return null;}
      try { const parsed=JSON.parse(value);memory.set(key,parsed);return parsed; } catch {memory.delete(key);return null;}
    } catch { fallback(); }
    return memory.get(key)??null;
  }
  function write(key,value) {
    memory.set(key,value);
    if (local) try { localStorage.setItem(prefix+key,JSON.stringify(value)); }
    catch { fallback(); }
  }
  // A page restored by Back/Forward may have missed changes in a different tab.
  window.addEventListener('storage',event=>{
    if(!local)return;
    if(event.key===null)memory.clear();
    else if(event.key.startsWith(prefix))memory.delete(event.key.slice(prefix.length));
  });
  window.addEventListener('pageshow',event=>{if(local && event.persisted)memory.clear();});
  const validId = value => typeof value==='string' && /^[a-z][a-z0-9-]*$/.test(value);
  function refreshTrails() {
    all('.trail').forEach(block=>{
      const items=all('[data-step]',block);
      const count=items.filter(item=>{
        const done=[0,1,2].every(k=>read(item.dataset.step+'-'+k)?.done===true);
        item.classList.toggle('visited',done);
        return done;
      }).length;
      one('.trail-count',block).textContent=count?' · пройдено '+count+' из '+items.length:'';
    });
  }
  // Lesson completions are read from the same three exercise keys as in
  // refreshTrails. A weekly question is tracked separately from those keys.
  const storageKeys=new Map(), cardState=new Map();
  // WebKit can stop delivering storage events to a reloaded file: tab.
  // Include the records read to count linked lessons, even if they
  // didn't exist when this local file first opened.
  function watchFile(refresh){
    if(!fileKeys || !local)return;
    const timer=setInterval(()=>{
      if(!local){clearInterval(timer);return;}
      if(document.hidden)return;
      let changed=false;
      for(const name of fileKeys){
        const before=memory.get(name)??null;
        const after=read(name,true);
        if(!local)return;
        if(JSON.stringify(before)===JSON.stringify(after))continue;
        const box=storageKeys.get(prefix+name);
        if(box)cardState.get(box).sync();
        changed=true;
      }
      if(changed)refresh();
    },2000);
  }
  function refreshPlans(){
    for(const plan of all('.week-plan')){
      let lessons=0,solved=0,first=null;
      const weeks=all('.week',plan);
      for(const [i,week] of weeks.entries()){
        const count=all('[data-reading]',week).filter(a=>{
          const done=[0,1,2].every(k=>read(a.dataset.reading+'-'+k)?.done===true);
          one('strong',a).hidden=!done;
          return done;
        }).length;
        lessons+=count;
        const task=one('.task',week);
        const done=task.classList.contains('solved');
        const pending=task.classList.contains('needs-repeat');
        if(done)solved++;
        if(!first && (count<2 || !done || pending))first=[i,week.id];
        const state=pending?'Повтори задачу':done?'Задача решена ✓':task.classList.contains('started')?'Задача начата':'';
        const label=[count?'Уроки '+count+'/2':'',state].filter(Boolean).join(' · ');
        one('.week-state',week).textContent=label;
      }
      one('.plan-count',plan).textContent='Уроки '+lessons+'/'+weeks.length*2+' · Задачи '+solved+'/'+weeks.length;
      const go=one('.plan-next',plan);
      go.href='#'+(first?first[1]:weeks[0].id);
      go.textContent=!first?'План пройден · начать повторение →':
        'К неделе '+(first[0]+1)+' →';
    }
  }
  function showWeek(moveFocus){
    const target=document.getElementById(location.hash.slice(1));
    if(!target?.matches('.week,.week-plan'))return;
    target.closest('.week-plan').open=true;
    target.open=true;
    if(moveFocus)one('summary',target).focus({preventScroll:true});
    target.scrollIntoView();
  }

  // Each lesson has a complete sequence for readers without JavaScript.
  // Change only the selected diagram, leaving exercise state and focus intact.
  if(construction(id)){
    all('.cut-example').forEach(section=>{
      const controls=one('.cut-controls',section);
      const buttons=all('button',controls),views=all('.cut-view',section);
      function show(index){
        buttons.forEach((button,j)=>button.setAttribute('aria-pressed',String(j===index)));
        views.forEach((view,j)=>{view.hidden=j!==index;});
      }
      buttons.forEach((button,i)=>button.addEventListener('click',()=>show(i)));
      show(0);
      controls.hidden=false;
    });
  }

  const picture=one('.week-picture');
  if(picture?.showModal){
    const region=one('div',picture);
    all('.week-zoom').forEach(button=>{
      button.hidden=false;
      button.addEventListener('click',()=>{
        const figure=button.closest('figure');
        const week=figure.closest('.week');
        const svg=one('svg',figure);
        one('#picture-title',picture).textContent=week?one('summary span',week).textContent:
          one('h2',figure.closest('.lesson')).textContent+(figure.closest('.task')?' · Новая задача':'');
        region.replaceChildren(svg.cloneNode(true));
        picture.showModal();
        region.scrollLeft=0;
        region.scrollTop=0;
      });
    });
    picture.addEventListener('close',()=>{
      region.replaceChildren();
      // A rotation or End may have scrolled the page behind the diagram.
      // Follow native focus restoration only if the opener is now off screen.
      const opener=document.activeElement;
      if(construction(id) && opener?.matches('.cut-view .week-zoom')){
        const {top,bottom}=opener.getBoundingClientRect();
        if(top<0 || bottom>innerHeight)opener.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
      }
    });
  }

  if (!id) {
    const find=one('#find-all');
    const choose=one('#pick-book');
    const show=one('#all-hits');
    const cards=all('[data-book]');
    const tabs=all('[data-show]');
    const aliases=new Map();
    for(const card of cards){
      const citation=normalize(one('.author',card).textContent);
      const words=citation.replace(' и др.','').split(/ и | · /);
      if(card.dataset.coauthors)words.push(...normalize(card.dataset.coauthors).split(' '));
      aliases.set(card.dataset.book,words);
    }
    for(const key of constructionCourses)aliases.set(key,aliases.get('pogorelov-space'));
    const namesInPrint=new Set(Array.from(aliases.values()).flat());
    const grade=one('#pick-grade');
    const summary=one('.shelf-results');
    function selectSubject(subject){
      for(const tab of tabs)tab.setAttribute('aria-pressed',String(tab.dataset.show===subject));
      const level=Number(grade.value);
      let count=0;
      for(const card of cards){
        const [start,end=start]=card.dataset.grades.split('-').map(Number);
        const wrongSubject=subject && subject!==card.dataset.subject;
        card.hidden=!!(wrongSubject || (level && (level<start || level>end)));
        if(!card.hidden)count++;
      }
      for(const row of all('.shelf'))row.hidden=!one('[data-book]:not([hidden])',row);
      summary.hidden=!subject && !level;
      one('#shelf-count').textContent=count?'Курсов в подборке · '+count:
        'Для этого класса по выбранному предмету курсов пока нет. Попробуй соседний класс.';
    }
    function refreshShelf(){
      selectSubject(tabs.find(tab=>tab.getAttribute('aria-pressed')==='true').dataset.show);
    }
    tabs.forEach(tab=>tab.addEventListener('click',()=>selectSubject(tab.dataset.show)));
    grade.addEventListener('change',refreshShelf);
    one('#reset-shelf').addEventListener('click',()=>{
      grade.value='';
      selectSubject('');
      tabs[0].focus();
    });
    one('.shelf-tools').hidden=false;
    const hits=all('.hit').map(el=>[el,buildIndex(el)]);
    let expanded=false;
    function lookup(more=false){
      expanded=more;
      const book=choose.value;
      // Parse the printed author line before interpreting the remaining
      // query. Leaving «и» in front of № 2 would also find № 277.
      const keys=normalize(find.value).replace(/^под ред\.\s*/,'')
        .replace(/(?:^|\s)(?:[а-я]\.\s*){2}([а-я-]+)(?=\s|[,·]|$)/g,
          (full,name)=>namesInPrint.has(name)?' '+name:full)
        .split(/\s+/).map(word=>word.replace(/[,·]$/,'')).filter(Boolean);
      const names=keys.filter(word=>namesInPrint.has(word));
      const q=keys.filter((word,i)=>{
        if(namesInPrint.has(word))return false;
        if(word==='и' && namesInPrint.has(keys[i-1]) &&
          (namesInPrint.has(keys[i+1]) || /^др\.?$/.test(keys[i+1])))return false;
        return !(/^др\.?$/.test(word) && keys[i-1]==='и' && namesInPrint.has(keys[i-2]));
      }).join(' ');
      let total=0;
      const cutQuery=constructionQuery(q);
      const filter=!!(q||book||names.length);
      for(const [el,idx] of hits){
        const match=filter && (!book || book===el.dataset.volume) &&
          names.every(word=>aliases.get(el.dataset.volume).includes(word)) &&
          matchesText(idx,construction(el.dataset.volume)?cutQuery:q);
        if(match)total++;
        el.hidden=!match || (!expanded && total>6);
      }
      one('.hits').hidden=!total;
      one('#find-count').hidden=!filter;
      one('#find-count').textContent=total?'Найдено уроков · '+total:'Совпадений нет. Попробуй одно слово, «с. 25» или «№ 4.036».';
      show.hidden=total<=6 || expanded;
    }
    find.addEventListener('input',()=>lookup());
    choose.addEventListener('change',()=>lookup());
    show.addEventListener('click',()=>{
      lookup(true);
      all('.hit:not([hidden])')[6]?.focus();
    });
    one('.finder').hidden=false;
    all('.week .format').forEach(el=>el.hidden=false);
    all('.week .task').forEach(prepare);
    function shelf() {
      const last = read('last');
      const resume = one('#resume');
      resume.hidden=true;
      cards.forEach(card => {
        const name=card.dataset.book;
        const count=read(name+'.count'), total=Number(card.dataset.total);
        const line=one('.tally',card);
        line.hidden=true;
        if (Number.isInteger(count) && count>0 && count<=total) {
          line.textContent='Пройдено уроков · '+count+' из '+total;
          line.hidden=false;
        }
        const lesson=read(name+'.last');
        if (last===name && validId(lesson) &&
            (hits.some(([el])=>el.dataset.volume===name && el.hash==='#'+lesson) || (/^check-[1-6]$/.test(lesson) && Number(lesson.slice(6))<=total/6))) {
          resume.href=card.getAttribute('href')+'#'+lesson;
          resume.textContent='Продолжить · '+one('h2',card).textContent+' · '+one('.author',card).textContent+' →';
          resume.hidden=false;
        }
      });
      refreshTrails();
      refreshPlans();
    }
    shelf();
    lookup();
    showWeek(false);
    window.addEventListener('hashchange',()=>{
      if(picture?.open){
        // Closing the dialog restores its opener, often in a different week.
        picture.close();
        const target=document.getElementById(location.hash.slice(1)) || one('main');
        if(target && !target.matches('.week,.week-plan')){
          if(target.tabIndex<0 && !target.hasAttribute('tabindex')){
            target.tabIndex=-1;
            target.addEventListener('blur',()=>target.removeAttribute('tabindex'),{once:true});
          }
          target.focus({preventScroll:true});
        }
      }
      showWeek(true);
    });
    one('#weeks')?.addEventListener('click',event=>{
      const summary=event.target.closest('.week>summary,.week-plan>summary');
      if(summary){
        const panel=summary.parentElement;
        const before=location.hash;
        requestAnimationFrame(()=>{
          if(location.hash!==before)return;
          const current=document.getElementById(before.slice(1));
          if(!panel.open && (!current || !panel.contains(current)))return;
          const target=panel.open?panel:panel.parentElement;
          // Keep the address of a manually opened week, without adding
          // a history entry or scrolling away from the summary.
          try{history.replaceState(history.state,'','#'+target.id);}catch{}
        });
        return;
      }
      const a=event.target.closest('a');
      if(a?.getAttribute('href')===location.hash)showWeek(true);
    });
    window.addEventListener('pageshow',event=>{
      if(event.persisted && local)cardState.forEach(state=>state.sync());
      refreshShelf();
      shelf();
      lookup(expanded);
      // WebKit can put the next Tab after the entire details element when
      // returning from a lesson. Wait for fragment navigation to finish,
      // and leave a restored page or an already focused control alone.
      if(!event.persisted)requestAnimationFrame(()=>{
        if(document.activeElement===document.body)
          one('.week:target[open]>summary,.week-plan:target[open]>summary')?.focus({preventScroll:true});
      });
    });
    window.addEventListener('storage',event=>{
      if(!local || (event.key && !event.key.startsWith(prefix)))return;
      if(event.key===null)cardState.forEach(state=>state.sync());
      const box=storageKeys.get(event.key);
      if(box)cardState.get(box).sync(event);
      shelf();
    });
    watchFile(shelf);
    return;
  }
  // Short placement questions are independent of the student's graded work.
  // Keep them in this tab only. A hint or a mistake flags a skill to review.
  function setupPlacement(area){
    const cards=all('.try',area), advice=one('.advice',area);
    const list=one('ol',advice);
    const focus=el=>{el.focus({preventScroll:true});el.scrollIntoView({block:'center'});};
    function finish(){
      const n=list.children.length;
      advice.hidden=false;
      one('h2',advice).textContent='Самостоятельно с первого раза · '+(cards.length-n)+' из '+cards.length;
      one('p',advice).textContent=n?'Начни с первого урока в списке. Сюда попали темы, где была ошибка, подсказка или пропуск.':
        'Все задачи решены самостоятельно. Попробуй последнюю проверочную работу. По её итогам выбери, что стоит повторить.';
      list.hidden=!n;
      one('.last-check',advice).hidden=!!n;
      focus(one('h2',advice));
    }
    const reset=cards.map((card,i)=>{
      const input=one('input',card), form=one('form',card);
      const skip=one('.omit',card), feedback=one('.feedback',card);
      const tip=one('.tip',card), explain=one('.explain',card);
      const answer=rational(card.dataset.answer);
      if(checkFullEntry)input.removeAttribute('maxlength');
      let review=false;
      function show(omitted){
        if(form.hidden)return;
        review=review || omitted || tip.open;
        form.hidden=tip.hidden=true;
        if(review){
          const li=document.createElement('li');
          li.append(one('a',explain).cloneNode(true),one('small',explain).cloneNode(true));
          list.append(li);
        }
        feedback.classList.add('answered');
        feedback.textContent=omitted?'Разберём этот шаг.':review?'Верно. Урок добавлен в рекомендации.':'Верно с первой попытки!';
        explain.hidden=false;
        feedback.focus({preventScroll:true});
        feedback.scrollIntoView({block:'start'});
      }
      tip.addEventListener('toggle',()=>{if(tip.open)review=true;});
      skip.addEventListener('click',()=>show(true));
      form.addEventListener('submit',event=>{
        event.preventDefault();
        if(form.hidden)return;
        if(checkFullEntry && input.value.length>answerLimit){
          feedback.textContent='В ответе больше '+answerLimit+' знаков. Сократи запись.';
          input.focus();input.select();
          return;
        }
        const value=rational(input.value);
        if(same(value,answer)){show(false);return;}
        if(!value)feedback.textContent='Введи одно число, например −3, 1/2 или 0,5. В знаменателе нельзя ставить ноль.';
        else{
          review=true;
          feedback.textContent=same(value,rational(card.dataset.wrong))?one('.specific',card).textContent:
            'Проверь этот шаг. '+one('p',tip).textContent;
        }
        input.focus();input.select();
      });
      one('.next',card).addEventListener('click',()=>{
        card.hidden=true;
        if(i===cards.length-1)finish();
        else{cards[i+1].hidden=false;focus(one('.prompt',cards[i+1]));}
      });
      return ()=>{
        review=false;
        card.hidden=i!==0;
        form.hidden=tip.hidden=tip.open=false;
        explain.hidden=true;
        feedback.textContent=input.value='';
        feedback.classList.remove('answered');
      };
    });
    one('.restart',area).addEventListener('click',()=>{
      advice.hidden=true;
      list.replaceChildren();
      reset.forEach(fn=>fn());
      focus(one('.prompt',cards[0]));
    });
    area.hidden=false;
  }
  const placement=one('.placement');
  if(placement)setupPlacement(placement);
  const program=one('#program');
  const chapters=all('.lesson');
  // With scripting a lesson replaces the program. In the static document
  // each lesson instead sits below the book title.
  chapters.forEach(c=>one('h2',c).setAttribute('aria-level','1'));
  const links=all('.toc-link');
  const reviewCount=all('.toc-link.review').length, taskCount=all('.task').length;
  const start=one('#start');
  const originalTitle=document.title;
  const queries=links.map(buildIndex);
  const repeatPanel=one('#revisit');
  const search=one('#search'), kind=one('#filter-kind'), matches=one('#matches');
  const completed=chapter=>all('.solved',chapter).length===3;
  let active=null, pendingRepeat=null;
  function filter(){
    const value=normalize(search.value),mode=kind.value;
    const q=construction(id)?constructionQuery(value):value;
    let found=0;
    links.forEach((link,i)=>{
      const status=mode==='all' ||
        (mode==='lessons' && !link.classList.contains('review')) ||
        (mode==='models' && link.classList.contains('with-model')) ||
        (mode==='checks' && link.classList.contains('review')) ||
        (mode==='started' && link.classList.contains('partway')) ||
        (mode==='todo' && !link.classList.contains('complete')) ||
        (mode==='repeat' && link.classList.contains('needs-work')) ||
        mode===link.closest('.stage').id;
      link.hidden=!(status && matchesText(queries[i],q));
      if(!link.hidden)found++;
    });
    all('.unit,.stage').forEach(section=>section.hidden=!one('.toc-link:not([hidden])',section));
    const empty=mode==='repeat' && !q?'Очередь повторения пуста.':
      mode==='started' && !q?'Нет незаконченных занятий.':'Ничего не найдено. Измени запрос или фильтр.';
    one('[role="status"]',matches).textContent=found?'Найдено занятий · '+found:empty;
    matches.hidden=!q && mode==='all';
  }
  function clearFilters(){
    search.value='';
    kind.value='all';
    filter();
  }
  function progress(){
    let count=0, reviews=0, first=0;
    chapters.forEach((chapter,i)=>{
      const done=all('.solved',chapter).length, solo=all('.independent',chapter).length;
      const pending=all('.needs-repeat',chapter).length;
      first+=solo;
      if(done===3){
        if(chapter.id.startsWith('check-'))reviews++;
        else count++;
      }
      const link=links[i];
      link.classList.toggle('complete',done===3);
      link.classList.toggle('partway',done<3 && (done>0 || !!one('.started',chapter)));
      link.classList.toggle('needs-work',!!pending);
      const status=one('.state',link);
      const summary=done===3?'Пройдено':done?'Решено '+done+' из 3':link.classList.contains('partway')?'Начато':'';
      status.textContent=summary+(pending?' · На повторение '+pending:'');
      one('.score',chapter).textContent='Решено '+done+' из 3 · Сразу без помощи '+solo;
    });
    const info=one('#progress');
    info.textContent=(id==='mistakes'?'Завершено разборов ':companion?'Пройдено занятий ':'Пройдено уроков ')+count+' из '+(chapters.length-reviewCount)+
      (reviewCount?' · Проверочных '+reviews+' из '+reviewCount:'')+' · Сразу без помощи '+first+' из '+taskCount;
    info.hidden=false;
    const meter=one('progress');
    meter.hidden=false;
    meter.value=count+reviews;
    if(read(id+'.count')!==count)write(id+'.count',count);
    const last=read(id+'.last');
    const previous=chapters.findIndex(c=>c.id===last);
    if(previous>=0){
      // Continue from the current part even if the pupil skipped the basics.
      const next=chapters.slice(previous).concat(chapters.slice(0,previous)).find(c=>!completed(c));
      start.href='#'+(next||chapters[0]).id;
      start.textContent=next?'Продолжить →':companion?'Вернуться к началу →':'Перечитать курс →';
    }else{
      start.href='#'+chapters[0].id;
      start.textContent=companion?'Начать →':'Начать курс →';
    }
    const pending=all('.task.needs-repeat').length;
    repeatPanel.hidden=!pending;
    one('p',repeatPanel).textContent='На повторение · '+pending+'. Вернись к задачам, в которых была ошибка или подсказка.';
    refreshTrails();
    filter();
  }
  links.forEach(link=>{
    const span=document.createElement('small');
    span.className='state';
    link.lastElementChild.append(span);
  });
  function prepare(box){
    const key=(id||'weeks')+'.'+box.dataset.key;
    storageKeys.set(prefix+key,box);
    const form=one('form',box), input=one('input',form), submit=one('button',form);
    const result=one('.feedback',box), hint=one('.hint',box), solution=one('.answer',box);
    // Native maxlength truncates a paste before input fires. A prefix of a
    // longer decimal can be an exact answer. Keep the full edit on screen.
    if(checkFullEntry)input.removeAttribute('maxlength');
    function numberText(text){
      if(checkFullEntry && /^[+−-]?\d{1,3}(?:[ \u00a0\u202f]\d{3})+[.,]\d+$/.test(text.trim()))
        return text.trim().replace(/[ \u00a0\u202f]/g,'');
      return text;
    }
    function tooLong(){
      if(!checkFullEntry || input.value.length<=answerLimit)return false;
      result.textContent='В ответе больше '+answerLimit+' знаков. Сократи запись. Длинный ответ не сохраняется.';
      return true;
    }
    const correct=rational(box.dataset.answer);
    // A reduced answer is already in lowest terms in the course data.
    // Equal values with a different denominator still need work on form.
    function accepts(value,text){
      return same(value,correct) && (!box.hasAttribute('data-reduced') ||
        (value[1]===correct[1] && /^\+?\d+\s*\/\s*\d+$/.test(text.trim())));
    }
    const again=document.createElement('button');
    again.className='redo text-button';
    again.type='button';
    form.after(again);
    const savedState=(fresh=false)=>{
      const record=read(key,fresh);
      if(!record || typeof record.draft!=='string' || record.draft.length>answerLimit ||
        (record.done && !accepts(rational(record.draft),record.draft)))return {draft:''};
      return {...record};
    };
    let saved=savedState(), retry=null, editing=false;
    function mistake(value){
      if(box.hasAttribute('data-reduced') && same(value,correct)){
        result.textContent='Значение верное. Запиши несократимую дробь через косую черту. Если у числителя и знаменателя есть общий делитель больше единицы, раздели оба числа на него.';
        solution.hidden=false;
        return;
      }
      const typical=same(value,rational(box.dataset.wrong));
      const source=typical?one('.specific',box):one('p',hint);
      result.replaceChildren(typical?'':'Пока не сходится. ',...source.cloneNode(true).childNodes);
      solution.hidden=false;
    }
    function markResult(){
      const done=!!saved.done, helped=!!(saved.help||saved.error);
      const pending=done && (saved.pending===true || (saved.pending==null && helped));
      box.classList.toggle('solved',done);
      box.classList.toggle('started',!!(saved.draft||saved.help||saved.error));
      box.classList.toggle('independent',done&&!helped);
      box.classList.toggle('needs-repeat',pending);
      return {done,pending};
    }
    function restore(message,keepDetails=false){
      retry=null;
      editing=false;
      const {done,pending}=markResult();
      box.classList.remove('revising');
      input.value=saved.draft;
      input.readOnly=done;
      submit.hidden=done;
      hint.hidden=done;
      again.hidden=!done;
      again.textContent=pending?'Повторить без подсказки':'Решить ещё раз';
      solution.hidden=!done&&!saved.error;
      if(!keepDetails)hint.open=false;
      if(!keepDetails||solution.hidden)solution.open=false;
      result.textContent='';
      if(done)result.textContent=message || (saved.pending===true?'Верно. Задача осталась в повторении.':
        saved.reviewed && !pending?'Повторено самостоятельно.':
        saved.help?'Верно с помощью.':saved.error?'Теперь верно.':'Верно с первой попытки!');
      else if(saved.checked){
        const value=rational(numberText(saved.draft));
        if(value)mistake(value);
      }
    }
    form.hidden=false;
    restore();
    function retryTask(){
      // The original result is permanent. Starting or cancelling a repeat
      // never clears the first attempt or changes its independent score.
      if(!saved.done)return;
      retry={draft:''};
      box.classList.add('revising');
      input.value='';
      input.readOnly=false;
      hint.open=false;
      hint.hidden=false;
      solution.open=false;
      solution.hidden=true;
      submit.hidden=false;
      again.textContent='Отменить повторение';
      result.textContent=local?'Новая попытка. Первое решение сохранено.':
        'Новая попытка. Первое решение доступно только на этой странице.';
      input.focus();
    }
    cardState.set(box,{
      retryTask,
      cancel:()=>{if(retry)restore();},
      sync:event=>{
        const incoming=savedState();
        // Two tabs can both read a draft before either write arrives.
        // A late draft cannot undo a checked answer. Never recreate a
        // removed key or write back when restoring from browser history.
        if(saved.done && !incoming.done && event?.newValue!=null && typeof read(key)?.draft==='string'){
          write(key,saved);
          return;
        }
        if(retry && incoming.done){
          saved=incoming;
          markResult();
          return;
        }
        // Keep a local draft under the cursor, but never overwrite a
        // completed answer or forget a previous hint in a second tab.
        if(editing && input===document.activeElement && input.value!==incoming.draft && !incoming.done && !saved.done){
          if(incoming.error)saved.error=true;
          if(incoming.help)saved.help=true;
          return;
        }
        const keepDetails=!incoming.done && !saved.done;
        saved=incoming;
        restore('',keepDetails);
      }
    });
    again.addEventListener('click',()=>retry?restore():retryTask());
    function saveDraft(){
      const started=!!(saved.draft||saved.help||saved.error);
      const changed=started!==box.classList.contains('started');
      box.classList.toggle('started',started);
      write(key,saved);
      if(!id && changed)refreshPlans();
    }
    // A storage event from another tab may still be queued. Recheck the
    // record before an edit. Only input and submit can replace a draft.
    function canEdit(helpOnly=false){
      if(retry)return true;
      if(saved.done)return false;
      const latest=savedState(true);
      if(latest.done){
        saved=latest;
        restore();
        if(id)progress();else refreshPlans();
        return false;
      }
      if(helpOnly)saved=latest;
      else{
        if(latest.help)saved.help=true;
        if(latest.error)saved.error=true;
      }
      return true;
    }
    const recordHelp=()=>{
      if(!(hint.open||solution.open) || !canEdit(true))return;
      if(retry){retry.help=true;return;}
      // Opening an explanation records help against the latest answer,
      // including its feedback, even if this tab kept a different edit.
      saved.help=true;
      saveDraft();
      if(!tooLong())restore('',true);
    };
    hint.addEventListener('toggle',recordHelp);
    solution.addEventListener('toggle',recordHelp);
    input.addEventListener('blur',()=>{editing=false;});
    input.addEventListener('input',()=>{
      if(!canEdit())return;
      editing=true;
      if(tooLong())return;
      const attempt=retry||saved;
      result.textContent='';
      attempt.draft=input.value;
      attempt.checked=false;
      if(!retry)saveDraft();
    });
    form.addEventListener('submit',event=>{
      event.preventDefault();
      if(!canEdit())return;
      // Wait for the response and retry button to take their final positions.
      // On short screens keep the focused field available for corrections.
      if(checkFullEntry)queueMicrotask(()=>{
        const nearest={block:'nearest',inline:'nearest'};
        result.scrollIntoView(nearest);
        if(document.activeElement===input)input.scrollIntoView(nearest);
      });
      const attempt=retry||saved;
      if(tooLong()){input.focus();return;}
      const normalized=numberText(input.value);
      const value=rational(normalized);
      if(!value){
        result.textContent=/\/\s*0+\s*$/.test(input.value)?'Знаменатель не может быть нулём. Проверь дробь.':
          solidGeometry?'Запиши одно число, например 2/5 или 0,4.':'Запиши одно число, например −2, 0,75 или 3/4.';
        input.focus();
        return;
      }
      attempt.draft=input.value;
      attempt.checked=true;
      if(hint.open||solution.open)attempt.help=true;
      if(accepts(value,normalized)){
        let message='';
        if(retry){
          saved.pending=!!(retry.error||retry.help);
          saved.reviewed=!saved.pending;
          message=saved.pending?'Верно. Задача осталась в повторении.':'Повторено самостоятельно.';
        }else{
          // Older tabs validate completed records without decimal grouping.
          saved.draft=normalized;
          saved.done=true;
        }
        write(key,saved);
        const buttonFocused=document.activeElement===submit;
        restore(message);
        if(buttonFocused)result.focus({preventScroll:true});
        if(id)progress();else refreshPlans();
      }else{
        attempt.error=true;
        if(!retry)saveDraft();
        mistake(value);
        input.focus();
        input.select();
      }
    });
  }
  all('.task').forEach(prepare);
  // Native Tab scrolling can leave part of the focused control off screen.
  // Keep headings, pointer navigation and already visible controls in place.
  if(solidGeometry)document.addEventListener('focusin',({target})=>{
    if(!target.closest('article.lesson')||!target.matches('input,button,summary,a'))return;
    requestAnimationFrame(()=>{
      if(document.activeElement!==target||!target.matches(':focus-visible'))return;
      const r=target.getBoundingClientRect();
      if(r.height>0&&r.height<=innerHeight&&(r.top<0||r.bottom>innerHeight))
        target.scrollIntoView({block:'center',inline:'nearest'});
    });
  });
  all('.format, .filter, .print').forEach(el=>el.hidden=false);
  all('.print').forEach(button=>button.addEventListener('click',()=>window.print()));
  search.addEventListener('input',filter);
  kind.addEventListener('change',filter);
  one('#clear-search').addEventListener('click',()=>{clearFilters();search.focus();});
  one('#again').addEventListener('click',()=>{
    pendingRepeat=one('.task.needs-repeat');
    if(pendingRepeat)location.hash=pendingRepeat.closest('.lesson').id;
  });
  function route(move){
    if(picture?.open)picture.close();
    const hash=location.hash.slice(1);
    const next=chapters.find(c=>c.id===hash);
    if(active && active!==next)all('.revising',active).forEach(box=>cardState.get(box).cancel());
    chapters.forEach(c=>{c.hidden=c!==next;});
    program.hidden=!!next;
    if(next){
      // Keep the last textbook on the shelf when a pupil opens the companion exercises.
      if(!companion)write('last',id);
      write(id+'.last',next.id);
      document.title=one('h2',next).textContent+' · '+originalTitle;
    }else document.title=originalTitle;
    progress();
    if(!next && (hash==='base'||hash==='advanced') && document.getElementById(hash)){
      clearFilters();
      const stage=document.getElementById(hash);
      if(move)one('h2',stage).focus({preventScroll:true});
      stage.scrollIntoView();
    }else if(move && (next!==active || !next)){
      (next?one('h2',next):one('h1',program)).focus({preventScroll:true});
      window.scrollTo(0,0);
    }
    active=next;
    if(pendingRepeat){
      if(next?.contains(pendingRepeat)){
        cardState.get(pendingRepeat).retryTask();
        pendingRepeat.scrollIntoView({block:'center'});
      }
      pendingRepeat=null;
    }
  }
  one('.skip').addEventListener('click',event=>{
    event.preventDefault();
    (active?one('h2',active):one('h1',program)).focus();
  });
  const stageJump=one('.actions a[href="#advanced"],.actions a[href="#base"]');
  stageJump.addEventListener('click',event=>{
    if(location.hash===stageJump.hash){
      event.preventDefault();
      route(true);
    }
  });
  function refreshSession(){
    if(!local)return;
    cardState.forEach(state=>state.sync());
    progress();
  }
  window.addEventListener('pageshow',event=>{if(event.persisted)refreshSession();});
  window.addEventListener('storage',event=>{
    if(!local)return;
    if(event.key===null){refreshSession();return;}
    if(!event.key.startsWith(prefix))return;
    const box=storageKeys.get(event.key);
    if(box)cardState.get(box).sync(event);
    if(box || (companion && event.key===prefix+id+'.last'))progress();
    else refreshTrails();
  });
  watchFile(progress);
  route(false);
  window.addEventListener('hashchange',()=>route(true));
})();
