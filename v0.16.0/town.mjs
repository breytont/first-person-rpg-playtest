import {chapterDialogue,chooseChapter,supportsGarden} from './waterline.mjs';
import {STORE,ARMOR,WEAPONS,ARROW_BUNDLE} from './world.mjs';
import {LOCKPICK_BUNDLE} from './locks.mjs';
import {MAX_MAGICKA} from './spells.mjs';

export const SIDE_TITLE='The missing ledger';
export const SIDE_HUD=['Speak to the quartermaster.','Recover the ledger from the cistern.','Bring the ledger to the quartermaster.','Ledger delivered.'];
export const SIDE_STEPS=[
 'Ask the quartermaster about work.',
 'Find the missing ledger in the flooded cistern. Go through the central arch in the undercroft, then find the cistern stair in the west alcove.',
 'Return the ledger to the quartermaster.',
 'Ledger returned. The quartermaster paid you 22 gold.'
];
export const BORDER_HUD=['Ask the steward about the barrow.','Recover the seal from the Roadside Barrow.','Return the seal to the steward.','Boundary seal returned.'];
export const BORDER_STEPS=[
 'The steward in the town square may have work.',
 'Take North Road from the town gate and follow the west fork. Find the boundary seal at the back of the Roadside Barrow.',
 'Bring the boundary seal to the steward in the town square.',
 'The steward paid you 30 gold for returning the boundary seal.'
];
export const COURIER_HUD=['Ask the courier about work.','Carry the dispatch to the keeper.','Dispatch delivered.'];
export const COURIER_STEPS=[
 'The courier near the south end of town has a dispatch for the waystation.',
 'Take the east fork of North Road to the waystation and give the dispatch to the keeper.',
 'The keeper received the dispatch and paid you 8 gold.'
];
export const INN_TITLE='A parcel for the inn';
export const INN_HUD=['Speak to the innkeeper.','Find the abandoned camp past the road fork.','Bring the parcel to the innkeeper.','You have a bed at the inn.'];
export const INN_STEPS=[
 'The innkeeper may have work.',
 'At the North Road fork, follow the rough stone cairns straight north, just right of the standing rock. Look for a striped lean-to at the camp.',
 'Return the wrapped parcel to the innkeeper in Crossroads Town.',
 'The innkeeper paid 12 gold and offered you a room whenever you need it.'
];
export const QUARRY_TITLE='The quarry survey';
export const QUARRY_REWARD=26;
export const QUARRY_DIRECTIONS='Follow the cairns past the striped camp on North Road. At Windbreak Ridge, go to the broken watch arch. From the arch, follow the west cairns around the end of the stone shelf and look for the lantern at the quarry gate. Inside, the east lane follows the timber screen to the survey bench without crossing the haul lane.';
export const QUARRY_HUD=['Ask the steward about the quarry.','Find the survey bench in Windbreak Quarry.','Return the survey to the steward.','Quarry survey returned.'];
export const QUARRY_STEPS=[
 'The steward is looking for the old quarry survey.',
 'Recover the survey at the far workbench. The east footway along the timber screen is the quieter approach.',
 'Bring the quarry survey to the steward in Crossroads Town.',
 'The steward paid 26 gold for returning the quarry survey.'
];
const merchants={
 reedBrewer:{place:'reedbank',stock:['tonic'],buys:false,label:'Reedbank brewer'},
 quartermaster:{place:'hub',stock:['tonic','reinforced','hide-vest','hunting-bow','arrows','lockpick'],buys:true,label:'Quartermaster'},
 provisioner:{place:'town',stock:['tonic','hide-vest','arrows','lockpick'],buys:false,label:'Provisioner'},
 smith:{place:'town',stock:['reinforced','boar-spear','iron-hauberk'],buys:true,label:'Smith'}
};
export function shop(s){
 if(!Object.hasOwn(merchants,s.dialogue))return null;
 const m=merchants[s.dialogue];return s.zone===m.place?m:null;
}
export function shopStock(s){return STORE.filter(o=>shop(s)?.stock.includes(o.id)).map(o=>s.dialogue==='reedBrewer'&&o.id==='tonic'&&supportsGarden(s.flow)?{...o,price:4}:o);}
const residents={
 'arrival-guide':['Arrival guide','Walk with WASD and look with the mouse. E speaks to people or opens doors you face. Try the practice marshal on the left or the low wall on the right. The gate straight ahead is open whenever you’re ready.'],
 'arrival-trainer':['Practice marshal','Face the post beside me. Click or press Enter to use what you have readied, and hold G to guard with a melee weapon. Open Magic with M and choose a spell to ready it. R switches between spell and weapon. Try your timing here; there’s no danger and no requirement to finish.'],
 'arrival-runner':['Route runner','Hold Shift while moving forward to sprint. Press Space to jump the low wall, or just go around it. Sprinting and jumping spend stamina; slow down and let it recover. The gate straight ahead opens into Crossroads Town.'],

 'north-guard':['Gate guard','West is the barrow; east is the waystation. The cairns past the camp go to Windbreak Ridge. If you need work first, ask the steward back in the square.'],
 'square-guard':['Watch guard','Ask the steward on the west side of the square about the barrow. For a bed or other work, look for the hanging inn sign on the east side.'],
 'resident-gardener':['Gardener','The smith here on the west side has a free starter bow and a lockbox you can practice on. Across the road, the provisioner sells tonics, arrows and lockpicks.'],
 'resident-traveler':['Traveler','The stall ahead on the right is the provisioner. The Wayfarer Inn is also on the right, further up the street. Take a room there or ask the steward in the square about work.']
};
export function dialogue(s,npc){
 const chapter=chapterDialogue(s,npc);if(chapter)return chapter;
 if(npc==='innkeeper'){
  const i=s.innJob??0,lines=[
   'One of my suppliers never made it past the fork. Follow the little cairns north past the sign, right of the standing rock. Look for a striped lean-to and bring back anything with my address.',
   'Skip both forks and follow the cairns north, keeping right of the standing rock. You’re looking for the striped lean-to.',
   'That wrapping looks familiar. Let me see the label.',
   'You can take the room in back any time. Put your boots by the hearth.'
  ];
  const choices=i===0?[['accept-inn','Ask about the missing parcel']]:i===2?[['claim-inn','Hand over the parcel']]:[];
  choices.push(['rest-inn',i===3?'Rest and save · Free':'Rent a room and save · 3 gold']);
  return {title:'Innkeeper',text:lines[i],choices};
 }
 if(npc==='keeper'){
  const lines=[
   'A relic was left in the north vault. Bring it back and I can pay you thirty-five gold.',
   'Go up the stairs, then take the door in the upper gallery. The north vault is beyond the undercroft entry hall.',
   'Look for the vault to the north. Mind the guardian, and search the old supply chest if your blade isn’t up to it.',
   'That’s the relic. Hand it over and the reward is yours.',
   'You’ve done the job. Rest here or see whether the quartermaster needs a hand.'
  ];
  const choices=s.quest===0?[['accept-main','Accept the relic contract']]:s.quest===3?[['claim-main','Hand over the relic']]:[];
  if(s.jobs.courier===1)choices.unshift(['deliver-dispatch','Deliver the courier’s dispatch']);
  return {title:'Keeper',text:lines[s.quest],choices};
 }
 if(npc==='steward'){
  const lines=[
   'The town seal is missing from the boundary stones. I think it was carried into the old barrow. Follow the west fork from the gate and bring it back.',
   'The old barrow is on the west fork of North Road. Look beyond the stone pillars.',
   'That’s the boundary seal. I can pay you thirty gold for bringing it back.',
   'The seal is back where it belongs. Thank you.'
  ];
  const q=s.quarryJob??0;
  const quarryLines=[
   'I could also use the survey from Windbreak Quarry. It was left on the work bench when the cutters pulled out.',
   QUARRY_DIRECTIONS,
   'You brought the quarry survey? Hand it over and I can pay you.',
   'The survey is back on file.'
  ];
  const choices=s.jobs.border===0?[['accept-border','Take the boundary seal job']]:s.jobs.border===2?[['claim-border','Return the boundary seal']]:[];
  if(q===0)choices.push(['accept-quarry','Take the quarry survey job']);
  if(q===2)choices.push(['claim-quarry','Return the quarry survey']);
  return {title:'Steward',text:lines[s.jobs.border]+' '+quarryLines[q]+' The new south gate leads to Reedbank, where the water steward also needs help.',choices};
 }
 if(npc==='hunter'){
  const lines=[
   'Could you take this dispatch to the waystation? It is the east fork on North Road. Hand it to the keeper, and tell them it’s from me.',
   'The keeper needs that dispatch. East fork, then the low stone building.',
   'The keeper sent word the dispatch arrived. Thanks for the legwork.'
  ];
  return {title:'Courier',text:lines[s.jobs.courier],choices:s.jobs.courier===0?[['accept-dispatch','Take the dispatch']]:[]};
 }
 if(npc==='quartermaster'){
  const lines=[
   'An inventory ledger went missing below. Take the west stair down past the undercroft’s central arch. Bring the ledger back and I’ll pay twenty-two gold.',
   'The cistern’s flooded. The dry ledges are longer, but you won’t be slowed by the water.',
   'That’s the ledger. I can pay you now.',
   'The accounts are square. I can still trade supplies, if you need them.'
  ];
  return {title:'Quartermaster',text:lines[s.side],choices:[...(s.side===0?[['accept-side','Take the ledger job']]:s.side===2?[['claim-side','Hand over the ledger']]:[]),['browse','Browse supplies']]};
 }
 if(npc==='provisioner'||npc==='smith')return {title:merchants[npc].label,text:npc==='smith'?'That little lockbox by my bench is yours to practice on. I also sell weapons and armor, and buy usable salvage.':'I keep tonics, arrows, and lockpicks for people headed out on the road. Stay on the path if you want to avoid the jackals.',choices:[...(npc==='smith'&&!s.taken.bowLoan?[['borrow-bow','Ask about a starter bow']]:[]),['browse','Browse supplies']]};
 if(Object.hasOwn(residents,npc)){const [title,text]=residents[npc];return {title,text,choices:[]};}
 return {title:'Conversation',text:'',choices:[]};
}
export function choose(s,npc,action){
 const chapter=chooseChapter(s,npc,action);if(chapter)return chapter;
 if(s.dialogue!==npc)return null;
 if(npc==='innkeeper'&&s.zone==='inn'){
  if(action==='accept-inn'&&!s.innJob){
   s.innJob=s.taken.campParcel?2:1;s.tracking='inn';
   return {message:s.innJob===2?'You already found the parcel.':'Job accepted. Follow the cairns past the road fork.',event:'save'};
  }
  if(action==='claim-inn'&&s.innJob===2){
   s.innJob=3;s.player.gold+=12;
   return {message:'Parcel returned. Earned 12 gold and a free room whenever you need it.',event:'win'};
  }
  if(action==='rest-inn'){
   const p=s.player,price=s.innJob===3?0:3;
   if(p.gold<price)return {message:'A room costs 3 gold.',event:''};
   if(p.hp===100&&p.stamina===100&&p.magicka===MAX_MAGICKA&&price)return {message:'You’re already rested. Keep your gold.',event:''};
   p.gold-=price;p.hp=100;p.stamina=100;p.magicka=MAX_MAGICKA;
   return {message:'Rested at the inn. Progress saved.',event:'save'};
  }
 }
 if(s.zone==='town'&&npc==='smith'&&action==='borrow-bow'&&!s.taken.bowLoan){
  const p=s.player,has=p.gear.includes('hunting-bow');
  s.taken.bowLoan=true;if(!has)p.gear.push('hunting-bow');p.arrows+=ARROW_BUNDLE;
  return {message:has?'The smith set aside 12 arrows for you.':'The smith gave you a hunting bow and 12 arrows. Equip it from your pack.',event:'save'};
 }
 if(action==='browse'&&shop(s))return {trade:true};
 if(s.zone==='town'&&npc==='steward'&&action==='accept-border'&&s.jobs.border===0){
  s.jobs.border=s.taken.seal?2:1;s.tracking='border';return {message:s.jobs.border===2?'You already have the boundary seal.':'Job accepted. Follow the west fork to the barrow.',event:'save'};
 }
 if(s.zone==='town'&&npc==='steward'&&action==='claim-border'&&s.jobs.border===2){
  s.jobs.border=3;s.player.gold+=30;return {message:'Boundary seal returned. Earned 30 gold.',event:'win'};
 }
 if(s.zone==='town'&&npc==='steward'&&action==='accept-quarry'&&!s.quarryJob){
  s.quarryJob=s.taken.quarrySurvey?2:1;s.tracking='quarry';
  return {message:s.quarryJob===2?'You already found the quarry survey.':'Survey job accepted. Landmark directions added to the journal (J).',event:'save'};
 }
 if(s.zone==='town'&&npc==='steward'&&action==='claim-quarry'&&s.quarryJob===2&&s.taken.quarrySurvey){
  s.quarryJob=3;s.player.gold+=QUARRY_REWARD;
  return {message:'Quarry survey returned. Earned '+QUARRY_REWARD+' gold.',event:'win'};
 }
 if(s.zone==='town'&&npc==='hunter'&&action==='accept-dispatch'&&s.jobs.courier===0){
  s.jobs.courier=1;s.tracking='courier';return {message:'Dispatch received. Take the east fork to the waystation.',event:'save'};
 }
 if(s.zone!=='hub')return null;
 if(npc==='keeper'&&action==='deliver-dispatch'&&s.jobs.courier===1){
  s.jobs.courier=2;s.player.gold+=8;if(s.tracking==='courier')s.tracking='main';return {message:'Dispatch delivered. Earned 8 gold.',event:'win'};
 }
 if(npc==='keeper'&&action==='accept-main'&&s.quest===0){
  s.quest=1;s.tracking='main';return {message:'Contract accepted. The undercroft entrance is upstairs.',event:'save'};
 }
 if(npc==='keeper'&&action==='claim-main'&&s.quest===3){
  s.quest=4;s.player.gold+=35;if(s.side===1||s.side===2)s.tracking='side';
  return {message:'Relic delivered. Earned 35 gold.',event:'win'};
 }
 if(npc==='quartermaster'&&action==='accept-side'&&s.side===0){
  s.side=s.taken.ledger?2:1;if(s.quest===0||s.quest===4)s.tracking='side';
  return {message:s.side===2?'You already found the ledger.':'Job accepted. Pass through the central arch, then find the stair in the west alcove.',event:'save'};
 }
 if(npc==='quartermaster'&&action==='claim-side'&&s.side===2){
  s.side=3;s.player.gold+=22;return {message:'Ledger delivered. Earned 22 gold.',event:'win'};
 }
 return null;
}
export function buy(s,id,priceOverride){
 const p=s.player,item=shopStock(s).find(o=>o.id===id);
 if(!item)return null;
 const price=priceOverride??item.price;
 if(!Number.isSafeInteger(price)||price<1||price>item.price||p.gold<price)return null;
 const collection=Object.hasOwn(ARMOR,id)?p.armorOwned:Object.hasOwn(WEAPONS,id)?p.gear:null;
 if(!['tonic','arrows','lockpick'].includes(id)&&(!collection||collection.includes(id)))return null;
 p.gold-=price;
 if(id==='tonic')p.tonics++;else if(id==='arrows')p.arrows+=ARROW_BUNDLE;else if(id==='lockpick')p.lockpicks+=LOCKPICK_BUNDLE;else collection.push(id);
 return 'Bought '+item.label.toLowerCase()+' for '+price+' gold.';
}
export function sellScrap(s){
 if(!shop(s)?.buys||!s.player.salvage)return null;
 s.player.salvage--;s.player.gold+=5;return 'Sold one piece of salvage for 5 gold.';
}
export function useArmor(s,id){
 if(!Object.hasOwn(ARMOR,id)||!s.player.armorOwned.includes(id))return false;
 s.player.armor=id;return true;
}
