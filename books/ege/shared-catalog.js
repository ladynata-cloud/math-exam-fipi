'use strict';
(function () {
  const options = document.querySelector('.reader-routes');
  if (!options || window.self !== window.top || location.protocol === 'file:') return;
  const q = new URLSearchParams(location.search);
  if (Array.from(q.keys()).some(key => key !== 'place')) return;
  if (document.referrer && new URL(document.referrer).origin === location.origin &&
      !/\/(books\/ege|ege-baza|ege-profil)\//.test(new URL(document.referrer).pathname)) return;
  options.hidden = false;

  // Both exams share these printed rounding URLs. A PDF/QR visit often has no
  // referrer. Keep the other book's first action and offer our existing picker
  // in the compact navigation only when it is otherwise below the exercise.
  if (location.pathname !== '/trainers/rounding-stepwise.html') return;
  const bar = document.querySelector('body > nav.oge-wayfinding');
  const main = document.querySelector('body > main');
  if (!bar || bar.hidden || !main || !(main.compareDocumentPosition(options) & Node.DOCUMENT_POSITION_FOLLOWING)) return;
  const marker = document.createComment('EGE catalogue');
  options.before(marker);
  options.id = 'reader-levels';
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = 'ЕГЭ';
  button.setAttribute('aria-label', 'ЕГЭ · выбрать базовый или профильный курс');
  button.setAttribute('aria-controls', options.id);
  button.setAttribute('aria-expanded', 'false');
  button.style.cssText = 'font:650 16px/1.4 system-ui,sans-serif;min-width:44px;min-height:44px;padding:4px 6px;margin-left:auto';
  bar.style.columnGap = '2px';
  bar.setAttribute('aria-label', 'Навигация по курсам');
  bar.append(button);
  const restore = () => {
    if (options.previousSibling === bar) {
      marker.after(options);
      button.focus({preventScroll:true});
    }
    button.setAttribute('aria-expanded', 'false');
  };
  button.addEventListener('click', () => {
    if (options.previousSibling === bar && options.open) {
      options.open = false;
      restore();
      return;
    }
    bar.after(options);
    options.open = true;
    button.setAttribute('aria-expanded', 'true');
    options.querySelector('summary').focus({preventScroll:true});
  });
  options.addEventListener('toggle', () => { if (!options.open) restore(); });
  options.addEventListener('keydown', e => {
    if (e.key === 'Escape' && options.previousSibling === bar) {
      options.open = false;
      restore();
    }
  });
})();
