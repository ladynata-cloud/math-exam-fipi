"""One catalogue for the three books and the 65 discussion sheets."""

import json
from dataclasses import dataclass
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
OUT = ROOT / "books" / "ponimanie" / "exam"
SITE = "https://mathexam.space"
PUBLIC = SITE + "/books/ponimanie/exam/"
AUTHOR = "Наталья Алябьева"
TITLE = "Проверка на понимание"
STEPS = (
    ("start", "Первая задача", "first"),
    ("change", "Меняем условие", "second"),
    ("later", "Через 3–5 дней", "third"),
)
FIELDS = (
    "n",
    "page",
    "title",
    "aim",
    "start",
    "change",
    "later",
    "first",
    "second",
    "third",
    "trap",
    "ask",
    "next",
)


@dataclass(frozen=True)
class Course:
    key: str
    name: str
    subtitle: str
    book: str
    file: str
    length: int
    color: str
    tint: str
    chapters: tuple

    @property
    def count(self):
        return len(self.chapters)

    @property
    def pdf(self):
        return "/books/" + self.file + ".pdf"

    def path(self, n):
        if self.key == "oge":
            return "/books/oge-practice/?edition=79&task=" + str(n)
        return f"/books/ege/{self.key}.html#n{n}"

    def data(self):
        rows = json.loads((HERE / (self.key + ".json")).read_text(encoding="utf-8"))
        assert [r["n"] for r in rows] == list(range(1, self.count + 1)), self.key
        for r in rows:
            assert set(r) == set(FIELDS), (self.key, r["n"], set(r) ^ set(FIELDS))
            assert isinstance(r["page"], int) and 1 <= r["page"] <= self.length
            for name in FIELDS[2:]:
                v = r[name]
                assert isinstance(v, str) and v.strip() == v and v and "\n" not in v, (
                    self.key,
                    r["n"],
                    name,
                )
        return rows


COURSES = (
    Course(
        "oge",
        "ОГЭ",
        "9 класс",
        "Курс молодого ОГЭшника",
        "kurs-molodogo-ogeshnika",
        79,
        "#006456",
        "#e4f3ed",
        (
            15,
            15,
            15,
            15,
            15,
            28,
            30,
            31,
            33,
            35,
            36,
            38,
            40,
            44,
            48,
            49,
            51,
            52,
            54,
            56,
            57,
            59,
            60,
            62,
            65,
        ),
    ),
    Course(
        "base",
        "ЕГЭ · база",
        "11 класс",
        "Курс молодого ЕГЭшника. База",
        "MathExam_Baza_2027",
        258,
        "#8e431e",
        "#fcecdc",
        (
            8,
            11,
            13,
            17,
            20,
            23,
            26,
            31,
            34,
            38,
            42,
            46,
            50,
            53,
            56,
            59,
            62,
            65,
            69,
            72,
            76,
        ),
    ),
    Course(
        "profile",
        "ЕГЭ · профиль",
        "11 класс",
        "Курс молодого ЕГЭшника. Профиль",
        "MathExam_Profil_2027",
        293,
        "#3a4793",
        "#eaecfc",
        (9, 14, 19, 23, 26, 29, 32, 35, 40, 43, 46, 52, 55, 58, 64, 68, 72, 77, 82),
    ),
)


def row_id(course, row):
    return f"{course.key}-{row['n']}"


def row_link(course, row):
    return f"{course.key}.html#n{row['n']}"


def teacher_page(n):
    """Cover, method, contents, then pairs (pupil on left, teacher on right)."""
    return 3 + 2 * n


def board_link(course, row, step):
    key = row_id(course, row)
    return (
        ("repeat.html#" if step == "later" else "class.html#")
        + key
        + ("-b" if step == "change" else "")
    )
