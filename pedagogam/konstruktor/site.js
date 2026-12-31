/* The teacher chooses local files. Only the generated menu is rendered here. */
(() => {
  'use strict';

  const escapeText = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

  function menu(title, lessons) {
    const links = lessons.map(({filename, label}) =>
      `<li><a href="${filename}">${escapeText(label)}</a></li>`
    ).join('\n');
    const captions = lessons.map(({filename, label}) => [filename, label]);
    const metadata = encodeURIComponent(JSON.stringify({title, captions}));
    return `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="mathexam-class" content="${metadata}">
<title>${escapeText(title)}</title>
<style>
body{margin:0;background:#f8f8f3;color:#12343c;font:1rem/1.5 system-ui,sans-serif}
main{max-width:42rem;margin:6vh auto;padding:0 1rem;overflow-wrap:anywhere}
h1{font:700 clamp(1.85rem,6vw,3rem)/1.1 Georgia,serif;margin:.4em 0}
strong{color:#00685b;text-transform:uppercase;letter-spacing:.08em;font-size:.85rem}
ol{padding:0;list-style:none;counter-reset:lesson}
a{display:flex;align-items:center;gap:.8rem;color:#12343c;font-weight:700;text-decoration:none;
background:white;border:1px solid #cddfd9;border-radius:12px;padding:1rem;margin-bottom:.65rem}
a::before{counter-increment:lesson;content:counter(lesson,decimal-leading-zero);color:#00685b}
a::after{content:"→";margin-left:auto;color:#00685b}
a:hover,a:focus-visible{background:#e6f2ec;border-color:#00685b}
</style>
</head>
<body><main>
<strong>Тренажёры</strong>
<h1>${escapeText(title)}</h1>
<p>Выберите занятие. Чтобы вернуться к списку, нажмите «Назад» в браузере.</p>
<ol>
${links}
</ol>
</main></body>
</html>`;
  }

  // Read our own captions without parsing or displaying any imported HTML.
  async function readMenu(file) {
    const text = await file.slice(0, 1024 * 1024).text();
    const match = text.match(/<meta name="mathexam-class" content="([^"]+)">/);
    if (!match) return null;
    const {title, captions} = JSON.parse(decodeURIComponent(match[1]));
    if (typeof title !== 'string' || !Array.isArray(captions) ||
      !captions.every(pair => Array.isArray(pair) && pair.length === 2 &&
        pair.every(value => typeof value === 'string'))) throw new Error('index.html');
    return {title, labels: new Map(captions)};
  }

  function init(root, getTrainer) {
    root.innerHTML = `
      <h2 tabindex="-1">Сайт класса</h2>
      <p>Соберите несколько занятий под одной ссылкой. В архиве будут страница меню <code>index.html</code> и все выбранные тренажёры. Сайт можно открыть на компьютере или опубликовать бесплатно.</p>
      <div class="class-actions">
        <button type="button" id="class-add">Добавить из редактора</button>
        <button type="button" id="class-pick" class="secondary">Выбрать HTML с устройства</button>
        <input id="class-files" type="file" multiple accept=".html" hidden>
      </div>
      <p class="muted">Выбирайте только проверенные тренажёры, каждый в одном файле. Чтобы продолжить работу, распакуйте прежний ZIP и выберите сразу все HTML вместе с <code>index.html</code>. Восстановятся и подписи.</p>
      <div id="class-menu" hidden>
        <label>Название сайта
          <input id="class-title" type="text" value="Математика для класса" maxlength="120">
        </label>
        <ol id="class-list"></ol>
        <p class="muted">В меню можно менять подписи. Чтобы сохранить адрес занятия, поправьте его в редакторе и нажмите «Заменить из редактора» в нужной строке.</p>
        <button type="button" id="class-save">Скачать сайт в ZIP</button>
        <p class="muted">Список хранится в этой вкладке до перезагрузки. После изменений скачайте архив заново. Файлы никуда не отправляются.</p>
      </div>
      <div class="class-actions">
        <span id="class-note" role="status"></span>
        <button type="button" id="class-undo" class="secondary" hidden>Отменить</button>
      </div>
      <details id="class-help">
        <summary>Как открыть в классе и проверить на телефоне</summary>
        <ol>
          <li>Распакуйте ZIP целиком в новую папку. Откройте <code>index.html</code> в браузере на компьютере и нажмите каждую ссылку. Сохраните файлы рядом под теми же именами.</li>
          <li>Попробуйте ошибочный ответ, подсказку и верное решение. Убедитесь, что все задания работают без сети, прежде чем переносить папку на школьный компьютер.</li>
          <li>На телефоне просмотрщик чата может отключить кнопки. Опубликуйте сайт по инструкции ниже, откройте ссылку в браузере без входа в аккаунт и проверьте ввод с экранной клавиатурой в школьной сети.</li>
        </ol>
      </details>
      <details>
        <summary>GitHub Pages · как получить бесплатную ссылку</summary>
        <p>Понадобится аккаунт GitHub. Файлы, история правок и ответы в коде будут общедоступны. Уберите имена детей, оценки, ключи и материалы без разрешения на публикацию.</p>
        <ol>
          <li>Распакуйте ZIP. На GitHub <a href="https://github.com/new" target="_blank" rel="noopener noreferrer">создайте репозиторий</a> с именем <code>uroki</code>. Выберите <b>Public</b>, включите <b>Add README</b> и нажмите <b>Create repository</b>.</li>
          <li>Во вкладке <b>Code</b> выберите <b>Add file → Upload files</b>. Перетащите все файлы из распакованной папки, включая <code>index.html</code>, прямо в корень репозитория. Нажмите <b>Commit changes</b>.</li>
          <li>В этом репозитории откройте <b>Settings → Pages</b>. В <b>Source</b> выберите <b>Deploy from a branch</b>, ниже укажите ветку <b>main</b> и папку <b>/(root)</b>. Нажмите <b>Save</b>.</li>
          <li>Подождите до 10 минут. Обновите страницу <b>Pages</b> и откройте <b>Visit site</b>. Скопируйте адрес вида <code>https://login.github.io/uroki/</code> для класса.</li>
        </ol>
        <p><b>Ошибка 404?</b> Проверьте вкладку <b>Actions</b>, имя <code>index.html</code> со строчной буквы и наличие всех HTML рядом с ним. Для обновления повторите шаг 2 с новой версией файлов. Удалённое из меню занятие остаётся доступным по прежнему адресу, пока его файл есть в репозитории.</p>
      </details>
      <details>
        <summary>Google Sites · как добавить кнопку на свой сайт</summary>
        <p>Сначала получите общедоступную ссылку через GitHub Pages. Для одного занятия откройте его из меню и скопируйте адрес из браузера.</p>
        <ol>
          <li>На компьютере войдите в <a href="https://sites.google.com/" target="_blank" rel="noopener noreferrer">Google Sites</a>. Создайте пустой сайт или откройте свой для редактирования.</li>
          <li>Выберите <b>Вставка → Кнопка</b>. Укажите название, например «Дроби», и вставьте ссылку. Разместите кнопку на странице. Так тренажёр займёт весь экран телефона без прокрутки внутри рамки.</li>
          <li>Нажмите <b>Опубликовать</b>, задайте адрес и проверьте доступ для учеников в настройках общего доступа. Откройте опубликованную страницу в приватном окне и нажмите кнопку. Если школа ограничивает доступ, дайте классу прямую ссылку на Pages.</li>
        </ol>
        <p>Ограничения Google Sites не закрывают доступ к публичным файлам на GitHub.</p>
      </details>
      <template id="class-row">
        <li>
          <label><span></span><input type="text" maxlength="160"></label>
          <div class="class-actions">
            <button type="button" class="secondary class-replace">Заменить из редактора</button>
            <button type="button" class="secondary class-remove">Убрать</button>
          </div>
        </li>
      </template>`;
    const find = selector => root.querySelector(selector);
    const lessons = [];
    const usedNames = new Set();
    const title = find('#class-title');
    const list = find('#class-list');
    const files = find('#class-files');
    const undo = find('#class-undo');
    const save = find('#class-save');
    const note = find('#class-note');
    const heading = find('h2');

    function tell(text, revert) {
      note.textContent = text;
      undo.hidden = !revert;
      undo.onclick = revert ? () => {
        revert();
        render();
        tell('Изменение отменено.');
      } : null;
      note.scrollIntoView({block: 'nearest'});
    }

    function render() {
      find('#class-menu').hidden = !lessons.length;
      list.replaceChildren();
      lessons.forEach((lesson, i) => {
        const row = find('#class-row').content.firstElementChild.cloneNode(true);
        row.querySelector('span').textContent = `${i + 1}. Подпись для ${lesson.filename}`;
        const field = row.querySelector('input');
        field.value = lesson.label;
        field.oninput = () => { lesson.label = field.value; };
        row.querySelector('.class-replace').onclick = () => {
          const current = getTrainer();
          if (!current) return;
          const previous = lesson.html;
          lesson.html = current.html;
          tell(`Занятие «${lesson.label}» заменено, адрес сохранён.`, () => { lesson.html = previous; });
        };
        row.querySelector('.class-remove').onclick = () => {
          lessons.splice(i, 1);
          render();
          tell(`«${lesson.label}» убрано из меню.`, () => lessons.splice(i, 0, lesson));
        };
        list.append(row);
      });
    }

    function append({title, filename, html}) {
      const original = filename.toLowerCase();
      const valid = /^[a-z0-9][a-z0-9_-]{0,63}\.html$/.test(original) &&
        !/^(index|con|prn|aux|nul|com\d|lpt\d)\.html$/.test(original);
      const stem = valid ? original.slice(0, -5) : 'urok';
      let name = stem + '.html';
      let suffix = 2;
      while (usedNames.has(name)) {
        const ending = '-' + suffix++;
        name = stem.slice(0, 64 - ending.length) + ending + '.html';
      }
      usedNames.add(name);
      lessons.push({filename: name, label: title.slice(0, 160), html});
      return name;
    }

    window.MathExamSite.addTrainer = trainer => {
      if (!trainer) return false;
      heading.focus({preventScroll: true});
      heading.scrollIntoView({block: 'start'});
      if (lessons.some(item => item.html === trainer.html)) {
        tell('Этот вариант уже в меню. Измените задание в редакторе, чтобы добавить другой.');
        return false;
      }
      const name = append(trainer);
      render();
      tell(`Добавлено «${trainer.title}» (${name}). Изменения в редакторе не меняют эту копию.`);
      return true;
    };

    find('#class-add').onclick = () => window.MathExamSite.addTrainer(getTrainer());
    find('#class-pick').onclick = () => files.click();
    files.onchange = async () => {
      const selected = Array.from(files.files);
      files.value = '';
      if (!selected.length) return;
      const valid = selected.filter(file => file.size && /\.html$/i.test(file.name));
      const messages = [];
      if (valid.length < selected.length) messages.push('Пустые файлы и файлы без расширения .html пропущены.');
      const index = valid.find(file => file.name === 'index.html');
      let restored;
      if (index) {
        try {
          restored = await readMenu(index);
        } catch {
          tell('Не удалось прочитать index.html. Выберите только файлы занятий.');
          return;
        }
      }
      let incoming = valid;
      if (restored) {
        const order = Array.from(restored.labels.keys());
        incoming = valid.filter(file => file !== index);
        const names = new Set(incoming.map(file => file.name));
        if (order.some(name => !names.has(name))) messages.push('Выбраны не все файлы прежнего меню. Добавьте недостающие занятия отдельно.');
        const position = file => restored.labels.has(file.name) ? order.indexOf(file.name) : order.length;
        incoming.sort((a, b) => position(a) - position(b));
        if (!lessons.length && incoming.length) title.value = restored.title.slice(0, 120);
      }
      for (const file of incoming) {
        const label = restored?.labels.get(file.name) || file.name.slice(0, -5);
        const name = append({title: label, filename: file.name, html: file});
        if (name !== file.name) messages.push(`${file.name} → ${name}.`);
      }
      render();
      tell(`Добавлено занятий: ${incoming.length}. ${messages.join(' ')}`);
    };

    save.onclick = async () => {
      const fields = [title, ...list.querySelectorAll('input')];
      const blank = fields.find(field => !field.value.trim());
      if (blank) {
        tell('Укажите название сайта и подпишите каждое занятие.');
        blank.focus();
        return;
      }
      save.disabled = true;
      tell('Собираем архив…');
      try {
        const zip = new window.JSZip();
        zip.file('index.html', menu(title.value.trim(), lessons));
        for (const lesson of lessons) zip.file(lesson.filename, lesson.html);
        const blob = await zip.generateAsync({type: 'blob'});
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = 'uroki.zip';
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 60000);
        tell('Архив подготовлен. Распакуйте uroki.zip целиком и откройте index.html в браузере.');
        find('#class-help').open = true;
      } catch {
        tell('Не удалось собрать ZIP. Проверьте, что исходные файлы доступны на устройстве, и попробуйте ещё раз.');
      } finally {
        save.disabled = false;
      }
    };
  }

  window.MathExamSite = {init};
})();
