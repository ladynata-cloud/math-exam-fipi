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

  for (const [index, link] of links.entries()) {
    if (link.origin !== location.origin || link.hasAttribute('data-open-page')) continue;
    link.addEventListener('click', event => {
      if (event.defaultPrevented || event.button !== 0 ||
          event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      location.hash = 'otkryt-' + (index + 1);
    });
  }

  function mount(link) {
    const topic = link.closest('.picker-topic');
    const fromInline = !!link.closest(".picker-sample");
    const fromGallery = gallery.contains(link) || fromInline;
    const title = (link.querySelector('.lesson-title') ?? link).textContent.trim();
    viewerTitle.textContent = title;
    viewerBack.hidden = !topic && !fromGallery;
    viewerBack.textContent = fromGallery ? 'К примерам' : 'Назад к теме';
    viewerBack.href = '#' + (topic?.id ?? (fromInline ? home.id : gallery.id));
    viewerLink.href = link.href;
    document.body.classList.add('home-view-open');
    viewer.hidden = false;
    if (displayedLink === link) return;
    const frame = document.createElement('iframe');
    frame.title = title;
    frame.src = link.href;
    // The site's own home links should leave the viewer, including from the catalog.
    frame.addEventListener('load', () => {
      try {
        const current = frame.contentWindow.location;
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
