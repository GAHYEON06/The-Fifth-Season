import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// The two uprights are the remains of carved monolithic shafts. Each has its own
// fracture height. Shallow grooves continue through the break and die into the capitals.
export function makeGardenStonework(stone){
 const pieces=[];
 let series=0;
 function add(g){
  const pos=g.attributes.position,norm=g.attributes.normal;
  const uv=[],colors=[];
  const tint=.9+.08*Math.sin(++series*17.13);
  for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
   const nx=Math.abs(norm.getX(i)),ny=Math.abs(norm.getY(i)),nz=Math.abs(norm.getZ(i));
   uv.push((nx>nz && nx>ny?z:x)*.85,(ny>nx&&ny>nz?z:y)*.85);
   const runoff=.5+.5*Math.sin(3.3*x+1.7*z+.13*Math.sin(y));
   const moss=Math.max(0,runoff-.25)*Math.exp(-Math.max(y,0)*.92);
   colors.push(tint*(1-.42*moss),tint*(1-.25*moss),tint*(1-.49*moss));
  }
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  pieces.push(g.index?g.toNonIndexed():g);
 }
 function shaft(side,levels,fluting){
  const count=48,v=[],ix=[];
  for(const [y,r] of levels)for(let i=0;i<count;i++){
   const a=i*2*Math.PI/count;
   const face=.95+.05*Math.cos(8*a);
   const groove=fluting ? .041*Math.max(0,Math.cos(8*a+.24)) : 0;
   const wear=.018*Math.sin(3*a+side*1.7)+.009*Math.sin(13*a+side)
       +.007*Math.sin(7*a+y*.8);
   const radius=r*face+wear-groove;
   const split=.024*Math.sin(2*a+side*.4)+.013*Math.sin(7*a);
   v.push(side*(1.46-.022*y)+Math.cos(a)*radius,y+split,.36+Math.sin(a)*radius*1.03);
  }
  for(let j=0;j<levels.length-1;j++)for(let i=0;i<count;i++){
   const a=j*count+i,b=j*count+(i+1)%count;ix.push(a,a+count,b,b,a+count,b+count);
  }
  for(let i=1;i<count-1;i++)ix.push(0,i,i+1,(levels.length-1)*count,(levels.length-1)*count+i+1,(levels.length-1)*count+i);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setIndex(ix);g.computeVertexNormals();add(g);
 }
 for(const side of [-1,1]){
  const split=side===1?1.86:1.23;
  shaft(side,[[-.14,.67],[.09,.67],[.16,.60],[.19,.59],[.23,.48],[.37,.46],[.44,.39]],false);
  shaft(side,[[.43,.38],[.56,.39],[.9,.385],[split-.018,.37]],true);
  shaft(side,[[split,.371],[2.49,.35],[2.86,.32],[2.94,.34]],true);
  shaft(side,[[2.93,.35],[2.98,.42],[3.025,.41],[3.08,.42],[3.19,.52],[3.27,.55],[3.32,.51]],false);
 }
 // Radial bed joints converge at the arch centre. A clipped outer corner on
 // selected stones exposes the previous course while the intrados remains continuous.
 const blocks=13;
 for(let i=0;i<blocks;i++){
  const a=i*Math.PI/blocks+.0008,b=(i+1)*Math.PI/blocks-.0008;
  const inner=1.25+.014*Math.sin(i*1.6),outer=1.68+.037*Math.sin(i*4.61)+(i===6 ? .10 : 0);
  const shape=new THREE.Shape();
  function vertex(angle,r,first=false){shape[first?'moveTo':'lineTo'](r*Math.cos(angle),3.31+r*.83*Math.sin(angle));}
  vertex(a,inner,true);vertex((a+b)/2,inner);vertex(b,inner);
  vertex(b,outer-((i===2||i===9) ? .145 : .045));vertex(b-.035,outer);vertex(a+.026,outer+.016);
  vertex(a,outer-.035);shape.closePath();
  const g=new THREE.ExtrudeGeometry(shape,{depth:.64+.04*Math.sin(i*5),bevelEnabled:true,bevelSegments:1,bevelSize:.014,bevelThickness:.018,curveSegments:1});
  g.translate(0,0,.028+.025*Math.sin(i*11));add(g);
 }
 stone.vertexColors=true;
 // Keep a pale limestone body in shadow, with damp streaks and mineral grain
 // shared across the shaft instead of re-starting a texture at every joint.
 stone.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 bellStone;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n bellStone=position;');
  shader.fragmentShader='varying vec3 bellStone;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    float wet=exp(-max(0.,bellStone.y)*1.1)*(.62+.31*sin(7.2*bellStone.x+5.8*bellStone.z));
    float grain=dot(diffuseColor.rgb,vec3(.23,.59,.18));
    vec3 limestone=mix(vec3(.13,.128,.104),vec3(.38,.37,.30),clamp(grain*2.8,0.,1.));
    diffuseColor.rgb=mix(limestone,diffuseColor.rgb,.46)*mix(vec3(1.),vec3(.52,.62,.47),wet);
  `);
 };
 stone.customProgramCacheKey=()=>'garden-cut-limestone';
 return new THREE.Mesh(mergeGeometries(pieces,false),stone);
}
