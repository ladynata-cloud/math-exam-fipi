// Look up published coordinates. No search terms, answers or drafts leave the page.
const normalize = s => s.replace(/№/g,' номер ').normalize('NFKC').toLowerCase().replace(/ё/g,'е').trim();
const byAuthor = /мерзляк|виленкин|петерс[ое]н|дорофеев|макарычев|никольск|мордкович|колягин|колмогоров|рубин|чулков|муравин|алимов|нелин|лазарев|козлов|поляков|полонск|якир|номировск|семенов|суворов|ткачев|миндюк|нешков|николаев|белоносов|никитин|шварцбурд|потапов|сурвилло|бунимович|ивашев|мусатов/;
const teacherOrExam = /огэ|егэ|впр|экзамен|информатик|учител|репетитор|кабинет|сохран|прогресс|результат|тюрин|стереометри|планиметри|геометрия|атанасян|погорелов/;

function parse(raw) {
  const text = normalize(raw);
  if (!text || text.length>400 || teacherOrExam.test(text)) return null;
  const name = text.match(byAuthor);
  const author = name?.[0].replace('петерсен','петерсон');
  const grade = Number(text.match(/(?:^|\D)(1[01]|[5-9])\s*(?:-?(?:й|го|м)\s*)?кл(?:асс|\.)/)?.[1] ||
    text.match(/класс\s*(1[01]|[5-9])(?!\d)/)?.[1] ||
    (author && text.slice(name.index).match(/^[а-я]+(?: и петерс[ое]н[а-я]*)?[\s,:·-]*(?:(?:математик|алгебр)[а-я]*\s*)?(1[01]|[5-9])(?!\d|\.\d)/)?.[1])) || 0;
  const partMatch = text.match(/(?:^|[^а-я])(?:част[ьи]|ч\.?)\s*(?:номер\s*)?([123]|i{1,3}|перв[а-я]*|втор[а-я]*|трет[а-я]*)(?![а-яa-z\d])/)
    || text.match(/(?:^|\s)([123]|i{1,3}|перв[а-я]*|втор[а-я]*|трет[а-я]*)(?:-я)?\s+част[ьи]/);
  const part = !partMatch ? 0 : /^(?:1|i$|перв)/.test(partMatch[1]) ? 1 :
    /^(?:2|ii$|втор)/.test(partMatch[1]) ? 2 : 3;
  const cleaned = partMatch ? text.replace(partMatch[0],' ') : text;
  const point = cleaned.match(/(?:^|[^а-я])(?:пункт[а-я]*|п\.|тема|тем[уы])\s*(?:номер\s*)?(\d+(?:\.\d+)?)/)?.[1];
  const section = cleaned.match(/(?:§|параграф[а-я]*)\s*(?:номер\s*)?(\d+)/)?.[1];
  const page = cleaned.match(/(?:^|[^а-я])(?:стр(?:аниц[а-я]*)?\.?|с\.)\s*(\d+)/)?.[1];
  const exercise = cleaned.replace(/(?:§|пункт|п\.|тем[ау]|параграф)\s*номер/g,'').match(
    /(?:номер|упр(?:ажнени[ея])?\.?|задани[ея]|задач[ауи])\s*(?:номер\s*)?(\d+(?:\.\d+)?)(?:\s*[, ]?\s*(?:подпункт[а-я]*\s*|\(\s*)?(\d*[а-я]|\d{1,2})(?=$|[,\s.)]))?/)
    || (author==='виленкин' && !point && !page && !section && cleaned.match(/(?:^|\s)(\d\.\d{1,3})\s*([а-я])?$/));
  const year = cleaned.replace(exercise?.[0] || '','').match(/(?:^|\D)((?:19|20)\d\d)(?!\d)/)?.[1];
  if (!author && !/симметри/.test(text) && !/^(?:§|пункт|п\.|номер|стр\.|с\.)\s*\d/.test(text)) return null;
  return {text,author,grade,year:+year||0,part,point,section,page:+page||0,number:exercise?.[1],sub:exercise?.[2]};
}

const volume = part => part ? ' · ч. '+part : '';
const label = u => u.author+' '+u.grade+' · '+u.year+volume(u.part);
const position = u => (u.author==='Мерзляк'?'§ ':u.author==='Петерсон'?'тема ':'п. ')+u.point+' · с. '+u.page;
const lesson = (u,prefix='')=>({url:u.url,title:prefix+label(u)+' · '+position(u)+' · '+u.title,ref:[u.index]});
const taskURL = (u,i) => typeof i==='string'?i:u.url+'/'+i;

