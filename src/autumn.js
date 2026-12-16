import * as T from 'three';

// Deform all the tree parts in the same space. The collar stays in place;
// leaf anchors follow the same bend as their supporting twigs.
const forms=[
 [1,1,1,0,0,0],
 [.64,1.23,.77,-.9,.32,.02],
 [1.31,.79,1.16,1.33,-.44,-.15],
 [1.07,.97,.87,-2.35,.78,.21],
 [.82,1.08,1.23,1.96,-.56,-.18]
];
export function shapeOf(p){
 return 1+Math.floor(4*(.5+.4999*Math.sin(7.13*p.x-11.1*p.z+3.7*p.s)));
}
function bend(x,y,z,form,point){
 const [w,h,d,lean,curve,rake]=forms[form],t=T.MathUtils.smoothstep(y,1,13);
 const fan=T.MathUtils.smoothstep(y,1.1,6.5),wave=Math.sin(y*.44)*fan;
 return point.set(x*(1+(w-1)*fan)+lean*t+curve*wave,
  y+(h-1)*Math.max(0,y-1.1)+fan*rake*x,z*(1+(d-1)*fan)+curve*t*1.7);
}
export function reshape(parts,form){
 const point=new T.Vector3();
 return parts.map(({geometry,material})=>{
  const g=geometry.clone();
  for(const attr of [g.attributes.position,g.attributes.leafAnchor]){
   if(!attr)continue;
   for(let i=0;i<attr.count;i++){
    bend(attr.getX(i),attr.getY(i),attr.getZ(i),form,point);
    attr.setXYZ(i,point.x,point.y,point.z);
   }
  }
  g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
  return {geometry:g,material};
 });
}
export function branchTip(p,angle,r,y){
 const out=bend(Math.cos(angle+p.angle)*r,y,Math.sin(angle+p.angle)*r,p.form||0,new T.Vector3());
 const c=Math.cos(p.angle),s=Math.sin(p.angle);
 return {x:p.x+(c*out.x+s*out.z)*p.s,z:p.z+(-s*out.x+c*out.z)*p.s,y:out.y*p.s};
}

