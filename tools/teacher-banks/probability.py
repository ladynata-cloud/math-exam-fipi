"""Original basic probability/statistics packs, aligned to open MCNMO books.

The official books are source references for scope and methods, not copied tasks.
Each work balances direct computation with reasoning and inverse problems.
"""
from fractions import Fraction as F
from statistics import median
from math import factorial, comb

PDF_79 = "https://ptlab.mccme.ru/sites/ptlab.mccme.ru/files/uchebnoe_posobie_teoriya_veroyatnostey_i_statistika_tyurin_2011.pdf"
PDF_1011 = "https://ptlab.mccme.ru/sites/ptlab.mccme.ru/files/eksperimentalnoe_uchebnoe_posobie_dlya_10_i_11_klassov_2014.pdf"
BOOK_79 = "Тюрин, Макаров, Высоцкий, Ященко. Теория вероятностей и статистика. 7–9 классы. 2011"
BOOK_1011 = "Тюрин, Макаров, Высоцкий, Ященко. Теория вероятностей и статистика. 10–11 классы. 2014"
# The class assignments follow the class appendix already recorded in each
# source reference. A topic shared by the two books is not a grade-7 topic
# merely because one source is a combined 7–9 book.
GRADES_79 = {
    "statistics": [7],
    "elementary": [8], "events": [8], "independence": [8],
    "binomial": [9], "random-variable": [9], "success-moments": [9],
    "frequency": [8], "data-variance": [7], "counting-product": [8],
    "permutations": [8], "combinations": [8], "geometric": [9],
}


def grade_label(grades):
    """Format exact grade sets without silently filling a gap such as grade 9."""
    runs = []
    for grade in grades:
        if runs and grade == runs[-1][-1] + 1:
            runs[-1].append(grade)
        else:
            runs.append([grade])
    label = ', '.join(str(run[0]) if len(run) == 1 else f'{run[0]}–{run[-1]}'
                      for run in runs)
    return label + (' класс' if len(grades) == 1 else ' классы')


def val(x):
    x = F(x)
    return str(x.numerator) if x.denominator == 1 else f"{x.numerator}/{x.denominator}"


def expr(x):
    x = F(x)
    return str(x.numerator) if x.denominator == 1 else f"({x.numerator}/{x.denominator})"


def task(q, answer, solution, calculation):
    return {"q": q, "a": val(answer).replace("-", "−"), "solution": solution.replace(" -", " −"),
            "points": 2,
            "check": {"kind": "expression", "expr": calculation,
                      "expected": val(answer)}}


def noun(n, one, few, many):
    n = abs(n)
    if 11 <= n % 100 <= 14:
        return many
    return one if n % 10 == 1 else few if 2 <= n % 10 <= 4 else many


def number_list(xs):
    return "; ".join(map(str, xs))


def pack(pid, title, sections79, sections1011, maker):
    refs = []
    books = []
    book_grades = {}
    if sections79:
        books.append(BOOK_79)
        book_grades[BOOK_79] = GRADES_79[pid].copy()
        refs.append({"path": "school/textbooks.js", "sections": f"Источник 113: {sections79}", "url": PDF_79})
    if sections1011:
        books.append(BOOK_1011)
        book_grades[BOOK_1011] = [10, 11]
        refs.append({"path": "school/textbooks.js", "sections": f"Источник 114: {sections1011}", "url": PDF_1011})
    variants = []
    for v in range(4):
        sr = maker(v, False)
        kr = maker(v, True)
        assert len(sr) == 4 and len(kr) == 5
        for t, score in zip(sr, [1, 1, 2, 2]):
            t["points"] = score
        variants.append({"name": str(v + 1), "sr": sr, "kr": kr})
    grades = sorted({grade for values in book_grades.values() for grade in values})
    return {"id": f"prob-{pid}", "title": title, "grade": grade_label(grades),
            "subject": "Вероятность и статистика", "books": books,
            "book_grades": book_grades,
            "source_refs": refs,
            "scope_note": "Базовые задания по теме с небольшими числами. Авторские работы MathExam по указанным разделам; не полный комплект к учебнику. Каждый случайный выбор в условиях считается равновозможным, если явно не заданы другие вероятности.",
            "sr_minutes": 15, "kr_minutes": 40, "variants": variants}


