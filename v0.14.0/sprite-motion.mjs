// Draw-time animation only. Sim remains authoritative for movement, attacks and
// saves. Advance strides by terrain-resolved movement, not AI state or wall time.
export const GUARDIAN_WALK_ATLAS=new URL('./assets/guardian-walk.webp',import.meta.url).href;
const MAX_STEP_TIME=.18;
const MIN_TRAVEL_SPEED=.045;
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
const profiles={
 jackal:{stride:.62,lift:.042,tilt:.037,breathe:.010,side:true},
 moth:{stride:.54,lift:.025,tilt:.022,breathe:.010,hover:true},
 crawler:{stride:.51,lift:.048,tilt:.029,breathe:.011},
 husk:{stride:.79,lift:.032,tilt:.024,breathe:.006},
 brute:{stride:.83,lift:.034,tilt:.025,breathe:.007},
 scout:{stride:.64,lift:.054,tilt:.049,breathe:.014,side:true},
 lookout:{stride:.71,lift:.037,tilt:.044,breathe:.011,side:true},
 humanoid:{stride:.71,lift:.041,tilt:.033,breathe:.010}
};
const phaseFor=(dist,step)=>(dist%step)/step;
function labelOffset(id=''){
 let n=0;
 for(const c of id)n=(n*31+c.charCodeAt(0))>>>0;
 return (n%997)/997*2*Math.PI;
}
export function createSpriteMotion(){
 const tracks=new Map();
 let zone,source,lastTime=-1;
 return {
  beginFrame(s){
   if(zone!==s.zone||source!==s.enemies||s.time<lastTime||s.time-lastTime>MAX_STEP_TIME){
    tracks.clear();zone=s.zone;source=s.enemies;
   }
   lastTime=s.time;
  },
  sample(actor,time){
   const previous=tracks.get(actor.id),phase=actor.phase||'idle';
   if(!previous||time<previous.time||time-previous.time>MAX_STEP_TIME){
    const initial={x:actor.x,z:actor.z,time,dx:0,dz:0,headingX:0,headingZ:0,distance:0,moving:false,phase,phaseSince:time,offset:labelOffset(actor.id)};
    tracks.set(actor.id,initial);return initial;
   }
   if(phase!==previous.phase){previous.phase=phase;previous.phaseSince=time;}
   const dt=time-previous.time;
   // The renderer can draw multiple times per fixed simulation tick. Holding
   // the previous sample prevents frame flicker and freezes poses in menus.
   if(dt<=0)return previous;
   const dx=actor.x-previous.x,dz=actor.z-previous.z,length=Math.hypot(dx,dz);
   Object.assign(previous,{x:actor.x,z:actor.z,time,dx,dz,moving:length/dt>MIN_TRAVEL_SPEED&&length<.55});
   if(previous.moving){
    previous.distance+=length;
    previous.headingX=dx/length;previous.headingZ=dz/length;
   }
   return previous;
  }
 };
}
const sideFactor=(trace,right)=>trace.headingX*right[0]+trace.headingZ*right[1];
// The jackal and sentry source silhouettes point right. Mirror only away from the
// centerline so diagonal paths do not flip it around at every short stride.
function sideFacing(trace,right){
 const side=sideFactor(trace,right);
 if(side<-.24)return true;
 if(side>.24)return false;
 return trace.mirror??false;
}
const breathe=(time,offset)=>.5+.5*Math.sin(time*2.15+offset);
export function enemyMotion(actor,trace,time,right,reduced=false,telegraph=.50){
 const conf=profiles[actor.type]||profiles.humanoid;
 const down=!actor.hp,wind=actor.phase==='windup',
       recoil=actor.phase==='recover'&&time-trace.phaseSince<.15;
 const moving=trace.moving&&!down&&!wind&&!recoil;
 const wave=phaseFor(trace.distance,conf.stride)*2*Math.PI,cycle=Math.sin(wave);
 const index=down?3:wind?2:recoil||actor.phase==='lunge'||(moving&&cycle>.06)?1:0;
 if(conf.side&&!down&&trace.moving)trace.mirror=sideFacing(trace,right);
 const mirror=conf.side&&(trace.mirror??false);
 // The guardian has a dedicated four-frame walk cycle. The original combat
 // sheet is still authoritative for attack, hit recovery, and defeated poses.
 if(actor.type==='brute'&&moving&&!reduced&&(actor.phase==='patrol'||actor.phase==='chase')&&!(actor.hit>0)){
  return {index,walkFrame:Math.floor(phaseFor(trace.distance,1.05)*4),mirror:false,height:1,shear:0,hover:0};
 }
 // Preserve combat silhouette switches in reduced-motion mode. Remove idle
 // breathing, gait distortions and hover oscillation without moving hitboxes.
 if(down||reduced)return {index,mirror,height:1,shear:0,hover:!down&&conf.hover?.23:0};
 const progress=wind?clamp(1-(actor.timer??telegraph)/telegraph,0,1):0;
 const idleBreathe=conf.breathe*breathe(time,trace.offset);
 const flinch=clamp((actor.hit??0)/.20,0,1)**2;
 const toward=sideFactor(trace,right)>=0?1:-1;
 return {
  index,mirror,
  width:conf.hover&&!wind?1-.09*(.5+.5*Math.sin(time*23+trace.offset)):1,
  height:1+(moving?conf.lift*Math.abs(cycle)-.009:idleBreathe)-(wind&&actor.type==='jackal'?progress*.06:0)-flinch*.044,
  shear:(moving?conf.tilt*cycle*sideFactor(trace,right):0)-toward*flinch*.055,
  hover:conf.hover?.23+.074*Math.sin(time*(moving?6.9:4.6)+trace.offset):0
 };
}

