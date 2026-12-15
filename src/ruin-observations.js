// Field notes are read at the mechanism, without moving the player's camera.
export function readRuinMechanism(state, node) {
 const left = node.index === 0;
 if (node.index > 1) return null;
 switch (node.chapter) {
  case 1:
   return left ? {name:'the root socket', text:'Beneath a skin of frost, one pale bud nearly touches the empty notch. A new shoot would fit it exactly.'} : null;
  case 2:
   return left
    ? {name:'the gauge', text:'Melt the snow on the left first. The meltwater feeds the right-hand root. The gauge is joined to the axle; once that root lifts the sluice, the wheel can turn.'}
    : {name:'the summer root', text:'A living root is threaded beneath the timber. Last year’s leaves hang well above it. A full summer of growth could lift the whole gate.'};
  case 3:
   return left
    ? {name:'the briar latch', text:'Green leaves crowd the iron tooth. An old brown leaf lies loose on the ground beneath it. Autumn loosens its grip. Only darkness lets the latch slip free.'}
    : {name:'the catch', text:'The catch is pegged to the briar on the other side. You can follow its pull along the timber.'};
  case 4:
   return left
    ? {name:'the hollow step', text:state.nodeSeasons[node.id]===3 ? 'The surface has frozen from sill to sill. Beyond the ice, the letter-stone is on dry ground.' : 'Dark water hides the hollow step. A rim of frost along the stone is solid under your boot.'}
    : {name:'the spillway', text:'The deep threshold is on the left. On the far side a dry path leads straight to the letter-stone.'};
  case 5: {
   if (!left) return {name:'the graft', text:'Its carved line runs back to the same old stock. All four rings grew on that one tree.'};
   const notes=[
    'A tight bud rests under the lowest cut.',
    'The bud has opened. The next cut holds the imprint of a full leaf.',
    'The bough is heavy with leaves. The next cut shows a seed coming loose.',
    'The seed has fallen. The last cut shows a bare twig with a white rim of frost.'
   ];
   return {name:'the old stock', text:notes[Math.min(3,state.sequence[node.id]||0)]};
  }
  default: return null;
 }
}
