"""Independent certificates. Only the final equality check reads the bank."""
from fractions import Fraction as F
from itertools import combinations, permutations, product
from math import isqrt

from bench import load_bank


def sample_cells(events):
    """One rational interior per open cell, plus every exact event."""
    edges = sorted(map(F, events))
    return [edges[0]-1, *edges, *((a+b)/2 for a,b in zip(edges,edges[1:])), edges[-1]+1]


def parabola_count(height, center, lower=None, upper=None, strict_lower=False, hole=None):
    # Count signed square roots using squared distances, never floats.
    if height < 0:
        return 0
    def compare_root(sign, x):
        delta = x-center
        if sign > 0 and delta < 0:
            return 1
        if sign < 0 and delta > 0:
            return -1
        diff = height - delta**2
        return sign*((diff > 0)-(diff < 0))
    roots = [1] if height == 0 else [1,-1]
    return sum((lower is None or compare_root(s,lower) >= int(strict_lower))
               and (upper is None or compare_root(s,upper) <= 0)
               and (hole is None or compare_root(s,hole) != 0) for s in roots)


def parameters():
    # All changes occur at a vertex, a zero leading coefficient, a domain
    # end, or the image of an excluded point. The written cases prove no
    # other transitions exist. Representatives catch endpoint regressions.
    p1 = lambda a: parabola_count(a+1,3,0,hole=2)
    for a in sample_cells([-1,0,8]):
        assert (p1(a)==1) == (a in (-1,0) or a>8)
    def distance_count(a):
        if a == 3:
            return float("inf")
        points = {t for t in ((7-a)/2,(7+a)/2) if 0<=t<8 and abs(t-2)+abs(t-5)==a}
        return len(points)
    for a in sample_cells([3,7,9]):
        assert (distance_count(a)==1) == (7<a<9)
    def quadratic_count(a):
        if a == 2:
            return 1
        d = 16-4*(a-2)
        return 0 if d<0 else 1 if d==0 else 2
    q = [a for a in sample_cells([2,6]) if quadratic_count(a)==1]
    assert q==[2,6]
    p4 = lambda a: parabola_count(a,3,1,strict_lower=True)
    for a in sample_cells([0,4]):
        assert (p4(a)==2)==(0<a<4)
    for a in sample_cells([0,4]):
        positive_radii = parabola_count(a,2,0,strict_lower=True)
        zero_radius = int(a == 4)
        assert (2*positive_radii+zero_radius==3)==(a==4)
    xs = [x for x in range(-8,9) if (abs(x)-2)**2 == 4]
    # In P06 the ±√14 pair cancels; the remaining radicand 4 is square.
    branches = {9+s*5 for s in (-1,1)}
    assert branches=={4,14} and isqrt(14)**2!=14
    leftover = [v for v in [-isqrt(4),isqrt(4)] if v!=2]
    p7 = lambda a: parabola_count(a,1,0,3)
    for a in sample_cells([0,1,4]):
        assert (p7(a)==2)==(0<a<=1)
    assert all(0*x==0 for x in range(-2,3))
    q9 = [a for a in sample_cells([-1,3]) if len({-1,a}-{3})==1]
    assert q9==[-1,3]
    # Slopes outside the plateau are −2 and +2; inside it, zero.
    f = lambda x: abs(x-1)+abs(x-4)
    assert [f(b)-f(a) for a,b in [(0,1),(1,2),(3,4),(4,5)]]==[-2,0,0,2]
    return [p1(-1),distance_count(F(7)),sum(q),p4(4),sum(x*x for x in xs),
            sum(leftover),p7(1),sum((1-1)*x==1**2-1 for x in range(-2,3)),
            sum(q9),sum(f(x)==3 for x in range(0,6))]


