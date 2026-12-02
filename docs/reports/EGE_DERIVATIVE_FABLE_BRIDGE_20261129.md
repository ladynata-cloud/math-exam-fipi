# Fable-мост к основам производной

Охват патча ограничен двумя действующими оболочками профильного ЕГЭ:

- `trainers/ege-profile-functions.html` — приращение функции;
- `trainers/ege-profile-derivative.html` — наклон касательной и производная.

Обе страницы подключают один Web Component `assets/learning/fable-derivative-bridge.js`. Ребёнок открывает два математических шага, выбирает ответ, получает обратную связь именно на ошибочный ход и затем решает другое условие самостоятельно. Компонент не меняет основной маршрут, прогресс или общую доску.

## Происхождение материала

Условия, ответы и адресная обратная связь перенесены из локального private handoff Fable от 29 ноября:

- `MathExam-prirashchenie-funktsii.html`, SHA-256 `911ac09411d59fbd49fff1ae7a93eeb58920907ee659197e19ba38abd47546ea`; внутри сохранены author receipt `99c985f425dfb719a361f2da00d65c6f` и review receipt `23b5f10b201bdd993d2056a242ae9d23`;
- `MathExam-naklon-kasatelnoy.html`, SHA-256 `13e818aa1c97122a43402bdd943b2d748ed42540f1881ae05388fb113e2948a8`.

В компонент вошли четыре проверяемых условия: два разбора и две независимые задачи. Новые математические условия не сочинялись. Не затронуты дроби курса Виленкина 5, математические весы J4, навигатор, семейный вход и публикационные файлы.

## Проверка

```sh
node tools/fable-derivative-bridge.test.cjs
MATHEXAM_SITE_ROOT=/path/to/current/site node tools/fable-derivative-bridge.browser.cjs
```

Chromium проходит обе страницы, ошибочные ходы, новые задачи, экран 360 px и управление только клавиатурой.
