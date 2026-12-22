"""Build a standalone pupil copy, never edit or activate a printed address."""
import json
from pathlib import Path
import sys
from exercises import book
from mistakes import verify
from teaching import work

# Retain the original review inputs in mistakes.py. Only the edited cues go to pupils.
EDITED = {
    "d01": "Посмотри на равенство по теореме Пифагора. Ты нашёл квадрат длины касательной или саму длину?",
    "35": "Проверь число групп. Если пропустил одну, прибавь первый множитель ещё раз.",
    "45": "Начальная цена — 100%. Вычти процент скидки из 100%. Какому проценту соответствует известная цена?",
}

PAGES79 = {"01": [4], "52": [5, 79], "d03": [64], "d01": [66]}


def render(root):
    cards = book(root)
    feedback = verify(cards)
    exported = []
    for record in cards:
        clean = {name: record[name] for name in ("title", "pages", "key", "current", "hint", "problems")}
        clean["alternate"] = PAGES79.get(record["key"], record["pages"])
        case = feedback[record["key"]]
        clean["cue"] = EDITED.get(record["key"],case["cue"])
        clean["problems"] = [dict(item, wrong=wrong, proof=work(record["key"], item))
                             for item,wrong in zip(record["problems"],case["wrong"],strict=True)]
        exported.append(clean)
    data = json.dumps(exported, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
    html = Path(__file__).with_name("lesson.html.in").read_text()
    if html.count("@@CARDS@@") != 1:
        raise ValueError("ambiguous template")
    return html.replace("@@CARDS@@", data)


if __name__ == "__main__":
    sys.stdout.write(render(sys.argv[1]))
