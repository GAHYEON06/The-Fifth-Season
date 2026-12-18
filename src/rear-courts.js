// Cut into the shared monument batch. All projecting mouldings sit above the
// passage and every upright lands on the old jambs or their adjoining wall.
export function carveRearCourts(rooms,place,cut,wedge){
 const pi=Math.PI;
 for(const r of rooms){
  const at=(geometry,x=0,y=0,z=-1)=>place(r,geometry,x,y,r.backZ+z);
  const slab=(points,z=-1,depth=.48)=>at(cut(points,depth,.036),0,0,z);
  const mirror=(points,z,d)=>{for(const s of [-1,1])slab(points.map(([x,y])=>[s*x,y]),z,d);};
  function course(y,w,h,z=-1.08){
   slab([[-w+.15,y],[w-.15,y],[w,y+h*.6],[w-.03,y+h],[-w+.03,y+h],[-w,y+h*.55]],z,1.87);
  }
  function ring(y,rad,thick,n,lo=0,hi=pi,z=-1.12){
   for(let j=0;j<n;j++){
    const da=(hi-lo)/n;
    at(wedge(rad,rad+thick+.04*Math.sin(j*2.3),lo+j*da+.016,lo+(j+1)*da-.016,.53),0,y,z+.028*Math.sin(j));
   }
  }
  // The bases below are built by courts.js from the same collider list.
  const column=(x,z,y,h,w)=>{
   const profile=[[-w,y],[w,y],[w,y+.14],[w*.69,y+.3],[w*.61,h-.24],[w,h-.16],[w,h],[-w,h],[-w,h-.16],[-w*.61,h-.24],[-w*.69,y+.3],[-w,y+.14]];
   at(cut(profile,w*1.56,.028),x,0,z-r.backZ-w*.78);
  };
  if(r.chapter===1){
   for(const z of [-2.56,-.08,4.77])column(-3.72,z,.59,z>3?2.22:3.42,.42);
   for(let i=0;i<9;i++)place(r,wedge(1.23,1.54,pi*i/9+.016,pi*(i+1)/9-.016,.52).rotateY(pi/2),-3.98,3.42,-1.32);
  }else if(r.chapter===2){
   for(const x of [-2.44,2.44]){
    column(x,.14,.23,3.08,.31);
    column(x,-.24,.24,1.2,.28);
   }
   for(let i=0;i<13;i++)at(wedge(2.43,2.79,pi*i/13+.013,pi*(i+1)/13-.013,.54),0,3.08,-r.backZ-.13);
  }else if(r.chapter===3){
   for(const z of [1.48,4.14])for(const sign of [-1,1]){
    column(1.63*sign,z,.59,2.9,.37);
    const rib=[[1.32,2.83],[1.61,2.83],[1.48,3.81],[.94,4.86],[0,5.65],[0,5.25],[.74,4.59],[1.18,3.68]];
    slab(rib.map(([x,y])=>[sign*x,y]),z-r.backZ-.24,.48);
   }
  }else if(r.chapter===4){
   for(const side of [-1,1]){
    for(const [x,z,h] of [[4.68,-.78,2.61],[2.66,.83,1.78],[1.49,1.61,.92]]){
     const w=x>4?.88:x>2?.57:.32;
     slab([[x-w,.24],[x+w,.24],[x+w,h],[x-w*.58,h],[x-w*.5,h-.21]].map(([u,y])=>[side*u,y]),z-r.backZ-.28,.56);
    }
   }
  }else{
   // Columns carry a perforated horizontal drum. Its opening frames the sky.
   for(let i=0;i<18;i++)at(wedge(3.15,3.81,i*pi/9+.014,(i+1)*pi/9-.014,.39).rotateX(-pi/2),0,3.62,-r.backZ-.92);
  }
  if(r.chapter===1){
   // A triangular sun pediment, lost at one corner, above flared pylons.
   mirror([[1.53,1.68],[2.77,1.68],[2.7,2.44],[2.17,6.26],[1.54,6.26]],-.98,1.76);
   course(6.21,2.83,.32);
   slab([[-2.48,6.53],[2.51,6.53],[.06,7.91]],-.64,1.3);
   mirror([[0,7.78],[2.8,6.34],[3.08,6.49],[.02,8.14]],-1,1.83);
   ring(6.66,.53,.18,7);
   mirror([[1.52,3.38],[2.08,3.38],[1.84,5.78],[1.56,6.17]],-1.14,.24);
  }else if(r.chapter===2){
   // Nested archivolts and paired springing blocks of the aqueduct.
   for(const radius of [1.36,1.93])ring(4.73,radius,.42,13,0,pi,-1.16+(radius-1.36)*.28);
   mirror([[1.54,1.87],[2.37,1.87],[2.18,4.13],[1.65,4.13]],-.94,1.46);
   mirror([[1.45,4.14],[2.35,4.14],[2.64,4.63],[2.64,4.76],[1.34,4.76]],-1.23,1.82);
   slab([[-.21,5.99],[.21,5.99],[.37,7.37],[0,7.65],[-.37,7.37]],-1.29,1.91);
  }else if(r.chapter===3){
   // Forked lancet vault, thorn finials and flying braces.
   for(const side of [-1,1]){
    const pts=[];
    for(const u of [0,.21,.42,.63,.84,1])pts.push([side*1.76*(1-u*u),3.37+u*4.39]);
    for(const u of [1,.84,.63,.42,.21,0])pts.push([side*2.13*(1-u*u),3.37+u*4.89]);
    slab(pts,-1.16,.84);
   }
   mirror([[1.59,6.47],[2.1,6.47],[2.19,6.99],[1.9,8.58],[1.63,7.16]],-.74,1.34);
   mirror([[1.92,5.42],[3.45,3.05],[3.92,2.96],[2.04,6.18]],-.84,.72);
   ring(6.38,.42,.125,8,0,2*pi);
   slab([[-.16,7.74],[0,7.11],[.16,7.74],[0,8.7]],-1.23,.6);
  }else if(r.chapter===4){
   // Inverted steps trace the sloped channel of the ice house.
   for(let j=0;j<4;j++)course(6.26+j*.39,3.12-j*.65,.37,-1.14+.13*j);
   mirror([[1.58,1.96],[2.81,1.96],[2.82,3.33],[2.47,3.36],[2.47,4.22],[2.11,4.27],[2.1,6.26],[1.58,6.26]],-1.04,1.54);
   mirror([[0,6.43],[1.59,4.85],[0,3.31],[0,3.68],[1.19,4.85],[0,6.07]],-1.18,.51);
  }else if(r.chapter===5){
   // Broken armillary crown. Two separated arcs rise from the buttresses.
   ring(4.88,2.25,.36,10,-.36,1.51);
   ring(4.88,2.25,.36,7,1.98,pi+.36);
   ring(4.88,1.4,.19,19,0,2*pi,-1.23);
   mirror([[1.98,2.38],[2.79,2.38],[2.88,3.91],[2.56,4.26],[2.06,4.23]],-.99,1.64);
   for(let j=-2;j<=2;j++){
    const x=j*.62,b=6.42-.07*j*j;
    slab([[x-.19,b],[x+.19,b],[x+.14,b+1.02],[x,b+1.82-.17*j*j],[x-.14,b+1.02]],-.66,1.16);
   }
  }
 }
}
