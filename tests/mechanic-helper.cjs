// Controlled positions in unit fixtures only; continuous browser QA walks the same gates.
exports.solveChapter=(m,g,ch)=>{
 const cast=(id,season)=>{g.chooseSeason(season);return g.applySeason(id);};
 if(ch===1)cast('ch1-node0',0);
 if(ch===2){cast('ch2-node0',1);cast('ch2-node1',0);}
 if(ch===3){cast('ch3-node0',2);cast('ch3-node1',3);cast('ch3-node0',0);}
 if(ch===4){const r=m.RUIN_ROOMS[3];cast('ch4-node0',3);g.state.position=m.ruinLocalPoint(r,-2.6,-7);g.state.safe={...g.state.position};const end=m.ruinLocalPoint(r,-2.6,-3.5);const moved=g.tryMove(end.x,end.z);if(moved.type!=='moved')throw Error('cistern fixture could not cross');cast('ch4-node1',1);}
 if(ch===5){for(const season of [0,1,2])cast('ch5-node0',season);for(let i=1;i<=4;i++)cast(`ch5-node${i}`,i-1);}
};
