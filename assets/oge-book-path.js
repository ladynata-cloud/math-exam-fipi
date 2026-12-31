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
    if(!box||!results||!area||!topics||area.dataset.ogeBookRoutes)return;
    area.dataset.ogeBookRoutes='1';
    const routes=[
      ['09','practice-1-5-roads-grid.html'],['10','practice-1-5-roads-schema.html'],
      ['13','practice-1-5-tires.html'],['11','practice-1-5-stoves.html'],
      ['06','practice-1-5-land-plots.html'],['04','practice-1-5-apartments.html'],
      ['12','practice-1-5-tariffs.html'],['08','practice-1-5-paper-sheets.html'],
      ['43','percent-table-trainer.html'],['47','percent-table-trainer.html']
    ];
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
      const route=routes[i];
      if(!route||!box.classList.contains('incorrect'))return;
      const [key,destination]=route;
      const footer=create('div');footer.dataset.bookReturn=key;
      footer.style.cssText='display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:9px 0';
      const practice=create('a','Открыть тренажёр ↗');
      practice.href=destination;practice.target='_blank';practice.rel='noopener';
      practice.className='btn btn-primary';
      const quick=create('a','Новая задача по теме ↗');
      quick.href=from()+'&t='+key+'&school=check';quick.target='_blank';quick.rel='noopener';
      footer.append(practice,quick);box.append(footer);
    }
    new MutationObserver(prepare).observe(area,{subtree:true,childList:true});prepare();
  }
})();
