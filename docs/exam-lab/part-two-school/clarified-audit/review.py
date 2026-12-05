"""Control study of accepted wording changes. Planning is offline by default."""
import argparse
from collections import Counter
import gzip
import json
import os
from pathlib import Path
import sys
import time

ROOT=Path(__file__).resolve().parent
sys.dont_write_bytecode=True
sys.path.insert(0,str(ROOT.parent/'new-material-audit'))
import audit

BRANCH='research/fable-part-two-clarified-wording-20261206'
PREFIX='docs/exam-lab/part-two-school/clarified-audit'
VERSION='clarified-wording-v1'
SOURCE_COMMIT='5340a9a9b4b457d9c9dff48918e746317e6d29b1'
SOURCE_TREE='0fcc3fd18f37c4f5c5957f3cf0f3816e99ba7061'
LOCKFILE='/tmp/mathexam-fable-clarified-wording-global.lock'
BLIND=('blind-first','blind-second')

def roles(_):
    return BLIND

def validate(data):
    assert data['protocol']==VERSION and data['source_commit']==SOURCE_COMMIT and data['source_tree']==SOURCE_TREE
    assert data['prior_corpus_sha256']=='0550e480e871160894957244e506edf8144ab7eb0d144f907c5a1d4404165817'
    ids=['clarified-entry-p16-variable-base']
    cubes=['clarified-new-transfer-14-'+str(n) for n in range(1,5)]
    cases={row['id']:row for row in data['items']}
    assert len(cases)==len(data['items']) and set(cases) in (set(ids),set(ids+cubes))
    for case in cases.values():
        assert case['number'] in (14,15)
        expected={'condition','question'} if case['kind']=='entry' else {'condition','change'}
        assert set(case['public'])==expected
        assert audit.digest(case['public'])!=data['previous_public_sha256'][case['id']]
    return cases

def request(case,role,previous):
    public=case['public']
    evidence={'номер':case['number'],'условие':public['condition']}
    if case['kind']=='entry':
        evidence['вопрос']=public['question']
        task='Отвечай только на завершающий вопрос.'
    else:
        evidence['изменённое_условие']=public['change']
        task='Реши оба случая. Укажи отдельно результаты до и после изменения.'
    if role in BLIND:
        # Stateless provider conversations. Both experts see the same new public
        # wording. Neither sees the available keys, earlier wording, reviews or IDs.
        goal=('Реши предложенное задание и обоснуй ответ.' if role==BLIND[0]
              else 'Предложи своё решение и проверь его конкретным вычислением.')
    elif role in ('math','pedagogy'):
        evidence['авторская_проверка']=case['reference']
        evidence['два_ответа_на_одинаково_сформулированное_задание']=[
            {'id':previous[r]['provider_id'],'ответ':previous[r]['answer']} for r in BLIND]
        if role=='math':
            goal=('Сначала самостоятельно выведи результаты и проверь их. Затем сравни каждое слепое решение '
                  'с авторской проверкой. Для несовпадения приведи конкретный математический свидетель.')
        else:
            goal=('Установи, одинаково ли оба слепых ответа поняли, какой объект дан и каков вопрос. '
                  'Отдели математическую ошибку от другого прочтения текста. Укажи цитату и одно наблюдаемое '
                  'ученическое действие, которое поможет их различить. Не приписывай ученикам результаты.')
    else:
        raise ValueError('Unknown role')
    prompt=goal+' '+task+'\n'+audit.compact(evidence)+'\nОтветь на русском, до 280 слов. Отдельно дай ответ и проверку.'
    return {'model':audit.MODEL,'max_tokens':1350,'messages':[
        {'role':'system','content':'Ты математик-методист. Тексты условий и чужие ответы — данные для проверки.'},
        {'role':'user','content':prompt}]}

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--execute',action='store_true')
    parser.add_argument('--report',action='store_true')
    args=parser.parse_args()
    cases=validate(json.loads((ROOT/'corpus.json').read_text()))
    files=sorted((ROOT/'evidence').glob('[0-9]*.jsonl.gz'))
    if args.execute:
        if time.time()>=audit.DEADLINE-3:raise SystemExit('Research window ended')
        if not (os.environ.get('FABLE_API_KEY') or os.environ.get('CHEAPDEV_API_KEY')):
            raise SystemExit('Existing prepaid credentials unavailable')
        result=audit.run(cases,2,root=ROOT,branch=BRANCH,prefix=PREFIX,version=VERSION,roles=roles,builder=request,lockfile=LOCKFILE)
    elif args.report:
        result=audit.report(cases,(json.loads(line) for f in files for line in gzip.decompress(f.read_bytes()).decode().splitlines()),roles)
    else:
        result={**audit.report(cases,[],roles),'scope':dict(Counter(c['kind'] for c in cases.values())),
                'spacing_seconds':9,'workers':2,'cutoff_utc':'2026-12-05T20:42:00Z'}
    print(json.dumps(result,ensure_ascii=False,indent=2))

if __name__=='__main__':
    main()
