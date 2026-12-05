"""Independent exact checks for the seven teacher cards. Run with Python 3 + SymPy."""
from collections import Counter
from fractions import Fraction as Q

import sympy as s


counts = Counter()


def check(lab, actual, expected):
    if actual != expected:
        raise AssertionError((lab, actual, expected))
    counts[lab] += 1


# Enumerate all exact trigonometric solution sets on the specified closed intervals.
x = s.symbols("x", real=True)
pi = s.pi
trig = [
    (s.cos(x)**2 - s.cos(x), -pi, pi, [-pi/2, 0, pi/2]),
    (s.sin(x)**2 - s.sin(x), -pi, pi, [-pi, 0, pi/2, pi]),
    (s.cos(x)**2 - 1 - s.sin(x), -pi, pi, [-pi, -pi/2, 0, pi]),
    (s.sin(2*x) - s.sin(x), 0, 2*pi, [0, pi/3, pi, 5*pi/3, 2*pi]),
]
for expr, left, right, roots in trig:
    check(13, s.solveset(s.trigsimp(expr), x, domain=s.Interval(left, right)), s.FiniteSet(*roots))


# Distance to a line via cross product; plane angle via independent plane normals.
for h, distance, tangent in [(9, Q(51, 5), Q(15, 8)), (Q(32, 5), 8, Q(4, 3))]:
    B, D, T = s.Matrix([6, 0, 0]), s.Matrix([0, 8, 0]), s.Matrix([0, 0, h])
    BD = D - B
    n = BD.cross(T - B)
    check(14, s.simplify(n.norm() / BD.norm()), distance)
    check(14, s.simplify(s.sqrt(n[0]**2 + n[1]**2) / abs(n[2])), tangent)
check(14, (-2)**2 + 3**2 + 4**2, 29)
check(14, 3**2 + 4**2, 5**2)
check(14, s.sqrt(10**2 - 8**2), 6)
check(14, Q(8,10), Q(4,5))


# Compute signs directly on the positive t-axis at critical and intermediate points.
for t in map(Q, ["1/9","1/3","1","3/2","2","3","4","5","9","10","27","40"]):
    for data in [(1,2,4), (1,3,27)]:
        lo, pole, hi = data
        predicted = t <= lo or pole < t <= hi
        expr = (t-lo)*(t-hi)/(t-pole) if t != pole else None
        check(15, expr is not None and expr <= 0, predicted)
for k in range(-10, 11):
    t = Q(1,2)**k
    truth = t != 2 and (t-1)*(t-4)*(t-2) <= 0
    check(15, truth, -2 <= k < -1 or k >= 0)
    t = Q(3)**k
    truth = t != 3 and (t-3)**2*(t-9) <= 0
    check(15, truth, k <= 2 and k != 1)


def debts(initial, rates, payments):
    debt = Q(initial)
    result = []
    for rate, payment in zip(rates, payments):
        debt = debt * (1 + rate) - payment
        result.append(debt)
    return result


r1 = [Q(1,10), Q(1,5), Q(1,4)]
r2 = [Q(1,5), Q(1,4), Q(1,10)]
check(16, debts(250,r1,[110]*3), [165,88,0])
check(16, debts(200,r1,[70,100,100]), [150,80,0])
check(16, debts(120,[Q(1,10),Q(1,4)],[Q(220,3)]*2), [Q(176,3),0])
check(16, debts(200,r2,[96,90,99]), [144,90,0])
# The affine bound is an identity of polynomials, independent of numerical examples.
d, p, q, r = s.symbols("d p q r")
for rates, oracle in [
    (r1, d*Q(33,20) - p*Q(3,2) - q*Q(5,4) - r),
    (r2, d*Q(33,20) - p*Q(11,8) - q*Q(11,10) - r),
]:
    v = d
    for rate, pay in zip(rates,[p,q,r]):
        v = (1+rate)*v - pay
    check(16, s.expand(v-oracle), 0)
for top, optimum, where in [(7,24,[4,5]), (3,22,[3])]:
    profits = [-n*n+9*n+4 for n in range(top+1)]
    check(16, max(profits), optimum)
    check(16, [n for n,v in enumerate(profits) if v==optimum], where)


