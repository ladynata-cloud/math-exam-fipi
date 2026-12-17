(function(){
  'use strict';
  const {lessons}=window.TyurinStats;
  const books=new Map();
  const ordered=[...lessons.values()].sort((a,b)=>a.book-b.book||a.point-b.point);
  lessons.clear();
  for(const l of ordered){
    if(!books.has(l.book))books.set(l.book,[]);
    books.get(l.book).push(l);
    lessons.set(l.id,l);
  }
  const url=l=>'#lesson/'+l.id;
  const byId=id=>document.getElementById(id);
  const clean=s=>s.toLocaleLowerCase('ru').replaceAll('ё','е').trim();
  const queries=new Map(),last=new Map();
  let current;
  function lookup(){
    const list=books.get(current.book);
    const raw=byId('find').value;
    queries.set(current.book,raw);
    const s=clean(raw);
    const page=s.match(/^(?:страниц[аеуы]|стр|с)\.?\s*(\d+)$/);
    const number=s.match(/^(?:пункт[ае]?|п\.?|§)?\s*(\d+)$/);
    let found=list;
    if(page){
      const limit=current.book===113?226:199;
      found=Number(page[1])<=limit?list.filter(x=>x.page<=Number(page[1])).slice(-1):[];
    }else if(number)found=list.filter(x=>x.point===Number(number[1]));
    else if(s)found=list.filter(x=>{
      const all=clean(x.title+' '+x.aim+' '+x.rule);
      return s.split(/\s+/).every(token=>all.includes(token));
    });
    byId('hits').textContent=!found.length?'Попробуй часть слова, номер пункта или печатную страницу этой книги.':
      page?'Ближайшее начало темы в пособии':'Найдено тем — '+found.length;
    const nodes=found.map(x=>{
      const a=document.createElement('a'),p=document.createElement('small');
      a.href=url(x);
      if(x===current)a.setAttribute('aria-current','location');
      p.textContent='с. '+x.page;
      a.append(x.point+'. '+x.title,p);
      return a;
    });
    byId('matches').replaceChildren(...nodes);
    byId('matches').scrollTop=0;
  }
  function jump(a,l,label){
    a.hidden=!l;
    if(!l){a.removeAttribute('href');a.textContent='';return;}
    a.href=url(l);
    a.textContent=label;
    a.setAttribute('aria-label',label+' · '+l.title);
  }
  function show(l,state){
    const list=books.get(l.book);
    if(!current){
      byId('guide').hidden=false;
      byId('nearby').after(byId('select-topic'));
      byId('start-now').addEventListener('click',()=>document.querySelector('#work [data-action="practice"]')?.click());
      byId('nearby').hidden=false;
      byId('find').addEventListener('input',lookup);
      byId('finder').addEventListener('toggle',()=>{
        if(byId('finder').open){lookup();byId('find').focus();}
      });
      byId('matches').addEventListener('click',e=>{
        const a=e.target.closest('a');
        if(!a||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
        if(a.hash===location.hash){byId('finder').open=false;byId('title').focus();}
      });
    }
    if(l!==current){
      const changed=!!current;
      current=l;
      last.set(l.book,l);
      byId('finder').open=false;
      byId('find').value=queries.get(l.book)||'';
      byId('matches').replaceChildren();
      byId('find').placeholder=l.book===113?'Например, среднее, 7 или с. 27':'Например, дисперсия, 10 или с. 97';
      for(const [book,items] of books){
        const a=byId('volume-'+book);
        a.href=url(last.get(book)||items[0]);
        if(book===l.book)a.setAttribute('aria-current','page');
        else a.removeAttribute('aria-current');
      }
      byId('back').textContent='← К учебнику';
      jump(byId('prev-point'),list[l.point-2],'← п. '+(l.point-1));
      jump(byId('next-point'),list[l.point],'п. '+(l.point+1)+' →');
      document.title=l.point+'. '+l.title+' · Тюрин | MathExam';
      if(changed){document.documentElement.scrollTop=0;byId('title').focus({preventScroll:true});}
    }
    const back=byId('back');
    back.href='../../school/index.html?statsReturn='+l.id+'#book/source-'+l.book;
    byId('contents').href=back.href;
    byId('edition').textContent='Тюрин и соавторы · '+(l.book===113?'2011':'2014')+' · пункт '+l.point+' · с. '+l.page;
    byId('start-now').hidden=state.stage!=='learn';
    byId('completed').textContent='Пункт '+l.point+' из '+list.length;
  }
  // Diagrams show only data in the table. The scale or angle is found by the pupil.
  function figure(data){
    const bars=data.chart==='bars',rows=data.rows;
    const labels=rows.map(r=>String(r[0]).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c])));
    const values=rows.map(row=>row[1]),total=values.reduce((a,b)=>a+b,0);
    const colors=['#00786d','#b55117','#355ca1'];
    const label=bars?'Высота столбцов в делениях':'Распределение голосов по вариантам';
    let drawing='';
    if(bars){
      const max=Math.max(...values),unit=118/max;
      drawing='<text x="16" y="18">Деления</text>';
      for(let i=0;i<=max;i++){
        const y=150-unit*i;
        drawing+='<path d="M35 '+y+'H275" stroke="#bbd3ce"/><text x="26" y="'+(y+4)+'" text-anchor="end">'+i+'</text>';
      }
      values.forEach((v,i)=>{
        const x=76+78*i;
        drawing+='<rect x="'+(x-21)+'" y="'+(150-v*unit)+'" width="42" height="'+v*unit+'" fill="'+colors[i]+'"/><text x="'+x+'" y="170" text-anchor="middle">'+labels[i]+'</text>';
      });
    }else{
      let angle=-Math.PI/2;
      const pt=(a,r)=>(87+r*Math.cos(a))+' '+(90+r*Math.sin(a));
      values.forEach((v,i)=>{
        const next=angle+Math.PI*2*v/total;
        const y=53+38*i,mid=(angle+next)/2;
        drawing+='<path fill="'+colors[i]+'" stroke="white" stroke-width="2" d="M87 90L'+pt(angle,76)+'A76 76 0 '+(v*2>total?1:0)+' 1 '+pt(next,76)+'Z"/>'+
          '<text x="'+(87+51*Math.cos(mid))+'" y="'+(94+51*Math.sin(mid))+'" fill="white" text-anchor="middle">'+(i+1)+'</text>'+
          '<circle cx="189" cy="'+y+'" r="11" fill="'+colors[i]+'"/><text x="189" y="'+(y+4)+'" text-anchor="middle" fill="white">'+(i+1)+'</text><text x="208" y="'+(y+5)+'">'+labels[i]+'</text>';
        angle=next;
      });
    }
    return '<svg viewBox="0 0 290 180" role="img" aria-label="'+label+'. Данные приведены в таблице." fill="currentColor" font-size="12">'+drawing+'</svg>';
  }
  window.TyurinGuide={show,figure};
})();
