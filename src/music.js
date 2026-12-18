// Two short-lived decks keep the soundtrack local and independent of frame rate.
export function createForestMusic(){
 let unlocked=false,current=0,target=0,frame=0,last=0;
 const decks=new Map();
 function deck(id){
  if(!decks.has(id)){
   const audio=new Audio('assets/court-'+id+'.mp3');
   audio.loop=true;audio.preload='none';audio.volume=0;
   decks.set(id,{audio,failed:false,pending:false});
  }
  return decks.get(id);
 }
 function play(d){
  if(!unlocked||document.hidden||!d.audio.paused||d.pending||d.failed)return;
  d.pending=true;
  d.audio.play().catch(()=>d.failed=true).finally(()=>d.pending=false);
 }
 function unlock(){unlocked=true;const d=deck(current);d.failed=false;play(d);}
 function fade(now){
  const dt=Math.min(.2,Math.max(.001,(now-last)/1000));last=now;frame=0;
  for(const [id,{audio}] of decks){
   const goal=id===current?target:0;
   audio.volume+=(goal-audio.volume)*(1-Math.exp(-dt/.53));
   if(Math.abs(goal-audio.volume)<.002){
    audio.volume=goal;
    if(!goal){audio.pause();if(id!==current)decks.delete(id);}
   }else if(!frame)frame=requestAnimationFrame(fade);
  }
 }
 function sync({enabled,volume,playing,modal,hidden,state}){
  const id=state?.inCrypt?7:(state?.chapter??0);
  const next=enabled&&playing&&!hidden?volume*(modal?.22:1):0;
  const change=current!==id||target!==next;
  current=id;target=next;
  const d=deck(id);
  for(const {audio} of decks.values()){
   if(audio.muted!==!next)audio.muted=!next;
   if(!next&&!audio.paused)audio.pause();
  }
  if(next)play(d);
  if(change&&!frame){last=performance.now();frame=requestAnimationFrame(fade);}
 }
 return {unlock,sync,seekForTest(t){deck(current).audio.currentTime=t;},status(){
  const {audio,failed}=deck(current);
  return {cue:current,paused:audio.paused,muted:audio.muted,time:audio.currentTime,duration:audio.duration,volume:audio.volume,target,loop:true,ready:audio.readyState,failed,source:audio.currentSrc};
 }};
}
