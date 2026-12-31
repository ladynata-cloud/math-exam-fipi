/* The atlas and the question bank already own the canonical lesson ids. */
window.SimChapter=function (cfg,demo,records) {
  'use strict';
  const units=cfg.simUnits, unit=cfg.unit;
  const sections=[
    [63,65,'Определение','Что меняется при увеличении?',640,656],
    [66,68,'Признаки','Как доказать подобие?',657,671],
    [69,73,'Применение','Как измерить недоступное?',672,696],
    [74,75,'Тригонометрия','Что можно узнать по углу?',697,709]
  ];
  const names=['Пропорции','Порядок вершин','Отношение площадей','Два угла','Угол между сторонами','Три стороны',
    'Средняя линия','Четыре центра','Высота и проекции','Построение','Измерения на местности','Синус, косинус, тангенс','Углы 30°, 45°, 60°'];
  const pointName=n=>names[n-63];
  const section=n=>sections.findIndex(([a,b])=>a<=n&&n<=b);
  const unitFor=n=>units.find(u=>u.points.includes(n));
  const board=demo&&new URLSearchParams(location.search).get('board')==='1';
  const file=id=>id+'.html'+(board?'?demo=1&board=1':demo?'?demo=1':'');
  const first=unit.points[0], last=unit.points[unit.points.length-1];
  const link=(n,mode='p')=>file(unitFor(n).id)+'#'+mode+n;
  const mapFile=mode=>file(units[0].id)+'#'+mode;
  const range=(a,b,fn)=>Array.from({length:b-a+1},(_,i)=>fn(i+a)).join('');
  const numbers=(label,html)=>'<details><summary>'+label+'</summary><div class="sm-numbers">'+html+'</div></details>';
  function book(key,text,part=1){
    const dir='../textbook/'+(location.protocol==='file:'?'index.html':'');
    return '<a target="_blank" rel="noopener" href="'+dir+'#atanasyan-7-9-'+key+'-part-'+part+'">'+text+'</a>';
  }
  const exercises=(a,b)=>cfg.simCards.filter(([n])=>n>=a&&n<=b).map(([n,p,s])=>book('main-'+n,n+s,p)).join('');
  const library=()=>`<section class="sm-library"><h3>Задачник к главе VIII</h3>
    <p>Учебник откроется в соседней вкладке со своим журналом. Твой чертёж останется здесь.</p>
    ${numbers('Теория · 13 пунктов',range(63,75,n=>book('theory-'+n,'п. '+n)))}
    ${numbers('Самопроверка · 18 вопросов',range(1,18,n=>book('selfcheck-chapter-8-'+n,'Вопрос '+n)))}
    ${sections.map(([, ,title,,a,b],i)=>numbers('§ '+(i+1)+' · '+title+' · № '+a+'–'+b,exercises(a,b))).join('')}
    ${numbers('Дополнительные задачи · № 710–736',exercises(710,736))}</section>`;
  function tabs(){
    const [a,b]=sections[section(first)];
    return `<nav class="sm-points" aria-label="Пункты параграфа">${range(a,b,n=>
      `<a data-sm-point="${n}" aria-label="${n} · ${pointName(n)}" href="${link(n)}"><b>${n}</b><span>${pointName(n)}</span></a>`)}</nav>`;
  }
  function progress(unitsById){
    const count=units.filter(u=>unitsById[u.id]?.independent>0).length;
    const links=units.map(u=>{
      const state=unitsById[u.id];
      const parts=[];
      if(state?.research?.observation?.trim())parts.push('есть наблюдение');
      if(state?.proof)parts.push('собрано доказательство');
      if(state?.guided)parts.push('решено с опорой');
      if(state?.independent)parts.push('решено самостоятельно');
      if(state?.written?.trim())parts.push('есть запись');
      return `<a href="${file(u.id)}"><span>${u.title}</span><small>${parts.join(', ')||'без записей'} →</small></a>`;
    }).join('');
    return `<details class="sm-resume"><summary>Продолжить урок · самостоятельно решено в ${count} из 7 уроков</summary><p>Этапы курса в этом браузере. В задаче на перенос и в финале ведутся отдельные записи.</p>${links}</details>`;
  }
  function pointRow(n){
    const pair=demo?[]:SimRecords.summary(records,n);
    const badge=i=>{
      const r=pair[i];
      if(!r)return '';
      if(r.warning)return ' · проверь запись';
      if(!r.solved)return r.draft?' · черновик':'';
      if(!r.first)return r.helped?' · с помощью':' · после ошибки';
      return i&&!r.spaced?' · проба':' ✓';
    };
    const due=!demo&&pair[0].done&&SimRecords.due(pair[0].done)<=Date.now()&&!pair[1].solved;
    return `<div class="sm-point-row"><a href="${link(n)}" class="sm-topic"><b>${n}</b>${pointName(n)}</a>
      <div><a href="${link(n,'practice')}" aria-label="Задача к пункту ${n}${badge(0)}">Задача${badge(0)}</a>
      <a href="${link(n,'repeat')}" aria-label="Повтор пункта ${n}${badge(1)}">${due?'Пора повторить':'Повтор'}${badge(1)}</a></div></div>`;
  }
  function map(journal){
    return `<div class="sm-intro">
      <div><p class="sm-tag">Атанасян · 8 класс · глава VIII</p>
      <h2 tabindex="-1">Подобные треугольники</h2>
      <p>Как измерить расстояние до маяка с берега? Найди его по трём длинам на суше.</p>
      <div class="sm-starts"><a class="button primary" href="#final">К маяку →</a>
        <a href="${link(63)}">Сначала опыт со шнурами</a></div></div>
      <a href="#final" class="sm-invite">${SimLighthouse.preview()}<span>Маяк за проливом <b>Измерить →</b></span></a>
      </div>
      ${demo?'':progress(journal.all().units)}
      <div class="sm-grid">${sections.map(([a,b,title,question],j)=>
        `<section><p class="sm-tag">§ ${j+1} · ${title}</p><h3>${question}</h3>${range(a,b,pointRow)}${j===1?'<a class="sm-pair-link" href="#pairs">Шесть пар · проверь порядок вершин →</a>':''}</section>`).join('')}</div>
      ${library()}`;
  }
  function next(n){
    return n<75?`<a class="sm-next" href="${link(n+1)}">${n+1} · ${pointName(n+1)} →</a>`:
      '<a class="sm-next" href="#final">Измерить расстояние до маяка →</a>';
  }
  return {pointName,section,file,first,last,link,mapFile,tabs,library,map,next};
};
