/** Dense forest visual/provenance fixture; not a representative hardware benchmark. */
import {chromium} from 'playwright-core';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
const root=fileURLToPath(new URL('../',import.meta.url));
const output=fileURLToPath(new URL('../../../outputs/',import.meta.url));
await mkdir(output,{recursive:true});
const report={method:'Chrome headless d3d11; three controlled camera views and render-frame counters over approximately three seconds per view; not whole-route gameplay or representative GPU/hardware benchmark',checks:{},views:[],errors:[],consoleErrors:[],remote:[],passed:false,date:new Date().toISOString()};
const check=(k,v)=>{report.checks[k]=!!v;if(!v)throw Error(k);console.log('PASS',k);};
const hash=async path=>createHash('sha256').update(await readFile(path)).digest('hex');
let browser;
try{
 report.source={world_sha256:await hash(root+'src/world.js'),model_data_sha256:await hash(root+'assets/model-data.js')};
 browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-angle=d3d11'],timeout:60000});
 const page=await browser.newPage({viewport:{width:1440,height:900}});page.setDefaultTimeout(30000);
 page.on('pageerror',e=>report.errors.push(e.message));page.on('console',m=>{if(m.type()==='error')report.consoleErrors.push(m.text());});
 page.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith('http://127.0.0.1:')&&!(process.env.QA_URL&&r.url().startsWith(new URL(process.env.QA_URL).origin+'/')))report.remote.push(r.url());});
 const url=process.env.QA_URL||pathToFileURL(root+'dist/index.html').href;
 await page.goto(url+(url.includes('?')?'&':'?')+'qa=1');await page.waitForFunction(()=>window.__test);
 check('English_document',await page.$eval('html',e=>e.lang==='en'));
 await page.click('#new-game');await page.waitForTimeout(350);await page.keyboard.press('Enter');await page.waitForFunction(()=>window.__test.screen==='playing'&&!window.__test.modal);
 await page.evaluate(()=>window.__test.core.state.lanternOn=false);
 const views=[{name:'Play',target:[9,1.4,24.5],image:'Forest_Dense_Play.png'},
 {name:'Background',target:[40,3,35],image:'Forest_Dense_Background.png'},
 {name:'Left',target:[-15,4,50],image:'Forest_Dense_Left.png'}];
 for(const view of views){
  await page.evaluate(t=>{window.__test.teleport(7.8,28);window.__test.aimAt(...t);},view.target);
  await page.waitForTimeout(500);
  const start=await page.evaluate(()=>({frame:window.__test.renderer.info.render.frame,at:performance.now()}));
  await page.waitForTimeout(3000);
  const end=await page.evaluate(()=>{const t=window.__test,r=t.renderer;return{frame:r.info.render.frame,at:performance.now(),drawCalls:r.info.render.calls,triangles:r.info.render.triangles,canvas:{width:r.domElement.width,height:r.domElement.height},stats:t.world.forestStats??null};});
  const seconds=(end.at-start.at)/1000,frames=end.frame-start.frame;
  report.views.push({name:view.name,target:view.target,...end,observed_seconds:seconds,render_frame_delta:frames,observed_render_frames_per_second:frames/seconds});
  check(view.name+'_render_progress',frames>0&&end.drawCalls>0&&end.triangles>0);
  await page.screenshot({path:output+view.image});
 }
 report.forestStats=await page.evaluate(()=>window.__test.world.forestStats??null);
 const s=report.forestStats;
 check('forest_stats_exposed',!!s);
 // Stable provenance contract supplied by the world author; no inference from screenshots.
 check('background_tree_count_above150',Number(s?.backgroundTrees)>150);
 check('tutorial_uses_scanned_rocks',s?.tutorialScannedRocks===true);
 check('English_visible_HUD',!/\p{Script=Hangul}/u.test(await page.locator('body').innerText()));
 await page.keyboard.press('Tab');check('English_inventory',await page.evaluate(()=>window.__test.modal==='inventory')&&!/\p{Script=Hangul}/u.test(await page.locator('body').innerText()));await page.keyboard.press('Tab');
 check('no_page_errors',report.errors.length===0);check('no_console_errors',report.consoleErrors.length===0);check('no_external_runtime_requests',report.remote.length===0);
 report.passed=true;
}catch(e){report.failure=String(e);console.error(e);}finally{await writeFile(output+'Forest_Density_Verification.json',JSON.stringify(report,null,2));if(browser)await browser.close();}
if(!report.passed)process.exitCode=1;
