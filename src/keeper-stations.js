import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const inkDrawings = [
  // Pen sketches from the keeper's bench, as paths on the left page.
  ['M42 70 Q47 56 62 68 L80 123 Q77 133 65 127 Z','M49 72 Q53 65 60 75 L71 109','M39 92 L75 82 M45 102 L77 92'],
  ['M28 98 Q30 79 56 69 Q58 94 28 98 Z M51 105 Q65 79 82 89 Q79 111 51 105 Z','M29 98 L51 76 M54 104 L78 91'],
  ['M30 75 Q47 69 66 74 L62 105 Q48 116 35 102 Z','M67 78 C89 69 88 99 65 100 M32 78 Q49 85 65 76','M26 115 Q46 119 72 112'],
  ['M23 90 Q49 115 83 85 Q76 116 55 118 Q36 117 23 90 Z','M24 94 Q46 111 74 103 M31 103 Q57 99 77 88 M32 93 L65 111','M41 92 Q38 76 48 74 Q57 77 52 92 M55 94 Q53 72 61 73 Q70 78 69 88'],
  ['M23 108 L70 66 L76 72 L31 115 Z M62 69 L72 59 L81 68 L74 77','M28 94 Q16 84 26 75 M22 97 Q3 84 16 70 M77 85 Q87 92 79 101'],
  ['M36 119 Q54 98 50 66 M49 88 Q68 82 80 61 Q60 60 49 88 Z','M47 102 Q37 80 21 81 Q28 101 47 102 Z M53 85 L74 66']
];
export function letterSketch(id){
 const canvas=document.createElement('canvas');
 canvas.width=180;canvas.height=180;canvas.className='letter-sketch';
 canvas.setAttribute('aria-hidden','true');
 const ctx=canvas.getContext('2d');
 ctx.scale(2,2);ctx.translate(-5,-48);
 ctx.strokeStyle='#67492e';ctx.lineWidth=1.65;ctx.lineJoin='round';ctx.lineCap='round';
 for(const stroke of inkDrawings[id])ctx.stroke(new Path2D(stroke));
 return canvas;
}
const chapterMarks=['I','II','III','IV','V','VI'];

function notebookTexture(id){
 if(typeof document==='undefined')return null;
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=320;
 const c=canvas.getContext('2d');if(!c)return null;
 c.scale(2,2);
 const wash=c.createLinearGradient(0,0,250,35);
 for(const [p,color] of [[0,'#b6a17a'],[.12,'#e4d4ac'],[.43,'#deccab'],[.5,'#aa906d'],[.56,'#e9d8b4'],[1,'#d7c397']])wash.addColorStop(p,color);
 c.fillStyle=wash;c.fillRect(0,0,256,160);
 let seed=217+id;
 const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 for(let i=0;i<2100;i++){c.fillStyle=rand()<.5?'rgba(104,78,52,.12)':'rgba(255,245,213,.23)';c.fillRect(rand()*256,rand()*160,rand()*1.7+.1,.4);}
 c.strokeStyle='#665c45';c.lineWidth=1.75;c.lineCap='round';c.lineJoin='round';
 for(const path of inkDrawings[id])c.stroke(new Path2D(path));
 c.fillStyle='#766546';c.font='italic 13px Georgia';c.fillText(chapterMarks[id],34,45);
 // Broken pen strokes follow a real baseline so the page still reads at grazing angles.
 for(let row=0;row<9;row++){const end=225-rand()*17;let x=146;const y=42+row*8;
   while(x<end){const w=3+rand()*10;c.lineWidth=.6+rand()*.28;c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+w*.19,y+2,x+w*.39,y-3,x+w*.62,y);c.lineTo(x+w,y-.5);c.stroke();x+=w+1.5+rand()*3;}}
 c.strokeStyle='#9e8055';c.lineWidth=.6;c.beginPath();c.moveTo(20,134);c.lineTo(91,134);c.stroke();
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=4;return texture;
}

