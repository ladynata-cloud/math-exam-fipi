"""Check the course archive against the generated pages, or rebuild it with --write --pdf-dir DIR."""
import argparse
from pathlib import Path
import re
import zipfile

ROOT = Path(__file__).resolve().parents[1]
COURSES = ROOT / 'soviet-math/courses'
ARCHIVE = ROOT / 'downloads/soviet-math/MathExam-offline.zip'
SUBJECTS = ('arithmetic', 'algebra', 'geometry', 'skanavi', 'popova', 'makarychev', 'pogorelov',
            'pchelko', 'nikitin', 'kolmogorov', 'larichev', 'larichev-ii', 'pogorelov-space', 'berezanskaya')
PAGES = (*SUBJECTS, 'mistakes', 'bridge', 'cuts', 'volumes', 'coordinates', 'angles', 'rotation', 'spheres', 'polyhedra')
DOWNLOADS = {
    'MathExam-Polyhedra.pdf': 'Призмы и пирамиды · Задания · 12 с.',
    'MathExam-Polyhedra-solutions.pdf': 'Призмы и пирамиды · Решения и разбор ошибок · 12 с.',
    'MathExam-Spheres.pdf': 'Сфера и многогранники · Задания · 12 с.',
    'MathExam-Spheres-solutions.pdf': 'Сфера и многогранники · Решения и разбор ошибок · 12 с.',
    'MathExam-Rotation.pdf': 'Тела вращения · Задания · 12 с.',
    'MathExam-Rotation-solutions.pdf': 'Тела вращения · Решения и разбор ошибок · 12 с.',
    'MathExam-Angles.pdf': 'Углы в пространстве · Задания · 12 с.',
    'MathExam-Angles-solutions.pdf': 'Углы в пространстве · Решения и разбор ошибок · 12 с.',
    'MathExam-Coordinates.pdf': 'Координаты и векторы в пространстве · Задания · 12 с.',
    'MathExam-Coordinates-solutions.pdf': 'Координаты и векторы в пространстве · Решения и разбор ошибок · 12 с.',
    'MathExam-Volumes.pdf': 'Объёмы и площади поверхностей · Задания · 12 с.',
    'MathExam-Volumes-solutions.pdf': 'Объёмы и площади поверхностей · Решения и разбор ошибок · 12 с.',
    'MathExam-Berezanskaya.pdf': 'Березанская · Арифметика · Тетрадь · 24 с.',
    'MathExam-Berezanskaya-solutions.pdf': 'Березанская · Арифметика · Подсказки и решения · 29 с.',
    'MathExam-Cuts.pdf': 'Сечения и расстояния · Задания · 12 с.',
    'MathExam-Cuts-solutions.pdf': 'Сечения и расстояния · Решения и разбор ошибок · 12 с.',
    'MathExam-Pogorelov-space.pdf': 'Погорелов · Стереометрия · Тетрадь · 24 с.',
    'MathExam-Pogorelov-space-solutions.pdf': 'Погорелов · Стереометрия · Подсказки и решения · 29 с.',
    'MathExam-Bridge.pdf': 'От Ларичева к Сканави · Задания · 12 с.',
    'MathExam-Bridge-solutions.pdf': 'От Ларичева к Сканави · Решения и разбор ошибок · 12 с.',
    'MathExam-Larichev-II-1953.pdf': 'Ларичев · Часть II · Тетрадь · 48 с.',
    'MathExam-Larichev-II-1953-solutions.pdf': 'Ларичев · Часть II · Подсказки и решения · 46 с.',
    'MathExam-Larichev-1958.pdf': 'Ларичев · Задачи по алгебре и решения · 46 с.',
    'MathExam-Skanavi-practice.pdf': 'Найди первую ошибку · 18 разборов к Сканави · 38 с.',
    'MathExam-journal-252.pdf': 'Журнал по десяти книгам · 252 урока и 42 проверочные · 44 с.',
    'MathExam-6-nedel.pdf': 'К задаче Сканави за шесть недель · первая ступень · 42 с.',
    'MathExam-6-nedel-2.pdf': 'К задаче Сканави за шесть недель · вторая ступень · 42 с.',
    'MathExam-54-uroka.pdf': 'Занятия и решения · Пчёлко и Поляк, Никитин, Колмогоров и соавторы · 111 с.',
    'MathExam-1964-1967-1987.pdf': 'Планы и проверочные работы · 1964, 1967, 1987 · 36 с.',
    'MathExam-Skanavi-1978.pdf': 'Указатель задач Сканави · 2 с.',
}
PDF = {
    **DOWNLOADS,
    'MathExam-3-uchebnika.pdf': 'Попова, Макарычев и Погорелов · 36 с.',
    'MathExam-start.pdf': 'С чего начать · 8 с.',
    'MathExam-razbory.pdf': 'По страницам учебников · 80 с.',
    'MathExam-6-marshrutov.pdf': 'Шесть маршрутов к задачам Сканави · 20 с.',
    'MathExam-opyty.pdf': 'Математические опыты · 20 с.',
    'MathExam-baza.pdf': 'Базовый курс · 100 с.',
    'MathExam-praktikum.pdf': 'Практикум · 100 с.',
    'MathExam-plan-1.pdf': 'План · Уроки 1–18',
    'MathExam-plan-2.pdf': 'План · Уроки 19–36',
    'MathExam-raboty-1.pdf': 'Проверочные № 1–3',
    'MathExam-raboty-2.pdf': 'Проверочные № 4–6',
}

