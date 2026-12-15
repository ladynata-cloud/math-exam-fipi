#!/usr/bin/env python3
"""Rebuild the 15 December PDF corrections from the preceding book revision.

At the site root, with the unmodified books/ in ../old:
python tools/ege-release/fix_book_routes.py --source ../old --checks ../books

Needs Python 3.11+, PyMuPDF 1.26.6, ReportLab, Pillow and (for --qr)
Node with jsqr. To use fonts outside Linux, set --fonts to a tree with
dejavu/DejaVuSans{,-Bold}.ttf and artifacts/{inter,lora}/... as below.
PDFs retain page IDs, bookmark structure, existing QR images and URI links.
The audit includes a per-topic CSV and rendered comparisons against originals.
"""
import argparse
import csv
import hashlib
import io
import json
import re
import subprocess
import tempfile
from collections import Counter, defaultdict
from fractions import Fraction as F
from pathlib import Path

import fitz
from PIL import Image, ImageChops, ImageDraw
from reportlab.lib.colors import HexColor
from reportlab.pdfbase import pdfmetrics as pm
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas

ROOT = Path(__file__).resolve().parents[2]
INK = '#152f42'
# Method, skill in the A/B pair, supplementary destination for A/B (or
# 0 = same lesson, -1 = different type under the same exam number), button.
TOPICS = {
    'Baza': [
        ('Покупка и сдача', 'Раскрой ленты по целым кускам', -1, ''),
        ('Единицы измерения', 'Перевод единиц скорости', 0, ''),
        ('Таблицы и диаграммы', 'Время отправления и прибытия', -1, ''),
        ('Подстановка в формулу', 'Подстановка отрицательного числа', 0, ''),
        ('Равновозможные исходы', 'Выбор после изменения состава', 0, ''),
        ('Сравнение стоимости заказа', 'Когда экономия окупит карту', -1, ''),
        ('Изменение величины по графику', 'Скорость изменения и наклон', 0, ''),
        ('Логические выводы', 'Порядок и контрпример', 0, ''),
        ('Площадь по клеткам', 'Пересечение рядов и столбцов', -1, ''),
        ('Масштаб плана', 'Подобие в задаче про тень', 39, 'Тень'),
        ('Объём и переливание', 'Вытеснение воды', 0, ''),
        ('Хорда и радиус', 'Половины диагоналей ромба', 46, 'Ромб'),
        ('Подобие конусов', 'Площадь поверхности после разрезов', 51, 'Поверхность'),
        ('Действия с дробями', 'Деление числителя на знаменатель', 0, ''),
        ('Проценты и пропорции', 'Проценты и процентные пункты', 0, ''),
        ('Действия со степенями', 'Корень из квадрата и модуль', -1, ''),
        ('Дробные уравнения', 'Корни на единичной окружности', 254, 'Окружность'),
        ('Сравнение чисел', 'Убывающий логарифм', 255, 'Логарифм'),
        ('Вычёркивание цифр', 'Делимость на два числа', 256, 'Делимость'),
        ('Средняя скорость', 'Совместная работа', 257, 'Общая работа'),
        ('Сколько утверждений верно', 'Замены и возможные суммы', -1, ''),
    ],
    'Profil': [
        ('Углы треугольника', 'Вписанный угол и дуга', -1, ''),
        ('Координаты и длина вектора', 'Скалярное произведение', 17, 'Векторы'),
        ('Поверхность и объём', 'Площадь поверхности склеенных кубов', 0, ''),
        ('Подсчёт равновозможных исходов', 'Пересечение двух событий', -1, ''),
        ('Сложные события', 'Два выбора без возвращения', -1, ''),
        ('Показательные уравнения', 'Проверка корней после возведения в квадрат', 30, 'Уравнение'),
        ('Степени и логарифмы', 'Корень из квадрата и модуль', -1, ''),
        ('Наклон касательной', 'Площадь и изменение функции', 162, 'По графику'),
        ('Уравнение по формуле', 'Перевод единиц времени и мощности', -1, ''),
        ('Путь, скорость и время', 'Масса сахара при выпаривании воды', 44, 'Смеси'),
        ('Пересечение графиков', 'Ось симметрии параболы', 47, 'Парабола'),
        ('Экстремумы на отрезке', 'Локальный максимум и наибольшее значение', 0, ''),
        ('Отбор корней', 'Отбор с ограничением на знаменатель', 0, ''),
        ('Перпендикуляры в пространстве', 'Высота грани по проекции', 0, ''),
        ('Логарифмические неравенства', 'Сокращение и область определения', 0, ''),
        ('Начисление процентов', 'Равномерное погашение основного долга', 0, ''),
        ('Окружность и подобие', 'Площади в трапеции', -1, ''),
        ('Параметр и допустимые корни', 'Двойной модуль и граничные случаи', -1, ''),
        ('Обоснование границы и пример', 'Запрещённые пары и оценка сверху', 0, ''),
    ],
}
TITLES = {
    'Baza': {
        'Пять метров за секунду. А за час?': 'Как перевести скорость?',
        'Разрез один. Новых граней сколько?': 'Как разрезы меняют поверхность?',
        'Пять пунктов. А процентов сколько?': 'Пункты или проценты?',
    },
    'Profil': {
        'Куда исчезли две грани?': 'Какие грани остались снаружи?',
        'Шестёрку посчитали дважды': 'Что попало в оба списка?',
        'Двадцать минут в роли двадцати часов': 'В каких единицах считать время?',
    },
}
SOURCE_SHA = {
    'Baza': 'ec782f71b88748b01f66731ca54c5636d61956f9742d6d0bb81ed2fa95d770a1',
    'Profil': '6ea61df9fdc2aa94593373e37907862531202c09732b7110e1327e207aa803cf',
}


