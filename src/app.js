import {stableLights} from './stable-lights.js';
let syncLights;
import {beamHit,prepareBeam} from './beam-hit.js';
import {meadowShot} from './meadow-camera.js';
import {RUIN_ROOMS} from './core.js';
import {blocksGateway,nearFirstWalk} from './placement.js';
import {SEASON_ROOTS,OTHER_WAYS} from './core.js';
import {createLetterGarden} from './letter-garden.js';
import {gardenCount,isCryptStairs} from './core.js';
let updateGarden;
import {createFireflyRush} from './firefly-rush.js';
import {createFireflies} from './fireflies.js';
import {FIREFLY_SITES,rescuedLights} from './core.js';
let updateFireflies;
import {letterSketch} from './keeper-stations.js';
import {createSeasonImpacts} from './season-impact.js';
import {makeSupplyParcel} from './supply-parcel.js';
import * as THREE from 'three';
import {createGameFeedback} from './feedback.js';
import {createForestMusic} from './music.js';
import {GameCore,CHAPTERS,NODES,SEASONS,CRYPT_SEALS,FINAL_TREE,BELL_GARDEN,BELL_SEEDPODS,BELL_LETTER,KEEPER_LETTERS,getEndingStory,START,LIGHT_RADIUS,isWater,riverX,ruinWallAt,obstacleAt,BOUNDS} from './core.js';
import {createWorld} from './world.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
const $=id=>document.getElementById(id),KEY='kelly.the-fifth-season.web.v1',prefsKey=KEY+'.prefs';
let core=new GameCore(),world,renderer,scene,camera,screen='title',modalType='',modalClose=null,yaw=0,pitch=-.12,helpTime=0,lastTime=0,saveClock=0,aimClock=0,lastBeamKey='',aim=null,toastUntil=0,blockClock=0,filmKind='',drag=false,started=false,hasMoved=false;
let seasonImpacts=null;
let rushing=false;
let endingStory=null, canopyTime=0;
const held=new Set(),ray=new THREE.Raycaster(),forward=new THREE.Vector3(),up=new THREE.Vector3(0,1,0),beamEnd=new THREE.Vector3(),beamDirection=new THREE.Vector3(),groundPlane=new THREE.Plane(up,0);
const settings={quality:'balanced',sound:true,musicVolume:.5,sensitivity:1,language:'en',assist:true};try{Object.assign(settings,JSON.parse(localStorage.getItem(prefsKey)||'{}'));}catch{}settings.language='en';
settings.musicVolume=Number.isFinite(settings.musicVolume)?Math.max(0,Math.min(1,settings.musicVolume)):.5;
const forestMusic=createForestMusic(),feedback=createGameFeedback();
let saved=null;try{saved=localStorage.getItem(KEY);}catch{}
let presentLantern=false,beamRayClock=.06,lastRaySeason=-1;
const rush=createFireflyRush(feedback,toast,save);
function callFireflies(){
 if(screen==='playing'&&!modalType&&!document.hidden)rush.tap(core.state);
}
$('rush-call').onclick=()=>{callFireflies();$('rush-call').blur();};
let crates=[],nextSupply=18,clock=0,drawClock=0;
const tr=(ko,en)=>en;
const seasonKO=['봄','여름','가을','겨울'];
const chapterKO=['첫 번째 강가','새싹의 정원','햇살 숲','가시 골짜기','눈꽃 언덕','기억의 과수원','가장 오래된 나무'];
function localizedGuide(g){return g;}
let helpMainTrail=false,helpOriginUnderground=false;
function currentGuide(){return core.guidance({assisted:core.state.assist||helpTime>0,mainTrail:helpTime>0&&helpMainTrail&&helpOriginUnderground===core.state.inCrypt});}
function guideVisible(){
 return helpTime>0 || (core.state.assist && (core.state.chapter===0 || settings.guidance==='all'));
}
function focusGuide(){if(!guideVisible()){toast('Exploring freely. Press H if you want help finding the next step.');return;}const st=core.state,g=currentGuide();const t=core.millTask(),target={...g.target};
 if(t?.near&&t.correct!==false){
  const r=RUIN_ROOMS[1],u=t.tag==='echo'?.43*Math.sign(t.x):0,v=t.tag==='water'?-.59:0;
  target.x+=u*r.dz+v*r.dx;target.z+=v*r.dz-u*r.dx;
  target.y=t.tag==='water'?3.17:1.14;
 }
 const dx=target.x-st.position.x,dz=target.z-st.position.z;yaw=Math.atan2(-dx,-dz);pitch=Math.atan2(target.y-((world?.groundHeight?.(st.position.x,st.position.z,st)||0)+1.65),Math.hypot(dx,dz));lastBeamKey='';held.clear();}
const seasonNotes = [
 'Ice thaws and new shoots emerge.',
 'Grass thickens and branches fill with leaves.',
 'Leaves fall and soft growth wilts.',
 'Water freezes. Plants die back to bare stems.'
];
function turnLanternDial(){
 if(screen!=='playing'||modalType)return;
 const event=core.advanceSeason();
 if(event.type==='noop')return;

 beginSound();
 feedback.season(core.state.season);
 lastBeamKey='';
 const season=core.state.season;
 toast(SEASONS[season]+' · '+seasonNotes[season],3);
 if(core.state.lanternOn){ lastRaySeason=-1; applyBeam(0); }
 saveSoon();
}
function syncLanguage(){
 settings.language='en';document.documentElement.lang='en';
 const labels={'new-game':'Begin a journey','continue':'Continue journey','settings':'Settings & controls','credits':'Credits','skip-film':'Skip story · Enter','play-film':'Play story with sound','look-button':'Click to look around','focus-button':'Space · Face the next step'};
 for(const[id,label]of Object.entries(labels))if($(id))$(id).textContent=label;
 for(const[id,subtitle]of [['new-game','Light the lantern'],['continue','Return to the wood']]){const span=document.createElement('span');span.textContent=subtitle;$(id).append(span);}
 const footer=document.querySelector('#objective > small:last-child');if(footer)footer.textContent='H Help · J Letters · Esc Menu';
 $('move-tip').textContent='WASD move · Mouse look · Space face goal · Tab bag';
 storePrefs();
}

