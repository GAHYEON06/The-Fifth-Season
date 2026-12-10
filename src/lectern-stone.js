import * as THREE from 'three';

// A mason could dress the bearing faces flat and leave the broken arrises intact.
// The upper bed is level so the journal and the keeper's objects sit on the stone.
export function lecternStone(width, depth, height, seed, cap=false){
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const w=width/2,d=depth/2;
 const corner=()=>Math.min(w,d)*(.15+.27*random());
 const plan=[[-w+corner(),-d],[-w*.13,-d], [w-corner(),-d],[w,-d+corner()],
  [w,d-corner()],[w-corner(),d],[w*.18,d],[-w+corner(),d],[-w,d-corner()],[-w,-d+corner()]];
 const rings=[],levels=[0,.16,.81,1];
 const strata=plan.map(()=>random());
 for(let j=0;j<levels.length;j++){
  rings.push(plan.map(([x,z],i)=>{
   const cut=(j===3?.065:j===0?.09:.015)*(.25+strata[i]);
   const y=levels[j]*height+((j===1||j===2)?(random()-.5)*height*.11:0);
   return new THREE.Vector3(x*(1-cut),y,z*(1-cut));
  }));
 }
 const positions=[],uv=[],tints=[];
 function tri(a,b,c,shade,top=false){
  const normal=new THREE.Vector3().crossVectors(b.clone().sub(a),c.clone().sub(a));
  const useZ=Math.abs(normal.x)>Math.abs(normal.z);
  for(const p of [a,b,c]){
   positions.push(p.x,p.y,p.z);
   uv.push((top?p.x:useZ?p.z:p.x)*1.8,(top?p.z:p.y)*1.8);
   const damp=THREE.MathUtils.clamp(p.y/height,0,1),v=shade*(.78+.22*damp);
   tints.push(v*(.93+.07*damp),v,v*(.89+.11*damp));
  }
 }
 for(let i=0;i<plan.length;i++){
  const n=(i+1)%plan.length;
  for(let j=0;j<3;j++){
   const a=rings[j][i],b=rings[j][n],c=rings[j+1][n],e=rings[j+1][i];
   const tone=(cap?.99:.91)*(.91+.11*random());
   tri(a,e,b,tone);tri(e,c,b,tone);
  }
  tri(new THREE.Vector3(0,height,0),rings[3][n],rings[3][i],.98,true);
 }
 const geo=new THREE.BufferGeometry();
 geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
 geo.setAttribute('color',new THREE.Float32BufferAttribute(tints,3));
 geo.computeVertexNormals();
 return geo;
}
