import * as THREE from 'three';
import {ConvexHull} from 'three/addons/math/ConvexHull.js';
import {templeStoneURL} from '../assets/art-materials.js';

// The simplified scans have open seams between UV islands. Sample their
// supporting planes on a closed shell so neither side of a seam can split.
export function sealedBoulder(source){
 const vertices=source.getAttribute('position');
 const points=Array.from({length:vertices.count},(_,i)=>new THREE.Vector3().fromBufferAttribute(vertices,i));
 const hull=new ConvexHull().setFromPoints(points);
 const center=points.reduce((sum,p)=>sum.add(p),new THREE.Vector3()).divideScalar(points.length);
 const shell=new THREE.IcosahedronGeometry(1,5);
 const positions=shell.getAttribute('position');
 const dir=new THREE.Vector3(),colors=[];
 for(let i=0;i<positions.count;i++){
  dir.fromBufferAttribute(positions,i);
  let radius=Infinity;
  for(const face of hull.faces){
   const angle=face.normal.dot(dir);
   if(angle>1e-6)radius=Math.min(radius,-face.distanceToPoint(center)/angle);
  }
  const grain=Math.sin(dir.x*7+dir.y*4)*Math.cos(dir.z*9-dir.y*3);
  const shade=.78+.13*dir.y+.075*grain;
  colors.push(shade,shade*.99,shade*.92);
  dir.multiplyScalar(radius*(.99+.017*grain)).add(center);
  positions.setXYZ(i,dir.x,dir.y,dir.z);
 }
 shell.computeVertexNormals();
 // Average the normals at the shared corners, including the texture seam.
 const normals=shell.getAttribute('normal'),sums=new Map();
 const keys=Array.from({length:positions.count},(_,i)=>dir.fromBufferAttribute(positions,i).toArray().join(','));
 keys.forEach((key,i)=>{
  if(!sums.has(key))sums.set(key,new THREE.Vector3());
  sums.get(key).add(dir.fromBufferAttribute(normals,i));
 });
 keys.forEach((key,i)=>{
  dir.copy(sums.get(key)).normalize();
  normals.setXYZ(i,dir.x,dir.y,dir.z);
 });
 shell.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
 return shell;
}
export function sealRockSet(parts){
 const map=new THREE.TextureLoader().load(templeStoneURL);
 map.colorSpace=THREE.SRGBColorSpace;
 map.wrapS=map.wrapT=THREE.RepeatWrapping;
 map.repeat.set(2,1);map.anisotropy=4;
 for(const part of parts){
  part.geometry=sealedBoulder(part.geometry);
  part.material=new THREE.MeshStandardMaterial({map,color:0xb9b39c,vertexColors:true,roughness:.94});
 }
}
