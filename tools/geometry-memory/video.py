"""Build the short illustrated lessons. Run in work after narrate.py."""
from pathlib import Path
import os, json, sys, math, hashlib, re, io, subprocess, tempfile, wave
import concurrent.futures as futures
os.environ['XDG_CACHE_HOME']=str(Path('cache').absolute())
from PIL import Image,ImageDraw,ImageFont
from xml.etree import ElementTree as ET
import cairosvg
from svg.path import parse_path
from functools import lru_cache
out=Path(__file__).resolve().parents[2]/'geometry-memory'/'lessons'
out.mkdir(exist_ok=True,parents=True)
tmp=Path('anim')
tmp.mkdir(exist_ok=True)
DARK='#14264b'
BLUE='#254fd0'
PALE='#e8f0ff'
def shapes(card,l,phase=1):
 root=ET.fromstring('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 280" width="684" height="456" stroke="#24489a" stroke-width="2.6" fill="none" stroke-linejoin="round" stroke-linecap="round" font-family="DejaVu Sans" font-size="17" text-anchor="middle">'+''.join(x[1] for x in card['steps'][:l])+'<g id="now">'+card['steps'][l][1]+'</g></svg>')
 group=root[-1]
 for el in root.iter():
  if el.tag.endswith('}text'):
   if 'stroke' not in el.attrib:el.attrib['stroke']='none'
   if 'fill' not in el.attrib:el.attrib['fill']=DARK
 if phase<1:
  for el in group.iter():
   if el.tag.endswith('}path') and not 'stroke-dasharray' in el.attrib:
    length=calcLength(el.attrib['d'])
    el.attrib['stroke-dasharray']=str(length)+' '+str(length+1)
    el.attrib['stroke-dashoffset']=str(length*(1-phase))
    el.attrib['fill-opacity']=str(phase*float(el.attrib.get('fill-opacity','1')))
   if el.tag.endswith('}text'):el.attrib['opacity']=str(max(0,phase*3-2))
   elif el is not group: el.attrib['opacity']=str(min(1,phase*3)*float(el.attrib.get('opacity','1')))
 return Image.open(io.BytesIO(cairosvg.svg2png(bytestring=ET.tostring(root),output_width=684,output_height=456))).convert('RGBA')
@lru_cache(maxsize=12000)
def calcLength(d):
 try:return max(1,parse_path(d).length(error=1e-3)+1)
 except Exception:return 700
@lru_cache
def font(size,weight='Regular'):
 return ImageFont.truetype(str(Path(os.environ['OPEN_SANS_DIR'])/('OpenSans-'+weight+'.ttf')),size)
def wrap(text,size,width,weight='Regular'):
 f=font(size,weight)
 rows=['']
 for word in text.split():
  s=(rows[-1]+' '+word).strip()
  if rows[-1] and f.getlength(s)>width: rows.append(word)
  else: rows[-1]=s
 return rows
def layer(card,l):
 base=Image.new('RGB',(1280,720),'#f7f9ff')
 d=ImageDraw.Draw(base)
 d.polygon([(53,67),(74,28),(95,67)],fill=BLUE)
 d.polygon([(74,28),(98,68),(118,52)],fill='#10a695')
 d.text((132,24),'MathExam',font=font(29,'Bold'),fill=DARK)
 sec='ПЛАНИМЕТРИЯ' if card['subject']=='p' else 'СТЕРЕОМЕТРИЯ'
 d.text((1225,32),sec,anchor='ra',font=font(23,'Semibold'),fill=BLUE)
 size=45
 while font(size,'Bold').getlength(card['title'])>1170:size-=1
 d.text((50,86),card['title'],font=font(size,'Bold'),fill=DARK)
 d.rounded_rectangle((42,173,751,671),25,fill='#eaf1ff',outline='#cfddff',width=2)
 for x in range(63,748,28):
  for y in range(194,663,28):d.ellipse((x-1,y-1,x+1,y+1),fill='#cbdbf9')
 d.rounded_rectangle((779,173,1238,671),25,fill='white',outline='#dce4f2',width=2)
 n=len(card['steps'])
 d.text((813,211),'ШАГ '+str(l+1)+' ИЗ '+str(n),font=font(22,'Bold'),fill=BLUE)
 cap=card['steps'][l][0]
 size=32
 while True:
  lines=wrap(cap,size,392,'Semibold')
  h=round(size*1.36)
  if len(lines)*h<=314 and max(font(size,'Semibold').getlength(x) for x in lines)<396:break
  size-=1
 assert size>=23, (card['id'],cap)
 for j,line in enumerate(lines):d.text((813,423-h*len(lines)/2+h*j),line,font=font(size,'Semibold'),fill=DARK)
 for j in range(n):
  dx=400/n
  d.rounded_rectangle((812+dx*j,610,812+dx*(j+1)-9,619),4,fill=BLUE if j<=l else '#d6e1f9')
 return base
def frame(card,l,phase=1,bg=None):
 img=bg.copy() if bg else layer(card,l)
 fig=shapes(card,l,phase)
 img.paste(fig,(55,195),fig)
 return img
def encode(card):
 nm=card['id']
 key=hashlib.sha256(json.dumps([card['title'],card['steps']]).encode()+Path(__file__).read_bytes()).hexdigest()
 path=out/(nm+'.mp4')
 cache=tmp/(nm+'.txt')
 if cache.exists() and cache.read_text()==key and path.exists():return
 meta=json.load(open('spoken/'+nm+'.json'))
 marks=meta['cues']+[meta['duration']]
 assert meta['digest']==hashlib.sha256('|'.join(st[0] for st in card['steps']).encode()).hexdigest()
 with tempfile.TemporaryDirectory(dir=tmp) as wd:
  folder=Path(wd).resolve()
  entries=[]
  for ix,st in enumerate(card['steps']):
   dt=marks[ix+1]-marks[ix]
   bg=layer(card,ix)
   for j in range(8):
    name=f'{ix}-{j}.png'
    t=1-(1-(j+1)/8)**1.6
    frame(card,ix,t,bg).save(folder/name,compress_level=1)
    length=0.08 if j<7 else dt-0.56
    entries.extend(['file '+name, 'duration '+str(round(length,4))])
  entries.append('file '+name)
  (folder/'list').write_text('\n'.join(entries)+'\n')
  cmd=['ffmpeg','-v','error','-y','-threads','1','-f','concat','-safe','1','-i',str(folder/'list'),'-i','spoken/'+nm+'.wav','-vf','fps=12','-t',str(meta['duration']),'-c:v','libx264','-threads','2','-preset','veryfast','-crf','22','-pix_fmt','yuv420p','-c:a','aac','-b:a','48k','-movflags','+faststart','-metadata','title='+card['title'],'-metadata','artist=MathExam',str(path)]
  subprocess.run(cmd,check=True)
  cache.write_text(key)
 return nm,round(path.stat().st_size/1024)
if __name__=='__main__':
 cards=json.load(open('cards.json'))
 if len(sys.argv)>1:cards=[c for c in cards if c['id'] in sys.argv[1:]]
 with futures.ProcessPoolExecutor(2) as pool:
  for res in pool.map(encode,cards):
   if res:print(*res,flush=True)
