/* Six decisions about corresponding vertices. The printed order of the
   angles deliberately does not identify the matching pair. */
window.SimOrder=(function(){
  'use strict';
  // Angle A, B, K, L in degrees. Three distinct acute angles per triangle.
  const sets=[[50,60,50,70],[55,65,55,75],[60,50,60,50],
    [45,65,45,75],[55,65,55,65],[50,55,50,75]];
  const rows=sets.map(([a,b,k,l])=>{
    const c=180-a-b,m=180-k-l;
    const answer=b===l&&c===m?0:b===m&&c===l?1:2;
    return {a,b,c,k,l,m,answer};
  });
  function triangles(data,reveal){
    const {a,b,c,k,l,m}=data;
    const rad=angle=>Math.PI*angle/180;
    const ink='#0c2638',mint='#76f1cc',gold='#ffcb6b',chalk='#f2f8ff';
    const line=(x,y,t,color=chalk)=>`<text x="${x}" y="${y}" fill="${color}" font-weight="600" font-size="23" stroke="${ink}" stroke-width="4" paint-order="stroke" text-anchor="middle">${t}</text>`;
    function tri(x,length,p,q,r,names,color){
      const side=length*Math.sin(rad(q))/Math.sin(rad(r));
      const top=x+side*Math.cos(rad(p)), level=232-side*Math.sin(rad(p));
      return `<path d="M${x} 232H${x+length}L${top} ${level}Z" fill="${color}" fill-opacity=".11" stroke="${color}" stroke-width="2.7"/>`+
        line(x,260,names[0],color)+line(x+length,260,names[1],color)+line(top,level-12,names[2]+(reveal?' = '+r+'°':''),color)+
        line(x+46,220,p+'°')+line(x+length-44,220,q+'°');
    }
    const title='ABC и KLM. Углы A и K равны '+a+'°, B равен '+b+'°, L равен '+l+'°.'+(reveal?' Углы C и M равны '+c+'° и '+m+'°.':'');
    return `<svg viewBox="0 0 448 284" aria-label="${title}" role="img" stroke-linejoin="round" font-family="system-ui,sans-serif">${tri(26,145,a,b,c,'ABC',mint)}${tri(240,175,k,l,m,'KLM',gold)}</svg>`;
  }
  function mount(host,records,chapter){
    const index=records.open('angles',{item:0});
    let i=index.state.item;
    if(!rows[i])i=0;
    const answers=rows.map((_,n)=>records.open('angles.'+n,{value:'',attempts:0,hint:false}));
    const choices=['△ABC ∼ △KLM','△ABC ∼ △KML','Треугольники не подобны'];
    host.innerHTML=`<nav class="sm-pager" aria-label="Задачи по двум углам">
      <a href="${chapter.link(66)}">← К опыту 66</a><a href="#chapter">Вся глава</a></nav>
      <section class="sm-split sm-test"><div class="sm-board">
        <div class="sm-instrument">Пункт 66 · первый признак</div>
        <figure></figure>
        <div class="sm-scale"></div>
      </div>
      <div class="sm-copy"><p class="sm-tag">Проверь порядок вершин</p><h2 tabindex="-1">Какая запись верна?</h2>
        <p>Сопоставь углы двух треугольников. Первая буква каждого названия уже на своём месте.</p>
        <div class="sm-choice-list">${choices.map((title,n)=>`<button data-order="${n}">${title}</button>`).join('')}</div>
        <p class="sm-feedback" role="status"></p><div class="sm-buttons"><button type="button" data-nudge>Подсказка</button><button class="primary" data-pair>Следующая пара →</button></div>
        <p class="sm-hint" hidden></p><div class="sm-warning" role="alert"></div>
      </div>
      <div class="sm-notes"><nav class="sm-sequence" aria-label="Шесть пар треугольников"></nav><p class="sm-fine"></p>
       <a class="sm-next" href="${chapter.link(67)}">Угол между сторонами · п. 67 →</a></div></section>`;
    const get=s=>host.querySelector(s);
    const right=j=>answers[j].state.value===String(rows[j].answer);
    const sequence=get('.sm-sequence');
    sequence.innerHTML=rows.map((_,j)=>`<button data-pair-index="${j}"></button>`).join('');
    function paint(){
      const item=answers[i].state, row=rows[i], ok=right(i), picked=item.value!=='';
      get('figure').innerHTML=triangles(row,ok);
      get('.sm-scale').textContent='Пара '+(i+1)+' из '+rows.length;
      host.querySelectorAll('[data-order]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.order===item.value)));
      const result=get('.sm-feedback');
      result.className='sm-feedback '+(ok?'sm-good':'sm-error');
      const {a,b,c,k,l,m}=row;
      const reason=['Углы B и L равны. Третьи углы C и M тоже совпали.',
        'Углу B соответствует M, а углу C — L. Последние две буквы нужно поменять местами.',
        'Кроме пары A и K больше ни одна пара не совпала. Одного равенства недостаточно.'][row.answer];
      result.textContent=ok?'Верно. ∠C = '+c+'°, ∠M = '+m+'°. '+reason:!picked?'':[
        'В этой записи друг другу соответствуют B и L. Сравни '+b+'° и '+l+'°.',
        'В этой записи B стоит на месте M. Вычти из 180° углы K и L. Получится ли '+b+'°?',
        'Проверь, есть ли во втором треугольнике угол '+b+'°. Проверь и L, и M.'
      ][Number(item.value)];
      get('[data-nudge]').hidden=ok;
      get('.sm-hint').hidden=ok||!item.hint;
      get('.sm-hint').textContent='Выпиши угол M как 180° − '+k+'° − '+l+'°. Сравни его с углом B. Теперь проверь угол L.';
      get('[data-nudge]').setAttribute('aria-expanded',String(item.hint));
      get('[data-pair]').textContent=i===rows.length-1?'К первой паре':'Следующая пара →';
      sequence.querySelectorAll('button').forEach((b,j)=>{
        b.setAttribute('aria-pressed',String(i===j));
        b.textContent=(j+1)+(right(j)?' ✓':'');
        b.setAttribute('aria-label','Пара '+(j+1)+(right(j)?', верно':answers[j].state.attempts?', есть попытка':', без ответа'));
      });
      const count=rows.filter((_,j)=>right(j)).length;
      get('.sm-fine').textContent='Верно '+count+' из 6. '+(records.demo?'Показ без сохранения.':'Этот опыт не меняет оценку за урок.')+
        (count===6?' Теперь объясни, почему одинаковые углы могут стоять в разном порядке.':'');
      get('.sm-warning').textContent=answers[i].warning||index.warning;
    }
    function move(j){
      i=j;
      index.state.item=i;index.save();paint();
      if(get('figure').getBoundingClientRect().top<0)get('figure').scrollIntoView({block:'start'});
    }
    host.querySelectorAll('[data-order]').forEach(b=>b.onclick=()=>{
      const entry=answers[i];
      entry.state.value=b.dataset.order;entry.state.attempts++;entry.save();paint();
    });
    get('[data-nudge]').onclick=()=>{
      answers[i].state.hint=true;answers[i].save();paint();
    };
    get('[data-pair]').onclick=()=>move((i+1)%rows.length);
    sequence.querySelectorAll('button').forEach(b=>b.onclick=()=>move(+b.dataset.pairIndex));
    paint();
  }
  return {mount,rows,triangles};
})();