README = """МАТЕМАТИКА ПО СОВЕТСКИМ УЧЕБНИКАМ
MathExam  ·  https://mathexam.space/soviet-math/courses/

Распакуйте весь архив в одну папку и откройте index.html в браузере.
Доступны 342 урока, 57 проверочных работ, 1197 упражнений с автоматической проверкой, 57 вопросов для письменного рассуждения и 57 задач для выбора стартовой темы.

В berezanskaya.html можно пройти курс арифметики по сборнику Е. С. Березанской 1935 года. В MathExam-Berezanskaya.pdf даны задания, в MathExam-Berezanskaya-solutions.pdf на тех же страницах напечатаны подсказки и решения. Разборы номеров из книги находятся в конце второго файла на с. 24–29. Переход из PDF к уроку на сайте требует подключения к интернету.

Откройте pogorelov-space.html, чтобы перейти от планиметрии к стереометрии по книге А. В. Погорелова 1982 года. В MathExam-Pogorelov-space.pdf собраны примеры, задания и план для отметок. В MathExam-Pogorelov-space-solutions.pdf на тех же страницах находятся подсказки и решения. На с. 24–29 дополнительно разобраны номера книги. Ссылки из PDF на интерактивные уроки требуют интернета.

В практикуме «Призмы и пирамиды» (polyhedra.html) разобраны 12 задач из § 18 Погорелова, с. 234–237. Для тренировки есть 36 задач. В MathExam-Polyhedra.pdf и MathExam-Polyhedra-solutions.pdf номер страницы совпадает с номером занятия.

В практикуме «Сфера и многогранники» (spheres.html) разобраны 12 задач из § 19 Погорелова, с. 251–252. Для тренировки есть 36 задач. В MathExam-Spheres.pdf и MathExam-Spheres-solutions.pdf номер страницы совпадает с номером занятия.

В практикуме «Тела вращения» (rotation.html) разобраны 12 задач из § 19 учебника Погорелова. Для самостоятельной работы есть 36 задач. В MathExam-Rotation.pdf и MathExam-Rotation-solutions.pdf номер страницы совпадает с номером занятия.

В практикуме «Углы в пространстве» (angles.html) разобраны 12 задач из §§ 17–18 учебника Погорелова. Для самостоятельной работы есть 36 задач. В MathExam-Angles.pdf и MathExam-Angles-solutions.pdf номер страницы совпадает с номером занятия.

В практикуме «Координаты и векторы в пространстве» (coordinates.html) разобраны 12 упражнений из § 17 учебника Погорелова. Для самостоятельной работы есть 36 задач. Номер занятия совпадает со страницей в файлах MathExam-Coordinates.pdf и MathExam-Coordinates-solutions.pdf. Ссылки и QR-коды на бумаге ведут на сайт. Без сети используйте ссылки из coordinates.html.

В практикуме «Объёмы и площади поверхностей» (volumes.html) разобраны 12 упражнений Погорелова из §§ 20–21. Для самостоятельной работы есть 36 задач. Откройте MathExam-Volumes.pdf и MathExam-Volumes-solutions.pdf на одной и той же странице. Ссылки и QR-коды на бумаге ведут на сайт. Без сети используйте ссылки из volumes.html.

В практикуме «Сечения и расстояния» (cuts.html) разберите 12 других упражнений Погорелова по шагам и решите 36 новых задач. Для печати откройте MathExam-Cuts.pdf и MathExam-Cuts-solutions.pdf. Номера листов совпадают. Ссылки и QR-коды в PDF ведут на сайт. Без сети открывайте задания из cuts.html.

В практикуме «От Ларичева к Сканави» (bridge.html) 12 занятий и 36 задач. В каждом занятии есть ссылки на уроки двух частей Ларичева и сборника Сканави. Можно начать с любой задачи. В MathExam-Bridge.pdf собраны листы с заданиями, а в MathExam-Bridge-solutions.pdf на тех же страницах — подсказки, решения и разборы ошибок. Ссылки из PDF ведут на сайт и требуют интернета. Без сети используйте ссылки из bridge.html.

В larichev-ii.html собраны уроки по части II задачника П. А. Ларичева 1953 года. Для печати возьмите MathExam-Larichev-II-1953.pdf и MathExam-Larichev-II-1953-solutions.pdf. На с. 3–46 номера страниц с заданиями и решениями совпадают. На с. 47–48 тетради можно отмечать результаты. Попробуйте найти в каталоге «Ларичев часть II № 703».

Откройте larichev.html для занятий по сборнику П. А. Ларичева 1958 года. В MathExam-Larichev-1958.pdf на с. 1–24 даны задания и план, на с. 25–46 собраны подсказки и решения. В журнал для десяти предыдущих книг этот курс не входит.

В практикуме «Найди первую ошибку» (mistakes.html) ещё 54 упражнения. Выберите один из 18 разборов. Найдите первую неверную строку, исправьте результат и решите похожую задачу. Две ссылки после заданий ведут к подготовительному уроку и к задаче Сканави. Прогресс практикума учитывается отдельно.

Для печати откройте MathExam-Skanavi-practice.pdf. На с. 3–20 задания, на с. 21–38 подсказки и решения. В оглавлении выберите название задачи для перехода к условию или номер страницы в правом столбце для перехода к разбору. Ссылки на сайт и QR-коды требуют интернета.

В журнале MathExam-journal-252.pdf один лист на шесть уроков и проверочную работу. Выберите книгу на с. 1. Ведите журнал на бумаге или сохраняйте свою копию в программе с поддержкой форм PDF. Отметки в файле и результаты в браузере хранятся отдельно. Ссылки и коды в журнале ведут на сайт. Без сети открывайте уроки из index.html по названию книги и номеру занятия.

1. КАК ВЫБРАТЬ ЗАНЯТИЕ

В разделе «С чего начать» есть три задачи к курсу из 18 уроков или шесть к курсу из 36 уроков. Разрешается пропускать трудные задачи. В конце получите список уроков для повторения. К первым четырём курсам из 36 уроков прилагается MathExam-start.pdf. На с. 1–4 условия, на с. 5–8 ответы и разборы.

Выберите предмет и класс на странице выбора книги. Поиск по всем книгам не зависит от этих настроек. Для поиска введите тему или указатель, например «№ 4.036», «п. 102», «§ 41» или «с. 85». В разделе «От школьной темы к задаче Сканави» выберите один из девяти маршрутов через несколько книг.

В разделе «К задаче Сканави за шесть недель» две ступени по три плана. В каждом плане есть шесть пар уроков и шесть дополнительных задач. Выберите тему в index.html. Пройдите первый урок и вернитесь к своей неделе по ссылке внизу урока. После второго урока решите задачу недели в тетради. Ответ введите в поле под условием. Задачи плана учитываются отдельно от 1071 задания основных курсов.

Для занятий на бумаге откройте MathExam-6-nedel.pdf для первой ступени или MathExam-6-nedel-2.pdf для второй. В обеих тетрадях первый план начинается на с. 3, второй на с. 16, третий на с. 29. В каждом плане есть шесть листов для работы и шесть страниц с разборами. Если браузер хранит прогресс отдельно для каждого файла, отмечайте пройденные уроки в тетради.

2. КАК РАБОТАТЬ С КНИГОЙ

В MathExam-54-uroka.pdf три части по 18 уроков. Откройте с. 1 для арифметики Пчёлко и Поляка (1964), с. 38 для геометрии Никитина (1967) или с. 75 для алгебры и начал анализа под редакцией Колмогорова (1987). Для каждого урока есть отдельная страница с подсказками и решениями.

К этим трём курсам прилагается тетрадь MathExam-1964-1967-1987.pdf с входными задачами, планами занятий и проверочными работами. В MathExam-Skanavi-1978.pdf есть указатель к 36 задачам сборника с номерами страниц условий и ответов.

Для трёх других курсов по 18 уроков откройте тетрадь MathExam-3-uchebnika.pdf. В ней собраны входные задания (с. 3–5), планы с печатными страницами книг (с. 6–14), проверочные работы (с. 15–23) и решения (с. 24–35). Попова — арифметика, Макарычев и соавторы — алгебра, Погорелов — планиметрия. В конце некоторых занятий есть ссылки на ту же тему в другом учебнике.

Остальные десять пособий относятся к Принцеву и Ягодовскому, Киселёву и Сканави. Первая ступень этих курсов — уроки 1–18 и проверочные работы № 1–3. Вторая ступень — уроки 19–36 и работы № 4–6. В алгебре и геометрии можно заниматься параллельно. Сложные номера Сканави требуют знаний старшей школы.

MathExam-razbory.pdf содержит 144 разбора из разделов «Задание по книге» и «Подсказка к номеру в сборнике». Указатели к арифметике начинаются на с. 1, к алгебре на с. 21, к геометрии на с. 41, к сборнику Сканави на с. 61. На каждой странице с разбором указано место в выбранном издании. Страницы учебника сверяйте по печатным номерам. Страницы в указателе PDF ведут к соответствующим разборам.

Тетрадь MathExam-6-marshrutov.pdf для 10–11 классов связывает занятия из разных книг. На с. 3–14 даны шесть маршрутов по четыре коротких задания и одной большой задаче. На с. 15–20 можно сверить ход решения. QR-коды и ссылки на уроки ведут на сайт. Чтобы заниматься без сети, откройте соответствующий курс в распакованной папке и найдите урок по названию.

В MathExam-opyty.pdf на с. 1–16 можно сравнить два рисунка и записать свой вывод, а на с. 17–20 проверить наблюдение. Эти же 16 примеров в интерактивных курсах позволяют менять исходные данные с помощью кнопок и ползунка.

В MathExam-baza.pdf и MathExam-praktikum.pdf представлены занятия с примерами и задачами. В обоих томах арифметика начинается на с. 1, алгебра на с. 20, геометрия на с. 39, задачи Сканави на с. 58. Решения и подсказки к самостоятельным задачам начинаются на с. 77.

В MathExam-plan-1.pdf и MathExam-plan-2.pdf есть указатели к учебникам. Можно поставить галочки в PDF и сохранить копию или распечатать план и делать отметки от руки.
В MathExam-raboty-1.pdf и MathExam-raboty-2.pdf работы для печати занимают с. 1–12, а решения и образцы рассуждений — с. 13–16.

3. КАК ПРОВЕРИТЬ ОТВЕТЫ

Введите точное число без единиц измерения, например 0,75, 3/4 или −2. При ошибке можно раскрыть решение и вернуться к задаче из очереди повторения. В зачёт первой попытки идут только самостоятельные ответы. Для задания на доказательство сравните запись в тетради с объяснением.

Уроки, чертежи, поиск и проверка работают без интернета. Сохранение ответов в локальных файлах зависит от браузера. Если он разделяет файлы по адресам, общая статистика на странице выбора книги может не отображаться. Храните свои отметки в плане. Результаты на сайте и на устройстве хранятся раздельно. Внешние ссылки, видео и дополнительные тренажёры требуют интернета.

Издания указаны в каждом курсе. В комплект входят авторские материалы MathExam. Копий учебников в нём нет.
"""


