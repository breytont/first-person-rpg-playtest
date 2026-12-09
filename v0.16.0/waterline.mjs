// A standalone chapter. The settlement, local roles and dialogue are playtest
// content; the rest of the world does not rely on their lore or names.
const wall=(id,x0,x1,z0,z1,y1,kind='stone')=>({id,x0,x1,z0,z1,y0:0,y1,kind});
const thing=(id,kind,x,z,label,extra={})=>({id,kind,x,y:0,z,label,...extra});
const gate=(id,x,z,label,gate='quarry-arch')=>thing(id,'portal',x,z,label,{gate});
const person=(id,x,z,label,role,spriteId)=>thing(id,'resident',x,z,'Speak to '+label,{role,spriteId});
const prop=(kind,x,z)=>({kind,x,y:0,z});
const herb=(id,key,x,z)=>thing(id,'herb',x,z,'Gather '+HERBS[key].label.toLowerCase(),{herb:key});
const can=(x0,x1,z0,z1)=>({x0,x1,z0,z1});
export const WATERLINE_TITLE='The Waterline';
export const WATERLINE_DIRECTIONS='Take the south gate from Crossroads Town to Reedbank. Follow the tall poles north across the Reed Flats to the old sluice. Read the gauge by the first crossing, then find the wheel at the far end. The western maintenance recess may have a way to save both branches.';
export const FLOW_ENDINGS=Object.freeze({
 garden:{label:'Restore the gardens',result:'The garden channel is flowing. Fresh riverleaf grows in the beds, and the brewer sells cheaper healing tonics. The mill cut remains shut.'},
 mill:{label:'Restart the mill',result:'The mill is running. The sluice channel is dry and the mill cut is open to North Road.'},
 shared:{label:'Open both channels',result:'The repaired splitter feeds both branches. Reedbank has fresh herbs, cheaper tonics, a dry sluice channel, and the North Road shortcut.'}
});
export const supportsGarden=flow=>flow==='garden'||flow==='shared';
export const supportsMill=flow=>flow==='mill'||flow==='shared';
export const HERBS=Object.freeze({
 riverleaf:{label:'Riverleaf',desc:'A broad wetland leaf used in healing and stamina brews.'},
 glasscap:{label:'Glasscap',desc:'A pale fungus from shaded stone. Used in magicka draughts.'},
 bitterroot:{label:'Bitterroot',desc:'A hardy root that grows in exposed soil and steadies a brew.'}
});
export const RECIPES=Object.freeze({
 tonic:{label:'Healing tonic',requires:{riverleaf:1,bitterroot:1},key:'tonics',desc:'Restore up to 42 health.'},
 focus:{label:'Focus draught',requires:{glasscap:1,riverleaf:1},key:'focusDraughts',desc:'Restore up to 38 magicka.'},
 trail:{label:'Trail tea',requires:{bitterroot:1,glasscap:1},key:'trailTeas',desc:'Restore up to 40 stamina.'}
});
export function brewYield(player,id){return id==='tonic'&&player.skills.alchemy.rank>=4?2:1;}
export function brewPotency(player,id){return (id==='focus'?38:40)+Math.min(28,(player.skills.alchemy.rank-1)*4);}
const bankCanal=can(-8.90,-4.86,-7.60,-2.86);
const flatsPools=[can(-4.07,3.57,-8.43,-3.40),can(-3.44,3.42,-2.75,3.52),can(7.35,11.93,-3.36,3.68)];
const sluiceCanal=can(2.65,7.45,-7.11,3.81);
export const chapterWater=(zone,flow)=>zone==='reedbank'?(supportsGarden(flow)?[bankCanal]:[]):
 zone==='flats'?flatsPools:zone==='sluice'&&!supportsMill(flow)?[sluiceCanal]:[];