def register(fonts):
    for name, path in {
        'DejaVuSans': 'dejavu/DejaVuSans',
        'DejaVuSans-Bold': 'dejavu/DejaVuSans-Bold',
        'Lora-Bold': 'artifacts/lora/Lora_700Bold',
        'Inter-Regular': 'artifacts/inter/Inter_400Regular',
        'Inter-Bold': 'artifacts/inter/Inter_700Bold',
    }.items():
        pm.registerFont(TTFont(name, str(fonts / (path + '.ttf'))))


def spans(page):
    flags = fitz.TEXTFLAGS_DICT & ~fitz.TEXT_PRESERVE_IMAGES
    for block in page.get_text('dict', flags=flags)['blocks']:
        for line in block.get('lines', []):
            yield from line['spans']


def compact(s):
    return ' '.join(s.split())


def text_color(span):
    return '#%06x' % span['color']


def one(items):
    found = list(items)
    if len(found) != 1:
        raise ValueError(f'Expected one match. Found {found}')
    return found[0]


class Edition:
    def __init__(self, tag, src):
        self.tag = tag
        self.doc = fitz.open(src)
        self.prev = fitz.open(src)
        self.base = tag == 'Baza'
        self.index, self.ab = (149, 107) if self.base else (163, 124)
        self.accent = '#006158' if self.base else '#284bad'
        self.pale = '#E6F4EF' if self.base else '#EDF0FA'
        self.redact = defaultdict(list)
        self.commands = defaultdict(list)
        self.links = {}
        self.areas = defaultdict(list)
        self.rows = []

    def link_list(self, p):
        if p not in self.links:
            self.links[p] = [{k: v for k, v in ln.items() if k not in ('id', 'xref')}
                             for ln in self.prev[p-1].get_links()]
        return self.links[p]

    def change_link(self, p, old, new, y=0, xmin=0, ymin=0):
        ln = one(z for z in self.link_list(p) if z.get('page') == old-1
                 and z['from'].x0 >= xmin and z['from'].y0 >= ymin)
        ln.update(page=new-1, to=fitz.Point(0, y), zoom=0)
        return ln['from']

    def add_link(self, p, rect, target, y=0):
        self.link_list(p).append(dict(kind=fitz.LINK_GOTO, page=target-1,
                                 to=fitz.Point(0, y), **{'from': fitz.Rect(rect)}))

    def box(self, p, rect, color):
        self.commands[p].append(('box', fitz.Rect(rect), color))
        self.areas[p].append(fitz.Rect(rect))

    def text(self, p, x, y, s, size=11.5, font='DejaVuSans', color=INK,
             end=532, center=False, minimum=9.1):
        if center:
            left, right = x, end
        width = pm.stringWidth(s, font, size)
        if width > end-x:
            size *= (end-x) / width
            width = end-x
        assert size >= minimum, (p, s, size)
        if center:
            x = (left + right - width) / 2
        self.commands[p].append(('text', x, y, s, size, font, color))
        self.areas[p].append(fitz.Rect(x-1, y-1.35*size, x+width+1, y+.48*size))

    def line(self, p, predicate):
        return one(s for s in spans(self.prev[p-1]) if predicate(s))

    def remove(self, p, span):
        x, y = span['origin']
        # A narrow strip intersects all the letters, without touching the next line.
        r = fitz.Rect(x+.08, y-span['size']*.59, span['bbox'][2]-.08, y-.14)
        self.redact[p].append(r)
        self.areas[p].append(fitz.Rect(span['bbox']))

    def replace(self, p, span, s, end=532, centered=None):
        self.remove(p, span)
        self.text(p, centered.x0+3 if centered else span['origin'][0], span['origin'][1],
                  s, span['size'], span['font'], text_color(span),
                  end=centered.x1-3 if centered else end, center=bool(centered))

    def substitute(self, p, key, replacement, end=532):
        s = self.line(p, lambda z: key in z['text'])
        self.replace(p, s, replacement, end=end)

    def retitle(self):
        for old, new in TITLES[self.tag].items():
            hits = 0
            for p in range(self.ab, self.index):
                for s in spans(self.prev[p-1]):
                    if old in s['text']:
                        self.replace(p, s, s['text'].replace(old, new),
                                     end=413 if s['origin'][0] >= 60 else 530)
                        hits += 1
            assert hits == 4, (old, hits)
        # Keep every original outline destination, action, level and expansion flag.
        for i, (_, title, _) in enumerate(self.doc.get_toc()):
            for old, new in TITLES[self.tag].items():
                if old in title:
                    self.doc.set_toc_item(i, title=title.replace(old, new))

    def route(self):
        idx = self.index
        self.substitute(idx, 'Выберите номер.', 'Откройте метод и ответьте на три вопроса. В каждом примере закройте')
        self.substitute(idx, 'примере закройте', 'решение и запишите первый шаг. Для самостоятельной пробы выберите')
        self.substitute(idx, 'Сверьте ход решения, затем', 'свой номер в «Практике». Задачи А и Б — внизу второго разбора.')
        for j, (skill, extra_skill, back, label) in enumerate(TOPICS[self.tag]):
            n = j+1
            m, ab = idx+1+3*j, self.ab+n
            practice = (220 if self.base else 228) + (j//3 if self.base or j<12 else j-8)
            answer = practice + (7 if self.base else 11)
            pt = self.line(practice, lambda z: compact(z['text']).startswith(f'№ {n} '))
            lesson = compact(pt['text']).split(' ', 2)[2]
            top = max(0, round(pt['origin'][1] - 38)) if pt['origin'][1] > 200 else 0
            # Practice column in the overview and in the footer of each lesson.
            cell = self.change_link(idx, ab, practice, top, xmin=475)
            s = self.line(idx, lambda z: z['text'] == str(ab) and z['origin'][0]>475)
            self.replace(idx, s, str(practice), centered=cell)
            topic = self.line(idx, lambda z: abs(z['origin'][0]-83)<.2
                              and abs(z['origin'][1] - s['origin'][1])<1)
            if topic['text'] != skill:
                self.replace(idx, topic, skill, end=304)
            for page in range(m, m+3):
                r = self.change_link(page, ab, practice, top, xmin=185, ymin=710)
                s = self.line(page, lambda z: 'Практика' in z['text'] and z['origin'][1]>710)
                self.replace(page, s, f'Практика №{n} · {practice}', centered=r)
            r = self.change_link(m+2, practice, ab, xmin=342, ymin=710)
            s = self.line(m+2, lambda z: 'Решаю сам' in z['text'] and z['origin'][1]>710)
            self.replace(m+2, s, ('Другой тип' if back else 'Задачи А и Б') + f' · {ab}', centered=r)
            target = back if back > 0 else m
            if back:
                r = self.change_link(ab, m, target)
                s = self.line(ab, lambda z: 'Ещё урок' in z['text'] and z['origin'][1]<56)
                self.replace(ab, s, f'{label or "Другой тип"} · {target}', centered=r)
            self.rows.append(dict(level=self.tag, number=n, method=skill, index=idx, lesson=m,
                                  example_1=m+1, example_2=m+2, independent=practice,
                                  independent_title=lesson, answer=answer, pair=ab, pair_skill=extra_skill,
                                  pair_to=target, relationship='Другой тип' if back else 'Закрепление'))

    def start_base(self):
        self.substitute(4, 'Ошибка только в разминке?', 'Ошибка в разминке? На с. 8 внизу решите левый пример из той же строки.')
        self.substitute(4, 'После дробей — задача', 'После разминки — справа на с. 8. После дробей — № 1, после завязок — Б.')
        self.add_link(4, (48, 475, 531, 495), 8, 555)
        self.add_link(4, (48, 630, 240, 650), 8, 555)
        self.text(7, 49, 745, 'Ещё две попытки в тетради  ·  внизу на с. 8  →', 11.2,
                  'DejaVuSans-Bold', self.accent)
        self.add_link(7, (49, 726, 528, 754), 8, 555)
        self.box(8, (49, 590, 532, 620), self.pale)
        self.text(8, 58, 610, 'Ещё две попытки', 13.4, 'DejaVuSans-Bold', self.accent)
        self.text(8, 238, 610, 'Сегодня', 11, 'DejaVuSans-Bold', self.accent)
        self.text(8, 398, 610, 'Через три дня', 11, 'DejaVuSans-Bold', self.accent)
        for j, row in enumerate([
            ('1   Порядок действий', '5 + 4 · 6', '24 − 3 · 5'),
            ('2   Дроби', '1/3 + 1/6', '1/4 + 1/8'),
            ('3   Числа со знаком', '3 − 12', '−6 + 10'),
            ('4   Округлите до десятых', '8,36', '2,94'),
            ('5   Степени', '3³', '2⁶'),
            ('6   Проценты', '15 % от 60', '20 % от 85'),
        ]):
            y = 636 + j*18
            if j%2:
                self.box(8, (49, y-13.4, 532, y+4), '#F2F7F5')
            for x, s in zip((58, 238, 398), row):
                self.text(8, x, y, s, 11.15)
        self.text(8, 49, 749, 'Номер строки тот же, что на с. 7. Закройте правый столбец до повторения.', 11)
        self.text(8, 49, 768, 'К разминке · с. 7', 10.9, 'DejaVuSans-Bold', self.accent)
        self.text(8, 344, 768, 'Сверить ответы · с. 30  →', 10.9, 'DejaVuSans-Bold', self.accent)
        self.add_link(8, (48, 754, 215, 777), 7)
        self.add_link(8, (332, 754, 530, 777), 30, 354)
        self.box(30, (49, 367, 532, 397), self.pale)
        self.text(30, 59, 387, 'К разминке на с. 8', 13, 'DejaVuSans-Bold', self.accent)
        self.text(30, 315, 387, 'Сегодня', 11, 'DejaVuSans-Bold', self.accent)
        self.text(30, 395, 387, 'Через три дня', 11, 'DejaVuSans-Bold', self.accent)
        for i, row in enumerate([
            ('1   Сначала умножьте.', '29', '9'),
            ('2   Приведите к общему знаменателю.', '1/2', '3/8'),
            ('3   Пройдите по числовой прямой.', '−9', '4'),
            ('4   Посмотрите на цифру сотых.', '8,4', '2,9'),
            ('5   Сколько множителей в записи?', '27', '64'),
            ('6   Найдите 10 % и пересчитайте.', '9', '17'),
        ]):
            y = 418+i*31
            if i%2:
                self.box(30, (49, y-18, 532, y+11), '#F2F7F5')
            for x, s in zip((59, 322, 403), row):
                self.text(30, x, y, s, 11.25)
        self.text(30, 49, 611, 'Если ошиблись, объясните первый шаг и решите этот пример заново.', 11.25)
        self.text(30, 49, 642, 'Вернуться к примерам  ·  с. 8', 11.4, 'DejaVuSans-Bold', self.accent)
        self.text(30, 325, 642, 'К плану занятия  ·  с. 4', 11.4, 'DejaVuSans-Bold', self.accent)
        self.add_link(30, (49, 625, 290, 653), 8, 555)
        self.add_link(30, (315, 625, 532, 653), 4)

    def start_profile(self):
        self.substitute(4, 'Как проверить, что вы', 'Запишите решение, проверьте ответ подстановкой. Затем без подсказок')
        self.substitute(4, 'с записью Даши', 'решите (x − 2)² = 5(x − 2). Сравните первые шаги в обоих решениях.')
        self.substitute(4, 'Новая задача', 'Проверка', 486)
        self.substitute(4, 'с. 130', 'с. 31', 525)
        self.change_link(4, 130, 31, 493)
        self.substitute(4, 'Хочу проверить первую часть', 'Хочу проверить вычисления', 395)
        self.substitute(4, 'РАЗМИНКА   /   № 1–12', '8 ПРИМЕРОВ', 533)
        self.box(31, (49, 512, 532, 546), self.pale)
        self.text(31, 61, 535, 'Два уравнения с первого занятия', 14.4, 'DejaVuSans-Bold', self.accent)
        for j, text in enumerate([
            '1. Из x² = 7x получаем x(x − 7) = 0. Подходят 0 и 7.',
            'Если разделить на x, мы потеряем ноль.',
            '2. Из (x − 2)² = 5(x − 2) получаем (x − 2)(x − 7) = 0.',
            'Здесь деление на x − 2 убрало бы корень 2. Второй корень равен 7.',
            'Проверка при x = 2 даёт 0 = 0, при x = 7 получаем 25 = 25.',
        ]):
            self.text(31, 51, 574+j*23+(8 if j>=2 else 0), text, 12.05)
        self.text(31, 51, 715, 'К первому занятию  ·  с. 4', 11, 'DejaVuSans-Bold', self.accent)
        self.text(31, 295, 715, 'Другой тип  ·  с. 130', 11, 'DejaVuSans-Bold', self.accent)
        self.add_link(31, (49, 696, 280, 729), 4)
        self.add_link(31, (284, 696, 531, 729), 130)
        # Preserve the original typeset roots, follow them with the missing derivation.
        self.box(159, (50, 273, 531, 380), self.pale)
        self.text(159, 61, 293, 'Откуда взялись значения k?', 12.2, 'DejaVuSans-Bold', self.accent)
        self.text(159, 61, 314, 'Разделим границы и корни на π. Получим −2 ≤ ±1/3 + 2k ≤ 1.', 11.8)
        self.text(159, 61, 337, 'Знак «+»     −7/6 ≤ k ≤ 1/3. Подходят целые k = −1 и k = 0.', 12)
        self.text(159, 61, 360, 'Знак «−»     −5/6 ≤ k ≤ 2/3. Подходит только k = 0.', 12)
        self.substitute(159, 'Соседние значения выходят', '−1 и 0, со знаком минус только 0. Обоснование приведено ниже.')
        self.substitute(159, 'границы. На отрезке получаем', 'На отрезке получаем корни', 262)

    def save(self, path):
        self.retitle()
        self.route()
        self.start_base() if self.base else self.start_profile()
        mem = io.BytesIO()
        canvas = Canvas(mem, invariant=True, pageCompression=True)
        pages = sorted(self.commands)
        for n in pages:
            pw, ph = self.doc[n-1].rect[2:]
            canvas.setPageSize((pw, ph))
            for cmd, *args in self.commands[n]:
                if cmd == 'box':
                    r, color = args
                    canvas.setFillColor(HexColor(color))
                    canvas.rect(r.x0, ph-r.y1, r.width, r.height, fill=1, stroke=0)
                else:
                    x, y, s, size, name, color = args
                    canvas.setFont(name, size)
                    canvas.setFillColor(HexColor(color))
                    canvas.drawString(x, ph-y, s)
            canvas.showPage()
        canvas.save()
        with fitz.open('pdf', mem.getvalue()) as overlay:
            for i, n in enumerate(pages):
                p = self.doc[n-1]
                links = self.link_list(n)
                # Link annotations can be shared by several pages after garbage=4.
                # Detach only this page. delete_link() would invalidate other pages.
                keep = [str(x) + ' 0 R' for x, k, _ in p.annot_xrefs() if k != fitz.PDF_ANNOT_LINK]
                self.doc.xref_set_key(p.xref, 'Annots', '[' + ' '.join(keep) + ']')
                p = self.doc.reload_page(p)
                for r in self.redact[n]:
                    p.add_redact_annot(r, fill=False, cross_out=False)
                if self.redact[n]:
                    p.apply_redactions(images=0, graphics=0)
                p.show_pdf_page(p.rect, overlay, i)
                p = self.doc.reload_page(p)
                for ln in links:
                    p.insert_link(ln)
        self.doc.save(path, garbage=4, deflate=True, use_objstms=1, no_new_id=True)
        self.doc.close()

    def check(self, pdf, directory, qr=False):
        doc = fitz.open(pdf)
        assert len(self.prev) == len(doc)
        toc = self.prev.get_toc()
        for row in toc:
            for a, b in TITLES[self.tag].items():
                row[1] = row[1].replace(a, b)
        assert doc.get_toc() == toc
        report = dict(pages=len(doc), edited=len(self.commands), bookmarks=len(toc),
                      internal=0, external=0, qr_found=0, qr_decoded=0)
        outside = []
        def link_signature(ln):
            return (ln['kind'], ln.get('page', -1), ln.get('uri', ''),
                    tuple(round(c, 2) for c in ln['from']),
                    tuple(round(c, 2) for c in ln.get('to', ())))
        for num, p in enumerate(doc, 1):
            links = p.get_links()
            expected = self.link_list(num)
            def counts(ls):
                return Counter(link_signature(z) for z in ls)
            assert counts(links) == counts(expected), (self.tag, num, counts(expected)-counts(links), counts(links)-counts(expected))
            old = self.prev[num-1]
            assert counts(z for z in old.get_links() if 'uri' in z) == counts(z for z in links if 'uri' in z)
            for link in links:
                if 'page' in link:
                    assert 0 <= link['page'] < len(doc)
                    report['internal'] += 1
                else:
                    assert link.get('uri')
                    report['external'] += 1
                assert p.rect.contains(link['from'])
                r = link['from']
                if link.get('uri') and r.width>30 and abs(r.width/r.height-1)<.15:
                    report['qr_found'] += 1
            if num in self.commands:
                text = compact(p.get_text())
                for cmd in self.commands[num]:
                    if cmd[0] == 'text':
                        assert compact(cmd[3]) in text, (num, cmd[3])
                assert all(z not in text for z in TITLES[self.tag]), num
            # Compare every rendered page with source and mask only the edited regions.
            def render(page):
                pmx = page.get_pixmap(matrix=fitz.Matrix(1,1), alpha=False)
                return Image.frombytes('RGB',(pmx.width,pmx.height),pmx.samples)
            before, after = render(old), render(p)
            diff = ImageChops.difference(before, after)
            mask = ImageDraw.Draw(diff)
            for area in self.areas[num]:
                mask.rectangle(tuple((area+(-3,-3,3,3)).irect),fill=(0,0,0))
            if diff.getbbox():
                # MuPDF may round antialiasing slightly differently after
                # normalising the page's graphics state during text redaction.
                ink = diff.convert('L').point(lambda v: 255 if v > 16 else 0)
                outside.append((num, ink.histogram()[255], ink.getbbox()))
            if num in self.commands:
                after.save(directory/f'{self.tag}-{num:03}.png')
        report['rendered'] = len(doc)
        report['unmasked_pixels'] = sum(i[1] for i in outside)
        if report['unmasked_pixels']:
            print(self.tag,'render comparison', [i for i in outside if i[1]][:15],flush=True)
        assert report['unmasked_pixels'] == 0, outside[:10]
        for row in self.rows:
            def destinations(p):
                return [z['page']+1 for z in doc[p-1].get_links() if 'page' in z]
            idx, m, dest, ab, ans = (row[k] for k in ['index','lesson','independent','pair','answer'])
            idx_links = [z for z in doc[idx-1].get_links() if z['from'].x0 >=475 and 190<z['from'].y0<670]
            assert sorted(idx_links,key=lambda z:z['from'].y0)[row['number']-1]['page']+1 == dest
            for pg in range(m, m+3):
                assert idx in destinations(pg) and dest in destinations(pg)
                assert f"Практика №{row['number']} · {dest}" in compact(doc[pg-1].get_text())
            assert ab in destinations(m+2)
            assert row['pair_to'] in destinations(ab)
            assert m in destinations(dest) and ans in destinations(dest) and dest in destinations(ans)
            assert row['independent_title'] in compact(doc[dest-1].get_text())
        report['methods'] = len(self.rows)
        if qr:
            report['qr_decoded'] = check_qr(doc, directory, self.tag)
            assert report['qr_decoded'] == report['qr_found']
        doc.close()
        return report


def check_qr(doc, directory, tag):
    # Decode the *rendered* codes rather than checking only the link rectangles.
    with tempfile.TemporaryDirectory(dir=directory) as folder:
        requests = []
        for p in doc:
            for ln in p.get_links():
                r, uri = ln['from'], ln.get('uri')
                if not uri or r.width <= 30 or abs(r.width/r.height-1)>=.15:
                    continue
                pix = p.get_pixmap(clip=r+(-6,-6,6,6),matrix=fitz.Matrix(6,6),alpha=False)
                a = Image.frombytes('RGB',(pix.width,pix.height),pix.samples).convert('RGBA')
                path = Path(folder)/str(len(requests))
                path.write_bytes(a.tobytes())
                requests.append([p.number+1,str(path),a.width,a.height,uri])
        js = """
        const fs=require('node:fs'), decode=require('jsqr'), result=[];
        for(const [page,file,w,h,expected] of JSON.parse(fs.readFileSync(0,'utf8'))){
          const qr=decode(new Uint8ClampedArray(fs.readFileSync(file)), w,h);
          if(!qr || qr.data!==expected)throw Error('QR mismatch p. '+page);
          result.push({page,url:qr.data});
        }
        console.log(JSON.stringify(result));
        """
        out = subprocess.run(['node','-e',js],input=json.dumps(requests),text=True,
                             check=True,stdout=subprocess.PIPE)
        codes = json.loads(out.stdout)
        (directory/(tag+'-qr.json')).write_text(json.dumps(codes,indent=2,ensure_ascii=False))
        return len(codes)


def check_math():
    assert (5+4*6,24-3*5) == (29,9)
    assert (F(1,3)+F(1,6), F(1,4)+F(1,8)) == (F(1,2),F(3,8))
    assert (3-12, -6+10) == (-9,4)
    assert (round(8.36,1),round(2.94,1)) == (8.4,2.9)
    assert (3**3, 2**6) == (27,64)
    assert (60*F(15,100),85*F(20,100)) == (9,17)
    for h in (0,2):
        assert [x for x in range(-12,13) if (x-h)**2 == (7-h)*(x-h)] == [h,7]
    roots = []
    for sign,k0,k1 in [(1,F(-7,6),F(1,3)),(-1,F(-5,6),F(2,3))]:
        assert ((-2-F(sign,3))/2,(1-F(sign,3))/2) == (k0,k1)
        ks = [k for k in range(-5,6) if k0<=k<=k1]
        assert ks == ([-1,0] if sign>0 else [0])
        roots += [F(sign,3)+2*k for k in ks]
    assert sorted(roots) == [F(-5,3),F(-1,3),F(1,3)]
    assert 48-40 == 40-32 == 8
    assert [k for k in range(1,21) if k%3==0 and k%4==0] == [12]
    assert 6*36+2*2*36 == 360 and 45*60/1000 == 2.7


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source', type=Path, required=True, help='Root of original site snapshot')
    parser.add_argument('--out', type=Path, default=ROOT, help='Target site root')
    parser.add_argument('--checks', type=Path, required=True, help='Working directory for evidence')
    parser.add_argument('--fonts', type=Path, default=Path('/usr/share/fonts/truetype'))
    parser.add_argument('--qr', action='store_true', help='Decode QR images with jsqr')
    args = parser.parse_args()
    assert args.source.resolve() != args.out.resolve(), 'Source and output roots must differ'
    args.checks.mkdir(exist_ok=True,parents=True)
    (args.out/'books').mkdir(exist_ok=True,parents=True)
    register(args.fonts)
    check_math()
    rows, report, ready = [], {}, []
    with tempfile.TemporaryDirectory(dir=args.checks) as work:
        for tag in TOPICS:
            name = f'MathExam_{tag}_2027.pdf'
            src = args.source/'books'/name
            assert hashlib.sha256(src.read_bytes()).hexdigest() == SOURCE_SHA[tag], f'Unexpected source: {src}'
            e = Edition(tag,src)
            candidate = Path(work)/name
            e.save(candidate)
            print(tag, 'rendering and verifying', flush=True)
            report[tag] = e.check(candidate, args.checks, args.qr)
            print(tag,report[tag],flush=True)
            rows.extend(e.rows)
            ready.append(candidate)
        assert len(rows) == 40
        with (args.checks/'book-methods.csv').open('w', encoding='utf-8-sig',newline='') as fp:
            w = csv.DictWriter(fp,list(rows[0].keys()))
            w.writeheader()
            w.writerows(rows)
        (args.checks/'book-checks.json').write_text(json.dumps(report,indent=2,ensure_ascii=False))
        for file in ready:
            dest = args.out/'books'/file.name
            dest.write_bytes(file.read_bytes())
            print(dest, hashlib.sha256(dest.read_bytes()).hexdigest())


if __name__ == '__main__':
    main()
