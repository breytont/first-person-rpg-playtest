import {eyeHeight} from './stealth.mjs';
import {ENEMY_TYPES,passable,UPPER,JOIN,FRONT,STEPS,STAIR_MIN,STAIR_MAX} from './world.mjs';

export function enemyHitbox(o){
 return ENEMY_TYPES[o.type]?.hitbox??[.06,o.type==='crawler'?(o.phase==='windup'?1.34:.98):o.type==='brute'?1.94:1.70];
}
function terrainAt(s,o){
 if(o.y<.035)return true;
 if(s.zone==='hub'){
  // Upper gallery and staircase are solid to bolts, including for shots from below.
  if(o.z<JOIN&&Math.abs(o.y-UPPER)<.13)return true;
  if(o.x>=STAIR_MIN&&o.x<=STAIR_MAX&&o.z>=JOIN&&o.z<=FRONT){
   const tread=Math.ceil((FRONT-o.z)/(FRONT-JOIN)*STEPS-1e-9)*UPPER/STEPS;
   if(Math.abs(o.y-tread)<.125)return true;
  }
 }
 return !passable(s.zone,s.open,o.x,o.y,o.z,.015,.015);
}
export function traceShot(s,range,radius=.03,practice=null){
 const p=s.player,from={x:p.x,y:p.y+eyeHeight(p),z:p.z};
 const flat=Math.cos(p.pitch),dx=Math.sin(p.yaw)*flat,dy=Math.sin(p.pitch),dz=-Math.cos(p.yaw)*flat;
 const candidates=s.enemies.filter(e=>e.zone===s.zone&&e.hp&&Math.hypot(e.x-p.x,e.z-p.z)<=range+.55)
  .map(e=>[e,enemyHitbox(e),e.type==='husk'||e.type==='brute'?.40:e.type==='moth'?.45:.34]);
 const count=Math.ceil(range/.035);
 for(let i=1;i<=count;i++){
  const t=range*i/count,to={x:from.x+dx*t,y:from.y+dy*t,z:from.z+dz*t};
  if(terrainAt(s,to))return {from,to,target:null,blocked:true};
  if(practice&&Math.abs(to.z-practice.z)<.18+radius&&Math.abs(to.x-practice.x)<.34+radius&&to.y>practice.y+.79&&to.y<=practice.y+1.62)
   return {from,to,target:null,blocked:false,practice:true};
  for(const [enemy,[lo,hi],width] of candidates){
   if(to.y<enemy.y+lo-radius||to.y>enemy.y+hi+radius||
    Math.hypot(to.x-enemy.x,to.z-enemy.z)>width+radius)continue;
   return {from,to,target:enemy,blocked:false};
  }
 }
 return {from,to:{x:from.x+dx*range,y:from.y+dy*range,z:from.z+dz*range},target:null,blocked:false};
}
