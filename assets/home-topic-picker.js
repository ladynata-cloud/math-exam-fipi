(() => {
  'use strict';
  const home = document.getElementById('vybor');
  const gallery = document.getElementById('school-discovery');
  const viewer = document.getElementById('home-viewer');
  const viewerTitle = document.getElementById('home-view-title');
  const viewerBack = document.getElementById('home-view-back');
  const viewerLink = document.getElementById('home-view-link');
  const stage = document.getElementById('home-view-stage');
  const links = Array.from(document.querySelectorAll('[data-home-view], .picker-lesson, .mx-practice'));
  let displayedLink = null;
  viewerBack.previousElementSibling.textContent = '← Все темы';
  viewerBack.previousElementSibling.setAttribute('aria-label','К выбору тренажёра');
  viewerLink.textContent = 'В новой вкладке ↗';
  viewerLink.setAttribute('aria-label','Открыть в новой вкладке');

  for (const [index, link] of links.entries()) {
    // The full page owns the draft and the same-tab return from a fraction lesson.
    // Keep the existing position so older #otkryt links reach the same task.
    if (link.pathname === '/trainers/oge-task6-fractions.html') link.setAttribute('data-open-page', '');
    if (link.origin !== location.origin || link.hasAttribute('data-open-page')) continue;
    link.addEventListener('click', event => {
      if (event.defaultPrevented || event.button !== 0 ||
          event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      location.hash = 'otkryt-' + (index + 1);
    });
  }

  // Keep the catalogue in the document while a pupil tries an exercise.
  // Neither the search field nor a student-entered URL is added to history.
  let catalogue = null;
  let sequence = 0;
  let outline = null;
  let activity = null;
  const topicNames = {drobi:'Дроби',schet:'Вычисления',uravneniya:'Уравнения',procenty:'Проценты',geometriya:'Геометрия',ekzameny:'ОГЭ и ЕГЭ'};
  const isCatalog = link => link.pathname === '/trainers/' || link.pathname === '/trainers/index.html';
  const inShelf = () => displayedLink && isCatalog(displayedLink) && location.hash === '#otkryt-1';
  function studyURL(value) {
    try {
      const u = new URL(value, location.origin);
      const routeForVpr = u.pathname === '/trainers/vpr-math/index.html' && /^\?route=g(?:5|6|7u?|8u?|10)$/.test(u.search);
      if (u.origin !== location.origin || u.username || u.password || (u.search && !routeForVpr) ||
          !/^\/(?:trainers|topics|foundations|equations|geometry-course|grade7|school|courses|vpr|stereo-course|geometry-merzlyak|geometry-pogorelov|azbuka-postroeniy-reviewed|oge|ege-baza|ege-profil|pedagogam|widgets|learning\/grade6-percent-proportions)\//.test(u.pathname) ||
          /(?:board|api|invite|login|room|teacher|testing-hub|preview|offline|print|export)/i.test(u.pathname) ||
          !/^(?:|#[a-z0-9_-]+)$/i.test(u.hash) ||
          !/^\/[a-z0-9._/-]+$/i.test(u.pathname) ||
          !/(?:\/|\.html)$/i.test(u.pathname)) return null;
      return u.href;
    } catch (_) { return null; }
  }
  function backToCatalogue(restoreFocus) {
    if (!activity) return;
    const { frame, source, top, left } = activity;
    activity = null;
    frame.remove();
    if (!catalogue) return;
    catalogue.hidden = false;
    viewerTitle.textContent = 'Каталог тренажёров';
    viewerBack.hidden = true;
    viewerLink.href = displayedLink.href;
    if (restoreFocus) {
      try {
        catalogue.contentWindow.scrollTo({top,left,behavior:'instant'});
        source.focus({preventScroll:true});
      } catch (_) { viewerTitle.focus({preventScroll:true}); }
    }
  }
  function exerciseFrame(entry) {
    if (!catalogue || !inShelf() || activity) return;
    const url = studyURL(entry.source.href);
    if (!url || url !== entry.url) return;
    const frame = document.createElement('iframe');
    frame.title = entry.label;
    frame.src = url;
    activity = {...entry,frame};
    catalogue.hidden = true;
    viewerTitle.textContent = entry.label;
    viewerLink.href = url;
    viewerBack.hidden = false;
    viewerBack.textContent = '← К каталогу';
    viewerBack.href = '#otkryt-1';
    frame.addEventListener('load', () => {
      if (activity?.frame !== frame) return;
      try {
        const here = frame.contentWindow.location;
        if (here.origin === location.origin && ['/', '/index.html'].includes(here.pathname)) {
          location.hash = here.hash || 'vybor';
        } else if (here.origin === location.origin && isCatalog(here)) {
          returnFromActivity();
        } else {
          const link = studyURL(here.href);
          viewerLink.href = link || entry.url;
          if (link && link !== entry.url) viewerTitle.textContent = frame.contentDocument.title.split(' · ')[0] || entry.label;
        }
      } catch (_) { viewerLink.href = entry.url; }
    });
    stage.append(frame);
    viewerBack.focus({preventScroll:true});
  }
  function returnFromActivity() {
    if (!activity) return;
    const marker = window.navigation?.entries?.().find(item=>item.key === activity.sourceKey);
    if (marker && marker.url === location.href && marker.index < window.navigation.currentEntry.index) {
      window.navigation.traverseTo(marker.key).finished.catch(() => backToCatalogue(true));
    } else backToCatalogue(true);
  }
  viewerBack.addEventListener('click',event => {
    if (!activity || event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    returnFromActivity();
  });
  function keepCatalogue(frame) {
    const doc = frame.contentDocument;
    if (!doc || !doc.getElementById('catalog')) return;
    catalogue = frame;
    for (const link of doc.querySelectorAll('a[href*="?start=strips"]')) {
      link.target = '_blank'; link.rel = 'noopener noreferrer';
      link.append(doc.createTextNode(' ↗'));
      link.setAttribute('aria-label',link.textContent.trim().replace(/↗$/,'') + ' (откроется в новой вкладке)');
    }
    doc.addEventListener('click', event => {
      const source = event.target.closest?.('a[href]');
      if (!source || activity || !inShelf() || event.defaultPrevented || event.button ||
          event.ctrlKey || event.metaKey || event.altKey || event.shiftKey ||
          source.hasAttribute('download') || (source.target && source.target !== '_self')) return;
      const url = studyURL(source.href);
      if (source.origin === location.origin && (isCatalog(source) ||
          source.pathname === '/' || source.pathname === '/index.html')) return;
      if (!url) {
        // For example, fraction strips require the top-level window. Preserve
        // the open catalogue, its filters and scroll without copying a query.
        if (source.protocol === 'https:' || source.protocol === 'http:') {
          source.target = '_blank';
          source.rel = 'noopener noreferrer';
        }
        return;
      }
      event.preventDefault();
      const sourceKey = window.navigation?.currentEntry?.key || 'catalogue-' + (++sequence);
      const label = (source.closest('[data-card]')?.querySelector('h3')?.textContent ||
        source.querySelector('span')?.textContent || source.textContent).trim().slice(0,120);
      const entry = {
        source,url,label,sourceKey,top:frame.contentWindow.scrollY,left:frame.contentWindow.scrollX
      };
      outline = entry;
      if (sourceKey) {
        try {
          // One in-memory entry for Back/Forward. Never replace a lesson's own state.
          history.pushState({mxShelfFrom:sourceKey},'',location.href);
        } catch (_) { entry.sourceKey = null; }
      }
      exerciseFrame(entry);
    });
  }
  window.addEventListener('popstate',event => {
    if (!outline || !inShelf()) return;
    if (event.state?.mxShelfFrom && event.state.mxShelfFrom === outline.sourceKey) exerciseFrame(outline);
    else backToCatalogue(true);
  });

  function mount(link) {
    const topic = link.closest('.picker-topic');
    const fromGallery = gallery.contains(link);
    const title = (link.querySelector('.lesson-title') ?? link).textContent.trim();
    viewerTitle.textContent = title;
    viewerBack.hidden = !topic && !fromGallery;
    viewerBack.textContent = fromGallery ? '← К примерам' : '← ' + (topicNames[topic?.id] || 'К теме');
    viewerBack.href = '#' + (topic?.id ?? gallery.id);
    viewerLink.href = link.href;
    document.body.classList.add('home-view-open');
    viewer.hidden = false;
    if (displayedLink === link) return;
    clearShelf();
    const frame = document.createElement('iframe');
    frame.title = title;
    if (isCatalog(link)) frame.dataset.mxShelf = 'catalog';
    frame.src = link.href;
    // The site's own home links should leave the viewer, including from the catalog.
    frame.addEventListener('load', () => {
      try {
        const current = frame.contentWindow.location;
        if (isCatalog(link) && current.origin === location.origin && isCatalog(current)) keepCatalogue(frame);
        if (current.origin === location.origin && ['/', '/index.html'].includes(current.pathname)) {
          location.hash = current.hash || 'vybor';
        }
      } catch {
        // This frame followed a link to a different site. The return controls remain available.
      }
    });
    stage.replaceChildren(frame);
    displayedLink = link;
  }

  function clearShelf() {
    activity = null;
    outline = null;
    catalogue = null;
  }

  function update(moveFocus) {
    const route = /^#otkryt-(\d+)$/.exec(location.hash);
    const link = route && links[Number(route[1]) - 1];
    if (link && link.origin === location.origin) {
      // Preserve previously bookmarked picker positions for full-page lessons.
      if (link.hasAttribute('data-open-page')) {
        location.replace(link.href);
        return;
      }
      mount(link);
      if (moveFocus) viewerTitle.focus({ preventScroll: true });
      return;
    }

    clearShelf();
    viewer.hidden = true;
    document.body.classList.remove('home-view-open');
    stage.replaceChildren();
    const previous = displayedLink;
    displayedLink = null;
    if (!moveFocus) return;
    const target = document.querySelector(':target');
    const topic = target?.closest('.picker-topic');
    const section = topic ?? (target && gallery.contains(target) ? gallery : home);
    if (previous && section.contains(previous) && previous.getClientRects().length) {
      previous.focus();
    } else if (!target || target === home || topic || target === gallery) {
      section.querySelector('[tabindex="-1"]')?.focus({ preventScroll: true });
      if (section !== gallery) window.scrollTo(0, 0);
    }
  }

  window.addEventListener('hashchange', () => update(true));
  update(false);
})();
