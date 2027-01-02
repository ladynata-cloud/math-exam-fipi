// A generated exam sheet mounts after the native HTML on DOMContentLoaded.
// Keep the reading order the same with either rendering and no links inside a board.
document.addEventListener('DOMContentLoaded', function () {
  const guide = document.querySelector('.mx-oge-week');
  if (!guide) return;
  if (window.self !== window.top || new URLSearchParams(location.search).get('board') === '1') {
    guide.hidden = true;
    const link = document.querySelector('.plots-link[href="#week"]');
    if (link) link.hidden = true;
    return;
  }
  const sheet = document.querySelector('.pv-shell');
  if (sheet) sheet.after(guide);
}, {once:true});

// MathExam · return and help, registry v1
;(() => {
  if(typeof document==='undefined' || typeof window==='undefined' || window.self!==window.top ||
      window.MATHEXAM_BRIDGE_OFF || window.MathExamBridge || !/^https?:$/.test(window.location.protocol)) return;
  const paths=["/trainers/oge-1-5-trainers/practice-1-5-apartments.html","/trainers/oge-1-5-trainers/practice-1-5-land-plots.html","/trainers/oge-1-5-trainers/practice-1-5-paper-sheets.html","/trainers/oge-1-5-trainers/practice-1-5-roads-grid.html","/trainers/oge-1-5-trainers/practice-1-5-roads-schema.html","/trainers/oge-1-5-trainers/practice-1-5-stoves.html","/trainers/oge-1-5-trainers/practice-1-5-tariffs.html","/trainers/oge-1-5-trainers/practice-1-5-entry-diagnostic-2026.html","/trainers/oge-1-5-trainers/practice-1-5-routes-checkpoint-2026.html","/trainers/oge-1-5-trainers/practice-1-5-tires.html"];
  if(!paths.includes(window.location.pathname.replace(/index[.]html$/, '')) ||
     document.querySelector('script[data-mathexam-bridge="v1"]')) return;
  const script=document.createElement('script');
  script.dataset.mathexamBridge='v1';
  script.src='/assets/mathexam-bridge.js';
  document.head.append(script);
})();
