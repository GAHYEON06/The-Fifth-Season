import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const v=(x,y,z)=>new THREE.Vector3(x,y,z);
const colours={bronze:0x896447,edge:0xbb9568,oxide:0x49685b,iron:0x494b41};

// Cast ribs, leaves and clamps share a batch. Patches of verdigris follow the
// shape, so even the least worn parts of the metal retain a little tonal variation.
function castBatch(name){
 const pieces=[],bronzeOxide=new THREE.Color(colours.oxide);
 function add(geo,tint=colours.bronze){
  const g=geo.index?geo.toNonIndexed():geo;
  const pos=g.getAttribute('position'),base=new THREE.Color(tint),colour=base.clone(),rgb=[];
  g.deleteAttribute('uv');
  for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
   const grain=.5+.25*Math.sin(32*x+8*y+14*z)+.25*Math.sin(9*x-13*y+28*z);
   colour.copy(base).lerp(bronzeOxide,Math.max(0,grain-.52)*1.25).multiplyScalar(.87+.21*grain);
   rgb.push(colour.r,colour.g,colour.b);
  }
  g.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));pieces.push(g);
 }
 function rib(points,r,tint,sides=6){
  const curve=new THREE.CatmullRomCurve3(points);
  add(new THREE.TubeGeometry(curve,Math.max(6,points.length*3),r,sides,false),tint);
 }
 function finish(){
  const m=new THREE.Mesh(mergeGeometries(pieces),new THREE.MeshStandardMaterial({
   vertexColors:true,metalness:.49,roughness:.52,side:THREE.DoubleSide
  }));
  m.name=name;m.castShadow=true;m.receiveShadow=true;return m;
 }
 return {add,rib,finish};
}

// A small tile wraps the cast shell. Green oxide collects in rain tracks;
// the rolled lower lip stays smoother than the shoulders and pits.
function ageBellShell(material){
 const width=192,height=128,data=new Uint8Array(width*height*4);
 const grain=(x,y)=>{const n=Math.sin(x*37.27+y*79.31)*17421.59;return n-Math.floor(n);};
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const t=y/(height-1),a=x/width*Math.PI*2,index=(y*width+x)*4;
  const patch=.46*Math.sin(a*3+2*t)+.30*Math.sin(a*7-8*t)+.24*Math.cos(a*13+3*Math.sin(t*5));
  const pores=grain(x,y),oxidation=Math.max(0,Math.min(1,(patch+.21*pores-.06)*1.8));
  const lip=Math.exp(-((t-.045)**2)/.001);
  const v=.84+.11*pores+.05*Math.sin(t*187+Math.sin(a*3));
  data[index]=v*(159-81*oxidation+28*lip);
  data[index+1]=v*(113-7*oxidation+23*lip);
  data[index+2]=v*(76+15*oxidation+16*lip);
  data[index+3]=255;
 }
 const texture=new THREE.DataTexture(data,width,height,THREE.RGBAFormat);
 texture.colorSpace=THREE.SRGBColorSpace;texture.wrapS=THREE.RepeatWrapping;
 texture.magFilter=THREE.LinearFilter;texture.minFilter=THREE.LinearMipmapLinearFilter;texture.generateMipmaps=true;texture.needsUpdate=true;
 material.color.setHex(0xffffff);material.map=texture;material.metalness=.48;material.roughness=.57;
}

// The forked tree still carries the moving bell. A fixed pair of wrought branches
// springs from the pier capitals, filling the otherwise blank opening above it.
export function dressBellGarden(group,bell,bellMesh){
 const arch=castBatch('The founders’ flowering bronze screen');
 for(const side of [-1,1]){
  const at=(x,y,z)=>v(side*x,y,z);
  for(const z of [-.11,.74]){
   arch.rib([at(1.31,2.88,z),at(1.23,3.16,z),at(.98,3.44,z),at(.55,3.70,z),at(.13,4.23,z),at(0,4.45,z)],.045,colours.bronze);
   // Paired water-lily leaves, pierced through to the sky.
   for(const [x,y,length] of [[1.17,3.23,.48],[.92,3.48,.64],[.53,3.76,.47]]){
    arch.rib([at(x,y,z),at(x+.16,y+.20,z),at(x+.12,y+length,z),at(x-.035,y+.23,z),at(x,y,z)],.031,colours.edge);
    arch.rib([at(x,y,z),at(x-.18,y+.03,z),at(x-.39,y+.17,z),at(x-.13,y+.14,z),at(x,y,z)],.022,colours.oxide);
   }
   const clamp=new THREE.BoxGeometry(.34,.105,.10);
   clamp.translate(side*1.28,2.98,z);arch.add(clamp,colours.iron);
  }
 }
 group.add(arch.finish());
 const relief=castBatch('Water lilies cast into the bell skirt');
 function hoop(radius,y,width,tint){
  const rim=new THREE.TorusGeometry(radius,width,6,32);
  rim.rotateX(Math.PI/2);rim.translate(0,y,0);relief.add(rim,tint);
 }
 hoop(.292,-.49,.012,colours.edge);hoop(.398,-.729,.014,colours.edge);
 // Every petal follows the changing radius of the bronze shell.
 for(let i=0;i<12;i++){
  const angle=i*Math.PI/6;
  const onBell=(offset,y)=>{
   const radius=.296+(-y-.49)*.40;
   return v(Math.sin(angle+offset)*radius,y,Math.cos(angle+offset)*radius);
  };
  relief.rib([onBell(0,-.71),onBell(-.15,-.63),onBell(0,-.52),onBell(.15,-.63),onBell(0,-.71)],.009,colours.edge,5);
 }
 // Dark inner skin and pendant make the mouth read as hollow when seen from below.
 const inner=[v(.432,-.804,0),v(.361,-.70,0),v(.269,-.47,0),v(.196,-.23,0),v(.03,-.085,0)];
 relief.add(new THREE.LatheGeometry(inner.reverse().map(p=>new THREE.Vector2(p.x,p.y)),24),colours.iron);
 relief.rib([v(0,-.12,0),v(.006,-.50,.003),v(.012,-.83,.006)],.021,colours.bronze);
 const pear=new THREE.SphereGeometry(.073,12,8);pear.scale(.84,1.2,.84);pear.translate(.012,-.844,.006);relief.add(pear,colours.edge);
 const reliefMesh=relief.finish();bell.add(reliefMesh);
 ageBellShell(bellMesh.material);
 return reliefMesh;
}
