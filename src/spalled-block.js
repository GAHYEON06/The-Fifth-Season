import * as THREE from 'three';

// A spall runs out through the upper arris. Columns straddle the split so
// its undercut mouth and two uneven fracture planes survive at arm's length.
const patterns = [
 {x:-.16, lean:.24, bend:.043, depth:.22, spread:.14, toe:-.32},
 {x:.21, lean:-.30, bend:.058, depth:.27, spread:.18, toe:-.21},
 {x:.04, lean:.36, bend:-.064, depth:.24, spread:.12, toe:-.38},
 {x:-.26, lean:-.14, bend:-.045, depth:.29, spread:.15, toe:-.18}
];
const clamp=THREE.MathUtils.clamp;
function splitCentre(p,y){
 return p.x + p.lean*(y-.27) + p.bend*Math.sin(9*y+1);
}
function splitDepth(p,relative,y){
 const t=clamp((y-p.toe)/(.5-p.toe),0,1);
 const width=p.spread*(.26+.74*t);
 return p.depth*Math.min(1,t*2.3)*Math.max(0,1-Math.abs(relative)/width);
}
export function spalledBlock(variant){
 const p=patterns[variant], mesh=new THREE.BoxGeometry(1,1,1,10,8,6);
 const pos=mesh.attributes.position,groups=new Map();
 const across=[-.50,-.44,-.30,-.19,-.075,0,.065,.17,.29,.445,.50];
 const height=[-.5,-.435,-.31,-.14,.08,.22,.335,.435,.5];
 const through=[-.5,-.415,-.20,.085,.32,.44,.5];
 const point=new THREE.Vector3(),core=new THREE.Vector3(),n=new THREE.Vector3();
 for(let i=0;i<pos.count;i++){
  const ix=Math.round((pos.getX(i)+.5)*10),iy=Math.round((pos.getY(i)+.5)*8),iz=Math.round((pos.getZ(i)+.5)*6);
  const y=height[iy],z=through[iz],centre=splitCentre(p,y),offset=across[ix];
  const x=centre+offset*(offset<0?1+2*centre:1-2*centre);
  const weather=(1+Math.sin(4.9*x+7.82*y-4.21*z+variant*2.87))*.5;
  const rad=.065+.125*weather;
  point.set(x,y,z);core.copy(point).clampScalar(-.5+rad,.5-rad);
  n.subVectors(point,core).normalize();
  const grain=.005+.007*Math.sin(x*13+y*8+z*5+variant);
  point.copy(core).addScaledVector(n,rad-grain);
  // The mouth loses both face depth and the top lip, creating a notch in silhouette.
  const bite=splitDepth(p,x-centre,y);
  const face=THREE.MathUtils.smoothstep(z,.03,.5);
  point.z-=bite*face;
  point.y-=bite*.42*face*THREE.MathUtils.smoothstep(y,.335,.5);
  // A bedding plane shears one upper corner at a different angle on each pattern.
  const end=(variant%2?x:-x);
  const loss=Math.max(0,end*.70+y*.75+z*.35-.51);
  point.y-=loss*.44;point.x-=(variant%2?1:-1)*loss*.19;
  pos.setXYZ(i,point.x,point.y,point.z);
  const k=ix+','+iy+','+iz;
  if(!groups.has(k))groups.set(k,[]);
  groups.get(k).push(i);
 }
 mesh.computeVertexNormals();
 const normals=mesh.attributes.normal;
 for(const ids of groups.values()){
  if(ids.length===1)continue;
  const avg=new THREE.Vector3();
  for(const i of ids)avg.add(n.fromBufferAttribute(normals,i));
  avg.normalize();for(const i of ids)normals.setXYZ(i,avg.x,avg.y,avg.z);
 }
 return mesh;
}

export function cutRootSockets(w,stones){
 const pier=w.id?.endsWith('-middle-pier');
 if(!w.id||(!pier&&!w.id.includes('-wall')&&!w.id.endsWith('-front')))return;
 const alongX=w.halfWidth>=w.halfDepth;
 const axis=new THREE.Vector3(alongX?w.dz:w.dx,0,alongX?-w.dx:w.dz).normalize();
 const normal=new THREE.Vector3(alongX?w.dx:w.dz,0,alongX?w.dz:-w.dx).normalize();
 normal.multiplyScalar(alongX?-1:w.id.includes('left')?1:-1);
 const extent=alongX?w.halfWidth:w.halfDepth,seed=[...w.id].reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,7);
 const targets=pier?[-.88,.88]:[extent*((seed%59)/100-.29)];
 const courses=new Map();
 for(const s of stones){
  const width=alongX?s.sx:s.sz,thickness=alongX?s.sz:s.sx;
  if(width<.34||thickness<Math.min(w.halfWidth,w.halfDepth)*1.45)continue;
  const row=courses.get(s.y)||[];courses.set(s.y,row);
  row.push({s,width,thickness,a:axis.x*(s.x-w.x)+axis.z*(s.z-w.z)});
 }
 for(const [y,row] of courses){
  for(let j=0;j<targets.length;j++){
   const target=targets[j],candidate=row.reduce((a,b)=>Math.abs(a.a-target)<Math.abs(b.a-target)?a:b);
   const {s,width,thickness,a}=candidate;
   if(Math.abs(a-target)>width*.5+.18||s.fractures)continue;
   const variant=(seed+j*3+Math.round(y/.61))%patterns.length,p=patterns[variant];
   s.spall={variant,a:Math.atan2(normal.x,normal.z),sx:width,sz:thickness};
   const right=new THREE.Vector3(normal.z,0,-normal.x);
   function point(v,depth){
    return new THREE.Vector3(s.x,s.y+v*s.sy,s.z)
     .addScaledVector(right,splitCentre(p,v)*width)
     .addScaledVector(normal,(.5-depth)*thickness);
   }
   // The bottom of the groove lies at z=.5-depth. The inner sample enters
   // the rock, while the lip is just proud of its sloping fractured face.
   s.fractures=[{normal:normal.clone(),inner:point(.335,p.depth+.036),lip:point(.22,p.depth-.04)}];
  }
 }
}
