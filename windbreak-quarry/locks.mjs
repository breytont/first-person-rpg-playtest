export const STARTER_LOCKPICKS=4;
export const LOCKPICK_BUNDLE=4;
export const LOCK_TIERS=Object.freeze(['Simple','Worked','Stout','Masterwork']);

// This is a fictional ward system: practice lowers material cost and work
// accumulated on a lock stays with that particular container.
export function picksNeeded(difficulty,rank,progress=0){
 return Math.max(1,difficulty-(rank-1)-progress);
}
export function lockHint(lock,rank,progress,picks){
 const need=picksNeeded(lock.difficulty,rank,progress);
 return LOCK_TIERS[lock.difficulty-1]+' lock · '+need+' '+(need===1?'pick':'picks')+' needed · '+picks+' in pack.';
}
export function readLockWork(raw,containers){
 if(raw===undefined)return {};
 if(!raw||Object.getPrototypeOf(raw)!==Object.prototype)return null;
 const valid=new Map(containers.filter(o=>o.lock).map(o=>[o.id,o.lock.difficulty]));
 const out={};
 for(const [id,count] of Object.entries(raw)){
  if(!valid.has(id)||!Number.isSafeInteger(count)||count<1||count>=valid.get(id))return null;
  out[id]=count;
 }
 return out;
}
