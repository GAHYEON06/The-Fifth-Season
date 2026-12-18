import {Color} from 'three';

// Court machinery sets the time of day. Keep its values separate from the
// canopy and mist pass, so a stationary camera never compounds the tint.
export function valleyLight(sun,hemi,scene,rooms,tree){
 const day={color:sun.color.clone(),intensity:sun.intensity};
 const sky={color:hemi.color.clone()};
 const air={fog:scene.fog.clone()};
 const floor=hemi.groundColor.clone(),ambient=hemi.intensity;
 const centers=[{x:19,z:28},...rooms,tree];
 // Reflected light from the floor, distant haze, skylight, sun gain, mist gain.
 const samples=[
  [0x8b9d54,0xd4ece1,1.12,1.09,.93],
  [0x547e63,0x96cbb0,.88,.89,1.25],
  [0x948061,0xd7d5ad,1.12,1.06,.92],
  [0x835540,0xecac81,.91,1.05,1.16],
  [0x7296a5,0xa6d8f4,1.18,.96,1.12],
  [0x776786,0xbda8cc,.96,.93,1.06],
  [0xa38e57,0xffedb8,1.15,1.07,.9]
 ].map(([bounce,haze,...gains],i)=>({
  p:centers[i],bounce:new Color(bounce),haze:new Color(haze),gains
 }));
 const bounce=new Color(),haze=new Color();
 function render(state){
  sun.color.copy(day.color);sun.intensity=day.intensity;
  hemi.color.copy(sky.color);hemi.groundColor.copy(floor);hemi.intensity=ambient;
  scene.fog.color.copy(air.fog.color);scene.fog.density=air.fog.density;
  if(state.inCrypt||!state.position)return;
  bounce.setRGB(0,0,0);haze.setRGB(0,0,0);
  let total=0,fill=0,key=0,depth=0;
  for(const {p,bounce:tint,haze:mist,gains} of samples){
   const d2=(p.x-state.position.x)**2+(p.z-state.position.z)**2;
   const w=Math.exp(-d2/94);
   total+=w;
   bounce.lerp(tint,w/(total||1));haze.lerp(mist,w/(total||1));
   fill+=w*(gains[0]-1);key+=w*(gains[1]-1);depth+=w*(gains[2]-1);
  }
  // The baseline term feathers the light into the surrounding wilds.
  const cover=total/(total+.056);
  hemi.groundColor.lerp(bounce,.84*cover);
  hemi.intensity*=1+fill/(total+.056);
  sun.intensity*=1+key/(total+.056);
  scene.fog.color.lerp(haze,.48*cover);
  scene.fog.density*=1+depth/(total+.056);
 }
 return {day,sky,air,render};
}
