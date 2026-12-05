import gzip
import json
import sqlite3
import subprocess
import tempfile
import unittest
from pathlib import Path

from operate_recovery import BRANCH, CUTOFF, audit, eligibility, git_put, publish_result
from prepare import PREFIX
from recover import database,recover
from test_recovery import sample

def git(repo,*args):
    return subprocess.check_output(['git','-C',str(repo),*args],stderr=subprocess.DEVNULL).decode().strip()

class RecoveryPublicationTest(unittest.TestCase):
    def setUp(self):
        d=tempfile.TemporaryDirectory();self.addCleanup(d.cleanup)
        work=Path(d.name);self.folder=work/'evidence';self.folder.mkdir();self.repo=work/'checkout';self.repo.mkdir()
        origin=work/'origin.git';origin.mkdir();git(origin,'init','--bare');git(self.repo,'init')
        git(self.repo,'config','user.name','test');git(self.repo,'config','user.email','test@example.invalid')
        git(self.repo,'remote','add','origin',str(origin));(self.repo/'sentinel').write_text('old')
        git(self.repo,'add','sentinel');git(self.repo,'commit','-m','before');self.head=git(self.repo,'rev-parse','HEAD')
        git(self.repo,'push','origin','HEAD:refs/heads/'+BRANCH)
        self.a,_=sample();self.b,_=sample('b','HTTP 529');self.plan={'source_commit':self.head,'source_ledger_sha256':'b'*64,
            'original_receipts':0,'original_error_counts':{'HTTP 429':1,'HTTP 529':1},'batches_sha256':{'batch-001.jsonl.gz':'9'*64},'jobs':[self.a,self.b]}
        self.digest='0'*64;self.folderpath=PREFIX+'explicit-throttle-audit/'+self.head+'/'
        self.db=database(self.folder/'db',self.head,self.digest);self.addCleanup(self.db.close)

    def test_refusal_eligibility_and_immutable_ff_outcomes(self):
        public=eligibility(self.plan,self.digest);self.assertNotIn('body_b64',str(public))
        pre=git_put(self.repo,{self.folderpath+'eligibility.json.gz':gzip.compress(json.dumps(public).encode(),mtime=0)},'eligibility')
        self.assertEqual(git(self.repo,'rev-parse',pre+'^'),self.head)
        states=iter([('receipt',{'provider_id':'first','model':'claude-fable-5-2','usage':{'prompt_tokens':3,'completion_tokens':2,'total_tokens':5},'finish_reason':'stop','answer':'x=3'}),
                     ('ambiguous',{'error_type':'TimeoutError'})])
        now=[CUTOFF-600]
        def pause(x):now[0]+=x
        recover(self.db,self.folder,self.plan,self.digest,set(),'offline',send=lambda *args:next(states),clock=lambda:now[0],sleep=pause)
        rows,summary=audit(self.db,self.folder,self.plan,self.digest,set())
        self.assertEqual(summary['usage']['total_tokens'],5);self.assertEqual(summary['completed_by_role'],{'contrast-cues':1})
        self.assertEqual(summary['unresolved_by_role'],{'contrast-cues':1});self.assertEqual(len(rows),2)
        end=publish_result(self.repo,self.folderpath,rows,summary)
        self.assertEqual(git(self.repo,'rev-parse',end+'^'),pre)
        self.assertEqual(publish_result(self.repo,self.folderpath,rows,summary),end)
        self.assertEqual(git(self.repo,'status','--porcelain'),'');self.assertEqual(git(self.repo,'rev-parse','HEAD'),self.head)
        with self.assertRaisesRegex(ValueError,'collision'):publish_result(self.repo,self.folderpath,rows,{**summary,'bad':1})
        with self.assertRaisesRegex(ValueError,'Repeated receipt'):audit(self.db,self.folder,self.plan,self.digest,{'first'})

    def test_in_flight_row_is_quarantined_and_reported(self):
        self.db.execute('INSERT INTO attempts(role,task_id,attempt,state,not_before) VALUES(?,?,?,?,?)',('contrast-cues','a',1,'sending',CUTOFF-10));self.db.commit()
        rows,summary=audit(self.db,self.folder,self.plan,self.digest,set())
        self.assertEqual(rows[0]['request_sha256'],self.a['request_sha256'])
        self.assertEqual(summary['attempt_states'],{'sending':1})
        self.assertEqual(summary['recovery_provider_receipts'],0)
        self.assertEqual(summary['unresolved_by_role'],{'contrast-cues':2})

if __name__=='__main__':unittest.main()
