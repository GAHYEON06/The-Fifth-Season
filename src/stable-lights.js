import {PointLight,Vector3} from 'three';

// Three includes the count of visible lights in every lit material's program.
// Keep that count constant even when the hatch opens or the tree sprouts.
// Reflection-only layers continue to use the original lights.
export function stableLights(scene,capacity=5){
 const candidates=[],active=[];
 scene.traverse(o=>{
  if(!o.isPointLight||!o.layers.isEnabled(0)||o.castShadow)return;
  o.layers.disable(0);
  candidates.push({light:o,position:new Vector3(),score:0});
 });
 const slots=Array.from({length:capacity},()=>{
  const light=new PointLight(0xffffff,0,1);
  light.name='Local illumination';scene.add(light);return light;
 });
 return camera=>{
  active.length=0;
  for(const c of candidates){
   const l=c.light;
   if(!l.intensity)continue;
   let node=l;
   while(node&&node.visible&&node!==scene)node=node.parent;
   if(node!==scene)continue;
   l.getWorldPosition(c.position);
   const d=c.position.distanceTo(camera.position);
   // Only the cistern can exceed the budget. Prefer lights close enough
   // to illuminate the visible stone, especially the hand-held lantern.
   c.score=l.parent===camera?Infinity:l.intensity/(1+Math.max(0,d-l.distance)**2);
   active.push(c);
  }
  if(active.length>capacity)active.sort((a,b)=>b.score-a.score);
  for(let i=0;i<slots.length;i++){
   const out=slots[i],c=active[i];
   if(!c){out.intensity=0;continue}
   const l=c.light;
   out.position.copy(c.position);out.color.copy(l.color);
   out.intensity=l.intensity;out.distance=l.distance;out.decay=l.decay;
  }
 };
}
