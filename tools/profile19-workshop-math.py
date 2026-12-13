"""Independent finite checks of the authors' answers. Run from any directory."""
import json
from pathlib import Path

source = (Path(__file__).resolve().parents[1] / 'ege-profil/part-two/numbers-workshop-data.js').read_text(encoding='utf8')
tasks = json.loads(source.split('globalThis.Profile19Examples = ', 1)[1].strip().removesuffix(';'))
assert len(tasks) == len({t['id'] for t in tasks}) == 66
def check_training():
    """Do not let the answer to (a) reveal the answer to (b)."""
    from collections import Counter
    pairs=Counter((t['parts'][0]['answer'],t['parts'][1]['answer']) for t in tasks
                  if all(p['answer'] in ('да','нет') for p in t['parts'][:2]))
    assert sum(pairs.values())==36
    assert all(6 <= pairs[a,b] <= 12 for a in ('да','нет') for b in ('да','нет')), pairs
    assert 16 <= pairs['да','да'] + pairs['нет','нет'] <= 20, pairs
    print('Boolean pairs',dict(pairs))
    by_id={t['id']:t for t in tasks}
    # Intermediate answers to the changed questions, including the constructed witnesses.
    keys={
        ('A1',1):[132//12,9], ('A2',1):[12,3+4], ('B1',0):[100-1,891//99,9-1],
        ('B4',0):[100,1500//100%10], ('B5',0):[(42-15)//9,42-28],
        ('C2',0):[62//13,len([y for y in range(62//13+1) if (62-13*y)%2==0])],
        ('D3',0):[10-3,7%4], ('D6',0):[2-1,4**5], ('E1',0):[3,9-1,sum(range(1,10))],
        ('E3',0):[15-1,2**3], ('F2',1):[(36-9*3)//3,6-4], ('F4',0):[4,4],
        ('G1',1):[12,6*2,522%12], ('G2',1):[195-sum(range(5,36,5)),195-sum(i for i in range(3,34,3) if i%5)],
        ('G8',0):[0,27%2], ('H2',1):[3-1,5*2+4], ('I3',1):[3,9-1],
    }
    for (key,index),values in keys.items():
        steps=by_id[key]['parts'][index]['steps']
        assert [s[1] for s in steps]==list(map(str,values)), (key,index)
    assert sum(len(p['steps']) for t in tasks for p in t['parts'])==539
    assert all(len(s)==5 and all(x.strip() for x in s) for t in tasks for p in t['parts'] for s in p['steps'])


def section(key):
    return [t for t in tasks if (t['id'][0] if t['id'][0]!='G' else ('G1' if int(t['id'][1:])<=4 else 'G2')) == key]


def check_A():
    """Независимый конечный перебор для A1–A7, включая перенос."""
    from math import gcd,lcm,isqrt,prod
    from pathlib import Path
    import json, re
    A = section("A")
    def verify(i,*answers):
        p=A[i-1]
        assert p['id']=='A'+str(i) and len(p['parts'])==3
        actual=[x['answer'] for x in p['parts']+[p['transfer']]]
        expected=[('да' if a else 'нет') if isinstance(a,bool) else str(a) for a in answers]
        assert actual==expected, (p['id'],actual,expected)
        for z in p['parts']:
            assert 2<=len(z['steps'])<=4
            for s in z['steps']:
                assert len(s)==5 and all(s) and re.fullmatch(r'-?\d+|да|нет',s[1])
        print(p['id'],actual,'OK')
    def pairs(g,L):
        return [(x,y) for y in range(g,L+1,g) for x in range(g,y,g) if gcd(x,y)==g and lcm(x,y)==L]
    P=pairs(12,2160)
    assert [x//12 for x,y in reversed(P)]==[1,4,5,9]
    assert not any(x==120 for x,y in P) and (108,240) in P
    verify(1,any(x==48 for x,y in P),any(y-x==132 for x,y in P),min(x+y for x,y in P),min(y-x for x,y in pairs(6,504)))
    def square_cube(a,b,M):
        return [n for n in range(1,M+1) if isqrt(a*n)**2==a*n and round((b*n)**(1/3))**3==b*n]
    P=square_cube(72,12,10**6)
    assert P==[18*t**6 for t in range(1,7)]
    assert 18 in P and 12*144==12**3 and 72*144==2**7*3**4
    verify(2,72 in P,144 in P,len(P),len(square_cube(50,4,31249)))
    def divisors(n):
        return [x for x in range(1,n+1) if n%x==0]
    P=[n for n in range(1,865) if len(divisors(n))==24]
    assert min(n for n in P if sum(len(divisors(x))==2 for x in divisors(n))==2)==864
    verify(3,360 in P,any(n<400 and sum(len(divisors(x))==2 for x in divisors(n))==2 for n in P),min(P),next(n for n in range(1,401) if len(divisors(n))==18))
    P=[n for n in range(1,2027) if n%8==5 and n%12==9]
    verify(4,any(n%18==5 for n in P),any(30<n<50 for n in P),sum(n%7==2 and n%5!=0 for n in P),next(n for n in range(1,211) if n%6==2 and n%10==8 and n%7==0))
    P=[n for n in range(1,2027) if (2**n+3**n)%7==0]
    verify(5,(2**2025+3**2025)%7,any(n%2==0 for n in P),sum((2**n+3**n)%77==0 for n in P),max(n for n in range(1,2025) if (5**n+3**n)%17==0))
    P=[(3*n+12,gcd(5*n+34,3*n+12)) for n in range(1,2027)]
    assert all(d==gcd(n-10,42) for n,(b,d) in enumerate(P,1))
    verify(6,P[23][1],any(b//d==2 for b,d in P),sum(d==1 for b,d in P),sum(gcd(4*n+17,3*n+12)==1 for n in range(1,91)))
    P=[0];v=1
    for n in range(1,4011):
        v*=n
        P.append(P[-1])
        while v%10==0:
            v//=10;P[-1]+=1
    assert P[4000]==999 and P[4005]==1000<P[4010]
    verify(7,P[100],30 in P,len(set(range(1,1001))-set(P)),next(i for i in range(2,len(P)) if P[i]-P[i-1]>=5))
    print('steps',sum(len(part['steps']) for task in A for part in task['parts']))


def check_B():
    """Exhaustive checks of training problems on decimal notation."""
    from itertools import permutations, combinations, combinations_with_replacement
    from collections import defaultdict, Counter
    from pathlib import Path
    import json
    def ds(n): return sum(map(int,str(n)))
    def rev(n): return int(str(n)[::-1])
    def answers():
        r=[]
        def add(*a):r.append(['да' if n is True else 'нет' if n is False else str(n) for n in a])
        d=Counter((ds(n),n-rev(n)) for n in range(100,1000) if n%10)
        add(d[14,891]>0,d[14,450]>0,d[14,396],d[13,594])
        f=defaultdict(list)
        for i in range(100,1000):f[i+ds(i)].append(i)
        assert f[810]==[792,801]
        add(len(f[810])>1,any(len(v)>=3 for v in f.values()),sum(len(v)>1 for v in f.values()),sum(ds(n)-ds(n+9)==9 for n in range(1000,9991)))
        both=lambda a,b,m: (100*a+b)%m==0 and (100*b+a)%m==0
        c=[(a,b) for a,b in combinations(range(10,100),2) if both(a,b,21)]
        assert (14,28) in c
        add(len(c)>0,any(a%7!=0 or b%7!=0 for a,b in combinations(range(10,100),2) if both(a,b,7)),len(c),min(a*1000+b for a in range(100,1000) for b in range(100,1000) if a!=b and (a*1000+b)%7==0 and (b*1000+a)%7==0 and a%7 and b%7))
        def removed(k):
            return [x for x in range(1000,10000) if x==k*(100*(x//1000)+x%100)]
        assert not removed(8) and 1500 in removed(15)
        add(bool(removed(15)),bool(removed(7)),len(removed(9)),len(removed(11)))
        s=[ds(n) for n in range(20000)]
        groups=defaultdict(list)
        for x in range(1000,10000):groups[s[x]].append(x)
        poss={x+y for x in range(1000,10000) for y in groups[42-s[x]]}
        assert not any(s[n]==32 for n in poss) and s[1999]+s[1319]==42 and s[1999+1319]==15
        add(any(s[n]==15 for n in poss),any(s[n]==33 for n in poss),min(n for n in poss if s[n]==24),max(s[x+y] for x in range(100,1000) for y in range(100,1000) if s[x]+s[y]==38))
        def D(seq): return [int(''.join(p)) for p in permutations(seq) if p[0]!='0']
        d=D('012348')
        add(any(n%99==0 and n//100000==8 and n%10==4 for n in d),sum(n%99==0 for n in d),sum(n%396==0 for n in d),sum(n%396==0 for n in D('012357')))
        # DP by last two digits and total, preserving exact counts for all digit strings.
        dp={(0,0,0):(1,0)}
        for i in range(1,11):
            q={}
            for (x,y,s),(ct,mn) in dp.items():
                for z in range(1,min(9,15-x-y if i>=3 else 9)+1):
                    k=(y,z,s+z)
                    c,v=q.get(k,(0,10**20))
                    q[k]=(ct+c,min(v,mn*10+z))
            dp=q
            if i in (7,10):
                best=max(s for x,y,s in dp)
                ways=sum(c for (x,y,s),(c,mn) in dp.items() if s==best)
                num=min(mn for (x,y,s),(c,mn) in dp.items() if s==best)
                if i==7: a=(best,num,ways)
                else:
                    assert best==54
                    add(*a,ways)
        return r

    refs=answers()
    print(refs)
    tasks=section("B")
    assert len(tasks)==7
    for t,exp in zip(tasks,refs):
        got=[p['answer'] for p in t['parts']]+[t['transfer']['answer']]
        assert got==exp,(t['id'],got,exp)
        for p in t['parts']:
            assert 2<=len(p['steps'])<=4
            for step in p['steps']:
                assert len(step)==5 and all(isinstance(f,str) and f.strip() for f in step)
                assert step[1] in ('да','нет') or str(int(step[1]))==step[1]
    print('OK',sum(len(p['steps']) for t in tasks for p in t['parts']),'steps')


def check_C():
    from pathlib import Path
    from math import isqrt, gcd
    import re,json
    data = section("C")
    def check(i,*exp):
     d=data[i-1]; assert d['id']=='C'+str(i)
     got=[p['answer'] for p in [*d['parts'],d['transfer']]]
     assert got==list(map(str,exp)),(got,exp)
     for p in d['parts']:
      assert 2<=len(p['steps'])<=4
      for s in p['steps']: assert len(s)==5 and re.fullmatch('да|нет|-?[0-9]+',s[1]) and all(s)
     print(d['id'], got)
    def yn(t):return 'да' if t else 'нет'
    s=[(x,y) for x in range(1,60) for y in range(1,60) if 7*x+11*y==382]
    check(1,yn(any(x+y==44 for x,y in s)),len(s),min(abs(x-y) for x,y in s),min(x-y for x in range(1,60) for y in range(1,x+1) if 8*x+13*y==474))
    def miss(a,b,mi):
     r={a*x+b*y for x in range(mi,201) for y in range(mi,201)}
     assert set(range(201,201+a))<=r
     return set(range(1,201))-r
    s=miss(8,13,0)
    assert 73 not in s and 63 not in s
    check(2,yn(62 not in s),yn(83 not in s),len(s),max(miss(5,12,1)))
    def frames(n):return [(x,y) for x in range(2,n+1) for y in range(1,x) if x*x-y*y==n]
    s=frames(360)
    check(3,yn(frames(90)),len(s), min(x for x,y in s if y>=10),len(frames(400)))
    def pairs(a,b,m):
     return [(x,y) for x in range(1,a+abs(a*b-m)+1) for y in range(1,b+abs(a*b-m)+1) if x*y==b*x+a*y-m]
    def first(a,b):
     return next(n for n in range(1,2600) if sum(n%j==0 for j in range(1,b))+sum(n%j==0 for j in range(1,a))==a+b-2)+a*b
    s=pairs(8,10,56);check(4,yn(sum(x==y for x,y in s)>=2),len(s),first(8,10),first(5,7))
    def unit(n):return [(x,y) for x in range(1,2*n) for y in range(x+1,n*n+n+1) if n*(x+y)==x*y]
    check(5,yn(any(y==15 for x,y in unit(6))),len(unit(12)),next(n for n in range(1,100) if len(unit(n))==10),max(y for x,y in unit(18) if x>=21))
    s=[gcd(3*n+2,5*n+8) for n in range(1,2027)]
    check(6,yn(any(g%7==0 for g in s[::2])),max(s),s.count(1),sum(gcd(4*n+3,7*n+9)==5 for n in range(1,61)))
    d=[min(abs(k*k-n) for k in range(1,47)) for n in range(1,2027)]
    check(7,yn(10 in d[:99]),max(d),sum(d),d[:500].count(8))


def check_D():
    """Independent checks for D1–D7. No network or imports outside stdlib."""
    from pathlib import Path
    import json, re, math, itertools as it
    bank = section("D")
    def check(num, results, steps):
        d=bank[num-1]
        assert d['id']==f'D{num}'
        assert [p["answer"] for p in d['parts']]+[d['transfer']['answer']]==list(map(str,results)), (num,results)
        assert [[s[1] for s in p['steps']] for p in d['parts']]==[[str(i) for i in j] for j in steps],num
        for p in d['parts']:
            assert 2<=len(p['steps'])<=4 and all(len(s)==5 and all(x.strip() for x in s) for s in p['steps'])
        print(f'D{num} OK')
    def yn(x):return 'да' if x else 'нет'
    def partitions(total,m=1,space=0):
        if not total:
            yield ()
        for a in range(m,total+1):
            if total-a>=a+space or a==total:
                for r in partitions(total-a,a+space,space):
                    yield (a,)+r
    P=list(partitions(89,1,4))
    k=max(map(len,P))
    assert (4,9,13,17,21,25) in P and (1,5,9,13,17,44) in P
    check(1,[yn(any(len(x)==5 and all(i%2 for i in x) for x in P)),k,min(x[-1] for x in P if len(x)==k),max(x[0] for x in partitions(79,1,5) if len(x)==4)],[[sum(range(1,18,4)),89-sum(range(1,14,4))],[sum(range(1,26,4)),89-sum(range(1,18,4))],[sum(range(4,25,4)),sum(range(5,26,4))-89]])
    def good(x):return x[0]+x[1]>x[-1]
    def tri(n,total):return [x for x in partitions(total,1,1) if len(x)==n and good(x)]
    # a = 3 and five lengths would require L-b >= 3. Test every allowed offset up to L-b=2.
    def tails():return list(it.combinations(range(1,3),3))
    min7=next(t for t in range(28,101) if tri(7,t))
    max7=max(x[-1] for x in tri(7,100))
    min6=min(sum(x)+23 for x in it.combinations(range(1,23),5) if good(x+(23,)))
    check(2,[yn(tails()),min7,max7,min6],[[3-1,len(range(3))],[7-2,7-2+1],[21+1,min(b for b in range(30) if 2*b-1>=22),22+sum(range(13,17))+21,100-sum((10,11,12,13,15,20))]])
    # Enumerate admissible maxima and actual available cards
    def caps(a,b,c,odd=False):
        for s in range(1,100):
            for r in range(a,100,a):
                blue=range(b+a,r+1,a)
                red=range(c+2,2*s+1-int(odd),2)
                if len(blue)>=s and len(red)>=r:yield (s,r)
    pairs=set(caps(4,-40,-30))
    assert (2,8) in pairs
    check(3,[yn((3,7) in pairs),yn(any(sum(x)==48 for x in pairs)),max(map(sum,pairs)),max(map(sum,caps(3,-21,-11,True)))],[[10-3,(10-3)%4],[len(range(-28,1,2)),max(x for x in range(0,48,4) if x*2<=63),len(range(-36,29,4))],[len(range(-36,1,4)),4*(15+10),len(range(-36,33,4)),len(range(-28,37,2))-32]])
    def av(x):return [sum(v)/len(v) for v in (x,x[:-1],x[1:-1])]==[20,18,19]
    def num(mult):
        ok=[]
        for n in range(3,21): # smallest = 20-n > 0
            a,b=18*(n-1)-19*(n-2),20*n-18*(n-1)
            if a>0 and a%mult==b%mult==0:
                choices=list(range(a+mult,b,mult))
                if len(choices)<n-2: continue
                low=sum(choices[:n-2]); high=sum(choices[-(n-2):])
                if low<=19*(n-2)<=high and 19*(n-2)%mult==0:ok.append(n)
        return ok
    odds=list(range(1,32,2))
    assert sum(odds)==16*16 and sum(odds[1:])==15*17 and sum(odds[1:-1])==14*16
    assert av(list(range(2,35,2))+[54])
    check(4,[yn(av([15,18,19,20,28])),yn(num(3)),max(num(2)),max(n for n in range(3,19) if 16*n-17*(n-1)>0)],[[100-72,72-57],[0,(-2)%3],[-18+2*19,2,20*18-18*17,4+15*2]])
    def valid(groups,n):
        return sorted(it.chain(*groups))==list(range(1,n+1)) and len(set(map(len,groups)))==len(groups) and len(set(map(sum,groups)))==1
    def upper(n):
        S=n*(n+1)//2
        for k in range(n,0,-1):
            if S%k:continue
            least=next(m for m in range(1,n+1) if sum(range(n-m+1,n+1))>=S//k)
            if sum(range(least,least+k))<=n:return k
    assert valid([[6,22,23,24],[1,14,19,20,21],[2,7,15,16,17,18],[3,4,5,8,9,10,11,12,13]],24)
    assert valid([[1,12,18,19,20],[2,6,14,15,16,17],[3,4,5,7,8,9,10,11,13]],20)
    check(5,[yn(valid([[3]+list(range(18,25)),[1,2]+list(range(4,18))],24)),yn(upper(24)>=5),upper(24),upper(20)],[[300//2,150-sum(range(18,25))],[300//5,sum(range(3,8))],[max(k for k in range(25) if k*(k+1)<=48),sum(range(2,8)),75-69,75-2-sum(range(15,19))]])
    P20=[x for x in partitions(20,2) if len(x)>1]
    assert max(math.prod(x) for x in P20 if len(x)==5)==1024
    assert {x for x in partitions(25,2) if math.prod(x)==8748}=={(2,2)+(3,)*7,(3,)*7+(4,)}
    check(6,[yn(any(len(x)==5 and math.prod(x)>1024 for x in P20)),yn(any(math.prod(x)==1000 for x in P20)),max(map(math.prod,P20)),max(map(math.prod,partitions(25,2)))],[[3*3-2*4,4**5],[3*(5+2),(2-1)*(2-1)-1],[2*(5-2)-5,9-8,next(i for i in range(3) if (20-2*i)%3==0)]])
    def selections(n):
        def grow(prefix=(),start=1):
            yield prefix
            for x in range(start,n+1):
                if n-x not in prefix and n+1-x not in prefix:
                    yield from grow(prefix+(x,),x+1)
        return list(grow())
    W=selections(24)
    mx=max(map(len,W))
    best=[x for x in W if len(x)==mx]
    other=[x for x in selections(21) if len(x)==11]
    assert len(other)==1
    check(7,[mx,yn(any(4 in x and 16 in x for x in best)),len(best),sum(other[0])],[[24//2,13+14],[5,9],[1+25-2,7-1,1]])


def check_E():
    """Independent enumeration of the seven processes."""
    from functools import cache
    from itertools import combinations, product
    import json, re
    from pathlib import Path
    data=section("E")
    assert [d['id'] for d in data]==[f'E{k}' for k in range(1,8)]
    def verify(i,*a):
        task=data[i-1]
        answers=[p['answer'] for p in task['parts']]+[task['transfer']['answer']]
        assert answers==[str(b) if type(b) is not bool else ('да' if b else 'нет') for b in a], (i,a,answers)
        for p in task['parts']:
            assert 2<=len(p['steps'])<=4
            for s in p['steps']:
                assert len(s)==5 and re.fullmatch('да|нет|-?[0-9]+',s[1])
        print(task['id'],*answers)
    def merge(n,op,stop):
        reachable={tuple(range(1,n+1))}
        for k in range(n,stop,-1):
            reachable={tuple(sorted([v for t,v in enumerate(row) if t not in (i,j)]+[op(row[i],row[j])])) for row in reachable for i,j in combinations(range(k),2)}
        return reachable
    P=merge(9,lambda a,b:a+b-3,2)
    assert {a+b-3 for a,b in P}=={21}
    verify(1,any(a+b-3==21 for a,b in P),any(a==b for a,b in P),len({a for a,b in P}),max(b for a,b in merge(8,lambda a,b:a+b-4,2)))
    assert {a for a,b in P}==set(range(13))
    def lamps(n,ring):
        result={}
        for pattern in product([0,1], repeat=n-1+ring):
            pattern=pattern+(0,)*(not ring)
            lit=tuple(j+1 for j in range(n) if pattern[j]^pattern[j-1])
            result[lit]=min(result.get(lit,n+1),sum(pattern))
        return result
    L=lamps(14,True)
    verify(2,(1,5) in L, tuple(range(1,15,2)) in L,L[2,5,9,14],lamps(10,False)[1,5,6,10])
    states=[{1}]
    for _ in range(10): states.append({v for a in states[-1] for v in [a+1,2*a]})
    all7=set.union(*states[:8])
    assert 15 in states[6] and max(states[3])==8
    verify(3,15 in states[5],51 in all7,len(all7),next(i for i,x in enumerate(states) if 47 in x))
    @cache
    def play(row):
        lengths=set()
        for i,j in combinations(range(3),2):
            if row[j]-row[i]>=2:
                y=list(row);y[j]-=1;y[i]+=1
                lengths.update(t+1 for t in play(tuple(sorted(y))))
        return lengths or {0}
    H=play((0,10,20))
    verify(4,9 in H,15 in H,max(H),len(play((1,8,15))))
    def game(total,m):
        R=[set() for i in range(total+1)]
        for n in range(total+1):
            for a in range(n//2+1):
                b=n-a
                if all(min(x,y) not in R[x+y] for i in range(1,min(b,m)+1) for x,y in [(a-i,b),(a,b-i)] if x>=0): R[n].add(a)
        return R
    R=game(2027,4)
    verify(5,7 not in R[14],12 not in R[33],len(R[2027]-{0}),bool(game(45,5)[45]-{0}))
    def fires(n,ring=False):
        return sum(not any(x[i-1] and x[i] for i in range(1-int(ring),n)) for x in product([0,1],repeat=n))
    u=[0,1]
    for _ in range(12):u.append(u[-1]+u[-2])
    assert all(fires(n)==u[n+2] for n in range(1,12))
    verify(6,fires(3),fires(6),fires(8,True),fires(10,True))
    M=lambda a,b:a*b+a+b
    P=merge(7,M,2)
    assert {M(a,b) for a,b in P}=={40319}
    verify(7,M(*next(iter(P))),(8,4479) in P,min(map(sum,P)),min(map(sum,merge(5,M,2))))


def check_F():
    """Независимая проверка ответов F1–F7."""
    from collections import Counter
    from itertools import combinations, product
    from math import comb
    from pathlib import Path
    import json, re
    bank=section("F")
    def check(i,*answers):
        card=bank[i-1]
        assert card["id"]=="F"+str(i)
        items=card["parts"]+[card["transfer"]]
        want=lambda v: ('да' if v else 'нет') if isinstance(v,bool) else str(v)
        assert [x["answer"] for x in items]==[want(v) for v in answers]
        for p in card['parts']:
            assert 2<=len(p['steps'])<=4
            for step in p['steps']:
                assert len(step)==5 and all(step) and re.fullmatch(r"-?\d+|да|нет",step[1])
        print(card["id"],*answers)

    def minpairs(n,m,k):
        counts=Counter(i%m for i in range(1,n+1))
        dp={0:0}
        for capacity in counts.values():
            ndp={}
            for old,cost in dp.items():
                for r in range(capacity+1):
                    ndp[old+r]=min(ndp.get(old+r,10**6),cost+comb(r,2))
            dp=ndp
        return dp[k]
    check(1,minpairs(50,7,7)==0,1+sum(min(3,v) for v in Counter(i%7 for i in range(1,51)).values()),minpairs(50,7,24),minpairs(60,5,18))
    def tournaments(n):
        # All sorted scores by adding one player to a smaller tournament.
        scores={(0,)}
        for k in range(1,n):
            new=set()
            for sc in scores:
                for w in product((0,1),repeat=k):
                    new.add(tuple(sorted([i+j for i,j in zip(sc,w)]+[k-sum(w)])))
            scores=new
        return scores
    t=tournaments(9)
    def tournament_bound(n,x):
        # Direct summation over the possible group sizes and explicit cyclic construction.
        k=max(i for i in range(1,n+1) if comb(i,2)+i*(n-i)>=i*x)
        assert k%2==1
        assert all(sum((j-i)%k in range(1,k//2+1) for j in range(k))+n-k==x for i in range(k))
        return k
    assert not any(set(x)<={3,5} for x in t)
    games={(i,(i+d)%9) for i in range(9) for d in range(1,5)}
    for i in (0,3,6):
        for j in ((i-1)%9,(i-2)%9):
            games.remove((j,i))
            games.add((i,j))
    assert len({frozenset(g) for g in games})==36 and sorted(Counter(i for i,j in games).values())==[3]*6+[6]*3
    check(2,(4,)*9 in t,any(set(x)<={3,6} for x in t),max(s.count(6) for s in t),tournament_bound(12,8))
    def triples(n,k):
        ans=set()
        for cuts in combinations(range(1,n),k-1):
            runs=[j-i for i,j in zip((0,)+cuts,cuts+(n,))]
            ans.add((sum(max(i-2,0) for i in runs),max(runs)))
        return ans
    t=triples(22,10)
    check(3,any(x==0 for x,y in t),(2,3) in t,max(x for x,y in t if y<=6),max(x for x,y in triples(16,7) if y<=4))
    def matrix(n):
        columns=list(product(*[(i,i+1) for i in range(0,n,2)]))
        assert all(sum(i in c for c in columns)==len(columns)//2 for i in range(n))
        actual=max(sum(i in c and j in c for c in columns) for i,j in combinations(range(n),2))
        assert comb(n,2)*(actual-1)<comb(n//2,2)*len(columns)
        return actual
    rows=[[1]*4+[0]*4]*3+[[0]*4+[1]*4]*3
    assert all(sum(r)==4 for r in rows) and all(sum(c)==3 for c in zip(*rows))
    # Check every possible common row. Four ones would already exceed the column sum.
    same4=any(all(4*x<=3 for x in row) for row in product((0,1),repeat=8) if sum(row)==4)
    check(4,same4,8*comb(3,2)%comb(6,2)==0,matrix(6),matrix(8))
    def ap(n,d):
        return [(a,k) for a in range(1,n) for k in range(2,n+1) if sum(range(a,a+k*d,d))==n]
    s=ap(180,1)
    check(5,any(k==8 for a,k in s),any(k==12 for a,k in s),len(s),len(ap(90,2)))
    def valid(n,d,m):
        def visit(chosen,a):
            if len(chosen)==m:
                yield chosen
                return
            for i in range(a,n+2-m+len(chosen)):
                if i-d not in chosen and i-2*d not in chosen:
                    yield from visit(chosen+(i,),i+1)
        return list(visit((),1))
    s=valid(28,3,10)
    check(6,any(1 in vals and 28 in vals for vals in s),bool(valid(28,3,11)),len(s),len(valid(17,2,6)))
    def clubs(N,A,B,C):
        res=[]
        for x in range(C+1):
            for ab in range(B-x+1):
                for ac in range(C-x+1):
                    for bc in range(C-x-ac+1):
                        u,v,w=A-x-ab-ac,B-x-ab-bc,C-x-ac-bc
                        if min(u,v,w)>=0 and u+v+w+x+ab+bc+ac==N:
                            res.append((x,ab+ac+bc,u+v+w,x+max(ab,ac,bc)))
        return res
    s=clubs(35,22,20,18)
    check(7,any(x==0 for x,y,z,w in s),any(y==z for x,y,z,w in s),min(w for x,y,z,w in s if z>=17),min(w for x,y,z,w in clubs(28,18,16,14) if z>=12))


def check_G1():
    from pathlib import Path
    from itertools import combinations
    from math import gcd,prod,isqrt
    import json,re
    G = section("G1")
    def check(i,*ans):
        t=G[i-1]
        assert t['id']=='G'+str(i)
        got=[p['answer'] for p in t['parts']+[t['transfer']]]
        expected=[('да' if v else 'нет') if isinstance(v,bool) else str(v) for v in ans]
        assert got==expected,(got,expected)
        for p in t['parts']:
            assert 2<=len(p['steps'])<=4
            for s in p['steps']:
                assert len(s)==5 and all(s) and re.fullmatch(r'-?\d+|да|нет',s[1])
        print(t['id'],got,'OK')
    def means(P,u,v):
        return all(sum(x)%k==0 for k in (u,v) for x in combinations(P,k))
    def minimal(u,v,lo,hi,size,cap):
        # If any two numbers differ by non-multiple of u or v, replacing one by the other fails.
        for k in range(1,cap//(lo*size)+1):
            a,b=lo*k,hi*k
            if (a-b)%u or (a-b)%v:continue
            pool=[x for x in range(a+1,b) if (x-a)%u==0 and (x-a)%v==0]
            for xs in combinations(pool,size-2):
                P=(a,*xs,b)
                if sum(P)<=cap and means(P,u,v):yield sum(P)
    P=(48,60,84,96,108,120)
    assert means(P,3,4) and sum(P)==516 and 2*P[-1]==5*P[0]
    check(1,any((17+t)%4==(35+t)%4==0 for t in range(4)),522 in set(minimal(3,4,2,5,6,522)),min(minimal(3,4,2,5,6,420)),min(minimal(2,3,3,7,5,150)))
    # Dynamic programming on distinct allowed values, each assigned no colour or one compatible colour.
    def cards(a,b,cap):
        D={(0,0):0}
        for n in range(1,cap+1):
            if n%a!=0 and n%b!=0: continue
            for (i,j),size in list(D.items()):
                for pair in [(i+n,j)]*(n%a==0)+[(i,j+n)]*(n%b==0):
                    if max(pair)<=cap:D[pair]=max(size+1,D.get(pair,0))
        return {i:d for (i,j),d in D.items() if i==j}
    def valid(R,B,k):
        return sum(R)==sum(B)==k and len(set(R+B))==len(R+B) and all(r%3==0 for r in R) and all(b%5==0 for b in B)
    D=cards(3,5,210)
    assert valid([3,6,9,12,15,18,21,24,27,33,42],[5,10,20,25,30,35,40,45],210)
    assert D[195]==18
    red=[3,6,9,12,18,21,24,27,33,42]
    blue=[5,10,15,20,25,30,35,55]
    assert len(red)+len(blue)==18 and valid(red,blue,195)
    check(2,valid([3,6,9,12,15,18,27],[5,10,20,25,30],90),D[195]==18,max(D.values()),cards(2,3,60)[60])
    def boards(k,lo,hi):
        def extend(P,start):
            if len(P)==k:
                yield P;return
            for x in range(start, hi//P[-1]+1 if P else isqrt(hi)+1):
                if not P or P[0]*x>=lo:yield from extend(P+[x],x+1)
        return list(extend([],1))
    D=boards(5,100,300)
    check(3,any(23 in p for p in D),any(p[-1]>=3*p[0] for p in D),max(map(sum,D)),min(p[0] for p in boards(4,60,210)))
    def sums(cap,k):
        pool=[m for m in range(4,cap+1) if any(m%v==0 for v in range(2,isqrt(m)+1))]
        def extend(rem,vals):
            if len(vals)==k:
                yield sum(vals);return
            for i,v in enumerate(rem):yield from extend([w for w in rem[i+1:] if gcd(w,v)==1],vals+[v])
        return list(extend(pool,[]))
    D=sums(150,5)
    check(4,bool(sums(150,6)),min(D),max(D),max(sums(100,4)))
    print('steps',sum(len(part['steps']) for task in G for part in task['parts']))


def check_G2():
    from pathlib import Path
    from math import isqrt
    from itertools import permutations
    from fractions import Fraction
    import json, re
    data=section("G2")
    def yn(t):return 'да' if t else 'нет'
    def check(i,*exp):
     d=data[i-5]; assert d['id']=='G'+str(i)
     got=[p['answer'] for p in [*d['parts'],d['transfer']]]
     assert got==list(map(str,exp)),(got,exp)
     for p in d['parts']:
      assert 2<=len(p['steps'])<=4
      for s in p['steps']:assert len(s)==5 and all(s) and re.fullmatch('да|нет|-?[0-9]+',s[1])
     print(d['id'],got)
    def gp(s):return all(a*c==b*b for a,b,c in zip(s,s[1:],s[2:]))
    s=[p for p in permutations(range(1,10),3) if gp(p)]
    check(5,yn(any(2*b==3*a for a,b,c in s)),sum(a<b for a,b,c in s),sum(gp(p[:3]) and gp(p[3:]) for p in permutations(range(1,10),6)),sum(gp(p) and p[0]<p[1] for p in permutations(range(1,10),4)))
    def roots(m,k,eq=False):
     d=(m+4)**2-4*(3*m+k)
     return d>=int(not eq) and isqrt(d)**2==d and (m+4-isqrt(d))%2==0 and m+4>isqrt(d)
    def count(k,eq=False):
     # (u-3)(v-3)=k-3 >0, u,v>3, m<= k.
     return sum(roots(m,k,eq) for m in range(1,k+1))
    check(6,yn(roots(10,15)),count(15),next(k for k in range(4,40) if count(k)==4),count(39,True))
    check(7,yn(24**2<2*17**2 and 17**2>2*12**2),yn(any(Fraction(24,17)<Fraction(p,q)<Fraction(17,12) for q in range(1,29) for p in range(1,60))),min(q for q in range(1,100) for p in range(1,200) if 2*q*q<p*p and p*12<17*q),min(q for q in range(1,100) for p in range(1,200) if 19*q<p*11 and p*p<3*q*q))
    def tri(s):
     for x in range(1,isqrt(s//3)+1):
      for y in range(x,isqrt((s-x*x)//2)+1):
       z=isqrt(s-x*x-y*y)
       if x*x+y*y+z*z==s: yield (x,y,z)
    assert set(tri(27))=={(1,1,5),(3,3,3)}
    check(8,yn(any(sum(t)==8 for t in tri(27))),yn(any(sum(t)%5==0 for t in tri(27*4**10))),sum(sum(t)<=2026 for i in range(9) for t in tri(27*4**i)),len(list(tri(54*4**6))))
    assert 27*4**9>2026**2


def check_H():
    """Exhaustive arithmetic and witness checks for applied questions H."""
    from pathlib import Path
    from itertools import combinations
    from functools import lru_cache
    import json
    H=section("H")
    def check(num, answers, steps):
        x=H[num-1]
        assert x['id']==f'H{num}'
        assert [p['answer'] for p in x['parts']]+[x['transfer']['answer']]==list(map(str,answers)), (num,answers)
        assert [[s[1] for s in p['steps']] for p in x['parts']]==[[str(i) for i in j] for j in steps],num
        assert all(2<=len(p['steps'])<=4 and all(len(s)==5 and all(v.strip() for v in s) for s in p['steps']) for p in x['parts'])
        print(f'H{num} OK')
    def yn(x):return 'да' if x else 'нет'
    schools=[(n,m,x)for n in range(2,87)for m in range(2,51)for x in range(101)if n*85-x==(n-1)*86 and m*52+x==(m+1)*54]
    t=[(n,m,x)for n in range(2,30)for m in range(2,30)for x in range(30)if 15*n+x==14.5*(n+1) and 11*m-x==10.5*(m-1)]
    assert len({n+m for n,m,x in t})==1 and (3,5,13) in t
    check(1,[yn((20,6,66) in schools),yn(any(n==m for n,m,x in schools)),max(x for n,m,x in schools if (85*n+52*m)%(n+m)==0),sum(t[0][:2])],[[20*85-19*86,7*54-6*52],[86,54-52,32%3],[min(n+m for n,m,x in schools),33*32,min(n for n in range(17,118)if 1056%n==0),32-22]])
    pairs=[(n,m,2*n//5,3*m//4)for n in range(5,101,5)for m in range(4,101-n,4)]
    assert not any(n+m==50 and g+h==25 for n,m,g,h in pairs)
    assert (40,16,16,12) in pairs
    check(2,[yn(any(g==h for n,m,g,h in pairs)),yn(any(n+m==56 and g+h==28 for n,m,g,h in pairs)),max(n for n,m,g,h in pairs if 2*(g+h)>n+m),max(m for n in range(3,81,3)for m in range(5,81-n,5) if 2*(n//3+4*m//5)<n+m)],[[6,6*5//2],[3-1,5*2+4],[14//2+1,5*14+4*8,13//2+1]])
    def packing(heavy,cap,a,b,c,block=False):
        bins=[(i,j,k)for i in range(2)for j in range(3)for k in range(4)if 0<i*heavy+j*4+k*3<=cap and not (block and i*k)]
        @lru_cache(None)
        def best(x,y,z):
            if not(x+y+z):return (0,0)
            possibilities=[]
            for i,j,k in bins:
                if i<=x and j<=y and k<=z:
                    count,combo=best(x-i,y-j,z-k)
                    possibilities.append((count+1,combo+i*j))
            return min(possibilities)
        return best(a,b,c)
    packs=packing(6,10,10,12,20)
    check(3,[yn(packs[0]<=17),yn(packing(6,10,10,12,20,True)[0]<=18),packs[1],packing(7,11,8,12,20)[0]],[[10,1+4//3,10*2+7*3],[12-10,20-4],[42-20,24-22,8+2]])
    def erased(v):return [x//10 if x%10==0 else x for x in v]
    def valid(x):return len(set(x))==10 and min(x)>=10 and max(x)<=99 and sum(x)==450 and sum(erased(x))==270
    def possible(v): # verify lower bound on sum of unchanged values
        numbers=[i for i in range(min(v)*10,100)if i%10]
        for low in range(99,9,-1):
            if min(v)*10>=low and sum(sorted([i for i in range(low,100)if i%10])[:10-len(v)])<=250:
                return low
    V=[c for k in range(1,10)for c in combinations(range(1,10),k)if sum(c)==20]
    assert valid([20,30,40,50,60,46,48,49,53,54])
    assert valid([32,33,34,35,36,37,43,50,60,90])
    A=[30,90,*range(11,17)]
    assert sum(A)-sum(erased(A))==13.5*8
    check(4,[yn(any(len(c)==2 for c in V)),max(map(len,V)),max(map(possible,V)),min(k for k in range(1,9) for c in combinations(range(1,10),k) if sum(c)*9==13.5*8)],[[10*18,180//9],[sum(range(1,7)),450-200,250-46-48-49-53],[sum(range(4,8)),sum(range(33,40)),250-sum(range(32,38))]])


def check_I():
    """Verification of tasks I with fixed bounds."""
    from itertools import product
    from pathlib import Path
    from fractions import Fraction
    from math import prod
    import json

    def s(n): return sum(map(int,str(n)))
    def p(n): return prod(map(int,str(n)))
    def chain(n):
        length=0
        while n>=10:n=s(n);length+=1
        return (length,n)
    def answers():
        arr=[]
        def add(*x):arr.append(['да' if a is True else 'нет' if a is False else str(a) for a in x])
        g={n:Fraction(n,s(n)) for n in range(100,1000)}
        add(11 in g.values(),sum(v==13 for v in g.values()),min(g,key=g.get),min(range(1000,10000),key=lambda n:Fraction(n,s(n))))
        assert [n for n,v in g.items() if v==13]==[117,156,195]
        assert [n for n,v in g.items() if v==min(g.values())]==[199]
        assert [n for n in range(1000,10000) if Fraction(n,s(n))<=Fraction(1099,19)]==[1099]
        ps=[n for n in range(10000,100000) if p(n)==7776]
        add(any(p(n)==7776 for n in range(1000,10000)),min(ps),len(ps),next(n for n in range(100000,1000000) if p(n)==62208))
        sums={n:Fraction(3*n+3,s(n)+s(n+1)+s(n+2)) for n in range(10,98)}
        assert 10 not in sums.values() and sums[80]==9
        add(any(v==4 and n//10!=(n+2)//10 for n,v in sums.items()),any(v==9 and n//10==(n+2)//10 for n,v in sums.items()),sum(v==7 for v in sums.values()),sum(v==5 for v in sums.values()))
        assert [n+1 for n,v in sums.items() if v==7]==[21,42,63,70,84]
        add(any(chain(n)[0]>=4 for n in range(1000,10000)),min(n for n in range(1000,10000) if chain(n)==(3,2)),sum(chain(n)==(3,1) for n in range(1000,10000)),sum(chain(n)==(3,3) for n in range(10000,100000)))
        return arr

    refs=answers()
    print(refs)
    tasks=section("I")
    assert len(tasks)==4
    for t,exp in zip(tasks,refs):
        got=[p['answer'] for p in t['parts']]+[t['transfer']['answer']]
        assert got==exp,(t['id'],got,exp)
        for p in t['parts']:
            assert 2<=len(p['steps'])<=4
            for step in p['steps']:
                assert len(step)==5 and all(isinstance(f,str) and f.strip() for f in step)
                assert step[1] in ('да','нет') or str(int(step[1]))==step[1]
    print('OK',sum(len(p['steps']) for t in tasks for p in t['parts']),'steps')


def check_J():
    """Independent enumerations of the four sequence tasks."""
    from itertools import product,accumulate
    from pathlib import Path
    import json, re
    data=section("J")
    assert [d['id'] for d in data]==[f'J{k}' for k in range(1,5)]
    def verify(i,*a):
        task=data[i-1]
        answers=[p['answer'] for p in task['parts']]+[task['transfer']['answer']]
        assert answers==[str(b) if type(b) is not bool else ('да' if b else 'нет') for b in a], (i,a,answers)
        for p in task['parts']:
            assert 2<=len(p['steps'])<=4
            for s in p['steps']:
                assert len(s)==5 and re.fullmatch('да|нет|-?[0-9]+',s[1])
        print(task['id'],*answers)
    def sums(n,last):
        return {sum(y) for x in product([-1,1],repeat=n-1) if (y:=list(accumulate(x,initial=1)))[-1]==last and min(y)>=1}
    s=sums(11,1)
    verify(1,25 in s,28 in s,len(s),max(sums(13,3)))
    def rec(s):
        for x in range(1,s[0]):
            a=[x]
            for y in s:a.append(y-a[-1])
            if min(a)>0:yield a
    R=list(rec([9,13,15,14,11]))
    S=[r for r in R if len(set(r))==6]
    T=[r for r in rec([10,13,11,8,12]) if r[0]==r[-1]]
    assert len(T)==1 and {x[-1]+x[0] for x in R}=={8}
    verify(2,(R[0][-1]+R[0][0])//2,any(max(r)<=8 for r in S),len(S),T[0][2])
    def days(n,b):
        result=[]
        t=0
        while len(result)<n:
            t+=1
            result.extend([t]*(2*t+b))
        return result[:n]
    def both(n,l=0,r=1):
        return list(zip(days(n,l),days(n,r)[::-1]))
    def same(n,l=0,r=1):return sum(a==b for a,b in both(n,l,r))
    assert same(329)==5 and same(427)==7 and same(429)==5
    C=[n for n in range(300,601) if same(n)==5]
    assert C==[319,329,372,382,429,439,490,500,555,565]
    verify(3,sum(min(a,b)>10 for a,b in both(360)),same(360),len(C),same(203,-1,-1))
    R=[set() for n in range(17)]
    R[0].add((0,0,0))
    for i in range(16):
        for x,p,m in R[i]:
            for k in range(1,min(3,16-i)+1):
                v=int('1'*k)
                R[i+k].add((x+v,p+(i>0),m))
                if i:R[i+k].add((x-v,p,m+1))
    verify(4,any(x==50 for x,_,_ in R[14]),any(x==111 for x,_,_ in R[14]),max(p for x,p,_ in R[14] if x==101),min(m for x,_,m in R[16] if x==112))
    print(sum(len(p['steps']) for r in data for p in r['parts']),'steps')


def check_K():
    """Проверки рейтингов, долей, судей и контрольных."""
    from pathlib import Path
    from itertools import combinations,combinations_with_replacement,product
    import json,re
    bank=section("K")
    def check(i,*answers):
        card=bank[i-1]
        assert card["id"]=="K"+str(i)
        items=card["parts"]+[card["transfer"]]
        want=lambda v: ('да' if v else 'нет') if isinstance(v,bool) else str(v)
        assert [x["answer"] for x in items]==[want(v) for v in answers]
        for p in card['parts']:
            assert 2<=len(p['steps'])<=4
            for step in p['steps']:
                assert len(step)==5 and all(step) and re.fullmatch(r"-?\d+|да|нет",step[1])
        print(card["id"],*answers)
    def percent(n,k):
        return (200*k+n)//(2*n)
    def hits(n,p):
        return [k for k in range(n+1) if percent(n,k)==p]
    assert hits(200,63)==[125,126]
    assert 77*39==83*39-234 # n < 39 in the transfer, strict
    check(1,bool(hits(8,63)),len(hits(200,63)),min(n for n in range(1,50) for k in hits(n,63) if percent(n+3,k)==60),max(n for n in range(1,39) for k in hits(n,38) if percent(n+2,k+2)==42))
    def results(n):
        a={i:i*3//4+(n-i) for i in range(1,n) if 3*i%4==0}
        b={i:i*2//3+(n-i)*9//10 for i in range(1,n) if 2*i%3==0 and (n-i)*9%10==0}
        return a,b
    a,b=results(120)
    a1,b1=results(60)
    check(2,len(b),b[60] in a.values(),sum(x<y for x,y in product(a.values(),b.values())),max(b1.values())-min(a1.values()))
    score=[x for x in combinations_with_replacement(range(1,11),7) if sum(x[1:-1])==38]
    check(3,any(set(x)<={7,8} for x in score),min(map(sum,score)),max(len(set(x)) for x in score if sum(x)==50),min(sum(x) for x in combinations(range(11),6) if sum(x[1:-1])==26))
    def grade(n,first,second,best):
        # State: sum of lower scores above 2, gain, loss. Ranges by monotonicity.
        target=first+second-best-2*n,best-first,best-second
        dp={(0,0,0):(0,0,0)}
        edges=[(min(i,j)-2,max(j-i,0),max(i-j,0),int(i<j),int(i==j==5),int(i==j)) for i,j in product(range(2,6),repeat=2)]
        for _ in range(n):
            nd={}
            for (s,g,l),(improve,fives,same) in dp.items():
                for x,y,z,u,v,w in edges:
                    k=s+x,g+y,l+z
                    if k[0]>target[0] or k[1]>target[1] or k[2]>target[2]:continue
                    a,b,c=nd.get(k,(n+1,0,0))
                    nd[k]=(min(a,improve+u),max(b,fives+v),max(c,same+w))
            dp=nd
        return dp[target]
    def witness(values,tar):
        assert (sum(i for i,j in values),sum(j for i,j in values),sum(max(i,j) for i,j in values))==tar
    base=[(2,5)]*6+[(5,2)]*3+[(3,2)]
    witness(base+[(4,4)]*8+[(5,5)]*2,(72,80,90))
    witness(base+[(5,5)]*7+[(2,2)]*2+[(3,3)],(72,80,90))
    witness([(2,5)]*2+[(5,2),(3,2)]+[(4,4)]*4+[(3,3)]*2,(34,36,40))
    q=grade(20,72,80,90)
    check(4,72+80-90,q[0],q[1],grade(10,34,36,40)[2])


if __name__ == '__main__':
    check_training()
    check_A()
    check_B()
    check_C()
    check_D()
    check_E()
    check_F()
    check_G1()
    check_G2()
    check_H()
    check_I()
    check_J()
    check_K()
    print('PROFILE19_ARITHMETIC_OK')
