# Individual lesson-practice constructor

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

## Verification

- Exact HTML blob `1c6b176fb62480d0bdb499069e6538de9591ef40`.
- V8 executed actual core, 10,108 assertions on calculations, intermediate answers, invalid inputs, URL roundtrip and homework; further independent enumeration of 10,000 LCM pairs confirmed by multiples search. Regression suite created at `tests/individual-trainer-constructor.test.cjs`; all five suite groups ran against fetched HTML via V8 adapter for Node's assert/test/fs interface.
- Reproduce locally: `node --test tests/individual-trainer-constructor.test.cjs`.
- Not run: real Chromium/Firefox/mobile layout or accessibility, Node CLI itself, live site, board integration, pupil pilot, independent review, CI as of this record. Browser checks must cover 320/390/1280px, clipboard and URL roundtrip, print, bad LCM, hint and wrong-answer counters, compare, negative fractional result, decimal keypad, restart and invalid links.
- New archetype prototype remains Draft pending actual browser checks, applicable CI, independent technical/pedagogical review and owner acceptance of the archetype before rollout. No external provider audit performed.
- Authorization: current explicit user request authorizes prototype implementation; standing [owner release policy](../OWNER_RELEASE_AUTHORIZATION.md) applies after all required checks and archetype acceptance. Do not merge or publish unverified draft.

## Risk and rollback

- Risk: long fragment links in messengers, input constraints, layout and browser behavior. No backend/data migration. Rollback by reverting the three added files; this will invalidate issued links, so do not issue links before live verification.

## Проверка прототипа 4 декабря

На актуальной основной ветке после #792 и #926 воспроизведена техническая приёмка исходной автономной страницы. Команда `node --test tests/individual-trainer-constructor.test.cjs` проходит пять групп, включая десять тысяч независимых сравнений для НОК. Исполняемый сценарий `tests/individual-trainer-constructor-browser.py` открывает локальный HTTP-адрес в двух независимых контекстах Chromium. На 320, 390 и 1280 px преподаватель собрал свою ссылку; ученик прошёл все семь типов с известными числовыми эталонами, получил ожидаемый итог 5/7 самостоятельно после одной ошибки и одной подсказки. Проверены отрицательный результат, эквивалентная десятичная запись, повреждённая ссылка, печатный PDF с отдельной домашней работой, системный буфер и ручное копирование при отказе.

Воспроизведение требует Python Playwright, Chromium и pdftotext. Путь к отдельному Chromium задаётся переменной CHROMIUM_EXECUTABLE_PATH. [Проект решения о версии индивидуальной ссылки](../adr/individual-lesson-practice-links.md) описывает поддержку старых ссылок и последствия отката. Проверка пройдена на синтетических примерах. Апробация учениками и решение о публичном принятии формата остаются отдельными этапами.
