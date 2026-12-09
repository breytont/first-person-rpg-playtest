// Presentation and acceleration curves are independent of the room and its content.
export const FRAME_STEP=1/100;
export const blend=(v,target,rate,dt)=>v+(target-v)*(-Math.expm1(-rate*dt));
export function movement(p,f,side,dt,sprintSpeed=0){
 const scale=(p.guard?1.58:sprintSpeed||(p.crouched?1.55:2.88))*(p.strike?.88:1)/Math.max(1,Math.hypot(f,side));
 const tx=(Math.sin(p.yaw)*f+Math.cos(p.yaw)*side)*scale;
 const tz=(-Math.cos(p.yaw)*f+Math.sin(p.yaw)*side)*scale;
 const rate=p.airborne?(f||side?4.6:1.2):f||side?19:26;
 return [blend(p.vx||0,tx,rate,dt),blend(p.vz||0,tz,rate,dt)]
}
export function bladePose(stance){
 const {weapon,gait,stride,guard,progress,impact,reduced}=stance, walk=reduced?0:stride;
 const t=progress===null?0:progress, wind=progress===null?0:Math.sin(Math.PI*Math.min(t/.37,1))*(t<.37?1:0),
  slash=progress===null?0:t<.33?0:Math.sin(Math.PI*(t-.33)/.67)**.75;
 if(weapon==='boar-spear')return {x:Math.sin(gait)*walk*2+wind*7-slash*15,y:Math.cos(gait*2)*walk*2+wind*13-slash*28,angle:-guard*46+wind*8-slash*12,tilt:slash*3};
 if(weapon==='quarry-maul')return {x:Math.sin(gait)*walk*3+wind*15-slash*41,y:Math.cos(gait*2)*walk*3-wind*13+slash*16,angle:-guard*50+wind*24-slash*58-(reduced?0:impact*5),tilt:slash*9};
 if(weapon==='iron-knife')return {x:Math.sin(gait)*walk*2+wind*6-slash*25,y:Math.cos(gait*2)*walk*2+wind*4-slash*15,angle:-guard*46+wind*14-slash*43,tilt:slash*6};
 return {x:Math.sin(gait)*walk*3+wind*10-slash*35,y:Math.cos(gait*2)*walk*2+wind*2-slash*8,
  angle:-guard*63+wind*18-slash*53-(reduced?0:impact*3),tilt:slash*9}
}
