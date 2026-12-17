// The PDF and the Litres edition use different page numbers.
for (const form of document.querySelectorAll('.oge-reader-page')) {
  const {edition, p} = form.elements;
  const update = () => {
    p.max = edition.value;
    p.placeholder = '1–' + p.max;
  };
  edition.addEventListener('change', update);
  window.addEventListener('pageshow', update);
  update();
}
