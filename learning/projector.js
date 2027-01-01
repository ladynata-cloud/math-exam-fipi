// Only loaded for mode=projector. The activity owns the maths and any first-step
// hint. The projector must never use a visible teacher key or a pupil draft.
(() => {
  'use strict';

  function clock(button, display) {
    let elapsed = 0;
    let start;
    let interval;
    function update() {
      const total = Math.floor((elapsed + (interval ? performance.now() - start : 0)) / 1000);
      display.textContent = [Math.floor(total / 60), total % 60].map(x => String(x).padStart(2,'0')).join(':');
    }
    function pause() {
      if (!interval) return;
      elapsed += performance.now() - start;
      clearInterval(interval);
      interval = null;
      button.textContent = 'Продолжить';
      update();
    }
    button.onclick = () => {
      if (interval) return pause();
      start = performance.now();
      interval = setInterval(update, 250);
      button.textContent = 'Пауза';
    };
    return {
      pause,
      reset() {
        pause();
        elapsed = 0;
        button.textContent = 'Старт';
        update();
      }
    };
  }

  function showCode(url, draw, diary) {
    const dialog = document.createElement('dialog');
    dialog.className = 'mx-lesson-code';
    dialog.setAttribute('aria-label','QR-код задания для учеников');
    dialog.innerHTML = `
      <div class="mx-lesson-title"><strong>Задание для учеников</strong><button type="button" autofocus>Закрыть</button></div>
      <div class="mx-lesson-qr"></div>
      <button type="button" class="mx-copy">Скопировать текст и ссылку для ЭЖД</button>
      <textarea readonly hidden rows="5" aria-label="Текст и ссылка для ЭЖД"></textarea>
      <div role="status"></div>`;
    const text = dialog.querySelector('textarea');
    text.value = diary + '\n' + url;
    const status = dialog.querySelector('[role=status]');
    dialog.querySelector('[autofocus]').onclick = () => dialog.close();
    dialog.querySelector('.mx-copy').onclick = async () => {
      try {
        await navigator.clipboard.writeText(text.value);
        status.textContent = 'Текст и ссылка скопированы.';
      } catch {
        text.hidden = false;
        text.focus();
        text.select();
        status.textContent = 'Скопируйте выделенный текст вручную.';
      }
    };
    dialog.onclose = () => dialog.remove();
    document.body.append(dialog);
    dialog.showModal();
    draw(dialog.querySelector('.mx-lesson-qr'),url);
  }

  function mount(lessonUrl, draw) {
    const activity = window.MathExamProjection;
    const host = activity?.host || document.querySelector('main') || document.body;
    const bar = document.createElement('div');
    bar.className = 'mx-projector-panel';
    bar.setAttribute('data-nosnippet','');
    bar.innerHTML = `
      <div class="mx-reveal" aria-live="polite"></div>
      <div class="mx-projector-controls">
        <div class="mx-time"><span role="timer">00:00</span><button type="button">Старт</button></div>
        <button type="button" class="mx-advance">Сверить первый шаг</button>
        <button type="button" class="mx-open-qr">Показать QR-код</button>
      </div>`;
    host.append(bar);
    const timer = clock(bar.querySelector('.mx-time button'),bar.querySelector('[role=timer]'));
    const advance = bar.querySelector('.mx-advance');
    const reveal = bar.querySelector('.mx-reveal');
    // Interactive trainers without step data retain their own hint/check
    // controls. Never invent a numerical answer for a randomised exercise.
    advance.hidden = !activity;
    let step = 0;
    function reset() {
      timer.reset();
      step = 0;
      advance.textContent = 'Сверить первый шаг';
      reveal.replaceChildren();
    }
    advance.onclick = () => {
      if (step === 2) return reset();
      timer.pause();
      const part = document.createElement('div');
      part.append(step === 0 ? activity.trap : activity.solution);
      reveal.append(part);
      step += 1;
      advance.textContent = step === 1 ? 'Показать проверку' : 'К условию';
      advance.scrollIntoView({block:'nearest'});
    };
    // Some labs switch variants with replaceState. These changes do not
    // emit hashchange, and the previous answer must not follow the new task.
    let lastUrl = location.href;
    function sync() {
      if (!bar.isConnected) host.append(bar);
      if (lastUrl !== location.href) {
        lastUrl = location.href;
        reset();
      }
    }
    window.addEventListener('hashchange',sync);
    window.addEventListener('popstate',sync);
    document.addEventListener('change',sync);
    document.addEventListener('click',sync);
    bar.querySelector('.mx-open-qr').onclick = () => {
      timer.pause();
      showCode(lessonUrl(), draw, activity?.diary ||
        'Решите задание. Запишите в тетрадь ответ на вопрос «С какого действия вы начали и почему?»');
    };
  }
  window.MathExamProjector = {mount};
})();