function toast(text,seconds=4){$('toast').textContent=text;toastUntil=clock+seconds;$('toast').style.opacity='1';}
let pendingSave;
function saveSoon(){
 // Keep an upper bound on autosave latency even under continuous painting.
 if(!pendingSave)pendingSave=setTimeout(save,450);
}
function save(){clearTimeout(pendingSave);pendingSave=0;if(!started)return;try{const data=core.save();if(saved!==data)localStorage.setItem(KEY,data);saved=data;}catch{toast('This browser cannot save here. Use Export save in the menu.',7);}}
function storePrefs(){try{localStorage.setItem(prefsKey,JSON.stringify(settings));}catch{}}
function unlock(){held.clear();if(document.pointerLockElement)document.exitPointerLock();drag=false;}
function beginSound(){if(settings.sound){forestMusic.unlock();feedback.sync(true);feedback.unlock();}}
function syncSound(){feedback.sync(settings.sound&&(screen==='playing'||screen==='canopy')&&!modalType&&!document.hidden);forestMusic.sync({state:core.state,enabled:settings.sound,volume:settings.musicVolume*(screen==='canopy'&&knockAnswered?Math.min(1,Math.max(0,(9.3-canopyTime+answerTime)/1.6)):1),playing:screen==='playing'||screen==='canopy',modal:!!modalType,hidden:document.hidden});$('story-video').muted=!settings.sound;}
let modalOpener=null;
function modal(title,body,buttons=[[core.state.inCrypt?'Continue · E':tr('숲으로 돌아가기 · E','Return to the wood · E'),closeModal]],type='record',onClose=null){if(!modalType)modalOpener=document.activeElement;held.clear();unlock();modalType=type;modalClose=onClose;$('dialog').scrollTop=0;$('modal-title').textContent=title;$('modal-body').replaceChildren();if(typeof body==='string')$('modal-body').textContent=body;else $('modal-body').append(body);$('modal-actions').replaceChildren();for(const [label,fn,secondary] of buttons){const b=document.createElement('button');b.textContent=label;if(secondary)b.className='secondary';b.onclick=()=>fn();$('modal-actions').append(b);}$('modal').classList.remove('hidden');$('dialog').querySelector('select,input,button:not(:disabled)')?.focus({preventScroll:true});syncSound();}
function closeModal(){const fn=modalClose;modalClose=null;modalType='';$('modal').classList.add('hidden');held.clear();if(modalOpener?.isConnected&&modalOpener.getClientRects().length)modalOpener.focus({preventScroll:true});modalOpener=null;syncSound();if(settings.sound&&screen==='playing')feedback.unlock();if(fn)fn();}
function renderInventory(){const st=core.state,body=document.createElement('div');body.innerHTML=`<p>${tr('필요할 때 꺼내 쓸 작은 빛을 모아두세요.','Follow the lights in side chambers. Match their season to free them. Green • Spring, yellow • Summer, amber • Autumn, blue • Winter.')}</p><p>Q · Firefly rush. Tap Q as the light enters gold. Each catch restores up to 12s of charge and grants 4s of faster sprinting. Rescues widen the band and extend the rush.</p><p>Fireflies · ${rescuedLights(st)}/${FIREFLY_SITES.length}   ·   Lantern off +${rescuedLights(st)*1.5} s per second</p><div class="battery-card"><div class="cell-icon"></div><div><h3>${tr('배터리 셀','BATTERY CELL')} × ${st.batteryItems}</h3><p>${tr('하나로 최대 60초 충전','Restores up to 60 seconds')}</p><p>${tr('랜턴','Lantern')}: ${Math.round(st.battery)} / 180 ${tr('초','seconds')}</p></div></div><progress max="180" value="${st.battery}"></progress>${st.keeperMemory==='carry'?'<article class="memory-item"><h3>The keeper’s seed-case</h3><p>One mended memory. Plant it with E beside the oldest tree.</p></article>':''}<p>${st.batteryItems===0?tr('착륙한 보급 상자에 다가가면 셀을 주울 수 있어요.','Walk near a landed supply crate to collect a cell.'):st.battery>=180?tr('충전이 가득 찼어요. 셀은 나중을 위해 보관해요.','Your lantern is full. Cells are kept for later.'):tr('E 또는 셀 사용 버튼을 누르세요. 하나를 사용합니다.','Press E or click Use cell. One cell is consumed.')}</p><small>${tr('Tab 또는 Esc로 닫기 · 가방을 열면 배터리가 쉬어요.','Tab or Esc: close · The journey rests while your bag is open.')}</small>`;modal(tr('여행자의 가방','Traveler’s bag'),body,[[tr('E · 셀 사용','E · Use cell'),useCell],[tr('가방 닫기 · Tab','Close bag · Tab'),closeModal,true]],'inventory');const b=$('modal-actions').firstElementChild;b.id='use-cell';b.disabled=st.batteryItems===0||st.battery>=180;if(b.disabled)$('modal-actions').lastElementChild.focus({preventScroll:true});}
function useCell(){const e=core.useBattery();if(e.type==='battery-used'){save();renderInventory();toast(tr('셀 하나를 사용했어요. 랜턴이 충전됐습니다.','One cell used. A little more light for the journey.'));}else toast(e.reason==='battery-full'?'The lantern is already full.':'Your bag is empty.');}
function settleKeeperMemory(choice){const event=core.chooseKeeperMemory(choice);if(event.type!=='memory-chosen')return;save();closeModal();toast(event.text,7);}
function showMemoryChoice(event){modal(event.title,keeperJournal([{title:'A memory with somewhere to go',body:event.text}]),[['1 · Carry it to the oldest tree',()=>settleKeeperMemory('carry')],['2 · Leave it with the garden',()=>settleKeeperMemory('garden')],['Decide later',closeModal,true]],'memory-choice');$('modal-actions').firstElementChild.focus();}
function showHelp(){
 const st=core.state,atBell=!st.inCrypt&&core.isNearBell()&&!st.bellSeedHarvested;
 helpTime=30;helpOriginUnderground=st.inCrypt;helpMainTrail=!st.inCrypt;
 const g=currentGuide(),lines=[g.place,g.action];
 if(atBell){
  const local=!st.cryptWaterRestored?'The bell roots need water from the buried works.':st.bellGardenRung?'Autumn opens the hanging pods to the left of the bell.':st.bellGardenBloomed?'Stand beside the lifted bell and press E to ring it.':'Spring raises the living branch beneath the bell.';
  lines.push('Optional · Silk garden',local);
 }
 lines.push('Space faces the marked step. Press R or click the lantern dial to turn it forward one season. Only the place you light will change.','Spring thaws ice and wakes shoots. Summer fills the branches. Autumn sheds the leaves. Winter freezes water and leaves bare stems.','F lights the lantern · Tab opens your bag · E examines · J opens letters.','Aim the light; no click needed. The trail stays lit for 30 seconds after you close this page.');
 const buttons=st.inCrypt&&!st.cryptWaterRestored?[
  ['Continue in the waterworks',closeModal],
  ['Guide me back to the main trail',()=>{helpMainTrail=true;closeModal();focusGuide();},true]
 ]:undefined;
 modal('Your next step',lines.join('\n\n'),buttons,buttons?'help':'record');
}
function keeperJournal(entries){
 const journal=document.createElement('div');journal.className='keeper-journal';
 for(const entry of entries){const article=document.createElement('article'),heading=document.createElement('h3');const letter=KEEPER_LETTERS.findIndex(item=>item.title===entry.title);
  if(letter>=0)article.append(letterSketch(letter));
  heading.textContent=entry.title;article.append(heading);
  for(const paragraph of entry.body.split(/\n\s*\n/)){const p=document.createElement('p');p.textContent=paragraph;article.append(p);}journal.append(article);
 }
 return journal;
}
const flowers=['Primrose','Daisy','Marigold','Snow star'];
function showLetter(event){
 const state=core.state;
 const entries=[{title:event.title,body:event.text}];
 if(event.secretOpened)entries.push({title:'Beneath the stone',body:'A hollow note passes under your feet. Somewhere below the courtyard, old stone has begun to move.'});
 entries.push(trailNote());
 if(OTHER_WAYS[state.chapter])entries.push({title:'A second way through',body:OTHER_WAYS[state.chapter]});
 const journal=keeperJournal(entries);
 journal.tabIndex=0;journal.setAttribute('aria-label','Letter and trail notes');
 const prompt=document.createElement('div');
 prompt.className='seed-choice';

 const wrap=document.createElement('div');
 wrap.append(journal,prompt);
 const actions=[
  ['R · Next seed',()=>{state.garden[event.chapter]=(state.garden[event.chapter]+1)%4;preview();},true],
  ['E · Plant & continue',closeModal]
 ];
 function preview(){
  const seed=state.garden[event.chapter];
  prompt.dataset.seed=seed;
  prompt.textContent=SEASONS[seed]+' · '+flowers[seed]+'    /    '+gardenCount(state)+'/4 seasons · '+gardenCount(state)*8+'% less drain';
 }
 preview();
 modal('The keeper’s letter',wrap,actions,'letter',()=>{
  saveSoon();
  feedback.seedRelease();
  if(event.secretOpened&&settings.sound)feedback.mechanism();
  held.clear();lastBeamKey='';
 });
}
function trailNote(){
 const state=core.state,chapter=CHAPTERS[state.chapter];
 if(state.inCrypt)return {title:'Side path · The Buried Waterworks',body:'The main trail continues above. The stairs lead back to the gate courtyard.'};
 if(state.chapter===6&&state.heartwoodGrown&&state.rootMask!==15)return {title:'Four roots',body:'Shine Spring, Summer, Autumn and Winter on the four buds beneath the oldest tree.'};
 if(state.chapter===6&&state.rootMask===15&&!state.wheelTurned)return {title:'The Yearwheel',body:'Turn the golden wheel beside the oldest tree with E.'};
 if(state.chapter===6&&state.heartwoodGrown)return {title:chapter.name,body:'The tree has grown. Bring the lantern to the stone beneath its branches.'};
 if(state.chapter>0 && state.chapter<6 && core.isChapterSolved()){
  return {title:chapter.name,body:chapter.clue+' Press E beside the letter.'};
 }
 if(state.chapter===5){
  const marks=core.getChapterMechanic().step;
  if(marks>0&&marks<4)return {title:chapter.name,body:'Stay by the grafted stock. Its last ring holds '+SEASONS[marks-1].toLowerCase()+'. Bring '+SEASONS[marks].toLowerCase()+' to the same tree.'};
 }
 return {title:'On the trail · '+chapter.name,body:chapter.hint};
}
function showNotes(){
 const entries=[{title:'The keeper’s letters',body:'These pages were left along a road you once walked together. Some have weathered edges. Others still seem to carry the warmth of a hand.'}];
 for(let i=0;i<core.state.chapter&&i<KEEPER_LETTERS.length;i++)entries.push(KEEPER_LETTERS[i]);
 if(core.state.cryptWaterRestored)entries.push({title:'At the buried waterworks',body:'Green had gathered around a copper band on the waterwheel. Under it: three rivets, set a little crooked. The water runs again. The repaired gate lifts its weight.'});
 if(core.state.keeperMemory==='carry')entries.push({title:'A promise you carry',body:'The mended copper seed-case is in your bag. At the oldest tree, you can set this remembered kindness among the roots.'});if(core.state.keeperMemory==='garden')entries.push({title:'A welcome left behind',body:'You chose to leave the seed-case in the Bell Garden. Its opened lid and new shoot will welcome a traveler you may never meet.'});if(core.state.keeperMemory==='planted')entries.push({title:'A memory given roots',body:'You planted the keeper’s seed-case beneath the oldest tree. What you carried now belongs to a place, and to whoever arrives next.'});if(core.state.bellGardenRung)entries.push({title:'The Bell Garden',body:BELL_LETTER.replace(/^THE BELL GARDEN\n\n/,'')});
 if(core.state.chapter>0){
  const count=gardenCount(core.state);
  const list=core.state.garden.slice(0,core.state.chapter).map((seed,i)=>CHAPTERS[i].name+' · '+flowers[seed]);
  entries.unshift({title:'The keeper’s garden · '+count+'/4',body:list.join('\n')+'\n\nEach different season saves 8% lantern power. Bring all four to the oldest tree.'});
 }
 if(core.state.completed){const ending=getEndingStory(core.state);entries.push({title:ending.title,body:ending.text});}
 if(core.state.bellGardenBloomed || core.state.bellGardenRung){
  const garden=core.state;
  const notes=garden.bellSeedHarvested?'The autumn pods have opened. One strand of seed-silk clings to my cuff.':garden.bellGardenRung?'The bell shook a cluster of closed pods loose from the leaves. Their husks are still green.':'The branch is high enough now. For the first time, the clapper hangs free.';
  entries.push({title:'Field note · The silk garden',body:notes});
 }
 if(!core.state.completed)entries.unshift(trailNote());
 if(core.state.chapter===0)entries.push({title:'An unread road',body:'No letter has been opened yet. The lantern is warm in your hand.'});
 modal('Letters from the keeper',keeperJournal(entries));
}
function showSettings(){const b=document.createElement('div');b.innerHTML=`<div class="settings-row"><label for="assist-setting">${tr('여행 방식','Journey guidance')}</label><select id="assist-setting"><option value="first">Chapter I only</option><option value="guided">${tr('편안하게 · 길과 정답 안내','Every chapter')}</option><option value="explore">${tr('직접 탐험하기','Off · explore from the start')}</option></select></div><div class="settings-row"><label for="language-setting">Language</label><select id="language-setting"><option value="en">English</option></select></div><div class="settings-row"><label for="quality">${tr('그래픽','Graphics')}</label><select id="quality"><option value="low">${tr('가볍게','Low')}</option><option value="balanced">${tr('균형','Balanced')}</option><option value="high">${tr('선명하게','High')}</option></select></div><div class="settings-row"><label for="sound-setting">${tr('음악과 나레이션','Music & narration')}</label><select id="sound-setting"><option value="on">On</option><option value="off">Off</option></select></div><div class="settings-row"><label for="music-volume">Music volume <output id="music-volume-value"></output></label><input id="music-volume" type="range" min="0" max="100" step="1" aria-label="Music volume"></div><p>${tr('WASD 이동 · 마우스 또는 방향키로 둘러보기\nSpace 목표 바라보기 · R 다음 계절\nF 랜턴 · Tab 가방 · E 읽기\nShift를 누르면 조금 더 빨리 걸어요.','WASD move · Mouse or arrow keys look\nSpace face goal · R next season\nSpring → Summer → Autumn → Winter → Spring\nF lantern · Tab bag · E read\nHold Shift to walk a little faster.').replaceAll('\n','<br>')}</p>`;modal(tr('편안한 여행을 위해','A comfortable journey'),b,[[tr('완료','Done'),closeModal]],'settings');$('music-volume').value=Math.round(settings.musicVolume*100);$('music-volume-value').textContent=Math.round(settings.musicVolume*100)+'%';$('music-volume').oninput=e=>{settings.musicVolume=Number(e.target.value)/100;$('music-volume-value').textContent=e.target.value+'%';storePrefs();beginSound();syncSound();};$('assist-setting').value=core.state.assist?(settings.guidance==='all'?'guided':'first'):'explore';$('language-setting').value=settings.language;$('quality').value=settings.quality;$('sound-setting').value=settings.sound?'on':'off';$('assist-setting').onchange=e=>{settings.guidance=e.target.value==='guided'?'all':'first';helpTime=0;core.state.assist=e.target.value!=='explore';settings.assist=core.state.assist;storePrefs();save();};$('language-setting').onchange=e=>{settings.language='en';storePrefs();syncLanguage();showSettings();};$('quality').onchange=e=>{settings.quality=e.target.value;setQuality();storePrefs();};$('sound-setting').onchange=e=>{settings.sound=e.target.value==='on';storePrefs();beginSound();syncSound();};}
function showCredits(ending=false){
 const entries=[];
 if(ending){const final=endingStory||getEndingStory(core.state);entries.push({title:final.title,body:final.text});}
 entries.push({title:'The Fifth Season',body:'An individual game by kelly\nOpenGame Game Jam #1 · Web edition\n\nThe lantern was never meant to keep the forest young. It was meant to help you walk through change.'});
 entries.push({title:'Made with care',body:'Forest, stone and lantern · Poly Haven (CC0)\nOriginal score · Python, NumPy & SciPy\nEnglish voice · Kokoro-82M / bm_george (synthetic)\nIllustrations · OpenAI image generation\nDevelopment assistance · OpenAI Codex / GPT\nRendering · Three.js (MIT)'});
 modal(ending?'A light for someone else':'Made with care',keeperJournal(entries),[[ending?'Return to title':'Close',ending?showTitle:closeModal]],'credits');
}
function showPause(){save();modal(tr('오솔길에서 잠시 쉬어가요','Rest by the path'),tr('랜턴과 숲이 당신을 기다려요.','Your lantern and the forest wait for you.'),[[tr('계속 걷기','Resume'),closeModal],[tr('설정과 조작법','Settings & controls'),showSettings,true],[tr('저장 백업 내보내기','Export save'),exportSave,true],[tr('저장 백업 불러오기','Import save'),importSave,true],[tr('타이틀로 돌아가기','Return to title'),()=>{closeModal();showTitle();},true]],'pause');}
function exportSave(){save();const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([core.save()],{type:'application/json'}));a.download='TheFifthSeason-save.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);toast('Save backup exported.');}
function importSave(){const f=document.createElement('input');f.type='file';f.accept='.json,application/json';f.onchange=async()=>{try{const raw=JSON.parse(await f.files[0].text());if(raw.version!==1||!raw.position||!Array.isArray(raw.graves))throw Error('format');core=GameCore.load(raw);started=true;resetWorldState();save();closeModal();play();toast('Your journey has been restored.');}catch{toast('That file is not a valid journey backup.',6);}};f.click();}
function showTitle(){save();unlock();$('story-video').pause();$('film').classList.add('hidden');closeModal();screen='title';$('title').classList.remove('hidden');$('hud').classList.add('hidden');$('continue').disabled=!saved;syncLanguage();if(saved){const state=GameCore.load(saved).state;$('continue').querySelector('span').textContent=state.completed?'Revisit the ending':'Chapter '+(state.chapter+1)+' · '+CHAPTERS[state.chapter].name;}syncSound();}
function resetWorldState(fresh=false){rush.reset();lastLocation='';seasonImpacts?.clear();for(const c of crates)scene.remove(c.mesh);crates=[];nextSupply=18;
 // The opening forest was already set to spring and uploaded behind
 // the title. A saved journey or later restart still has to restore it.
 if(!fresh||!initialSpring)world.restoreSeasons(core.state);
 initialSpring=false;
 helpTime=0;hasMoved=false;lastBeamKey='';yaw=0;pitch=-.10;const g=currentGuide(),p=core.state.position;if(core.state.chapter===0)yaw=Math.atan2(-(g.target.x-p.x),-(g.target.z-p.z));graveCount=-1;addCrate(core.state.position.x-3,core.state.position.z+2,false);addCrate(core.state.position.x-5,core.state.position.z-3,false);}
