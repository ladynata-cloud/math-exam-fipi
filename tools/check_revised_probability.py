"""Recalculate the 504 public probability/statistics questions from their wording.

Only the displayed question and answer are read by check_question(). Enumerate
outcomes instead of reusing bank formulas for counting and probability.
"""
from collections import Counter
from fractions import Fraction as F
from itertools import combinations, permutations, product
from math import factorial, prod
from pathlib import Path
from statistics import mean, median, pvariance
import re
import json
from math import isqrt


def ratio(results):
    bits = list(results)
    return F(sum(bits), len(bits))


def bernoulli(n, p, accept):
    assert 0 <= p <= 1
    return sum(prod(p if hit else 1-p for hit in row)
               for row in product((0, 1), repeat=n) if accept(row))


def expected(pid, i, q):
    # Preserve fractions as exact numbers; don't mistake typographic minuses for hyphens.
    z = [F(t) if '/' in t else int(t) for t in re.findall(r'-?\d+(?:/\d+)?', q.replace('−', '-'))]
    dice = tuple(product(range(1, 7), repeat=2))
    # The school edition also asks inverse questions and requires labelled answers.
    if pid == "statistics":
        if i == 2 and "два средних" in q:
            assert len(z) == 6
            a, b = sorted(z)[2:4]
            return f"{a} и {b}. Медиана {F(a+b,2)} см."
        if i == 3 and "размеры групп" in q:
            n, m, a, b = z
            return F(sum([a]*n + [b]*m), n+m)
        if i == 4 and "идут по возрастанию" in q:
            terms = re.findall(r'\d+|x', q.split(" идут ")[0])
            assert len(terms) == 6 and terms.count('x') == 1
            candidates = []
            for t in range(int(terms[0])+1, int(terms[-1])):
                series = [t if token == 'x' else int(token) for token in terms]
                if series == sorted(set(series)) and median(series) == z[-1]:
                    candidates.append(t)
            assert len(candidates) == 1
            return candidates[0]
    if pid == "elementary" and i == 3 and "сумма очков окажется больше" in q:
        return ratio(a+b > z[0] for a,b in dice)
    if pid == "events" and i == 1 and "изучает оба языка" in q:
        n, a, b, only = z
        (shared,) = [t for t in range(min(a,b)+1) if a+b-2*t == only and a+b-t <= n]
        return F(shared,n)
    if pid == "independence" and i == 1 and "Независимы ли" in q:
        a, b, both = z
        assert 0 <= both <= min(a,b) <= max(a,b) <= 1 and a+b-both <= 1
        decision = "Да." if a*b == both else "Нет."
        if "Найдите P(A без B)" in q:
            return decision + f" P(A без B) = {a-both}."
        return decision
    if pid == "conditional" and i == 3 and "во второй раз выпало меньше" in q and len(z) == 2:
        return ratio(b < z[1] for a,b in dice if a+b == z[0])
    if pid == "conditional" and i == 3 and "во второй раз выпало не меньше" in q and len(z) == 2:
        return ratio(b >= z[1] for a,b in dice if a+b == z[0])
    if pid == "conditional" and i == 3 and "выпало" in q:
        comparison = re.search(r'выпало ((?:не )?(?:больше|меньше)) очков',q)[1]
        return ratio({"не меньше":b>=a, "не больше":b<=a, "меньше":b<a, "больше":b>a}[comparison]
                     for a,b in dice if a+b == z[0])
    if pid == "binomial" and i == 1 and "двух промахов" in q:
        (miss_both,) = z
        p = 1-F(isqrt(miss_both.numerator),isqrt(miss_both.denominator))
        assert bernoulli(2, p, lambda bits: not any(bits)) == miss_both
        return p
    if pid == "binomial" and i == 2 and "три игры" in q:
        return bernoulli(3, z[0], lambda r: r.count(0) == 1)
    if pid == "random-variable" and i == 1 and q.startswith('Через ') and 'автобус' in q:
        a, p, b = z
        assert 0 < p < 1 and a < b
        return f"{a*p+b*(1-p)} мин"
    if pid == "random-variable" and i == 3 and "Найдите b" in q:
        a, p, r, mu = z
        assert p+r == 1 and p>0 and r>0
        b = (mu-a*p)/r
        return f"b = {b}. Дисперсия {p*a*a + r*b*b - mu*mu}."
    if pid == "random-variable" and i == 3 and len(z) == 4:
        a,p,b,r = z
        assert p+r == 1 and p>0 and r>0
        return p*a*a + r*b*b - (p*a + r*b)**2
    if pid == "success-moments" and i == 3 and "за участие" in q:
        n, p, gain, miss = z
        assert 0<=p<=1 and miss==0
        return f"{n*p*gain} очков"
    if pid == "frequency" and i == 2 and "команда" in q:
        a,n,b,m=z
        f,g=F(100*a,n),F(100*b,m)
        assert f!=g and 0<=f<=100 and 0<=g<=100
        return f"Выше у {'первой' if f>g else 'второй'} команды. Частоты {f} % и {g} %."
    if pid == "data-variance":
        if i == 0 and "заявок" in q:
            assert len(z)==5
            return F(sum(z),len(z))
        if i == 1 and "длительность" in q:
            return f"{z[1]-z[0]} мин".replace('-', '−')
        if i == 3 and "увеличили" in q:
            val = pvariance([F(n+z[-1]) for n in z[:-1]])
            assert val == pvariance(list(map(F,z[:-1])))
            return f"Нет. {val}."
        if i == 3 and "Сравните разброс" in q:
            assert len(z)==8
            f,g=pvariance(list(map(F,z[:4]))),pvariance(list(map(F,z[4:])))
            assert f!=g
            return f"Больше в {'первом' if f>g else 'втором'} ряду. {f} и {g}."
    if pid == "counting-product" and i == 1 and "Сколько рисунков" in q:
        backgrounds,captions,total=z
        count=F(total,backgrounds*captions)
        assert count.denominator==1 and count>0
        return count
    if pid == "permutations" and i == 0 and "выросло" in q:
        (factor,)=z
        (n,)=[t for t in range(factor+1) if factorial(t+1)==factorial(t)*factor]
        return n
    if pid == "combinations" and i == 1 and "из трёх" in q:
        return sum(0 in group for group in combinations(range(z[0]),3))
    if pid == "combinations" and i == 2 and "оба цвета" in q:
        return sum(triple[0]<z[0]<=triple[-1] for triple in combinations(range(sum(z)),3))
    if pid == "geometric" and i == 2 and "Найдите t" in q:
        lo,hi,p=z
        assert 0<p<1 and lo<hi
        return f"{hi-(hi-lo)*p} мин"
    if pid == 'statistics':
        if i == 0:
            if 'ошибка' in q:
                z = z[:-2] + z[-1:]
            return max(z)-min(z)
        if i == 1:
            scores = [z[0]]*6 + [z[1]] if 'седьмой' in q else z
            return F(sum(scores), len(scores))
        if i == 2:
            return F(median(z))
        if i == 3:
            if 'Оля' in q:
                return next(x for x in range(100) if mean([z[0]]*4+[x]) == z[1])
            a, b, c, d = z
            return F(sum([b]*a+[d]*c), a+c)
        a, b, c, d, e, med = z
        (x,) = [x for x in range(c+1, d) if median([a,b,c,x,d,e]) == med]
        return x
    if pid == 'elementary':
        if i == 0:
            return 1-F(z[2], sum(z))
        if i == 1:
            start, end, divisor = z
            return ratio(t % divisor == 0 for t in range(start,end+1))
        if i == 2:
            return ratio(t % 2 == 1 for t in range(z[0],z[1]+1))
        if i == 3:
            if 'сумма' in q:
                return ratio(a+b < z[0] for a,b in dice)
            return ratio(a-b == z[0] for a,b in dice)
        a, b, p = z
        return next(t for t in range(100) if F(a,a+b+t) == p)
    if pid == 'events':
        if i == 0:
            a, b, union = z
            assert max(a,b) <= union <= min(a+b,1)
            return a-(union-b)
        if i in (1,3):
            n, a, b, shared = z
            assert 0 <= shared <= min(a,b) and a+b-shared <= n
            x, y = set(range(a)), set(range(a-shared,a-shared+b))
            return F(len(x ^ y) if i == 1 else n-len(x | y), n)
        if i == 2:
            first, last, d1, d2 = z
            return ratio(t % d1 == 0 or t % d2 == 0 for t in range(first,last+1))
        both, neither, first = z
        assert 0 <= both <= first <= 1-neither
        return both+(1-neither-first)
    if pid == 'independence':
        a, b = z
        if i == 3:
            return (1-b-a)/(1-b)
        weights = {(x,y): (a if x else 1-a)*(b if y else 1-b)
                   for x, y in product((0,1),repeat=2)}
        if i in (0,1):
            return weights[1,0]
        if i == 2:
            return weights[1,0]+weights[0,1]+weights[1,1]
        return weights[0,0]+weights[1,1]
    if pid == 'conditional':
        if i == 0:
            swimmers, runners, overlap = z
            assert overlap <= min(swimmers, runners)
            return 1-F(overlap, swimmers)
        if i == 1:
            event, both = z
            return (event-both)/event
        if i == 2:
            red, white = z
            return ratio(max(pair) < red for pair in combinations(range(red+white),2))
        if i == 3:
            return ratio(a < b for a,b in dice if a+b == z[0])
        size, w1, w2 = z
        assert max(w1,w2) <= size
        return ratio(box == 0 for box,count in enumerate((w1,w2)) for _ in range(count))
    if pid == 'binomial':
        if i == 0:
            return bernoulli(z[1], z[0], lambda r: not any(r))
        if i == 1:
            return bernoulli(2, z[0], lambda r: r == (0,1))
        if i == 2:
            return bernoulli(z[0], z[1], lambda r: r.count(0) == 1)
        if i == 3:
            return bernoulli(3, z[0], lambda r: not all(r))
        return bernoulli(3, z[0], lambda r: 0 < sum(r) < 3)
    if pid == 'random-variable':
        if i == 0:
            x, p, y, r = z
            assert (x,y) == (0,2) and p+r <= 1
            return 1-p-r
        if i == 1:
            a, p, b = z
            return b-(b-a)*p
        if i == 2:
            fee, p, prize = z
            return p*(prize-fee)+(1-p)*(1-fee)
        if i == 3:
            a, p, b = z
            return (b-a)**2*p*(1-p)
        x, y, w, a, b = z
        assert a+b <= 1
        weights = {x:a, y:b, w:1-a-b}
        mu = sum(x*p for x,p in weights.items())
        return sum((x-mu)**2*p for x,p in weights.items())
    if pid == 'success-moments':
        if i == 0:
            return z[0]-z[0]*z[1]
        if i == 1:
            return F(z[1], z[0])
        if i == 2:
            n, mu = z
            return mu-F(mu**2,n)
        if i == 3:
            n, gain, loss, p = z
            return n*(p*gain-(1-p)*loss)
        mu, variance = z
        return next(n for n in range(mu,101) if mu-F(mu**2,n) == variance)
    if pid == 'frequency':
        n, count = z[:2]
        if i == 0:
            return 1-F(count,n)
        if i == 1:
            assert (n*count).denominator == 1
            return n-n*count
        if i == 2:
            return 100-F(100*count,n)
        if i == 3:
            assert n != z[2]
            return F(count+z[3], n+z[2])
        return next(x for x in range(101) if F(count+x,n+x) == z[2])
    if pid == 'data-variance':
        if i == 1:
            return z[1]-z[0]
        values = [F(t) for t in re.findall(r'\d+',q.split(': ')[1])]
        return mean(values) if i == 0 else pvariance(values)
    if pid == 'counting-product':
        if i in (0,1):
            return sum(1 for _ in product(*(range(k) for k in z)))
        if i in (2,3):
            assert sorted(set(z)) == z and z[0] == 0 and z[-1] <= 9
            return sum(a != 0 and (i == 2 or a != b) for a,b in product(z, repeat=2))
        a,b = z
        return sum(x != t and y != w for x,y,w,t in product(range(a),range(b),range(b),range(a)))
    if pid == 'permutations':
        if i == 0:
            return F(factorial(z[0]),factorial(z[1]))
        rows = permutations(range(z[-1]))
        if i == 1:
            if 'первым' in q:
                return sum(row[0] == 0 for row in rows)
            assert 'первого и последнего' in q
            return sum(row[0] == 0 and row[-1] == 1 for row in rows)
        if i == 2:
            return sum(0 in (row[0],row[-1]) for row in rows)
        if i == 3:
            if 'краях' in q:
                return ratio({row[0],row[-1]} == {0,z[1]-1} for row in rows)
            return ratio(row == tuple(sorted(row)) or row == tuple(sorted(row,reverse=True)) for row in rows)
        return ratio(abs(row.index(0)-row.index(1)) == 1 for row in rows)
    if pid == 'combinations':
        if i == 0:
            return sum(1 for _ in combinations(range(z[0]),2))
        if i == 1:
            return sum(0 in group for group in combinations(range(z[0]),z[1]))
        if i == 2:
            return sum((a<z[0]) == (b<z[0]) for a,b in combinations(range(sum(z)),2))
        if i == 3:
            return ratio(sum(pair)==z[2] for pair in combinations(range(z[0],z[1]+1),2))
        return sum(0 not in triple for triple in combinations(range(z[0]),3))
    if pid == 'geometric':
        if i == 0:
            a,b,left,right = z
            assert a <= left < right <= b
            return F(left-a+b-right,b-a)
        if i == 1:
            width, height, edge, strip = z
            assert height == edge and 0 < 2*strip <= width
            return 1-F((width-2*strip)*height,width*height)
        if i == 2:
            a, b, wait = z
            assert a < wait < b
            return 1-F(wait-a,b-a)
        if i == 3:
            assert 0 < z[0] < 180
            return F(180-z[0],180)
        width,height,side = z
        assert 0 < side <= min(width,height)
        return F(width*height-side*side,width*height)
    raise AssertionError('Unknown topic '+pid)


