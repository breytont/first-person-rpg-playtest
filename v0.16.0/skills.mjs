export const SKILL_LABELS=Object.freeze({blade:'Blade',guard:'Guard',marksman:'Marksman',destruction:'Destruction',restoration:'Restoration',alchemy:'Alchemy',athletics:'Athletics',acrobatics:'Acrobatics',sneak:'Sneak',security:'Security',mercantile:'Mercantile',lightArmor:'Light Armor',heavyArmor:'Heavy Armor'});
export const STARTER_SKILLS=()=>Object.fromEntries(Object.keys(SKILL_LABELS).map(k=>[k,{rank:1,xp:0}]));
export const skillGoal=rank=>rank+1;
export const validSkill=slot=>Number.isInteger(slot?.rank)&&slot.rank>=1&&slot.rank<=100&&Number.isInteger(slot.xp)&&slot.xp>=0&&slot.xp<skillGoal(slot.rank);
export function learnSkill(skills,key){
 const slot=skills[key];if(!slot||slot.rank===100)return '';
 if(++slot.xp>=skillGoal(slot.rank)){slot.xp=0;slot.rank++;return SKILL_LABELS[key]+' advanced to '+slot.rank+'.';}
 return '';
}
