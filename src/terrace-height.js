export const race={run:5.36,flat:2.5,steps:13,rise:.19,z:-2.70,width:2.38};
export const terraces=[
 {chapter:3,x:3.57,z:2.82,radius:2.08,tread:.265,steps:5,rise:.165,sides:12},
 {chapter:5,x:-2.78,z:4.46,radius:1.86,tread:.25,steps:4,rise:.18,sides:20}
];
export function local(room,p){
 const u=p.x-room.x,v=p.z-room.z;
 return {x:u*room.dz-v*room.dx,z:u*room.dx+v*room.dz};
}
export function floorRise(rooms,p,under=false){
 const m=rooms[1],r=race;
 if(Math.abs(m.x-p.x)<8&&Math.abs(m.z-p.z)<8){
  const {x,z}=local(m,p);
  if(!under&&Math.abs(z-r.z)<=r.width/2)
   return r.steps*r.rise*Math.min(1,Math.max(0,(r.run-Math.abs(x))/(r.run-r.flat)));
 }
 for(const t of terraces){
  const m=rooms[t.chapter-1];
  if(Math.abs(m.x-p.x)>8||Math.abs(m.z-p.z)>8)continue;
  const q=local(m,p),x=q.x-t.x,z=q.z-t.z;
  // Distance measured to the actual polygon faces, not the circumscribing circle.
  const a=Math.PI/t.sides;
  const d=Math.hypot(x,z)*Math.cos((Math.atan2(x,z)+Math.PI*2)%(2*a)-a)/Math.cos(a);
  if(d<t.radius)return t.rise*Math.min(t.steps,(t.radius-d)/t.tread);
 }
 return 0;
}
