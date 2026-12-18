# The Fifth Season

Current web build · kelly · Keyboard and mouse. The title is interactive during world preparation. Both full films use offline Kokoro narration. See [credits](CREDITS.md) and [audio instructions](tools/audio/README.md). Earlier development notes below describe historical builds.


A first-person woodland journey by **kelly**. The lantern changes the forest where its light lands. Press **R** or click **Next season** to turn its dial one step: **Spring → Summer → Autumn → Winter → Spring**. Spring thaws the water and brings new shoots. Summer fills out the branches and grass. Autumn sheds leaves. Winter leaves bare stems and freezes water. Seasons can be cycled freely without aging the traveler or resetting progress.

Use **F** for the lantern, **WASD** to walk and **E** to interact. **Tab** opens the bag and **J** opens the letters. Chapter I guides your first crossing. Press **H** for a hint later, or choose journey guidance in Settings. The current local build opens at `dist/index.html`.

The full opening plays once when you start a journey. Planting a seed returns you directly to the forest. In the last clearing, awaken the shoot with Spring, light the four roots with their seasons, then press **E** beside the golden Yearwheel. Return to the tree with **E** to begin the ending.

<details>
<summary>Chapter guide (puzzle spoilers)</summary>

1. **The First Bank.** Freeze the stream a few steps at a time and cross on the ice.
2. **The Buried Gate.** Grow the intake root in spring to lift the gate.
3. **The Sunken Cloister.** Thaw the snow in the left basin with spring. When the copper float rises halfway, bring summer to the root beside the right channel. Its growth lifts the watergate.
4. **The Briar Court.** Shine autumn on the briar, then switch the lantern off with F so the vine releases the latch. Relight it for the next crossing.
5. **The Frozen Cistern.** Freeze the flooded threshold and walk across it into the courtyard.
6. **The Archive Garden.** Stay with the grafted stock and give that one tree a full year, from spring buds to bare winter wood.
7. **The Heartwood Sanctuary.** Bring spring to the shoot and leave the lantern. If you carried the keeper's seed-case from the Bell Garden, plant it here first.

</details>

Read the letter inside each completed courtyard to open its rear exit. The buried waterworks and bell garden are optional branches. The lantern battery, letters, graves and puzzle progress use local browser storage.

## Run from source

Install dependencies with `npm ci`, run `npm run build`, then `npm run serve` and open `http://127.0.0.1:4173`. Run `npm test` for the deterministic gameplay checks. Art, audio and tool credits are in [CREDITS.md](CREDITS.md).

---

## Earlier development notes

The following sections describe previous builds.

# The Fifth Season — Sundial Gate and secret archive

A new first-ruin focal scene replaces the repeated courtyard-only silhouette: a broken 10-metre Sundial Gate with a carved stone oculus, varied supports, original stone and alpha foliage textures, layered outcrops/ferns, warm light/cool shade and cached canopy shadows. The exploration HUD is compact; the first chapter retains readable on-screen instructions. Original quiet soil/stone footsteps, lantern clicks and seasonal Foley accompany actual movement and inputs.

## Secret underground discovery

After legitimately opening either entrance of the first courtyard, read its keeper’s letter with E. Two stone floor slabs slide apart to reveal twelve real stairs descending 3.1 metres. Walk down into the Buried Archive, read the seed relic with E to gain two battery cells once, and climb back up. Unlock, underground position and relic reward are saved. Walking above the buried chamber does not drop the player through its ceiling. The underground is optional and does not skip the main chapter route.

The core seasonal footprint and Chapter 1-only guidance remain. Existing music and narration files are unchanged. Older saves beyond the first courtyard infer that its secret is unlocked; a legacy position over the new shaft is moved safely beside it. Underground gravestones preserve their floor as well as X/Z coordinates.

Official Kena: Bridge of Spirits and The Last Guardian materials informed visual composition and the sense of a ruined destination. No assets from either game are included. New stone and foliage images were authored with built-in image_gen; exact prompts and hashes are in assets/art-manifest.json. Forest scanned assets keep their existing credits. No new paid Higgsfield job or external deployment service was used.

Run npm test for gameplay/save/courtyard/crypt logic; npm run test:browser for courtyard ray/movement; tools/qa-art-direction.mjs for asset and scene captures; tools/qa-crypt.mjs for actual E/WASD descent, relic/reload/ascent. Fixtures position the player for repeatable encounters, not an unassisted manual playthrough or representative GPU benchmark.

