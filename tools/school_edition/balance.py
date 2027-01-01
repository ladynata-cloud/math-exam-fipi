"""Parallel forms: independent quantities and explicit evidence for yes/no tasks.

The base bank and the first school edition remain reproducible. These changes
run after the subject editors. Do not make a categorical answer 'unique' by
numbering variants: ask for an actual calculation or a mathematical witness.
"""
from fractions import Fraction as F
from decimal import Decimal
import re


def item(question, answer, solution, points=2, expr=None, result=None):
    check = {'kind': 'manual', 'reason': solution} if expr is None else {
        'kind': 'expression', 'expr': expr, 'expected': str(result if result is not None else answer)}
    return dict(q=question, a=str(answer), solution=solution, points=points, check=check)


def extra(t, request, answer, how):
    """A short second part of a proof or classification question."""
    t['q'] += ' ' + request
    t['a'] = t['a'].rstrip('.') + '. ' + answer.replace('-', '−')
    t['solution'] += ' ' + how
    if t['check']['kind'] == 'manual':
        t['check']['reason'] = t['solution']


def fmt(n):
    return format(Decimal(n.numerator) / Decimal(n.denominator), 'f').replace('.', ',')


def decimals(v, j):
    # Operands are in hundredths except for A×B (thousandths). Choosing each
    # row independently avoids cancellation of a linear shift in subtraction.
    a,b,c,d,e,f,g,h,m,n,x,y,z,u,w = (
        (370,48,520,147,14,3,15,6,18,4,43,13,26,24,136),
        (460,57,730,284,13,6,18,5,28,8,54,14,28,35,124),
        (280,64,610,352,16,4,34,5,39,6,62,12,28,42,138),
        (590,36,840,279,17,3,36,8,44,8,73,23,19,53,129),
    )[j]
    def task(prompt, value, guide, points, expression):
        return item(prompt, fmt(value), guide, points, expression, value)
    def dec(n):
        return fmt(F(n,100))
    v['sr'] = [
        task(f'Вычислите {dec(a)} + {dec(b)}.', F(a+b,100),
             f'Запишем в сотых. {a} + {b} = {a+b}. Вернём запятую.', 1, f'({a}+{b})/100'),
        task(f'Вычислите {dec(c)} − {dec(d)}.', F(c-d,100),
             f'Дополним нулём справа. Занимаем единицу и десятую. В сотых {c} − {d} = {c-d}.', 1, f'({c}-{d})/100'),
        task(f'Вычислите {dec(e)} · {dec(10*f)}.', F(e*f,1000),
             f'{e} · {f} = {e*f}. Отделим три цифры справа. В разряде десятых нужен ноль.', 1, f'{e}*{f}/1000'),
        task(f'Вычислите {dec(10*g)} : {h}.', F(g,10*h),
             f'Частное меньше единицы. Делим {10*g} сотых на {h}, получаем {10*g//h} сотых.', 2, f'{g}/(10*{h})'),
        task(f'Вычислите {dec(10*m)} : {dec(n)}.', F(10*m,n),
             f'Увеличим оба числа в 100 раз. {10*m} : {n} = {10*m//n}.', 2, f'{10*m}/{n}'),
        task(f'Вычислите {dec(10*x)} − {dec(10*y)} · {dec(10*z)}.', F(10*x-y*z,100),
             f'Сначала умножаем. Получим {dec(10*x)} − {dec(y*z)}. Вычитаем в сотых.', 2, f'({10*x}-{y}*{z})/100'),
        task(f'Ученик записал {dec(10*u)} + {dec(w)} = {dec(u+w)}. Объясните ошибку и исправьте сумму.',
             F(10*u+w,100), f'Ученик принял {u} десятых за {u} сотых. Складываем {10*u} и {w} сотых.', 2, f'({10*u}+{w})/100'),
    ]
    # Natural multiplier, genuine fractional length and a different second
    # operand in the division task (the quotient used to be printed next to it).
    p, mult, price, length, numerator, factor = (
        (247,3,285,42,318,63), (168,4,345,46,342,73),
        (176,4,235,54,354,69), (156,3,255,58,378,57),
    )[j]
    cost = price*length//10
    v['kr'][0] = task(f'Вычислите {dec(p)} · {mult}. Проверьте оценкой.',
        F(p*mult,100), f'{p} · {mult} = {p*mult} сотых. Произведение между {p//100*mult} и {(p//100+1)*mult}.',
        2, f'{p}*{mult}/100')
    v['kr'][1] = item(f'За ленту по {dec(price)} руб. за метр и пакет за 1,34 руб. заплатили {dec(cost+134)} руб. Сколько метров ленты купили?',
        f'{dec(10*length)} м', f'Лента стоит {dec(cost+134)} − 1,34 = {dec(cost)} руб. Длина равна {dec(cost)} : {dec(price)} = {dec(10*length)} м.',
        2, f'({cost+134}-134)/{price}', F(length,10))
    a = [53, 57, 59, 64][j]
    v['kr'][2] = task(f'Вычислите ({dec(a*10)} + 0,75) · 0,4.', F((a*10+75)*4,1000),
        f'Сначала складываем в скобках. Получим {dec(a*10+75)}. Умножаем на 4 и делим на 10.',
        2, f'({a*10}+75)*4/1000')
    v['kr'][3] = task(f'Вычислите {dec(numerator)} : 0,6 + {dec(factor*10)} · 0,3.',
        F(numerator,60)+F(factor*3,100), f'Частное {fmt(F(numerator,60))}, произведение {dec(factor*3)}. Складываем по разрядам.',
        2, f'{numerator}/60+{factor}*3/100')


