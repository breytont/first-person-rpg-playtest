import {chapterWater,supportsMill} from './waterline.mjs';
import {ZONES,UPPER,BASIN,FRONT,JOIN,STAIR_MIN,STAIR_MAX,areaBounds,walls} from './world.mjs';
import {TRAVEL} from './frontier.mjs';

const PORTAL_TARGETS=Object.freeze({down:'crypt',exit:'hub',sumpIn:'sump',sumpOut:'crypt'});
const ONE_WAY_PORTALS=new Set(['arrivalTown']); // One way: introductory area cannot be revisited.
const AREA_BOUNDS={inn:{x0:-4.33,x1:4.33,z0:-5.6,z1:5.6}};
const OUTDOOR=new Set(['arrival','town','road','ridge','quarry','reedbank','flats']);
const HIDDEN_DUNGEONS=new Set(['barrow','crypt','sump','quarry','works','sluice']);
const KNOWN_STOPS={
 arrival:[163,421,'gate'],town:[169,335,'town'],inn:[242,382,'rest'],
 reedbank:[319,305,'town'],flats:[350,263,'crossroads'],sluice:[342,218,'dungeon'],
 road:[207,223,'crossroads'],barrow:[67,139,'dungeon'],hub:[337,157,'gate'],
 crypt:[305,81,'dungeon'],sump:[217,39,'dungeon'],ridge:[196,106,'crossroads'],quarry:[78,83,'dungeon'],works:[156,39,'dungeon']
};
const SERVICES={
 provisioner:['Provisioner','shop'],smith:['Smith','shop'],
 steward:['Steward','service'],hunter:['Courier','service'],
 'north-guard':['Gate guard','service'],quartermaster:['Quartermaster','shop'],
 keeper:['Keeper','service'],rest:['Rest and save','rest'],innkeeper:['Innkeeper','rest'],
 forkSign:['Road sign','service'],ridgeMarker:['Old lookout marker','service'],ridgeOverlook:['Valley overlook','service'],quarrySign:['Work-yard sign','service'],worksSign:['Liftworks notice','service'],worksBrake:['Counterweight brake','service'],
 reedSpeaker:['Water steward','service'],reedBrewer:['Brewer','shop'],reedBench:['Brewing bench','service'],
 flatsPost:['Crossing post','service'],flowGauge:['Sluice gauge','service'],flowWheel:['Distribution wheel','service']
};
const INK='#282c24',MUTED='#4a5042',PAPER='#ddc89f';
const SVG_NS='http://www.w3.org/2000/svg';
const gridKey=(x,z)=>Math.floor(x)+','+Math.floor(z);
const seenTile=(s,id,x,z)=>!!s.discovered?.[id]?.[gridKey(x,z)];
const surveyed=s=>new Set(Object.keys(ZONES).filter(id=>Object.values(s.discovered?.[id]??{}).some(Boolean)||s.zone===id));
const toZone=o=>TRAVEL[o.id]?.zone??PORTAL_TARGETS[o.id];
const titleFor=(s,o)=>{
 if(['reedMillCut','roadReedCut'].includes(o.id)&&!supportsMill(s.flow))return 'Mill cut (closed)';
 if(['worksRidge','ridgeWorks'].includes(o.id)&&!s.taken.worksBrake)return 'Shut counterweight gate';
 const id=toZone(o);
 if(id&&HIDDEN_DUNGEONS.has(id)&&!surveyed(s).has(id))return 'Unexplored passage';
 return o.mapLabel||ZONES[id]?.name||o.label||'Passage';
};
function overlap(a,b){
 const x0=Math.max(a.x0,b.x0),x1=Math.min(a.x1,b.x1),z0=Math.max(a.z0,b.z0),z1=Math.min(a.z1,b.z1);
 return x1>x0&&z1>z0?{x0,x1,z0,z1}:null;
}
function floorFor(zone,p){return zone==='hub'&&p.y>=UPPER-.52?'upper':'ground';}
function chartWall(zone,wall,floor){
 if(zone!=='hub')return true;
 if(floor==='upper')return wall.y1>UPPER+.02&&wall.y0<=UPPER+.06;
 return wall.y0<=.13&&wall.y1>.22;
}
function visibleOnFloor(zone,o,floor){return zone!=='hub'||(floor==='upper')===((o.y??0)>=UPPER-.52);}
function cellSet(s,id,p,bounds){
 const raw=new Set(Object.keys(s.discovered?.[id]??{}).filter(k=>s.discovered[id][k]));
 if(p&&Number.isFinite(p.x)&&Number.isFinite(p.z))raw.add(gridKey(p.x,p.z));
 const cells=[];
 for(const key of raw){
  if(!/^-?\d+,-?\d+$/.test(key))continue;
  const [x0,z0]=key.split(',').map(Number);
  const t=overlap({x0,x1:x0+1,z0,z1:z0+1},bounds);
  if(t)cells.push(t);
 }
 return cells;
}
export function localChart(s){
 const zone=s.zone,place=ZONES[zone],p=s.player,bounds=AREA_BOUNDS[zone]??areaBounds(zone),floor=floorFor(zone,p);
 const cells=cellSet(s,zone,p,bounds),solid=[],water=[];
 const realWalls=place?walls(zone,s.open).filter(o=>chartWall(zone,o,floor)):[];
 for(const cell of cells){
  for(const w of realWalls){
   const patch=overlap(cell,w);if(patch)solid.push({...patch,kind:w.kind});
  }
  for(const rect of zone==='sump'?[BASIN]:chapterWater(zone,s.flow)){const patch=overlap(cell,rect);if(patch)water.push(patch);}
 }
 const eligible=(place?.things??[]).filter(o=>visibleOnFloor(zone,o,floor)&&seenTile(s,zone,o.x,o.z));
 const markers=eligible.flatMap(o=>{
  if(o.kind==='portal')return [{id:o.id,x:o.x,z:o.z,label:titleFor(s,o),symbol:'gate'}];
  const service=SERVICES[o.id];
  if(service)return [{id:o.id,x:o.x,z:o.z,label:service[0],symbol:service[1]}];
  return [];
 });
 if(zone==='hub'){
  const x=(STAIR_MIN+STAIR_MAX)/2,z=floor==='upper'?JOIN-.25:FRONT-.23;
  if(seenTile(s,zone,x,z))markers.push({id:'stairs',x,z,label:floor==='upper'?'Stairs to lower hall':'Stairs to upper gallery',symbol:'stairs'});
 }
 return {zone,title:place?.name??'Local chart',outdoor:OUTDOOR.has(zone),floor,bounds,cells,solid,water,markers,player:{x:p.x,z:p.z,yaw:p.yaw},isWaystation:zone==='hub'};
}
export function regionalChart(s){
 const visited=surveyed(s),known=new Set(visited),links=new Map();
 for(const [from,place] of Object.entries(ZONES)){
  if(!visited.has(from))continue;
  for(const o of place.things){
   if(o.kind!=='portal')continue;
   if(['reedMillCut','roadReedCut'].includes(o.id)&&!supportsMill(s.flow))continue;
   if(['worksRidge','ridgeWorks'].includes(o.id)&&!s.taken.worksBrake)continue;
   const dest=toZone(o);
   if(!dest||!ZONES[dest]||!(seenTile(s,from,o.x,o.z)||visited.has(dest)))continue;
   if(HIDDEN_DUNGEONS.has(dest)&&!visited.has(dest))continue;
   known.add(dest);
   const key=[from,dest].sort().join(':');
   if(!links.has(key))links.set(key,{from,to:dest,oneWay:ONE_WAY_PORTALS.has(o.id)});
  }
 }
 return {
  stops:[...known].filter(id=>KNOWN_STOPS[id]).map(id=>{
   const [x,y,symbol]=KNOWN_STOPS[id];
   return {id,x,y,label:ZONES[id].name,current:id===s.zone,visited:visited.has(id),symbol};
  }),
  links:[...links.values()].filter(({from,to})=>KNOWN_STOPS[from]&&KNOWN_STOPS[to])
 };
}

