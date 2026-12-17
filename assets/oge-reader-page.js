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

// Separate worksheet page numbers must not enter the book lookup form.
if (window.self === window.top && !window.MathExamBookEdition &&
    /^\/trainers\/oge-course\/(?:index\.html)?$/.test(location.pathname)) {
  const sections = document.querySelector('.oge-section-nav');
  if (sections && !sections.querySelector('a[href="/oge/novye-zadaniya/"]')) {
    const link = document.createElement('a');
    link.href = '/oge/novye-zadaniya/';
    link.textContent = 'Новые задания ОГЭ-2026 · 37 типов';
    sections.append(link);
  }
}
