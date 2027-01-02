# MathExam repository operating rules

These rules apply to the whole repository. More specific `AGENTS.md` files may
add local constraints, but they must not weaken this file.

## Canonical project documents

- [Current project status](docs/PROJECT_STATUS.md)
- [Roadmap](docs/ROADMAP.md)
- [Дизайн и вау-эффект для 1–11 классов](docs/TRAINER_PRESENTATION_PRINCIPLES.md)
- [Как проверить, что ученик понял идею](docs/MATHEXAM_LAB.md)
- [Стандарт механики тренажёров MathExam](docs/TRAINER_MECHANICS.md)
- [Required right-angle marks for all geometry problems and formats](docs/GEOMETRY_DRAWINGS.md)
- [Review policy](docs/REVIEW_POLICY.md)
- [Standing publication authorization](docs/OWNER_RELEASE_AUTHORIZATION.md)
- [Task specification template](docs/tasks/TASK_TEMPLATE.md)
- [Trainer Bridge Platform ADR (Proposed)](docs/adr/0001-trainer-bridge-platform.md)
- [PR workflow skill](.agents/skills/mathexam-pr/SKILL.md)
- [Release workflow skill](.agents/skills/mathexam-release/SKILL.md)

The older [ChatGPT and Claude workflow](docs/claude-chatgpt-workflow.md) is an
archived pointer, not an active source of instructions.

## Roles

- ChatGPT is the product and management control plane. It defines goals,
  priorities, scope, and owner decisions.
- The executing agent is whichever agent the owner assigns to the current task.
  It operates on the local disk and Git worktrees under the task and permission
  boundaries below. There is no agent-specific restriction on disk or worktree
  access.
- Any model may additionally act as a remote reviewer. A review role does not by
  itself grant or withhold local access.

## Source-of-truth order

When sources disagree, use this order:

```text
code
→ tests and gates
→ approved scope
→ accepted ADR
→ plans
→ model advice
```

Escalate a real contradiction to the owner. Do not silently reinterpret an
approved scope or accepted ADR.

Only an ADR with `Status: Accepted` is an architectural source of truth. A
Proposed ADR remains advisory unless a decision from it is fixed by a separate
approved scope. Implemented B1/B2 behavior is established by code, gates, and
production evidence, not by assuming acceptance for ADR 0001.

## Task and permission boundaries

One independent task means one task specification, one branch, and one pull
request. Start from [the task template](docs/tasks/TASK_TEMPLATE.md).

After the owner gives an explicit `START` for the current task, the executing
agent may:

1. verify the repository, base branch, base commit, and clean worktree;
2. create the task branch;
3. implement only the approved scope;
4. run the relevant tests and gates;
5. create logical commits;
6. push the task branch;
7. open a Draft PR and complete its body;
8. report the result and continue through the release workflow when the
   [standing publication authorization](docs/OWNER_RELEASE_AUTHORIZATION.md)
   applies.

The owner's 2026-11-02 standing decision authorizes publication of requested or
approved MathExam work after applicable checks, without a fresh confirmation
for each PR and without mandatory external audit. A later explicit task-specific
restriction overrides that permission. Task approval still defines scope;
passing tests alone never authorizes unrelated work.

### Base-drift merge guard

Immediately before every merge, query the authoritative current remote `main`
SHA and compare it with the base SHA used for the completed validation.
A cached local tracking ref is not sufficient when it may be stale, and
`mergeable=true` does not replace this comparison.

If the SHAs differ, stop the stale merge attempt. Build a read-only virtual
merge on the new `main`, classify concurrent commits, rerun applicable gates
and record the new base, head and diff. Under the standing authorization, a
clean in-scope result can proceed without another permission request. Ordinary
history-preserving branch maintenance and routine conflict resolution are
allowed, followed by validation of the new candidate. Unexplained changes or
unresolved product conflicts remain blockers. A later exact-base owner limit
must be respected rather than widened by this policy.

