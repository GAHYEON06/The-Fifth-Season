import {turnLanternTo} from './browser-season-input.mjs';
import {chromium} from 'playwright-core';import {OBSTACLES,NODES,CHAPTERS} from '../src/core.js';import {writeFile} from 'node:fs/promises';import {fileURLToPath,pathToFileURL} from 'node:url';
const out=fileURLToPath(new URL('../../../outputs/',import.meta.url));const report={checks:{},errors:[],passed:false};
const b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-angle=d3d11']});const p=await b.newPage({viewport:{width:1440,height:900}});p.on('pageerror',e=>report.errors.push(e.message));const check=(k,v)=>{report.checks[k]=!!v;if(!v)throw Error(k);console.log(k,v);};
try{const url=process.env.QA_URL||pathToFileURL(fileURLToPath(new URL('../dist/index.html',import.meta.url))).href;await p.goto(url+(url.includes('?')?'&':'?')+'qa=1');await p.waitForFunction(()=>window.__test);
for(const kind of ['root-bridge','thorns','snowdrift','flooded-path']){
 const byKind={'root-bridge':'ch1-node0','thorns':'ch3-node0','snowdrift':'ch2-node2','flooded-path':'ch4-node0'};
 const o=OBSTACLES.find(n=>n.id===byKind[kind]);
 await p.evaluate(o=>{
  const t=window.__test,v=t.core.toJSON();
  v.chapter=o.chapter;v.assist=false;v.solved=[];v.chapterMechanics.intake=false;v.chapterMechanics.releaseStep=0;
  v.chapterMechanics.frostComplete=false;v.chapterMechanics.frostCrossed=false;
  v.nodeSeasons[o.id]=o.kind==='snowdrift'?3:(o.requiredSeason+2)%4;
  v.position={x:o.x-o.dx*2.25,z:o.z-o.dz*2.25};v.safe={...v.position};v.lanternOn=false;v.season=v.nodeSeasons[o.id];v.phase='playing';
  t.setCore(v);t.aimAt(o.x,.8,o.z);
 },o);await p.waitForTimeout(750);await p.screenshot({path:out+'Passage_'+kind+'_Blocked.png'});
 await turnLanternTo(p,o.requiredSeason);await p.keyboard.press('KeyF');
 let opened=false;for(const y of [.18,.5,.8,1.2,1.8]){
  await p.evaluate(({o,y})=>window.__test.aimAt(o.x,y,o.z),{o,y});
  try{await p.waitForFunction(id=>window.__test.core.isObstacleOpen(id),o.id,{timeout:900});opened=true;break;}catch{}
 }
 check(kind+'_beam_reached',opened);await p.waitForTimeout(800);await p.screenshot({path:out+'Passage_'+kind+'_Open.png'});check(kind+'_ray_and_animation',await p.evaluate(id=>window.__test.world.puzzleMeshes.get(id).userData.open,o.id));
 check(kind+'_no_answer_glyphs',await p.evaluate(id=>{let sprites=0;window.__test.world.puzzleMeshes.get(id).traverse(o=>{if(o.isSprite)sprites++;});return sprites===0;},o.id));}
await p.evaluate(()=>window.__test.start());await p.waitForFunction(()=>document.getElementById('story-video').readyState>=2);let video=await p.$eval('#story-video',v=>({src:v.currentSrc,duration:v.duration,rate:v.playbackRate}));check('opening_new_narration_and_normal_playback',video.src.includes('narration15')&&video.duration===60&&video.rate===1);report.opening=video;
await p.keyboard.press('Enter');await p.evaluate(({nodes,site})=>{const t=window.__test,v=t.core.toJSON();v.chapter=6;v.heartwoodGrown=true;v.heartwoodSeason=0;v.solved=nodes.map(n=>n.id);v.position={x:site.x,z:site.z};v.safe={...v.position};t.setCore(v);},{nodes:NODES,site:CHAPTERS[6]});await p.keyboard.press('KeyE');await p.locator('#knock-back').waitFor();await p.keyboard.press('KeyE');await p.waitForFunction(()=>window.__test.screen==='ending'&&document.getElementById('story-video').readyState>=2);video=await p.$eval('#story-video',v=>({src:v.currentSrc,duration:v.duration,rate:v.playbackRate}));check('ending_new_narration_and_normal_playback',video.src.includes('narration15')&&video.duration===48&&video.rate===1);report.ending=video;check('no_page_errors',report.errors.length===0);report.passed=true;
}catch(e){report.failure=String(e);console.error(e);}finally{await writeFile(out+'Passage_Visual_Verification.json',JSON.stringify(report,null,2));await b.close();}if(!report.passed)process.exitCode=1;
