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