// Shift shoulders and elbows subtly while planted, then use alternating foot
// lifts as soon as the actual wander position starts to change.
const manner={
 merchant:[1.64,.032,.021],guard:[1.22,.015,.010],quest:[1.35,.023,.012],
 civilian:[1.39,.029,.015],keeper:[1.18,.021,.011],quartermaster:[1.48,.025,.014]
};
const personStride={guard:.86,civilian:.75};
export function personMotion(actor,trace,time,right,reduced=false){
 const moving=trace.moving&&!!actor.wander&&actor.walking!==false;
 if(reduced)return {height:1,shear:0,mirror:false,walkFrame:null,walkMirror:false};
 const wave=phaseFor(trace.distance,.39)*2*Math.PI;
 const side=sideFactor(trace,right);
 if(actor.wander&&moving)trace.mirror=sideFacing(trace,right);
 const [tempo,lean,elastic]=manner[actor.role??actor.kind]??manner.civilian;
 const beat=time*tempo+trace.offset,gesture=Math.sin(beat)*.65+Math.sin(beat*2+.4)*.35;
 return {
  walkFrame:moving?Math.min(3,Math.floor(phaseFor(trace.distance,personStride[actor.role]??.80)*4)):null,
  walkMirror:moving&&!!trace.mirror,
  height:1+(moving?.017*Math.cos(wave*2):.010*breathe(time,trace.offset)),
  shear:moving?.058*Math.sin(wave)*(.48+Math.abs(side)*.52):lean*gesture,
  knee:moving?.028*Math.cos(wave):0,
  step:moving?.077*Math.sin(wave):0,
  flex:moving?.012*Math.sin(wave*2):elastic*Math.sin(beat+.67),
  mirror:actor.id==='resident-traveler'&&!!trace.mirror
 };
}
// Local deformation of a 2D sprite sheet. Bottom vertices define foot contact,
// so idles cannot skate and only the rising side of a stride lifts off the floor.
// The near-center limbs move less than the sprite margins and the torso is not
// stretched like a solid board.
export function personVertex(u,v,pose){
 const body=1-v,side=u-.5;
 const shoulder=Math.sin(Math.PI*body*.78),leg=Math.max(0,(v-.61)/.39);
 return {
  x:(pose.shear??0)*shoulder+(pose.flex??0)*side*shoulder*2+(pose.knee??0)*side*leg*1.65,
  y:Math.max(0,(pose.step??0)*side*2)*leg*leg
 };
}

export function effectMotion(effect,zone){
 if(!effect||effect.zone!==zone||!(effect.ttl>0)||!(effect.age>=0&&effect.age<effect.ttl))return null;
 const t=effect.age/effect.ttl;
 if(effect.kind==='mend')return {t,head:effect.to};
 const progress=Math.min(1,.035+t*1.23),span=effect.kind==='arrow'?.60:.95;
 const d=Math.hypot(effect.to.x-effect.from.x,effect.to.y-effect.from.y,effect.to.z-effect.from.z);
 const frac=Math.max(0,progress-span/Math.max(.001,d));
 const along=k=>({
  x:effect.from.x+(effect.to.x-effect.from.x)*k,
  y:effect.from.y+(effect.to.y-effect.from.y)*k,
  z:effect.from.z+(effect.to.z-effect.from.z)*k
 });
 return {t,head:along(progress),tail:along(frac),impact:progress>=1};
}
