import json
from pathlib import Path
import subprocess
import tempfile
import time
import unittest
from unittest.mock import patch

import audit

class ResearchProtocol(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data=json.loads((audit.ROOT/'corpus.json').read_text())
        cls.cases=audit.validate(cls.data)

    @staticmethod
    def successful(intent):
        return {**intent,'type':'outcome','state':'success','provider_id':'fixture-'+intent['attempt_id'],
                'model':'unit-fixture','usage':{'prompt_tokens':10,'completion_tokens':5,'total_tokens':15},
                'answer':'Независимый пересчёт '+intent['attempt_id'],'finish_reason':'stop'}

    def test_blinding_and_separate_cross_reviews_on_all_74(self):
        started=audit.plan(self.cases,audit.replay(self.cases,[]))
        self.assertEqual(len(started),102)
        ledger=[]
        sentinel='NONPUBLIC-AUTHOR-KEY'
        for intent,body in started:
            item,role=intent['job'].split('/')
            original=self.cases[item]
            marked={**original,'reference':{'test':sentinel}}
            self.assertNotIn(sentinel,audit.compact(audit.make_request(marked,role,{})))
            evidence=json.loads(body['messages'][1]['content'].split('\n')[1])
            self.assertNotIn('авторская_проверка',evidence)
            self.assertNotIn('слепые_ответы',evidence)
            self.assertNotIn(item,audit.compact(evidence))
            if role=='blind-base':
                self.assertEqual(set(evidence),{'номер_ЕГЭ','условие'})
            if role=='blind-change':
                self.assertEqual(evidence['изменение'],original['public']['change'])
            ledger.extend([intent,self.successful(intent)])
        remaining=audit.plan(self.cases,audit.replay(self.cases,ledger))
        self.assertEqual(len(remaining),148)
        for intent,body in remaining:
            case,role=intent['job'].split('/')
            evidence=json.loads(body['messages'][1]['content'].split('\n')[1])
            self.assertIn(role,('math','pedagogy'))
            self.assertEqual(len(intent['prior_ids']),len(audit.blind_roles(self.cases[case])))
            self.assertEqual(intent['prior_ids'],[s['квитанция'] for s in evidence['слепые_ответы']])
            self.assertTrue(all(s['роль'].startswith('blind') and s['текст'].startswith('Независимый пересчёт') for s in evidence['слепые_ответы']))
            ledger.extend([intent,self.successful(intent)])
        self.assertEqual(audit.plan(self.cases,audit.replay(self.cases,ledger)),[])
        final=audit.report(self.cases,ledger)
        self.assertEqual(final['fully_reviewed_objects'],74)
        self.assertEqual(final['usage']['total_tokens'],250*15)

    def test_reject_unknown_deduplicate_recover_and_add_supplement(self):
        first67={k:c for k,c in self.cases.items() if c['kind']!='error-review'}
        initial=audit.plan(first67,audit.replay(first67,[]))
        intent0,_=initial[0]
        intent1,_=initial[1]
        # A crash after publishing an intent must never repay a possibly accepted request.
        self.assertNotIn(intent0['job'],[x['job'] for x,_ in audit.plan(self.cases,audit.replay(self.cases,[intent0]))])
        good=self.successful(intent0)
        duplicate={**self.successful(intent1),'provider_id':good['provider_id']}
        report=audit.report(self.cases,[intent0,good,intent1,duplicate])
        self.assertEqual(report['unique_provider_ids'],1)
        self.assertEqual(report['usage']['total_tokens'],15)
        self.assertIn(intent1['job'],report['quarantined_jobs'])
        self.assertEqual(report['duplicate_provider_outcomes'],[intent1['attempt_id']])
        for error in ('uncertain','blocked'):
            results=audit.replay(self.cases,[intent0,{**intent0,'type':'outcome','state':error}])
            self.assertNotIn(intent0['job'],[r['job'] for r,_ in audit.plan(self.cases,results)])
        limited={**intent0,'type':'outcome','state':'retryable','http':429}
        second=next(x for x,b in audit.plan(self.cases,audit.replay(self.cases,[intent0,limited])) if x['job']==intent0['job'])
        self.assertEqual(second['try'],2)
        self.assertEqual(intent0['request_sha256'],second['request_sha256'])
        unsent={**intent0,'type':'outcome','state':'unsent'}
        next_intent=next(x for x,b in audit.plan(self.cases,audit.replay(self.cases,[intent0,unsent])) if x['job']==intent0['job'])
        self.assertEqual(next_intent['try'],1)
        self.assertNotEqual(next_intent['attempt_id'],intent0['attempt_id'])
        item=intent0['job'].split('/')[0]
        altered={**self.cases,item:{**self.cases[item],'reference':{}}}
        with self.assertRaises(ValueError):
            audit.replay(altered,[intent0])
        self.assertEqual(len(audit.plan(self.cases,audit.replay(self.cases,[intent0,good])))-len(audit.plan(first67,audit.replay(first67,[intent0,good]))),7)

    def test_remote_intent_local_crash_and_spool_recovery_without_network(self):
        with tempfile.TemporaryDirectory() as space:
            d=Path(space)
            remote=d/'bare'
            checkout=d/'repo'
            subprocess.run(['git','init','--bare','-q',str(remote)],check=True)
            subprocess.run(['git','init','-q','-b',audit.BRANCH,str(checkout)],check=True)
            audit.git('config','user.email','sample@example.invalid',cwd=checkout)
            audit.git('config','user.name','Research fixture',cwd=checkout)
            audit.git('remote','add','origin',str(remote),cwd=checkout)
            root=checkout/audit.PREFIX
            root.mkdir(parents=True)
            (root/'marker').write_text('test')
            audit.git('add','.',cwd=checkout)
            audit.git('commit','-qm','Setup',cwd=checkout)
            audit.git('push','origin',audit.BRANCH,cwd=checkout)
            ledger=audit.Ledger(root,self.cases)
            ledger.sync()
            spec=audit.plan(self.cases,audit.replay(self.cases,[]))[0]
            ledger.checkpoint([spec[0]],'intent')
            self.assertEqual(list(ledger.rows())[0]['job'],spec[0]['job'])
            outcome=self.successful(spec[0])
            def fixture(_, end):
                return {k:outcome[k] for k in ('state','provider_id','model','usage','answer','finish_reason')}
            audit.dispatch(spec,audit.Pacer(time.time()+10,9),ledger,query=fixture)
            ledger.sync()
            ledger.recover()
            ledger.recover()
            self.assertEqual(audit.report(self.cases,ledger.rows())['unique_successes'],1)
            self.assertEqual(audit.git('rev-parse','HEAD',cwd=root),
                             audit.git('rev-parse','refs/heads/'+audit.BRANCH,cwd=remote))
            self.assertFalse(any(ledger.spool.glob('*.json')))
            self.assertEqual(json.loads((root/'evidence/progress.json').read_text())['unique_successes'],1)

    def test_quarantine_ambiguous_http_errors_and_boundaries(self):
        p=audit.Pacer(time.time()+4,9)
        self.assertTrue(p.start())
        self.assertGreater(p.next_at-time.time(),8)
        p.pause(30)
        self.assertGreater(p.next_at-time.time(),29)
        self.assertFalse(audit.Pacer(time.time()-1,9).start())
        self.assertEqual(audit.retry_seconds('37'),37)
        self.assertEqual(audit.retry_seconds('garbage'),0)
        with patch.object(audit.subprocess,'run',side_effect=subprocess.TimeoutExpired('fixture',1)):
            self.assertEqual(audit.child_transport({},time.time()+.1)['state'],'uncertain')

if __name__=='__main__':
    unittest.main()
