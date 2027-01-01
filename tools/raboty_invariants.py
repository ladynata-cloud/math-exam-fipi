"""Preflight for the 145 paired worksheets, supplements and five lesson kits.

Read the printed operands, never a generator's expected value. Every position
has a common profile (score, working area, construction, rubric, answer form).
Specific calculation barriers are defined below. Equal profiles cannot certify
the classroom time required by a proof, or erase the two labelled roots tiers.
"""
import ast
from fractions import Fraction as F
import re


def require(ok, position, reason):
    if not ok:
        raise ValueError(f'{position}: {reason}')


def number(s):
    return F(s.replace('−', '-').replace(',', '.'))


def key(text):
    text = ' '.join(text.casefold().replace('−','-').replace('[[','').replace(']]','').split()).rstrip('.')
    # Mathematically identical pure-number answers must not become different
    # through a changed fraction, decimal separator, unit spelling or spacing.
    match = re.fullmatch(r'(?:x\s*=\s*)?(-?\d+(?:[.,/]\d+)?)\s*(?:°|%|[а-я]+[²³]?)?', text)
    return number(match[1]) if match else text


def transfers(a, b, subtract=False):
    """Number of base-ten columns which carry or borrow, including zeros."""
    count = carry = 0
    while a or b:
        x,y = a % 10, b % 10
        carry = int(x - carry < y if subtract else x + carry + y >= 10)
        count += carry
        a,b = a//10,b//10
    return count


def linear_form(text):
    """Return (coefficient, constant) by parsing only elementary arithmetic."""
    src = re.sub(r'(?<=\d)(?=[x(])', '*', text.replace('−','-').replace(',', '.').strip())
    def affine(node):
        if isinstance(node, ast.Name) and node.id == 'x':
            return F(1), F(0)
        if isinstance(node, ast.Constant):
            return F(0), F(ast.get_source_segment(src,node))
        if isinstance(node, ast.UnaryOp) and isinstance(node.op, ast.USub):
            a,b = affine(node.operand)
            return -a,-b
        if isinstance(node, ast.BinOp):
            a,b = affine(node.left)
            c,d = affine(node.right)
            if isinstance(node.op, ast.Add):
                return a+c,b+d
            if isinstance(node.op, ast.Sub):
                return a-c,b-d
            if isinstance(node.op, ast.Mult) and not a*c:
                return a*d+b*c,b*d
            if isinstance(node.op, ast.Div) and not c and d:
                return a/d,b/d
        raise ValueError(f'Не распознано линейное выражение {text}')
    return affine(ast.parse(src,mode='eval').body)


def linear(question, answer, position):
    # The pupil's first transformation in a diagnostic may be intentionally
    # false. Only solve the original equation and read x from the teacher key.
    formula = re.search(r'([0-9x(][0-9x(), +−/\-]*?) = ([0-9x(), +−/\-]+)',question)
    require(formula,position,'нет исходного уравнения')
    (a,b),(c,d) = map(linear_form,formula.groups())
    coefficient = a-c
    if coefficient == 0:
        expected = 'Любое действительное число.' if d==b else 'Корней нет.'
        require(answer.startswith(expected) and f'Слева {b}.' in answer,position,'неверное число корней')
    else:
        x = re.search(r'(?<!\w)x = ([−-]?\d+(?:/\d+)?)',answer)
        require(x and number(x[1]) == (d-b)/coefficient,position,'неверный корень')
    return coefficient == 0, abs(coefficient) == 1


def decimal(num, kind, q, a, position):
    tokens = re.findall(r'\d+(?:[,.]\d+)?',q)
    values = list(map(number,tokens))
    require(not any(re.fullmatch(r'\d+[,.]0+',s) for s in tokens),position,'фиктивная дробная часть')
    x,y = values[:2]
    if kind == 'sr':
        if num in (1,2):
            require(len(tokens[0].split(',')[-1])==1 and len(tokens[1].split(',')[-1])==2,
                    position,'нужны десятые и сотые')
            require(transfers(int(100*x),int(100*y),num==2) == num,position,'разное число переносов или займов')
            expected = x+y if num==1 else x-y
        elif num == 3:
            expected = x*y
            require(0 < expected < F(1,10) and (100*expected).denominator != 1,position,'нужен ноль в десятых и ненулевые тысячные')
        elif num == 4:
            expected = x/y
            require(y.denominator==1 and y>1 and 0 < expected < 1 and (10*expected).denominator!=1,
                    position,'нужно частное меньше единицы с дописыванием нуля')
        elif num == 5:
            expected = x/y
            require(F(1,100)<y<F(1,10) and expected.denominator==1 and 10<=expected<100,
                    position,'нужен перенос запятой на два знака и двузначное частное')
        elif num == 6:
            product = y*values[2]
            expected = x-product
            require(transfers(int(100*x),int(100*product),True)==2 and product.denominator>1,
                    position,'нужны умножение и два займа')
        elif num == 7:
            require(values[2]==x/10+y and values[2]!=x+y,position,'другая ошибка ученика')
            expected = x+y
    elif num == 1:
        expected = x*y
        n = int(100*x)
        require(1 < y < 10 and y.denominator==1 and n%10*y>=10 and n%100*y>=100,
                position,'нужен перенос при умножении на натуральное число')
    elif num == 2:
        require(transfers(int(100*values[2]),int(100*y),True)==2,position,'нужны два займа')
        expected = (values[2]-y)/x
    elif num == 3:
        require(transfers(int(100*x),int(100*y))==1,position,'нужен перенос внутри скобок')
        expected = (x+y)*values[2]
    elif num == 4:
        z,w = values[2:]
        require((x/y).denominator>1 and (z*w).denominator>1,position,'действия должны сохранять дробную часть')
        expected = x/y+z*w
    else:
        z,w,total = values[2:]
        expected = total - x*y - z*w
    require(number(a.split()[0])==expected,position,'несовпадение с точным расчётом')
    if (kind,num) not in (('sr',5),('kr',5)):
        require(expected.denominator>1,position,'результат стал целым')


