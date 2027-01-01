'use strict';
(() => {
  const cases = [
    {points:[[42,145],[194,145],[254,57],[102,57]], given:'AB ∥ CD, AB = CD', kind:'samePair', pair:[0,1,2,3],
      hint:'Сравни буквы в двух записях. Параллельность и равенство указаны для одной пары сторон?',
      result:'AB и CD — одна пара противоположных сторон. Они и параллельны, и равны.'},
    {points:[[35,148],[165,148],[225,48],[95,48]], given:'AB = CD', kind:'equalOnly', pair:[0,1,2,3],
      hint:'Одну сторону можно повернуть, сохранив длину. Проверь, сохранится ли при этом параллельность.',
      result:'При повороте длина CD осталась равна AB, а направление CD изменилось. Получен контрпример.'},
    {points:[[68,146],[93,47],[251,55],[226,154]], given:'AO = OC, BO = OD', kind:'diagonals',
      hint:'Посмотри, относится ли отметка равенства к целым диагоналям или к их половинам.',
      result:'Точка O делит пополам и AC, и BD. По этому признаку ABCD — параллелограмм.'},
    {points:[[69,49],[257,82],[230,157],[42,124]], given:'AD ∥ BC, AD = BC', kind:'samePair', pair:[0,3,1,2],
      result:'AD и BC — противоположные стороны. По условию они одновременно параллельны и равны. Значит, ABCD — параллелограмм.'}
  ];
  const grounds = {
    samePair:'Две противоположные стороны и параллельны, и равны.',
    equalOnly:'Одного равенства противоположных сторон недостаточно.',
    diagonals:'Обе диагонали точкой пересечения делятся пополам.',
    equalDiagonals:'Диагонали равны по длине.'
  };
  const order = [
    ['equalDiagonals','samePair','diagonals'], ['samePair','diagonals','equalOnly'],
    ['diagonals','equalDiagonals','samePair'], ['diagonals','samePair','equalOnly']
  ];
  const key='mathexam.parallelogram-signs.v1';
  const get=id=>document.getElementById(id);
  const initial=()=>({index:0,stage:0,tilt:0,helped:false,mistake:false,notes:'',results:[]});
  function restore(){
    try {
      const s=JSON.parse(localStorage.getItem(key));
      if(s&&Number.isInteger(s.index)&&s.index>=0&&s.index<=4&&Number.isInteger(s.stage)&&s.stage>=0&&s.stage<=2&&
        Number.isInteger(s.tilt)&&s.tilt>=0&&s.tilt<=24&&s.tilt%6===0&&typeof s.helped==='boolean'&&typeof s.mistake==='boolean'&&
        typeof s.notes==='string'&&s.notes.length<=1000&&Array.isArray(s.results)&&s.results.length===s.index&&s.results.every(x=>typeof x==='boolean'))return s;
    } catch {}
    return initial();
  }
  let state=restore();
  function save(){try{localStorage.setItem(key,JSON.stringify(state));}catch{}}
  function say(message){get('feedback').textContent=message;}
  function svgNode(tag,attrs,text){
    const node=document.createElementNS('http://www.w3.org/2000/svg',tag);
    Object.entries(attrs).forEach(([k,v])=>node.setAttribute(k,v));
    if(text)node.textContent=text;
    get('figure').append(node);return node;
  }
  function segment(a,b,color='#284c40',width=2.5){
    svgNode('line',{x1:a[0],y1:a[1],x2:b[0],y2:b[1],stroke:color,'stroke-width':width});
  }
  function mark(a,b,parallel,count=1){
    let dx=b[0]-a[0],dy=b[1]-a[1];
    // Parallel marks point the same way even if a side was named backwards.
    if(dx<0||dx===0&&dy<0){dx=-dx;dy=-dy;}
    const length=Math.hypot(dx,dy),u=[dx/length,dy/length],v=[-dy/length,dx/length];
    const pt=(along,across)=>[(a[0]+b[0])/2+along*u[0]+across*v[0],(a[1]+b[1])/2+along*u[1]+across*v[1]];
    if(parallel){segment(pt(-18,-4),pt(-12,0),'#8b4214');segment(pt(-18,4),pt(-12,0),'#8b4214');return;}
    const offsets=count===1?[0]:[-3,3];
    for(const offset of offsets)segment(pt(offset,-5),pt(offset,5),'#8b4214');
  }
  function diagram(c){
    const svg=get('figure');svg.replaceChildren();
    const points=c.points.map(p=>[...p]);
    if(c.kind==='equalOnly'){
      const angle=state.tilt*Math.PI/180;
      points[3]=[points[2][0]-130*Math.cos(angle),points[2][1]+130*Math.sin(angle)];
    }
    const caption='Четырёхугольник ABCD. Дано: '+c.given+(c.kind==='diagonals'?'. O — точка пересечения диагоналей.':'.');
    svg.setAttribute('aria-label',caption);
    svgNode('polygon',{points:points.map(p=>p.join(',')).join(' '),fill:'#edf5eb',stroke:'#284c40','stroke-width':2.5});
    if(c.kind==='diagonals'){
      const mid=[(points[0][0]+points[2][0])/2,(points[0][1]+points[2][1])/2];
      segment(points[0],points[2]);segment(points[1],points[3]);
      for(const [i,p] of points.entries())mark(p,mid,false,i%2?2:1);
      svgNode('text',{x:mid[0]+4,y:mid[1]-6,'font-size':15},'O');
    }else {
      const [a,b,c1,d]=c.pair.map(i=>points[i]);
      for(const [p,q] of [[a,b],[c1,d]]){mark(p,q,false);if(c.kind==='samePair')mark(p,q,true);}
    }
    const cx=points.reduce((a,p)=>a+p[0],0)/4,cy=points.reduce((a,p)=>a+p[1],0)/4;
    points.forEach(([x,y],i)=>svgNode('text',{x:x+(x<cx?-11:11),y:y+(y<cy?-8:17),'text-anchor':'middle','font-size':16,'font-weight':'bold'},'ABCD'[i]));
    get('tilt-value').textContent=state.tilt+'°';
  }
  function button(label,handle){
    const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=handle;get('actions').append(b);
  }
  function attempt(correct,wrong){
    if(!correct){state.mistake=true;save();say(wrong);return;}
    state.stage++;save();render();
    const nextFocus=state.stage===2?get('next'):get('actions').querySelector('button');
    nextFocus.focus();
  }
  function render(){
    get('actions').replaceChildren();say('');
    for(const id of ['next','written','construction','hint'])get(id).hidden=true;
    if(state.index===cases.length){
      get('case').textContent='Практика завершена';get('condition').textContent='Четыре чертежа разобраны';
      get('figure').replaceChildren();get('figure').setAttribute('hidden','');
      get('prompt').textContent='С первой попытки без подсказки: '+state.results.filter(Boolean).length+' из 4.';
      if(state.notes){const p=document.createElement('p');p.textContent='Твоё обоснование: '+state.notes;get('actions').append(p);}
      button('Решить ещё раз',()=>{state=initial();save();render();get('condition').focus();});return;
    }
    const c=cases[state.index];get('figure').removeAttribute('hidden');
    if(window.MathExamClassroom?.projector)window.MathExamProjection=()=>({
      question:'Относятся ли отметки на чертеже к одной и той же паре сторон или к диагоналям?',answer:c.result
    });
    get('case').textContent=(state.index===3?'Самостоятельно · ':'')+'Чертёж '+(state.index+1)+' из 4';
    get('condition').textContent=c.given;
    diagram(c);
    get('construction').hidden=c.kind!=='equalOnly'||state.stage===0;
    get('tilt').value=String(state.tilt);get('tilt').disabled=state.stage===2;
    get('hint').hidden=state.stage===2||state.index===3;
    if(state.stage===0){
      get('prompt').textContent='Достаточно ли этих данных, чтобы доказать, что ABCD — параллелограмм?';
      for(const [value,label] of [[true,'Достаточно'],[false,'Недостаточно']]){
        button(label,()=>attempt(value===(c.kind!=='equalOnly'),c.hint||'Сравни условия для одной и той же пары противоположных сторон.'));
      }
    } else if(state.stage===1){
      get('prompt').textContent=c.kind==='equalOnly'?'Построй контрпример и выбери обоснование.':'Какое свойство из условия позволяет сделать вывод?';
      if(state.index===3){get('written').hidden=false;get('reason').value=state.notes;}
      for(const ground of order[state.index]){
        button(grounds[ground],()=>{
          if(c.kind==='equalOnly'&&!state.tilt){say('Сдвинь ползунок. Сейчас противоположные стороны ещё параллельны.');return;}
          attempt(ground===c.kind,ground==='equalDiagonals'?'Длины целых диагоналей здесь не даны. Что отмечено на чертеже?':'Проверь, какие именно отрезки отмечены и какую связь задают отметки.');
        });
      }
    } else {
      get('prompt').textContent=c.result;get('written').hidden=state.index!==3;
      if(state.index===3)get('reason').value=state.notes;
      get('next').textContent=state.index===3?'Завершить':'Следующий чертёж';get('next').hidden=false;
    }
  }
  get('hint').onclick=()=>{state.helped=true;save();say(cases[state.index].hint);};
  get('tilt').oninput=e=>{state.tilt=Number(e.target.value);save();diagram(cases[state.index]);say('');};
  get('reason').oninput=e=>{state.notes=e.target.value;save();};
  get('next').onclick=()=>{state.results.push(!state.helped&&!state.mistake);state.index++;state.stage=0;state.tilt=0;state.helped=false;state.mistake=false;save();render();get('condition').focus();};
  render();
})();
