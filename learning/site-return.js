// Navigation shared by public pages and the separately hosted learning cabinet.
(() => {
  'use strict';
  const home = location.pathname.startsWith('/learning/') ? 'https://mathexam.space/' : '/';
  const params = new URLSearchParams(location.search);
  if (self !== top || !/^https?:$/.test(location.protocol) ||
      ['embed', 'embedded', 'print', 'board'].some(key => /^(1|true)$/.test(params.get(key)))) return;

  function mount() {
    if (!document.body || document.getElementById('mx-site-return')) return;
    const cabinet = location.pathname.startsWith('/learning/');
    const section = location.pathname.split('/')[1];
    const hubs = ['books', 'courses', 'ege-baza', 'ege-profil', 'equations', 'exam-lab',
      'foundations', 'geometry-course', 'kollegam', 'laboratory', 'lessons', 'novinki',
      'oge', 'pedagogam', 'praktika', 'school-discovery', 'stereo-course', 'topics', 'trainers', 'vpr'];
    const parent = cabinet ? new URL('/learning/', location.origin) :
      new URL(hubs.includes(section) ? '/' + section + '/' : '/', location.origin);
    const isHome = !cabinet && /^\/(index\.html)?$/.test(location.pathname);
    const host = document.createElement('div');
    host.id = 'mx-site-return';
    const shadow = host.attachShadow({mode:'open'});
    shadow.innerHTML = `<style>
      :host{display:block;box-sizing:border-box;text-align:left;min-width:0;grid-column:1/-1;flex:none}
      nav{display:flex;flex-wrap:wrap;align-items:center;gap:2px 14px;background:#fffefa;padding:0 12px;font:600 14px/1.2 system-ui;color:#122e42}
      button{cursor:pointer;border:0;background:transparent;padding:0;font:inherit}
      a,button{display:inline-flex;align-items:center;min-height:44px;color:#07594e;text-decoration:underline;text-underline-offset:3px}
      .brand{gap:9px;font:bold 25px/1 Georgia,serif;letter-spacing:-1px;color:#122e42;text-decoration:none}
      .mark{display:grid;place-items:center;width:33px;height:33px;border-radius:8px;background:#086457;color:white;box-shadow:0 3px #e4a456;transform:rotate(-6deg);font:bold 23px/1 Georgia,serif}
      :is(a,button):focus-visible{outline:3px solid #a64710;outline-offset:1px}
      :host([data-compact]) nav{padding:0;background:transparent}
      :host([data-compact]) :is(a,button){min-height:16px;font:600 12px/16px system-ui;white-space:nowrap}
      :host([data-cabinet]) nav{padding:0;background:transparent;gap:0 8px}
      :host([data-cabinet]) a,:host([data-cabinet]) button{min-height:24px}
      :host([data-cabinet]) .brand{font-size:18px;gap:6px}
      :host([data-cabinet]) .mark{height:22px;width:22px;font-size:16px;border-radius:6px}
      :host([data-textbook]) nav{padding:0;background:transparent;gap:0 5px}
      :host([data-textbook]) a,:host([data-textbook]) button{min-height:24px}
      :host([data-textbook]) .brand{font-size:17px;gap:5px}
      :host([data-textbook]) .mark{width:22px;height:22px;font-size:16px;border-radius:5px}
      @media print{:host{display:none!important}}
    </style><nav aria-label="Навигация по сайту"><a class="brand" href="https://mathexam.space/" target="_self" title="На главную MathExam" aria-label="На главную MathExam"><span class="mark" aria-hidden="true">∑</span>MathExam</a></nav>`;
    const viewerBar = isHome && document.querySelector('#home-viewer .home-view-bar .container');
    if (viewerBar && !viewerBar.querySelector('.home-view-home')) {
      // The exercise viewer has its own header while the main one is hidden.
      const viewerHome = shadow.querySelector('.brand').cloneNode(true);
      viewerHome.className = 'home-view-home';
      viewerHome.querySelector('.mark').className = 'logo-mark';
      viewerBar.prepend(viewerHome);
    }
    const nav = shadow.querySelector('nav');
    shadow.querySelector('.brand').setAttribute('href', home);
    // Reuse the position of the existing masthead when its first link leads home.
    const examHome = document.querySelector('body > nav.oge-wayfinding:not([hidden]) > a[href="/"]');
    const examPosition = examHome?.getBoundingClientRect();
    // A few books have this same OGE link row in their footer.
    const examBar = examPosition?.height && examPosition.top + window.scrollY < 100 ? examHome.parentElement : null;
    const first = examBar ? examHome : document.querySelector('.reader-parent a.path-home') || document.querySelector('header a[href]');
    const brand = first && first.origin === location.origin && /^\/(index\.html)?$/.test(first.pathname) &&
      (examBar || /MathExam/i.test(first.textContent) && (first.matches('.path-home, .site-header .logo') ||
       first.getBoundingClientRect().height && first.getBoundingClientRect().top < 80));
    const courseReturn = brand && first.closest('.reader-parent')?.querySelector(':scope > a[href]');
    const cabinetHeader = cabinet && first?.closest('.app-header, .parent-header');
    const geometryHome = section === 'geometry-course' && first?.matches('header.topbar > a.brand') &&
      [...first.parentElement.querySelectorAll('.toplinks > a')].find(a => a.origin === location.origin && a.pathname === '/');
    const textbookNav = location.pathname.startsWith('/geometry-course/textbook/') &&
      document.querySelector('body > nav.course-nav');
    if (textbookNav) {
      // Share the course menu so the full problem and drawing still fit on the first screen.
      host.dataset.textbook = '';
      host.style.gridColumn = 'auto';
      const style = document.createElement('style');
      style.textContent = '@media(max-width:600px){nav.course-nav:has(>#mx-site-return){display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-items:center;column-gap:8px;font-size:14px}nav.course-nav:has(>#mx-site-return)>a{line-height:1.25}}';
      document.head.append(style);
      textbookNav.prepend(host);
    } else if (geometryHome) {
      // The atlas already links to the same course twice. Use its existing two header slots.
      const column = document.createElement('div');
      column.style.cssText = 'display:flex;flex-direction:column;align-items:flex-start;flex:none';
      first.replaceWith(column);
      column.append(geometryHome, host);
      geometryHome.classList.add('brand');
      geometryHome.style.font = 'bold 16px/1 Georgia, serif';
      const style = document.createElement('style');
      style.textContent = 'header.topbar .brand:has(>.mark)::before{content:none!important}';
      document.head.append(style);
      geometryHome.setAttribute('href', '/');
      geometryHome.target = '_self';
      const brandLink = shadow.querySelector('.brand');
      geometryHome.title = geometryHome.ariaLabel = brandLink.title;
      const badge = brandLink.querySelector('.mark');
      badge.style.cssText = 'display:inline-grid;place-items:center;width:25px;height:25px;border-radius:6px;background:#086457;color:white;box-shadow:0 2px #e4a456;transform:rotate(-6deg);font:bold 18px/1 Georgia,serif';
      geometryHome.replaceChildren(badge, ' MathExam');
      brandLink.remove();
      host.dataset.compact = '';
    } else if (cabinetHeader && first.matches('.brand')) {
      // The branded site link and the local cabinet link share the old brand column.
      const group = document.createElement('div');
      group.style.cssText = 'display:flex;align-items:flex-start;flex-direction:column;min-width:0';
      first.before(group);
      group.append(host, first);
      host.dataset.cabinet = '';
      first.textContent = 'Мой кабинет';
      first.style.cssText = 'display:inline-flex;min-height:0;margin:0;padding:0;font:600 12px/16px system-ui;text-decoration:underline';
    } else if (examBar) {
      // Preserve the book's original links, text, markup and keyboard sequence.
      // The web wordmark decorates its existing home link without changing the reader.
      const style = document.createElement('style');
      style.textContent = `
        body > nav.oge-wayfinding > a[href="/"]{order:-1;gap:4px;font-size:0!important;text-decoration:none!important}
        body > nav.oge-wayfinding > a[href="/"]::before{content:"∑" / "";display:inline-grid;place-items:center;width:22px;height:22px;border-radius:5px;background:#086457;color:white;box-shadow:0 2px #e4a456;transform:rotate(-6deg);font:bold 16px/1 Georgia,serif}
        body > nav.oge-wayfinding > a[href="/"]::after{content:"MathExam" / "";color:#122e42;font:bold 15px/1 Georgia,serif}
        body:has(#mx-site-return[data-exam-back]) > nav.oge-wayfinding::after{content:"";flex:0 0 54px;order:2}
      `;
      document.head.append(style);
      shadow.querySelector('.brand').remove();
      host.dataset.compact = '';
      host.style.cssText = 'position:absolute;z-index:2;margin:0;width:max-content';
      document.body.append(host);
      function placeBack() {
        const row = examBar.getBoundingClientRect();
        const origin = host.offsetParent?.getBoundingClientRect();
        const anchoredToBody = !host.offsetParent || host.offsetParent === document.body && getComputedStyle(document.body).position === 'static';
        const x = anchoredToBody ? -scrollX : origin.left;
        const y = anchoredToBody ? -scrollY : origin.top;
        host.style.left = (row.right - x - parseFloat(getComputedStyle(examBar).paddingRight) - host.offsetWidth) + 'px';
        host.style.top = (row.top - y + (row.height - host.offsetHeight) / 2) + 'px';
      }
      if (window.ResizeObserver) {
        const observer = new ResizeObserver(placeBack);
        observer.observe(examBar);
        observer.observe(host);
      }
      window.addEventListener('resize', placeBack);
      window.addEventListener('pageshow', placeBack);
    } else if (brand) {
      // Keep the authored link interactive for its existing callers and handlers.
      const label = shadow.querySelector('.brand');
      if (!first.querySelector('.logo-mark')) {
        const existingMark = first.querySelector('.brand-mark') ||
          [...first.children].find(child => /^[∑Σ]$/.test(child.textContent.trim()));
        const leading = first.firstChild;
        if (!existingMark && leading?.nodeType === Node.TEXT_NODE)
          leading.textContent = leading.textContent.replace(/^\s*[∑Σ]\s*/, '');
        const badge = existingMark || document.createElement('span');
        badge.setAttribute('aria-hidden', 'true');
        badge.textContent = '∑';
        badge.style.cssText = 'display:inline-grid;place-items:center;vertical-align:middle;width:33px;height:33px;border-radius:8px;background:#086457;color:white;box-shadow:0 3px #e4a456;transform:rotate(-6deg);font:bold 23px/1 Georgia,serif';
        if (!existingMark) {
          const graphic = first.querySelector(':scope > svg[aria-hidden="true"]');
          if (graphic) graphic.replaceWith(badge);
          else first.prepend(badge, ' ');
        }
      }
      if (!first.hasAttribute('aria-label')) first.setAttribute('aria-label', 'На главную MathExam');
      first.title = 'На главную MathExam';
      if (courseReturn) {
        // Keep the logo, course return and history button on the existing line.
        const row = courseReturn.parentElement;
        row.style.columnGap = '4px';
        row.style.flexWrap = 'nowrap';
        first.style.cssText += ';display:inline-flex;align-items:center;gap:4px;min-height:44px;font-size:16px';
        const mark = first.querySelector('[aria-hidden="true"]');
        if (mark) mark.style.cssText += ';width:21px;height:21px;font-size:16px';
        courseReturn.after(host);
        host.dataset.compact = '';
      } else if (document.body.classList.contains('oge-home') && first.matches('.site-header .logo')) {
        // Reserve one brand column so Back cannot wrap the course menu onto another line.
        const column = document.createElement('div');
        column.style.cssText = 'display:flex;flex-direction:column;align-items:flex-start;flex:none';
        first.before(column);
        column.append(first, host);
        host.dataset.compact = '';
      } else if (first.matches('.logo') && first.closest('.site-header')) {
        first.after(host);
      } else {
        // Keep both destinations in the original header column. Extra columns
        // squeeze the board controls and the topic menu on small screens.
        const group = document.createElement('span');
        group.className = 'mx-return-brand-group';
        group.style.display = 'inline-flex';
        const style = document.createElement('style');
        style.textContent = '.mx-return-brand-group{display:inline-flex;flex-direction:column;align-items:flex-start;min-width:0;max-width:100%}@media(min-width:760px){.mx-return-brand-group{flex-direction:row;align-items:center;gap:10px}}';
        document.head.append(style);
        first.before(group);
        group.append(first, host);
        if (first.hasAttribute('data-mathexam-home-link')) {
          first.style.minHeight = '44px';
          group.parentElement.style.minHeight = 'max-content';
        }
        host.dataset.compact = '';
        const mark = first.querySelector('[aria-hidden="true"]');
        if (mark && /^[∑Σ]$/.test(mark.textContent.trim())) {
          mark.style.width = '1.25em';
          mark.style.height = '1.25em';
          mark.style.fontSize = '16px';
        }
        if (first.matches('.workspace-brand')) {
          first.style.cssText = 'min-height:0;height:20px;line-height:20px;gap:4px';
        }
      }
      label.remove();
    } else {
      const bodyStyle = getComputedStyle(document.body);
      const row = bodyStyle.display.includes('flex') && bodyStyle.flexDirection.startsWith('row');
      const container = row && (document.querySelector('main') || document.body.querySelector(':scope > div')) || document.body;
      container.prepend(host);
      if (location.pathname === '/stereo-course/textbook/' || location.pathname === '/stereo-course/textbook/index.html') {
        // The return row sits below the topic guide. Keep the entire diagram
        // visible on narrow phones without reducing text or touch targets.
        const style = document.createElement('style');
        style.textContent = '@media(max-width:430px){body>#mx-site-return~#textbook-app.textbook-reading .textbook-lesson-header{margin-block:2px}}';
        document.head.append(style);
      }
      if (location.pathname === '/trainers/oge-basics/fraction-common-denominator.html') {
        // Keep the first answer button visible on short phones when the masthead is above it.
        const style = document.createElement('style');
        style.textContent = '@media(max-height:700px){body.fs-show-entry:has(>#mx-site-return) .wrap{padding-top:0}}';
        document.head.append(style);
      }
    }
    const sectionLink = document.createElement('a');
    sectionLink.target = '_self';
    sectionLink.href = parent.pathname;
    sectionLink.textContent = '← В раздел';
    const back = document.createElement('button');
    back.type = 'button';
    back.textContent = '← Назад';

    // Older browsers expose only the total history length (including Forward).
    // Isolate the fallback from history.state, which also stores lesson drafts and grade selections.
    const initialHash = location.hash;
    let knownArrival = false;
    if (!window.navigation) {
      const key = 'mathexam.siteReturnArrival';
      try {
        const pending = sessionStorage.getItem(key);
        sessionStorage.removeItem(key);
        const arrivalKey = key + ':' + location.pathname;
        const visit = performance.getEntriesByType('navigation')[0]?.type;
        if (pending === location.pathname && !document.referrer) {
          knownArrival = true;
          sessionStorage.setItem(arrivalKey, '1');
        } else if (visit === 'back_forward' || visit === 'reload') {
          knownArrival = sessionStorage.getItem(arrivalKey) === '1';
        } else {
          sessionStorage.removeItem(arrivalKey);
        }
        document.addEventListener('click', event => {
          const a = event.composedPath().find(node => node instanceof HTMLAnchorElement);
          if (!a || event.defaultPrevented || event.button || event.ctrlKey || event.metaKey ||
              event.shiftKey || event.altKey || a.hasAttribute('download')) return;
          if (a.origin === location.origin && (!a.target || a.target === '_self'))
            sessionStorage.setItem(key, a.pathname);
          else sessionStorage.removeItem(key);
        });
      } catch { /* Storage may be unavailable. The referrer still identifies ordinary visits. */ }
    }

    function update() {
      const api = window.navigation;
      const previous = api?.entries().find(entry => entry.index === api.currentEntry?.index - 1);
      const source = previous?.url || document.referrer;
      const url = source && new URL(source);
      // Same-origin history entries can hide their URL under no-referrer.
      const internal = url && url.origin === location.origin && url.href !== location.href;
      const canReturn = Boolean(previous) || (!api && history.length > 1 && (knownArrival || internal || location.hash !== initialHash));
      back.remove();
      sectionLink.remove();
      if (canReturn || internal) {
        back.onclick = () => {
          if (canReturn) history.back();
          else location.assign(url.href);
        };
        nav.append(back);
      } else if (!isHome && !courseReturn && !examBar && parent.pathname !== '/' &&
                 parent.pathname !== location.pathname.replace(/index\.html$/, '')) {
        nav.append(sectionLink);
      }
      if (examBar) host.toggleAttribute('data-exam-back', Boolean(back.parentNode));
      host.style.display = nav.childElementCount ? 'block' : 'none';
    }
    update();
    window.addEventListener('pageshow', update);
    window.addEventListener('hashchange', update);
    window.navigation?.addEventListener('currententrychange', update);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, {once:true});
  else mount();
})();
