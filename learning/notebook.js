(function (root) {
  'use strict';

  const INTERVAL = 850;
  const date = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
  const inMemory = new Map();
  root.addEventListener('beforeunload', event => {
    if ([...inMemory.values()].some(queue => queue.size)) { event.preventDefault(); event.returnValue = ''; }
  });
  const errors = {
    LEARNING_NOT_FOUND: 'Эта тетрадь доступна ученику и его преподавателю.',
    NOTEBOOK_TURN_CHANGED: 'Ход уже передан.',
    NOTEBOOK_PAGE_CHANGED: 'Для урока открыт другой лист.',
    NOTEBOOK_INK_LIMIT: 'Лист заполнен. Продолжите на новом листе.',
    NOTEBOOK_PAGE_LIMIT: 'В тетради достигнут предел числа листов.',
    NOTEBOOK_MATERIAL_INVALID: 'Это задание больше недоступно в каталоге.',
    NOTEBOOK_STORAGE_UNAVAILABLE: 'Хранилище тетрадей сейчас недоступно.'
  };
  const definitive = new Set([400, 403, 409, 422]);

  function mount(host, { api, account, learnerId, catalog }) {
    const teacher = account.role === 'teacher';
    const endpoint = '/notebooks/' + encodeURIComponent(learnerId);
    const prefix = 'mathexam.notebook.v1:' + account.id + ':' + learnerId + ':';
    const carry = inMemory.get(prefix) || new Map();
    const entries = new Map(carry), volatile = new Set(carry.keys());
    const escape = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
    const elements = name => section.querySelector('[data-nb-' + name + ']');
    const controller = new AbortController();
    let state, selected = '', alive = true, running = false, reachable = false, denied = false, timer;
    let localFault = false, message = '', lastAt = 0, pageList = '', materialKey = '', materialPicker, materialFrame;
    const section = document.createElement('section');
    section.className = 'learner-notebook';
    section.innerHTML = `
      <header class="notebook-heading"><div><h1 data-nb-heading>Тетрадь</h1><p data-nb-presence></p></div>
      ${teacher ? '<a href="#students" class="button small">К ученикам</a><button type="button" class="small" data-nb-link>Скопировать ссылку ученика</button>' : ''}</header>
      <div class="notebook-management">
        <label data-nb-pages-wrap hidden>Листы<select data-nb-pages></select></label>
        ${teacher ? '<form data-nb-new><label>Название нового листа<input name="title" maxlength="100" placeholder="По желанию"></label><button class="primary" type="submit" disabled>Новый лист</button></form><button type="button" data-nb-activate hidden>Открыть для урока</button>' : '<button type="button" data-nb-follow hidden>Вернуться к уроку</button>'}
      </div>
      <p data-nb-status role="status">Открываем тетрадь…</p>
      <p data-nb-message role="status" hidden></p>
      <button type="button" data-nb-export hidden>Скачать локальные записи</button>
      <p data-nb-empty hidden>${teacher ? 'Создайте первый лист для урока.' : 'Здесь появится лист, когда преподаватель его откроет.'}</p>
      <div class="notebook-work" data-nb-work hidden>
        <section class="notebook-material" data-nb-material hidden>
          <h2>Задание</h2><div data-nb-attachment></div>
          ${teacher ? '<details data-nb-material-picker><summary>Выбрать задание</summary><div data-nb-picker-host></div><div class="actions"><button type="button" data-nb-attach>Прикрепить</button><button type="button" data-nb-detach>Убрать задание</button></div></details>' : ''}
        </section>
        <section class="notebook-sheet">
          <div class="notebook-toolbar"><h2 data-nb-title>Лист</h2><span data-nb-turn-label></span>
            <button type="button" data-nb-pen aria-pressed="true">Ручка</button>
            <button type="button" data-nb-eraser aria-pressed="false" title="Стирает ваши штрихи">Ластик</button>
            ${teacher ? '<button type="button" data-nb-turn>Передать ход</button>' : ''}
          </div>
          <div class="notebook-paper"><div data-nb-drawing></div></div>
        </section>
      </div>`;
    host.replaceChildren(section);
    const drawing = new root.LearningDrawing(elements('drawing'), {
      actorId: account.id, readOnly: true, color: teacher ? '#174a73' : '#284f29',
      captureContext: () => ({ pageId: state.page.id, turn: state.turn }),
      onStroke: (ink, context) => enqueue('stroke', ink, context, ink.id),
      onErase: (id, context) => enqueue('erase', { id }, context)
    });

    function readQueue() {
      let fault = false;
      try {
        const found = new Set();
        for (let index = 0; index < localStorage.length; index++) {
          const key = localStorage.key(index);
          if (!key?.startsWith(prefix)) continue;
          found.add(key);
          try {
            const entry = JSON.parse(localStorage.getItem(key));
            if (entry?.request?.opId && key === prefix + entry.request.opId && !volatile.has(key)) entries.set(key, entry);
          } catch (_) { fault = true; }
        }
        for (const key of entries.keys()) if (!found.has(key) && !volatile.has(key)) entries.delete(key);
      } catch (_) { fault = true; }
      localFault = fault || volatile.size > 0;
    }

    function save(key, entry) {
      entries.set(key, entry);
      try { localStorage.setItem(key, JSON.stringify(entry)); volatile.delete(key); carry.delete(key); }
      catch (_) { volatile.add(key); carry.set(key, entry); inMemory.set(prefix, carry); localFault = true; }
    }

    function remove(key) {
      try { localStorage.removeItem(key); volatile.delete(key); entries.delete(key); carry.delete(key); if (!carry.size) inMemory.delete(prefix); }
      catch (_) { localFault = true; }
    }

    function pending() {
      return [...entries].filter(([, entry]) => !entry.rejected).sort((a, b) => a[1].at - b[1].at || a[0].localeCompare(b[0]));
    }

    function enqueue(type, payload, context = {}, opId = crypto.randomUUID()) {
      if (!alive || denied) return;
      lastAt = Math.max(lastAt + 1, Date.now());
      save(prefix + opId, { at: lastAt, request: { opId, type, payload, ...context } });
      message = '';
      render();
      wake();
    }

    function attachView(page) {
      const item = page?.materialId ? catalog.get(page.materialId) : null;
      const key = page ? page.id + ':' + (page.materialId || '') + ':' + (page.material?.taskSpec?.seed ?? '') : '';
      elements('material').hidden = !page || (!teacher && !page.materialId);
      if (key === materialKey) return;
      materialKey = key;
      const target = elements('attachment');
      materialFrame?.destroy();
      materialFrame = null;
      target.replaceChildren();
      if (item?.url) {
        const origin = root.LearningTrainerOrigin || 'https://mathexam.space';
        const url = new URL(item.url, origin);
        if (url.origin === new URL(origin).origin && url.origin !== location.origin) {
          const link = document.createElement('a');
          link.href = url.href;
          link.target = '_blank';
          link.rel = 'noopener noreferrer';
          link.textContent = item.title + ' ↗';
          target.append(link);
          if (page.material) {
            const mounted = document.createElement('div');
            mounted.className = 'notebook-trainer-host';
            target.append(mounted);
            try { materialFrame = new root.LearningTrainerFrame(mounted, { item, attempt: page.material, readOnly: false }); }
            catch (_) {
              mounted.remove();
              const note = document.createElement('p');
              note.textContent = 'Для просмотра задания откройте ссылку выше.';
              target.append(note);
            }
          }
        }
      } else if (page?.materialId) target.textContent = 'Прикреплённое задание сейчас недоступно.';
      if (teacher) {
        const input = elements('material-picker');
        input.open = false;
        materialPicker?.destroy();
        materialPicker = null;
      }
    }

    function render() {
      if (!alive) return;
      const page = state?.page, current = page?.id === state?.activePageId && Boolean(page), writes = pending();
      const busy = writes.some(([, entry]) => !['stroke', 'erase'].includes(entry.request.type));
      const hasRejected = [...entries.values()].some(entry => entry.rejected);
      elements('heading').textContent = state && teacher ? 'Тетрадь · ' + state.name : 'Моя тетрадь';
      elements('presence').textContent = !state || !teacher ? '' : reachable && state.studentHasPage ? 'Ученик видит этот лист'
        : reachable && state.studentOnline ? 'Ученик открыл тетрадь' : reachable ? 'Ждём ученика' : 'Связь с сервером прервалась';
      elements('status').textContent = denied ? 'Вход в тетрадь недоступен.' : localFault ? 'Браузер не смог сохранить часть локальных записей. Скачайте их перед закрытием вкладки.'
        : writes.length ? (reachable ? 'Отправляем записи: ' : 'Ждём связи. В браузере сохранено операций: ') + writes.length
        : !reachable ? (state ? 'Связь прервалась. Можно продолжать на открытом листе.' : 'Подключаемся к тетради…')
        : hasRejected ? 'Часть записей осталась только в браузере.' : 'Все записи сохранены';
      if (page && drawing.draft && drawing.draftContext?.pageId !== page.id) return;
      elements('message').textContent = message || (hasRejected ? 'Нажмите «Скачать локальные записи», чтобы сохранить копию.' : '');
      elements('message').hidden = !elements('message').textContent;
      elements('export').hidden = denied || !entries.size;
      elements('empty').hidden = !state || Boolean(page);
      elements('work').hidden = !page;
      const pages = state?.pages || [];
      const signature = JSON.stringify(pages.map(item => [item.id, item.title, item.createdAt]));
      if (signature !== pageList) {
        pageList = signature;
        elements('pages').innerHTML = pages.map(item => `<option value="${escape(item.id)}">${escape(date.format(item.createdAt))} · ${escape(item.title)}</option>`).join('');
      }
      elements('pages-wrap').hidden = !pages.length;
      elements('pages').value = page?.id || '';
      elements('pages').disabled = !!drawing.draft;
      if (teacher) {
        elements('new').querySelector('button').disabled = !reachable || !!writes.length;
        elements('activate').hidden = !page || current;
        elements('activate').disabled = !reachable || !!writes.length;
        elements('turn').hidden = !current;
        elements('turn').disabled = !reachable || !!writes.length || !!drawing.draft;
        elements('turn').textContent = state?.writer === 'teacher' ? 'Передать ход ученику' : 'Вернуть ход себе';
        for (const name of ['attach', 'detach']) elements(name).disabled = !reachable || busy;
      } else elements('follow').hidden = !selected || selected === state?.activePageId;
      const canWrite = current && state.writer === account.role && !busy && !localFault;
      elements('title').textContent = page?.title || 'Лист';
      elements('turn-label').textContent = !page ? '' : !current ? 'Лист из истории' : state.writer === 'teacher' ? 'Пишет учитель' : 'Пишет ученик';
      for (const tool of ['pen', 'eraser']) elements(tool).disabled = !canWrite;
      const strokes = new Map((page?.strokes || []).map(stroke => [stroke.id, stroke]));
      for (const [, { request }] of writes) {
        if (request.pageId !== page?.id) continue;
        if (request.type === 'stroke') strokes.set(request.payload.id, { ...request.payload, author: account.id });
        if (request.type === 'erase') strokes.delete(request.payload.id);
      }
      drawing.update([...strokes.values()], { readOnly: !canWrite });
      attachView(page);
    }

    async function refresh() {
      const query = new URLSearchParams();
      if (selected) query.set('page', selected);
      if (state) query.set('pagesTurn', state.turn);
      const displayed = state?.page;
      if (displayed && Object.hasOwn(displayed, 'strokes')) {
        query.set('seen', displayed.id);
        query.set('revision', displayed.revision);
      }
      const next = await api(endpoint + (query.size ? '?' + query : ''), { signal: controller.signal });
      if (!alive) return;
      if (query.get('page') !== (selected || null)) return;
      if (!next.pages) next.pages = state.pages;
      if (next.page && !Object.hasOwn(next.page, 'strokes')) {
        next.page.strokes = displayed.strokes;
        next.page.material = displayed.material;
      }
      state = next;
      if (!reachable && /Сервер тетрадей|Хранилище тетрадей/.test(message)) message = '';
      reachable = true;
    }

    async function cycle() {
      if (running || !alive || denied) return;
      running = true;
      let retryDelay = INTERVAL;
      try {
        readQueue();
        await refresh();
        if (!alive) return;
        const accepted = [];
        let interruption;
        for (const [key, entry] of pending().slice(0, 12)) {
          if (!alive) return;
          try {
            const result = await api(endpoint + '/actions', { method: 'POST', body: JSON.stringify(entry.request), signal: controller.signal });
            if (result.opId !== entry.request.opId) throw Error('Нет подтверждения операции');
            accepted.push([key, entry]);
          } catch (error) {
            if (error.code === 'LEARNING_ACCOUNT_CHANGED' || (!definitive.has(error.status) &&
              !['NOTEBOOK_INK_LIMIT', 'NOTEBOOK_PAGE_LIMIT'].includes(error.code))) { interruption = error; break; }
            message = errors[error.code] || 'Операцию не удалось сохранить.';
            if (['stroke', 'erase'].includes(entry.request.type)) save(key, { ...entry, rejected: error.code || 'NOTEBOOK_REJECTED' });
            else remove(key);
          }
        }
        if (accepted.length) {
          if (accepted.some(([, entry]) => ['new-page', 'activate'].includes(entry.request.type))) selected = '';
          await refresh();
          if (alive) accepted.forEach(([key]) => remove(key));
        }
        if (interruption) throw interruption;
      } catch (error) {
        reachable = false;
        if (error.status === 429) retryDelay = 5000;
        if (!state && error.status >= 500) message = errors[error.code] || 'Сервер тетрадей пока недоступен. Повторяем подключение.';
        if ([401, 403, 404].includes(error.status) || error.code === 'LEARNING_ACCOUNT_CHANGED') {
          denied = true;
          state = null;
          message = errors[error.code] || 'Войдите в кабинет ученика или преподавателя.';
        }
      } finally {
        running = false;
        if (alive) { render(); wake(retryDelay); }
      }
    }

    function wake(delay = 0) {
      clearTimeout(timer);
      if (alive && !running && !denied) timer = setTimeout(cycle, delay);
    }
    function changePage(id) { selected = id === state?.activePageId ? '' : id; wake(); }
    elements('pages').onchange = event => changePage(event.target.value);
    elements('pen').onclick = () => setTool('pen');
    elements('eraser').onclick = () => setTool('eraser');
    function setTool(tool) {
      drawing.tool = tool;
      for (const name of ['pen', 'eraser']) elements(name).setAttribute('aria-pressed', String(tool === name));
    }
    if (teacher) {
      elements('new').onsubmit = event => {
        event.preventDefault();
        const input = event.currentTarget.elements.title;
        enqueue('new-page', { title: input.value.trim() || 'Урок' });
        input.value = '';
      };
      elements('activate').onclick = () => enqueue('activate', {}, { pageId: state.page.id, turn: state.turn });
      elements('turn').onclick = () => enqueue('turn', { writer: state.writer === 'teacher' ? 'student' : 'teacher' }, { pageId: state.page.id, turn: state.turn });
      elements('link').onclick = async () => {
        const link = new URL(location.pathname, location.origin);
        link.searchParams.set('role', 'student');
        link.hash = 'notebook=' + encodeURIComponent(learnerId);
        try { await navigator.clipboard.writeText(link.href); message = 'Ссылка ученика скопирована.'; }
        catch (_) {
          const field = document.createElement('input');
          field.readOnly = true; field.value = link.href; field.setAttribute('aria-label', 'Ссылка ученика');
          elements('link').after(field); field.select();
        }
        render();
      };
      elements('material-picker').ontoggle = event => {
        if (event.currentTarget.open && !materialPicker) materialPicker = root.LearningLessonWorkspace.materialPicker(elements('picker-host'), { catalog, limit: 1 });
      };
      elements('attach').onclick = () => {
        const item = materialPicker?.value()[0];
        const model = item && catalog.items.find(entry => entry.trainerId === item.trainerId && entry.contentId === item.contentId);
        if (model) enqueue('attach', { materialId: model.id }, { pageId: state.page.id });
        else { message = 'Выберите задание из списка.'; render(); }
      };
      elements('detach').onclick = () => enqueue('attach', { materialId: null }, { pageId: state.page.id });
    } else elements('follow').onclick = () => changePage(state.activePageId);
    elements('export').onclick = () => {
      const blob = new Blob([JSON.stringify({ version: 1, entries: [...entries.values()] }, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob), link = document.createElement('a');
      link.href = url; link.download = 'mathexam-notebook-local.json'; link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    };
    const onNetwork = () => wake();
    const onStorage = event => { if (!event.key || event.key.startsWith(prefix)) { readQueue(); render(); wake(); } };
    root.addEventListener('online', onNetwork);
    root.addEventListener('storage', onStorage);
    readQueue();
    render();
    wake();
    return () => {
      alive = false;
      clearTimeout(timer);
      controller.abort();
      root.removeEventListener('online', onNetwork);
      root.removeEventListener('storage', onStorage);
      drawing.destroy();
      materialPicker?.destroy();
      materialFrame?.destroy();
    };
  }

  root.LearningNotebook = { mount };
})(window);
