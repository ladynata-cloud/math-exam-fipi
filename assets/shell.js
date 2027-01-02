// One public masthead. Reuse the course menu, search and Navigator where they exist.
(() => {
  'use strict';
  const page = location.pathname.replace(/\/index\.html$/, '/');
  const params = new URLSearchParams(location.search);
  if (params.has('exam') && page!=='/catalog/') return;
  if (window.self !== top || !/^https?:$/.test(location.protocol) ||
      window.MathExamBookEdition || window.MathExamLearning?.managed || window.OgeCourseSharedMode ||
      /^\/(?:book|b|learning|docs|tools|assets|downloads|board-server|assistant-service|private|print|tests)\//.test(page) ||
      [...params.keys()].some(key=>/^(?:embed|embedded|board|print|preview|offline|room|teacher|learning|groupLesson|g7-board|private|homework|edition|mode|wl|projector|invite|token|key)$/i.test(key))) return;

  const add = (tag, name) => {
    const isCSS = tag === 'link', attr = isCSS ? 'href' : 'src';
    const existing = [...document.querySelectorAll(tag+'['+attr+']')].find(el=>new URL(el[attr]).pathname === name);
    if (existing) return existing;
    const node = document.createElement(tag);
    if (isCSS) node.rel = 'stylesheet';
    node[attr] = name;
    document.head.append(node);
    return node;
  };
  const hubs = {'/':'home','/catalog/':'catalog','/progress/':'progress','/oge/':'oge',
    '/ege-profil/':'profile','/ege-baza/':'base','/novinki/':'news','/praktika/':'practice',
    '/pedagogam/':'teacher','/trainers/':'trainers','/foundations/':'foundations','/courses/':'courses',
    '/topics/':'topics','/vpr/':'vpr','/mcko/':'mcko','/school-discovery/':'lab','/books/':'books',
    '/zadaniya/':'exam'};
  const parents = {'ОГЭ':'/trainers/oge-course/', 'ЕГЭ профиль':'/ege-profil/', 'ЕГЭ база':'/ege-baza/',
    'Тренажёры':'/trainers/', 'ВПР':'/vpr/', 'МЦКО':'/mcko/', 'Учебники':'/courses/'};
  function make(tag, cls, text) {
    const el=document.createElement(tag);
    el.className=cls;
    if(text) el.textContent=text;
    return el;
  }
  function link(url,text) {
    const a=make('a','',text);
    a.href=url;
    return a;
  }
  function crumbs(data) {
    const nav = make('nav','mx-crumbs');
    nav.setAttribute('aria-label','Путь к теме');
    nav.append(link('/','Главная'));
    if (/^(?:[5-9]|10|11)$/.test(data.grade)) nav.append(link('/catalog/?grade='+data.grade,data.grade+' класс'));
    else if (Object.hasOwn(parents,data.section)) nav.append(link(parents[data.section],data.section));
    else nav.append(link('/catalog/','Каталог'));
    const current=make('span','',data.mxTitle || data.topic || data.section);
    current.setAttribute('aria-current','page');
    nav.append(current);
    return nav;
  }

  function start() {
    const body = document.body;
    if (!body || body.dataset.profileBoard || body.dataset.mxShelf || body.hasAttribute('data-mx-shell') ||
        document.documentElement.dataset.viewMode === 'class') return;
    body.dataset.mxShell = '';
    if(page==='/trainers/negative-numbers-line.html') add('script','/assets/local-progress.js');
    const standalone = /^\/trainers\/(?!index\.html)[^/]+\.html$/.test(page);
    if (standalone) {
      const frame=add('script','/assets/trainer-frame.js');
      frame.addEventListener('load',mount,{once:true});
      frame.addEventListener('error',mount,{once:true});
    } else mount();

    function mount() {
      const kind = hubs[page] || (body.hasAttribute('data-mx-entry') && !standalone ? 'subject' : '');
      const task = !!body.dataset.topic && (standalone || body.hasAttribute('data-mx-entry'));
      let header = document.querySelector('header.site-header:has(.container > nav.site-nav)');
      if (!kind && !task && !header) return;
      if (kind) body.dataset.mxHub=kind;
      add('link','/assets/atlas.css');
      add('link','/assets/design-tokens.css');
      if (!header) {
        header=make('header','site-header');
        header.id='mx-shell';
        const wrap=make('div','container');
        const menu=make('nav','site-nav');
        menu.setAttribute('aria-label','Основные разделы');
        menu.append(link('/catalog/','Каталог'));
        if(task){
          header.classList.add('mx-compact');
          wrap.append(crumbs(body.dataset));
        } else {
          const logo=link('/','');
          logo.className='logo';
          logo.setAttribute('aria-label','На главную MathExam');
          logo.append(make('span','logo-mark','∑'),make('span','','MathExam'));
          wrap.append(logo);
        }
        wrap.append(menu);
        header.append(wrap);
        const legacy = {profile:'.profile-shell',news:'body > header',practice:'body > header',base:'body > header.top',
          foundations:'header.site-head',vpr:'header.vpr-header',mcko:'body > header',lab:'body > header',books:'body > header'}[kind];
        const local=legacy && document.querySelector(legacy);
        const old=document.getElementById('mx-site-return');
        if(local) {
          if (['profile','news'].includes(kind)) local.hidden=true;
          else local.classList.add('mx-local-nav');
        }
        if (old) {
          const back=old.shadowRoot?.querySelector('button');
          if (!task && back) {
            old.shadowRoot.querySelector('.brand')?.remove();
            old.dataset.compact='';
            wrap.insertBefore(old,menu);
          } else old.dataset.mxReplaced='';
        }
        const first = body.querySelector(':scope > :not(script,style,link,template,.skip,.skip-link)');
        if (first) first.before(header); else body.prepend(header);
      }
      // Carry the original same-tab return into the new masthead if its old bar was retired.
      const native=body.querySelector('a[data-mathexam-home-link][href="/"]');
      const home=header.querySelector('.mx-crumbs a[href="/"], a.logo[href="/"]');
      if (home && native && !header.contains(native) &&
          (native.dataset.mxReturn==='duplicate' || native.closest('[hidden],.mx-local-nav'))) {
        native.removeAttribute('data-mathexam-home-link');
        home.setAttribute('data-mathexam-home-link','');
        // Preserve the accessible name when moving a native return to breadcrumbs.
        const name=native.getAttribute('aria-label');
        if (name && !home.hasAttribute('aria-label')) home.setAttribute('aria-label',name);
        home.target='_self';
      }
      header.dataset.mxGlobal='';
      if(!window.MathExamAtlasMenu) add('script','/assets/atlas.js');
      else window.MathExamAtlasMenu();
    }
  }
  if (document.readyState==='loading') document.addEventListener('DOMContentLoaded',start,{once:true});
  else start();
})();

