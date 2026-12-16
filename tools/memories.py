from pathlib import Path
import subprocess
cuts=[0,8.2,16.75,23.84,34.1,41.8,49.12,60]
for i,(a,b) in enumerate(zip(cuts,cuts[1:])):
 subprocess.run(['ffmpeg','-loglevel','error','-y','-ss',str(a),'-i','dist/assets/opening.mp4','-t',str(b-a),'-vf',f'fade=t=in:d=0.15,fade=t=out:st={b-a-.18}:d=0.17','-af',f'afade=t=in:d=0.13,afade=t=out:st={b-a-.15}:d=0.14','-c:v','libx264','-threads','3','-preset','veryfast','-crf','20','-c:a','aac','-b:a','160k','-movflags','+faststart',f'assets/memory-{i}.mp4'],check=True)
