"""Generate the MathExam school edition in memory, retaining the textbook catalogue."""
import re

from . import (revise_five, revise_six, revise_algebra, revise_plane,
               revise_probspace, revise_senior)

SUBJECTS = (revise_five, revise_six, revise_algebra, revise_plane,
            revise_probspace, revise_senior)

# The subject modules use stable topic numbers. Resolve by ID so changing the
# catalogue's sort order never applies a task or rubric to the wrong lesson.
TOPIC_IDS = (
    'arith-add-subtract',  # 0
    'arith-angles-measurement',  # 1
    'arith-common-denominator',  # 2
    'arith-decimal-rounding',  # 3
    'arith-decimals',  # 4
    'arith-divisibility',  # 5
    'arith-expressions-equations',  # 6
    'arith-fraction-add-subtract',  # 7
    'arith-fraction-meaning',  # 8
    'arith-fraction-multiply-divide',  # 9
    'arith-fraction-part-whole',  # 10
    'arith-gcd-lcm',  # 11
    'arith-joint-work',  # 12
    'arith-mixed-number-arithmetic',  # 13
    'arith-motion',  # 14
    'arith-multiply-divide',  # 15
    'arith-numbers',  # 16
    'arith-order-powers',  # 17
    'arith-prime-factorization',  # 18
    'arith-rectangle-area',  # 19
    'arith-scales-line',  # 20
    'arith-segments-length',  # 21
    'arith-statements-negation',  # 22
    'arith-tables-diagrams',  # 23
    'arith-trial-enumeration',  # 24
    'arith-volume',  # 25
    'arith-brackets-like-terms',  # 26
    'arith-circle',  # 27
    'arith-complex-fractions',  # 28
    'arith-coordinates-plane',  # 29
    'arith-equations6',  # 30
    'arith-mean',  # 31
    'arith-mixed-fractions',  # 32
    'arith-percent',  # 33
    'arith-percent-growth',  # 34
    'arith-pie-diagrams',  # 35
    'arith-ratio-proportion',  # 36
    'arith-river',  # 37
    'arith-scale',  # 38
    'arith-sets',  # 39
    'arith-signed-add-subtract',  # 40
    'arith-signed-multiply-divide',  # 41
    'arith-signed-numbers',  # 42
    'arith-triangle-types',  # 43
    'arith-variables-quantifiers',  # 44
    'alg-cube-formulas',  # 45
    'alg-factoring',  # 46
    'alg-fraction-operations',  # 47
    'alg-identities',  # 48
    'alg-inequalities',  # 49
    'alg-line',  # 50
    'alg-linear',  # 51
    'alg-monomial',  # 52
    'alg-negative-powers',  # 53
    'alg-piecewise-functions',  # 54
    'alg-polynomial',  # 55
    'alg-powers',  # 56
    'alg-rational',  # 57
    'alg-systems',  # 58
    'alg-values',  # 59
    'prob-counting-product',  # 60
    'prob-data-variance',  # 61
    'prob-frequency',  # 62
    'prob-permutations',  # 63
    'prob-statistics',  # 64
    'geo-mediany-bissektrisy-vysoty',  # 65
    'geo-neravenstvo-treugolnika',  # 66
    'geo-otrezki',  # 67
    'geo-parallelnye-pryamye',  # 68
    'geo-pryamougolnye-treugolniki',  # 69
    'geo-ravenstvo-treugolnikov',  # 70
    'geo-ravnobedrennyy-treugolnik',  # 71
    'geo-simmetriya-postroeniya',  # 72
    'geo-ugly',  # 73
    'geo-ugly-treugolnika',  # 74
    'alg-domains',  # 75
    'alg-incomplete-quadratics',  # 76
    'alg-inequality-systems',  # 77
    'alg-inverse-function',  # 78
    'alg-nonlinear-systems',  # 79
    'alg-numerical-inequalities',  # 80
    'alg-quadratic-function',  # 81
    'alg-quadratic-inequalities',  # 82
    'alg-quadratic-word-problems',  # 83
    'alg-quadratics',  # 84
    'alg-radicals',  # 85
    'alg-rational-equations',  # 86
    'alg-rational-inequalities',  # 87
    'alg-roots',  # 88
    'alg-sqrt-function',  # 89
    'alg-vieta',  # 90
    'prob-combinations',  # 91
    'prob-elementary',  # 92
    'prob-events',  # 93
    'prob-independence',  # 94
    'geo-chetyrehugolniki',  # 95
    'geo-kasatelnaya',  # 96
    'geo-koordinaty',  # 97
    'geo-mnogougolniki',  # 98
    'geo-pifagor',  # 99
    'geo-ploshchadi',  # 100
    'geo-podobie',  # 101
    'geo-trigonometria',  # 102
    'geo-vektory',  # 103
    'geo-vpisannye-ugly',  # 104
    'alg-arithmetic-progression',  # 105
    'alg-geometric-progression',  # 106
    'alg-rational-powers',  # 107
    'alg-recursive-sequences',  # 108
    'prob-binomial',  # 109
    'prob-geometric',  # 110
    'prob-random-variable',  # 111
    'prob-success-moments',  # 112
    'geo-dvizheniya-ploskosti',  # 113
    'geo-krug',  # 114
    'geo-teoremy-sinusov-kosinusov',  # 115
    'alg-derivative-applications',  # 116
    'alg-derivative-rules',  # 117
    'alg-derivatives',  # 118
    'alg-exponential-inequalities',  # 119
    'alg-exponentials',  # 120
    'alg-log-equations',  # 121
    'alg-log-inequalities',  # 122
    'alg-log-properties',  # 123
    'alg-logarithms',  # 124
    'alg-tangent-equation',  # 125
    'alg-trig-addition',  # 126
    'alg-trig-equations',  # 127
    'alg-trig-identities',  # 128
    'alg-trig-values',  # 129
    'prob-conditional',  # 130
    'geo-piramida',  # 131
    'geo-prizma',  # 132
    'geo-prostranstvo-parallelnost',  # 133
    'geo-prostranstvo-perpendikulyarnost',  # 134
    'alg-antiderivatives',  # 135
    'alg-area-between-graphs',  # 136
    'geo-cilindr',  # 137
    'geo-konus',  # 138
    'geo-koordinaty-prostranstvo',  # 139
    'geo-obemy-piramida-konus-shar',  # 140
    'geo-obemy-prizma-cilindr',  # 141
    'geo-sfera',  # 142
    'geo-skalyarnoe-proizvedenie-prostranstvo',  # 143
    'geo-vektory-prostranstvo',  # 144
)
PRINT_GRADES = {
    8: (47, 49, 53, 57, 60, 61),
    9: (63, 79, 81, 82, 87, 91, 97, 103),
    11: (107, 116, 117, 118, 119, 120, 121, 122, 123, 124, 125),
}
SR_MINUTES = {12: '15–20', 27: '15–20', 35: '15–20', 41: '10–15',
              72: 20, 111: 20, 116: '20–25'}