// The low lectern sits beside the point where the traveller reads, clear of its approach.
export function createKeeperStation(id,stoneSource){
 const group=new THREE.Group();group.name='Keeper letter stand '+chapterMarks[id];
 const material=(color,metalness=0,roughness=.83)=>new THREE.MeshStandardMaterial({color,metalness,roughness});
 const copper=material(0x957253,.37),iron=material(0x505553,.38),wood=material(0x69553d),twig=material(0x73614c),blue=material(0x39727c,0,.30),leather=material(0x623f30),paper=material(0xd0bd98);
 const stone=stoneSource.clone();stone.vertexColors=false;stone.color.multiplyScalar(.88);
 const block=new RoundedBoxGeometry(1,1,1,1,.07),pebble=new THREE.IcosahedronGeometry(1,1);
 const pieces=new Map();
 function part(geo,mat,x,y,z,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0){
  const q=new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz));
  const transformed=geo.clone().applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),q,new THREE.Vector3(sx,sy,sz)));
  const copy=transformed.index?transformed.toNonIndexed():transformed;
  copy.deleteAttribute('uv1');if(!pieces.has(mat))pieces.set(mat,[]);pieces.get(mat).push(copy);
 }
 function cord(points,radius,mat){const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));part(new THREE.TubeGeometry(curve,12,radius,5,false),mat,0,0,0);}
 // Weathered slabs have a deliberate overhang and leave a dark joint under the cap.
 part(block,stone,.02,.23,.025,.87,.52,.52,0,.04,-.035);
 part(block,stone,.0,.60,.025,.78,.34,.48,0,-.08,.02);
 part(block,stone,0,.80,0,1.18,.16,.66,0,.012,0);
 const book=new THREE.Group();book.rotation.set(.0,.12,0);book.position.set(-.17,.89,-.032);group.add(book);
 const bookTexture=notebookTexture(id);
 const cover=new THREE.Mesh(block,leather);cover.scale.set(.52,.034,.345);book.add(cover);
 const pages=new THREE.Mesh(block,paper);pages.position.y=.019;pages.scale.set(.49,.025,.319);book.add(pages);
 const faceMaterial=material(0xffffff);faceMaterial.map=bookTexture;faceMaterial.roughness=1;
 const faceGeo=new THREE.PlaneGeometry(.49,.319,12,6);
 const pos=faceGeo.attributes.position;
 for(let i=0;i<pos.count;i++){const x=pos.getX(i),y=pos.getY(i);pos.setZ(i,.014*Math.sin(Math.PI*Math.min(1,Math.abs(x)/.245))+.002*Math.sin(18*y+x*9));}
 faceGeo.computeVertexNormals();const face=new THREE.Mesh(faceGeo,faceMaterial);face.rotation.set(-Math.PI/2,0,Math.PI);face.position.y=.034;book.add(face);
 // A pressed leather tie slips out from under the journal onto the lip.
 cord([[-.25,.89,-.17],[-.23,.89,-.25],[-.24,.883,-.29],[-.26,.84,-.327]],.008,leather);
 const x=.30,y=.883,z=.02;
 if(id===0||id===1){
  part(block,id===0?copper:iron,x,y+.022,z,.24,.038,.10,0,.21,0);
  for(let i=0;i<3;i++)part(pebble,copper,x-.071+i*.072,y+.044,z+.017-i*.014,.014,.008,.014);
  if(id===1)for(let i=0;i<2;i++)part(pebble,wood,x-.06+i*.10,y+.021,z-.113,.034,.022,.047,0,i*1.3,0);
 }else if(id===2){
  // A turned, glazed vessel with a hollow interior and a missing chip along one lip.
  const profile=[[0,0],[.062,0],[.075,.016],[.090,.137],[.089,.148],[.078,.149],[.068,.033],[0,.023]];
  const cup=new THREE.LatheGeometry(profile.map(([a,b])=>new THREE.Vector2(a,b)),40);
  const p=cup.attributes.position;for(let i=0;i<p.count;i++)if(p.getY(i)>.13&&p.getZ(i)<-.065&&p.getX(i)>.01&&p.getX(i)<.044)p.setY(i,p.getY(i)-.023);
  cup.computeVertexNormals();part(cup,blue,x,y,z);cord([[x+.082,y+.119,z],[x+.138,y+.123,z],[x+.143,y+.084,z],[x+.082,y+.048,z]],.013,blue);
 }else if(id===3){
  for(let i=0;i<12;i++){const a=i*2.399,pts=[];for(let j=0;j<8;j++){const b=a+j*.54,r=.092+.012*Math.sin(j*2+i);pts.push([x+Math.cos(b)*r,y+.018+i*.005+.010*Math.sin(j+i),z+Math.sin(b)*r*.81]);}cord(pts,.005,twig);}
  for(let i=0;i<2;i++)part(pebble,paper,x-.029+i*.045,y+.053,z+.022-i*.030,.025,.035,.024,.23);
  cord([[x-.08,y+.051,z],[x-.09,y+.068,z-.039],[x-.055,y+.066,z-.067],[x-.018,y+.061,z-.052]],.009,blue);
 }else if(id===4){
  part(block,leather,x,y+.012,z,.19,.024,.14,0,.24,0);
  part(new THREE.CylinderGeometry(.022,.019,.235,10),iron,x,y+.043,z,1,1,1,1.46,.13,-.78);
  part(pebble,copper,x+.067,y+.047,z-.075,.037,.030,.031);
 }else{
  cord([[x-.106,y+.022,z-.11],[x-.040,y+.038,z-.03],[x+.01,y+.053,z+.025],[x+.074,y+.064,z+.105]],.021,twig);
  cord([[x-.003,y+.053,z+.02],[x-.047,y+.086,z+.068],[x-.079,y+.11,z+.10]],.009,twig);
  const bud=material(0x889c62);part(pebble,bud,x-.079,y+.115,z+.098,.017,.031,.016,0,0,.45);
 }
 for(const [mat,geos] of pieces){const geometry=mergeGeometries(geos);const mesh=new THREE.Mesh(geometry,mat);mesh.receiveShadow=true;group.add(mesh);for(const g of geos)g.dispose();}
 return group;
}
