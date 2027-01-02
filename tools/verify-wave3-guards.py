"""Fail closed on new arrow drawing code and on non-canonical printed bridges."""
from pathlib import Path
from hashlib import sha256
from io import BytesIO
import argparse
import json
import re
import xml.etree.ElementTree as ET
from urllib.parse import urlsplit
from zipfile import ZipFile

import fitz
from PIL import Image
import zxingcpp

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = {n.text for n in ET.parse(ROOT/'sitemap.xml').findall('.//{*}loc')}
SAMPLE = 'https://mathexam.space/oge/6-drobnye-vychisleniya/'
UI = ('Наводящий вопрос', 'Разобрать мою ошибку', 'Показать опору к этой задаче',
      'Вернуться к заданию', 'Проверить ответ', 'Подсказка', 'Сдаюсь', 'data-bridge-ui')
# Include marker attributes set via JavaScript, Canvas helpers and the common
# hand-drawn arrowhead with two lineTo calls either side of the shaft angle.
ARROW = re.compile(r'(?i:marker[-_]?(?:start|mid|end))\b|\b(?:[aA]rrow(?:[hH]ead|[tT]ip)?|drawArrow(?:Head)?|\w+Arrow(?:Head)?|drawHead)\s*\('
                   r'|\.lineTo\([^;\n]{0,180}Math\.(?:cos|sin)\([^)]*[-+]\s*Math\.PI\s*/\s*[4568]')


def arrows():
    hits = {}
    for folder in ['ege-baza','ege-profil','trainers','oge','geometry-course','assets']:
        for path in (ROOT/folder).rglob('*'):
            name = path.relative_to(ROOT).as_posix()
            if folder=='trainers' and not name.startswith(('trainers/oge','trainers/task19')):
                continue
            if ('/lib/' in name or '/vendor/' in name or '.min.' in name or
                    name.startswith('trainers/oge-informatics') or
                    path.suffix not in {'.js','.html','.svg','.mjs','.css'}):
                continue
            source=path.read_text()
            lines=[s.strip() for s in source.splitlines() if ARROW.search(s)]
            if lines:
                hits[name]=sha256('\n'.join(lines).encode()).hexdigest()
    return hits


def canonical(url):
    # A catalog query, a legacy source/target pair and an arbitrary public page
    # are never QR authorities. Only the same canonical on a numbered landing.
    path=urlsplit(url).path
    if url not in PUBLIC or not re.fullmatch(r'/(oge|ege-baza|ege-profil)/[1-9]\d?-[a-z0-9-]+/',path):
        raise ValueError('Недопустимый адрес QR '+url)
    if f'<link rel="canonical" href="{url}">' not in (ROOT/path[1:]/'index.html').read_text():
        raise ValueError('Не совпал canonical '+url)
    return url


def check_pdf(data):
    with fitz.open(stream=data,filetype='pdf') as doc:
        found=[]
        for page in doc:
            if any(abs(a-b)>1.5 for a,b in zip(sorted(page.rect[2:]),(595.28,841.89))):
                raise ValueError('Нужен лист А4')
            text=' '.join(page.get_text().split())
            if not text or any(s.casefold() in text.casefold() for s in UI):
                raise ValueError('Проверьте печатный текст и кнопки')
            for link in page.get_links():
                if link.get('uri'):
                    canonical(link['uri'])
            pix=page.get_pixmap(dpi=180,colorspace=fitz.csGRAY)
            image=Image.frombytes('L',(pix.width,pix.height),pix.samples)
            found.extend(canonical(q.text) for q in zxingcpp.read_barcodes(image,formats=zxingcpp.BarcodeFormat.QRCode))
        if not found:
            raise ValueError('В PDF нет читаемого QR')
        return found


