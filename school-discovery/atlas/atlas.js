// Fable's goal → group → skill flow uses the site's graph and real anchor history.
(function mountSkillAtlas(root, atlas) {
  'use strict';
  if (!root || !atlas) return;
  const {graph, regions} = atlas;
  const view = root.querySelector('#atlas-view');
  const scene = root.querySelector('#scene');
  const heading = root.querySelector('#atlas-title');
  const intro = root.querySelector('#atlas-intro');
  const crumbs = root.querySelector('#breadcrumbs');
  const preview = document.documentElement.hasAttribute('data-preview');
  const publicUrl = url => preview && url.startsWith('/') ? 'https://mathexam.space' + url : url;
  const labUrl = id => preview ? '#lab/' + id : './visual-lab/#' + id;
  let depth = 0;
  function element(tag, value, className) {
    const el = document.createElement(tag);
    if (value) el.textContent = value;
    if (className) el.className = className;
    return el;
  }
  function link(href, title, style) {
    const a = element('a', title, style);
    a.href = href;
    return a;
  }
  function trail(area, section, id) {
    return '#area/' + area + (id ? '/skill/' + id : section ? '/topic/' + section : '');
  }
  function groupFor(area, id) {
    return atlas.groups(area).find(g => g.nodes.some(n => n.id === id));
  }
  function parse() {
    const parts = location.hash.slice(1).split('/');
    if (preview && parts.length === 2 && parts[0] === 'lab' && ['witness','growth'].includes(parts[1])) return {lab:parts[1]};
    if (parts[0] !== 'area' || !graph.goal(parts[1])) return {};
    const area = parts[1];
    if (parts.length === 4 && parts[2] === 'skill') {
      const group = groupFor(area, parts[3]);
      if (group) return {area, group, node:graph.find(parts[3])};
    }
    if (parts.length === 4 && parts[2] === 'topic') {
      const group = atlas.groups(area).find(g => g.id === parts[3]);
      if (group) return {area, group};
    }
    return {area};
  }
  function title(text, note) {
    heading.textContent = text;
    intro.textContent = note || '';
    intro.hidden = !note;
    document.title = text + ' · Карта навыков MathExam';
  }
  function breadcrumb(label, href) {
    if (crumbs.childElementCount) {
      const divider = element('span','›');
      divider.setAttribute('aria-hidden','true');
      crumbs.append(divider);
    }
    const item = href ? link(href,label) : element('span',label);
    if (!href) item.setAttribute('aria-current','page');
    crumbs.append(item);
  }
  function skills(area, nodes) {
    const panel = element('div','','skills atlas-plane');
    nodes.forEach(n => {
      const a = link(trail(area,null,n.id),n.title,'skill-link');
      const arrow = element('b','→');
      arrow.setAttribute('aria-hidden','true');
      a.append(arrow);
      panel.append(a);
    });
    return panel;
  }
  function renderGoalsLevel() {
    title('Карта навыков','Выберите направление. На карте каждого навыка есть упражнение и темы, которые помогут в нём разобраться.');
    const panel = element('div','','region-map atlas-plane');
    for (const g of graph.goals) {
      const [name, note, symbol] = regions[g.id];
      const a = link(trail(g.id),'','region');
      const sigil = element('span',symbol,'sigil');
      sigil.setAttribute('aria-hidden','true');
      a.append(sigil,element('strong',name),element('small',note));
      panel.append(a);
    }
    view.append(panel);
  }
  function renderGroupsLevel(area) {
    const groups = atlas.groups(area);
    title(regions[area][0], groups.length === 1 ? 'Выберите навык.' : 'Выберите тему или перейдите к первому упражнению.');
    if (groups.length === 1) {
      view.append(skills(area,groups[0].nodes));
      return;
    }
    const panel = element('div','','skills atlas-plane');
    groups.forEach(group => panel.append(link(trail(area,group.id),group.name,'skill-link')));
    view.append(panel);
    const start = graph.find(graph.goal(area).start);
    view.append(link(trail(area,null,start.id),'Начать с темы «' + start.title + '»','related'));
  }
  function renderNodeDetail(area, node) {
    const exercise = atlas.route(area,node.id);
    title(node.title);
    const layout = element('div','','atlas-content');
    const main = element('section','','primary');
    main.append(element('h2','Попробуйте сейчас'),link(publicUrl(exercise.href),exercise.action,'launch'));
    const branch = element('section','','branch');
    if (node.before.length) {
      branch.append(element('h2','Что пригодится'));
      for (const id of node.before) {
        const targetArea = atlas.areaFor(area,id);
        branch.append(link(trail(targetArea,null,id),graph.find(id).title,'related'));
      }
    } else {
      branch.append(element('h2','С чего начать'),element('p','Этот навык можно попробовать сразу.'));
    }
    layout.append(main,branch);
    view.append(layout);
    const extras = element('nav','','secondary');
    extras.setAttribute('aria-label','Другие учебные шаги');
    if (atlas.labs[node.id]) {
      const lab = atlas.labs[node.id];
      extras.append(link(labUrl(lab),lab === 'witness' ? 'Найти контрпример' : 'Исследовать разности'));
    }
    if (!preview && ['foundations','school'].includes(area)) {
      for (const [lessonId,label] of atlas.foundationLessons[node.id] || []) {
        extras.append(link('/foundations/?lesson=' + lessonId + '#course-5-6',label));
      }
    }
    if (!preview) {
      for (const lab of window.MathExamHomePractice?.[node.id] || []) {
        if ((area === 'foundations' && lab.age !== '1–4') || (area === 'school' && lab.age !== '5–6')) continue;
        extras.append(link(lab.href,'Домашнее занятие · ' + lab.title + ' (' + lab.age + ' кл.)'));
      }
    }
    if (node.id === 'stereo') extras.append(link(publicUrl('/stereo-course/textbook/'),'Открыть учебник по стереометрии'));
    const next = graph.next(area,node.id);
    if (next) extras.append(link(trail(atlas.areaFor(area,next.id),null,next.id),'Дальше по маршруту · ' + next.title));
    if (extras.childElementCount) view.append(extras);
  }
  function render(initial) {
    const {area,group,node,lab} = parse();
    crumbs.replaceChildren();
    view.replaceChildren();
    breadcrumb('Вся карта',area || lab ? '#map' : null);
    if (lab) {
      const frame = element('iframe');
      frame.title = 'Азбука наглядности';
      frame.className = 'lab-frame';
      frame.srcdoc = window.MathExamLabDocument.replace('<html lang="ru"', '<html data-initial-lab="' + lab + '" lang="ru"');
      title(lab === 'growth' ? 'Исследовать разности' : 'Найти контрпример');
      breadcrumb('Азбука наглядности');
      view.append(frame);
    } else if (!area) renderGoalsLevel();
    else {
      breadcrumb(regions[area][0],group ? trail(area) : null);
      if (node) {
        if (atlas.groups(area).length > 1) breadcrumb(group.name,trail(area,group.id));
        breadcrumb(node.title);
        renderNodeDetail(area,node);
      } else if (group) {
        breadcrumb(group.name);
        title(group.name,'Выберите навык.');
        view.append(skills(area,group.nodes));
      } else renderGroupsLevel(area);
    }
    const newDepth = node ? 3 : group ? 2 : area || lab ? 1 : 0;
    if (!initial) {
      heading.focus({preventScroll:true});
      if (root.getBoundingClientRect().bottom < 100 || heading.getBoundingClientRect().top < 0) heading.scrollIntoView({block:'start'});
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches && scene.animate) {
        scene.animate([{opacity:.55,transform:newDepth >= depth ? 'scale(.92)' : 'scale(1.06)'},{opacity:1,transform:'scale(1)'}],{duration:210,easing:'ease-out'});
      }
    }
    depth = newDepth;
  }
  document.querySelector('.skip').addEventListener('click', event => {
    event.preventDefault();
    heading.focus();
  });
  root.addEventListener('click', event => {
    const selected = event.target.closest('a');
    if (!selected || !selected.hash || !scene.contains(selected)) return;
    const tile = selected.getBoundingClientRect(), box = scene.getBoundingClientRect();
    scene.style.setProperty('--fx', (tile.left + tile.width/2 - box.left) + 'px');
    scene.style.setProperty('--fy', (tile.top + tile.height/2 - box.top) + 'px');
  });
  addEventListener('hashchange', () => render(false));
  render(true);
})(document.querySelector('#atlas'), window.MathExamAtlas);