def arithmetic(packs, j):
    def work(slug, k):
        return packs['arith-'+slug]['variants'][j][k]
    decimals(packs['arith-decimals']['variants'][j], j)
    for k in ['sr','kr']:
        sr = k == 'sr'
        rows = work('divisibility', k)
        age = int(re.search(r'\d{4}',rows[0]['q'])[0])
        digit_sum = sum(map(int,str(age)))
        extra(rows[0],'Запишите сумму цифр.',f'Сумма цифр {digit_sum}.',
              'Складываем все четыре цифры.')
        first = re.search(r'\d\d',rows[3]['q'])[0]
        numbers = [int(f'{first}{d}5') for d in range(10) if int(f'{first}{d}5')%3==0]
        extra(rows[3],'Выпишите получившиеся числа.',', '.join(map(str,numbers))+'.',
              'Подставляем найденные цифры на место звёздочки.')
        logic = work('statements-negation', k)[0]
        value = int(re.search(r'\d+',logic['q'])[0])
        extra(logic,'Укажите остатки при делении на 5 и на 3.',f'Остатки {value%5} и {value%3}.',
              'Для истинности достаточно одного нулевого остатка.')
        coord = work('coordinates-plane',k)[2]
        extra(coord,'Найдите OA.',f'OA = {j+2}.','Расстояние до начала координат равно модулю абсциссы A.')
        tri = work('triangle-types',k)
        sides = list(map(int,re.findall(r'\d+',tri[0]['q'])))
        extra(tri[0],'Вычислите периметр.',f'{sum(sides)} см.','Периметр равен сумме всех трёх сторон.')
        angle = int(re.search(r'\d+',tri[2]['q'])[0])
        extra(tri[2],'Найдите сумму двух других углов.', f'{180-angle}°.',f'Вычтем {angle}° из 180°.')
        # Each difference borrows across both zero columns. Keep the same
        # number of borrowed places, without making the answers consecutive.
        x,y = ([(11004,2283),(12006,3452),(12007,3564),(13008,4673)] if sr else
               [(14005,2763),(17008,4935),(15007,3672),(16009,5844)])[j]
        work('add-subtract', k)[1] = item(
            f'Найдите разность {x} и {y}. Проверьте сложением.',x-y,
            f'{x} − {y} = {x-y}. Проверка {x-y} + {y} = {x}.',1 if sr else 2,f'{x}-{y}')
    # Every numerator requires the same common denominator, without a
    # cancellable pair of opposite tenths.
    a = (3,6,8,9)[j]
    value = F(a,10)+F(3,4)-F(7,10)
    work('fraction-add-subtract','kr')[3] = item(f'Вычислите ({a}/10 + 3/4) − 7/10.',value,
        f'Запишем в двадцатых. Числитель равен {2*a} + 15 − 14 = {2*a+1}.',2,f'{a}/10+3/4-7/10')
    b,r = [(37,11),(43,17),(39,15),(41,13)][j]
    load = b*18+r
    work('multiply-divide','kr')[4] = item(
        f'Нужно перевезти {b} партий по 18 кг и ещё {r} кг. За рейс можно перевезти до 36 кг. Груз делим. Сколько рейсов нужно как минимум?',
        load//36+1, f'Всего {load} кг. После {load//36} полных рейсов останется {load%36} кг. Нужен ещё один рейс.',
        2,f'({b}*18+{r}+35)//36')
    rows=work('tables-diagrams','kr')
    a,b,c = [(7,8,16),(8,7,14),(9,6,17),(10,5,18)][j]
    rows[0]=item(f'Билеты по сеансам. Утро — {a}, день — {b}, вечер — {c}. На сколько максимум больше минимума?',
                 c-min(a,b),f'Больше всего вечером. Минимум {min(a,b)}. Вычитаем {min(a,b)} из {c}.',
                 2,f'{c}-{min(a,b)}')
    a,b = [(7,8),(8,6),(9,7),(6,9)][j]
    rows[3]=item(f'Столбец высотой {a} клеток обозначает {a*a} {"книгу" if a==9 else ("книги" if a==8 else "книг")}. Сколько книг обозначает столбец высотой {b} клеток?',
        f'{a*b} {"книги" if a*b in (63,54) else "книг"}.', f'Одна клетка обозначает {a*a} : {a} = {a} книг. Во втором столбце {a} · {b} = {a*b}.',
        2,f'{a*a}/{a}*{b}',a*b)
    rhs = [29,32,33,36][j]
    extra(work('variables-quantifiers','kr')[0], 'Чему должно равняться 4x?',f'4x = {rhs}.',
          'Вычтем свободный член из обеих частей.')

    # Paired positions use the same intermediate structure. For example, a
    # division ending in five tenths never alternates with an exact integer.
    for k in ('sr','kr'):
        sr = k == 'sr'
        x,y = ([(2358,3984),(2439,3983),(2678,3987),(2258,3986)] if sr else
               [(3648,3975),(3279,3973),(3468,3974),(3529,3976)])[j]
        work('add-subtract',k)[0] = item(
            f'Вычислите сумму {x} и {y}, заменив второе слагаемое круглым числом.',x+y,
            f'Заменим {y} на 4000. Затем вычтем {4000-y}. Получим {x+4000} − {4000-y} = {x+y}.',
            1 if sr else 2, f'{x}+{y}')
        signed = work('signed-multiply-divide',k)
        # A negative divisor and a negative multiplier in SR, a positive
        # multiplier in KR. Choose only non-cancelling input fractions.
        a = ([9,11,13,17] if sr else [19,23,27,29])[j]
        factor = -9 if sr else 9
        result = F(a,14) / F(-3,7) * F(factor,5)
        signed[2] = item(f'Вычислите ({a}/14) : (−3/7) · ({"−" if sr else ""}9/5).',
            str(result).replace('-','−'),f'Умножим {a}/14 на −7/3 и на {"−" if sr else ""}9/5. Сократим дробь.',
            2,f'({a}/14)/(-3/7)*({factor}/5)',result)
        n = ([7,9,13,11] if sr else [17,15,21,19])[j]
        signed[3] = item(f'Вычислите −{n} · 1,5 − {3*n} : (−0,6).',fmt(F(7*n,2)),
            f'Произведение равно −{fmt(F(3*n,2))}, частное равно −{5*n}. Вычитание отрицательного числа заменяем сложением.',
            2,f'-{n}*3/2-{3*n}/(-6/10)',F(7*n,2))
    n = [74,86,98,82][j]
    work('signed-multiply-divide','sr')[1] = item(
        f'Вычислите (−{fmt(F(n,10))}) : 0,4.', '−'+fmt(F(n,4)),
        f'Умножим делимое и делитель на 10. Делим {n} на 4, ставим перед частным минус.',
        1,f'-{n}/4',F(-n,4))
    n = [9,11,10,17][j]
    work('signed-add-subtract','sr')[2] = item(f'Вычислите −{n}/15 + 7/10 − 1/6.',
        str(F(8-n,15)).replace('-','−'), f'Общий знаменатель 30. Числитель −{2*n} + 21 − 5 = {16-2*n}. Сократим дробь.',
        2,f'-{n}/15+7/10-1/6',F(8-n,15))
    n = [5,8,6,13][j]
    work('complex-fractions','sr')[1] = item(f'Вычислите {n} : (2 − 1/4).',F(4*n,7),
        f'В скобках 7/4. Умножим {n} на обратную дробь 4/7.',1,f'{n}/(2-1/4)')
    n = [9,14,11,12][j]
    work('complex-fractions','kr')[3] = item(f'Вычислите ({n}/5 − 1/10) : (1/2 + 1/3).',F(3*(2*n-1),25),
        f'В первой скобке {2*n-1}/10, во второй — 5/6. Умножим первую дробь на 6/5 и сократим.',
        2,f'({n}/5-1/10)/(1/2+1/3)')