def local_link(match):
    href = match[1]
    if href.removeprefix('/downloads/soviet-math/').split('#')[0] in DOWNLOADS:
        href = href.removeprefix('/downloads/soviet-math/')
    elif href.startswith('/'):
        href = 'https://mathexam.space' + href
    elif href == '../' or href.startswith('../#week-'):
        href = 'index.html' + href[3:]
    elif href.split('#')[0].removeprefix('../').strip('/') in PAGES:
        name, separator, anchor = href.partition('#')
        href = name.removeprefix('../').strip('/') + '.html' + separator + anchor
    return 'href="' + href + '"'


def page(subject):
    body = (COURSES / subject / 'index.html').read_text(encoding='utf-8')
    style = (COURSES / 'books.css').read_text(encoding='utf-8')
    script = (COURSES / 'practice.js').read_text(encoding='utf-8')
    if subject in SUBJECTS:
        script += '\n' + (COURSES / 'explore.js').read_text(encoding='utf-8')
    body = re.sub(r'href="([^"]+)"', local_link, body)
    body = re.sub(r'<link rel="stylesheet"[^>]+>', lambda m: '<style>' + style + '</style>', body)
    body = re.sub(r'<script defer src="[^"]+"></script>', '', body)
    body = body.replace('</body>', '<script>\n' + script + '\n</script>\n</body>')
    if not subject:
        links = ''.join(f'<a href="{k}">{name}</a>' for k, name in PDF.items())
        body, replaced = re.subn(
            r'<section class="info" id="offline">.*?</section>',
            '<section class="info" id="offline"><h2>Материалы для печати</h2>'
            '<div class="resources">' + links + '</div></section>', body, flags=re.S)
        if replaced != 1:
            raise ValueError('Missing printed materials block')
        body = body.replace('Библиотека MathExam', 'MathExam · Офлайн').replace(
            'Прогресс сохраняется в этом браузере.',
            'Браузер может сохранять прогресс отдельно для каждой книги. Для открытия внешних сайтов нужен интернет.')
    else:
        body = body.replace('Записи хранятся в этом браузере.',
                            'Сохранение при открытии файла зависит от настроек браузера.')
    body = body.replace('Дополнительный тренажёр и видео →', 'Тренажёр и видео на сайте ↗')
    body = body.replace('60 тренажёров по арифметике', '60 тренажёров на сайте ↗')
    body = body.replace('>Все курсы</a>', '>Курсы на сайте ↗</a>')
    if 'MathExam-offline.zip' in body or ' src="' in body or 'href="/' in body:
        raise ValueError('Unexpected dependency in offline page ' + subject)
    return body.encode('utf-8')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--write', action='store_true')
    parser.add_argument('--pdf-dir', type=Path, help='Folder containing all approved print files')
    args = parser.parse_args()
    files = {(k or 'index') + '.html': page(k) for k in ('', *PAGES)}
    files['LICENSE.txt'] = (ROOT / 'LICENSE').read_bytes()
    files['Прочитайте меня.txt'] = README.encode('utf-8-sig')
    if args.pdf_dir:
        pdf = {k: (args.pdf_dir / k).read_bytes() for k in PDF}
    else:
        with zipfile.ZipFile(ARCHIVE) as source:
            pdf = {k: source.read(k) for k in PDF}
    for name, contents in pdf.items():
        if not contents.startswith(b'%PDF-') or b'%%EOF' not in contents[-256:]:
            raise ValueError('Invalid print file ' + name)
        if name in DOWNLOADS and contents != (ARCHIVE.parent / name).read_bytes():
            raise ValueError('Different standalone edition of ' + name)
        files[name] = contents
    if args.write:
        with zipfile.ZipFile(ARCHIVE, 'w') as archive:
            for name, payload in sorted(files.items()):
                header = zipfile.ZipInfo(name, date_time=(2026, 12, 25, 0, 0, 0))
                header.external_attr = 0o100644 << 16
                archive.writestr(header, payload, compress_type=zipfile.ZIP_DEFLATED, compresslevel=9)
    with zipfile.ZipFile(ARCHIVE) as archive:
        if sorted(archive.namelist()) != sorted(files):
            raise ValueError('Incorrect archive contents')
        for name, payload in files.items():
            if archive.read(name) != payload:
                raise ValueError('Stale ' + name)
    print('SOVIET_OFFLINE_OK · 24 HTML, 41 PDF, license and instructions')


if __name__ == '__main__':
    main()