function play(){screen='playing';core.state.phase='playing';syncLanguage();$('title').classList.add('hidden');$('film').classList.add('hidden');$('hud').classList.remove('hidden');$('look-button').classList.remove('hidden');beginSound();syncSound();if(core.state.chapter===0&&!guideVisible())toast('Your lantern changes only what it touches. Press H if you want a trail hint.',6);}
function newGame(){beginSound();if(saved){modal('Begin again?','Start a new journey and replace your current progress?',[['Begin a new journey',()=>{closeModal();startNew();}],['Keep my journey',closeModal,true]],'confirm');}else startNew();}
function startNew(){const previous=saved?GameCore.load(saved).state:core.state;core=new GameCore();core.state.assist=settings.assist!==false;core.state.graves=structuredClone(previous.graves);core.state.generation=previous.generation;started=true;if(forestReady)resetWorldState(true);else pendingStart=true;save();film('opening');}
function continueGame(){if(!saved)return;if(!forestReady){beginSound();waitForForest(continueGame);return;}core=GameCore.load(saved);started=true;resetWorldState();play();if(core.state.completed)leaveLantern(getEndingStory(core.state));}
function film(kind,story=null){if(kind==='ending')endingStory=story||getEndingStory(core.state);unlock();filmKind=kind;screen=kind;core.state.phase=kind;$('hud').classList.add('hidden');$('title').classList.add('hidden');$('film').classList.remove('hidden');const v=$('story-video');held.clear();v.src=kind==='opening'?'assets/opening.mp4?v=grove19':'assets/ending.mp4?v=grove19';v.muted=!settings.sound;v.playbackRate=1;v.onended=finishFilm;$('film-caption').textContent=kind==='opening'?'The first light':endingStory.caption;$('play-film').classList.add('hidden');v.play().catch(()=>$('play-film').classList.remove('hidden'));syncSound();}
function leaveLantern(story){
 world.setGuide(null,false);
 endingStory=story;canopyTime=0;knockAnswered=false;held.clear();unlock();screen='canopy';
 $('hud').classList.add('hidden');
}
const quietCamera=window.matchMedia('(prefers-reduced-motion: reduce)');
let knockAnswered=false,answerTime=0;
function answerKnock(){
 if(screen!=='canopy'||canopyTime<1.3||knockAnswered)return;
 knockAnswered=true;answerTime=canopyTime;
 feedback.knockBack();feedback.keeperReply(settings.musicVolume);world.wakeForest();
 world.seasonField.thaw(FINAL_TREE);
 $('knock-back').textContent=core.state.cryptWaterRestored?'The roots answer from the cistern.':'The sound carries across the water.';
}
$('knock-back').onclick=answerKnock;
function settleUnderCanopy(dt){
 if(canopyTime===0){
  feedback.pipeCall();
  $('knock-back').textContent='Two close together. Then one on its own.';
  $('knock-back').classList.remove('hidden');
 }
 if(canopyTime<1.3 && canopyTime+dt>=1.3){
  $('knock-back').textContent='E · Knock back';$('knock-back').classList.remove('hidden');
 }
 if(canopyTime>=5.8 && !knockAnswered)answerKnock();

 canopyTime+=dt;
 world.lantern.visible=false;
 const since=knockAnswered?canopyTime-answerTime:0;
 meadowShot(camera,FINAL_TREE,since,quietCamera.matches,world.groundHeight);
 if(since>2.4){
  const line=since<5.7?'For the first time in years, someone knocks back.':
   core.state.keeperMemory==='planted'?'Where you planted the little seed, two shoots lean together.':
   core.state.keeperMemory==='garden'?'Far down the path, a bell rings in the garden you left behind.':
   'You turn the lantern handle toward the path. Just as you were taught.';
  if($('knock-back').textContent!==line)$('knock-back').textContent=line;
  $('knock-back').classList.toggle('hidden',since>8.85);
 }
 if(since>=9.3 && world.finalTreePresentation().grown)film('ending',endingStory);
}
function finishFilm(){const kind=filmKind;$('story-video').pause();$('film').classList.add('hidden');$('play-film').classList.add('hidden');if(kind==='ending'){screen='ending';save();showCredits(true);}else{waitForForest(()=>{play();save();});}}
function addCrate(x,z,fall=true){if(core.state.inCrypt)return false;
 const origin={x,z};
 let found=false;
 for(let j=0;j<17;j++){
  const a=j*Math.PI*.75,r=j===0?0:j<=8?2.8:5.3;
  x=origin.x+r*Math.cos(a);z=origin.z+r*Math.sin(a);
  const p={x,z};
  if(x<BOUNDS.minX+1||x>BOUNDS.maxX-1||z<BOUNDS.minZ+1||z>BOUNDS.maxZ-1)continue;
  if(blocksGateway(x,z)||nearFirstWalk(x,z,1.2))continue;
  if(Math.hypot(x-FINAL_TREE.x,z-FINAL_TREE.z)<8.7||isWater(x,z)||isCryptStairs(p)||world.overlapsRuinWater(x,z,.5,.5,-.1,.5)||ruinWallAt(p)||obstacleAt(p)||!world.canWalk(x,z))continue;
  if([...CHAPTERS,...NODES,BELL_GARDEN].some(n=>Math.hypot(x-n.x,z-n.z)<2.7))continue;
  if(crates.some(c=>Math.hypot(x-c.x,z-c.z)<1.4))continue;
  found=true;break;
 }
 if(!found)return false;
 const {mesh:g,canopy}=makeSupplyParcel();g.position.set(x,fall?12:0,z);scene.add(g);world.seasonField?.attach(g);canopy.visible=fall;crates.push({mesh:g,canopy,x,z,height:g.position.y});return true;}