# Verify the common-diameter theorem symbolically in coordinates B=(0,0), C=(1,0).
a,h = s.symbols("a h", positive=True)
A, B, C = s.Matrix([a,h]), s.Matrix([0,0]), s.Matrix([1,0])
def foot(P, U, V):
    direction = V-U
    return U+(P-U).dot(direction)/direction.dot(direction)*direction
E, F = foot(B,A,C), foot(C,A,B)
for pt in [E,F]:
    check(17,s.factor((pt-B).dot(pt-C)),0)
check(17,[90-52,90-47,90-34,180-56-63],[38,43,56,61])
diags_squared = [3**2+4**2 + sign*2*3*4*Q(1,2) for sign in (1,-1)]
check(17,diags_squared,[37,13])
check(17,diags_squared[0]*diags_squared[1] < 25**2,True)


# Compare predicted counts with exact real root isolation, including branch coincidences.
for c in (1,4):
    for a in [Q(n,2) for n in range(-4,13)]:
        poly = s.Poly(((x*x-c)**2-a*a),x).sqf_part()
        roots = list(s.polys.polytools.real_roots(poly)) if a >= 0 else []
        predicted = 0 if a<0 else 2 if a==0 or a>c else 3 if a==c else 4
        check(18,len(roots),predicted)
        if c == 1:
            check(18,sum(bool(t>=0) for t in roots),0 if a < 0 else 1 if a == 0 or a>1 else 2)
for a in [Q(n,2) for n in range(-4,11)]:
    poly = s.Poly((x*x-3*x+1)*(x*x-a*x+1),x).sqf_part()
    roots = s.polys.polytools.real_roots(poly)
    check(18,sum(bool(t>0) for t in roots),2 if a<2 or a==3 else 3 if a==2 else 4)


# Independent finite optimization. Each natural number can enter the set at most once.
def divisibility_max(count, total, divisor):
    best = [dict() for _ in range(count+1)]
    best[0][0] = 0
    for val in range(1,total+1):
        for size in range(count,0,-1):
            for subtotal, multiples in best[size-1].items():
                after = subtotal + val
                if after <= total:
                    best[size][after] = max(best[size].get(after,-1),multiples+(val%divisor==0))
    return best[count].get(total,-1)


for size,total,divisor,exact,example in [
    (8,100,7,4,[7,14,21,28,1,2,3,24]),
    (7,84,6,4,[1,2,6,12,18,21,24]),
    (7,90,6,4,[6,12,18,24,1,2,27]),
    (9,126,8,4,[8,16,24,32,1,2,3,4,36]),
    (9,130,8,5,[8,16,24,32,40,1,2,3,4]),
]:
    check(19,divisibility_max(size,total,divisor),exact)
    check(19,(len(set(example)),sum(example),min(example)>0), (size,total,True))
    check(19,sum(v%divisor==0 for v in example),exact)
# Below each exact threshold five multiples are impossible by the proven lower bound.
check(19,sum(range(8,41,8)) + sum(range(1,5)),130)
check(19,sum(range(6,31,6)) + 1+2,93)
check(19,sum(range(7,36,7)) + 1+2+3,111)

# Inspect the new provider proposals and both review roles independently.
for expr, lo, hi, expected in [
    (s.sin(2*x + pi/6)-Q(1,2), 0, 3*pi/2, [0,pi/3,pi,4*pi/3]),
    (s.cos(3*x - pi/4)+s.sqrt(2)/2,-pi/2,pi,[-pi/3,-pi/6,pi/3,pi/2,pi]),
    (s.tan(x/2+pi/3)+s.sqrt(3),-pi,2*pi,[2*pi/3]),
]:
    check(13,s.solveset(expr,x,domain=s.Interval(lo,hi)),s.FiniteSet(*expected))
check(13,s.sin(2*pi/6 + pi/6),1)
check(13,s.sin(2*pi/4 + pi/6),s.sqrt(3)/2)

