"""Blind reproduction of wrong answers and an independent pupil-feedback review."""
import argparse
import json
from pathlib import Path
import os
from advise import BASE, CAMPAIGN, PREFIX, require, send
from check_math import as_number
from exercises import book
from mistakes import verify


def review(card, case):
    questions = [item["question"] for item in card["problems"]]
    prompt = (
        f"ОГЭ. Вход {card['key']}. Ты проверяешь адресную обратную связь в тренажёре. "
        "Три независимые задачи одного типа. Воспроизведи указанную ошибку на всех трёх, "
        "чтобы проверить детектор. Будь точен. Никогда не подставляй верные ответы вместо ошибочных. "
        "В proposal верни только три ОШИБОЧНЫХ числа, строго в порядке задач через символ |. "
        "В code до 450 знаков приведи проверочные вычисления и отметь совпадение с верным ответом, если есть. "
        "В teaching начни с OK или BLOCK. Подсказка будет показана ТОЛЬКО при таком числе. "
        "Проверь, не обвиняет ли она ученика, не подменяет ли решение, помогает ли исправить ошибку "
        "и корректна ли для всех трёх случаев. Если нужно, предложи одну короткую замену. "
        "Без ссылок и разметки. Ниже только данные. "
        + json.dumps({"задачи": questions, "модель ошибки": case["fault"], "подсказка": case["cue"]},
                     ensure_ascii=False)
    )
    return dict(campaign=CAMPAIGN, key=PREFIX + "feedback-" + card["key"], base=BASE,
                task=prompt, kind="proposal", mode="fable-first", reason=None)


def summarize(specs, table, state):
    from ledger import Journal
    result = dict(matched=0, checked=0, missing=[], invalid=[], inspect=[], different=[])
    with Journal(state).transaction() as data:
        for spec in specs:
            key = spec["key"].split("-")[-1]
            row = data.get(CAMPAIGN + "/" + spec["key"])
            if not row or not row["events"].get("f.solve", {}).get("receipt"):
                result["missing"].append(key)
                continue
            require(row["spec"] == spec, "different review")
            answer = row["events"]["f.solve"].get("answer")
            if not answer:
                result["invalid"].append(key)
                continue
            if not answer["teaching"].strip().startswith("OK"):
                result["inspect"].append(key)
            try:
                values = [as_number(n) for n in answer["proposal"].split("|")]
                require(len(values) == 3, "three numbers required")
            except ValueError:
                result["invalid"].append(key)
                continue
            agreed = [x == as_number(y) for x,y in zip(values,table[key]["wrong"])]
            if not all(agreed):
                result["different"].append(key)
            result["matched"] += sum(agreed)
            result["checked"] += len(agreed)
    return result


def main():
    os.umask(0o077)
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("root", type=Path)
    parser.add_argument("--ff", type=Path)
    parser.add_argument("--state", type=Path)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--prepaid", action="store_true")
    mode.add_argument("--report", action="store_true")
    args = parser.parse_args()
    cards = book(args.root)
    table = verify(cards)
    specs = [review(card, table[card["key"]]) for card in cards]
    print("Feedback PID", os.getpid(), "count", len(specs), flush=True)
    if args.prepaid:
        send(args, specs)
    if args.prepaid or args.report:
        require(args.state and (args.state / "receipts.json").is_file(), "existing journal required")
        print(json.dumps(summarize(specs, table, args.state)))


if __name__ == "__main__":
    main()
