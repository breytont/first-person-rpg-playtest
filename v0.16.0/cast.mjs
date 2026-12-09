// Original pixel sprite atlas slots. Coordinates are local to each texture;
// usage stays separate from collision/AI, so art can be swapped independently.
export const CAST=Object.freeze({
 provisioner:0,smith:1,'north-guard':2,'square-guard':3,hunter:4,
 steward:5,'resident-gardener':6,'resident-traveler':7,quartermaster:8,keeper:9
});
export const PERSON_ATLAS=new URL('./assets/town-cast.webp',import.meta.url).href;
export const PERSON_WALK_ATLAS=new URL('./assets/town-walk.webp',import.meta.url).href;
// Four contacts/passing frames share a planted foot line in every row.
export const PERSON_WALK_ROWS=Object.freeze({
 'arrival-guide':0,'north-guard':0,'arrival-trainer':1,'square-guard':1,
 'resident-gardener':2,'resident-traveler':3,'arrival-runner':3
});
export const INNKEEPER=new URL('./assets/innkeeper.webp',import.meta.url).href;
export const FOE_ATLAS=new URL('./assets/frontier-foes.webp',import.meta.url).href;
export const FOE_ROWS=Object.freeze({jackal:0,husk:1,moth:2});
export function personSprite(id){
 if(id==='innkeeper')return {src:INNKEEPER,single:true};
 const slot=CAST[id];
 if(!Number.isInteger(slot))return null;
 return {src:PERSON_ATLAS,column:slot%5,row:Math.floor(slot/5)};
}
