(function (root) {
  'use strict';
  const base = document.currentScript.src;
  const path = location.pathname.replace(/index\.html$/, '');
  const main = path === '/ege-profil/';
  const first = path === '/ege-profil/start/';
  const second = path === '/ege-profil/part-two/';
  const params = new URLSearchParams(location.search);
  if (typeof root.HTMLDialogElement?.prototype.showModal !== 'function' ||
      root.self !== root.top || !/^https?:$/.test(location.protocol) ||
      root.MathExamTrainerOffline || params.get('groupLesson') === '1' ||
      ['board','room','mirror','print'].some(k => params.has(k))) return;

  // Numbers here are display numbers, never legacy storage keys.
  const groups = {
    1:'1 angle similar circle', 2:'2 dot', 3:'3 section projection', 4:'4 5', 5:'5 4 random',
    6:'6 linear quadratic exponential rational radical domain', 7:'7 powers trig', 8:'8 integral', 9:'9 period', 10:'10 period',
    11:'11 8', 12:'12 8 integral', 13:'13 factor trig sum domain 6',
    14:'14 projection section space dot 3', 15:'15 interval log nested rad domain',
    16:'16 deposit period', 17:'17 similar circle angle 1', 18:'18 param rationalParam radicalParam graphParam domain',
    19:'19 bound', random:'random 4 5', opt:'opt 12 9'
  };
  const course = {
    'atanasyan-10-11/':'projection 14 section space', 'atanasyan-10-11/lesson.html':'projection 14 section space',
    'space-methods/':'space dot projection 14',
    'lesson/':'1 2 trig dot 13', 'circle/':'trig 13 factor', 'trigonometry/':'trig factor sum 13',
    'planimetry-oral/':'17 similar circle angle 1', 'review.html':'1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19',
    'stereo/':'3 projection section', 'stereo/trainer.html':'3 section projection',
    'planimetry-t1.html':groups[1], 'planimetry-yashchenko-t1.html':groups[1],
    'pryamougolny-treugolnik-trenazher.html':'1 trig angle', 'vectors-t2.html':groups[2],
    'vectors-yashchenko-t2.html':groups[2], 'probability-t45.html':'4 5 random',
    'derivative-t8.html':'8 integral 12', 'applied-t910.html':'9 10 period',
    'functions-t1112.html':'11 12 8', 'model-period.html':'period 9 16',
    'trigonometry.html':'trig 13 factor sum', 'trig-sum-to-product.html':'sum trig factor',
    'stereo-t14.html':groups[14], 'planimetry-t17.html':groups[17],
    'inequalities.html':groups[15], 'interval-method.html':'interval 15 domain',
    'racionalizaciya-18.html':'rad log 15', 'racionalizaciya-68.html':'rad 15 log',
    'finance.html':groups[16], 'numbers-t19.html':groups[19], 'parameters-t18.html':groups[18],
    'expert.html':'13 14 15 16 17 18 19', 'parameters-18/':'param 18 rationalParam radicalParam graphParam domain',
    'parameters-18/intro.html':'param 18', 'parameters-18/linear.html':'param 18',
    'parameters-18/workshop.html':groups[18], 'parameters-18/graphic.html':'graphParam 18 param',
    'parameters-18/fractional.html':'rationalParam domain param', 'parameters-18/quadratic.html':groups[18],
    'parameters-18/irrational.html':'radicalParam domain 18',
    '/trainers/ege-methods.html':'bound 19',
    '/trainers/ege-profile/log-inequalities/':'log nested rad domain 15',
    '/trainers/ege-profile/log-inequalities/lesson.html':'rad log domain 15',
    '/trainers/ege-profile/log-inequalities/nested.html':'nested log domain',
    '/trainers/ege-profile/inequalities/':groups[15],
    '/trainers/ege-profile/inequalities/lesson.html':'interval 15 log rad domain radical',
    '/trainers/ege-profile/yashchenko-lines-1-2.html':'1 2 angle dot similar'
  };
  const atlas = {
    'random-variables':groups.random, modeling:groups.opt, domain:'domain 6 13',
    'interval-signs':'interval 15 log', transformations:'7 factor trig sum',
    'space-drawing':'projection section 14', 'plane-constructions':'similar circle 17',
    'written-solution':'13 14 15 16 17 18 19', 'coordinate-method':'space dot 2',
    'function-atlas':'11 8 12 integral', 'parameter-methods':groups[18]
  };
  const lessons = {
    'geo-angles':'angle', 'geo-circle':'circle', 'geo-similarity':'similar', 'vec-dot':'dot',
    'vec-basics-dot':'dot', 'calc-integral':'integral', 'finance-lesson-02-deposits':'deposit',
    'eq-rational':'rational','eq-linear':'linear','eq-root':'radical','eq-quadratic':'quadratic',
    'algebra-exponential':'exponential','expr-powers':'powers','algebra-double-angle':'trig','algebra-cosine':'trig',
    'p14-radical-check':'radical','p14-exponential-substitution':'exponential',
    'p14-trig-factors':'factor', 'p14-log-domain':'domain',
    'p14-rational-hole':'domain', 'p2-15-projection':'projection', 'p2-15-line-plane':'projection',
    'p2-15-section-volume':'section', 'p2-15-coordinate-angle':'space', 'p2-18-similarity':'similar',
    'p2-18-cyclic':'circle', 'p16-repeated-root':'interval', 'p16-fixed-log':'log',
    'p16-variable-base':'rad', 'p16-cancelled-hole':'15', 'param-linear':'param',
    'param-modules':'graphParam', 'param-hole':'rationalParam', 'numbers-extremum':'bound'
  };
  const priority = (ids, key) => [...new Set([key, ...(ids || '').split(' ')].filter(Boolean))];
  const own = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key) ? obj[key] : undefined;
  function selection() {
    const [page, id, n] = location.hash.replace(/^#\/?/, '').split('/');
    const map = root.ProfileExamMap;
    if (main) return all;
    if (first || second) {
      if (!map) return [];
      const lesson = page === 'task' ? root.ProfilePartTwoApp?.byTask.get(id)?.lesson?.id : id;
      let item;
      if (page === 'fipi' && id === String(map.YEAR)) item = map.get(n);
      else if (page === 'topic') item = map.topic(id);
      else if (page === 'work19') item = map.get(19);
      else if (page === 'exam' || page === 'calm') item = second ? map.fromLegacyPartTwo(id) :
        map.fromLegacyStart(id) || (id === '15' ? map.get(14) : null);
      else if (['practice','repair','example','lesson','task'].includes(page)) {
        item = map.forLesson(lesson) || (lesson?.startsWith('h12-') ? map.get(16) : null);
      }
      const k = item?.number ?? ({'random-variables':'random',optimization:'opt','calculus-legacy':'8'})[item?.id];
      const focus = item?.id === 'integral' ? 'integral' : own(lessons, lesson) || (lesson?.startsWith('trig-') ? 'trig' : null);
      return k ? priority(groups[k], focus) : [];
    }
    const name = path.replace(/^\/ege-profil\/(?:trainers\/)?/, '');
    if (name === 'azbuka-metodov/') return priority(own(atlas,page) || 'domain interval 7 projection similar space 11 18 random opt');
    if (name.startsWith('visual-steps/')) {
      const current = document.querySelector('#subjects [aria-pressed=true]')?.dataset.sub;
      return priority(groups[/^1[3-9]$/.test(page) ? page : current || 13]);
    }
    const list = own(course,name);
    if (!list) return [];
    const family = root.MathExamGuidedLesson?.family;
    const topic = document.querySelector('.view.active[data-view]')?.dataset.view || page;
    const key = own({'fixed-log':'log','variable-log':'rad',radical:'radical',repeated:'interval'},family)
      || own({m8:'rad',m7:'log'},topic) || own({formulas:'9', text:'10', basic:'4', compound:'5',
      graphs:'11', extrema:'12', values:'trig', equations:'13'}, params.get('topic'));
    return priority(list, list.split(' ').includes(key) ? key : null);
  }

  const requests = new Map();
  function load(name) {
    if (!requests.has(name)) requests.set(name, new Promise((resolve,reject) => {
      const s = document.createElement('script');
      s.src = new URL(name + '.js', base).href;
      s.onload = resolve;
      s.onerror = () => { requests.delete(name); reject(new Error(name)); };
      document.head.append(s);
    }));
    return requests.get(name);
  }
  const banks = {
    equations:'linear quadratic radical exponential powers rational',
    parameters:'rationalParam radicalParam graphParam',
    core:'4 5 6 7 8 9 10 11 12 16 random opt period integral deposit',
    geometry:'1 2 3 14 17 section space circle similar angle dot projection',
    deep:'13 15 18 19 trig sum rad log nested interval bound param domain factor'
  };
  const bankFor = key => Object.keys(banks).find(name => banks[name].split(' ').includes(key));
  const last = 'mathexam.profile.rehearsal.last';
  function preferred(ids) {
    if (main) {
      if (ids.includes(params.get('practice'))) return params.get('practice');
      try {
        const saved = localStorage.getItem(last);
        if (ids.includes(saved)) return saved;
      } catch {}
    }
    return ids[0];
  }
  function button(host, before, {error=false,hub=false,book=null}={}) {
    const ids = selection();
    if (!ids.length || !host || host.querySelector('[data-rehearse]') || document.body.dataset.profileBoard) return;
    const el = document.createElement('button');
    el.type = 'button';
    el.dataset.rehearse = book || ids[0];
    el.setAttribute('aria-haspopup','dialog');
    el.style.cssText = 'box-sizing:border-box;max-width:100%;min-height:44px;background:#075e56;color:white;border:1px solid #075e56;border-radius:12px;padding:8px 14px;cursor:pointer;font:650 15px/1.35 system-ui;white-space:normal;text-transform:none;letter-spacing:normal';
    const inTask = (second && location.hash.startsWith('#task/')) || (first && location.hash.startsWith('#practice/'));
    const trainer = path.startsWith('/ege-profil/trainers/') && document.querySelector('script[src*="course-links.js"]');
    el.textContent = book ? titles[book] : hub ? 'Решить задачу' : error ? 'Другой пример · ' + titles[ids[0]] : 'Попробовать на примере';
    if ((inTask && before) || trainer) {
      el.textContent += ' · с помощью';
      el.title = 'В текущей задаче будет отмечена помощь';
    }
    const note = document.createElement('span');
    note.setAttribute('role','status');
    note.style.cssText='color:#82361a;font:500 14px/1.4 system-ui';
    let select;
    if (hub) {
      select = document.createElement('select');
      select.setAttribute('aria-label','Выберите навык');
      select.style.cssText = 'min-width:0;max-width:100%;width:320px;padding:9px;border-radius:10px;border:1px solid #648c85;min-height:44px;font:500 16px system-ui;color:#123e39;background:white';
      fill(select, ids, preferred(ids));
      host.append(select);
    }
    host.append(el, note);
    el.addEventListener('click', async () => {
      if (el.getAttribute('aria-busy') === 'true') return;
      const key = book || select?.value || preferred(selection());
      const target = location.href;
      const label = el.textContent;
      el.setAttribute('aria-busy','true');
      el.textContent = 'Открываем…';
      note.textContent = '';
      let open;
      try {
        await Promise.all([load('practice'), load(bankFor(key))]);
        if (!el.isConnected || target !== location.href) return;
        open = await root.ProfilePractice.prepare(base, el);
        if (!el.isConnected || target !== location.href) return;
        await before?.();
        if (!el.isConnected || target !== location.href) return;
        if (trainer) document.dispatchEvent(new CustomEvent('profile-course-help-requested',
          {detail:{path:location.pathname,lessonId:key}}));
        open({ids:selection(), key, fill, last, fromHub:main,
          change: async next => {
            await load(bankFor(next));
            if (select) select.value = next;
          }
        });
        open = null;
      } catch {
        note.textContent = 'Не удалось открыть задачу. Повторите попытку.';
      } finally {
        open?.discard();
        el.removeAttribute('aria-busy');
        el.textContent = label;
      }
    });
    return el;
  }

  const titles = {
    1:'Прямоугольный треугольник', 2:'Координаты вектора', 3:'Объём конуса',
    4:'Простая вероятность', 5:'Ровно одно попадание', 6:'Уравнение с логарифмом',
    7:'Действия с корнями', 8:'Касательная и производная', 9:'Прикладная формула',
    10:'Текстовая задача', 11:'График функции', 12:'Экстремум функции',
    13:'Отбор корней', 14:'Двугранный угол', 15:'Неравенство', 16:'Кредит',
    17:'Биссектриса', 18:'Параметр', 19:'Свойства чисел',
    random:'Случайные величины', opt:'Оптимизация', period:'Число периодов',
    integral:'Первообразная', deposit:'Вклад', section:'Сечение', space:'Координаты в пространстве',
    circle:'Окружность', similar:'Подобие · Мерзляк', angle:'Углы · Атанасян 7–9', dot:'Скалярное произведение', projection:'Проекция',
    trig:'Тригонометрия', sum:'Сумма в произведение', rad:'Рационализация', log:'Логарифмическое неравенство',
    nested:'Вложенный логарифм', interval:'Метод интервалов', bound:'Оценка плюс пример',
    param:'Параметр с нуля', rationalParam:'Параметр и выколотая точка',
    radicalParam:'Параметр под корнем', graphParam:'Параметр на графике',
    domain:'Область допустимых значений', factor:'Разложение на множители',
    linear:'Линейное уравнение', quadratic:'Квадратное уравнение', radical:'Уравнение с корнем',
    exponential:'Показательное уравнение', powers:'Свойства степеней', rational:'Дробно-рациональное уравнение'
  };
  const all = Object.keys(titles);
  function fill(select, ids, value) {
    for (const id of ids) {
      const title = (/^\d+$/.test(id) ? '№' + id + ' · ' : '') + titles[id];
      select.add(new Option(title, id, false, value === id));
    }
  }
  function attach(host,before) {
    if (main || path === '/ege-profil/trigonometry/') return;
    if (!button(host,before)) return;
    host.style.minWidth = '0';
    host.style.flexShrink = '1';
    host.style.flexWrap = 'wrap';
    host.style.gap = '6px';
    if (first || second) watchError(before);
  }
  function watchError(before) {
    const box = document.getElementById('feedback');
    if (!box || box.dataset.hasRehearsal) return;
    box.dataset.hasRehearsal = 'true';
    const show = () => {
      if (box.matches('.bad,.error') && !box.hidden && !box.querySelector('[data-rehearse]')) {
        const row = document.createElement('div');
        row.style.marginTop = '8px';
        if (button(row,before,{error:true})) box.append(row);
      }
    };
    new MutationObserver(show).observe(box,{childList:true, attributes:true,attributeFilter:['class']});
    show();
  }
  root.ProfileRehearsal = {attach,selection};
  function boot() {
    if (document.body.dataset.profileBoard) return;
    if (main) {
      const clock = document.getElementById('profile-clock');
      if (!clock) return;
      const hub = document.createElement('section');
      hub.id = 'practice';
      hub.style.cssText = 'margin:14px auto;padding:16px;border:1px solid #bed8cc;border-radius:18px;background:#f1faf6;color:#123d39;display:flex;align-items:center;gap:12px;flex-wrap:wrap';
      const text = document.createElement('div');
      text.style.cssText = 'flex:1 1 240px;min-width:0;font:500 15px/1.5 system-ui';
      text.innerHTML = '<strong style="font-size:19px">Один навык за раз</strong><br>Реши сам или разбери по шагам. Затем проверь себя на новых данных.';
      hub.append(text);
      clock.before(hub);
      const start = button(hub,null,{hub:true});
      const books = document.createElement('details');
      books.style.cssText = 'flex-basis:100%;font:550 15px/1.5 system-ui;color:#16473f';
      const summary = document.createElement('summary');
      summary.textContent = 'Геометрия · занятия и учебники';
      summary.style.cursor = 'pointer';
      books.append(summary);
      for (const [skill,href,label] of [
        ['angle','/geometry-course/textbook/','Атанасян 7–9'],
        ['similar','/geometry-merzlyak/study/','Мерзляк'],
        ['section','/stereo-course/sections/','Сечения с нуля'],
        ['projection','/ege-profil/atanasyan-10-11/voice/','Атанасян 10–11 вслух']
      ]) {
        const row = document.createElement('div');
        row.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:8px';
        button(row,null,{book:skill});
        const link = document.createElement('a');
        link.textContent = 'К урокам · ' + label;
        link.href = href;
        link.style.cssText = 'display:inline-flex;align-items:center;min-height:44px;color:#075e56';
        row.append(link);
        books.append(row);
      }
      hub.append(books);
      if (all.includes(params.get('practice'))) start.click();
      return;
    }
    if (first || second) {
      // The written finance component has no legacy skill map.
      if (second) {
        const container = document.getElementById('main');
        const finance = () => {
          if ((selection()[0] !== '16' && location.hash !== '#work19') ||
              container.querySelector('.profile-skill-entry,[data-rehearse]')) return;
          const h = container.querySelector('h1');
          if (!h) return;
          const app = root.ProfilePartTwoApp;
          const [view,id] = location.hash.slice(1).split('/');
          if (view === 'task' && !app?.byTask.has(id)) return;
          const before = view === 'task' ? async () => {
            await app.store.patch(id,r => { if (!r.completed) r.helped = true; });
            await app.store.flush();
          } : null;
          const host = document.createElement('div');
          h.after(host);
          button(host,before);
          watchError(before);
        };
        if (container) {
          new MutationObserver(finance).observe(container,{childList:true});
          finance();
        }
      }
      return;
    }
    // Courses without a legacy map opt in explicitly. Keep the launcher
    // outside the DOM subtree replaced on each exercise.
    let anchor = document.querySelector('[data-practice-anchor]');
    const dedicated = {
      '/ege-profil/trigonometry/':'#main', '/ege-profil/space-methods/':'#content',
      '/ege-profil/azbuka-metodov/':'#alphabet-main', '/ege-profil/review.html':'#probe2027',
      '/trainers/ege-methods.html':'#main'
    };
    if (own(dedicated,path)) {
      anchor = document.createElement('div');
      const target = document.querySelector(dedicated[path]);
      if (path === '/ege-profil/azbuka-metodov/') target?.after(anchor);
      else target?.before(anchor);
    }
    if (anchor) {
      anchor.style.cssText = 'max-width:1120px;margin:8px auto;padding:0 12px;text-align:left';
      const refresh = () => { anchor.replaceChildren(); button(anchor); };
      refresh();
      root.addEventListener('hashchange',refresh);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',boot,{once:true});
  else boot();
})(globalThis);