def check_question(pid, i, q, ans):
    assert 0 <= i < 5
    value = expected(pid, i, q)
    if isinstance(value, str):
        assert value == ans, (pid, q, ans, value)
        return
    if pid in ('events','independence','conditional','binomial','geometric') or (pid == 'elementary' and i < 4):
        assert 0 <= value <= 1
    displayed = str(value).replace('-', '−')
    if pid == 'frequency' and i == 2:
        displayed += '%'
    assert displayed == ans, (pid, q, ans, displayed)


def main(published):
    bank = [p for p in published if p['id'].startswith('prob-')]
    counts = Counter()
    seen = set()
    for pack in bank:
        for variant in pack['variants']:
            for kind in ('sr','kr'):
                for i,t in enumerate(variant[kind]):
                    assert t['q'] not in seen, t['q']
                    seen.add(t['q'])
                    check_question(pack['id'][5:], i, t['q'], t['a'])
                    counts[pack['id']] += 1
    assert len(counts) == 14 and set(counts.values()) == {36}, counts
    print(f'PROBABILITY_OK: {len(seen)} distinct displayed questions and exact answers in {len(counts)} topics')


if __name__ == '__main__':
    from importlib import import_module

    builder = import_module('build-pedagogam-textbook-pdfs')
    main(builder.load_packs(school=False))
    source = Path(__file__).resolve().parents[1] / 'pedagogam/raboty/bank.json'
    published = json.loads(source.read_text(encoding='utf-8'))
    assert published == builder.load_packs(), 'Published school bank differs from builder'
    main(published)
