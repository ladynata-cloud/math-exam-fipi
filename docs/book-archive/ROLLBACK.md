# Откат 65 коротких ссылок книги ОГЭ

После выпуска [#1014](https://github.com/ladynata-cloud/math-exam-fipi/pull/1014) все 65 адресов можно вернуть к исходным перенаправлениям одним PR. Используйте отдельную чистую ветку от текущей `main` с полной историей. Откат всего коммита выпуска через `git revert` вернул бы старую проверку, которая запрещает смену байтов уже опубликованных экранов.

## Подготовка

Из корня репозитория выполните команды в одной оболочке. Первая проверка сверяет активные страницы с точной базой. Она создаёт файл патча только после пробного отката и обратного перехода во временном каталоге.

```sh
set -eu
git fetch origin main
base=$(git rev-parse FETCH_HEAD)
test "$(git rev-parse HEAD)" = "$base"
test -z "$(git status --porcelain)"
patch="../oge-rollback-$base.patch"
python3 tools/book-edition/live_entry_preflight.py --activated --base "$base" --rollback-patch "$patch"
git apply --stat "$patch"
git apply --check --index --whitespace=error "$patch"
```

Проверьте состав. Ожидаются ровно 65 файлов `b/oge26-2/NN/index.html` и статус `rolled-back` в `docs/book-archive/oge26-2-live-contract.json`. Маркер обязателен в обоих режимах. Вне списка остаются адреса 54, 58, 65, 66, 68 и 70. Патч не должен затрагивать `book/`, страницы тренажёров, архив исходных перенаправлений и проверки CI.

## Проверка и выпуск

```sh
git apply --index --whitespace=error "$patch"
git diff --cached --check
git diff --cached --name-only
python3 tools/book-edition/live_entry_preflight.py --rolled-back --base "$base"
python3 tools/verify_published_book_links.py
python3 tools/book-edition/test_deployed.py
BOOK_PREFIX=/book/oge/2026-10-31/v1 node tools/book-edition/runtime.browser.cjs
BOOK_PREFIX=/book/oge/2026-10-31/v2 node tools/book-edition/runtime.browser.cjs
```

Ожидаются `baseAliasesActivated: true`, `candidateAliasesActivated: false` и `rollbackRoundTrip: true`. Проверка сверяет все 450 защищённых файлов, точные копии 65 перенаправлений и обе уже опубликованные поправки к делению. Исторические байты деления восстанавливаются только во временной копии для старого проверяющего скрипта.

Зафиксируйте причину отката и результаты в PR. Выпускайте по [правилам проекта](../OWNER_RELEASE_AUTHORIZATION.md) после успешных проверок текущей пары коммитов. Если база сменилась, перепроверьте состав и сценарии на новой базе. Данные ученика сохраняются раздельно, переноса или очистки нет.

После развёртывания сверьте опубликованную версию с коммитом выпуска. Из соответствующей копии выполните проверку всех маршрутов и обеих редакций.

```sh
python3 tools/verify_published_book_links.py --live
for version in v1 v2; do
  python3 tools/book-edition/verify_deployed.py \
    --manifest "book/oge/2026-10-31/$version/manifest.json" \
    --output "artifacts/oge-rollback-$version.json"
done
```

Отдельно в браузере проверьте автоматический переход, например с `/b/oge26-2/40/`, и открытие сохранённого занятия в v2. В ссылке с `?mode=old#part` должны сохраниться параметры и фрагмент. При расхождении остановите дальнейший выпуск и сохраните отчёт об ошибке.
