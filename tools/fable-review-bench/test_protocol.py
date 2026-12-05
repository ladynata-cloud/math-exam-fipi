"""Offline regression tests for the layered review protocol."""
import contextlib
import copy
import io
import socket
import sqlite3
import tempfile
import json
import unittest
from unittest.mock import patch
from pathlib import Path
import sys

import bench
from review_protocol import check_claim, extract_review, score_layers
from test_bench import entry


class Protocol(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.bank = bench.load_bank()
        cls.jobs, cls.rows, cls.plan = bench.design(cls.bank, "full", "v2")

    def score(self, case_id, variant, content, decisions=None):
        rows = [r for r in self.rows if r[1:3] == (case_id, variant)]
        case = self.bank[case_id]
        ledger = {j["id"]: entry(j, content) for j, *_ in rows}
        report, audits = score_layers({case_id: case}, rows, ledger, decisions or [])
        return report["methods"]["direct"], report["paired_math"], audits

    def decision(self, audit, **change):
        return dict(dict(blind_id=audit["blind_id"], reason_ok=True, inventory_complete=True,
                         false_objections=0, evidence="Сверены условие и все три строки решения.",
                         claims=[]), **change)

    def test_wrapped_and_plain(self):
        bare = '{"findings":[],"check":27}'
        for text, expected in [(bare, "strict"), ("\r\n"+bare+"\t", "strict"),
                               (f"```JSON\r\n{bare}\r\n```", "fence"),
                               ("Ответ\n```json\n"+bare+"\n```\nПроверим ещё.", "fence_and_text"),
                               ("Готово. "+bare+" Конец.", "surrounding_text")]:
            with self.subTest(text=text):
                mode, obj = extract_review(text)
                self.assertEqual(mode, expected)
                self.assertEqual(obj[:2], (set(), 27))

    def test_no_guessing_or_invalid_fields(self):
        bare = '{"findings":[],"check":27}'
        wrapped = '```json\n'+bare+'\n```'
        for text in [bare+bare, '['+bare+']', '{"wrapper":'+bare+'}', wrapped+'\n'+wrapped,
                     wrapped+'\n'+bare, "Ошибка "+bare[:-1], 'нет объекта', "```json\n"+bare,
                     wrapped.replace('"check":27', '"check":1,"check":27'),
                     wrapped.replace('"check":27', '"check":true'), '{} '+wrapped,
                     wrapped.replace('[]','[{"step":1,"reason":"r","reason":"s"}]'),
                     wrapped.replace('[]','[{"step":0,"reason":"r"}]'),
                     wrapped.replace('[]','[{"step":1,"reason":"r"},{"step":1,"reason":"s"}]')]:
            with self.subTest(text=text):
                self.assertEqual(extract_review(text), ("invalid", None))

    def test_real_pilot_examples_as_reconstructed_fixture(self):
        # Quotations in the archived report; this wrapper is synthetic.
        evidence = [("9 и семь единиц", [9]+[1]*7), ("5, две тройки и три единицы", [5,3,3,1,1,1]),
                    ("5 и одиннадцать единиц",[5]+[1]*11)]
        body = json.dumps({"findings":[{"step":3,"reason":"Перебор неполон."}],"check":27}, ensure_ascii=False)
        raw = "Примеры: " + ", ".join(x for x, _ in evidence) + "\n```json\n" + body + "\n```"
        before, _, audits = self.score("C01", "A", raw)
        self.assertEqual((before["strict"], before["extracted"], before["exact_steps_check"],
                          before["math_pending"]), (0, 1, 1, 1))
        self.assertFalse(any("method" in a for a in audits))
        self.assertEqual([sum(ns) for _, ns in evidence], [16,14,16])
        decisions = [self.decision(a, claims=[dict(quote=q, kind="c01_parts", parts=ns) for q, ns in evidence])
                     for a in audits]
        counts, paired, _ = self.score("C01", "A", raw, decisions)
        self.assertEqual((counts["claims_fail"], counts["math_fail"], paired["neither"]), (3, 1, 1))
        self.assertEqual(check_claim(dict(quote="x", kind="c01_parts", parts=[3]*5), {"case":"C01","raw":"x"}), "pass")
        for parts in ([4,11],[-1,1,15],[0,15]):
            self.assertEqual(check_claim(dict(quote="x", kind="c01_parts", parts=parts), {"case":"C01","raw":"x"}), "fail")

    def test_clean_false_objection_and_missed_root(self):
        for case_id, variant, findings in [("P02","ok",[{"step":2,"reason":"Ветвь пропущена."}]),
                                          ("P01","A",[])]:
            text = json.dumps(dict(findings=findings, check=self.bank[case_id].answer))
            _, _, audits = self.score(case_id, variant, text)
            c, _, _ = self.score(case_id, variant, text, [self.decision(a) for a in audits])
            self.assertEqual((c["strict"], c["correct_check"], c["math_fail"]), (1,1,1))
            self.assertEqual(c["clean_flagged"], int(variant=="ok"))
            self.assertEqual(c["missed_steps"], int(variant=="A"))

    def test_objection_outside_and_incomplete_checks(self):
        raw = 'В решении забыта ветвь.\n```json\n{"findings":[],"check":%d}\n```' % self.bank["P02"].answer
        _, _, audits = self.score("P02", "ok", raw)
        cases = [(dict(false_objections=1), "math_fail"), (dict(inventory_complete=False), "math_pending"),
                 (dict(claims=[dict(kind="manual", quote="забыта ветвь", verdict="unresolved",
                                    evidence="Требуется проверка граничного случая.")]), "math_pending")]
        for fields, metric in cases:
            counts, _, _ = self.score("P02","ok",raw,[self.decision(a, **fields) for a in audits])
            self.assertEqual(counts[metric], 1)
        with self.assertRaises(ValueError):
            self.score("P02", "ok", raw+" Другой текст", [self.decision(audits[0])])

    def test_fraction_check_and_bad_review_evidence(self):
        audit = {"raw":"Одна треть плюс две трети равна одному.", "case":"I01"}
        claim = dict(kind="arithmetic", quote=audit["raw"], op="+", left="1/3", right="2/3", result="1")
        self.assertEqual(check_claim(claim, audit), "pass")
        self.assertEqual(check_claim(dict(claim, result="1.2"), audit), "fail")
        self.assertEqual(check_claim(dict(claim, op="/", right="0"), audit), "fail")
        for changes in [dict(quote="чужая цитата"),dict(left="NaN"),dict(op="**")]:
            with self.assertRaises(ValueError):
                check_claim(dict(claim, **changes), audit)

    def test_300_synthetic_responses(self):
        ledger = {}
        for n, (job, case_id, variant, _) in enumerate(self.rows):
            c = self.bank[case_id]
            marks = [] if variant=="ok" else [dict(step=c.faults[variant][0],reason=c.faults[variant][2])]
            body = json.dumps(dict(findings=marks, check=c.answer), ensure_ascii=False)
            forms = (body, "```json\n"+body+"\n```", "Итог.\n```json\n"+body+"\n```")
            ledger[job["id"]] = entry(job,forms[n%3])
        report, audits = score_layers(self.bank,self.rows,ledger,[])
        self.assertEqual(sum(c["strict"] for c in report["methods"].values()), 100)
        self.assertEqual(report["paired_math"]["pending"], 150)
        report, _ = score_layers(self.bank,self.rows,ledger,[self.decision(a) for a in audits])
        self.assertEqual(report["paired_math"]["both"], 150)
        self.assertEqual(sum(c["math_pass"] for c in report["methods"].values()), 300)
        report, _ = score_layers(self.bank,self.rows,{},[])
        self.assertEqual(report["methods"]["direct"]["missing"], 150)

    def test_read_only_saved_receipts(self):
        jobs, rows, _ = bench.design(self.bank, "pilot")
        with tempfile.TemporaryDirectory() as tmp:
            journal = Path(tmp) / "receipts.sqlite3"
            with sqlite3.connect(journal) as db:
                db.execute("CREATE TABLE jobs(id, state, attempts, receipt, note)")
                for j, case_id, variant, _ in rows:
                    c = self.bank[case_id]
                    marks = [] if variant=="ok" else [dict(step=c.faults[variant][0], reason="Ошибка.")]
                    body = json.dumps(dict(findings=marks,check=c.answer))
                    record = entry(j, "```json\n"+body+"\n```")
                    db.execute("INSERT INTO jobs VALUES(:id,:state,:attempts,:receipt,NULL)", record)
            before = journal.read_bytes()
            argv = ["bench.py", "score", "--journal", str(journal)]
            with patch.object(sys,"argv",argv), patch.object(bench,"pinned_engine",side_effect=AssertionError), contextlib.redirect_stdout(io.StringIO()) as out:
                self.assertEqual(bench.main(), 0)
            report = json.loads(out.getvalue())
            self.assertEqual(report["ledger_including_probe"]["distinct_receipts"], 24)
            self.assertEqual(report["layers"]["methods"]["direct"]["extracted"], 12)
            self.assertEqual(report["layers"]["methods"]["verify"]["strict"], 0)
            self.assertEqual(journal.read_bytes(), before)

    def test_design_and_approval(self):
        old_jobs, _, old = bench.design(self.bank, "pilot")
        self.assertEqual(old, "09389bab40788a3a2022d76e1348af8ead927f8b40ef52f0c9cb36650a1d05f1")
        self.assertEqual((len(self.jobs), len(self.rows)), (301,300))
        self.assertEqual({j["id"] for j in old_jobs} & {j["id"] for j in self.jobs}, {self.jobs[0]["id"]})
        for _, case_id, v, m in self.rows:
            other = "verify" if m=="direct" else "direct"
            prompts = [bench.make_prompt(self.bank[case_id], v, method, "v2").split("\n\n",1)[1] for method in (m,other)]
            self.assertEqual(*prompts)
        modified = copy.deepcopy(self.bank)
        modified["P01"].faults["A"] = (1,"другой шаг","другой эталон")
        self.assertNotEqual(self.plan, bench.design(modified, "full", "v2")[2])
        engine = bench.pinned_engine(ARCHIVE)
        bench.verify_payloads(engine, self.jobs)
        argv = ["bench.py","run","--scope","full","--protocol","v2","--engine",str(ARCHIVE),"--approve-plan",old]
        with patch.object(engine,"dispatch",side_effect=AssertionError("network disabled")), patch.object(sys,"argv",argv):
            with self.assertRaisesRegex(ValueError, "подтверждённый"):
                bench.main()


if __name__ == "__main__":
    ARCHIVE = Path(sys.argv.pop()).resolve()
    with patch.object(socket.socket, "connect", side_effect=AssertionError("network disabled")), patch.object(socket, "getaddrinfo", side_effect=AssertionError("DNS disabled")):
        unittest.main()