def algebra(packs, j):
    def work(slug, k):
        return packs['alg-'+slug]['variants'][j][k]

    # Use a half-integral root in every version, including the test.
    for k in ('sr','kr'):
        a = ([11,17,13,19] if k=='sr' else [15,21,23,25])[j]
        root = F(5*a+6, 2)
        t = item(f'Решите уравнение (x − {a})/3 = (x + 2)/5.', f'x = {root}.',
            f'Умножим обе части на 15. Получим 5x − {5*a} = 3x + 6. Отсюда 2x = {5*a+6}, x = {root}.')
        t['check'] = dict(kind='equation', lhs=f'(x-{a})/3', rhs='(x+2)/5', roots=[str(root)])
        work('linear',k)[3] = t

    # When the answer is a property shared by several variants, retain it and
    # require the intermediate coefficient, intercept or extremum as evidence.
    extra(work('linear','kr')[0], 'Запишите свободный член слева после раскрытия скобок.',
          f'Слева {2*(j+3)}.',f'В скобках 2 умножается на {j+3}.')
    intercept = [-14,17,-12,15][j]
    extra(work('systems','sr')[1], 'Где вторая прямая пересекает Oy?',
          f'(0; {intercept}).','На оси Oy абсцисса равна нулю.')
    a=[14,5,12,7][j]
    extra(work('incomplete-quadratics','sr')[1], 'Вычтите правую часть из левой. Каков коэффициент при x²?',
          f'Коэффициент {a}.',f'Вычитаем коэффициенты: {a+2} − 2 = {a}.')
    b=[14,13,20,19][j]
    extra(work('incomplete-quadratics','sr')[3], 'Укажите минимум левой части.',
          f'Минимум {b*b}.', f'После упрощения получаем x² + {b*b}.')
    for k in ('sr','kr'):
        t=work('inverse-function',k)[3]
        x,y,_=map(int,re.findall(r'\d+',t['q']))
        extra(t,'Чему равно произведение координат?',f'xy = {x*y}.',f'{x} · {y} = {x*y}.')
        t=work('sqrt-function',k)[2]
        abscissa=int(re.search(r'\d+',t['q'])[0])
        extra(t,'Укажите значение функции.',f'y = {int(abscissa**0.5)}.',
              'Берём неотрицательный квадратный корень.')
    extra(work('numerical-inequalities','kr')[0], 'На какое число делим обе части?',
          f'На −{j+4}.','При делении на отрицательное число знак меняется.')
    extra(work('quadratic-inequalities','sr')[3],'Укажите абсциссу вершины.',
          f'x = {b}.', f'Вершина при x = {2*b} : 2.')
    t=work('rational-equations','sr')[3]
    t['a']=f'ОДЗ: x ≠ −{b}. '+t['a']
    coefficient=[5,-6,7,-8][j]
    extra(work('vieta','kr')[0], 'Укажите сумму корней.',f'Сумма {coefficient}.',
          'Сумма равна коэффициенту при x с обратным знаком.')
    extra(work('arithmetic-progression','kr')[3],'Найдите также a₆.',f'a₆ = {33-j}.',
          f'К первому члену прибавим 5 · 3. Получим {33-j}.')
    next_term=[60,126,117,64][j]
    extra(work('geometric-progression','kr')[1], 'Каким должен быть третий член?',
          f'Третий член {next_term}.','Второй член умножаем на отношение второго к первому.')

    # Choose distinct exponents while keeping the same number of logarithm
    # operations. No base is 1 and all arguments are strictly positive.
    for k in ['sr','kr']:
        sr=k=='sr'
        base, power = ([(2,4),(3,3),(2,5),(5,2)] if sr else
                       [(7,2),(2,6),(3,4),(4,3)])[j]
        q=work('logarithms',k)
        q[0] = item(f'Найдите log_{base}(1/{base**power}).',f'−{power}',
                    f'Знаменатель равен {base} в степени {power}. Для обратного числа меняем знак степени.',
                    1 if sr else 2,f'log(1/{base**power},{base})',-power)
        t=base**power
        q[3] = item(f'Вычислите 3log_{base}({t}) + log_{base}(1/{base**2}).',3*power-2,
                    f'Логарифмы равны {power} и −2. Имеем 3 · {power} − 2 = {3*power-2}.',
                    2, f'3*log({t},{base})+log(1/{base**2},{base})')
        unit = (11 if sr else 13)
        q=work('log-properties',k)
        q[3] = item(f'Вычислите log_{base}({base*unit}) + log_{base}({base**(power-1)}) − log_{base}({unit}).',
                    power, f'Под одним логарифмом получим {base*unit} · {base**(power-1)} : {unit} = {t}. Это {base} в степени {power}.',
                    2, f'log({base*unit},{base})+log({base**(power-1)},{base})-log({unit},{base})')
        if not sr:
            q[4]=item(f'Упростите log_{base}(x²/{t}) − 2log_{base}(x) при x > 0. Можно ли снять ограничение на x? Объясните.',
                      f'−{power}. Нет.',f'При x > 0 получим log_{base}(1/{t}) = −{power}. Логарифм самого x требует x > 0.')
    angle, alpha, beta, sign = [(75,45,30,1),(15,45,-30,1),(-75,45,30,-1),(-15,45,-30,-1)][j]
    operator='+' if beta>0 else '−'
    value=('−' if sign<0 else '')+f'(√6 {operator} √2)/4'
    work('trig-addition','kr')[4] = item(
        f'Вычислите точно sin({str(angle).replace("-", "−")}°) по формуле суммы или разности.',
        value, f'sin({alpha}° {operator} 30°) = sin 45° · cos 30° {operator} cos 45° · sin 30°. '
        + ('Используем нечётность синуса. ' if sign<0 else '')+f'Получим {value}.',
        2, f'sin({angle}*pi/180)', f'{sign}*(sqrt(6){"+" if beta>0 else "-"}sqrt(2))/4')
    a=[13,16,19,14][j]
    extra(work('trig-identities','kr')[4],'Найдите значение при x = π/3.',
          f'{F(3*a,2)}.', f'При cos x = 1/2 умножаем {a} на 3/2.')


