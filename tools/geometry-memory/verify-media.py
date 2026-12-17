from pathlib import Path
import json,subprocess,concurrent.futures as f,re,hashlib
from xml.etree import ElementTree as et
src=Path(__file__).resolve().parent
media=src.parents[1]/'geometry-memory'/'lessons'
timings=json.loads((src/'src'/'timing.json').read_text())
def check(c):
 i=c['id']
 m=timings[i]
 assert hashlib.sha256('|'.join(s[0] for s in c['steps']).encode()).hexdigest()==m['digest'],i
 for j in range(1,len(c['steps'])+1):
  svg=et.fromstring('<svg>'+''.join(s[1] for s in c['steps'][:j])+'</svg>')
  for child in svg.iter():
   assert child.tag in ['svg','g','path','text','line','circle','ellipse','polygon','rect','polyline','tspan'],(i,child.tag)
   assert not any(k.startswith("on") or 'href' in k for k in child.attrib)
 filename=media/(i+'.mp4')
 info=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-print_format','json',filename]))
 v,a=info['streams']
 assert (v['codec_name'],v['width'],v['height'],a['codec_name'])==('h264',1280,720,'aac'),i
 assert abs(float(v['duration'])-m['duration'])<.09 and abs(float(a['duration'])-m['duration'])<.09, (i,v['duration'],a['duration'],m['duration'])
 log=subprocess.run(['ffmpeg','-v','info','-xerror','-threads','1','-i',filename,'-af','volumedetect','-f','null','-'],capture_output=True,check=True,text=True)
 vol=float(re.search('mean_volume: ([-.0-9]+) dB',log.stderr)[1]);assert -45<vol<-5,(i,vol)
 return float(a['duration']),vol
cs=json.loads(subprocess.check_output(['node','--input-type=module','-e',"import {cards} from './src/course.mjs'; console.log(JSON.stringify(cards))"],cwd=src))
assert set(x.stem for x in media.glob('*.mp4'))==set(c['id'] for c in cs)==set(timings)
with f.ThreadPoolExecutor(3) as p:
 rows=list(p.map(check,cs))
print('PASS',len(rows),'videos, seconds',sum(x[0] for x in rows),'levels',min(x[1] for x in rows),max(x[1] for x in rows))
