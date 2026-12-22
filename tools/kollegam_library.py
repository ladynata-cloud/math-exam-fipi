"""Stable IDs and subject metadata for the teacher library and its PDF editions."""
from collections import Counter
import json
from pathlib import Path

SOURCE = Path(__file__).parent / 'kollegam'
SECTIONS = {
    'numbers': 'Числа и вычисления',
    'fractions': 'Дроби, отношения и проценты',
    'algebra': 'Преобразование выражений',
    'equations': 'Уравнения, неравенства и системы',
    'functions': 'Функции, графики и прогрессии',
    'trig': 'Тригонометрия',
    'analysis': 'Начала анализа',
    'geometry': 'Планиметрия',
    'stereo': 'Стереометрия',
    'probability': 'Вероятность и комбинаторика',
    'stats': 'Статистика и анализ данных',
    'applied': 'Текстовые задачи и величины',
    'logic': 'Логика, множества и доказательства',
}
# The original classroom packets keep IDs 1–3, their links and all their texts.
PACKETS = {
    5: ('numbers', 'Действия с натуральными числами'),
    6: ('fractions', 'Действия с обыкновенными дробями'),
    7: ('equations', 'Линейные уравнения'),
    8: ('algebra', 'Арифметический квадратный корень'),
    9: ('fractions', 'Процентные изменения'),
    10: ('probability', 'Подсчёт вероятностей'),
    11: ('trig', 'Отбор корней на отрезке'),
}
FIELDS = 'section topic skill problem wrong why ask solution practice check later key'.split()


def read_cases(grade):
    lesson = json.loads((SOURCE / f'{grade}.json').read_text(encoding='utf-8'))
    section, topic = PACKETS[grade]
    cases = [dict(t, id=i, section=section, topic=topic) for i, t in enumerate(lesson['tasks'], 1)]
    extra = json.loads((SOURCE / 'oshibki' / f'{grade}.json').read_text(encoding='utf-8'))
    for i, t in enumerate(extra, 4):
        fields = FIELDS
        if grade == 7 and 'makarychev7' in t:
            fields = FIELDS + ['makarychev7', 'afterPractice']
        elif 'url' in t:
            fields = FIELDS + ['url', 'label', 'afterPractice']
        if set(t) != {*fields, 'id'} or t['id'] != i:
            raise ValueError(f'{grade}-{i}: check fields and permanent number')
        if not all(isinstance(t[k], str) and t[k].strip() and t[k].strip() == t[k] for k in fields):
            raise ValueError(f'{grade}-{i}: blank or malformed field')
        if 'afterPractice' in t and '?' not in t['afterPractice']:
            raise ValueError(f'{grade}-{i}: missing follow-up question')
        if t['section'] not in SECTIONS or '?' not in t['ask']:
            raise ValueError(f'{grade}-{i}: check section/teacher question')
    cases.extend(extra)
    for field in ('skill', 'problem', 'practice', 'later'):
        repeated = [s for s, n in Counter(t[field] for t in cases).items() if n > 1]
        if repeated:
            raise ValueError(f'{grade}: repeated {field}: {repeated}')
    return cases


def count_label(count):
    word = 'разборов'
    if count % 100 not in (11, 12, 13, 14):
        if count % 10 == 1:
            word = 'разбор'
        elif 2 <= count % 10 <= 4:
            word = 'разбора'
    return f'{count} {word}'
