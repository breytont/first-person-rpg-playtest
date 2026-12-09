import {WATERLINE_TITLE,WATERLINE_DIRECTIONS,waterlineText,HERBS,RECIPES,brewYield,brewPotency} from './waterline.mjs';
import {startCharacter,makeState,SAVE_KEY,AUTO_KEY,questText,say,setLook,targets,interact,equip,heal,attack,castSpell,selectSpell,step,encode,decode,skillGoal,talkChoice,trade,equipArmor,safeForProgressSave,travelBenefits,toggleSneak,brew,drinkBrew} from './sim.mjs';
import {WEAPONS,ZONES,UPPER,ARMOR,waterAt} from './world.mjs';
import {dialogue,SIDE_TITLE,SIDE_STEPS,SIDE_HUD,BORDER_STEPS,BORDER_HUD,COURIER_STEPS,COURIER_HUD,INN_HUD,INN_STEPS,INN_TITLE,QUARRY_TITLE,QUARRY_STEPS,QUARRY_HUD,QUARRY_DIRECTIONS,shop,shopStock} from './town.mjs';
import {createRenderer} from './render.mjs';
import {eyeHeight} from './stealth.mjs';
import {FRAME_STEP,blend,bladePose} from './feel.mjs';
import {handSprite,HAND_ART} from './hand-motion.mjs';
import {renderInventory,sprite} from './menus.mjs';
import {ITEMS,asset} from './items.mjs';
import {pointerFlow,canvasLook} from './menu-flow.mjs';
import {personSprite} from './cast.mjs';
import {SKILL_LABELS} from './skills.mjs';
import {SPELLS,MAX_MAGICKA} from './spells.mjs';
import {ATTRIBUTES,CLASSES,attributeKeys,classFloor,pointsLeft,quotePrice,armorBonus} from './character.mjs';
import {readProgress} from './save-slots.mjs';
import {makeMapPanel} from './cartography.mjs';

