/** Actual browser beam/keyboard regression. Controlled travel, not a manual walking claim. */
import {chromium} from 'playwright-core';
import {writeFile,mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {NODES,CHAPTERS} from '../src/core.js';

const output=fileURLToPath(new URL('../../../outputs/',import.meta.url));
await mkdir(output,{recursive:true});
const report={method:'Chrome d3d11; real Digit/E inputs and renderer raycasts. Controlled teleport, tutorial-step and battery fixtures. No direct core.applySeason calls.',teleport:true,manualwalk:false,actualinputs:true,actualray:true,all17_actual_ray:false,chapter_gates:[],nodes:[],screenshots:[],errors:[],passed:false,date:new Date().toISOString()};
let browser;
const assert=(value,message)=>{if(!value)throw new Error(message);};
try{
 browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-angle=d3d11'],timeout:60000});
 const page=await browser.newPage({viewport:{width:1440,height:900}});page.setDefaultTimeout(60000);
 page.on('pageerror',error=>report.errors.push(error.message));
 await page.goto('http://127.0.0.1:4173/?qa=1');await page.waitForFunction(()=>!!window.__test);
 await page.click('#new-game');await page.waitForTimeout(350);await page.keyboard.press('Enter');
 await page.waitForFunction(()=>window.__test.screen==='playing'&&!window.__test.modal);
 await page.evaluate(site=>{const t=window.__test;t.core.state.tutorialStep=3;t.core.state.lanternOn=false;t.teleport(site.x,site.z);},CHAPTERS[0]);
 const interactAndClose=async(chapter)=>{
  await page.keyboard.press('KeyE');await page.waitForFunction(want=>window.__test.core.state.chapter===want,chapter+1,{timeout:2000});
  await page.waitForFunction(()=>window.__test.modal==='record');await page.waitForTimeout(120);
  await page.keyboard.press('KeyE');await page.waitForTimeout(150);
  const s=await page.evaluate(()=>({chapter:window.__test.core.state.chapter,modal:window.__test.modal}));
  assert(!s.modal&&s.chapter===chapter+1,`Chapter ${chapter}: E record close reopened or changed chapter`);
 };
 await interactAndClose(0);report.chapter_gates.push({chapter:0,passed:true,tutorial_fixture:true});
 for(let chapter=1;chapter<=5;chapter++){
  const site=CHAPTERS[chapter];
  await page.evaluate(p=>{const t=window.__test;t.core.state.lanternOn=false;t.teleport(p.x,p.z);},site);
  await page.keyboard.press('KeyE');await page.waitForTimeout(160);
  const locked=await page.evaluate(ch=>window.__test.core.state.chapter===ch&&window.__test.modal==='record',chapter);
  assert(locked,`Unsolved chapter ${chapter} was not gated`);
  await page.keyboard.press('KeyE');await page.waitForTimeout(140);
  for(const node of NODES.filter(n=>n.chapter===chapter)){
   const result={id:node.id,chapter,steps:[],passed:false};report.nodes.push(result);
   for(const season of node.memory?[0,1,2]:[node.requiredSeason]){
    await page.evaluate(n=>{const t=window.__test;t.core.state.lanternOn=false;t.core.state.battery=180;t.teleport(n.x,n.z+5);t.aimAt(n.x,1.2,n.z);},node);
    await page.keyboard.press(`Digit${season+1}`);
    await page.evaluate(()=>{window.__test.core.state.lanternOn=true;window.__test.core.state.battery=180;});
    const expected=node.memory?season+1:0;
    const condition=({id,memory,expected})=>memory?(window.__test.core.state.sequence[id]||0)>=expected:window.__test.core.state.solved.includes(id);
    let aimHeight=1.2;
    try{await page.waitForFunction(condition,{id:node.id,memory:node.memory,expected},{timeout:1500});}
    catch{
     // A sparse branch may leave the trunk-centre ray empty: aim at the real
     // node's carved pedestal, which shares the same actual targetId collider.
     aimHeight=.23;await page.evaluate(n=>window.__test.aimAt(n.x,.23,n.z),node);
     await page.waitForFunction(condition,{id:node.id,memory:node.memory,expected},{timeout:1500});
    }
    const observed=await page.evaluate(id=>({season:window.__test.core.state.nodeSeasons[id],sequence:window.__test.core.state.sequence[id]||0,solved:window.__test.core.state.solved.includes(id),selected:window.__test.core.state.season}),node.id);
    assert(observed.season===season&&observed.selected===season,`${node.id}: keyboard season or ray application mismatch`);
    result.steps.push({season,key:`Digit${season+1}`,aimHeight,observed,actual_ray:true});
   }
   result.passed=await page.evaluate(id=>window.__test.core.state.solved.includes(id),node.id);
   assert(result.passed,`${node.id} not solved`);
  }
  await page.evaluate(p=>{const t=window.__test;t.core.state.lanternOn=false;t.teleport(p.x,p.z);t.aimAt(p.x,1.2,p.z-5);},site);
  if(chapter===3){const name='Web_Chapter3.png';await page.screenshot({path:output+'/'+name});report.screenshots.push(name);}
  await interactAndClose(chapter);report.chapter_gates.push({chapter,unsolved_gate:locked,passed:true});
 }
 report.all17_actual_ray=report.nodes.length===17&&report.nodes.every(n=>n.passed&&n.steps.every(s=>s.actual_ray));
 await page.evaluate(p=>{const t=window.__test;t.core.state.lanternOn=false;t.teleport(p.x,p.z);t.aimAt(p.x+4,3,p.z);},CHAPTERS[6]);
 await page.waitForTimeout(200);await page.screenshot({path:output+'/Web_FinalTree.png'});report.screenshots.push('Web_FinalTree.png');
 await page.keyboard.press('KeyE');await page.waitForFunction(()=>window.__test.screen==='ending',{timeout:3000});
 report.chapter_gates.push({chapter:6,passed:await page.evaluate(()=>window.__test.core.state.completed&&window.__test.core.state.chapter===6),ending:true});
 report.final=await page.evaluate(()=>({chapter:window.__test.core.state.chapter,solved:window.__test.core.state.solved.length,age:window.__test.core.state.age,screen:window.__test.screen,completed:window.__test.core.state.completed}));
 report.passed=report.all17_actual_ray&&report.chapter_gates.length===7&&report.chapter_gates.every(c=>c.passed)&&report.errors.length===0;
}catch(error){report.failure=error.stack||String(error);console.error(error);}
finally{
 try{await browser?.close();}finally{await writeFile(output+'/Web_Route_Verification.json',JSON.stringify(report,null,2));}
}
console.log(JSON.stringify({passed:report.passed,nodes:report.nodes.length,gates:report.chapter_gates.length,failure:report.failure},null,2));
if(!report.passed)process.exitCode=1;