def plane_distance(pt, face):
    aa,bb,cc=map(s.Matrix,face)
    normal=(bb-aa).cross(cc-aa)
    return s.simplify(abs((s.Matrix(pt)-aa).dot(normal))/normal.norm())

check(14,plane_distance([3,-3,0], [[0,0,s.sqrt(7)],[-3,3,0],[-3,-3,0]]),3*s.sqrt(7)/2)
check(14,3*(18*s.sqrt(7)/3)/12,3*s.sqrt(7)/2)
check(14,plane_distance([4,0,0],[[0,0,6],[0,3,0],[0,0,0]]),4)
check(14,plane_distance([3,0,0],[[0,0,6],[0,4,0],[0,0,0]]),3)
check(14,plane_distance([0,4,0],[[-3,0,0],[3,0,0],[0,4,4]]),2*s.sqrt(2))

for expr,expected in [
    ((x-2)**2*(x+1)/(x-3)>=0,s.Interval(-s.oo,-1)|s.FiniteSet(2)|s.Interval.open(3,s.oo)),
    ((x+3)*(x-1)**2/(x+2)<=0,s.Interval.Ropen(-3,-2)|s.FiniteSet(1)),
    ((x-4)**3/((x+1)**2*(x-2))<0,s.Interval.open(2,4)),
]:
    check(15,s.solve_univariate_inequality(expr,x,relational=False),expected)

# Enumerate unordered cuboids; a second method counts divisor triples of each volume.
for cap,max_volume,distinct,simult,cost,beyond in [
    (100,60,168,16,100,111),(80,48,126,14,80,90),(100,30,68,16,100,111)
]:
    volumes=sorted(a*b*c for a in range(1,max_volume+1) for b in range(a,max_volume+1)
                   for c in range(b,max_volume+1) if a*b*c<=max_volume)
    count_factors=sum(1 for v in range(1,max_volume+1) for a in s.divisors(v)
                      for b in s.divisors(v//a) if a<=b<=v//a//b)
    check(16,(len(volumes),count_factors),(distinct,distinct))
    check(16,(sum(volumes[:simult]),sum(volumes[:simult+1])),(cost,beyond))
    check(16,cost<=cap<beyond,True)
A,B,C=map(s.Matrix,[[-3,0],[3,0],[0,4]])
M,N=(A+C)/2,(B+C)/2
check(17,N-M,(B-A)/2)
check(17,(N-M).dot(B-A)!=0,True)

def actual_abs_family(p,c,d):
    # Square, take every distinct real root, then filter each candidate in the ORIGINAL.
    lhs=(x-c)*(x-d)
    rhs=p*(x-c)
    candidates=s.real_roots(s.Poly(lhs**2 - rhs**2,x).sqf_part())
    return s.FiniteSet(*(k for k in candidates if abs(lhs.subs(x,k))==rhs.subs(x,k)))

for a in map(lambda n:Q(n,4),range(-24,25)):
    for c,d in [(1,3),(2,3),(2,4)]:
        gap=d-c
        predicted=2 if a < -gap else 1 if a<0 else 2 if a==0 or a>=gap else 3
        check(18,len(actual_abs_family(a,c,d)),predicted)
    predicted=2 if a<=-2 or a==0 or a>2 else 3 if -2<a<0 else 1
    check(18,len(actual_abs_family(a,2,0)),predicted)
check(18,actual_abs_family(2,1,3),s.FiniteSet(1,5))
for values,n,lo,hi,mean,k,count in [
    ([20]*7+[11]*21+[22]*7,35,11,50,15,20,7),
    ([25]*5+[21]*15+[22]*5,25,15,40,22,25,5),
    ([25]*5+[19]*5+[22]*15,25,15,40,22,25,5),
    ([20]*8+[14]*10+[15]*12,30,8,30,16,20,8),
]:
    check(19,(len(values),sum(values),min(values)>=lo,max(values)<=hi,values.count(k)),
          (n,n*mean,True,True,count))

if __name__ == "__main__":
    for lab,total in sorted(counts.items()):
        print(f"{lab}: {total} exact mathematical checks")
    print(f"TOTAL: {sum(counts.values())}")