const $=id=>document.getElementById(id), canvas=$('view'),ui=$('menu'),pane=$('pane'),hud=ui.parentElement.querySelector('.hud'),held=new Set(),has=k=>+held.has(k);
const prefKey='expedition-rpg-preferences-v1';
let prefs={sensitivity:1,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,mute:false};
try{const old=JSON.parse(localStorage.getItem(prefKey));if(old&&Number.isFinite(old.sensitivity)){prefs={sensitivity:Math.max(.45,Math.min(1.9,old.sensitivity)),reduced:!!old.reduced,mute:!!old.mute};}}catch{}
function savePrefs(){try{localStorage.setItem(prefKey,JSON.stringify(prefs));}catch{}}
let s=makeState('arrival'),renderer,ac,active=false,panel='',last=0,acc=0,lastHP=100,lastHUD='',error=false;
const inputFlow=pointerFlow(),freeLook=canvasLook();
const poseFiles=Object.values(HAND_ART).flatMap(frames=>Object.values(frames));
const rigFiles=[...Object.keys(WEAPONS),'hunting-bow-draw','cast-hands','cast-hands-release',...poseFiles];
const weaponArt=Object.fromEntries([...new Set(rigFiles)].map(key=>[key,new URL('./assets/rig/'+(key.includes('.')?key:key+'.png'),import.meta.url).href]));
const rigs=Object.values(weaponArt).map(url=>{const image=new Image();image.src=url;return image;});
function showSprite(id,key){
 const sprite=$(id);if(sprite.dataset.rig!==key){sprite.src=weaponArt[key];sprite.dataset.rig=key;}
}
const captureKeys=new Set(['KeyW','KeyA','KeyS','KeyD','KeyE','KeyQ','KeyG','KeyZ','Space','Enter','ArrowLeft','ArrowRight','ArrowUp','ArrowDown']);
let jumpQueued=false;
let wantLook=false,requesting=false,readyMagic=false,lastRankNotice=null;
let ownsLock=false,cameraY=1.61,bob=0,damage=0,impact=0,stride=0,stepTimer=0,notice='',noticeUntil=0;
let viewZone=s.zone;
let mapView='local',creation=null;
const inventoryView={category:'all',selected:'worn'};
const tabNames={stats:'Character',magic:'Magic',map:'Local map',inventory:'Inventory',journal:'Journal',pause:'Game paused',talk:'Conversation',trade:'Trade',craft:'Brewing bench'};
const keyControls={forward:'KeyW',back:'KeyS',left:'KeyA',right:'KeyD'};
function sound(f,t=.15,type='triangle',vol=.043,up=false){
 if(prefs.mute||!ac||ac.state!=='running')return;
 const o=ac.createOscillator(),v=ac.createGain(),n=ac.currentTime;o.type=type;o.frequency.setValueAtTime(f,n);o.frequency.exponentialRampToValueAtTime(f*(up?1.5:.55),n+t);
 v.gain.setValueAtTime(.0001,n);v.gain.exponentialRampToValueAtTime(vol,n+.014);v.gain.exponentialRampToValueAtTime(.0001,n+t);o.connect(v).connect(ac.destination);o.start();o.stop(n+t);
}
function audioStart(){try{ac??=new (window.AudioContext||window.webkitAudioContext)();ac.resume().catch(()=>{})}catch{}}
function announce(message,seconds=3.4){
 notice=message;noticeUntil=performance.now()+seconds*1000;
}
function useReadied(){
 const ok=readyMagic?castSpell(s):attack(s);
 if(!ok&&s.message&&!s.player.strike)announce(s.message);
 return ok;
}
function react(){
 if(s.rankNotice&&s.rankNotice!==lastRankNotice){
  lastRankNotice=s.rankNotice;$('rankNotice').textContent=s.rankNotice.message;
  $('rankNotice').dataset.until=String(performance.now()+4200);sound(535,.23,'sine',.042,true);
 }
 const event=s.event;s.event='';
 if(!event)return;
 if(s.message)announce(s.message,event==='win'?8:event==='hurt'?2.2:3.4);
 if(event==='hit'){sound(90,.19,'triangle',.073);sound(148,.09,'square',.015);impact=1;}
 if(event==='arrow')sound(237,.075,'triangle',.055);
 if(event==='magic')sound(230,.24,'sine',.068,true);
 if(event==='magic-heal')sound(530,.32,'sine',.063,true);
 if(event==='jump')sound(92,.11,'triangle',.026,true);
 if(event==='land')sound(77,.11,'triangle',.032);
 if(event==='swing')sound(150,.12,'triangle',.028);
 if(event==='windup')sound(77,.24,'triangle',.049,true);
 if(event==='block'){sound(197,.16,'square',.022);sound(110,.11,'triangle',.037);impact=.55;}
 if(event==='hurt'||event==='defeat')sound(49,.24,'sawtooth',.026);
 if(event==='loot'||event==='heal')sound(453,.22,'sine',.047,true);
 if(event==='progress'){sound(484,.25,'sine',.046,true);if(safeForProgressSave(s)&&!save(false))announce('Could not write the autosave in this browser.',4);}
 if(event==='save'||event==='win'){sound(event==='win'?558:280,.32,'sine',.046,true);if(!save(false))announce('Could not write the autosave in this browser.',4);}
}
function releaseLook(){
 if(document.pointerLockElement===canvas){inputFlow.releaseRequested();document.exitPointerLock();}
}
function capture(){
 if(!active||panel||document.pointerLockElement===canvas||requesting)return;
 wantLook=true;
 if(!canvas.requestPointerLock)return;
 requesting=true;
 try{canvas.requestPointerLock()?.catch?.(()=>{requesting=false;});}catch{requesting=false;}
}
function storage(slot='latest'){return readProgress(key=>localStorage.getItem(key),decode,slot);}
function save(tell=true){
 if(!active||!s.player.hp)return false;
 try{localStorage.setItem(tell?SAVE_KEY:AUTO_KEY,JSON.stringify({savedAt:Date.now(),payload:encode(s)}));if(tell){
  announce('Progress saved in this browser.');$('menuNotice').textContent='Progress saved in this browser.';
 }return true;}catch{
  if(tell){announce('This browser blocked local storage.');$('menuNotice').textContent='Local storage is unavailable.';}return false;
 }
}
function load(lock=false,slot='latest'){
 const v=storage(slot);
 if(!v){announce('No readable save in this browser.');$('menuNotice').textContent='No readable save in this browser.';return false;}
 s=v;begin(lock);announce('Progress loaded.');return true;
}
function mainMenu(dead=false){
 active=false;wantLook=false;freeLook.reset();held.clear();releaseLook();
 $('veil').hidden=false;$('overline').textContent=dead?'EXPEDITION ENDED':'FIRST PERSON RPG / PLAYTEST 0.16.0';
 creation=null;$('intro').classList.remove('creating');$('characterCreator').hidden=true;$('introActions').hidden=false;$('startNote').hidden=false;
 $('overlayTitle').textContent=dead?'You fell in the undercroft':'The Undercroft';
 $('overlayText').textContent=dead?'Load your last save or begin a new expedition.':'Start at Arrival Court, then explore from Crossroads Town. New in this build: take the south gate to Reedbank for The Waterline.';
 $('resume').hidden=!storage();closePanel(false);
 $('stage').classList.remove('playing');
}
function begin(lock=true){
 if(error)return;active=true;mapView='local';jumpQueued=false;readyMagic=false;lastRankNotice=null;$('rankNotice').textContent='';held.clear();damage=0;impact=0;lastHP=s.player.hp;cameraY=s.player.y+eyeHeight(s.player);viewZone=s.zone;
 $('veil').hidden=true;closePanel(false);lastHUD='';audioStart();
 $('stage').classList.add('playing');canvas.focus({preventScroll:true});announce(s.message);
 if(lock)capture();
}
function closePanel(restore=true,reacquire=false){
 const was=panel!=='';panel='';s.dialogue=null;ui.hidden=true;canvas.inert=!active;hud.inert=!active;held.clear();acc=0;
 for(const id of ['inventory','journal','pause','magic','stats','mapButton'])$(id).setAttribute('aria-expanded','false');
 freeLook.reset();
 if(restore&&active&&was){canvas.focus({preventScroll:true});if(reacquire)capture();}
}
function showPanel(id,toggle=true){
 if(!active)return;
 if(toggle&&panel===id){closePanel(true,true);return;}
 const first=!panel;
 panel=id;jumpQueued=false;freeLook.reset();held.clear();acc=0;s.player.vx=s.player.vz=0;
 releaseLook();
 ui.hidden=false;canvas.inert=true;hud.inert=true;
 if(first&&id==='inventory'&&inventoryView.category==='all')inventoryView.selected=s.player.weapon;
 $('menuNotice').textContent='';
 for(const k of ['inventory','journal','pause','magic','stats','mapButton'])$(k).setAttribute('aria-expanded',String((k==='mapButton'?'map':k)===id));
 renderPanel();
 if(first)$('sheet').focus({preventScroll:true});
}
function el(tag,value='',className=''){
 const n=document.createElement(tag);if(value)n.textContent=value;if(className)n.className=className;return n;
}
function button(label,action){const b=el('button',label);b.onclick=action;return b;}
function box(title){const n=el('section','','inset');n.append(el('h3',title));return n;}
function stat(label,v){const r=el('p',label+' ');r.append(el('b',String(v)));return r;}
const practices={blade:'Land melee hits',guard:'Block enemy attacks',marksman:'Hit with arrows',destruction:'Hit with Ember',restoration:'Restore lost health with Mend',alchemy:'Brew remedies from ingredients at Reedbank',athletics:'Cover ground while sprinting',acrobatics:'Land moving jumps',sneak:'Pass enemies unseen while crouched (Z)',security:'Pick locks and open caches',mercantile:'Successfully buy or sell at a shop',lightArmor:'Take hits in light armor',heavyArmor:'Take hits in reinforced or heavy armor'};
function skillCard(){
 const p=s.player,n=box('Skills by use');
 const groups=[['Martial',['blade','guard','marksman']],['Magic',['destruction','restoration','alchemy']],['Travel',['athletics','acrobatics']],['Infiltration',['sneak']],['Protection',['lightArmor','heavyArmor']],['Tradecraft',['security','mercantile']]];
 for(const [group,keys] of groups){
  const visible=keys.filter(k=>p.skills[k]);if(!visible.length)continue;
  n.append(el('h4',group,'skill-heading'));
  for(const k of visible){
   const sk=p.skills[k],goal=skillGoal(sk.rank),row=el('div','','skill-line'),lab=SKILL_LABELS[k]??k,meter=el('meter');
   meter.min=0;meter.max=goal;meter.value=sk.rank>=100?goal:sk.xp;meter.setAttribute('aria-label',lab+' progress');meter.title=sk.xp+' / '+goal;
   row.append(el('span',lab),meter,el('b',String(sk.rank)));row.append(el('small',practices[k]??'Improve through use'));n.append(row);
  }
 }
 return n;
}
function magicCard(){
 const p=s.player,n=box('Spellbook'),note=el('p',Math.floor(p.magicka)+' / '+MAX_MAGICKA+' magicka · R switches weapon and spell','panel-note');
 note.id='magicCharge';n.append(note);
 for(const spell of Object.values(SPELLS)){
  const row=el('div','','spell-row'),sel=p.spell===spell.id;
  const b=button(spell.label,()=>{
   if(selectSpell(s,spell.id)){readyMagic=true;lastHUD='';$('menuNotice').textContent=spell.label+' readied. Click or press Enter to cast.';renderPanel();pane.querySelector('[data-spell="'+spell.id+'"]')?.focus({preventScroll:true});}
  });b.dataset.spell=spell.id;b.setAttribute('aria-pressed',String(sel&&readyMagic));if(sel&&readyMagic)b.title='Readied spell';
  const ico=el('span',spell.school==='destruction'?'✦':'✚','spell-icon '+spell.school);ico.setAttribute('aria-hidden','true');
  row.append(ico,b,el('span',spell.cost+' MP','spell-cost'));row.append(el('p',(SKILL_LABELS[spell.school]??spell.school)+' · '+(spell.range?'Range '+spell.range+' m':'Self')+' · '+spell.desc,'spell-desc'));n.append(row);
 }
 return n;
}
function renderPanel(){
 const p=s.player;
 $('sheet').dataset.panel=panel;
 $('menuPlace').textContent=ZONES[s.zone].name;
 $('sheetTitle').textContent=panel==='talk'&&s.dialogue?dialogue(s,s.dialogue).title:tabNames[panel];
 document.querySelectorAll('[data-page]').forEach(b=>{
  if(b.dataset.page==='talk')b.hidden=!s.dialogue;
  if(b.dataset.page==='trade')b.hidden=!shop(s);
  if(b.dataset.page===panel)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
 });
 pane.replaceChildren();const grid=el('div','','gridpane');
 if(panel==='stats'){
  const status=box('Vitals and movement'),t=travelBenefits(p.skills,p);
  status.append(stat('Health',p.hp+' / 100'),stat('Magicka',Math.floor(p.magicka)+' / '+MAX_MAGICKA),stat('Stamina',Math.floor(p.stamina)+' / 100'));
  status.append(stat('Sprint',t.speed.toFixed(2)+' m/s'),stat('Jump height',(t.jump**2/19.2).toFixed(2)+' m'),stat('Armor protection',Math.round((ARMOR[p.armor].reduction+armorBonus(p))*100)+'%'));
  const attributes=box((CLASSES[p.classId]?.label??'Returning adventurer')+' attributes');
  for(const [key,[label,desc]] of Object.entries(ATTRIBUTES)){
   const row=el('div','','attribute-summary');row.append(el('span',label),el('b',String(p.attributes[key])),el('small',desc));attributes.append(row);
  }
  const column=el('div','','character-side');column.append(attributes,status);
  grid.append(skillCard(),column);pane.append(grid);return;
 }
 if(panel==='magic'){pane.append(magicCard());return;}
 if(panel==='map'){
  pane.append(makeMapPanel(s,{view:mapView,onViewChange:view=>{mapView=view;renderPanel();pane.querySelector('[data-map-view="'+view+'"]')?.focus();}}));return;
 }
 if(panel==='talk'&&s.dialogue){
  const talk=dialogue(s,s.dialogue),card=box(talk.title),meeting=el('div','','dialogue-meeting');
  const speaker=ZONES[s.zone].things.find(o=>o.id===s.dialogue);
  const portrait=personSprite(speaker?.spriteId??(({ 'arrival-guide':'north-guard','arrival-trainer':'square-guard','arrival-runner':'resident-traveler' })[s.dialogue]??s.dialogue)),frame=el('div','','dialogue-portrait');
  if(portrait){const art=el('div','','portrait-art');art.style.backgroundImage='url('+portrait.src+')';art.style.backgroundPosition=portrait.single?'center':(portrait.column*25)+'% '+(portrait.row*100)+'%';if(portrait.single)art.style.backgroundSize='contain';frame.setAttribute('aria-hidden','true');frame.append(art);meeting.append(frame);}
  meeting.append(el('p',talk.text,'dialogue-line'));card.append(meeting);
  const choices=el('div','','dialogue-actions');
  talk.choices.forEach(([id,label],i)=>{
   const b=button(label,()=>{
    const outcome=talkChoice(s,id);if(outcome==='trade'||outcome==='craft'){showPanel(outcome,false);return;}
    if(outcome){const m=s.message;react();$('menuNotice').textContent=m;renderPanel();}
   });
   const k=el('kbd',String(i+1));b.prepend(k,document.createTextNode(" "));b.dataset.choice=String(i+1);choices.append(b);
  });
  choices.append(button('Leave conversation (E)',()=>closePanel(true,true)));card.append(choices);pane.append(card);return;
 }
 if(panel==='craft'){
  const recipes=box('Brew a remedy'),satchel=box('Ingredients');
  satchel.append(stat('Alchemy rank',p.skills.alchemy.rank),el('p','Brew at Reedbank. Higher ranks make focus and trail brews stronger, and rank 4 doubles healing-tonic batches.','panel-note'));
  for(const [id,herb] of Object.entries(HERBS)){
   const line=el('p','','tradeBalance');line.append(sprite(id),el('span',herb.label),el('b',String(p.herbs[id])));satchel.append(line);
  }
  for(const [id,r] of Object.entries(RECIPES)){
   const row=el('div','','tradeRow'),name=el('div','','tradeItemTitle');name.append(sprite(id),el('h3',r.label));
   row.append(name,el('p',id==='tonic'?r.desc:'Restore up to '+brewPotency(p,id)+(id==='focus'?' magicka.':' stamina.')));
   row.append(el('p',Object.entries(r.requires).map(([k,q])=>q+' '+HERBS[k].label+' ('+p.herbs[k]+' owned)').join(' · '),'panel-note'));
   const b=button('Brew '+brewYield(p,id)+' × '+r.label.toLowerCase(),()=>{
    if(brew(s,id)){const msg=s.message;react();renderPanel();$('menuNotice').textContent=msg;}
   });b.disabled=Object.entries(r.requires).some(([k,q])=>p.herbs[k]<q);row.append(b);recipes.append(row);
  }
  grid.append(recipes,satchel);pane.append(grid);return;
 }
 if(panel==='trade'&&shop(s)){
  const goods=box('Supplies for sale'),wallet=box('Your pack');
  for(const item of shopStock(s)){
   const row=el('div','','tradeRow'),owned=item.id!=='tonic'&&(p.armorOwned.includes(item.id)||p.gear.includes(item.id));
   const name=el('div','','tradeItemTitle');name.append(sprite(item.id),el('h3',item.label));
   row.append(name,el('p',item.desc));
   const price=quotePrice(p,item.price);
   const b=button(owned?'Already owned':'Buy '+item.label+' · '+price+' gold',()=>{
    if(trade(s,item.id)){const msg=s.message;react();save(false);$('menuNotice').textContent=msg;renderPanel();}
   });b.disabled=owned||p.gold<price;row.append(b);goods.append(row);
  }
  for(const [id,count] of [['gold',p.gold],['tonic',p.tonics],['arrows',p.arrows],['lockpick',p.lockpicks],['salvage',p.salvage]]){const line=el('p','','tradeBalance');line.append(sprite(id),el('span',ITEMS[id].label+' '),el('b',String(count)));wallet.append(line);}
  const sell=button('Sell one salvage · 5 gold',()=>{if(trade(s,'sell')){const msg=s.message;react();save(false);$('menuNotice').textContent=msg;renderPanel();}});
  sell.disabled=!p.salvage;if(shop(s).buys)wallet.append(sell);wallet.append(el('p','Purchased gear goes to your inventory. Equip it before you leave.'));
  grid.append(goods,wallet);pane.append(grid);return;
 }
 if(panel==='inventory'){
  pane.append(renderInventory(s,inventoryView,{apply:id=>{
   const item=ITEMS[id];
   const ok=id==='tonic'?heal(s):item.category==='potion'?drinkBrew(s,id):item.category==='weapon'?equip(s,id):equipArmor(s,id);
   if(!ok)return;
   if(item.category==='potion')react();
   $('menuNotice').textContent=s.message;inventoryView.selected=id;renderPanel();
   (pane.querySelector('[data-item="'+id+'"]')||pane.querySelector('[data-category="'+inventoryView.category+'"]'))?.focus({preventScroll:true});
  }}));return;
 }else if(panel==='journal'){
  const journal=el('div','','journal-layout'),folio=el('section','','journal-folio'),side=el('div','','journal-column');
  folio.append(el('p','FIELD NOTES','folio-eyebrow'),el('h3','Contracts','folio-title'));
  const completed=el('details','','folio-completed');const finished=el('summary');completed.append(finished);let closed=0;
  const story=[
    ['border','The boundary seal',BORDER_STEPS[s.jobs.border],s.jobs.border===3,true],
    ['courier','The courier’s dispatch',COURIER_STEPS[s.jobs.courier],s.jobs.courier===2,s.jobs.courier>0],
    ['main','The keeper’s relic',questText(s),s.quest===4,true],
    ['inn',INN_TITLE,INN_STEPS[s.innJob],s.innJob===3,s.innJob>0],
    ['waterline',WATERLINE_TITLE,waterlineText(s),!!s.taken.waterlineReward,!!s.taken.waterlineBrief],
    ['quarry',QUARRY_TITLE,QUARRY_STEPS[s.quarryJob],s.quarryJob===3,s.quarryJob>0],
    ['side',SIDE_TITLE,SIDE_STEPS[s.side],s.side===3,s.side>0]
  ];
  for(const [key,title,text,done,canTrack] of story){
   if((['inn','quarry'].includes(key))&&!canTrack)continue;
   const row=el('section','','folio-entry');
   row.append(el('h4',title),el('p',text));
   if(!done&&canTrack){
    if(s.tracking===key)row.append(el('span','Tracking','folio-status'));
    else{
     const b=button('Track this contract',()=>{s.tracking=key;renderPanel();folioFocus();});
     b.className='folio-track';b.setAttribute('aria-label','Track '+title);row.append(b);
    }
   }else if(done)row.append(el('span','Complete','folio-status complete'));
   if(done){completed.append(row);closed++;}else folio.append(row);
  }
  function folioFocus(){pane.querySelector('.folio-track')?.focus({preventScroll:true});}
  if(closed){finished.textContent='Completed contracts ('+closed+')';folio.append(completed);}
  const route=box('On the road');const tracked=story.find(([key,,,done,canTrack])=>key===s.tracking&&!done&&canTrack);
  route.append(el('p',ZONES[s.zone].name,'chapter-location'),el('p',(tracked?'Tracking: '+tracked[1]:'No active contract tracked.')),button('Open local map',()=>{showPanel('map',false);document.querySelector('[data-page=map]')?.focus();}));
  side.append(route);
  if(s.taken.waterlineBrief){
   const routeNote=box('Reedbank route notes');routeNote.append(el('p',WATERLINE_DIRECTIONS,'route-note'));side.append(routeNote);
  }
  if(s.quarryJob>0){
   const directions=box('Steward’s route notes');
   directions.append(el('p',QUARRY_DIRECTIONS,'route-note'));
   side.append(directions);
  }
  if(s.zone==='works'||Object.keys(s.discovered.works??{}).length||s.taken.worksBrake){
   const lift=box('Old Liftworks');
   lift.append(el('p',s.taken.worksBrake?'The counterweight gate is open. This passage connects the quarry workbench to the ridge overlook trail.':'The gate to Windbreak Ridge is shut. The brake is at the far end of the Liftworks. The east walkway offers a quieter way past the watch posts.','route-note'));
   side.append(lift);
  }
  journal.append(folio,side);pane.append(journal);return;
 }else{
  const run=box('Expedition'),settings=box('Controls and motion');
  const buttons=el('div','','actions'),manual=button('Load manual save',()=>load(true,'manual')),auto=button('Load autosave',()=>load(true,'auto'));
  manual.disabled=!storage('manual');auto.disabled=!storage('auto');
  const file=el('input');file.type='file';file.accept='.json,application/json';file.hidden=true;
  file.addEventListener('change',async()=>{
   const f=file.files?.[0];if(!f)return;
   try{if(f.size>2e6)throw Error();const restored=decode(await f.text());if(!restored)throw Error();s=restored;begin(false);announce('Imported save. Press K to keep it.');}
   catch{$('menuNotice').textContent='That file is not a readable Expedition save.';}file.value='';
  });
  buttons.append(button('Export save file',()=>{
   const u=URL.createObjectURL(new Blob([encode(s)],{type:'application/json'})),a=el('a');a.href=u;a.download='expedition-save.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1500);
  }),button('Import save file',()=>file.click()),file);
  buttons.append(button('Save progress (K)',()=>{save();renderPanel();}),manual,auto,button(document.fullscreenElement?'Exit fullscreen':'Fullscreen (F)',fullscreen));
  run.append(el('p','Your manual save and autosave stay separate. Export a file to move a save between the private and GitHub builds; importing loads it into the current run without replacing your manual slot.'),buttons);
  const label=el('label','Mouse sensitivity','pref'),slider=el('input');
  slider.type='range';slider.min='.45';slider.max='1.9';slider.step='.05';slider.value=String(prefs.sensitivity);
  slider.addEventListener('input',()=>{prefs.sensitivity=Number(slider.value);savePrefs();});label.append(slider);settings.append(label);
  for(const [k,title] of [['reduced','Reduce camera motion'],['mute','Mute sound']]){
   const row=el('label','','pref'),check=el('input');check.type='checkbox';check.checked=prefs[k];
   check.onchange=()=>{prefs[k]=check.checked;savePrefs();};row.append(check,el('span',title));settings.append(row);
  }
  settings.append(el('p','WASD move · Mouse or arrows look · E interact or leave · Shift sprint · Z crouch · Space jump · G guard · Click or Enter attack / cast · R ready spell · Q heal · I inventory · C stats · M magic · U map · J journal'));
  grid.append(run,settings);
 }
 pane.append(grid);
}
function paintHUD(now){
 const p=s.player,loc=s.zone==='hub'?(p.y>UPPER-.13?'Waystation · upper gallery':p.y>.08?'Waystation · stairs':'Waystation · lower hall'):s.zone==='sump'?(waterAt(s.zone,p.x,p.z,s.flow)?'Cistern · shallows':'Cistern · dry ledge'):ZONES[s.zone].name;
 const text=active&&!panel?targets(s)[0]?.label??'':'',toast=active&&!panel&&now<noticeUntil?notice:'';
 const quest=s.zone==='arrival'?'Explore the court or take the north gate into town.':s.tracking==='side'?SIDE_HUD[s.side]:s.tracking==='border'?BORDER_HUD[s.jobs.border]:s.tracking==='courier'?COURIER_HUD[s.jobs.courier]:s.tracking==='inn'?INN_HUD[s.innJob]:s.tracking==='quarry'?QUARRY_HUD[s.quarryJob]:s.tracking==='waterline'?waterlineText(s):questText(s);
 const tag=[loc,text,p.crouched,s.sneakStatus,active,panel,p.hp,Math.floor(p.magicka),p.arrows,p.spell,readyMagic,Math.floor(p.stamina),p.tonics,p.gold,p.weapon,s.quest,quest,toast].join('|');
 if(lastHUD!==tag){
  lastHUD=tag;$('floor').textContent=loc.toUpperCase();$('interact').textContent=text?'E  '+text:'';
  const cue=$('sneakCue');
  cue.hidden=!p.crouched||(!active||!!panel);
  cue.dataset.state=s.sneakStatus;
  const stance=s.sneakStatus==='spotted'?'Crouched · Spotted':s.sneakStatus==='near'?'Crouched · Enemy nearby':'Crouched · Unseen';
  if(cue.textContent!==stance)cue.textContent=stance;
  $('cross').classList.toggle('contact',!!text);$('hp').value=p.hp;$('hpText').textContent=p.hp;$('stamina').value=p.stamina;
  $('magicka').value=p.magicka;$('magickaText').textContent=Math.floor(p.magicka);
  $('spellHUD').textContent=SPELLS[p.spell]?.label??'Spells';$('magic').classList.toggle('readied',readyMagic);
  $('arrows').hidden=p.weapon!=='hunting-bow';$('arrows').textContent=p.arrows+' arrows';
  $('tonics').textContent=p.tonics;$('gold').textContent=p.gold;$('weapon').textContent=WEAPONS[p.weapon].label;
  if($('weaponArt').dataset.item!==p.weapon){$('weaponArt').src=asset(ITEMS[p.weapon].art);$('weaponArt').dataset.item=p.weapon;}
  $('quest').textContent=quest;$('message').textContent=toast;$('sword').dataset.weapon=p.weapon;
 }
 if($('rankNotice').textContent&&now>Number($('rankNotice').dataset.until))$('rankNotice').textContent='';
 $('swordStage').classList.toggle('spell-readied',readyMagic);$('swordStage').dataset.school=SPELLS[p.spell]?.school??'';
 const playerArt=handSprite({weapon:p.weapon,spell:p.spell,magic:readyMagic,strike:p.strike,guard:p.guard},HAND_ART);
 const spriteId=readyMagic?'castHands':'sword',rig=$(spriteId);
 showSprite(spriteId,playerArt.key);
 rig.classList.toggle('pose-art',playerArt.authored);
 rig.dataset.phase=playerArt.phase;
 if(playerArt.authored){
  const sway=prefs.reduced||playerArt.phase!=='idle'?0:stride;
  rig.style.transform=playerArt.phase==='guard'?'translate(-10%,-7%) rotate(-13deg)'
   :'translate('+Math.sin(p.gait)*sway*.9+'%,'+Math.cos(p.gait*2)*sway*.75+'%)';
 }else if(readyMagic){
  const spellCharge=p.strike?.key==='ember'?Math.min(1,p.strike.elapsed/p.strike.release):0;
  rig.style.transform=prefs.reduced?'none':'translateY('+(-spellCharge*13)+'%) scale('+(1+spellCharge*.12)+')';
 }else{
  const pose=bladePose({weapon:p.weapon,gait:p.gait,stride,guard:p.guard?1:0,progress:p.strike?Math.min(1,p.strike.elapsed/p.strike.span):null,impact,reduced:prefs.reduced});
  if(p.weapon==='hunting-bow'){
   const draw=playerArt.phase==='windup'?Math.min(1,p.strike.elapsed/p.strike.release):0;
   rig.style.transform='translate('+(-3*draw+pose.x*.18)+'%,'+(-6*draw+pose.y*.18)+'%) rotate('+(-5*draw)+'deg)';
  }else rig.style.transform='translate('+pose.x+'%,'+pose.y+'%) rotate('+pose.angle+'deg) skewX('+pose.tilt+'deg)';
 }
 $('hit').style.opacity=String(damage*(prefs.reduced?1.4:2.7));
}
function fullscreen(){
 try{const action=document.fullscreenElement?document.exitFullscreen():$('stage').requestFullscreen();action?.catch?.(()=>announce('Fullscreen is unavailable in this browser.'));}catch{announce('Fullscreen is unavailable in this browser.');}
}
function showCreation(classId='warden',attributes=classFloor(classId),focusId=''){
 creation={classId,attributes};
 $('intro').classList.add('creating');$('introActions').hidden=true;$('startNote').hidden=true;
 $('overlayTitle').textContent='Create your character';$('overlayText').textContent='Choose a class and spend your remaining attribute points. Any class can learn every skill.';
 const creator=$('characterCreator');creator.hidden=false;creator.replaceChildren();
 const choices=el('div','','class-choices');choices.setAttribute('aria-label','Starting class');
 for(const [id,c] of Object.entries(CLASSES)){
  const option=button('',()=>showCreation(id,id===classId?attributes:classFloor(id),'class-'+id));
  option.id='class-'+id;option.setAttribute('aria-pressed',String(classId===id));
  option.append(el('strong',c.label),el('small',c.desc));choices.append(option);
 }
 const floor=classFloor(classId),left=pointsLeft(attributes),activeClass=CLASSES[classId];
 const setup=el('div','','creation-stats');
 const points=el('h2',left+' point'+(left===1?'':'s')+' to spend','creation-points');points.setAttribute('aria-live','polite');setup.append(points);
 const literacy=el('p',activeClass.skills.length?'Starts at rank 2: '+activeClass.skills.map(k=>SKILL_LABELS[k]).join(', ')+'.':'No skill head start. Spend all eight points however you like.','panel-note');
 setup.append(literacy);
 const list=el('div','','attribute-controls');
 for(const [key,[label,desc]] of Object.entries(ATTRIBUTES)){
  const row=el('div','','attribute-control'),caption=el('span',label),note=el('small',desc);
  const n=el('output',String(attributes[key]));n.setAttribute('aria-label',label+' score');
  const adjust=(delta)=>showCreation(classId,{...attributes,[key]:attributes[key]+delta},key+(delta>0?'-plus':'-minus'));
  const minus=button('−',()=>adjust(-1));minus.id=key+'-minus';minus.disabled=attributes[key]<=floor[key];minus.setAttribute('aria-label','Lower '+label);
  const plus=button('+',()=>adjust(1));plus.id=key+'-plus';plus.disabled=left===0||attributes[key]>=10;plus.setAttribute('aria-label','Raise '+label);
  row.append(caption,minus,n,plus,note);list.append(row);
 }
 setup.append(list);
 const start=button('Enter Arrival Court',()=>{
  const made=startCharacter(creation.classId,creation.attributes);if(!made)return;
  s=made;inventoryView.selected=s.player.weapon;inventoryView.category='all';begin();
 });
 start.id='confirmCharacter';start.className='primary';start.disabled=left!==0;
 const back=button('Back',()=>{mainMenu(false);$('start').focus();});
 const footer=el('div','','creation-actions');footer.append(back,start);
 creator.append(choices,setup,footer);
 const focus=focusId&&$(focusId);
 if(focus&&!focus.disabled)focus.focus({preventScroll:true});
 else if(focus?.disabled&&left===0)start.focus({preventScroll:true});
 else if(focus?.disabled){
  const sib=$(focusId.replace(/-(plus|minus)$/,(_,k)=>k==='plus'?'-minus':'-plus'));(sib&&!sib.disabled?sib:choices.querySelector('[aria-pressed=true]')).focus({preventScroll:true});
 }else choices.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
}
$('start').onclick=()=>showCreation();$('resume').onclick=()=>load(true);
for(const k of ['inventory','journal','pause','magic','stats','mapButton'])$(k).onclick=()=>showPanel(k==='mapButton'?'map':k);
$('weaponShortcut').onclick=()=>showPanel('inventory');
$('close').onclick=()=>closePanel(true,true);
document.querySelectorAll('[data-page]').forEach(b=>{b.onclick=()=>showPanel(b.dataset.page,false);});
document.addEventListener('fullscreenchange',()=>{if(panel==='pause')renderPanel();});
canvas.addEventListener('pointerdown',e=>{
 if(e.button!==0||!active||panel)return;
 if(document.pointerLockElement!==canvas){capture();return;}
 useReadied();react();
});
$('stage').addEventListener('contextmenu',e=>{if(active)e.preventDefault();});
document.addEventListener('pointerlockchange',()=>{
 const locked=document.pointerLockElement===canvas;
 ownsLock=locked;requesting=false;freeLook.reset();
 if(inputFlow.lockChanged(performance.now(),locked,active,panel))showPanel('pause',false);
 if(locked&&(!active||panel))releaseLook();
 $('stage').classList.toggle('look-grabbed',locked);
 if(!locked)held.clear();
});
document.addEventListener('pointerlockerror',()=>{requesting=false;});
canvas.addEventListener('mouseleave',()=>freeLook.reset());
window.addEventListener('blur',()=>{held.clear();freeLook.reset();});
document.addEventListener('visibilitychange',()=>{held.clear();if(document.hidden&&active&&!panel)showPanel('pause',false);});
document.addEventListener('mousemove',e=>{
 if(!active||panel||document.hidden)return;
 const delta=document.pointerLockElement===canvas?[e.movementX,e.movementY]:e.target===canvas?freeLook.move(e.clientX,e.clientY):null;
 if(delta)setLook(s.player,s.player.yaw+delta[0]*.00215*prefs.sensitivity,s.player.pitch-delta[1]*.00215*prefs.sensitivity);
});
function trapTab(e){
 const nodes=Array.from(ui.querySelectorAll('button:not(:disabled), input:not(:disabled), a[href], summary')).filter(n=>n.getClientRects().length);
 const i=nodes.indexOf(document.activeElement),n=nodes.length;if(!n)return;
 if(i<0||(i===0&&e.shiftKey)||(i===n-1&&!e.shiftKey)){e.preventDefault();nodes[e.shiftKey?n-1:0].focus({preventScroll:true});}
}
document.addEventListener('keydown',e=>{
 if(!active||e.metaKey||e.ctrlKey||e.altKey)return;
 if(panel&&e.code==='Tab'){trapTab(e);return;}
 if(e.code==='Escape'&&!e.repeat){
  e.preventDefault();const action=inputFlow.escape(performance.now(),panel);
  if(action==='close')closePanel();else if(action==='pause')showPanel('pause',false);
  return;
 }
 if(e.code==='KeyI'&&!e.repeat){e.preventDefault();showPanel('inventory');return;}
 if(!e.repeat&&['KeyM','KeyC','KeyU'].includes(e.code)){e.preventDefault();showPanel({KeyM:'magic',KeyC:'stats',KeyU:'map'}[e.code]);return;}
 if(e.code==='KeyJ'&&!e.repeat){e.preventDefault();showPanel('journal');return;}
 if(panel){
  if((['talk','trade','craft'].includes(panel))&&e.code==='KeyE'&&!e.repeat){e.preventDefault();closePanel(true,true);return;}
  if(panel==='talk'&&/^Digit[1-4]$/.test(e.code)&&!e.repeat){document.querySelector('[data-choice="'+e.code.at(-1)+'"]')?.click();}
  return;
 }
 if(['Space','Enter'].includes(e.code)&&['BUTTON','INPUT'].includes(e.target?.tagName))return;
 if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();
 held.add(e.code);if(e.repeat)return;
 // Escape does not confer browser activation. The first gameplay key can
 // recapture without interrupting the action or requiring a separate click.
 if(wantLook&&captureKeys.has(e.code))capture();
 if(e.code==='KeyF')fullscreen();
 if(e.code==='KeyE'){interact(s);if(s.event==='dialogue')showPanel('talk',false);else if(s.event==='craft')showPanel('craft',false);else if(!s.event)announce(s.message);}
 if(e.code==='KeyR'){readyMagic=!readyMagic;announce(readyMagic?(SPELLS[s.player.spell]?.label??'Spell')+' readied.':WEAPONS[s.player.weapon].label+' readied.');}
 if(e.code==='KeyZ'){if(toggleSneak(s))lastHUD='';}
 if(e.code==='Space')jumpQueued=true;
 if(e.code==='Enter')useReadied();
 if(e.code==='KeyQ'&&!heal(s))announce(s.player.tonics?'Already at full health.':'No tonics left.');
 if(e.code==='KeyK')save();
 if(e.code==='KeyL')load(ownsLock);
 react();
});
document.addEventListener('keyup',e=>held.delete(e.code));
function frame(now){
 const dt=last?Math.min(.075,(now-last)/1000):0;last=now;
 if(active&&!panel){
  acc+=dt;const p=s.player;
  const input={forward:has(keyControls.forward)-has(keyControls.back),side:has(keyControls.right)-has(keyControls.left),turn:has('ArrowRight')-has('ArrowLeft'),tilt:has('ArrowUp')-has('ArrowDown'),guard:!readyMagic&&held.has('KeyG'),sprint:held.has('ShiftLeft')||held.has('ShiftRight')};
  while(acc>=FRAME_STEP&&p.hp){step(s,{...input,jump:jumpQueued},FRAME_STEP);jumpQueued=false;react();acc-=FRAME_STEP;}
  if(!p.hp)mainMenu(true);
  if(p.hp<lastHP)damage=.26;lastHP=p.hp;
  const walk=Math.min(1,Math.hypot(p.vx,p.vz)/2.88);
  stride=blend(stride,walk,12,dt);bob=blend(bob,prefs.reduced?0:Math.sin(p.gait*2)*(p.sprinting?.032:.023)*stride*(p.airborne?0:1),16,dt);
  if(!prefs.reduced)bob-=impact*.012;
  if(!p.airborne&&walk>.24){stepTimer+=dt;if(stepTimer>.36/Math.max(.65,walk)){stepTimer=0;const wet=waterAt(s.zone,p.x,p.z,s.flow);sound(wet?112:s.zone==='crypt'?61:75,wet?.115:.071,wet?'sine':'triangle',(wet?.027:.018)*(p.crouched?.35:1));}}
  else stepTimer=0;
  if(viewZone!==s.zone){viewZone=s.zone;cameraY=p.y+eyeHeight(p);bob=0;stride=0;}
  const eye=p.y+eyeHeight(p);cameraY=prefs.reduced?eye:blend(cameraY,eye,16,dt);
 }else acc=0;
 damage=Math.max(0,damage-dt);impact=blend(impact,0,13,dt);
 renderer.draw({...s,player:{...s.player,viewY:cameraY,bob,reduceMotion:prefs.reduced}});
 paintHUD(now);requestAnimationFrame(frame);
}
try{renderer=createRenderer(canvas);renderer.draw(s);mainMenu();requestAnimationFrame(frame);}
catch(e){error=true;$('start').disabled=true;$('resume').hidden=true;$('startNote').textContent='The 3D view could not start. Try a desktop browser with WebGL enabled.';console.error('Expedition:',e);}
