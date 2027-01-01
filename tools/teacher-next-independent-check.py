#!/usr/bin/env python3
"""Independent second-release review from displayed questions/answers only.

No use of a task's check metadata or the factory's numerical parameters.
This is intentionally scoped to the 22 reviewed algebra/probability topics;
wording changes require a deliberate parser update, rather than silent skipping.
"""
from pathlib import Path
from fractions import Fraction as F
from itertools import permutations, combinations, product
from collections import Counter
import importlib.util
import json
import re
import sympy as s
from sympy.parsing.sympy_parser import parse_expr, standard_transformations, implicit_multiplication_application

ROOT = Path(__file__).resolve().parents[1]
x,y,a,b,n = s.symbols('x y a b n', real=True)
TRANS = standard_transformations + (implicit_multiplication_application,)
LOCAL = {'x':x,'y':y,'a':a,'b':b,'n':n,'sin':s.sin,'cos':s.cos,'sqrt':s.sqrt,'log':s.log,'pi':s.pi}

def module(name):
    spec=importlib.util.spec_from_file_location(name,ROOT/f'tools/teacher-banks/{name}.py')
    m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m);return m

def clean(t):
    return t.replace('−','-').replace('·','*').replace('π','pi').replace('²','**2').replace('³','**3').replace('^','**').strip().rstrip('.')

def expression(t, evaluate=True):
    t=clean(t)
    t=re.sub(r'√x\b','sqrt(x)',t)
    t=re.sub(r'\b(sin|cos) ([xy])',r'\1(\2)',t)
    t=re.sub(r'log_(\d+)\(([^()]*)\)',lambda m:f'log({m[2]},{m[1]})',t)
    return parse_expr(t,local_dict=LOCAL,transformations=TRANS,evaluate=evaluate)

def eq(left,right):
    assert s.simplify(s.trigsimp(left-right))==0,(left,right)

def numbers(t):
    return [int(z) for z in re.findall(r'-?\d+',clean(t))]

def answer_number(t):
    return expression(re.match(r'[-−]?\d+(?:/\d+)?',t)[0])

def relation(left,op,right):
    return {'<':s.Lt,'>':s.Gt,'≤':s.Le,'≥':s.Ge}[op](left,right)

def solution_set(t):
    t=t.split('; ОДЗ')[0].strip().rstrip('.')
    if '∞' in t or '∪' in t or (t[0] in '[(' and ';' in t):
        intervals=[]
        for part in t.split('∪'):
            part=part.strip();lo,hi=part[1:-1].split(';')
            p=lambda z: -s.oo if z.strip()=='−∞' else s.oo if z.strip()=='+∞' else expression(z)
            intervals.append(s.Interval(p(lo),p(hi),left_open=part[0]=='(',right_open=part[-1]==')'))
        return s.Union(*intervals)
    terms=re.split(r'([<>≤≥])',t)
    result=s.S.Reals
    for i in range(1,len(terms),2):
        result &= s.solve_univariate_inequality(relation(expression(terms[i-1]),terms[i],expression(terms[i+1])),x,relational=False)
    return result

def roots_answer(t):
    if t=='Решений нет.':return s.S.EmptySet
    return s.FiniteSet(*(expression(v) for v in t.removeprefix('x = ').rstrip('.').split(';')))