function tickCrates(dt){
 const state=core.state;
 if(state.inCrypt)return;
  const supplyRadius=state.battery<=0&&state.batteryItems===0?12:34;
  for(let i=crates.length-1;i>=0;i--){
   const c=crates[i];
   if(Math.hypot(c.x-state.position.x,c.z-state.position.z)>supplyRadius){
    scene.remove(c.mesh);crates.splice(i,1);
   }
  }
  if(state.battery<=0&&state.batteryItems===0&&!crates.some(c=>Math.hypot(c.x-state.position.x,c.z-state.position.z)<12))nextSupply=Math.min(nextSupply,1);
 nextSupply-=dt;if(nextSupply<=0){if(crates.length<4){const p=core.state.position;if(addCrate(p.x+Math.sin(clock)*7,p.z+Math.cos(clock)*7,true))toast(tr('근처에 보급 상자가 내려오고 있어요.','A supply drifts down nearby.'));}nextSupply=40;}for(let i=crates.length-1;i>=0;i--){const c=crates[i];if(c.height>0){c.height=Math.max(0,c.height-dt*2.2);c.mesh.position.y=c.height;c.mesh.rotation.y=Math.sin(clock*.8)*.1;if(c.height===0)c.canopy.visible=false;}else if(Math.hypot(c.x-core.state.position.x,c.z-core.state.position.z)<2){core.collectSupply();scene.remove(c.mesh);crates.splice(i,1);save();toast(tr('배터리 셀을 가방에 넣었어요. Tab으로 열 수 있어요.','Battery cell stored. Tab opens your bag.'));}}}
function updateCamera(dt=0){const p=core.state.position;camera.position.set(p.x,world.groundHeight(p.x,p.z,core.state)+1.65,p.z);camera.rotation.set(pitch,yaw,0,'YXZ');if(world.lantern){world.lantern.visible=screen==='playing';world.lantern.rotation.z=Math.sin(clock*2)*.015;}}
let lampLight,lampTarget,warmGlow;
const mechanismLabels=[
 [],
 ['Intake root','Old sill'],
 ['Thaw basin','Root intake'],
 ['Briar latch','Counterweight'],
 ['Ice sill','Sluice pin'],
 ['Memory tree','Bud bed','Sun bed','Leaf bed','Frost bed']
];
function objectName(node){
 return mechanismLabels[node.chapter]?.[node.index] || 'Side chamber';
}
const beamTargets=new Set(['water','flora','surface','heartwood','ancient-canal','bell-garden',BELL_SEEDPODS,
 ...SEASON_ROOTS.map(n=>n.id),...NODES.map(n=>n.id),...CRYPT_SEALS.map(n=>n.id)]);