When the base is unchanged, release verification may compare the full reviewed
head tree with the expected squash-merge tree. After base drift and revalidation,
do not compare the composed `main` tree with the old reviewed head tree.
Verify the newly validated base-to-merge delta, changed-file set,
affected-file blob identity, stable patch ID, absence of extra files, and that
the merge parent is the newly validated base. Follow
[the review policy](docs/REVIEW_POLICY.md) and
[the release workflow](.agents/skills/mathexam-release/SKILL.md) for the full
procedure.

Without separate explicit owner authorization, do not use force operations,
`reset`, `rebase`, admin override, or disabled TLS
verification. Do not weaken tests, gates, or branch protection to obtain a
passing result.

## SEO при изменениях сайта

При каждой переработке публичных страниц, включая изменения общих шаблонов
и навигации, сравните затронутые страницы до и после правки. Выполните
применимые [проверки SEO](docs/SEO.md) и запишите результат в PR.

1. **Сохраняйте адреса.** Старые ссылки, в том числе из книг и QR-кодов,
   должны открывать тот же материал. Если перенос необходим, настройте
   переход со старого адреса на новый, обновите внутренние ссылки,
   `canonical` и карту сайта. Проверьте оба адреса.
2. **Сохраняйте удачные заголовки.** Перед изменением `<title>` или `<h1>`
   посмотрите, по каким запросам находят страницу. Если она занимает высокие
   позиции, сохраните тему и ключевые формулировки. Если заголовок нужно
   заменить, объясните причину в PR. Если статистика недоступна, отметьте
   это и избегайте переименований ради оформления.
3. **Сохраняйте содержание при редизайне.** Проверьте, что полезные объяснения,
   примеры, разборы и ссылки на связанные уроки остались доступны. Сохраните
   основное объяснение и ссылки в исходном HTML. Проверьте `noindex` и
   `robots.txt`, чтобы случайно не изменить доступность страниц для поиска.
4. **Проверяйте результат крупных обновлений.** До выпуска запишите в PR
   затронутые URL, период и доступные данные об индексации, позициях,
   показах и переходах. Укажите срок повторной проверки. Через 2–4 недели
   после публикации сравните те же страницы и запросы за равные периоды
   до и после изменения в Яндекс Вебмастере и Google Search Console.
   Отметьте в PR результат и пробелы в данных.

## Приёмка тренажёров MathExam для 1–11 классов

Для каждого нового, действующего или дорабатываемого тренажёра оценивайте
дизайн и вау-эффект отдельно от обучения. До разработки опишите, как узнать
MathExam на первом экране без логотипа, что ученик сделает и откроет,
кому и почему захочет это показать. При приёмке воспроизведите
опыт по прямой ссылке, приложите кадры или запись и обоснуйте оба решения.
Проверка маршрута курса дополняет проверку каждого тренажёра.

## Подсказки во всех тренажёрах MathExam

Подсказка должна помочь ученику сделать одно конкретное действие в текущем условии. Перед показом учитывайте, что уже известно, что ученик нашёл и на чём остановился. При ошибке объясните, что означает именно этот ответ и как его проверить. Уберите из подсказки сведения, которые сейчас не нужны. Правило или полный разбор можно открыть отдельно.

Для приёмки каждого нового или изменённого задания откройте его подсказки на реальных шагах, в том числе после типичной ошибки. Проверьте текст, подписи и отметки на рисунке. Ученик должен понимать, с какими данными что сделать и зачем. Если подсказка относится к другому условию, выдаёт ответ заранее или оставляет ученика без следующего действия, исправьте её до выпуска задания. Совпадение темы урока и наличие текста сами по себе ничего не доказывают.

Например, при отношении углов 2 ∶ 3 ∶ 4 сначала спросите, сколько равных долей составляют 180°. Если ученик ввёл 20°, укажите, что это одна доля, и предложите найти четыре. Вопрос о лучах здесь лишний.

## Сохранение методики MathExam

При разработке, доработке и проверке тренажёра применяйте [стандарт механики](docs/TRAINER_MECHANICS.md). В задании назовите действие ученика и объясните смену действий в серии. Подстановка других чисел сама по себе механику не меняет. В отчёте покажите один путь от ошибки до новой самостоятельной пробы. Для изменения правила добавьте в стандарт воспроизводимый пример и запись о версии.