def probability(packs,j):
    def work(slug,k):
        return packs['prob-'+slug]['variants'][j][k]
    q=work('counting-product','sr')
    digits=['0, 1, 2, 4','0, 2, 4, 6, 7, 9','0, 2, 5, 6, 8','0, 1, 3, 5, 6, 7, 9'][j]
    n=digits.count(',')+1
    for i in [2,3]:
        units=n if i==2 else n-1
        prompt='могут повторяться' if i==2 else 'должны быть разными'
        q[i]=item(f'Сколько двузначных чисел можно записать цифрами {digits}, если цифры {prompt}? Объясните.',
                  (n-1)*units,f'Первая цифра не ноль: {n-1} вариантов. Для второй остаётся {units} вариантов. Применим правило произведения.',
                  2,f'{n-1}*{units}')
    q=work('statistics','kr')
    size,first,second=[(6,33,21),(7,34,25),(8,39,24),(9,42,27)][j]
    q[3]=item(f'В первой группе {size} человек, во второй {2*size}. Средние баллы равны {first} и {second} соответственно. Найдите общий средний балл и объясните, как учли размеры групп.',
              (first+2*second)//3,f'Вторая группа вдвое больше. Общий средний балл равен ({first} + 2 · {second}) : 3.',
              2,f'({size}*{first}+{2*size}*{second})/{3*size}')
    median=[24,19,26,32][j]
    q[4]=item(f'Числа {median-9}, {median-6}, {median-3}, x, {median+6}, {median+9} идут по возрастанию. Медиана равна {median}. Найдите x и проверьте порядок.',
              median+3,f'Два средних числа в сумме дают {2*median}. Поэтому x = {2*median} − {median-3} = {median+3}. Оно между {median-3} и {median+6}.',
              2,f'2*{median}-{median-3}')
    dice=[(a,b) for a in range(1,7) for b in range(1,7)]
    for kind in ['sr','kr']:
        sr=kind=='sr'
        diff = [2,4,1,3][j]
        lim = [5,7,6,8][j]
        question = (f'при первом броске выпало на {diff} очка больше, чем при втором' if diff!=1 else
                    'при первом броске выпало на 1 очко больше, чем при втором') if sr else f'сумма очков меньше {lim}'
        count=sum((a-b==diff if sr else a+b<lim) for a,b in dice)
        work('elementary',kind)[3]=item(f'Правильную игральную кость бросили дважды независимо. Какова вероятность события «{question}»?',
            F(count,36), (f'Второй результат от 1 до {6-diff} однозначно задаёт первый.' if sr else
                         f'Для сумм от 2 до {lim-1} число пар растёт от 1 до {lim-2}.')+f' Подходят {count} из 36 пар.',
            2,f'{count}/36')
        s=[4,6,7,5][j]
        # Compare two different thresholds in SR and KR. Enumerate the ordered
        # pairs, never assume the possible sums are equally likely.
        bound=2 if sr else 3
        options=[(a,b) for a,b in dice if a+b==s]
        event='не меньше' if sr else 'меньше'
        hits=sum((b>=bound if sr else b<bound) for _,b in options)
        work('conditional',kind)[3]=item(f'Правильную игральную кость бросили дважды независимо. Сумма очков {s}. Какова вероятность, что во второй раз выпало {event} {bound} очков?',
             F(hits,len(options)),f'Второй результат от {min(b for _,b in options)} до {max(b for _,b in options)}. У каждого ровно один парный исход. Подходят {hits} из {len(options)}.',
             2,f'{hits}/{len(options)}')
        throws, miss = ([(18,3),(26,2),(30,5),(36,4)] if sr else [(21,7),(28,4),(35,5),(45,3)])[j]
        work('success-moments',kind)[0]=item(f'Игрок выполняет {throws} независимых бросков. Вероятность промаха в каждом равна 1/{miss}. Найдите ожидаемое число попаданий.',
            throws*(miss-1)//miss, f'Вероятность попадания {miss-1}/{miss}. Умножим её на {throws}.',
            1 if sr else 2, f'{throws}*(1-1/{miss})')
    p,q= [(F(1,3),F(2,9)),(F(2,3),F(1,3)),(F(1,6),F(4,9)),(F(1,2),F(4,9))][j]
    work('independence','sr')[2]=item(f'Для запуска нужны оба блока. Они ломаются независимо с вероятностями {p} и {q}. Найдите вероятность срыва запуска.',
        1-(1-p)*(1-q), f'Вероятность исправности обоих равна {1-p} · {1-q} = {(1-p)*(1-q)}. Вычитаем из единицы.',
        2,f'1-(1-{p})*(1-{q})')
    a,b,c=[(F(2,5),F(3,4),F(3,10)),(F(2,3),F(3,5),F(1,3)),
           (F(3,5),F(2,3),F(7,15)),(F(3,4),F(2,5),F(3,10))][j]
    independent = work('independence','kr')
    independent[1]['q'] = independent[1]['q'].replace('Известны ', '').replace('Независимы ли события A и B?', 'Независимы ли A и B?')
    independent[2]['q'] = independent[2]['q'].replace('выходят из строя', 'ломаются').replace('вероятность, что запуск сорвётся из-за поломки', 'вероятность срыва запуска')
    independent[4]['q'] = independent[4]['q'].replace('что результат одинаков, то есть ', 'что ')
    extra(independent[1], 'Найдите P(A без B).', f'P(A без B) = {a-c}.',
          f'Вычитаем пересечение из P(A): {a} − {c} = {a-c}.')
    p=F([2,5,3,4][j],11)
    work('binomial','sr')[2]=item(f'Команда проводит 2 игры. Исходы независимы, вероятность победы в каждой игре равна {p}. Какова вероятность ровно одной игры без победы?',
        2*p*(1-p), f'Два порядка исходов. Для каждого вероятность {p} · {1-p}. Складываем.',
        2,f'2*{p}*(1-{p})')
    p=F([2,4,5,3][j],13)
    work('binomial','kr')[4]=item(f'В трёх независимых испытаниях вероятность успеха каждый раз равна {p}. Какова вероятность, что встретятся и успех, и неудача? Обоснуйте.',
        1-p**3-(1-p)**3,f'Исключаем все успехи и все неудачи. Получим 1 − ({p})³ − ({1-p})³.',
        2,f'1-({p})**3-(1-{p})**3')
    p=F([2,3,1,6][j],15)
    q=F(1,3)
    last=1-p-q
    mean=3*last-p
    second=p+9*last
    work('random-variable','kr')[4]=item(f'Величина Z принимает только значения −1, 0 и 3. Вероятности первых двух значений равны {p} и {q}. Найдите дисперсию Z.',
        second-mean**2, f'Для 3 вероятность {last}. Среднее {mean}, среднее квадратов {second}. Вычтем из него квадрат среднего.',
        2,f'{p}+9*{last}-(3*{last}-{p})**2')


