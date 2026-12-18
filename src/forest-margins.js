import * as T from 'three';

// Birch on the open shoulders, pine around the high cistern, maple beside
// the briars. Geometry and root colliders use the exact same scale.
export function pocketGroves(id,rooms){
 const candidates=[];
 for(const r of rooms){
  const mix=[[0],[0,1],[2],[1],[2,0]][r.chapter-1];
  if(!mix.includes(id))continue;
  for(let i=0;i<34;i++){
   const a=i*2.39996+r.chapter,d=10.2+(i%6)*.98;
   const x=r.x+d*Math.cos(a),z=r.z+d*Math.sin(a);
   candidates.push({x,z,angle:a+.8,s:(id===1?.96:.62)+.19*Math.sin(i*15.7+1),region:r.chapter});
  }
 }
 return candidates;
}

// Curved blade and paired pinna ribbons, shaded from the crown of each plant.
function rosette(fern){
 const pos=[],shade=[],index=[],tone=new T.Color(fern?0x81ae55:0xb6bd66);
 function strip(a,points){
  const base=pos.length/3;
  points.forEach(([x,y,z,w,k],j)=>{
   // One tapered tip per blade. Avoid the overlapping tip vertices
   // and zero-area triangles of a ribbon closing to zero width.
   const last=j===points.length-1;
   const roll=Math.sin(a*3+j*.63)*.32;
   for(const side of last?[0]:[-1,1]){
    pos.push(x+Math.sin(a)*side*w,y+side*w*roll,z-Math.cos(a)*side*w);
    const light=k*(1+.10*side);
    shade.push(tone.r*light,tone.g*light,tone.b*light);
   }
   const n=base+2*j;
   if(j)index.push(n-2,n-1,n);
   if(j&&!last)index.push(n,n-1,n+1);
  });
 }
 for(let f=0;f<(fern?7:17);f++){
  const a=f*2.39996,r=(fern?.39:.21)*(.8+.21*Math.cos(f*13)),h=(fern?.45:.37)*(.8+.24*Math.sin(f*9));
  const x=Math.cos(a)*r,z=Math.sin(a)*r;
  const sag=(fern?1.35:.99)+.12*Math.sin(f*7.18);
  const height=t=>h*t*(1.85-sag*t);
  strip(a,Array.from({length:6},(_,i)=>{
   const t=i/5;
   return [x*t*t,height(t),z*t*t,(fern?.007:.015)*(1-t*t),.21+t*.85];
  }));
  if(fern)for(let j=1;j<=7;j++)for(const s of [-1,1]){
   const t=.2+j*.095+s*.014,u=a+s*(1.19-.54*t+.068*Math.sin(j*4+f)),len=.133*Math.sin(2.93*t);
   const X=x*t*t,Y=height(t),Z=z*t*t,lx=Math.cos(u)*len,lz=Math.sin(u)*len;
   const lift=.012+.011*Math.cos(j*2.3+a),droop=.041*t*t+.01*Math.sin(f+j);
   const curve=s*len*.067;
   strip(u,[[X,Y,Z,.004,.38+t*.25],
    [X+lx*.43-Math.sin(u)*curve,Y+lift,Z+lz*.43+Math.cos(u)*curve,len*.178,.55+t*.33],
    [X+lx,Y+lift-droop,Z+lz,0,.82+t*.38]]);
  }
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 geometry.setAttribute('color',new T.Float32BufferAttribute(shade,3));
 geometry.setIndex(index);geometry.computeVertexNormals();
 const material=new T.MeshStandardMaterial({name:fern?'Royal fern':'Wood sedge',vertexColors:true,roughness:.88,side:T.DoubleSide});
 material.userData.plantForm='herb';material.userData.seasonSurface='foliage';
 return [{geometry,material}];
}

export function forestMargins(rooms,path,safe,relief,instance){
 const fern=[],sedge=[];
 for(let i=2;i<path.length-2;i++){
  const p=path[i],dx=path[i+1].x-path[i-1].x,dz=path[i+1].z-path[i-1].z;
  const angle=Math.atan2(-dx,dz)+(i%2)*Math.PI;
  const region=rooms.reduce((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)<Math.hypot(b.x-p.x,b.z-p.z)?a:b).chapter;
  // Damp mill banks carry taller sedges, while the cloister shades low ferns.
  const [ratio,scale]=[[.73,.86],[.16,1.22],[.89,1.1],[.29,.74],[.55,1.02]][region-1];
  const patch=(i*.618034)%1<ratio?fern:sedge;
  for(let j=0;j<4;j++){
   const d=2.2+.96*Math.sin(i*9.74)**2+j*.24;
   const x=p.x+Math.cos(angle)*d+.52*Math.sin(j*7.37+i);
   const z=p.z+Math.sin(angle)*d+.52*Math.cos(j*7.37+i);
   if(safe(x,z))patch.push({x,z,y:relief(x,z)-.025,angle:i*17+j*3.61,s:scale*(.91+.32*Math.sin(i*3.5+j))});
  }
 }
 for(const patch of [fern,sedge])if(patch.length)instance(rosette(patch===fern),patch,'understory');
}


// Build local, low-cost tree silhouettes in place of selected existing stems.
// No new collision footprint. Every leaf anchor is on a twig so a winter
// cast leaves the fork and the bark intact when the blade contracts.
export function districtTree(region){
 const [name,timber,green,tip,h,reach]=[
  ['alder',0x59473e,0x487a44,0xb3cd71,10,1.82],
  ['willow',0x665141,0x52733b,0xbdc869,8,2.96],
  ['copperbeech',0x867965,0x884d39,0xd89550,9,3.1],
  ['spruce',0x4e403c,0x1c4840,0x779f8a,13.8,2.66],
  ['aspen',0xc6c6aa,0x8a973d,0xffca61,11,1.5]
 ][region-1];
 const V=T.Vector3,wood=[],wc=[],wi=[],blade=[],bc=[],bi=[],roots=[];
 const bark=new T.Color(timber),base=new T.Color(green),light=new T.Color(tip);
 const move=(p,a,d,y)=>new V(p.x+Math.cos(a)*d,p.y+y,p.z+Math.sin(a)*d);
 const wave=i=>.5+.5*Math.sin(i*42.41+region);
 // Transport a section along each entire limb. Shared rings leave no
 // open miter or clipped cylinder at a bend, even on bare winter wood.
 const moss=new T.Color(0x384022);
 function limb(path,radii,n){
  const start=wood.length/3;
  let u;
  for(let j=0;j<path.length;j++){
   const tangent=path[Math.min(j+1,path.length-1)].clone().sub(path[Math.max(j-1,0)]).normalize();
   if(!u)u=new V(Math.abs(tangent.x)<.86?1:0,0,Math.abs(tangent.x)<.86?0:1);
   u.addScaledVector(tangent,-u.dot(tangent)).normalize();
   const b=new V().crossVectors(tangent,u);
   for(let i=0;i<n;i++){
    const a=i*2*Math.PI/n;
    const w=radii[j]*(.92+.09*wave(i+j*.002));
    const point=path[j].clone().addScaledVector(u,Math.cos(a)*w).addScaledVector(b,Math.sin(a)*w);
    wood.push(point.x,point.y,point.z);
    const grain=.57+.42*wave(i+j*.001)+.18*wave(j*.3+i*.1);
    const tone=bark.clone().multiplyScalar(grain*(j?.99:.68)).lerp(moss,.65*Math.max(0,1-point.y*.82));
    if(region===5&&Math.sin(point.y*27+i*2.11)>.77)tone.multiplyScalar(.32);
    wc.push(tone.r,tone.g,tone.b);
    if(j){const k=start+(j-1)*n,q=k+i,l=k+(i+1)%n;wi.push(q,l,q+n,l,l+n,q+n);}
   }
  }
  const end=wood.length/3-n;
  for(let i=1;i<n-1;i++)wi.push(end,end+i,end+i+1);
 }
 // A raised midrib and two unequal shoulders let a blade curl and roll
 // about its petiole instead of reading as a flat, four-point diamond.
 function leaf(p,a,size,slope,width){
  const k=blade.length/3,phase=k*.091+p.y;
  const turn=(wave(phase)-.5)*.61,roll=wave(phase+2.66)-.5;
  size*=.66+.31*wave(phase+1.11);
  width*=.71+.28*wave(phase-.48);
  const shade=.73+.31*wave(phase+.38);
  const shoulder=(drape?.28:region===5?.23:.33)+.074*(wave(phase+.774)-.5);
  const fold=.15+.31*wave(phase-.2),curl=.16*wave(phase+.87);
  const petiole=base.clone().multiplyScalar(.52);
  const drop=(drape?.17:pine?.068:.10)+.12*wave(phase+.14);
  const outer=pine?.43:drape?.57:region===5?.75:.86;
  const tipStart=.63+.076*wave(phase+.31);
  for(const [d,s,w] of [[0,0,0],[shoulder,-1,.82],[shoulder+.029,1,.87],[.51,0,0],[tipStart,-1,outer],[tipStart-.036,1,outer*.94],[1,0,0]]){
   const angle=a+turn*d;
   const rise=size*(slope*d+(.075+curl)*Math.sin(Math.PI*d)-drop*d*d);
   const ca=Math.cos(angle),sa=Math.sin(angle);
   blade.push(p.x+ca*size*d-sa*width*s*w,p.y+rise+width*w*(roll*s-fold),p.z+sa*size*d+ca*width*s*w);
   roots.push(p.x,p.y,p.z);
   const ridge=d===.51?.21:0;
   const tone=d===0?petiole:base.clone().lerp(light,.05+.43*d+.18*wave(phase)+.068*s+ridge).multiplyScalar(shade);
   bc.push(tone.r,tone.g,tone.b);
  }
  for(const i of [0,1,3,0,3,2,1,4,3,3,5,2,4,6,3,3,6,5])bi.push(k+i);
 }
 const pine=region===4,drape=region===2;
 const trunk=[new V(0,-.22,0)];
 const count=pine?18:14,radii=[.43];
 for(let i=1;i<=count;i++){
  const t=i/count,p=new V(.18*Math.sin(t*7)*t,h*t*.982,.09*Math.sin(t*12));
  const width=.23*(1-t)+.017;
  radii.push(i===count?.006:width);trunk.push(p);
 }
 limb(trunk,radii,11);
 for(let j=0;j<6;j++){
  const a=j*2.4,d=.56+.28*wave(j);
  const shoulder=move(trunk[0],a+.16,.34,.32+.09*wave(j*.52));
  limb([trunk[1],shoulder,move(trunk[0],a,d,.17)],[.122,.108,.015],6);
 }
 for(let j=0;j<(pine?45:28);j++){
  const t=j/(pine?45:28),a=j*2.4+.31*(wave(j*.7)-.5);
  const level=3+Math.floor(t*(count-3));
  const p=trunk[level].clone().lerp(trunk[level+1],.57*wave(j*.26));
  const span=reach*(region===5?.93:.973)*(.68+.25*wave(j))*(pine?1-.85*t:Math.sin(1+t*1.91));
  const elbow=move(p,a+.33*(wave(j+1.47)-.5),.53*span,pine?-.37:(drape?.17:.24)+.36*wave(j*.34));
  const end=move(p,a,span,(pine?-.24:drape?.25:.94)*(.7+.3*wave(j-.19)));
  const radius=.071*(1-.61*t);
  const collar=p.clone().lerp(elbow,.4);
  collar.y+=(pine?-.04:.06)*wave(j+.025);
  const fork=elbow.clone().lerp(end,.48);
  fork.x+=.063*Math.sin(j*1.3);fork.z+=.061*Math.cos(j*2.8);
  fork.y+=(pine?-.07:.13)*(wave(j*.29)-.5);
  limb([p,collar,elbow,fork,end],[radius*1.34,radius*.87,radius*.62,radius*.42,.007],6);
  for(let f=0;f<6;f++){
   const seed=j*6.41+f;
   const split=(f+.63*wave(seed))/5.63;
   const q=split<.48?elbow.clone().lerp(fork,split/.48):fork.clone().lerp(end,(split-.48)/.52);
   const yaw=a+(f%2?1:-1)*(.79+.6*wave(seed+.45));
   const tail=move(q,yaw,(drape?.25:.58)*(.68+.32*wave(seed+.3)),drape?-.8-1.18*wave(seed):pine?-.18+.14*wave(seed):.12+.21*wave(seed));
   const bend=q.clone().lerp(tail,.47);
   bend.y+=drape?.056:.042;
   bend.x+=.072*Math.sin(seed);bend.z+=.06*Math.cos(seed*.57);
   limb([q,bend,tail],[.016,.009,.0015],3);
   const steps=(drape?7:5)+Math.floor(wave(seed+1.2)*2);
   for(let m=0;m<steps;m++){
    const d=(m+.77*wave(seed+m*.43))/steps;
    const x=d<.47?q.clone().lerp(bend,d/.47):bend.clone().lerp(tail,(d-.47)/.53);
    const theta=yaw+(m%2?1:-1)*(.69+.72*wave(seed+m*.16));
    leaf(x,theta,pine?.47:drape?.23:.36,drape?-.93:pine?-.54:.29,pine?.086:drape?.046:.122);
    // A single leading tip keeps the end of a new shoot light.
    if(!drape&&m<steps-1)leaf(x,theta+1.63+.87*wave(seed+m),.31,(pine?-.72:-.28)+.21*(wave(seed*.33+m)-.5),pine?.064:.11);
   }
  }
 }
 return [[wood,wc,wi],[blade,bc,bi]].map(([xyz,c,indices],i)=>{
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(c,3));
  if(i)geometry.setAttribute('leafAnchor',new T.Float32BufferAttribute(roots,3));
  geometry.setIndex(indices);geometry.computeVertexNormals();geometry.computeBoundingBox();
  const material=new T.MeshStandardMaterial({name:name+(i?'_leaves':'_wood'),side:T.DoubleSide,vertexColors:true});
  if(i){material.userData.leafStride=7;if(pine)material.userData.plantForm='fir';}
  return {material,geometry};
 });
}
