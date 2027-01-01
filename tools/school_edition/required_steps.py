"""Make the evidence for a qualitative conclusion part of the scored answer.

A yes/no item, proof or construction cannot have four different truth values.
Require a concrete intermediate result as well. Compute it from the printed
givens, and verify it before passing the main question to subject checkers.
"""
from copy import deepcopy
from fractions import Fraction
from math import isqrt
import re


def dot_product(v):
    return sum(x*y for x,y in zip(v[:3],v[3:]))


def symbol(n):
    return str(n).replace('-', '−')


def prompt(topic, slot, q, j):
    """Return a question, short answer and optional extra calculation."""
    n = [int(s) for s in re.findall(r'-?[0-9]+', q.replace('−','-'))]
    if topic == 5 and slot[1] == '1':
        return 'Укажите сумму цифр.', f'Сумма цифр равна {sum(map(int,str(n[0])))}.'
    if topic == 5 and slot[1] == '4':
        return 'Запишите наименьшее подходящее число.', f'Минимум {100*n[0] + 10*((-sum(map(int,str(n[0])))-5)%3) + 5}.'
    if topic == 22:
        return 'Укажите оба остатка.', f'Остатки {n[0]%5} и {n[0]%3}.'
    if topic == 29:
        return 'Найдите расстояние от C до оси Oy.', f'Расстояние {abs(n[4])}.', 'Берём модуль абсциссы точки C.'
    if topic == 43 and slot[1] == '1':
        return 'Вычислите периметр.', f'Периметр {sum(n)} см.', 'Сложим длины всех сторон.'
    if topic == 43:
        return 'Найдите сумму двух других углов.', f'Сумма {180-n[0]}°.', 'Из 180° вычтем наибольший угол.'
    if topic == 44:
        return 'Укажите, чему должно равняться 4x.', f'4x = {n[2]-n[1]}.'
    if topic == 51:
        return 'Какие числа останутся после сокращения членов с x?', f'Слева {n[0]*n[1]}, справа {n[3]}.'
    if topic == 58:
        return 'Найдите точку пересечения второй прямой с Oy.', f'Точка (0; {symbol(-n[-1]//2)}).', 'На оси Oy абсцисса равна нулю.'
    if topic == 66:
        return 'Запишите сумму двух меньших длин.', f'Сумма {sum(n)-max(n)} см.'
    if topic == 68 and slot == 's4':
        return 'Найдите угол, смежный с первым.', f'Смежный угол {180-n[0]}°.', 'Развёрнутый угол равен 180°.'
    if topic == 68 and slot == 'k4':
        return 'Восстановите оба угла.', f'Углы {2*n[0]}° и {2*n[1]}°.'
    if topic == 68:
        return 'Найдите острый угол между секущей и биссектрисой.', f'Угол {n[0]//2}°.'
    if topic == 69:
        return 'Найдите медиану к гипотенузе.', f'Медиана {symbol(Fraction(n[0],2))} см.', 'Медиана к гипотенузе равна её половине.'
    if topic == 70 and slot == 's4':
        return 'Найдите EF, если периметр ABC равен 32 см, а AC = 9 см.', f'EF = {23-n[0]} см.', 'EF = BC. Из периметра вычтем AB и AC.'
    if topic == 70:
        return 'Найдите сумму AB и AE.', f'Сумма {sum(n)} см.'
    if topic == 71:
        return 'Найдите BD, если периметр ABC равен 52 см.', f'BD = {26-n[0]} см.', 'Из полупериметра вычтем AB.'
    if topic == 73:
        return 'Найдите угол AOD.', f'Угол AOD равен {180-n[0]}°.', 'Углы AOC и AOD смежные.'
    if topic == 74:
        return 'Найдите внутренний угол C.', f'Угол C равен {180-n[1]}°.', 'Угол C смежный с внешним.'
    if topic == 76 and slot == 's2':
        return 'Укажите коэффициент при x² после переноса всех членов влево.', f'Коэффициент {n[0]-n[-2]}.'
    if topic == 76:
        return 'Укажите свободный член слева после раскрытия скобок.', f'Свободный член {n[0]**2}.'
    if topic == 78:
        return 'Найдите произведение координат точки.', f'Произведение {n[0]*n[1]}.'
    if topic == 80:
        return 'На какое отрицательное число делите обе части?', f'Делитель −{n[1]}.'
    if topic == 82:
        return 'Укажите абсциссу вершины параболы.', f'Абсцисса {n[0]//2}.'
    if topic == 86:
        return 'Найдите знаменатель при x = −1.', f'Знаменатель {n[1]-1}.'
    if topic == 89:
        return 'Запишите значение корня.', f'Корень {isqrt(n[0])}.'
    if topic == 90:
        sign = -1 if ' + ' in q else 1
        return 'Запишите сумму корней.', f'Сумма {symbol(sign*n[0])}.'
    if topic == 94:
        return 'Вычислите P(A) · P(B).', f'Произведение {Fraction(n[0]*n[2],n[1]*n[3])}.'
    if topic == 96:
        return 'Укажите радиус.', f'Радиус {n[0]//2} см.'
    if topic == 97:
        return 'Запишите квадрат длины AC.', f'AC² = {(n[0]-n[4])**2+(n[1]-n[5])**2}.'
    if topic == 99:
        return 'Укажите сумму квадратов меньших сторон.', f'Сумма {n[0]**2+n[1]**2} см².'
    if topic == 102:
        return 'Укажите сумму квадратов числителей.', f'Сумма {n[0]**2+n[2]**2}.'
    if topic == 105:
        return 'Найдите пятый член.', f'a₅ = {n[1]+(n[1]-n[0])//3}.', 'К четвёртому члену прибавим разность прогрессии.'
    if topic == 106:
        return 'Каким должен быть третий член?', f'Требуется {symbol(Fraction(n[1]**2,n[0]))}.', 'Второй член умножим на отношение второго к первому.'
    if topic == 128:
        return 'Найдите значение при x = π/3.', f'Значение {Fraction(3*n[0],2)}.', 'Подставим cos(π/3) = 1/2.'
    if topic == 131:
        return 'Найдите сумму длин всех боковых рёбер.', f'Сумма {4*n[0]} см.', 'У пирамиды четыре равных боковых ребра.'
    if topic == 133:
        a,b,c,d = 'ABCD'[j:] + 'ABCD'[:j]
        if slot == 'k1':
            return 'Какая диагональ противоположной грани параллельна первой прямой?', f'{b}{c}₁.', 'Совместим противоположные грани переносом.'
        if slot == 'k2':
            return 'Назовите диагональ противоположной грани, параллельную первой прямой.', f'{d}{c}₁.', 'Совместим противоположные грани переносом.'
        if slot == 'k4':
            return f'Какое ребро с вершиной {a} лежит в первой плоскости?', f'{a}{a}₁.'
        return 'Какому ребру параллельна MN?', f'MN параллельна {b}{c}.'
    if topic in (134,143) and slot == ('k3' if topic == 134 else 'k4'):
        edge = (4,7,5,6)[j]
        if topic == 134:
            return f'Ребро куба {edge} см. Найдите квадрат длины диагонали грани.', f'Квадрат длины {2*edge**2} см².', 'По теореме Пифагора складываем квадраты двух рёбер.'
        return f'При длине ребра {edge} найдите скалярное произведение этих векторов.', f'Произведение {symbol((-1)**j * edge**2)}.', 'Квадрат длины диагонали грани умножаем на косинус угла.'
    if topic == 137:
        change = 'Увеличилась' if 'радиус увеличили' in q else 'Уменьшилась'
        return 'Во сколько раз изменилась площадь основания?', f'{change} в {n[0]**2} раз.', 'Площадь пропорциональна квадрату радиуса.'
    if topic == 142:
        return 'Укажите диаметр сферы.', f'Диаметр {2*n[0]} см.'
    if topic == 143 and slot[1] == '2':
        return 'Найдите квадрат длины u.', f'Квадрат длины {sum(v*v for v in n[:3])}.', 'Сложим квадраты трёх координат.'
    if topic == 143:
        return 'Вычислите скалярное произведение.', f'Произведение {symbol(dot_product(n))}.'
    raise KeyError((topic,slot))


