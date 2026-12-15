import * as THREE from 'three';

// Tileable relief for the generated wood, whose UVs run around each limb.
// Broken longitudinal furrows meander between raised plates of outer bark.
export function createWoodgrain(){
 const width=256,height=512;
 const colour=document.createElement('canvas'),relief=document.createElement('canvas');
 for(const c of [colour,relief]){c.width=width;c.height=height;}
 const ctx=colour.getContext('2d'),bump=relief.getContext('2d');
 const rgb=ctx.createImageData(width,height),grey=bump.createImageData(width,height);
 // Periodic noise keeps the grain continuous around a cylindrical trunk.
 function noise(u,v,n){
  const x=u*n,y=v*n,ix=Math.floor(x),iy=Math.floor(y);
  function value(a,b){
   const t=Math.sin(((a+n)%n)*19.13+((b+n)%n)*72.87)*43758.54;
   return t-Math.floor(t);
  }
  const smooth=f=>f*f*(3-2*f);
  const a=smooth(x-ix),b=smooth(y-iy);
  return (1-b)*((1-a)*value(ix,iy)+a*value(ix+1,iy))+b*((1-a)*value(ix,iy+1)+a*value(ix+1,iy+1));
 }
 const tau=2*Math.PI;
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const u=x/width*tau,v=y/height*tau,i=4*(y*width+x);
  const drift=.66*Math.sin(v+2*u)+.31*Math.sin(2*v-3*u)+.13*Math.sin(5*v+u);
  const split=(1-Math.abs(Math.sin(7*u+drift)))**6;
  const fine=(1-Math.abs(Math.sin(19*u+.72*Math.sin(3*v+u))))**8;
  const broken=.52+.48*Math.sin(5*v+3*u+drift);
  const grain=.5+.5*Math.sin(59*u+3*Math.sin(13*v+5*u));
  const plate=Math.sin(23*u+drift*4+Math.sin(8*v+u));
  const fleck=Math.sin(81*u+47*v)*Math.sin(75*v-19*u);
  const h=.63-.32*split-.17*fine*broken+.043*grain+.065*plate+.045*fleck;
  const warp=noise(x/width,y/height,8)-.5;
  const a=x/width+warp*.03,b=y/height+warp*.012;
  const plates=noise(a,b,16)*.58+noise(a,b,32)*.27+noise(a,b,64)*.15;
  const cracks=Math.max(0,1-24*Math.abs(plates-.44));
  const reliefHeight=h+.26*(plates-.5)-.19*cracks;
  const light=57+86*reliefHeight+8*Math.sin(3*u+Math.sin(v))+42*(plates-.5)+18*(noise(a,b,128)-.5);
  rgb.data.set([light,light*.90,light*.75,255],i);
  const g=Math.round(255*reliefHeight);grey.data.set([g,g,g,255],i);
 }
 ctx.putImageData(rgb,0,0);bump.putImageData(grey,0,0);
 const map=new THREE.CanvasTexture(colour),bumpMap=new THREE.CanvasTexture(relief);
 for(const t of [map,bumpMap]){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;}
 map.colorSpace=THREE.SRGBColorSpace;
 return {map,bumpMap,bumpScale:.006};
}
