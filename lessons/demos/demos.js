(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const experiment = byId('experiment');
  const feedback = message => { byId('feedback').textContent = message; };
  const green = '#215d48', rust = '#a54328', muted = '#698074', pale = '#d9e7d8';
  const number = value => value.toLocaleString('ru-RU', {maximumFractionDigits: 2});
  const svgNS = 'http://www.w3.org/2000/svg';

  function element(tag, attrs, parent, label) {
    const node = document.createElementNS(svgNS, tag);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
    if (label !== undefined) node.textContent = label;
    parent.append(node);
    return node;
  }
  function canvas(label, width, height) {
    return element('svg', {class:'visual', viewBox:'0 0 '+width+' '+height, role:'img', 'aria-label':label}, experiment);
  }
  function line(svg, x1, y1, x2, y2, stroke = muted, dash = '') {
    return element('line', {x1,y1,x2,y2,stroke,'stroke-width':2,'stroke-dasharray':dash}, svg);
  }
  function dot(svg, x, y, color, radius = 4) {
    return element('circle', {cx:x,cy:y,r:radius,fill:color}, svg);
  }
  function label(svg, x, y, word, align = 'middle', large = false) {
    return element('text', {x,y,'text-anchor':align,class:large?'large':''}, svg, word);
  }
  function controls() {
    const bar = document.createElement('div');
    bar.className = 'tools';
    experiment.append(bar);
    return bar;
  }
  function button(bar, name, action) {
    const control = document.createElement('button');
    control.type = 'button';
    control.textContent = name;
    control.addEventListener('click', action);
    bar.append(control);
    return control;
  }
  function slider(id, title, min, max, initial, render) {
    const row = document.createElement('div'), caption = document.createElement('label');
    const input = document.createElement('input'), output = document.createElement('output');
    row.className = 'slider'; input.type = 'range'; input.id = id;
    input.min = min; input.max = max; input.value = initial;
    caption.htmlFor = id; caption.textContent = title+' ';
    caption.append(output); row.append(caption, input); experiment.append(row);
    function change() { output.textContent = input.value; render(Number(input.value)); }
    input.addEventListener('input', change); change();
    return input;
  }

  function division() {
    const svg = canvas('Деление 84 на 3 уголком. Слева шаги вычитания, справа частное.', 360, 170);
    const bar = controls();
    let stage = 0;
    const notes = [
      'В числе 84 восемь десятков. Сколько целых десятков можно дать каждой группе, если раздать как можно больше?',
      'В каждой группе по 2 десятка. Из восьми взяли шесть. Два десятка остались.',
      'Два десятка дают 20 единиц. Вместе с четырьмя получилось 24 единицы. Сколько получит каждая из трёх групп?',
      'Каждая группа получила 2 десятка и 8 единиц. Частное 28. Проверка: 28 · 3 = 84.'
    ];
    function choose(count) {
      if(stage===0 && count!==2) {
        feedback(count===1?'Три группы заберут 3 десятка, ещё 5 останутся. Хватит ли на ещё один десяток каждой?':'Для трёх групп по 3 десятка понадобятся 9, а есть только 8. Уменьши долю.');
        return;
      }
      if(stage===2 && count!==8) {
        feedback(count===6?'Три группы по 6 заберут всего 18. Осталось ещё 6 единиц.':'Три группы по 9 — это 27 единиц. У нас только 24.');
        return;
      }
      stage++; draw();
      (bar.querySelector('button') || byId('restart')).focus({preventScroll:true});
    }
    function draw() {
      svg.replaceChildren();
      label(svg,125,34,'8 4','middle',true); label(svg,185,34,'3','middle',true);
      line(svg,160,9,160,61,green); line(svg,160,39,230,39,green);
      if(stage>=1){
        label(svg,170,64,stage===3?'2 8':'2','start',true);
        label(svg,107,61,'−6','middle',true); line(svg,91,67,119,67,green);
        label(svg,stage>=2?123:111,94,stage>=2?'2 4':'2','middle',true);
      }
      if(stage>=2){line(svg,139,44,139,72,rust,'3 3');}
      if(stage===3){
        label(svg,119,120,'−2 4','middle',true); line(svg,91,126,142,126,green); label(svg,137,150,'0','middle',true);
      }
      bar.replaceChildren();
      if(stage===0) {
        for(const count of [1,2,3]) button(bar,'По '+count+' '+(count===1?'десятку':'десятка'),()=>choose(count));
      } else if(stage===1) {
        button(bar,'Разменять остаток и снести 4',()=>choose());
      } else if(stage===2) {
        for(const count of [6,8,9]) button(bar,'По '+count+' единиц',()=>choose(count));
      }
      feedback(notes[stage]);
    }
    draw();
  }

  function proportion() {
    const svg = canvas('В первой строке стаканы сока, во второй стаканы воды.', 360, 125);
    let juice=2, water=3;
    const bar=controls();
    const addJuice=button(bar,'Добавить стакан сока',()=>{juice++;draw();});
    const addWater=button(bar,'Добавить стакан воды',()=>{water++;draw();});
    function draw() {
      svg.replaceChildren();
      for(const [name,count,y,color] of [['Сок',juice,18,rust],['Вода',water,72,green]]){
        label(svg,15,y+25,name+' · '+count,'start');
        for(let i=0;i<count;i++){
          const x=88+i*39;
          element('path',{d:'M'+x+' '+y+'h28l-3 32h-22z',fill:color},svg);
        }
      }
      addJuice.disabled=juice===4; addWater.disabled=water===6;
      if(juice===4&&water===6) feedback('Получилось 4 : 6. Обе величины удвоились, поэтому на каждые два стакана сока по-прежнему приходится три стакана воды.');
      else if(juice*3>water*2) feedback('Сока относительно воды стало больше. Чтобы сохранить вкус, добавляй воду.');
      else if(juice*3<water*2) feedback('Воды относительно сока стало больше. Добавь сок, чтобы снова получить прежнее отношение.');
      else feedback('В одной порции 2 стакана сока и 3 стакана воды. Собери здесь двойную порцию.');
    }
    draw();
  }

  function trig() {
    const svg = canvas('Единичная окружность. Высота конца луча равна синусу угла.',360,197);
    const found=new Set();
    function draw(index) {
      const angle=index*30, radians=angle*Math.PI/180;
      svg.replaceChildren();
      const cx=161,cy=99,r=74,x=cx+r*Math.cos(radians),y=cy-r*Math.sin(radians);
      line(svg,57,cy,269,cy); line(svg,cx,9,cx,187);
      element('circle',{cx,cy,r,fill:'none',stroke:muted,'stroke-width':2},svg);
      line(svg,56,cy-r/2,268,cy-r/2,rust,'5 4');
      label(svg,272,cy-r/2+5,'½','start',true);
      for(const saved of found){
        const rad=saved*Math.PI/180;
        dot(svg,cx+r*Math.cos(rad),cy-r*Math.sin(rad),rust,6);
      }
      line(svg,cx,cy,x,y,green);dot(svg,x,y,green);label(svg,285,163,angle+'°','middle',true);
      if(angle===30||angle===150){
        found.add(angle);
        feedback(found.size===2?'Нашлись оба угла: 30° и 150°. Концы двух лучей на одной высоте, поэтому синусы равны.':'Луч поднялся ровно до пунктирной линии. Угол '+angle+'° найден. Поищи второй угол по другую сторону вертикальной оси.');
      }else if(Math.sin(radians)<-0.01) feedback('Конец луча ниже горизонтальной оси. Здесь синус отрицательный, а нужна высота ½.');
      else if(Math.abs(Math.sin(radians))<0.01) feedback('Конец луча на горизонтальной оси. Его высота равна нулю. Подними луч до пунктирной линии.');
      else feedback('Конец луча выше пунктирной линии. Приблизь его к отметке ½.');
      return angle;
    }
    const input=slider('angle','Поворот, шаг 30° ·',0,11,0,(index)=>{
      draw(index);
      const degrees=index*30+'°'; byId('angle').setAttribute('aria-valuetext', degrees);
      experiment.querySelector('output').textContent=degrees;
    });
    input.setAttribute('aria-label','Угол поворота луча');
  }

  function oge() {
    const svg=canvas('Две точки A и B и прямая ограды. Ворота M можно перемещать вдоль ограды.',360,220);
    let mirrored=false, position=0;
    const unit=19, x=value=>52+unit*value, y=value=>142-unit*value;
    function draw(value){
      position=value; svg.replaceChildren();
      const length=Math.hypot(value,3)+Math.hypot(12-value,6);
      line(svg,18,y(0),338,y(0)); label(svg,329,y(0)+30,'ограда','end');
      line(svg,x(0),y(3),x(0),y(0),muted,'3 4');
      line(svg,x(12),y(6),x(12),y(0),muted,'3 4');
      // AH and BK are perpendicular to the fence. Mark both feet inside HK.
      for (const [foot, direction] of [[0, 1], [12, -1]]) {
        const cornerX = x(foot) + 8 * direction;
        line(svg, x(foot), y(0)-8, cornerX, y(0)-8, green);
        line(svg, cornerX, y(0)-8, cornerX, y(0), green);
      }
      label(svg,x(0)-7,y(1.5),'3','end'); label(svg,x(12)+8,y(3),'6','start');
      label(svg,x(0)-7,y(0)+15,'H','end'); label(svg,x(12),y(0)+15,'K');
      if(mirrored){
        line(svg,x(0),y(3),x(0),y(-3),rust,'3 4');line(svg,x(0),y(-3),x(12),y(6),rust,'6 4');line(svg,x(0),y(-3),x(value),y(0),green);
        dot(svg,x(0),y(-3),rust);label(svg,x(0)-7,y(-3)+8,'A′','end');
      }
      line(svg,x(0),y(3),x(value),y(0),green);line(svg,x(value),y(0),x(12),y(6),green);
      for(const [a,b,name] of [[0,3,'A'],[12,6,'B'],[value,0,'M']]){
        dot(svg,x(a),y(b),green);label(svg,x(a)+6,y(b)-7,name,'start');
      }
      label(svg,180,22,'AM + MB ≈ '+number(length),'middle',true);
      if(mirrored&&value===4) feedback('При HM = 4 точки A′, M и B на одной прямой. AM = A′M, поэтому длина пути равна A′B = 15. При любом другом положении ломаная длиннее.');
      else if(mirrored) feedback('A и A′ симметричны относительно ограды, значит AM = A′M. Совмести ворота с пересечением пунктирного отрезка A′B и ограды.');
      else if(value===4) feedback('Длина пути равна 15. Проверь соседние положения. Чтобы объяснить минимум, отрази A через ограду.');
      else feedback('Передвинь M вдоль ограды. Сравни длину зелёного пути в соседних положениях.');
    }
    slider('gate','Расстояние от основания перпендикуляра из A до ворот (HM) =',0,12,0,draw);
    const mirror=button(controls(),'Отразить A через ограду',()=>{mirrored=true; mirror.disabled=true; draw(position);byId('gate').focus({preventScroll:true});});
  }

  function profile() {
    const svg=canvas('Парабола y = (x − 2)² без точки при x = 1 и горизонтальная прямая уровня a.',360,200);
    const tried=new Set();
    function draw(level){
      tried.add(level);svg.replaceChildren();
      const x=n=>75+n*48, y=n=>171-32*n;
      line(svg,25,y(0),335,y(0));line(svg,x(0),10,x(0),186);
      let path='';
      for(let i=-22;i<=222;i++){
        const a=i/50;
        path+=(i===-22?'M':'L')+x(a)+' '+y((a-2)**2)+' ';
      }
      element('path',{d:path,fill:'none',stroke:green,'stroke-width':3},svg);
      for(let i=0;i<=4;i++) label(svg,x(i),193,i);
      line(svg,27,y(level),333,y(level),rust,'6 4');label(svg,332,Math.max(14,y(level)-8),'a = '+level,'end');
      const roots=level===0?[2]:[2-Math.sqrt(level),2+Math.sqrt(level)].filter(root=>root!==1);
      for(const root of roots) dot(svg,x(root),y(level),rust,5);
      element('circle',{cx:x(1),cy:y(1),r:5.5,stroke:green,'stroke-width':2.5,fill:'#f2f5ed'},svg);
      if(level===1) feedback('Слева пустой кружок: x = 1 исключён. Справа остаётся x = 3. При a = 1 уравнение имеет один допустимый корень.');
      else if(level===0) feedback('Горизонталь касается вершины при x = 2. Получился один корень. А на какой ещё высоте останется всего один?');
      else feedback('Оба пересечения закрашены. Два разных корня: x = 2 − √'+level+' и x = 2 + √'+level+'. Попробуй провести прямую через пустой кружок.');
      if(tried.has(0)&&tried.has(1))feedback(byId('feedback').textContent+' Ты нашёл два разных случая одного корня: касание и исключённая точка.');
    }
    slider('level','Уровень a =',0,4,2,draw);
  }

  const lessons={
    division:['Куда деть оставшиеся десятки?','Деление уголком','Раздели 84 на 3. Сколько целых десятков достанется каждой из трёх групп?',division],
    proportion:['Как сохранить вкус напитка?','Пропорции','На 2 стакана сока берут 3 стакана воды. Приготовь вдвое больше напитка того же вкуса.',proportion],
    trig:['У каких углов одинаковый синус?','Тригонометрия','Поверни луч и поймай два угла, у которых высота конца луча равна половине радиуса.',trig],
    oge25:['Где поставить ворота?','Первый ход · ОГЭ №25','Из A в B нужно пройти через ворота M. Основания перпендикуляров H и K отстоят друг от друга на 12. Передвинь ворота так, чтобы путь стал короче.',oge],
    profile18:['Сколько корней останется?','ЕГЭ профиль · №18','Для уравнения (x − 2)² = a, где x ≠ 1, найди два уровня с одним корнем. Передвигай горизонталь.',profile]
  };
  const questions = {
    division: ['demo-division', 'Спросить о делении уголком'],
    proportion: ['demo-proportion', 'Спросить о пропорции'],
    trig: ['start-profile', 'Спросить о двух углах с одним синусом'],
    oge25: ['demo-oge25', 'Спросить о кратчайшем пути'],
    profile18: ['demo-profile18', 'Спросить о числе корней с параметром']
  };
  const practice = new Map();
  for (const link of document.querySelectorAll('[data-try]')) {
    practice.set(link.dataset.try, link.href);
    link.href = '#' + link.dataset.try;
  }
  for (const link of document.querySelectorAll('[data-scene]')) {
    link.href = '/?discovery=' + link.dataset.scene + '#school-discovery';
  }
  function render(focus){
    const key=location.hash.slice(1);
    const elsewhere=Array.from(document.querySelectorAll('[data-key]')).find(link=>link.dataset.key===key);
    if(elsewhere){location.replace(elsewhere.href);return;}
    const task=Object.hasOwn(lessons,key)?lessons[key]:null;
    byId('catalog').hidden=Boolean(task);byId('workbench').hidden=!task;
    document.querySelector('footer').hidden = Boolean(task);
    experiment.replaceChildren();
    if(task){
      const [contact, caption] = questions[key];
      byId('ask-topic').href = '/lessons/#contact-' + contact;
      byId('ask-topic').textContent = caption;
      const [question,subject,instruction,run]=task;
      byId('question').textContent=question;byId('subject').textContent=subject;
      byId('instruction').textContent=instruction;byId('lesson').href=practice.get(key);
      run();
      if(focus) byId('question').focus({preventScroll:true});
    }else if(focus){
      const title=byId('catalog').querySelector('h1');
      title.tabIndex=-1;title.focus({preventScroll:true});
    }
    if(focus) window.scrollTo(0,0);
  }
  byId('restart').addEventListener('click',()=>render(true));
  window.addEventListener('hashchange',()=>render(true));
  render(false);
})();
