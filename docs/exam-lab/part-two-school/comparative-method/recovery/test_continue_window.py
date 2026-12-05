import fcntl,hashlib,json,sqlite3,tempfile,unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch
import continue_window as w
class CompletionTest(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory();self.addCleanup(self.temp.cleanup);self.root=Path(self.temp.name);self.ev=self.root/'evidence';self.ev.mkdir()
        self.obj={'state':'window_ended','cutoff_utc':'2026-12-05T20:20:00Z','additional_token_target':w.TARGET,'max_workers':24,'model':'claude-fable-5-2','usage':{'total_tokens':43_000_000},'failed_jobs':{},'batches':1}
        self.raw=json.dumps(self.obj).encode();(self.ev/'progress.json').write_bytes(self.raw);(self.ev/'runner.lock').touch()
        db=sqlite3.connect(self.ev/'ledger.sqlite');db.execute('CREATE TABLE records(role,id,result)');db.execute('INSERT INTO records VALUES(?,?,?)',('r','i','{}'));db.execute('CREATE TABLE exported(n,upto)');db.execute('INSERT INTO exported VALUES(1,1)');db.commit();db.close()
        self.p=(self.obj,self.raw,w.ledger_digest([('r','i','{}')]),1,'code');self.a=SimpleNamespace(evidence=self.ev,execute_approved=False,source_commit='a'*40)
    def test_terminal_clock_target_and_billing_guards(self):
        w.validate_progress(self.obj);w.validated_clock(w.START+1)
        for key,val in [('state','target_reached'),('state','running'),('usage',{'total_tokens':w.TARGET}),('failed_jobs',{'HTTP 402':1}),('failed_jobs',{'HTTP 401':1}),('failed_jobs',{'HTTP 403':1}),('max_workers',56)]:
            with self.assertRaises(ValueError):w.validate_progress({**self.obj,key:val})
        for t in [w.START-1,w.LAST_SUBMIT,w.HARD]:
            with self.assertRaises(ValueError):w.validated_clock(t)
    def test_shared_lock_is_actually_exclusive(self):
        with (self.ev/'runner.lock').open() as worker:
            fcntl.flock(worker,fcntl.LOCK_EX|fcntl.LOCK_NB)
            with self.assertRaises(BlockingIOError):w.inspect_or_execute(self.a,self.p)
    def test_prior_state_and_immutable_watermark(self):
        self.assertEqual(w.check_under_real_lock(self.a,self.p),(1,[(1,1)]))
        db=sqlite3.connect(self.ev/'ledger.sqlite');db.execute("UPDATE records SET result='changed'");db.commit();db.close()
        with self.assertRaisesRegex(ValueError,'differs'):w.check_under_real_lock(self.a,self.p)
    def test_dry_check_does_not_reserve_the_one_time_execution(self):
        marker=self.root/'one-time-comparative-extension.json'
        with patch.object(w.time,'time',return_value=w.START+10):
            w.inspect_or_execute(self.a,self.p);self.assertFalse(marker.exists())
            marker.write_text('{}')
            with self.assertRaisesRegex(ValueError,'already used'):w.inspect_or_execute(self.a,self.p)
    def test_source_rewrite_changes_only_the_two_deadline_literals(self):
        region='alpha 2026-12-05T20:20:00+00:00 beta 2026-12-05T20:20:00Z gamma'
        self.assertEqual(w.revised(region),region.replace('20:20','20:38'))
        with self.assertRaisesRegex(ValueError,'constants'):w.revised('unsupported')
if __name__=='__main__':unittest.main()
