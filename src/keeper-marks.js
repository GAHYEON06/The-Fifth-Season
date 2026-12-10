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
