(function () {
  'use strict';
  const chapters = [
    {number: 10, title: 'Векторы', first: 926, last: 997},
    {number: 11, title: 'Метод координат', first: 998, last: 1097},
    {number: 12, title: 'Треугольники и скалярное произведение', first: 1098, last: 1166},
    {number: 13, title: 'Длина окружности и площадь круга', first: 1167, last: 1189}
  ];
  const chapterFor = number => chapters.find(chapter => chapter.first <= number && number <= chapter.last);
  document.getElementById('grade9-finder').addEventListener('submit', event => {
    event.preventDefault();
    const number = document.getElementById('grade9-number').valueAsNumber;
    const chapter = chapterFor(number);
    if (chapter && Number.isInteger(number)) location.href = '?chapter=' + chapter.number + '#atanasyan-7-9-main-' + number + '-part-1';
  });

  const requested = new URLSearchParams(location.search).get('chapter');
  const exercise = location.hash.match(/^#atanasyan-7-9-main-(\d+)-part-\d+$/);
  const chapter = exercise && chapterFor(Number(exercise[1])) || chapters.find(item => String(item.number) === requested);
  if (!chapter) return;
  const url = new URL(location.href);
  if (requested !== String(chapter.number)) {
    url.searchParams.set('chapter', String(chapter.number));
    history.replaceState(null, '', url);
  }
  document.getElementById('grade9-start').hidden = true;
  document.getElementById('grade9-back').hidden = false;
  document.getElementById('grade9-chapter').hidden = false;
  const status = document.getElementById('grade9-state');
  status.textContent = 'Загружаем главу «' + chapter.title + '»…';
  fetch('data/chapter-' + chapter.number + '.json')
    .then(response => {
      if (!response.ok) throw Error('Chapter unavailable');
      return response.json();
    })
    .then(bank => {
      const lessons = bank.lessons.concat(bank.supportingTheory);
      addGrade9RightAngles(lessons);
      const entries = lessons.map(({id, revision, kind, title, status, source}) => ({id, revision, kind, title, status, source}));
      const bundle = GeometryStepViews.prepare({
        catalog: {schemaVersion: 1, inventoryComplete: false, book: bank.book, entries},
        sourceInventory: bank.sourceInventory,
        lessons
      });
      const app = GeometryTextbook.createApp(document.getElementById('grade9-app'), bundle);
      if (app.issues.length || app.coverage.available !== lessons.length) throw Error('Incomplete chapter');
      status.textContent = chapter.title + ' · №' + chapter.first + '–' + chapter.last;
      document.title = chapter.title + ' · Геометрия, 9 класс | MathExam';
    })
    .catch(() => {
      document.getElementById('grade9-app').replaceChildren();
      status.textContent = 'Главу не удалось загрузить. Попробуйте ещё раз.';
      const retry = document.getElementById('grade9-retry');
      retry.addEventListener('click', () => location.reload(), {once:true});
      retry.hidden = false;
    });
})();
