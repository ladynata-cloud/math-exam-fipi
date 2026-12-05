from pathlib import Path
import json
import subprocess
import tempfile
import unittest
import review
import build

class ClarificationProtocol(unittest.TestCase):
    def test_independent_blinds_and_sealed_dependency(self):
        cases={name:{'id':name,'number':number,'kind':kind,'public':pub,'reference':{'oracle':'HIDDEN_CALIBRATION'}}
               for name,number,kind,pub in [
                ('clarified-entry-p16-variable-base',15,'entry',{'condition':'Новая задача','question':'Новый вопрос'}),
                ('clarified-new-transfer-14-1',14,'pair',{'condition':'Новое условие','change':'Изменённый случай'})]}
        records=[]
        def plan():return review.audit.plan(cases,review.audit.replay(cases,records),review.roles,review.request,review.VERSION)
        def finish(intent):
            return {**intent,'type':'outcome','state':'success','provider_id':'fixture-'+intent['attempt_id'],
                'answer':'Получено независимо: '+intent['job'],'finish_reason':'stop','model':'mock',
                'usage':{'prompt_tokens':7,'completion_tokens':3,'total_tokens':10}}
        starting=plan();self.assertEqual(len(starting),4)
        for intent,body in starting:
            self.assertEqual(intent['prior_ids'],[])
            msg=body['messages'][1]['content']
            self.assertNotIn('HIDDEN_CALIBRATION',msg);self.assertNotIn('квитанци',msg)
            self.assertNotIn('clarified-',msg)
            records.extend([intent,finish(intent)])
        critics=plan();self.assertEqual(len(critics),4)
        for intent,body in critics:
            msg=body['messages'][1]['content']
            self.assertIn('HIDDEN_CALIBRATION',msg)
            self.assertEqual(len(intent['prior_ids']),2)
            for prior in intent['prior_ids']:self.assertIn(prior,msg)
            self.assertNotIn('/math',msg);self.assertNotIn('/pedagogy',msg)
            records.extend([intent,finish(intent)])
        self.assertEqual(plan(),[])
        final=review.audit.report(cases,records,review.roles)
        self.assertEqual(final['fully_reviewed_objects'],2)
        self.assertEqual(final['unique_successes'],8)

    def test_reject_unchanged_and_verify_oracles(self):
        for side in (2,4,6,8):
            self.assertEqual(build.cube_oracle(side),[(6,3*side*side/4),(3,side*side/2)])
        old=json.loads((review.ROOT.parent/'new-material-audit/corpus.json').read_text())
        with self.assertRaises(AssertionError):build.build(old,old,'1'*40)
        # The actual text and oracle are imported only once the version is accepted.
        path=review.ROOT/'corpus.json'
        if path.exists():
            cases=review.validate(json.loads(path.read_text()))
            self.assertIn('clarified-entry-p16-variable-base',cases)

    def test_protocol_uses_its_own_git_namespace_and_spool(self):
        core=review.audit
        with tempfile.TemporaryDirectory() as d:
            tmp=Path(d);repo=tmp/'work';bare=tmp/'origin'
            subprocess.run(['git','init','--bare','-q',str(bare)],check=True)
            subprocess.run(['git','init','-q','-b',review.BRANCH,str(repo)],check=True)
            core.git('config','user.name','Fixture',cwd=repo);core.git('config','user.email','test@example.invalid',cwd=repo)
            core.git('remote','add','origin',str(bare),cwd=repo)
            root=repo/review.PREFIX;root.mkdir(parents=True);(root/'source').write_text('fixture')
            core.git('add','.',cwd=repo);core.git('commit','-qm','setup',cwd=repo);core.git('push','origin',review.BRANCH,cwd=repo)
            ledger=core.Ledger(root,{},branch=review.BRANCH,prefix=review.PREFIX,version=review.VERSION,roles=review.roles)
            self.assertNotEqual(ledger.spool.name,'wave3-response-spool')
            ledger.sync();ledger.checkpoint([],'outcome')
            self.assertEqual(json.loads((root/'evidence/progress.json').read_text())['protocol'],review.VERSION)
            self.assertEqual(core.git('rev-parse','HEAD',cwd=root),core.git('rev-parse',review.BRANCH,cwd=bare))

if __name__=='__main__':unittest.main()
