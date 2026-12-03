/** A surviving lime-painted waterbird frieze on the inner cloister walls. Coordinates
 * follow the room so the painted design crosses the joints of individual blocks. */
export function cloisterFresco(room){
 if(!room || ![room.x,room.z,room.dx,room.dz].every(Number.isFinite))return '';
 const n=v=>Number(v).toFixed(6);
 return `
 vec2 cloisterDelta=p.xz-vec2(${n(room.x)},${n(room.z)});
 vec2 court=vec2(dot(cloisterDelta,vec2(${n(room.dz)},${n(-room.dx)})),
                 dot(cloisterDelta,vec2(${n(room.dx)},${n(room.dz)})));
 bool sidePanel=abs(abs(court.x)-${n(room.halfWidth??6.6)})<1.0 && court.y>-3.8 && court.y<5.8;
 bool rearPanel=abs(court.y-${n(room.backZ??6.6)})<1.0 && abs(court.x)<6.2;
 if((sidePanel||rearPanel)&&abs(face.y)<.5 && p.y>.86 && p.y<2.50){
  float run=sidePanel?court.y:court.x;
  vec2 painted=vec2(run,p.y)+.025*(flecks.gb-.5);
  float strokeAA=max(.012,fwidth(painted.y));
  float waveLine=1.-smoothstep(.016,.016+strokeAA,abs(painted.y-(1.28+.072*sin(painted.x*4.4))));
  float lowerBand=1.-smoothstep(.026,.026+strokeAA,abs(painted.y-1.13));
  float upperBand=1.-smoothstep(.018,.018+strokeAA,abs(painted.y-2.22));
  vec2 bird=vec2(mod(painted.x+.38,2.22)-1.11,painted.y-1.70);
  float body=1.-smoothstep(.85,1.,length(vec2((bird.x+.04)*2.75,(bird.y+.03-.18*bird.x)*9.)));
  float wing=1.-smoothstep(.91,1.,abs((bird.x+.12)*2.95)+abs((bird.y-.14+.65*bird.x)*5.8));
  float neck=1.-smoothstep(.030,.045,length(bird-vec2(.22,.02)-vec2(.12,.24)*clamp(dot(bird-vec2(.22,.02),vec2(.12,.24))/.072,0.,1.)));
  float head=1.-smoothstep(.058,.073,length(bird-vec2(.34,.26)));
  float bill=1.-smoothstep(.9,1.,abs((bird.x-.411)*9.)+abs((bird.y-.262)*49.));
  float figure=max(max(body,wing),max(neck,max(head,bill)));
  float surviving=smoothstep(.43,.61,.50*flecks.r+.28*pits.b+.22*stoneGrain.g);
  float bond=1.-smoothstep(.42,.50,abs(blockPoint.y));
  float pigment=surviving*bond*(1.-stoneGrain.a)*.87;
  vec3 oxide=vec3(.32,.092,.038)*(.74+.36*pits.r);
  vec3 riverBlue=vec3(.065,.175,.162);
  diffuseColor.rgb=mix(diffuseColor.rgb,riverBlue,waveLine*pigment);
  diffuseColor.rgb=mix(diffuseColor.rgb,oxide,max(figure,max(lowerBand,upperBand))*pigment);
 }`;
}
