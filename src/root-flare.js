import * as THREE from 'three';

// Buttress roots have a tall crest at the collar and spread flat where they enter
// the soil. Smaller laterals peel away before the main root disappears.
export function makeRootFlare({count, radius, reach, phase, material, ground}) {
 const positions=[], colors=[], uvs=[], indices=[];
 const sides=16;
 function strand(path, width, height, seed, sections){
  const first=positions.length/3;
  for(let j=0;j<=sections;j++){
   const t=j/sections,center=path.getPoint(t),direction=path.getTangent(t);
   const lateral=new THREE.Vector3(-direction.z,0,direction.x).normalize();
   const base=Math.pow(1-t,.82),breadth=width*(.018+base),rise=height*(.012+Math.pow(1-t,1.42));
   for(let k=0;k<=sides;k++){
    const a=2*Math.PI*k/sides, top=Math.sin(a);
    const fold=1+.11*Math.sin(5*a+seed+t*1.17)+.07*Math.cos(3*a-seed-t*.9);
    const s=Math.cos(a)*breadth*fold;
    const x=center.x+lateral.x*s,z=center.z+lateral.z*s;
    const soil=ground?ground(x,z)*THREE.MathUtils.smoothstep(Math.hypot(x,z),0,radius):0;
    positions.push(x,center.y+top*rise*fold+soil,z);
    const exposed=Math.max(0,top);
    const shade=.65+.27*exposed+.09*Math.cos(5*a+seed+t*1.17);
    const moss=THREE.MathUtils.smoothstep(t,.23,.8)*exposed*(.5+.26*Math.sin(seed+4*a+10*t)+.21*Math.cos(seed+7*a-27*t));
    colors.push(shade*(.99-.58*moss),shade*(.93+.12*t+.36*moss),shade*(.86+.07*t-.48*moss));
    uvs.push(k/sides,t*1.65);
    if(j && k){const q=first+j*(sides+1)+k;indices.push(q-sides-2,q-1,q,q-sides-2,q,q-sides-1);}
   }
  }
 }
 for(let i=0;i<count;i++){
  const seed=phase+i*2.39996,a=2*Math.PI*i/count+.12*Math.sin(seed);
  const along=new THREE.Vector3(Math.cos(a),0,Math.sin(a)),across=new THREE.Vector3(-along.z,0,along.x);
  const span=reach*(.77+.22*(1+Math.cos(seed)));
  const point=(distance,side,y)=>new THREE.Vector3(along.x*distance+across.x*side,y,along.z*distance+across.z*side);
  const sweep=Math.sin(seed*1.3)*span*.15;
  const path=new THREE.CatmullRomCurve3([
   point(radius*.54,0,radius*.53),point(radius*.94,sweep*.13,radius*.27),
   point(span*.55,sweep,.065),point(span*.79,sweep*.72,.018),point(span,sweep*.9,-.24)
  ]);
  strand(path,radius*(.35+.09*Math.cos(seed)),radius*(.78+.12*Math.sin(seed)),seed,16);
  if(i%2===0){
   const base=path.getPoint(.51),tip=path.getPoint(.78),sign=Math.sin(seed+.48)>0?1:-1;
   const branch=new THREE.CatmullRomCurve3([base,base.clone().lerp(tip,.5).addScaledVector(across,sign*.2),
    tip.clone().addScaledVector(across,sign*.42),point(span*.96,sweep+sign*.69,-.24)]);
   strand(branch,radius*.115,radius*.12,seed+2,9);
  }
 }
 const geo=new THREE.BufferGeometry();
 geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
 geo.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));geo.setIndex(indices);geo.computeVertexNormals();
 const mesh=new THREE.Mesh(geo,material);mesh.castShadow=mesh.receiveShadow=true;mesh.name='Soil-embedded fluted root flare';
 mesh.userData.seasonSurface='bark';return mesh;
}
