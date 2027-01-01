"""python3 -B test_bench.py /path/to/original/fable-818-intake.zip"""
import contextlib
import io
import json
import os
from pathlib import Path
import socket
import sys
import tempfile
import unittest
from unittest.mock import patch

import bench
from verify_math import verify


def reply(job, content):
    return dict(id="offline-"+job["id"], model=bench.MODEL,
                choices=[dict(finish_reason="stop",message=dict(content=content))],
                usage=dict(prompt_tokens=10, completion_tokens=5, total_tokens=15))


def entry(job, review):
    return dict(id=job["id"], state="done", attempts=1, receipt=json.dumps(reply(job,review)))


class Benchmark(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.bank=bench.load_bank()
        cls.jobs,cls.rows,cls.digest=bench.design(cls.bank,"pilot")

    def test_math(self):
        self.assertEqual(verify(),50)

    def test_design(self):
        jobs, rows, key=bench.design(self.bank,"full")
        self.assertEqual((len(jobs),len(rows)),(301,300))
        self.assertEqual(len(self.jobs),25)
        self.assertTrue(set(j["id"] for j in self.jobs)<=set(j["id"] for j in jobs))
        self.assertNotEqual(key,self.digest)
        self.assertEqual(self.digest,bench.design(self.bank,"pilot")[2])
        for job,case_id,v,m in rows:
            c=self.bank[case_id]
            self.assertNotIn(case_id,job["prompt"])
            for pos,_,rubric in c.faults.values():
                self.assertNotIn(rubric,job["prompt"])
            self.assertEqual(sum(a!=b for a,b in zip(c.steps,c.candidate(v))),int(v!="ok"))
        self.assertEqual(len({j["request_key"] for j in jobs}),301)

    def test_perfect_reviews(self):
        jobs,rows,_=bench.design(self.bank,"full")
        ledger={}
        for j,i,v,_ in rows:
            c=self.bank[i]
            findings=[] if v=="ok" else [dict(step=c.faults[v][0],reason=c.faults[v][2])]
            ledger[j["id"]]=entry(j,json.dumps(dict(findings=findings,check=c.answer)))
        r,a=bench.evaluate(self.bank,rows,ledger)
        self.assertEqual(len(a),300)
        self.assertEqual(r["paired"]["both"],150)
        for s in r["methods"].values():
            self.assertEqual((s["tp"],s["fp"],s["strict_pass"],s["total_tokens"]),(100,0,150,2250))

    def test_always_accept(self):
        ledger={j["id"]:entry(j,json.dumps(dict(findings=[],check=self.bank[i].answer))) for j,i,_,_ in self.rows}
        report,_=bench.evaluate(self.bank,self.rows,ledger)
        for s in report["methods"].values():
            self.assertEqual((s["strict_pass"],s["recall_all_planned_faults"],s["clean_flagged"]),(6,0,0))

    def test_false_step_correct_number(self):
        rows=[r for r in self.rows if r[2]=="A"][:1]
        j,i,v,m=rows[0]
        pos=self.bank[i].faults[v][0]
        wrong=1+pos%3
        ledger={j["id"]:entry(j,json.dumps(dict(findings=[dict(step=wrong,reason="ошибка")],check=self.bank[i].answer)))}
        r,_=bench.evaluate(self.bank,[*rows,*[e for e in self.rows if e[1:3]==(i,v) and e[3]!=m]],ledger)
        s=r["methods"][m]
        self.assertEqual((s["tp"],s["fp"],s["missed_or_unanswered"],s["check_ok"],s["strict_pass"]),(0,1,1,1,0))
        self.assertEqual(r["paired"]["incomplete"],1)

    def test_false_alarm_on_valid_proof_and_wrong_check(self):
        ledger={}
        for j,i,v,m in self.rows:
            case=self.bank[i]
            if m=="verify":
                marks=[] if v=="ok" else [dict(step=case.faults[v][0],reason="Причина")]
                answer=case.answer
            else:
                marks=[dict(step=1 if v=="ok" else case.faults[v][0],reason="Замечание")]
                answer=case.answer+int(v!="ok")
            ledger[j["id"]]=entry(j,json.dumps(dict(findings=marks,check=answer)))
        report,_=bench.evaluate(self.bank,self.rows,ledger)
        d=report["methods"]["direct"]
        self.assertEqual((d["clean_false_alarm_rate_parsed"],d["tp"],d["fp"],d["strict_pass"]),(1,6,6,0))
        self.assertEqual(report["paired"]["verify_only"],12)

    def test_strict_json_and_missing(self):
        for content in ('{}','no JSON','{"findings":[],"check":true}','{"findings":[],"check":1,"check":2}',
                        '{"findings":[{"step":1,"reason":" " }],"check":0}',
                        '{"findings":[{"step":4,"reason":"x"}],"check":0}',
                        '{"findings":[{"step":1,"reason":"x"},{"step":1,"reason":"y"}],"check":0}'):
            with self.assertRaises(ValueError):
                bench.decode_review(content)
        j,i,v,m=self.rows[0]
        r,_=bench.evaluate(self.bank,self.rows,{j["id"]:entry(j,"invalid")})
        self.assertEqual((r["methods"][m]["invalid"],r["methods"][m]["missing"],
                          r["methods"][m]["total_tokens"]),(1,11,15))

    def test_reasons_require_independent_rating(self):
        j,i,v,m=next(r for r in self.rows if r[2]=="A")
        c=self.bank[i]
        bad=dict(findings=[dict(step=c.faults[v][0],reason="Земля плоская.")],check=c.answer)
        report,a=bench.evaluate(self.bank,self.rows,{j["id"]:entry(j,json.dumps(bad))})
        self.assertEqual(report["methods"][m]["strict_pass"],1)
        grading=[dict(blind_id=j["id"],reason_ok=False,extra_false_claims=1)]
        r=bench.rated_summary(self.rows,a,grading)[m]
        self.assertEqual((r["rated"],r["reason_ok"],r["extra_false_claims"]),(1,0,1))
        self.assertNotIn("method",a[0])
        with self.assertRaises(ValueError):
            bench.rate_reasons(a,grading+grading)

    def test_receipt_accounting(self):
        j=self.jobs[1]
        good=entry(j,"{}")
        duplicate=dict(good,state="hold")
        unknown=dict(attempts=1,state="reserved",receipt=None)
        zero=dict(attempts=3,state="hold",receipt=None,note="Confirmed zero-charge 429; attempts=3")
        self.assertEqual(bench.billed([good,duplicate,unknown,zero]),
                         dict(known_total_tokens=15,distinct_receipts=1,attempts_without_known_usage=1))

    def test_engine_and_replay(self):
        e=bench.pinned_engine(ARCHIVE)
        bench.verify_payloads(e,self.jobs)
        emitted=[]
        def offline(job):
            emitted.append(job["id"])
            return reply(job,"5" if job["probe"] else '{"findings":[],"check":0}')
        with tempfile.TemporaryDirectory() as d:
            state=Path(d)
            self.assertTrue(e.dispatch(state,self.jobs,2,offline))
            self.assertTrue(e.dispatch(state,self.jobs,2,offline))
            self.assertEqual(len(emitted),25)
            full,_,_=bench.design(self.bank,"full")
            self.assertTrue(e.dispatch(state,full,2,offline))
            self.assertEqual(len(emitted),301)
            self.assertEqual(bench.billed(e.snapshot(state))["known_total_tokens"],301*15)
            # Select the exact pilot again after expansion. Even an approved smaller
            # scope cannot send old pending jobs outside the supplied manifest.
            argv=["bench.py","run","--engine",str(ARCHIVE),"--approve-plan",self.digest]
            with patch.object(bench,"STATE_ROOT",state),patch.object(sys,"argv",argv),patch.object(e.runner,"KEY","test"),patch.dict(os.environ,CODESPACE_NAME=e.CODESPACE):
                with self.assertRaisesRegex(ValueError,"расширенный"):
                    bench.main()
            with patch.object(bench,"STATE_ROOT",state),patch.object(sys,"argv",["bench.py","score","--engine",str(ARCHIVE)]),contextlib.redirect_stdout(io.StringIO()) as out:
                self.assertEqual(bench.main(),0)
            self.assertEqual(json.loads(out.getvalue())["ledger_including_probe"]["distinct_receipts"],25)

    def test_approval_and_bad_zip(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/"bad.zip"
            p.write_bytes(b"not the engine")
            with self.assertRaises(ValueError):
                bench.pinned_engine(p)
            with patch.object(sys,"argv",["bench.py","run","--engine",str(ARCHIVE)]),patch.object(bench,"STATE_ROOT",Path(d)/"private"):
                with self.assertRaisesRegex(ValueError,"подтверждённый"):
                    bench.main()
                self.assertFalse((Path(d)/"private").exists())


if __name__=="__main__":
    if not __debug__ or len(sys.argv)!=2:
        raise SystemExit(__doc__)
    ARCHIVE=Path(sys.argv.pop()).resolve()
    with patch.object(socket.socket,"connect",side_effect=AssertionError("network disabled")), patch.object(socket,"getaddrinfo",side_effect=AssertionError("DNS disabled")):
        unittest.main()
