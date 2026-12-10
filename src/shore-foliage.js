import {BOUNDS,RIVER_HALF_WIDTH,START,TUTORIAL_STONES,riverX} from './core.js';

// The fir asset contains three offset saplings. Build low-volume bounds from its
// actual triangles, retaining offsets, gaps and each variant's different crown.
const groups=new WeakMap();
function surfaceBounds(geometry){
 if(groups.has(geometry))return groups.get(geometry);
 const p=geometry.attributes.position,ix=geometry.index;
 const result=new Map(),count=ix?ix.count:p.count;
 for(let i=0;i<count;i+=3){
  const a=ix?ix.getX(i):i,b=ix?ix.getX(i+1):i+1,c=ix?ix.getX(i+2):i+2;
  const xa=p.getX(a),xb=p.getX(b),xc=p.getX(c),za=p.getZ(a),zb=p.getZ(b),zc=p.getZ(c);
  const ya=p.getY(a),yb=p.getY(b),yc=p.getY(c);
  const key=[Math.floor((xa+xb+xc)/4.5),Math.floor((za+zb+zc)/4.5),Math.floor((ya+yb+yc)/4.5)].join('/');
  let box=result.get(key);if(!box){box=[Infinity,-Infinity,Infinity,-Infinity,Infinity,-Infinity];result.set(key,box);}
  box[0]=Math.min(box[0],xa,xb,xc);box[1]=Math.max(box[1],xa,xb,xc);
  box[2]=Math.min(box[2],za,zb,zc);box[3]=Math.max(box[3],za,zb,zc);box[4]=Math.min(box[4],ya,yb,yc);box[5]=Math.max(box[5],ya,yb,yc);
 }
 const list=[...result.values()];groups.set(geometry,list);return list;
}
const crossing=[START,...TUTORIAL_STONES];
function nearCrossing(x,z,rx,rz){
 for(let i=1;i<crossing.length;i++){
  const a=crossing[i-1],b=crossing[i];
  if(x+rx>=Math.min(a.x,b.x)-2.1&&x-rx<=Math.max(a.x,b.x)+2.1&&z+rz>=Math.min(a.z,b.z)-2.1&&z-rz<=Math.max(a.z,b.z)+2.1)return true;
 }
 return false;
}
function wetOrCrossing(x,z,rx,rz,y){
 if(y<4.25&&nearCrossing(x,z,rx,rz))return true;
 if(y>3||z+rz<BOUNDS.minZ||z-rz>BOUNDS.maxZ)return false;
 // The maximum lateral slope of the winding channel is 11/51 + 2.6/17.5.
 return Math.abs(x-riverX(z))<=RIVER_HALF_WIDTH+.25+rx+.365*rz;
}
export function foliageEntersRiver(parts,v,extraClearance){
 const sx=(v.s||1)*(v.sx||1),sy=(v.s||1)*(v.sy||1),sz=(v.s||1)*(v.sz||1);
 const cos=Math.cos(v.angle||0),sin=Math.sin(v.angle||0),y=v.y||0;
 const overlaps=(x0,x1,z0,z1,minY,maxY)=>{
  const x=(x0+x1)*sx/2,z=(z0+z1)*sz/2,rx=(x1-x0)*sx/2,rz=(z1-z0)*sz/2;
  const wx=v.x+cos*x+sin*z,wz=v.z-sin*x+cos*z;
  const hx=Math.abs(cos)*rx+Math.abs(sin)*rz,hz=Math.abs(sin)*rx+Math.abs(cos)*rz,low=y+sy*minY;
  return wetOrCrossing(wx,wz,hx,hz,low)||!!extraClearance?.(wx,wz,hx,hz,low,y+sy*maxY);
 };
 for(const {geometry} of parts){
  if(!geometry.boundingBox)geometry.computeBoundingBox();
  const {min,max}=geometry.boundingBox;
  if(overlaps(min.x,max.x,min.z,max.z,min.y,max.y)&&surfaceBounds(geometry).some(b=>overlaps(...b)))return true;
 }
 return false;
}