---
Prior implementation notes (newer rules above take precedence):

# The Fifth Season — forest ruins journey

The forest now leads through five bounded ancient courtyards toward the Heartwood Sanctuary. Seven chapter names: The First Bank, The Buried Gate, The Sunken Cloister, The Briar Court, The Frozen Cistern, The Archive Garden, The Heartwood Sanctuary.

Each courtyard has **two alternative seasonal entrances**. Opening either one and physically entering is enough; restore the keeper’s letter-stone inside with E to advance. The rear stone exit opens only after that letter is read. Front piers, side/rear walls and closed exits have actual movement collision, and solid masonry also occludes the lantern ray. There are no empty side lanes immediately beside the plant gates.

The 17 seasonal mechanisms are retained, but restoring every mechanism is no longer mandatory. Seven optional alcove/garden mechanisms grant one battery cell on first restoration. The archive’s memory-root entrance remains an optional alternate route. The root/thorn shapes are fitted to actual 3m stone doorways, rather than lined up across open forest ground.

Local 2.6m lantern footprints, winter ice traversal, Chapter 1-only guidance, English UI, inventory, legacy graves and original music/narration are retained. Chapter 2 onward has no direction arrows, answer glyphs or recommended season. Courtyard destinations are physical architecture rather than glowing markers.

Save layout version 3 keeps chapter, graves, inventory and mechanism history while relocating older saves to the approach outside the current courtyard. Existing grave coordinates are not moved. The final interaction and completed save no longer require all 17 optional/alternate mechanisms.

Run `npm test` for 23 core/courtyard checks and `npm run test:ruins` for controlled Chrome ray/WASD/collision/exit captures. Browser checks reset positions for repeatable encounters; they are not an unassisted full-route playthrough or a long hardware benchmark. Old general passage scripts describe previous layouts; qa-ruins is the current acceptance flow.

Architecture and weathered stone textures are original procedural code in src/ruins.js, with instanced masonry, fallen upper courses, ivy, moss and low paving. Forest/rock/lantern assets remain credited separately. No new third-party download, paid image generation, or media audio edit was used for the ruins.

---
Earlier implementation records (current rules above take precedence):

## Organic passage art update

Bramble canes now branch, taper and arch through neighboring plants instead of repeating solid spikes. Individual serrated, folded leaves change tone gradually; autumn leaves detach and settle on the ground, winter keeps the woody skeleton, and new spring leaves unfurl. Vines bend independently at their roots instead of squashing the whole hedge.

Root passages use continuous knotted/tapered wood, lateral rootlets, uneven soil collars, subtle moss vertex tint and the existing scanned tree bark albedo/normal/roughness maps. An irregular soil patch replaces the mounting rectangle. A per-vertex growth attribute reveals root tips progressively without stretching their bark UVs. Roots are batched per passage and fine twigs use fewer segments to reduce rendering cost. No new external art, paid image model or audio change was used.

The local lantern footprint, Chapter 1-only hints, collision, saves and seasonal puzzle rules are unchanged. `npm run test:organic` covers controlled seasonal rays, render state, collisions and screenshots; it is not an unassisted full-route or long GPU benchmark.

# Current game rules — local seasons and environmental passages

Chapter 1 is the only guided tutorial. From Chapter 2 onward, there are no destination lights, direction arrows, answer glyphs, recommended season keys, or automatic target-facing shortcuts. H explains controls; it does not restore guidance. Old Guided preferences cannot override this chapter boundary.

Keys 1–4 select a season; selection alone does not transform the scene. With F lantern on, the actual ray hit changes a local 2.6-metre footprint. The river never snaps to a whole crossing band. Keep illuminating water ahead to extend a winter ice path. Unlit surroundings remain unchanged. Old oversized ice saves are clamped to the local footprint; thaw returns the traveler to safe land.

The 17 former symbol-tree targets are now physical passages along the route: growing root bridges, wilting thorn thickets, melting snowdrifts and winter ice over flooded paths. The memory orchard retains its spring–summer–autumn growth sequence. Closed passages block WASD movement. A useful season changes their structure and enables passage; changing a reversible passage again can close it. E beside each letter-stone advances a chapter only after its passages are opened. There are seven chapters ending at the oldest tree. These passages are code-built geometry, not newly downloaded art.

