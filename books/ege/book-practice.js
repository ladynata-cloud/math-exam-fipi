'use strict';
// Each record contains one diagnostic, one repair, a transfer and a delayed review.
// Keep the ordinary links and the chapter return independent of this activity.
(() => {
  const data = document.getElementById('chapter-questions');
  if (!data) return;
  const banks = [JSON.parse(data.textContent), JSON.parse(document.querySelector('#chapter-b').textContent)];
  let bank = 0, tasks=banks[0];
  const chapters = Array.from(document.querySelectorAll('article'));
  if (chapters.length !== tasks.length) return;
  const pro = document.body.classList.contains('profile');
  // Keep the extra generator and the notebook isolated from the chapter form.
  // Each frame is created at first use, then retained so drafts survive closing.
  function extra(kind, number) {
    const paper = kind === 'paper30';
    const panel = document.getElementById(kind);
    let frame = panel.querySelector('iframe');
    const choose = () => {
      const doc = frame.contentDocument;
      const select = doc?.getElementById(paper ? 'select' : 'jump');
      const topic = Number(frame.dataset.requested);
      if (!select || !topic) return;
      if (paper) {
        const match = option => option.textContent.replace(/^[✓↻] +/, '').startsWith(topic + '.');
        if (match(select.selectedOptions[0])) return;
        const option = Array.from(select.options).find(match);
        if (!option) return;
        select.value = option.value;
      } else {
        if (+select.value === topic) return;
        select.value = String(topic);
      }
      select.dispatchEvent(new Event('change'));
    };
    if (!frame) {
      frame = document.createElement('iframe');
      frame.title = paper ? 'Тетрадь для второй части' : 'Дополнительные задачи по 19 номерам';
      frame.dataset.requested = number || '';
      frame.src = paper ? 'profile-notebook.html' : 'profile-extra.html';
      frame.addEventListener('load', () => {
        frame.contentDocument?.addEventListener('keydown', event => {
          if (event.key === 'Escape' && panel.open) { event.preventDefault(); panel.close(); }
        });
        choose();
      });
      panel.append(frame);
    } else {
      frame.dataset.requested = number || '';
      choose();
    }
    panel.showModal();
  }
  if (pro) {
    for (const [id, kind] of [['start-extra', 'extra'], ['start-paper', 'paper30']]) {
      const launch = document.getElementById(id);
      launch.hidden = false;
      launch.addEventListener('click', () => extra(kind));
    }
  }
  const prefixes=[1,2].map(k=>'mathExam:book:practice:'+k+':' + (pro ? 'profile:' : 'base:'));
  const modeKey=prefixes[0]+'variant';
  try { bank = localStorage.getItem(modeKey)==='1'?1:0; } catch {}
  tasks=banks[bank];
  let prefix=prefixes[bank];
  const now = () => Date.now();
  const interval = 3 * 86400000;
  const saved=[new Map(),new Map()]; let memory=saved[bank];
  const original=new Map(), drafts=new Set();
  const choices = [];
  const names = ['Первая попытка', 'Другая задача', 'Повторение'];
  let persistent = true;
  const get = (number,index=bank,refresh=false) => {
    const memory=saved[index],key=prefixes[index]+number;
    if (!memory.has(number) || (refresh && persistent && !drafts.has(key))) {
      let raw,v;
      try { raw = localStorage.getItem(key); }
      catch {
        persistent = false;
        if (memory.has(number)) return memory.get(number);
      }
      original.set(key,raw);
      try { v=JSON.parse(raw); } catch {}
      const valid = v && [0,1,2].includes(v.step) && typeof v.correct === 'boolean'
        && typeof v.input === 'string' && v.input.length <= 26 && ['','yes','no'].includes(v.paper)
        && Array.isArray(v.record) && v.record.length === 3
        && v.record.every(item=>typeof item === 'string' && item.length < 120)
        && Number.isFinite(v.due) && v.due >= 0
        && (!v.correct || same(v.input, banks[index][number-1][[1,9,13][v.step]]));
      memory.set(number, valid ? v : blank());
    }
    return memory.get(number);
  };
  function blank() {
    return {step: 0, correct: false, hints: false, shown: false, retry: false,
      input: '', paper: '', due: 0, record: ['', '', '']};
  }
  function el(tag, text, kind) {
    const node = document.createElement(tag);
    if(text && tag==='p' && !pro && /[0-9]\/[0-9]/.test(text)) {
      let cursor=0;
      for (const m of text.matchAll(/(^|[^0-9,А-Яа-яёЁA-Za-z)])([0-9]{1,4})\/([0-9]{1,4})(?![0-9А-Яа-яёЁA-Za-z])/g)){
        node.append(text.slice(cursor,m.index)+m[1]);
        const frac=el('span','','book-frac'),divisor=el('span','/','frac-sign');
        frac.append(el('span',m[2]),divisor,el('span',m[3]));node.append(frac);
        cursor=m.index+m[0].length;
      }
      node.append(text.slice(cursor));
    }else if(text) node.textContent=text;
    if (kind) node.className = kind;
    return node;
  }
  function button(text, fn, kind = 'quiet') {
    const b = el('button', text, kind);
    b.type = 'button';
    b.addEventListener('click', fn);
    return b;
  }
  function save() {
    const key=prefix+number;
    if (persistent && !drafts.has(key)) try {
      if (localStorage.getItem(key)!==original.get(key)) {
        drafts.add(key);
      } else {
        const value=JSON.stringify(get(number));
        localStorage.setItem(key,value);
        original.set(key,value);
        localStorage.setItem(prefix+'last',String(number));
      }
    } catch { persistent = false; }
    showProgress();
  }
  function showProgress() {
    last = number;
    storage.textContent = drafts.has(prefix+number) ? 'Эту попытку изменили в другой вкладке. Ваш черновик останется только на этой странице до её обновления или закрытия.' :
      persistent ? 'Результат хранится только в этом браузере.' : 'Хранилище недоступно. Прогресс сохранится до закрытия или обновления страницы.';
    summary();
  }
  function norm(raw) {
    const t = raw.trim().replace('−', '-').replace(',', '.');
    if (!/^[+-]?(?:\d{1,10}(?:\.\d{0,10})?|\.\d{1,10})$/.test(t)) return null;
    // Answers in this book module are finite decimals. No expression evaluation.
    const [whole, frac = ''] = t.replace(/^[+-]/, '').split('.');
    const a = whole.replace(/^0+/, '') || '0';
    const f = frac.replace(/0+$/, '');
    return (t.startsWith('-') && (a !== '0' || f) ? '-' : '') + a + (f ? '.' + f : '');
  }
  function same(x, y) { return norm(x) !== null && norm(x) === norm(y); }
  const intro = el('section', '', 'practice-start');
  const desc = el('div');
  desc.append(el('strong','Два варианта в каждой главе'),el('p','Начните с А. Для новой попытки выберите Б. Можно менять вариант без потери ответа.'));
  const mainAction = button('Начать', () => open(last), 'go');
  mainAction.id = 'book-continue';
  const mixed = button('Повторить', () => {
    const n = queue()[0];
    if (n) open(n, 2);
  });
  mixed.id = 'book-repeat';
  const variants=el('div','','variants'),badge=el('small','','badge');
  const va=button('Вариант А',()=>switchTo(0)),vb=button('Вариант Б',()=>switchTo(1));
  va.id='pick-a';vb.id='pick-b';variants.append(va,vb);
  const otherDue=button('Повторить',()=>{const i=1-bank; switchTo(i,queue(i)[0],2);});
  otherDue.id='other-due'; intro.append(desc,variants,badge,mainAction,mixed,otherDue);
  const section = el('section', '', 'chapter-practice');
  section.id = 'work'; section.hidden = true;
  const wrap = el('div');
  const storage = el('small', '', 'storage');
  section.append(wrap, storage);
  document.querySelector('.hero').after(intro, section);
  let last = 0;
  try { last = Number(localStorage.getItem(prefix + 'last')); } catch { persistent = false; }
  if (!Number.isInteger(last) || !chapters[last - 1]) last = 0;
  let number = last || 1;
  const resumeAt=[0,0]; resumeAt[bank]=last;
  const letter=i=>i===1?'Б':'А';
  function switchTo(index,n,step) {
    if(index!==bank){
      resumeAt[bank]=last;bank=index;tasks=banks[index];prefix=prefixes[index];memory=saved[index];
      last=resumeAt[index];
      try{localStorage.setItem(modeKey,String(index));if(!last)last=Number(localStorage.getItem(prefix+'last'));}catch{persistent=false;}
      if(!Number.isInteger(last)||!chapters[last-1])last=0;
    }
    summary();
    if(n||!section.hidden)open(n||number,step);
  }
  chapters.forEach((chapter, idx) => {
    const b = button('Попробовать здесь', () => open(idx+1));
    b.id = 'try-button-' + (idx+1);
    b.setAttribute('aria-controls','work');
    b.dataset.try = String(idx+1);
    b.setAttribute('aria-label', 'Попробовать задание №' + (idx + 1) + ' здесь');
    chapter.querySelector('.links').append(b);
    const status = el('small','','result-label');
    choices.push(status);chapter.lastElementChild.append(status);
  });
  function queue(index=bank) {
    return chapters.map((_,i)=>i+1).filter(n => {
      const s = get(n,index);
      return s.due > 0 && s.due <= now() && !s.record[2];
    }).sort((a,b) => get(a,index).due - get(b,index).due);
  }
  function summary() {
    const q = queue();
    const qo=queue(1-bank);
    va.setAttribute('aria-pressed',String(bank===0));vb.setAttribute('aria-pressed',String(bank===1));
    const total=chapters.reduce((t,_,i)=>t+Number(!!get(i+1).record[1]),0);
    const alone=chapters.reduce((t,_,i)=>t+Number(get(i+1).record[1].startsWith('без подсказки')),0);
    const done=chapters.reduce((t,_,i)=>t+Number(!!get(i+1).record[2]),0);
    badge.textContent='Вариант '+letter(bank)+' · новых задач пройдено '+total+' из '+tasks.length+', из них самостоятельно '+alone+' · повторено через три дня или позже '+done;
    otherDue.hidden=!qo.length;otherDue.textContent='Повторить вариант '+letter(1-bank)+' · '+qo.length;
    chapters.forEach((article,i)=>{const btn=article.querySelector('[data-try]');
      btn.textContent='Проверить себя · '+letter(bank);
      btn.setAttribute('aria-label','Проверить себя · задание '+(i+1)+', вариант '+letter(bank));});
    mainAction.textContent = last ? 'Моя попытка · №' + last : 'Попробовать №1';
    mixed.hidden = q.length === 0;
    mixed.textContent = 'Пора повторить · ' + q.length;
    choices.forEach((note,i) => {
      const s = get(i+1);
      note.textContent = s.record[2] ? 'Повторение · ' + s.record[2] :
        q.includes(i+1) ? 'Пора повторить' : s.record[1] ? 'Новая задача · ' + s.record[1] :
        s.record[0] ? 'Первая задача · ' + s.record[0] : s.input ? 'Есть попытка' : '';
    });
  }
  function route(hash, push=false) {
    if (location.hash===hash) return;
    try {
      history[push?'pushState':'replaceState'](history.state, '', hash);
    } catch { /* The form works even when saving navigation history is disabled. */ }
  }
  function open(n, step) {
    if (!chapters[n-1]) n=1;
    number=n;
    const explicit = /^#practice-[ab]-/.test(location.hash);
    const hash = explicit ? '#practice-' + (bank ? 'b' : 'a') + '-' + n : '#try' + n;
    route(hash, section.hidden && !/^#(?:try|practice-)/.test(location.hash));
    const s=get(n,bank,true);
    if(s.step===2 && s.early && s.due && now()>=s.due){
      Object.assign(s,{early:false, prior:true, correct:false, hints:false, retry:false, shown:false, input:''});
      save();
    }
    if (step === 2 && s.due && !s.record[2] && s.step!==2) next(2);
    else { section.hidden=false;showProgress();draw(); }
  }
  function next(step) {
    const s = get(number);
    if (step === 1 && !s.correct) return;
    if (step === 2 && !s.due) return;
    Object.assign(s,{step,correct:false,input:'',hints:false,shown:false,paper:'',retry:false});
    if (step===2) s.early=now()<s.due;
    section.hidden=false; save();draw();
  }
  function visual(n, panel) {
    if (pro || ![3,7,9].includes(n)) return;
    const t=document.querySelector('#figure-'+n);
    if(t)panel.append(t.content.cloneNode(true));
  }
  // These small experiments use fixed geometry and labels created only from numbers.
  // Opening one is help, and never completes an activity.
  function model(n, holder, callback) {
    const id=(pro?'p':'b')+n;
    const config={
      b5:['Сколько в мешке синих шаров?',1,6,1,1,'Оставьте три красных. Добавляйте синие. Что меняется в знаменателе вероятности?'],
      b10:['Высота второго столба, м',3,12,1,6,'Оба столба стоят на одной площадке. Убедитесь, что лучи остаются параллельны. Что будет с тенью при удвоении высоты?'],
      b15:['Скидка после наценки, %',0,25,1,0,'Сравните цены на примере 100 рублей. Что изменится при скидке 12 %?'],
      b18:['Выберите левую и правую границы',0,3,1,0,'Сравните четыре промежутка. Почему замена одного знака может изменить число целых решений?'],
      p8:['Абсцисса точки касания',1,5,.5,3,'Меняйте точку на параболе. В какую сторону направлена касательная по обе стороны от вершины?'],
      p13:['Угол в долях π/6',0,12,1,0,'Найдите положения, в которых точка попадает на одну из двух горизонталей. Проверьте оба конца отрезка.'],
      p14:['Поворот куба, градусы',15,75,5,35,'Следите за ребром A₁B₁. Назовите две пересекающиеся прямые в каждой из выделенных плоскостей. Углы обоснуйте свойствами куба.'],
      p18:['Значение параметра a',0,8,1,1,'Двигайте параболу. Сколько общих точек с осью x остаётся, когда вершина лежит на оси?']
    }[id];
    if (!config) return;
    const [label,min,max,delta,value,task]=config;
    const area=el('details','','experiment');
    const control=el('input');control.type='range';control.min=min;control.max=max;
    control.step=delta;control.value=value;control.setAttribute('aria-label',label);
    const caption=el('p'),picture=el('div'),response=el('p');
    response.setAttribute('aria-live','polite');
    picture.setAttribute('aria-hidden','true');
    area.append(el('summary','Посмотреть на модели · подсказка'),el('p',task),picture,caption,control,response);
    holder.append(area);
    area.querySelector('summary').addEventListener('click',()=>{if(!area.open)callback();});
    area.addEventListener('toggle',()=>{if(area.open)callback();});
    const fmt=x=>String(Number(x.toFixed(2))).replace('.',',').replace('-','−');
    const dark='#183f50',blue='#24539a',red='#b84026',mid='#8ca4b0',green='#126555';
    function render() {
      const v=Number(control.value);
      caption.textContent=label+' · '+fmt(v);
      const content=[];
      function line(x1,y1,x2,y2,c=dark,w=2,dash=''){
        content.push('<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+c+'" stroke-width="'+w+'" stroke-dasharray="'+dash+'"/>');
      }
      function dot(x,y,r=4,fill=red,stroke=fill){
        content.push('<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="2"/>');
      }
      function txt(x,y,t,c=dark){
        content.push('<text x="'+x+'" y="'+y+'" font-size="15" text-anchor="middle" fill="'+c+'">'+t+'</text>');
      }
      let answer='';
      if(id==='b5'){
        for(let j=0;j<3+v;j++){
          const x=48+j%5*54,y=j<5?50:116;
          dot(x,y,19,j<3?red:blue);txt(x,y+5,j<3?'К':'С','white');
        }
        answer='Синих '+v+' из '+(3+v)+'. Вероятность равна '+v+'/'+(3+v)+'.';
      }else if(id==='b10'){
        line(12,145,308,145,mid);
        for(const [x,h] of [[43,6],[170,v]]){
          const y=145-h*10,end=x+20*h/3;
          line(x,y,x,145,blue,4);line(x,y,end,145,red);
          line(x,145,end,145,green,5);
          line(x,136,x+9,136,dark,1.8);line(x+9,136,x+9,145,dark,1.8);
          txt(x+14,y-8,fmt(h)+' м');
          txt((x+end)/2,168,fmt(2*h/3)+' м');
        }
        answer='Отношение длины тени к высоте постоянно и равно 4/6. Для второго столба умножьте его высоту на эту дробь. Подписи округлены до сотых.';
      }else if(id==='b15'){
        const left=112*(1-v/100);
        [100,112,left].forEach((z,i)=>{
          const y=22+55*i;
          line(9,y,9+2*z,y,i===2?green:blue,25);txt(267,y+5,fmt(z)+' ₽');
          txt(103,y+5,['До изменений','После наценки','После скидки'][i],'white');
        });
        line(209,4,209,154,red,2,'4 4');
        answer='Скидка считается со 112 ₽. Уменьшение равно '+fmt(112*v/100)+' ₽. Пунктир отмечает исходные 100 ₽.';
      }else if(id==='b18'){
        const l=!!(v&1),r=!!(v&2);
        line(10,86,310,86,mid);line(74,86,246,86,green,6);
        for(let k=-3;k<=3;k++){
          const x=160+43*k;
          const inside=(k>-2||k===-2&&l)&&(k<2||k===2&&r);
          dot(x,86,6,inside?green:'white',Math.abs(k)>2?mid:green);txt(x,117,fmt(k));
        }
        const repr='−2 '+(l?'≤':'&lt;')+' x '+(r?'≤':'&lt;')+' 2';
        txt(160,43,repr);caption.textContent='Промежуток '+repr.replaceAll('&lt;','<');
        answer='Включены целые числа '+(l?'−2, ':'')+'−1, 0, 1'+(r?', 2':'')+'. Закрашены только подходящие точки.';
      }else if(id==='p8'||id==='p18'){
        const tangent=id==='p8',h=tangent?3:2,shift=tangent?-4:v-4;
        const X=x=>160+43*(x-h),Y=y=>106-13*y;
        line(8,106,310,106,mid);line(X(0),8,X(0),162,mid);txt(309,98,'x');
        for(let k=h-3;k<=h+3;k++){line(X(k),102,X(k),110,mid);if(!tangent)line(X(k),113,X(k),164,'#d0dbe3',1,'2 4');txt(X(k),tangent?126:180,fmt(k));}
        const curve=x=>(x-h)**2+shift;
        let path='';
        for(let j=-70;j<=70;j++){const x=h+j/20;path+=X(x)+','+Y(curve(x))+' ';}
        content.push('<polyline points="'+path+'" stroke="'+blue+'" fill="none" stroke-width="3"/>');
        if(tangent){
          const y=curve(v),slope=2*(v-h);
          line(X(v-6),Y(y-6*slope),X(v+6),Y(y+6*slope),red,2.5);dot(X(v),Y(y));
          answer='В точке ('+fmt(v)+'; '+fmt(y)+') наклон равен 2x − 6 = '+fmt(slope)+'. При перемещении по касательной на 1 вправо высота изменится на это число.';
        }else{
          dot(X(2),Y(shift),4,green);
          if(shift<=0)for(const a of new Set([2-Math.sqrt(-shift),2+Math.sqrt(-shift)]))dot(X(a),106);
          answer='Вершина (2; '+fmt(shift)+'). '+(shift>0?'Весь график выше оси.':shift===0?'Касание в вершине.':'Два пересечения с осью x.');
        }
      }else if(id==='p13'){
        const t=Math.PI*v/6;
        dot(140,90,70,'white',dark);line(48,90,232,90,mid);line(140,10,140,170,mid);
        for(const h of [1,.5]){
          const y=90-70*h;
          line(57,y,229,y,green,2,'6 3');txt(264,y+5,'y = '+fmt(h));
        }
        const x=140+70*Math.cos(t),y=90-70*Math.sin(t);
        line(140,90,x,y,blue,3);dot(x,y,5);
        const angle=['0','π/6','π/3','π/2','2π/3','5π/6','π','7π/6','4π/3','3π/2','5π/3','11π/6','2π'][v];
        caption.textContent='Угол · '+angle;
        answer='sin x = '+['0','1/2','√3/2','1','√3/2','1/2','0','−1/2','−√3/2','−1','−√3/2','−1/2','0'][v]+'. '+([1,3,5].includes(v)?'Точка попала на горизонталь.':'Поверните радиус на следующую отметку.');
      }else if(id==='p14'){
        const t=v*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
        const points=[[0,0],[1,0],[1,1],[0,1]].map(([x,y])=>[160+105*((x-.5)*c+(y-.5)*s),132+33*((x-.5)*s-(y-.5)*c)]);
        points.push(...points.map(([x,y])=>[x,y-84]));
        for(const face of [[0,3,7,4],[1,2,6,5]]){
          content.push('<polygon points="'+face.map(i=>points[i].join(',')).join(' ')+'" fill="'+blue+'" fill-opacity=".15"/>');
        }
        for(let j=0;j<4;j++){
          for(const [a,b] of [[j,(j+1)%4],[j+4,4+(j+1)%4],[j,j+4]]){
            const main=a===4&&b===5;
            line(...points[a],...points[b],main?red:dark,main?4:1.8,[a,b].includes(3)?'4 4':'');
          }
        }
        // Each mark follows the projection of two equal segments of cube edges.
        // These are the two perpendiculars in each of the opposite faces.
        for(const [a,o,b] of [[5,4,0],[5,4,7],[4,5,1],[4,5,6]]){
          const [x,y]=points[o];
          const sx=.16*(points[a][0]-x),sy=.16*(points[a][1]-y);
          const tx=.16*(points[b][0]-x),ty=.16*(points[b][1]-y);
          line(x+sx,y+sy,x+sx+tx,y+sy+ty,green,1.7);
          line(x+tx,y+ty,x+sx+tx,y+sy+ty,green,1.7);
        }
        points.forEach(([x,y],i)=>txt(x,y+(i>=4?-3:15),'ABCD'[i%4]+(i>=4?'₁':'')));
        answer='Выделены грани ADD₁A₁ и BCC₁B₁. Ребро A₁B₁ соединяет их. Рисунок помогает увидеть положение граней, доказательство запишите отдельно.';
      }
      picture.innerHTML='<svg viewBox="0 0 320 184">'+content.join('')+'</svg>';
      response.textContent=answer;
      control.setAttribute('aria-valuetext',caption.textContent);
    }
    control.addEventListener('input',()=>{callback();render();});
    render();
  }
  function extraModel(n,holder,callback){
    const id=(pro?'p':'b')+n;
    const config={
      b1:['Пассажиров',32,41,1,36,'Добавляйте пассажиров по одному. В какой момент понадобится ещё одна машина?'],
      b9:['Ширина выреза в клетках',0,3,1,0,'Сдвиньте угол. Проследите за двумя оранжевыми отрезками. Какой длины кусок края они заменили?'],
      b11:['Литров в баке',0,16,1,8,'Наблюдайте, как меняется уровень воды при неизменной площади дна 800 см².'],
      b15:['Скидка, %',0,40,5,10,'Зафиксируем цену после скидки 960 ₽. Что меняется при увеличении скидки?'],
      p8:['Абсцисса второй точки',-1,6,1,0,'Перемещайте вторую точку по прямой. Сравните изменения двух координат и знак их отношения.'],
      p13:['Угол в долях π/3',-3,6,1,-3,'Отметьте углы, косинус которых равен 1 или −1/2. Ведите список чисел отдельно от рисунка.'],
      p14:['Поворот, градусы',16,76,5,31,'Поверните куб и найдите две пересекающиеся прямые в плоскости ACC₁, перпендикулярные BD.'],
      p18:['Значение a',-4,4,1,0,'Парабола y = x² − 2ax + 4. Сравните пересечение, касание и отсутствие общих точек с осью.']
    }[id];
    if(!config)return;
    const [label,min,max,step,initial,note]=config;
    const area=el('details','','experiment'),slider=el('input'),plot=el('div'),info=el('p'),text=el('p');
    Object.assign(slider,{type:'range',min,max,step,value:initial});
    slider.setAttribute('aria-label',label);info.setAttribute('aria-live','polite');
    plot.setAttribute('aria-hidden','true');
    area.append(el('summary','Посмотреть на модели · подсказка'),el('p',note),plot,text,slider,info);
    holder.append(area);
    const dark='#183f50',green='#126b55',rust='#b7421b',dim='#8ba1b1',blue='#244eab';
    const fmt=x=>String(+x.toFixed(2)).replace('.',',').replace('-','−');
    function draw(){
      const v=+slider.value,g=[];
      const line=(x,y,u,w,c=dark,t=1.6,d='')=>g.push('<line x1="'+x+'" y1="'+y+'" x2="'+u+'" y2="'+w+'" stroke="'+c+'" stroke-width="'+t+'" stroke-dasharray="'+d+'"/>');
      const point=(x,y,c=rust,r=4)=>g.push('<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>');
      const title=(x,y,s,c=dark)=>g.push('<text x="'+x+'" y="'+y+'" text-anchor="middle" font-size="14" fill="'+c+'">'+s+'</text>');
      const box=(x,y,w,h,c)=>g.push('<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'"/>');
      const shaft=(pts,c,w=2,fill='none')=>g.push('<polyline points="'+pts.map(z=>z.join(',')).join(' ')+'" fill="'+fill+'" stroke="'+c+'" stroke-width="'+w+'" stroke-linejoin="round"/>');
      text.textContent=label+' · '+fmt(v);
      if(id==='b1'){
        for(let j=0;j<12;j++){
          const x=9+77*(j%4),y=7+55*Math.floor(j/4);
          box(x,y,68,44,j*4<v?'#dff1ec':'#eef1f3');
          for(let i=0;i<4;i++)point(x+10+16*i,y+13,4*j+i<v?green:'#b4bbc4',6);
          title(x+34,y+38,j+1);
        }
        info.textContent='Занято машин — '+Math.ceil(v/4)+'. Свободных мест в них — '+((4-v%4)%4)+'.';
      }else if(id==='b9'){
        const x=229-v*36;
        const poly=[[85,22],[x,22],[x,58],[229,58],[229,130],[85,130],[85,22]];
        shaft(poly,green,3,'#c6eee4');
        for(let i=0;i<5;i++)line(85+i*36,22,85+i*36,130,dim,1);
        for(let j=0;j<4;j++)line(85,22+j*36,229,22+j*36,dim,1);
        shaft(poly,green,3);
        if(v){line(x,22,229,22,dim,2,'5 4');line(229,22,229,58,dim,2,'5 4');line(x,22,x,58,rust,3);line(x,58,229,58,rust,3);}
        title(157,158,'Одна клетка · 1 м');
        info.textContent='Закрашено '+(12-v)+' клеток. '+(v?'Сняли отрезки длиной '+v+' и 1 м, добавили 1 и '+v+' м.':'Обойдите прямоугольник по контуру.');
      }else if(id==='b11'){
        const h=1.25*v;
        box(66,149-6*h,171,6*h,'#97d7f4');
        shaft([[65,22],[65,150],[238,150],[238,22]],dark,2.5);
        for(let k=0;k<=20;k+=5){line(239,150-k*6,248,150-k*6);title(272,155-k*6,k+' см');}
        title(150,172,'Дно 800 см²');info.textContent=v*1000+' см³ делим на 800 см². Уровень '+fmt(h)+' см.';
      }else if(id==='b15'){
        title(158,29,'Начальная цена · 100 %');
        box(20,43,280,40,'#f0c8b7');box(20,43,280*(1-v/100),40,'#94d9be');
        title(20+140*(1-v/100),69,100-v+' %');line(20,94,20+280*(1-v/100),94,green,3);
        title(20+140*(1-v/100),115,'960 ₽');
        title(160,155,'Скидка '+v+' %',rust);
        info.textContent='За '+(100-v)+' % платят 960 ₽. Сначала разделите 960 на '+(100-v)+', затем найдите 100 %.';
      }else if(id==='p8'){
        const x=t=>98+31*t,y=t=>81-9*t;
        line(8,y(0),312,y(0),dim);line(x(0),8,x(0),170,dim);
        line(x(-2.6),y(5.9),x(6.3),y(-7.45),blue,2.5);
        const b=2-1.5*v;
        line(x(-2),y(5),x(v),y(5),green,2);line(x(v),y(5),x(v),y(b),rust,2);
        point(x(-2),y(5),green);point(x(v),y(b));title(50,21,'A');title(x(v)+14,y(b)+4,'B');
        info.textContent='Δx = '+(v+2)+'. Δy = '+fmt(b-5)+'. Делите изменение по вертикали на изменение по горизонтали.';
      }else if(id==='p13'){
        const t=v*Math.PI/3,c=Math.cos(t),h=Math.sin(t),a=112+72*c,b=90-72*h;
        g.push('<circle cx="112" cy="90" r="72" fill="none" stroke="'+dark+'" stroke-width="2"/>');
        line(23,90,200,90,dim);line(112,6,112,175,dim);
        line(76,12,76,168,green,1.7,'4 4');line(184,12,184,168,green,1.7,'4 4');
        line(112,90,a,b,blue,2.5);line(a,b,a,90,rust,2);point(a,b);point(a,90,rust,3);
        title(253,70,'cos x');title(253,94,fmt(c),rust);
        info.textContent='Угол '+v+' · π/3. '+([1,-.5].some(x=>Math.abs(c-x)<1e-7)?'Попали на одну из вертикалей.':'Здесь косинус не подходит.');
      }else if(id==='p14'){
        const c=Math.cos(v*Math.PI/180),s=Math.sin(v*Math.PI/180);
        const proj=([x,y,z])=>[156+78*(x*c-y*s),90+33*(x*s+y*c)-64*z];
        const pts=[0,1].flatMap(z=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>proj([x/2,y/2,z-.5])));
        shaft([0,2,6,4,0].map(i=>pts[i]),green,2,'#d9f3e9');
        for(let i=0;i<4;i++){for(const j of [0,4])line(...pts[i+j],...pts[(i+1)%4+j]);line(...pts[i],...pts[i+4]);}
        line(...pts[0],...pts[2],green,2.5);line(...pts[1],...pts[3],rust,3);
        line(156,122,156,58,blue,2,'4 3');line(156,122,...pts[6],blue,1.8);
        const origin = [156,122];
        const towards = pt => pt.map((coord,i) => (coord-origin[i])*.19);
        const mark = (a,b) => {
          const u = towards(a), w = towards(b);
          const add = (...parts) => origin.map((x,i)=>x+parts.reduce((acc,part)=>acc+part[i],0));
          shaft([add(u),add(u,w),add(w)],dark,1.6);
        };
        mark(pts[1],pts[2]);
        mark(pts[3],[156,58]);
        point(156,122,blue,3);title(154,140,'O');
        pts.forEach(([x,y],i)=>title(x+(x<156?-11:11),y+(i>=4?-8:16),'ABCD'[i%4]+(i>=4?'₁':'')));
        info.textContent='В сечении выделены AC, OC₁ и вертикаль через O. Прямые углы докажите по свойствам куба.';
      }else if(id==='p18'){
        const x=t=>160+18*t,y=t=>84-5*t;
        line(5,84,315,84,dim);line(160,6,160,173,dim);
        const pts=[];for(let i=-85;i<=85;i++){const t=i/10;pts.push([x(t),y(t*t-2*v*t+4)]);}
        shaft(pts,blue,2.5);point(x(v),y(4-v*v),rust);
        if(Math.abs(v)>=2)for(let j of [-1,1])point(x(v+j*Math.sqrt(v*v-4)),84,green);
        title(308,102,'x');info.textContent='Ордината вершины '+(4-v*v)+'. '+(Math.abs(v)===2?'Ось касается параболы.':Math.abs(v)>2?'Две точки пересечения.':'Общих точек нет.');
      }
      plot.innerHTML='<svg viewBox="0 0 320 184">'+g.join('')+'</svg>';
      slider.setAttribute('aria-valuetext',text.textContent);
    }
    area.querySelector('summary').addEventListener('click',()=>{if(!area.open)callback()});
    area.addEventListener('toggle',()=>{if(area.open)callback()});
    slider.oninput=()=>{callback();draw()};draw();
  }
  function draw() {
    wrap.replaceChildren();
    const r=tasks[number-1];
    const s=get(number);
    const chapter=chapters[number-1];
    const step=s.step;
    const [q,a,solution] = step===0 ? [r[0],r[1],r[7]] : step===1 ? r.slice(8,11) : r.slice(12,15);
    const bar=el('div','','practice-bar');
    bar.append(el('span','№'+number+' · '+letter(bank)+' · '+names[step], 'kicker'),
      button('Вариант '+letter(1-bank),()=>switchTo(1-bank,number),'other-bank'),
      button('К главе',()=>{ section.hidden=true; route('#n'+number); const b=chapter.querySelector('[data-try]'); b.focus({preventScroll:true});chapter.scrollIntoView({block:'start'}); }));
    const title=el('h2', chapter.querySelector('h3').textContent);
    title.tabIndex=-1;
    if (pro) {
      bar.append(button('Ещё №'+number,()=>extra('extra',number),'other-topic'));
      if (number >= 13) bar.append(button('В тетрадь №'+number,()=>extra('paper30',number),'other-topic'));
    }
    wrap.append(bar,title);
    if (step===2 && s.early) wrap.append(el('small','Досрочная тренировка. В назначенный день вы снова получите эту задачу.'));
    if (step===2 && s.prior) wrap.append(el('small','Вы уже открывали это условие досрочно. Восстановите решение по памяти.'));
    if (pro && number>=13) wrap.append(el('p','Запишите полное решение на бумаге. Здесь проверяется только число.','paper-call'));
    wrap.append(el('p',q,'problem'));
    if (step===0) {
      visual(number,wrap);
      const experimentNumber=number;
      const picked=bank;
      (bank===1?extraModel:model)(number,wrap,()=>{
        if (picked===bank && number===experimentNumber && s.step===0 && !s.correct && wrap.isConnected && get(number)===s) {s.hints=true;save();}
      });
    }
    const form=el('form','','form-check');
    const field=el('input');field.id='work-value';field.autocomplete='off';field.maxLength=26;
    field.placeholder='Ответ';
    field.inputMode='decimal';field.value=s.input;field.setAttribute('aria-label','Ответ числом');
    const send=el('button','Проверить');send.type='submit';send.id='work-check';
    const neg=button('±',()=>{
      field.value=field.value.startsWith('-')?field.value.slice(1):'-'+field.value;
      field.dispatchEvent(new Event('input'));field.focus();
    });
    neg.setAttribute('aria-label','Сменить знак ответа');
    form.append(field,neg,send);
    const feed=el('p','','attempt');feed.id='work-feedback';feed.setAttribute('role','status');
    const help=el('div','','repair');
    const actions=el('div','','links');
    const work=el('div','','comparison');
    const nav=el('div','','links work-nav');
    const book=chapter.querySelector('a[data-book]').cloneNode(true);
    const lesson=chapter.querySelector('a.study').cloneNode(true);
    lesson.textContent='Урок №' + number;
    const course = chapter.querySelector('a.study ~ a[href^="/ege-"]');
    if (course && !lesson.getAttribute('href').startsWith('/')) {
      const link = course.cloneNode(true);
      link.textContent = 'Продолжить в полном курсе';
      nav.append(link);
    }
    lesson.addEventListener('click',()=>chapter.querySelector('a.study').dispatchEvent(new Event('click')));
    nav.append(book,lesson);
    const lab = chapter.querySelector('a.lab-link');
    if (lab) nav.append(lab.cloneNode(true));
    wrap.append(form,feed,actions,help,work,nav);
    function rationale() {
      work.replaceChildren();help.hidden=true;
      if (step===1) work.append(el('h3','Проверьте свою запись'),el('p',r[11]));
      work.append(el('h3','Сверьте ход решения'),el('p',solution));
      if (!s.correct) {
        if(step===1)work.append(el('p',r[15]));
        work.append(el('p','Разбор открыт. Повторите вычисление на бумаге и введите ответ, чтобы перейти дальше.'));
        return;
      }
      if (step===0) {
        const b=button('Новая задача без подсказки',()=>next(1),'go'); b.id='work-next';work.append(b);
      } else if (step===1) {
        const p=el('div','','links');
        work.append(el('h3','Что должно быть в записи'),el('p',r[15]));
        const mark=(ok)=>{
          s.paper=ok?'yes':'no';
          s.record[1]=markText() + (ok ? ' · запись сверена' : ' · доработать запись');
          if(!s.due)s.due=now()+interval;
          save();draw();
        };
        if (!s.paper) {
          p.append(button('Всё обосновал',()=>mark(true)),button('Есть пробел в записи',()=>mark(false)));
        } else {
          work.append(el('p',s.paper==='yes'?'Вы отметили, что сверили запись.':'Сверьте пропущенный шаг с разбором и дополните свою запись.'));
          work.append(el('p','Повторение с '+new Date(s.due).toLocaleDateString('ru-RU')+'. До этого срока можно потренироваться заранее.'));
          p.append(button(now()<s.due?'Потренироваться сейчас':'Повторить сейчас',()=>next(2)));
          if (s.paper==='no')p.append(button('Дополнил обоснование',()=>mark(true)));
          forward(p);
        }
        work.append(el('p','Письменную часть оцениваете вы.'),p);
      } else {
        const p=el('div','','links');
        work.append(el('p',s.early?'Досрочная попытка не засчитана как отложенный повтор. Вернитесь к теме в назначенный день.':'Объясните, что общего у этого решения с предыдущими.'));
        forward(p); work.append(p);
      }
    }
    function forward(parent) {
      const wait=queue().filter(n=>n!==number);
      if (wait.length) parent.append(button('Повторить №'+wait[0],()=>open(wait[0],2)));
      const n=number%chapters.length+1;
      parent.append(button('Другой вариант №'+number+' · '+letter(1-bank),()=>switchTo(1-bank,number)));
      parent.append(button('Перейти к №'+n,()=>open(n),'go'));
      parent.append(button('Сначала в этой теме',()=>{
        const consent=el('div','','tip-box');
        consent.append(el('p','Стереть попытки в №'+number+' варианта '+letter(bank)+'? Остальные темы и другой вариант сохранятся.'),
          button('Да, начать заново',()=>{memory.set(number,blank());save();draw();}),
          button('Отмена',()=>consent.remove()));
        parent.after(consent);
      }));
    }
    function markText() {return s.shown?'после разбора':s.hints?'с помощью':s.retry?'после исправления':'без подсказки';}
    function success() {
      form.hidden=true; actions.replaceChildren();help.hidden=true;
      feed.textContent='Число верно · '+a+' · '+markText()+'.';
      if (step===1&&!s.shown&&!s.paper){
        work.replaceChildren(el('h3','Теперь на бумаге'),el('p',r[11]));
        const b=button('Записал. Сверить решение',rationale,'go');b.id='work-compare';work.append(b);
      }else rationale();
    }
    function repair() {
      s.hints=true;save();help.replaceChildren();help.hidden=false;
      if(step!==0){
        help.append(el('p',r[0]));
        visual(number,help);
      }
      const prompt=el('p',step===0?r[3]:r[7]);
      const small=el('form','','form-check');
      const input=el('input');input.id='repair-value';input.maxLength=20;input.autocomplete='off';input.setAttribute('aria-label','Ответ на короткий вопрос');
      input.inputMode='decimal';
      const sign=button('±',()=>{
        input.value=input.value.startsWith('-')?input.value.slice(1):'-'+input.value;
        input.focus();
      });
      sign.setAttribute('aria-label','Сменить знак в коротком вопросе');
      const check=el('button','Проверить шаг');check.type='submit';
      const status=el('p');status.setAttribute('role','status');
      small.append(input,sign,check);
      small.addEventListener('submit', e=>{
        e.preventDefault();
        if (!same(input.value,r[5])){status.textContent=norm(input.value)===null?'Введите одно число.':r[6];return;}
        status.textContent='Шаг верный. Вернитесь к своей записи.';
        small.hidden=true;
        const b=button('К моей попытке',()=>{help.hidden=true;field.focus();field.select();});
        help.append(b);b.focus();
      });
      help.append(el('h3','Разберём один шаг'),prompt,el('p',r[4]),small,status);
      input.focus();
    }
    const mini=button('Не получается',repair);mini.id='work-repair';
    const reveal=button('Показать решение',()=>{
      s.shown=true;save();rationale();feed.textContent='Эта попытка отмечена как работа с разбором.';
    });reveal.id='work-show';
    actions.append(mini,reveal);
    field.addEventListener('input',()=>{
      s.input=field.value; feed.textContent='';save();
    });
    form.addEventListener('submit', e=>{
      e.preventDefault();
      if (s.correct) return;
      if(step===2 && s.early && now()>=s.due){
        open(number,2);
        return;
      }
      if (norm(field.value)===null) {feed.textContent='Введите одно целое число или десятичную дробь. Можно использовать запятую или точку.';return;}
      s.input=field.value;
      if(same(s.input,a)){
        s.correct=true;
        if (step!==2||!s.early)s.record[step]=markText() + (step===2 && s.prior?' · знакомая задача':'');
        save();success();return;
      }
      s.retry=true;
      if (step===0 && same(s.input,r[2])) {
        s.hints=true;feed.textContent=r[3];
      } else {
        feed.textContent='Пока не сходится. Сверьте вопрос и единицы ответа. Можно разобрать один шаг, сохранив эту попытку.';
      }
      save();field.select();
    });
    if(s.correct && same(s.input,a))success();
    else if(s.shown)rationale();
    title.focus({preventScroll:true});section.scrollIntoView({block:'start'});
  }
  summary();
  window.addEventListener('pageshow',summary);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)summary();});
  function follow(){
    const direct = /^#practice-(?:([ab])-)?([0-9]{1,2})$/.exec(location.hash);
    const check = /^#try([1-9][0-9]?)$/.exec(location.hash);
    if (check && chapters[Number(check[1])-1]) open(Number(check[1]));
    else if (direct && chapters[Number(direct[2])-1]) switchTo(direct[1]==='b'?1:0, Number(direct[2]));
    else if (!section.hidden) {
      section.hidden = true;
      const target = document.getElementById(location.hash.slice(1));
      if (target) target.scrollIntoView({block:'start'});
    }
  }
  follow();window.addEventListener('hashchange',follow);
})();
