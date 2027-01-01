/* Enhance personal practice only. The exam, assigned attempts and board have
   their own navigation and scoring. */
(() => {
  const lessons = new Set([1,4,5,7,9,11,12,13,14,15,16,17,18,20,21]);
  const formulas = new Set([2,4,7,9,11,12,13,16,17,18]);
  const guided = {
    'practice-cone-area': {
      question:'Как вычислить боковую площадь конуса с радиусом r и образующей l?',
      correct:'side', choices:[
        {id:'volume',label:'πr²h / 3',feedback:'Это объём. У площади размерность — квадрат длины.'},
        {id:'side',label:'πrl',feedback:'Найди на рисунке образующую от вершины до края основания.'},
        {id:'height',label:'πrh',feedback:'Высота идёт к центру основания. Какой отрезок лежит на боковой поверхности?'}]
    },
    'practice-log-value': {
      question:'Как проверить запись logₐ b = c, если a > 0, a ≠ 1 и b > 0?',
      correct:'power', choices:[
        {id:'swap',label:'bᶜ = a',feedback:'Найди основание логарифма. Оно остаётся основанием степени.'},
        {id:'product',label:'a · c = b',feedback:'Логарифм задаёт показатель степени. Где нужно записать c?'},
        {id:'power',label:'aᶜ = b',feedback:'Подставь в это равенство основание и аргумент из своей задачи.'}]
    }
  };
  const params = new URLSearchParams(location.search);
  // Old projector QR codes and invitations include index.html and one flag.
  // The current classroom uses /path/ and regular practice loads no workshop.
  const publishedLink = window.self===window.top && location.pathname==='/ege-baza/path/index.html' &&
    ['?experience=1','?mode=class','?challenge=1'].includes(location.search) &&
    /^#lesson=[a-z0-9-]+$/.test(location.hash);
  async function openWorkshop() {
    for (const name of ['workshop','contrast']) {
      const css=document.createElement('link');
      css.rel='stylesheet';
      css.href='../'+name+'.css';
      document.head.append(css);
    }
    await Promise.all([
      import('../quick-lessons.js'),import('../quick-labs.js'),
      import('../reference/exam-data.js'),import('../contrast.js')
    ]);
    await import('../workshop.js');
    const {isolated,lessons}=window.BaseWorkshop;
    return isolated && Object.hasOwn(lessons,location.hash.slice(8));
  }
  const workshop = publishedLink ? openWorkshop().catch(()=>{
    const notice=document.querySelector('#storage');
    notice.textContent='Не удалось загрузить опыт. Открыто задание курса.';
    notice.hidden=false;
    return false;
  }) : null;
  const challenge = window.self===window.top && params.get('challenge')==='1' &&
    !['learning','board','embed','room','exam','practice'].some(key=>params.has(key));
  let dismiss;
  function clear() {
    dismiss?.();
    dismiss = null;
  }
  function add(host, meta, task, markHelp) {
    const n=meta.pos, toolbar=host.querySelector('.task-first-help-actions');
    if (challenge && lessons.has(n)) {
      location.replace('../discovery/'+n+'/?challenge=1');
      return;
    }
    if (!toolbar || (!EgeProgress.personal && !EgeClassroom.active)) return;
    const action = (label, click, parent=toolbar) => {
      const btn=document.createElement('button');
      btn.type='button';
      btn.className='secondary';
      btn.textContent=label;
      btn.onclick=click;
      parent.append(btn);
    };
    const summary=host.querySelector('.task-first-problem > .task')?.textContent || task.q;
    if (formulas.has(n)) {
      action('Лист КИМ',()=>EgeKim.open(n,{summary}));
      const step=guided[meta.id];
      if (step) {
        const box=document.createElement('div');
        host.querySelector('.task-first-help-body').prepend(box);
        action('Выбрать формулу',()=>EgeKim.open(n,{summary,mode:'challenge',steps:[step],onHint:markHelp}),box);
      }
    }
    if (lessons.has(n)) {
      const link = document.createElement('a');
      link.href='../discovery/'+n+'/'+(EgeClassroom.active?'?mode=class':'');
      link.textContent='Проверить догадку · №'+n;
      link.className='btn secondary';
      // A normal href also works in another tab or when modules cannot load.
      link.onclick=async e=>{
        if (e.ctrlKey || e.metaKey || e.shiftKey) return;
        e.preventDefault();
        let module;
        try { module=await import('../discovery/lesson.mjs'); }
        catch { location.assign(link.href);return; }
        if (!link.isConnected) return;
        const dialog=document.createElement('dialog'), content=document.createElement('div');
        dialog.setAttribute('aria-label','Наглядный опыт №'+n);
        dialog.style.cssText='width:min(750px,96vw);max-height:94dvh;background:#f5f3ec;border:none;border-radius:18px;padding:12px';
        action('Вернуться к условию',()=>dialog.close(),dialog);
        dialog.append(content);
        document.body.append(dialog);
        dialog.showModal();
        const stop=module.mount(content,n);
        const dispose=()=>{stop();dialog.remove();};
        dialog.addEventListener('close',dispose,{once:true});
        dismiss=()=>dialog.close();
      };
      toolbar.append(link);
    }
    const extra = {
      2:['Четыре пары величин','kim/?task=2'],7:['Высота или наклон?','contrast-7/'],
      15:['Сравнить две задачи','proportions/'],18:['Подобрать промежутки','kim/?task=18'],
      20:['Производительность и время','proportions/?pair=3']
    }[n];
    if (extra && !EgeClassroom.active) {
      const a=document.createElement('a');
      a.href='../'+extra[1];a.textContent=extra[0];a.className='btn secondary';
      host.querySelector('.task-first-options').before(a);
    }
  }
  window.EgeLessonExtras={add,clear,workshop};
})();
