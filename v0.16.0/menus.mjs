import {CATEGORY_LIST,ITEMS,asset,ownedItems,filterItems,selectItem} from './items.mjs';
import {ARMOR} from './world.mjs';

function el(tag,txt='',cls=''){
 const n=document.createElement(tag);if(txt)n.textContent=txt;if(cls)n.className=cls;return n;
}
function control(txt,act,cls=''){
 const b=el('button',txt,cls);b.type='button';b.onclick=act;return b;
}
function windowFrame(name,cls=''){
 const n=el('section','','classic-window'+(cls?' '+cls:''));n.append(el('h3',name,'window-title'));return n;
}
export function sprite(id,cls=''){
 const n=el('img','','ui-sprite'+(cls?' '+cls:''));n.src=asset(ITEMS[id].art);n.alt='';n.draggable=false;return n;
}
const stackable=id=>['tonic','gold','salvage','arrows','lockpick','riverleaf','glasscap','bitterroot','focus','trail'].includes(id);
export function renderInventory(s,view,{apply}){
 const root=el('div','','classic-kit');
 const items=ownedItems(s),p=s.player;
 let active=selectItem(filterItems(items,view.category),view.selected);
 view.selected=active?.id??null;
 const kit=windowFrame('Equipment','gear-window');
 const doll=el('div','','doll-scene'),portrait=el('img','','paper-doll');
 portrait.alt=p.armor==='reinforced'?'Traveler wearing a reinforced coat':'Traveler in ordinary travel clothes';
 portrait.src=asset(p.armor==='reinforced'?'traveler-armored.svg':'traveler.svg');doll.append(portrait);
 const slots=el('div','','equip-slots');
 for(const [slot,id] of [['In hand',p.weapon],['Worn',p.armor]]){
  const item=items.find(x=>x.id===id),b=control('',()=>{view.category=item.category;view.selected=id;showTiles(true);},'equip-slot');
  b.dataset.slot=id;b.setAttribute('aria-label',slot+': '+ITEMS[id].label);
  b.append(sprite(id),el('span',slot,'equip-slot-label'),el('strong',ITEMS[id].label));
  slots.append(b);
 }
 const purse=el('div','','coin-purse');purse.append(sprite('gold'),el('b',String(p.gold)),el('span','Gold'));
 kit.append(doll,slots,purse);
 const pack=windowFrame('Backpack','pack-window'),filters=el('div','','pack-filters');
 filters.setAttribute('role','group');filters.setAttribute('aria-label','Item categories');
 for(const [category,label] of CATEGORY_LIST){
  const b=control(label,()=>{view.category=category;showTiles(false);},'pack-filter');
  b.dataset.category=category;b.setAttribute('aria-pressed',String(view.category===category));filters.append(b);
 }
 const slotsGrid=el('div','','item-grid');slotsGrid.setAttribute('role','group');slotsGrid.setAttribute('aria-label','Carried items');
 const count=el('p','','pack-count');
 const inspect=el('section','','item-inspect');inspect.setAttribute('aria-label','Selected item');
 const cue=el('p','Select an icon to inspect it. Double-click equipment to equip it.','inventory-hint');
 pack.append(filters,slotsGrid,count,inspect,cue);root.append(kit,pack);
 function updateSelection(){
  for(const b of slotsGrid.querySelectorAll('[data-item]'))b.setAttribute('aria-pressed',String(b.dataset.item===active?.id));
  inspect.replaceChildren();
  if(!active){inspect.append(el('p','Nothing in this category.','inspect-empty'));return;}
  const item=active,top=el('div','','inspect-top'),meta=el('div','','inspect-meta');
  meta.append(el('h4',item.label),el('p',item.categoryLabel+(item.equipped?' · Equipped':''),'category-name'));
  top.append(sprite(item.id),meta);inspect.append(top,el('p',item.desc,'item-description'));
  if(item.stats.length){
   const d=el('dl','','item-facts');
   for(const [label,v] of item.stats){const pair=el('div');pair.append(el('dt',label),el('dd',String(v)));d.append(pair);}
   inspect.append(d);
  }
  const isGear=item.category==='weapon'||item.category==='apparel';
  if(isGear||item.category==='potion'){
   const b=control(item.category==='potion'?'Drink '+item.label.toLowerCase():item.equipped?'Equipped':item.category==='apparel'?'Wear '+item.label:'Equip '+item.label,()=>apply(item.id),'inspect-action');
   b.disabled=item.equipped||(item.id==='tonic'&&p.hp>=100)||(item.id==='focus'&&p.magicka>=100)||(item.id==='trail'&&p.stamina>=100);inspect.append(b);
  }
 }
 function showTiles(focusFirst=false){
  const rows=filterItems(items,view.category);
  active=selectItem(rows,view.selected);view.selected=active?.id??null;
  for(const b of filters.querySelectorAll('[data-category]'))b.setAttribute('aria-pressed',String(b.dataset.category===view.category));
  slotsGrid.replaceChildren();
  for(const item of rows){
   const b=control('',()=>{active=item;view.selected=item.id;updateSelection();},'item-tile');
   b.dataset.item=item.id;b.setAttribute('aria-label',item.label+(stackable(item.id)?', quantity '+item.count:'')+(item.equipped?', equipped':''));
   b.title=item.label+(item.equipped?' · Equipped':'');
   b.append(sprite(item.id));
   if(stackable(item.id))b.append(el('span',String(item.count),'stack-count'));
   if(item.equipped)b.append(el('span','✓','worn-tick'));
   if(item.category==='weapon'||item.category==='apparel')b.ondblclick=()=>{if(!item.equipped)apply(item.id);};
   slotsGrid.append(b);
  }
  for(let i=rows.length;i<15;i++){const blank=el('span','','item-tile blank-slot');blank.setAttribute('aria-hidden','true');slotsGrid.append(blank);}
  count.textContent=rows.length?rows.length+' '+(rows.length===1?'stack':'stacks')+' shown':'No items in this category';
  updateSelection();
  if(focusFirst){const n=Array.from(slotsGrid.querySelectorAll('[data-item]')).find(b=>b.dataset.item===active?.id);n?.focus({preventScroll:true});}
 }
 slotsGrid.addEventListener('keydown',e=>{
  const buttons=Array.from(slotsGrid.querySelectorAll('[data-item]')),i=buttons.indexOf(document.activeElement);
  if(i<0)return;
  const col=getComputedStyle(slotsGrid).gridTemplateColumns.trim().split(/\s+/).length;
  const d={ArrowLeft:-1,ArrowRight:1,ArrowUp:-col,ArrowDown:col}[e.code];
  if(!d)return;
  e.preventDefault();e.stopPropagation();
  const next=buttons[Math.max(0,Math.min(buttons.length-1,i+d))];
  next.focus({preventScroll:true});next.click();
 });
 showTiles();
 return root;
}
