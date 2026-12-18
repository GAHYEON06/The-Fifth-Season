import * as THREE from 'three';

// Round the coarse scan at eye height without throwing away its original
// bark UV islands. Higher branches keep their original triangles.
export function roundTrunkCollar(g){
 g.computeBoundingBox();
 const pos=g.attributes.position, normals=g.attributes.normal, box=g.boundingBox;
 const h=box.max.y-box.min.y, cutoff=box.min.y+h*.24;
 const foot=new THREE.Vector2();let count=0;
 for(let i=0;i<pos.count;i++)if(pos.getY(i)<box.min.y+h*.025){
  foot.x+=pos.getX(i);foot.y+=pos.getZ(i);count++;
 }
 if(!count||!normals)return g;
 foot.divideScalar(count);
 const attributes=Object.entries(g.attributes),values=Object.create(null);
 for(const [name,attr] of attributes){
  const data=[];values[name]=data;
  for(let i=0;i<attr.count;i++)for(let k=0;k<attr.itemSize;k++)data.push(attr.getComponent(i,k));
 }
 const split=new Map(),indices=[];
 function mid(a,b){
  if(Math.max(pos.getY(a),pos.getY(b))>cutoff)return -1;
  const key=Math.min(a,b)*pos.count+Math.max(a,b);
  if(split.has(key))return split.get(key);
  const n=values.position.length/3;
  for(const [name,attr] of attributes)for(let k=0;k<attr.itemSize;k++)
   values[name].push(.5*(attr.getComponent(a,k)+attr.getComponent(b,k)));
  const p=new THREE.Vector3().fromBufferAttribute(pos,a),q=new THREE.Vector3().fromBufferAttribute(pos,b);
  const na=new THREE.Vector3().fromBufferAttribute(normals,a),nb=new THREE.Vector3().fromBufferAttribute(normals,b);
  const edge=q.sub(p);
  const offset=na.multiplyScalar(-.125*edge.dot(na)).addScaledVector(nb,.125*edge.dot(nb));
  offset.clampLength(0,h*.005);
  values.position[n*3]+=offset.x;values.position[n*3+1]+=offset.y;values.position[n*3+2]+=offset.z;
  split.set(key,n);return n;
 }
 const source=g.index?.array||Array.from({length:pos.count},(_,i)=>i);
 for(let i=0;i<source.length;i+=3){
  const [a,b,c]=[source[i],source[i+1],source[i+2]],ab=mid(a,b),bc=mid(b,c),ca=mid(c,a);
  if(ab<0&&bc<0&&ca<0)indices.push(a,b,c);
  else if(ab>=0&&bc>=0&&ca>=0)indices.push(a,ab,ca,ab,b,bc,ca,bc,c,ab,bc,ca);
  else if(ab>=0)indices.push(a,ab,c,ab,b,c);
  else if(bc>=0)indices.push(b,bc,a,bc,c,a);
  else indices.push(c,ca,b,ca,a,b);
 }
 const p=values.position;
 for(let i=0;i<p.length;i+=3){
  const t=(p[i+1]-box.min.y)/h;
  if(t>.14)continue;
  const dx=p[i]-foot.x,dz=p[i+2]-foot.y,r=Math.hypot(dx,dz);
  if(r<.0001)continue;
  const a=Math.atan2(dz,dx), toe=(.5+.5*Math.cos(a*5+.56*Math.sin(2*a)))**2;
  const spread=h*.028*(.20+.80*toe)*Math.max(0,1-t/.14)**3;
  p[i]+=spread*dx/r;p[i+2]+=spread*dz/r;
 }
 const rounded=new THREE.BufferGeometry();
 // The original scan addresses the first vertices. Keep the new flared
 // profile at every distance, but only tessellate the bark up close.
 rounded.userData.distantIndices=Array.from(source);
 for(const [name,attr] of attributes)rounded.setAttribute(name,new THREE.Float32BufferAttribute(values[name],attr.itemSize));
 rounded.setIndex(indices);rounded.normalizeNormals();rounded.computeBoundingBox();return rounded;
}
