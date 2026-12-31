const before={
 7:[0,1,0,3,3,3,6,7,8,5,8,11,12,8,14,5,16,17,18,14,20,21,20,15,24,15,26,27,26,26,15,31,21,5,34,4,34,37,38,35,40,16,38,42,43,45,45,46,47],
 8:[705,720,2,3,2,5,6,701,8,702,10,11,11,13,14,11,703,17,18,704,17,18,22,22,22,25,26,723,28,29,29,29,32,32,7,35,18,37,38,38,38,41,42,42,707,45,46,46,734,49,50,45,52,53],
 9:[849,851,1,3,1,5,3,723,830,832,835,841,12,844,844,717,11,743,745,746,20,748,841,23,23,24,1,3,7,27,27,31,27,33,29,34,1,37,822,39,39,41,0,43,44,45,46,47,45,46,45,51,52,53,53]
};
const focusLab={71:[1,2],72:[6,7,8,9],73:[14,15],74:[16,17,18,19],75:[20,21,22],76:[26,27,28,29],77:[34,35,37,38,39],78:[42,43,45,46,47],81:[1,2,7],82:[13,14,15],83:[22,24,25,26,27],84:[28,29,30,32,34],85:[19,41,42,43],86:[45,46,47,48],87:[49,51,52,53,54],91:[2,3,5,7],92:[14,15,16,17],93:[18,19,20,21,24,25],94:[27,29,33,34,35,36],95:[41,42],96:[43,44,45,46,47,48,49,50,51,52,53,54,55]};
function foundation(t,practiceMode=false){
 let z=before[G][t.n-1];if(!z)return '';
 let g=z<100?G:Math.floor(z/100),u=DATA[g][z%100-1];
 return `<details class="base panel"><summary ${practiceMode?'onclick="markHelp(this)"':''}><span>Вспомнить основу</span><b>${math(u.title)}</b></summary><div class="stack tight"><p class="sm">${g} класс · ${caption(u)}</p><p>${math(u.rule)}</p><p class="border bold">${math(u.ex[0])}</p>${u.ex.slice(1).map((s,i)=>'<div class="step"><span class="badge">'+(i+1)+'</span><p>'+math(s)+'</p></div>').join('')}</div></details>`
}
function context(t){
 let k=G*10+t.ch;
 return `<aside class="stack">${backToBasics(t)}${focusLab[k].includes(t.n)?laboratory(k):'<details class="base panel"><summary><span>Опыт к главе '+t.ch+'</span><b>'+LABS[k][0]+'</b></summary>'+laboratory(k)+'</details>'}</aside>`
}