Run `npm test`, `npm run test:browser` and `npm run test:passages` for the current rules. Earlier `qa-polish.mjs` captures document a superseded all-chapter assistance experiment and are not the current acceptance test. Browser fixtures reposition the player for individual obstacles; they do not constitute an unassisted full-route playthrough.

The existing English UI, save/graves, inventory, forest assets and original gameplay music are retained. See CREDITS.md for current narration.

---
Previous implementation notes (the current rules above take precedence):

# The Fifth Season

A first-person forest puzzle game by **kelly**, created for OpenGame Game Jam #1.

[Play in your browser](https://gahyeon06.github.io/The-Fifth-Season/)

Carry a lantern through seven chapters. Change only what its light touches, thaw and freeze the stream, restore seventeen seasonal bindings, and return the light to the oldest tree.

## Play

Use a current desktop Chrome or Edge browser. No installation or player account is required. The interface and narration are in English, including when older preferences used Korean.

| Input | Action |
| --- | --- |
| WASD / Shift | Walk / walk faster |
| Mouse, drag, or arrow keys | Look around |
| Space | Face the next objective |
| R | Choose the suggested season in Guided mode |
| 1 / 2 / 3 / 4 | Spring / Summer / Autumn / Winter |
| F | Toggle the lantern |
| Tab | Open or close your bag |
| E | Read a letter, interact, or use a battery cell inside the bag |
| H / J / Esc | Help / letters / pause menu |

Guided mode is the default. It shows the next goal and required season, forgives small aiming errors, starts with two battery cells, reduces drain to 35%, and awards a cell for each completed chapter. Explore mode retains less explicit guidance. Flowing water blocks movement; winter light freezes a crossing, and thawing ice returns the traveler to dry land.

Progress, inventory and gravestones are saved in the browser. Export a JSON backup from the pause menu before changing browser or moving local files. Old route saves preserve their chapter, bindings, inventory and gravestones, and resume at a safe place in the compact route.

## Visual direction

The original scanned Grove trees, firs, mossy rocks, ground and lantern are restored. Lighting, fog, restrained brass-and-charcoal menus, material reflections, contact shadows, subtle flowing water and ice detail refine that forest. Rounded procedural replacement trees are not used. All new surface maps remain local at runtime; see [credits](CREDITS.md) and assets/detail-manifest.json for the CC0 sources.

Opening and ending pictures remain unchanged at 60 and 48 seconds. English RyanNeural narration uses -38% synthesis rate and -8Hz pitch, approximately 10% quicker than the previous mix. The original music is preserved. Editable audio source is in tools/audio/.See CREDITS.md for current narration.

## Local files and development

Open dist/index.html directly after downloading the full repository, including dist/assets/opening.mp4 and ending.mp4. GitHub Pages serves the same build; the repository-root index forwards to dist/.

```sh
npm ci --ignore-scripts
npm run build
npm test
npm run test:browser
```

The browser test uses an installed desktop Chrome. Set CHROME_PATH if its executable is elsewhere. The source is src/, with embedded scanned assets in assets/; the build has no runtime CDN dependency.

## Verification

Thirteen core tests pass. The final browser report is Verification/Web_Polish_Verification.json and includes real keyboard/mouse input, a physically walked first crossing, all seventeen actual lantern bindings, inventory use, saved progress/gravestone restoration, and ending playback. Title, HUD, settings, help, notes, bag and credits are checked for English-only visible text, starting with legacy Korean preferences.

Region transfers and selected state conditions are controlled test fixtures. A full manual route playthrough and long-session GPU benchmark have not been performed. Actual screenshots are reviewed separately from numeric checks.


## Forest density and stone dressing

The forest now adds 205 scanned background trees in four outer bands and 33 accepted medium saplings. The three tutorial stones use the original scanned moss-rock geometry, UVs and material maps, with only a faint active rune. The riverbank uses 125 individual scanned-rock placements with varied scale, rotation and burial. The original Grove/fir silhouettes, clear paths, seasonal puzzles and English interface are retained.

`npm run test:forest` captures three controlled views and records render-frame counters, draw calls and scene statistics. Its short observations are not a representative GPU benchmark. Results are in Verification/Forest_Density_Verification.json.

Canopy update: 2,366 irregular leaf fans and 744 understorey fans fill the existing scanned forest. Seasonal changes preserve anisotropic foliage proportions. Routes and puzzle clearances are retained. Generated foliage texture uses Canvas code; no additional downloaded assets or paid AI media tools.


Gameplay music: **Where the Seasons Rest**, an original 120-second instrumental loop (64 BPM). Begins after user interaction; plays throughout all chapters, ducks to 22% while menus/bag are open, fades out for opening/ending/title, pauses when the tab is hidden. Settings → Music volume is persisted independently from narration; Music & narration is the master switch. `tools/compose-forest.py` regenerates `dist/assets/forest-music.mp3` with Python/NumPy/FFmpeg; no runtime music service, external samples or paid generation. Browser MP3 loop boundaries depend on the browser; sample-accurate playback is not claimed.

The adjoining trail now reuses the forest-floor albedo/normal/roughness maps with soft opacity edges, replacing its solid pale strip. This is a surface rendering change; route coordinates and water collision are unchanged.

## The Buried Waterworks

The four carvings accept light on the relief or the mechanism beneath it. Each completed seal retains a turquoise ring. Restored seals can be lit in any order. The water starts at the spring intake and reaches only the continuous section of the channel. Once all four seals are restored, walk to the floating seed and press E. Follow the water through the raised grille, then press E beside the bronze lily to awaken the roots and recharge the lantern.

## The forest's reply

After the shoot takes root, meadow flowers spread from the trunk. Answer the knock beneath the canopy with E, or wait for the automatic reply. Young trees rise beyond the four buds, then the outer crowns fill out. This closing sequence does not require an extra puzzle.

## Unfurling

Courtyard letters are read within 2.1 metres of the stone, with no wall between the book and the traveller. The winter guide first lines up with the ice lane. Under the last tree, daisies, lupines, poppies and buttercups flower before hazel, willow and flowering crab apple unfurl their leaves.

## The keeper’s atlas

The desk is no longer at the centre of the courtyard. Read the local clue after solving each mechanism. The west gallery, mill ledge, side chapel, inner weir and rear of the rotunda each hold one book. Use H for assistance and Space to turn toward the route when guidance is enabled.

## Highwater

In the Sunken Cloister, enter the left doorway and climb the seven stone steps beside the narrow mill race. Follow the flow to the opposite steps, then return along the crosswalk to the rear arch. The chapel and archive books sit on stepped landings. The stairs use a continuous walking surface to keep the camera steady. The open channel and parapets bound the elevated walkway.

The five quarries and their woodland approaches use different rock, sunlight and mist. Seasonal light still acts locally. The stone steps and elevated channel are permanent architecture.

## The aqueduct walk
After opening the mill gate, follow the entrance wall to the steps and walk beside the upper channel. Alternatively, turn through the arch between the bridge piers. Both routes lead to the mill letter. The game saves the lower passage independently of the walkway. H enables guidance and Space faces the route.

## Two ways to break the mill seal
Open the mill entrance as before. The keeper sealed the letter so either the water or the echo can return it. Choose one route.

* Above the arch, light the lantern. Select Winter at the western blue wheel and press E. Walk to the green wheel, turn to Spring and press E. The race begins flowing again.
* Below the arch, switch the lantern off with F. Approach the lit pipe and press E three times at alternating piers, following each answering light. A wrong note restarts the phrase.

Partial notes and the frost lock persist in saves. Completing either route opens the letter. In the last glade, answer the knock to start a wave of wildflowers moving out from the roots.

## Patina and bloom
Answer the last knock with E. A low camera follows the unfolding flowers along the open side of the glade, then rises to frame the canopy. The operating system reduced-motion preference selects a stationary view. The upper wheels and the answering pipes keep the same controls as Two Paths.

## Woodland revision
Curved branch collars and folded leaves are shared by the district groves. Petals near the ending camera have additional subdivisions. The camera follows the same trail as in Patina. Dense static tree batches are divided into spatial cells. In the underground vault the surface foliage is hidden until the stair is reached.

### Low graphics and startup
Use Low in Settings for a smaller drawing buffer and reduced geometry. The valley prepares lighting and performs the first GPU draw during loading. Frame rate depends on browser, scene and hardware. Open dist/index.html after extraction.
