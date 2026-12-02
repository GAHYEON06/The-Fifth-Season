// A single, reusable player. No network music service or repeating oscillator drone.
export function createForestMusic(){
 const audio=new Audio('assets/forest-music.mp3?v=20261202-music');
 audio.loop=true;audio.preload='none';audio.volume=0;
 let unlocked=false,target=0,frame=0,last=0,failed=false;
 function fade(now){const dt=Math.max(0,Math.min(1,(now-last)/1000||.016));last=now;audio.volume=Math.max(0,Math.min(1,audio.volume+(target-audio.volume)*(1-Math.exp(-dt/ .45))));if(Math.abs(target-audio.volume)>.001)frame=requestAnimationFrame(fade);else{audio.volume=target;frame=0;}}
 function setVolume(v){target=Math.max(0,Math.min(1,v));if(!frame){last=performance.now();frame=requestAnimationFrame(fade);}}
 function unlock(){unlocked=true;if(!document.hidden&&audio.paused)audio.play().then(()=>failed=false).catch(()=>failed=true);}
 function sync({enabled,volume,playing,modal,hidden}){
  audio.muted=!enabled||!playing||hidden;
  const next=enabled&&playing&&!hidden?volume*(modal?.22:1):0;
  if(next!==target)setVolume(next);
  if(hidden){audio.pause();audio.volume=0;}else if(unlocked&&next>0&&audio.paused)unlock();
 }
 return {unlock,sync,seekForTest(t){audio.currentTime=t;},status:()=>({paused:audio.paused,muted:audio.muted,time:audio.currentTime,duration:audio.duration,volume:audio.volume,target,loop:audio.loop,ready:audio.readyState,failed,source:audio.currentSrc})};
}
