// Navigation shared by public pages and the separately hosted learning cabinet.
(() => {
  'use strict';
  const home = location.pathname.startsWith('/learning/') ? 'https://mathexam.space/' : '/';
  const params = new URLSearchParams(location.search);
  if (self !== top || !/^https?:$/.test(location.protocol) ||
      ['embed', 'embedded', 'print'].some(key => /^(1|true)$/.test(params.get(key)))) return;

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
      a{display:inline-flex;align-items:center;min-height:44px;color:#07594e;text-decoration:underline;text-underline-offset:3px}
      .brand{gap:9px;font:bold 25px/1 Georgia,serif;letter-spacing:-1px;color:#122e42;text-decoration:none}
      .mark{display:grid;place-items:center;width:33px;height:33px;border-radius:8px;background:#086457;color:white;box-shadow:0 3px #e4a456;transform:rotate(-6deg);font:bold 23px/1 Georgia,serif}
      a:focus-visible{outline:3px solid #a64710;outline-offset:1px}
      :host([data-compact]) nav{padding:0;background:transparent}
      :host([data-compact]) a{min-height:16px;font:600 12px/16px system-ui;white-space:nowrap}
      @media print{:host{display:none!important}}
    </style><nav aria-label="Навигация по сайту"><a class="brand" href="https://mathexam.space/" target="_self" title="На главную MathExam" aria-label="На главную MathExam"><span class="mark" aria-hidden="true">∑</span>MathExam</a></nav>`;
    const nav = shadow.querySelector('nav');
    shadow.querySelector('.brand').setAttribute('href', home);
    // Reuse the position of the existing masthead when its first link leads home.
    const first = document.querySelector('header a[href]');
    const brand = first && first.origin === location.origin && /^\/(index\.html)?$/.test(first.pathname) &&
      /MathExam/i.test(first.textContent) && first.getBoundingClientRect().height && first.getBoundingClientRect().top < 80;
    const courseReturn = brand && first.closest('.reader-parent')?.querySelector(':scope > a[href]');
    if (brand) {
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
        if (!existingMark) first.prepend(badge, ' ');
      }
      first.setAttribute('aria-label', 'На главную MathExam');
      first.title = 'На главную MathExam';
      if (courseReturn) {
        first.after(host);
      } else if (first.matches('.logo') && first.closest('.site-header')) {
        first.after(host);
      } else {
        // Keep both destinations in the original header column. Extra columns
        // squeeze the board controls and the topic menu on small screens.
        const group = document.createElement('span');
        group.style.cssText = 'display:inline-flex;flex-direction:column;align-items:flex-start;min-width:0;max-width:100%';
        first.before(group);
        group.append(first, host);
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
    }
    const back = courseReturn || document.createElement('a');
    const courseHref = back.getAttribute('href');
    const courseLabel = back.textContent;
    back.target = '_self';
    function update() {
      const api = window.navigation;
      const previous = api?.entries().find(entry => entry.index === api.currentEntry?.index - 1);
      const source = previous?.url || document.referrer;
      const url = source && new URL(source);
      const internal = url && url.origin === location.origin && url.href !== location.href;
      const sectionPage = parent.pathname === location.pathname.replace(/index\.html$/, '');
      const href = internal ? url.pathname + url.search + url.hash : courseHref || (sectionPage ? home : parent.pathname);
      back.setAttribute('href', href);
      back.textContent = internal ? '← Назад' : courseHref ? courseLabel : sectionPage || parent.pathname === '/' ? '← На главную' : '← В раздел';
      back.onclick = internal && (previous || !api && history.length > 1) ? event => {
        if (event.button || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
        event.preventDefault();
        history.back();
      } : null;
      if (!courseReturn) {
        if (!isHome || internal) nav.append(back);
        else back.remove();
      }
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
