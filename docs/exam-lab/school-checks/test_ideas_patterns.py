"""Extremal witnesses, growth models, counterexamples and the offline student path."""
import argparse
from fractions import Fraction
from itertools import combinations, product
from math import comb
from pathlib import Path
from shutil import which
import os
from playwright.sync_api import sync_playwright, expect


def math_gate():
    checks=0
    for p in combinations(range(14), 4):
        ds=[abs(x-y) for x,y in combinations(p,2)]
        if len(set(ds)) != len(ds):
            continue
        a,b=min(combinations(p,2),key=lambda z:abs(z[1]-z[0]))
        near=lambda x:min((y for y in p if y!=x),key=lambda y:abs(y-x))
        assert near(a)==b and near(b)==a
        checks+=1
    for v in product(range(4),repeat=6):
        assert all(2*v[i]<=v[i-1]+v[(i+1)%6] for i in range(6)) == (len(set(v))==1)
        checks+=1
    counts=set()
    for ns in combinations(range(13),6):
        represented={Fraction(x+y,2) for x,y in combinations(ns,2)}
        missing=set(ns)-represented
        assert min(ns) in missing and max(ns) in missing
        counts.add(len(missing))
        checks+=1
    assert min(counts)==2
    # Each new line has exactly one distinct intersection with each preceding line.
    R=1
    for n in range(1,22):
        intersections={(Fraction(i*i-n*n,n-i), Fraction(n*(i*i-n*n),n-i)+n*n) for i in range(1,n)}
        assert len(intersections)==n-1
        R+=len(intersections)+1
        assert R==1+comb(n+1,2)
        lattice={(x,y) for x in range(-n,n+1) for y in range(-n,n+1) if abs(x)+abs(y)<=n}
        assert len(lattice)==1+2*n*(n+1)
        assert len({p for p in lattice if sum(map(abs,p))==n})==4*n
        pairs=list(combinations(range(2*n),2))
        allowed=[(a,b) for a,b in pairs if a//2!=b//2]
        assert len(allowed)==2*n*(n-1)
        assert len([(a,b) for a,b in allowed if b//2==n-1])==4*(n-1)
        checks+=6
    assert 1+comb(9,2)==37 and 1+2*8*9==145 and 2*9*8==144
    return checks+2


def ui_gate(html,chrome):
    values={'extreme':'да','extreme-transfer':'нет','extreme-week':'2',
            'pattern':'5;37','pattern-transfer':'16;145','pattern-week':'12;144'}
    count=0
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=chrome,args=['--no-sandbox'])
        for width in (320,390,1280):
            ctx=b.new_context(offline=True,viewport={'width':width,'height':850})
            page=ctx.new_page()
            errors=[];requests=[]
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.on('request',lambda r:requests.append(r.url) if r.url.startswith(('http:','https:')) else None)
            for key,answer in values.items():
                page.goto(html.as_uri()+'#'+key)
                assert page.locator('#pick').input_value()==key and not page.locator('#work').is_visible()
                page.locator('#first').fill('Проверю модель и поищу общий довод.');page.locator('#commit').click()
                assert page.locator('#figure').is_visible()
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
                if key=='extreme':
                    page.locator('#chips button').nth(0).click();page.locator('#chips button').nth(1).click()
                elif key=='extreme-transfer':
                    for box,val in zip(page.locator('#controls select').all(),['0','2']):
                        box.select_option(val)
                    page.locator('#chips button').nth(1).click()
                elif key=='extreme-week':
                    for i in range(6):
                        page.locator('#chips button').nth(i).click()
                else:
                    page.locator('#controls input').fill('4')
                    assert page.locator('#modelNote').inner_text() and page.evaluate('s.scale')==4
                    count+=1
                page.locator('#answer').fill(answer)
                page.locator('#proof').fill('Малые случаи совпадают.')
                page.locator('#basis').select_option('sample')
                page.locator('#check').click()
                assert not page.evaluate('s.done') and page.locator('#feedback').inner_text()
                page.locator('#hint').click()
                assert page.locator('#cue').is_visible()
                page.locator('#basis').select_option('other')
                page.locator('#proof').fill('Предлагаю другой общий довод. Учитель проверит его по критериям.')
                page.locator('#check').click()
                assert page.evaluate('s.done') and 'преподавател' in page.locator('#feedback').inner_text()
                assert 'после повтора' in page.locator('#record').inner_text()
                page.reload();expect(page.locator('#answer')).to_have_value(answer)
                page.locator('summary').click();page.locator('#grade').select_option('2')
                assert '2 из 2' in page.locator('#record').inner_text()
                page.locator('#keyButton').click();assert page.locator('#key').is_visible()
                page.emulate_media(media='print')
                assert page.locator('#paperProblem').is_visible() and not page.locator('#key').is_visible()
                page.emulate_media(media='screen')
                page.locator('#proof').fill('Исправленная запись.')
                assert page.locator('#grade').input_value()=='' and 'из 2' not in page.locator('#record').inner_text()
                count+=12
            assert not errors and not requests,(errors,requests)
            count+=2
            ctx.close()
        b.close()
    return count


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('html',nargs='?',type=Path,default=Path(__file__).with_name('ideas-patterns.html'))
    parser.add_argument('--chromium',default=os.environ.get('CHROMIUM') or os.environ.get('CHROMIUM_BIN') or which('chromium'))
    args=parser.parse_args()
    print('Exact mathematics:',math_gate())
    print('Offline Chromium:',ui_gate(args.html.resolve(),args.chromium))
