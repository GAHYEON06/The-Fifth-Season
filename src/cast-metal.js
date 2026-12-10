import * as THREE from 'three';

// One tileable casting surface shared by every metal fitting. The same tarnish
// boundary controls colour, roughness and the shallow relief left by corrosion.
export function castMetalSurface(){
 const size=256,rgba=new Uint8Array(size*size*4),finish=new Uint8Array(rgba.length);
 let seed=21937;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const layers=[4,9,19,43,83].map(n=>({n,v:Float32Array.from({length:n*n},random)}));
 function noise(layer,x,y){
  const {n,v}=layer,fx=x*n/size,fy=y*n/size,ix=Math.floor(fx),iy=Math.floor(fy);
  const u=fx-ix,w=fy-iy,s=u*u*(3-2*u),t=w*w*(3-2*w);
  const at=(i,j)=>v[((iy+j)%n)*n+(ix+i)%n];
  return (at(0,0)*(1-s)+at(1,0)*s)*(1-t)+(at(0,1)*(1-s)+at(1,1)*s)*t;
 }
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const i=4*(y*size+x),grain=random(),a=noise(layers[0],x,y),b=noise(layers[1],x,y),c=noise(layers[2],x,y),d=noise(layers[3],x,y),fine=noise(layers[4],x,y);
  const stain=.42*a+.28*b+.19*c+.11*d,oxide=THREE.MathUtils.smoothstep(stain,.36,.60);
  const pits=THREE.MathUtils.smoothstep(fine+.16*d,.77,.95);
  const speckle=(grain-.5)*24+(c-.5)*20-pits*48;
  rgba[i]=215-106*oxide+speckle;rgba[i+1]=166-36*oxide+speckle;rgba[i+2]=113+9*oxide+speckle;rgba[i+3]=255;
  finish[i]=145+(d-.5)*45+(grain-.5)*18-pits*100;finish[i+1]=142+oxide*95;
  finish[i+2]=45;finish[i+3]=255;
 }
 const texture=data=>{const t=new THREE.DataTexture(data,size,size);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return t;};
 const map=texture(rgba),relief=texture(finish);map.colorSpace=THREE.SRGBColorSpace;
 return {map,roughnessMap:relief,bumpMap:relief,bumpScale:.006};
}