const castTargets=[];
let fixedTargets;
function castList(){
 if(core.state.inCrypt)return world.cryptBeam;
 if(!fixedTargets){
  fixedTargets=[...new Set([...world.surfaceTargets,...world.waterMeshes,...world.rootTargets,...world.finalTreeTargets,
   ...world.canalTargets,...world.bellTargets,...world.cryptTargets,...world.occluderMeshes,...world.floraMeshes,...world.puzzleMeshes.values()])];
  for(const mesh of fixedTargets)castTargets.push(mesh);
 }
 castTargets.length=fixedTargets.length;
 for(const crate of crates)castTargets.push(crate.mesh);
 for(const child of scene.children)if(child.userData.grave)castTargets.push(child);
 return castTargets;
}
function applyBeam(dt){
 if(!core.state.lanternOn){
  if(aim||beamRayClock!==1){aim=null;aimClock=0;beamRayClock=1;$('aim-label').textContent='';}
  return;
 }
 aimClock+=dt;beamRayClock+=dt;if(beamRayClock<.06&&lastRaySeason===core.state.season)return;beamRayClock=0;lastRaySeason=core.state.season;camera.updateMatrixWorld();ray.setFromCamera(new THREE.Vector2(0,0),camera);ray.far=13;const hit=beamHit(ray,castList());let targetId,point;if(hit){let o=hit.object;while(o&&!o.userData.targetId)o=o.parent;targetId=o?.userData.targetId;point=hit.point;}else if(!core.state.inCrypt){const p=ray.ray.intersectPlane(groundPlane,beamEnd);if(p&&p.distanceTo(camera.position)<13){point=p;targetId=isWater(p.x,p.z)?'water':'flora';}}

 if(point&&!beamTargets.has(targetId))targetId='surface';
 aim=point?{id:targetId,point:{x:point.x,y:point.y,z:point.z}}:null;
 if(!aim){aimClock=0;$('aim-label').textContent='';return;}
 const s=core.state,node=NODES.find(n=>n.id===targetId);
 const onRiver=s.chapter===0&&s.tutorialStep>=2&&guideVisible();
 const label=onRiver?'':s.chapter>0&&!guideVisible()?(s.lanternOn?'': 'F · Light your lantern'):!s.lanternOn?tr('F · 랜턴을 켜세요','F · Light your lantern'):targetId==='water'?(s.season===3?tr('물을 비추면 얼음길이 생겨요','Winter · Wait for solid ice'):'Turn the dial to Winter to freeze the stream'):targetId===FINAL_TREE.id?(s.heartwoodGrown?(s.rootMask===15?(s.wheelTurned?'E nearby · Leave the lantern':'Turn the golden Yearwheel'):'Four roots await their seasons'):'Spring · Wake the shoot'):targetId==='ancient-canal'?`${SEASONS[s.season]} on the old watercourse`:targetId===BELL_GARDEN.id?(s.bellGardenRung?'The Bell Garden':s.bellGardenBloomed?'The bell is raised · E nearby':'Closed buds beneath a sleeping bell'):CRYPT_SEALS.some(n=>n.id===targetId)?`${CRYPT_SEALS.find(n=>n.id===targetId).name} · ${SEASONS[s.season]} light`:node?`${objectName(node)} · ${SEASONS[s.season]} light`:s.inCrypt?'Stonework · Aim at a mechanism':'';
 writeHud($('aim-label'),label);
 // A distant beam through the previous arch must not solve the basin on approach.
 if(targetId==='ch2-node0'&&!s.chapterMechanics.basinFull&&s.season===0&&
    (s.chapter!==2||Math.hypot(s.position.x-node.x,s.position.z-node.z)>6)){
  if(s.chapter===2)$('aim-label').textContent='Walk closer to thaw the basin';
  lastBeamKey='';
  return;
 }
 const seal=CRYPT_SEALS.find(n=>n.id===targetId);
 if(s.inCrypt&&seal){
  const done=s.cryptSealSolved.includes(seal.id);
  const action=done?'Restored':!s.lanternOn?'F · Light lantern':s.season===seal.requiredSeason?'Receiving light':guideVisible()?'R · '+SEASONS[seal.requiredSeason]:'Dormant';
  $('aim-label').textContent=seal.name+' · '+action;
 }
 if(targetId===BELL_SEEDPODS && s.bellGardenRung){
  $('aim-label').textContent=s.bellSeedHarvested?'Split seed husks':'Silk pods';
 }
 const root=SEASON_ROOTS.find(n=>n.id===targetId);
 if(root)$('aim-label').textContent=root.name+' root · '+(s.rootMask&(1<<root.season)?'Alive':root.name+' light');
 if(node?.index===1&&node.chapter===s.chapter&&!core.isChapterSolved())$('aim-label').textContent=OTHER_WAYS[s.chapter];
 if(!s.lanternOn||s.battery<=0)return;aimClock=0;const track=node&&node.chapter===s.chapter;const previous=track?core.getChapterMechanic(node.chapter):null;const key=`${targetId}|${Math.floor(point.x/.75)}|${Math.floor(point.y/.75)}|${Math.floor(point.z/.75)}|${s.season}|${targetId==='ch4-node1'&&s.chapterMechanics.frostCrossed?'crossed':''}`;if(key===lastBeamKey)return;lastBeamKey=key;const e=core.applySeason(targetId,{x:point.x,y:point.y,z:point.z});if(e.type==='season-applied'){
  const progress=track?core.getChapterMechanic(node.chapter):null;
  if(progress&&previous&&(progress.step>previous.step||progress.complete&&!previous.complete)){
   feedback.ruinMovement(node.chapter,progress.complete);
   if(!progress.complete&&node.chapter===2)toast('Half full · Turn right and shine Summer on the root.',5);
   if(!progress.complete&&node.chapter===3)toast('Leaves fall. Press F to let the vine sleep in darkness.',6);
   if(!progress.complete&&node.chapter===5)feedback.fireflyNote(progress.step);
  }
  seasonImpacts?.emit({x:point.x,y:point.y,z:point.z},s.season,camera,targetId);if(!e.surface&&!e.crypt&&!e.bellGarden&&!e.heartwood)world.applySeason(point,s.season,LIGHT_RADIUS);if(e.root){if(settings.sound)feedback.fireflyNote(s.season+1);toast(e.fifth?'Four lights · Turn the golden Yearwheel beside the tree with E.':SEASONS[s.season]+' lives here. The root will remember.',4);save();}
 if(e.heartwood&&e.grew){toast('Four buds, four seasons. Shine a different season on each root.',5);if(settings.sound){feedback.sync(true);feedback.unlock().then(ok=>{if(ok)feedback.heartwoodGrowth?.();});}}if(e.seedHarvest){feedback.seedRelease();toast('The pods split. One lantern cell slips into your bag.',5);}else if(e.bellGarden&&e.solved)toast('The chain lifts the bell. Step closer and press E.',4);if(e.crypt){
  if(e.solved){
   feedback.fireflyNote(e.restoredCount);
   const next=CRYPT_SEALS[e.waterStage];
   toast(next&&!guideVisible()?e.restoredCount+'/4 restored':next?e.restoredCount+'/4 restored · '+(e.restoredCount>e.waterStage?'Reconnect the flow at the ':'Next · ')+next.name:
    '4/4 restored · Press E at the golden seed to release the water.',4);
  }else if(guideVisible())toast(seal.clue,4);
 }if(e.recovered)toast(tr('얼음이 녹아 마지막 안전한 땅으로 돌아왔어요.','The ice melted. You returned to safe ground.'));else if(e.optionalReward&&!e.seedHarvest)toast(`Firefly freed · ${rescuedLights(s)}/${FIREFLY_SITES.length}   +1 cell. Switch off the lantern to recharge.`,5);else if(progress?.complete&&!previous?.complete)toast(['','The roots settle against the sill.','The summer roots lift the watergate.','The withered briar lets the latch rise.','You crossed the frozen sill.','One full year has opened the archive.'][node.chapter],3);saveSoon();}}
