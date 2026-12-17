# Геометрия по памяти

Рабочая страница находится в `/geometry-memory/`. Параметры `?track=p` и `?track=s` открывают планиметрию и стереометрию. Для адресной проверки можно открыть `?topic=core-18`, `?view=topics` и `?view=test`. Поиск по учебнику доступен в разделе «Все темы». Номер обозначает пункт или параграф, а не номер упражнения.

Сохраняйте идентификаторы при редактировании карточек. Прогресс хранится в браузере, перенос между разными доменами выполняется через «Прогресс» → «Сохранить прогресс» и «Загрузить прогресс». Экспорт для занятий без сети содержит учебные материалы без записей ученика. Вспомогательная озвучка текста вопроса зависит от речевого движка устройства. Для видеороликов звуковая дорожка уже записана.

## Сборка и проверка

Команды выполняются из корня проекта. Нужны Node.js 22 или новее, jsdom, Python 3, FFmpeg с ffprobe и Python Playwright с соответствующими браузерами. Можно указать исполняемые файлы через CHROMIUM_PATH и WEBKIT_PATH. Визуальная проверка использует локальный HTTP-сервер. Для проверки опубликованного экземпляра задайте COURSE_ORIGIN=https://mathexam.space. Для выборочных размеров экрана задайте VIEWPORT=320,390. Для снимков задайте GEOMETRY_SCREENSHOTS.

```sh
node tools/geometry-memory/coverage.mjs
node tools/geometry-memory/build.mjs --check
node tools/geometry-memory/test.cjs --full
node tools/geometry-memory/spatial-test.cjs
python3 tools/geometry-memory/verify-media.py
python3 tools/geometry-memory/mobile.py chromium webkit
```

Генератор карты сверяет школьные реестры с вручную подобранными связями и обновляет книгу поиска и [отчёт](../../docs/reports/GEOMETRY_MEMORY_COVERAGE_20261217.md). При изменении материалов выполните сборку без `--check`, затем проверьте результат. Не правьте собранный HTML вручную. Скрипт проверки медиа декодирует каждый файл и контролирует длительность, формат, уровень звука и соответствие реплик.

## Запись изменённых уроков

Кадры строятся из тех же SVG, что и интерактивная схема. Для синтеза использован Piper 1.9.2 с русской моделью [Denis medium](https://huggingface.co/rhasspy/piper-voices/tree/main/ru/ru_RU/denis/medium), см. [карточку модели](Denis-MODEL_CARD.md). Модель и промежуточные звуковые файлы в сайт не входят. Для сборки установите piper-tts, onnxruntime, numpy, Pillow, cairosvg и svg.path. В каталоге OPEN_SANS_DIR нужны файлы OpenSans-Regular.ttf, OpenSans-Semibold.ttf и OpenSans-Bold.ttf.

Подготовьте вне рабочей копии каталог WORK с моделью и конфигурацией в `voice/denis.onnx` и `voice/denis.onnx.json`. Укажите путь к шрифтам и запускайте из корня проекта. Записывайте заново только изменённые уроки. Синтез речи может давать различную длительность записи при повторных запусках.

```sh
ROOT="$PWD"
TOOLS="$ROOT/tools/geometry-memory"
node --input-type=module -e "import {cards} from './tools/geometry-memory/src/course.mjs'; console.log(JSON.stringify(cards))" >"$WORK/cards.json"
(cd "$WORK" && python3 "$TOOLS/narrate.py" core-18 && python3 "$TOOLS/video.py" core-18)
TIMINGS="$WORK/spoken" node "$TOOLS/build.mjs" --timing
```

Проверьте изменения подписей и чертежей, затем запустите все проверки. При изменениях в озвучке включите в коммит соответствующие ролики и файл длительностей.