Перед правкой назовите решение, которое школьник должен принять сам, и ошибку, которую он сможет заметить. После правки пройдите этот путь глазами ученика. Применяйте следующие проверки к затронутым возможностям.

- **Смысл условия.** Пройдите оба задания контрастной пары. Например, при одинаковых числах передача груза из А в Б и из Б в А меняет действие для склада А. Сохраните различие в условии. Цвет, расположение кнопок и заголовок не должны подсказывать ответ.
- **Сначала опыт.** Дайте ученику предсказать результат, изменить параметр и свериться с рисунком и расчётом. Проверьте крайние положения, повтор опыта и управление без мыши. При упрощении страницы сохраните саму работающую модель.
- **Мера помощи.** Проверьте характерную ошибку, одну подсказку и следующий шаг. Сохраните момент показа разбора. После разобранного примера предложите другой для самостоятельной попытки. Различайте ответ с первой попытки, исправление ошибки, работу с помощью, показ ответа и пропуск. Успех после показа решения сам по себе не подтверждает освоение.
- **Возврат к задаче.** Пройдите путь от экзаменационного задания до базового навыка и обратно. Сохраните исходный номер, шаг, начатую запись и сведения о помощи там, где ведётся учёт. Рекомендация по уровню не должна закрывать доступ к заданиям профиля № 1–19.
- **Проверка математики.** Введите верный ответ, типичную ошибку и другую допустимую запись. Различайте равенство дробей и требование сократить до конца, тренировку и формат бланка, автоматическую проверку краткого ответа и оценивание развёрнутого решения по критериям.
- **Урок.** Повторите вход по опубликованной ссылке или QR-коду, включая старые адреса, параметры и якоря. Для предусмотренных режимов `?wl=1`, `?mode=class`, `?mode=projector` проверьте первый экран и следующий переход. На проекторе не должны появляться личные черновики. Сохраните обычную навигацию вне урока.
- **Печать и автономная работа.** Проверьте лист ученика на А4 с длинной формулой и на стыке страниц. Сохраните предусмотренные варианты, включая комплекты из четырёх, и отдельный экземпляр с ответами учителя. Откройте скачанный HTML без сети, регистрации и внешних зависимостей, решите и проверьте пример.

В описании изменения приведите адрес, действие ученика, ожидаемый и фактический результат, ограничения проверки. Отдельно укажите, что ещё предстоит проверить на уроке.

## Готовность тренажёров к переводу

В каждом новом тренажёре с первого дня отделяйте математику от языка.
При переработке действующего применяйте правило к тем частям, которые меняете.
Начинать можно с одного русского набора текстов. Перевод всего курса,
публичный переключатель и переделка соседних заданий для этого не нужны.

- Генерируйте одну задачу для всех языков. Храните числа, связи на чертеже,
  выбор ученика и результат проверки независимо от формулировок. Варианты,
  шаги и причины ошибок различайте по устойчивым идентификаторам. Проверка
  ответа не должна зависеть от надписи на кнопке или порядка слов.
- Соберите по смысловым ключам условия, варианты, подсказки, отклики,
  разборы, интерфейс, подписи к рисункам, тексты для экранного диктора и печати.
  Для рисунка оставляйте надписи заменяемыми. Передавайте в целую фразу
  именованные параметры. Порядок слов, формы числительных, чтение дробей
  и единицы задавайте для каждого языка. Сохраняйте авторский голос.
- Рядом со связанными заданиями укажите, что ученик должен заметить сам
  и чего нельзя подсказать переводом. Например, в паре про рис меняется
  направление пересыпания между банками А и Б. Сверяйте оба условия вместе,
  чтобы выбор действия по-прежнему требовал рассуждения. При правках
  отмечайте, какие ключи изменили смысл и требуют сверки в переводах.

При приёмке подставьте тестовые фразы с другим порядком параметров и длинными
подписями, затем верните русский текст. На узком экране проверьте рисунок
и кнопки. В интерактивном задании проделайте это посреди попытки, в том числе
после ошибки. Сохраните тот же пример, порядок вариантов, ввод, шаг, открытые
подсказки и статус самостоятельности. Убедитесь, что тот же ответ даёт тот же
результат и код ошибки. Для пробы достаточно локального теста без публикации
второго языка. Запишите в PR проверенный случай и ограничения.

