"""Editable Office Math for the two finite notations in the MathExam bank.

Use the same parenthesis groups as the PDF renderer. In a stacked fraction,
a radical, or an exponent, the enclosing box supplies the grouping. Preserve
explicit parentheses elsewhere, notably around the base of a power.
"""
import re
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Pt
from teacher_print import grouped
from teacher_roots import parts


def node(tag, *children, **attrs):
    result = OxmlElement('m:'+tag)
    for key, value in attrs.items():
        result.set(qn('m:'+key),value)
    result.extend(children)
    return result


def run(value, size):
    text = node('t')
    text.text = value
    if value and (value[0].isspace() or value[-1].isspace()):
        text.set(qn('xml:space'),'preserve')
    properties = OxmlElement('w:rPr')
    font = OxmlElement('w:sz')
    font.set(qn('w:val'),str(round(size*2)))
    properties.append(font)
    return node('r',node('rPr',node('nor')),properties,text)


def fraction(numerator,denominator):
    return node('f',node('num',*numerator),node('den',*denominator))


def radical(body):
    return node('rad',node('radPr',node('degHide',val='1')),node('deg'),node('e',*body))


def script(base, body, superscript=True):
    tag,child = ('sSup','sup') if superscript else ('sSub','sub')
    return node(tag,node('e',*base),node(child,*body))


# Use an explicit parser for the restricted TeX accepted by teacher_roots.
# A radical or fraction may itself contain both another radical and a power.
TEX_TOKENS = re.compile(r'\\[a-z]+|\\[{}]|\d+(?:\{,\}\d+)?|[^\s]')
OPERATORS = {r'\cdot':'·',r'\pm':'±',r'\le':'≤',r'\ge':'≥',r'\ne':'≠',
             r'\in':'∈',r'\{':'{',r'\}':'}','-':'−',r'\qquad':'\u2003\u2003'}


def tex_nodes(value,size):
    tokens = TEX_TOKENS.findall(value)[::-1]

    def atom():
        s = tokens.pop()
        if s == '{':
            return row('}')
        if s == '(':
            return [run('(',size),*row(')'),run(')',size)]
        if s == r'\sqrt':
            return [radical(atom())]
        if s == r'\frac':
            return [fraction(atom(),atom())]
        if s in ('}',')','^') or (s.startswith('\\') and s not in OPERATORS):
            raise ValueError(('Unexpected math token',s,value))
        return [run(OPERATORS.get(s,s).replace('{,}',','),size)]

    def row(end=None):
        seq = []
        while tokens and tokens[-1]!=end:
            child = atom()
            if tokens and tokens[-1]=='^':
                tokens.pop()
                child = [script(child,atom())]
            seq.extend(child)
        if end and (not tokens or tokens.pop()!=end):
            raise ValueError(('Missing math delimiter',value,end))
        return seq

    return row()


SUPERS = '⁰¹²³⁴⁵⁶⁷⁸⁹'
SUBS = '₀₁₂₃₄₅₆₇₈₉ₙ₊'
DIGITS = str.maketrans(SUPERS+SUBS,'0123456789'*2+'n+')
SPECIAL = re.compile(r'[/√^_]|[A-Za-z0-9)π]['+SUPERS+SUBS+']')
GROUP = r'@[0-9]+@'
# Digits grouped into a single atomic number avoid exponential backtracking
# when scanning a long integer that is not the numerator of a fraction.
ATOM = rf'(?:{GROUP}|[SP]осн|Sбок|log|[0-9]+(?:,[0-9]+)?(?![0-9])|[a-zA-Zπ])'
INDEX = rf'(?:[\^_]{ATOM}|[{SUPERS}]+|[{SUBS}]+)'
FACTOR = rf'√?{ATOM}{INDEX}?'
FORM = re.compile(
    rf'(?P<frac>{FACTOR}(?:·?{FACTOR})*/{FACTOR})'
    rf'|(?P<power>{ATOM}{INDEX})|(?P<root>√{ATOM})|(?P<group>{GROUP})')
POWER = re.compile(rf'({ATOM})({INDEX})')


def plain_nodes(value,size,groups):
    def body(raw):
        if re.fullmatch(GROUP,raw):
            raw = groups[int(raw[1:-1])]
        return plain_nodes(raw,size,groups)

    result = []
    start = 0
    for match in FORM.finditer(value):
        if match.start()>start:
            result.append(run(value[start:match.start()],size))
        item = match[0]
        if match.lastgroup == 'frac':
            numerator,denominator = item.split('/')
            result.append(fraction(body(numerator),body(denominator)))
        elif match.lastgroup == 'power':
            base,index = POWER.fullmatch(item).groups()
            sup = index[0]=='^' or index[0] in SUPERS
            exponent = index[1:] if index[0] in '^_' else index.translate(DIGITS)
            result.append(script(plain_nodes(base,size,groups),body(exponent),sup))
        elif match.lastgroup == 'root':
            result.append(radical(body(item[1:])))
        else:
            result.extend([run('(',size),*body(item),run(')',size)])
        start = match.end()
    if start<len(value):
        result.append(run(value[start:],size))
    return result


def append_text(paragraph,text,tex=False,size=12):
    """Append editable content, retaining line breaks and adjacent prose."""
    def prose(s):
        if s:
            paragraph.add_run(s).font.size = Pt(size)

    def math(children):
        if children:
            paragraph._p.append(node('oMath',*children))

    if tex:
        for formula,s in parts(text):
            if not formula:
                prose(s)
            elif s==r'\qquad':
                prose('\u2003\u2003')
            else:
                math(tex_nodes(s,size))
        return

    if not SPECIAL.search(text):
        prose(text)
        return
    # Group each line independently. No line break belongs in an m:t.
    for line in text.splitlines(keepends=True):
        value,groups,restore = grouped(line)
        pos = 0
        for match in re.finditer(r'\S+',value):
            word = match[0]
            original = restore(word)
            if not SPECIAL.search(original) or not FORM.search(word):
                continue
            prose(restore(value[pos:match.start()]))
            math(plain_nodes(word,size,groups))
            pos = match.end()
        prose(restore(value[pos:]))