# Topic numbers refer to the stable TOPIC_IDS list. A step is mandatory in
# every variant of the selected slot, not only in variants with colliding keys.
STEPS = {
    5: 's1 s4 k1 k4', 22: 's1 k1', 29: 's3 k3', 43: 's1 s3 k1 k3', 44: 'k1',
    51: 'k1', 58: 's2', 66: 's1 s2 k1', 68: 's4 k4 k5', 69: 's2 k5', 70: 's4 k5',
    71: 'k5', 73: 'k5', 74: 'k5', 76: 's2 s4', 78: 's4 k4', 80: 'k1', 82: 's4',
    86: 's4', 89: 's3 k3', 90: 'k1', 94: 'k2', 96: 's2', 97: 'k5', 99: 'k5',
    102: 'k5', 105: 'k4', 106: 'k2', 128: 'k5', 131: 'k5',
    133: 'k1 k2 k4 k5', 134: 'k3', 137: 'k5', 142: 's3', 143: 's2 s4 k2 k3 k4',
}


def augment(packs, verify=False):
    """Build steps or validate and split the two parts for the subject parsers."""
    for i, slots in STEPS.items():
        for slot in slots.split():
            for j, variant in enumerate(packs[i]['variants']):
                item = variant[slot[0]+'r'][int(slot[1])-1]
                if verify and item['check'] != {'kind':'manual','reason':item['solution']}:
                    raise ValueError((packs[i]['id'], slot, j+1, 'Wrong supporting step in rubric'))
                extra = prompt(i,slot,item['q'],j)
                for field,fragment in zip(('q','a','solution'),extra):
                    # Numeric angle keys have no closing punctuation.
                    suffix = ('. ' if field == 'a' and (i,slot) in {(134,'k3'), (143,'s4'), (143,'k3'), (143,'k4')} else ' ') + fragment
                    if verify:
                        if not item[field].endswith(suffix):
                            raise ValueError((packs[i]['id'],slot,j+1,field,'Wrong supporting step'))
                        item[field] = item[field][:-len(suffix)]
                    else:
                        item[field] += suffix
                item['check'] = {'kind':'manual','reason':item['solution']}


def verified_main_questions(bank):
    """Validate the compulsory subquestions before running old format parsers."""
    from . import ordered
    result = deepcopy(bank)
    augment(ordered(result), verify=True)
    return result
