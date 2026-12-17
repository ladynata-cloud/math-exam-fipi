# Individual lesson-practice constructor

## Решение владельца от 17 декабря 2026 года

Владелец прямо принял [формат индивидуальных ссылок v1](../adr/individual-lesson-practice-links.md) для [№795](https://github.com/ladynata-cloud/math-exam-fipi/pull/795) и разрешил публикацию после проверок при отсутствии открытых комнат на доске. Применяется [действующий порядок выпуска](../OWNER_RELEASE_AUTHORIZATION.md). Если перед слиянием доска недоступна или показывает открытые комнаты, выпуск откладывается. Упоминания об ожидавшемся решении ниже относятся к ранним проверкам.

## Identity and goal

- Owner request (2026-11-30): "В PR №792 появился тренажёр НОК. Создать конструктор индивидуальных тренажёров".
- Base: main `302e29417cb5b23fd55823449fabb6a3154df22d`; branch: `lesson/individual-trainer-constructor`.
- Review level: NEW_ARCHETYPE (new URL-configured generator prototype; isolated from shared runtime).
- Source: PR #792, blob `3890ad7ec062db94ef8dd243308eb0b9724071e9` (guided LCM/fraction sequence and styles). This prototype does not modify or depend on merging #792.
- Goal: one deployed page, many individual learner links, without API calls or separate deployments for each lesson.

## Scope and acceptance

- Anonymous noindex standalone page at `trainers/lesson-practice/constructor.html`.
- Teacher chooses preset or edits up to 24 guided examples; optional separate printable homework, otherwise deterministic analogues (not guaranteed identical difficulty or distinct for all boundary values).
- Seven types: prime-factor LCM, common denominator, compare, add/subtract fractions, decimal multiplication and decimal division (positive operands, terminating quotients up to 6 places).
- Student link carries only validated task arrays, versioned in URL fragment. No registration, names, personal records, AI, network calls, backend, shared board, local storage or catalog changes. Results are session-only and not sent to teacher.
- Fraction display and answer entry use a vertical numerator and denominator in learner view. One meaningful intermediate step at a time, error-specific feedback and hints; count solved and solved without hints/errors.
- Links need to be treated as shareable practice, not private/authenticated data; no secret or personal information. Teacher manually enters examples; PDF/AI extraction and short server-issued links out of scope. Decimal division teaches decimal-point shift and quotient, not the complete long-division column algorithm.
- No change to existing trainers, PR #792, home, sitemap, shared JS, or deployments.

## Initial verification on 30 November 2026

- Exact HTML blob `1c6b176fb62480d0bdb499069e6538de9591ef40`.
- V8 executed actual core, 10,108 assertions on calculations, intermediate answers, invalid inputs, URL roundtrip and homework; further independent enumeration of 10,000 LCM pairs confirmed by multiples search. Regression suite created at `tests/individual-trainer-constructor.test.cjs`; all five suite groups ran against fetched HTML via V8 adapter for Node's assert/test/fs interface.
- Reproduce locally: `node --test tests/individual-trainer-constructor.test.cjs`.
- Not run: real Chromium/Firefox/mobile layout or accessibility, Node CLI itself, live site, board integration, pupil pilot, independent review, CI as of this record. Browser checks must cover 320/390/1280px, clipboard and URL roundtrip, print, bad LCM, hint and wrong-answer counters, compare, negative fractional result, decimal keypad, restart and invalid links.
- New archetype prototype remains Draft pending actual browser checks, applicable CI, independent technical/pedagogical review and owner acceptance of the archetype before rollout. No external provider audit performed.
- Authorization: current explicit user request authorizes prototype implementation; standing [owner release policy](../OWNER_RELEASE_AUTHORIZATION.md) applies after all required checks and archetype acceptance. Do not merge or publish unverified draft.

## Risk and rollback

- Risk: long fragment links in messengers, input constraints, layout and browser behavior. No backend/data migration. Verify the public page before distributing links. If the initial release fails, revert its squash commit in a separate reviewed change. After distributing links, restore a known-good v1 reader at the same path to preserve issued links. Removing the page invalidates them.

## Проверка прототипа 4 декабря

На актуальной основной ветке после #792 и #926 воспроизведена техническая приёмка исходной автономной страницы. Команда `node --test tests/individual-trainer-constructor.test.cjs` проходит пять групп, включая десять тысяч независимых сравнений для НОК. Исполняемый сценарий `tests/individual-trainer-constructor-browser.py` открывает локальный HTTP-адрес в двух независимых контекстах Chromium. На 320, 390 и 1280 px преподаватель собрал свою ссылку; ученик прошёл все семь типов с известными числовыми эталонами, получил ожидаемый итог 5/7 самостоятельно после одной ошибки и одной подсказки. Проверены отрицательный результат, эквивалентная десятичная запись, повреждённая ссылка, печатный PDF с отдельной домашней работой, системный буфер и ручное копирование при отказе.

Воспроизведение требует Python Playwright, Chromium и pdftotext. Путь к отдельному Chromium задаётся переменной CHROMIUM_EXECUTABLE_PATH. [Проект решения о версии индивидуальной ссылки](../adr/individual-lesson-practice-links.md) описывает поддержку старых ссылок и последствия отката. Проверка пройдена на синтетических примерах. Апробация учениками и решение о публичном принятии формата остаются отдельными этапами.


## Проверка кандидата 17 декабря

Исходная ветка `f5b54ac9` совмещена с `main` через обычные слияния с сохранением истории. Сначала проверена база `26225572`, затем `41203135` после изменения входов в экзаменационные курсы в №1122. Оба виртуальных слияния прошли без конфликтов. Набор путей и содержимое пяти файлов прототипа при совмещении с каждой базой сохранились. Новая страница остаётся автономной и закрытой от индексации. Действующие курсы, доска, карта сайта и каталог не менялись.

На исходной версии печать из браузера при закрытом блоке домашней работы давала пустой лист. При 24 заданиях инструкция могла оторваться от примера на следующую страницу. В узком окне поля скрывали часть произведения и числителя. Параметры из адреса редактора попадали в ссылку ученика. Эти случаи исправлены. Программа различает составные множители, общее кратное больше НОК, преждевременное сокращение, потерянный знак и неверное положение запятой. Для единицы пояснено отсутствие простых множителей. При делении учитывается полная запись делителя, в том числе нули в конце. Статические дроби получили доступные подписи, поля ввода остались отдельными элементами.

### Воспроизведение

- `node --test tests/individual-trainer-constructor.test.cjs`
- `python3 tests/individual-trainer-constructor-browser.py` с Python Playwright, Chromium и pdftotext. Для системного Chromium задайте `CHROMIUM_EXECUTABLE_PATH`.
- После выпуска запустите тот же сценарий с флагом `--live` из проверенной версии. Он сравнит ответ [сайта](https://mathexam.space/trainers/lesson-practice/constructor.html) с локальным HTML и повторит сценарии на синтетических данных.

### Локальные результаты

HTML `5e576f065e0df2f9dcd5185ef6a8a17157f258a0` проверен на синтетических упражнениях. В Node прошли все 8 групп, включая независимый перебор 10 000 пар НОК и образец прежней ссылки v1. Отдельная проверка с точными рациональными числами охватила 86 547 примеров. Из них 76 199 приняты и 10 348 недопустимых делений отклонены. Сверены 376 414 полей и 9 522 фрагмента, созданные прежней версией редактора. Все эти фрагменты открылись с исходными наборами и при повторном кодировании совпали побайтово.

В Chromium при ширине окна 320, 390 и 1280 пикселей проверены раздельные контексты учителя и ученика, семь типов упражнений, разрешение и отказ буфера обмена, ручное копирование, печать при закрытом, открытом и повторно закрытом блоке, повторный старт и повреждённая ссылка. Дополнительно проверены вывод дробей в дереве доступности и управление с клавиатуры. На 320 пикселях проверены подсказки после 25 намеренных ошибок на всех шагах основного набора и ещё четыре пограничных примера. В печатном варианте для 24 заданий на общий знаменатель на одном листе A4 присутствуют все 24 инструкции. Просмотр PDF сохраняет текущий шаг, введённый ответ и состояние раскрытия домашней работы.

`node tools/public-home-coverage.cjs` не выявил пропусков. Прошли `python3 tools/seo-sitemap.test.py` (13 тестов), `python3 tools/build-sitemap.py --check` (713 адресов), `python3 tools/seo-check.py` и `python3 tools/seo-new-trainers.py --base 41203135`. Автономная страница с `noindex` не требует добавления в карту сайта.

Результаты локальной проверки не подтверждают публикацию. Проверки GitHub и реального адреса фиксируются при выпуске. Ученического пилота, внешнего аудита, проверки на физическом принтере и пересылки через мессенджеры не проводилось. В Chromium открылась ссылка из 2330 символов с 24 упражнениями и 24 домашними заданиями на сравнение дробей с трёхзначными числителями и знаменателями. Если приложение обрезает ссылку, преподаватель может разделить задания на два набора.