const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s));
const paths={arrow:'M4 12h15m-6-6 6 6-6 6',chev:'M9 5l7 7-7 7',back:'M20 12H5m6-6-6 6 6 6',check:'M4 13l5 5L20 6',chart:'M4 20h16M6 16v-4m6 4V4m6 12V8',search:'M20 20l-5-5M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0',user:'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4 21a8 7 0 1 1 16 0',book:'M12 6Q8 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',print:'M6 8V3h12v5M6 17H3V8h18v9h-3M6 14h12v7H6zM17 11h1',activity:'M2 12h5l4-9 4 18 3-9h4',close:'M5 5l14 14m0-14L5 19',bulb:'M9 21h6m-6-4v-2a7 7 0 1 1 6 0v2z',retry:'M3 4v6h6M3.3 10A9 9 0 1 1 6 19',down:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5'};
function icon(name){return `<svg viewBox="0 0 24 24" class="ico" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`}
function esc(s){return String(s).replace(/[&<>"']/g,v=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[v]))}
function math(s){return esc(s).replace(/\^\(([^()]+)\)/g,'<sup>$1</sup>').replace(/\[frac:([^|\]]+)\|([^\]]+)\]/g,'<span class="frac"><span>$1</span><span>$2</span></span>').replace(/(^|[^\d/√∛∜])([0-9]{1,6}(?:,\d+)?)\/([0-9]{1,6}(?:,\d+)?)(?![\d/⁰¹²³⁴⁵⁶⁷⁸⁹]|,\d)/g,'$1<span class="frac"><span>$2</span><span>$3</span></span>')}
const go=(href,label,style='btn')=>`<a class="${style}" href="#${href}">${label}</a>`,
act=(fn,label,style='btn')=>`<button type="button" class="${style}" onclick="${fn}">${label}</button>`,
year={7:2018,8:2019,9:2025},size={7:49,8:54,9:55},endP={7:276,8:317,9:302};
function toast(msg){clearTimeout(toastID);$('#toast').textContent=msg;toastID=setTimeout(()=>$('#toast').textContent='',4200)}
const group=c=>DATA[G].filter(o=>o.ch===c),course=()=>DATA[G],caption=(t)=>'§ '+t.sec+' · п. '+t.n+' · с. '+t.p,
linkTo=(n,i)=>'practice/'+G+'/'+n+'/'+i,
home=c=>'course/'+G+'/'+c,read=n=>'lesson/'+G+'/'+n,report=()=>'progress/'+G,
countDone=arr=>arr.filter(t=>done(t.n)===5).length;
function meter(val,total){return `<div class="meter" role="progressbar" aria-label="Пройдено" aria-valuenow="${val}" aria-valuemin="0" aria-valuemax="${total}"><i style="width:${val*100/total}%"></i></div>`}
function shell(){
 document.body.dataset.grade=G;
 $('#head').innerHTML=`<div>${go(home(1),'<svg viewBox="0 0 36 36" aria-hidden="true"><rect width="36" height="36" rx="11" fill="currentColor"/><path d="M7 23L13 12 19 23 25 12 29 20" fill="none" stroke="var(--accent)" stroke-linejoin="round" stroke-linecap="round" stroke-width="3"/><circle cx="25" cy="12" r="3" fill="#ffb16e"/></svg>MathExam','brand')}<nav class="grades" aria-label="Класс">${[7,8,9].map(g=>go('course/'+g+'/'+((DATA[g][(P.last[g]||1)-1]?.ch)||1),g+' класс',G===g?'active':'')).join('')}</nav><div class="links">${go('chapter/'+G+'/'+chap,icon('book')+'Уроки',view==='course'?'active':'')}${go(report(),icon('chart')+'Итоги',view==='progress'?'active':'')}<button onclick="profiles()" aria-label="Выбрать ученика" title="Выбрать ученика">${icon('user')}<span>${esc(P.name)}</span></button></div></div>`;
 $('#footer').innerHTML=`<div class="row spread sm"><span>MathExam · Алгебра · Углублённый уровень</span>${act('about()','О курсе и учебниках','link')}${act('profiles()',persistent?'Профили и сохранение':'Сохранить в файл','link')}</div>`
}
function render(html,title,up=true){
 document.title=(title||'Алгебра')+' · '+G+' класс | MathExam';
 $('#main').innerHTML=html;
 all('[data-lab] input').forEach(drawLab);
 if(up){window.scrollTo(0,0);$('#main').focus({preventScroll:true})}
}
function courseHome(){
 let a=course(),n=P.last[G],t=lesson(n),cnt=a.filter(t=>transferStamp(t.n)).length,remaining=retry().length;
 let jump=P.resume[G]||unitUrl(1);
 render(`<div class="hero"><div><div class="eyebrow">Углублённый курс · Макарычев и др.</div><h1>Алгебра, ${G} класс</h1><p class="desc">${CH[G].length} глав &nbsp;·&nbsp; ${a.length} ${G===7?'модулей':G===8?'модуля':'модулей'} &nbsp;·&nbsp; ${year[G]} г.</p><div class="row">${go(jump,(!P.resume[G]?'Начать курс':'Продолжить')+icon('arrow'))}${remaining?go('review/'+G,'Повторить · '+remaining,'btn secondary'):go('diagnostic/'+G,'Диагностика','btn secondary')}</div></div>${artwork(G)}</div>
 <div class="feature"><div class="row">${go('map/'+G,icon('book')+'Все темы · '+a.length,'btn small')}${go(journalUrl(),icon('chart')+'Отчёт по темам','link')}</div><div class="row">${go('studio/'+G,'Мастерская · '+math(book().title),'link')}</div></div>${unitDuePanel()}${duePanel()}
 <div class="bar"><div class="row"><h2>Программа курса</h2><span class="tag num">Перенос · ${cnt} из ${a.length}</span></div><label class="search">${icon('search')}<input type="search" id="query" placeholder="№ 65, п. 5, с. 18 или тема" aria-label="Поиск по теме, номеру упражнения, пункту или странице" oninput="catalog(this.value)"></label></div>
 <div id="catalog"></div>`,'Программа курса');$('#query').value=P.query[G]||'';catalog($('#query').value)
}
function topic(t){
 const n=t.n,s=unitStatus(n);
 return `<div class="topicline">${go(unitUrl(n),`<span class="badge ${transferStamp(n)?'ok':''}">${n}</span><span><b>${math(t.title)}</b><span class="sm">${caption(t)}${s?' · '+esc(s):''}</span></span>${icon('chev')}`,'topic')}${go(read(n),'Правило','link')}</div>`
}
function clean(s){return String(s).toLowerCase().replace(/ё/g,'е').trim()}
function catalog(raw){
 P.query[G]=raw.slice(0,100);save();let q=clean(raw),a=course(),c=chap,rows=group(c),out=$('#catalog');
 let page=q.match(/^(?:с|стр|страница|с\.|стр\.)\s*(\d+)$/),sect=q.match(/^§\s*(\d+)$/),point=q.match(/^(?:(?:п|пункт)\.?\s*)?(\d+)$/);
 let ex=q.match(/^(?:№|номер|упр\.?|упражнение)\s*(\d+)(?:\s*\(?[а-яa-z]\)?)?$/);
 if(ex){
  let match=RANGES[G].find(([n,a,b])=>+ex[1]>=a&&+ex[1]<=b);
  out.innerHTML=`<div class="panel"><div class="chTitle"><div class="row spread"><h3>№ ${+ex[1]} · ${year[G]} г.</h3>${act('clearSearch()','К главам','link')}</div><p class="sm">${match?'Упражнения № '+match[1]+'–'+match[2]+'. Открой тему с авторской практикой.':'Проверь класс и издание. Дополнительные задания глав ищи по странице.'}</p></div>${match?topic(lesson(match[0])):''}</div>`;return
 }
 if(q){
  let items=a.filter((t,i)=>page?(+page[1]>=t.p&&+page[1]<(a[i+1]?.p||endP[G])&&+page[1]<(extras[G][t.ch-1])):sect?t.sec===+sect[1]:point?t.n===+point[1]||(/^\d+$/.test(q)&&t.p<=+q&&+q<(a[i+1]?.p||endP[G])&&+q<extras[G][t.ch-1]):q.split(/\s+/).every(w=>clean([t.title,t.goal,t.rule,CH[G][t.ch-1],t.ex[0]].join(' ')).includes(w)));
  if(point)items.sort((a,b)=>(b.n===+point[1])-(a.n===+point[1]));
  out.innerHTML=`<div class="panel"><div class="chTitle"><div class="row spread"><h3>${items.length?'Найдено тем — '+items.length:'Тема не найдена'}</h3>${act("clearSearch()","К главам","link")}</div><p class="sm">Уточни запрос, например «№ 65», «п. 5», «§ 3» или «с. 18». Для дополнительных упражнений выбери главу.</p></div>${items.map(topic).join('')}</div>`;return
 }
 let tabs=CH[G].map((s,i)=>go(home(i+1),`<span class="badge">${i+1}</span><span>${esc(s)}</span><span class="qty">${group(i+1).filter(t=>transferStamp(t.n)).length}/${group(i+1).length}</span>`,c===i+1?'selected':'')).join('');
 out.innerHTML=`<div class="layout"><div class="stack"><select class="mobile wide" onchange="location.hash=home(+this.value)" aria-label="Выбрать главу">${CH[G].map((s,i)=>`<option value="${i+1}" ${i+1===c?'selected':''}>${i+1}. ${esc(s)}</option>`).join('')}</select><nav class="panel chapters" aria-label="Главы курса">${tabs}</nav></div>
 <section class="panel"><div class="chTitle"><div class="row spread"><span class="eyebrow">Глава ${c}</span><span class="sm">Пункты ${rows[0].n}–${rows.at(-1).n}</span></div><h2>${CH[G][c-1]}</h2></div>${rows.map(topic).join('')}<div class="tools">${go('test/'+G+'/'+c,'Зачёт по главе','btn small') }${go('lab/'+G+'/'+c,icon('activity')+'Опыт','btn pale small')}${go('sheet/'+G+'/'+c+'/chapter',icon('print')+'Лист по главе','btn secondary small')}</div><div class="tools sm">Дополнительные упражнения в учебнике — с. ${extras[G][c-1]}.</div></section></div>`
}
const extras={7:[30,58,88,115,136,177,235,276],8:[44,94,153,203,257,279,317],9:[41,101,141,197,241,302]};
function clearSearch(){$('#query').value='';catalog('')}
function bread(t){return `<div class="bread noprint">${go('chapter/'+G+'/'+t.ch,icon('back')+'Глава '+t.ch,'link')}${icon('chev')}${caption(t)}</div>`}
function topLesson(t,i=-1){
 return bread(t)+`<h1>${math(t.title)}</h1><div class="row spread push noprint"><div class="tabs">${go(read(t.n),'Разбор',i<0?'active':'')}${go(linkTo(t.n,nextI(t.n)),'Практика · '+done(t.n)+'/5',i>=0?'active':'')}</div>${go('sheet/'+G+'/'+t.n+'/lesson',icon('print')+'Домашняя работа','link')}</div>`
}
function learn(t){
 stepNo=0;
 render(topLesson(t)+`<div class="feature"><div class="row">${returnToSkill(t)}${go(unitUrl(t.n),icon("back")+"К модулю","btn small")}${go(linkTo(t.n,2),'Проверить себя','link')}${go(linkTo(t.n,5),'Выбрать первый ход','btn small')}${go(linkTo(t.n,6),'Сразу решу сам','btn secondary small')}${inside(t)?go('studio/'+G,'В мастерскую','link'):''}</div>${act("teacher()","Учителю · ссылка","link")}</div><div class="layout lesson"><div class="stack"><div class="rule stack tight"><span class="goal">Научишься ${math(t.goal)}</span><p class="prose">${math(t.rule)}</p></div><div class="panel pad stack"><div class="row spread"><div class="eyebrow">Разберём пример</div><span class="sm" id="stepNum"></span></div><p class="q">${math(t.ex[0])}</p><div id="steps" class="stack" aria-live="polite"></div><div class="row spread" id="stepBtns"></div></div><details class="mistake"><summary>В чём легко ошибиться</summary><p>${math(t.trap)}</p></details>${adjacent(t)}</div>${context(t)}</div>`,t.title);showStep(Math.min(t.ex.length-1,P.learn[G+'.'+t.n]||0))
}
function showStep(k){
 rememberStep(k);stepNo=k;let e=T.ex,m=e.length-1;
 $('#stepNum').textContent='Шаг '+k+' из '+m;
 $('#steps').innerHTML=k?e.slice(1,k+1).map((s,i)=>`<div class="step"><span class="badge">${i+1}</span><p class="prose">${math(s)}</p></div>`).join(''):'<p class="muted">Предложи первый шаг, затем сравни с разбором.</p>';
 $('#stepBtns').innerHTML=(k?act('showStep('+(k-1)+')',icon('back')+'Назад','btn secondary small'):go(linkTo(T.n,nextI(T.n)),'Сразу к практике','link'))+(k<m?act('showStep('+(k+1)+')',(k?'Дальше':'Первый шаг')+icon('arrow')):go(linkTo(T.n,nextI(T.n)),'К практике'+icon('arrow')));
 if(k&&$('#stepBtns').getBoundingClientRect().bottom>innerHeight)$('#stepBtns').scrollIntoView({block:'end'})
}
function adjacent(t){return `<div class="row spread noprint">${t.n>1?go(read(t.n-1),icon('back')+'Пункт '+(t.n-1),'link'):go(home(1),'К главе','link')}${t.n<size[G]?go(read(t.n+1),'Пункт '+(t.n+1)+icon('arrow'),'link'):go(report(),'Итоги'+icon('arrow'),'link')}</div>`}
function shuffled(a){let b=a.slice();for(let i=b.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b}
function answer(b){return Array.isArray(b)?b[0]:String(b).replace(/^-/,'−')}
function modal(title,h){
 $('#modal').innerHTML=`<div class="stack"><div class="row spread"><h2>${title}</h2><button aria-label="Закрыть" onclick="document.querySelector('dialog').close()">${icon('close')}</button></div>${h}</div>`;
 if(!$('#modal').open)$('#modal').showModal()
}
function about(){modal('О курсе',`<p>Три курса MathExam следуют нумерации углублённой линии Ю. Н. Макарычева, Н. Г. Миндюк, К. И. Нешкова и И. Е. Феоктистова. Издательство «Просвещение».</p>
 <ul><li>7 класс, 2018 г. — 49 пунктов.</li><li>8 класс, 2019 г. — 54 пункта.</li><li>9 класс, 2025 г. — 55 пунктов.</li></ul>
 <p>Показаны печатные страницы. Примеры и упражнения составлены специально для курса. Поиск по № ведёт к соответствующему пункту. Нумерация авторских заданий внутри урока своя. Дополнительные подборки в конце глав в указатель не входят. Для 9 класса границы пунктов 20 и 47 восстановлены по соседним разделам и ответам. В издании для сверки пропущены с. 114–115 и 268.</p>
 <h3>Как заниматься</h3><p>Начни с двух коротких проб. Выбери действие или введи число. Решение можно записать в тетради. В практике сначала реши задачу без подсказок. Если ошибёшься, вернись к ней через «Итоги». После главы пройди зачёт.</p><p>В каждом пункте есть свой опыт и самостоятельные задачи. Кроме того, в каждой главе есть общая модель. Домашнюю работу к любому пункту можно распечатать.</p>
 <p class="sm">Результаты сохраняются на этом устройстве. После перемещения файла или очистки данных браузера они могут стать недоступны. Сделай резервную копию в меню профилей.</p>`)}
function profiles(){
 modal('Профили',`<div class="stack tight profilelist">${db.profiles.map((p,i)=>act('switchProfile('+i+')',esc(p.name)+' '+(i===db.index?icon('check'):''),'btn '+(i===db.index?'pale':'secondary'))).join('')}</div>
 <form class="stack tight" onsubmit="addProfile(event)"><label class="stack tight sm">Отдельный прогресс для каждого ученика<input name="nick" placeholder="Имя или псевдоним" required maxlength="32" autocomplete="off"></label><button class="btn">Добавить профиль</button></form>
 <div class="stack tight border"><h3>Перенос результатов</h3><p class="sm">Копия содержит только текущий профиль за все три класса. При загрузке появится новый профиль. Результаты не отправляются автоматически.</p><div class="row">${act('backup()',icon('down')+'Скачать','btn secondary small')}<label class="btn pale small">Загрузить копию<input class="sr" type="file" accept=".json,application/json" onchange="restore(this)"></label></div><div id="profileMsg" class="sm" role="status"></div></div>`)
}
function switchProfile(i){db.index=i;P=db.profiles[i];save();$('#modal').close();if(location.hash==='#'+home(1))route();else location.hash=home(1)}
function addProfile(e){e.preventDefault();let nick=e.target.nick.value.trim();if(!nick)return;db.profiles.push(blank(nick));switchProfile(db.profiles.length-1)}
function backup(){
 let a=document.createElement('a');let url=URL.createObjectURL(new Blob([JSON.stringify({version:2,profile:P})],{type:'application/json'}));a.href=url;a.download='MathExam_Algebra_'+P.name.replace(/[^а-яА-ЯёЁa-zA-Z0-9_-]/g,'_')+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000)
}
