import gzip,json,tempfile,unittest
from pathlib import Path
from verify_recovery_export import sha,verify_recovery

class VerifiedExport(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory();self.addCleanup(self.temp.cleanup)
        self.root=Path(self.temp.name);self.source=self.root/'original';self.source.mkdir()
        self.out=self.root/'recovery';self.out.mkdir()
        dumps=lambda v:json.dumps(v,separators=(',',':')).encode()
        source=dict(role='contrast-cues',task_id='math-1',number=13,compared_ids=['math-2','math-3'],reviewed_provider_ids=[],request_sha256='e'*64,error='HTTP 429')
        src=dumps(source);a=gzip.compress(src+b'\n',mtime=0);name='batch-001.jsonl.gz';(self.source/name).write_bytes(a)
        origin={k:v for k,v in source.items() if k!='error'};origin.update(original_error=source['error'],original_batch=name,original_record_sha256=sha(src))
        seal=dict(source_commit='a'*40,source_ledger_sha256='b'*64,sealed_plan_sha256='c'*64)
        public={**seal,'original_archives_sha256':{name:sha(a)},'jobs':[origin]}
        (self.out/'eligibility.json.gz').write_bytes(gzip.compress(dumps(public)))
        self.row={**{k:seal[k] for k in ('source_commit','sealed_plan_sha256')},**origin,'index':1,'recovery_attempt':1,'recovery_state':'receipt','provider_id':'real-1','model':'claude-fable-5-2','answer':'','finish_reason':'length','usage':{'prompt_tokens':4,'completion_tokens':1,'total_tokens':5}}
        self.set_rows([self.row])
        summary={**seal,'recovery_provider_receipts':1,'nonempty_recovery_answers':0,'eligible_pairs':1,'usage':self.row['usage'],'attempt_states':{'receipt':1},'received_by_role':{'contrast-cues':1},'completed_by_role':{},'missing_receipt_by_role':{},'unresolved_by_role':{'contrast-cues':1},'empty_recovery_answers':1,'incomplete_recovery_receipts':1}
        (self.out/'progress.json').write_bytes(dumps(summary))
    def set_rows(self,rows):
        (self.out/'outcomes.jsonl.gz').write_bytes(gzip.compress(b''.join((json.dumps(r)+'\n').encode() for r in rows)))
    def test_reports_paid_without_counting_as_substantive(self):
        summary,rows=verify_recovery(self.out,self.source,set())
        self.assertEqual(summary['usage']['total_tokens'],5);self.assertEqual(summary['incomplete_recovery_receipts'],1);self.assertEqual(list(rows),['real-1'])
    def test_duplicate_provider_from_other_study_is_rejected(self):
        with self.assertRaisesRegex(ValueError,'Repeated'):verify_recovery(self.out,self.source,{'real-1'})
    def test_request_or_original_archive_cannot_be_substituted(self):
        self.set_rows([{**self.row,'request_sha256':'f'*64}])
        with self.assertRaisesRegex(ValueError,'sealed'):verify_recovery(self.out,self.source,set())
        (self.source/'batch-001.jsonl.gz').write_bytes(b'other')
        with self.assertRaisesRegex(ValueError,'Original comparative'):verify_recovery(self.out,self.source,set())

if __name__=='__main__':unittest.main()
