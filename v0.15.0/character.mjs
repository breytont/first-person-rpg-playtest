export const ATTRIBUTES=Object.freeze({
 strength:['Strength','Melee damage'],agility:['Agility','Bow damage and lower jump cost'],
 wisdom:['Wisdom','More healing from Mend'],intelligence:['Intelligence','Faster magicka recovery and stronger Ember'],
 endurance:['Endurance','Faster stamina recovery'],charisma:['Charisma','Better merchant prices'],
 luck:['Luck','Extra gold from enemies that drop coin']
});
export const attributeKeys=Object.keys(ATTRIBUTES);
export const CLASSES=Object.freeze({
 warden:{label:'Warden',desc:'Blade and shield. Hold your ground and outlast what comes at you.',attributes:{strength:2,endurance:1},skills:['blade','guard','heavyArmor']},
 scout:{label:'Scout',desc:'Bow, locks and quiet routes. Explore, pick your fights, and keep moving.',attributes:{agility:2,luck:1},skills:['marksman','athletics','security','sneak']},
 mage:{label:'Spellwright',desc:'Fight with Ember, recover with Mend, and get more from your magicka.',attributes:{intelligence:2,wisdom:1},skills:['destruction','restoration']},
 wayfarer:{label:'Wayfarer',desc:'A blank slate. Eight points to spend wherever you like.',attributes:{},skills:[]}
});
export const baselineAttributes=()=>Object.fromEntries(attributeKeys.map(k=>[k,5]));
export function classFloor(key){
 const c=CLASSES[key]??CLASSES.wayfarer;
 return Object.fromEntries(attributeKeys.map(k=>[k,5+(c.attributes[k]??0)]));
}
export function pointsLeft(attributes){return 43-attributeKeys.reduce((n,k)=>n+attributes[k],0);}
export function validAttributes(a){
 return !!a&&typeof a==='object'&&attributeKeys.every(k=>Number.isSafeInteger(a[k])&&a[k]>=5&&a[k]<=10)&&Object.keys(a).length===attributeKeys.length&&pointsLeft(a)>=0;
}
export function validCreation(key,a){
 if(!Object.hasOwn(CLASSES,key)||!validAttributes(a)||pointsLeft(a)!==0)return false;
 const floor=classFloor(key);return attributeKeys.every(k=>a[k]>=floor[k]);
}
export const modifier=(p,k)=>(p.attributes?.[k]??5)-5;
export function quotePrice(p,base){
 const reduction=Math.min(.28,modifier(p,'charisma')*.035+((p.skills?.mercantile?.rank??1)-1)*.025);
 return Math.max(1,base-Math.round(base*reduction));
}
export function armorSkill(id){
 return id==='plain'?null:id==='hide-vest'?'lightArmor':'heavyArmor';
}
export function armorBonus(p){
 const skill=armorSkill(p.armor);
 return skill?Math.min(.18,((p.skills[skill]?.rank??1)-1)*.035):0;
}
