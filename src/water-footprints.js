import {Vector3} from 'three';
import {OBSTACLES,FINAL_TREE,FLOODED_THRESHOLD_DEPTH} from './core.js';

export {FLOODED_THRESHOLD_DEPTH};
export const DRINKING_HOLLOW_SITE=Object.freeze({x:FINAL_TREE.x+3.02,y:-.065,z:FINAL_TREE.z-.90});
const step=4,margin=.22;
const bucket=(x,z)=>x+','+z;
const cell=n=>Math.floor(n/step);
export function createRuinWaterFootprints(){
 const bins=new Map();
 function triangle(a,b,c){
  const t={points:[a,b,c],minX:Math.min(a.x,b.x,c.x),maxX:Math.max(a.x,b.x,c.x),minZ:Math.min(a.z,b.z,c.z),maxZ:Math.max(a.z,b.z,c.z),minY:Math.min(a.y,b.y,c.y),maxY:Math.max(a.y,b.y,c.y)};
  for(let x=cell(t.minX);x<=cell(t.maxX);x++)for(let z=cell(t.minZ);z<=cell(t.maxZ);z++){
   const key=bucket(x,z);if(!bins.has(key))bins.set(key,[]);bins.get(key).push(t);
  }
 }
 function registerFixedSurfaces(){
  for(const n of OBSTACLES.filter(o=>o.kind==='flooded-path')){
   const corner=(u,v)=>({x:n.x+n.dz*u+n.dx*v,z:n.z-n.dx*u+n.dz*v,y:.14});
   const h=n.halfWidth,d=FLOODED_THRESHOLD_DEPTH/2,a=corner(-h,-d),b=corner(h,-d),c=corner(h,d),e=corner(-h,d);
   triangle(a,b,c);triangle(a,c,e);
  }
  // Cover the carved rim enclosing the final drinking hollow at maximum fill.
  const p=DRINKING_HOLLOW_SITE;
  for(let i=0;i<24;i++){
   const rim=k=>({x:p.x+Math.cos(k*Math.PI/12)*.92,z:p.z+Math.sin(k*Math.PI/12)*.74,y:p.y+.43});
   triangle({...p,y:p.y+.43},rim(i),rim(i+1));
  }
 }
 function register(mesh){
  mesh.updateWorldMatrix(true,false);
  const geometry=mesh.geometry,pos=geometry.attributes.position,idx=geometry.index;
  const vertices=Array.from({length:pos.count},(_,i)=>new Vector3().fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld));
  const count=idx?.count??pos.count;
  for(let i=0;i<count;i+=3)triangle(vertices[idx?idx.getX(i):i],vertices[idx?idx.getX(i+1):i+1],vertices[idx?idx.getX(i+2):i+2]);
 }
 function overlaps(x,z,halfX,halfZ,minY,maxY){
  const hx=halfX+margin,hz=halfZ+margin;
  for(let i=cell(x-hx);i<=cell(x+hx);i++)for(let j=cell(z-hz);j<=cell(z+hz);j++){
   for(const t of bins.get(bucket(i,j))||[]){
    if(x-hx>t.maxX||x+hx<t.minX||z-hz>t.maxZ||z+hz<t.minZ||minY>t.maxY+2.2||maxY<t.minY-.45)continue;
    // Bounds overlap has already tested the two rectangle axes. The three
    // edge normals finish the separating-axis test for the triangle in XZ.
    let hit=true;
    for(let k=0;k<3;k++){
     const a=t.points[k],b=t.points[(k+1)%3],c=t.points[(k+2)%3],nx=b.z-a.z,nz=a.x-b.x;
     const edge=(a.x-x)*nx+(a.z-z)*nz,tip=(c.x-x)*nx+(c.z-z)*nz,r=hx*Math.abs(nx)+hz*Math.abs(nz);
     if(Math.min(edge,tip)>r||Math.max(edge,tip)<-r){hit=false;break;}
    }
    if(hit)return true;
   }
  }
  return false;
 }
 registerFixedSurfaces();
 return {register,overlaps};
}
