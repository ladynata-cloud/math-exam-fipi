// The PDF and the Litres edition use different page numbers.
for (const form of document.querySelectorAll('.oge-reader-page')) {
  const {edition, p} = form.elements;
  const panel = form.closest('#book-readers');
  if (panel && new URLSearchParams(location.search).get('edition') === '79') edition.value = '79';
  const repeats = panel?.querySelector('a[href="/books/oge-practice/"]');
  const update = () => {
    if (repeats) repeats.href = '/books/oge-practice/' + (edition.value === '79' ? '?edition=79' : '');
    p.max = edition.value;
    p.placeholder = '1–' + p.max;
  };
  edition.addEventListener('change', update);
  window.addEventListener('pageshow', update);
  update();
}
