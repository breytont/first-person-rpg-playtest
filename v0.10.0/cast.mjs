// Original pixel sprite atlas slots. Coordinates are local to each texture;
// usage stays separate from collision/AI, so art can be swapped independently.
export const CAST=Object.freeze({
 provisioner:0,smith:1,'north-guard':2,'square-guard':3,hunter:4,
 steward:5,'resident-gardener':6,'resident-traveler':7,quartermaster:8,keeper:9
});
export const PERSON_ATLAS=new URL('./assets/town-cast.webp',import.meta.url).href;
export const INNKEEPER=new URL('./assets/innkeeper.webp',import.meta.url).href;
export const FOE_ATLAS=new URL('./assets/frontier-foes.webp',import.meta.url).href;
export const FOE_ROWS=Object.freeze({jackal:0,husk:1,moth:2});
export function personSprite(id){
 if(id==='innkeeper')return {src:INNKEEPER,single:true};
 const slot=CAST[id];
 if(!Number.isInteger(slot))return null;
 return {src:PERSON_ATLAS,column:slot%5,row:Math.floor(slot/5)};
}