def example(url=SAMPLE):
    """One non-commercial acceptance sheet, drawn offline in points."""
    import qrcode
    from reportlab.pdfgen.canvas import Canvas
    from reportlab.lib.pagesizes import A4
    from reportlab.pdfbase import pdfmetrics
    from reportlab.pdfbase.ttfonts import TTFont
    pdfmetrics.registerFont(TTFont('Exam',str(ROOT/'pedagogam/raboty/vendor/MathExamSans.ttf')))
    # The subset used for Russian prose lacks U+2212. Embed the existing
    # mathematical font and fail if a missing glyph would erase an operator.
    math=TTFont('ExamMath',str(ROOT/'trainers/logic-trainer/assets/KaTeX_Main-Regular-ypZvNtVU.ttf'))
    expression='0,38 − 1'
    if not all(math.face.charToGlyph.get(ord(char)) for char in expression):
        raise ValueError('В шрифте нет символа для выражения')
    pdfmetrics.registerFont(math)
    target=BytesIO()
    c=Canvas(target,pagesize=A4,invariant=True)
    c.setTitle('MathExam · Проверка печати')
    c.setFillColorRGB(.06,.22,.25)
    c.setFont('Exam',12)
    c.drawString(48,785,'MathExam     /     ОГЭ  ·  06                                      Проба печати  А4')
    c.setFont('Exam',24)
    c.drawString(48,707,'Знак разности')
    c.setFont('Exam',15)
    for y,question in [(655,'1. Определите знак разности '),(620,'2. Вычислите ')]:
        line=c.beginText(48,y)
        line.setFont('Exam',15)
        line.textOut(question)
        line.setFont('ExamMath',16)
        line.textOut(expression+'.')
        c.drawText(line)
    c.drawString(48,585,'3. Объясните, как вы проверили свой ответ.')
    c.setStrokeColorRGB(.73,.79,.79)
    for y in range(525,220,-30):
        c.line(48,y,544,y)
    c.setFont('Exam',13)
    c.drawString(170,123,'Ещё одна задача на вычисления')
    c.setFont('Exam',10)
    c.drawString(170,100,url)
    c.setFillColorRGB(0,0,0)
    code=qrcode.QRCode()
    code.add_data(url)
    matrix=code.get_matrix()
    for i,row in enumerate(matrix):
        for j,dark in enumerate(row):
            if dark:
                c.rect(38+j*2.7,164-i*2.7,2.71,2.71,fill=1,stroke=0)
    c.save()
    return target.getvalue()


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--sample', type=Path)
    parser.add_argument('files',nargs='*',type=Path)
    args=parser.parse_args()
    pins=json.loads((ROOT/'tools/wave3-arrows.json').read_text())
    actual=arrows()
    if actual!=pins:
        raise ValueError('Проверить стрелки SVG/Canvas '+str(set(actual.items())^set(pins.items())))
    assert all(ARROW.search(s) for s in ['marker-end="url(#r)"','ctx.drawArrow(x,y)','arrowHead(p)','node.style.markerEnd=url',
                                       'ctx.lineTo(x-Math.cos(a-Math.PI/6),y)'])
    assert not any('/dist/commercial-release/' in u or '/docs/review' in u for u in PUBLIC)
    sample=example(canonical(SAMPLE))
    with fitz.open(stream=sample,filetype='pdf') as doc:
        if ' '.join(doc[0].get_text().split()).count('0,38 − 1')!=2:
            raise ValueError('При печати потеряно выражение')
    if check_pdf(sample)!=[SAMPLE]:
        raise ValueError('Не совпал адрес контрольного QR')
    for bad in [SAMPLE+'#draft',SAMPLE+'?answer=1','https://mathexam.space/trainers/oge-task6-fractions.html']:
        try:
            check_pdf(example(bad))
        except ValueError as exc:
            if 'адрес QR' not in str(exc):
                raise
        else:
            raise ValueError(bad)
    if args.sample:
        args.sample.write_bytes(sample)
    kits=ROOT/'dist/commercial-release/infourok-kits'
    files=args.files or [p for p in kits.rglob('*') if p.suffix.lower() in {'.pdf','.zip'}]
    for path in files:
        if path.suffix.lower()=='.zip':
            with ZipFile(path) as z:
                pdfs=[n for n in z.namelist() if n.lower().endswith('.pdf')]
                if not pdfs:
                    raise ValueError(path)
                for name in pdfs:
                    check_pdf(z.read(name))
        else:
            check_pdf(path.read_bytes())
    print('SVG/Canvas reviewed sources',len(actual),'A4 and QR controls passed, release files',len(files))


if __name__=='__main__':
    main()
