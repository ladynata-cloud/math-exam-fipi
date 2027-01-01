// Profile-only checks for the chapter practice. The proof still belongs in the notebook.
(function (root) {
  'use strict';
  const math=root.ProfileMath;
  const kinds={
    13:[['angles','angles','angles'],['angles','angles','angles']],
    14:[['faces','radical','radical'],['radical','radical','radical']],
    15:[['intervals','intervals','intervals'],['intervals','intervals','intervals']],
    18:[['radical','points','points'],['points','intervals','points']],
    19:[['witness','witness','witness'],['witness','witness','witness']]
  };
  function mode(n,bank,step){return n<=12?'blank1':kinds[n]?.[bank][step]||'radical';}
  const hints={
    angles:'Запишите все углы через «;». Можно использовать π или pi.',
    faces:'Введите по три вершины каждой плоскости через «;». Верхние вершины пишите A1, B1 и т. д.',
    intervals:'Введите все промежутки. Для объединения используйте ∪ или U, для отдельной точки — {x}.',
    points:'Перечислите значения через «;». Для пустого множества введите ∅.',
    witness:'Введите весь набор через «;». Можно в любом порядке.',
    blank1:'Целое число или десятичная дробь',radical:'Ответ числом'
  };
  const wrong=(message,errorTag='incorrect')=>({ok:true,correct:false,message,errorTag});
  const invalid=message=>({ok:false,correct:false,message});
  const success={ok:true,correct:true};
  const rules=[
    [[5,30,null,'max'],[5,45,1,'max'],[4,50,0,'max']],
    [[4,50,null,'min'],[5,87,1,'min'],[3,42,0,'min']]
  ];
  function witness(raw,bank,step,expected){
    const [size,sum,parity,extreme]=rules[bank][step];
    const values=raw.trim().split(/[;,\s]+/);
    if(values.some(x=>!/^\d{1,6}$/.test(x)))return invalid(hints.witness);
    const xs=values.map(Number);
    if(xs.length!==size)return wrong('В наборе нужно '+size+' чисел. Покажите, как достигается граница.','missing_example');
    if(new Set(xs).size!==size)return wrong('Два значения совпали. Выберите различные числа.');
    if(xs.some(x=>!x||parity!==null&&x%2!==parity))return wrong('Проверьте положительность и чётность каждого числа.');
    const total=xs.reduce((a,b)=>a+b,0);
    if(total!==sum)return wrong('Сумма вашего набора равна '+total+'. Сравните её с '+sum+'.');
    if(Math[extreme](...xs)!==Number(expected))return wrong('Пример подходит по сумме. Можно ли улучшить '+(extreme==='max'?'наибольшее':'наименьшее')+' число?');
    return success;
  }
  function check(n,bank,step,raw,expected){
    const kind=mode(n,bank,step);
    if(!String(raw).trim())return invalid('Сначала запишите ответ.');
    if(kind==='witness')return witness(raw,bank,step,expected);
    if(kind==='faces'){
      const faces=raw.toUpperCase().replaceAll('₁','1').replace(/[\s()]/g,'').replace(/[АВС]/g,c=>({'А':'A','В':'B','С':'C'})[c]).split(';');
      if(faces.some(f=>! /^(?:[ABCD]1?){3,4}$/.test(f)))return invalid(hints.faces);
      const sets=faces.map(f=>new Set(f.match(/[ABCD]1?/g)));
      const planes=[['A','A1','D','D1'],['B','B1','C','C1']];
      return sets.length===2&&planes.every(p=>sets.some(s=>s.size>=3&&[...s].every(v=>p.includes(v))))?success:
        wrong('В каждой плоскости найдите два пересекающихся ребра, перпендикулярных A₁B₁. Сравните обе грани.');
    }
    const data=kind==='points' ? (raw==='∅'||raw==='{}'||raw.startsWith('{')?raw:'{'+raw+'}') : raw;
    const parse=({angles:math.parseAngleSet,blank1:math.parseBlank1,intervals:math.parseIntervalSet,
      points:math.parseIntervalSet,radical:math.parseRadicalExpr})[kind];
    const actual=parse(data);
    if(!actual.ok)return invalid(kind==='points'?hints.points:actual.message);
    if(actual.key===parse(expected).key)return success;
    if(n===13&&bank===0){
      if(actual.coefficients.some(x=>(step===1?/^-?\d+\/2$/:/^-?\d+$/).test(x)))
        return wrong('Один из углов обращает знаменатель исходной дроби в ноль. Подставьте каждый угол до сокращения.','odz_lost');
      return wrong('Проверьте обе серии допустимых углов и границы отрезка.');
    }
    if(n===15)return wrong('Подставьте каждую границу в исходное неравенство. Где знаменатель обращается в ноль?');
    if(n===18)return wrong('Проверьте отдельно случай совпадающих корней и ограничения в условии.');
    if(n===13)return wrong('Проверьте каждую серию и оба конца промежутка.');
    return wrong('Пока не сходится. Сверьте вопрос и единицы ответа или разберите один шаг.');
  }
  const traps=[null,['10 − 6','(10 − 6)²'],['(9, 8)','(5, 2)'],['Две трети','Весь объём'],['1/6','2/3'],['1/3','1'],
    ['2ˣ = 2⁸','2ˣ = 8²'],['−6','6'],['2','−0,5'],['Только 25','Только 5π'],['v/120 + 0,5','120/v + 30'],
    ['(−2, 3)','(1, 2)'],['Хватит правого конца','Нужно сравнить только 0 и 1'],
    ['0; π','π; 2π'],['∠SOA','Половина ∠SOA'],
    ['Да, только при строгом знаке','Да, после сокращения'],['70','110'],
    ['Да, равные периметры','Да, равные площади'],['x = −1','Нет действительных корней'],
    ['Да, если 12 чётно','Достаточно примера с n = 11']];
  function options(n,left,right,answer){
    const list=[left,right,...traps[n]].map((label,i)=>({label,correct:i===answer}));
    // Stable order for a returning learner, without reserving the first two slots.
    const order=[[2,1,0,3],[0,2,3,1],[1,3,0,2],[3,0,2,1]][n%4];
    return order.map(i=>list[i]);
  }
  const formats=(kind,n)=>(kind==='paper30'?'profile-notebook':'profile-extra')+'.html?task='+n+'&from=book';
  function remember(){
    try{sessionStorage.setItem('profile-book-return',JSON.stringify({hash:location.hash,y:scrollY}));}catch{}
  }
  function preserve(link,keepDraft){
    link.addEventListener('click',()=>{
      if(keepDraft()){
        link.target='_blank';link.rel='noopener';
      }else remember();
    });
  }
  function visit(kind,n,keepDraft){
    if(keepDraft()){
      root.open(formats(kind,n),'_blank','noopener');
      return;
    }
    remember();
    location.assign(formats(kind,n));
  }
  function card(chapter,n,button,keepDraft){
    const links=chapter.querySelector('.links');
    const main=links.querySelector(n===19?'.lab-link':n===13?'.study':n<=12?'.book-steps':'.second-try');
    const fold=document.createElement('details'),title=document.createElement('summary');
    fold.className='more-formats';title.textContent='Ещё форматы';
    links.before(fold);fold.append(title,links);
    if(main){
      main.textContent=(n===19?'Открыть лабораторию №':'Решать №')+n;
      main.classList.add('button');fold.before(main);
    }
    function add(kind,label){
      const link=document.createElement('a');
      link.href=formats(kind,n);link.textContent=label;
      preserve(link,keepDraft);
      links.append(link);
    }
    if(n>=13){
      const full=document.createElement('a');
      full.href='../..'+root.ProfileExamMap.writtenHref(n===16?'h12-monthly-balance':root.ProfileExamMap.get(n).entry);
      full.textContent='Письменный урок №'+n;
      const lab=document.createElement('a');
      lab.href='../../ege-profil/masterskaya/#lab/'+n;
      lab.textContent='Опыт в Мастерской';
      links.append(full,lab);
    }
    add('extra','Генератор практики');
    if(n>=13)add('paper30','Тетрадь второй части');
    links.append(button);
  }
  function restore() {
    try {
      const key='profile-book-return',v=JSON.parse(sessionStorage.getItem(key));
      if(!v)return;
      sessionStorage.removeItem(key);
      if(location.hash&&location.hash!==v.hash)return;
      if(v.hash&&!location.hash) {
        history.replaceState(history.state,'',v.hash);
        window.dispatchEvent(new Event('hashchange'));
      }
      requestAnimationFrame(()=>scrollTo(0,v.y));
    }catch{}
  }
  root.ProfilePractice=Object.freeze({mode,hints,check,options,card,visit,restore,preserve});
})(window);
