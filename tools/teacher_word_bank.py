"""Additional MathExam assignments, separate from the main numbered PDF bank.

The four columns in each topic have fixed learning objectives. Keep all
dependencies within a question. The independent check reads the finished
questions and solves them without importing these parameters.
"""
import json
from pathlib import Path


def n(value):
    return str(value).replace('-', '−')


def signed(value):
    return ('+ ' if value > 0 else '− ') + str(abs(value))


def task(prompt, answer, *steps, **fields):
    return dict(prompt=prompt, answer=answer, solution=list(steps), **fields)


def minus(a, b, c, d, e, f, g, h, j, k, m, r):
    first = f'−(−{a}x + {b})'
    second = f'{c} − ({d} − {e}x)'
    third = f'{f}x − ({g}x − {h})'
    last = f'{j}x − ({k} − ({m}x + {a}))'
    simplified = f'{j+m}x − {k-a}'
    value = -(j+m)*r - (k-a)
    return [
        task(f'Раскрой скобки в выражении [[{first}]].',
             f'[[{a}x − {b}]]',
             'Минус перед скобками меняет знак каждого слагаемого внутри них.',
             f'[[{first} = {a}x − {b}]].'),
        task(f'Упрости выражение [[{second}]].',
             f'[[{e}x {signed(c-d)}]]',
             f'[[{second} = {c} − {d} + {e}x = {e}x {signed(c-d)}]].',
             f'Знак числа [[{c}]] сохраняется, так как оно стоит до скобок.'),
        task(f'Ученик записал [[{third} = {f-g}x − {h}]]. Найди ошибку, объясни её и исправь равенство.',
             f'[[{f-g}x + {h}]]',
             f'Вместо [[−{h}]] должно получиться [[+{h}]]. Из выражения вычитают отрицательное число.',
             f'[[{third} = {f}x − {g}x + {h} = {f-g}x + {h}]].'),
        task(f'Упрости выражение [[{last}]] и вычисли его значение при [[x = −{r}]].',
             f'[[{simplified}]], при подстановке [[{n(value)}]].',
             f'Начнём с внутренних скобок. [[{last} = {j}x − ({k-a} − {m}x) = {simplified}]].',
             f'Подставим отрицательное число в скобках. [[{j+m} · (−{r}) − {k-a} = {n(value)}]].'),
    ]


def angles(a, b, difference, gap, exterior, angle_a):
    c = 180-a-b
    kind = 'тупоугольный' if max(a,b,c)>90 else 'остроугольный'
    small = (90-difference)//2
    apex = (180-2*gap)//3
    base = apex+gap
    angle_b = exterior-angle_a
    return [
        task(f'В треугольнике ABC углы A и B равны {a}° и {b}°. Найди угол C и определи вид треугольника по углам.',
             f'[[{c}°]], треугольник {kind}.',
             f'Из суммы углов треугольника получаем [[180° − {a}° − {b}° = {c}°]].',
             'Один угол больше 90°.' if kind=='тупоугольный' else 'Все три угла меньше 90°.'),
        task(f'Один острый угол прямоугольного треугольника на {difference}° больше другого. Найди оба острых угла.',
             f'[[{small}°]] и [[{small+difference}°]].',
             'Сумма острых углов равна 90°. Вычтем разность и разделим остаток поровну.',
             f'[[(90° − {difference}°) : 2 = {small}°]], [[{small}° + {difference}° = {small+difference}°]].'),
        task(f'В треугольнике ABC стороны AB и BC равны. Угол B на {gap}° меньше угла A. Найди все углы и объясни, какие из них равны.',
             f'∠A = ∠C = [[{base}°]], ∠B = [[{apex}°]].',
             'Основание равнобедренного треугольника — AC. Углы при A и C равны.',
             f'Вычтем из каждого из них по {gap}°. Останутся три угла величиной с угол B.',
             f'[[(180° − 2 · {gap}°) : 3 = {apex}°]], [[{apex}° + {gap}° = {base}°]].'),
        task(f'Сторону AC треугольника ABC продолжили за C до точки D. Угол BCD равен {exterior}°, угол A равен {angle_a}°. BE — биссектриса угла ABC. Найди угол ABE и обоснуй решение.',
             f'∠ABE = [[{angle_b//2}°]].',
             'Внешний угол BCD равен сумме углов A и ABC, поэтому ∠ABC равен ' +
             f'[[{exterior}° − {angle_a}° = {angle_b}°]].',
             f'Биссектриса BE делит угол ABC пополам. Получаем [[{angle_b}° : 2 = {angle_b//2}°]].'),
    ]


