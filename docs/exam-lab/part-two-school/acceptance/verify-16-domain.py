"""Recalculate the 54 common lab-16 tasks from the wording, and bind the 48 prior reviews."""
import argparse
from collections import Counter
from copy import deepcopy
from fractions import Fraction as F
import hashlib
from html import unescape
import json
from math import isqrt
from pathlib import Path
import re
import subprocess
from tempfile import TemporaryDirectory

FILES = ('content-finance.js', 'content-models.js', 'optimal-choice.js')
PRIOR_SPECIALIZED = 'e7137fec27a321f2311c2688647ee5b61ac443a87ec9a907785a02d04892623a'
NUM = r'(\d+(?:[,.]\d+)?)'


def num(value):
    return F(str(value).replace(',', '.'))


def one(pattern, text):
    found = re.search(pattern, text)
    if not found:
        raise ValueError((pattern, text))
    values = [num(g) for g in found.groups()]
    return values[0] if len(values) == 1 else tuple(values)


def plain(value):
    value = re.sub(r'<sup>(.*?)</sup>', r'^(\1)', value)
    return unescape(re.sub('<[^>]+>', ' ', value)).replace('\xa0', ' ')


def modules(repo, revision):
    def git(*parts):
        return subprocess.check_output(['git', '-C', str(repo), *parts])
    rev = git('rev-parse', '--verify', revision+'^{commit}').decode().strip()
    checks = {}
    with TemporaryDirectory() as folder:
        for name in FILES:
            src = 'ege-profil/part-two/'+name
            obj = rev+':'+src
            data = git('show', obj)
            checks[src] = {'gitBlob':git('rev-parse',obj).decode().strip(),'sha256':hashlib.sha256(data).hexdigest()}
            (Path(folder)/name).write_bytes(data)
        js = "const a=require('./content-finance.js'),b=require('./content-models.js'),c=require('./optimal-choice.js'); console.log(JSON.stringify([a,b.filter(l=>l.id.startsWith('model-')),c.stations]));"
        data = json.loads(subprocess.check_output(['node','-e',js], cwd=folder))
    return rev, checks, data


