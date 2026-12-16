import * as THREE from 'three';

// Local coordinates are along the course, vertical, and out of the wall.
// Use each course's actual outside face rather than the collider surface.
export function makeJointGrowth(bark) {
 const xyz=[],uv=[],indices=[],leaves=[];
 let seed=348275;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const up=new THREE.Vector3(0,1,0);
 function strand(points,radius,endRatio) {
  const path=new THREE.CatmullRomCurve3(points), steps=(points.length-1)*3, sides=6;
  const frames=path.computeFrenetFrames(steps,false),first=xyz.length/3;
  for(let j=0;j<=steps;j++){
   const t=j/steps,p=path.getPointAt(t),r=radius*((1-t)**.78*(1-endRatio)+endRatio);
   for(let k=0;k<=sides;k++){
    const a=k/sides*Math.PI*2,pt=p.clone()
     .addScaledVector(frames.normals[j],Math.cos(a)*r)
     .addScaledVector(frames.binormals[j],Math.sin(a)*r*.80);
    xyz.push(pt.x,pt.y,pt.z);uv.push(k/sides,t*path.getLength());
    if(j&&k){const i=first+j*(sides+1)+k;indices.push(i-sides-2,i-sides-1,i-1,i-sides-1,i,i-1);}
   }
  }
  return path;
 }
 function plant(w,stones) {
  if(!w.id)return;
  const pier=w.id.endsWith('-middle-pier'), sideWall=w.id.includes('-wall');
  if(!pier&&!sideWall&&!w.id.endsWith('-front'))return;
  const alongX=w.halfWidth>=w.halfDepth, extent=alongX?w.halfWidth:w.halfDepth;
  const axis=new THREE.Vector3(alongX?w.dz:w.dx,0,alongX?-w.dx:w.dz);
  const normal=new THREE.Vector3(alongX?w.dx:w.dz,0,alongX?w.dz:-w.dx);
  normal.multiplyScalar(alongX?-1:w.id.includes('left')?1:-1);
  const origin=new THREE.Vector3(w.x,0,w.z);
  const rows=stones.map(s=>{
   const delta=new THREE.Vector3(s.x-w.x,0,s.z-w.z);
   const a=axis.dot(delta),span=(alongX?s.sx:s.sz)*.5;
   return {a,span,y:s.y,face:normal.dot(delta)+(alongX?s.sz:s.sx)*.5};
  });
  if(!rows.length)return;
  function face(a,y){
   let best=Infinity,f=rows[0].face;
   for(const row of rows){
    const d=Math.max(0,Math.abs(a-row.a)-row.span)*2+Math.abs(y-row.y);
    if(d<best){best=d;f=row.face;}
   }
   return f;
  }
  function at(a,y,offset=0){return origin.clone().addScaledVector(axis,a).addScaledVector(up,y).addScaledVector(normal,face(a,y)+offset);}
  function leavesOn(path,axis,normal,count) {
   // A live ivy runner meanders beside the woody root; leafless stretches
   // expose the crushed stone at both its attachment points.
   const from=.20+random()*.08,to=.70+random()*.11;
   const climb=[];
   for(let j=0;j<=5;j++){
    const t=from+(to-from)*j/5,point=path.getPointAt(t);
    climb.push(point.addScaledVector(axis,.043*Math.sin(j*.94)).addScaledVector(normal,.028));
   }
   const runner=strand(climb,.011,.32);
   for(let j=0;j<count;j++){
    const t=(j+.18+.63*random())/count,anchor=runner.getPointAt(t);
    const d=j%2?1:-1,reach=.038+.063*random();
    const v=axis.clone().multiplyScalar(d*(.43+random()*.75))
     .addScaledVector(up,.12+random()*.75).addScaledVector(normal,.36+random()*.58).normalize();
    const tip=anchor.clone().addScaledVector(v,reach);
    strand([anchor,anchor.clone().lerp(tip,.46).addScaledVector(up,.011),tip],.0045,.48);
    const length=(.083+random()*.086)*(.76+.36*Math.sin(t*Math.PI)),width=length*(.65+random()*.23);
    const direction=v.clone().addScaledVector(up,-.46-random()*.61).normalize();
    const outward=normal.clone().addScaledVector(axis,d*(random()-.5)*.56).addScaledVector(up,.36+random()*.72).normalize();
    const lateral=new THREE.Vector3().crossVectors(direction,outward).normalize();
    const n=new THREE.Vector3().crossVectors(lateral,direction).normalize();
    const m=new THREE.Matrix4().makeBasis(lateral.multiplyScalar(width),direction.multiplyScalar(length),n.multiplyScalar(width));
    m.setPosition(tip.clone().addScaledVector(direction,-.67));
    leaves.push([m,random()]);
   }
  }
  // Secondary runners emerge from the beds across the shoulders of a pier.
  if(pier){
   const save=seed;
   for(const side of [-1,1])for(let j=0;j<3;j++){
    const x=side*(extent-.24-.19*random()),y=.61*(j+1);
    const d=side*(.21+.17*random());
    const curve=strand([at(x,y,-.09),at(x,y,.064),at(x-d*.4,y+.035,.093),
     at(x-d,y-.097,.115),at(x-d*.94,y-.32,.108),at(x-d*.78,y-.44,.073)],.016,.18);
    leavesOn(curve,axis,normal,11);
   }
   seed=save;
  }
  const fractures=stones.flatMap(s=>(s.fractures||[]).map(f=>{
   const lip=new THREE.Vector3().copy(f.lip),inner=new THREE.Vector3().copy(f.inner);
   return {lip,inner,a:axis.dot(lip.clone().sub(origin)),n:new THREE.Vector3().copy(f.normal).normalize()};
  })).filter(f=>f.n.dot(normal)>.54);
  if(fractures.length){
   const remaining=fractures.sort((a,b)=>b.lip.y-a.lip.y);
   while(remaining.length){
    const top=remaining.shift();
    // Trace the nearest fracture a course below; bond offsets vary from stone
    // to stone. The root exits one socket and buries its tip in the next.
    const next=remaining.filter(f=>top.lip.y-f.lip.y>.23 && top.lip.y-f.lip.y<1.7 && Math.abs(f.a-top.a)<(pier?.66:1.28))
     .sort((a,b)=>top.lip.distanceToSquared(a.lip)-top.lip.distanceToSquared(b.lip))[0];
    const endY=next?next.lip.y:Math.max(.065,top.lip.y-(.54+random()*.48));
    if(top.lip.y-endY<.16)continue;
    const wiggle=(random()<.5?-1:1)*(.07+random()*.12);
    const endA=next?next.a:THREE.MathUtils.clamp(top.a+wiggle*1.27,-extent+.06,extent-.06);
    const rootWidth=.028+random()*.024;
    const rootPoints=[top.inner,top.lip];
    for(const t of [.14,.36,.62,.83]){
     const a=THREE.MathUtils.lerp(top.a,endA,t)+wiggle*Math.sin(t*Math.PI)*(1+.56*Math.cos(t*Math.PI*2));
     const y=THREE.MathUtils.lerp(top.lip.y,endY,t);
     rootPoints.push(at(a,y,rootWidth*(.68+.59*Math.sin(t*4.2))));
    }
    if(next)rootPoints.push(next.lip,next.inner);
    else rootPoints.push(at(endA,endY+.035,.013),at(endA+.016,endY,-.064));
    const root=strand(rootPoints,rootWidth,.24);
    for(const t of [.30,.64]){
     const start=root.getPointAt(t),a=axis.dot(start.clone().sub(origin));
     const spread=(t>.5?-1:1)*(.06+random()*.19);
     // Grip the nearest horizontal bed with a wiry taper rather than a
     // conspicuous floating fork ending on an untouched face.
     const bed=Math.max(.04,Math.floor((start.y-.04)/.61)*.61);
     strand([start,at(a+spread*.43,start.y-(start.y-bed)*.38,.024),
      at(a+spread*.79,bed+.039,.016),at(a+spread,bed,-.049)],rootWidth*.34,.05);
    }
    leavesOn(root,axis,normal,Math.max(3,Math.min(11,Math.round((top.lip.y-endY)*8))));
    // Do not consume the lower socket here. Its next strand emerges from
    // behind its chipped lip and can continue down another course.
   }
   return;
  }
  const signs=pier?[-1,1]:[w.chapter%2?1:-1];
  for(const sign of signs){
   const a=pier?sign*(.83+.055*random()):sign*extent*(.25+.29*random());
   const hi=Math.min(2.44,Math.max(...rows.filter(r=>Math.abs(a-r.a)<r.span+.1).map(r=>r.y+.305)));
   if(hi<1.1)continue;
   const dominant=sign===(w.chapter%2?1:-1);
   const drop=pier&&!dominant?.5:(hi>1.9&&dominant?1.5:1);
   const spread=(pier?.22:.64)*(.7+.6*random()),run=(pier?.14:.48)*(.75+.5*random());
   // At its top the root disappears into the open horizontal bed; it curves
   // over the worn lip and bends back into the next horizontal joint.
   const root=strand([at(a,hi,-.085),at(a-sign*.08,hi-.045,.055),
    at(a-sign*run,hi-.24*drop,.056),at(a+sign*.027,hi-.56*drop,.049),
    at(a+sign*spread*.50,hi-.65*drop,.043),at(a+sign*.03,hi-.94*drop,.052),
    at(a-sign*.08,hi-1.13*drop,.041),at(a-sign*.10,hi-1.22*drop,-.052)],(pier?.056:.073)*Math.sqrt(drop),.09);
   for(let branch=0;branch<3;branch++){
    const j=.19+branch*.24, start=root.getPointAt(j), d=branch%2?-sign:sign;
    const source=axis.dot(start.clone().sub(origin)), dest=THREE.MathUtils.clamp(source+d*(pier?.20:.52),-extent+.10,extent-.10);
    strand([start,at(source+d*.07,start.y-.06,.047),at(dest,start.y-.19,.032),
     at(dest+d*.035,start.y-.32,-.036)],.018,.06);
   }
   leavesOn(root,axis,normal,Math.max(4,Math.round(10*drop)));
  }
 }
 function finish(group) {
  if(!leaves.length)return;
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();
  const stem=new THREE.Mesh(g,bark.clone());stem.name='Roots emerging from open masonry beds';
  stem.receiveShadow=true;stem.castShadow=true;group.add(stem);
  const p=[],c=[],idx=[],blade=new THREE.BufferGeometry();
  const outline=[[0,0],[-.27,.05],[-.57,.30],[-.29,.37],[-.49,.62],[-.22,.58],[0,1],[.26,.62],[.48,.66],[.31,.36],[.53,.27],[.23,.06]];
  p.push(0,1.10,.14);c.push(.62,.76,.36);
  for(let j=0;j<outline.length;j++){
   const [x,y]=outline[j];p.push(x,.67+y,.04*Math.sin(y*4)+.045*x);c.push(.29+.15*y,.43+.21*y,.18+.10*y);
   idx.push(0,j+1,(j+1)%outline.length+1);
  }
  blade.setAttribute('position',new THREE.Float32BufferAttribute(p,3));blade.setAttribute('color',new THREE.Float32BufferAttribute(c,3));
  blade.setIndex(idx);blade.computeVertexNormals();
  const mat=new THREE.MeshStandardMaterial({color:0x81995d,vertexColors:true,side:THREE.DoubleSide,roughness:.77});
  mat.userData.plantForm='ivy';
  const foliage=new THREE.InstancedMesh(blade,mat,leaves.length);foliage.name='Lobed climbing ivy on mortar roots';
  leaves.forEach(([m,r],i)=>{foliage.setMatrixAt(i,m);foliage.setColorAt(i,new THREE.Color(.56+.3*r,.62+.27*r,.46+.22*r));});
  foliage.receiveShadow=true;group.add(foliage);
 }
 return {plant,finish};
}
