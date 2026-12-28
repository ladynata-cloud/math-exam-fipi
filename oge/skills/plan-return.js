// Run before the lesson normalizes the query. Only an exact public launch
// from the plan can add a link. No account, task or return URL is recorded.
(function () {
  'use strict';
  const plan = '/#learning-journey';
  const nav = window.navigation;
  const menu = document.querySelector('[data-skill-navigation]');
  if (!menu || window.top !== window || !nav?.currentEntry || !/^https?:$/.test(location.protocol) ||
      window.MathExamBookEdition || history.state?.ogeSkillsNoTransfer ||
      document.referrer !== location.origin + '/' ||
      !['/oge/skills/?topic=n6', '/oge/skills/?topic=n9'].some(path => location.href === location.origin + path)) return;
  const previous = nav.entries()[nav.currentEntry.index - 1];
  if (!previous || previous.sameDocument || previous.url !== location.origin + plan) return;

  // On reload a different launch might already have lost its extra parameters.
  // As on the rest of the site, remember only the public plan marker.
  const entry = nav.currentEntry;
  try {
    const state = entry.getState();
    if (performance.getEntriesByType('navigation')[0]?.type !== 'navigate') {
      if (!state?.mathExamReturn?.plan) return;
    } else if (!state) {
      nav.updateCurrentEntry({state:{mathExamReturn:{plan:true}}});
    }
  } catch (_) { return; }

  const link = document.createElement('a');
  link.href = plan;
  link.textContent = '← К плану занятий';
  link.setAttribute('data-plan-return','');
  link.addEventListener('click', event => {
    if (event.defaultPrevented || event.button || event.ctrlKey || event.shiftKey || event.altKey || event.metaKey) return;
    const target = nav.entries().find(item => item.key === previous.key &&
      item.url === location.origin + plan && item.index < nav.currentEntry.index);
    if (!target) return;
    event.preventDefault();
    nav.traverseTo(target.key).finished.catch(() => location.assign(plan));
  });
  menu.prepend(link);
})();