def school_algebra(pid, i, q, ans, sol):
    """Check changed expressions from the statement, without consulting the key generator."""
    def ints(text):
        return list(map(int,re.findall(r'-?[0-9]+',text.replace('−','-'))))

    def point_coordinates(text):
        return [tuple(map(int,p)) for p in re.findall(r'\((-?\d+); (-?\d+)\)',clean(text))]

    if pid=='cube-formulas' and 'в виде куба двучлена' in q:
        value=expression(ans,False)
        assert value.is_Pow and value.exp==3 and s.degree(value.base,x)==1
        eq(value,expression(q.split('выражение ')[1]))
    elif pid=='piecewise-functions' and 'Найдите все x' in q:
        l,r,z=re.fullmatch(r'f\(x\) = (.*?) при x < 0 и f\(x\) = (.*?) при x ≥ 0\. Найдите все x, при которых f\(x\) = (\d+)\.',q).groups()
        roots=s.solveset(expression(l)-int(z),x,domain=s.Interval.open(-s.oo,0))
        roots|=s.solveset(expression(r)-int(z),x,domain=s.Interval(0,s.oo))
        assert roots==s.FiniteSet(*ints(ans)) and len(roots)==len(ints(ans))
    elif pid=='piecewise-functions' and q.startswith('Постройте график'):
        l,u,r,v=re.search(r'y = (.*?) при x < (\d+) и y = (.*?) при x ≥ (\d+)',q).groups()
        u=int(u);v=int(v)
        assert u==v and "исключена" in ans and "включена" in ans
        assert point_coordinates(ans)==[(u,expression(l).subs(x,u)),(v,expression(r).subs(x,v))]
        (px,py),(qx,qy)=point_coordinates(sol)
        assert px<u<qx and py==expression(l).subs(x,px) and qy==expression(r).subs(x,qx)
    elif pid=='inverse-function' and 'Какие из значений' in q:
        c,u,v=ints(q)
        assert c!=0 and u==0 and v!=0 and ans==f'x ≠ 0. Только {v}.'.replace('-','−')
        assert s.solveset(c/x-u,x,domain=s.S.Reals)==s.S.EmptySet
        assert s.solveset(c/x-v,x,domain=s.S.Reals)==s.FiniteSet(s.Rational(c,v))
    elif pid=='inverse-function' and 'k/x' in q:
        u,v,w=ints(q);k,yval=ints(ans)
        assert u*w*k!=0 and u*v==k==w*yval
    elif pid=='inverse-function' and 'эскиз' in q:
        c,=ints(q)
        (u,v),(r,t)=point_coordinates(ans)
        assert u*r<0 and u*v==r*t==c<0 and 'II и IV' in ans
    elif pid=='numerical-inequalities' and q.startswith('Известно, что'):
        u,v,op,r,t=re.search(r'(\d+) − (\d+)b ([><]) (\d+) − (\d+)c',q).groups()
        assert int(v)>0 and v==t and u==r
        expected = 'b > c.' if op=='<' else 'b < c.'
        if 'На какое число делим' in q:
            expected += f' На −{v}.'
        assert ans == expected
    elif pid=='quadratic-word-problems' and 'Решать его не нужно' in q:
        if i==0:
            delta,area=ints(q)
            assert ans.endswith(', x > 0.')
        else:
            assert i==1 and 'соседних положительных чётных' in q
            area,=ints(q);delta=2
            assert ans.endswith(', x — положительное чётное число.')
        left,right=ans.split(', ')[0].split(' = ')
        eq(expression(left)-expression(right),x*(x+delta)-area)
        positive=[z for z in s.solve(x*(x+delta)-area,x) if z>0]
        assert len(positive)==1 and (i==0 or positive[0].is_even)
    elif pid=='quadratic-word-problems' and q.startswith('Сторону квадрата'):
        d,area=ints(q)
        assert ints(ans)==[z for z in s.solve(x**2+(x+d)**2-area,x) if z>0]
    elif pid=='rational-equations' and 'Для какого b' in q:
        lhs=q.split('уравнение ')[1].split(' = b')[0]
        raw=expression(lhs,False)
        pole,special=ints(ans)
        assert s.solveset(raw.as_numer_denom()[1],x,domain=s.S.Reals)==s.FiniteSet(pole)
        simplified=s.cancel(raw)
        assert s.degree(simplified,x)==1 and simplified.subs(x,pole)==special
        assert s.solveset(simplified-special,x,domain=s.S.Reals)==s.FiniteSet(pole)
    elif pid=='rational-inequalities' and 'Какое число b' in q:
        body,domain=q.split('неравенства ')[1].split(' задавались условием ')
        coeff,=ints(ans)
        lhs,rhs=body.split(' < ')
        actual=s.solve_univariate_inequality(expression(lhs).subs(b,coeff)<expression(rhs),x,relational=False)
        assert actual==solution_set(domain.rstrip('?'))
    elif pid=='sqrt-function' and 'с целой абсциссой' in q:
        u,v=ints(q)
        assert '≤ y <' in q and 0<=u<v
        assert ints(ans)==[sum(1 for z in range(v*v+1) if u<=s.sqrt(z)<v)]
    elif pid=='sqrt-function' and 'на отрезке' in q and 'абсциссой' in q:
        l,r,px=ints(q)
        lo,hi,c,d=ints(ans)
        assert 0<=l<=px<=r and c==px and d==px
        assert s.sqrt(l)==lo and s.sqrt(r)==hi and f'({px}; √{px})' in ans
        assert all(l<=u<=r and v>=0 and v*v==u for u,v in point_coordinates(sol))
    elif pid=='recursive-sequences' and 'Ученик записал' in q:
        first,index,second,third=ints(q)
        assert 'cₙ₊₁ = cₙ + n' in q and index==1 and second!=first+1
        assert ans==f'Ошибка в c₂. Верно c₃ = {first+1+2}.'
    elif pid=='recursive-sequences' and 'Восстановите e₁' in q:
        index,second,fourth=ints(q)
        assert index==1 and 'eₙ₊₂ = eₙ₊₁ + eₙ' in q
        assert int(ans)+second+second==fourth
    elif pid=='exponential-inequalities' and q.startswith('Решите неравенство '):
        left,right=q.removeprefix('Решите неравенство ').rstrip('.').split(' ≥ ')
        lhs,rhs=expression(left,False),expression(right,False)
        assert lhs.base==rhs.base**2 and rhs.base>1
        assert s.solve_univariate_inequality(2*lhs.exp>=rhs.exp,x,relational=False)==solution_set(ans)
    elif pid=='log-inequalities' and q.count('log_')==2:
        c,l,d,r=re.search(r'log_(\d+)\((.*?)\) ≥ log_(\d+)\((.*?)\)',q).groups()
        assert c==d and int(c)>1
        f,g=expression(l),expression(r)
        domain=s.solve_univariate_inequality(f>0,x,relational=False)&s.solve_univariate_inequality(g>0,x,relational=False)
        actual=domain&s.solve_univariate_inequality(f>=g,x,relational=False)
        od,reply=ans.removeprefix('ОДЗ ').split('. Ответ ')
        assert domain==solution_set(od) and actual==solution_set(reply)
    elif pid=='log-properties' and 'при x > 0' in q and q.startswith(('Запишите одним логарифмом','Упростите log_')):
        body=q.split(' при x > 0')[0].removeprefix('Запишите одним логарифмом ').removeprefix('Упростите ')
        if q.startswith('Упростите'):
            assert ans.endswith('. Нет.') and re.search(r'log_\d+\(x\)',body)
            answer=ans.removesuffix('. Нет.')
        else:
            assert re.fullmatch(r'log_\d+\(x\^\d+/\d+\)\.',ans)
            answer=ans
        pos=s.Symbol('u',positive=True)
        eq(s.expand_log(expression(body).subs(x,pos)),s.expand_log(expression(answer).subs(x,pos)))
    elif pid=='tangent-equation' and 'горизонтальна' in q:
        f=expression(q.split('y = ')[1].split(',')[0])
        (u,v),=point_coordinates(ans)
        assert s.solveset(s.diff(f,x),x,domain=s.S.Reals)==s.FiniteSet(u)
        eq(f.subs(x,u),v)
    elif pid=='tangent-equation' and 'параллельной' in q:
        f,g=re.search(r'y = (.*?), параллельной прямой y = (.*)\.',q).groups()
        f,g,line=expression(f),expression(g),expression(ans.removeprefix('y = '))
        assert s.degree(line,x)==1 and line!=g
        eq(s.diff(line,x),s.diff(g,x))
        assert s.degree(f-line,x)==2 and s.discriminant(f-line,x)==0
    elif pid=='trig-addition' and q.startswith('Упростите cos('):
        eq(s.expand_trig(expression(q.removeprefix('Упростите '))),expression(ans))
    elif pid=='trig-addition' and 'точно sin' in q:
        theta,=ints(q)
        assert re.fullmatch(r'−?\(√\d+ [−+] √\d+\)/\d+',ans)
        eq(s.sin(s.pi*theta/180),expression(re.sub(r'√(\d+)',r'sqrt(\1)',ans)))
    elif pid=='area-between-graphs' and q.startswith('На отрезке'):
        lo,hi,area,bound=ints(q); coeff,=ints(ans)
        assert 'y = ax² и y = x²' in q and coeff>bound==1
        eq(s.integrate((coeff-1)*x**2,(x,lo,hi)),area)
    elif pid=='area-between-graphs' and 'ограниченной графиками' in q:
        f,g=re.search(r'y = (.*?) и y = (.*)\.',q).groups()
        delta=expression(f)-expression(g)
        lo,hi=sorted(s.solve(delta,x))
        eq(s.Abs(s.integrate(delta,(x,lo,hi))),answer_number(ans))
    else:
        return False
    return True


