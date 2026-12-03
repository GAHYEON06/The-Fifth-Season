// Short observations are read in person, at the actual mechanism.
// The writing follows what the player has changed, including reversible water levels.
export function readRuinMechanism(state, node) {
 const index = node.index;
 const left = index === 0;
 const mark = state.chapterMechanics;
 const season = state.nodeSeasons[node.id];
 let name, text;
 switch (node.chapter) {
  case 1:
   if (!left) return null;
   name = 'the root socket';
   text = 'A pale root-tip curls just short of the socket. There is soil in the notch, and room for one more inch of growth.';
   break;
  case 2:
   if (index > 1) return null;
   name = left ? 'the snow sill' : 'the intake';
   text = left
    ? (season === 1 ? 'Meltwater runs clear on this side. Across the opening the other lip still has to fill.' : 'Beneath the packed snow, a groove leads to the foot of the gate. Even the little hollow where sunlight reaches it is dripping.')
    : (season === 0 ? 'The intake is feeding its half of the channel. A second groove leads under the snow on the other side.' : 'A root has pulled away from the mouth of this channel. A tender shoot could bridge that last finger-width and lead the water in.');
   break;
  case 3:
   if (index > 1) return null;
   name = left ? 'the briar latch' : 'the flooded catch';
   text = [
    'Green growth pulls the latch tight. In the hinge there is one old brown leaf, and a loose tooth where its stalk came away.',
    'The bare latch hangs free, but the catch across from it bobs out of reach. A skim of ice along the rim holds perfectly still.',
    'The catch holds fast now. Across from it, the tip of the bare vine almost touches the latch. One new shoot would close the gap.'
   ][Math.min(mark.releaseStep, 2)];
   break;
  case 4:
   if (index > 1) return null;
   name = left ? 'the hollow step' : 'the sluice';
   text = mark.frostCrossed
    ? 'From this side you can see the sluice hinge. Ice binds it to the stone. Water is pressing against the other face.'
    : state.nodeSeasons['ch4-node0'] === 3
     ? 'Frost reaches all the way across the left threshold. Beyond it, the inner face of the sluice catches the light.'
     : 'The water over the left threshold is deeper than it looks. A rim of ice at its edge takes the weight of your boot.';
   break;
  case 5: {
   name = left ? 'the old stock' : 'the graft';
   const rootNotes = [
    'The first cut shows a bud with its scales just parting.',
    'The second cut holds the imprint of a broad leaf in full sun.',
    'The third shows the stalk of a ripe fruit, bent under its weight.',
    'The fourth is a twig at rest. Frost fills each fine cut in the bark.'
   ];
   const stockNotes = [
    'Three cuts in one piece of wood. The first is a tight bud; the others have nearly healed over.',
    'The bud has broken. The second cut looks like a leaf spread wide to catch the longest day.',
    'A full leaf covers the second cut. In the third, a seed hangs loose in its husk.'
   ];
   text = left ? (state.solved.includes(node.id) ? 'The stock has taken. Four old grafts fan out from here, each carrying a different cut.' : stockNotes[Math.min(state.sequence[node.id] || 0, 2)]) : rootNotes[index-1];
   break;
  }
  default: return null;
 }
 return {name, text};
}
