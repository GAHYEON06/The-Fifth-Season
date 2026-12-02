import {chromium} from 'playwright-core';
import {OBSTACLES,NODES,riverX} from '../src/core.js';
import {writeFile,mkdir} from 'node:fs/promises';
import {fileURLToPath,pathToFileURL} from 'node:url';
const out=fileURLToPath(new URL('../../../outputs/',import.meta.url));await mkdir(out,{recursive:true});
const report={checks:{},errors:[],passed:false,method:'Actual Chrome rays and WASD. Controlled per-obstacle fixture positions; this is not an unassisted whole-route playthrough.'};
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-angle=d3d11']});const page=await browser.newPage({viewport:{width:1440,height:900}});page.on('pageerror',e=>report.errors.push(e.message));
const check=(name,pass)=>{report.checks[name]=!!pass;console.log(name,pass);if(!pass)throw Error(name);};
try{
 const url=process.env.QA_URL||pathToFileURL(fileURLToPath(new URL('../dist/index.html',import.meta.url))).href;
 await page.goto(url+(url.includes('?')?'&':'?')+'qa=1');await page.waitForFunction(()=>window.__test);
 await page.click('#new-game');await page.waitForTimeout(300);await page.keyboard.press('Enter');await page.waitForFunction(()=>window.__test.screen==='playing');await page.waitForTimeout(300);
 check('chapter1_direction_visible',await page.locator('#direction').isVisible());
 await page.evaluate(()=>{const t=window.__test;t.core.state.lanternOn=false;t.aimAt(10,40,28);});
 const before=await page.evaluate(()=>window.__test.world.seasonColors());await page.keyboard.press('Digit4');await page.waitForTimeout(500);
 check('selecting_season_does_not_change_background',JSON.stringify(before)===JSON.stringify(await page.evaluate(()=>window.__test.world.seasonColors())));
 await page.evaluate(()=>{window.__test.core.state.lanternOn=true;window.__test.aimAt(1,4,37);});await page.waitForTimeout(1000);
 const after=await page.evaluate(()=>({colors:window.__test.world.seasonColors(),stamps:window.__test.core.state.vegetation}));
 const changed=after.colors.map((c,i)=>({...c,changed:c.color!==before[i].color})).filter(c=>c.changed);report.changedVegetationCount=changed.length;
 check('actual_tree_ray_changes_local_foliage',changed.length>0);
 check('far_foliage_stays_unchanged',changed.every(c=>after.stamps.some(v=>Math.hypot(c.x-v.x,c.z-v.z)<2.61)));
 await page.evaluate(cx=>{const t=window.__test;t.core.state.lanternOn=false;t.teleport(cx-8,28);t.aimAt(cx-4,0,28);},riverX(28));await page.keyboard.press('Digit4');await page.keyboard.press('KeyF');await page.waitForTimeout(900);
 const ice=await page.evaluate(()=>window.__test.core.state.ice);check('water_footprint_is_local',ice.length>0&&ice.every(v=>v.radius===2.6)&&!await page.evaluate(cx=>window.__test.core.isFrozenAt(cx+4.5,28),riverX(28)));
 await page.screenshot({path:out+'Local_Season_Stream.png'});
 await page.keyboard.down('KeyW');await page.waitForTimeout(5400);await page.keyboard.up('KeyW');check('actual_WASD_extends_local_ice_and_crosses',await page.evaluate(cx=>window.__test.core.state.position.x>cx+6,riverX(28)));
 for(const o of OBSTACLES){
  await page.evaluate(({o,nodes})=>{const t=window.__test,v=t.core.toJSON();v.chapter=o.chapter;v.solved=[];v.sequence={};v.age=15;v.cycleStep=0;v.lanternOn=false;v.phase='playing';v.position={x:o.x-o.dx*1.7,z:o.z-o.dz*1.7};v.safe={...v.position};v.nodeSeasons=Object.fromEntries(nodes.map(n=>[n.id,n.memory?3:(n.requiredSeason+2)%4]));t.setCore(v);t.aimAt(o.x,o.kind.includes('root')?.18:.7,o.z);}, {o,nodes:NODES});await page.waitForTimeout(250);
  check(o.id+'_no_guides',!await page.locator('#direction').isVisible()&&!await page.locator('#focus-button').isVisible()&&!await page.locator('#suggested-season').isVisible()&&!await page.evaluate(()=>window.__test.world.guideVisible()));
  const camera=await page.evaluate(()=>window.__test.camera.quaternion.toArray());await page.keyboard.press('Space');await page.keyboard.press('KeyR');await page.keyboard.press('KeyH');await page.waitForTimeout(100);await page.keyboard.press('Escape');
  check(o.id+'_help_does_not_restore_guides',!await page.locator('#direction').isVisible()&&JSON.stringify(camera)===JSON.stringify(await page.evaluate(()=>window.__test.camera.quaternion.toArray())));
  await page.keyboard.down('KeyW');await page.waitForTimeout(650);await page.keyboard.up('KeyW');
  let distance=await page.evaluate(o=>{const p=window.__test.core.state.position;return (p.x-o.x)*o.dx+(p.z-o.z)*o.dz;},o);check(o.id+'_blocks_WASD',distance<-.6);
  if(o.kind==='thorns'&&o.chapter===1)await page.screenshot({path:out+'Season_Thorns_Blocked.png'});
  await page.evaluate(o=>window.__test.aimAt(o.x,o.kind.includes('root')?.18:.7,o.z),o);await page.keyboard.press('KeyF');
  for(const season of o.memory?[0,1,2]:[o.requiredSeason]){await page.keyboard.press('Digit'+(season+1));await page.waitForFunction(({id,season})=>window.__test.core.state.nodeSeasons[id]===season,{id:o.id,season});}
  await page.waitForFunction(id=>window.__test.core.isObstacleOpen(id),o.id);await page.waitForTimeout(600);
  if(o.kind==='thorns'&&o.chapter===1)await page.screenshot({path:out+'Season_Thorns_Open.png'});
  await page.keyboard.press('KeyF');await page.evaluate(o=>window.__test.aimAt(o.x+o.dx*4,1.65,o.z+o.dz*4),o);await page.keyboard.down('KeyW');await page.waitForTimeout(900);await page.keyboard.up('KeyW');
  distance=await page.evaluate(o=>{const p=window.__test.core.state.position;return (p.x-o.x)*o.dx+(p.z-o.z)*o.dz;},o);check(o.id+'_allows_WASD_after_season',distance>.65);
 }
 check('no_page_errors',report.errors.length===0);report.passed=true;
}catch(e){report.failure=String(e);console.error(e);}finally{await writeFile(out+'Season_Intent_Verification.json',JSON.stringify(report,null,2));await browser.close();}
if(!report.passed)process.exitCode=1;
