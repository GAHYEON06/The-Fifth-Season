import {turnLanternTo} from './browser-season-input.mjs';
/** Actual browser ray/WASD courtyard fixtures, not a complete manual exploration. */
import {chromium} from 'playwright-core';
import {GameCore,NODES,OBSTACLES,CHAPTERS,RUIN_ROOMS,ruinLocalPoint} from '../src/core.js';
import {mkdir,writeFile} from 'node:fs/promises';
import {fileURLToPath,pathToFileURL} from 'node:url';
const out=fileURLToPath(new URL('../../../outputs/',import.meta.url));await mkdir(out,{recursive:true});
const report={checks:{},rooms:[],errors:[],consoleErrors:[],passed:false,method:'Chrome1440x900 d3d11; controlled room/camera fixtures, actual ray season input and WASD collision; no whole-route manual claim'};
const check=(k,v)=>{report.checks[k]=!!v;console.log(k,v);if(!v)throw Error(k);};let browser;
try{
 browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-angle=d3d11']});
 const p=await browser.newPage({viewport:{width:1440,height:900}});p.setDefaultTimeout(15000);p.on('pageerror',e=>report.errors.push(e.message));p.on('console',m=>{if(m.type()==='error')report.consoleErrors.push(m.text());});
 const url=process.env.QA_URL||pathToFileURL(fileURLToPath(new URL('../dist/index.html',import.meta.url))).href;await p.goto(url+(url.includes('?')?'&':'?')+'qa=1');await p.waitForFunction(()=>window.__test);
 const seed=async(ch,position)=>{
  const state=new GameCore().toJSON();Object.assign(state,{chapter:ch,assist:false,lanternOn:false,season:3,position,safe:{...position}});
  await p.evaluate(v=>window.__test.setCore(v),state);
 };
 const aim=async point=>p.evaluate(v=>window.__test.aimAt(v.x,.8,v.z),point);
 const walk=async(ms=1100)=>{await p.keyboard.down('KeyW');await p.waitForTimeout(ms);await p.keyboard.up('KeyW');};
 const walkPast=async(room,threshold)=>{
  // Gameplay clamps dt on slow frames; a fixed wall-clock key hold travels a
  // different distance on a busy GPU. Observe the same physical finish line.
  await p.keyboard.down('KeyW');
  try{
   await p.waitForFunction(({room,threshold})=>{
    const pos=window.__test.core.state.position;
    return (pos.x-room.x)*room.dx+(pos.z-room.z)*room.dz>threshold;
   },{room,threshold},{timeout:25000});
  }finally{await p.keyboard.up('KeyW');}
 };
 const overviewRoom=RUIN_ROOMS.find(r=>r.chapter===1);await seed(1,ruinLocalPoint(overviewRoom,10,-12));await aim(CHAPTERS[1]);await p.waitForTimeout(800);await p.screenshot({path:out+'Ruins_Overview.png'});
 // Side-wall ray occlusion: the same target has an exposed inside counterpart.
 const optional=NODES.find(n=>n.chapter===1&&n.optional);const wallStart=ruinLocalPoint(overviewRoom,-8,2.6);await seed(1,wallStart);
 const initial=await p.evaluate(id=>window.__test.core.state.nodeSeasons[id],optional.id);await p.evaluate(n=>window.__test.aimAt(n.x,.8,n.z),optional);await turnLanternTo(p,optional.requiredSeason);await p.keyboard.press('KeyF');await p.waitForTimeout(700);
 check('side_wall_occludes_actual_lantern_ray',await p.evaluate(({id,initial})=>window.__test.core.state.nodeSeasons[id]===initial,{id:optional.id,initial}));
 // The spring root releases the shared gate; both entrances must then be walkable.
 const room=RUIN_ROOMS.find(r=>r.chapter===1);check('room_contract',!!room);
 for(const [index,lx]of [[0,-2.6],[1,2.6]]){
  const node=NODES.filter(n=>n.chapter===1)[index],gate=OBSTACLES.find(o=>o.id===node.id),kind=gate.kind;
  const from=ruinLocalPoint(room,lx,-8.4),inside=ruinLocalPoint(room,lx,-1.8);
  await seed(1,from);await aim(inside);await p.waitForTimeout(600);await p.screenshot({path:out+`Ruins_${kind}_Closed.png`});
  await walk();const closedAt=await p.evaluate(()=>window.__test.core.state.position);const closedLocal=(closedAt.x-room.x)*room.dx+(closedAt.z-room.z)*room.dz;
  check(kind+'_closed_portal_blocks_WASD',closedLocal<-5.5);
  // Move back outside only for a repeatable camera/beam fixture.
  const intake=NODES.find(n=>n.chapter===1&&n.index===0);
  await p.evaluate(v=>window.__test.teleport(v.x,v.z),ruinLocalPoint(room,-2.6,-8.4));
  await turnLanternTo(p,0);await p.keyboard.press('KeyF');
  let changed=false;for(const y of [.18,.8,1.4,2]){await p.evaluate(({n,y})=>window.__test.aimAt(n.x,y,n.z),{n:intake,y});try{await p.waitForFunction(id=>window.__test.core.isObstacleOpen(id),node.id,{timeout:750});changed=true;break;}catch{}}
  check(kind+'_actual_ray_opens_portal',changed);await p.keyboard.press('KeyF');await p.evaluate(v=>window.__test.teleport(v.x,v.z),from);await aim(inside);await p.waitForTimeout(1000);await p.screenshot({path:out+`Ruins_${kind}_Open.png`});
  await walkPast(room,-4.8);const opened=await p.evaluate(()=>({at:window.__test.core.state.position,chapterSolved:window.__test.core.isChapterSolved(),solved:window.__test.core.state.solved,worldStats:window.__test.world.ruinStats??null}));
  check(kind+'_open_portal_passes_WASD',(opened.at.x-room.x)*room.dx+(opened.at.z-room.z)*room.dz>-4.8);check(kind+'_shared_spring_intake_opens_court',opened.chapterSolved);
  report.rooms.push({kind,closedLocal,opened});await p.screenshot({path:out+`Ruins_${kind}_Inside.png`});
  await p.evaluate(site=>window.__test.teleport(site.x,site.z),CHAPTERS[1]);await p.keyboard.press('KeyE');await p.waitForFunction(()=>window.__test.core.state.chapter===2);if(await p.evaluate(()=>!!window.__test.modal))await p.keyboard.press('KeyE');
  const exitStart=ruinLocalPoint(room,0,2),exitEnd=ruinLocalPoint(room,0,9);await p.evaluate(v=>window.__test.teleport(v.x,v.z),exitStart);await aim(exitEnd);await walkPast(room,7.1);check(kind+'_letter_opens_rear_exit',true);
 }
 // Direct wall approach uses the same actual movement path, not tryMove calls.
 for(const [name,start,finish]of [['FrontPier',[0,-8],[0,-2]],['LeftSide',[-9,0],[-3,0]],['Back',[0,9],[0,3]]]){
  await seed(1,ruinLocalPoint(room,...start));await aim(ruinLocalPoint(room,...finish));await walk(1500);
  const pos=await p.evaluate(()=>window.__test.core.state.position);const x=(pos.x-room.x)*room.dz-(pos.z-room.z)*room.dx,z=(pos.x-room.x)*room.dx+(pos.z-room.z)*room.dz;
  check(name+'_no_wall_bypass',name==='FrontPier'?z<-5.5:name==='LeftSide'?x<-6.6:z>6.6);
 }
 await seed(1,ruinLocalPoint(room,10,-12));await aim(CHAPTERS[1]);await p.waitForTimeout(800);await p.screenshot({path:out+'Ruins_Overview.png'});
 report.visibleGeometry=await p.evaluate(()=>{const t=window.__test;return{ruinStats:t.world.ruinStats??null,forestStats:t.world.forestStats??null,calls:t.renderer.info.render.calls,triangles:t.renderer.info.render.triangles};});
 check('ruin_visible_geometry_stats',!!report.visibleGeometry.ruinStats);
 await turnLanternTo(p,0);
 check('chapter2_no_auto_directions',!await p.locator('#direction').isVisible());check('chapter2_no_season_answer',!await p.locator('#suggested-season').isVisible());
 check('no_page_errors',report.errors.length===0);check('no_console_errors',report.consoleErrors.length===0);report.passed=true;
}catch(e){report.failure=String(e);console.error(e);}finally{await writeFile(out+'Ruins_Verification.json',JSON.stringify(report,null,2));if(browser)await browser.close();}
if(!report.passed)process.exitCode=1;
