import {CHAPTER_AREAS,CHAPTER_FOES,chapterWater} from './waterline.mjs';
import {FRONTIER} from './frontier.mjs';
import {LOCKPICK_BUNDLE} from './locks.mjs';
export const W=6.75, Z=7.68, UPPER=3.12, FRONT=4.65, JOIN=-2.1, STAIR_MIN=-5.45, STAIR_MAX=-3.10, STEPS=12;
export const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const box=(id,x0,x1,z0,z1,y0,y1,kind='stone')=>({id,x0,x1,z0,z1,y0,y1,kind});
const hubWalls=[
 box('pillar1',-6.18,-5.65,-3.95,-3.42,0,UPPER,'pillar'),
 box('pillar2',5.62,6.15,-3.95,-3.42,0,UPPER,'pillar'),
 box('rail1',-5.57,-5.45,JOIN,FRONT,0,4,'rail'),
 box('rail2',-3.10,-2.98,JOIN,FRONT,0,4,'rail'),
 box('rail3',-6.75,STAIR_MIN,JOIN-.10,JOIN+.10,3.02,4.2,'rail'),
 box('rail4',STAIR_MAX,6.75,JOIN-.10,JOIN+.10,3.02,4.2,'rail'),
];
const cryptWalls=[
 box('west-divider',-W,-1.30,-.25,.25,0,4.25),
 box('east-divider',1.30,3.49,-.25,.25,0,4.25),
 box('outer-divider',5.48,W,-.25,.25,0,4.25),
 box('gate',3.49,5.48,-.15,.15,0,3.25,'gate'),
 box('alcove-divider',-2.54,-2.07,-Z,-2.60,0,4.25),
 box('block',-.80,.05,-3.15,-2.40,0,1.42,'plinth')
];
const sumpWalls=[
 box('sluice',-2.22,2.10,-3.40,-2.85,0,3.20),
 box('canal-fin',-2.50,-2.03,-2.85,2.42,0,3.25),
 box('east-footing',3.43,4.02,-.95,-.32,0,3.35,'pillar'),
 box('west-footing',-4.75,-4.15,-4.55,-3.92,0,3.35,'pillar')
];
export const BASIN={x0:-2.76,x1:2.88,z0:-6.30,z1:3.13};
export function waterAt(zone,x,z,flow=null){return (zone==='sump'?[BASIN]:chapterWater(zone,flow)).some(b=>x>b.x0&&x<b.x1&&z>b.z0&&z<b.z1);}
export const ZONES={
 ...FRONTIER,...CHAPTER_AREAS,
 hub:{name:'Waystation',walls:hubWalls,things:[
  {id:'hubRoad',kind:'portal',x:0,y:0,z:7.04,label:'Leave for North Road',gate:'waystation-door'},
  {id:'keeper',kind:'keeper',x:.18,y:0,z:3.20,label:'Speak to the keeper'},
  {id:'quartermaster',kind:'quartermaster',x:4.58,y:0,z:1.90,label:'Speak to the quartermaster'},
  {id:'rest',kind:'rest',x:4.65,y:0,z:3.65,label:'Rest and save'},
  {id:'down',kind:'portal',x:-4.47,y:UPPER,z:-6.76,label:'Enter the undercroft'},
 ]},
 crypt:{name:'Undercroft',walls:cryptWalls,things:[
  {id:'exit',kind:'portal',x:0,y:0,z:6.95,label:'Return to the waystation'},
  {id:'gear',kind:'chest',x:-4.85,y:0,z:3.32,label:'Search the old supply chest'},
  {id:'sumpIn',kind:'portal',x:-5.79,y:0,z:-4.24,label:'Descend to the flooded cistern'},
  {id:'cache',kind:'chest',x:-4.35,y:0,z:-5.85,label:'Search the side chamber cache'},
  {id:'relic',kind:'relic',x:2.40,y:0,z:-6.02,label:'Recover the keeper’s relic'},
  {id:'lever',kind:'lever',x:4.48,y:0,z:-1.02,label:'Raise the shortcut grate'}
 ]},
 sump:{name:'Flooded Cistern',walls:sumpWalls,things:[
  {id:'sumpOut',kind:'portal',x:0,y:0,z:6.91,label:'Return to the undercroft'},
  {id:'ledger',kind:'ledger',x:-.35,y:0,z:-6.64,label:'Recover the missing ledger'},
  {id:'lockSumpCache',kind:'chest',x:5.76,y:0,z:1.34,label:'Inspect the iron flood chest',lock:{difficulty:4,loot:{gold:24,arrows:10,salvage:2,lockpicks:1}}},
  {id:'drainCache',kind:'chest',x:5.12,y:0,z:-5.82,label:'Search the dry-side strongbox'}
 ]}
};
export const ENEMY_TYPES=Object.freeze({
 scout:{name:'Sentry',hp:34,speed:1.49,damage:13,windup:.49,recover:.81,reach:.98,detect:5.8,gold:8},
 brute:{name:'Vault guardian',hp:70,speed:1.12,damage:21,windup:.68,recover:1.04,reach:1.19,detect:6.7,gold:19},
 crawler:{name:'Cistern crawler',hp:34,speed:1.92,damage:12,windup:.35,recover:.73,reach:.83,detect:5.3,gold:5,amphibious:true},
 lookout:{name:'Cistern sentry',hp:43,speed:1.34,damage:16,windup:.52,recover:.86,reach:1.1,detect:6.0,gold:9},
 jackal:{name:'Road jackal',hp:28,speed:2.60,damage:11,windup:.42,recover:.88,reach:.87,detect:3.2,gold:0,salvage:1,hitbox:[.05,1.02]},
 husk:{name:'Shield husk',hp:56,speed:.98,damage:19,windup:.76,recover:1.25,reach:1.13,detect:4.55,gold:9,salvage:1,hitbox:[.04,1.95]},
 moth:{name:'Vault moth',hp:25,speed:1.80,damage:9,windup:.42,recover:.91,reach:1.04,detect:3.55,gold:0,salvage:1,amphibious:true,hitbox:[.67,1.93]}
});
export const ENEMIES=[
 {id:'south-sentry',zone:'crypt',type:'scout',x:1.42,z:3.12,patrol:[[1.42,3.12],[.99,1.32]]},
 {id:'relic-guard',zone:'crypt',type:'brute',x:2.12,z:-4.23,patrol:[[2.12,-4.23],[3.36,-4.55]]},
 {id:'channel-crawler',zone:'sump',type:'crawler',x:.94,z:1.04,patrol:[[.94,1.04],[1.15,-1.60],[-.70,-1.30]]},
 {id:'dry-sentry',zone:'sump',type:'lookout',x:4.3,z:-4.81,patrol:[[4.3,-4.81],[5.12,-1.80]]},
 {id:'barrow-entry-sentry',zone:'barrow',type:'scout',x:1.64,z:2.43,patrol:[[1.64,2.43],[-1.20,2.60]]},
 {id:'barrow-guardian',zone:'barrow',type:'brute',x:1.07,z:-4.94,patrol:[[1.07,-4.94],[-1.04,-4.25]]},
 {id:'west-road-jackal',zone:'road',type:'jackal',x:-4.58,z:.15,patrol:[[-4.58,.15],[-3.78,-.84]]},
 {id:'east-road-jackal',zone:'road',type:'jackal',x:5.75,z:3.75,patrol:[[5.75,3.75],[4.64,4.52]]},
 {id:'barrow-shield',zone:'barrow',type:'husk',x:-4.97,z:-2.90,patrol:[[-4.97,-2.90],[-4.53,-3.42]]},
 {id:'sunken-moth',zone:'sump',type:'moth',x:-4.95,z:.90,patrol:[[-4.95,.90],[-5.54,-.76]]},
 {id:'far-moth',zone:'sump',type:'moth',x:4.67,z:3.91,patrol:[[4.67,3.91],[4.62,2.21]]},
 {id:'ridge-jackal',zone:'ridge',type:'jackal',x:-4.02,z:.03,patrol:[[-4.02,.03],[-3.56,-1.91],[-4.70,-3.12]]},
 {id:'quarry-west-jackal',zone:'quarry',type:'jackal',x:-5.38,z:-.40,patrol:[[-5.38,-.4],[-6.12,-1.62],[-5.50,-2.48]]},
 {id:'quarry-cut-husk',zone:'quarry',type:'husk',x:-5.70,z:-4.60,patrol:[[-5.70,-4.60],[-6.47,-4.78],[-5.0,-5.03]]},
 {id:'works-gallery-sentry',zone:'works',type:'scout',x:-.47,z:.43,patrol:[[-.47,.43],[-1.16,-.76],[-.49,-1.03]]},
 {id:'works-drum-watch',zone:'works',type:'lookout',x:-.80,z:-4.25,patrol:[[-.80,-4.25],[-1.79,-4.53],[-1.15,-5.17]]},
 ...CHAPTER_FOES
];
export const WEAPONS={
 worn:{label:'Worn shortblade',damage:17,cost:14,delay:.45,reach:1.48,desc:'Quick, light swing.'},
 tempered:{label:'Tempered sword',damage:26,cost:22,delay:.65,reach:1.67,desc:'Longer reach and a heavier hit, at a stamina cost.'},
 balanced:{label:'Balanced hanger',damage:21,cost:12,delay:.46,reach:1.50,desc:'A quick sidearm that gives up some reach and damage to spare stamina.'},
 'iron-knife':{label:'Iron knife',damage:13,cost:8,delay:.31,release:.11,reach:1.18,desc:'Stamina-efficient and fast, but it puts you inside most enemies’ reach.'},
 'boar-spear':{label:'Boar spear',damage:19,cost:17,delay:.55,release:.17,reach:2.10,desc:'A long thrust that can stop a charge before the animal reaches you.'},
 'hunting-bow':{label:'Hunting bow',damage:20,cost:12,delay:.86,release:.40,reach:11.25,ranged:true,desc:'Draw and release one arrow per shot. Aim at the target when the string releases.'},
 'quarry-maul':{label:'Quarry maul',damage:34,cost:29,delay:.82,release:.28,reach:1.59,desc:'Slow and tiring, but its weight can stagger a defending shield husk.',crush:true}
};
export const ARMOR={
 plain:{label:'Travel clothes',reduction:0,desc:'Light ordinary clothing.'},
 reinforced:{label:'Reinforced coat',reduction:.20,desc:'Reduces incoming damage by 20%. Learned guard timing still matters.'},
 'hide-vest':{label:'Stitched hide vest',reduction:.13,recovery:1.14,desc:'Light insulation and protection. Recover stamina 14% faster.'},
 'iron-hauberk':{label:'Iron hauberk',reduction:.33,recovery:.82,desc:'Heavy links reduce injury but slow stamina recovery by 18%.'}
};
export const ARROW_BUNDLE=12;
export const STORE=[
 {id:'tonic',label:'Healing tonic',price:8,desc:'Restores up to 42 health.'},
 {id:'reinforced',label:'Reinforced coat',price:28,desc:'Reduces incoming damage by 20% when equipped.'},
 {id:'hide-vest',label:'Stitched hide vest',price:14,desc:ARMOR['hide-vest'].desc},
 {id:'boar-spear',label:'Boar spear',price:18,desc:WEAPONS['boar-spear'].desc},
 {id:'iron-hauberk',label:'Iron hauberk',price:42,desc:ARMOR['iron-hauberk'].desc},
 {id:'hunting-bow',label:'Hunting bow',price:10,desc:WEAPONS['hunting-bow'].desc},
 {id:'arrows',label:'Arrows · 12',price:5,desc:'Twelve fletched hunting arrows.'},
 {id:'lockpick',label:'Lockpicks · '+LOCKPICK_BUNDLE,price:5,desc:'Four single-use picks for optional lockboxes.'}
];
export const DEFAULT_BOUNDS=Object.freeze({x0:-W,x1:W,z0:-Z,z1:Z});
export const areaBounds=zone=>ZONES[zone]?.bounds??DEFAULT_BOUNDS;
export const walls=(zone,open)=>ZONES[zone].walls.filter(w=>!(open&&w.kind==='gate'));
export function surface(zone,x,z,y){
 if(zone!=='hub')return 0;
 if(x>=STAIR_MIN-.04&&x<=STAIR_MAX+.04&&z<=FRONT&&z>=JOIN)return Math.ceil(clamp((FRONT-z)/(FRONT-JOIN),0,1)*STEPS-1e-9)*UPPER/STEPS;
 return z<JOIN&&y>UPPER-.40?UPPER:0;
}
export function passable(zone,open,x,y,z,r=.22,height=1.56){
 const {x0,x1,z0,z1}=areaBounds(zone);
 if(x<x0+r||x>x1-r||z<z0+r||z>z1-r)return false;
 return !walls(zone,open).some(w=>y+.08<w.y1&&y+height>w.y0&&x>w.x0-r&&x<w.x1+r&&z>w.z0-r&&z<w.z1+r);
}
export function visible(zone,open,a,b,h=.82){
 if(Math.abs(a.y-b.y)>.58)return false;
 const n=Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/.16);
 for(let i=1;i<n;i++){
  const t=i/n,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t;
  if(!passable(zone,open,x,a.y+h,z,.01,.05))return false;
 }
 return true;
}
// Find a route around the divider or plinth when direct pursuit is blocked.
export function route(zone,open,a,b){
 const size=.50,bounds=areaBounds(zone),x0=Math.ceil(bounds.x0/size)*size,z0=Math.ceil(bounds.z0/size)*size;
 const nx=Math.floor((bounds.x1-x0)/size)+1,nz=Math.floor((bounds.z1-z0)/size)+1;
 const point=id=>[x0+id%nx*size,z0+Math.floor(id/nx)*size];
 const idFor=o=>clamp(Math.round((o.z-z0)/size),0,nz-1)*nx+clamp(Math.round((o.x-x0)/size),0,nx-1);
 const start=idFor(a),goal=idFor(b), parent=new Int16Array(nx*nz).fill(-1),queue=[start];parent[start]=start;
 for(let q=0;q<queue.length;q++){
  const id=queue[q];if(id===goal){const path=[];for(let i=id;i!==start;i=parent[i])path.push(point(i));return path.reverse();}
  const ix=id%nx,iz=id/nx|0;
  for(const [dx,dz] of [[0,-1],[0,1],[-1,0],[1,0]]){
   const x=ix+dx,z=iz+dz;if(x<0||z<0||x>=nx||z>=nz)continue;
   const j=z*nx+x;if(parent[j]>=0)continue;
   const [px,pz]=point(j);if(!passable(zone,open,px,a.y,pz,.28))continue;
   parent[j]=id;queue.push(j);
  }
 }
 return [];
}
