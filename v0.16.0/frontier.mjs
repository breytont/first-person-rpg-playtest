import {CHAPTER_TRAVEL} from './waterline.mjs';
const wall=(id,x0,x1,z0,z1,y1,kind='stone')=>({id,x0,x1,z0,z1,y0:0,y1,kind});
const actor=(id,label,role,x,z,extra={})=>({id,kind:'resident',label:'Speak to '+label,role,x,y:0,z,...extra});
const portal=(id,label,x,z,gate='arch')=>({id,kind:'portal',label,x,y:0,z,gate});
const prop=(kind,x,z,yaw=0)=>({kind,x,z,y:0,yaw});

export const FRONTIER={
 arrival:{name:'Arrival Court',walls:[
  wall('arrival-west',-6.34,-5.95,-7.16,6.83,2.10),
  wall('arrival-east',5.95,6.34,-7.16,6.83,2.10),
  wall('arrival-south',-6.34,6.34,6.52,6.87,2.10),
  wall('arrival-north-w',-6.34,-1.13,-7.15,-6.76,2.10),
  wall('arrival-north-e',1.13,6.34,-7.15,-6.76,2.10),
  wall('arrival-gear-bench',-5.43,-4.49,-.46,.95,.72,'bench'),
  wall('arrival-low-wall',2.56,5.32,.48,1.03,.54,'ledge'),
  wall('arrival-flowerbeds',4.86,5.54,-4.72,-2.91,.26,'stone'),
  wall('arrival-gear-rack',-5.45,-5.22,-3.94,-2.16,1.61,'bench')
 ],scenery:[
  prop('cart',-4.73,3.98,.25),prop('barrel',-5.24,5.04),prop('sack',-5.12,2.02,.84),
  prop('barrel',-4.95,-1.33),prop('sack',-4.73,-1.11,.58),
  prop('lantern',-1.63,5.32),prop('lantern',1.77,5.32),
  prop('planter',4.93,-2.88),prop('planter',5.22,-3.95),prop('planter',5.10,-4.65),
  prop('banner',-2.15,-6.56),prop('banner',2.15,-6.56),
  prop('lantern',-1.45,-5.89),prop('lantern',1.45,-5.89),
  prop('banner',-4.57,-2.84),prop('cairn',5.46,1.32)
 ],things:[
  actor('arrival-guide','the arrival guide','guard',1.11,3.62,{wander:[.64,.53,.80,1.1],stops:[3.8,2.0,.55]}),
  actor('arrival-trainer','the practice marshal','guard',-3.43,-.38,{wander:[.65,.55,2.66,1.05],stops:[2.0,3.2,3.1]}),
  actor('arrival-runner','the route runner','civilian',4.72,2.25,{wander:[.72,.61,1.95,1.18],stops:[2.7,1.6,1.8]}),
  {id:'practicePost',kind:'practice',x:-3.65,y:0,z:-2.70,label:'Examine the practice post'},
  portal('arrivalTown','Enter Crossroads Town',0,-6.91,'town-gate')
 ]},
 town:{name:'Crossroads Town',walls:[
  wall('west-house',-6.62,-4.15,-3.10,.92,2.54,'house'),
  wall('east-house',3.74,6.62,-5.10,-1.23,2.58,'house'),
  wall('south-house',4.74,6.62,3.72,6.66,2.53,'house'),
  wall('stall',2.80,4.11,.86,1.36,.89,'stall'),
  wall('smith-bench',-5.69,-4.15,3.29,3.88,1.02,'bench'),
  wall('town-wall-w',-6.75,-1.20,-7.06,-6.71,1.90,'stone'),
  wall('town-wall-e',1.20,6.75,-7.06,-6.71,1.90,'stone')
 ],things:[
  actor('steward','the steward','quest',-1.91,-1.84),
  actor('hunter','the courier','quest',-2.65,3.83),
  actor('provisioner','the provisioner','merchant',3.44,2.04),
  actor('smith','the smith','merchant',-4.96,2.73),
  actor('north-guard','the gate guard','guard',-1.78,-5.58,{wander:[.76,.52,.14,.99],stops:[4.4,2.7,.78]}),
  actor('square-guard','the watch guard','guard',2.54,-4.40,{wander:[.72,.57,1.85,1.05],stops:[2.6,3.9,3.55]}),
  actor('resident-gardener','the gardener','civilian',-5.49,1.85,{wander:[.49,.52,1.18,1.0],stops:[4.2,2.8,.9]}),
  actor('resident-traveler','the traveler','civilian',2.26,4.65,{wander:[1.08,.70,.64,1.14],stops:[3.3,2.1,4.25]}),
  {id:'practiceLockbox',kind:'chest',x:-4.00,y:0,z:4.48,label:'Inspect the smith’s practice lockbox',lock:{difficulty:1,loot:{gold:5,tonics:1}}},
  portal('townInn','Enter the Wayfarer Inn',5.17,-1.06,'inn-door'),
  portal('townRoad','Leave town for North Road',0,-7.03,'town-gate'),
  portal('townReed','Take the south gate to Reedbank',2.31,6.98,'quarry-arch'),
  {id:'reedTrailBoard',kind:'marker',x:1.53,y:0,z:6.54,label:'Read the south gate sign'}
 ]},
 road:{name:'North Road',walls:[
  wall('road-stone-w',-6.64,-5.86,1.06,2.01,1.13,'rock'),
  wall('road-stone-e',4.16,5.20,1.48,2.54,1.04,'rock'),
  wall('road-rock-n',-1.88,-.79,-6.60,-5.52,1.6,'rock'),
  wall('road-ridge',4.02,6.75,.30,1.31,.68,'ledge')
 ],things:[
  portal('roadTown','Return to Crossroads Town',0,6.92,'town-gate'),
  portal('roadReedCut','Take the mill cut to Reedbank',-4.92,6.53,'lift-grate'),
  portal('roadHub','Enter the Waystation',5.29,-3.72,'waystation-door'),
  portal('roadBarrow','Enter the Roadside Barrow',-5.25,-4.44,'barrow-door'),
  portal('roadRidge','Follow the trail to Windbreak Ridge',.35,-7.06,'trail'),
  {id:'forkSign',kind:'sign',x:0,y:0,z:-.1,label:'Read the road sign'},
  {id:'ridgeCache',kind:'chest',x:5.78,y:0,z:-.09,label:'Search the survey cache'},
  {id:'campParcel',kind:'parcel',x:3.19,y:0,z:-6.47,label:'Search the abandoned supply crate'},
  {id:'lockRoadCache',kind:'chest',x:2.94,y:0,z:-5.02,label:'Inspect the camp strongbox',lock:{difficulty:2,loot:{gold:8,lockpicks:2,arrows:6}}},
  {id:'roadSatchel',kind:'chest',x:-5.36,y:0,z:1.77,label:'Search the abandoned satchel'}
 ],scenery:[prop('cairn',.16,-4.51),prop('cairn',.58,-5.69),prop('cairn',-.22,-6.74)]},
 ridge:{name:'Windbreak Ridge',bounds:{x0:-9.85,x1:10.6,z0:-10.45,z1:7.68},walls:[
  wall('ridge-left-talus',-6.72,-4.61,2.71,5.91,1.39,'rock'),
  wall('ridge-fork-shelf',-1.62,.80,.53,2.38,1.19,'rock'),
  wall('ridge-low-rubble',-1.24,1.45,-2.18,-1.24,.57,'ledge'),
  wall('ridge-west-clump',-5.91,-4.49,-1.95,-.64,1.51,'rock'),
  wall('ridge-east-rock',4.85,6.72,-1.27,1.09,1.75,'rock'),
  wall('ridge-west-lip',-6.64,-5.81,-6.72,-3.20,1.36,'rock'),
  wall('ridge-watch-west',2.07,2.83,-5.41,-4.93,2.66,'stone'),
  wall('ridge-watch-east',4.66,5.38,-5.41,-4.93,1.73,'stone'),
  wall('ridge-watch-tail',5.02,6.36,-6.51,-6.03,.65,'stone'),
  wall('ridge-overlook-wall',-2.42,2.32,-7.17,-6.76,.53,'stone'),
  wall('ridge-contour-e',8.68,10.58,1.43,3.48,1.05,'rock'),
  wall('ridge-contour-w',-9.71,-8.24,-1.04,1.35,1.47,'rock'),
  wall('ridge-north-fall',-5.96,-4.01,-9.55,-7.61,1.14,'rock'),
  wall('ridge-quarry-wing-west',-9.18,-8.64,-8.60,-8.18,1.32,'stone'),
  wall('ridge-quarry-wing-east',-6.82,-6.14,-8.59,-8.14,1.44,'stone'),
  wall('ridge-east-overlook',7.16,10.58,-9.70,-9.15,.63,'stone')
 ],scenery:[
  prop('cairn',.68,5.23),prop('cairn',2.02,3.83),prop('cairn',2.78,1.94),prop('cairn',3.51,-.42),
  prop('cairn',3.73,-2.89),prop('banner',2.67,-4.71),
  prop('sack',4.35,-6.17),prop('barrel',5.72,-5.88),
  prop('cairn',6.47,-6.85),prop('cairn',8.01,-7.73),prop('banner',9.37,-8.86),
  prop('cairn',1.35,-6.48),prop('cairn',-.91,-6.42),prop('cairn',-3.15,-6.48),prop('cairn',-5.08,-6.50),
  prop('cairn',-5.16,-7.17),prop('cairn',-6.77,-7.17),prop('cairn',-7.36,-7.36),prop('lantern',-8.28,-8.05)
 ],things:[
  portal('ridgeRoad','Return to North Road',0,6.95,'trail'),
  portal('ridgeQuarry','Enter the old quarry',-7.72,-8.36,'quarry-arch'),
  portal('ridgeWorks','Enter the Liftworks shortcut',7.56,-7.52,'lift-grate'),
  {id:'ridgeMarker',kind:'marker',x:5.43,y:0,z:-5.73,label:'Read the old lookout marker'},
  {id:'ridgeWatchCache',kind:'chest',x:3.70,y:0,z:-6.22,label:'Search the lookout cache'},
  {id:'ridgeOverlook',kind:'marker',x:9.28,y:0,z:-8.46,label:'Look out over the valley'}
 ]},
 quarry:{name:'Windbreak Quarry',bounds:{x0:-9.4,x1:9.4,z0:-9.5,z1:7.68},walls:[
  wall('quarry-west-bank',-9.34,-8.34,-8.94,6.95,2.55,'rock'),
  wall('quarry-east-bank',8.34,9.34,-8.94,6.95,2.76,'rock'),
  wall('quarry-north-bank',-8.34,8.34,-9.43,-8.94,3.11,'stone'),
  wall('quarry-entry-left',-8.34,-1.30,6.74,7.10,1.65,'stone'),
  wall('quarry-entry-right',1.30,8.34,6.74,7.10,1.54,'stone'),
  wall('quarry-cut-main',-2.95,2.85,-2.35,.95,2.78,'rock'),
  wall('quarry-cut-shoulder',-3.42,1.25,-.12,1.40,1.38,'rock'),
  wall('quarry-dust-berm',-4.07,2.32,-4.78,-3.49,2.56,'stone'),
  wall('quarry-east-screen',2.30,3.36,-5.01,-1.27,2.30,'screen'),
  wall('quarry-bench',-.16,1.20,-7.51,-7.04,.66,'bench'),
  wall('quarry-corner-rubble',5.83,7.30,-6.92,-5.72,.83,'rock'),
  wall('quarry-jump-tailings',-5.80,-3.91,2.19,2.91,.67,'ledge'),
  wall('quarry-bonus-wall',-7.72,-6.32,3.62,3.98,1.18,'stone')
 ],scenery:[
  prop('cart',-3.53,4.33,.16),prop('sack',-4.65,3.74),prop('barrel',-5.79,4.04),
  prop('cairn',2.72,3.91),prop('cairn',3.92,2.09),prop('cairn',4.12,.40),
  prop('cairn',4.04,-2.29),prop('lantern',3.55,-4.69),prop('cairn',3.27,-6.14),
  prop('lantern',-.28,-7.23),prop('lantern',1.22,-7.23),
  prop('hoist',1.95,-4.33),prop('rubble',-7.62,-5.57),prop('rubble',5.55,-7.92),
  prop('sack',.19,-7.52),prop('barrel',-1.73,-7.24)
 ],things:[
  portal('quarryRidge','Return to Windbreak Ridge',0,6.97,'quarry-arch'),
  portal('quarryWorks','Descend to the old Liftworks',6.76,-7.79,'lift-arch'),
  {id:'quarrySign',kind:'marker',x:1.45,y:0,z:3.65,label:'Read the work-yard sign'},
  {id:'quarrySurvey',kind:'ledger',x:.58,y:0,z:-6.50,label:'Recover the quarry survey'},
  {id:'quarryEngineerCache',kind:'chest',x:-7.04,y:0,z:2.80,label:'Inspect the foreman’s lockbox',lock:{difficulty:2,loot:{gold:13,salvage:2,tonics:1}}},
  {id:'quarryToolRoll',kind:'chest',x:6.14,y:0,z:-4.71,label:'Search the abandoned tool roll'}
 ]},
 works:{name:'Old Liftworks',bounds:{x0:-7.70,x1:7.70,z0:-8.5,z1:7.3},walls:[
  wall('works-west',-7.68,-7.40,-8.10,7.02,3.38,'rock'),
  wall('works-east',7.40,7.68,-8.10,7.02,3.38,'rock'),
  wall('works-rear',-7.39,7.39,-8.40,-8.10,3.38,'stone'),
  wall('works-front',-7.39,7.39,7.02,7.28,3.38,'stone'),
  wall('works-divide',-2.20,2.05,1.95,2.40,2.15,'stone'),
  wall('works-south-shelf',-5.80,-5.17,3.54,5.46,1.78,'screen'),
  wall('works-drums',.23,2.56,-2.96,-2.13,1.38,'rock'),
  wall('works-footings',-3.87,-3.14,-4.30,-1.82,3.12,'stone'),
  wall('works-east-pier',5.95,6.52,-3.76,-2.82,3.12,'stone'),
  wall('works-inlet',-6.91,-5.91,-5.38,-4.95,1.03,'rock'),
  wall('works-drumhouse',-.10,2.79,-7.55,-6.92,2.02,'stone')
 ],scenery:[
  prop('lantern',-1.32,5.96),prop('lantern',3.31,2.32),prop('lantern',5.88,-2.0),
  prop('lantern',-5.12,-3.44),prop('lantern',4.38,-6.70),prop('hoist',.21,-5.09),
  prop('cart',-4.00,4.81),prop('barrel',2.93,5.51),prop('rubble',-6.29,-1.52),prop('rubble',6.73,-5.81),
  prop('sack',5.96,3.14),prop('barrel',4.1,-7.43)
 ],things:[
  portal('worksQuarry','Return to Windbreak Quarry',0,6.76,'lift-arch'),
  portal('worksRidge','Take the Liftworks shortcut to Windbreak Ridge',5.63,-7.64,'lift-grate'),
  {id:'worksSign',kind:'marker',x:1.18,y:0,z:4.12,label:'Read the Liftworks notice'},
  {id:'worksBrake',kind:'lever',x:4.92,y:0,z:-6.42,label:'Release the counterweight brake'},
  {id:'worksStash',kind:'chest',x:5.66,y:0,z:-5.31,label:'Search the lampkeeper’s chest'},
  {id:'worksStrongbox',kind:'chest',x:-5.63,y:0,z:-4.53,label:'Inspect the locked wage box',lock:{difficulty:3,loot:{gold:32,salvage:3,arrows:9}}},
 ]},
 inn:{name:'Wayfarer Inn',walls:[
  wall('inn-west-wall',-4.29,-4.08,-5.36,5.36,3.4,'plaster'),
  wall('inn-east-wall',4.08,4.29,-5.36,5.36,3.4,'plaster'),
  wall('inn-north-wall',-4.10,4.10,-5.57,-5.32,3.4,'plaster'),
  wall('inn-south-wall',-4.10,4.10,5.32,5.57,3.4,'plaster'),
  wall('inn-counter',-3.84,-1.41,-2.25,-1.63,1.04,'counter'),
  wall('inn-hearth',-1.07,1.07,-5.30,-4.77,1.51,'hearth'),
  wall('inn-table-east',1.75,3.17,-.55,.52,.83,'table'),
  wall('inn-table-west',-3.24,-2.19,2.39,3.57,.83,'table'),
  wall('inn-bed',2.39,3.80,-4.81,-3.00,.55,'bed'),
  wall('inn-screen',1.93,3.94,-2.61,-2.49,2.0,'screen'),
 ],things:[
  portal('innTown','Return to Crossroads Town',0,5.17,'inn-door'),
  actor('innkeeper','the innkeeper','merchant',-.99,-2.40),
  {id:'innHearth',kind:'hearth',x:0,y:0,z:-4.33,label:'Read the chalkboard'},
 ]},
 barrow:{name:'Roadside Barrow',walls:[
  wall('barrow-w',-6.72,-2.95,-.72,-.19,3.25),
  wall('barrow-e',2.85,6.72,-.72,-.19,3.25),
  wall('barrow-slab',-.82,.85,-.82,.88,1.3,'rock'),
  wall('barrow-column-w',-2.86,-2.30,-4.25,-3.64,3.2,'pillar'),
  wall('barrow-column-e',2.21,2.81,-4.25,-3.64,3.2,'pillar'),
  wall('barrow-burial-west',-6.68,-5.67,-6.79,-4.15,.55,'bench'),
  wall('barrow-burial-east',5.39,6.68,-6.77,-4.52,.54,'bench')
 ],things:[
  portal('barrowRoad','Return to North Road',0,6.91,'barrow-door'),
  {id:'seal',kind:'seal',x:1.25,y:0,z:-6.35,label:'Recover the boundary seal'},
  {id:'barrowCache',kind:'chest',x:-4.44,y:0,z:-4.94,label:'Search the burial strongbox'},
  {id:'lockBarrowChest',kind:'chest',x:5.31,y:0,z:-3.50,label:'Inspect the carved lockbox',lock:{difficulty:3,loot:{gold:18,tonics:2,salvage:1}}},
  {id:'masonTools',kind:'chest',x:4.76,y:0,z:1.84,label:'Search the mason’s tool chest'}
 ]}
};
export const FRONTIER_IDS=Object.freeze(['town','road','barrow']);
// Kept out of FRONTIER_IDS so published saves need not already know this map.
export const ARRIVAL_START=Object.freeze({x:0,y:0,z:5.83,yaw:0,pitch:0});
export const FRONTIER_START={x:0,y:0,z:5.88,yaw:0,pitch:0};
export const TRAVEL={
 ...CHAPTER_TRAVEL,
 arrivalTown:{zone:'town',x:FRONTIER_START.x,z:FRONTIER_START.z,yaw:FRONTIER_START.yaw,message:'Crossroads Town. Find the smith on your left, the market on your right, and the steward in the square.'},
 townInn:{zone:'inn',x:0,z:4.07,yaw:0,message:'Wayfarer Inn. Speak to the innkeeper by the counter.'},
 innTown:{zone:'town',x:5.17,z:.17,yaw:Math.PI,message:'Crossroads Town. The market is just ahead.'},
 townRoad:{zone:'road',x:0,z:5.72,yaw:0,message:'North Road. The barrow is west, the waystation east, and cairns lead north to Windbreak Ridge.'},
 roadTown:{zone:'town',x:0,z:-5.62,yaw:Math.PI,message:'Crossroads Town. The market is ahead.'},
 roadHub:{zone:'hub',x:0,z:5.58,yaw:0,message:'Waystation. The keeper is ahead; take the upper stair for the undercroft.'},
 hubRoad:{zone:'road',x:4.53,z:-2.64,yaw:-2.53,message:'North Road. Follow the path south to town, or west toward the barrow.'},
 roadRidge:{zone:'ridge',x:0,z:5.60,yaw:0,message:'Windbreak Ridge. Follow the cairns to the broken watch arch.'},
 ridgeRoad:{zone:'road',x:.35,z:-5.82,yaw:Math.PI,message:'North Road. The fork and town gate are to the south.'},
 ridgeQuarry:{zone:'quarry',x:0,z:5.67,yaw:0,message:'Windbreak Quarry. Read the work-yard sign to choose your way through.'},
 quarryRidge:{zone:'ridge',x:-7.72,z:-6.96,yaw:Math.PI,message:'Windbreak Ridge. The broken arch is east; follow the cairns south to North Road.'},
 quarryWorks:{zone:'works',x:0,z:5.48,yaw:0,message:'Old Liftworks. Read the notice or take a lane around the divider.'},
 worksQuarry:{zone:'quarry',x:6.69,z:-6.49,yaw:Math.PI,message:'Windbreak Quarry, near the survey bench.'},
 worksRidge:{zone:'ridge',x:7.47,z:-6.18,yaw:Math.PI,message:'Windbreak Ridge. The shortcut is now open from both sides.'},
 ridgeWorks:{zone:'works',x:5.58,z:-6.98,yaw:Math.PI,message:'Old Liftworks, at the upper counterweight gate.'},
 roadBarrow:{zone:'barrow',x:0,z:5.88,yaw:0,message:'Roadside Barrow. The boundary seal lies beyond the pillars.'},
 barrowRoad:{zone:'road',x:-4.50,z:-3.29,yaw:2.61,message:'North Road. Head south for town.'}
};
// A patrol walks the same obstacle-checked route, but pauses at two nodes.
// Authored dwell lengths (seconds) and clock offsets keep the cast from
// operating in lockstep. Simulation, interaction and drawing share this pose.
const easeLeg=p=>p*p*(3-2*p);
export function residentPose(o,time){
 if(!o.wander)return o;
 const [wide,deep,phase,speed=.42]=o.wander;
 const [first,second,offset]=o.stops??[2.7,2.1,0];
 const leg=Math.PI/speed,period=first+second+2*leg;
 const clock=((time+offset)%period+period)%period;
 let angle=phase,walking=false;
 if(clock>=first&&clock<first+leg){
  angle+=Math.PI*easeLeg((clock-first)/leg);walking=true;
 }else if(clock>=first+leg&&clock<first+leg+second)angle+=Math.PI;
 else if(clock>=first+leg+second){
  angle+=Math.PI*(1+easeLeg((clock-first-leg-second)/leg));walking=true;
 }
 return {...o,x:o.x+Math.cos(angle)*wide,z:o.z+Math.sin(angle)*deep,walking};
}
