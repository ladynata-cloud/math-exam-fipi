import base64,gzip,json,sqlite3,tempfile,unittest
from pathlib import Path
from prepare import compact, sha, ledger_digest
from recover import CUTOFF,MODEL,check_live_source,database,readplan,recover

def sample(job_id='a',error='HTTP 429'):
    body=b'{"model":"claude-fable-5-2"}'
    original={'task_id':job_id,'role':'contrast-cues','number':13,'request_sha256':sha(body),'error':error}
    row=compact(original)
    return {'task_id':job_id,'role':'contrast-cues','number':13,'compared_ids':['B','C'],'reviewed_provider_ids':[],
            'original_error':error,'original_batch':'batch-001.jsonl.gz','original_record_sha256':sha(row.encode()),'request_sha256':sha(body),'body_b64':base64.b64encode(body).decode()},row

class RecoveryTest(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory();self.addCleanup(self.temp.cleanup)
        self.work=Path(self.temp.name);self.a,ra=sample();self.b,rb=sample('b','HTTP 529')
        self.plan={'version':1,'source_commit':'a'*40,'source_state':'window_ended','source_updated_at':'2026-12-05T20:20:00Z',
           'source_ledger_sha256':ledger_digest([('contrast-cues','a',ra),('contrast-cues','b',rb)]),'original_jobs':2,'original_receipts':0,'jobs':[self.a,self.b]}
        self.plan_sha='1'*64;self.db=database(self.work/'recovery.sqlite',self.plan['source_commit'],self.plan_sha);self.addCleanup(self.db.close)
        self.now=CUTOFF-1000;self.calls=[]
    def send(self,states):
        answers=iter(states)
        def go(body,key,seconds):
            self.calls.append((self.now,body,seconds));state=next(answers)
            if state=='throttle':return state,{'http_status':429,'retry_after':'19'}
            if state=='ambiguous':return state,{'error_type':'TimeoutError'}
            if state=='provider_blocked':return state,{'http_status':402}
            return 'receipt',{'provider_id':state,'model':MODEL,'usage':{'prompt_tokens':8,'completion_tokens':2,'total_tokens':10},'finish_reason':'stop','answer':'math'}
        return go
    def sleep(self,n):self.now+=n
    def run_scenario(self,states,ids=None):
        return recover(self.db,self.work,self.plan,self.plan_sha,ids or set(),'offline-dummy',send=self.send(states),clock=lambda:self.now,sleep=self.sleep)
    def test_exact_throttles_retry_once_success_and_ambiguous_never_replay(self):
        s=self.run_scenario(['throttle','one','ambiguous']);self.assertEqual(s['recovery_provider_receipts'],1);self.assertEqual(s['usage']['total_tokens'],10)
        self.assertGreaterEqual(self.calls[1][0]-self.calls[0][0],19);self.assertGreaterEqual(self.calls[2][0]-self.calls[1][0],5)
        files=list((self.work/'records').glob('*.json'));self.assertEqual(len(files),3)
        raw={f.name:f.read_bytes() for f in files}
        self.run_scenario([]);self.assertEqual(len(self.calls),3);self.assertEqual(raw,{f.name:f.read_bytes() for f in files})
    def test_throttle_attempts_are_bounded_across_restart(self):
        self.run_scenario(['throttle']*3+['good']);self.assertEqual(len(self.calls),4);self.run_scenario([]);self.assertEqual(len(self.calls),4)
    def test_crash_after_durable_preflight_never_retries_that_job(self):
        self.db.execute('INSERT INTO attempts(role,task_id,attempt,state,not_before) VALUES(?,?,?,?,?)',('contrast-cues','a',1,'sending',self.now));self.db.commit()
        s=self.run_scenario(['one']);self.assertEqual(s['attempt_states'],{'sending':1,'receipt':1})
    def test_duplicate_receipt_never_double_counts(self):
        s=self.run_scenario(['old','old'],{'old'});self.assertEqual(s['recovery_provider_receipts'],0);self.assertEqual(s['attempt_states'],{'duplicate_receipt':2})
    def test_cutoff_and_billing_error(self):
        s=self.run_scenario(['provider_blocked']);self.assertEqual(s['attempt_states'],{'provider_blocked':1});self.run_scenario([]);self.assertEqual(len(self.calls),1)
        self.now=CUTOFF-20;self.run_scenario([]);self.assertEqual(len(self.calls),1)
    def test_hard_cutoff_before_first_attempt(self):
        self.now=CUTOFF-29
        s=self.run_scenario([])
        self.assertEqual(len(self.calls),0);self.assertEqual(s['attempt_states'],{})
    def test_resume_of_partially_throttled_job_respects_prior_retry_after(self):
        self.db.execute('INSERT INTO attempts(role,task_id,attempt,state,not_before) VALUES(?,?,?,?,?)',('contrast-cues','a',1,'throttle',self.now+87));self.db.commit()
        started=self.now;self.run_scenario(['good','also-good'])
        self.assertGreaterEqual(self.calls[0][0],started+87)
    def test_source_and_original_request_are_bound(self):
        import json
        folder=self.work/'evidence';folder.mkdir();db=sqlite3.connect(folder/'ledger.sqlite');db.execute('CREATE TABLE records(role,id,result)')
        ra=sample()[1];rb=sample('b','HTTP 529')[1];db.executemany('INSERT INTO records VALUES(?,?,?)',[('contrast-cues','a',ra),('contrast-cues','b',rb)]);db.commit();db.close()
        (folder/'progress.json').write_text(json.dumps({'state':self.plan['source_state'],'updated_at':self.plan['source_updated_at']}));self.assertEqual(check_live_source(folder,self.plan),set())
        q=sqlite3.connect(folder/'ledger.sqlite');q.execute('UPDATE records SET result=? WHERE id=?',(rb,'a'));q.commit();q.close()
        with self.assertRaisesRegex(ValueError,'diverged'):check_live_source(folder,self.plan)
    def test_preview_and_unsafe_failure_cannot_become_paid_plan(self):
        path=self.work/'plan.gz'
        for field,change,msg in [('source_state','running','running'),('original_error','TimeoutError','invalid job'),('request_sha256','0'*64,'invalid job')]:
            from copy import deepcopy
            data=deepcopy(self.plan)
            if field=='source_state':data[field]=change
            else:data['jobs'][0][field]=change
            compressed=gzip.compress(compact(data).encode(),mtime=0);path.write_bytes(compressed)
            with self.assertRaisesRegex(ValueError,msg):readplan(path,sha(compressed))
    def test_distinct_second_plan_cannot_reuse_recovery_db(self):
        with self.assertRaisesRegex(ValueError,'another recovery plan'):database(self.work/'recovery.sqlite',self.plan['source_commit'],'different')
if __name__=='__main__':unittest.main()