def algebra_check(pid,i,q,ans,sol):
    if school_algebra(pid,i,q,ans,sol):
        return
    if pid=='piecewise-functions':
        first,second,z=re.fullmatch(r'f\(x\) = (.*?) при x < 0; f\(x\) = (.*?) при x ≥ 0\. Найдите f\((-?\d+)\)\.',q).groups()
        eq(expression(first if int(z)<0 else second).subs(x,int(z)),expression(ans))
    elif pid=='cube-formulas':
        eq(expression(q.split(': ')[1]),expression(ans))
    elif pid=='inverse-function':
        c=int(re.search(r'y = (\d+)/x',q)[1])
        if i==0:eq(c/s.Integer(re.search(r'при x = (\d+)',q)[1]),expression(ans))
        elif i==1:
            value=int(re.search(r'если y = (\d+)',q)[1]);assert roots_answer(ans)==s.FiniteSet(s.Rational(c,value))
        elif i==2:assert c != 0 and ans=='Все действительные x, кроме 0. Нет.'
        elif i==3:
            px,py=map(int,re.search(r'точка \((\d+); (\d+)\)',q).groups())
            expected = 'Да.' if px!=0 and s.Rational(c,px)==py else 'Нет.'
            if 'произведение координат' in q:
                expected += f' xy = {px*py}.'
            assert ans == expected
        else:
            u,v=map(int,re.search(r'при x = (\d+) и x = (\d+)',q).groups());aa,bb=map(int,re.findall(r'= (\d+)',ans));eq(aa,s.Rational(c,u));eq(bb,s.Rational(c,v));assert aa>bb
    elif pid=='sqrt-function':
        if i==0:eq(s.sqrt(int(re.search(r'x = (\d+)',q)[1])),expression(ans))
        elif i==1:assert roots_answer(ans)==s.FiniteSet(int(re.search(r'равна (\d+)',q)[1])**2)
        elif i==2:
            points=re.findall(r'([AB])\((\d+); (-?\d+)\)',clean(q))
            assert len(points)==2
            good=[letter for letter,px,py in points if s.sqrt(int(px))==int(py)]
            assert len(good)==1
            expected = f'Только {good[0]}.'
            if 'Укажите значение функции' in q:
                expected += f' y = {s.sqrt(int(points[0][1]))}.'
            assert ans == expected
        elif i==3:
            u,v=map(int,re.findall(r'x = (\d+)',q));aa,bb=map(int,re.findall(r'\d+',ans));eq(aa,s.sqrt(u));eq(bb,s.sqrt(v));assert aa<bb
        else:
            lower,upper=map(int,re.search(r'(\d+) ≤ x ≤ (\d+)',q).groups());assert solution_set(ans)==s.Interval(s.sqrt(lower),s.sqrt(upper))
    elif pid=='rational-equations':
        left,right=q.removeprefix('Решите ').removeprefix('уравнение ').split('. Укажите')[0].split(' = ')
        le,ri=expression(left,False),expression(right,False)
        poles=s.S.EmptySet
        for term in s.preorder_traversal(le-ri):
            if term.is_Pow and term.exp.is_negative:
                poles |= s.solveset(term.base,x,domain=s.S.Reals)
        actual=s.solveset(s.together(le-ri).as_numer_denom()[0],x,domain=s.S.Reals)-poles
        if ans.startswith('ОДЗ: x ≠ '):
            domain, ans = ans.split('. ',1)
            assert poles == s.FiniteSet(expression(domain.split(' ≠ ')[1]))
        assert actual==roots_answer(ans),(actual,ans)
        shown=s.FiniteSet(*(expression(z) for z in re.findall(r'x ≠ ([^,.]+)',sol)))
        assert shown==poles,(shown,poles)
    elif pid=='quadratic-word-problems':
        if i==0:
            diff,area=map(int,re.search(r'на (\d+) см.*?площадь (\d+) см',q).groups())
            r=[z for z in s.solve(x*(x+diff)-area,x) if z>0][0]
            expected=[r,r+diff]
        elif i==1:
            value=int(re.search(r'равно (\d+)',q)[1])
            r=[z for z in s.solve(x*(x+2)-value,x) if z>0 and z.is_even][0]
            expected=[r,r+2]
        elif i==2:
            games=int(re.search(r'партий на турнире равно (\d+)',q)[1])
            expected=[z for z in s.solve(x*(x-1)/2-games,x) if z>0 and z.is_integer]
        elif i==3:
            area,diff,gap=map(int,re.search(r'площадь (\d+) м².*?на (\d+) м.*?шириной (\d+) м',q).groups())
            r=[z for z in s.solve(x*(x+diff)-area,x) if z>0][0]
            expected=[2*(2*r+diff)-gap]
        else:
            width,area=map(int,re.search(r'шириной (\d+) см.*?квадрата (\d+) см',q).groups())
            expected=[s.sqrt(area)-2*width]
        assert numbers(ans)==expected,(numbers(ans),expected)
    elif pid=='numerical-inequalities':
        if i in (0,1):
            lhs,op,rhs=re.split('([<>])',ans.rstrip('.'))
            given_left,given_right=q.split('Сравните ')[1].split(' и ')
            eq(expression(lhs),expression(given_left))
            eq(expression(rhs),expression(given_right))
            multiplier=s.cancel((expression(lhs)-expression(rhs))/(a-b))
            assert multiplier.is_number and multiplier!=0
            assert op==('<' if multiplier>0 else '>')
        else:
            lo,hi=map(int,re.search(r'(\d+) < a < (\d+)',q).groups())
            aa,mid,bb=clean(ans).split('<')
            formula=expression(q.split('Оцените ')[1].split('.')[0])
            eq(expression(mid),formula)
            if i==2:
                assert formula.is_polynomial(a) and s.degree(formula,a)==1
                bounds=[formula.subs(a,t) for t in (lo,hi)]
            else:
                lb,hb=map(int,re.search(r'(\d+) < b < (\d+)',q).groups())
                assert lo>0 and lb>0 and formula in (a-b,a*b)
                bounds=[formula.subs({a:pa,b:pb}) for pa,pb in product((lo,hi),(lb,hb))]
            assert (int(aa),int(bb))==(min(bounds),max(bounds))
    elif pid=='rational-inequalities':
        formula=q.removeprefix('Решите ').rstrip('.');le,op,ri=re.split(r'([<>≤≥])',formula)
        expected=s.solve_univariate_inequality(relation(expression(le),op,expression(ri)),x,relational=False)
        if '∪ {' in ans:
            ray,singleton=ans.rstrip('.').split('∪')
            assert re.fullmatch(r'\s*\{\d+\}',singleton)
            shown=solution_set(ray)|s.FiniteSet(int(singleton.strip()[1:-1]))
        else:
            shown=solution_set(ans)
        assert expected==shown,(expected,ans)
    elif pid=='recursive-sequences':
        initial=int(re.search(r'₁ = (\d+)',q)[1]);sym=q[0];target=int(re.search(r'Найдите .([₃₄])',q)[1].translate(str.maketrans('₃₄','34')))
        if sym=='e':
            second=int(re.search(r'₂ = (\d+)',q)[1]);seq=[initial,second]
            while len(seq)<target:seq.append(seq[-1]+seq[-2])
        else:
            recurrence=re.search(r'ₙ₊₁ = (.*?) при n',q)[1].replace(sym+'ₙ','x');formula=expression(recurrence);seq=[initial]
            for k in range(1,target):seq.append(formula.subs({x:seq[-1],n:k}))
        eq(seq[-1],expression(ans))
    elif pid=='exponential-inequalities':
        body=q.removeprefix('Решите ').rstrip('.');le,op,ri=re.split(r'([<>≤≥])',body);le,ri=expression(le,False),expression(ri,False)
        base=le.base;assert base==ri.base and base>0 and base!=1
        if base<1:op={'<':'>','>':'<','≤':'≥','≥':'≤'}[op]
        expected=s.solve_univariate_inequality(relation(le.exp,op,ri.exp),x,relational=False);assert expected==solution_set(ans),(expected,ans)
    elif pid=='log-inequalities':
        base,arg,op,rhs=re.search(r'log_(\d+|\([^)]*\))\(([^)]*)\) ([<>≤≥]) ([−-]?\d+)',q).groups();base=expression(base);arg=expression(arg)
        domain=s.solve_univariate_inequality(arg>0,x,relational=False)
        if base<1:op={'<':'>','>':'<','≤':'≥','≥':'≤'}[op]
        expected=domain&s.solve_univariate_inequality(relation(arg,op,base**expression(rhs)),x,relational=False)
        assert expected==solution_set(ans),(expected,ans)
        assert 'ОДЗ' in sol
    elif pid=='log-properties':
        body=q.split('выразите ')[1].split(' через ')[0] if 'выразите' in q else q.split('упростите ')[1] if 'упростите' in q else q.removeprefix('Вычислите ')
        xp=s.Symbol('x',positive=True)
        eq(s.expand_log(expression(body).subs(x,xp),force=False),s.expand_log(expression(ans).subs(x,xp),force=False))
    elif pid=='trig-addition':
        eq(expression(q.split(': ')[1] if ': ' in q else q.removeprefix('Вычислите ')),expression(ans))
    elif pid=='derivative-rules':
        f=expression(q.split('f(x) = ')[1].split(', x')[0]);shown=expression(ans.split(' = ')[1].split(', x')[0]);eq(s.diff(f,x),shown)
    elif pid=='tangent-equation':
        formula,point=re.search(r'к y = (.*?) при x₀ = (-?\d+)',q).groups();f=expression(formula);p=int(point);line=expression(ans.removeprefix('y = '));eq(line.subs(x,p),f.subs(x,p));eq(s.diff(line,x),s.diff(f,x).subs(x,p));assert s.diff(line,x,2)==0
    elif pid=='area-between-graphs':
        upper,lower,lo,hi=re.search(r'между y = (.*?) и y = (.*?) при (\d+) ≤ x ≤ (\d+)',q).groups();lo,hi=int(lo),int(hi);u,l=expression(upper),expression(lower);eq(s.integrate(s.Abs(u-l),(x,lo,hi)),answer_number(ans));primitive=expression(re.search(r'F\(x\) = (.*?)\.',sol)[1]);eq(s.diff(primitive,x),u-l)
    else:raise AssertionError('Unknown algebra topic '+pid)