def verify_earlier(stations):
    rows = []
    for station in stations:
        for i,t in enumerate(station['tasks'],1):
            rows.append({'id':f'optimal-choice/{station["id"]}/{i}', **{k:t[k] for k in ('prompt','kind','params','fields')}})
    digest=hashlib.sha256(json.dumps(rows,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()).hexdigest()
    assert len(rows)==48 and digest==PRIOR_SPECIALIZED, 'Earlier 48-case acceptance no longer matches these printed tasks/keys'
    return {'count':48,'sha256':digest,'kinds':dict(Counter(r['kind'] for r in rows)), 'sourcePR':959}


def calendar_loan(p):
    months = [('январь','января'),('февраль','февраля'),('март','марта'),('апрель','апреля'),('май','мая'),('июнь','июня'),('июль','июля'),('август','августа'),('сентябрь','сентября'),('октябрь','октября'),('ноябрь','ноября'),('декабрь','декабря')]
    monthnames = {word:i for i,words in enumerate(months,1) for word in words}
    n = int(one(r'кредит на (\d+) месяцев',p))
    r = one('банк увеличивает остаток долга на '+NUM+'%',p)
    start_month, start_year = re.search(r'Первый расчётный месяц — (\w+) (\d{4})',p).groups()
    low, high, end_year = re.search(r'С (\w+) по (\w+) (\d{4}) года включительно',p).groups()
    first = int(start_year)*12 + monthnames[start_month]
    end_year = int(end_year)
    lo = (end_year-int(monthnames[low]>monthnames[high]))*12 + monthnames[low] - first
    hi = end_year*12 + monthnames[high] - first + 1
    assert 0<=lo<hi<=n
    paid = one('в сумме '+NUM+' тыс',p)
    factor = hi-lo + r*sum(range(n-hi+1,n-lo+1))/100
    unit = paid/factor
    balances = [(n-i)*unit for i in range(n+1)]
    return balances,[r]*n,lo,hi,[F(n-lo),factor,unit*n],unit*n


def monthly(p):
    if 'Какую сумму он взял' in p:
        return calendar_loan(p)
    principal,n=one('Банк выдал '+NUM+r' тыс. рублей на (\d+) мес',p)
    n=int(n)
    parts=re.search(r'После (\d+)-го платежа заканчивается первый этап, а остаток равен (\d+) тыс',p)
    if parts:
        cut,mid=map(int,parts.groups())
        balances=[principal-i*(principal-mid)/cut for i in range(cut+1)]
        balances += [F(mid)*(n-i)/(n-cut) for i in range(cut+1,n+1)]
    else:
        cut=n
        balances=[principal*(n-i)/n for i in range(n+1)]
    interval=re.search(r'с (\d+)-го по (\d+)-(?:й|е) платёж',p,flags=re.I)
    lo,hi=(int(interval[1])-1,int(interval[2])) if interval else (0,n)
    assert 0<=lo<hi<=n and balances[-1]==0
    amort=balances[lo]-balances[hi]
    base=sum(balances[lo:hi]); want_rate='Найдите месячную ставку' in p
    if want_rate:
        paid=one('внесли '+NUM+' тыс',p);rate=(paid-amort)*100/base;rates=[rate]*n
    elif parts:
        r1,r2=one('этап 1 — '+NUM+'%, этап 2 — '+NUM+'%',p);rates=[r1]*cut+[r2]*(n-cut)
    else:
        rate=one('долг увеличивают на '+NUM+'%',p);rates=[rate]*n
    interest=sum(balances[i]*rates[i]/100 for i in range(lo,hi))
    ans=rates[0] if want_rate else interest if 'именно в виде процентов' in p else amort+interest
    if want_rate: assert amort+interest==paid
    return balances,rates,lo,hi,[balances[0]-balances[1],balances[lo],ans],ans


def annual(p):
    rate=one('увеличивают на '+NUM+'%',p);k=1+rate/100
    principal_back='Какую сумму банк первоначально выдал' in p
    if principal_back:
        pay=one('Каждый платёж составляет '+NUM+' тыс',p)
        principal=pay/k+pay/k**2
    else:
        principal=one('Первоначальная сумма кредита равна '+NUM+' тыс',p)
        pay=principal/(1/k+1/k**2)
    post=k*principal-pay
    if principal_back:ans=principal
    elif 'Каков остаток' in p:ans=post
    elif 'На сколько суммарные' in p:ans=2*pay-principal
    elif 'величину одного платежа' in p:ans=pay
    else:raise ValueError(p)
    assert principal/(1/k+1/k**2)==pay and k*post==pay
    return [principal,post,F(0)],[rate,rate],0,2,[k,post if principal_back else k*principal,ans],ans


def check_finance(t):
    p=plain(t['prompt']);is_annual='Кредит выдан на два года' in p
    balances,rates,lo,hi,steps,ans=(annual if is_annual else monthly)(p)
    interest=[b*r/100 for b,r in zip(balances,rates)]
    payments=[before+i-after for before,i,after in zip(balances,interest,balances[1:])]
    # Reconstruct backwards from the published payoff date, independently of the forward balance array.
    debt=F(0)
    for i in reversed(range(len(rates))):
        debt=(debt+payments[i])/(1+rates[i]/100)
        assert debt==balances[i]
    assert sum(payments)==balances[0]+sum(interest)
    assert len(t['ledger'])==len(rates)
    for i,row in enumerate(t['ledger']):
        assert [num(row[k]) for k in ('before','after','interest')]==[balances[i],balances[i+1],interest[i]]
    # Charging interest to closing balances is a plausible timing error.
    wrong=sum(balances[i+1]*rates[i]/100 for i in range(lo,hi))
    assert wrong!=sum(interest[lo:hi])
    return steps,[ans],{'periods':len(rates),'selected':[lo+1,hi],'principalRepaid':str(balances[lo]-balances[hi]),
            'interest':str(sum(interest[lo:hi])),'payments':str(sum(payments[lo:hi])),'wrongClosingInterest':str(wrong)}


def check_params(t, **expected):
    actual=t['meta']
    assert set(expected)==set(actual)-{'family'} and all(num(actual[k])==v for k,v in expected.items()),(t['id'],expected,actual)


def check_model(t):
    p=plain(t['prompt']);kind=t['meta']['family'];selected=[]
    if kind=='fence':
        L=one('Есть '+NUM+' м ограды',p);x=L/4;y=L-2*x;steps=[2,x,y];fin=[x,y,x*y]
        # S(x) = L²/8 − 2(x−L/4)² across 0<x<L/2.
        check_params(t,L=L)
        at=lambda z:z*(L-2*z);interval=(F(0),L/2);maximizer=x
        assert at(x)==L**2/8;wrong=L/3;assert at(wrong)<at(x)
    elif kind=='revenue':
        B,k=one('q = '+NUM+' − '+NUM+'p',p);c=one('Себестоимость изделия '+NUM+' рублей',p)
        check_params(t,k=k,c=c,B=B)
        ceiling=B/k;price=(c+ceiling)/2;q=B-k*price;steps=[ceiling,price,q];fin=[price,q,(price-c)*q]
        at=lambda z:(z-c)*(B-k*z);interval=(c,ceiling);maximizer=price
        assert c<=price<=ceiling and fin[-1]==k*(ceiling-c)**2/4;wrong=B/(2*k);assert at(wrong)<at(price)
    elif kind=='boundary':
        perimeter=one('Периметр прямоугольного участка '+NUM+' м',p);cap=one('не должна превышать '+NUM+' м',p)
        s=perimeter/2;check_params(t,p=s,cap=cap);x=min(s/2,cap);y=s-x;steps=[s,s/2,x];fin=[x,y,x*y]
        at=lambda z:z*(s-z);interval=(F(0),min(s,cap));maximizer=x
        wrong=s/2 if cap<s/2 else cap;assert wrong>cap or at(wrong)<at(x)
    elif kind=='discrete':
        limit=int(one('0 ≤ n ≤ '+NUM,p));a,b,c=one(r'P\(n\) = −'+NUM+r'n(?:²|\^\(2\)) \+ '+NUM+'n − '+NUM,p)
        check_params(t,a=a,b=b,C=c,limit=limit)
        at=lambda z:-a*z*z+b*z-c;vertex=b/(2*a);lo=int(vertex);steps=[vertex,at(lo),at(lo+1)]
        options=[(at(F(n)),n) for n in range(limit+1)];best=max(v for v,n in options);winners=[n for v,n in options if v==best]
        assert len(winners)==1;fin=[winners[0],best];assert at(vertex)>best and vertex.denominator>1
        return steps,fin,{'domain':'integer','enumerated':limit+1,'nextInteger':str(at(lo+1))}
    elif kind=='box':
        L=one('листа картона со стороной '+NUM+' см',p);x=L/6;y=L-2*x;v=x*y*y
        check_params(t,L=L,a=x)
        at=lambda z:z*(L-2*z)**2;interval=(F(0),L/2);maximizer=x;steps=[L/2,x,y];fin=[x,y,v]
        assert at(L/2)==0 and v>0
        # V(x*)−V(z)=4(z−x*)²(4x*−z), positive away from x* on 0<z<3x*.
    elif kind=='motion':
        d=one(r'точке \('+NUM+'; 0',p);u,v=one('скоростью '+NUM+r' м/с.*?скоростью '+NUM+' м/с',p);T=one('длится '+NUM+' с',p)
        a=u*u+v*v;check_params(t,a=d/a,d=d,T=T);time=u*d/a;at=lambda z:(d-u*z)**2+(v*z)**2;interval=(F(0),T);maximizer=time
        min_d2=at(time);dist=F(isqrt(min_d2.numerator),isqrt(min_d2.denominator));assert dist*dist==min_d2 and 0<time<T
        steps=[a,time,min_d2];fin=[time,dist];wrong=min(T,d/u);assert at(wrong)>min_d2
    else:raise ValueError(kind)
    for j in range(41):
        z=interval[0]+F(j,40)*(interval[1]-interval[0]);delta=at(maximizer)-at(z)
        if kind=='motion':assert delta==-a*(z-time)**2
        elif kind=='box':assert delta==4*(z-x)**2*(4*x-z)>=0
        elif kind=='boundary':assert delta==(maximizer-z)*(s-maximizer-z)>=0
        elif kind=='fence':assert delta==2*(z-x)**2>=0
        elif kind=='revenue':assert delta==k*(z-price)**2>=0
        selected.append(delta)
    return steps,fin,{'domain':'continuous','identitySamples':len(selected),'intervalBoundaries':[str(n) for n in interval]}


def check_task(t,solver):
    steps,final,audit=solver(t)
    assert len(steps)==len(t['steps']) and len(final)==len(t['final'])
    for target,original in zip(steps+final,t['steps']+t['final']):
        assert num(target) in [num(x) for x in original['answers']],(t['id'],target,original)
    return steps,final,audit


def controls(cards):
    examples=[
      ('h12-monthly-balance-1','interest after the first payment','ledger',0),
      ('h12-monthly-balance-5','exclude May from the requested interval','text',('С мая','С июня')),
      ('h12-two-stage-balance-5','end at payment 6 instead of 7','text',('по 7-й платёж','по 6-й платёж')),
      ('h12-equal-annual-payments-4','change one equal payment without changing the borrowed principal','text',('712,86','711,86')),
      ('model-fence-1','change fence length without updating the diagram and keys','text',('40 м','44 м')),
      ('model-revenue-1','maximize revenue instead of profit','key',(0,15)),
      ('model-boundary-1','use the inadmissible square','key',(0,10)),
      ('model-discrete-1','round the vertex upwards','key',(0,6)),
      ('model-box-1','use the degenerate carton endpoint','key',(0,6)),
      ('model-motion-1','return squared distance as a length','key',(1,400))]
    checked=[]
    for id,label,kind,value in examples:
        original,solver=cards[id];t=deepcopy(original)
        if kind=='ledger':
            row=t['ledger'][value];row['interest']=float(num(row['interest'])*num(row['after'])/num(row['before']))
        elif kind=='key':
            position,replacement=value;t['final'][position]['answers']=[replacement]
        else:
            before,after=value;assert before in t['prompt'];t['prompt']=t['prompt'].replace(before,after,1)
        try:check_task(t,solver)
        except AssertionError:checked.append({'id':id,'rejected':label})
        else:raise AssertionError('Missed negative control '+id)
    return checked


def verify(repo,revision):
    rev,checks,(finance,models,specialized)=modules(repo,revision)
    report={'revision':rev,'sources':checks,'specializedPriorAcceptance':verify_earlier(specialized),'groups':{},'tasks':{}}
    cards={}
    for label,lessons,solver,count in [('financial',finance,check_finance,18),('supplementalOptimization',models,check_model,36)]:
        registered=Counter()
        for lesson in lessons:
            for t in lesson['tasks']:
                id=t['id'];assert id not in cards;cards[id]=(t,solver)
                steps,final,audit=check_task(t,solver)
                registered[lesson['id']]+=1
                report['tasks'][id]={'group':label,'stepKeys':list(map(str,steps)),'finalKeys':list(map(str,final)),**audit}
        assert sum(registered.values())==count
        report['groups'][label]=dict(registered)
    assert len(report['tasks'])+report['specializedPriorAcceptance']['count']==102
    report['negativeControls']=controls(cards)
    return report


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--repo',type=Path,default=Path.cwd());parser.add_argument('--revision',default='HEAD');parser.add_argument('--json',type=Path)
    args=parser.parse_args();report=verify(args.repo,args.revision)
    if args.json:args.json.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
    print('Verified 18 financial prompts, 36 supplemental optimization prompts, 48 fingerprint-bound earlier acceptances at',report['revision'])