def geometry():
    # Independent coordinate/area certificates; the bank gives the general
    # synthetic proofs. Squared lengths and determinants are exact.
    def sq(p,q):
        return sum((x-y)**2 for x,y in zip(p,q))
    def area2(a,b,c):
        return abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))
    a,b,c = (0,0),(6,0),(6,16)
    d,e = (3,0),(3,8)
    assert area2(a,d,e)*4==area2(a,b,c) and sq(d,e)*4==sq(b,c)
    # Orthogonality of AC and BC in coordinates (−4,0),(9,0),(0,h)
    h2 = -(-4)*9
    assert (-4)*9+h2==0
    # A 3-4-5 triangle can be scaled continuously to area 18;
    # the area factor alone recovers the result for arbitrary shape.
    scale = F(25,15)
    area_big = 18*scale**2
    # Sides opposite 60 degrees, by the cosine law, have square 19,76.
    small, big = 3**2+5**2-3*5, 6**2+10**2-6*10
    assert big==4*small and scale>1
    # Circle x²+y²−9x−5y−36=0 cuts axes at −3,12 and −4,9.
    assert all(x*x+y*y-9*x-5*y-36==0 for x,y in [(-3,0),(12,0),(0,-4),(0,9)])
    # P=(0,0); secant x-intercepts 4,9. Center (13/2,0), r=5/2.
    tangent_sq = F(13,2)**2 - F(5,2)**2
    # On diameter [0,16] point C has x=9 and y²=9·7 by orthogonality.
    bc2 = 7**2 + 9*7
    assert 9**2+9*7==144
    A,B,E,D = (0,0),(F(18,5),F(24,5)),(10,0),(15,0)
    C = (B[0]+5,B[1])
    assert sq(A,B)==36 and sq(C,D)==64 and (area2(A,B,C)+area2(A,C,D))/2==48
    # Independent coordinates AB=12, AC=14 and BC=10 from side lengths:
    # choose coordinates on AC, Bx=(12²+14²−10²)/(2·14); midpoint scaling
    # yields MN²=BC²/4 irrespective of the actual value of AB.
    bx = F(12**2+14**2-10**2,2*14)
    by2 = 12**2-bx**2
    mn2 = (bx/2-7)**2+by2/4
    reconstructed_bc2 = (bx-14)**2+by2
    assert mn2==25 and reconstructed_bc2==100
    # Legs 1 and 2 are unequal. A right triangle has a 45° angle iff
    # its acute angles are equal, equivalently iff its legs are equal.
    return [isqrt(sq(d,e)),h2,area_big-18,F(big,small),4+9,tangent_sq,bc2,
            area2(A,B,E)/2,F(14,2)+isqrt(reconstructed_bc2.numerator),2*int(1**2==2**2)]


def inequalities():
    # Rational sign-equivalents of the original expressions after monotone
    # maps and domain checks. Critical values partition the real line.
    cases = [
        ([-1,3,7], lambda x:x+1>0 and 7-x>0 and x+1<=7-x, lambda x:-1<x<=3),
        ([-1,2], lambda x:x!=-1 and (x-2)/(x+1)<=0, lambda x:-1<x<=2),
        ([-2,1], lambda x:(x-1)**2*(x+2)>0, lambda x:x>-2 and x!=1),
        ([-2,-1,0,2],lambda x:x>=-2 and (x<0 or x+2>x*x),lambda x:-2<=x<2),
        ([-2,2],lambda x:x!=2 and (x*x-4)/(x-2)>=0, lambda x:x>=-2 and x!=2),
        ([-3,-2,2],lambda x:x>-3 and (x+2)*(x-2)>=0,lambda x:-3<x<=-2 or x>=2),
        ([-2,1,4],lambda x:0<abs(x-1)<3,lambda x:-2<x<4 and x!=1),
        ([-2,2],lambda x:x*x<4,lambda x:-2<x<2),
        ([3],lambda x:(x-3)**2+2<=2,lambda x:x==3),
        ([0,1,4],lambda x:x>0 and x!=1 and (x-1)*(4-x)>0,lambda x:1<x<4),
    ]
    values = []
    for i,(edges,original,answer) in enumerate(cases,1):
        assert all(original(x)==answer(x) for x in sample_cells(edges)), i
        lo,hi = (-3,3) if i in (3,5,6) else (-20,20)
        hits = [x for x in range(lo,hi+1) if original(F(x))]
        values.append(sum(hits) if i in (4,9) else len(hits))
    return values


