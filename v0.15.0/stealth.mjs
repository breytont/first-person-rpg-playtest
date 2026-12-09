// Sneak only reduces initial detection: once an enemy spots you, move out
// of sight to break pursuit. Close senses, noisy gear and attacks still matter.
export const eyeHeight=p=>p.crouched&&!p.airborne?1.06:1.61;
export function awarenessRange(e,kind,p,{water=false}={}){
 if(!p.crouched||p.airborne||p.strike||e.alert>0)return kind.detect;
 const rank=p.skills?.sneak?.rank??1;
 const gear=p.armor==='iron-hauberk'?.68:p.armor==='reinforced'?.39:0;
 const sound=Math.hypot(p.vx??0,p.vz??0)>.26?(water?.66:gear):0;
 const minimum=e.type==='jackal'?1.62:e.type==='crawler'?1.38:1.17;
 return Math.max(minimum,kind.detect*Math.max(.29,.64-(rank-1)*.027)+sound);
}
export const SNEAK_PASS_METERS=2.60;
