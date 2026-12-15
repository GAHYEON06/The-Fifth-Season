import * as THREE from 'three';

// Tileable relief for the generated wood, whose UVs run around each limb.
// Broken longitudinal furrows meander between raised plates of outer bark.
export function createWoodgrain(){
 const width=256,height=512;
 const colour=document.createElement('canvas'),relief=document.createElement('canvas');
 for(const c of [colour,relief]){c.width=width;c.height=height;}
 const ctx=colour.getContext('2d'),bump=relief.getContext('2d');
 const rgb=ctx.createImageData(width,height),grey=bump.createImageData(width,height);
 const tau=2*Math.PI;
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const u=x/width*tau,v=y/height*tau,i=4*(y*width+x);
  const drift=.66*Math.sin(v+2*u)+.31*Math.sin(2*v-3*u)+.13*Math.sin(5*v+u);
  const split=(1-Math.abs(Math.sin(7*u+drift)))**6;
  const fine=(1-Math.abs(Math.sin(19*u+.72*Math.sin(3*v+u))))**8;
  const broken=.52+.48*Math.sin(5*v+3*u+drift);
  const grain=.5+.5*Math.sin(59*u+3*Math.sin(13*v+5*u));
  const h=.65-.40*split-.22*fine*broken+.065*grain;
  const light=78+67*h+10*Math.sin(3*u+Math.sin(v));
  rgb.data.set([light,light*.90,light*.75,255],i);
  const g=Math.round(255*h);grey.data.set([g,g,g,255],i);
 }
 ctx.putImageData(rgb,0,0);bump.putImageData(grey,0,0);
 const map=new THREE.CanvasTexture(colour),bumpMap=new THREE.CanvasTexture(relief);
 for(const t of [map,bumpMap]){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;}
 map.colorSpace=THREE.SRGBColorSpace;
 return {map,bumpMap,bumpScale:.012};
}