export const CHAPTER_AREAS={
 reedbank:{name:'Reedbank',bounds:can(-12.10,12.10,-10.15,10.15),
 walls:[
  wall('reed-gate-west',-9.8,-1.14,9.30,9.67,1.40),
  wall('reed-gate-east',1.14,9.8,9.30,9.67,1.40),
  wall('reed-west-house',-7.98,-4.91,4.59,7.33,2.53,'house'),
  wall('reed-brewer-house',5.92,9.56,2.79,6.91,2.62,'house'),
  wall('reed-mill-house',6.53,10.18,-4.95,-1.65,3.02,'mill'),
  wall('reed-shed',-11.32,-8.76,-.64,2.44,2.18,'house'),
  wall('reed-counter',3.47,5.10,1.42,1.91,.86,'bench'),
  wall('reed-well',-3.40,-2.51,-2.92,-2.02,.64,'stone'),
  wall('reed-bank-fence',-10.46,-3.96,-8.33,-8.06,.87,'screen'),
  wall('reed-outer-ridge',10.5,11.90,-8.3,2.42,1.38,'rock')
 ],
 scenery:[prop('cart',-3.7,6.47),prop('lantern',1.51,8.82),prop('lantern',-1.52,8.82),
  prop('barrel',5.10,2.21),prop('planter',-5.9,-2.21),prop('planter',-6.81,-2.18),prop('planter',-7.82,-2.21),
  prop('lantern',2.3,-4.97),prop('lantern',-.98,-7.86),prop('rubble',10.66,5.91),prop('sack',7.86,-1.34)],
 things:[
  gate('reedTown',0,9.49,'Return to Crossroads Town'),
  gate('reedFlats',0,-8.85,'Cross into the Reed Flats','trail'),
  gate('reedMillCut',8.66,-6.75,'Take the mill cut to North Road','lift-grate'),
  person('reedSpeaker',-1.45,4.5,'the water steward','quest','steward'),
  person('reedBrewer',4.15,3.07,'the brewer','merchant','provisioner'),
  person('reedGardener',-5.43,-.16,'the gardener','civilian','resident-gardener'),
  person('reedMiller',5.81,-2.11,'the miller','merchant','smith'),
  person('reedFerry',-3.46,-5.87,'the pole keeper','guard','hunter'),
  thing('reedBench','marker',3.28,2.12,'Use the brewing bench'),
  herb('reedLeaf','riverleaf',-4.48,-4.23),herb('reedRoot','bitterroot',3.63,5.20),
  {...herb('reedRenewalA','riverleaf',-6.18,-3.88),gardenOnly:true},
  {...herb('reedRenewalB','riverleaf',-7.71,-5.46),gardenOnly:true}
 ]},
 flats:{name:'Reed Flats',bounds:can(-12.2,12.2,-12.45,10.1),
 walls:[
  wall('flats-stone-south',-6.68,-5.48,3.72,6.88,1.40,'rock'),
  wall('flats-middle-reeds',-3.86,-2.88,-1.40,2.21,1.40,'screen'),
  wall('flats-spur',3.51,4.71,-5.50,-2.85,1.28,'rock'),
  wall('flats-bank-north',-6.60,-4.58,-9.65,-8.29,1.72,'rock'),
  wall('flats-waypost',1.75,3.91,-11.62,-10.89,2.30,'stone'),
  wall('flats-outer-cairn',8.64,9.88,-9.69,-6.47,1.55,'rock'),
  wall('flats-low-ledge',-9.19,-6.70,-5.67,-4.89,.59,'ledge'),
  wall('flats-bank-east',9.92,12.16,5.29,7.66,1.82,'rock')
 ],
 scenery:[prop('cairn',1.71,7.06),prop('cairn',4.08,4.06),prop('lantern',5.31,.58),prop('lantern',5.62,-4.58),
  prop('cairn',4.39,-7.81),prop('banner',1.11,-10.4),prop('cart',-7.93,-1.55),prop('rubble',-9.14,-8.34)],
 things:[
  gate('flatsReed',0,9.10,'Return to Reedbank','trail'),
  gate('flatsSluice',0,-11.62,'Enter the Sluiceworks','lift-arch'),
  thing('flatsPost','marker',2.18,6.24,'Read the old crossing post'),
  herb('flatsLeafA','riverleaf',4.33,5.32),herb('flatsLeafB','riverleaf',5.91,-2.56),
  herb('flatsRootA','bitterroot',5.76,-6.08),herb('flatsRootB','bitterroot',-7.76,2.85),
  herb('flatsCap','glasscap',-6.25,-7.35),
  thing('flatsLostCache','chest',-8.96,-6.10,'Inspect the stranded cargo', {lock:{difficulty:3,loot:{gold:19,arrows:8,lockpicks:2}}})
 ]},
 sluice:{name:'Old Sluiceworks',bounds:can(-8.75,8.75,-9.83,8.47),
 walls:[
  wall('sluice-west-rim',-8.72,-8.36,-9.47,8.22,3.20,'rock'),
  wall('sluice-east-rim',8.36,8.72,-9.47,8.22,3.20,'rock'),
  wall('sluice-rear-rim',-8.36,8.36,-9.71,-9.47,3.30,'stone'),
  wall('sluice-entry-bank',-8.36,8.36,8.22,8.45,3.30,'stone'),
  wall('sluice-divide',-3.52,2.45,-1.12,-.14,2.77,'stone'),
  wall('sluice-channel-pier',5.48,7.16,-2.62,-1.83,3.31,'stone'),
  wall('sluice-side-recess',-5.62,-4.83,-7.33,-5.94,2.80,'stone'),
  wall('sluice-west-crates',-7.18,-5.75,1.77,2.89,1.29,'screen'),
  wall('sluice-wheel-footing',-1.49,1.52,-9.34,-8.89,.58,'stone')
 ],
 scenery:[prop('lantern',-1.30,6.83),prop('lantern',-4.51,1.10),prop('lantern',3.48,1.65),
  prop('lantern',-7.01,-6.24),prop('lantern',2.82,-7.43),prop('barrel',-6.30,3.95),prop('sack',-6.12,3.58),
  prop('hoist',-2.91,-5.32),prop('rubble',7.52,5.35),prop('rubble',6.33,-6.41)],
 things:[
  gate('sluiceFlats',0,7.99,'Return to the Reed Flats','lift-arch'),
  thing('flowGauge','marker',-.91,5.05,'Read the sluice gauge'),
  thing('reliefSpindle','ledger',-6.76,-7.13,'Recover the spare splitter spindle'),
  thing('flowWheel','engineer',0,-8.19,'Set the water distribution wheel'),
  thing('sluiceCache','chest',6.56,-7.71,'Inspect the valve keeper’s chest',{lock:{difficulty:4,loot:{gold:34,tonics:2,salvage:2}}}),
  herb('sluiceCapA','glasscap',-7.6,.21),herb('sluiceCapB','glasscap',5.89,4.42),
  herb('sluiceLeaf','riverleaf',6.65,4.57),herb('sluiceRoot','bitterroot',-3.29,-7.32)
 ]}
};
export const CHAPTER_TRAVEL={
 townReed:{zone:'reedbank',x:0,z:8.21,yaw:0,message:'Reedbank. Speak to the water steward ahead and left.'},
 reedTown:{zone:'town',x:2.31,z:5.35,yaw:0,message:'Crossroads Town, near the south gate.'},
 reedFlats:{zone:'flats',x:0,z:7.8,yaw:0,message:'Reed Flats. The lantern posts mark higher ground toward the sluice.'},
 flatsReed:{zone:'reedbank',x:0,z:-7.34,yaw:Math.PI,message:'Reedbank. Follow the road south to the square.'},
 flatsSluice:{zone:'sluice',x:0,z:6.55,yaw:0,message:'Old Sluiceworks. The gauge by the first crossing explains the fault.'},
 sluiceFlats:{zone:'flats',x:0,z:-10.32,yaw:Math.PI,message:'Reed Flats. Follow the poles south to Reedbank.'},
 reedMillCut:{zone:'road',x:-4.90,z:5.13,yaw:Math.PI,message:'North Road. The open mill cut is just behind you.'},
 roadReedCut:{zone:'reedbank',x:8.11,z:-6.1,yaw:-2.1,message:'Reedbank, by the working mill.'}
};
export const CHAPTER_FOES=[
 {id:'flats-bank-jackal',zone:'flats',type:'jackal',x:-5.13,z:.65,patrol:[[-5.13,.65],[-6.12,-1.62],[-5.39,-2.17]]},
 {id:'flats-pool-moth',zone:'flats',type:'moth',x:-.36,z:-5.34,patrol:[[-.36,-5.34],[-1.65,-6.02],[.64,-6.45]]},
 {id:'flats-east-jackal',zone:'flats',type:'jackal',x:8.18,z:-5.45,patrol:[[8.18,-5.45],[8.84,-4.15],[8.04,-3.99]]},
 {id:'sluice-west-guardian',zone:'sluice',type:'brute',x:-5.19,z:-2.37,patrol:[[-5.19,-2.37],[-4.45,-2.89],[-4.93,-4.13]]},
 {id:'sluice-east-crawler',zone:'sluice',type:'crawler',x:3.39,z:1.04,patrol:[[3.39,1.04],[3.05,.22],[3.39,-.83]]},
 {id:'sluice-rear-husk',zone:'sluice',type:'husk',x:-2.92,z:-5.54,patrol:[[-2.92,-5.54],[-2.28,-6.35],[-3.53,-6.65]]}
];
export function waterlineText(s){
 if(!s.taken.waterlineBrief)return 'From Crossroads, take the south gate to Reedbank and ask the water steward about work.';
 if(s.taken.waterlineReward)return FLOW_ENDINGS[s.flow].result;
 if(s.flow)return 'Return to the Reedbank water steward with news of the restored channels.';
 if(s.taken.flowGauge)return s.taken.reliefSpindle?'Set the far wheel. With the spare spindle, both channels can run.':'Set the far wheel, or find the spare spindle in the western maintenance recess to run both channels.';
 return 'Cross the Reed Flats and read the gauge at the Old Sluiceworks.';
}
const outcome=s=>s.flow?FLOW_ENDINGS[s.flow].result:null;
export function chapterDialogue(s,id){
 if(id==='reedSpeaker')return {title:'Water steward',text:outcome(s)??'The gardens and mill draw from the same sluice. Neither gets enough water now. Read the gauge and decide which channel to restore. If you can repair the splitter, both might run.',choices:s.flow&&!s.taken.waterlineReward?[['waterline-reward','Report the restored flow']]:!s.taken.waterlineBrief?[['waterline-accept','Investigate the old sluice']]:[]};
 if(id==='reedBrewer')return {title:'Reedbank brewer',text:supportsGarden(s.flow)?'The beds have water again. Healing tonics are four gold here. You can also brew your own at the bench.':'Riverleaf and bitterroot make a healing tonic. Look for glasscap along shaded rock if you need a magicka draught or trail tea.',choices:[['chapter-trade','Browse remedies'],['chapter-craft','Use the brewing bench']]};
 if(id==='reedGardener')return {title:'Reedbank gardener',text:supportsGarden(s.flow)?'The beds are drinking again. Take what you need from the wild leaf patches.':'The beds are dry. If you find a spare splitter spindle, don’t let anyone talk you into choosing one branch before you look.',choices:[]};
 if(id==='reedMiller')return {title:'Reedbank miller',text:supportsMill(s.flow)?'The wheel turns. The track behind the mill now leads straight back to North Road.':'The mill needs its own feed before it can run. Open that branch and I can clear the cut to North Road.',choices:[]};
 if(id==='reedFerry')return {title:'Pole keeper',text:'Follow the taller lantern poles to the east. The flats look solid until you step off the gravel. The short western bank has cargo left behind, if you can get past the wildlife.',choices:[]};
 if(id==='flowWheel')return {title:'Distribution wheel',text:outcome(s)??(s.taken.reliefSpindle?'The spare spindle fits the splitter. You can run one branch, or fit it and give both branches water. This choice sets the flow for this expedition.':'The worn splitter can feed only one branch. A maintenance tag says the spare is in the western recess. This choice sets the flow for this expedition.'),choices:s.flow?[]:[['flow-garden','Send water to the gardens'],['flow-mill','Send water to the mill'],...(s.taken.reliefSpindle?[['flow-shared','Fit the spindle and open both channels']]:[])]};
 return null;
}
export function chooseChapter(s,id,action){
 if(s.zone!==(id==='flowWheel'?'sluice':'reedbank'))return null;
 if(!chapterDialogue(s,id)?.choices.some(row=>row[0]===action))return null;
 if(action==='chapter-craft')return {open:'craft'};
 if(action==='chapter-trade')return {open:'trade'};
 if(action==='waterline-accept'){s.taken.waterlineBrief=true;s.tracking='waterline';return {message:'The Waterline started. Route notes added to your journal.',event:'save'};}
 if(action==='waterline-reward'){
  s.taken.waterlineReward=true;s.player.gold+=s.flow==='shared'?48:32;
  return {message:'Reedbank pays '+(s.flow==='shared'?48:32)+' gold. '+FLOW_ENDINGS[s.flow].result,event:'win'};
 }
 if(action.startsWith('flow-')){
  s.taken.waterlineBrief=true;s.taken.flowGauge=true;s.flow=action.slice(5);s.tracking='waterline';
  return {message:FLOW_ENDINGS[s.flow].result,event:'save'};
 }
 return null;
}
