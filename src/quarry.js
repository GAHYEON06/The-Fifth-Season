// Quarry palette in linear light. The fourth channel is the dip of the
// sediment bed. Generate constants once for each layout, not per frame.
const strata=[
 [1.34,1.12,.76,.035],  // fossil-rich buff sandstone
 [.66,1.04,1.01,-.17],  // greenstone of the millrace
 [1.23,.70,.50,.26],    // ironstone of the thorn shrine
 [.62,.87,1.24,-.06],   // slate in the cistern
 [.90,.72,1.03,.40]     // violet gneiss in the archive
];

export function quarryVertex(rooms){
 // Compute a district per vertex. Use each ashlar's centre for instancing
 // so a single block always comes from a single quarry.
 const sites=rooms.filter(r=>strata[r.chapter-1]&&Number.isFinite(r.x+r.z));
 const f=x=>x.toFixed(5);
 return `
  {
   vec2 site=ruinStonePoint.xz;
   #ifdef USE_INSTANCING
    site=(modelMatrix*instanceMatrix[3]).xz;
   #endif
   vec2 delta;
   float best=1.e8;
   quarryRock=vec4(1.,1.,1.,0.);
   ${sites.map(r=>`
    delta=site-vec2(${f(r.x)},${f(r.z)});
    if(dot(delta,delta)<best){
     best=dot(delta,delta);
     quarryRock=vec4(${strata[r.chapter-1].map(f).join(',')});
    }`).join('')}
  }`;
}
