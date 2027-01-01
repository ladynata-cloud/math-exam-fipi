/* Link and QR for the two built-in practice tasks. Keep editor text out of both. */
(() => {
  'use strict';
  function mount(panel) {
    const block=document.createElement('div');
    block.className='class-issue';
    block.innerHTML=`
      <fieldset>
        <legend>Выдать на телефоны</legend>
        <label><input type="radio" name="class-hints" value="1" checked> С подсказками</label>
        <label><input type="radio" name="class-hints" value="0"> Самопроверка в конце</label>
      </fieldset>
      <p class="md-small" data-issue="mode"></p>
      <div class="class-share">
        <button type="button" data-issue="zoom" aria-haspopup="dialog" hidden>
          <span data-issue="qr"></span>Развернуть QR
        </button>
        <div>
          <label for="class-link">Ссылка для класса</label>
          <input id="class-link" type="text" readonly>
          <button type="button" data-issue="copy" class="md-primary">Скопировать ссылку</button>
          <a data-issue="projector" target="_blank" rel="noopener noreferrer">На проектор</a>
          <a data-issue="open" target="_blank" rel="noopener noreferrer">Глазами ученика</a>
        </div>
      </div>
      <p role="status" data-issue="notice"></p>
      <p class="md-small">По ссылке откроются только две задачи. Ваши изменения в редакторе в неё не входят. Попросите показать результат на экране.</p>
      <a href="/downloads/pedagogam/MathExam-QR.pdf" download>Настольная памятка учителя · 10 кликабельных кодов. Не для сканирования с парты (PDF)</a>
    `;
    panel.querySelector('h3').after(block);
    const dialog=document.createElement('dialog');
    dialog.className='class-qr';
    dialog.setAttribute('aria-labelledby','class-qr-title');
    dialog.innerHTML=`
      <h2 id="class-qr-title"></h2>
      <p></p><div></div>
      <button type="button" autofocus>Закрыть QR</button>
    `;
    document.body.append(dialog);
    const item=key=>block.querySelector('[data-issue="'+key+'"]');
    const link=block.querySelector('#class-link');
    const zoom=item('zoom');
    let current;
    function update(topic) {
      current=topic;
      const hints=block.querySelector('input:checked').value;
      const url=new URL('/pedagogam/class.html',location.origin);
      url.searchParams.set('mode','class');
      url.searchParams.set('set',topic.key);
      url.searchParams.set('hints',hints);
      link.value=url.href;
      item('open').href=url.href;
      const projector=new URL(url);
      projector.searchParams.set('mode','projector');
      item('projector').href=projector.href;
      item('mode').textContent=hints==='1'?
        'Подсказки и проверка после каждой задачи.':
        'Оба ответа сверяются в конце. Подсказок по ходу решения нет.';
      let svg='';
      try {
        const qr=window.QR?.encode(url.href);
        if(qr)svg=window.QR.svg(qr,{border:4,label:'Открыть два задания по QR-коду'});
      } catch {
        // The human-readable link remains usable without a QR renderer.
      }
      item('notice').textContent=svg?'':'QR-код недоступен. Передайте ссылку классу.';
      zoom.hidden=!svg;
      zoom.parentElement.classList.toggle('class-link-only',!svg);
      item('qr').innerHTML=svg;
      dialog.querySelector('h2').textContent=topic.name+' · два задания';
      dialog.querySelector('p').textContent=hints==='1'?'С подсказками':'Без подсказок · самопроверка в конце';
      dialog.querySelector('div').innerHTML=svg;
    }
    block.querySelector('fieldset').addEventListener('change',()=>update(current));
    zoom.addEventListener('click',()=>dialog.showModal());
    dialog.querySelector('button').addEventListener('click',()=>dialog.close());
    link.addEventListener('click',()=>link.select());
    item('copy').addEventListener('click',async()=>{
      const text=link.value;
      try {
        await navigator.clipboard.writeText(text);
        if(link.value===text)item('notice').textContent='Ссылка скопирована.';
      } catch {
        if(link.value!==text)return;
        link.focus();
        link.select();
        item('notice').textContent='Ссылка выделена. Скопируйте её вручную.';
      }
    });
    return update;
  }
  window.MathExamClassIssue={mount};
})();
