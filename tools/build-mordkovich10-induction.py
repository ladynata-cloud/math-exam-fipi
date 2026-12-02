"""Build the standalone model and two printable sheets; requires Python Playwright + Chromium."""
import os
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile, ZIP_DEFLATED

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
course = root / "courses/mordkovich-10"
destination = root / "downloads/individual-practice/mordkovich10-induction.zip"
base_css = """
*{box-sizing:border-box}body{max-width:47rem;margin:1rem auto;padding:0 1rem;color:#152e3d;
font:17px/1.45 'DejaVu Sans',sans-serif}h1{font-size:1.6rem;line-height:1.2}h2{font-size:1.2rem}
.lead{color:#43616f}b{font-weight:650}.work{height:2.2em;border-bottom:1px solid #8597a0}
.grid{width:9cm;height:3.6cm;background-image:linear-gradient(#95a5ad 1px,transparent 1px),
linear-gradient(90deg,#95a5ad 1px,transparent 1px);background-size:0.6cm 0.6cm;
border-right:1px solid #95a5ad;border-bottom:1px solid #95a5ad}
@page{size:A4;margin:15mm} @media print{body{font-size:11pt;margin:0;max-width:none;padding:0}}
"""
student = """
<p class="lead">Мордкович и Семёнов · 10 класс · § 6 · Самостоятельная работа</p>
<h1>Когда верного перехода недостаточно?</h1>
<p>Имя ________________________ Дата ______________</p>
<h2>1. База и переход</h2>
<p>Докажи для всех натуральных n, начиная с 1, что <b>2 + 4 + … + 2n = n(n + 1)</b>.
Запиши отдельно левую и правую части при n = 1.</p><div class="work"></div>
<p>Нарисуй прямоугольник 3 × 4. Штрихом и точкой обозначь две непересекающиеся полосы,
которые превращают его в прямоугольник 4 × 5. К какой полосе относится угловая клетка?</p>
<div class="grid"></div>
<p>Перейди от рисунка к произвольному k. Назови длину каждой полосы и сопоставь их общую
площадь с новым слагаемым. Объясни, как база и переход дают утверждение для каждого n.</p>
<div class="work"></div><div class="work"></div>
<h2>2. Найди ошибку в рассуждении</h2>
<p>«У выражения n(n + 1) + 1 приращение такое же, значит, оно тоже равно сумме первых n чётных чисел».
Проверь обе стороны при n = 1. Какой шаг пропущен?</p><div class="work"></div>
<h2>3. Самостоятельно на следующем занятии</h2>
<p>Ученик считает, что <b>1 + 3 + … + (2n − 1) = n² + 4</b>. Сравни стороны при n = 1.
Найди приращение справа при переходе от k к k + 1. Сделай вывод и обоснуй его.</p><div class="work"></div><div class="work"></div>
"""
teacher = """
<p class="lead">Мордкович и Семёнов · 10 класс · § 6 · Для учителя</p>
<h1>Как проверить доказательство индукцией</h1>
<p>Дайте ученику файл <b>uchenik.pdf</b>. Для исследования он может открыть
<b>praktikum.html</b> в браузере, выбрать k и достроить фигуру двумя нажатиями.
Его объяснения можно распечатать из упражнения. Этот лист содержит ответы.</p>
<h2>1. Прямая формула</h2>
<p>База при n = 1: слева 2, справа 1 · (1 + 1) = 2. Предполагаем, что сумма первых k
чётных чисел равна k(k + 1). Следующее слагаемое равно 2(k + 1).</p>
<p>В прямоугольнике k × (k + 1) добавим нижнюю строку длины k + 1, потом правый столбец высоты k + 1.
Нижняя правая клетка входит только в столбец. Вместе полосы содержат 2k + 2 клетки,
а итоговая площадь равна (k + 1)(k + 2). Следовательно, из утверждения для k следует утверждение
для k + 1. База и переход дают формулу для всех n ≥ 1.</p>
<p>Для рисунка 3 × 4 площади равны 12 и 20, прирост 8. Если ученик остановился на примере,
попросите назвать высоту нового столбца при произвольном k. При ответе 2k + 3 спросите,
как он учёл угловую клетку.</p>
<h2>2. Верный переход при ложной базе</h2>
<p>При n = 1 слева 2, справа 3. Для F(n) = n(n + 1) + 1 разность F(k + 1) − F(k) = 2k + 2.
Верная разность сохраняет исходную ошибку на единицу. Одного контрпримера достаточно,
чтобы опровергнуть утверждение для всех n.</p>
<h2>3. Перенос на нечётные числа</h2>
<p>При n = 1 слева 1, справа 5. Разность [(k + 1)² + 4] − [k² + 4] = 2k + 1 совпадает со следующим
нечётным числом. Сдвиг на четыре сохраняется. Без базы переход не устанавливает утверждение.</p>
<h2>Что отметить в письменном ответе</h2>
<p>Ученик независимо вычислил обе стороны базы; явно использовал предположение для k;
объяснил обе полосы и отсутствие двойного счёта; связал приращение с очередным слагаемым;
объяснил, почему при ложной базе индукция не доказывает формулу. Запишите, какой пункт требует доработки.</p>
<p>Автоматическая проверка принимает только вычисления. Решения о качестве довода и самостоятельности
принимает учитель по письменному объяснению и разговору с учеником.</p>
"""


def html(title, body, css=base_css):
    return ('<!doctype html><html lang="ru"><meta charset="utf-8">'
            '<meta name="viewport" content="width=device-width,initial-scale=1">'
            f'<title>{title}</title><style>{css}</style><body>{body}</body></html>')


def build():
    destination.parent.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory() as temporary, sync_playwright() as playwright:
        folder = Path(temporary)
        browser = playwright.chromium.launch(executable_path=os.environ.get("CHROMIUM_EXECUTABLE_PATH"),
                                             args=["--no-sandbox"])
        page = browser.new_page()
        for name, title, body in [('uchenik','Ученическая тетрадь',student),('uchitel','Пособие учителя',teacher)]:
            page.set_content(html(title, body))
            page.pdf(path=folder / (name + '.pdf'), prefer_css_page_size=True, print_background=True)
        browser.close()
        styles = (course / 'course.css').read_text().split('#induction-practice', 1)[1]
        code = (course / 'induction.js').read_text()
        (folder / 'praktikum.html').write_text(html('Индукция. Прямоугольник',
            '<main><h1>Математическая индукция</h1><details id="induction-practice" data-offline open>'
            '<summary>§ 6. Собери прямоугольник и проверь доказательство</summary></details></main>'
            '<script>' + code + '</script>', base_css + '#induction-practice' + styles))
        with ZipFile(destination, 'w', compression=ZIP_DEFLATED) as archive:
            for name in ['praktikum.html','uchenik.pdf','uchitel.pdf']:
                archive.write(folder / name, name)


if __name__ == '__main__':
    build()
