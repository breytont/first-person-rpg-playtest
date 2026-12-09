export const NEW_SLOTS=Object.freeze({manual:'expedition-rpg-manual-v5',auto:'expedition-rpg-auto-v5'});
export const LEGACY_SLOTS=Object.freeze({manual:'expedition-rpg-slot-v1',auto:'expedition-rpg-autosave-v2'});
const newest=(m,a)=>m&&(!a||m.savedAt>=a.savedAt)?m:a;
export function readProgress(get,decode,slot='latest'){
 const read=key=>{
  try{
   const raw=get(key);if(!raw)return null;
   const item=JSON.parse(raw);
   const wrapped=typeof item.payload==='string'&&Number.isFinite(item.savedAt);
   const state=decode(wrapped?item.payload:raw);
   return state?{state,savedAt:wrapped?item.savedAt:0}:null;
  }catch{return null;}
 };
 if(slot==='manual'||slot==='auto')return (read(NEW_SLOTS[slot])??read(LEGACY_SLOTS[slot]))?.state;
 const current=newest(read(NEW_SLOTS.manual),read(NEW_SLOTS.auto));
 return (current??newest(read(LEGACY_SLOTS.manual),read(LEGACY_SLOTS.auto)))?.state;
}
