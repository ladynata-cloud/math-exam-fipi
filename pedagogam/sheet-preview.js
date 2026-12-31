// The existing desk owns selection and the homework message. This enhancement
// watches its pupil PDF link, including changes triggered by the topic hash.
(() => {
  'use strict';

  const selector = '.md-desk [data-panel="sheet"]';
  const panel = document.querySelector(selector);
  if (panel) attach(panel);
  else {
    // The public navigator may load the lesson desk asynchronously.
    const ready = new MutationObserver(() => {
      const sheet = document.querySelector(selector);
      if (sheet) { ready.disconnect(); attach(sheet); }
    });
    ready.observe(document.body, {childList:true, subtree:true});
  }

  function attach(sheet) {
    const pdf = sheet.querySelector('[data-md="pdf"]');
    const options = sheet.querySelector('.md-versions');
    if (!pdf || !options || sheet.querySelector('.sp-card')) return;
    const card = document.createElement('section');
    card.className = 'sp-card';
    card.setAttribute('aria-label','Отдельный вариант для класса');
    card.innerHTML = `
      <div class="sp-row">
        <button type="button" class="sp-thumb" aria-haspopup="dialog">
          <img alt="" width="1191" height="1684">
          <span>Увеличить</span>
        </button>
        <div class="sp-tools">
          <strong class="sp-title"></strong>
          <span class="sp-size"></span>
          <a class="sp-open" target="_blank" rel="noopener">Открыть PDF для ученика</a>
        </div>
      </div>
      <div class="sp-buttons">
        <button type="button" class="sp-copy">Скопировать ссылку</button>
        <button type="button" class="sp-qr" aria-haspopup="dialog">QR-код</button>
      </div>
      <input class="sp-link" aria-label="Ссылка на вариант для ученика" readonly hidden>
      <div role="status"></div>`;
    options.after(card);
    const typo = document.createElement('a');
    typo.className = 'sp-typo';
    typo.textContent = 'Сообщить об опечатке в варианте';
    sheet.append(typo);
    const pick = name => card.querySelector(name);
    const thumb = pick('.sp-thumb');
    const copy = pick('.sp-copy');
    const qr = pick('.sp-qr');
    const status = pick('[role=status]');
    const manual = pick('.sp-link');
    let current;

    function render() {
      if (sheet.hidden) return;
      const match = /^\/pedagogam\/materialy\/([a-z-]+)\/zadaniya\.pdf#page=(\d+)$/.exec(pdf.getAttribute('href'));
      const chosen = options.querySelector('[aria-pressed=true]');
      const letter = chosen?.textContent.trim().split(' ').pop();
      const key = {А:'a', Б:'b', В:'v', Г:'g'}[letter];
      card.hidden = typo.hidden = !match || !key;
      if (card.hidden) { current = null; return; }
      const path = '/pedagogam/previews/' + match[1] + '/' + key;
      if (current?.path === path) return;
      const count = match[1] === 'ravenstvo-treugolnikov' ? 2 : 1;
      const title = sheet.querySelector('[data-md="name"]').textContent + ' · вариант ' + letter;
      const url = 'https://mathexam.space' + path + '.pdf';
      current = {path, count, title, url};
      pick('.sp-title').textContent = 'Только вариант\u00a0' + letter;
      pick('.sp-size').textContent = (count === 1 ? '1 лист' : '2 листа') + ' А4 · без\u00a0ответов';
      thumb.querySelector('img').src = path + '-1.webp';
      thumb.setAttribute('aria-label','Увеличить листы · ' + title);
      pick('.sp-open').href = path + '.pdf';
      pick('.sp-open').setAttribute('aria-label','Открыть PDF в новой вкладке · ' + title);
      qr.hidden = !window.QR?.encode || !window.QR?.svg;
      status.textContent = '';
      manual.hidden = true;
      manual.value = url;
      typo.href = 'mailto:nata4os@bk.ru?subject=' + encodeURIComponent('MathExam · ' + title) +
        '&body=' + encodeURIComponent('Задание № …\nЧто стоит исправить …\n' + url);
    }
    copy.addEventListener('click', async () => {
      const selected = current;
      try {
        await navigator.clipboard.writeText(selected.url);
        if (selected === current) status.textContent = 'Ссылка на выбранный вариант скопирована.';
      } catch {
        if (selected !== current) return;
        manual.hidden = false;
        manual.focus();
        manual.select();
        status.textContent = 'Скопируйте выделенную ссылку.';
      }
    });

    function openDialog(button) {
      const {title, count, path, url} = current;
      const isCode = button === qr;
      const dialog = document.createElement('dialog');
      dialog.className = 'sp-view' + (isCode ? ' sp-code' : '');
      dialog.setAttribute('aria-label',title);
      dialog.innerHTML = `
        <div class="sp-bar"><strong></strong>
          <button type="button" class="sp-zoom" aria-pressed="false">Увеличить</button>
          <button type="button" class="sp-close" autofocus>Закрыть</button>
        </div>
        <div class="sp-pages" tabindex="0"></div>`;
      dialog.querySelector('strong').textContent = title;
      const pages = dialog.querySelector('.sp-pages');
      const zoom = dialog.querySelector('.sp-zoom');
      if (isCode) {
        zoom.remove();
        const qrData = window.QR.encode(url);
        if (qrData) pages.innerHTML = window.QR.svg(qrData, {border:4,label:'QR-код выбранного варианта без ответов'});
        const link = document.createElement('a');
        link.textContent = url;
        link.href = path + '.pdf';
        pages.append(link);
      } else {
        for (let n=1; n<=count; n++) {
          const img = document.createElement('img');
          img.src = path + '-' + n + '.webp';
          img.alt = title + '. Лист ' + n + ' из ' + count + '.';
          pages.append(img);
        }
        zoom.addEventListener('click', () => {
          const position = pages.scrollTop / pages.scrollHeight;
          const larger = pages.classList.toggle('sp-large');
          zoom.setAttribute('aria-pressed', String(larger));
          zoom.textContent = larger ? 'По ширине' : 'Увеличить';
          pages.scrollTop = position * pages.scrollHeight;
        });
      }
      dialog.querySelector('.sp-close').addEventListener('click', () => dialog.close());
      dialog.addEventListener('close', () => {
        dialog.remove();
        button.focus({preventScroll:true});
      }, {once:true});
      document.body.append(dialog);
      dialog.showModal();
    }

    thumb.addEventListener('click', () => openDialog(thumb));
    qr.addEventListener('click', () => openDialog(qr));
    const changed = new MutationObserver(render);
    changed.observe(pdf,{attributes:true,attributeFilter:['href']});
    changed.observe(sheet,{attributes:true,attributeFilter:['hidden']});
    render();
  }
})();
