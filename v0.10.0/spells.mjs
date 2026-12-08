export const MAX_MAGICKA=100;
export const SPELLS=Object.freeze({
 ember:Object.freeze({id:'ember',label:'Ember',school:'destruction',cost:20,range:8.4,damage:23,castTime:.30,recovery:.74,desc:'Send a focused burst of heat toward the crosshair. Breaks through a husk’s shield, but not walls.'}),
 mend:Object.freeze({id:'mend',label:'Mend',school:'restoration',cost:24,range:0,healing:28,recovery:.56,desc:'Restore your own health. Meaningful healing trains Restoration; no magicka is spent at full health.'})
});
