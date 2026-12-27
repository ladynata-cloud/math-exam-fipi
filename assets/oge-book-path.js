// Only the two pages with additional illustrated feedback request this file.
(() => {
  'use strict';
  const key=document.querySelector('[data-oge-school]')?.dataset.ogeSchool;
  const id=x=>document.getElementById(x);
  const create=(tag,text)=>{const el=document.createElement(tag);if(text)el.textContent=text;return el};
  const from=()=>'/books/oge-practice/?edition='+(new URLSearchParams(location.search).get('edition')==='79'?'79':'75');
  if(key==='05')diagnosis();
  if(key==='64')dimension();

  function dimension(){
    // A caption underneath the whole diagonal avoids confusing AC with OC.
    function fix(){
      for(const svg of document.querySelectorAll('svg.fig:not([data-ac-caption])')){
        const labels=[...svg.querySelectorAll('text')];
        const values=labels.map(t=>t.textContent);
        if(!['A','B','C','D','O','H','?'].every(t=>values.includes(t)))continue;
        const nums=labels.filter(t=>/^\d+$/.test(t.textContent));
        if(nums.length!==2)continue;
        const [small,large]=nums.sort((a,b)=>Number(a.textContent)-Number(b.textContent));
        if(Number(large.textContent)!==4*Number(small.textContent))continue;
        const rect=svg.viewBox.baseVal;
        if(!rect.width||!rect.height)continue;
        svg.dataset.acCaption='1';
        large.textContent='AC = '+large.textContent;
        large.setAttribute('x',String(rect.width/2));large.setAttribute('y',String(rect.height-13));
        large.setAttribute('font-size','16');
      }
    }
    fix();new MutationObserver(fix).observe(id('content')||document.body,{childList:true,subtree:true});
  }
  function diagnosis(){
    const box=id('review-box'),results=id('result'),topics=id('topic-results'),area=id('diagnostic');
    if(!box||!results||!area||!topics||id('back-results'))return;
    const ids=['09','10','13','11','06','04','12','08','43','47'];
    const hints=[
      'Найди число клеток на двух участках пути, затем примени масштаб.',
      'Прямой путь — гипотенуза. Возведи длины катетов в квадрат и сложи.',
      'Ширина шины соответствует 100%. Сколько миллиметров составляет 1% ширины? Умножь на число процентов профиля.',
      'Найди объём парной. В какой из интервалов он попадает?',
      'Сколько плиток поместится в одном ряду? Сколько будет рядов?',
      'Сначала раздели площадь пола на площадь покрытия из одной упаковки. Хватит ли целой части?',
      'Вычти включённые минуты. Сверх пакета оплачивается только остаток. Прибавь его стоимость к тарифу.',
      'При каждом разрезе число листов удваивается. Сколько раз поменялся формат?',
      'Найди, сколько процентов цены осталось после скидки или стало после повышения.',
      'Прежняя цена — 100%. Определи процент, которому соответствует новая цена, затем найди 1%.'
    ];
    function back(){
      area.hidden=true;results.hidden=false;
      id('review-btn').focus({preventScroll:true});results.scrollIntoView({block:'start'});
    }
    const tab=document.querySelector('.mode-switch [data-mode="diagnostic"]');
    tab?.addEventListener('click',e=>{
      if(document.body.dataset.mode==='review'&&!area.hidden){e.stopImmediatePropagation();back();}
    },true);
    function prepare(){
      const pic=id('question-visual')?.querySelector('svg[aria-label*="плитк"]');
      if(pic&&!pic.dataset.tiled){
        pic.dataset.tiled='1';
        const texts=[...pic.querySelectorAll('text')];
        const width=texts.find(t=>t.getAttribute('x')==='520');
        if(width){width.setAttribute('x','34');width.setAttribute('text-anchor','middle');width.setAttribute('font-size','22');}
        const desc=texts.find(t=>t.textContent==='плитка');
        if(desc){
          desc.setAttribute('font-size','20');
          const size=texts.find(t=>t.textContent.includes('×'));
          if(size){size.setAttribute('y','177');size.setAttribute('font-size','18');}
        }
      }
      if(document.body.dataset.mode!=='review'||!box.classList.contains('show')||box.querySelector('[data-book-return]'))return;
      const i=Number(id('current-num').textContent)-1;
      const row=topics.querySelectorAll('.topic-result')[Math.min(i,8)];
      const lesson=row?.querySelector('a[href]');
      if(!lesson||!ids[i])return;
      const footer=create('div');footer.dataset.bookReturn=ids[i];footer.style.cssText='display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:10px';
      if(box.classList.contains('incorrect')){
        const detail=create('details'),label=create('summary','Разобрать решение');
        detail.append(label);
        const solution=box.querySelector('.answer-pill');
        if(solution){
          const text=solution.previousElementSibling;
          if(text&&text.tagName==='DIV')detail.append(text);
          detail.append(solution);
        }
        const hint=create('p',hints[i]);
        const practice=lesson.cloneNode(true);
        practice.textContent='Открыть тренажёр · '+row.querySelector('h4').textContent+' ↗';
        practice.className='btn btn-primary';
        const quick=create('a','Новая задача по теме ↗');
        quick.href=from()+'&t='+ids[i]+'&school=check';quick.target='_blank';quick.rel='noopener';
        box.append(hint,detail);footer.append(practice,quick);
      }
      const button=create('button','К результату и новому варианту');
      button.type='button';button.className='btn btn-secondary';button.onclick=back;
      footer.append(button);box.append(footer);
    }
    new MutationObserver(prepare).observe(area,{subtree:true,childList:true});prepare();
    new MutationObserver(()=>{
      for(const row of topics.children)row.style.order=row.classList.contains('good')?'1':'0';
    }).observe(topics,{childList:true});
  }
})();
