(function(){
  'use strict';
  // Shared prerequisites also work on the older standalone training pages.
  if(!window.MathExamBookEdition&&new URLSearchParams(location.search).get('learning')!=='1'&&!window.MathExamSkillSupport&&!document.querySelector('script[data-skill-support-loader],script[src*="skill-support.js"]')){
    const script=document.createElement('script');script.src='/trainers/oge-basics/skill-support.js?v=20261110';script.dataset.skillSupportLoader='';document.head.append(script);
  }
  function fold(nodes,label,before){
    nodes=nodes.filter(Boolean);if(!nodes.length)return null;
    const details=document.createElement('details');details.className='basics-secondary';
    const summary=document.createElement('summary');summary.textContent=label;details.append(summary);
    const anchor=before||nodes[0];anchor.before(details);nodes.forEach(node=>details.append(node));return details;
  }
  function ready(){
    if(window.MathExamRemediationManaged)return;
    const path=location.pathname,hub=/\/oge-basics\/(?:index\.html)?$/.test(path)||/\/(percentages|multiplication-division)\/(?:index\.html)?$/.test(path),map=/\/(arithmetic-route|division-course)\.html$/.test(path);
    document.body.classList.add(hub||map?'basics-navigation':'basics-special');
    if(hub){
      const title=document.querySelector('h1');
      if(title&&!/percentages/.test(path)&&!path.includes('/multiplication-division/'))title.textContent='Базовая подготовка к ОГЭ';
      const lead=document.querySelector('.hero-copy>.lead,.map-hero .lead,header.card>p');
      if(lead)lead.textContent='Выбери тему и начни с задачи. Если трудно — нажми «Нужна помощь?». Можно разобрать любой непонятный шаг.';
      fold([document.querySelector('.route-note')],'Как заниматься');
      const percentSummary=document.querySelector('header.card>.summary');if(percentSummary)fold([percentSummary],'Мои результаты');
      const how=[...document.querySelectorAll('section.card')].find(s=>s.querySelector('h2')?.textContent==='Как устроен каждый тренажёр');
      if(how)fold([how],'Как заниматься');
      const note=document.querySelector('main.wrap>.note');if(note){note.textContent='Начни с задачи. Если трудно, открой помощь к текущему шагу. Короткую проверку можно выбрать отдельно.';fold([note],'Как заниматься');}
      const extra=[...document.querySelectorAll('main>.module')].find(s=>s.querySelector('a[href="/soviet-math/"]'));if(extra)fold([extra],'Ещё материалы');
      const ordering=document.querySelector('#map')?.parentElement;
      if(ordering){const h=ordering.querySelector('h2');if(h)h.textContent='Выбрать тему';const p=ordering.querySelector(':scope > p');if(p)fold([p],'С чего начать');}
    }
    // On the public hub, keep all legacy destinations but offer a short,
    // recognisable problem before the specialist course on long division.
    if(/^\/trainers\/oge-basics\/(?:index\.html)?$/.test(path) && window.self===window.top &&
        !window.MathExamBookEdition && !new URLSearchParams(location.search).has('board')) {
      const hero=document.querySelector('main>.map-hero'), arithmetic=document.getElementById('arithmetic');
      if (hero && arithmetic) {
        const first=hero.previousElementSibling;
        if(first?.querySelector('a[href="multiplication-division/division-path.html"]')) arithmetic.after(first);
        const intro=hero.querySelector('.lead');
        const links=hero.querySelector('.nav-pills');
        const samples={'#arithmetic':'8 + 3 · 4','#fractions':'3 из 8 частей','#negative':'−2 − (−5)',
          '#measurement':'2 м² → см²','#percentages':'25% от 80'};
        if(links && intro) {
          links.className='bs-start';
          links.setAttribute('role','navigation');
          links.setAttribute('aria-label','Разделы по примерам');
          for(const link of links.querySelectorAll('a')) {
            const sample=samples[link.getAttribute('href')];
            if(!sample)continue;
            const label=document.createElement('span'),example=document.createElement('strong');
            label.textContent=link.textContent;example.textContent=sample;
            link.replaceChildren(label,example);
          }
          intro.textContent='Выбери раздел по примеру, затем открой нужное упражнение.';
          const check=document.createElement('a');
          check.href='/likbez/?from=%2Ftrainers%2Foge-basics%2F';
          check.textContent='Проверить счёт и выбрать тренировку →';
          intro.append(' ',check);
          intro.after(links);
          hero.querySelector('h1').textContent='Математический ликбез';
          hero.closest('main').classList.add('bs-public-hub');
          const shortcuts=document.querySelector('.topbar');
          if(shortcuts)hero.after(shortcuts);
        }
      }
    }
    if(/arithmetic-route\.html$/.test(path)){
      const entry=document.getElementById('division-course-entry');if(entry)fold([entry],'Подробные линейки действий');
    }
    if(/division-course\.html$/.test(path)){
      const header=document.querySelector('.division-course-heading');
      if(header){const paragraphs=[...header.querySelectorAll(':scope > p:not(.eyebrow):not(.lead)')];fold(paragraphs,'О тренировке и сохранении');}
    }
    if(/arithmetic-foundations\.html$/.test(path)){
      document.body.classList.add('basics-foundations');
      const stages=fold([document.getElementById('stages')],'Выбрать шаг');
      const note=fold([document.querySelector('main>.note')],'Где сохраняется работа');
      document.getElementById('exercise')?.after(...[stages,note].filter(Boolean));
    }
    if(/quotient-estimate\.html$/.test(path)){
      document.body.classList.add('basics-estimate');
      const header=document.querySelector('.estimate-page>header'),heading=header?.querySelector('h1');
      if(heading)heading.textContent='Прикидка при делении';
      const explanation=fold(header?[...header.querySelectorAll(':scope > p:not([role="status"])')]:[],'Как решать');
      const rounding=fold([document.querySelector('.rounding-preparation')],'Потренировать округление отдельно');
      document.getElementById('view-practice')?.after(...[document.getElementById('estimate-notice'),explanation,rounding].filter(Boolean));
    }
    if(/division-lab\.html$/.test(path)){
      document.body.classList.add('basics-lab');
      const controls=fold([document.querySelector('.controls')],'Выбрать тему или режим');
      const stats=document.getElementById('stats')?.closest('section');if(stats)fold([stats],'Мои результаты');
      const intro=document.querySelector('.intro');let explanation=null;
      if(intro){const h=intro.querySelector('h1');if(h)h.textContent='Деление уголком';explanation=fold([...intro.querySelectorAll('p')],'Как заниматься');}
      document.getElementById('workspace')?.after(...[controls,explanation].filter(Boolean));
    }
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready,{once:true});else ready();
})();
