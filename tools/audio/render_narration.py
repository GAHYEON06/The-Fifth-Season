"""Natural English narration revision; preserve the existing H264 pictures and score.
Install: pip install edge-tts==7.4.2 numpy scipy
Run from workspace root after downloading GitHub's opening_old.mp4 / ending_old.mp4.
"""
from pathlib import Path
import sys,asyncio,json,subprocess,hashlib,zipfile
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter,sosfiltfilt,resample_poly
BASE=Path(__file__).resolve().parent;OUT=BASE.parents[1]/'outputs';OUT.mkdir(exist_ok=True)
sys.path.insert(0,str(BASE/'deps'))
import edge_tts
FF='C:/ffmpeg/bin/ffmpeg.exe';PROBE='C:/ffmpeg/bin/ffprobe.exe';SR=48000
RATE='-15%';VOICE='en-GB-RyanNeural';PITCH='-3Hz'
FILMS=[{'name':'opening','duration':60,'slot':5,'lines':json.loads((BASE/'OpeningLines.json').read_text()),'old_spoken':42.5835625},{'name':'ending','duration':48,'slot':6,'lines':json.loads((BASE/'EndingLines.json').read_text()),'old_spoken':30.47176}]
def run(args,**kw):return subprocess.run([str(x) for x in args],check=True,**kw)
def capture(args):return subprocess.check_output([str(x) for x in args])
def audio(path,channels=1):return np.frombuffer(capture([FF,'-v','error','-i',path,'-ar',SR,'-ac',channels,'-f','f32le','-']),dtype='<f4').reshape(-1,channels).astype(np.float64)
def vhash(path):return capture([FF,'-v','error','-i',path,'-map','0:v:0','-c','copy','-f','hash','-hash','sha256','-']).decode().strip()
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def db(v):return float(20*np.log10(max(v,1e-12)))
def peak(x):return float(np.max(np.abs(resample_poly(x,4,1,axis=0))))
async def synthesize():
 sem=asyncio.Semaphore(2)
 async def one(f,i,text):
  p=BASE/f"{f['name']}_{i+1:02}.mp3"
  meta=p.with_suffix('.json');spec={'text':text,'voice':VOICE,'rate':RATE,'pitch':PITCH}
  if p.exists() and p.stat().st_size>1000 and meta.exists() and json.loads(meta.read_text())==spec:return
  async with sem:
   for attempt in range(3):
    try:
     await edge_tts.Communicate(text,VOICE,rate=RATE,pitch=PITCH).save(str(p));meta.write_text(json.dumps(spec),encoding='utf-8');print('SPEECH',f['name'],i+1,flush=True);return
    except Exception:
     if attempt==2:raise
     await asyncio.sleep(2**attempt)
 await asyncio.gather(*(one(f,i,t) for f in FILMS for i,t in enumerate(f['lines'])))