def geometry(packs,j):
    def work(slug,k):
        return packs['geo-'+slug]['variants'][j][k]

    for k in ['sr','kr']:
        sr=k=='sr'
        for t in work('neravenstvo-treugolnika',k)[:2 if sr else 1]:
            a,b,c=sorted(map(int,re.findall(r'\d+',t['q'])))
            extra(t,'Запишите сумму двух меньших длин.',f'{a+b} см.',f'{a} + {b} = {a+b}.')
        t=work('parallelnye-pryamye',k)[3]
        a=int(re.search(r'\d+',t['q'])[0])*(1 if sr else 2)
        extra(t,'Найдите угол, смежный с первым целым углом.',f'{180-a}°.',f'Вычтем {a}° из 180°.')
        q=work('skalyarnoe-proizvedenie-prostranstvo',k)
        a=(9 if sr else 13)+j
        extra(q[1],'Найдите также квадрат длины u.',f'|u|² = {a*a+2}.',f'|u|² = {a}² + 1 + 1.')
        t=q[3 if sr else 2]
        product=(a*a if j in (0,3) else -a*a) if sr else (-a if j in (0,3) else a)
        extra(t,'Укажите скалярное произведение.',f'u · v = {product}.','Складываем произведения одноимённых координат.')

    extra(work('parallelnye-pryamye','kr')[4],'Найдите величину каждой половины.',f'{16+j}°.',f'{32+2*j}° : 2 = {16+j}°.')
    angle=[37,43,52,28][j]
    extra(work('pryamougolnye-treugolniki','sr')[1], f'Если ∠A = {angle}°, найдите ∠E.',
          f'∠E = {90-angle}°.', f'∠E = 90° − {angle}°.')
    extra(work('pryamougolnye-treugolniki','kr')[4],'Найдите сумму AB и A₁C₁.', f'{34+2*j} см.',f'{19+j} + {15+j} = {34+2*j}.')
    perimeter=[33,35,37,39][j]
    extra(work('ravenstvo-treugolnikov','sr')[3],f'Если периметр ABC равен {perimeter} см, найдите DF + EF.',
          f'{perimeter-10-j} см.',f'Периметры равны. Вычтем DE из {perimeter} см.')
    extra(work('ravenstvo-treugolnikov','kr')[4],'Если BE = 12 см, найдите периметр ACD.',
          f'{28+2*j} см.', f'CD = BE. Периметр равен {13+j} + {3+j} + 12 = {28+2*j} см.')
    extra(work('ravnobedrennyy-treugolnik','kr')[4], 'При BC = 14 см найдите периметр ABC.',
          f'{50+2*j} см.', f'Удвоим {18+j} см и прибавим 14 см.')
    extra(work('ugly','kr')[4],'Чему равен угол COB?',f'{137-2*j}°.', 'Смежные углы дают 180°.')
    extra(work('ugly-treugolnika','kr')[4],'Найдите угол C.',f'{110-8*j}°.', 'Вычтем внешний угол из 180°.')
    extra(work('kasatelnaya','sr')[1],'Укажите радиус.', f'R = {10+j} см.', 'Диаметр делим пополам.')
    x,y=4+j,10+2*j
    extra(work('koordinaty','kr')[4],'Запишите квадрат длины AC.',f'AC² = {x*x+y*y}.','Складываем квадраты разностей координат.')
    scale=j+2
    extra(work('pifagor','kr')[4],'Найдите его площадь.', f'{84*scale*scale} см².',f'Половина произведения катетов {7*scale} и {24*scale}.')
    a,b,d=[(6,7,10),(12,5,13),(8,15,17),(12,17,20)][j]
    extra(work('trigonometria','kr')[4],'Запишите отношение указанных синуса и косинуса.',
          f'{F(a,b)}.',f'Общий знаменатель {d} при делении сокращается.')
    edge=9+j
    extra(work('piramida','kr')[4],'Если сторона основания равна 8 см, найдите периметр одной боковой грани.',
          f'{2*edge+8} см.', f'Сумма сторон равна 2 · {edge} + 8.')
    q=work('prostranstvo-parallelnost','kr')
    # Ask for the face containing the diagonal, rather than counting
    # the names of the vertices in an otherwise identical proof.
    vertices='ABCD'
    for i in [0,1]:
        angle=vertices[j]+vertices[(j+(-1 if i==0 else 1))%4]
        face=angle+angle[1]+'₁'+angle[0]+'₁'
        extra(q[i],'Укажите грань, содержащую первую прямую.',face+'.','Первая прямая содержит диагональ этой грани.')
    edge=[5,9,6,8][j]
    extra(q[3],f'При ребре {edge} см найдите длину отрезка этой прямой внутри куба.',
          f'{edge} см.', 'Расстояние между центрами оснований равно ребру.')
    side=vertices[(j+1)%4]+vertices[(j+2)%4]
    extra(q[4],f'При {side} = {edge*2} см найдите MN.',f'MN = {edge} см.',f'MN — половина {side}.')
    extra(work('prostranstvo-perpendikulyarnost','kr')[2], f'Ребро куба {edge} см. Найдите длину первой диагонали.',
          f'{edge}√2 см.', 'Диагональ квадрата в √2 раза длиннее ребра.')
    extra(work('cilindr','kr')[4],'Во сколько раз изменилась площадь основания?',
          f'{"Уменьшилась" if j%2==0 else "Увеличилась"} в {(j+3)**2} раз.', 'Площадь пропорциональна квадрату радиуса.')
    radius=[7,9,10,11][j]
    extra(work('sfera','sr')[2],'Вычислите диаметр сферы.',f'{2*radius} см.', 'Диаметр равен удвоенному радиусу.')
    sign=1 if j%2==0 else -1
    extra(work('skalyarnoe-proizvedenie-prostranstvo','kr')[3],
          f'Ребро куба {edge} см. Найдите и скалярное произведение.',
          f'{sign*edge**2} см².',f'Произведение длин равно {2*edge**2} см². Умножаем на косинус угла.')


def apply(bank):
    packs={p['id']:p for p in bank}
    packs['arith-decimals'].update(sr_minutes='15–20',
        guide='В СР № 4–6 дайте по баллу за ход и ответ. В № 7 один балл за ошибку в разрядах, второй за сумму. В КР № 1 проверьте оценку.')
    for j in range(4):
        arithmetic(packs,j)
        algebra(packs,j)
        probability(packs,j)
        geometry(packs,j)
