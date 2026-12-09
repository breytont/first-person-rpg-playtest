// Visual poses follow the simulation's actual release time. They do not change
// weapon timings, hits, spells, game saves, or how equipment is selected.
export function handPhase(strike,key){
 if(!strike||strike.key!==key||strike.elapsed>=strike.span)return 'idle';
 if(strike.elapsed<strike.release)return 'windup';
 const recovery=strike.span-strike.release;
 return strike.elapsed-strike.release<Math.min(.115,recovery*.48)?'release':'recovery';
}
export function handSprite({weapon,spell,magic,strike,guard=false},art){
 const key=magic?'cast':weapon,action=handPhase(strike,magic?spell:weapon);
 const phase=!magic&&guard&&action==='idle'&&weapon!=='hunting-bow'?'guard':action;
 const frames=art[key];
 if(frames)return {key:frames[phase]??frames.idle,phase,authored:true};
 return {key:magic?(phase==='release'||phase==='recovery'?'cast-hands-release':'cast-hands')
  :weapon==='hunting-bow'&&phase==='windup'?'hunting-bow-draw':weapon,phase,authored:false};
}

// Original close-up action sprites, registered on shared transparent canvases.
const frameSet=name=>Object.freeze(Object.fromEntries(['idle','windup','release','recovery'].map(phase=>[phase,name+'-'+phase+'.png'])));
export const HAND_ART=Object.freeze({
 worn:frameSet('iron-sword'),tempered:frameSet('tempered'),balanced:frameSet('balanced'),
 'iron-knife':frameSet('iron-knife'),'boar-spear':frameSet('boar-spear'),
 'hunting-bow':frameSet('hunting-bow'),'quarry-maul':frameSet('quarry-maul'),
 cast:Object.freeze({idle:'cast-hands-ready.png',windup:'cast-hands-charge.png',
  release:'cast-hands-cast.png',recovery:'cast-hands-recover.png'})
});