def build(f):
 print("BUILD",f["name"],flush=True)
 count=f['duration']*SR;voice=np.zeros(count);gain=np.full(count,.30);segments=[]
 for i,text in enumerate(f['lines']):
  print('DECODE',f['name'],i+1,flush=True)
  clip=audio(BASE/f"{f['name']}_{i+1:02}.mp3")[:,0];active=np.flatnonzero(np.abs(clip)>.003)
  assert active.size,'empty speech'
  clip=clip[max(0,int(active[0]-.02*SR)):min(len(clip),int(active[-1]+.08*SR))]
  source_seconds=len(clip)/SR;limit=f['slot']-.65;tempo=max(1,source_seconds/limit+.002)
  if tempo>1:
   data=run([FF,'-v','error','-f','f32le','-ar',SR,'-ac',1,'-i','pipe:0','-af',f'atempo={tempo:.9f}','-f','f32le','pipe:1'],input=clip.astype('<f4').tobytes(),stdout=subprocess.PIPE).stdout
   clip=np.frombuffer(data,dtype='<f4').astype(np.float64)
  assert len(clip)/SR<=limit+.02,'spoken words exceed shot'
  rms=float(np.sqrt(np.mean(clip**2)));clip*=min(.14/max(rms,1e-9),.8/max(np.max(np.abs(clip)),1e-9))
  start=i*f['slot']+.35;lo=round(start*SR);hi=lo+len(clip);voice[lo:hi]+=clip;gain[max(0,lo-int(.2*SR)):min(count,hi+int(.2*SR))]=.13
  segments.append({'shot':i+1,'text':text,'start':start,'duration':len(clip)/SR,'end':hi/SR,'tempo_for_fit':tempo})
 gain=np.clip(sosfiltfilt(butter(2,3,fs=SR,output='sos'),gain),.13,.30)
 rate,music=wavfile.read(BASE/(f['name']+'_music.wav'));assert rate==SR and music.shape==(count,2)
 mix=voice[:,None]+music.astype(np.float64)/32768*gain[:,None];master=min(1,10**(-1.5/20)/peak(mix));dest=OUT/(f['name']+'.mp4');wav=BASE/(f['name']+'_mix.wav')
 for attempt in range(3):
  wavfile.write(wav,SR,np.round(mix*master*32767).astype(np.int16))
  run([FF,'-v','error','-i',BASE/(f['name']+'_old.mp4'),'-i',wav,'-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','128k','-ar',SR,'-t',f['duration'],'-movflags','+faststart','-y',dest])
  decoded=audio(dest,2);tp=db(peak(decoded))
  if tp<=-.9:break
  master*=10**((-.97-tp)/20)
 assert tp<=-.9 and np.count_nonzero(np.abs(decoded)>=1)==0
 run([FF,'-v','error','-i',dest,'-f','null','-'])
 info=json.loads(capture([PROBE,'-v','error','-count_frames','-show_streams','-show_format','-of','json',dest]));v=next(x for x in info['streams'] if x['codec_type']=='video');a=next(x for x in info['streams'] if x['codec_type']=='audio')
 assert abs(float(info['format']['duration'])-f['duration'])<.05 and int(v['nb_read_frames'])==f['duration']*24
 unchanged=vhash(dest)==vhash(BASE/(f['name']+'_old.mp4'));assert unchanged
 spoken=sum(s['duration'] for s in segments)
 report={'status':'PASS','file':dest.name,'seconds':f['duration'],'rate':RATE,'previous_rate':'-38%','voice':VOICE,'pitch':PITCH,'video_bitstream_unchanged':unchanged,'full_decode':'PASS','all_words_fit':True,'previous_recorded_spoken_seconds':f['old_spoken'],'spoken_seconds':spoken,'effective_speed_multiplier':f['old_spoken']/spoken,'decoded_true_peak_dbfs':tp,'clipped_samples':0,'music':'Same original deterministic score; tempo unchanged; re-ducked under new voice','music_sha256':sha(BASE/(f['name']+'_music.wav')),'segments':segments,'bytes':dest.stat().st_size,'sha256':sha(dest),'human_listening_verified':False}
 print('DONE',f['name'],'speech',round(spoken,2),'speed',round(f['old_spoken']/spoken,3),flush=True);return report
if __name__=='__main__':
 cached=all((BASE/f"{f['name']}_{i+1:02}.mp3").is_file() and (BASE/f"{f['name']}_{i+1:02}.json").is_file() and json.loads((BASE/f"{f['name']}_{i+1:02}.json").read_text())=={'text':t,'voice':VOICE,'rate':RATE,'pitch':PITCH} for f in FILMS for i,t in enumerate(f['lines']))
 if not cached:asyncio.run(synthesize())
 reports=[build(f) for f in FILMS];(OUT/'Narration_Speed_Verification.json').write_text(json.dumps(reports,indent=2),encoding='utf-8');print('ALL_PASS',flush=True)
