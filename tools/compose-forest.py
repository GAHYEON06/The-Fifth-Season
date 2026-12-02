"""Original score: Where the Seasons Rest. No samples or external music model.
Requires NumPy and ffmpeg. 64 BPM, D major/B minor, 32 bars, 120 s circular loop.
"""
from pathlib import Path
import numpy as np
import wave, subprocess, hashlib, json
SR=32000
B=60/64
DURATION=128*B
N=round(DURATION*SR)
rng=np.random.default_rng(5015)
mix=np.zeros((N,2),np.float64)
def note(midi,start,duration,amp,pan=0,kind='felt'):
    t=np.arange(round(duration*SR))/SR
    f=440*2**((midi-69)/12)
    if kind=='pad':
        env=np.sin(np.pi*np.minimum(t/duration,1))**1.8
        v=(np.sin(2*np.pi*f*t)+.22*np.sin(2*np.pi*f*1.0018*t)+.09*np.sin(2*np.pi*f*2*t))*env
    else:
        env=(1-np.exp(-t/.018))*np.exp(-t/(1.4 if kind=='felt' else 2.7))
        env*=np.minimum(1,(duration-t)/.22)
        v=(np.sin(2*np.pi*f*t)+.19*np.sin(2*np.pi*f*2*t)*np.exp(-t/1.2)+.045*np.sin(2*np.pi*f*3*t))*env
    idx=(round(start*SR)+np.arange(len(t)))%N
    v*=amp
    for ch,g in enumerate([np.sqrt((1-pan)/2),np.sqrt((1+pan)/2)]):
        np.add.at(mix[:,ch],idx,v*g)
# Dmaj9, Aadd9, Bm7, Gmaj7, D/F#, Em7, Gadd9, Asus resolving at loop.
chords=[[50,57,61,66,69],[45,57,59,64,69],[47,54,57,62,66],[43,55,59,62,66],
        [42,54,57,62,66],[40,52,55,59,62],[43,55,57,62,67],[45,57,62,64,69]]
melody=[[78,76,73,69],[76,73,None,71],[74,73,69,66],[71,74,None,78],
        [78,None,76,73],[74,71,69,None],[71,74,76,74],[73,71,None,69]]
for bar in range(32):
    chord=chords[bar%8];at=bar*4*B
    for i,m in enumerate(chord):note(m,at,5.2*B,.017 if i else .023,(i-2)*.18,'pad')
    note(chord[0],at,4.5,.047,-.12)
    for j in range(4):
        m=chord[1+(j+(bar//8))%4]+12
        note(m,at+(j+.35)*B,4,.028,(-1 if j%2 else 1)*.34)
    # Breathing phrases leave deliberate silence between the melody notes.
    for j,m in enumerate(melody[bar%8]):
        if m is not None and not (bar//8==1 and j%2):
            note(m,at+(j+.12)*B,5,.046 if bar//8!=2 else .037,.08,'bell')
# Circular room echoes carry the tail across the exact loop boundary.
dry=mix.copy()
for delay,gain in [(.19,.17),(.37,.13),(.61,.10),(1.03,.075),(1.61,.045),(2.43,.025)]:
    mix+=np.roll(dry,round(delay*SR),axis=0)[:,::-1]*gain
mix=np.tanh(mix*1.1)
mix*=.62/max(np.max(np.abs(mix)),1e-8)
root=Path(__file__).resolve().parents[1]
dest=root/'dist/assets/forest-music.mp3';dest.parent.mkdir(parents=True,exist_ok=True)
wav=root/'forest-music-render.wav'
with wave.open(str(wav),'wb') as f:
    f.setnchannels(2);f.setsampwidth(2);f.setframerate(SR);f.writeframes((mix*32767).astype('<i2').tobytes())
subprocess.run(['ffmpeg','-v','error','-y','-i',str(wav),'-c:a','libmp3lame','-b:a','128k','-metadata','title=Where the Seasons Rest','-metadata','artist=kelly','-metadata','comment=Original procedural composition assisted by Codex; no external samples',str(dest)],check=True)
wav.unlink()
manifest={'title':'Where the Seasons Rest','creator':'kelly','composition_assistance':'OpenAI Codex','render_tools':['Python','NumPy','FFmpeg/libmp3lame'],'external_samples':False,'paid_generation':False,'duration_seconds':DURATION,'bpm':64,'bars':32,'format':'stereo MP3 128 kbps','sha256':hashlib.sha256(dest.read_bytes()).hexdigest(),'loop':'Circular note tails and room delays; HTMLAudio loop playback; compressed boundary is browser-dependent.'}
(root/'Verification').mkdir(exist_ok=True)
(root/'Verification/Forest_Music_Manifest.json').write_text(json.dumps(manifest,indent=2),encoding='utf-8')
print(json.dumps(manifest))
