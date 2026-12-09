import {HERBS,RECIPES,FLOW_ENDINGS,supportsMill,supportsGarden,brewYield,brewPotency} from './waterline.mjs';
import {ZONES,ENEMIES,ENEMY_TYPES,WEAPONS,UPPER,surface,walls,areaBounds,passable,visible,route,clamp,waterAt,ARMOR} from './world.mjs';
import {movement} from './feel.mjs';
import {ARRIVAL_START,FRONTIER_START,TRAVEL,residentPose} from './frontier.mjs';
import {choose,buy,sellScrap,useArmor,shopStock} from './town.mjs';
import {STARTER_SKILLS,learnSkill,skillGoal,validSkill} from './skills.mjs';
import {SPELLS,MAX_MAGICKA} from './spells.mjs';
import {STARTER_LOCKPICKS,picksNeeded,lockHint,readLockWork} from './locks.mjs';
import {enemyHitbox,traceShot} from './ranged.mjs';
import {CLASSES,baselineAttributes,validAttributes,validCreation,modifier,quotePrice,armorSkill,armorBonus} from './character.mjs';
import {NEW_SLOTS} from './save-slots.mjs';
import {awarenessRange,eyeHeight,SNEAK_PASS_METERS} from './stealth.mjs';
export {skillGoal};
const LEGACY_ENEMY_IDS=['south-sentry','relic-guard','channel-crawler','dry-sentry','barrow-entry-sentry','barrow-guardian','west-road-jackal','east-road-jackal','barrow-shield','sunken-moth','far-moth'];
const LEGACY_FRONTIER=['town','road','barrow'];
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const facing=(p,o)=>((o.x-p.x)*Math.sin(p.yaw)-(o.z-p.z)*Math.cos(p.yaw))/(dist(p,o)||1);
export const SAVE_KEY=NEW_SLOTS.manual;
export const AUTO_KEY=NEW_SLOTS.auto;
export const stages=['Speak to the keeper in the waystation.','Enter the undercroft via the upper gallery.','Recover the relic from the undercroft.','Return the relic to the keeper.','Contract complete. Keep exploring, or start a new run.'];
const TRAVEL_GROUNDED={airborne:false,vy:0,jumpDistance:0,staminaDelay:0,sprinting:false,sprintExhausted:false};
export function travelBenefits(skills,p){
 const a=skills.athletics?.rank??1,b=skills.acrobatics?.rank??1;
 return {speed:4.28+Math.min(.95,(a-1)*.12),drain:17/(1+Math.min(.95,(a-1)*.10)),jump:4.22+Math.min(1.45,(b-1)*.16),jumpCost:12/(1+Math.min(.85,(b-1)*.085)+modifier(p??{},'agility')*.06)};
}
const freshEnemy=e=>({...e,home:[e.x,e.z],y:0,hp:ENEMY_TYPES[e.type].hp,phase:'patrol',timer:0,step:0,hit:0,patrolIndex:0,alert:0,navTimer:0,nav:[],lastSeen:null,looted:false});
export function makeState(start='town'){
 const inHub=start==='hub',arrival=start==='arrival';
 const origin=inHub?{x:0,y:0,z:5.4,yaw:0,pitch:0}:arrival?ARRIVAL_START:FRONTIER_START;
 return {version:5,zone:inHub?'hub':arrival?'arrival':'town',quest:0,side:0,jobs:{border:0,courier:0},innJob:0,quarryJob:0,flow:null,sneakPassed:[],sneakStatus:'clear',sneakProgress:{},lockWork:{},inspectedLock:null,effect:null,rankNotice:null,tracking:inHub?'main':'border',dialogue:null,open:false,taken:{},time:0,message:inHub?'Speak to the keeper ahead.':arrival?'Speak to the guide ahead, or follow the path to town.':'Speak to the steward in the town square, or explore the market.',event:'start',
 player:{...origin,...TRAVEL_GROUNDED,lastGround:null,travelMeters:0,hp:100,stamina:100,swing:0,cool:0,guard:false,crouched:false,herbs:{riverleaf:0,bitterroot:0,glasscap:0},focusDraughts:0,trailTeas:0,gait:0,vx:0,vz:0,strike:null,magicka:MAX_MAGICKA,magickaDelay:0,spell:'ember',arrows:0,lockpicks:STARTER_LOCKPICKS,tonics:2,gold:0,salvage:0,armor:'plain',armorOwned:['plain'],gear:['worn'],weapon:'worn',classId:'veteran',attributes:baselineAttributes(),skills:STARTER_SKILLS()},
 enemies:ENEMIES.map(freshEnemy),
 discovered:Object.fromEntries(Object.keys(ZONES).map(id=>[id,{}]))};
}
export function startCharacter(classId,attributes){
 if(!validCreation(classId,attributes))return null;
 const s=makeState('arrival'),p=s.player;
 p.classId=classId;p.attributes={...attributes};
 for(const id of CLASSES[classId].skills)p.skills[id].rank=2;
 if(classId==='scout'){p.gear.push('hunting-bow');p.arrows=12;p.weapon='hunting-bow';}
 if(classId==='warden'){p.armorOwned.push('reinforced');p.armor='reinforced';}
 return s;
}
export function toggleSneak(s){
 const p=s.player;if(!p.hp||p.airborne)return false;
 p.crouched=!p.crouched;s.sneakStatus='clear';
 return true;
}
export function questText(s){return stages[s.quest]}
export function say(s,message,event=''){s.message=message;s.event=event}
export function setLook(p,yaw,pitch){p.yaw=yaw;p.pitch=clamp(pitch,-1.08,1.08)}
export function train(s,key){
 const message=learnSkill(s.player.skills,key);
 if(message)s.rankNotice={key,rank:s.player.skills[key].rank,message,time:s.time};
 return message;
}
const withNotice=(message,notice)=>message+(notice?' '+notice:'');
const lockIsInspected=(s,o)=>s.inspectedLock===o.id;
function workLock(s,o){
 const p=s.player,progress=s.lockWork[o.id]??0,rank=p.skills.security.rank;
 const hint=lockHint(o.lock,rank,progress,p.lockpicks);
 if(!lockIsInspected(s,o)){s.inspectedLock=o.id;say(s,hint+' Press E to work the lock.');return true;}
 if(!p.lockpicks){say(s,hint+' The provisioner and quartermaster sell picks.');return false;}
 p.lockpicks--;
 if(picksNeeded(o.lock.difficulty,rank,progress)>1){
  s.lockWork[o.id]=progress+1;
  say(s,'One ward gave way. '+lockHint(o.lock,rank,progress+1,p.lockpicks));
  return true;
 }
 s.taken[o.id]=true;
 s.inspectedLock=null;
 delete s.lockWork[o.id];
 const rewards=Object.entries(o.lock.loot).map(([key,count])=>{
  p[key]+=count;
  const unit={gold:'gold',tonics:count===1?'tonic':'tonics',arrows:'arrows',salvage:'salvage',lockpicks:count===1?'lockpick':'lockpicks'}[key];
  return count+' '+unit;
 });
 say(s,withNotice('Unlocked: '+rewards.join(', ')+'.',train(s,'security')),'progress');
 return true;
}
export function targets(s){
 const p=s.player;if(p.airborne)return [];
 return [...ZONES[s.zone].things.filter(o=>!s.taken[o.id]&&(!o.gardenOnly||supportsGarden(s.flow))&&!(o.id==='lever'&&s.open)).map(o=>residentPose(o,s.time)),...s.enemies.filter(o=>o.zone===s.zone&&o.hp===0&&!o.looted).map(o=>({...o,kind:'corpse',label:'Loot '+ENEMY_TYPES[o.type].name.toLowerCase()}))]
 .filter(o=>dist(p,o)<=1.65&&Math.abs(o.y-p.y)<.44&&(dist(p,o)<.32||facing(p,o)>.69)&&visible(s.zone,s.open,p,o))
 .map(o=>o.lock&&lockIsInspected(s,o)?{...o,label:'Work the lock · '+picksNeeded(o.lock.difficulty,p.skills.security.rank,s.lockWork[o.id]??0)+' needed'}:o)
 .sort((a,b)=>(dist(p,a)+2.3*(1-facing(p,a)))-(dist(p,b)+2.3*(1-facing(p,b))));
}
export function interact(s){
 if(!s.player.hp)return false;
 if(s.player.airborne){say(s,'Land before interacting.');return false;}
 const o=targets(s)[0],p=s.player;
 if(!o){s.inspectedLock=null;say(s,'Get closer and face the person or object.');return false;}
 if(o.lock)return workLock(s,o);
 if(o.kind==='herb'){
  s.taken[o.id]=true;p.herbs[o.herb]++;say(s,'Gathered '+HERBS[o.herb].label.toLowerCase()+'.','progress');return true;
 }
 s.inspectedLock=null;
 const routeExit=Object.hasOwn(TRAVEL,o.id)?TRAVEL[o.id]:null;
 if(routeExit){
  if(['reedMillCut','roadReedCut'].includes(o.id)&&!supportsMill(s.flow)){
   say(s,'The mill cut is shut until Reedbank’s mill is running.');return false;
  }
  if(['ridgeWorks','worksRidge'].includes(o.id)&&!s.taken.worksBrake){
   say(s,'The counterweight is locked. Release the brake from inside the Liftworks, through the quarry.');return false;
  }
  s.zone=routeExit.zone;s.dialogue=null;p.lastGround=null;s.sneakStatus='clear';
  Object.assign(p,{x:routeExit.x,y:0,z:routeExit.z,yaw:routeExit.yaw,pitch:0,vx:0,vz:0,strike:null,swing:0,cool:0,guard:false});
  say(s,routeExit.message,'save');return true;
 }
 if(o.kind==='engineer'||o.kind==='resident'){s.dialogue=o.id;say(s,'','dialogue');return true;}
 switch(o.id){
  case 'keeper':
  case 'quartermaster':
   s.dialogue=o.id;say(s,'','dialogue');break;
  case 'rest':p.hp=100;p.stamina=100;p.magicka=MAX_MAGICKA;p.magickaDelay=0;say(s,'Rested at the waystation. Progress saved.','save');break;
  case 'down':
   s.zone='crypt';p.lastGround=null;Object.assign(p,{x:0,y:0,z:5.75,yaw:0,pitch:0,vx:0,vz:0,strike:null});if(s.quest===1)s.quest=2;
   say(s,'Undercroft. The main passage runs north.','save');break;
  case 'exit':
   s.zone='hub';p.lastGround=null;Object.assign(p,{x:-4.47,y:UPPER,z:-5.2,yaw:Math.PI,pitch:0,vx:0,vz:0,strike:null});
   say(s,'Waystation. The keeper is downstairs.','save');break;
  case 'sumpIn':
   s.zone='sump';p.lastGround=null;Object.assign(p,{x:0,y:0,z:5.82,yaw:0,pitch:0,vx:0,vz:0,strike:null});
   say(s,'Flooded cistern. Wet ground slows you; look for dry ledges.','save');break;
  case 'sumpOut':
   s.zone='crypt';p.lastGround=null;Object.assign(p,{x:-5.79,y:0,z:-3.05,yaw:Math.PI,pitch:0,vx:0,vz:0,strike:null});
   say(s,'West undercroft. Leave through the entry hall to reach the waystation.','save');break;
  case 'ledger':
   s.taken.ledger=true;if(s.side===1)s.side=2;
   say(s,'Recovered the quartermaster’s ledger.','progress');break;
  case 'drainCache':
   s.taken[o.id]=true;p.gear.push('balanced');p.salvage+=2;
   say(s,'Found a balanced hanger and two pieces of salvage.','loot');break;
  case 'practicePost':say(s,'Face the post at arm’s reach. Click or press Enter to swing. G raises your guard with a melee weapon.');break;
  case 'innHearth':
   say(s,'Rooms: 3 gold. Leave boots by the hearth.');break;
  case 'ridgeMarker':
   say(s,'East: valley overlook. West from the broken arch: follow the cairns around the end of the stone shelf to the quarry lantern. South: North Road.');break;
  case 'reedTrailBoard':say(s,'South gate: Reedbank, the brewing bench, and the Reed Flats.');break;
  case 'reedBench':
   s.dialogue=o.id;say(s,'','craft');break;
  case 'flatsPost':
   say(s,'North: lantern poles lead along the eastern gravel bank to the old sluice. West: abandoned cargo.');break;
  case 'flowGauge':
   if(s.taken.flowGauge){say(s,'Gauge: the spare splitter spindle is in the western maintenance recess.');break;}
   s.taken.flowGauge=true;s.taken.waterlineBrief=true;s.tracking='waterline';
   say(s,'Gauge: the worn splitter can run only one branch. Look in the western maintenance recess for a spare.','progress');break;
  case 'reliefSpindle':
   s.taken.reliefSpindle=true;
   say(s,'Spare splitter spindle recovered. The wheel can now feed both branches.','progress');break;
  case 'worksSign':
   say(s,'The east walkway skirts both watch posts. Z crouches. The brake on the far side opens the ridge gate.');break;
  case 'worksBrake':
   s.taken[o.id]=true;say(s,'The counterweight drops. The ridge gate opens from both sides.','progress');break;
  case 'worksStash':
   s.taken[o.id]=true;p.gold+=21;p.arrows+=12;p.tonics+=2;p.lockpicks+=2;
   say(s,'Lampkeeper’s chest: 21 gold, 12 arrows, two tonics, and two lockpicks.','progress');break;
  case 'quarrySign':
   say(s,'West: the direct haul lane. Something’s moving by the spoil. East: follow the cairns along the timber screen for a quieter way to the survey bench and the Liftworks stairs.');break;
  case 'quarrySurvey':
   s.taken[o.id]=true;if(s.quarryJob===1)s.quarryJob=2;
   say(s,'Recovered the quarry survey. The steward at Crossroads is named on the cover.','progress');break;
  case 'quarryToolRoll':
   s.taken[o.id]=true;p.tonics++;p.arrows+=6;p.lockpicks+=2;
   say(s,'Tool roll: a tonic, six arrows, and two lockpicks.','progress');break;
  case 'ridgeOverlook':
   say(s,'The path stops at a lookout. Low ridges and folds of green run to the horizon.');break;
  case 'ridgeWatchCache':
   s.taken[o.id]=true;p.gold+=18;p.arrows+=12;p.lockpicks+=2;p.tonics++;
   say(s,'Lookout cache: 18 gold, 12 arrows, two lockpicks, and a tonic.','progress');break;
  case 'ridgeCache':
   s.taken[o.id]=true;p.tonics++;p.arrows+=8;p.gold+=7;
   say(s,'Survey cache: seven gold, eight arrows, and a tonic.','loot');break;
  case 'campParcel':
   s.taken[o.id]=true;if(s.innJob===1)s.innJob=2;
   say(s,'Recovered a wrapped parcel. The label reads Wayfarer Inn.','progress');break;
  case 'forkSign':
   say(s,'West: Roadside Barrow. East: Waystation and Undercroft. South: Crossroads Town. North: follow the cairns past the striped camp to Windbreak Ridge.');break;
  case 'seal':
   if(s.enemies.find(e=>e.id==='barrow-guardian')?.hp>0){say(s,'The guardian is still watching the seal.');return false;}
   s.taken.seal=true;if(s.jobs.border===1)s.jobs.border=2;
   say(s,'Boundary seal recovered.','progress');break;
  case 'barrowCache':
   s.taken[o.id]=true;p.gold+=11;p.tonics++;p.salvage++;
   say(s,'Found 11 gold, a healing tonic, and salvage.','loot');break;
  case 'gear':
   s.taken[o.id]=true;p.gear.push('tempered');say(s,'Found a tempered sword. Equip it in your inventory (I).','loot');break;
  case 'roadSatchel':
   s.taken[o.id]=true;
   if(!p.gear.includes('iron-knife'))p.gear.push('iron-knife');
   p.gold+=6;say(s,'Found an iron knife and six gold in the satchel.','loot');break;
  case 'masonTools':
   s.taken[o.id]=true;
   if(!p.gear.includes('quarry-maul'))p.gear.push('quarry-maul');
   say(s,'Found a quarry maul. A heavy blow can knock aside a shield.','loot');break;
  case 'cache':
   s.taken[o.id]=true;p.tonics+=2;p.gold+=12;say(s,'Found 2 tonics and 12 gold in the side chamber.','loot');break;
  case 'lever':
   s.open=true;say(s,'Shortcut opened. The east passage now connects to the entry hall.','loot');break;
  case 'relic':
   if(s.quest===0){say(s,'The keeper might know who this belongs to.');return false;}
   if(s.enemies.find(e=>e.id==='relic-guard')?.hp>0){say(s,'The guardian must be defeated before you can recover the relic.');return false;}
   s.taken[o.id]=true;s.quest=3;say(s,'Relic recovered. Return to the keeper.','progress');break;
  default:{
   const e=s.enemies.find(e=>e.id===o.id);if(!e||e.looted)return false;
   const type=ENEMY_TYPES[e.type],loot=[];
   e.looted=true;
   if(type.gold){const coins=type.gold+Math.floor(modifier(p,'luck')/2);p.gold+=coins;loot.push(coins+' gold');}
   if(e.type==='brute'){p.tonics++;loot.push('a tonic');}
   if(type.salvage||e.type==='crawler'||e.type==='lookout'){p.salvage+=type.salvage??1;loot.push(e.type==='jackal'?'a usable hide':e.type==='moth'?'a chitin scrap':'salvage');}
   say(s,'Looted '+loot.join(' and ')+'.','loot');}
 }
 return true;
}
export function talkChoice(s,action){
 const result=choose(s,s.dialogue,action);if(!result)return false;
 if(result.open)return result.open;
 if(result.trade)return 'trade';
 say(s,result.message,result.event);return true;
}
export function trade(s,action){
 const stocked=shopStock(s).find(item=>item.id===action);
 const msg=action==='sell'?sellScrap(s):stocked?buy(s,action,quotePrice(s.player,stocked.price)):null;
 if(!msg)return false;
 say(s,withNotice(msg,train(s,'mercantile')),'loot');return true;
}
export function equipArmor(s,id){
 if(!useArmor(s,id))return false;
 say(s,'Equipped '+ARMOR[id].label.toLowerCase()+'.');return true;
}
export function equip(s,key){
 if(!s.player.gear.includes(key)||!WEAPONS[key])return false;
 s.player.weapon=key;say(s,'Equipped '+WEAPONS[key].label.toLowerCase()+'.');return true
}
export function heal(s){
 const p=s.player;
 if(!p.hp||!p.tonics||p.hp===100)return false;
 p.tonics--;p.hp=Math.min(100,p.hp+42);say(s,'Drank a healing tonic.','heal');return true
}
export function brew(s,id){
 const recipe=Object.hasOwn(RECIPES,id)?RECIPES[id]:null,p=s.player;
 if(s.zone!=='reedbank'||!['reedBench','reedBrewer'].includes(s.dialogue)||!recipe||!p.hp)return false;
 for(const [key,count] of Object.entries(recipe.requires))if(p.herbs[key]<count)return false;
 for(const [key,count] of Object.entries(recipe.requires))p.herbs[key]-=count;
 const count=brewYield(p,id);p[recipe.key]+=count;
 say(s,withNotice('Brewed '+count+' × '+recipe.label.toLowerCase()+'.',train(s,'alchemy')),'save');return true;
}
export function drinkBrew(s,id){
 const p=s.player;if(!p.hp)return false;
 if(id==='focus'&&p.focusDraughts>0&&p.magicka<MAX_MAGICKA){
  p.focusDraughts--;p.magicka=Math.min(MAX_MAGICKA,p.magicka+brewPotency(p,id));say(s,'Drank a focus draught.','magic-heal');return true;
 }
 if(id==='trail'&&p.trailTeas>0&&p.stamina<100){
  p.trailTeas--;p.stamina=Math.min(100,p.stamina+brewPotency(p,id));p.sprintExhausted=false;say(s,'Drank trail tea.','heal');return true;
 }
 return false;
}
export function attack(s){
 const p=s.player,w=WEAPONS[p.weapon];
 if(!p.hp||p.cool>0)return false;
 if(w.ranged&&!p.arrows){say(s,'No arrows. The provisioner and quartermaster sell bundles.');return false;}
 if(p.stamina<w.cost){say(s,'Too winded. Create space and recover.');return false;}
 p.stamina-=w.cost;p.cool=w.delay;p.swing=w.delay;
 p.strike={key:p.weapon,elapsed:0,release:w.release??(p.weapon==='tempered'?.205:.135),span:w.delay,resolved:false};
 say(s,'','prepare');return true;
}
export function selectSpell(s,id){
 if(!Object.hasOwn(SPELLS,id))return false;
 s.player.spell=id;return true;
}
export function castSpell(s,id=s.player.spell){
 const p=s.player,spell=Object.hasOwn(SPELLS,id)?SPELLS[id]:null;
 if(!spell||!p.hp||p.cool>0)return false;
 if(id==='mend'&&p.hp>=100){say(s,'Already at full health.');return false;}
 if(p.magicka<spell.cost){say(s,'Not enough magicka. Create space or rest.');return false;}
 p.magicka-=spell.cost;p.magickaDelay=2.10;p.cool=spell.recovery;p.guard=false;
 p.strike={key:id,elapsed:0,release:spell.castTime??0,span:spell.recovery,resolved:id==='mend'};
 if(id==='mend'){
  const before=p.hp;p.hp=Math.min(100,p.hp+spell.healing+(p.skills.restoration.rank-1)*4+modifier(p,'wisdom')*3);
  const amount=p.hp-before,pos={x:p.x,y:p.y+1.12,z:p.z};
  s.effect={kind:id,from:pos,to:pos,hit:true,age:0,ttl:.38,zone:s.zone};
  say(s,withNotice('Mended '+amount+' health.',amount>=10?train(s,'restoration'):''),'magic-heal');
 }else say(s,'','prepare');
 return true;
}
export function aimHeight(p,o){
 const distance=dist(p,o), rayY=p.y+eyeHeight(p)+Math.tan(p.pitch)*distance;
 const [bottom,top]=enemyHitbox(o);
 const tolerance=.18+.105*distance;
 return rayY>=o.y+bottom-tolerance&&rayY<=o.y+top+tolerance;
}
function damageEnemy(s,e,damage){
 const p=s.player;
 e.hp=Math.max(0,e.hp-damage);e.hit=.20;e.alert=4;e.lastSeen={x:p.x,y:p.y,z:p.z};
 if(!e.hp){e.phase='down';e.nav=[];}
}
function releaseRanged(s,key){
 const p=s.player,isArrow=key==='hunting-bow',spec=isArrow?WEAPONS[key]:SPELLS[key],school=isArrow?'marksman':spec.school;
 if(isArrow){if(!p.arrows){say(s,'No arrows.');return false;}p.arrows--;}
 const post=s.zone==='arrival'?ZONES.arrival.things.find(o=>o.id==='practicePost'):null;
 const hit=traceShot(s,isArrow?spec.reach:spec.range,isArrow?.02:.115,post),e=hit.target;
 const kind=isArrow?'arrow':key,event=isArrow?'arrow':'magic',noun=isArrow?'Arrow':spec.label;
 s.effect={kind,from:hit.from,to:hit.to,age:0,hit:!!e||!!hit.practice,ttl:isArrow?.18:.26,zone:s.zone};
 if(hit.practice){
  if(isArrow)p.arrows++;
  say(s,noun+' hit the practice post.'+(isArrow?' Your arrow was recovered.':''),event);return true;
 }
 if(!e){say(s,hit.blocked?noun+' struck an obstacle.':noun+' missed.',event);return false;}
 const guarded=isArrow&&e.type==='husk'&&['patrol','chase'].includes(e.phase)
  &&facing({x:e.x,z:e.z,yaw:e.yaw??Math.atan2(p.x-e.x,e.z-p.z)},p)>.18;
 if(guarded){e.lastSeen={x:p.x,y:p.y,z:p.z};e.alert=4;say(s,'The husk’s shield deflected the arrow.',event);return false;}
 damageEnemy(s,e,spec.damage+(p.skills[school].rank-1)*3+modifier(p,isArrow?'agility':'intelligence'));
 say(s,withNotice(e.hp?noun+' hit.':'Enemy down. Search it for loot.',train(s,school)),event);
 return true;
}
function releaseStrike(s,key){
 const p=s.player,w=WEAPONS[key];
 if(w?.ranged||key==='ember')return releaseRanged(s,key);
 const near=s.enemies.filter(o=>o.zone===s.zone&&o.hp&&dist(p,o)<w.reach&&facing(p,o)>.82&&Math.abs(p.pitch)<1.04&&visible(s.zone,s.open,p,o)).sort((a,b)=>dist(p,a)-dist(p,b));
 const e=near.find(o=>aimHeight(p,o));
 if(!e&&s.zone==='arrival'){
  const post=ZONES.arrival.things.find(o=>o.id==='practicePost');
  if(post&&dist(p,post)<w.reach&&facing(p,post)>.8&&visible(s.zone,s.open,p,post)){
   say(s,'Your blade lands squarely on the practice post.','hit');return true;
  }
 }
 if(!e){
  const low=near[0]&&['crawler','jackal'].includes(near[0].type)&&p.pitch>-.33;
  say(s,low?'Swing missed. Aim lower for the '+(near[0].type==='jackal'?'jackal.':'crawler.'):'Swing missed.','swing');return false;
 }
 const shield=e.type==='husk'&&['chase','patrol'].includes(e.phase)&&dist(p,e)<2.2&&facing({x:e.x,z:e.z,yaw:e.yaw??0},p)>.18;
 if(shield&&!w.crush){e.hp=Math.max(1,e.hp-2);e.alert=4;say(s,'The husk caught the blow. Strike while it winds up or recovers.','block');return false;}
 damageEnemy(s,e,w.damage+(p.skills.blade.rank-1)*3+modifier(p,'strength')*2);
 if(e.hp&&shield){e.phase='recover';e.timer=ENEMY_TYPES[e.type].recover;}
 const advance=train(s,'blade');
 say(s,(e.hp?(shield?'Shield knocked aside.':'Hit.'):'Enemy down. Search it for loot.')+(advance?' '+advance:''),'hit');return true;
}
function walk(s,o,dx,dz,others,stairs=false){
 for(const [x,z] of [[dx,0],[0,dz]]){
  const nx=o.x+x,nz=o.z+z,ny=stairs?surface(s.zone,nx,nz,o.y):o.y;
  if(Math.abs(ny-o.y)>.29||!passable(s.zone,s.open,nx,ny,nz))continue;
  if(others.some(a=>Math.abs(a.y-ny)<.42&&Math.hypot(a.x-nx,a.z-nz)<.52))continue;
  o.x=nx;o.z=nz;o.y=ny;
 }
}
function landingHeight(s,p){
 const base=surface(s.zone,p.x,p.z,p.jumpBase??p.y);
 let level=base;
 for(const w of walls(s.zone,s.open))if(w.kind==='ledge'&&p.y+.09>=w.y1&&p.x>w.x0-.215&&p.x<w.x1+.215&&p.z>w.z0-.215&&p.z<w.z1+.215)level=Math.max(level,w.y1);
 return level;
}
function groundedPosition(s,p){
 return {zone:s.zone,x:p.x,y:p.y,z:p.z};
}
function jumpMotion(s,p,dt){
 if(!p.airborne)return;
 const y=p.y,land=landingHeight(s,p);
 p.vy-=dt*9.6;
 const next=p.y+p.vy*dt;
 if(p.vy<=0&&next<=land&&y>=land-.12){
  p.y=land;p.vy=0;p.airborne=false;p.lastGround=groundedPosition(s,p);
  if(p.jumpDistance>=.85)train(s,'acrobatics');
  if(!s.event)say(s,'','land');
  p.jumpDistance=0;p.jumpBase=p.y;
 }else if(next<land-.12){
  // Never carry a jump through an unexpectedly higher stair tread.
  p.y=land;p.vy=0;p.airborne=false;p.jumpDistance=0;
 }else p.y=next;
}
function discover(s){
 const p=s.player,seen=s.discovered[s.zone],{x0,x1,z0,z1}=areaBounds(s.zone);
 for(let z=Math.floor(p.z)-3;z<=Math.floor(p.z)+3;z++)for(let x=Math.floor(p.x)-3;x<=Math.floor(p.x)+3;x++){
  if(x+.5>x0&&x+.5<x1&&z+.5>z0&&z+.5<z1&&visible(s.zone,s.open,p,{x:x+.5,y:p.y,z:z+.5}))seen[x+','+z]=true;
 }
}
export function step(s,input,dt){
 const p=s.player;if(!p.hp)return;
 dt=clamp(dt,0,.05);s.time+=dt;
 if(s.effect&&(s.effect.zone!==s.zone||(s.effect.age+=dt)>=s.effect.ttl))s.effect=null;
 p.magickaDelay=Math.max(0,p.magickaDelay-dt);
 if(!p.magickaDelay&&p.magicka<MAX_MAGICKA){
  const threatened=s.enemies.some(e=>e.zone===s.zone&&e.hp&&e.alert>0&&dist(p,e)<5.0);
  p.magicka=Math.min(MAX_MAGICKA,p.magicka+dt*(threatened?2.2:6.5)*(1+modifier(p,'intelligence')*.065));
 }
 p.cool=Math.max(0,p.cool-dt);p.swing=Math.max(0,p.swing-dt);
 if(p.strike){
  p.strike.elapsed+=dt;
  if(!p.strike.resolved&&p.strike.elapsed>=p.strike.release){p.strike.resolved=true;releaseStrike(s,p.strike.key);}
  if(p.strike.elapsed>=p.strike.span)p.strike=null;
 }
 setLook(p,p.yaw+(input.turn||0)*dt*1.75,p.pitch+(input.tilt||0)*dt*1.18);
 p.guard=!!(input.guard&&!p.strike&&p.stamina>7&&!WEAPONS[p.weapon].ranged);
 const movers=s.enemies.filter(e=>e.zone===s.zone&&e.hp);
 const residents=ZONES[s.zone].things.filter(o=>o.kind==='resident').map(o=>residentPose(o,s.time));
 const f=input.forward||0,q=input.side||0,water=waterAt(s.zone,p.x,p.z,s.flow),benefit=travelBenefits(p.skills,p);
 if(input.jump||input.sprint&&f>0)p.crouched=false;
 let traveled=0;
 p.staminaDelay=Math.max(0,(p.staminaDelay??0)-dt);
 if(!input.sprint||p.stamina>=20)p.sprintExhausted=false;
 p.sprinting=!!(input.sprint&&!p.sprintExhausted&&f>0&&!p.guard&&!p.strike&&!water&&(p.airborne?Math.hypot(p.vx,p.vz)>3.05:p.stamina>3));
 if(!p.airborne){
  p.lastGround=groundedPosition(s,p);
  if(input.jump&&!water&&p.stamina>=benefit.jumpCost&&!p.guard&&!p.strike){
   p.stamina-=benefit.jumpCost;p.staminaDelay=.44;p.airborne=true;p.jumpBase=p.y;p.vy=benefit.jump;p.jumpDistance=0;
   say(s,'','jump');
  }
 }
 [p.vx,p.vz]=movement(p,f,q,dt,p.sprinting?benefit.speed:0);
 if(Math.hypot(p.vx,p.vz)>.012){
  const old={x:p.x,z:p.z},speed=water?.69:1,ledge=!p.airborne&&p.y>.25&&walls(s.zone,s.open).some(o=>o.kind==='ledge'&&Math.abs(o.y1-p.y)<.025);
  walk(s,p,p.vx*dt*speed,p.vz*dt*speed,[...movers,...residents],!p.airborne&&!ledge);
  const stride=dist(p,old);traveled=stride;
  if(p.airborne)p.jumpDistance+=stride;else p.gait+=stride*5.2;
  if(ledge&&landingHeight(s,p)<p.y-.3){p.airborne=true;p.jumpBase=0;p.vy=0;p.jumpDistance=-100;}
  if(p.sprinting&&!p.airborne&&stride>.0005){
   p.stamina=Math.max(0,p.stamina-dt*benefit.drain);p.staminaDelay=.36;if(p.stamina<=3)p.sprintExhausted=true;
   p.travelMeters=(p.travelMeters??0)+stride;
   if(p.travelMeters>=12){p.travelMeters-=12;train(s,'athletics');}
  }
  if(Math.abs(p.x-old.x)<.00001)p.vx=0;if(Math.abs(p.z-old.z)<.00001)p.vz=0;
 }
 jumpMotion(s,p,dt);
 if(!p.airborne)p.lastGround=groundedPosition(s,p);
 if(!p.staminaDelay&&!p.airborne&&p.cool<.16)p.stamina=Math.min(100,p.stamina+dt*(p.guard?13:29)*(ARMOR[p.armor].recovery??1)*(1+modifier(p,'endurance')*.06));
 if((s.time*5|0)!==((s.time-dt)*5|0))discover(s);
 s.sneakStatus='clear';
 let bypass=null;
 for(const e of movers){
  const a=ENEMY_TYPES[e.type],d=dist(p,e),see=p.airborne?{...p,y:p.jumpBase??0}:p;
  const exposed=d<a.detect&&visible(s.zone,s.open,e,see);
  const line=exposed&&d<awarenessRange(e,a,p,{water});
  if(line||e.alert>0)s.sneakStatus='spotted';
  else if(exposed&&p.crouched){
   if(s.sneakStatus==='clear')s.sneakStatus='near';
   if(!s.sneakPassed.includes(e.id)&&(!bypass||d<bypass.d))bypass={id:e.id,d};
  }
  e.hit=Math.max(0,e.hit-dt);
  if(line){e.alert=4;e.lastSeen={x:p.x,z:p.z,y:p.y};e.yaw=Math.atan2(p.x-e.x,e.z-p.z);}
  else e.alert=Math.max(0,e.alert-dt);
  if(e.phase==='windup'){
   e.timer-=dt;if(e.timer>0)continue;e.phase='recover';e.timer=a.recover;
   if(d>a.reach+.19||!line){say(s,a.name+' missed.','miss');continue}
   const block=p.guard&&facing(p,e)>.55;
   const reduction=1-ARMOR[p.armor].reduction-armorBonus(p);
   p.hp=Math.max(0,p.hp-(block?Math.max(2,Math.round(a.damage*reduction*.24/Math.sqrt(p.skills.guard.rank))):Math.max(1,Math.round(a.damage*reduction))));
   if(block)p.stamina=Math.max(0,p.stamina-11);
   say(s,p.hp?(block?'Blocked. '+train(s,'guard'):withNotice(a.name+' hit you. Back off or guard the wind-up.',train(s,armorSkill(p.armor)))):'You fell. Load your last save or start a new run.',p.hp?(block?'block':'hurt'):'defeat');
   if(!p.hp)return;
   continue;
  }
  if(e.phase==='recover'){
   e.timer-=dt;
   if(e.timer<=0){e.phase='patrol';continue;}
   // A jackal springs out after snapping; the moth strafes rather than backing straight away.
   if(d>.01&&line&&((e.type==='jackal'&&e.timer>.30&&d<1.78)||(e.type==='moth'&&e.timer>.29))){
    const dx=(e.x-p.x)/d,dz=(e.z-p.z)/d,old={x:e.x,z:e.z};
    const sign=e.patrolIndex%2===0?1:-1;
    const tx=e.type==='jackal'?dx:(dx*.42-dz*.91*sign);
    const tz=e.type==='jackal'?dz:(dz*.42+dx*.91*sign);
    walk(s,e,tx*a.speed*.66*dt,tz*a.speed*.66*dt,[p,...movers.filter(o=>o!==e)]);
    e.step+=dist(e,old)*6;
   }
   continue;
  }
  if(line&&d<a.reach){
   e.phase='windup';e.timer=a.windup;
   if(e.type==='moth')e.patrolIndex=(e.patrolIndex+1)%e.patrol.length;
   say(s,e.type==='jackal'?'The jackal crouches to spring.':e.type==='husk'?'The husk lowers its shield and raises its blade.':e.type==='moth'?'The moth hangs still, ready to dart.':a.name+' is winding up.','windup');
   continue;
  }
  let x,z;
  if(e.alert>0&&e.lastSeen){
   e.phase='chase';
   if(line){x=p.x;z=p.z;e.nav=[];}
   else{
    e.navTimer-=dt;
    if(e.navTimer<=0){e.navTimer=.40;e.nav=route(s.zone,s.open,e,e.lastSeen);}
    if(e.nav[0]&&Math.hypot(e.x-e.nav[0][0],e.z-e.nav[0][1])<.23)e.nav.shift();
    [x,z]=e.nav[0]||[e.lastSeen.x,e.lastSeen.z];
   }
  }else{
   e.phase='patrol';[x,z]=e.patrol[e.patrolIndex];
   if(Math.hypot(x-e.x,z-e.z)<.20){e.patrolIndex=(e.patrolIndex+1)%e.patrol.length;[x,z]=e.patrol[e.patrolIndex];}
  }
  const len=Math.hypot(x-e.x,z-e.z);if(len>.17){
   const water=waterAt(s.zone,e.x,e.z,s.flow)&&!a.amphibious?.74:1;
   const v=dt*a.speed*water*(e.phase==='patrol'?.46:1)/len,old={x:e.x,z:e.z};
   walk(s,e,(x-e.x)*v,(z-e.z)*v,[p,...movers.filter(o=>o!==e)]);
   e.step+=dist(e,old)*6;
  }
 }
 if(bypass&&s.sneakStatus==='near'&&traveled>.001&&!p.airborne){
  const id=bypass.id,progress=(s.sneakProgress[id]??0)+traveled;
  if(progress>=SNEAK_PASS_METERS){
   delete s.sneakProgress[id];s.sneakPassed.push(id);train(s,'sneak');
  }else s.sneakProgress[id]=progress;
 }
}
export function safeForProgressSave(s){
 const p=s.player;
 return !p.airborne&&p.hp>35&&!s.enemies.some(e=>e.zone===s.zone&&e.hp&&dist(p,e)<4.35);
}
export function encode(s){
 const p=s.player,g=p.airborne&&p.lastGround?.zone===s.zone?p.lastGround:null;
 const pos=g?{x:g.x,y:g.y,z:g.z}:{};
 return JSON.stringify({...s,sneakStatus:'clear',sneakProgress:{},dialogue:null,effect:null,rankNotice:null,inspectedLock:null,player:{...p,...pos,...TRAVEL_GROUNDED,lastGround:null,jumpBase:0,vx:0,vz:0,strike:null,swing:0,cool:0,guard:false},event:'',message:'Progress loaded.'});
}
export function decode(raw){
 try{
  const v=JSON.parse(raw);
  if(![1,2,3,4,5].includes(v.version)||!Object.hasOwn(ZONES,v.zone)||!Number.isInteger(v.quest)||v.quest<0||v.quest>4||!Array.isArray(v.enemies)||typeof v.open!=='boolean'||!v.taken||!v.discovered?.hub||!v.discovered?.crypt||!Number.isFinite(v.time)||v.time<0)return null;
  const old=v.version===1,legacyTown=v.version<3,p=v.player;
  if(!p||!['x','y','z','yaw','pitch','hp','stamina','cool','swing','gait','gold','tonics'].every(k=>Number.isFinite(p[k]))||p.hp<=0||p.hp>100||p.stamina<0||p.stamina>100||!Object.hasOwn(WEAPONS,p.weapon)||!Array.isArray(p.gear)||!p.gear.includes(p.weapon)||!p.gear.every(k=>Object.hasOwn(WEAPONS,k)))return null;
  if(!['blade','guard'].every(k=>validSkill(p.skills?.[k])))return null;
 const attributes=p.attributes===undefined&&v.version<5?baselineAttributes():p.attributes;
 const classId=p.classId??(v.version<5?'veteran':null);
 if(!validAttributes(attributes)||(classId!=='veteran'&&!validCreation(classId,attributes)))return null;
 const newSkills=Object.keys(STARTER_SKILLS()).filter(k=>k!=='blade'&&k!=='guard');
 if(newSkills.some(k=>p.skills[k]!==undefined&&!validSkill(p.skills[k])))return null;
 if(p.arrows!==undefined&&(!Number.isSafeInteger(p.arrows)||p.arrows<0))return null;
 if(p.lockpicks!==undefined&&(!Number.isSafeInteger(p.lockpicks)||p.lockpicks<0))return null;
 const lockWork=readLockWork(v.lockWork,Object.values(ZONES).flatMap(z=>z.things));
 if(!lockWork)return null;
 if(p.magicka!==undefined&&(!Number.isFinite(p.magicka)||p.magicka<0||p.magicka>MAX_MAGICKA))return null;
 if(p.spell!==undefined&&!Object.hasOwn(SPELLS,p.spell))return null;
 const skills=Object.fromEntries(Object.entries(STARTER_SKILLS()).map(([k,slot])=>[k,p.skills[k]??slot]));
  const legacyCount=old?2:v.version===2?4:v.version===3?6:LEGACY_ENEMY_IDS.length;
  if(v.version<5&&(v.enemies.length!==legacyCount||v.enemies.some((e,i)=>e?.id!==LEGACY_ENEMY_IDS[i])))return null;
  const roster=new Map(ENEMIES.map(e=>[e.id,e])),stored=new Map();
  for(const e of v.enemies){
   const def=roster.get(e?.id);
   if(!def||stored.has(e.id)||e.type!==def.type||e.zone!==def.zone||
      !['x','y','z','hp','step','timer','hit','navTimer','alert','patrolIndex'].every(k=>Number.isFinite(e[k]))||
      !Array.isArray(e.nav)||!Array.isArray(e.patrol))return null;
   stored.set(e.id,e);
  }
  if(v.version===5&&LEGACY_ENEMY_IDS.some(id=>!stored.has(id)))return null;
  if(!old&&(!Number.isInteger(v.side)||v.side<0||v.side>3||!['main','side','border','courier','inn','quarry','waterline'].includes(v.tracking)||!v.discovered.sump||!Array.isArray(p.armorOwned)||!p.armorOwned.includes(p.armor)||!p.armorOwned.every(x=>Object.hasOwn(ARMOR,x))||!Number.isInteger(p.salvage)||p.salvage<0))return null;
  if(!legacyTown&&(!v.jobs||!Number.isInteger(v.jobs.border)||v.jobs.border<0||v.jobs.border>3||!Number.isInteger(v.jobs.courier)||v.jobs.courier<0||v.jobs.courier>2||LEGACY_FRONTIER.some(id=>!v.discovered[id])))return null;
  if(v.innJob!==undefined&&(!Number.isInteger(v.innJob)||v.innJob<0||v.innJob>3))return null;
  if(v.quarryJob!==undefined&&(!Number.isInteger(v.quarryJob)||v.quarryJob<0||v.quarryJob>3||
     (v.quarryJob>=2&&!v.taken.quarrySurvey)||(v.quarryJob===1&&v.taken.quarrySurvey)))return null;
  if(v.tracking==='quarry'&&!v.quarryJob)return null;
  const flow=v.flow??null, herbs=Object.fromEntries(Object.keys(HERBS).map(k=>[k,p.herbs?.[k]??0]));
  if(flow!==null&&(!Object.hasOwn(FLOW_ENDINGS,flow)||flow==='shared'&&!v.taken.reliefSpindle))return null;
  if((v.tracking==='waterline'&&!v.taken.waterlineBrief)||(v.taken.waterlineReward&&!flow))return null;
  if([...Object.values(herbs),p.focusDraughts??0,p.trailTeas??0].some(n=>!Number.isSafeInteger(n)||n<0))return null;
  const sneakPassed=v.sneakPassed??[];
  if(!Array.isArray(sneakPassed)||new Set(sneakPassed).size!==sneakPassed.length||sneakPassed.some(id=>!roster.has(id)))return null;
  return {...v,version:5,flow,sneakPassed,sneakStatus:'clear',sneakProgress:{},innJob:v.innJob??0,quarryJob:v.quarryJob??0,lockWork,inspectedLock:null,side:old?0:v.side,jobs:legacyTown?{border:0,courier:0}:v.jobs,tracking:old?'main':v.tracking,dialogue:null,effect:null,rankNotice:null,
   enemies:ENEMIES.map(e=>stored.get(e.id)??freshEnemy(e)),
   discovered:Object.fromEntries(Object.keys(ZONES).map(id=>[id,v.discovered[id]??{}])),
   player:{...p,classId,attributes,herbs,focusDraughts:p.focusDraughts??0,trailTeas:p.trailTeas??0,...TRAVEL_GROUNDED,crouched:p.crouched===true,lastGround:null,jumpBase:0,travelMeters:Number.isFinite(p.travelMeters)&&p.travelMeters>=0&&p.travelMeters<12?p.travelMeters:0,skills,spell:p.spell??'ember',magicka:p.magicka??MAX_MAGICKA,magickaDelay:0,arrows:p.arrows??0,lockpicks:p.lockpicks??STARTER_LOCKPICKS,armor:old?'plain':p.armor,armorOwned:old?['plain']:p.armorOwned,salvage:old?0:p.salvage,vx:0,vz:0,strike:null,swing:0,cool:0,guard:false}};
 }catch{return null}
}