def graphs(a, b, t, slope, intercept, arg, k, offset, p, q):
    image = a*t+b
    given = slope*arg+intercept
    u, v = (-2, 1) if k*offset>0 else (-1, 2)
    pts = [[u, k*u+offset], [v, k*v+offset]]
    (x1,y1),(x2,y2) = pts
    fn = f'y = {n(k)}x {signed(offset)}'
    root = -q//p
    area = abs(root*q)//2
    return [
        task(f'Найди значение функции [[y = −{a}x {signed(b)}]] при [[x = −{t}]].',
             f'[[{n(image)}]]',
             f'Умножаем два отрицательных числа. [[y = −{a} · (−{t}) {signed(b)} = {a*t} {signed(b)} = {n(image)}]].'),
        task(f'Прямая [[y = kx {signed(intercept)}]] проходит через точку [[({arg}; {n(given)})]]. Найди [[k]].',
             f'[[k = {n(slope)}]]',
             f'Подставим координаты точки. [[{arg}k {signed(intercept)} = {n(given)}]], '
             f'[[{arg}k = {n(slope*arg)}]], [[k = {n(slope)}]].'),
        task(f'Построй график функции [[{fn}]]. Запиши координаты двух точек построения.',
             f'Например, [[({n(x1)}; {n(y1)})]] и [[({n(x2)}; {n(y2)})]].',
             f'При [[x = {n(x1)}]] имеем [[y = {n(y1)}]], при [[x = {n(x2)}]] имеем [[y = {n(y2)}]].',
             'Отметим эти точки и проведём через них прямую.',
             graph={'range':6,'k':k,'b':offset,'points':pts}),
        task(f'Найди точки пересечения прямой [[y = {n(p)}x {signed(q)}]] с осями и площадь треугольника, который она образует с осями координат.',
             f'[[({n(root)}; 0)]] и [[(0; {n(q)})]], площадь [[{area}]] кв. ед.',
             f'На оси Ox [[y = 0]], поэтому [[{n(p)}x {signed(q)} = 0]], [[x = {n(root)}]].',
             f'На оси Oy [[x = 0]], тогда [[y = {n(q)}]].',
             f'Длины катетов положительны. Площадь равна [[{abs(root)} · {abs(q)} : 2 = {area}]].'),
    ]


SPECS = [
    ('minus-pered-skobkami', 'Минус перед скобками', 'arith-brackets-like-terms', '6–7 классы', 15,
     'Покажи, как меняются знаки при раскрытии скобок. Приведи подобные слагаемые.',
     'Дайте после раскрытия скобок и приведения подобных слагаемых. За задания 1 и 2 дайте по 1 баллу за верный результат. В задании 3 дайте 1 балл за объяснение ошибки и 1 за исправление. В задании 4 дайте по 1 баллу за упрощение и подстановку с вычислением.',
     minus, [(2,7,5,9,3,8,5,4,3,9,4,2), (3,8,8,5,4,9,7,6,4,11,2,3),
             (4,5,7,12,2,7,3,8,5,10,3,2), (5,9,9,7,6,11,6,3,2,12,3,4)]),
    ('summa-uglov-treugolnika', 'Сумма углов треугольника', 'geo-ugly-treugolnika', '7 класс', 20,
     'Запиши вычисления в градусах. В заданиях 3 и 4 сделай чертёж и объясни решение.',
     'Проверьте, что ученик знает свойства внешнего угла и биссектрисы. За задания 1 и 2 дайте по 1 баллу за полный ответ. В задании 3 дайте 1 балл за обоснованное равенство углов, в задании 4 — за верную связь внешнего и внутренних углов. Ещё по 1 баллу дайте за вычисления и ответ.',
     angles, [(37,46,26,12,126,48), (49,58,18,18,118,54),
              (41,38,32,21,132,56), (52,44,14,27,124,42)]),
    ('lineynye-grafiki-oge', 'Линейные графики ОГЭ', 'alg-line', '7–9 классы', 20,
     'Покажи вычисления. В задании 3 отметь две точки. Сторона клетки равна единице.',
     'Нужно знать формулу площади треугольника. В № 4 длины отрезков положительны. За задания 1 и 2 дайте по 1 баллу за верный ответ. В задании 3 дайте по 1 баллу за любые две верные точки и за прямую через них. В задании 4 дайте 1 балл за обе точки и 1 за расчёт площади.',
     graphs, [(3,-5,4,-3,5,3,2,1,2,-6), (4,-7,3,-2,7,4,-2,1,-2,8),
              (5,-9,2,3,-5,4,2,-1,2,8), (2,-8,5,4,-6,3,-2,-1,-2,-6)]),
]


def packs():
    result = []
    for slug, title, bank_id, grade, minutes, instruction, note, make, params in SPECS:
        variants=[]
        for vi, row in enumerate(params,1):
            tasks=make(*row)
            for ti,t in enumerate(tasks,1):
                t.update(id=f'{slug}-{vi}-{ti}', points=1 if ti<=2 else 2,
                         origin=dict(bankId=bank_id, mode='independent', template=make.__name__,
                                     variant=str(vi), question=ti))
            variants.append(dict(name=str(vi),tasks=tasks))
        result.append(dict(id=slug,title=title,bankId=bank_id,grade=grade,minutes=minutes,
                           studentFile=f'{bank_id}/{slug}-zadaniya.docx',
                           teacherFile=f'{bank_id}/{slug}-otvety.docx',
                           variants=variants,instruction=instruction,teacherNote=note))
    return result


def update(path):
    # The main print builder owns the cross-format fingerprints.
    data=json.loads(path.read_text())
    data.update(schemaVersion=2,created='2026-12-21',
                authorship='Independent MathExam assignments. Bank IDs specify topic links only. These are not official FIPI examination items.',
                packs=packs())
    path.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')


if __name__ == '__main__':
    update(Path(__file__).resolve().parents[1]/'pedagogam/raboty/word-packs.json')
