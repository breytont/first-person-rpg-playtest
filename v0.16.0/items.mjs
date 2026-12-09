import {HERBS} from './waterline.mjs';
import {WEAPONS,ARMOR,STORE} from './world.mjs';

export const CATEGORY_LIST=Object.freeze([
 ['all','All'],['weapon','Weapons'],['apparel','Apparel'],
 ['potion','Potions'],['quest','Quest'],['misc','Misc']
]);
const keyNames=Object.fromEntries(CATEGORY_LIST);
function spec(id,label,category,desc,stats=[]){
 return Object.freeze({id,label,category,categoryLabel:keyNames[category],desc,stats,art:id+'.svg'});
}
export const ITEMS=Object.freeze({
 ...Object.fromEntries(Object.entries(WEAPONS).map(([id,w])=>[id,spec(id,w.label,'weapon',w.desc,[
  ['Damage',w.damage],['Stamina',w.cost],[w.ranged?'Range':'Reach',w.reach.toFixed(2)],['Recovery',w.delay.toFixed(2)+' s']
 ])])),
 ...Object.fromEntries(Object.entries(ARMOR).map(([id,a])=>[id,spec(id,a.label,'apparel',a.desc,[['Damage reduction',Math.round(a.reduction*100)+'%'],...(a.recovery?[['Stamina recovery',Math.round(a.recovery*100)+'% of normal']]:[])])])),
 ...Object.fromEntries(Object.entries(HERBS).map(([k,h])=>[k,spec(k,h.label,'misc',h.desc)])),
 focus:spec('focus','Focus draught','potion','A cool glasscap infusion.',[['Restores','Up to 38 magicka']]),
 trail:spec('trail','Trail tea','potion','Bitter tea brewed for long climbs.',[['Restores','Up to 40 stamina']]),
 lockpick:spec('lockpick','Lockpicks','misc','Single-use picks for optional treasure locks. Inspect a lockbox to see how many picks your Security rank requires.'),
 arrows:spec('arrows','Arrows','misc','Fletched shafts used by the hunting bow. The provisioner and quartermaster sell bundles.'),
 tonic:spec('tonic','Healing tonic','potion',STORE.find(i=>i.id==='tonic').desc,[['Restores','Up to 42 health']]),
 relic:spec('relic','Keeper’s relic','quest','Recovered from the north vault. Return it to the keeper.'),
 ledger:spec('ledger','Quartermaster’s ledger','quest','A water-stained inventory ledger. Return it to the quartermaster.'),
 'quarry-survey':spec('quarry-survey','Quarry survey','quest','A rolled survey from Windbreak Quarry, with the old cuts marked in ink. Return it to the steward.'),
 seal:spec('seal','Boundary seal','quest','A worn bronze seal from the Roadside Barrow. Return it to the steward.'),
 dispatch:spec('dispatch','Courier’s dispatch','quest','A sealed letter for the waystation keeper.'),
 parcel:spec('parcel','Wayfarer parcel','quest','A wrapped parcel recovered from the North Road camp. Return it to the innkeeper.'),
 gold:spec('gold','Gold','misc','Spend gold on supplies and equipment in town or at the waystation.'),
 salvage:spec('salvage','Salvage','misc','Pieces of usable material. The quartermaster pays 5 gold apiece.')
});
export const asset=(file)=>new URL('./assets/items/'+file,import.meta.url).href;
export function ownedItems(s){
 const p=s.player,has={};
 for(const id of new Set(p.gear))if(Object.hasOwn(WEAPONS,id))has[id]=1;
 for(const id of new Set(p.armorOwned))if(Object.hasOwn(ARMOR,id))has[id]=1;
 if(p.lockpicks>0)has.lockpick=p.lockpicks;
 if(p.arrows>0)has.arrows=p.arrows;
 if(p.tonics>0)has.tonic=p.tonics;
 if(p.focusDraughts>0)has.focus=p.focusDraughts;
 if(p.trailTeas>0)has.trail=p.trailTeas;
 for(const key of Object.keys(HERBS))if(p.herbs?.[key]>0)has[key]=p.herbs[key];
 if(s.taken.relic&&s.quest<4)has.relic=1;
 if(s.taken.ledger&&s.side<3)has.ledger=1;
 if(s.taken.quarrySurvey&&s.quarryJob!==3)has['quarry-survey']=1;
 if(s.taken.seal&&s.jobs.border<3)has.seal=1;
 if(s.taken.campParcel&&s.innJob!==3)has.parcel=1;
 if(s.jobs.courier===1)has.dispatch=1;
 if(p.gold>0)has.gold=p.gold;
 if(p.salvage>0)has.salvage=p.salvage;
 return Object.values(ITEMS).filter(i=>has[i.id]).map(i=>({
  ...i, count:has[i.id], equipped:p.weapon===i.id||p.armor===i.id
 }));
}
export function filterItems(items,category){
 return category==='all'?items:items.filter(i=>i.category===category);
}
export function selectItem(rows,selected){
 return rows.find(i=>i.id===selected)??rows.find(i=>i.equipped)??rows.at(0)??null;
}
