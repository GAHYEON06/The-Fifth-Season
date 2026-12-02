/** Real browser inputs. Region/age fixtures are disclosed; no direct applySeason. */
import {chromium} from 'playwright-core';
import {mkdir,writeFile} from 'node:fs/promises';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {CHAPTERS,NODES,GameCore,TUTORIAL_STONES} from '../src/core.js';
const output=fileURLToPath(new URL('../../../outputs/',import.meta.url));await mkdir(output,{recursive:true});
const report={checks:{},nodes:[],errors:[],remote:[],passed:false,method:'Chrome actual Space/R/Digit/E/WASD/Tab and mouse inputs; controlled region/age fixtures; no direct applySeason; first crossing walks physically with one winter selection; not whole-route manual walk',date:new Date().toISOString()};
let browser;
const check=(name,value)=>{report.checks[name]=!!value;if(!value)throw Error(name);console.log('PASS',name);};
try{
 browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-angle=d3d11'],timeout:60000});
 const page=await browser.newPage({viewport:{width:1440,height:900}});page.setDefaultTimeout(15000);
 await page.addInitScript(()=>localStorage.setItem('kelly.the-fifth-season.web.v1.prefs',JSON.stringify({language:'ko',quality:'balanced',sound:false})));
 page.on('pageerror',e=>report.errors.push(e.message));page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text());});page.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith('http://127.0.0.1:'))report.remote.push(r.url());});
 const url=process.env.QA_URL||new URL('../dist/index.html',import.meta.url).href;
 await page.goto(url+(url.includes('?')?'&':'?')+'qa=1');await page.waitForFunction(()=>window.__test);
 check('default_English',await page.$eval('html',e=>e.lang==='en'));
 const englishScreen=async name=>{const text=await page.locator('body').innerText();check(name+'_no_visible_Hangul',!/[\uac00-\ud7af\u1100-\u11ff\u3130-\u318f]/u.test(text));await page.screenshot({path:output+'Polish_'+name+'.png'});};
 await englishScreen('Title');
 await page.click('#new-game');await page.waitForTimeout(350);await page.click('#skip-film');await page.waitForFunction(()=>window.__test.screen==='playing'&&!window.__test.modal);
 await englishScreen('PlayHUD');
 check('default_guided_and_two_cells',await page.evaluate(()=>window.__test.core.state.assist===true&&window.__test.core.state.batteryItems===2));
 // Actual beginning: focus and walk to both dry stones; do not teleport the crossing.
 const walkUntil=async(predicate,argument,limit=6500)=>{await page.keyboard.down('KeyW');try{await page.waitForFunction(predicate,argument,{timeout:limit});}finally{await page.keyboard.up('KeyW');}};
 for(let step=0;step<2;step++){
  await page.keyboard.press('Space');await walkUntil(s=>window.__test.core.state.tutorialStep>s,step);
 }
 check('actual_WASD_first_two_stones',await page.evaluate(()=>window.__test.core.state.tutorialStep===2));
 await page.keyboard.press('Space');await page.keyboard.press('KeyR');await page.waitForTimeout(400);
 check('one_winter_selection_creates_ice',await page.evaluate(()=>window.__test.core.state.season===3&&window.__test.core.state.ice.some(s=>s.season===3)));
 await walkUntil(()=>window.__test.core.state.tutorialStep>=3,null,7500);
 check('actual_first_crossing_one_winter',await page.evaluate(()=>window.__test.core.state.position.x>29&&window.__test.core.state.tutorialStep===3));
 await page.keyboard.press('KeyE');await page.waitForFunction(()=>window.__test.core.state.chapter===1);await page.keyboard.press('KeyE');await page.waitForTimeout(100);
 check('close_letter_does_not_advance',await page.evaluate(()=>window.__test.core.state.chapter===1&&!window.__test.modal));
 // Test visible settings using stable IDs, independent of translated labels.
 await page.keyboard.press('Escape');await page.evaluate(()=>document.querySelector('#settings')?.click());
 if(!await page.$('#assist-setting')){
  await page.evaluate(()=>window.__test.close());await page.click('#settings');
 }
 await page.selectOption('#assist-setting','explore');check('explore_mode_setting',await page.evaluate(()=>window.__test.core.state.assist===false));
 await englishScreen('Settings');check('no_Korean_language_option',await page.locator('#language-setting option[value=ko]').count()===0);
 await page.selectOption('#assist-setting','guided');await page.keyboard.press('Escape');
 check('guided_setting_restored',await page.evaluate(()=>window.__test.core.state.assist===true));
 await page.keyboard.press('KeyH');check('H_help_opens',await page.evaluate(()=>window.__test.modal==='record'));await englishScreen('Help');await page.keyboard.press('KeyE');
 await page.keyboard.press('KeyJ');await englishScreen('Notes');await page.keyboard.press('Escape');
 // Regions are controlled transfers; node solutions use real R/Space/beam ticks.
 for(let chapter=1;chapter<=5;chapter++){
  const site=CHAPTERS[chapter];await page.evaluate(p=>{const t=window.__test;t.core.state.lanternOn=false;t.core.state.battery=180;t.teleport(p.x,p.z);},site);
  await page.waitForTimeout(100);check(`chapter_${chapter+1}_default_guide`,await page.$eval('#direction',e=>!e.classList.contains('hidden')));
  await page.keyboard.press('KeyE');await page.waitForTimeout(100);check(`chapter_${chapter+1}_unsolved_E_gate`,await page.evaluate(ch=>window.__test.core.state.chapter===ch,chapter));
  if(await page.evaluate(()=>!!window.__test.modal))await page.keyboard.press('KeyE');
  for(const node of NODES.filter(n=>n.chapter===chapter)){
   const row={id:node.id,actual_beam:true,steps:[]};report.nodes.push(row);
   for(const season of node.memory?[0,1,2]:[node.requiredSeason]){
    await page.evaluate(n=>{const t=window.__test;t.core.state.lanternOn=false;t.core.state.battery=180;t.teleport(n.x,n.z+2.5);},node);
    await page.keyboard.press('Space');await page.keyboard.press('KeyR');
    check(`${node.id}_suggested_${season}`,await page.evaluate(s=>window.__test.core.state.season===s,season));
    await page.keyboard.press('KeyF');
    await page.waitForFunction(({id,memory,s})=>memory?(window.__test.core.state.sequence[id]||0)>=s+1:window.__test.core.state.solved.includes(id),{id:node.id,memory:node.memory,s:season},{timeout:2500});
    row.steps.push({season,selected_by_R:true,focused_by_Space:true});
   }
  }
  await page.evaluate(p=>{const t=window.__test;t.core.state.lanternOn=false;t.teleport(p.x,p.z);},site);await page.keyboard.press('KeyE');await page.waitForFunction(ch=>window.__test.core.state.chapter===ch,chapter+1);await page.keyboard.press('KeyE');await page.waitForTimeout(80);
 }
 check('all_17_nodes_actual_beam',report.nodes.length===17&&await page.evaluate(()=>window.__test.core.state.solved.length===17));
 await page.evaluate(()=>{window.__test.core.state.battery=60;window.__test.core.state.batteryItems=3;});await page.keyboard.press('Tab');
 check('Tab_inventory',await page.evaluate(()=>window.__test.modal==='inventory'));await englishScreen('Inventory');await page.click('#use-cell');
 check('mouse_cell_60_seconds',await page.evaluate(()=>window.__test.core.state.battery===120&&window.__test.core.state.batteryItems===2));await page.keyboard.press('KeyE');
 check('E_cell_caps180',await page.evaluate(()=>window.__test.core.state.battery===180&&window.__test.core.state.batteryItems===1));await page.keyboard.press('KeyE');check('full_does_not_consume',await page.evaluate(()=>window.__test.core.state.batteryItems===1));await page.keyboard.press('Tab');
 await page.evaluate(()=>{const t=window.__test;t.core.state.graves.push({x:8,z:27,generation:1});t.core.state.batteryItems=4;t.save();});await page.reload();await page.waitForFunction(()=>window.__test);await page.click('#continue');await page.waitForTimeout(150);
 check('reload_graves_items_progress',await page.evaluate(()=>window.__test.core.state.graves.length>0&&window.__test.core.state.batteryItems===4&&window.__test.core.state.chapter===6));
 await page.evaluate(p=>{const t=window.__test;t.core.state.lanternOn=false;t.teleport(p.x,p.z);},CHAPTERS[6]);await page.keyboard.press('KeyE');await page.waitForTimeout(400);
 check('actual_final_E_ending48',await page.evaluate(()=>window.__test.screen==='ending'&&Math.abs(document.querySelector('#story-video').duration-48)<.2));await page.click('#skip-film');check('credits_kelly',await page.$eval('#modal-body',e=>e.textContent.includes('kelly')));await englishScreen('Credits');
 const legacy=new GameCore();legacy.state.position={x:85,z:125};legacy.state.chapter=3;legacy.state.graves=[{x:9,z:25,generation:1}];legacy.state.batteryItems=4;
 const raw=JSON.parse(legacy.save());raw.layoutVersion=0;const migrated=GameCore.load(JSON.stringify(raw));
 report.legacy_migration_observed={chapter:migrated.state.chapter,graves:migrated.state.graves.length,items:migrated.state.batteryItems,position:migrated.state.position};
 check('legacy_layout_preserves_progress_graves_items',migrated.state.chapter===3&&migrated.state.graves.length===1&&migrated.state.batteryItems===4&&Math.hypot(migrated.state.position.x-CHAPTERS[3].x,migrated.state.position.z-CHAPTERS[3].z)<.01);
 check('no_external_requests',report.remote.length===0);check('no_page_errors',report.errors.length===0);report.passed=true;
}catch(e){report.failure=String(e);console.error(e);}finally{await writeFile(output+'Web_Polish_Verification.json',JSON.stringify(report,null,2));if(browser)await browser.close();}
if(!report.passed)process.exitCode=1;
