# ЕГЭ база №18 — строгая граница в интерактивной модели

## Identity

- Task: улучшить существующую модель `log_a(x − 1) ≤ 1` на странице №18
- Owner: Наталья Алябьева
- Date: 2026-12-04
- Base branch: `main`
- Base SHA: `f1ea3ad8a5d4acc0c05739e0fe3fa7ea102375bf`
- Planned branch: `feat/ege18-strict-boundary-model`
- Review level: `MEDIUM`
- Related work: PR #796 (отдельная мастерская строгих границ; в эту задачу не включается)

## Goal

На существующем экране модели ученик переключает `≤` и `<`, до раскрытия ответа
предсказывает граничную точку, вид точки и промежуток, затем проверяет границу
прямой подстановкой и сравнивает два случая. Старые задания, контроль и печатная
версия сохраняются.

## Context and evidence

- Живая версия 2026-12-04 позволяет менять основание и проверяемое число, но
  фиксирует знак `≤` и сразу показывает готовый промежуток.
- Для `a = 2` решения: `(1; 3]` и `(1; 3)`.
- Для `a = 1/2` решения: `[1,5; +∞)` и `(1,5; +∞)`.
- `x = 1` всегда вне ОДЗ, потому что аргумент логарифма равен нулю.
- PR #796 добавляет отдельный тренажёр и ссылку на него; он не изменяет модель.

## Approved scope

### In scope

- Формула, переключатель знака, прогноз границы/точки/промежутка.
- Подстановка границы и соседних чисел, синхронные ось и обратная связь.
- Сравнение строгого и нестрогого случаев для обоих оснований.
- Регрессии математики, клавиатуры и ширины 320 px.

### Out of scope

- Отдельная мастерская PR #796.
- Изменения банка заданий, самостоятельной проверки, печатного листа и курса.
- Сервер, доска, хранение прогресса и другие номера ЕГЭ.

### Files or areas that must not change

- Генераторы `practice` и `check`, их ключи и `sessionStorage`.
- Содержимое `noscript` и ссылки возврата.

## Acceptance criteria

- [x] Ученик переключает `≤` и `<` с клавиатуры и мышью.
- [x] До раскрытия ответа вводит собственную границу, вид точки и промежуток.
- [x] Для обоих оснований совпадают формула, ось, промежуток и обратная связь.
- [x] Граница, `x = 1` и соседняя точка проверяются подстановкой.
- [x] Страница не переполняется при ширине 320 px.
- [x] Старые задания, контроль, бумажная версия и возврат сохранены.

## Checks and gates

- Required tests: `tools/ege-baza-inequality-match.test.cjs`,
  `tools/ege-baza-inequality-match.browser.cjs`.
- Required static checks: `node --check`, `git diff --check`.
- Manual checks: живая страница до и после публикации, оба основания и знака.
- Final gate marker: `EGE_BASE_18_STRICT_BOUNDARY_MODEL_OK`.
- Checks intentionally not run and why: реальный ученик не участвует в ночной
  технической приёмке.

## Review plan

- Review-level rationale: ограниченное изменение поведения существующей модели
  и трёх её файлов с восстанавливаемым откатом.
- Trainer design consultation applicable: no; используется существующий экран и
  подтверждённая механика прямой подстановки.
- Ready-result review: независимая таблица истинности по четырём комбинациям,
  браузерный маршрут и сохранность старых сценариев.
- External review required: no under the standing owner policy.

## Risk and rollback

- Main risks: несогласованная скобка/точка, неверное направление при `a < 1`,
  переполнение мобильного экрана, раскрытие ответа до прогноза.
- Rollback plan: обычный revert squash-коммита; миграций данных нет.
- Data or compatibility considerations: формат сохранённого контроля не меняется.

## Permissions

- `START` granted by owner in the current task conversation: yes
- Branch creation allowed: yes
- Local commits allowed: yes
- Push allowed: yes
- Draft PR allowed: yes
- Release authorization: standing owner policy for requested work
- Merge allowed: yes after applicable checks
- Auto-merge: controlled squash-merge after exact-base/head verification
- Deployment allowed: yes; verify the live model after publication

## Execution record

- Actual branch: `feat/ege18-strict-boundary-model`
- Actual base SHA: `f1ea3ad8a5d4acc0c05739e0fe3fa7ea102375bf`
- Actual head SHA: recorded in PR after commit
- PR: pending
- Commits: pending
- Tests passed: exact arithmetic/unit table; full browser journey at 320/390/1280;
  keyboard submission; existing practice, control, paper and return journey;
  complete local teacher role; remaining student checks, with two DOM checks rerun
  successfully after supplying the CI-pinned `jsdom` dependency.
- Tests failed: none in the product candidate. The first local student-role wrapper
  reported missing `jsdom` for two existing DOM scripts; both passed after the
  already provisioned dependency path was supplied. CI installs this dependency.
- Tests not run: real-pupil pilot; local tester role (covered by required PR CI).
- Scope deviations: none
