import {turnLanternTo} from './browser-season-input.mjs';
/** Asset-ready visual fixtures and actual entry actions; quality still needs human review. */
import {chromium} from 'playwright-core';
import {GameCore,CHAPTERS,NODES,RUIN_ROOMS,ruinLocalPoint} from '../src/core.js';
import {mkdir,writeFile} from 'node:fs/promises';
import {fileURLToPath,pathToFileURL} from 'node:url';
const out=fileURLToPath(new URL('../../../outputs/',import.meta.url));await mkdir(out,{recursive:true});
const report={checks:{},views:[],errors:[],consoleErrors:[],passed:false,method:'Chrome d3d11 1440x900; assets/textures ready, controlled camera/state, actual entry ray/WASD. Not full unassisted play or hardware benchmark; visual quality requires separate review.'};
let browser;const check=(k,v)=>{report.checks[k]=!!v;console.log(k,v);if(!v)throw Error(k);};
try{
 browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-angle=d3d11']});
 const p=await browser.newPage({viewport:{width:1440,height:900}});p.setDefaultTimeout(30000);p.on('pageerror',e=>report.errors.push(e.message));p.on('console',m=>{if(m.type()==='error')report.consoleErrors.push(m.text());});
 const url=process.env.QA_URL||pathToFileURL(fileURLToPath(new URL('../dist/index.html',import.meta.url))).href;await p.goto(url+(url.includes('?')?'&':'?')+'qa=1');await p.waitForFunction(()=>window.__test?.world?.artStats&&window.__test.world.ruinStats?.heroFacade&&window.__test.world.ruinStats.generatedStoneReady===true);
 const textureState=()=>{const scene=window.__test.camera.parent;let textures=0,unready=0;const seen=new Set();scene.traverse(o=>{for(const m of Array.isArray(o.material)?o.material:[o.material])if(m)for(const key of ['map','normalMap','roughnessMap','alphaMap']){const t=m[key];if(!t||seen.has(t.uuid))continue;seen.add(t.uuid);textures++;const image=t.image;if(!image||(image.complete===false)||((image.width??0)<1))unready++;}});return{textures,unready};};
 await p.waitForFunction(textureState);await p.waitForFunction(()=>{let pending=0;const seen=new Set();window.__test.camera.parent.traverse(o=>{for(const m of Array.isArray(o.material)?o.material:[o.material])if(m)for(const k of ['map','normalMap','roughnessMap','alphaMap']){const t=m[k];if(!t||seen.has(t.uuid))continue;seen.add(t.uuid);if(!t.image||t.image.complete===false||(t.image.width??0)<1)pending++;}});return pending===0;});
 check('generated_stone_actual_onload',await p.evaluate(()=>window.__test.world.ruinStats.generatedStoneReady===true));report.textures=await p.evaluate(textureState);check('all_referenced_textures_ready',report.textures.textures>0&&report.textures.unready===0);
 const fixture=async(ch,at)=>p.evaluate(({ch,at})=>{const t=window.__test,v=t.core.toJSON();v.chapter=ch;v.position=at;v.safe={...at};v.phase='playing';v.lanternOn=false;v.battery=180;t.setCore(v);},{ch,at});
 const aim=async(v,y)=>p.evaluate(({v,y})=>window.__test.aimAt(v.x,y,v.z),{v,y});
 const snap=async(name)=>{await p.waitForTimeout(700);await p.screenshot({path:out+`Art_${name}.png`});report.views.push({name,...await p.evaluate(()=>({art:window.__test.world.artStats,ruins:window.__test.world.ruinStats,calls:window.__test.renderer.info.render.calls,triangles:window.__test.renderer.info.render.triangles}))});};
 await fixture(0,{x:7.8,z:28});await aim({x:9,z:24.5},.4);await snap('Start');check('chapter1_instruction_visible',await p.locator('#action').isVisible());
 const actionBox=await p.locator('#action').boundingBox(),objectiveBox=await p.locator('#objective').boundingBox();check('chapter1_action_inside_viewport',!!actionBox&&actionBox.x>=0&&actionBox.y>=0&&actionBox.y+actionBox.height<900&&actionBox.x+actionBox.width<=1440);check('chapter1_objective_inside_viewport',!!objectiveBox&&objectiveBox.x>=0&&objectiveBox.y>=0&&objectiveBox.x+objectiveBox.width<=1440&&objectiveBox.y+objectiveBox.height<=900);
 await p.click('#look-button');const beforeFootsteps=await p.evaluate(()=>window.__test.feedback?.().footsteps??null);await p.waitForTimeout(600);if(beforeFootsteps!==null)check('standing_no_footsteps',await p.evaluate(n=>window.__test.feedback().footsteps===n,beforeFootsteps));
 for(let step=0;step<2;step++){await p.keyboard.press('Space');await p.keyboard.down('KeyW');try{await p.waitForFunction(s=>window.__test.core.state.tutorialStep>s,step,{timeout:5000});}finally{await p.keyboard.up('KeyW');}check(`tutorial_stone_${step+1}_actual_WASD`,await p.evaluate(s=>window.__test.core.state.tutorialStep>s,step));}
 if(beforeFootsteps!==null)check('actual_tutorial_walk_has_footsteps',await p.evaluate(n=>window.__test.feedback().footsteps>n,beforeFootsteps));
 await fixture(1,{x:31.5,z:28});await aim({x:41,z:40},5);await snap('RiverVista');check('chapter2_large_action_hidden',!await p.locator('#action').isVisible());const compactBox=await p.locator('#objective').boundingBox();check('chapter2_compact_card_upper_left',!!compactBox&&compactBox.x>=0&&compactBox.x<300&&compactBox.y>=0&&compactBox.y<180&&compactBox.y+compactBox.height<450);
 const room=RUIN_ROOMS.find(r=>r.chapter===1);await fixture(1,ruinLocalPoint(room,10,-12));await aim(CHAPTERS[1],3.8);await snap('HeroExterior');
 for(const [index,lx]of [[0,-2.6],[1,2.6]]){
  const node=NODES.filter(n=>n.chapter===1)[index];const at=ruinLocalPoint(room,lx,-8.4);
  const v=new GameCore().toJSON();v.chapter=1;v.assist=false;v.position=ruinLocalPoint(room,-2.6,-8.4);v.safe={...v.position};v.lanternOn=false;v.season=3;
  await p.evaluate(v=>window.__test.setCore(v),v);await turnLanternTo(p,0);await p.keyboard.press('KeyF');
  let visible=false;for(const y of [.18,.8,1.4,2]){await aim(NODES.find(n=>n.chapter===1&&n.index===0),y);try{await p.waitForFunction(id=>window.__test.core.isObstacleOpen(id),node.id,{timeout:800});visible=true;break;}catch{}}
  check(`portal${index}_actual_ray_opens`,visible);await p.keyboard.press('KeyF');await p.evaluate(at=>window.__test.teleport(at.x,at.z),at);await aim(ruinLocalPoint(room,lx,-1.8),.8);await p.keyboard.down('KeyW');await p.waitForTimeout(1600);await p.keyboard.up('KeyW');
  check(`portal${index}_WASD_inside`,await p.evaluate(room=>{const a=window.__test.core.state.position;return(a.x-room.x)*room.dx+(a.z-room.z)*room.dz>-4.8;},room));await aim(CHAPTERS[1],1.5);await snap(`Interior_${index===0?'Root':'Thorns'}`);
 }
 check('no_visible_Hangul',!/\p{Script=Hangul}/u.test(await p.locator('body').innerText()));check('no_page_errors',report.errors.length===0);check('no_console_errors',report.consoleErrors.length===0);report.passed=true;
}catch(e){report.failure=String(e);console.error(e);}finally{await writeFile(out+'Art_Direction_Verification.json',JSON.stringify(report,null,2));if(browser)await browser.close();}
if(!report.passed)process.exitCode=1;