def statistics(v, control):
    k = [9, 12, 14, 17, 21, 23, 25, 28][v + 4*control]
    row = [k+4, k-2, k+v, k+7-v, k+2, k-1]
    ordered = sorted(row)
    mid = F(median(row))
    scores = [k+2, k-3, k+1, k+5-v, k+v]
    mean = F(sum(scores), len(scores))
    if not control:
        return [
            task(f"Число приборов, собранных мастером за каждую из шести смен: {number_list(row)}. Найдите размах.",
                 max(row)-min(row), f"Максимум равен {max(row)}, минимум равен {min(row)}. Размах равен {max(row)} − {min(row)} = {max(row)-min(row)}.", f"{max(row)}-{min(row)}"),
            task(f"Время в пути до школы за пять дней в минутах: {number_list(scores)}. Сколько минут в среднем занимала дорога?",
                 mean, f"За пять дней дорога заняла {sum(scores)} мин. В среднем это {sum(scores)} : 5 = {val(mean)} мин.", f"({'+'.join(map(str,scores))})/5"),
            task(f"Результаты измерений: {number_list(row)}. Найдите медиану. Какие числа вы использовали?",
                 mid, f"Ряд по возрастанию: {number_list(ordered)}. В середине стоят {ordered[2]} и {ordered[3]}. Их среднее равно {val(mid)}.", f"({ordered[2]}+{ordered[3]})/2"),
            task(f"Первые четыре дня Оля читала в среднем по {k} страниц в день. Сколько нужно прочитать в пятый день, чтобы среднее стало {k+2}?",
                 k+10, f"Нужно всего 5 · {k+2} = {5*(k+2)} страниц. Уже прочитано 4 · {k} = {4*k}. Осталось {5*(k+2)} − {4*k} = {k+10}.", f"5*{k+2}-4*{k}")]
    n, m = 6+v, 2*(6+v)
    return [
        task(f"Число звонков по дням: {number_list(scores)}. В последней записи ошибка. Вместо неё должно быть {k+8+v}. Найдите верный размах.",
             11+v, f"Заменяем {scores[-1]} на {k+8+v}. Минимум остался равен {k-3}, новый максимум равен {k+8+v}. Размах равен {k+8+v} − {k-3} = {11+v}.", f"{k+8+v}-{k-3}"),
        task(f"Средний балл за шесть игр равен {k}. Результат седьмой игры равен {k+7}. Найдите новое среднее.",
             k+1, f"Сумма за семь игр равна 6 · {k} + {k+7} = {7*(k+1)}. Делим на 7, получаем {k+1}.", f"(6*{k}+{k+7})/7"),
        task(f"К набору {number_list(row)} добавили число {k+20}. Найдите медиану полученного набора.",
             ordered[3], f"Расположим по возрастанию семь чисел: {number_list(ordered+[k+20])}. Четвёртое число делит ряд пополам. Это {ordered[3]}.", str(ordered[3])),
        task(f"В первой группе {n} человек, их средний результат равен {k+12}. Во второй группе {m} человек, их средний результат равен {k}. Найдите общее среднее и объясните выбор весов.",
             k+4, f"Вес каждого среднего равен числу участников группы. Сумма результатов равна {n} · {k+12} + {m} · {k} = {(n+m)*(k+4)}. Делим на {n+m} и получаем {k+4}.", f"({n}*{k+12}+{m}*{k})/({n}+{m})"),
        task(f"В ряду {k-5}, {k-2}, {k}, x, {k+9}, {k+11} числа идут по возрастанию. Медиана равна {k+3}. Найдите x и проверьте порядок.",
             k+6, f"Сумма двух средних чисел равна 2 · {k+3}. Значит, x = {2*(k+3)} − {k} = {k+6}. Порядок верен, поскольку {k} < {k+6} < {k+9}.", f"2*{k+3}-{k}")]