// One instanced draw for tumbling blades and the litter they settle into.
export function leafFall(group,batches,height,wet){
 const geometry=new T.BufferGeometry(),xyz=[],index=[],colors=[];
 for(const [i,w] of [0,.27,.41,.33,.37,.20,0].entries()){
  for(const side of [-1,0,1]){
   xyz.push(side*w,.13*Math.sin(i*.54)-.075*Math.abs(side),i/6-.5);
   const light=side===0?1.18:side<0?.83:.98;colors.push(light,light,light);
  }
  if(i)for(let j=0;j<2;j++){
   const k=i*3+j;index.push(k-3,k,k-2,k-2,k,k+1);
  }
 }
 geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 geometry.setIndex(index);geometry.computeVertexNormals();
 const mat=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.87,vertexColors:true});
 mat.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',
   '#include <color_fragment>\n totalEmissiveRadiance+=.39*diffuseColor.rgb;');
 };
 const limit=220,mesh=new T.InstancedMesh(geometry,mat,limit);
 mesh.name='Leaves released by autumn light';mesh.count=0;mesh.frustumCulled=false;
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);group.add(mesh);
 const leaves=[],dummy=new T.Object3D(),matrix=new T.Matrix4(),p=new T.Vector3(),tip=new T.Vector3();
 let source,last,seed=1709;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 function emit(mark){
  const candidates=[],used=new Set();
  for(const {mesh:tree,positions} of batches){
   const att=tree.geometry.attributes.leafAnchor;
   if(!att||!tree.material.name.includes('leav'))continue;
   const spray=tree.material.name==='storybook_leaves';
   for(let i=0;i<positions.length;i++){
    const site=positions[i];
    if(Math.hypot(mark.x-site.x,mark.z-site.z)>12*site.s+mark.radius)continue;
    tree.getMatrixAt(i,matrix);
    const stride=tree.material.userData.leafStride||(spray?12:15);
    for(let k=0;k<att.count;k+=stride){
     p.fromBufferAttribute(att,k).applyMatrix4(matrix);
     if(p.y<1.4||Math.hypot(p.x-mark.x,p.y-mark.y,p.z-mark.z)>mark.radius)continue;
     const cell=[p.x,p.y,p.z].map(v=>Math.round(v*7)).join('/');
     if(used.has(cell))continue;
     used.add(cell);candidates.push(p.clone());
     // Each textured spray represents several leaves on one shoot.
     // Interpolate from its attachment towards two separate leaf tips.
     if(spray)for(const j of [2,5,8]){
      tip.fromBufferAttribute(tree.geometry.attributes.position,k+j).applyMatrix4(matrix);
      const bud=p.clone().lerp(tip,.18+rand()*.33);
      if(Math.hypot(bud.x-mark.x,bud.y-mark.y,bud.z-mark.z)<mark.radius)candidates.push(bud);
     }
    }
   }
  }
  for(let i=0;i<52&&candidates.length;i++){
   const j=Math.floor(rand()*candidates.length),start=candidates[j];
   candidates[j]=candidates.at(-1);candidates.pop();
   if(leaves.length>=limit)leaves.shift();
   leaves.push({start,age:-.17-rand()*1.42,phase:rand()*6.28,speed:1.15+rand()*.94,
    size:.138+rand()*.113,color:new T.Color([0xffab28,0xd8470e,0xe47b12,0xffcf4a,0xb43a0d][Math.floor(rand()*5)])});
  }
 }
 function reset(list){source=list;last=list?.at(-1);leaves.length=0;mesh.count=0;}
 function update(dt,state){
  const list=state.surfaceSeasons,mark=list?.at(-1);
  if(source!==list)reset(list);
  if(mark&&last!==mark){
   last=mark;
   if(mark.season===2&&!state.inCrypt)emit(mark);
   else for(const leaf of leaves)if(Math.hypot(mark.x-leaf.start.x,mark.z-leaf.start.z,mark.y-leaf.start.y)<mark.radius)leaf.fade=.55;
  }
  mesh.visible=!state.inCrypt;
  let n=0;
  for(let i=leaves.length-1;i>=0;i--){
   const leaf=leaves[i],{start,phase,speed,size}=leaf;
   if(leaf.fade!==undefined)leaf.fade-=dt;
   const t=leaf.age+=dt;
   if(leaf.fade<=0||t>24){leaves.splice(i,1);continue;}
   if(t<0)continue;
   if(!leaf.rest){
    const wave=phase+t*3.4;
    const x=start.x+.29*t+.32*(Math.sin(wave)-Math.sin(phase));
    const z=start.z+.15*t+.28*(Math.cos(phase+t*2.35)-Math.cos(phase));
    const y=start.y-speed*(t-.23*(1-Math.exp(-t/.23)))+.08*(Math.sin(wave)-Math.sin(phase));
    const floor=height(x,z)+.024;
    dummy.position.set(x,Math.max(floor,y),z);
    dummy.rotation.set(.8*Math.sin(wave),phase+t*1.72,.9*Math.cos(t*4+phase));
    if(y<=floor){
     if(wet(x,z)){leaves.splice(i,1);continue;}
     leaf.rest=dummy.position.clone();leaf.age=0;
    }
   }
   if(leaf.rest){dummy.position.copy(leaf.rest);dummy.rotation.set(0,phase,0);}
   dummy.scale.setScalar(size*Math.min(1,(leaf.fade??1)/.55,leaf.rest?Math.min(1,(24-leaf.age)/3):t*5));
   dummy.updateMatrix();mesh.setMatrixAt(n,dummy.matrix);mesh.setColorAt(n++,leaf.color);
  }
  mesh.count=n;
  if(n){mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;}
 }
 return {update,reset,mesh};
}