let lastLocation='';
function announceLocation(st){
 const location=st.generation+'-'+st.chapter+'-'+st.inCrypt;
 if(location===lastLocation)return;
 lastLocation=location;
 const card=$('location-card');
 card.querySelector('small').textContent=st.inCrypt?'BELOW THE SANCTUARY':'CHAPTER '+['I','II','III','IV','V','VI','VII'][st.chapter];
 card.querySelector('strong').textContent=st.inCrypt?'The Buried Waterworks':CHAPTERS[st.chapter].name;
 card.getAnimations().forEach(a=>a.cancel());
 if(!guideVisible())card.animate([{opacity:0},{opacity:1,offset:.12},{opacity:1,offset:.74},{opacity:0}],{duration:3700});
}
// Avoid replacing text nodes and invalidating the HUD layout every frame.
function writeHud(node,value){
 const text=String(value);
 if(node.textContent!==text)node.textContent=text;
}
function updateHud(){if(!modalType)announceLocation(core.state);document.body.classList.toggle('exploring',core.state.chapter>0);document.body.classList.toggle('route-guided',guideVisible());const st=core.state,raw=currentGuide(),g=localizedGuide(raw);writeHud($('season-name'),tr(seasonKO[st.season],SEASONS[st.season].toUpperCase()));writeHud($('lamp-state'),`${st.lanternOn?tr('랜턴 ON','LANTERN ON'):tr('랜턴 OFF','LANTERN OFF')} · ${Math.ceil(st.battery/180*100)}%`);$('battery-fill').style.width=`${Math.ceil(st.battery/180*100)}%`;writeHud($('item-count'),st.batteryItems);writeHud($('chapter-label'),`CHAPTER ${st.chapter+1} OF 7`);if(st.inCrypt)writeHud($('chapter-label'),`BENEATH THE SUNDIAL GATE`);writeHud($('place'),st.inCrypt?(guideVisible()?g.place:'The Buried Waterworks'):guideVisible()?g.place:CHAPTERS[st.chapter].name);writeHud($('action'),guideVisible()?g.action:'');
 const approachingBasin=st.chapter===2&&!st.chapterMechanics.basinFull&&raw.stage==='door'&&raw.distance>6;
 const crossing=raw.stage==='river-ice',solid=crossing&&raw.iceStrength===1;
 const selected=!solid&&!approachingBasin&&raw.requiredSeason!=null&&raw.stage!=='approach'&&guideVisible();$('suggested-season').classList.toggle('hidden',!selected);if(selected){
  const targetSeason=SEASONS[raw.requiredSeason];
  writeHud($('suggested-season'),crossing?(st.season!==3?'R · Select Winter':st.lanternOn?'Aim low over the water':'F · Light the lantern'):raw.requiredSeason===st.season ? targetSeason+' ready · Shine here' : 'Turn the dial to '+targetSeason);
 }$('interact-now').classList.toggle('hidden',!core.isChapterSolved()||!core.isNearChapterStone());if(core.nearRootDial()){
  $('interact-now').classList.toggle('hidden',st.rootAwake);
  writeHud($('interact-now'),'E · Open the bronze lily');
 }else if(st.inCrypt){$('interact-now').classList.toggle('hidden',!core.canReadCryptRelic());writeHud($('interact-now'),core.isCryptSolved()?'E · Release the watercourse':'E · Read the seed valve');}else writeHud($('interact-now'),tr(st.chapter===6?'E · 랜턴 돌려주기':'E · 편지 읽기',st.chapter===6?'E · Return the lantern':'E · Read the letter'));if(!st.inCrypt&&core.isNearBell()&&(!st.bellGardenRung||st.keeperMemory==='unmade'||!st.bellSeedHarvested)){$('interact-now').classList.remove('hidden');writeHud($('interact-now'),st.bellGardenRung?(st.keeperMemory==='unmade'?'E · Read the seed-case':'E · Examine the pods'):core.canRingBell()?'E · Ring the garden bell':'E · Examine the sleeping bell');}if(st.chapter===6&&st.keeperMemory==='carry'&&core.isNearChapterStone()){$('interact-now').classList.remove('hidden');writeHud($('interact-now'),'E · Plant the remembered seed');}if(core.isNearWheel()&&!st.wheelTurned&&st.keeperMemory!=='carry'){
  $('interact-now').classList.remove('hidden');
  writeHud($('interact-now'),st.rootMask===15?'E · Turn the Yearwheel':'E · Inspect the Yearwheel');
 }
 if($('interact-now').classList.contains('hidden')){
  const observation=core.nearbyObservation?.();
  if(observation){writeHud($('interact-now'),'E · Examine '+observation.name);$('interact-now').classList.remove('hidden');}
 }
 $('focus-button').classList.toggle('hidden',!guideVisible());writeHud($('move-tip'),guideVisible()?'WASD move · Mouse look · Space face goal · Tab bag':'WASD move · Mouse look · R next season · F lantern · Tab bag');writeHud($('guide-mode'),guideVisible()?tr('편안한 여행','GUIDED JOURNEY'):tr('직접 탐험','EXPLORATION'));
 const nextSeason=SEASONS[(st.season+1)%SEASONS.length];
 if($('advance-name').textContent!==nextSeason){
  writeHud($('advance-name'),nextSeason);
  $('advance-season').setAttribute('aria-label','Advance one season to '+nextSeason);
 }
 // Once the passage is open, let the walking instruction take precedence.
 if(raw.waitingForIce||(st.chapter===0&&st.tutorialStep>=2&&guideVisible())||(guideVisible()&&(raw.stage==='cross-ice'||(raw.stage==='entry'&&core.isObstacleOpen(aim?.id)))))writeHud($('aim-label'),'');
 const task=core.millTask();
 if(task?.near&&task.correct!==false){
  $('interact-now').classList.remove('hidden');
  writeHud($('interact-now'),task.tag==='echo'?(st.lanternOn?'F · Dim lantern / E · Chime':'E · Sound the chime'):(task.season===3?'Winter · E · Lock wheel':'Spring · E · Release'));
 }else if(st.chapter===2&&!st.mill.route&&core.isNearChapterStone())writeHud($('interact-now'),'E · Inspect seal');
 const guiding=guideVisible();world.setGuide(g.target,guiding);$('direction').classList.toggle('hidden',!guiding);let markerVisible=false;if(guiding){const dx=g.target.x-st.position.x,dz=g.target.z-st.position.z,desired=Math.atan2(-dx,-dz),diff=THREE.MathUtils.euclideanModulo(desired-yaw+Math.PI,Math.PI*2)-Math.PI;const direction=Math.abs(diff)<.3?tr('앞으로 걸어가세요','WALK AHEAD'):Math.abs(diff)>2.5?tr('뒤쪽에 있어요','TURN AROUND'):diff<0?tr('오른쪽을 보세요','LOOK RIGHT'):tr('왼쪽을 보세요','LOOK LEFT');const top=$('bearing');const freezeFirst=crossing&&Math.abs(diff)<.3&&!solid;
 const showStrength=raw.waitingForIce||solid&&Math.abs(diff)<.3;
 const meter=$('ice-meter');
 meter.hidden=!showStrength;
 $('direction').classList.toggle('ice-active',showStrength);
 if(showStrength){
  const amount=Math.max(0,Math.min(1,raw.iceStrength));
  meter.firstElementChild.style.transform='scaleX('+amount.toFixed(3)+')';
  meter.classList.toggle('safe',solid);
 }
 const inReach=selected&&raw.stage!=='river-ice'&&Math.hypot(dx,dz)<8&&Math.abs(diff)<.3;
  writeHud(top,task?.near&&task.correct!==false?
   (task.tag==='echo'?(st.lanternOn?'F · DIM THE LANTERN':'E · SOUND THE CHIME'):!st.lanternOn?'F · LIGHT THE LANTERN':task.season===st.season?'E · TURN THE WHEEL':'R · SELECT '+SEASONS[task.season].toUpperCase()):
   task?direction+' · '+Math.ceil(Math.hypot(dx,dz))+' m':raw.waitingForIce?'ICE FORMING · WAIT':solid&&Math.abs(diff)<.3?'SOLID ICE · WALK AHEAD':freezeFirst?(st.season!==3?'R · SELECT WINTER':!st.lanternOn?'F · LIGHT THE LANTERN':'AIM AT THE WATER'):inReach?(st.lanternOn?'AIM THE LANTERN':'F · LIGHT THE LANTERN'):`${direction} · ${Math.hypot(dx,dz)<1?'< 1':Math.ceil(Math.hypot(dx,dz))} m`);const v=new THREE.Vector3(g.target.x,g.target.y??1.65,g.target.z).project(camera);if(v.z>0&&v.z<1&&Math.abs(v.x)<.94&&Math.abs(v.y)<.88&&(Math.abs(v.x)>.33||v.y>-.23)){const m=$('world-marker');markerVisible=true;m.style.left=`${(v.x+1)*innerWidth/2}px`;m.style.top=`${Math.max(36,Math.min(innerHeight-76,(1-v.y)*innerHeight/2-34))}px`;writeHud(m,tr('다음 목표',raw.stage==='river-ice'?'ICE PATH':raw.stage==='bank'?'FAR BANK':st.chapter===0?'NEXT STONE':'NEXT STEP'));}}
 $('world-marker').classList.toggle('hidden',!markerVisible);$('toast').style.opacity=clock<toastUntil?'1':'0';$('look-button').classList.toggle('hidden',!!document.pointerLockElement||drag||hasMoved);$('reticle').classList.toggle('target-ready',!!aim&&(aim.id==='water'||aim.id==='ancient-canal'||aim.id===FINAL_TREE.id||aim.id===BELL_GARDEN.id||aim.id===BELL_SEEDPODS||CRYPT_SEALS.some(n=>n.id===aim.id)||NODES.some(n=>n.id===aim.id)));}
