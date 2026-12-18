"""Run after voice.mjs and compose_music.py. Supply a scratch directory as argv[1]."""
from pathlib import Path
import sys,json,subprocess,hashlib
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter,sosfiltfilt,resample_poly
BASE=Path(sys.argv[1]).resolve()
SCRIPT=Path(__file__).resolve().parent
OUT=SCRIPT.parents[1]/"dist"/"assets"
FF="ffmpeg";PROBE="ffprobe";SR=48000
RATE=0.94;VOICE="Kokoro-82M v1.0 bm_george"
FILMS=[{'name':'opening','duration':60,'slot':5,'lines':json.loads((SCRIPT/'OpeningLines.json').read_text()),'old_spoken':42.5835625},{'name':'ending','duration':48,'slot':6,'lines':json.loads((SCRIPT/'EndingLines.json').read_text()),'old_spoken':30.47176}]
def run(args,**kw):return subprocess.run([str(x) for x in args],check=True,**kw)
def capture(args):return subprocess.check_output([str(x) for x in args])
def audio(path,channels=1):return np.frombuffer(capture([FF,'-v','error','-i',path,'-ar',SR,'-ac',channels,'-f','f32le','-']),dtype='<f4').reshape(-1,channels).astype(np.float64)
def vhash(path):return capture([FF,'-v','error','-i',path,'-map','0:v:0','-c','copy','-f','hash','-hash','sha256','-']).decode().strip()
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def db(v):return float(20*np.log10(max(v,1e-12)))
def peak(x):return float(np.max(np.abs(resample_poly(x,4,1,axis=0))))
# Keep the cuts intact. Vary the lead and pace across connected sentences.
CUES={
 'opening':[(.70,1.02),(.28,1.06),(.60,1.02),(.25,1.07),(.33,1.05),(.15,1.06),(.86,1.00),(.48,1.06),(.12,1.00),(.62,1.03),(.27,1.06),(.78,1.00)],
 'ending':[(.82,1.03),(.32,1.06),(.92,1.01),(.10,1.03),(.64,1.06),(.17,1.02),(.51,1.04),(.86,1.00)]
}
def build(f):
 print("BUILD",f["name"],flush=True)
 original=OUT/(f["name"]+".mp4")
 count=f['duration']*SR;voice=np.zeros(count);gain=np.full(count,.22);segments=[]
 for i,text in enumerate(f['lines']):
  print('DECODE',f['name'],i+1,flush=True)
  clip=audio(BASE/f"{f['name']}_{i+1:02}.wav")[:,0];active=np.flatnonzero(np.abs(clip)>.003)
  assert active.size,'empty speech'
  clip=clip[max(0,int(active[0]-.02*SR)):min(len(clip),int(active[-1]+.08*SR))]
  source_seconds=len(clip)/SR;lead,pace=CUES[f['name']][i];limit=f['slot']-lead-.35;tempo=max(pace,source_seconds/limit+.002)
  if tempo>1:
   data=run([FF,'-v','error','-f','f32le','-ar',SR,'-ac',1,'-i','pipe:0','-af',f'atempo={tempo:.9f}','-f','f32le','pipe:1'],input=clip.astype('<f4').tobytes(),stdout=subprocess.PIPE).stdout
   clip=np.frombuffer(data,dtype='<f4').astype(np.float64)
  assert len(clip)/SR<=limit+.02,'spoken words exceed shot'
  rms=float(np.sqrt(np.mean(clip**2)));clip*=min(.14/max(rms,1e-9),.8/max(np.max(np.abs(clip)),1e-9))
  start=i*f['slot']+lead;lo=round(start*SR);hi=lo+len(clip);voice[lo:hi]+=clip;gain[max(0,lo-int(.2*SR)):min(count,hi+int(.2*SR))]=.153
  segments.append({'shot':i+1,'text':text,'start':start,'duration':len(clip)/SR,'end':hi/SR,'tempo_for_fit':tempo})
 gain=np.clip(sosfiltfilt(butter(2,1.15,fs=SR,output='sos'),gain),.153,.22)
 rate,music=wavfile.read(BASE/(f['name']+'_music.wav'));assert rate==SR and music.shape==(count,2)
 mix=voice[:,None]+music.astype(np.float64)/32768*gain[:,None];master=min(1,10**(-1.5/20)/peak(mix));dest=BASE/(f['name']+'.mp4');wav=BASE/(f['name']+'_mix.wav')
 for attempt in range(3):
  wavfile.write(wav,SR,np.round(mix*master*32767).astype(np.int16))
  run([FF,'-v','error','-i',original,'-i',wav,'-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','128k','-ar',SR,'-t',f['duration'],'-movflags','+faststart','-y',dest])
  decoded=audio(dest,2);tp=db(peak(decoded))
  if tp<=-.9:break
  master*=10**((-.97-tp)/20)
 assert tp<=-.9 and np.count_nonzero(np.abs(decoded)>=1)==0
 run([FF,'-v','error','-i',dest,'-f','null','-'])
 info=json.loads(capture([PROBE,'-v','error','-count_frames','-show_streams','-show_format','-of','json',dest]));v=next(x for x in info['streams'] if x['codec_type']=='video');a=next(x for x in info['streams'] if x['codec_type']=='audio')
 assert abs(float(info['format']['duration'])-f['duration'])<.05 and int(v['nb_read_frames'])==f['duration']*24
 unchanged=vhash(dest)==vhash(original);assert unchanged
 spoken=sum(s['duration'] for s in segments)
 report={'status':'PASS','file':dest.name,'seconds':f['duration'],'rate':RATE,'voice':VOICE,'video_bitstream_unchanged':unchanged,'full_decode':'PASS','all_words_fit':True,'previous_recorded_spoken_seconds':f['old_spoken'],'spoken_seconds':spoken,'effective_speed_multiplier':f['old_spoken']/spoken,'decoded_true_peak_dbfs':tp,'clipped_samples':0,'music':'Same original deterministic score; tempo unchanged; re-ducked under new voice','music_sha256':sha(BASE/(f['name']+'_music.wav')),'segments':segments,'bytes':dest.stat().st_size,'sha256':sha(dest),'human_listening_verified':False}
 print('DONE',f['name'],'speech',round(spoken,2),'speed',round(f['old_spoken']/spoken,3),flush=True);return report
if __name__=='__main__':
 reports=[build(f) for f in FILMS]
 (BASE/'verification.json').write_text(json.dumps(reports,indent=2),encoding='utf-8')
 import shutil
 for report in reports:shutil.copyfile(BASE/report['file'],OUT/report['file'])
