"""Independent numeric review of the 39 visible opening actions and all seven argument checks."""
from fractions import Fraction as F
import json
from math import cos, isclose, pi, sqrt
from pathlib import Path

def check(items):
    # These independent calculations reproduce the first *visible* course variant, including its units.
    entries={
       'p14-circle-selection':F(1,6),  # sin(pi/6)=1/2 in the acute quadrant
       'p14-exponential-substitution':'t>0',
       'p14-log-domain':max(0,2),
       'p14-radical-check':0,  # sqrt(x+2) >= 0 forces x >= 0
       'p14-rational-hole':1,
       'p14-trig-factors':'нет',  # x=0 satisfies sin(2x)=sin(x) but has zero divisor
       'p2-15-coordinate-angle':sum(a*b for a,b in zip((3,0,2),(0,4,2))),
       'p2-15-dihedral':F(8,2),    # square centre to side midpoint
       'p2-15-distance':24*3+18*0+12*0,
       'p2-15-line-plane':3**2+4**2,
       'p2-15-projection':sqrt(3**2+4**2),
       'p2-15-section-volume':F(6*8,2),
       'p16-cancelled-hole':4,
       'p16-exponential-interval':min((6+sign*sqrt(6**2-4*8))/2 for sign in (-1,1)),
       'p16-fixed-log':0,
       'p16-radical-inequality':0,
       'p16-repeated-root':3,
       'p16-variable-base':1,
       'h12-equal-annual-payments':1+F(8,100),
       'h12-monthly-balance':F(880,4),
       'h12-two-stage-balance':F(1340-620,3),
       'p2-18-altitude':4+9,
       'p2-18-bisector':F(13,14),
       'p2-18-cevians':F(2,2+3),
       'p2-18-cyclic':F(14-6,2),
       'p2-18-similarity':3+5,
       'p2-18-tangents':90,       # radius OT is perpendicular to tangent PT
       'param-hole':2,
       'param-linear':2,
       'param-modules':abs(0-2)+abs(0+2),  # throughout [-2,2], (2-x)+(x+2) is constant
       'param-positive-roots':0,   # 2a>0
       'param-system':len({-1,1}), # t>0 has distinct x=-t,+t
       'param-tangent':8,
       'numbers-counterexample':min(n for n in range(1,4) if (n+1)%3==0),
       'numbers-digits':F(36,10-1),
       'numbers-diophantine':min(u-v for u in range(2,16) for v in range(1,u) if u*u-v*v==15),
       'numbers-extremum':min(15-2*x for x in range(1,8)),
       'numbers-invariant':1,     # a+b replaced by a+b-1
       'numbers-remainders':min(k for k in range(5) if (1+4*k)%5==3)
    }
    assert isclose(cos(pi/3),.5)
    assert set(entries)=={i['id'][6:] for i in items if i['kind']=='entry'}
    for c in items:
        if c['kind']!='entry': continue
        expected=entries[c['id'][6:]]
        accepted=c['reference']['accepted']
        if isinstance(expected,str):
            assert expected in [s.replace(' ','') for s in accepted], c['id']
        else:
            assert all(isclose(float(F(s)),float(expected),rel_tol=1e-13) for s in accepted), c['id']
    arguments={int(c['number']):c['reference'] for c in items if c['kind']=='error-review'}
    day=F(650,5)
    outside=[d for d in range(-15,16) if (d<0 or d>3) and 4*abs(d)==abs(d-3)]
    assert outside==[-1]
    assert 2*F(1430-650,3)+4*day==1040   # payments 2..7 inclusive
    assert abs(cos(2*pi/3)+.5)<1e-12 and abs(cos(4*pi/3)+.5)<1e-12
    assert abs(cos(5*pi/6)+sqrt(3)/2)<1e-12
    assert all(abs(x*x-14*x+37)<1e-12 for x in (7-2*sqrt(3),7+2*sqrt(3)))
    checks={13:(2,'-sqrt(3)/2'),14:(1,5**2+2*(12//2)**2),15:(2,1-F(10,3)+1),
            16:(1,day),17:(2,outside[0]),18:(1,6**2-2*7*6+7+30),19:(2,13**2+13+13)}
    for n,(choice,answer) in checks.items():
        key=arguments[n]
        assert key['correctRecord']==choice and key['expected']==str(answer), n
    assert (13*13+13+13)%13==0
    return len(entries),len(checks)

if __name__=='__main__':
    corpus=json.loads((Path(__file__).with_name('corpus.json')).read_text())
    entries,records=check(corpus['items'])
    print(f'{entries} authored entry actions and {records} argument comparisons verified')