INSTRUCTIONS = {
    23: 'Подпишите оси диаграммы. Для работы в тетради используйте клетчатую бумагу.',
    35: 'Для построения используйте транспортир. Если нет заготовки, начертите круг циркулем.',
    45: 'Запишите ход решения. Можно пользоваться таблицей кубов чисел от 1 до 20.',
    72: 'Используйте линейку и циркуль. При необходимости измерьте угол транспортиром. Объясните построение.',
    99: 'Сделайте чертёж. Обоснуйте решение. Можно пользоваться таблицей квадратов.',
    113: 'Выполните построения на клетчатой бумаге. Обоснуйте ответ.',
}


def ordered(bank):
    """Return references, not copies. The original catalogue order is retained."""
    lookup = {pack['id']: pack for pack in bank}
    if set(lookup) != set(TOPIC_IDS) or len(lookup) != len(bank):
        raise ValueError(f'Unexpected topic IDs or duplicates: {sorted(set(lookup) ^ set(TOPIC_IDS))}')
    return [lookup[key] for key in TOPIC_IDS]


def _roots(pack):
    pack['guide'] = ('Сравнивайте варианты внутри пар 1–2 и 3–4. КР дайте после раскрытия модулей. '
                     'В КР отметка за № 1–5, № 6 оцените отдельно.')
    for variant in pack['variants']:
        extra = variant['kr'][5]
        for field, prefix in [('q', 'Дополнительно, вне отметки. '),
                              ('rubric', 'Вне отметки. ')]:
            if not extra[field].startswith(prefix):
                extra[field] = prefix + extra[field]


def _diagrams(pack):
    for variant in pack['variants']:
        variant['sr'][0]['pie'] = True
        item = variant['sr'][1]
        item['q'] = re.sub(r'на автобусе (\d+)%', r'на автобусе составляет \1 %', item['q'])
        item.pop('check', None)
        for task in (variant['sr'][3], variant['kr'][4]):
            task.update(template_circle=True, workspace='blank', workspace_weight=2)


def _for_print(packs):
    # The grade field remains the union of textbook grades. The recommendation
    # affects the handout only, without moving a pack out of a textbook index.
    for grade, indices in PRINT_GRADES.items():
        for i in indices:
            packs[i]['print_grade'] = f'{grade} класс'
    for i, minutes in SR_MINUTES.items():
        packs[i]['sr_minutes'] = minutes
    for i, text in INSTRUCTIONS.items():
        packs[i]['instruction'] = text
    for i, kind, n, rows, cols, weight in (
        (23, 'sr', 1, 17, 18, 2.4),
        (113, 'kr', 2, 12, 14, 1.9),
        (89, 'kr', 5, 10, 20, 1.9),
    ):
        for v in packs[i]['variants']:
            v[kind][n-1].update(workspace='grid', grid_rows=rows,
                                grid_columns=cols, workspace_weight=weight)
    for v in packs[29]['variants']:
        for kind in ('sr', 'kr'):
            v[kind][3].update(grid_rows=10, grid_columns=14)
    for i, n in [(49, 4), (77, 5)]:
        for v in packs[i]['variants']:
            v['kr'][n-1].update(workspace='blank', workspace_weight=1.4)


def apply(bank):
    """Revise each pack, loading the validated decimal cards as a single source."""
    from . import equivalence, required_steps
    packs = ordered(bank)
    for subject in SUBJECTS:
        subject.apply(packs)
    equivalence.decimal_sheet(packs[4])
    required_steps.augment(packs)
    _roots(packs[88])
    _diagrams(packs[35])
    for pack in packs:
        for v in pack['variants']:
            for task in v['sr'] + v['kr']:
                if 'check' not in task:
                    task['check'] = {'kind': 'manual', 'reason': task['solution']}
    _for_print(packs)
    equivalence.check(packs)


def verify(bank):
    """Run subject-specific checks against the final tasks, including keys."""
    from . import equivalence, required_steps
    equivalence.check(bank)
    packs = ordered(required_steps.verified_main_questions(bank))
    for subject in SUBJECTS:
        subject.verify(packs)
