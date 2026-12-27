(function(root){
'use strict';
// Each experiment has its own local state. Course records belong to the existing task engine.
const labs=Object.create(null);
const topics={
  remainders:['Две проверки на остаток','Какие точки пройдут сразу две проверки?'],
  digits:['Цифры меняются местами','Уменьшится ли число ровно на 45?'],
  extremum:['Стороны и площадь','Перестрой прямоугольник, сохраняя сумму двух сторон.'],
  counterexample:['Проверка гипотезы','Как опровергнуть утверждение всего одним примером?'],
  invariant:['Две доски','Получатся ли разные ответы, если менять порядок ходов?'],
  diophantine:['Разность квадратов','Какие из чисел 18, 20 и 21 удастся получить?']
};
const family=lesson=>lesson?.tasks[0]?.meta?.family;
const has=lesson=>lesson?.exam===20&&typeof labs[family(lesson)]==='function';
const title=lesson=>topics[family(lesson)][0];
function decorateMap(main,group,store){
  const grid=main.querySelector('.grid'),practice=grid.nextElementSibling;
  const stats=main.querySelector('.stats');
  stats.insertAdjacentHTML('afterend',`<section class="n19 n19-start">
    <div><p class="eyebrow">Первое исследование</p><h2>Сможешь получить два разных ответа?</h2>
    <p>Пять чисел на каждой доске. Ходы выбираешь ты. Сравни, что останется в конце.</p>
    <div class="n19-choices"><a class="button" href="#lesson/numbers-invariant/model">Начать с двух досок</a>
    <button class="quiet" type="button" data-jump>Решить без подсказок</button></div></div>
    <div class="n19-preview" aria-hidden="true">${['А','Б'].map((l,i)=>'<div>'+[1,2,3,4,5].map(x=>'<b'+((i?[2,3]:[1,4]).includes(x)?' class="pick"':'')+'>'+x+'</b>').join('')+'</div>').join('')}</div>
  </section>`);
  const options=[];
  group.forEach((lesson,i)=>{
    const card=grid.children[i];
    card.querySelector('h2').textContent=title(lesson);
    card.querySelector('p').textContent=topics[family(lesson)][1];
    card.querySelector('a').textContent='Открыть тему';
    const available=lesson.tasks.slice(3).map(t=>({t,r:store.read(t.id)}));
    const fresh=available.find(({r})=>!r.completed&&!r.helped&&!r.attemptCount&&!r.drafts.final.some(Boolean)&&!r.drafts.proof.trim());
    const unfinished=available.find(({r})=>!r.completed&&!r.helped);
    options.push({id:(fresh||unfinished||available[0]).t.id, rank:fresh?0:unfinished?1:2});
  });
  // Mix the order so a position on the topic list does not identify a method.
  for(let i=options.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [options[i],options[j]]=[options[j],options[i]];
  }
  options.sort((a,b)=>a.rank-b.rank);
  practice.innerHTML='<h2>Проверка без подсказок</h2><p>Темы перемешаны. Выбери задачу, найди способ и запиши доказательство.</p><div class="actions">'+
    options.map(({id,rank},i)=>'<a class="button quiet" href="#task/'+id+'/independent">'+['Задача','Продолжить','Повторить'][rank]+' '+(i+1)+'</a>').join('')+'</div>';
  main.querySelector('[data-jump]').onclick=()=>{root.location.hash=practice.querySelector('a').hash;};
  if(root.self===root.top){
    const link=main.querySelector('a[href="/trainers/ege-methods.html"]');
    if(link){
      link.parentElement.className='actions n19-more';
      link.insertAdjacentHTML('afterend','<a href="/books/ege/profile-19.html">Из книги · карточки</a><a href="/ege-profil/trainers/numbers-t19.html">Задачи с пунктами а), б), в)</a>');
    }
  }
}
// An incorrect argument may have a correct answer. Locate the first invalid inference.
const cases={
 remainders:{
   q:'Сколько натуральных чисел до 130 включительно дают остаток 2 при делении на 5 и остаток 1 при делении на 6?',
   lines:['7 подходит. Разность двух решений делится и на 5, и на 6.',
    'Поэтому все решения имеют вид 7 + 30t, где t = 0, 1, 2, …',
    'От 7 до 130 остаётся 123. Делим на 6 и добавляем первое число. Получаем 21 решение.'],
   bad:2,why:'Шаг 6 сохранит остаток при делении на 6. Но у числа 13 при делении на 5 уже остаток 3.',
   fix:'Наименьший общий шаг равен 30. Получаем 7, 37, 67, 97, 127. Следующее число 157 выходит за границу. Всего пять решений.',
   tip:'Проверь, сохранит ли сдвиг на 30 сразу оба остатка.'},
 digits:{
   q:'Сколько двузначных чисел имеют сумму цифр 5?',
   lines:['Если a — десятки, а b — единицы, то b = 5 − a.',
    'Можно взять любое a от 1 до 9, потому что десятки не равны нулю.',
    'Значит, всего девять чисел.'],
   bad:1,why:'При a = 6 вышло бы b = −1. Цифра не может быть отрицательной.',
   fix:'Возможны только a от 1 до 5. Получаем 14, 23, 32, 41 и 50. Ноль на месте единиц разрешён.',
   tip:'Подставь крайние значения a. Всегда ли b остаётся цифрой?'},
 extremum:{
   q:'Два положительных целых числа имеют сумму 19. Ученик получил верный максимум 90. Где нарушено условие?',
   lines:['4xy = 361 − (x − y)². Чем ближе числа, тем больше произведение.',
    'Можно взять x = y = 9,5. Тогда разность равна нулю.',
    'Округлим в разные стороны и получим 9 · 10 = 90.'],
   bad:1,why:'9,5 не является целым числом. Округление даёт подходящую пару, но само по себе не доказывает максимум.',
   fix:'Целые числа с нечётной суммой различны. Поэтому (x − y)² ≥ 1 и 4xy ≤ 360. При x = 9 и y = 10 произведение равно 90. Обе части доказаны.',
   tip:'Проверь, когда впервые использована недопустимая пара.'},
 counterexample:{
   q:'Найди первое натуральное n, при котором n² + n + 23 делится на 23.',
   lines:['Делимость выражения на 23 равносильна делимости n(n + 1) на 23.',
    'Поэтому само n обязательно делится на 23.',
    'Первое такое n равно 23.'],
   bad:1,why:'Второй множитель тоже может делиться на 23. Проверь n = 22.',
   fix:'При n = 22 получаем 22 · 23 + 23 = 529. При 1 ≤ n ≤ 21 оба множителя меньше 23 и положительны. Поскольку 23 простое, произведение на него не делится.',
   tip:'Сравни остатки до и после прибавления 23. Затем посмотри на оба множителя.'},
 invariant:{
   q:'На доске числа от 1 до 7. Пару a, b заменяют числом a + b − 2 до последней записи. Проверь решение.',
   lines:['Вначале сумма равна 28.',
    'Каждый ход уменьшает сумму на 2.',
    'Записей семь, поэтому делаем семь ходов. Останется 28 − 14 = 14.'],
   bad:2,why:'После каждого хода записей становится на одну меньше. Седьмой ход сделать уже нельзя.',
   fix:'Пока есть хотя бы два числа, можно сделать ход. До одной записи ровно шесть ходов. В любом порядке останется 28 − 6 · 2 = 16.',
   tip:'Сколько записей остаётся после каждого хода? Считай переходы от семи записей до одной.'},
 diophantine:{
   q:'Сколько положительных целых пар (u, v) удовлетворяют u² − v² = 35?',
   lines:['Положим d = u − v, e = u + v. Тогда d · e = 35 и 0 < d < e.',
    'Подходят все четыре пары (1, 35), (5, 7), (7, 5), (35, 1).',
    'Получается четыре решения.'],
   bad:1,why:'Из e − d = 2v > 0 следует d < e. Последние две пары дали бы отрицательное v.',
   fix:'Обе оставшиеся пары состоят из нечётных чисел. Восстанавливаем u = (d + e)/2 и v = (e − d)/2. Получаем (18, 17) и (6, 1). Других решений нет.',
   tip:'Сравни два множителя. Можно ли поменять их местами при положительном v?'}
};
function proofExercise(panel,key,advance){
 const item=cases[key];
 const tried=[];
 panel.innerHTML=`<h3>Найди первую ошибку</h3><p>${item.q}</p>
   <p class="caption">Нажми на первую строку, в которой нарушена логика решения.</p>
   <div class="n19-lines">${item.lines.map((s,i)=>`<button type="button"><b>${i+1}</b><span>${s}</span></button>`).join('')}</div>
   <div role="status"></div>`;
 const reply=panel.querySelector('[role=status]'),buttons=panel.querySelectorAll('button');
 buttons.forEach((b,i)=>b.onclick=()=>{
   if(i!==item.bad){
     reply.className='n19-err';
     tried[i]=(tried[i]||0)+1;
     if(tried[i]===2){
       reply.textContent=i<item.bad?'До этой строки включительно всё верно. Проверь переход от неё к следующей строке. '+item.tip:'Вывод уже опирается на неверный шаг. Прочти предыдущую строку отдельно. '+item.tip;
       return;
     }
     if(tried[i]>2){
       reply.textContent='Разберём вместе. '+item.why+' Найди строку, в которой это произошло впервые.';
       return;
     }
     reply.textContent=i<item.bad?'Эта строка верна. '+item.tip:'Ошибка возникла раньше. Проверь, на чём основан этот вывод.';
     return;
   }
   buttons.forEach(btn=>{btn.disabled=true;});
   b.classList.add('n19-found');
   reply.className='n19-ok';
   reply.innerHTML='<b>Ошибка в строке '+(i+1)+'.</b> '+item.why+'<p><b>Исправляем.</b> '+item.fix+'</p>';
   advance();
 });
}
function session(main,lesson){
 const key=family(lesson),first=lesson.tasks[0].id;
 const lab=main.querySelector('#model-lab');
 // Keep the heading used by the linked «Оценка плюс пример» lesson.
 main.querySelector('h1').textContent=key==='extremum'?lesson.title:title(lesson);
 main.querySelector('.lead').remove();
 const exercise=`<div class="n19" id="model-lab-content">
   <div class="n19-strip"><span>Опыт</span><span>Проверка довода</span><span>Задача</span></div>
   <div class="n19-experiment"></div><div class="n19-after" hidden></div></div>`;
 lab.outerHTML='<section id="model-lab" class="panel" aria-label="Исследование">'+exercise+'</section>';
 const box=main.querySelector('#model-lab'),host=box.querySelector('.n19-experiment'),tail=box.querySelector('.n19-after');
 const labels=box.querySelectorAll('.n19-strip span');
 const step=i=>labels.forEach((s,j)=>s.classList.toggle('is-current',i===j));
 const openProof=()=>{
   step(1);
   host.hidden=true;
   tail.hidden=false;
   proofExercise(tail,key,()=>{
     if(key==='invariant'&&box.dataset.explored)root.Profile19Route?.boardDone?.();
     step(2);
     tail.insertAdjacentHTML('beforeend',`<div class="n19-choices"><a class="button" href="#task/${first}/guided">Решить по шагам</a>${key==='invariant'?'<a href="#work19/first">Мой первый балл →</a>':''}<a href="#task/${lesson.tasks[3].id}/independent">Попробовать без подсказок</a></div>`);
   });
   const h=tail.querySelector('h3');h.tabIndex=-1;h.focus({preventScroll:true});box.scrollIntoView({block:'start'});
 };
 const start=()=>{
   step(0);host.hidden=false;tail.hidden=true;host.replaceChildren();tail.replaceChildren();
   delete box.dataset.explored;
   labs[key](host,()=>{
     box.dataset.explored='yes';
     tail.hidden=false;
     tail.innerHTML='<button class="n19-primary" type="button">Дальше · найди ошибку</button>';
     tail.querySelector('button').onclick=openProof;
   });
 };
 box.insertAdjacentHTML('beforeend','<div class="n19-choices n19-tools"><button class="quiet" type="button" data-restart>Повторить опыт</button><button class="quiet" type="button" data-proof-task>Сразу к проверке довода</button></div>');
 const proofLink=box.querySelector('[data-proof-task]');
 proofLink.onclick=()=>{openProof();proofLink.hidden=true;};
 box.querySelector('[data-restart]').onclick=()=>{start();proofLink.hidden=false;box.scrollIntoView({block:'start'});};
 box.querySelector('.n19-after').addEventListener('click',()=>{if(host.hidden)proofLink.hidden=true;});
 start();
}
(function(){
  // These experiments use different numbers from the six assessed tasks.
  function begin(host,question,predictions,run) {
    host.innerHTML = '<div class="n19a-start"><h3>'+question+'</h3><div class="n19-choices">'+
      predictions.map(p=>'<button type="button">'+p+'</button>').join('')+
      '</div></div><div class="n19a-scene"></div>';
    const start=host.querySelector('.n19a-start'),scene=host.querySelector('.n19a-scene');
    start.querySelectorAll('button').forEach((b,i)=>{
      b.onclick=()=>{
        start.remove();
        run(scene,i);
        const title=scene.querySelector('h3');
        title.tabIndex=-1;
        title.focus({preventScroll:true});
      };
    });
  }

  function quiz(root,task,labels,check,solution,done) {
    root.innerHTML='<form class="n19a-test"><h4>Теперь самостоятельно</h4><p>'+task+'</p><div class="n19-grid">'+
      labels.map(label=>'<label>'+label+'<input autocomplete="off" type="text" inputmode="numeric" maxlength="6"></label>').join('')+
      '</div><button class="n19-primary" type="submit">Проверить</button><div role="status"></div></form>';
    const form=root.querySelector('form'),fields=[...form.querySelectorAll('input')],msg=form.querySelector('[role=status]');
    form.onsubmit=event=>{
      event.preventDefault();
      const values=fields.map(f=>f.value.trim());
      const bad=values.findIndex(v=>!/^\d+$/.test(v));
      const error=bad>=0?[bad,'Впиши целое число цифрами.']:check(...values.map(Number));
      fields.forEach((f,i)=>f.setAttribute('aria-invalid',String(!!error&&error[0]===i)));
      msg.className=error?'n19-err':'n19-ok';
      if(error){
        msg.textContent=error[1];
        fields[error[0]].focus();
        fields[error[0]].select();
        return;
      }
      msg.textContent=solution;
      fields.forEach(f=>{f.readOnly=true;});
      form.querySelector('button').disabled=true;
      form.onsubmit=e=>e.preventDefault();
      done();
    };
  }

  labs.remainders=function(host,done){
    begin(host,'От 1 до 30 ищем числа, которые при делении на 4 дают остаток 3, а при делении на 5 — остаток 2. Сколько их?',
      ['Одно','Два','Три','Пока не знаю'],(scene,guess)=>{
      const candidates=[3,7,11,15,19,23,27],found=new Set();
      scene.innerHTML=`
        <h3>Какие отметки пройдут вторую проверку?</h3>
        <p>Начни с 3 и прибавляй по 4. У всех этих чисел при делении на 4 остаётся 3. Найди среди них <strong>все числа с остатком 2 при делении на 5</strong>.</p>
        <div class="n19a-ray" role="group" aria-label="Числовая прямая с шагом 4">
          ${candidates.map(n=>'<button type="button">'+n+'</button>').join('')}
        </div>
        <div class="n19-note" role="status">Нажми на число, чтобы проверить его.</div>
        <div class="n19a-explain"></div><div class="n19a-transfer"></div>`;
      const status=scene.querySelector('[role=status]'),explain=scene.querySelector('.n19a-explain');
      scene.querySelectorAll('.n19a-ray button').forEach((b,i)=>{
        const n=candidates[i],r=n%5,ok=r===2;
        b.onclick=()=>{
          if(ok)found.add(n);
          b.className=ok?'n19a-hit':'n19a-miss';
          b.setAttribute('aria-label',n+(ok?' подходит':' не подходит'));
          status.textContent=n+' = 5 · '+Math.floor(n/5)+' + '+r+'. '+(ok?
            'Подходит! Найдено чисел — '+found.size+'.':
            'Остаток '+r+', а нужен 2. '+(r===0?'Отступи на две отметки влево. Как изменится остаток?':r===1?'Сдвинься на одну отметку влево. Что изменится?':'Прибавляй по 4. Следи, как меняется остаток.'));
          if(found.size!==2||explain.childElementCount)return;
          explain.innerHTML=`<p class="n19-ok" role="status">${guess===1?'Прогноз верный!':'Проверка дала два числа.'} Подходят 7 и 27.</p>
            <h4>Почему между ними других нет?</h4>
            <p>Разность двух решений делится и на 4, и на 5. Самое маленькое общее кратное больше нуля равно 20. Меньший шаг невозможен.</p>
            <p>Прибавляя 20, мы сохраняем оба остатка. Из 7 вычесть 20 нельзя, если хотим остаться среди натуральных чисел.</p>
            <p class="n19-math">7, 27, 47, … &nbsp; n = 7 + 20t, &nbsp; t = 0, 1, 2, …</p>`;
          quiz(scene.querySelector('.n19a-transfer'),
            'При делении на 4 остаётся 1, при делении на 6 остаётся 3. Впиши два самых маленьких подходящих натуральных числа по возрастанию.',
            ['Первое число','Второе число'],(a,b)=>{
              if(a!==9)return [0,a>9&&a%4===1&&a%6===3?'Оба остатка верны, но есть число меньше. Начни с 1 и прибавляй по 4.':'Выпиши 1, 5, 9, 13, … У какого числа впервые останется 3 при делении на 6?'];
              if(b!==21)return [1,b===33?'33 подходит, но между 9 и 33 есть ещё одно решение. У 4 и 6 есть общий делитель. Найди их НОК.':b<=9?'Второе число должно быть больше первого.':'Шаг делится на 4 и на 6. Возьми наименьшее положительное общее кратное и прибавь его к 9.'];
            },'Верно! 9 и 21. Шаг равен НОК(4, 6) = 12. Произведение 4 · 6 тоже делится на оба числа, но с таким шагом мы пропустили бы каждое второе решение.',done);
        };
      });
    });
  };

  labs.digits=function(host,done){
    begin(host,'Сумма цифр двузначного числа равна 9. Может ли оно уменьшиться ровно на 45 при перестановке цифр?',
      ['Да','Нет','Пока не знаю'],(scene,guess)=>{
      let a=5,flipped=false;
      scene.innerHTML=`
        <h3>Поймай уменьшение на 45</h3>
        <p>Выбери цифру десятков. Цифра единиц дополнит её до 9. Поменяй цифры местами и сравни числа.</p>
        <div class="n19a-pick" role="group" aria-label="Цифра десятков">
          ${Array.from({length:9},(_,i)=>'<button type="button">'+(i+1)+'</button>').join('')}
        </div>
        <div class="n19a-tiles">
          <div>Десятки<strong></strong></div><div>Единицы<strong></strong></div>
        </div>
        <button class="n19-primary" type="button">Поменять местами</button>
        <div class="n19-note" role="status"></div>
        <div class="n19a-explain"></div><div class="n19a-transfer"></div>`;
      const picks=scene.querySelectorAll('.n19a-pick button'),tiles=scene.querySelectorAll('.n19a-tiles strong');
      const flip=scene.querySelector('.n19-primary'),status=scene.querySelector('[role=status]'),explain=scene.querySelector('.n19a-explain');
      function draw(){
        const b=9-a,first=10*a+b,last=10*b+a,diff=first-last;
        picks.forEach((p,i)=>p.setAttribute('aria-pressed',String(i+1===a)));
        tiles.forEach((tile,i)=>{
          const left=(i===0)!==flipped;
          tile.textContent=left?a:b;
          tile.className=left?'n19a-blue':'n19a-amber';
        });
        flip.textContent=flipped?'Вернуть цифры':'Поменять местами';
        if(!flipped){
          status.textContent='Исходное число '+first+'. Сумма цифр '+a+' + '+b+' = 9.';
          return;
        }
        status.textContent=(b===0?'Запись 09 означает 9. ':'')+
          (diff<0?first+' → '+last+'. Число выросло на '+(-diff)+'. Для уменьшения выбери десятки больше единиц.':
            first+' − '+last+' = '+diff+'. '+(diff===45?'Получилось!':diff<45?'Чтобы разница выросла, увеличь цифру десятков.':'Слишком много. Уменьши цифру десятков.'));
        if(diff!==45||explain.childElementCount)return;
        explain.innerHTML=`<p class="n19-ok" role="status">${guess===0?'Прогноз подтвердился.':'Такое число есть.'} Подходит 72, ведь 72 − 27 = 45.</p>
          <h4>Откуда берётся множитель 9?</h4>
          <p>Семёрка обозначала 70, а теперь обозначает 7. Потеряли 63. Двойка превратилась в 20, прибавилось 18. В итоге потеряли 63 − 18 = 45.</p>
          <p>Если цифры десятков и единиц обозначить через a и b, получим</p>
          <p class="n19-math">(10a + b) − (10b + a) = 9(a − b).</p>
          <p>Для уменьшения на 45 разность цифр должна быть 5. При сумме 9 это только 7 и 2 в таком порядке.</p>`;
        quiz(scene.querySelector('.n19a-transfer'),
          'Теперь сумма цифр равна 6. После перестановки число уменьшается на 18. Найди исходное число. А сколько всего двузначных чисел с суммой цифр 6, если забыть о перестановке?',
          ['Исходное число','Всего чисел с суммой 6'],(n,count)=>{
            if(n<10||n>99)return [0,'Нужно двузначное число. Первая цифра не может быть нулём.'];
            const x=Math.floor(n/10),y=n%10;
            if(x+y!==6)return [0,'Проверь сумму цифр. Она должна быть равна 6.'];
            if(x<y)return [0,'После перестановки число должно уменьшиться. Какая из цифр должна стоять первой?'];
            if(x-y!==2)return [0,'Раздели 18 на 9. Получится разность цифр. Сумма цифр равна 6.'];
            if(count!==6)return [1,count===5?'Ты учёл число 60? Ноль может стоять в разряде единиц.':count===7?'Запись 06 означает однозначное число 6. Начни перебор десятков с 1.':'Оставь только условие о сумме. Перебери цифру десятков от 1 до 6. Для каждой есть ровно одна цифра единиц.'];
          },'Верно! 42 − 24 = 18. Сумму цифр 6 имеют шесть чисел — 15, 24, 33, 42, 51 и 60.',done);
      }
      picks.forEach((p,i)=>{p.onclick=()=>{a=i+1;flipped=false;draw();};});
      flip.onclick=()=>{flipped=!flipped;draw();};
      draw();
    });
  };
})();
{
  // Both experiments ask for a prediction first. Only the new problem calls done().
  function guess(root, labels, start) {
    const row = root.querySelector('[data-predict]');
    labels.forEach((text, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = text;
      button.onclick = () => {
        row.textContent = 'Твой прогноз — ' + text.toLowerCase() + '.';
        start(index);
      };
      row.append(button);
    });
  }
  function report(el, text, good = false) {
    el.className = good ? 'n19-ok' : 'n19-err';
    el.textContent = text;
  }
  function readNatural(field) {
    const raw = field.value.trim();
    return /^\d+$/.test(raw) && Number.isSafeInteger(Number(raw)) ? Number(raw) : null;
  }

  labs.extremum = function(host, done) {
    host.innerHTML = `
      <h3>Перестрой прямоугольник</h3>
      <p>У прямоугольника 5 × 10 площадь 50 клеток. Увеличим высоту на 1, а ширину уменьшим на 1. Что будет с площадью?</p>
      <div class="n19-choices" data-predict></div>
      <div data-experiment></div>`;
    const el = key => host.querySelector('[data-' + key + ']');
    guess(host, ['Увеличится', 'Уменьшится', 'Не изменится'], prediction => {
      el('experiment').innerHTML = `
        <div class="n19b-rect">
          <div data-picture></div>
          <div>
            <div class="n19-math" data-area aria-live="polite"></div>
            <p data-effect></p>
            <div class="n19-choices">
              <button type="button" data-less>−1 к высоте</button>
              <button type="button" data-more>+1 к высоте</button>
            </div>
          </div>
        </div>
        <p>Сумма сторон равна 15. Высота не больше ширины. Собери прямоугольник наибольшей площади.</p>
        <button type="button" class="n19-primary" data-claim>Это максимум</button>
        <div role="status" data-check></div>
        <div data-follow></div>`;
      let x = 5;
      function change(delta) {
        const old = x;
        x += delta;
        const y = 15 - x;
        const cells = [];
        for (let r = 0; r < Math.max(old, x); r++) {
          for (let c = 0; c < Math.max(15 - old, y); c++) {
            const was = r < old && c < 15 - old, now = r < x && c < y;
            if (!was && !now) continue;
            const tone = was && now ? '#176650' : now ? '#2b6ab8' : '#fff3e2';
            cells.push(`<rect x="${c*20+1}" y="${(6-r)*20+1}" width="18" height="18" rx="2" fill="${tone}"${now?'':' stroke="#9e4219" stroke-dasharray="3 2"'}/>`);
          }
        }
        const lost = delta > 0 ? old : y - 1;
        const gain = delta > 0 ? y : x;
        el('picture').innerHTML = `<svg role="img" aria-label="Прямоугольник из ${x} рядов по ${y} клеток" viewBox="0 0 280 140">${cells.join('')}</svg>
          <p class="n19b-legend"><b>+ ${gain}</b> синих клеток &nbsp; <span>− ${lost}</span> по пунктиру</p>`;
        el('area').textContent = x + ' × ' + y + ' = ' + x*y;
        el('effect').textContent = 'Площадь ' + (gain > lost ? 'выросла' : 'уменьшилась') + ' на ' + Math.abs(gain-lost) + '.';
        el('less').disabled = x === 1;
        el('more').disabled = x === 7;
        el('check').replaceChildren();
        el('check').className = '';
      }
      el('less').onclick = () => change(-1);
      el('more').onclick = () => change(1);
      change(1);
      el('check').textContent = prediction === 0 ? 'Точно! Из 50 получилось 54.' : 'Сняли столбец из 5 клеток, добавили ряд из 9. Выиграли 4 клетки.';
      el('claim').onclick = () => {
        if (x !== 7) {
          report(el('check'), 'Попробуй ещё +1 к высоте. Уберёшь ' + x + ' кл., а добавишь ' + (14 - x) + ' кл.');
          return;
        }
        el('claim').hidden = true;
        el('less').parentElement.hidden = true;
        report(el('check'), 'Получилось 56 клеток. Пример есть. Почему больше нельзя?', true);
        el('follow').innerHTML = `
          <p>Пусть высота x, а ширина y. Убираем x клеток справа и добавляем сверху y − 1. Выигрыш равен <b>y − x − 1</b>. Пока разность сторон больше 1, площадь растёт. При сумме 15 самая близкая пара — 7 и 8.</p>
          <details><summary>Как получить оценку формулой?</summary>
            <p>4xy = (x + y)² − (y − x)². При нечётной сумме 15 разность тоже нечётна. Значит, 4xy ≤ 225 − 1 = 224 и xy ≤ 56.</p>
          </details>
          <h4>А если квадрат запрещён?</h4>
          <p>Сумма двух <b>разных</b> положительных целых сторон равна 16. Найди наибольшую площадь.</p>
          <form data-new>
            <div class="n19-grid">
              <label>Меньшая сторона<input type="text" inputmode="numeric" maxlength="6" data-side></label>
              <label>Площадь<input type="text" inputmode="numeric" maxlength="6" data-product></label>
            </div>
            <button type="submit" class="n19-primary">Проверить</button>
          </form>
          <div role="status" data-result></div>`;
        el('side').focus();
        el('new').onsubmit = event => {
          event.preventDefault();
          const side = readNatural(el('side')), area = readNatural(el('product'));
          const issue = message => report(el('result'), message);
          if (!side || !area) return issue('Укажи оба положительных целых числа.');
          if (side === 8 || area === 64) return issue('У квадрата 8 × 8 стороны равны. Увеличь одну сторону на 1, а другую уменьши на 1.');
          if (side > 8) return issue('Нужна меньшая сторона. Вычти свою длину из 16 и сравни обе стороны.');
          if (side*(16-side) !== area) return issue('Вторая сторона равна ' + (16-side) + '. Проверь произведение сторон.');
          if (side < 7) return issue('Такая площадь возможна. Сблизь стороны на один шаг и проверь, выросла ли она.');
          report(el('result'), 'Да! При сумме 16 разность сторон чётная. Ноль запрещён, поэтому самая маленькая разность равна 2. Пара 7 и 9 даёт максимум 63.', true);
          el('new').hidden = true;
          done();
        };
      };
    });
  };

  labs.counterexample = function(host, done) {
    host.innerHTML = `
      <h3>Один пример для двух вопросов?</h3>
      <p>«При любом натуральном n число <b>n² + n + 7</b> простое». Ищем первое n, при котором число составное, и первое n, при котором оно делится на 7. Начинаем с 1.</p>
      <p>Совпадут ли эти два значения n?</p>
      <div class="n19-choices" data-predict></div>
      <div data-experiment></div>`;
    const el = key => host.querySelector('[data-' + key + ']');
    guess(host, ['Совпадут', 'Будут разными'], prediction => {
      el('experiment').innerHTML = `
        <p>Нажимай на числа. Найди составное значение и отдельно проверь делимость на 7.</p>
        <div class="n19b-cards" data-cards></div>
        <div class="n19-note" data-info aria-live="polite">Выбери n, чтобы увидеть расчёт.</div>
        <form data-check>
          <div class="n19-grid">
            <label>Первое n для составного числа<input inputmode="numeric" maxlength="6" data-a></label>
            <label>Первое n для кратного 7<input inputmode="numeric" maxlength="6" data-b></label>
          </div>
          <button type="submit" class="n19-primary">Проверить пару</button>
        </form>
        <div role="status" data-report></div>
        <div data-follow></div>`;
      const explored = new Set();
      for (let n=1; n<=7; n++) {
        const card = document.createElement('button');
        card.type = 'button';
        card.innerHTML = `<span>n = ${n}</span><b>?</b>`;
        card.onclick = () => {
          explored.add(n);
          const val = n*(n+1)+7;
          let d = 2;
          while (d*d <= val && val % d !== 0) d++;
          const composite = d*d <= val;
          const state = val%7 === 0 ? 'делится на 7' : 'остаток ' + val%7;
          const factor = composite ? `${val} = ${d} × ${val/d}` : `${val} — простое число`;
          for (const other of el('cards').children) other.setAttribute('aria-pressed',String(other===card));
          card.querySelector('b').textContent = val;
          card.className = val%7 === 0 ? 'n19b-multiple' : composite ? 'n19b-composite' : '';
          el('info').innerHTML = `<b>${n} × ${n+1} + 7 = ${val}</b><br>${factor}. При делении на 7 получаем остаток ${val%7}.`;
          card.setAttribute('aria-label', 'n = ' + n + ', ' + factor + ', ' + state);
        };
        el('cards').append(card);
      }
      el('check').onsubmit = event => {
        event.preventDefault();
        const a = readNatural(el('a')), b = readNatural(el('b'));
        const issue = text => report(el('report'), text);
        if (!explored.size) return issue('Сначала открой хотя бы одну карточку и проверь вычисление.');
        if (!a || !b) return issue('Заполни оба поля. Впиши номера n, начиная с 1.');
        if (a===9 || b===49) return issue('Ты указал значение выражения. Впиши n, при котором оно получилось.');
        if (a!==1) return issue('Проверь самое первое n. Есть ли у полученного числа делитель между единицей и самим числом?');
        if (b===1) return issue('9 = 3 × 3. Составное число вполне может не делиться на 7. Ищи нулевой остаток.');
        if (b!==6) return issue('Запиши n(n + 1) + 7. Какое n первым даст соседнюю пару с семёркой?');
        el('check').hidden = true;
        report(el('report'), (prediction === 1 ? 'Прогноз подтвердился. ' : 'Ответы оказались разными. ') + 'При n = 1 получаем 9 = 3 × 3. Этого уже хватает, чтобы опровергнуть утверждение о простоте.',true);
        el('follow').innerHTML = `
          <p>При n = 6 получаем 6 × 7 + 7 = 49. Раньше в произведении n(n + 1) оба множителя лежат от 1 до 6. Ни один не делится на 7. Поскольку 7 — простое число, произведение тоже не делится на 7.</p>
          <h4>Проверь на другом числе</h4>
          <p>Теперь дано <b>n² + n + 19</b>. При n = 1 получаем 21. Найди первое натуральное n, при котором выражение делится на 19.</p>
          <form data-new>
            <label>Первое n<input inputmode="numeric" maxlength="6" data-n></label>
            <button type="submit" class="n19-primary">Проверить</button>
          </form>
          <div role="status" data-result></div>
          <div data-why></div>`;
        el('n').focus();
        el('new').onsubmit = e => {
          e.preventDefault();
          const n = readNatural(el('n'));
          if (n !== 18) {
            report(el('result'), n === 1 ? '21 составное, но при делении на 19 остаётся 2.' : n === 19 ? 'Подходит. Проверь ещё предыдущее n.' : 'Добавление 19 сохраняет остаток. Когда один из соседей n и n + 1 впервые станет равен 19?');
            return;
          }
          el('new').hidden = true;
          report(el('result'), 'При n = 18 получаем 18 × 19 + 19 = 19² = 361. Почему меньшее n не подойдёт?',true);
          el('why').innerHTML = `<div class="n19-choices">
            <button type="button" data-wrong>При n &lt; 18 произведение n(n + 1) меньше 19</button>
            <button type="button" data-right>19 простое, и при 1 ≤ n &lt; 18 ни один из двух множителей не делится на 19</button>
          </div><div role="status" data-feedback></div>`;
          el('wrong').onclick = () => report(el('feedback'), 'Проверь n = 5. Произведение 5 × 6 уже больше 19. Сравни с 19 каждый множитель отдельно.');
          el('right').onclick = () => {
            el('right').parentElement.hidden = true;
            report(el('feedback'), 'Именно! Для делимости произведения на простое число нужен хотя бы один кратный ему множитель. Все меньшие n исключены.',true);
            done();
          };
        };
      };
    });
  };
}
labs.invariant = function (host, done) {
  const fresh = () => ({values:[1,2,3,4,5], sums:[15], selected:-1, line:'', first:''});
  const boards = [fresh(), fresh()];
  let prediction, proved = false, finished = false, reasonErrors=0, misses=0;
  host.innerHTML = `
    <h3>Две доски. Два разных финала?</h3>
    <p data-old-rule>На каждой доске числа от 1 до 5. Выбери два числа и замени их одним по правилу <b>a + b − 2</b>. Продолжай, пока не останется одно число.</p>
    <div data-predict><p><b>Можно ли получить разные ответы, меняя порядок ходов?</b></p>
      <div class="n19-choices"><button type="button">Да</button><button type="button">Нет</button><button type="button">Хочу проверить</button></div>
    </div>
    <div data-game hidden>
      <p>На второй доске попробуй другую первую пару. Повторное нажатие отменяет выбор.</p>
      <div class="n19-grid"><div class="n19c-board"></div><div class="n19c-board"></div></div>
      <div data-compare aria-live="polite"></div>
    </div>
    <div data-reason hidden>
      <h4>Как убедиться, что учтены все порядки ходов?</h4>
      <div class="n19-choices">
        <button type="button">Мы получили 7 дважды</button>
        <button type="button">За любой ход сумма уменьшается на 2, а записей становится на одну меньше</button>
        <button type="button">На обеих досках было пять чисел</button>
      </div>
      <p role="status"></p>
    </div>
    <div data-transfer hidden>
      <details data-example><summary>Вспомнить опыт с досками</summary><div class="n19-ok"><b>Почему всегда 7?</b> Убираем a + b и возвращаем a + b − 2. Сумма теряет 2, а записей становится на одну меньше. Пока записей хотя бы две, ход возможен. За четыре хода останется одно число, равное всей сумме.<p class="n19-math">15 − 4 · 2 = 7</p></div>
      <details><summary>Что же здесь неизменно?</summary><p>Пусть S — сумма, m — число записей. Величина S − 2m не меняется, ведь S и 2m одновременно уменьшаются на 2. Это и есть инвариант.</p></details></details>
      <h4>Теперь без доски</h4><p class="caption">Если понадобится помощь, раскрой разбор опыта выше.</p>
      <p>Записаны числа от 1 до 6. Теперь пара превращается в <b>a + b − 3</b>. Разрешены любые целые результаты хода. Какое число останется?</p>
      <div class="n19-choices"><input type="text" inputmode="numeric" aria-label="Последнее число" size="5" maxlength="12"><button class="n19-primary" type="button">Проверить</button></div>
      <p role="status"></p>
    </div>`;
  const el = selector => host.querySelector(selector);
  const panels = host.querySelectorAll('.n19c-board');
  const compare = el('[data-compare]'), reason = el('[data-reason]'), transfer = el('[data-transfer]');
  function paint(k) {
    const b = boards[k], panel = panels[k], last = b.values.length === 1;
    const chips = b.values.map((v,i) => last ? `<strong class="n19c-final">${v}</strong>` :
      `<button type="button" aria-pressed="${i===b.selected}" aria-label="Доска ${k+1}, число ${v}, позиция ${i+1}">${v}</button>`).join('');
    panel.innerHTML = `
      <div class="n19c-top"><b>Доска ${k+1}</b><button type="button" aria-label="Начать заново на доске ${k+1}">Заново</button></div>
      <div class="n19c-chips">${chips}</div>
      <div aria-live="polite">
        <div>${last?'Осталось одно число':b.selected>=0?'Выбери второе число':b.line || 'Выбери пару'}</div>
        <div>Ходов сделано <b>${b.sums.length-1}</b></div>
        <div>Сумма <b>${b.sums.join(' → ')}</b></div>
      </div>`;
    panel.querySelector('.n19c-top button').onclick = () => {
      boards[k] = fresh();
      paint(k);
      panel.querySelector('.n19c-chips button').focus();
    };
    panel.querySelectorAll('.n19c-chips button').forEach((btn, i) => {
      btn.onclick = () => {
        if (b.selected < 0 || b.selected === i) b.selected = b.selected === i ? -1 : i;
        else {
          const a = b.values[b.selected], d = b.values[i], v = a+d-2;
          if (!b.first) b.first = [a,d].sort((x,y)=>x-y).join(',');
          b.line = `${a} + ${d} − 2 = ${v}`;
          b.values = b.values.filter((_,j)=>j!==i && j!==b.selected).concat(v);
          b.sums.push(b.values.reduce((x,y)=>x+y,0));
          b.selected = -1;
        }
        paint(k);
        const buttons = panel.querySelectorAll('.n19c-chips button');
        const next = buttons[Math.min(buttons.length-1,i)] || panels[1-k].querySelector('.n19c-chips button') || el('[data-reason] button');
        if (next && !proved) next.focus({preventScroll:true});
      };
    });
    const both = boards.every(s=>s.values.length===1);
    compare.textContent = !both ? '' : (prediction===1?'В двух опытах результаты совпали. ':'На обеих досках получилось 7. ')+
      (boards[0].first===boards[1].first?'Первые пары совпали. Попробуй на одной доске начать иначе.':'Даже первые пары были разными.');
    reason.hidden = !both || proved;
  }
  host.querySelectorAll('[data-predict] button').forEach((btn,i)=>{
    btn.onclick = () => {
      prediction = i;
      el('[data-predict]').hidden = true;
      el('[data-game]').hidden = false;
      paint(0); paint(1);
      panels[0].querySelector('.n19c-chips button').focus({preventScroll:true});
    };
  });
  reason.querySelectorAll('button').forEach((btn,i)=>{
    btn.onclick = () => {
      if (i!==1) {
        const status = reason.querySelector('[role=status]');
        status.className='n19-err';
        reasonErrors++;
        if(reasonErrors>=2){
          status.textContent=reasonErrors===2?'До хода в сумме было a + b, после него осталось a + b − 2. Зависит ли потеря от выбора пары?':'У каждой пары потеря ровно 2. Пять записей переходят в четыре, три, две и одну. Какой довод использует оба факта?';
          return;
        }
        status.textContent = i===0 ? 'Проверили два порядка, а как исключить иной исход при третьем? Сравни изменения сумм.' :
          'Пять записей определяют число ходов. Что происходит с суммой, когда заменяем любую пару?';
        return;
      }
      proved=true;
      el('[data-game]').hidden=true;
      el('[data-old-rule]').hidden=true;
      reason.hidden=true;
      transfer.hidden=false;
      transfer.querySelector('input').focus();
    };
  });
  const input = transfer.querySelector('input'), check = transfer.querySelector('button');
  check.onclick = () => {
    const value = input.value.trim(), status = transfer.querySelector('[role=status]');
    const canonical=root.Profile19Coach?.integer(value)??(/^[-+]?\d+$/.test(value)?value:null);
    const number=canonical===null?NaN:Number(canonical);
    input.setAttribute('aria-invalid',String(number!==6));
    status.className = number===6?'n19-ok':'n19-err';
    if (number!==6) {
      if(!Number.isFinite(number)){
        status.textContent=value?'Введи целое число или точную дробь с целым значением.':'Введи ответ. Пустое поле не считается ошибкой.';
        return;
      }
      misses++;
      if(misses>=2){
        status.textContent=misses===2?'Записи исчезают по одной. Проследи путь 6 → 5 → 4 → 3 → 2 → 1. Сколько стрелок и сколько раз вычитаем 3?':'Сумма в начале равна 1 + 2 + 3 + 4 + 5 + 6 = 21. После пяти ходов останется 21 − 5 · 3. Вычисли это число.';
        return;
      }
      status.textContent = number===3 ?
        'Из шести записей должна остаться одна. Сколько ходов нужно для этого?' : number===11 ?
        'При потере 2 за ход получилось бы 11. Проверь новое правило, теперь за ход теряем 3.' :
        'Сложи числа от 1 до 6. Вычитай по 3 за каждый ход, пока из шести записей не останется одна.';
      return;
    }
    status.textContent='Верно! Сумма 21 за пять ходов уменьшается на 5 · 3. Остаётся 6 при любом выборе пар.';
    input.readOnly = true;
    check.disabled = true;
    if (!finished) { finished=true; done(); }
  };
  input.onkeydown = e => { if(e.key==='Enter'){e.preventDefault();check.click();} };
};

labs.diophantine = function (host, done) {
  const numbers = [18,20,21];
  const pairs = [];
  for (const n of numbers) {
    for(let d=1;d*d<n;d++) if(n%d===0) pairs.push({n,d,e:n/d});
  }
  const seen = new Set();
  const dec = x => String(x).replace('.',',');
  let prediction, finished=false;
  host.innerHTML = `
    <h3>Какие из чисел 18, 20 и 21 получатся?</h3>
    <p>Ищем разность <b>u² − v²</b>, где u и v — положительные целые числа и u &gt; v.</p>
    <div data-predict><p>Как думаешь, сколько из трёх чисел можно так получить?</p>
      <div class="n19-choices">${[0,1,2,3].map(k=>`<button type="button">${k}</button>`).join('')}</div>
    </div>
    <div data-work hidden>
      <p><b>(u − v) · (u + v)</b> даёт нужное число. Первый множитель меньше второго. Нажимай на пары и смотри, где проходит середина полоски.</p>
      ${numbers.map(n=>`<div class="n19c-row"><b>${n}</b><div class="n19c-chips">${pairs.map(({n:target,d,e},i)=>n===target?`<button type="button" data-pair="${i}" aria-pressed="false">${d} · ${e}</button>`:'').join('')}</div></div>`).join('')}
      <div class="n19c-draw" aria-live="polite"></div>
      <p data-result role="status"></p>
    </div>
    <div data-error hidden>
      <h4>Поймай ошибку</h4>
      <p>«Число 2026 чётное, значит, оно не может быть разностью квадратов». Какое из проверенных чисел опровергает такой довод?</p>
      <div class="n19-choices">${numbers.map(n=>`<button type="button">${n}</button>`).join('')}</div>
      <p role="status"></p>
    </div>
    <div data-proof hidden>
      <p class="n19-ok">Именно! 20 чётно, но 6² − 4² = 20. Одной чётности числа мало.</p>
      <h4>А что с 2026?</h4>
      <p>У множителей u − v и u + v одинаковая чётность, ведь они отличаются на 2v. Их произведение чётное. Два нечётных дают нечётное число, поэтому оба множителя чётные. Какой вывод решает задачу?</p>
      <div class="n19-choices">
        <button type="button">Достаточно разложения 2 · 1013</button>
        <button type="button">Произведение делится на 4, но 2026 = 4 · 506 + 2</button>
        <button type="button">Оба множителя обязательно кратны 4</button>
      </div>
      <p role="status"></p>
    </div>`;
  const el = s=>host.querySelector(s);
  const work=el('[data-work]'), error=el('[data-error]'), proof=el('[data-proof]');
  const choices=work.querySelectorAll('[data-pair]');
  host.querySelectorAll('[data-predict] button').forEach((btn,i)=>{
    btn.onclick=()=>{
      prediction=i;
      el('[data-predict]').hidden=true;
      work.hidden=false;
      choices[0].focus({preventScroll:true});
    };
  });
  choices.forEach((btn,i)=>{
    btn.onclick=()=>{
      const {n,d,e}=pairs[i], u=(d+e)/2, v=(e-d)/2, ok=Number.isInteger(u);
      seen.add(i);
      choices.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
      btn.textContent=`${d} · ${e} ${ok?'✓':'✕'}`;
      btn.setAttribute('aria-label',`${d} на ${e}, ${ok?'подходит':'не подходит'}`);
      const w=440/(d+e);
      const tiles=Array.from({length:d+e},(_,j)=>`<rect x="${j*w+1}" y="7" width="${w-2}" height="38" rx="3" fill="${j<d?'#215584':'#097461'}"/>`).join('');
      el('.n19c-draw').innerHTML=`
        <div class="n19c-legend"><b>u − v = ${d}</b><b>u + v = ${e}</b></div>
        <p>Общая длина равна 2u. Разность длин равна 2v.</p>
        <svg viewBox="0 0 440 54" role="img" aria-label="Из ${d} и ${e} клеток сложили полосу. Середина ${ok?'между клетками':'разрезает клетку пополам'}">${tiles}
          <path d="M220 0V54" stroke="white" stroke-width="7"/><path d="M220 0V54" stroke="#ad3818" stroke-width="4" stroke-dasharray="6 3"/>
        </svg>
        <div class="n19c-legend"><span>u = (${e} + ${d}) / 2 = ${dec(u)}</span><span>v = (${e} − ${d}) / 2 = ${dec(v)}</span></div>
        <p class="${ok?'n19-ok':'n19-err'}">${ok?`Середина между клетками. Подходит! ${u}² − ${v}² = ${n}.`:'Середина разрезает клетку. При разной чётности множителей целые числа не получатся.'}</p>`;
      el('[data-result]').textContent=seen.size<pairs.length?`Проверено пар — ${seen.size} из ${pairs.length}. Выбери ещё одну пару без отметки.`:
        (prediction===2?'Прогноз подтвердился. ':'Подходят два числа. ')+'Для 18 нет решений, для 20 — одно, для 21 — два. Перебраны все пары положительных множителей, у которых первый меньше второго.';
      if(seen.size===pairs.length && proof.hidden) error.hidden=false;
    };
  });
  error.querySelectorAll('button').forEach((btn,i)=>{
    btn.onclick=()=>{
      if(numbers[i]===20){
        error.hidden=true;
        proof.hidden=false;
        proof.querySelector('button').focus({preventScroll:true});
        return;
      }
      const status=error.querySelector('[role=status]');
      status.className='n19-err';
      status.textContent=i===0?'У 18 решений нет. Нужно чётное число, для которого решение есть.':'21 нечётно. В рассуждении речь идёт о чётных числах.';
    };
  });
  proof.querySelectorAll('button').forEach((btn,i)=>{
    btn.onclick=()=>{
      const status=proof.querySelector('[role=status]');
      status.className=i===1?'n19-ok':'n19-err';
      if(i!==1){
        status.textContent=i===0?'Множители 2 и 1013 имеют разную чётность. Сможешь ли ты найти целое u?':
          'Вспомни пару 2 и 10 для числа 20. Оба множителя чётные. Что делится на 4 при умножении двух чётных чисел?';
        return;
      }
      status.textContent='Верно! Два чётных множителя дают (2a) · (2b) = 4ab. Число 2026 при делении на 4 даёт остаток 2. Значит, решений нет.';
      proof.querySelectorAll('button').forEach(b=>{b.disabled=true;});
      if(!finished){finished=true;done();}
    };
  });
};
// The existing bank, identifiers, answers and all saved drafts stay unchanged.
function independent(task) {
 const key=task.meta.family;
 const labels=key==='invariant'?['Наименьшее возможное последнее число','Сколько разных результатов возможно?']:null;
 const prompt=key==='diophantine'?task.prompt.split(' В доказательстве')[0]+' Обоснуйте полноту ответа.':task.prompt;
 return {...task,prompt,final:labels?task.final.map((field,i)=>({...field,label:labels[i]})):task.final,
  proof:{...task.proof,prompt:'Запишите свой способ решения. Почему он учитывает все случаи из условия?'}};
}
function hint(task,i){
 if(!task.meta)return;
 const {family,m,r,s,B,c,n,q,N,S}=task.meta;
 switch(family){
 case 'remainders': return [
  `Выпиши ${r}, ${r+m}, ${r+2*m}, … Каждая прибавка ${m} сдвигает остаток при делении на ${m+1} на 1 назад по кругу. Сколько прибавок нужно до остатка ${s}? Первому числу соответствует k = 0.`,
  `Начни с ${r} и прибавь ${m} столько раз, сколько показывает найденное k.`,
  `Шаг должен делиться и на ${m}, и на ${m+1}. Найди их наименьшее общее кратное.`][i];
 case 'digits':return [
  `Пусть a — десятки, b — единицы. Раскрой скобки в 10a + b − (10b + a). На сколько нужно разделить уменьшение числа, чтобы получить a − b?`,
  'При сложении суммы и разности цифр единицы сокращаются. Получится удвоенная цифра десятков.',
  `Десятки начинаются с 1. Вычти пробную цифру из ${s}. Если вышло больше 9, увеличь десятки.`][i];
 case 'extremum':return [
   `Сумма ${S} — ${S%2?'нечётная':'чётная'}. Проверь, можно ли разделить её поровну на два целых слагаемых. Если нельзя, возьми ближайшие целые.`,
   `Вычти найденную разность из ${S}. Получится удвоенное меньшее число.`,
   `Из ${S} вычти меньшее число, затем перемножь оба слагаемых.`][i];
 case 'counterexample':return [
   `Подбирай n так, чтобы соседнее n + 1 впервые стало кратным ${q}. Отсчёт начинается с n = 1.`,
   `Удобно вычислить n · (n + 1) + ${q}. Подставь найденное n вместо обеих букв.`,
   'Полученное значение — квадрат простого числа. Какое число надо умножить само на себя?'][i];
 case 'invariant':return [
   `Убрали a + b и вернули a + b − ${c}. Сравни эти суммы. Спрашивается, на сколько сумма уменьшилась.`,
   `Сейчас записей ${n}. После первого хода их ${n-1}. Нужно оставить одну запись. На последнем шаге из двух чисел получается одно.`,
   `Сложи ряд 1, 2, …, ${n} с таким же рядом в обратном порядке. В каждом столбце получится ${n+1}. Раздели общую сумму пополам.`][i];
 case 'diophantine':return [
   `Запиши ${N} как произведение двух нечётных чисел. Какой самый маленький положительный множитель возможен?`,
   `Из большей величины u + v вычти меньшую u − v. Разность равна 2v.`,
   `Ищи делители d, начиная с 1, пока d² меньше ${N}. Обратную пару не считай. В этом примере оба множителя каждой пары нечётные.`][i];
 }
}
function guidedError(task,i,value,misses=1){
 if(misses>=2){
   const {family,m,r,s,c,n,q,N,S}=task.meta;
   const scaffold={
    remainders:['Выпиши над первыми числами ряда их остатки. Над первым стоит '+r+', дальше уменьшай остаток на 1, после нуля ставь '+m+'. Сколько переходов до '+s+'?', 'Подставь своё k в выражение '+r+' + '+m+' · k. Ответ здесь — само число.', 'Соседние целые взаимно просты. Вычисли '+m+' · '+(m+1)+'.'],
    digits:['В выражении 10a + b − 10b − a собери 9a и −9b. Уменьшение равно 9(a − b).','Запиши два равенства одно под другим. Их сумма даёт 2a = '+s+' + (a − b). Нужна цифра a.','Перечисли все целые a от max(1, '+s+' − 9) до min(9, '+s+'). Какое из этих чисел наименьшее?'],
    extremum:['Сравни две ближайшие половины числа '+S+'. У равных слагаемых разность 0, у соседних 1.','Используй 2x = '+S+' − (y − x). Не забудь разделить на 2.','Подставь меньшее слагаемое x в x · ('+S+' − x).'],
    counterexample:['У двух соседей первый шанс попасть в кратное '+q+' возникает, когда n + 1 = '+q+'.','Получится ('+q+' − 1) · '+q+' + '+q+'. Вынеси общий множитель.','Проверь, чему равно '+q+' · '+q+'. Какой простой делитель повторяется?'],
    invariant:['Подставь пару 2 и 5. Вместо 7 в сумме будет 7 − '+c+'. Какова потеря?','Пройди от '+n+' до 1 с шагом −1. Считай переходы, начиная с нуля.','Перемножь '+n+' и '+(n+1)+'. В таком подсчёте каждое число встретилось дважды.'],
    diophantine:['Проверь пару множителей 1 и '+N+'. Который можно взять за u − v, если v > 0?', 'Если u + v = '+N+' и u − v = 1, то 2v = '+N+' − 1.','Проверь по порядку все d от 1 до '+Math.floor(Math.sqrt(N))+'. Выпиши пары d и '+N+' / d с целым вторым множителем, большим d.']
   }[family]?.[i];
   if(scaffold)return (misses===2?'Ещё один шаг. ':'Сверь вычисление. '+hint(task,i)+' ')+scaffold;
 }
 const {family,m,r,s}=task.meta;
 const x=Number(value.trim().replace(',','.'));
 if(family==='remainders'&&i===0&&Number.isSafeInteger(x)&&x>=0&&x<=10000){
   if(x>m)return `Ищем остаток k при делении на ${m+1}. Он должен быть от 0 до ${m}. Возможно, ты ввёл само число n.`;
   const candidate=r+m*x;
   return `При k = ${x} число n = ${candidate}. Оно даёт остаток ${candidate%(m+1)} при делении на ${m+1}, а нужен ${s}. `+hint(task,i);
 }
 return hint(task,i);
}
function finalError(task,idx){
 const {family,m,s,B,q,n,N,S}=task.meta;
 return ({
  remainders:[`Проверь оба остатка и убедись, что меньшего подходящего числа нет.`,`Учитывай и первое число. Проверь последнюю отметку до ${B} включительно.`],
  digits:['Поменяй цифры ответа местами и проверь, уменьшилось ли число на указанную величину.',`Теперь нужна только сумма ${s}. Ноль в единицах разрешён, а в десятках нет.`],
  extremum:['Сверь произведение со своей парой. Докажи, что большей площади быть не может.',`Проверь, что меньшее слагаемое не превосходит половины ${S}.`,`Сумма двух слагаемых должна равняться ${S}.`],
  counterexample:[`Требуется первое n именно для делимости на ${q}. Одной составности недостаточно.`,'Во втором поле нужно значение выражения при выбранном n. Проверь подстановку.'],
  invariant:[`Проверь, сколько раз выполняется операция, если в начале ${n} записей, а в конце одна.`,'Сосчитай разные конечные числа. Разные ходы могут привести к одному числу.'],
  diophantine:['Проверь, нет ли повторов и пропущенных пар. Должно выполняться u > v > 0.',`Сравни значения v во всех найденных парах для ${N}.`,`Проверь по своему v, что u² − v² равно ${N}.`]
 })[family]?.[idx];
}
root.ProfileNumbersDiscovery={has,title,decorateMap,session,independent,hint,guidedError,finalError};
})(globalThis);
