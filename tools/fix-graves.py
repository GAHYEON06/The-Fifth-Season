from pathlib import Path
p=Path('work/web/src/app.js');s=p.read_text(encoding='utf-8').replace("scene.traverse(o=>{if(o.userData.grave)o.visible=false;});","graveCount=-1;");p.write_text(s,encoding='utf-8')
