import {MathUtils} from 'three';

// Follow the open aisle between the root dial and the sapling beds. The
// meadow opens one metre every .56 s, with a short lead for the petals.
export function meadowShot(camera,tree,time,quiet,ground){
 const {sin,cos}=Math,{smootherstep:ease,lerp}=MathUtils;
 const lift=quiet?0:ease(time,4.25,8.82);
 const lean=ease(time,0,1.35);
 // Slip between Summer and Autumn until the lens has cleared their shoots.
 const angle=-.43-.20*ease(time,1.35,2.85)-.23*lift;
 const ramp=t=>t<=0?0:t<1?t*t*.5:t-.5;
 const radial=1.62+(ramp(time-.735)-ramp(time-5.31))/.56;
 const focus=lerp(radial,0,lift);
 const eye=lerp(radial+1.26+.83*(1-lean),11.1,lift);
 const eyeX=tree.x+eye*sin(angle),eyeZ=tree.z+eye*cos(angle);
 const tx=tree.x+focus*sin(angle),tz=tree.z+focus*cos(angle);
 if(quiet){
  camera.position.set(tree.x-5.1,3.7,tree.z+6.6);
  camera.lookAt(tree.x-1,1.55,tree.z+1.2);
  return;
 }
 camera.position.set(eyeX,lerp(ground(eyeX,eyeZ)+1.37-.51*lean,8.54,lift),eyeZ);
 camera.lookAt(tx,lerp(ground(tx,tz)+.32+.18*(1-lean),4.55,lift),tz);
}