def elementary(v, control):
    a, b, c = 4+v, 3+2*v, 2+v+3*control
    n = a+b+c
    left, right, d = 4+v+6*control, 29+3*v+10*control, 3+v
    multiples = list(range(((left+d-1)//d)*d, right+1, d))
    total = right-left+1
    high = 17+3*v+10*control
    low = 5+v
    marks = list(range(low, high+1))
    odd = sum(x%2 for x in marks)
    threshold = 2+v if not control else 4+v
    if not control:
        fav = [(i,j) for i in range(1,7) for j in range(1,7) if i-j==threshold]
        q = f"Правильную игральную кость бросают дважды независимо. Какова вероятность, что в первый раз выпадет на {threshold} {noun(threshold, 'очко', 'очка', 'очков')} больше, чем во второй?"
        calc = f"(6-{threshold})/36"
    else:
        fav = [(i,j) for i in range(1,7) for j in range(1,7) if i+j<threshold]
        q = f"Правильную игральную кость бросают дважды независимо. Какова вероятность, что сумма очков окажется меньше {threshold}?"
        calc = f"({threshold}-1)*({threshold}-2)/72"
    out = [
        task(f"Бусины в мешке распределены по цвету так: красных {a}, синих {b}, белых {c}. Какова вероятность наугад вынуть бусину, которая не белая?",
             F(a+b,n), f"Общее число бусин равно {a} + {b} + {c} = {n}. Подходят красные и синие. Их доля равна ({a} + {b}) : {n} = {val(F(a+b,n))}.", f"({a}+{b})/({a}+{b}+{c})"),
        task(f"Наугад выбирают целое число от {left} до {right} включительно. Какова вероятность, что оно кратно {d}?",
             F(len(multiples),total), f"Число возможных исходов равно {right} − {left} + 1 = {total}. Подходят {number_list(multiples)}. Их доля равна {val(F(len(multiples),total))}.", f"(floor({right}/{d})-floor(({left}-1)/{d}))/{total}"),
        task(f"Участники получили номера от {low} до {high} включительно, по одному на каждого. Найдите вероятность, что у случайного участника номер нечётный.",
             F(odd,len(marks)), f"Нечётные номера от {low+(low%2==0)} до {high-(high%2==0)} идут с шагом 2. Их {odd}, а всех номеров {len(marks)}. Вероятность равна {val(F(odd,len(marks)))}.", f"(ceiling({high}/2)-floor({low}/2))/{len(marks)}"),
        task(q, F(len(fav),36),
             f"Всего 36 равновозможных пар. Для первых бросков от 1 до 6 числа подходящих вторых бросков равны {number_list([sum(i==x for i,j in fav) for x in range(1,7)])}. Получаем {len(fav)}/36 = {val(F(len(fav),36))}.", calc)]
    if control:
        extra = 3+v
        target = F(a,a+b+extra)
        out.append(task(f"К {a} красным и {b} белым шарам добавили несколько белых. Вероятность наугад взять красный стала {val(target)}. Сколько шаров добавили?",
                        extra, f"Красных по-прежнему {a}. Новое общее число шаров равно {a} : {val(target)} = {a+b+extra}. Вычитаем исходные {a+b}, получаем {extra}.", f"{a}/{expr(target)}-{a}-{b}"))
    return out


def events(v, control):
    both = 3+v+4*control
    a, b, n = 2*both+3, both+7, 3*both+19
    p, q, overlap = F(5+v,12), F(6+v+3*control,24), F(1+v+control,24)
    union = p+q-overlap
    d, end = 3+2*v, 48+12*control+4*v
    # d is odd, so the least common multiple with 4 is 4d.
    many = end//4+end//d-end//(4*d)
    out = [
        task(f"P(A) = {val(p)}, P(B) = {val(q)}. Вероятность наступления хотя бы одного из этих событий равна {val(union)}. Найдите P(A и B).",
             overlap, f"При сложении вероятностей общую часть учитываем дважды. Она равна {val(p)} + {val(q)} − {val(union)} = {val(overlap)}.", f"{expr(p)}+{expr(q)}-{expr(union)}"),
        task(f"В группе {n} {noun(n, 'человек', 'человека', 'человек')}. Английский учат {a}, испанский учат {b}, оба языка учат {both}. Какова вероятность, что случайный участник учит ровно один из этих языков?",
             F(a+b-2*both,n), f"Только английский учат {a-both}, только испанский учат {b-both}. Искомая доля равна ({a-both} + {b-both}) : {n} = {val(F(a+b-2*both,n))}.", f"({a}+{b}-2*{both})/{n}"),
        task(f"Из жетонов с номерами от 1 до {end} наугад берут один. Какова вероятность получить номер, кратный хотя бы одному из чисел 4 и {d}?",
             F(many,end), f"Кратных 4 всего {end//4}, кратных {d} всего {end//d}. Общие кратны {4*d}, их {end//(4*d)}. Число подходящих номеров равно {end//4} + {end//d} − {end//(4*d)} = {many}. Вероятность равна {val(F(many,end))}.", f"(floor({end}/4)+floor({end}/{d})-floor({end}/lcm(4,{d})))/{end}"),
        task(f"На экскурсии было {n+5} {noun(n+5, 'человек', 'человека', 'человек')}. Музей посетили {a+2}, театр посетили {b+1}, оба места посетили {both}. С какой вероятностью случайный участник не был ни там, ни там?",
             F(n+5-a-b-3+both,n+5), f"Хотя бы одно место посетили {a+2} + {b+1} − {both} = {a+b+3-both}. Остальные составляют долю {n+5-a-b-3+both}/{n+5} = {val(F(n+5-a-b-3+both,n+5))}.", f"1-({a+2}+{b+1}-{both})/{n+5}")]
    if control:
        out.append(task(f"Вероятность выполнить обе задачи равна {val(overlap)}, ни одной — {val(1-union)}, первую — {val(p)}. Найдите вероятность выполнить вторую задачу.",
                        q, f"Хотя бы одна задача выполнена с вероятностью 1 − {val(1-union)} = {val(union)}. Вычитаем вероятность первой и возвращаем пересечение. Получаем {val(union)} − {val(p)} + {val(overlap)} = {val(q)}.", f"1-{expr(1-union)}-{expr(p)}+{expr(overlap)}"))
    return out


def independent(v, control):
    p, q, r = F(3+v,8+control), F(7-v,9+control), F((2,4,1,3)[v],6+control)
    out = [
        task(f"События A и B независимы, P(A) = {val(p)}, P(B) = {val(q)}. Найдите вероятность наступления A без B.",
             p*(1-q), f"Вероятность отсутствия B равна {val(1-q)}. По независимости получаем {val(p)} · {val(1-q)} = {val(p*(1-q))}.", f"{expr(p)}*(1-{expr(q)})"),
        task(f"Два игрока независимо делают по броску. Первый попадает с вероятностью {val(p)}, второй промахивается с вероятностью {val(r)}. Найдите вероятность двух попаданий.",
             p*(1-r), f"Второй попадает с вероятностью 1 − {val(r)} = {val(1-r)}. Умножаем вероятности попаданий и получаем {val(p*(1-r))}.", f"{expr(p)}*(1-{expr(r)})"),
        task(f"Для запуска нужны оба блока. Они выходят из строя независимо с вероятностями {val(r)} и {val(1-q)}. Найдите вероятность, что запуск сорвётся из-за поломки.",
             1-(1-r)*q, f"Оба блока исправны с вероятностью {val(1-r)} · {val(q)} = {val((1-r)*q)}. Вероятность хотя бы одной поломки равна 1 − {val((1-r)*q)} = {val(1-(1-r)*q)}.", f"1-(1-{expr(r)})*{expr(q)}"),
        task(f"У двух независимых событий A и B вероятность того, что не произойдёт ни одно, равна {val((1-p)*(1-r))}. Известно P(A) = {val(p)}. Найдите P(B).",
             r, f"Вероятность отсутствия B равна {val((1-p)*(1-r))} : {val(1-p)} = {val(1-r)}. Следовательно, P(B) = 1 − {val(1-r)} = {val(r)}.", f"1-{expr((1-p)*(1-r))}/(1-{expr(p)})")]
    if control:
        same = p*q+(1-p)*(1-q)
        out.append(task(f"Два участника решают задачу независимо. Вероятности успеха равны {val(p)} и {val(q)}. Какова вероятность, что результат одинаков, то есть оба решат задачу или оба не решат?",
                        same, f"Случаи несовместны. Сумма их вероятностей равна {val(p)} · {val(q)} + {val(1-p)} · {val(1-q)} = {val(same)}.", f"{expr(p)}*{expr(q)}+(1-{expr(p)})*(1-{expr(q)})"))
    return out


def conditional(v, control):
    n, club, both = 13+2*v+4*control, 10+v, 3+v+control
    p, q = F(3+v,9+control), F(2+v,8+control)
    red, white = 5+v+3*control, 4+2*v
    total = red+white
    limit = (7 if control else 3)+v
    pairs = [(i,j) for i in range(1,7) for j in range(1,7) if i+j==limit]
    fav = sum(i<j for i,j in pairs)
    out = [
        task(f"В секции {n} {noun(n, 'пловец', 'пловца', 'пловцов')} и {club} бегунов. Оба вида спорта совмещают {both} {noun(both, 'человек', 'человека', 'человек')}. Среди пловцов наугад выбирают одного. Какова вероятность, что он не занимается бегом?",
             F(n-both,n), f"Число возможных исходов равно числу пловцов, то есть {n}. Из них {n} − {both} = {n-both} не занимаются бегом. Доля равна {val(F(n-both,n))}.", f"({n}-{both})/{n}"),
        task(f"Дано P(B) = {val(p)} и P(A и B) = {val(p*q)}. Найдите вероятность, что A не произошло, если известно, что B произошло.",
             1-q, f"Условная вероятность A равна {val(p*q)} : {val(p)} = {val(q)}. Для противоположного события получаем 1 − {val(q)} = {val(1-q)}.", f"1-{expr(p*q)}/{expr(p)}"),
        task(f"В коробке {red} красных и {white} {noun(white, 'белая фишка', 'белые фишки', 'белых фишек')}. Дважды вынимают по одной наугад без возвращения. Какова вероятность получить две красные фишки?",
             F(red*(red-1),total*(total-1)), f"Вероятность первой красной равна {red}/{total}. Если она вынута, красных фишек останется {red-1}, а всего фишек {total-1}. Умножаем и получаем {val(F(red*(red-1),total*(total-1)))}.", f"{red}/{total}*({red}-1)/({total}-1)"),
        task(f"Правильную игральную кость бросили дважды независимо. Сумма равна {limit}. Какова вероятность, что во второй раз выпало больше очков, чем в первый?",
             F(fav,len(pairs)), f"При такой сумме первое число может быть от {pairs[0][0]} до {pairs[-1][0]}. Число равновозможных пар равно {len(pairs)}. Первое число должно быть меньше половины суммы. Подходящих пар {fav}, вероятность равна {val(F(fav,len(pairs)))}.", f"{fav}/(6-Abs(7-{limit}))")]
    if control:
        left, right = 6+v, 3+v
        out.append(task(f"Из двух коробок равновероятно выбирают одну, затем наугад берут шар. В каждой по 12 шаров. В первой {left} белых, во второй {right} белых. Вынут белый шар. Какова вероятность, что выбрана первая коробка?",
                        F(left,left+right), f"Каждый из 24 шаров мог быть вынут с одинаковой вероятностью. Теперь возможны только белые шары. Их {left+right}. Из первой коробки {left}, поэтому вероятность равна {val(F(left,left+right))}.", f"({left}/12)/({left}/12+{right}/12)"))
    return out


def binomial(v, control):
    p, q, r = F(v+2,7+control), F(2*v+1,9+control), F(1+v,5+control)
    n = 3 if control else 2
    power = '³' if control else '²'
    exact = n*p**(n-1)*(1-p)
    out = [
        task(f"Вероятность успеха в каждом опыте равна {val(p)}. Опыты независимы, их число равно {n}. Какова вероятность не получить ни одного успеха?",
             (1-p)**n, f"Неудача в одном опыте имеет вероятность {val(1-p)}. Для всей серии получаем ({val(1-p)}){power} = {val((1-p)**n)}.", f"(1-{expr(p)})**{n}"),
        task(f"Два независимых броска дают попадание с вероятностью {val(q)} каждый. Найдите вероятность попасть только при втором броске.",
             (1-q)*q, f"Нужен строго определённый порядок. Сначала промах, затем попадание. Получаем {val(1-q)} · {val(q)} = {val((1-q)*q)}.", f"(1-{expr(q)})*{expr(q)}"),
        task(f"Команда проводит {n} игры. Исходы независимы, вероятность победы в каждой игре равна {val(p)}. Найдите вероятность ровно одной игры без победы.",
             exact, f"Место игры без победы можно выбрать {n} способами. Для каждого порядка перемножаем вероятность непобеды {val(1-p)} и вероятности побед. Получаем {val((1-p)*p**(n-1))}. Итого {n} · {val((1-p)*p**(n-1))} = {val(exact)}.", f"{n}*(1-{expr(p)})*{expr(p)}**{n-1}"),
        task(f"Три независимых канала передают сообщение. Каждый доставляет его с вероятностью {val(r)}. Найдите вероятность хотя бы одной потери сообщения.",
             1-r**3, f"Противоположное событие означает доставку по всем трём каналам. Вероятность потери хотя бы в одном канале равна 1 − ({val(r)})³ = {val(1-r**3)}.", f"1-{expr(r)}**3")]
    if control:
        out.append(task(f"В каждом из трёх независимых испытаний вероятность успеха равна {val(q)}. Какова вероятность, что в серии встретятся и успех, и неудача? Обоснуйте способ.",
                        1-q**3-(1-q)**3, f"Исключим два несовместных случая, когда все испытания завершились одинаково. Получаем 1 − ({val(q)})³ − ({val(1-q)})³ = {val(1-q**3-(1-q)**3)}.", f"1-{expr(q)}**3-(1-{expr(q)})**3"))
    return out


def random_variable(v, control):
    lo, hi = 2+v+control, 6+2*v+control
    p = F(v+2,7+control)
    a, b = F(2+v,12), F(3+control,12)
    rest = 1-a-b
    mean = lo*p+hi*(1-p)
    variance = (lo-mean)**2*p+(hi-mean)**2*(1-p)
    price, bonus = 4+v, 12+12*control
    out = [
        task(f"Число заказов X за час равно нулю, одному или двум. Известно P(X = 0) = {val(a)}, P(X = 2) = {val(b)}. Найдите вероятность ровно одного заказа.",
             rest, f"Три исхода исчерпывают все возможности. Для одного заказа остаётся 1 − {val(a)} − {val(b)} = {val(rest)}.", f"1-{expr(a)}-{expr(b)}"),
        task(f"Автобус придёт через {lo} мин с вероятностью {val(p)}, иначе через {hi} мин. Найдите математическое ожидание времени до прихода автобуса в минутах.",
             mean, f"Вероятность более долгого ожидания равна {val(1-p)}. Взвешиваем оба значения и получаем {lo} · {val(p)} + {hi} · {val(1-p)} = {val(mean)}.", f"{lo}*{expr(p)}+{hi}*(1-{expr(p)})"),
        task(f"Плата за попытку в игре равна {price} жетонам. С вероятностью {val(a)} игрок получает {bonus} {noun(bonus, 'жетон', 'жетона', 'жетонов')}, иначе ему возвращают один жетон. Найдите ожидаемое изменение запаса жетонов.",
             bonus*a+(1-a)-price, f"Средняя выплата равна {bonus} · {val(a)} + 1 · {val(1-a)} = {val(bonus*a+1-a)}. Вычитаем плату за попытку и получаем {val(bonus*a+1-a-price)}.", f"{bonus}*{expr(a)}+(1-{expr(a)})-{price}"),
        task(f"Величина X равна {lo} с вероятностью {val(p)} и {hi} в остальных случаях. Найдите дисперсию величины X.",
             variance, f"Среднее равно {val(mean)}. Усредняем квадраты отклонений с их вероятностями. Получаем ({lo} − {val(mean)})² · {val(p)} + ({hi} − {val(mean)})² · {val(1-p)} = {val(variance)}.", f"{lo}**2*{expr(p)}+{hi}**2*(1-{expr(p)})-({lo}*{expr(p)}+{hi}*(1-{expr(p)}))**2")]
    if control:
        mu = 3*rest-a
        var = a+9*rest-mu**2
        out.append(task(f"Величина Z принимает только значения −1, 0 и 3. Вероятности первых двух значений равны {val(a)} и {val(b)} соответственно. Найдите дисперсию Z.",
                        var, f"Оставшаяся вероятность равна {val(rest)}. Тогда E(Z) = 3 · {val(rest)} − {val(a)} = {val(mu)}. Для квадратов получаем {val(a)} + 9 · {val(rest)} = {val(a+9*rest)}. Вычитаем квадрат среднего и получаем {val(var)}.", f"{expr(a)}+9*{expr(rest)}-(3*{expr(rest)}-{expr(a)})**2"))
    return out


def success_moments(v, control):
    p = F(v+2,6+control)
    n = 6*(3+v) if not control else 7*(3+v)
    m, won = 16+4*v+17*control, 5+v+2*control
    out = [
        task(f"Игрок выполняет серию независимых бросков. Число бросков равно {n}. Вероятность промаха при каждом равна {val(p)}. Найдите ожидаемое число попаданий.",
             n*(1-p), f"Попадание имеет вероятность {val(1-p)}. Среднее число попаданий равно {n} · {val(1-p)} = {val(n*(1-p))}.", f"{n}*(1-{expr(p)})"),
        task(f"В серии из {m} независимых партий ожидаемое число побед равно {won}. Вероятность победы постоянна. Найдите её.",
             F(won,m), f"Если вероятность победы равна p, то {m}p = {won}. Делим на {m} и получаем p = {val(F(won,m))}.", f"{won}/{m}"),
        task(f"Проводят серию независимых испытаний. Всего их {n}, вероятность успеха постоянна. Среднее число успехов равно {val(n*p)}. Найдите дисперсию числа успехов.",
             n*p*(1-p), f"Вероятность успеха равна {val(n*p)} : {n} = {val(p)}. Дисперсия равна np(1 − p) = {val(n*p)} · {val(1-p)} = {val(n*p*(1-p))}.", f"{expr(n*p)}*(1-{expr(n*p)}/{n})"),
        task(f"Число независимых раундов равно {n}. При победе начисляют 3 очка, в остальных случаях снимают 2 очка. Вероятность победы в каждом раунде равна {val(p)}. Найдите ожидаемую сумму очков.",
             n*(5*p-2), f"Если побед X, то результат равен 3X − 2({n} − X) = 5X − {2*n}. В среднем побед {val(n*p)}. Ожидаемая сумма равна 5 · {val(n*p)} − {2*n} = {val(n*(5*p-2))}.", f"3*{n}*{expr(p)}-2*{n}*(1-{expr(p)})")]
    if control:
        prob = F(2+v,6)
        count = 6*(4+v)
        expected = count*prob
        disp = expected*(1-prob)
        out.append(task(f"Число успехов в серии независимых испытаний с постоянной вероятностью успеха имеет среднее {val(expected)} и дисперсию {val(disp)}. Определите число испытаний и проверьте результат.",
                        count, f"Отношение дисперсии к среднему равно 1 − p. Отсюда p = 1 − {val(disp)} : {val(expected)} = {val(prob)}. Значит, n = {val(expected)} : {val(prob)} = {count}. Проверка дисперсии даёт {count} · {val(prob)} · {val(1-prob)} = {val(disp)}.", f"{expr(expected)}/(1-{expr(disp)}/{expr(expected)})"))
    return out


def frequency(v, control):
    n, misses = 40+10*v+45*control, 9+3*v+7*control
    total = 60+60*control
    rate = F(7+2*v,20)
    taken = 10+2*v+(10+2*v)*control
    surveyed = 50+30*control
    n1, n2 = 12+v+10*control, 28-v+20*control
    h1, h2 = 4+v+7*control, 8+2*v+10*control
    pct = F((surveyed-taken)*100, surveyed)
    out = [
        task(f"Из {n} передач мяча неточными оказались {misses}. Найдите относительную частоту точных передач.",
             F(n-misses,n), f"Точных передач было {n} − {misses} = {n-misses}. Делим их число на число всех передач и получаем {val(F(n-misses,n))}.", f"({n}-{misses})/{n}"),
        task(f"Посеяли {total} семян. Доля всходов равна {val(rate)}. Сколько семян не взошло?",
             total*(1-rate), f"Доля невзошедших семян равна 1 − {val(rate)} = {val(1-rate)}. Умножаем на {total} и получаем {val(total*(1-rate))}.", f"{total}*(1-{expr(rate)})"),
        task(f"Из {surveyed} участников забега {taken} не финишировали. Какой процент участников дошёл до финиша?",
             pct, f"Финишировали {surveyed-taken} из {surveyed}. Доля в процентах равна {surveyed-taken}/{surveyed} · 100% = {val(pct)}%.", f"({surveyed}-{taken})*100/{surveyed}"),
        task(f"В первом туре из {n1} задач решено {h1}, во втором из {n2} решено {h2}. Найдите долю решённых задач по итогам двух туров. Почему важно учесть размеры туров?",
             F(h1+h2,n1+n2), f"В турах разное число задач. Одинаковый вес имеет каждая задача. Всего решено {h1} + {h2} = {h1+h2} из {n1+n2}. Доля равна {val(F(h1+h2,n1+n2))}.", f"({h1}+{h2})/({n1}+{n2})")]
    out[2]['a'] += '%'
    if control:
        attempts = 30+4*v
        hits = 17+2*v
        threshold = F(3,4)
        count = (threshold*attempts-hits)/(1-threshold)
        out.append(task(f"Всего бросков {attempts}, из них удачных {hits}. Сколько раз подряд нужно ещё попасть, чтобы относительная частота попаданий стала равна {val(threshold)}?",
                        count, f"При x новых попаданиях имеем ({hits} + x) : ({attempts} + x) = {val(threshold)}. Отсюда {4*hits} + 4x = {3*attempts} + 3x, поэтому x = {val(count)}.", f"(3*{attempts}-4*{hits})"))
    return out


def variance_question(prompt, values):
    mean = F(sum(values), len(values))
    dev = [F(x)-mean for x in values]
    squares = [d*d for d in dev]
    var = sum(squares)/len(values)
    calc = '+'.join(f'({x}-{expr(mean)})**2' for x in values)
    offsets = number_list([val(d).replace('-', '−') for d in dev])
    return task(f"{prompt}: {number_list(values)}.", var,
                f"Среднее равно {val(mean)}. Отклонения: {offsets}. Сумма их квадратов равна {val(sum(squares))}. Делим на число наблюдений и получаем {val(sum(squares))} : {len(values)} = {val(var)}.", f"({calc})/{len(values)}")


def data_variance(v, control):
    k = 9+v+7*control
    delta = 2+v
    data = [k-3, k+1, k+2, k+v, k-v]
    score = k+delta if control else k-delta
    spread = [k+delta, k, k-delta, k+2, k-2]
    other = [k-4, k+2, k+1+v, k-1-v, k+3, k-1] if control else [k-3-v, k+1, k+2+v, k]
    out = [
        task(f"Определите среднее число заявок за день по данным за пять дней: {number_list(data)}.",
             k, f"Сумма равна {sum(data)}. Делим её на 5 и получаем среднее {k}.", f"({'+'.join(map(str,data))})/5"),
        task(f"Среднее время равно {k} мин. На одну поездку ушло {score} мин. Найдите отклонение её длительности от среднего в минутах и поясните знак.",
             score-k, f"Из времени поездки вычитаем среднее. Получаем {score} − {k} = {score-k}. Поездка заняла на {delta} мин {'больше' if control else 'меньше'} обычного, поэтому знак {'положительный' if control else 'отрицательный'}.", f"{score}-{k}"),
        variance_question("Найдите дисперсию ряда результатов", spread),
        variance_question("Найдите дисперсию числа посетителей по дням", other)]
    if control:
        scale = 2+v%2
        shifted = [scale*x for x in spread]
        out.append(variance_question("Как изменяется дисперсия при умножении всех значений на одно число? Сравните с заданием № 3 и найдите дисперсию ряда", shifted))
        out[-1]['solution'] = f"При умножении всех чисел на один и тот же множитель среднее и отклонения умножаются на него, а дисперсия умножается на его квадрат. Здесь множитель равен {scale}. Получаем {scale}² · {out[2]['a']} = {out[-1]['a']}."
    return out


def counting_product(v, control):
    n, other = 3+v+4*control, 3+control
    digits = ', '.join(str(x) for x in range(n))
    menus = [other, n, 3, 2] if control else [other, n, 2]
    options = f"цветов фона — {other}, рисунков — {n}, " + ("шрифтов — 3, " if control else "") + "форматов — 2"
    count = n*other*(6 if control else 2)
    out = [
        task(f"От дома до парка ведут {n} {noun(n,'дорожка','дорожки','дорожек')}, от парка до школы ещё {other}. Сколько маршрутов из дома в школу через парк можно составить, пройдя по одной дорожке каждого участка?",
             n*other, f"К каждой из {n} первых дорожек можно подобрать любую из {other} вторых. Число маршрутов равно {n} · {other} = {n*other}.", f"{n}*{other}"),
        task(f"В редакторе открыток {options}. Сколько разных открыток получится, если выбрать по одному варианту каждого элемента?",
             count, f"Выбор каждого элемента свободный. Число сочетаний равно произведению {' · '.join(map(str, menus))} = {count}.", '*'.join(map(str, menus))),
        task(f"Сколько двузначных чисел можно записать цифрами из набора {digits}? Повторения разрешены. Учтите, что число не начинается с нуля.",
             (n-1)*n, f"Ноль исключён, поэтому число вариантов для десятков равно {n-1}. Для единиц доступны все цифры. Получаем {n-1} · {n} = {(n-1)*n}.", f"({n}-1)*{n}"),
        task(f"Найдите количество двузначных чисел с разными цифрами из набора {digits}. Объясните, как запрет повторений влияет на выбор цифры единиц.",
             (n-1)**2, f"Цифра десятков не равна нулю, поэтому вариантов {n-1}. Для единиц можно взять ноль, но нельзя повторять десятки. Число вариантов снова равно {n-1}. Получаем {n-1} · {n-1} = {(n-1)**2}.", f"({n}-1)**2")]
    if control:
        routes = n*other*(n-1)*(other-1)
        out.append(task(f"Между A и B есть {n} дорог, между B и C есть {other} дороги. Все дороги двусторонние. Сколько маршрутов A–B–C–B–A можно составить без повторения дорог?",
                        routes, f"Туда можно проехать {n} · {other} способами. Обратно на каждом участке на одну дорогу меньше. Получаем {n} · {other} · {other-1} · {n-1} = {routes}.", f"{n}*{other}*({other}-1)*({n}-1)"))
    return out


def permutations(v, control):
    a = 4+v+4*control
    b = 5+(v+1)%4
    c = 4+(v+2)%4+control
    d = 4+(v+3)%4+control
    name = ['Вера', 'Анна', 'Олег', 'Илья'][v]
    objects = "экспонатов" if control else "плакатов"
    if control:
        arrange = task(f"Сколькими способами можно расположить в ряд {b} разных {objects}, если для первого и последнего мест уже выбраны конкретные экспонаты и их места указаны?",
                       factorial(b-2), f"Два места закреплены. Число оставшихся мест равно {b-2}. Число перестановок равно {b-2}! = {factorial(b-2)}.", f"factorial({b}-2)")
        cards = task(f"Карточки с числами от 1 до {d} случайно выкладывают в ряд. Все порядки равновозможны. Какова вероятность, что на краях окажутся наименьшее и наибольшее числа в любом порядке?",
                     F(2,d*(d-1)), f"Число способов выбрать две крайние карточки по порядку равно {d} · {d-1}. Подходят две расстановки крайних чисел. Получаем {val(F(2,d*(d-1)))}.", f"2*factorial({d}-2)/factorial({d})")
    else:
        arrange = task(f"Сколькими способами можно расположить в ряд {b} разных {objects}, если один заранее выбранный должен оказаться первым?",
                       factorial(b-1), f"Один предмет уже закреплён. Свободных мест осталось {b-1}, число перестановок равно {b-1}! = {factorial(b-1)}.", f"factorial({b}-1)")
        cards = task(f"Карточки с числами от 1 до {d} случайно выкладывают в ряд. Все порядки равновозможны. Какова вероятность, что числа идут строго по возрастанию или строго по убыванию?",
                     F(2,factorial(d)), f"Всего порядков {d}! = {factorial(d)}. Подходят ровно два, по одному для каждого направления. Вероятность равна 2/{factorial(d)} = {val(F(2,factorial(d)))}.", f"2/factorial({d})")
    out = [
        task(f"Сократите одинаковые множители и вычислите отношение {a}! : {a-2}!",
             a*(a-1), f"Разложим числитель. Он равен {a} · {a-1} · {a-2}!. После сокращения остаётся {a} · {a-1} = {a*(a-1)}.", f"factorial({a})/factorial({a-2})"),
        arrange,
        task(f"Среди {c} участников есть {name}. Сколько порядков выступлений возможно, если {name} выступает на первом или на последнем месте?",
             2*factorial(c-1), f"Для указанного участника есть два места. Остальных можно разместить произвольно. Получаем 2 · {c-1}! = {2*factorial(c-1)}.", f"2*factorial({c}-1)"),
        cards]
    if control:
        out.append(task(f"На полке в случайном порядке стоят {b} разных книг. Среди них два тома романа. Какова вероятность, что эти тома стоят рядом в любом порядке? Все расстановки равновозможны.",
                        F(2,b), f"Объединим тома в один блок. Получим {b-1}! расстановок предметов, внутри блока ещё два порядка. Вероятность равна 2 · {b-1}! : {b}! = {val(F(2,b))}.", f"2*factorial({b}-1)/factorial({b})"))
    return out


def combinations(v, control):
    n = (9 if control else 5)+v
    m = 4 if control else 3
    size = 3 if control else 2
    pairs = comb(n,2)
    teams = comb(n-1,size-1)
    target = 5+v+3*control
    fav = [(i,target-i) for i in range(1,n+1) if i<target-i<=n]
    out = [
        task(f"На карте {n} станций. Между каждой парой проводят одну линию связи. Сколько линий нужно провести?",
             pairs, f"Для каждой станции можно выбрать любую из {n-1} других. Порядок не важен, поэтому пар вдвое меньше. Получаем {n} · {n-1} : 2 = {pairs}.", f"{n}*({n}-1)/2"),
        task(f"Из {n} школьников выбирают группу из {size} человек. Лена среди этих школьников. Сколько групп можно составить с её участием?",
             teams, (f"Лена уже выбрана. Из оставшихся {n-1} человек выбираем пару без учёта порядка. Получаем {n-1} · {n-2} : 2 = {teams}." if control else f"Одно место занимает Лена, второе может занять любой из остальных. Получаем {n} − 1 = {teams}."), f"binomial({n}-1,{size}-1)"),
        task(f"Все шары пронумерованы. Красных шаров {n}, синих {m}. Сколькими способами можно выбрать два шара одного цвета без учёта порядка?",
             pairs+comb(m,2), f"Пар красных шаров {n} · {n-1} : 2 = {pairs}. Пар синих {m} · {m-1} : 2 = {comb(m,2)}. Случаи не пересекаются, общее число пар равно {pairs+comb(m,2)}.", f"binomial({n},2)+binomial({m},2)"),
        task(f"Карточки пронумерованы от 1 до {n}. Выбирают две без возвращения. Все пары равновозможны. Найдите вероятность, что сумма номеров равна {target}.",
             F(len(fav),pairs), f"Всего пар {n} · {n-1} : 2 = {pairs}. Подходят {', '.join(f'({i}, {j})' for i,j in fav)}. Вероятность равна {val(F(len(fav),pairs))}.", f"{len(fav)}/binomial({n},2)")]
    if control:
        triangles = comb(n-1,3)
        out.append(task(f"Из {n} различных точек на окружности одну отметили красным. Сколько треугольников с вершинами в данных точках не имеют красной вершины? Объясните, почему любая тройка остальных точек подходит.",
                        triangles, f"Любая прямая пересекает окружность не более чем в двух точках. Поэтому любая тройка из оставшихся {n-1} точек даёт треугольник. Порядок вершин не важен. Получаем {n-1} · {n-2} · {n-3} : 6 = {triangles}.", f"binomial({n}-1,3)"))
    return out


def geometric(v, control):
    start = 2+v+4*control
    end = start+14+3*v+5*control
    left, right = start+2, start+8+v
    width, height = 9+v+3*control, 6+control
    strip = 2+control
    minimum = 1+control
    duration = (16 if control else 11)+2*v
    wait = 5+v+2*control
    angle = 45+30*v+15*control
    out = [
        task(f"Число x выбирают равномерно на отрезке [{start}; {end}]. Какова вероятность, что x окажется вне отрезка [{left}; {right}]?",
             1-F(right-left,end-start), f"Длина всего отрезка равна {end-start}. Исключаем часть длиной {right} − {left} = {right-left}. Получаем вероятность {end-start-right+left}/{end-start} = {val(1-F(right-left,end-start))}.", f"1-({right}-{left})/({end}-{start})"),
        task(f"На листе размером {width} см на {height} см вдоль двух противоположных сторон длиной {height} см закрасили по полосе шириной {strip} см. Найдите вероятность, что равномерно выбранная на листе точка попадёт на краску.",
             F(2*strip,width), f"Полосы не пересекаются, их суммарная ширина {2*strip} см. Делим площадь полос {2*strip*height} см² на площадь листа {width*height} см² и получаем {val(F(2*strip,width))}.", f"2*{strip}*{height}/({width}*{height})"),
        task(f"Время ожидания трамвая равномерно распределено от {minimum} до {duration} мин. Какова вероятность ждать дольше {wait} мин?",
             F(duration-wait,duration-minimum), f"Нужен отрезок длиной {duration} − {wait} = {duration-wait} мин из общего промежутка в {duration-minimum} мин. Получаем {val(F(duration-wait,duration-minimum))}.", f"({duration}-{wait})/({duration}-{minimum})"),
        task(f"На окружности отметили две непересекающиеся дуги по {angle}° каждая. Точку выбирают равномерно на окружности. Какова вероятность не попасть ни на одну дугу? Объясните роль радиуса.",
             1-F(2*angle,360), f"На оставшуюся часть приходится 360° − 2 · {angle}° = {360-2*angle}°. Длины всех дуг пропорциональны радиусу, поэтому он сокращается. Вероятность равна {val(1-F(2*angle,360))}.", f"1-2*{angle}/360")]
    if control:
        side = v+3
        out.append(task(f"В прямоугольнике {width} см на {height} см закрашен квадрат со стороной {side} см. Какова вероятность, что равномерно выбранная точка прямоугольника окажется вне квадрата? Объясните, влияет ли положение квадрата внутри листа.",
                        1-F(side**2,width*height), f"Незакрашенная площадь равна {width} · {height} − {side}² = {width*height-side**2} см². Её доля равна {val(1-F(side**2,width*height))}. При перемещении квадрата внутри прямоугольника площади не меняются.", f"1-{side}**2/({width}*{height})"))
    return out


def build():
    return [
        pack("statistics", "Данные, среднее, медиана и размах", "пункты 1–3, 10–12; приложение, 7 класс", None, statistics),
        pack("elementary", "Равновозможные исходы и простая вероятность", "пункты 20–23, 26–31; приложение, 8 класс", "§ 1–2", elementary),
        pack("events", "Объединение и пересечение событий", "пункты 32–36; приложение, 8 класс", "§ 4–5", events),
        pack("independence", "Независимые события", "пункт 38; приложение, 8 класс", "§ 6: независимость и умножение вероятностей", independent),
        pack("conditional", "Условная вероятность: простой выбор", None, "§ 6; задачи к главе III на стр. 215–216", conditional),
        pack("binomial", "Испытания Бернулли: два и три испытания", "пункты 47–49, 52; приложение, 9 класс", "§ 17–18", binomial),
        pack("random-variable", "Случайная величина: ожидание и дисперсия", "пункты 50–53, 56; приложение, 9 класс", "§ 7–9", random_variable),
        pack("success-moments", "Число успехов: ожидание и дисперсия", "пункты 54, 58–59; приложение, 9 класс", "§ 19", success_moments),
        pack("frequency", "Относительная частота события", "пункты 21, 23; теория вероятностей, 8 класс (от авторов, стр. 4)", "§ 3. Близость частоты и вероятности", frequency),
        pack("data-variance", "Отклонения и дисперсия набора данных", "пункты 13–14; приложение, 7 класс: самостоятельная 4, стр. 229", None, data_variance),
        pack("counting-product", "Комбинаторное правило умножения", "пункт 39; элементы комбинаторики, 8 класс (от авторов, стр. 4)", "§ 14. Основные сведения", counting_product),
        pack("permutations", "Перестановки и факториал", "пункты 40–41; приложение, 8 класс: самостоятельная 4, стр. 232", "§ 15. Число перестановок. Факториал", permutations),
        pack("combinations", "Сочетания: выбор пары или тройки", "пункты 42–43; приложение, 8 класс: самостоятельная 5, стр. 233", "§ 16. Число сочетаний", combinations),
        pack("geometric", "Геометрическая вероятность: длины и площади", "пункты 44–46; приложение, 9 класс: самостоятельная 1, стр. 234", None, geometric),
    ]


if __name__ == "__main__":
    import json
    print(json.dumps(build(), ensure_ascii=False, indent=2))
