import {turnLanternTo} from './browser-season-input.mjs';
/** Actual seasonal ray + movement fixtures, no full-route or hardware benchmark claim. */
import {chromium} from 'playwright-core';
import {OBSTACLES,NODES} from '../src/core.js';
import {mkdir,writeFile} from 'node:fs/promises';
import {fileURLToPath,pathToFileURL} from 'node:url';
const out=fileURLToPath(new URL('../../../outputs/',import.meta.url));await mkdir(out,{recursive:true});
const report={checks:{},samples:[],errors:[],consoleErrors:[],passed:false,method:'Chrome d3d11 1440x900; controlled camera/state resets; actual R/F rays and WASD passage movement. Not an unassisted route or representative hardware benchmark.'};
let browser;const check=(k,v)=>{report.checks[k]=!!v;console.log(k,v);if(!v)throw Error(k);};
try{
 browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-angle=d3d11']});
 const p=await browser.newPage({viewport:{width:1440,height:900}});p.setDefaultTimeout(15000);
 p.on('pageerror',e=>report.errors.push(e.message));p.on('console',m=>{if(m.type()==='error')report.consoleErrors.push(m.text());});
 const url=process.env.QA_URL||pathToFileURL(fileURLToPath(new URL('../dist/index.html',import.meta.url))).href;
 await p.goto(url+(url.includes('?')?'&':'?')+'qa=1');await p.waitForFunction(()=>window.__test);
 const inspect=async id=>p.evaluate(id=>{const t=window.__test,r=t.world.puzzleMeshes.get(id);let sprites=0,meshes=0;r.traverse(o=>{if(o.isSprite)sprites++;if(o.isMesh)meshes++;});return{season:r.userData.season,transition:r.userData.transition,organicStats:r.userData.organicStats,renderOpen:r.userData.open,coreOpen:t.core.isObstacleOpen(id),coreSeason:t.core.state.nodeSeasons[id],sprites,meshes,renderFrame:t.renderer.info.render.frame,calls:t.renderer.info.render.calls,triangles:t.renderer.info.render.triangles};},id);
 if(process.argv.includes('--context-only')){
  for(const kind of ['root-bridge','thorns'])for(const season of [0,2]){
   const o=OBSTACLES.find(o=>o.kind===kind&&o.index===0);
   await p.evaluate(({o,nodes,season})=>{const t=window.__test,v=t.core.toJSON();v.chapter=o.chapter;v.assist=false;v.chapterMechanics.intake=false;v.chapterMechanics.releaseStep=0;v.solved=nodes.filter(n=>n.id!==o.id).map(n=>n.id);v.nodeSeasons=Object.fromEntries(nodes.map(n=>[n.id,n.requiredSeason<0?2:n.requiredSeason]));v.nodeSeasons[o.id]=season;v.position={x:o.x-o.dx*4.4-o.dz*1.7,z:o.z-o.dz*4.4+o.dx*1.7};v.safe={...v.position};v.lanternOn=false;v.phase='playing';v.season=season;t.setCore(v);t.aimAt(o.x,.8,o.z);},{o,nodes:NODES,season});
   await p.waitForTimeout(1800);const name=`Organic_Context_${kind==='root-bridge'?'Root':'Thorns'}_${season===0?'Spring':'Autumn'}.png`;await p.screenshot({path:out+name});report.samples.push({kind,season,image:name,fixture:'direct seasonal context snapshot, not actual ray test',metadata:await inspect(o.id)});
  }
  check('context_no_page_errors',report.errors.length===0);check('context_no_console_errors',report.consoleErrors.length===0);report.passed=true;
 }else{
 for(const kind of ['root-bridge','thorns']){
  const o=OBSTACLES.find(o=>o.kind===kind&&o.index===0);check(kind+'_fixture_exists',!!o);
  for(let season=0;season<4;season++){
   // Contrasting state ensures the selected season is an observed new ray application.
   await p.evaluate(({o,nodes,season})=>{const t=window.__test,v=t.core.toJSON();v.chapter=o.chapter;v.assist=false;v.chapterMechanics.intake=false;v.chapterMechanics.releaseStep=0;v.solved=nodes.filter(n=>n.id!==o.id).map(n=>n.id);v.nodeSeasons=Object.fromEntries(nodes.map(n=>[n.id,n.requiredSeason<0?2:n.requiredSeason]));v.nodeSeasons[o.id]=(season+1)%4;v.position={x:o.x-o.dx*2.25,z:o.z-o.dz*2.25};v.safe={...v.position};v.lanternOn=false;v.season=(season+1)%4;v.phase='playing';t.setCore(v);t.aimAt(o.x,1.15,o.z);},{o,nodes:NODES,season});
   await p.waitForTimeout(450);await turnLanternTo(p,season);await p.keyboard.press('KeyF');
   let applied=false;for(const height of [.18,.5,1.15,1.8,2.4]){await p.evaluate(({o,height})=>window.__test.aimAt(o.x,height,o.z),{o,height});try{await p.waitForFunction(({id,s})=>window.__test.core.state.nodeSeasons[id]===s,{id:o.id,s:season},{timeout:700});applied=true;break;}catch{}}check(`${kind}_${season}_visible_ray_found`,applied);
   const transitions=[];for(const wait of [0,90,180,400]){if(wait)await p.waitForTimeout(wait);transitions.push(await inspect(o.id));}
   await p.waitForTimeout(800);const stable=await inspect(o.id);
   check(`${kind}_${season}_actual_ray`,stable.coreSeason===season);
   check(`${kind}_${season}_organic_metadata`,!!stable.organicStats&&stable.organicStats.kind===kind);
   check(`${kind}_${season}_no_answer_sprite`,stable.sprites===0);
   check(`${kind}_${season}_renderer_open_matches_core`,stable.renderOpen===stable.coreOpen);
   check(`${kind}_${season}_visual_season`,stable.season===season);
   await p.screenshot({path:out+`Organic_${kind}_${season}.png`});
   if(season===0||season===2){await p.waitForTimeout(100);await p.screenshot({path:out+`Organic_${kind}_${season}_Stable.png`});}
   await p.keyboard.press('KeyF');
   await p.keyboard.down('KeyW');await p.waitForTimeout(900);await p.keyboard.up('KeyW');
   const crossed=await p.evaluate(o=>{const s=window.__test.core.state.position;return(s.x-o.x)*o.dx+(s.z-o.z)*o.dz;},o);
   check(`${kind}_${season}_collision_matches_state`,stable.coreOpen?crossed>.65:crossed<-.6);
   const start=await p.evaluate(()=>({frame:window.__test.renderer.info.render.frame,at:performance.now()}));await p.waitForTimeout(500);const end=await p.evaluate(()=>({frame:window.__test.renderer.info.render.frame,at:performance.now()}));
   report.samples.push({kind,season,transitions,stable,crossedDistance:crossed,observation:{milliseconds:end.at-start.at,renderFrameDelta:end.frame-start.frame}});
  }
 }
 await p.keyboard.press('KeyR');
 check('after_chapter1_no_direction',!await p.locator('#direction').isVisible());check('after_chapter1_no_recommended_season',!await p.locator('#suggested-season').isVisible());check('after_chapter1_no_target_marker',!await p.locator('#world-marker').isVisible());
 check('no_page_errors',report.errors.length===0);check('no_console_errors',report.consoleErrors.length===0);report.passed=true;
 }
}catch(e){report.failure=String(e);console.error(e);}finally{await writeFile(out+(process.argv.includes('--context-only')?'Organic_Context_Verification.json':'Organic_Verification.json'),JSON.stringify(report,null,2));if(browser)await browser.close();}
if(!report.passed)process.exitCode=1;