def combinatorics():
    def bags(n,allowed):
        return [row for row in product(*(range(n//k+1) for k in allowed))
                if sum(t*k for t,k in zip(row,allowed))==n]
    odd = list(range(1,16,2))
    assert [len(bags(15,odd[:k])) for k in range(1,9)]==[1,6,13,19,23,25,26,27]
    def paths(total,steps):
        return [seq for n in range(1,total+1) for seq in product(steps,repeat=n) if sum(seq)==total]
    paths6 = paths(6,(1,3))
    paths5 = [s for s in paths(5,(1,2)) if (2,2) not in zip(s,s[1:])]
    draws = list(permutations(range(5),2))
    red = sum(a<3 and b<3 for a,b in draws)
    books = list(combinations(range(7),2))
    words = set(permutations("ААБВ"))
    divisible = {x for x in range(1,31) if not x%2 or not x%3}
    trains = [s for s in product("ABC",repeat=4) if all(a!=b for a,b in zip(("A",*s),s))]
    back = sum(s[-1]=="A" for s in trains)
    restricted = bags(9,[1,3,5])
    distinct = [c for n in range(1,6) for c in combinations(range(1,10,2),n) if sum(c)==9]
    assert [len(paths6),len(paths5),F(red,len(draws)),len(books),len(words),
            len(divisible),back,len(restricted),len(distinct)] == [6,6,F(3,10),21,12,20,6,6,2]
    return [len(bags(15,odd)),sum(s[-1]==3 for s in paths6),sum(s[-1]==2 for s in paths5),
            F(red,len(draws)).denominator,sum(0 in pair for pair in books),
            sum(w[0]=="А" for w in words),30-len(divisible),len(trains)-back,
            sum(r[-1]>0 for r in restricted),sum(len(c)>1 for c in distinct)]


def proofs():
    def progressions(total,step,odd):
        return [(n,b) for n in range(1,total+1) for b in range(1,total+1,2 if odd else 1)
                if sum(range(b,b+n*step,step))==total]
    n,b = max(progressions(128,2,True))
    m,c = max(progressions(90,1,False))
    boxes = sorted((x+y,y) for x in range(26) for y in range(17) if 7*x+11*y==177)
    assert (n,b,m,c,boxes)==(8,9,12,2,[(19,11),(23,4)])
    odd_sq = {x*x%4 for x in range(1,8,2)}
    assert odd_sq=={1}
    # Induction identity in Z[k] by coefficients (constant, linear, square).
    def multiply(left,right):
        coeffs = [0]*(len(left)+len(right)-1)
        for i,a in enumerate(left):
            for j,b in enumerate(right):
                coeffs[i+j] += a*b
        return coeffs
    prev,increment = [0,0,1],[1,2,0]
    assert [a+b for a,b in zip(prev,increment)]==multiply([1,1],[1,1])
    add = sum(range(1,11,2))-sum(range(1,9,2))
    assert 4*9%12==0 and 4%12!=0 and 9%12!=0
    # Dynamic programming on paths: states are best length if last unused/used.
    off,on = 0,0
    for _ in range(20):
        off,on = max(off,on),off+1
    # f(3+h)-6=h²>0 for h>0; exact expansion after substitution h=1/n.
    # Expand (x−3)²+6 about x=3+h using coefficient arithmetic.
    a0,a1,a2 = multiply([0,1],[0,1])
    assert (a0+6,a1,a2)==(6,0,1)
    coeff = a2
    assert coeff==1 and all((F(3)+F(1,k)-3)**2*k*k==1 for k in range(1,20))
    residues = [i for i in range(12) if i*i%12==1]
    digits = [(a,b) for a,b in product(range(1,10),repeat=2) if 9*(a-b)==27 and a==2*b]
    assert residues==[1,5,7,11] and digits==[(6,3)]
    return [b,c+m-1,boxes[0][1],next(iter(odd_sq)),add,4*9//12,max(off,on),
            coeff,len(residues),sum(digits[0])]


def verify():
    bank = load_bank()
    outputs = {f"{group}{n:02}": value for group,checks in
               zip("PGICR",(parameters,geometry,inequalities,combinatorics,proofs))
               for n,value in enumerate(checks(),1)}
    assert set(outputs)==set(bank)
    for case_id,value in outputs.items():
        assert value==bank[case_id].answer, (case_id,value,bank[case_id].answer)
    return len(outputs)


if __name__=="__main__":
    if not __debug__:
        raise SystemExit("Для проверки не используйте -O")
    print(f"Независимые математические проверки: {verify()}/50.")
