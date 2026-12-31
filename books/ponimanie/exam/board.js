'use strict';
(() => {
  const $ = s => document.querySelector(s);
  const pane = $('#problems');
  const bank = new Map(Array.from(pane.children, item => [item.id, item]));
  let order = [];
  let index = 0;
  let size = 0;
  const back = $('#back');
  const forward = $('#forward');
  const up = $('[data-size="up"]');
  const down = $('[data-size="down"]');
  const printed = new Map();
  const share = $('#share');
  const printing = $('#printing');
  const sharing = $('#sharing');
  const changed = $('#changed');
  const view = document.body.dataset.view;
  const publicBase = 'https://mathexam.space/books/ponimanie/exam/';
  const dialogs = typeof printing.showModal === 'function';
  const canShare = dialogs && typeof QR !== 'undefined' && typeof QR.encode === 'function';

  function resize(delta) {
    size = Math.min(4, Math.max(-2, size + delta));
    pane.style.setProperty('--zoom', String(1 + size * .125));
    up.disabled = size >= 4;
    down.disabled = size <= -2;
  }
  function show(i, moveFocus) {
    if (i < 0 || i >= order.length) return;
    index = i;
    const current = order[index];
    for (const item of order) item.hidden = item !== current;
    $('#position').textContent = (i+1) + ' из ' + order.length;
    back.disabled = !index;
    forward.disabled = index === order.length-1;
    if (moveFocus) {
      current.focus({preventScroll:true});
      window.scrollTo(0, 0);
    }
  }
  function load() {
    if (printing.open) printing.close();
    if (sharing.open) sharing.close();
    const fragment = location.hash.slice(1).replace(/%2c/ig, ',');
    const ids = fragment ? [...new Set(fragment.split(','))] : [...bank.keys()];
    const selected = [];
    for (const raw of ids) {
      const second = raw.endsWith('-b');
      const item = bank.get(second ? raw.slice(0,-2) : raw);
      if (!item || selected.includes(item) || (second && !item.querySelector('details'))) continue;
      const details = item.querySelector('details');
      if (details) details.open = second;
      selected.push(item);
    }
    const valid = selected.length === ids.length;
    $('#invalid').hidden = valid;
    order = valid ? selected : [];
    pane.replaceChildren(...order);
    $('.switch').hidden = order.length < 2;
    $('#print').disabled = !valid;
    share.hidden = !canShare || !valid;
    $('#print-count').textContent = (view === 'repeat' ? 'Самостоятельная работа' : 'На урок') + ' · номеров в листе — ' + order.length + '.';
    show(0,false);
    window.scrollTo(0,0);
  }
  function preparePrint() {
    document.body.classList.toggle('expanded', $('#space').checked);
    document.body.classList.toggle('first-only', Boolean(changed && !changed.checked));
    for (const node of pane.querySelectorAll('details')) {
      if (!printed.has(node)) printed.set(node,node.open);
      node.open = !changed || changed.checked;
    }
  }
  function resume() {
    for (const [node, open] of printed) node.open = open;
    printed.clear();
    document.body.classList.remove('expanded','first-only');
  }
  window.addEventListener('beforeprint', preparePrint);
  window.addEventListener('afterprint', resume);
  $('#print').addEventListener('click', () => dialogs ? printing.showModal() : window.print());
  $('#send-print').addEventListener('click', () => {
    printing.close();
    window.print();
  });
  share.addEventListener('click', () => {
    if (!canShare || !order.length) return;
    // Generate from validated IDs only. Neither the current URL nor teacher data is included.
    const single = order.length === 1;
    const ids = order.map(item => item.id + (single && item.querySelector('details[open]') ? '-b' : ''));
    const url = publicBase + view + '.html#' + ids.join(',');
    const code = QR.encode(url);
    if (code) {
      $('#code').innerHTML = QR.svg(code, {border:4,label:'QR-код для учеников'});
    } else {
      $('#code').textContent = 'Для этого набора скопируйте ссылку.';
    }
    $('#share-note').textContent = (single ? 'Один номер.' : 'Вся подборка с первого номера. Всего — ' + order.length + '.') +
      (view === 'repeat' ? ' Только самостоятельные задания.' : ' Задания на урок без ответов.') + ' На телефоне нужен интернет.';
    $('#shared-link').value = url;
    sharing.showModal();
  });
  $('#shared-link').addEventListener('click', e => e.currentTarget.select());
  back.addEventListener('click', () => show(index-1,true));
  forward.addEventListener('click', () => show(index+1,true));
  up.addEventListener('click', () => resize(1));
  down.addEventListener('click', () => resize(-1));
  document.addEventListener('keydown', e => {
    if (printing.open || sharing.open || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (e.key === 'ArrowRight') show(index+1,true);
    if (e.key === 'ArrowLeft') show(index-1,true);
  });
  window.addEventListener('hashchange', load);
  window.addEventListener('load', () => window.scrollTo(0, 0), {once:true});
  load();
  document.documentElement.classList.add('enhanced');
})();
