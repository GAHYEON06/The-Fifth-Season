import * as THREE from 'three';

// Ferns occupy compact colonies in shaded hollows; bent grass fills the
// longer gaps between them. All dimensions are metres in the forest world.
export function makeWoodlandVerge(path,clear){
 let seed=76163;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const group=new THREE.Group(), time={value:0};
 group.name='Woodland fern colonies and bent grass';
 const sites=[[],[],[]], temp=new THREE.Object3D(), windPlants=[];
 function colony(x,z,size,kind){
  const heading=random()*Math.PI*2,cs=Math.cos(heading),sn=Math.sin(heading);
  for(let i=0;i<12;i++){
   const u=(random()+random()-1)*size,v=(random()+random()-1)*size*.56;
   const xx=x+u*cs-v*sn,zz=z+u*sn+v*cs;
   if(!clear(xx,zz))continue;
   sites[kind].push([xx,zz,.72+random()*.45,random()*Math.PI*2,.82+random()*.18]);
  }
 }
 for(const [x,z,s,k] of [[3,31,2.1,0],[-1,36,3.4,0],[4,34.8,2.6,1],[-5,30.7,2.7,1],[.4,24.3,2.4,0],[-8,42,3.2,0]])colony(x,z,s,k);
 for(let i=0;i<112;i++){
  const t=(i+random())/112, p=path.getPointAt(t),dir=path.getTangentAt(t);
  const distance=(i%2?1:-1)*(3+random()*7);
  colony(p.x-dir.z*distance,p.z+dir.x*distance,1.3+random()*2.15,i%3===0?0:1);
 }
 // A middle storey under the crowns. Coppiced hazel branches from several
 // canes at one stool, leaving gaps between neighbouring fans of leaves.
 function coppice(x,z){
  if(clear(x,z))sites[2].push([x,z,.84+random()*.68,random()*6.283,.85+random()*.14]);
 }
 for(let z=17;z<49;z+=2.6)for(let x=-13;x<12;x+=2.6){
  const xx=x+random()*1.9, zz=z+random()*1.9;
  if(Math.sin(xx*.48+zz*.18)+Math.cos(zz*.53)>.13)coppice(xx,zz);
 }
 for(let i=0;i<180;i++){
  const t=random(),p=path.getPointAt(t),d=path.getTangentAt(t),r=(i%2?1:-1)*(5+random()*9);
  coppice(p.x-d.z*r,p.z+d.x*r);
 }
 function geometry(fern,woody){
  const positions=[],colors=[],indices=[];
  function strip(rows,tint){
   const first=positions.length/3;
   for(const [j,[x,y,z,a,width,fold]] of rows.entries()){
    const shade=(.50+.50*j/(rows.length-1))*tint;
    for(const side of [-1,0,1]){
     positions.push(x-Math.sin(a)*width*side,y+(side===0?fold:0),z+Math.cos(a)*width*side);
     const l=shade*(side===0?1.06:side===-1?.93:.80);
     colors.push(.61*l,l,.42*l);
    }
    if(j){const k=first+j*3;indices.push(k-3,k-2,k,k-2,k+1,k,k-2,k-1,k+1,k-1,k+2,k+1);}
   }
  }
  if(woody){
   for(let stem=0;stem<6;stem++){
    const a=stem*2.4,dx=Math.cos(a),dz=Math.sin(a),height=1.15+random()*.95;
    const node=t=>[dx*(.10+.79*t*t),height*t,dz*(.1+.79*t*t)];
    strip([0,.25,.55,.80,1].map(t=>[...node(t),a,.016*(1-t)+.003,.002]),.46);
    for(let leaf=0;leaf<9;leaf++){
     const t=.30+.08*leaf,[x,y,z]=node(t),angle=a+(leaf%2?1:-1)*1.05;
     const l=.17+.08*Math.sin(Math.PI*t),lx=Math.cos(angle)*l,lz=Math.sin(angle)*l;
     strip([[x,y,z,angle,.002,0],[x+.27*lx,y+.045,z+.27*lz,angle,.052,.014],
      [x+.62*lx,y+.052,z+.62*lz,angle,.077,.018],[x+lx,y+.009,z+lz,angle,.001,0]],.86+.1*Math.sin(leaf));
    }
   }
  }
  const count=woody?0:fern?5:13;
  for(let j=0;j<count;j++){
   const angle=j*2.39996+random()*.55,length=fern?.37+random()*.32:.14+random()*.26;
   const height=fern?.47+random()*.32:.35+random()*.53,cs=Math.cos(angle),sn=Math.sin(angle);
   const centre=t=>[cs*length*t*t,height*(t-(fern?.48:.30)*t*t),sn*length*t*t];
   const stalk=[];
   for(let k=0;k<=5;k++){const t=k/5;stalk.push([...centre(t),angle,(fern?.009:.022)*(1-t)+.001,.006*(1-t)]);}
   strip(stalk,.85+random()*.13);
   if(!fern)continue;
   for(let pair=1;pair<=7;pair++)for(const side of [-1,1]){
    const t=(pair+(side>0?.18:0))/8.5,[x,y,z]=centre(t);
    const a=angle+side*(1.38-.63*t),l=.16*(1-t*.72)*Math.sin(t*2.25+.4);
    const dx=Math.cos(a)*l,dz=Math.sin(a)*l;
    strip([[x,y,z,a,.002,0],[x+.43*dx,y+.018,z+.43*dz,a,.018*(1-t*.49),.004],
     [x+dx,y-.013,z+dz,a,0,0]],.70+.28*t);
   }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();return g;
 }
 for(let species=0;species<3;species++){
  const mat=new THREE.MeshStandardMaterial({color:species?0xadb27b:0x87a26d,vertexColors:true,side:THREE.DoubleSide,roughness:.90});
  mat.userData.plantForm='herb';
  const mesh=new THREE.InstancedMesh(geometry(!species,species===2),mat,sites[species].length);
  mesh.name=['Shade bracken colonies','Wind bent woodland grass','Coppiced hazel fans'][species];
  const pigment=new THREE.Color();
  sites[species].forEach(([x,z,s,a,t],i)=>{
   temp.position.set(x,-.043,z);temp.scale.setScalar(s);temp.rotation.y=a;temp.updateMatrix();
   mesh.setMatrixAt(i,temp.matrix);mesh.setColorAt(i,pigment.setRGB(t*.94,t,t*.90));
  });
  mesh.instanceMatrix.needsUpdate=true;mesh.receiveShadow=mesh.castShadow=true;group.add(mesh);windPlants.push(mesh);
 }
 // Short wood sedge fills out the dark space under the large plants.
 // Each stool has an older, straw-coloured skirt under fresh arching leaves.
 const grass=[],tones=[],triangles=[];
 for(let blade=0;blade<14;blade++){
  const heading=blade*2.39996+random()*.4,dx=Math.cos(heading),dz=Math.sin(heading);
  const old=blade<5;
  const height=(old?.045:.098)*(.64+random()*1.35);
  const length=(old?.18:.105)*(.54+random());
  const width=.003+random()*.005;
  const first=grass.length/3;
  for(const t of [0,.38,.76,1]){
   const r=.02+length*t*(.25+.75*t);
   const y=height*t*(2.4-(old?2.25:1.65)*t);
   const w=width*(1-t*t);
   const light=.18+.82*t;
   for(const side of [-1,1]){
    grass.push(dx*r-side*dz*w,y+side*w*.38,dz*r+side*dx*w);
    if(old)tones.push(.44*light,.30*light,.13*light);
    else tones.push(.18*light,.29*light,.07*light);
   }
   const k=grass.length/3-2;
   if(k>first)triangles.push(k-2,k-1,k,k-1,k+1,k);
  }
 }
 const stool=new THREE.BufferGeometry();
 stool.setAttribute('position',new THREE.Float32BufferAttribute(grass,3));
 stool.setAttribute('color',new THREE.Float32BufferAttribute(tones,3));
 stool.setIndex(triangles);stool.computeVertexNormals();
 const sedgeMaterial=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.94});
 sedgeMaterial.userData.plantForm='herb';
 const anchors=sites.flat(),sedge=new THREE.InstancedMesh(stool,sedgeMaterial,anchors.length*3);
 const tint=new THREE.Color();
 let planted=0;
 for(const [x,z,s,a] of anchors){
  // A single drift gathers on the sheltered side of each parent clump.
  const lean=a+random()*.7;
  for(let i=0;i<3;i++){
   const r=.15+random()*.53,bearing=lean+(random()-.5)*1.6;
   const xx=x+r*Math.cos(bearing),zz=z+r*Math.sin(bearing);
   if(!clear(xx,zz))continue;
   temp.position.set(xx,-.046,zz);
   temp.rotation.y=random()*6.283;
   temp.scale.setScalar((.54+.74*random())*s);
   temp.updateMatrix();
   sedge.setMatrixAt(planted,temp.matrix);
   const light=.61+random()*.39;
   sedge.setColorAt(planted++,tint.setRGB(light*(.8+.34*random()),light,light*.89));
  }
 }
 sedge.count=planted;sedge.name='Wood sedge at the feet of fern colonies';
 sedge.receiveShadow=true;group.add(sedge);
 // Called after the seasonal shaders are installed: dry plants bend less,
 // and the depth pass uses the very same position as the visible material.
 function bindWind(){
  for(const mesh of windPlants)for(const m of [mesh.material,mesh.customDepthMaterial]){
   if(!m)continue;
   const prior=m.onBeforeCompile,key=m.customProgramCacheKey();
   m.customProgramCacheKey=()=>key+'|verge-wind-1';
   m.onBeforeCompile=function(shader,renderer){
    prior.call(this,shader,renderer);
    shader.uniforms.vergeTime=time;
    shader.vertexShader='uniform float vergeTime;\n'+shader.vertexShader.replace('#include <project_vertex>',`
     vec2 foot=instanceMatrix[3].xz;
     float front=sin(dot(foot,vec2(.54,.31))-vergeTime*1.55);
     float flicker=sin(dot(foot,vec2(1.87,1.13))-vergeTime*2.64);
     vec3 localWind=vec3(dot(normalize(instanceMatrix[0].xyz),vec3(.84,0.,.54)),0.,dot(normalize(instanceMatrix[2].xyz),vec3(.84,0.,.54)));
     float reach=max(transformed.y,0.);
     transformed+=localWind*reach*min(reach,.72)*(.16+.31*front+.09*flicker);
     #include <project_vertex>`);
   };
  }
 }
 return {group,bindWind,update(dt){time.value+=dt;}};
}