function el(doc,tag,text,cls){
 const n=doc.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n;
}
function glyph(doc,parent,tag,attrs,content){
 const n=doc.createElementNS(SVG_NS,tag);
 for(const [k,v] of Object.entries(attrs??{}))n.setAttribute(k,String(v));
 if(content)n.textContent=content;
 parent.append(n);
 return n;
}
function outline(doc,svg,w,h){
 glyph(doc,svg,'rect',{x:0,y:0,width:w,height:h,rx:6,fill:PAPER});
 glyph(doc,svg,'rect',{x:6,y:6,width:w-12,height:h-12,rx:3,fill:'none',stroke:'#a78a5e','stroke-width':1});
 glyph(doc,svg,'rect',{x:10,y:10,width:w-20,height:h-20,rx:2,fill:'none',stroke:'#bca575','stroke-width':.7});
}
function letter(doc,parent,x,y,value,attrs={}){
 return glyph(doc,parent,'text',{x,y,fill:INK,'font-family':'Georgia, serif','font-size':12,...attrs},value);
}
function compass(doc,svg,x,y){
 const g=glyph(doc,svg,'g',{transform:'translate('+x+' '+y+')','aria-hidden':'true'});
 glyph(doc,g,'circle',{r:15,fill:'none',stroke:'#756541','stroke-width':.85});
 glyph(doc,g,'path',{d:'M0 -13 4 0 0 13 -4 0ZM-12 0 0 -3 12 0 0 3Z',fill:'#8c764f',stroke:INK,'stroke-width':.55});
 glyph(doc,g,'path',{d:'M0 -13 4 0 0 2Z',fill:INK});
 letter(doc,g,0,-19,'N',{'text-anchor':'middle','font-size':10,'font-weight':700});
 return g;
}
function pin(doc,svg,x,y,symbol,size=7,regional=false,unknown=false){
 const g=glyph(doc,svg,'g',{transform:'translate('+x+' '+y+')'});
 const scale=size/7;
 const layer=glyph(doc,g,'g',{transform:'scale('+scale+')'});
 const tones={gate:'#b47538',shop:'#666045',rest:'#6a4d63',service:'#6d624a',stairs:'#805747',town:'#964d36',crossroads:'#536550',dungeon:'#4f4e50'};
 glyph(doc,layer,regional?'rect':'circle',regional?{x:-8,y:-8,width:16,height:16,rx:3,transform:'rotate(45)',fill:unknown?'#d7c397':tones[symbol],stroke:'#f4e4be','stroke-width':1.2}:{r:8.5,fill:tones[symbol],stroke:'#ead5a5','stroke-width':1.1});
 const icon={
  stairs:'M-4 3H-1V0H2V-3H5',
  gate:'M-3 4V-2A3 3 0 0 1 3 -2V4M-4 4H4',
  shop:'M-4 -1H4M-4 -1L-3 -3H3L4 -1M-3 0V3H3V0',
  rest:'M-4 2V0H4V3M-4 3H4M-3 0V-2H-1V0',
  service:'M0 -3V3M-3 0H3',
  town:'M-5 4V-1L-3 -3 -1 -1 -1 4M1 4V-2L3 -4 5 -2 5 4',
  crossroads:'M-4 -3 -1 0 4 -3M-1 0V4',
  dungeon:'M-4 4 -1 -4 2 -2 4 4ZM-1 4V1H1V4'
 }[symbol];
 glyph(doc,layer,'path',{d:icon,stroke:unknown?INK:'#fff0cd','stroke-width':1.1,'stroke-linejoin':'round','stroke-linecap':'round',fill:'none'});
 return g;
}
function viewBox(doc,w,h,label){
 const svg=doc.createElementNS(SVG_NS,'svg');
 for(const [k,v] of Object.entries({viewBox:'0 0 '+w+' '+h,preserveAspectRatio:'xMidYMid meet',class:'cartography-sheet',role:'img','aria-label':label,width:'100%'}))svg.setAttribute(k,v);
 return svg;
}
function drawLocal(doc,m){
 const facing=['north','northeast','east','southeast','south','southwest','west','northwest'][((Math.round((m.player.yaw||0)*4/Math.PI)%8)+8)%8];
 const width=384,height=402,svg=viewBox(doc,width,height,'Explored map of '+m.title+', north up. Facing '+facing+'. '+m.markers.map(p=>p.label).join(', '));
 outline(doc,svg,width,height);
 letter(doc,svg,26,36,m.title,{'font-size':20,'font-weight':700});
 letter(doc,svg,27,54,m.isWaystation?(m.floor==='upper'?'UPPER GALLERY':'LOWER HALL'):'LOCAL SURVEY',{'font-size':9,'font-weight':700,'letter-spacing':'1.8',fill:MUTED});
 compass(doc,svg,width-37,37);
 const {x0,x1,z0,z1}=m.bounds;
 const tile=Math.min(321/(x1-x0),317/(z1-z0)),left=(width-tile*(x1-x0))/2,top=65+(319-tile*(z1-z0))/2;
 const x=v=>left+(v-x0)*tile,y=v=>top+(v-z0)*tile;
 const terrain=(v,f)=>glyph(doc,svg,'rect',{x:x(v.x0),y:y(v.z0),width:(v.x1-v.x0)*tile+.01,height:(v.z1-v.z0)*tile+.01,fill:f});
 glyph(doc,svg,'rect',{x:x(x0),y:y(z0),width:tile*(x1-x0),height:tile*(z1-z0),fill:'#cdb58a',stroke:'#a38760','stroke-width':.8});
 for(const c of m.cells)terrain(c,m.outdoor?'#9d9a76':'#a59677');
 for(const c of m.water)terrain(c,'#729085');
 // Surveyed cells only. Faint grid lines make distance legible without marking unknown walls.
 let grid='';
 for(const c of m.cells)grid+='M'+x(c.x0)+' '+y(c.z1)+'V'+y(c.z0)+'H'+x(c.x1);
 if(grid)glyph(doc,svg,'path',{d:grid,fill:'none',stroke:'#c7baa0','stroke-width':.34});
 for(const c of m.solid)terrain(c,c.kind==='ledge'?'#665e48':'#4b4b3e');
 for(const [i,mk] of m.markers.entries()){
  const g=pin(doc,svg,x(mk.x),y(mk.z),mk.symbol);
  glyph(doc,g,'title',{},mk.label);
  letter(doc,g,7,-7,String(i+1),{stroke:'#e9d8af','stroke-width':2,'paint-order':'stroke','font-size':9,'font-weight':700});
 }
 const arrow=glyph(doc,svg,'g',{transform:'translate('+x(m.player.x)+' '+y(m.player.z)+') rotate('+((m.player.yaw||0)*180/Math.PI)+')'});
 glyph(doc,arrow,'path',{d:'M0 -9 5.5 7 0 4 -5.5 7Z',fill:'#f7eabe',stroke:'#2a261b','stroke-width':1.15});
 return svg;
}
function curve(a,b){
 const mx=(a.x+b.x)/2,my=(a.y+b.y)/2;
 return 'M'+a.x+' '+a.y+' Q'+(mx+(Math.abs(a.x-b.x)<15?12:0))+' '+(my+9)+' '+b.x+' '+b.y;
}
function drawRegion(doc,m){
 const width=424,height=474,svg=viewBox(doc,width,height,'Regional route chart. Known places: '+m.stops.map(p=>p.label).join(', '));
 outline(doc,svg,width,height);
 letter(doc,svg,26,35,'Route Chart',{'font-size':20,'font-weight':700});
 letter(doc,svg,27,53,'SCHEMATIC · NOT TO SCALE',{'font-size':9,'font-weight':700,'letter-spacing':'1.5',fill:MUTED});
 compass(doc,svg,width-39,37);
 // Quiet engraved hills on the parchment, not a claim about terrain layout.
 for(const opts of [[35,303,.75],[72,384,.60],[311,273,.62],[328,412,.51],[88,198,.38],[361,106,.51]]){
  const [hx,hy,k]=opts;
  glyph(doc,svg,'path',{d:'M-27 2l12 -13 8 6 12 -17 12 14 5 -3 9 12m-31 -13 6 -4 5 3m-25 4 4 3',transform:'translate('+hx+' '+hy+') scale('+k+')',stroke:'#a88d62',opacity:.45,fill:'none','stroke-width':1.2});
 }
 const pos=Object.fromEntries(m.stops.map(o=>[o.id,o]));
 for(const l of m.links){
  const a=pos[l.from],b=pos[l.to];if(!a||!b)continue;
  const d=curve(a,b);
  glyph(doc,svg,'path',{d,stroke:'#a38a61','stroke-width':5,fill:'none',opacity:.37});
  glyph(doc,svg,'path',{d,stroke:'#5c644c','stroke-width':1.8,'stroke-dasharray':l.oneWay?'2 5':'7 4','stroke-linecap':'round',fill:'none'});
 }
 for(const stop of m.stops){
  const {id,x,y,label,current,visited,symbol}=stop;
  const g=pin(doc,svg,x,y,symbol,current?8.8:7.1,true,!visited);
  if(current)glyph(doc,g,'circle',{r:15,stroke:'#6a482e','stroke-width':1.4,fill:'none'});
  glyph(doc,g,'title',{},label+(current?' · You are here':visited?' · Visited':' · Signposted'));
  const right=id==='barrow',direct=id==='hub'||id==='inn'||id==='barrow';
  letter(doc,svg,direct?x+(right?-13:12):x,direct?y+22:y+28,label,{
   'text-anchor':direct?(right?'start':'end'):'middle','font-size':12.7,'font-weight':current?700:500,
   stroke:PAPER,'stroke-width':3.4,'paint-order':'stroke'
  });
 }
 return svg;
}
export function makeMapPanel(s,{view='local',onViewChange,document:doc=globalThis.document}={}){
 if(!doc)throw Error('Cartography rendering requires a document');
 const isRegion=view==='region',viewKey=isRegion?'region':'local',panel=el(doc,'section',null,'cartography');
 panel.setAttribute('aria-label','Cartography');
 const toolbar=el(doc,'div',null,'cartography-toolbar');
 toolbar.setAttribute('role','group');toolbar.setAttribute('aria-label','Map view');
 for(const [id,name] of [['local','Local map'],['region','Regional routes']]){
  const b=el(doc,'button',name,'cartography-tab');b.type='button';
  b.dataset.view=id;b.setAttribute('aria-pressed',String(id===viewKey));
  b.addEventListener('click',()=>{
   if(id===viewKey)return;
   if(onViewChange)onViewChange(id);
   else {const next=makeMapPanel(s,{view:id,document:doc});panel.replaceWith(next);next.querySelector('[aria-pressed=true]')?.focus();}
  });
  toolbar.append(b);
 }
 const legend=el(doc,'div',null,'cartography-key');
 const title=el(doc,'h3',isRegion?'Known routes':'Map key');
 const list=el(doc,'ol',null,'cartography-markers'),layout=el(doc,'div',null,'cartography-layout');
 legend.append(title);
 if(isRegion){
  const m=regionalChart(s);
  const ordered=[...m.stops].sort((a,b)=>Number(b.current)-Number(a.current)||a.label.localeCompare(b.label));
  ordered.forEach(o=>{const li=el(doc,'li',o.label);li.append(el(doc,'small',o.current?'You are here':o.visited?'Visited':'Signposted'));list.append(li);});
  legend.append(list,el(doc,'p','Routes are for orientation, not fast travel. Unvisited dungeons stay off the chart.','cartography-note'));
  layout.append(drawRegion(doc,m),legend);
 }else{
  const m=localChart(s);
  for(const [i,o] of m.markers.entries()){
   const li=el(doc,'li',null,'cartography-marker');
   const num=el(doc,'span',String(i+1),'cartography-index');
   li.append(num,el(doc,'span',o.label));list.append(li);
  }
  const key=el(doc,'p','The arrow shows you and the way you’re facing. Dark lines are obstacles.'+(m.water.length?' Blue-green is flooded ground.':''),'cartography-note');
  legend.append(key);
  if(m.markers.length)legend.append(list);
  else legend.append(el(doc,'p','No services or exits charted yet.','cartography-note'));
  legend.append(el(doc,'p','Only ground you’ve surveyed is drawn.','cartography-note'));
  layout.append(drawLocal(doc,m),legend);
 }
 panel.append(toolbar,layout);
 return panel;
}
