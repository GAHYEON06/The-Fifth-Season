import * as THREE from 'three';
let copperTexture;
export function keeperCopper(){
 if(!copperTexture){
 const size=64,data=new Uint8Array(size*size*4);for(let y=0;y<size;y++)for(let x=0;x<size;x++){const i=(y*size+x)*4,grain=((Math.imul(x+17,374761393)^Math.imul(y+41,668265263))>>>0)%31,patina=(Math.sin(x*.19+Math.sin(y*.16)*2)+Math.cos(y*.23))>.98;data[i]=patina?70:134+grain;data[i+1]=patina?108:100+grain*.6;data[i+2]=patina?91:66+grain*.4;data[i+3]=255;}const texture=new THREE.DataTexture(data,size,size);texture.colorSpace=THREE.SRGBColorSpace;texture.magFilter=THREE.LinearFilter;texture.minFilter=THREE.LinearMipmapLinearFilter;texture.generateMipmaps=true;texture.needsUpdate=true;
 copperTexture=texture;
 }
 return new THREE.MeshStandardMaterial({color:0xc6ad8d,map:copperTexture,metalness:.58,roughness:.70});
}
/** A keeper's recurring hand-made repair: one weathered copper strap, exactly three rivets. */
export function createKeeperRepair({radius=.22,width=.16}={}){
 const group=new THREE.Group();group.name='Keeper copper repair — three rivets';
 const material=keeperCopper();
 const start=-Math.PI*.93,end=Math.PI*.93,shape=new THREE.Shape();shape.absarc(0,0,radius+.014,start,end,false);shape.lineTo(Math.cos(end)*radius,Math.sin(end)*radius);shape.absarc(0,0,radius,end,start,true);shape.closePath();const geometry=new THREE.ExtrudeGeometry(shape,{depth:width,bevelEnabled:true,bevelSegments:1,bevelSize:.004,bevelThickness:.004,curveSegments:20});geometry.translate(0,0,-width/2);geometry.rotateX(Math.PI/2);const band=new THREE.Mesh(geometry,material);band.name='Worn copper strap';group.add(band);
 for(let i=0;i<3;i++){const a=-Math.PI/2+(i-1)*.32,normal=new THREE.Vector3(Math.cos(a),0,-Math.sin(a)),rivet=new THREE.Mesh(new THREE.SphereGeometry(.025,8,5),material);rivet.scale.set(1,.40,1);rivet.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),normal);rivet.position.copy(normal.multiplyScalar(radius+.023));rivet.name=`Copper repair rivet ${i+1}`;group.add(rivet);}
 group.userData.rivets=3;return group;
}

// A repair strip wraps the exposed side of the split trunk. Sample the outer
// envelope of both the scanned and authored bark at each height on the strip.
export function fitKeeperRepair(group,bark,radius,height,heading){
 const face=new THREE.MeshBasicMaterial({side:THREE.DoubleSide});
 const surfaces=bark.map(g=>new THREE.Mesh(g,face)),ray=new THREE.Raycaster();
 const v=new THREE.Vector3(),dir=new THREE.Vector3(),up=new THREE.Vector3(0,1,0);
 const front=Math.PI/2-heading;
 function seat(a,dy,lift){
  dir.set(Math.cos(a),0,Math.sin(a));
  ray.set(v.set(0,height+dy,0),dir);
  const hits=ray.intersectObjects(surfaces,false);
  const r=(hits.at(-1)?.distance??radius)+lift;
  return new THREE.Vector3(r*dir.x,dy,r*dir.z);
 }
 const positions=[],uv=[],indices=[],columns=56,rows=5;
 for(let row=0;row<=rows;row++)for(let col=0;col<=columns;col++){
  const u=col/columns,t=row/rows;
  const round=Math.sqrt(Math.max(0,1-Math.pow(Math.max(0,1-Math.min(u,1-u)*38),2)));
  const dy=(t-.5)*(.145+.035*round)+.008*Math.sin((u-.5)*3);
  const point=seat(front+(u-.5)*1.42,dy,.012+.006*Math.sin(t*Math.PI));
  positions.push(point.x,point.y,point.z);uv.push(u,t);
  if(row<rows&&col<columns){
   const q=row*(columns+1)+col;indices.push(q,q+columns+1,q+1,q+1,q+columns+1,q+columns+2);
  }
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();
 const band=group.children[0];band.geometry.dispose();band.geometry=g;band.material.side=THREE.DoubleSide;
 for(let i=0;i<3;i++){
  const rivet=group.children[i+1],a=front+(i-1)*.42;
  rivet.position.copy(seat(a,(i===1?.012:-.012),.022));
  rivet.quaternion.setFromUnitVectors(up,dir);
 }
 face.dispose();return group;
}
