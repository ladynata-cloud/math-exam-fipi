'use strict';
(function () {
  const options = document.querySelector('.reader-routes');
  if (window.self !== window.top || location.protocol === 'file:') return;
  const q = new URLSearchParams(location.search);
  if (Array.from(q.keys()).some(key => key !== 'place')) return;
  if (document.referrer && new URL(document.referrer).origin === location.origin &&
      !/\/(books\/ege|ege-baza|ege-profil)\//.test(new URL(document.referrer).pathname)) return;
  options.hidden = false;
})();