// MathExam · return and help, registry v1
;(() => {
  if(typeof document==='undefined' || typeof window==='undefined' || window.self!==window.top ||
      !window.HTMLDialogElement?.prototype?.showModal || window.MATHEXAM_BRIDGE_OFF || window.MathExamBridge || !/^https?:$/.test(window.location.protocol)) return;
  const paths=["/trainers/oge-task6-fractions.html","/trainers/oge-task15-triangles.html","/trainers/oge-task24-proofs.html","/trainers/oge-task10-probability.html","/trainers/oge-task11-graphs-trainer.html","/trainers/oge-task12-formulas-trainer.html","/trainers/oge-task14-progressions.html","/trainers/oge-task16-circle.html","/trainers/oge-task17-quadrilaterals.html","/trainers/oge-task18-grid.html","/trainers/oge-task20-equations.html","/trainers/oge-task21-word-problems.html","/trainers/oge-task22-functions-graphs.html","/trainers/oge-task23-geometry-calculations.html","/trainers/oge-task25-geometry.html","/trainers/oge-task7-number-line.html","/trainers/oge-task8-powers-roots.html","/trainers/oge-task9-equations.html","/trainers/oge13-inequalities-series.html","/trainers/task19-trainer.html","/trainers/oge-written-practice.html"];
  if(!paths.includes(window.location.pathname.replace(/index[.]html$/, '')) ||
     document.querySelector('script[data-mathexam-bridge="v1"]')) return;
  const script=document.createElement('script');
  script.dataset.mathexamBridge='v1';
  script.src='/assets/mathexam-bridge.js';
  document.head.append(script);
})();
