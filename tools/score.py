"""Original looping scores and field textures, generated offline. Run from the game root."""
import numpy as np, subprocess
from scipy.signal import butter,sosfilt
from pathlib import Path
sr=24000
rng=np.random.default_rng(107)
# root, seconds per beat, melody, partials, decay, wind band
cues=[
(62,.75,[0,7,14,12,9,7,4,2],[1,.32,.19,.05],1.6,(460,2600)),
(65,1,[4,9,12,14,16,12,7,2],[1,.18,.3,.09],2.4,(300,1600)),
(57,.625,[0,7,12,7,10,14,7,3],[1,.55,.22,.11],.78,(130,3800)),
(55,1.125,[12,10,7,5,3,2,0,7],[1,.49,.38,.11],2.7,(135,560)),
(62,1.25,[19,14,10,7,0,5,14,12],[1,.08,.21,.1],3.1,(610,3400)),
(60,.875,[0,4,7,11,14,19,16,12],[1,.16,.37,.1],2.5,(240,970)),
(62,1,[0,7,14,12,16,19,21,14],[1,.45,.13,.06],3.7,(380,2000)),
(50,1.25,[0,12,7,15,14,7,5,2],[1,.08,.26,.04],3.6,(100,640))]
for k,(root,beat,notes,harm,decay,wind) in enumerate(cues):
 n=round(64*beat*sr)
 mix=np.zeros(n)
 def put(start,x):
  a=int(start*sr)%n;l=min(n-a,len(x))
  mix[a:a+l]+=x[:l];mix[:len(x)-l]+=x[l:]
 def note(start,midi,gain,life,soft=False):
  t=np.arange(int(sr*life*3.4))/sr
  p=2*np.pi*440*2**((midi-69)/12)*t+.025*np.sin(t*21)
  env=np.exp(-t/life)*(1-np.exp(-t/(.43 if soft else .024)))*np.minimum(1,(t[-1]-t)*8)
  x=sum(a*np.sin(p*i+(i-1)*.28*t)*np.exp(-t*(i-1)*1.1) for i,a in enumerate(harm,1))
  put(start,env*x*gain);put(start+.46,env*x*gain*.15)
 for bar,base in enumerate([0,-5,-3 if k in (2,3,4,7) else -8,-5,0,-5,-7,0]):
  start=bar*beat*8
  for j in [0,7,12]:note(start,root+base-24+j,.28,beat*3.4,True)
  for j in [0,1,2,3,4,6] if k in (2,5) else [0,2,3,5,7]:
   note(start+j*beat,root+notes[(j+bar*2)%8]+(12 if k in (1,4) else 0),.29 if j%2 else .48,decay)
 # Wind and brook, with distinct bird, gear, branch, crystal and droplet events.
 noise=sosfilt(butter(2,wind,fs=sr,btype='band',output='sos'),rng.normal(size=n))
 time=np.arange(n)/sr
 mix+=noise/noise.std()*(.022 if k!=2 else .048)*(.7+.27*np.sin(2*np.pi*time*5*sr/n))
 for j in range(64 if k==2 else 18):
  t=np.arange(sr//2)/sr
  f=rng.uniform(.87,1.18)
  if k in (0,1,6):
   x=.095*np.sin(6.283*f*((1700+155*k)*t+340*t*t+4*np.sin(29*t)))*np.sin(np.pi*t*2)**6
  elif k in (2,3):
   x=.18*np.exp(-t*22)*(np.sin(610*t*f)+rng.normal(size=len(t))*.5)
  else:
   x=.16*np.exp(-t*11)*np.sin(6.283*f*((740 if k==7 else 1270)*t-39*np.exp(-t*30)))
  put(j*beat if k==2 else rng.uniform(0,n/sr),x*np.minimum(1,t*300))
 mix*=.138/max(.001,mix.std())
 for i in range(2):
  mix[:480]*=np.linspace(0,1,480);mix[-480:]*=np.linspace(1,0,480)
 subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(sr),'-ac','1','-i','pipe:','-b:a','64k',f'assets/court-{k}.mp3'],input=np.tanh(mix).astype('float32').tobytes(),check=True)
 print(k,n/sr)