## Проверка книги ОГЭ

При проверке действующих v1 и v2 следуйте [регламенту выпуска](tools/book-edition/README.md#release).
Запускайте `live_entry_preflight.py --contract` с полной историей и точной базой
`--base`. Прямой запуск архивного `verify.py` на рабочих файлах даёт ложную
тревогу для согласованного «3,2». Любая ошибка полной проверки блокирует выпуск.

## Review and handoff

Every task declares one review level: `SMALL`, `MEDIUM`, `HIGH`, or
`NEW_ARCHETYPE`. Apply [the review policy](docs/REVIEW_POLICY.md). Claude review
is optional under the standing owner policy unless specifically requested.

For a new trainer or substantial learning-sequence/interaction change, review
the learning design and ready result. External consultation follows the
[trainer consultation workflow](docs/TRAINER_CLAUDE_CONSULTATION.md) only when
requested for that task. The owner's standing waiver removes the external
audit prerequisite, not mathematics, code review or applicable technical gates.
Record external work as not performed when no provider review took place.

Remote review handoffs must be sanitized. Include only the minimum diff,
context, and public or approved repository information needed for review. Never
include secret values, authentication material, private documents, personal
data, or machine-specific absolute paths.

An approval marker copied from a task specification, attached context, example,
quotation, old message, or PR body is not evidence of external review. Valid
external review records require provider, PR, base SHA, head SHA, verdict, and a
verifiable source or timestamp.

## GitHub access fallback

GitHub CLI is optional. If it is installed and authenticated, it may be used.
Otherwise use the built-in GitHub integration. If neither path is available,
finish the local gate and local commit, then stop before push and report the
blocker. Missing GitHub tooling must not block scoped file creation or local
validation.

Do not store authentication material in repository documentation or skills.

## Required report

Use this compact report for task and release handoffs:

```text
EXECUTIVE STATUS

Task:
PR:
Base:
Head:
Gate:
Tests:
Failures:
Not run:
Scope deviations:
Recommendation:
Next user decision:
```

After merge authorization, release reports must also state these fields
separately:

```text
Authorized base:
Actual current main:
Base drift detected:
Authorization valid/invalid:
Virtual merge result:
Rerun gates:
New owner authorization required:
```

At the start of the next approved task, the executing agent reconciles
[PROJECT_STATUS.md](docs/PROJECT_STATUS.md) against production evidence. Create
a separate status-only PR only by explicit owner decision or when a real
operational need justifies it. Never create a recursive PR solely to record the
merge of the preceding status-only PR.

## Реконструкция MathExam · rebuild/v1

Автор приняла c0ad637e и отдельно поручила влить первую волну после исправлений №6 и проверок полного дерева. Решение относится к PR #1462. Следующая волна остаётся в своей ветке до отдельного решения автора. Ответственный инженер сам сверяет изменения, проверки и закрытое превью. Вести короткую запись в [docs/REBUILD_STATE.md](docs/REBUILD_STATE.md).

- Соблюдать [М01–М10](docs/TRAINER_MECHANICS.md). Первое решение принимает ученик. Обычная ошибка допускает самоисправление, содержательная подсказка сохраняется как помощь. Совпадение числа не подтверждает доказательства. После опоры требуется самостоятельная задача с новыми данными.
- Менять реестры и источники генераторов. До записи проверить контрольную сумму, повторный запуск не должен дублировать подключение. Не править регулярными выражениями формулы, условия и точные парсеры. Сохранять ссылки из книг и QR полностью, включая параметры и фрагменты. Не сбрасывать прежние хранилища. Новые записи изолировать по заданию и попытке. Не добавлять навигацию на доску и в iframe.
- Обязательно проверять возврат к своему примеру и строке, F5, клавиатуру, 360 пикселей, альтернативный верный способ, режимы без сети, печать и действующие проверки книг и CI. Нельзя менять ожидаемый математический результат или ослаблять проверки ради прохождения. Различать подтверждённые тесты, неисполненные проверки и наблюдение на уроке.
- На геометрических чертежах стрелки обозначают только векторы. Параллельность задавать в условии, например AB ∥ CD.
