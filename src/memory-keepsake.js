import * as THREE from 'three';

/** Original three-rivet seed-case. Waiting, carried and settled have distinct silhouettes. */
export function createMemoryKeepsake(){
 const group=new THREE.Group();group.name='The keeper’s three-rivet seed-case';
 const copper=new THREE.MeshStandardMaterial({color:0xb67d51,roughness:.62,metalness:.45});
 const brass=new THREE.MeshStandardMaterial({color:0xd8b078,roughness:.52,metalness:.48});
 const body=new THREE.Mesh(new THREE.CylinderGeometry(.17,.15,.22,12),copper);body.position.y=.11;group.add(body);
 for(let i=0;i<3;i++){const rivet=new THREE.Mesh(new THREE.SphereGeometry(.023,6,4),brass);rivet.position.set((i-1)*.087,.115,-.154);group.add(rivet);}
 const lid=new THREE.Group();lid.position.set(0,.22,.15);group.add(lid);
 const cover=new THREE.Mesh(new THREE.CylinderGeometry(.178,.178,.025,12),copper);cover.position.z=-.15;lid.add(cover);
 const shoot=new THREE.Group();group.add(shoot);const green=new THREE.MeshStandardMaterial({color:0x769565,roughness:1});
 const stem=new THREE.Mesh(new THREE.CylinderGeometry(.012,.017,.26,5),green);stem.position.y=.28;shoot.add(stem);
 for(const side of [-1,1]){const leaf=new THREE.Mesh(new THREE.SphereGeometry(.075,7,5),green);leaf.scale.set(1,.25,.5);leaf.rotation.z=side*.45;leaf.position.set(side*.048,.36,0);shoot.add(leaf);}
 const motes=new THREE.Group();group.add(motes);for(let i=0;i<4;i++){const dot=new THREE.Mesh(new THREE.SphereGeometry(.014,4,3),new THREE.MeshBasicMaterial({color:0xf2d09a}));dot.position.set(Math.cos(i*1.57)*.24,.28+(i%2)*.09,Math.sin(i*1.57)*.24);motes.add(dot);}
 let mode='waiting';
 function setMode(next){mode=next;group.visible=next!=='claimed';motes.visible=next==='waiting';shoot.visible=next==='settled';lid.rotation.x=next==='settled'?-.82:0;copper.color.setHex(next==='settled'?0x657d65:0xb67d51);}
 setMode(mode);return {group,setMode,status:()=>({mode,visible:group.visible,particles:motes.visible,open:mode==='settled'})};
}
