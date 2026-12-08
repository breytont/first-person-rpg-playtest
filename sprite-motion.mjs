// Draw-time animation only. Sim remains authoritative for movement, attacks and
// saves. Advance strides by terrain-resolved movement, not AI state or wall time.
const MAX_STEP_TIME=.18;
const MIN_TRAVEL_SPEED=.045;
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
const profiles={
 jackal:{stride:.62,lift:.042,tilt:.037,breathe:.010,side:true},
 moth:{stride:.54,lift:.025,tilt:.022,breathe:.010,hover:true},
 crawler:{stride:.51,lift:.048,tilt:.029,breathe:.011},
 husk:{stride:.79,lift:.032,tilt:.024,breathe:.006},
 brute:{stride:.83,lift:.034,tilt:.025,breathe:.007},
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
// The jackal's body in the source sheet points right. Mirror only away from the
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
 // Preserve combat silhouette switches in reduced-motion mode. Remove idle
 // breathing, gait distortions and hover oscillation without moving hitboxes.
 if(down||reduced)return {index,mirror,height:1,shear:0,hover:!down&&conf.hover?.23:0};
 const progress=wind?clamp(1-(actor.timer??telegraph)/telegraph,0,1):0;
 const idleBreathe=conf.breathe*breathe(time,trace.offset);
 return {
  index,mirror,
  width:conf.hover&&!wind?1-.09*(.5+.5*Math.sin(time*23+trace.offset)):1,
  height:1+(moving?conf.lift*Math.abs(cycle)-.009:idleBreathe)-(wind&&actor.type==='jackal'?progress*.06:0),
  shear:moving?conf.tilt*cycle*sideFactor(trace,right):0,
  hover:conf.hover?.23+.074*Math.sin(time*(moving?6.9:4.6)+trace.offset):0
 };
}

export function personMotion(actor,trace,time,right,reduced=false){
 const moving=trace.moving&&!!actor.wander;
 if(reduced)return {height:1,shear:0,mirror:false};
 const wave=phaseFor(trace.distance,.32)*2*Math.PI;
 const side=sideFactor(trace,right);
 if(actor.wander&&moving)trace.mirror=sideFacing(trace,right);
 return {
  height:1+(moving?.025*Math.cos(wave):.010*breathe(time,trace.offset)),
  shear:moving?.046*Math.sin(wave)*(.45+Math.abs(side)*.55):.009*Math.sin(time*1.44+trace.offset),
  mirror:actor.id==='resident-traveler'&&!!trace.mirror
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
