import json
import tempfile
import threading
import time
import unittest
from pathlib import Path

import cli
import engine
import provider
from profiles import roots

QA = {"cases": [[0,-2,2,-1,True],[0,-2,2,2,False],[1,-1,1,-1,True],[1,0,0,0,False]]}
CODE = {"title":"Отбор корней", "hint":"Найдите все целые индексы.",
        "explanation":"Корни x = πk. Здесь подходят k от −1 до 1.",
        "roots":[-2,0,2], "predicate":"lo <= offset + 2*k <= hi"}


class Campaign(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.home = Path(tmp.name)
        engine.init(self.home, 60000)
        self.db = engine.connect(self.home)
        self.addCleanup(self.db.close)
        self.db.execute("INSERT INTO jobs(profile,topic,lo,hi) VALUES('roots','sin-zero',-2,2)")
        self.db.commit()
        self.active = self.peak = 0
        self.lock = threading.Lock()

    def reply(self, body):
        with self.lock:
            self.active += 1
            self.peak = max(self.active,self.peak)
        time.sleep(0.03)
        role = body["messages"][0]["content"].rsplit("YOUR ASSIGNMENT: ",1)[1].split("\nCorrect the previous validation error:", 1)[0]
        answer = {"qa": QA, "code": CODE, "fix": CODE, "review":{"pass":True,"reason":"Проверено"}}
        name = next(k for k, v in roots.ROLES.items() if v == role)
        obj = answer.get(name, "Краткий план и методика")
        with self.lock:
            self.active -= 1
        return {"id":"fixture", "choices":[{"message":{"content":json.dumps(obj,ensure_ascii=False)}}],
                "usage":{"prompt_tokens":70,"completion_tokens":30,"total_tokens":100}}

    def test_pipeline_chromium_repair_resume(self):
        def wrong_then_fix(body):
            response = self.reply(body)
            if body["messages"][0]["content"].endswith("YOUR ASSIGNMENT: "+roots.ROLES["code"]):
                response["choices"][0]["message"]["content"] = json.dumps(dict(CODE,roots=[]))
            return response
        result = engine.run(self.db,self.home,2,wrong_then_fix)
        self.assertEqual((result["jobs"],result["actual"],self.peak), ({"ready":1},700,2))
        self.assertEqual(engine.run(self.db,self.home,2,self.reply)["calls"],7)

    def test_missing_receipt_quarantine(self):
        result = engine.run(self.db,self.home,2,lambda body:{})
        self.assertEqual((result["calls"],result["actual"],result["stopped"]), (1,0,1))
        self.assertGreater(result["reserved"],0)

    def test_large_output_increases_reservation_and_survives_restart(self):
        target = self.home/"large"
        engine.init(target,10_000_000,8192)
        db = engine.connect(target)
        self.addCleanup(db.close)
        limit = db.execute("SELECT max_output FROM config").fetchone()[0]
        self.assertEqual(limit,8192)
        large = provider.payload("same",limit)
        normal = provider.payload("same")
        self.assertGreaterEqual(provider.reserve(large)-provider.reserve(normal),8192-provider.MAX_OUTPUT)

    def test_budget_and_crash(self):
        with self.db:
            self.db.execute("UPDATE config SET budget=5000")
        body = provider.payload("short")
        self.assertIsNotNone(engine.claim(self.db,1,"plan",body))
        self.assertIsNone(engine.claim(self.db,1,"qa",body))
        result = engine.run(self.db,self.home,2,self.reply)
        self.assertEqual((result["jobs"],result["unknown_calls"]), ({"uncertain":1},1))

    def test_invalid_is_metered_and_bounded(self):
        def malformed(body):
            reply = self.reply(body)
            reply["choices"] = []
            return reply
        result = engine.run(self.db,self.home,1,malformed)
        self.assertEqual((result["jobs"],result["actual"]), ({"failed":1},200))

    def test_local_revalidation_never_resends(self):
        with self.db:
            self.db.execute("UPDATE jobs SET state='failed',note='invalid qa: insufficient coverage'")
            self.db.execute("INSERT INTO calls(id,job,stage,hold,state) VALUES(1,1,'qa',100,'sending')")
            self.db.execute("UPDATE calls SET state='metered', total=50 WHERE id=1")
        cases = {"cases":[[0,-8,8,k] for k in (-4,-1,1,4)]}
        accepted = roots.validate_cases(cases)
        self.assertEqual({row[-1] for row in accepted}, {True, False})
        engine.put(self.home/"jobs/1/rejected-1.txt",json.dumps(cases))
        engine.recheck_qa(self.db,self.home,1)
        self.assertEqual(engine.status(self.db)["actual"],50)
        self.assertEqual(engine.status(self.db)["calls"],1)
        self.assertIn("qa",engine.outputs(self.db,1))

    def test_batch_is_atomic_and_idempotent(self):
        row = dict(profile="roots",topic="cos-zero",lo=-1,hi=3)
        with self.assertRaises(ValueError):
            cli.enqueue_many(self.db,[row, dict(row,lo=False)])
        self.assertEqual(self.db.execute("SELECT count(*) FROM jobs").fetchone()[0],1)
        cli.enqueue_many(self.db,[row,row])
        self.assertEqual(self.db.execute("SELECT count(*) FROM jobs").fetchone()[0],2)

    def test_privacy_and_math(self):
        with self.assertRaises(ValueError):
            provider.payload("name@example.org")
        with self.assertRaises(ValueError):
            roots.expression("open('private')")
        with self.assertRaises(ValueError):
            roots.validate_cases({"cases":QA["cases"][:-1]+[[1,0,0,0,True]]})
        with self.assertRaises(ValueError):
            roots.candidate(dict(CODE,predicate="lo <= k <= hi"),QA,"sin-zero",-2,2)
        self.assertEqual(roots.oracle(1,-1,-1),[-1])
        self.assertEqual(roots.oracle(1,0,0),[])


if __name__ == "__main__":
    unittest.main()