def profile(slug, kind, num, task):
    pos = f'{slug} {kind} №{num}'
    q,a = task['q'],task['a']
    require(q.strip() and a.strip(),pos,'пустое условие или ключ')
    # Match standalone operands only. A numerator of 1, a coordinate pair,
    # a subscript and a decimal starting in 0 must not trigger this rule.
    unit = r'(?:[−-]?[01](?![\w/,]|[.]\d)|\([−-]?[01]\))'
    trivial = rf'(?:(?:[·×÷*/]|(?<=[\d)x])\s*:)\s*{unit}|(?<![\w/,]){unit}\s*[·×*])'
    require(not re.search(trivial,q),pos,'умножение или деление на 0 либо 1')
    flags = [task['points'], task.get('workspace'), bool(task.get('template_circle')),
             bool(task.get('pie')), bool(task.get('rubric'))]
    if slug in ('arith-decimals','arith-signed-multiply-divide','arith-mixed-fractions','diagnostika-vychisleniy'):
        require(not re.search(r'(?<![\d,])\d+[.,]0+(?!\d)',q+' '+a),pos,'фиктивная дробная часть')
    if slug=='arith-decimals':
        decimal(num,kind,q,a,pos)
    if slug=='arith-add-subtract' and num in (1,2):
        x,y = map(int,re.findall(r'\d+',q))
        require(key(a) == (x+y if num==1 else x-y),pos,'неверная сумма или разность')
        require(transfers(x,y,num==2) == (2 if kind=='kr' and num==2 else 3),
                pos,'разное число переходов через разряд')
    if slug in ('arith-equations6','alg-linear','lineynye-uravneniya') and (
            num<=4 and not (slug=='alg-linear' and num==2) or slug=='lineynye-uravneniya' and num==5):
        flags.extend(linear(q,a,pos))
    if slug=='diagnostika-vychisleniy':
        parts = list(map(number,re.findall(r'\d+(?:,\d+)?',q)))
        if num in (1,4):
            x,y = parts
            scale = 1 if num==1 else 100
            require(transfers(int(scale*x),int(scale*y),num==1)==(2 if num==1 else 1),pos,'нет перехода через разряд')
            require(number(re.match(r'\d+(?:,\d+)?',a)[0])==(x-y if num==1 else x+y),pos,'неверный ответ')
        if num==8:
            x,y,wrong = parts
            require(x/y!=wrong and int(x/y)%100<10,pos,'нет пропущенного нуля в частном')
    if slug.startswith('arith-') and q.startswith('Вычислите ') and isinstance(key(a),F):
        flags.append(key(a).denominator==1)
    return tuple(flags)


def conclusion(slug, kind, num, answer):
    # In the kits answers and explanations are stored together. Compare the
    # result itself, so changing a unit or explanation cannot mask a repeat.
    if kind!='kit':
        return key(answer)
    if slug=='lineynye-uravneniya':
        return number(re.search(r'(?<!\w)x = (\d+)',answer)[1])
    values = [number(v) for v in re.findall(r'\d+(?:[.,/]\d+)?',answer)]
    if slug=='obyknovennye-drobi' and num==5:
        return values[-1]
    if ((slug=='obyknovennye-drobi' and num in (1,2,3))
            or (slug=='procenty' and num==4)
            or (slug=='diagnostika-vychisleniy' and num==5)):
        return tuple(values[:2])
    return values[0]


def variants(slug, kind, forms, tasks, samples):
    pos = f'{slug} {kind}'
    require(len(forms)==4 and len({v['name'] for v in forms})==4,pos,'нужно четыре варианта')
    rows = [tasks(v) for v in forms]
    require(len({len(row) for row in rows})==1 and rows[0],pos,'разное число заданий')
    for num,slot in enumerate(zip(*rows,strict=True),1):
        require(len({t['q'] for t in slot})==4,pos,f'повтор условия №{num}')
        require(len({conclusion(slug,kind,num,t['a']) for t in slot})==4,pos,f'повтор ответа №{num}')
        profiles = [profile(slug,kind,num,t) for t in slot]
        require(len(set(profiles))==1,pos,f'различаются требования №{num}: {profiles}')
        if slug=='arith-decimals' or slug=='arith-add-subtract' and num==2 or kind=='kit' and num==1:
            samples.append((slug,kind,num,*[t['a'].split('. ')[0] for t in slot]))
    return len(rows[0])


def validate(bank, words, kits):
    samples = []
    count = 0
    require(len({p['id'] for p in bank})==len(bank)==145,'банк','ожидалось 145 тем')
    require(len(words)==3 and len(kits)==5,'дополнения','неполный набор')
    for p in bank:
        for k in ('sr','kr'):
            n = variants(p['id'],k,p['variants'],lambda v:v[k],samples)
            expected = (7 if p['id']=='arith-decimals' else 4) if k=='sr' else (6 if p['id']=='alg-roots' else 5)
            require(n==expected,p['id'],'неполный набор заданий')
            count += n
    for p in words:
        count += variants(p['id'],'word',p['variants'],lambda v:[
            dict(t,q=t['prompt'],a=t['answer']) for t in v['tasks']],samples)
    for p in kits:
        count += variants(p['slug'],'kit',p['variants'],lambda v:[
            dict(q=q,a=a,points=1) for q,a in v['tasks']],samples)
    require(count==1353,'издание','ожидалось 1353 позиции')
    return count,samples
