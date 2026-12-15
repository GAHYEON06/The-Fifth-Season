import {rescuedLights} from './core.js';

// The player taps against the last rendered position, even on a slow GPU.
export function createFireflyRush(feedback,toast,save){
 const button=document.getElementById('rush-call');
 const panel=document.getElementById('rush-game');
 const mote=document.getElementById('rush-mote');
 const zone=document.getElementById('rush-zone');
 const score=document.getElementById('rush-score');
 const delay=[1.95,1.65,1.4];
 const centres=[.46,.62,.39];
 let retry=0,running=false,hits=0,elapsed=0,position=0,width=0;
 function reset(){
  retry=0;
  running=false;
  panel.hidden=true;
  hits=0;
  elapsed=0;
 }
 function startPass(state){
  elapsed=0;
  width=.23+rescuedLights(state)*.014;
  zone.style.left=(centres[hits]-width/2)*100+'%';
  zone.style.width=width*100+'%';
  score.textContent='◆'.repeat(hits)+'◇'.repeat(3-hits);
  draw();
 }
 function draw(){
  position=elapsed/delay[hits];
  if(hits===1)position=1-position;
  mote.style.left=position*100+'%';
  panel.classList.toggle('aligned',Math.abs(position-centres[hits])<=width/2);
 }
 function finish(state){
  const caught=hits;
  reset();
  if(!caught){
   button.textContent='Q · Try again';
   retry=2;
   return;
  }
  const charge=Math.min(180-state.battery,caught*12);
  state.battery+=charge;
  state.rushSeconds=4*caught+rescuedLights(state);
  const label=caught===3?'Perfect flight!':caught===2?'Double catch!':'Light caught!';
  toast(label+'  Shift · Faster sprint for '+state.rushSeconds+'s'+(charge>=1?'  ·  +'+Math.floor(charge)+'s charge':''),4);
  save();
 }
 function tap(state){
  if(state.completed||state.rushSeconds>0)return;
  if(!running){
   running=true;
   panel.hidden=false;
   startPass(state);
   return;
  }
  if(Math.abs(position-centres[hits])>width/2)return finish(state);
  hits++;
  feedback.fireflyNote(hits);
  if(hits===3)finish(state);
  else startPass(state);
 }
 function tick(state,dt){
  if(running){
   elapsed+=dt;
   if(elapsed>=delay[hits])finish(state);
   else draw();
  }
  retry=Math.max(0,retry-dt);
  const label=state.rushSeconds>0?'Shift · Rush '+Math.ceil(state.rushSeconds)+'s':running?'Q · Catch light':retry>0?'Q · Try again':'Q · Firefly rush';
  if(button.textContent!==label)button.textContent=label;
 }
 return {tap,tick,reset};
}