let graveCount=-1;
function updateGraves(){if(graveCount===core.state.graves.length)return;graveCount=core.state.graves.length;for(const old of [...scene.children])if(old.userData.grave)scene.remove(old);for(const g of core.state.graves){const stone=new THREE.Mesh(new THREE.BoxGeometry(.65,.95,.22),new THREE.MeshStandardMaterial({color:0x8b9582,roughness:1}));stone.position.set(g.x,(g.inCrypt?world.groundHeight(g.x,g.z,{cryptOpen:true,inCrypt:true}):0)+.48,g.z);stone.userData.grave=true;scene.add(stone);const top=new THREE.Mesh(new THREE.CylinderGeometry(.325,.325,.22,12),stone.material);top.rotation.x=Math.PI/2;top.position.y=.46;stone.add(top);world.seasonField?.attach(stone);}}
let lastHud=-Infinity,lastHudKey='';
function refreshHud(now){
 const s=core.state;
 const key=s.chapter*100+s.season*10+Number(s.lanternOn)+Number(s.inCrypt)*2+Number(guideVisible())*4;
 if(now-lastHud>=50||lastHudKey!==key||presentLantern){
  lastHudKey=key;lastHud=now;updateHud();
 }
}
function tick(now){requestAnimationFrame(tick);const dt=Math.min(.06,(now-lastTime)/1000||0);lastTime=now;if(document.hidden||modalType||(screen!=='playing'&&screen!=='canopy'))return;clock+=dt;drawClock+=dt;const active=screen==='playing'&&!modalType&&!document.hidden;if(active){core.state.phase='playing';core.tick(dt);rush.tick(core.state,dt);const feedbackStart={...core.state.position};helpTime=Math.max(0,helpTime-dt);if(held.has('ArrowLeft'))yaw+=dt*1.3;if(held.has('ArrowRight'))yaw-=dt*1.3;if(held.has('ArrowUp'))pitch=Math.min(1.25,pitch+dt);if(held.has('ArrowDown'))pitch=Math.max(-1.25,pitch-dt);let x=0,z=0;if(held.has('KeyW'))z-=1;if(held.has('KeyS'))z+=1;if(held.has('KeyA'))x-=1;if(held.has('KeyD'))x+=1;if(x||z){hasMoved=true;const sprintSpeed=core.state.rushSeconds>0?7.4:5.2;const speed=(held.has('ShiftLeft')?sprintSpeed:3.7)*dt/Math.hypot(x,z),dx=(Math.cos(yaw)*x+Math.sin(yaw)*z)*speed,dz=(-Math.sin(yaw)*x+Math.cos(yaw)*z)*speed;const nx=core.state.position.x+dx,nz=core.state.position.z+dz;const e=(core.state.inCrypt?world.cryptGateBlocked(nx,nz):!world.canWalk(nx,nz))?{type:'blocked',reason:'bounds'}:core.tryMove(nx,nz);if(e.type==='blocked'&&clock>blockClock&&!core.nearRootDial()&&!(guideVisible()&&core.state.chapter===0&&core.state.tutorialStep===2&&e.reason==='water')){toast(e.reason==='water'&&core.waterSeasonAt({x:nx,z:nz})===3?'Wait for the ice to harden.':e.reason==='water'?(core.state.chapter===0?'Turn the dial to Winter with R. Shine on the water ahead as you cross.':'The water cannot carry you in this state.'):e.freezing?'Wait for the ice to harden.':e.reason==='obstacle'?'The passage is blocked. Watch how the obstacle responds to your lantern.':e.reason==='crypt-device'?'Step back to shine the lantern on the carving.':e.reason?.startsWith('crypt')?'Ancient stone blocks the way.':e.reason==='ruin-wall'?'Ancient stone blocks the way. Look for an opening in the ruins.':'The forest grows dense here. Return to the old path.',3);blockClock=clock+4;}}
 const bellX=BELL_GARDEN.x-core.state.position.x,bellZ=BELL_GARDEN.z-core.state.position.z;
 const bellDistance=Math.hypot(bellX,bellZ);
 const bellPan=(bellX*Math.cos(yaw)-bellZ*Math.sin(yaw))/Math.max(1,bellDistance);
 feedback.landmark(dt,bellDistance,bellPan,core.state.inCrypt,core.state.bellGardenRung);
 const moved=Math.hypot(core.state.position.x-feedbackStart.x,core.state.position.z-feedbackStart.z)>.004;const inCourt=CHAPTERS.slice(1,6).some(p=>Math.hypot(p.x-core.state.position.x,p.z-core.state.position.z)<7);rushing=moved&&held.has('ShiftLeft');feedback.step(dt,core.isFrozenAt(core.state.position)?'ice':inCourt?'stone':'soil',moved);updateCamera(dt);if(!presentLantern||!core.state.lanternOn)applyBeam(dt);tickCrates(dt);saveClock+=dt;if(saveClock>5){saveClock=0;saveSoon();}for(const e of core.drainEvents())if(e.type==='briar-released'){
  feedback.ruinMovement(3,true);
  toast('The latch drops. Walk through, then press F to relight the lantern.',5);
  save();
 }else if(e.type==='battery-empty')toast(tr('랜턴이 비었어요. Tab으로 셀을 쓰고 F로 켜주세요.','The lantern is empty. Tab: use a cell, then F to light it again.'),6);
 }else{core.tick(dt,true);updateCamera();}
 if(active||screen==='canopy')updateGarden(core.state,dt);if(active||screen==='canopy')updateFireflies(core.state,clock,camera,active&&rushing);if(seasonImpacts){seasonImpacts.group.visible=active;seasonImpacts.update(active?dt:0,camera,renderer.getPixelRatio());}if((active||screen==='canopy')&&!document.hidden)world.update(dt,core);if(screen==='canopy'&&!document.hidden)settleUnderCanopy(dt);updateGraves();if(world.consumeShadowUpdate?.())renderer.shadowMap.needsUpdate=true;if(lampLight){// Keep both light slots stable: changing light count recompiles every lit material.
 const lit=active&&core.state.lanternOn;
 // The lantern on the stone takes the handheld point light's slot.
 warmGlow.visible=screen!=='canopy';
 // Meter the cone at close range so nearby masonry retains its surface detail.
 const range=lit&&aim?camera.position.distanceTo(aim.point):5;
 const power=2.3+12.7*THREE.MathUtils.smoothstep(range,.42,2.85);
 lampLight.intensity=lit?THREE.MathUtils.damp(lampLight.intensity||power,power,16,dt):0;warmGlow.intensity=lit?.7:0;lampLight.color.setHex(0xffe3aa);lampTarget.position.copy(camera.position).add(camera.getWorldDirection(beamDirection).multiplyScalar(8));lampLight.position.copy(camera.position);}
 if(screen==='playing')refreshHud(now);syncSound();const fps=settings.quality==='high'?45:60;if((presentLantern||drawClock+.0006>=1/fps)&&(screen==='playing'||screen==='canopy')&&!modalType){drawClock=Math.min(1/fps,Math.max(0,drawClock-1/fps));world.flushFields(renderer,camera);syncLights(camera);renderer.render(scene,camera);presentLantern=false;}}
