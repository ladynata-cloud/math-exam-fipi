"""Original basic probability/statistics packs, aligned to open MCNMO books.

The official books are source references for scope and methods, not copied tasks.
All variants use the same task structure; only small numerical data vary.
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
    k = v + (6 if control else 1)
    spread = k + 6 + 2*v
    row = [k + 4, k, k + 6, spread, k + 1, k + 5]
    data = [k + 1, k, k + 5, k + 8, k + 4, k + 3]
    center = F(sum(data), len(data))
    ordered = sorted(row)
    middle = F(median(row))
    out = [
        task(f"Посещаемость выставки за шесть дней (человек): {number_list(row)}. Найдите размах этого ряда.",
             spread-k, f"Вычитаем наименьшее значение из наибольшего: {spread} − {k} = {spread-k}.", f"{spread}-{k}"),
        task(f"Найдите среднее арифметическое чисел: {number_list(data)}.", center,
             f"Сумма равна {sum(data)}, чисел шесть. Среднее равно {sum(data)} : 6 = {val(center)}.", f"({'+'.join(map(str, data))})/6"),
        task(f"Найдите медиану набора: {number_list(row)}.", middle,
             f"Упорядочим: {number_list(ordered)}. Медиана равна ({ordered[2]} + {ordered[3]}) : 2 = {val(middle)}.", f"({ordered[2]}+{ordered[3]})/2")]
    if control:
        out.append(task(f"В первой группе 12 человек, средний балл — {k+6}. Во второй группе 18 человек, средний балл — {k+1}. Найдите средний балл всех участников.",
                        k+3, f"Сумма баллов равна 12 · {k+6} + 18 · {k+1} = {30*(k+3)}. Делим на 30 и получаем {k+3}.", f"(12*{k+6}+18*{k+1})/(12+18)"))
        out.append(task(f"В упорядоченном ряду {k}; {k+2}; x; {k+9}; {k+10}; {k+13} медиана равна {k+7}. Найдите x и проверьте порядок чисел.",
                        k+5, f"Для двух центральных чисел имеем (x + {k+9}) : 2 = {k+7}. Поэтому x = {k+5}. Порядок верен: {k+2} < {k+5} < {k+9}.", f"2*{k+7}-{k+9}"))
    else:
        out.append(task(f"Среднее арифметическое пяти чисел равно {k+4}. Известны четыре числа: {number_list(row[:4])}. Найдите пятое.",
                        5*(k+4)-sum(row[:4]), f"Сумма пяти чисел равна 5 · {k+4} = {5*(k+4)}. Пятое число равно {5*(k+4)} − {sum(row[:4])} = {5*(k+4)-sum(row[:4])}.", f"5*{k+4}-({'+'.join(map(str,row[:4]))})"))
    return out


def elementary(v, control):
    red, blue = v + (6 if control else 2), 2*v + 3
    total = red + blue
    n = (32 if control else 20) + 3*v
    d = v + 3
    threshold = v + (8 if control else 4)
    choices = list(range(d, n+1, d))
    squares = [i*i for i in range(1, 8) if i*i <= n]
    fav = [(i, j) for i in range(1,7) for j in range(1,7) if i+j == threshold]
    out = [
        task(f"Из {red} красных и {blue} синих фишек наугад берут одну. Какова вероятность того, что она красная?", F(red,total),
             f"Из {total} фишек подходят {red}. Вероятность равна {val(F(red,total))}.", f"{red}/({red}+{blue})"),
        task(f"Наугад выбирают одно из натуральных чисел от 1 до {n}. Найдите вероятность того, что оно делится на {d}.", F(len(choices),n),
             f"Подходят числа {number_list(choices)}. Вероятность равна {val(F(len(choices),n))}.", f"floor({n}/{d})/{n}"),
        task(f"Билеты пронумерованы от 1 до {n}. Какова вероятность, что номер случайно выбранного билета не является квадратом целого числа?", 1-F(len(squares),n),
             f"Исключаем квадраты {number_list(squares)}. Вероятность равна ({n} − {len(squares)}) : {n} = {val(1-F(len(squares),n))}.", f"1-floor(sqrt({n}))/{n}"),
        task(f"Дважды бросают правильную игральную кость. Найдите вероятность того, что сумма очков равна {threshold}.", F(len(fav),36),
             f"Из 36 равновозможных пар подходят {', '.join(f'({i}, {j})' for i,j in fav)}. Вероятность равна {val(F(len(fav),36))}.", f"(6-Abs(7-{threshold}))/36")]
    if control:
        out.append(task(f"В коробке есть белые и чёрные шары. Белых шаров {d}. Вероятность наугад вынуть чёрный шар равна {val(F(d+2,2*d+2))}. Сколько чёрных шаров в коробке?", d+2,
                        f"Вероятность вынуть белый шар равна {val(F(d,2*d+2))}. Всего шаров {d} : {val(F(d,2*d+2))} = {2*d+2}. Чёрных шаров {2*d+2} − {d} = {d+2}.", f"{d}/(1-{expr(F(d+2,2*d+2))})-{d}"))
    return out


def events(v, control):
    both = v + (7 if control else 3)
    a, b = 2*both + 2, both + 6
    n = 2*both + 16
    p, q = F(v+5,10), F(2,5)
    overlap = F(3,10) if control else F(1,5)
    d = [3, 5, 7, 9][v]
    end = 48 if control else 30
    multiples = [x for x in range(1,end+1) if x % 2 == 0 or x % d == 0]
    out = [
        task(f"P(A) = {val(p)}, P(B) = {val(q)}, P(A и B) = {val(overlap)}. Найдите вероятность того, что произойдёт хотя бы одно событие.", p+q-overlap,
             f"Из суммы вероятностей вычитаем вероятность пересечения: {val(p)} + {val(q)} − {val(overlap)} = {val(p+q-overlap)}.", f"{expr(p)}+{expr(q)}-{expr(overlap)}"),
        task(f"Из {n} учеников класса {a} ходят в хор, {b} — в студию танца, {both} — в оба кружка. Какова вероятность, что случайно выбранный ученик ходит только в хор?", F(a-both,n),
             f"Из числа хористов исключаем тех, кто ещё и танцует. Получаем ({a} − {both}) : {n} = {val(F(a-both,n))}.", f"({a}-{both})/{n}"),
        task(f"Наугад выбирают натуральное число от 1 до {end}. Найдите вероятность того, что оно делится на 2 или на {d}.", F(len(multiples),end),
             f"Чётных чисел {end//2}, кратных {d} — {end//d}. Исключаем повторно учтённые числа, кратные {2*d}. Получаем {end//2} + {end//d} − {end//(2*d)} = {len(multiples)}. Вероятность равна {val(F(len(multiples),end))}.", f"({end//2}+floor({end}/{d})-floor({end}/lcm(2,{d})))/{end}"),
        task(f"Из 40 туристов {a+4} были в Казани, {b+5} — в Уфе, {both+1} — в обоих городах. Найдите вероятность, что случайный турист из этой группы не был ни в одном из этих городов.", 1-F(a+b+8-both,40),
             f"Число побывавших хотя бы в одном городе равно {a+4} + {b+5} − {both+1} = {a+b+8-both}. Искомая вероятность равна 1 − {val(F(a+b+8-both,40))} = {val(1-F(a+b+8-both,40))}.", f"1-({a+4}+{b+5}-{both+1})/40")]
    if control:
        out.append(task(f"Из 32 ребят {a} играют в шахматы, {b} — в шашки, {32-a-b+both} не играют ни в одну из этих игр. Какова вероятность, что случайно выбранный ребёнок играет ровно в одну игру?", F(a+b-2*both,32),
                        f"Число играющих хотя бы в одну игру равно {a+b-both}, в обе — {a} + {b} − {a+b-both} = {both}. Искомая вероятность равна ({a+b-both} − {both}) : 32 = {val(F(a+b-2*both,32))}.", f"(2*(32-{32-a-b+both})-{a}-{b})/32"))
    return out


def independent(v, control):
    p = F(v+1, 5)
    q = F(2+v, 6 if control else 7)
    r = F(v+2,8 if control else 10)
    out = [
        task(f"События A и B независимы. P(A) = {val(p)}, P(B) = {val(q)}. Найдите вероятность того, что произойдут оба события.", p*q,
             f"Умножаем вероятности: {val(p)} · {val(q)} = {val(p*q)}.", f"{expr(p)}*{expr(q)}"),
        task(f"Два стрелка стреляют независимо по одному разу. Вероятности попадания равны {val(p)} и {val(r)}. Какова вероятность двух промахов?", (1-p)*(1-r),
             f"Вероятности промахов равны {val(1-p)} и {val(1-r)}. Их произведение равно {val((1-p)*(1-r))}.", f"(1-{expr(p)})*(1-{expr(r)})"),
        task(f"Два датчика работают независимо. При пожаре они срабатывают с вероятностями {val(q)} и {val(r)}. Какова вероятность, что при пожаре сработает хотя бы один датчик?", 1-(1-q)*(1-r),
             f"Вычитаем из 1 вероятность двух отказов: 1 − (1 − {val(q)}) · (1 − {val(r)}) = {val(1-(1-q)*(1-r))}.", f"1-(1-{expr(q)})*(1-{expr(r)})"),
        task(f"События A и B независимы. P(A) = {val(p)}, P(A и B) = {val(p*r)}. Найдите вероятность того, что B не произойдёт.", 1-r,
             f"P(B) = {val(p*r)} : {val(p)} = {val(r)}. Вероятность противоположного события равна 1 − {val(r)} = {val(1-r)}.", f"1-{expr(p*r)}/{expr(p)}")]
    if control:
        out.append(task(f"Два станка работают независимо. Вероятности поломки за смену равны {val(p)} и {val(q)}. Найдите вероятность того, что за смену сломается ровно один станок.", p*(1-q)+(1-p)*q,
                        f"Сложим вероятности двух несовместных случаев: {val(p)} · {val(1-q)} + {val(1-p)} · {val(q)} = {val(p*(1-q)+(1-p)*q)}.", f"{expr(p)}*(1-{expr(q)})+(1-{expr(p)})*{expr(q)}"))
    return out


def conditional(v, control):
    boys = 8 + v + (3 if control else 0)
    chess = 3 + v + (1 if control else 0)
    total_club = chess + 2*v + 2
    p_b = F(3+v, 12 if control else 10)
    intersection = p_b * F(v+1, 5)
    given = F(v+1, 6 if control else 5)
    red, blue = 2*v+(7 if control else 4), v+5
    limit = v + (8 if control else 4)
    pairs = [(i, j) for i in range(1,7) for j in range(1,7) if i+j == limit]
    fav = sum(i % 2 == 0 for i, j in pairs)
    out = [
        task(f"В классе {boys} мальчиков. Из {total_club} шахматистов класса {chess} — девочки. Какова вероятность, что случайно выбранный мальчик из класса играет в шахматы?", F(total_club-chess,boys),
             f"Из {boys} мальчиков в шахматы играют {total_club} − {chess} = {total_club-chess}. Вероятность равна {val(F(total_club-chess,boys))}.", f"({total_club}-{chess})/{boys}"),
        task(f"P(B) = {val(p_b)}, P(A и B) = {val(intersection)}. Найдите вероятность события A при условии, что B произошло.", intersection/p_b,
             f"Делим вероятность пересечения на вероятность события B: {val(intersection)} : {val(p_b)} = {val(intersection/p_b)}.", f"{expr(intersection)}/{expr(p_b)}"),
        task(f"Из {red} красных и {blue} синих фишек наугад берут две подряд без возвращения. Найдите вероятность того, что первая фишка синяя, а вторая красная.", F(blue,red+blue)*F(red,red+blue-1),
             f"После синей фишки остаётся {red} красных из {red+blue-1}. Искомая вероятность равна {blue}/{red+blue} · {red}/{red+blue-1} = {val(F(blue,red+blue)*F(red,red+blue-1))}.", f"{blue}/({red}+{blue})*{red}/({red}+{blue}-1)"),
        task(f"Правильную игральную кость бросили дважды. Сумма очков равна {limit}. Найдите вероятность того, что в первый раз выпало чётное число.", F(fav,len(pairs)),
             f"Возможны равновероятные пары {', '.join(f'({i}, {j})' for i,j in pairs)}. Число пар с чётным первым числом равно {fav}. Ответ равен {val(F(fav,len(pairs)))}.", f"{fav}/{len(pairs)}")]
    if control:
        # Build a joint distribution whose two marginals are both possible.
        p_a = F(1, 2)
        out.append(task(f"P(A) = {val(p_a)}, P(B) = {val(p_b)}. Вероятность A при условии B равна {val(given)}. Найдите вероятность B при условии A.", p_b*given/p_a,
                        f"Вероятность пересечения равна {val(p_b)} · {val(given)} = {val(p_b*given)}. Делим её на P(A) и получаем {val(p_b*given/p_a)}.", f"{expr(p_b)}*{expr(given)}/{expr(p_a)}"))
    return out


def binomial(v, control):
    p = F(v+1,5)
    q = F(v+2,7 if control else 6)
    r = F(v+1,8 if control else 10)
    n = 3 if control else 2
    hit = n*p*(1-p)**(n-1)
    square = "²" if control else ""
    power = "³" if control else "²"
    out = [
        task(f"Вероятность успеха в каждом из {n} независимых испытаний равна {val(p)}. Найдите вероятность успеха во всех испытаниях.", p**n,
             f"Перемножаем вероятности успехов: ({val(p)}){power} = {val(p**n)}.", f"{expr(p)}**{n}"),
        task(f"Стрелок делает два независимых выстрела с вероятностью попадания {val(q)} при каждом выстреле. Какова вероятность двух промахов?", (1-q)**2,
             f"Вероятность промаха равна 1 − {val(q)} = {val(1-q)}. Вероятность двух промахов равна ({val(1-q)})² = {val((1-q)**2)}.", f"(1-{expr(q)})**2"),
        task(f"Вероятность отказа каждого из {n} приборов за сутки равна {val(p)}. Приборы работают независимо. Какова вероятность, что за сутки откажет ровно один прибор?", hit,
             f"Отказать может любой из {n} приборов. Вероятность равна {n} · {val(p)} · ({val(1-p)}){square} = {val(hit)}.", f"{n}*{expr(p)}*(1-{expr(p)})**{n-1}"),
        task(f"В каждой из трёх независимых партий вероятность победы Иры равна {val(r)}. Найдите вероятность того, что Ира выиграет хотя бы одну партию.", 1-(1-r)**3,
             f"Вычитаем из 1 вероятность остаться без побед: 1 − ({val(1-r)})³ = {val(1-(1-r)**3)}.", f"1-(1-{expr(r)})**3")]
    if control:
        out.append(task(f"Для допуска нужно выполнить хотя бы два из трёх нормативов. Спортсмен выполняет каждый независимо от других с вероятностью {val(q)}. Какова вероятность допуска?", 3*q*q*(1-q)+q**3,
                        f"Подходят два или три успеха. Вероятность равна 3 · ({val(q)})² · {val(1-q)} + ({val(q)})³ = {val(3*q*q*(1-q)+q**3)}.", f"3*{expr(q)}**2*(1-{expr(q)})+{expr(q)}**3"))
    return out


def random_variable(v, control):
    lo = v + (3 if control else 1)
    hi = lo + 5
    p = F(v+1,5)
    q = 1-p
    mu = lo*p+hi*q
    variance = (lo-mu)**2*p+(hi-mu)**2*q
    a, b = F(v+1,10), F(3 if control else 2,10)
    rest = 1-a-b
    cost = 3 if control else 2
    stem = f"Случайная величина X принимает значения {lo} и {hi} с вероятностями {val(p)} и {val(q)} соответственно. "
    out = [
        task(f"Для случайной величины Y возможны только значения 0, 1 и 2. P(Y = 0) = {val(a)}, P(Y = 1) = {val(b)}. Найдите P(Y = 2).", rest,
             f"Сумма вероятностей равна 1. Поэтому P(Y = 2) = 1 − {val(a)} − {val(b)} = {val(rest)}.", f"1-{expr(a)}-{expr(b)}"),
        task(stem + "Найдите математическое ожидание X.", mu,
             f"E(X) = {lo} · {val(p)} + {hi} · {val(q)} = {val(mu)}.", f"{lo}*{expr(p)}+{hi}*{expr(q)}"),
        task(f"Игра стоит {cost} жетона. С вероятностью {val(a)} игрок получает 10 жетонов, иначе ничего не получает. Найдите математическое ожидание чистого выигрыша за игру с учётом платы.", 10*a-cost,
             f"Ожидаемая выплата равна 10 · {val(a)} = {val(10*a)}. Вычтем стоимость игры и получим {val(10*a-cost)}.", f"10*{expr(a)}-{cost}"),
        task(stem + "Найдите дисперсию X.", variance,
             f"E(X) = {val(mu)}. D(X) = ({lo} − {val(mu)})² · {val(p)} + ({hi} − {val(mu)})² · {val(q)} = {val(variance)}.", f"{lo}**2*{expr(p)}+{hi}**2*{expr(q)}-({lo}*{expr(p)}+{hi}*{expr(q)})**2")]
    if control:
        mean = 2*b + 4*rest
        var = 4*b+16*rest-mean**2
        out.append(task(f"Случайная величина Z принимает только значения 0, 2 и 4. Известно, что P(Z = 0) = {val(a)} и P(Z = 2) = {val(b)}. Найдите дисперсию Z.", var,
                        f"P(Z = 4) = {val(rest)}. E(Z) = 2 · {val(b)} + 4 · {val(rest)} = {val(mean)}. D(Z) = 4 · {val(b)} + 16 · {val(rest)} − ({val(mean)})² = {val(var)}.", f"4*{expr(b)}+16*{expr(rest)}-(2*{expr(b)}+4*{expr(rest)})**2"))
    return out


def success_moments(v, control):
    p = F(v+1,5)
    n = 15 if control else 10
    mean, variance = n*p, n*p*(1-p)
    m = 5*(v+(3 if control else 2))
    rate = F(v+(6 if control else 2),10)
    out = [
        task(f"При каждом из {n} независимых выстрелов вероятность попадания равна {val(p)}. Найдите математическое ожидание числа попаданий.", mean,
             f"E(X) = n · p = {n} · {val(p)} = {val(mean)}.", f"{n}*{expr(p)}"),
        task(f"В серии из 20 независимых опытов вероятность успеха постоянна. Математическое ожидание числа успехов равно {val(20*rate)}. Чему равна вероятность неудачи в одном опыте?", 1-rate,
             f"Вероятность успеха равна {val(20*rate)} : 20 = {val(rate)}. Вероятность неудачи равна 1 − {val(rate)} = {val(1-rate)}.", f"1-{expr(20*rate)}/20"),
        task(f"Проводят {n} независимых испытаний с вероятностью успеха {val(p)} в каждом. Найдите дисперсию числа успехов.", variance,
             f"D(X) = n · p · (1 − p) = {n} · {val(p)} · {val(1-p)} = {val(variance)}.", f"{n}*{expr(p)}*(1-{expr(p)})"),
        task(f"Игрок провёл {m} независимых партий с вероятностью победы {val(p)} в каждой. За победу он получает 2 очка, иначе теряет 1. Найдите математическое ожидание суммы очков.", m*(3*p-1),
             f"При X победах сумма очков равна 2X − ({m} − X) = 3X − {m}. Её ожидание равно 3 · {m} · {val(p)} − {m} = {val(m*(3*p-1))}.", f"2*{m}*{expr(p)}-{m}*(1-{expr(p)})")]
    if control:
        expected = 20*p
        disp = expected*(1-p)
        out.append(task(f"В серии независимых испытаний вероятность успеха постоянна. Математическое ожидание числа успехов равно {val(expected)}, дисперсия равна {val(disp)}. Сколько было испытаний?", 20,
                        f"Из D(X) : E(X) = 1 − p получаем p = 1 − {val(disp)} : {val(expected)} = {val(p)}. Тогда n = {val(expected)} : {val(p)} = 20.", f"{expr(expected)}/(1-{expr(disp)}/{expr(expected)})"))
    return out


def times(n):
    return "раза" if 2 <= n % 10 <= 4 and not 12 <= n % 100 <= 14 else "раз"


def frequency(v, control):
    total = 80 if control else 25
    hits = 33 + 4*v if control else 8 + 3*v
    rate = [F(3, 8), F(5, 12), F(7, 16), F(5, 8)][v]
    samples = 144 if control else 48
    surveyed = 120 if control else 50
    chosen = 36 + 6*v if control else 18 + 2*v
    n1, n2 = (35, 65) if control else (15, 25)
    h1, h2 = (2*v+9, v+19) if control else (v+3, 2*v+9)
    out = [
        task(f"В серии из {total} бросков монеты орёл выпал {hits} {times(hits)}. Найдите относительную частоту выпадения орла.", F(hits, total),
             f"Делим число появлений орла на число бросков: {hits}/{total} = {val(F(hits,total))}.", f"{hits}/{total}"),
        task(f"Число опытов равно {samples}. Относительная частота события A равна {val(rate)}. Сколько раз произошло событие A?", samples*rate,
             f"Умножим число опытов на относительную частоту: {samples} · {val(rate)} = {val(samples*rate)}.", f"{samples}*{expr(rate)}"),
        task(f"Из {surveyed} опрошенных школьников {chosen} выбрали шахматы. Выразите долю выбравших шахматы в процентах.", F(chosen*100, surveyed),
             f"Доля равна {chosen}/{surveyed}. В процентах получаем {chosen}/{surveyed} · 100% = {val(F(chosen*100,surveyed))}%.", f"{chosen}*100/{surveyed}"),
        task(f"В первой серии из {n1} опытов событие A произошло {h1} {times(h1)}, во второй серии из {n2} опытов — {h2} {times(h2)}. Найдите относительную частоту A по двум сериям вместе.", F(h1+h2, n1+n2),
             f"Складываем числа появлений события и делим на общее число опытов: ({h1} + {h2}) : ({n1} + {n2}) = {val(F(h1+h2,n1+n2))}.", f"({h1}+{h2})/({n1}+{n2})")]
    out[2]['a'] += '%'
    if control:
        throws = 60 + 10*v
        misses = [17,24,27,28][v]
        freq = F(throws-misses,throws)
        higher = freq > F(2,3)
        out.append(task(f"За {throws} бросков баскетболист промахнулся {misses} {times(misses)}. Найдите относительную частоту попаданий. Верно ли, что она больше двух третей? Обоснуйте ответ.", freq,
                        f"Попаданий было {throws} − {misses} = {throws-misses}. Частота равна {val(freq)}. Сравним дроби: 3 · {throws-misses} {'>' if higher else '<'} 2 · {throws}, поэтому утверждение {'верно' if higher else 'неверно'}.", f"({throws}-{misses})/{throws}"))
        out[-1]['a'] += ', да.' if higher else ', нет.'
    return out


def variance_question(prompt, values):
    mean = F(sum(values), len(values))
    dev = [F(x)-mean for x in values]
    squares = [d*d for d in dev]
    var = sum(squares)/len(values)
    calc = '+'.join(f'({x}-{expr(mean)})**2' for x in values)
    offsets = number_list([val(d).replace('-', '−') for d in dev])
    return task(f"{prompt}: {number_list(values)}.", var,
                f"Среднее равно {val(mean)}. Отклонения: {offsets}. Сумма квадратов отклонений равна {val(sum(squares))}. Дисперсия равна {val(sum(squares))} : {len(values)} = {val(var)}.", f"({calc})/{len(values)}")


def data_variance(v, control):
    k = v + (9 if control else 4)
    delta = 2+v
    data = [k-1, k+1, k-2, k+3, k, k+2]
    score = k-delta+1
    spread = [k+delta, k, k-delta, k+1, k-1]
    other = [k-3, k+1, k+2, k+1, k, k-1] if control else [k-2, k+2, k, k]
    out = [
        task(f"Найдите среднее арифметическое набора: {number_list(data)}.", F(sum(data),6),
             f"Сумма равна {sum(data)}, чисел шесть. Среднее равно {sum(data)} : 6 = {val(F(sum(data),6))}.", f"({'+'.join(map(str,data))})/6"),
        task(f"Среднее набора равно {k}. Найдите отклонение числа {score} от среднего. Объясните знак отклонения.", score-k,
             f"Из числа вычитаем среднее: {score} − {k} = −{k-score}. Знак минус показывает, что число меньше среднего.", f"{score}-{k}"),
        variance_question("Найдите дисперсию набора", spread),
        variance_question("Найдите дисперсию числа заказов по дням", other)]
    if control:
        shifted = [x+7 for x in spread]
        out.append(variance_question("Сравните этот ряд с рядом в задании № 3. Найдите дисперсию нового ряда без повторного вычисления всех отклонений", shifted))
        out[-1]['solution'] = f"Каждое значение увеличилось на 7. Среднее тоже выросло на 7, поэтому отклонения и их квадраты прежние. Дисперсия та же, что в задании № 3, и равна {out[2]['a']}."
    return out


def counting_product(v, control):
    n = (6 if control else 3) + v
    other = 4 if control else 2
    digits = ', '.join(str(x) for x in range(0, n)) if control else ', '.join(str(x) for x in range(1, n+1))
    menus = [other, n, 3, 2] if control else [other, n, 2]
    options = f"супов — {other}, вторых блюд — {n}, " + ("салатов — 3, " if control else "") + "напитков — 2"
    count = n*other*(6 if control else 2)
    note = " Код может начинаться с нуля." if control else ""
    out = [
        task(f"Цветов футболок в магазине — {n}, цветов кепок — {other}. Сколько сочетаний цветов можно получить, выбирая футболку и кепку?", n*other,
             f"Для каждого цвета футболки имеется {other} варианта цвета кепки. По правилу умножения получаем {n} · {other} = {n*other}.", f"{n}*{other}"),
        task(f"В меню {options}. Сколько обедов можно составить, выбрав по одной позиции каждого вида?", count,
             f"Выбор на каждом шаге не ограничивает остальные шаги. Получаем {' · '.join(map(str, menus))} = {count}.", '*'.join(map(str, menus))),
        task(f"Код состоит из двух цифр из набора {digits}. Цифры могут повторяться.{note} Сколько разных кодов можно составить?", n*n,
             f"Число вариантов на каждом месте равно {n}. По правилу умножения получаем {n} · {n} = {n*n}.", f"{n}**2"),
        task(f"Код состоит из двух разных цифр из набора {digits}.{note} Сколько таких кодов? Объясните отличие от задания № 3.", n*(n-1),
             f"Первую цифру выбираем из {n} цифр. Повтор запрещён, поэтому для второй цифры остаётся на один вариант меньше. Получаем {n} · {n-1} = {n*(n-1)}.", f"{n}*({n}-1)")]
    if control:
        out.append(task(f"Из A в B ведут {n} дорог, из B в C — {other} дороги. Все дороги двусторонние. Сколько маршрутов A–B–C–B–A возможны, если обратно едут по тем же дорогам?", n*other,
                        f"Число путей до C равно {n} · {other} = {n*other}. Обратный путь определяется прямым, поэтому дополнительных вариантов не даёт.", f"{n}*{other}"))
    return out


def permutations(v, control):
    # Use each count once per variant so the amount of calculation is stable.
    start = 5 if control else 3
    a, b, c, d = [start + (v+i) % 4 for i in range(4)]
    objects = 'открыток' if control else 'книг'
    name = ['Антон', 'Борис', 'Вадим', 'Глеб'][v]
    first = f"Запишите произведением и вычислите {a}!" if control else f"Вычислите {a}!"
    ordering = "по убыванию" if control else "по возрастанию"
    out = [
        task(first, factorial(a),
             f"{a}! = {' · '.join(map(str,range(1,a+1)))} = {factorial(a)}.", '*'.join(map(str,range(1,a+1)))),
        task(f"Сколькими способами можно упорядочить набор из {b} разных {objects}?", factorial(b),
             f"На первое место можно поставить любой предмет из {b}, на второе — любой из оставшихся {b-1}. Всего {b}! = {factorial(b)}.", f"factorial({b})"),
        task(f"Группа из {c} школьников выстраивается в очередь. Среди них — {name}. Сколько порядков возможно, если {name} стоит вторым?", factorial(c-1),
             f"Второе место занято. Остальных школьников можно распределить по свободным местам {c-1}! = {factorial(c-1)} способами.", f"factorial({c}-1)"),
        task(f"Карточки с числами от 1 до {d} случайно располагают в ряд. Все порядки равновозможны. Какова вероятность, что числа будут идти {ordering}?", F(1,factorial(d)),
             f"Число порядков равно {d}! = {factorial(d)}. Подходит только один из них. Вероятность равна 1/{factorial(d)}.", f"1/factorial({d})")]
    if control:
        out.append(task(f"Среди {b} разных книг есть словарь и атлас. Все книги случайно ставят в ряд. Какова вероятность, что атлас стоит сразу справа от словаря? Все порядки равновозможны.", F(1,b),
                        f"Считаем словарь и атлас в этом порядке одним предметом. Число подходящих перестановок равно {b-1}!, всего перестановок {b}!. Вероятность равна 1/{b}.", f"factorial({b}-1)/factorial({b})"))
    return out


def combinations(v, control):
    n = (8 if control else 4) + v
    group_b = 4 if control else 2
    size = n-3 if control else n-1
    pairs = comb(n,2)
    teams = comb(n,size)
    out = [
        task(f"В турнире из {n} команд каждая пара встречается один раз. Сколько матчей состоится?", pairs,
             f"Число соперников каждой команды равно {n-1}. Каждый матч учитывается дважды. Всего {n} · {n-1} : 2 = {pairs}.", f"{n}*({n}-1)/2"),
        task(f"Из {n} школьников выбирают команду из {size} человек. Сколько разных команд можно составить?", teams,
             (f"Выберем троих, которые не войдут в команду. Порядок не важен, поэтому число способов равно {n} · {n-1} · {n-2} : 6 = {teams}." if control else f"Достаточно выбрать одного школьника, который не войдёт в команду. Таких выборов {n}."), f"binomial({n},{size})"),
        task(f"Из {n} мальчиков и {group_b} девочек выбирают пару для выступления. Сколько есть способов выбрать одного мальчика и одну девочку?", n*group_b,
             f"Выбираем по одному человеку из каждой группы. Число способов равно {n} · {group_b} = {n*group_b}. Делить на два не нужно, каждая пара учтена один раз.", f"{n}*{group_b}"),
        task(f"Из {n} карточек с номерами от 1 до {n} наугад выбирают две. Все пары равновозможны. Какова вероятность того, что сумма номеров равна 3?", F(1,pairs),
             f"Всего пар {n} · {n-1} : 2 = {pairs}. Сумму 3 дают только карточки 1 и 2. Искомая вероятность равна 1/{pairs}.", f"1/binomial({n},2)")]
    if control:
        triples = comb(n,3)
        out.append(task(f"Сколько разных треугольников можно построить, выбирая вершины из {n} точек на окружности? Обоснуйте ответ.", triples,
                        f"Прямая пересекает окружность не более чем в двух точках, поэтому подходит каждая тройка. Порядок вершин не важен. Получаем {n} · {n-1} · {n-2} : 6 = {triples}.", f"{n}*({n}-1)*({n}-2)/6"))
    return out


def geometric(v, control):
    start = 3 if control else 0
    end = start + 12 + 4*v
    left = 5 if control else 4
    right = left + (7 if control else 5)
    width, height = (9+v, 7) if control else (5+v, 4)
    strip = 3 if control else 2
    minimum = 4 if control else 0
    duration = (26 if control else 20) + 4*v
    wait = 11 if control else 5
    angle = [75,105,135,165][v] if control else [60,90,120,150][v]
    out = [
        task(f"Число x выбирают равномерно из отрезка [{start}; {end}]. Найдите вероятность того, что {left} ≤ x ≤ {right}.", F(right-left,end-start),
             f"Длина отрезка равна {end} − {start} = {end-start}, подходящей части — {right} − {left} = {right-left}. Вероятность равна {val(F(right-left,end-start))}.", f"({right}-{left})/({end}-{start})"),
        task(f"На листе {width} см на {height} см закрасили полосу шириной {strip} см вдоль стороны длиной {height} см. Точку выбирают равномерно на листе. Какова вероятность попасть в полосу?", F(strip,width),
             f"Площадь полосы равна {strip} · {height} = {strip*height} см², площадь листа — {width} · {height} = {width*height} см². Отношение площадей равно {val(F(strip,width))}.", f"({strip}*{height})/({width}*{height})"),
        task(f"Время ожидания автобуса равномерно распределено от {minimum} до {duration} минут. Какова вероятность, что пассажир будет ждать не более {wait} минут?", F(wait-minimum,duration-minimum),
             f"Делим длину подходящего промежутка на длину всего промежутка: ({wait} − {minimum}) : ({duration} − {minimum}) = {val(F(wait-minimum,duration-minimum))}.", f"({wait}-{minimum})/({duration}-{minimum})"),
        task(f"На окружности выделили дугу в {angle}°. На этой окружности равномерно выбирают точку. Какова вероятность попадания на выделенную дугу? Объясните, нужно ли знать радиус.", F(angle,360),
             f"Отношение длин равно отношению углов. Радиус сокращается, и вероятность равна {angle}/360 = {val(F(angle,360))}.", f"{angle}/360")]
    if control:
        side = v+3
        out.append(task(f"В прямоугольнике {width} см на {height} см выделен квадрат со стороной {side} см. Точку берут равномерно в прямоугольнике. Какова вероятность попасть в квадрат? Важно ли его положение?", F(side**2,width*height),
                        f"Вероятность равна отношению площадей: {side}² : ({width} · {height}) = {val(F(side**2,width*height))}. Положение квадрата не влияет на площади, а значит, и на вероятность.", f"{side}**2/({width}*{height})"))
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
