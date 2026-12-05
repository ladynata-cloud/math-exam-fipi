"""Select only changed approved educational objects from the production-shaped export."""
import argparse
from fractions import Fraction as F
import hashlib
import itertools
import json
from math import atan2
from pathlib import Path
import subprocess
import review

def cube_oracle(side):
    results=[]
    # Intersect all 12 closed cube edges, project into the xy plane, and use
    # the shoelace formula. Actual area = projected area times sqrt(3).
    for level in (3*side//2,side):
        points=set()
        for axis in range(3):
            for fixed in itertools.product((0,side),repeat=2):
                free=level-sum(fixed)
                if 0<=free<=side:
                    xyz=list(fixed);xyz.insert(axis,free);points.add(tuple(xyz))
        center=[sum(p[j] for p in points)/len(points) for j in (0,1)]
        ring=sorted(points,key=lambda p:atan2(p[1]-center[1],p[0]-center[0]))
        twice=sum(p[0]*q[1]-p[1]*q[0] for p,q in zip(ring,ring[1:]+ring[:1]))
        results.append((len(ring),F(abs(twice),2)))
    return results

def build(current,old,commit):
    base={c['id']:c for c in old['items']}
    now={c['id']:c for c in current['items']}
    candidates=['entry-p16-variable-base',*['new-transfer-14-'+str(i) for i in range(1,5)]]
    output=[];previous={}
    for original in candidates:
        changed=now[original]
        if changed['public']==base[original]['public']:
            continue
        assert changed['reference']==base[original]['reference'],original+' keys changed: independent review required'
        item={**changed,'id':'clarified-'+original}
        if changed['kind']=='entry':
            assert changed['public']['condition']==base[original]['public']['condition']
            assert changed['reference']['accepted']==['1']
            assert 'положительное число b' in changed['public']['question']
            assert 'таком b' in changed['public']['question']
        else:
            # A changed base plus the live follow-up defines the changed case.
            # Never send the former base scene.
            assert changed['public']['change']==base[original]['public']['change']
            assert 'куб' in changed['public']['condition'].lower()
            side=2*int(original.rsplit('-',1)[1])
            assert cube_oracle(side)==[(6,F(3*side*side,4)),(3,F(side*side,2))]
        output.append(item)
        previous[item['id']]=review.audit.digest(base[original]['public'])
    result={'protocol':review.VERSION,'source_commit':commit,'source_tree':review.SOURCE_TREE,
            'prior_corpus_sha256':'0550e480e871160894957244e506edf8144ab7eb0d144f907c5a1d4404165817',
            'source_file_sha256':current['sourceFiles'],'previous_public_sha256':previous,'items':output}
    review.validate(result)
    return result

def main():
    cli=argparse.ArgumentParser()
    cli.add_argument('accepted_commit');cli.add_argument('school_root',type=Path)
    cli.add_argument('out',type=Path)
    args=cli.parse_args()
    repo=args.school_root.resolve()
    head=subprocess.check_output(['git','-C',str(repo),'rev-parse','HEAD'],text=True).strip()
    assert head==args.accepted_commit==review.SOURCE_COMMIT,'point the checkout at the accepted school commit'
    tree=subprocess.check_output(['git','-C',str(repo),'rev-parse','HEAD^{tree}'],text=True).strip()
    assert tree==review.SOURCE_TREE
    responsible=['ege-profil/exam-map.js','ege-profil/part-two/app.js','ege-profil/part-two/content-algebra.js',
                 'ege-profil/part-two/content-geometry.js','ege-profil/part-two/content-models.js',
                 'ege-profil/part-two/content-finance.js','ege-profil/part-two/transfer-practice-data.js','ege-profil/part-two/models.js']
    assert not subprocess.check_output(['git','-C',str(repo),'status','--porcelain','--',*responsible]),'modified source'
    from tempfile import TemporaryDirectory
    with TemporaryDirectory() as temp:
        export=Path(temp)/'source.json'
        original=review.ROOT.parent/'new-material-audit'
        subprocess.run(['node',str(original/'build.cjs'),str(repo),str(export),str(repo)],check=True,stdout=subprocess.DEVNULL)
        old_path=original/'corpus.json'
        assert hashlib.sha256(old_path.read_bytes()).hexdigest()=='0550e480e871160894957244e506edf8144ab7eb0d144f907c5a1d4404165817'
        dataset=build(json.loads(export.read_text()),json.loads(old_path.read_text()),head)
    args.out.write_text(json.dumps(dataset,ensure_ascii=False,indent=2)+'\n')
    print('Confirmed changed items',len(dataset['items']),'planned reviews',len(dataset['items'])*4)

if __name__=='__main__':main()
