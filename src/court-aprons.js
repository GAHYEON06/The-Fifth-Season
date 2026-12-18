// Local plan drawn as centre lines. Each thickened segment drives both
// movement and the visible stone footing. No random calls affect placement.
export function courtAprons(rooms,localPoint){
 const result=[];
 for(const r of rooms){
  const segment=(key,x,z,u,v,thickness,height)=>{
   const length=Math.hypot(u-x,v-z),point=localPoint(r,(x+u)/2,(z+v)/2);
   // Align local +X to the line, preserving the room's right-handed frame.
   const dx=(r.dx*(u-x)-r.dz*(v-z))/length,dz=(r.dz*(u-x)+r.dx*(v-z))/length;
   result.push(Object.freeze({...point,dx,dz,halfWidth:length/2,halfDepth:thickness/2,
    apron:key,height,chapter:r.chapter,id:'apron-'+r.chapter+'-'+result.length}));
  };
  for(const s of [-1,1]){
   if(r.chapter===1){
    segment('ramp',s*5,-5.69,s*6.1,-9.22,.87,2.4);
    segment('obelisk',s*5.39,-9.37,s*6.88,-9.37,1.24,s===1?6.28:4.18);
   }else if(r.chapter===2){
    // A collapsed western bay and a surviving elevated eastern aqueduct.
    segment('duct',s*5.76,-5.65,s*5.76,s===1?-10.4:-8.19,1.08,s===1?5.56:3.22);
    segment('pump',s*6.88,-3.3,s*9.46,-3.3,1.28,4.87);
   }else if(r.chapter===3){
    for(const z of [-4.34,-.54,3.26])segment('spur',s*6.84,z,s*(s===1?9.18:7.77),z,.86,5.74);
    segment('lancet',s*5.34,-5.67,s*5.34,-8.45,.87,s===1?6.9:5.48);
   }else if(r.chapter===4){
    for(let i=0;i<3;i++){
     const x=4.86+i*1.28;
     segment('weir',s*x,-5.16+i*.38,s*x,-7.39+i*.45,1.26,2.02+i*1.38);
    }
    segment('weir',s*6.8,-3.07,s*7.82,-3.07,2.13,3.48);
   }else if(r.chapter===5){
    // Segmented apses sweep around the side towers. The two approaches
    // on the south-east stay open for the walk back from the ice house.
    const point=i=>[s*(6.42+1.22*Math.sin(Math.PI*i/6)),.34-5.95*Math.cos(Math.PI*i/6)];
    for(let i=0;i<6;i++)segment('apse',...point(i),...point(i+1),.74,3.78+.62*Math.sin(i*1.8));
    segment('star',s*5.53,-5.71,s*6.54,-6.76,.97,5.39);
   }
  }
 }
 return result;
}

export function buildCourtAprons(walls,place,cut,wedge,block){
 for(const wall of walls){
  if(!wall.apron)continue;
  const w=wall.halfWidth,d=wall.halfDepth,h=wall.height;
  const put=(poly,depth=d)=>place(wall,cut(poly,depth*2,.033),0,0,-depth);
  const tier=(y,wid,halfDepth,t)=>block(wall,0,y+t/2,0,wid*2,t,halfDepth*2,0,.86);
  const base=wall.apron==='duct'?1.12:wall.apron==='ramp'?1.01:1.47;
  for(let j=0;j<3;j++){
   const n=Math.max(1,Math.ceil(2*w/(j===1?1.12:1.41))),pitch=w*2/n;
   for(let i=0;i<n;i++)block(wall,-w+pitch*(i+.5),base*(j+.5)/3,0,pitch-.015,base/3,d*2-.012,.009*Math.sin(i+j),.72+.1*Math.cos(j*2+i));
  }
  tier(base,w+.055,d+.054,.15);
  switch(wall.apron){
   case 'ramp':
    put([[-w,base],[w,base],[w,1.44],[-w,2.87]]);
    put([[-w,2.85],[w,1.42],[w,1.64],[-w,3.07]],d+.068);
    break;
   case 'obelisk':
    tier(1.61,w,d,.32);
    put([[-w*.82,1.91],[w*.82,1.91],[w*.48,h-.6],[0,h],[-w*.48,h-.6]],d*.78);
    for(const y of [2.1,2.34,h-.67])tier(y,w*(y<2.4?.83:.53),d*.89,.107);
    break;
   case 'duct':{
    const rad=w-.29,y=h-rad-.54;
    for(const side of [-1,1])block(wall,side*(w-.16),(base+y)/2,0,.41,y-base,d*1.88,0,.84);
    for(let i=0;i<9;i++)place(wall,wedge(rad,rad+.32,Math.PI*i/9+.014,Math.PI*(i+1)/9-.014,d*1.68),0,y,-d*.84);
    tier(h-.26,w+.06,d+.1,.32);
    for(const side of [-1,1])block(wall,0,h+.21,side*d*.83,w*2,.36,d*.4,0,.76);
    break;
   }
   case 'pump':
   case 'spur':
    put([[-w,base],[w,base],[w,2.07],[w*.3,2.45],[-w*.5,h-.42],[-w,h]]);
    put([[-w,h-.16],[-w*.5,h-.59],[w*.3,2.35],[w*.42,2.64],[-w*.44,h-.13],[-w,h+.24]],d+.08);
    break;
   case 'lancet':
    for(const side of [-1,1]){
     const poly=[[w*.54,base],[w,base],[w,3.73],[w*.74,h-1.03],[0,h],[0,h-.77],[w*.44,h-1.56],[w*.54,3.48]];
     put(poly.map(([x,y])=>[x*side,y]));
     block(wall,side*.78*w,3.42,0,w*.55,.23,d*2.23,0,.85);
    }
    break;
   case 'weir':
    put([[-w,base],[w,base],[w,h-.18],[-w*.86,h-.18]]);
    tier(h-.19,w+.06,d+.064,.26);
    break;
   case 'apse':
   case 'star':
    put([[-w*.45,base],[w*.45,base],[w*.38,h-.32],[w*.62,h],[-w*.62,h],[-w*.38,h-.32]]);
    tier(h,w+.14,d+.095,.23);
    if(wall.apron==='star')put([[-w*.67,h+.19],[w*.67,h+.19],[0,h+1.68]],d*.65);
    break;
  }
 }
}