function answer(text,links) {
  const seen = new Set();
  const valid = links.filter(({url}) => {
    if (!/^\/(?:school|courses|trainers)\/[a-zA-Z0-9._?=#/%-]+$/.test(url) || url.includes('..') || seen.has(url)) return false;
    seen.add(url);
    return true;
  });
  if (!valid.length) return null;
  return {kind:'book-match',text,links:valid};
}

// The first field of «а · 2a» identifies a printed subpart. A measurement
// such as «5 секунд» is an action label and has no printed subpart number.
const subpart = value => /^(\d*[а-я]|\d+)(?: · |$)/.exec(value)?.[1] || '';
function actionLabel(value) {
  const part=subpart(value);
  return part ? ' ('+part+')'+value.slice(part.length) : value ? ' · '+value : '';
}

function numbers(q,units) {
  const direct = [], related = [], alternatives = [];
  for (const u of units) {
    const matches = (u.tasks||[]).filter(([n,sub,page])=>n===q.number && (!q.page || page===q.page));
    const named = matches.filter(([,s])=>s && !subpart(s) &&
      (q.text.endsWith('('+s+')') || q.text.endsWith(' '+s)));
    const selected = named.length ? named : matches.filter(([,s])=>!q.sub || q.sub===subpart(s));
    const used = new Set();
    for(const [number,sub,page,index] of selected) {
      // Deduplicate only identical labels, keeping each distinct action.
      if (used.has(sub)) continue;
      used.add(sub);
      direct.push({url:taskURL(u,index),ref:[u.index,u.tasks.findIndex(t=>t[3]===index)],title:label(u)+' · № '+number+actionLabel(sub)+' · с. '+page+' · '+u.title});
    }
    if (selected.length) continue;
    for(const [number,page,index,title] of u.alternatives||[]) {
      if(number===q.number && (!q.page || page===q.page))
        alternatives.push({url:taskURL(u,index),ref:[u.index,-1],title:'Авторский аналог · '+label(u)+' · '+title});
    }
    const mapped = u.numbers?.some(([n,p])=>n===q.number && (!q.page || p===q.page))
      || (!q.number.includes('.') && u.ranges?.some(([a,b,p])=>+q.number>=a && +q.number<=b && (!q.page || p===q.page)));
    if (mapped || matches.length || ((q.point || q.section) && (!q.page || q.page===u.page)))
      related.push(lesson(u,'Только тема · '));
  }
  if (direct.length || related.length || alternatives.length)
    return answer(direct.length?(related.length?'Сверь издание. Для ссылок «Только тема» точного разбора пока нет.':
      'Открой нужное задание. Для некоторых номеров разобраны только отдельные подпункты.'):
      'Точного разбора пока нет. '+(alternatives.length?'В авторских задачах другие данные.':'Можно повторить способ по теме.'),
      [...direct,...alternatives,...related]);
  return null;
}

function topic(q,u) {
  const title = normalize(u.title);
  if (/симметри/.test(q.text)) return title.includes('симметри');
  if (q.author==='мерзляк' && q.grade===8 && /дискриминант|формул[а-я]* корней/.test(q.text)) return u.point===20;
  // Require all significant words. Leave broader requests to the shared topic navigator.
  const terms = q.text.match(/[а-я]{4,}/g)?.filter(w=>!byAuthor.test(w)
    && !/^(?:класс|учебник|алгебр|математик|издани|част|помог|хоч|найти|понима|тем[ау]|год[ау])/.test(w));
  return !!terms?.length && terms.every(w=>title.includes(w));
}

function lookup(q,{books,units}) {
  const advanced = /углубл|поляков|профильн/.test(q.text);
  const matches = name => normalize(name).startsWith(q.author);
  const hasSpot = q.section || q.point || q.number || q.page;
  // Peterson lessons use the course's topic sequence, not printed paragraph numbers.
  const courseTopic = /(?:^|[^а-я])тем[аыу]\s*(?:номер\s*)?\d/.test(q.text);
  const filtered = units.filter(u=>(!q.author || matches(u.author) ||
    q.author==='дорофеев' && u.author==='Петерсон') && (!q.grade || q.grade===u.grade)
    && (!q.part || q.part===u.part) && (!q.year || u.year===q.year)
    && (!advanced || u.author==='Никольский') && (!q.section || String(u.section)===q.section)
    && (!q.point || (u.author!=='Петерсон' || courseTopic) && String(u.point).replace('*','')===q.point));
  if (q.number) {
    if (q.number==='144' && q.part===2 && q.grade===6 && filtered.some(u=>u.author==='Петерсон'))
      return answer('В части 2 на с. 37 два задания № 143. Номер 144 пропущен.',[{url:'/school/peterson6/',title:'Петерсон 6 · 2019 · Все темы'}]);
    const hit = numbers(q,filtered);
    if(hit) return hit;
  } else {
    const selected = filtered.filter(u=>(!q.page || u.page===q.page) && (hasSpot || topic(q,u)));
    if(!selected.length && q.page && q.grade && !q.section && !q.point && filtered.length &&
        ['мерзляк','никольск'].includes(q.author) && q.page<={5:264,6:290,7:226,8:202,9:251,11:409}[q.grade]) {
      const earlier = filtered.filter(u=>u.page<=q.page).at(-1);
      if(earlier) return answer('Ближайшее начало темы в этом издании.',[lesson(earlier)]);
    }
    if(selected.length) {
      const links = selected.map(u=>lesson(u));
      if(!q.author && /симметри/.test(q.text) && (!q.grade || q.grade===6))
        links.unshift({url:'/trainers/symmetry-6.html',title:'6 класс · Построить на клетчатом поле'});
      if(selected.length===1 && selected[0].url==='/school/merzlyak/#g8/p20')
        links.push({url:'/school/makarychev8/#lesson/p21',title:'Ещё практика · Макарычев 8 · 2024 · Формула корней'});
      return answer(selected.length===1?'Открой занятие по своей книге.':'Сверь автора, год и часть.',links);
    }
  }
  if(!q.author)return null;
  const editions = books.filter(b=>b.authors.some(matches) && (!q.grade || q.grade>=b.from && q.grade<=b.to)
    && (!q.year || b.year===q.year) && (!q.part || b.part===q.part)
    && (!advanced || /углубл|профильн/.test(b.level)));
  const cards = editions.map(b=>({
    url:'/school/index.html#book/source-'+b.id,ref:[-1,b.id],
    title:b.authors[0]+' '+b.from+(b.from===b.to?'':'–'+b.to)+' · '+b.year+volume(b.part)
      +(b.level?' · '+b.level:'')+(b.authors[0]==='Петерсон'?' · Упражнения по темам класса':'')
  }));
  const mainSeries = units.filter(u=>(matches(u.author) || q.author==='дорофеев' && u.author==='Петерсон') &&
    (!q.grade || q.grade===u.grade));
  const current = mainSeries.filter(u=>!advanced && (!q.year || u.year===q.year) && (!q.part || u.part===q.part));
  // Vilenkin 5 indexes points. A missing § can be a request for a point,
  // never an exact match or a reason to drop another printed coordinate.
  if(q.author==='виленкин' && q.grade===5 && q.section && !q.point && !q.number && !filtered.length) {
    const remaining = [q.grade,q.year,q.part,q.section,q.page].filter(Boolean).map(String);
    const knownNumbers = (q.text.match(/\d+(?:\.\d+)?/g)||[]).every(token=>{
      const i = remaining.indexOf(token);
      if(i<0) return false;
      remaining.splice(i,1);
      return true;
    });
    const candidates = current.filter(u=>String(u.point)===q.section && (!q.page || q.page===u.page));
    if(knownNumbers && candidates.length===1)
      return answer('Возможно, вы имели в виду пункт '+q.section+'? Сверьте название, часть и страницу.',[lesson(candidates[0])]);
  }
  // Do not suggest a point just because its number matches an exercise or page.
  if(hasSpot && current.length) {
    const courses = current.map(u=>({title:u.author+' '+u.grade+' · '+u.year+' · Оглавление',
      url:u.url.split('#')[0]+(u.author==='Мерзляк'?'#g'+u.grade:u.url.includes('?course=')?'#course/'+u.url.split('?course=')[1].split('#')[0]:'')}));
    return answer(q.number?'Точного разбора пока нет. Укажи тему или пункт учебника.':
      'Координаты не совпали с началом темы. Сверь страницу, пункт и издание.',courses);
  }
  if(cards.length && current.length && q.grade && !q.year && !q.part && !advanced && !hasSpot &&
      /^(?:[а-я]+\s+)?(?:мерзляк|макарычев)\s*(?:[789])(?:\s*кл(?:асс|\.))?$/.test(q.text)) {
    const u=current[0];
    const url=u.author==='Мерзляк'?'/school/merzlyak/#g'+u.grade:u.url.split('#')[0];
    const others=cards.filter((_,i)=>editions[i].year!==u.year || /углубл/.test(editions[i].level));
    return answer('Сверь год и уровень издания.',[{url,title:label(u)+' · Курс по темам'},...others]);
  }
  if (cards.length && (hasSpot || !mainSeries.length || !current.length || q.grade>=7 && q.author==='петерсон'))
    return answer(q.number?'Точного разбора пока нет. Сверь своё издание.':
      hasSpot?'Точное соответствие пока не подтверждено. Выбери издание.':'Выбери своё издание.',cards);
  if(!cards.length && !current.length && (q.year || q.part || advanced) && (mainSeries.length || books.some(b=>b.authors.some(matches))))
    return answer('Такое издание не подтверждено. Сверь год, уровень и часть.',
      [{url:'/school/index.html#books',title:'Указатель изданий'}]);
  return null;
}

let index;
function bookIndex() {
  return index ||= fetch('/assets/assistant/book-index.json?v=20261219',{credentials:'omit',referrerPolicy:'no-referrer'})
    .then(r=>{if (!r.ok) throw Error('Book index unavailable'); return r.json();})
    .then(data=>{data.units.forEach((unit,i)=>{unit.index=i;});return data;})
    .catch(error=>{index=undefined;throw error;});
}

// A public search can lead to several different links, and the same link
// can be reached by a page, topic or exercise. Retain the filter, not just
// the clicked lesson. Only identifiers from this closed vocabulary may be
// saved. Free-form requests fall back to the public label of the destination.
function filterWords(data) {
  if (data.filterWords) return data.filterWords;
  const labels = new Set([' ','.',',','·','(',')','§','№','ч','часть','п','пункт','параграф','тема',
    'с','стр','страница','номер','упр','упражнение','задание','подпункт','класс','кл','г','год',
    'алгебра','математика','углублённый','углубленный','профильный','симметрия','осевая',
    'центральная','и','дискриминант','формула','корней','Дорофеев']);
  for (const b of data.books) for (const name of b.authors) labels.add(name);
  for (const u of data.units) labels.add(u.author);
  for (const name of [...labels]) labels.add(name.toLowerCase());
  // Page and exercise numbers are atomic. Do not split unknown values into digits.
  for (let n=1;n<=409;n++) labels.add(String(n));
  for (const row of [...data.books,...data.units]) labels.add(String(row.year));
  const descriptions=new Set();
  for (const u of data.units) {
    labels.add(String(u.point));
    for (const [n,sub] of u.tasks||[]) {
      labels.add(String(n));
      if (sub && /^[а-я]+$/.test(sub)) labels.add(sub);
      else if (!subpart(sub)) for (const word of sub.match(/[а-яё]+/g)||[]) descriptions.add(word);
    }
    for (const [n] of u.numbers||[]) labels.add(String(n));
    for (const [a,b] of u.ranges||[]) for(let n=a;n<=b;n++) labels.add(String(n));
  }
  // Append description words without renumbering existing history entries.
  for (const word of descriptions) labels.add(word);
  const words=[...labels];
  return data.filterWords={words,ids:new Map(words.map((w,i)=>[w,i]))};
}

function filterReference(text,q,data) {
  const tokens=text.trim().match(/[а-яёa-z]+|\d+(?:\.\d+)?|./giu);
  if (!tokens || tokens.length>40) return;
  const numbers=[q.grade,q.year,q.part,q.section,q.point,q.page,q.number,q.sub].filter(Boolean).map(String);
  const {ids}=filterWords(data);
  const ref=[-2];
  for (const token of tokens) {
    if (!ids.has(token)) return;
    if (/^\d/.test(token)) {
      const i=numbers.indexOf(token);
      if (i<0) return;
      numbers.splice(i,1);
    }
    ref.push(ids.get(token));
  }
  return ref;
}

export async function searchBooks(text) {
  const q = parse(text);
  if (!q) return null;
  const data=await bookIndex();
  const result=lookup(q,data);
  if (result) {
    const ref=filterReference(text,q,data);
    if (ref) for (const row of result.links) row.ref=ref;
  }
  return result;
}

// Reconstruct a public label on Back. No free text is stored in history.
export async function bookLabel(ref) {
  if (!Array.isArray(ref) || !ref.every(Number.isSafeInteger) || !ref.length || ref.length>41) return '';
  const data=await bookIndex();
  if (ref[0]===-2) {
    const {words}=filterWords(data);
    const list=ref.slice(1).map(id=>words[id]);
    return list.every(Boolean)?list.join(''):'';
  }
  if (ref.length>2) return '';
  const {books,units}=data;
  if (ref[0]===-1) {
    const b = books.find(b=>b.id===ref[1]);
    return b ? b.authors[0]+' '+b.from+' '+b.year+volume(b.part) : '';
  }
  const u = units[ref[0]];
  if(!u) return '';
  if(ref.length===1)return label(u)+' · '+position(u);
  const rec=ref[1]===-1 ? u.alternatives?.[0] : u.tasks?.[ref[1]];
  const part=ref[1]===-1?'':subpart(rec?.[1]);
  return rec ? label(u)+' · № '+rec[0]+(part?' ('+part+')':'') : '';
}
