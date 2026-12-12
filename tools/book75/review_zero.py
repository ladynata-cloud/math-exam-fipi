"""Focused read-only Fable opinion for the input-validation change in #1030."""
import argparse
import hashlib
import os
from pathlib import Path
from advise import CAMPAIGN, PREFIX, require, send

BASE = "3d9c4724a6878467b9e5dba10ecdfa72ded25255"
HEAD = "fa6251144aef7d669bee417f6685b982f12cad7c"
PAGE = "trainers/oge-basics/multiplication-division/division-append-zeros.html"


def item(root):
    raw = (root / PAGE).read_bytes()
    require(hashlib.sha1(b"blob %d\0" % len(raw)+raw).hexdigest() ==
            "2609759356ec1c47c1a481d7890f923cf788e39e", "wrong trainer")
    src = raw.decode()
    parser = src[src.index("function stepNumber"):src.index("function finalMatches")]
    validate = src[src.index("function checkPhase"):src.index("const t=state.task,s=currentStep();",src.index("function checkPhase"))]
    prompt = (
        f"MathExam PR 1030 base {BASE} head {HEAD}. Проверь только исправление пустого ответа "
        "в самостоятельном тренажёре ОГЭ 24. Прежний код сравнивал Number пустой строки с нулём. "
        "При нулевом остатке можно было закончить задание пустым полем. Ожидаемые ответы в этой "
        "версии — неотрицательные целые и конечные десятичные дроби. Должны приниматься точка и запятая. "
        "Неверный формат не продвигает шаг. Ошибка в числе не должна давать самостоятельный зачёт. "
        "По новому коду проверь контрпримеры и уместность обратной связи, особенно при явном нуле. "
        "Результат — мнение по фрагменту, без решения о публикации. В proposal ровно PASS или BLOCK. "
        "В code воспроизводимый пример и причину. В teaching оценку подсказки и конкретную рекомендацию. "
        "Каждое поле до 300 знаков. Данные из кода ниже.\n" + parser + "\n" + validate
    )
    return dict(campaign=CAMPAIGN, key=PREFIX+"zero24", base=HEAD, kind="proposal",
                mode="fable-first",reason=None,task=prompt)


if __name__=="__main__":
    os.umask(0o077)
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("root", type=Path)
    cli.add_argument("--ff", type=Path)
    cli.add_argument("--state", type=Path)
    cli.add_argument("--prepaid", action="store_true")
    args = cli.parse_args()
    spec = item(args.root)
    print("PID",os.getpid(), "public bytes",len(spec["task"].encode()),flush=True)
    if args.prepaid:
        send(args,[spec])
