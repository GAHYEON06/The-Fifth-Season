// Match the dial available to a player. Moving to the same season has no effect.
function turnTo(game,season) {
 for(let i=0;i<4&&game.state.season!==season;i++)game.advanceSeason();
}
exports.turnTo=turnTo;
// Controlled positions in unit fixtures only; browser QA walks these gates.
exports.solveChapter=(m,g,ch)=>{
 const cast=(id,season)=>{turnTo(g,season);return g.applySeason(id);};
 if(ch===1)cast('ch1-node0',0);
 if(ch===2){cast('ch2-node0',0);cast('ch2-node1',1);
  for(const [x,season] of [[-1.61,3],[1.61,0]]){
   g.state.position=m.ruinLocalPoint(m.RUIN_ROOMS[1],x,-2.7);turnTo(g,season);
   if(g.interact().type!=='mill')throw Error('missing mill wheel');
  }
 }
 if(ch===3){cast('ch3-node0',2);g.toggleLantern();g.toggleLantern();}
 if(ch===4){
  const r=m.RUIN_ROOMS[3];cast('ch4-node0',3);g.tick(1.2);
  g.state.position=m.ruinLocalPoint(r,-2.6,-7);g.state.safe={...g.state.position};
  const end=m.ruinLocalPoint(r,-2.6,-3.5);
  if(g.tryMove(end.x,end.z).type!=='moved')throw Error('cistern fixture could not cross');
 }
 if(ch===5)for(const season of [0,1,2,3])cast('ch5-node0',season);
};
exports.awakenRoots=g=>{
 for(let i=0;i<4;i++){
  turnTo(g,i);
  const result=g.applySeason('season-root-'+i);
  if(!result.root)throw Error('root '+i+': '+JSON.stringify(result));
 }
 const previous=g.state.position;
 g.state.position={x:36,z:62};
 if(g.interact().type!=='wheel-turned')throw Error('Yearwheel failed');
 g.state.position=previous;
};
