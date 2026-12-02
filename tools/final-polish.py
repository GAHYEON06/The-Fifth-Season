from pathlib import Path
p=Path('work/web/src/app.js');s=p.read_text(encoding='utf-8').replace('ambientGain=.035;','ambientGain=.035,lastAmbientVolume=-1;')
s=s.replace("if(ambientVolume)ambientVolume.gain.setTargetAtTime(settings.sound&&screen==='playing'&&!modalType?ambientGain:0,ambient.currentTime,.4);", "if(ambientVolume){const value=settings.sound&&screen==='playing'&&!modalType?ambientGain:0;if(value!==lastAmbientVolume){ambientVolume.gain.setTargetAtTime(value,ambient.currentTime,.4);lastAmbientVolume=value;}}")
s=s.replace("renderer.setPixelRatio(scale);", "const limit=settings.quality==='high'?Infinity:settings.quality==='low'?800*500:1280*800;renderer.setPixelRatio(Math.min(scale,Math.sqrt(limit/(innerWidth*innerHeight))));")
s=s.replace("$('game').requestPointerLock?.()?.catch?.(()=>toast('Hold and drag on the forest, or use arrow keys to look.'));", "try{$('game').requestPointerLock?.()?.catch?.(()=>toast('Hold and drag on the forest, or use arrow keys to look.'));}catch{toast('Hold and drag on the forest, or use arrow keys to look.');}")
p.write_text(s,encoding='utf-8')
p=Path('work/web/src/index.html');p.write_text(p.read_text(encoding='utf-8').replace('A GAME BY KELLY','A GAME BY kelly'),encoding='utf-8')
