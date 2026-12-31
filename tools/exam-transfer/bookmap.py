"""Topic index for pages with numbered chapters, exercises and answer sections.

Page numbers refer to the published PDFs (79, 258 and 293 pages), not to
physical folios or the short overview editions. A page can span two chapters.
Do not guess a neighbouring number for the preface, dictionary, etc.
"""


def pages(course):
    result = {i: set() for i in range(1, course.count + 1)}

    def add(n, first, last=None):
        result[n].update(range(first, (last or first) + 1))

    def spread(first, *numbers):
        for page, ids in enumerate(numbers, first):
            for n in ids:
                add(n, page)

    def groups(first, size, count, start=1):
        for i in range(count):
            add(start + i, first + i // size)

    if course.key == "oge":
        for n in range(1, 6):
            add(n, 14, 28)
        for n, end in enumerate(
            (
                30,
                31,
                33,
                34,
                36,
                38,
                39,
                44,
                48,
                49,
                51,
                52,
                54,
                55,
                57,
                59,
                60,
                62,
                64,
                66,
            ),
            6,
        ):
            add(n, course.chapters[n - 1], end)
        for n in result:
            add(n, 68)
        for i, n in enumerate((21, 22, 24, 25)):
            add(n, 67)
            add(n, 69 + i)
    elif course.key == "base":
        for n, begin in enumerate(course.chapters, 1):
            end = course.chapters[n] - (0 if n in (1, 2) else 1) if n < 21 else 79
            add(n, begin, end)
            add(n, 80)
            add(n, 107 + n)
            add(n, 150 + 3 * (n - 1), 152 + 3 * (n - 1))
        add(1, 1)
        add(14, 4)
        spread(7, (1, 14, 15, 16))
        add(15, 87, 88)
        add(20, 89, 90)
        spread(
            91,
            (1, 2),
            (3, 4),
            (5, 6),
            (7, 8),
            (9,),
            (10,),
            (11,),
            (12,),
            (13,),
            (14, 15),
            (16,),
            (17,),
            (18,),
            (19,),
            (20,),
            (21,),
        )
        spread(129, (7, 9))
        spread(148, (7, 9))
        groups(130, 2, 21)
        for first in (141, 213, 220, 227):
            groups(first, 3, 21)
        for n, first in ((8, 235), (9, 240), (14, 245)):
            add(n, first, first + 4)
        add(14, 250)
        add(5, 258)
        spread(251, (15,), (2, 3), (9, 12), (17,), (18,), (19, 21), (20,), (20,))
    else:
        for n, begin in enumerate(course.chapters, 1):
            add(n, begin, course.chapters[n] - 1 if n < 19 else 85)
            add(n, 124 + n)
            add(n, 164 + 3 * (n - 1), 166 + 3 * (n - 1))
        spread(
            86,
            (1, 2, 3, 4, 5),
            (5, 6, 7, 8, 9, 10),
            (10, 11, 12),
            (13, 14),
            (14,),
            (14, 15),
            (15, 16),
            (16, 17),
            (17, 18),
            (18,),
            (18, 19),
            (19,),
        )
        add(6, 1)
        spread(4, (6, 13))
        spread(98, (13, 14, 15), (15, 16, 17, 18), (18, 19))
        add(13, 108, 109)
        add(19, 110, 111)
        groups(112, 1, 12)
        spread(144, (8, 12))
        spread(162, (8, 12))
        groups(145, 2, 19)
        groups(155, 3, 12)
        spread(159, (13, 14), (15, 16), (17, 18, 19))
        groups(221, 3, 19)
        for first in (228, 239):
            groups(first, 3, 12)
            groups(first + 4, 1, 7, 13)
        add(5, 251, 255)
        add(8, 256, 260)
        for n in range(13, 20):
            add(n, 261 + (n - 13) * 3, 263 + (n - 13) * 3)
        add(13, 282)
        spread(
            283,
            (2, 14),
            (3, 14),
            (15,),
            (16,),
            (17,),
            (18,),
            (18,),
            (18,),
            (19,),
            (19,),
            (19,),
        )
    return result
