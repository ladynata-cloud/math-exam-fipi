import contextlib,gzip,io,json,sqlite3,subprocess,tempfile,unittest
from pathlib import Path
from types import SimpleNamespace
import publish_window as w
from prepare import AUDIT,MODEL,compact,ledger_digest
class PublicationTest(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory();self.addCleanup(self.tmp.cleanup)
        self.dir=Path(self.tmp.name);self.repo=self.dir/'repo';self.rem=self.dir/'remote.git';self.e=self.dir/'run/evidence';self.e.mkdir(parents=True)
        subprocess.check_call(['git','init','-q','--bare',str(self.rem)]);subprocess.check_call(['git','init','-q','-b',w.BRANCH,str(self.repo)])
        w.git(self.repo,'remote','add','origin',str(self.rem));p=self.repo/AUDIT;p.mkdir(parents=True)
        self.rows=[]
        for i in (1,2):
            data={'role':'contrast-cues','task_id':str(i),'provider_id':'demo-'+str(i),'model':MODEL,'usage':{'prompt_tokens':4,'completion_tokens':2,'total_tokens':6}}
            self.rows.append((i,'contrast-cues',str(i),compact(data)))
        self.first=gzip.compress((self.rows[0][3]+'\n').encode(),mtime=0)
        (p/'batch-001.jsonl.gz').write_bytes(self.first);doc=w.document(self.rows[:1],'window_ended','2026-12-05T20:20:00Z',1);doc['cutoff_utc']='2026-12-05T20:20:00Z';(p/'progress.json').write_text(json.dumps(doc))
        w.git(self.repo,'add','--','.');w.git(self.repo,'-c','user.name=QA','-c','user.email=test@example.invalid','commit','-m','Initial terminal snapshot')
        self.initial=w.git(self.repo,'rev-parse','HEAD').decode().strip();w.git(self.repo,'push','origin','HEAD:refs/heads/'+w.BRANCH)
        mark={'source_commit':self.initial,'original_ledger_sha256':ledger_digest((r,i,v) for _,r,i,v in self.rows[:1]),'starting_tokens':6,'started_at':'2026-12-05T20:20:01Z','last_new_provider_submission_utc':'2026-12-05T20:35:55Z','hard_deadline_utc':'2026-12-05T20:38:00Z'}
        (self.e.parent/'one-time-comparative-extension.json').write_text(json.dumps(mark));(self.e/'runner.lock').touch();(self.e/'batch-001.jsonl.gz').write_bytes(self.first)
        (self.e/'progress.json').write_text(json.dumps(w.document(self.rows,'window_ended','2026-12-05T20:36:02Z',2))+'\n')
        db=sqlite3.connect(self.e/'ledger.sqlite');db.execute('CREATE TABLE records(role,id,result)');db.executemany('INSERT INTO records VALUES(?,?,?)',[(r,i,t) for _,r,i,t in self.rows]);db.execute('CREATE TABLE exported(n INTEGER PRIMARY KEY,upto INTEGER)');db.execute('INSERT INTO exported VALUES(1,1)');db.commit();db.close()
        self.args=SimpleNamespace(evidence=self.e,repo=self.repo,initial=self.initial,runner_status=0)
    def publish(self):
        capture=io.StringIO()
        with contextlib.redirect_stdout(capture):w.publish(self.args)
        return json.loads(capture.getvalue())
    def test_local_bare_origin_confirms_missing_batch_and_repeat_is_idempotent(self):
        out=self.publish();self.assertEqual(out['newly_published_batches'],1);self.assertEqual(out['verified_usage']['total_tokens'],12);tip=out['verified_branch_head']
        self.assertEqual(w.git(self.repo,'show',tip+':'+AUDIT+'batch-001.jsonl.gz'),self.first)
        second=w.git(self.repo,'show',tip+':'+AUDIT+'batch-002.jsonl.gz');self.assertEqual(gzip.decompress(second).decode(),self.rows[1][3]+'\n')
        again=self.publish();self.assertEqual(again['newly_published_batches'],0);self.assertEqual(again['verified_branch_head'],tip)
    def test_mismatched_local_archive_is_not_published(self):
        (self.e/'batch-002.jsonl.gz').write_bytes(gzip.compress(b'{}\n'))
        with self.assertRaisesRegex(ValueError,'exact next'):self.publish()
        self.assertEqual(w.refresh(self.repo),self.initial)
if __name__=='__main__':unittest.main()
