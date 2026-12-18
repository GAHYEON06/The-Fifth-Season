/**
 * Quiet, original procedural game Foley. Importing or creating this object is silent.
 * Call unlock() from a click/key gesture; sync(false) immediately silences everything.
 * sync(true) never creates/resumes an AudioContext: call unlock() in that gesture too.
 * step(dt, 'soil'|'stone'|'ice'|'wood', actuallyMoved) accepts actual displacement,
 * not a held movement key. Paused/menu callers should pass actuallyMoved=false.
 * season(index?) and lantern(on) are one-shots. No music, wind loop or DOM is added.
 */
export function createGameFeedback(){
 let ctx=null,master=null,noise=null,enabled=true,unlocked=false,gait=0,foot=0;
 const voices=new Set();
 const counts={footsteps:0,soilSteps:0,stoneSteps:0,seasonSounds:0,lanternSounds:0,mechanismSounds:0,unlockAttempts:0};
 const usable=()=>enabled&&unlocked&&ctx?.state==='running'&&!!master;
 const quietPromise=value=>{if(value?.catch)value.catch(()=>{});};

 function clearVoices(){
  for(const voice of [...voices]){try{voice.source.stop();}catch{}for(const n of voice.nodes)try{n.disconnect();}catch{}voices.delete(voice);}
 }
 function finish(source,nodes){
  const voice={source,nodes};voices.add(voice);
  source.onended=()=>{for(const n of nodes)try{n.disconnect();}catch{}voices.delete(voice);};
 }
 async function unlock(){
  counts.unlockAttempts++;
  if(!enabled)return false;
  try{
   if(!ctx){
    const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;
    if(!Audio)return false;
    ctx=new Audio();master=ctx.createGain();master.gain.value=.34;master.connect(ctx.destination);
    noise=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.16),ctx.sampleRate);
    const channel=noise.getChannelData(0);let seed=45821;
    for(let i=0;i<channel.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;channel[i]=(seed/4294967296*2-1)*(1-i/channel.length);}
   }
   if(ctx.state==='suspended')await ctx.resume();
   unlocked=ctx.state==='running';
   if(enabled&&unlocked)master.gain.setValueAtTime(.34,ctx.currentTime);
   return enabled&&unlocked;
  }catch{return false;}
 }
 function sync(on){
  if(enabled===!!on)return;
  enabled=!!on;gait=0;
  if(!ctx||!master)return;
  try{
   master.gain.cancelScheduledValues(ctx.currentTime);
   master.gain.setValueAtTime(enabled?.34:0,ctx.currentTime);
   if(!enabled){clearVoices();quietPromise(ctx.suspend());}
  }catch{}
 }
 function texture({duration=.1,level=.08,frequency=850,pan=0,type='lowpass'}={}){
  if(!usable()||voices.size>=12)return false;
  try{
   const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
   source.buffer=noise;source.loop=duration>.16;filter.type=type;filter.frequency.value=frequency;filter.Q.value=.45;
   const now=ctx.currentTime;gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(level,now+.008);gain.gain.exponentialRampToValueAtTime(.0001,now+duration);
   source.connect(filter);filter.connect(gain);const nodes=[source,filter,gain];
   if(ctx.createStereoPanner){const panner=ctx.createStereoPanner();panner.pan.value=pan;gain.connect(panner);panner.connect(master);nodes.push(panner);}else gain.connect(master);
   finish(source,nodes);source.start(now);source.stop(now+duration+.01);return true;
  }catch{return false;}
 }
 function tone(frequency,level,duration,delay=0,wave='sine',pan=0,limit=12){
  if(!usable()||voices.size>=limit)return false;
  try{
   const source=ctx.createOscillator(),gain=ctx.createGain();source.type=wave;source.frequency.value=frequency;
   const now=ctx.currentTime+delay;gain.gain.setValueAtTime(0,ctx.currentTime);gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(level,now+.012);gain.gain.exponentialRampToValueAtTime(.0001,now+duration);
   source.connect(gain);
   const nodes=[source,gain];
   if(pan && ctx.createStereoPanner){
    const panner=ctx.createStereoPanner();panner.pan.value=pan;gain.connect(panner);panner.connect(master);nodes.push(panner);
   }else gain.connect(master);
   finish(source,nodes);source.start(now);source.stop(now+duration+.01);return true;
  }catch{return false;}
 }
 function step(dt,surface='soil',actuallyMoved=false){
  if(!actuallyMoved||!usable()){gait=0;return false;}
  gait+=Math.min(.1,Math.max(0,Number.isFinite(dt)?dt:0));
  if(gait<.45)return false;gait%=.45;
  const stone=surface==='stone'||surface==='ice',wood=surface==='wood';
  const played=texture({duration:stone?.065:wood?.085:.13,level:stone?.075:.11,frequency:stone?1650:wood?580:760,pan:foot%2===0?-.13:.13});
  if(played){counts.footsteps++;counts[stone?'stoneSteps':'soilSteps']++;foot++;if(surface==='ice'){tone(910,.018,.12);tone(1370,.008,.075,.035);}else if(stone)tone(380,.012,.055);}
  return played;
 }
 function season(index=0){
  if(!usable())return false;
  const n=Number.isInteger(index)?((index%4)+4)%4:0;
  // A brush of cloth and one tiny, damped glass note, well below narration.
  const played=texture({duration:.13,level:.035,frequency:1050+n*180});
  if(played){tone([660,740,587,784][n],.022,.23);tone([990,1110,880,1176][n],.008,.17,.035);counts.seasonSounds++;}
  return played;
 }
 function lantern(on){
  if(!usable())return false;
  const played=texture({duration:.045,level:.07,frequency:1450});
  if(played){tone(on?420:310,.014,.065);counts.lanternSounds++;}return played;
 }
 // Short calls leave silence between landmarks so the score and letters stay audible.
 let landmarkClock=2;
 function landmark(dt, distance, pan, underground, ringing){
  if(!usable())return;
  landmarkClock-=dt;
  if(landmarkClock>0)return;
  landmarkClock=underground?4.8:6.5;
  if(underground){
   tone(783,.035,.16);
   tone(782,.012,.32,.22);
   return;
  }
  const strength=Math.max(0,1-distance/15);
  if(!strength)return;
  const pitch=ringing?523.25:1174.66;
  tone(pitch,.055*strength,.6,0,'sine',pan);
  tone(pitch*1.5,.033*strength,.46,.21,'sine',pan);
 }
 function status(){return {...counts,enabled,unlocked,contextState:ctx?.state??'uninitialized',activeVoices:voices.size,gaitSeconds:gait};}
 function mechanism(){if(!usable())return false;counts.mechanismSounds++;texture({duration:.65,level:.10,frequency:210,type:'lowpass'});texture({duration:.48,level:.024,frequency:1100,type:'bandpass'});return true;}
 function waterRelease(){
  if(!mechanism())return false;
  // The opening valve loosens before the water spills over the stone lip.
  texture({duration:1.25,level:.09,frequency:1850,type:'bandpass',pan:-.22});
  for(const [delay,frequency] of [[.24,710],[.44,530],[.76,840]]){
   tone(frequency,.024,.12,delay);
  }
  // The courtyard winch catches, then its iron counterweight settles overhead.
  for(const delay of [.5,.66,.81]){
   tone(156,.018,.075,delay,'triangle');
  }
  tone(74,.045,.38,1.05);
  return true;
 }
 function gardenBell(){
  if(!usable())return false;
  // The high strike fades first, leaving the lower bronze partials in the grove.
  texture({duration:.055,level:.07,frequency:2100,type:'bandpass'});
  for(const [frequency,level,decay] of [[220,.14,3.1],[443,.075,2.5],[583,.052,1.9],[897,.034,1.3],[1313,.016,.62]]){
   tone(frequency,level,decay);
  }
  counts.bellStrikes=(counts.bellStrikes||0)+1;
  return true;
 }
 // The loose pin strikes twice as pressure builds, then once as the pipe settles.
 function pipeKnock(start, level){
  for(const delay of [0,.19,.74]){
   tone(246,level,.14,start+delay,'triangle');
   tone(817,level*.27,.085,start+delay);
  }
 }
 function ruinMovement(chapter,complete){
  if(!usable())return;
  // The response comes from the material that moved. Keep the longest decay for the archive.
  if(chapter===1){
   texture({duration:.42,level:.072,frequency:620});
   tone(111,.022,.18,.19,'triangle');
  }else if(chapter===2){
   texture({duration:complete?.84:.34,level:.065,frequency:1570,type:'bandpass'});
   tone(730,.016,.12,.24);
  }else if(chapter===3){
   texture({duration:.16,level:.075,frequency:2050});
   tone(complete?158:232,.038,.22,.12,'triangle');
  }else if(chapter===4){
   tone(1100,.026,.17);tone(1510,.009,.12,.06);
   if(complete){texture({duration:.72,level:.077,frequency:490});pipeKnock(.23,.048);}
  }else if(chapter===5){
   tone(392,.034,.47);
   if(complete){tone(494,.028,.65,.19);tone(587,.023,.97,.37);}
  }
 }
 function heartwoodGrowth(){
  if(!usable())return false;
  texture({duration:1.15,level:.075,frequency:530,type:'bandpass'});
  tone(196,.045,1.5,.05);
  tone(294,.033,1.25,.31);
  tone(392,.023,1.65,.64);
  pipeKnock(1.15,.033);
  return true;
 }
 function pipeCall(){if(usable())pipeKnock(.12,.075);}
 function knockBack(){
  if(!usable())return;
  for(const delay of [0,.21,.72]) tone(154,.083,.105,delay,'triangle');
 }
 // A quieter answer from across the water, then the seed motif in a higher register.
 function keeperReply(volume){
  if(!usable())return;
  pipeKnock(2.32,.053);
  // Scheduled notes count as voices even before they start. Reserve these slots only for the coda.
  if(!volume)return;
  for(const [t,n] of [[3.16,330],[3.62,494],[4.43,660],[5.34,587.33],[6.17,494],[6.69,659.26]]){
   tone(n,.071*volume,1.85,t,'sine',.22,32);
   tone(n/2,.032*volume,2.04,t+.045,'sine',-.2,32);
  }
 }
 function seedRelease(){
  if(!usable())return;
  texture({duration:.24,level:.085,frequency:2560,type:'highpass'});
  tone(660,.029,.38,.14,'sine',-.25);
  tone(988,.021,.48,.29,'sine',.30);
 }
 function fireflyNote(hit){
  if(!usable())return;
  tone([0,523,659,784][hit],.045,.46,.01);
  if(hit===3)tone(1046,.035,.72,.14);
 }
 return {fireflyNote,seedRelease,pipeCall,knockBack,keeperReply,unlock,sync,step,season,lantern,landmark,mechanism,waterRelease,gardenBell,ruinMovement,heartwoodGrowth,status};
}
