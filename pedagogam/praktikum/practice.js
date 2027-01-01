(async () => {
  'use strict';
  const el = id => document.getElementById(id);
  const url = new URL(location.href);
  const params = url.searchParams;
  const projector = document.documentElement.dataset.projector === 'on';
  const load = async path => {
    const res = await fetch(path);
    if (!res.ok) throw Error(path);
    return res.json();
  };
  try {
    const catalog = await load('catalog.json');
    const work = catalog.find(item => item.id === params.get('work'));
    if (!work) {
      for (const item of catalog) {
        const link = document.createElement('a');
        link.href = '?mode=' + (projector ? 'projector' : 'class') + '&work=' + item.id;
        link.textContent = item.grade + ' · ' + item.title;
        const line = document.createElement('p');
        line.append(link);
        el('chooser').append(line);
      }
      return;
    }
    const [tasks, keys] = await Promise.all([
      load(work.id+'/prompt.json'), projector ? load(work.id+'/answer.json') : null
    ]);
    const variant = el('variant');
    const validIndex = (key, size) => {
      const n = Number(params.get(key));
      return Number.isInteger(n) && n > 0 && n <= size ? n-1 : 0;
    };
    let step = validIndex('step', tasks.rows.length);
    variant.selectedIndex = validIndex('variant', 4);
    el('title').textContent = tasks.title;
    document.title = tasks.title + ' | MathExam';
    for (const id of ['controls','actions','tip']) el(id).hidden = false;

    function render() {
      const pos = variant.selectedIndex;
      const caption = document.querySelector('.mx-classbar span');
      if (caption) caption.textContent = tasks.title+' · '+variant.value+' · № '+(step+1);
      el('progress').textContent = 'Задание '+(step+1)+' из '+tasks.rows.length;
      el('prompt').textContent = tasks.rows[step].values[pos];
      el('prev').disabled = step === 0;
      el('next').disabled = step === tasks.rows.length-1;
      params.set('variant',pos+1);
      params.set('step',step+1);
      history.replaceState(null,'',url.href);
      if (projector) {
        document.querySelector('[data-mx="start"]')?.click();
        window.MathExamProjection = () => ({
          title: tasks.title+' · '+variant.value+' · № '+(step+1),
          question: tasks.rows[step].question,
          answer: 'Ответ: '+keys.rows[step].values[pos]+'. Сопоставьте первые шаги двух решений.',
          url: url.href
        });
      }
    }
    variant.onchange = render;
    el('prev').onclick = () => { if (step>0) { step--; render(); } };
    el('next').onclick = () => { if (step+1<tasks.rows.length) { step++; render(); } };
    document.addEventListener('mx-class-reset', e => { e.preventDefault(); step=0; render(); });
    render();
  } catch {
    el('prompt').textContent = 'Задание не загрузилось. Проверьте подключение и обновите страницу.';
  }
})();
