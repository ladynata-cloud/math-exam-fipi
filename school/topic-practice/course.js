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
  const params=new URLSearchParams(location.search);
  const personal=window.self===window.top&&!['board','room','embed','embedded','groupLesson'].some(k=>params.has(k));
  const filters=new Map();
  // The choice belongs to this browser tab. A shared URL must open its topic.
  try {if(personal && senior && sessionStorage.getItem(key+'basic')==='1')filters.set('basic',true);}catch {}
  function basicOnly(on) {
    filters.set('basic',on);
    try {if(personal)sessionStorage.setItem(key+'basic',on?'1':'0');}catch {}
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
    if(!personal||memory.has(k))return memory.get(k);
    try {return JSON.parse(localStorage.getItem(key+k));}
    catch {offline();return memory.get(k);}
  }
  // The shared bookmark carries only a public, course-generated fragment.
  // Never send the draft or its score to the home page.
  function bookmark(n,finished=false){
    if(!personal || !book?.topics[n-1])return;
    const name='mathexam.bookmark.v1',ref=link(g,n);
    try {
      if(!finished)localStorage.setItem(name,JSON.stringify({type:'topic',ref}));
      else {
        const last=JSON.parse(localStorage.getItem(name));
        if(last?.type==='topic'&&last.ref===ref)localStorage.removeItem(name);
      }
    } catch {}
  }
  function write(k,value) {
    // A small pointer can still fit after a larger draft exceeded the quota.
    // In that case the previous durable bookmark must keep its destination.
    if(!personal||(k==='draft.last.'+g&&memory.size)){memory.set(k,value);return;}
    try {
      localStorage.setItem(key+k, JSON.stringify(value));
      memory.delete(k);
      if(k==='draft.last.'+g)bookmark(value);
    }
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
  // A draft is private input, never a solved step. Ignore replaced questions,
  // stale attempts and corrupt values rather than applying them to a new task.
  function draftFor(t,state){
    if(state.solved>=3)return null;
    const d=read('draft.'+g+'.'+t.n);
    if(!d||d.round!==state.round||d.step!==state.solved||
       typeof d.value!=='string'||d.value.length>40)return null;
    const variant=t.extension&&state.round&&read('variant.'+g+'.'+t.n)===state.round;
    const steps=variant?t.extension.repeat(state.round):t.steps;
    return d.question===steps[state.solved][0]?d:null;
  }
  function bindAnswer(input,t,state,question,feedback){
    const step=state.solved;
    const name='draft.'+g+'.'+t.n;
    let seen=draftFor(t,state);
    input.value=seen?.value||'';
    // Another tab can edit the very same question without advancing the step.
    // Also compare the value for drafts written before revisions were added.
    function current(){
      if(!input.isConnected||input.readOnly)return false;
      const saved=record(t.n);
      const latest=draftFor(t,state);
      if(saved.round===state.round&&saved.solved===step&&
         latest?.revision===seen?.revision&&latest?.value===seen?.value)return true;
      input.readOnly=true;
      const reopen=document.createElement('button');
      reopen.type='button';reopen.id='draft-reload';reopen.className='text';
      reopen.textContent='Открыть последнее сохранение';
      reopen.onclick=()=>{
        route(true);
        ($('#answer')||$('#work h2'))?.focus();
      };
      feedback.replaceChildren('В другой вкладке изменился ответ или шаг. Перед переходом можно скопировать свой ввод из поля. ',reopen);
      return false;
    }
    input.addEventListener('input',()=>{
      if(!current())return;
      const revision=Number.isSafeInteger(seen?.revision)?seen.revision+1:1;
      seen={step,round:state.round,question,value:input.value.slice(0,40),revision};
      write(name,seen);
      write('draft.last.'+g,t.n);
    });
    return current;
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
      const pending=read('draft.last.'+g);
      const recent=read('last.'+g);
      const viewed=track.find(t=>t.n===recent);
      const unfinished=t=>t?.extension?.pending?.(read)??t?.extension?.active(read);
      const draft=track.find(t=>t.n===pending&&(draftFor(t,info[t.n-1])?.value||unfinished(t)));
      const last=draft||viewed;
      const next=last&&(info[last.n-1].solved<3||unfinished(last))?last:
        track.find(t=>t.n>(last?.n||0)&&!info[t.n-1].done)||track.find(t=>!info[t.n-1].done)||last||track[0];
      const title=draft||unfinished(last)?'Продолжить':track.every(t=>info[t.n-1].done)?'Повторить':last?'Продолжить':'Начать';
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
      if(state.solved===3)bookmark(t.n,true);
    };
    write('last.'+g,t.n);write('grade',g);
    $('#view').innerHTML='<nav class="crumbs line" aria-label="Путь к теме"><a href="'+link(g)+'">← '+course(g)+'</a><span>'+author+' · с. '+t.page+'</span></nav>'+
      '<h1 class="topic-title" tabindex="-1">'+code(t)+'. '+esc(t.title)+'</h1>'+
      (g===6&&t.n===44&&window.self===window.top&&!['board','room','embed','embedded','groupLesson'].some(k=>new URLSearchParams(location.search).has(k))?'<div class="line" data-symmetry-lesson><a class="primary" href="/trainers/symmetry-6.html?book=merzlyak#task-2">Построить на сетке</a><a href="/trainers/symmetry-6.html?book=merzlyak#task-33">Найти ошибку в отражении</a><a href="/trainers/symmetry-6.html?book=merzlyak#task-5">Точка и центр</a><a href="/trainers/symmetry-6.html?book=merzlyak#task-6">Фигура и центр</a></div><p>Проверь свой чертёж. Ниже можно отдельно потренироваться считать клетки.</p>':'')+
      '<div class="practice"><div><section class="card" id="work" aria-label="Практика"></section>'+
      '<nav class="neighbors line" aria-label="Соседние параграфы">'+
      (previousTopic?'<a href="'+link(g,previousTopic)+'">← '+tag(previousTopic)+'</a>':'')+
      '<a href="'+link(g)+'">Оглавление</a>'+
      (nextTopic?'<a href="'+link(g,nextTopic)+'">'+tag(nextTopic)+' →</a>':'')+'</nav></div>'+
      '<aside><details id="idea"><summary>Вспомнить правило</summary><p>'+esc(t.idea)+'</p></details>'+
      '<div id="lab"></div><section class="share"><h2>Для занятия</h2><div id="share"></div></section></aside></div>';
    teacher(t);
    const baseTopic=t;
    // Rounds already in progress before variants shipped keep their original
    // coefficients until the learner explicitly starts another round.
    const variantKey='variant.'+g+'.'+t.n;
    function prepareRound() {
      if(baseTopic.extension && state.round && read(variantKey)===state.round)t={...baseTopic,steps:baseTopic.extension.repeat(state.round)};
      teacher(t);
    }
    if(t.extension&&state.round)prepareRound();
    function extra(finished=false) {
      if(!t.extension)return;
      const start=document.createElement('button');
      start.id='extra-start';
      start.className=finished?'primary':'text';
      start.textContent=t.extension.label(read);
      start.onclick=()=>openExtra(true);
      if(finished) {
        const actions=$('#work .finish');
        actions.querySelector('a').className='text';
        actions.prepend(start);
      } else $('#work').append(start);
    }
    function openExtra(focus) {
      t.extension.open({read,write,esc,focus,host:$('#work'),idea:$('#idea'),
        finishBookmark:()=>{if(!draftFor(t,record(t.n))?.value)bookmark(t.n,true);},
        sheet:$('#worksheet'),share:$('#share'),back:()=>{prepareRound();draw(true);}});
    }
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
        (next?'Перейти к '+tag(next)+' →':'Вернуться к темам')+'</a><button class="text" id="repeat">Решить ещё раз</button></div>';
      $('#repeat').onclick=()=>{
        if(t.extension && record(t.n).round!==state.round){lesson(baseTopic);return;}
        state.round++;state.solved=0;state.help=false;state.error=false;
        if(t.extension)write(variantKey,state.round);
        persist();
        if(t.extension){prepareRound();window.topicExperiment?.($('#lab'),g,t.n);}
        draw(true);
      };
      extra(true);
    }
    function draw(focus=false) {
      const i=state.solved;
      if(i===3){finish();if(focus)$('#work h2').focus();return;}
      const [q,answer,hint,explain,wrong,reaction]=t.steps[i];
      $('#work').innerHTML=progress(i)+completed(i)+
        '<h2 tabindex="-1">'+['С чего начать','Доведи решение до конца','Попробуй самостоятельно'][i]+'</h2>'+
        '<p id="question">'+esc(q)+'</p><form novalidate><label for="answer">Ответ</label>'+
        '<div class="response"><input id="answer" name="answer" type="text" inputmode="text" class="ym-disable-keys ym-hide-content" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="40" aria-describedby="question format feedback">'+
        '<button class="primary" type="submit">Проверить</button></div>'+
        '<small id="format">Подойдут целые числа, десятичные и обычные дроби.</small></form>'+
        '<div id="feedback" role="status"></div><button class="text" id="hint" aria-controls="tip" aria-expanded="false">Подсказка</button><p id="tip" hidden></p>';
      const input=$('#answer'), feedback=$('#feedback');
      const current=bindAnswer(input,t,state,q,feedback);
      if(focus)$('#work h2').focus();
      $('#hint').onclick=()=>{
        const tip=$('#tip');
        tip.hidden=!tip.hidden;
        $('#hint').setAttribute('aria-expanded',String(!tip.hidden));
        $('#hint').textContent=tip.hidden?'Подсказка':'Скрыть подсказку';
        tip.textContent=hint;
        state.help=true;persist();
      };
      const form=$('#work form');
      form.onsubmit=e=>{
        e.preventDefault();
        if(i!==state.solved||!current())return;
        const value=parse(input.value);
        if(!Number.isFinite(value)) {
          feedback.textContent='Запиши одно число, например 0,5 или 1/2. Делить на ноль нельзя.';
          input.setAttribute('aria-invalid','true');input.focus();return;
        }
        if(!same(value,answer)) {
          state.error=true;persist();
          feedback.textContent=same(value,wrong)?reaction:'Проверь ещё раз. '+hint;
          input.setAttribute('aria-invalid','true');input.focus();input.select();return;
        }
        if(i===2 && !state.first) {
          const prior=record(t.n);
          state.first=prior.first || ((state.help||prior.help||$('#idea').open)?'help':(state.error||prior.error)?'error':'clean');
        }
        if(draftFor(t,state))write('draft.'+g+'.'+t.n,null);
        state.solved++;state.help=false;state.error=false;
        if(state.solved===3)state.done=true;
        persist();
        $('#extra-start')?.remove();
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
      extra();
    }
    if(t.extension?.active(read))openExtra(false);
    else draw();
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
