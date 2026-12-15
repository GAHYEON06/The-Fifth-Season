import * as THREE from 'three';

// Shallow lateral roots push up narrow banks of soil; the bark reappears in
// segments where that bank has eroded, rather than sitting on top like a rope.
export function makeForestRootContacts({sites, bark, soil, canPlace}) {
 const result=new THREE.Group();
 result.name='Tree collar soil contacts';
 const barkData={p:[],c:[],uv:[],idx:[]},earth={p:[],c:[],uv:[],idx:[]};
 const centres=[];
 function ridge(data,points,bed){
  const first=data.p.length/3, sides=8;
  points.forEach((s,i)=>{
   const next=points[Math.min(points.length-1,i+1)],prev=points[Math.max(i-1,0)];
   const dx=next.x-prev.x,dz=next.z-prev.z,len=Math.hypot(dx,dz)||1;
   for(let k=0;k<=sides;k++){
    const u=2*k/sides-1;
    const shape=Math.pow(Math.max(0,1-u*u),bed?1.8:.68);
    const side=u*s.w, x=s.x-dz/len*side,z=s.z+dx/len*side;
    data.p.push(x,s.y+s.h*shape,z);
    const grain=.91+.065*Math.sin(k*2.61+s.t*3.2);
    const shade=bed?.85+.15*shape:.71+.26*shape;
    data.c.push(shade*grain,shade*grain*(bed?.94:.96),shade*grain*(bed?.83:.90));
    if(bed)data.uv.push((x-42)/250+.5,-(z-45)/320+.5);
    else data.uv.push(k/sides*.48,s.t*1.41);
    if(k&&i){const j=first+i*(sides+1)+k;data.idx.push(j-10,j-9,j,j-10,j,j-1);}
   }
  });
 }
 for(const site of sites){
  let arms=0;
  for(let k=0;k<6;k++){
   const phase=site.angle+k*2.39996, a=phase+.21*Math.sin(phase*3.1);
   const l=site.s*(1.35+.72*(.5+.5*Math.sin(phase*4.3)));
   const root=[],dirt=[];
   for(let i=0;i<=14;i++){
    const t=i/14,e=Math.max(0,1-t),sweep=l*(.12*Math.sin(t*3.6+phase)*t+.09*t*t*Math.sin(phase));
    const d=site.s*.10+l*t,dx=Math.cos(a),dz=Math.sin(a);
    const x=site.x+dx*d-dz*sweep,z=site.z+dz*d+dx*sweep;
    const width=site.s*(.21+.08*Math.cos(phase))*Math.pow(e,.75);
    const height=site.s*(.41*Math.pow(e,4.0)+.073*e);
    root.push({x,z,w:width,y:-.055-.025*t+.027*Math.sin(phase+t*8)*t,h:height,t});
    const toe=Math.sin(t*Math.PI),offset=width*(.45+.38*Math.sin(phase));
    dirt.push({x:x-dz*offset,z:z+dx*offset,w:width*1.9+.065*toe,y:-.057,h:height*.43+.058*toe*toe,t});
   }
   if(root.some((p,i)=>i%2===0&&!canPlace(p.x,p.z,p.w*2.8+.12)))continue;
   if(!site.hasFlare)ridge(barkData,root,false);
   ridge(earth,dirt,true);arms++;
  }
  if(arms>1)centres.push({x:site.x,z:site.z,arms,hasFlare:site.hasFlare});
 }
 function mesh(data,material,name){
  if(!data.idx.length)return;
  const g=new THREE.BufferGeometry();
  for(const [attr,values,n] of [['position',data.p,3],['color',data.c,3],['uv',data.uv,2]])g.setAttribute(attr,new THREE.Float32BufferAttribute(values,n));
  g.setIndex(data.idx);g.computeVertexNormals();g.computeBoundingSphere();
  const m=new THREE.Mesh(g,material.clone());m.material.vertexColors=true;
  m.name=name;m.receiveShadow=true;m.castShadow=!name.includes('humus');
  m.userData.rootSites=centres;result.add(m);
 }
 mesh(barkData,bark,'Exposed lateral roots at the tree collars');
 mesh(earth,soil,'Raised humus along the buried roots');
 return result;
}