function setQuality(){if(!renderer)return;renderer.shadowMap.enabled=settings.quality!=='low';renderer.shadowMap.needsUpdate=true;const scale=settings.quality==='low'?.65:settings.quality==='high'?Math.min(devicePixelRatio,1.5):Math.min(devicePixelRatio,1);const limit=settings.quality==='high'?Infinity:settings.quality==='low'?800*500:1280*800;renderer.setPixelRatio(Math.min(scale,Math.sqrt(limit/(innerWidth*innerHeight))));renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();}
function captureMouse(){if(screen!=='playing'||modalType)return;beginSound();try{$('game').requestPointerLock?.()?.catch?.(()=>toast('Hold and drag on the forest, or use arrow keys to look.'));}catch{toast('Hold and drag on the forest, or use arrow keys to look.');}}
function keyDown(e){
 if(screen==='canopy' && e.code==='KeyE' && !e.repeat){answerKnock();return;}
 if(modalType && e.code==='Tab' && modalType!=='inventory'){
  const controls=[...$('dialog').querySelectorAll('button:not(:disabled),select,input')];
  if(controls.length){e.preventDefault();const i=controls.indexOf(document.activeElement);controls[(i<0?0:(i+(e.shiftKey?-1:1)+controls.length)%controls.length)].focus();}
  return;
 }
 // Let native form controls handle their own arrow keys, Space and Enter.
 if(modalType && ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space','Enter'].includes(e.code) && $('dialog').contains(document.activeElement))return;
 if(!modalType && screen==='title')return;
 if(settings.sound&&screen==='playing'&&!modalType&&!e.repeat)feedback.unlock();if(['Tab','Space','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code))e.preventDefault();if(e.repeat){held.add(e.code);return;}if(screen==='opening'||screen==='ending'&&!modalType){if(e.code==='Enter'||e.code==='Escape')finishFilm();return;}if(modalType){if(modalType==='letter'){
  if(e.code==='KeyR')$('modal-actions').firstElementChild.click();
  if(['KeyE','Escape'].includes(e.code))closeModal();
  return;
 }if(modalType==='memory-choice'){if(e.code==='Digit1')settleKeeperMemory('carry');else if(e.code==='Digit2')settleKeeperMemory('garden');else if(e.code==='Escape')closeModal();else if(e.code==='Enter'){e.preventDefault();document.activeElement?.click();}return;}if(e.code==='Tab'&&modalType==='inventory'||e.code==='Escape')closeModal();else if(e.code==='KeyE'){if(modalType==='inventory')useCell();else if(modalType==='record')closeModal();}else if(e.code==='Enter'&&modalType==='record')closeModal();return;}if(screen!=='playing')return;held.add(e.code);if(e.code==='KeyQ'){callFireflies();}else if(e.code==='Space'){focusGuide();}else if(e.code==='KeyR'){turnLanternDial();}else if(e.code==='KeyF'){const ev=core.toggleLantern();presentLantern=true;feedback.lantern(core.state.lanternOn);toast(ev.reason==='battery-empty'?'Your lantern needs a battery cell. Tab: bag.':core.state.lanternOn?(core.state.inCrypt?'Lantern lit. Aim at the waterworks.':'Lantern lit. Aim at the forest.'):'Lantern off. Battery preserved.');saveSoon();}else if(e.code==='Tab')renderInventory();else if(e.code==='Escape')showPause();else if(e.code==='KeyH')showHelp();else if(e.code==='KeyJ')showNotes();else if(e.code==='KeyE'){const ev=core.interact();if(ev.type==='mill'){saveSoon();toast(ev.text,3);if(settings.sound&&ev.note){feedback.mechanism();if(core.state.underRace)feedback.gardenBell?.();}}else if(ev.type==='memory-choice'){showMemoryChoice(ev);}else if(ev.type==='wheel-turned'){saveSoon();if(settings.sound){feedback.mechanism();feedback.gardenBell?.();}toast(ev.text,5);}else if(ev.type==='memory-planted'){lastBeamKey='';saveSoon();toast(ev.text,6);}else if(ev.type==='bell-rung'){saveSoon();if(settings.sound){feedback.sync(true);feedback.unlock().then(ok=>{if(ok)feedback.gardenBell?.();});}toast('The bell rings through the leaves. A copper seed-case waits below it. E: examine, when you are ready.',5);}else if(ev.type==='root-awake'){saveSoon();toast(ev.text,6);if(settings.sound)feedback.waterRelease();}else if(ev.type==='crypt-relic'){saveSoon();modal('The water remembers its way',ev.text+'\n\nBeyond the open arch, open the bronze lily beside the great tree to recharge your lantern. Two battery cells were stored in your bag.',undefined,'record',()=>{if(settings.sound){feedback.sync(true);feedback.unlock().then(ok=>{if(ok)feedback.waterRelease();});}});}else if(ev.type==='ending'){save();leaveLantern(ev);}else if(ev.type==='chapter-complete'){helpTime=0;saveSoon();showLetter(ev);}else if(ev.type==='hint')modal(ev.name||'Read the carvings',ev.text);else toast(tr('편지돌 가까이 다가가 E를 누르세요. Space로 목표를 볼 수 있어요.','Walk beside a letter-stone and press E.'));}}
window.addEventListener('keydown',keyDown);window.addEventListener('keyup',e=>held.delete(e.code));window.addEventListener('blur',()=>held.clear());window.addEventListener('beforeunload',save);document.addEventListener('visibilitychange',()=>{if(document.hidden){save();held.clear();}syncSound();});$('game').addEventListener('click',captureMouse);$('look-button').onclick=captureMouse;$('game').addEventListener('pointerdown',()=>drag=true);window.addEventListener('pointerup',()=>drag=false);window.addEventListener('mousemove',e=>{if(screen!=='playing'||modalType)return;if(document.pointerLockElement||drag){yaw-=e.movementX*.002*settings.sensitivity;pitch=THREE.MathUtils.clamp(pitch-e.movementY*.002*settings.sensitivity,-1.25,1.25);}});$('game').addEventListener('contextmenu',e=>e.preventDefault());window.addEventListener('resize',setQuality);
$('focus-button').onclick=focusGuide;$('advance-season').onclick=turnLanternDial;$('interact-now').onclick=()=>keyDown({code:'KeyE',repeat:false,preventDefault(){}});$('new-game').onclick=newGame;$('continue').onclick=continueGame;$('settings').onclick=showSettings;$('credits').onclick=()=>showCredits();$('skip-film').onclick=finishFilm;$('play-film').onclick=()=>{$('story-video').play().then(()=>$('play-film').classList.add('hidden')).catch(()=>{});};
async function loadStage(label){
 $('load-note').textContent=label;
 await new Promise(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)));
}
let initialSpring=false;
async function warmForest(){
 await loadStage('Preparing light and shadow…');
 const from=core.state.position,to=currentGuide().target;
 yaw=Math.atan2(from.x-to.x,from.z-to.z);pitch=-.10;
 updateCamera();world.lantern.visible=true;
 world.restoreSeasons(core.state);
 initialSpring=true;
 world.update(0,core);
 scene.updateMatrixWorld(true);
 prepareBeam(world.surfaceTargets);
 // Compile against the same light pool that will be used for the first draw.
 syncLights(camera);
 await Promise.all([world.warmReflection(renderer,camera,scene),renderer.compileAsync(scene,camera)]);
 // The first right turn exposes the whole opposite bank. Upload that view
 // while the title/film still covers the canvas, before accepting movement.
 const facing=camera.quaternion.clone();
 camera.lookAt(riverX(28)+4,.45,28);
 try{
  if(world.consumeShadowUpdate())renderer.shadowMap.needsUpdate=true;
  world.flushFields(renderer,camera);
  syncLights(camera);renderer.render(scene,camera);
 }
 finally{camera.quaternion.copy(facing);camera.updateMatrixWorld();}
 await loadStage('Bringing the lantern to life…');
 world.flushFields(renderer,camera);
 syncLights(camera);renderer.render(scene,camera);
 await loadStage('Opening the path…');
 // Wait for the first draw without blocking input on a synchronous readback.
 const gl=renderer.getContext(),sync=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
 if(sync){
  gl.flush();
  const deadline=performance.now()+10000;
  while(performance.now()<deadline&&gl.clientWaitSync(sync,0,0)===gl.TIMEOUT_EXPIRED)
   await new Promise(resolve=>setTimeout(resolve,16));
  gl.deleteSync(sync);
 }
 lastTime=performance.now();
}
let forestReady=false,pendingStart=false,whenReady=null;
function waitForForest(fn){
 if(forestReady){fn();return;}
 screen='loading';whenReady=fn;
 $('title').classList.add('hidden');$('loading').classList.remove('hidden');
}
async function init(){try{
 $('loading').classList.add('hidden');showTitle();
 await new Promise(resolve=>requestAnimationFrame(()=>setTimeout(resolve,450)));
 await loadStage('Preparing the valley…');scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(64,innerWidth/innerHeight,.08,230);renderer=new THREE.WebGLRenderer({canvas:$('game'),antialias:settings.quality==='high',powerPreference:'low-power'});renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.04;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;setQuality();const pmrem=new THREE.PMREMGenerator(renderer),room=new RoomEnvironment();scene.environment=pmrem.fromScene(room,.04).texture;scene.environmentIntensity=.12;room.dispose();pmrem.dispose();$('load-note').textContent='Opening the keeper’s path…';world=await createWorld(scene,loadStage);updateFireflies=createFireflies(scene);updateGarden=createLetterGarden(scene);seasonImpacts=createSeasonImpacts(scene);camera.add(world.lantern);world.lantern.position.set(.37,-.35,-.62);world.lantern.rotation.y=Math.PI/6;scene.add(camera);lampLight=new THREE.SpotLight(0xffe3aa,15,18,.48,.7,1.3);lampTarget=new THREE.Object3D();scene.add(lampLight,lampTarget);lampLight.target=lampTarget;warmGlow=new THREE.PointLight(0xffcc79,.7,3);warmGlow.position.set(.4,-.25,-.65);camera.add(warmGlow);syncLights=stableLights(scene,settings.quality==='high'?5:3);await warmForest();
 forestReady=true;
 if(pendingStart)resetWorldState(true);
 $('loading').classList.add('hidden');
 whenReady?.();whenReady=null;
 requestAnimationFrame(tick);
 if(new URLSearchParams(location.search).has('qa'))window.__test={impacts:()=>seasonImpacts?.status(),get aim(){return aim;},feedback:()=>feedback.status(),music:()=>forestMusic.status(),musicSeek:t=>forestMusic.seekForTest(t),get core(){return core;},get world(){return world;},get renderer(){return renderer;},get camera(){return camera;},get screen(){return screen;},get modal(){return modalType;},skip:finishFilm,start:startNew,continue:continueGame,save,close:closeModal,setCore(v){core=GameCore.load(v);started=true;resetWorldState();play();},teleport(x,z){core.state.position={x,z};if(!isWater(x,z))core.state.safe={x,z};updateCamera();},aimAt(x,y,z){const p=core.state.position;yaw=Math.atan2(-(x-p.x),-(z-p.z));pitch=Math.atan2(y-1.65,Math.hypot(x-p.x,z-p.z));lastBeamKey='';},focus:focusGuide,advanceSeason:turnLanternDial,help:showHelp,bag:renderInventory,finishFilm,step:(dt)=>core.tick(dt,!!modalType),info:()=>({drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles})};
 }catch(err){console.error(err);$('loading').classList.remove('hidden');$('load-note').textContent='The forest could not start. Please use a current Chrome or Edge browser with WebGL enabled.';const details=document.createElement('p');details.textContent=String(err.message||err);$('loading').append(details);}}
init();
