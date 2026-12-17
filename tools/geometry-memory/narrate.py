"""Run from work/, using the CC0-source ru_RU-denis-medium voice for Piper 1.9."""
from pathlib import Path
import json, hashlib, re, sys, time, os, wave, subprocess
os.environ['OPENBLAS_NUM_THREADS']='1'
import numpy as np
import onnxruntime as ort
from piper_tts import PiperVoice,SynthesisConfig
from piper_tts.config import PiperConfig
from piper_tts.voice import ESPEAK_DATA_DIR
import concurrent.futures
target=Path('spoken')
target.mkdir(exist_ok=True)
model=Path('voice/denis.onnx')
def load():
 global piper
 opt=ort.SessionOptions()
 opt.intra_op_num_threads=1
 opt.inter_op_num_threads=1
 session=ort.InferenceSession(str(model),sess_options=opt,providers=['CPUExecutionProvider'])
 piper=PiperVoice(config=PiperConfig.from_dict(json.load(open(str(model)+'.json'))),session=session,espeak_data_dir=ESPEAK_DATA_DIR,download_dir=Path('voice'))
def speak(c):
 name=target/c['id']
 captures=[x[0] for x in c['steps']]
 digest=hashlib.sha256('|'.join(captures).encode()).hexdigest()
 meta=name.with_suffix('.json')
 if meta.exists() and name.with_suffix('.wav').exists() and json.load(open(meta))['digest']==digest:return
 speed=SynthesisConfig(noise_scale=0.43,noise_w_scale=0.28,length_scale=1.04,volume=0.90)
 track=bytearray()
 cues=[]
 sr=22050
 for j,cap in enumerate(captures):
  cues.append(round(len(track)/2/sr,3))
  track+=b'\0\0'*int(sr*(0.18 if j==0 else 0.12))
  for x in piper.synthesize(cap.replace("точки A в точку B", "точки А в точку Бэ"),syn_config=speed):
   track.extend(x.audio_int16_bytes)
   track+=b'\0\0'*round(sr*0.16)
  track+=b'\0\0'*round(sr*(0.72 if j==len(captures)-1 else 0.48))
 with wave.open(str(name)+'.wav','wb') as f:
  f.setparams((1,2,sr,0,'NONE','NONE'))
  f.writeframes(track)
 obj=dict(digest=digest,cues=cues,duration=round(len(track)/2/sr,3))
 meta.write_text(json.dumps(obj))
 return c['id'],obj['duration']
if __name__=='__main__':
 cards=json.load(open('cards.json'))
 if len(sys.argv)>1:cards=[c for c in cards if c['id'] in sys.argv[1:]]
 with concurrent.futures.ProcessPoolExecutor(2,initializer=load) as pool:
  for result in pool.map(speak,cards):
   if result: print(*result,flush=True)
