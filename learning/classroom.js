// Compatibility entry point. Set flags before deferred lesson code starts.
// The shared module owns link handling, presentation and sharing for both URLs.
(() => {
  'use strict';
  if (window.self !== window.top || document.querySelector('script[src*="/classroom-mode.js"]')) return;
  const query = new URLSearchParams(location.search);
  const projector = query.get('mode') === 'projector' || query.get('projector') === '1';
  if (projector || query.get('mode') === 'class' ||
      ['wl','class','student','clean','embed'].some(key => query.get(key) === '1')) {
    const root = document.documentElement;
    root.dataset.viewMode = 'class';
    root.dataset.hints = query.get('hints') === '0' ? 'off' : 'on';
    if (projector) root.dataset.projector = 'on';
  }
  const script = document.createElement('script');
  script.src = new URL('../shared/classroom-mode.js', document.currentScript.src).href;
  document.head.append(script);
})();