def probability_check(pid,i,q,ans):
    # Shared independent parser also covers the eight earlier probability packs.
    from check_revised_probability import check_question
    check_question(pid,i,q,ans)


def check_bank(bank):
    alg=module('algebra');ids={'alg-'+item[0] for item in alg.NEXT_SPECS};ids|={'prob-'+n for n in ('frequency','data-variance','counting-product','permutations','combinations','geometric')}
    counts=Counter()
    for p in bank:
        if p['id'] not in ids:continue
        for v in p['variants']:
            for kind in ('sr','kr'):
                for i,t in enumerate(v[kind]):
                    try:
                        if p['id'].startswith('alg-'):algebra_check(p['id'][4:],i,t['q'],t['a'],t['solution'])
                        else:probability_check(p['id'][5:],i,t['q'],t['a'])
                    except Exception as error:raise AssertionError((p['id'],v['name'],kind,i+1,t['q'],t['a'],str(error))) from error
                    counts[p['id']]+=1
    assert len(counts)==22 and set(counts.values())=={36},counts
    print(f'TEACHER_NEXT_INDEPENDENT_OK: {sum(counts.values())} displayed questions/answers; {len(counts)} packs; no check metadata read.')
    print(dict(counts))

def main():
    if not __debug__:
        raise RuntimeError('Run without -O: mathematical checks use assertions.')
    from importlib import import_module
    builder = import_module('build-pedagogam-textbook-pdfs')
    check_bank(builder.load_packs(school=False))
    bank = json.loads((ROOT/'pedagogam/raboty/bank.json').read_text(encoding='utf-8'))
    assert bank == builder.load_packs(), 'Published school bank differs from builder'
    check_bank(bank)
    # Additional coverage of the complete published bank. Each test reads
    # the actual wording. The probability checks overlap six legacy topics.
    import subprocess
    import sys
    subprocess.run([sys.executable, str(Path(__file__).with_name('check_school_edition.py'))], check=True)
    for subject in ('algebra', 'arithmetic', 'geometry', 'probability'):
        subprocess.run([sys.executable, str(Path(__file__).with_name(
            'check_revised_'+subject+'.py'))], check=True)

if __name__=='__main__':main()
