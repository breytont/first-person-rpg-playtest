import {chapterWater,supportsGarden,supportsMill} from './waterline.mjs';
import {W,Z,UPPER,STEPS,FRONT,JOIN,STAIR_MIN,STAIR_MAX,ZONES,BASIN,ENEMY_TYPES} from './world.mjs';
import {CAST,PERSON_ATLAS,FOE_ATLAS,FOE_ROWS,INNKEEPER,PERSON_WALK_ATLAS,PERSON_WALK_ROWS} from './cast.mjs';
import {residentPose} from './frontier.mjs';
import {createSpriteMotion,enemyMotion,personMotion,personVertex,effectMotion,GUARDIAN_WALK_ATLAS} from './sprite-motion.mjs';
const STEP_COUNT=STEPS;
const SENTRY_ROWS=Object.freeze({scout:0,lookout:1});
const COLLIDERS=[[-6.18,-5.65,-3.95,-3.42],[5.62,6.15,-3.95,-3.42],[-6.18,-5.65,.80,1.33],[5.62,6.15,.80,1.33]];
const S=[.30,.33,.31], R=[.41,.36,.28], D=[.25,.28,.27], B=[.23,.36,.32], GOLD=[.75,.51,.22], FIRE=[1,.55,.17];
const norm=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const dot=(a,b)=>a.reduce((r,x,i)=>r+x*b[i],0);
function matrix(p,a){
 const f=[Math.sin(p.yaw)*Math.cos(p.pitch),Math.sin(p.pitch),-Math.cos(p.yaw)*Math.cos(p.pitch)], s=norm(cross(f,[0,1,0])),u=cross(s,f);
 const eye=[p.x,(p.viewY??p.y+1.61)+(p.bob??0),p.z];
 const V=[s[0],u[0],-f[0],0,s[1],u[1],-f[1],0,s[2],u[2],-f[2],0,-dot(s,eye),-dot(u,eye),dot(f,eye),1];
 const h=1.42,n=.045,k=48,P=[h/a,0,0,0,0,h,0,0,0,0,(k+n)/(n-k),-1,0,0,2*k*n/(n-k),0];
 const m=new Float32Array(16);
 for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let i=0;i<4;i++)m[c*4+r]+=P[i*4+r]*V[c*4+i];
 return {m,s};
}
const vertex=`
attribute vec3 pos;
attribute vec3 normal;
attribute vec3 tint;
attribute vec3 extra;
uniform mat4 transform;
varying vec3 world, n, c, e;
void main(){world=pos;n=normal;c=tint;e=extra;gl_Position=transform*vec4(pos,1.);}
`;
const fragment=`
precision mediump float;
varying vec3 world,n,c,e;
uniform vec3 eye;
uniform sampler2D tex, materialTex;
uniform float materialsReady;
uniform float t, crypt;
float lamp(vec3 p){vec3 d=world-p;return max(0.,1.-length(d)/4.8);}
float hash(vec2 p){return fract(sin(dot(p,vec2(127.13,311.7)))*4158.3);}
vec3 atmosphereTile(vec2 uv,vec2 tile){
 vec2 pixel=floor(fract(uv)*64.);
 return texture2D(materialTex,(tile*64.+pixel+.5)/128.).rgb;
}
void main(){
 vec3 color=c;
 if((e.z>2.5&&e.z<3.5)||(e.z>6.5&&e.z<7.5)){vec4 sample=texture2D(tex,e.xy);if(sample.a<.50)discard;color=sample.rgb*c;}
 if(materialsReady>.5&&e.z<.5){
   bool floorFace=abs(n.y)>.5;
   vec2 uv=floorFace?world.xz:vec2(abs(n.x)>.5?world.z:world.x,-world.y);
   color*=atmosphereTile(uv/(floorFace?1.46:1.80),floorFace?vec2(1.,0.):vec2(0.,0.))*1.46;
 }else if(e.z<.5){
   vec2 uv=abs(n.y)>.5?world.xz:vec2(abs(n.x)>.5?world.z:world.x,world.y);
   vec2 sz=abs(n.y)>.5?vec2(1.20,1.30):vec2(1.26,.59);
   vec2 q=uv/sz;q.x+=mod(floor(q.y),2.)*.5;
   vec2 seam=fract(q);float border=smoothstep(.01,.038,min(min(seam.x,1.-seam.x),min(seam.y,1.-seam.y)));
   float grain=hash(floor(uv*43.)),v=hash(floor(q));
   color*=mix(.46, .88+v*.23+grain*.13, border);
 }
 if(e.z>3.5&&e.z<4.5){
   vec2 p=world.xz;float r=sin(p.y*8.+p.x*3.7+t*.9),q=sin(p.x*10.1-p.y*4.1-t*1.1);
   float ripple=smoothstep(.88,1.16,r*.76+q*.38);
   color=color*(.82+.21*r+.13*q)+vec3(.07,.17,.16)*ripple;
 }
 if(e.z>4.5&&e.z<5.5&&materialsReady>.5){color*=atmosphereTile(world.xz/3.4,vec2(1.,1.))*1.45;}
 else if(e.z>4.5&&e.z<5.5){
   vec2 uv=world.xz;float grit=hash(floor(uv*42.)),patch=sin(uv.x*2.2+uv.y*.4)*sin(uv.y*1.8-uv.x*.35);
   color*=.88+grit*.23+patch*.12;
   color+=smoothstep(.58,.86,patch)*vec3(.024,.028,.006);
 }
 if(e.z>5.5&&e.z<6.5&&materialsReady>.5){
   vec2 uv=abs(n.y)>.5?world.xz:vec2(abs(n.x)>.5?world.z:world.x,-world.y);
   color*=atmosphereTile(uv/vec2(1.24,2.20),vec2(0.,1.))*1.43;
 }else if(e.z>5.5&&e.z<6.5){
   vec2 uv=abs(n.y)>.5?world.xz:vec2(abs(n.x)>.5?world.z:world.x,world.y);
   float plank=fract(uv.x/.31),grain=hash(floor(uv*vec2(58.,9.)));
   color*=mix(.68,.91+grain*.19,smoothstep(.0,.09,min(plank,1.-plank)));
 }
 if(e.z>7.5&&e.z<8.5&&materialsReady>.5){
  vec2 uv=abs(n.y)>.5?world.xz:vec2(abs(n.x)>.5?world.z:world.x,-world.y);
  color*=atmosphereTile(uv/1.62,vec2(1.,1.))*1.35;
 }
 if(e.z>8.5&&materialsReady>.5){
   // The faces cut into the quarry have narrow stone strata; the yard floor
   // keeps its earth texture. Layer cracks stay attached to model coordinates.
   vec2 face=vec2(abs(n.x)>.5?world.z:world.x,-world.y);
   vec2 uv=abs(n.y)>.5?world.xz:face;
   float grain=hash(floor(uv*27.));
   float wave=face.y*3.8+sin(face.x*.86)*.18+sin(face.x*2.91)*.07;
   float seam=smoothstep(.025,.14,fract(wave));
   float layer=hash(vec2(floor(wave),11.0));
   vec3 stone=atmosphereTile(uv/2.35,vec2(1.,1.));
   color*=(.66+.29*seam+.10*layer+.14*grain)*(vec3(.61)+stone*.68);
 }
 float pale=.71+max(0.,dot(normalize(n),normalize(vec3(-.45,.85,.4))))*.48;
 float fi=.83+.09*sin(t*9.)+.06*sin(t*17.);
 float warm=fi*(lamp(vec3(-5.8,2.5,4.2))+lamp(vec3(5.75,2.7,3.7))+lamp(vec3(-5.8,4.8,-5.4))+lamp(vec3(5.75,4.8,-5.4))+lamp(vec3(.0,1.95,-7.15)));
 warm=mix(warm,fi*(lamp(vec3(-4.6,2.5,3.6))+lamp(vec3(2.2,2.3,1.0))+lamp(vec3(2.4,2.2,-5.5))+lamp(vec3(-5.2,2.5,-5.4))),clamp(crypt,0.,1.));
 warm=mix(warm,fi*(lamp(vec3(-5.5,2.25,2.8))+lamp(vec3(5.75,2.25,-1.7))+lamp(vec3(-.4,2.2,-6.2))+lamp(vec3(-5.5,2.2,-5.2))),step(1.5,crypt));
 if(crypt>8.5)warm=fi*(lamp(vec3(-1.30,1.65,6.83))+lamp(vec3(-4.51,1.65,1.10))+lamp(vec3(3.48,1.65,1.65))+lamp(vec3(-7.01,1.65,-6.24))+lamp(vec3(2.82,1.65,-7.43)));
 float fog=clamp((length(eye-world)-5.)*.035,0.,.54);
 float day=max(step(2.5,crypt)*(1.-step(4.5,crypt)),step(7.5,crypt)*(1.-step(8.5,crypt)));
 if(day>.5)warm=0.;
 if(crypt>5.5)warm=fi*(lamp(vec3(0.,1.,-4.70))+lamp(vec3(-2.5,1.65,-2.6))*.6);
 if(crypt>6.5&&crypt<7.5)warm=fi*(lamp(vec3(-1.32,1.65,5.96))+lamp(vec3(3.31,1.65,2.32))+lamp(vec3(5.88,1.65,-2.0))+lamp(vec3(-5.12,1.65,-3.44))+lamp(vec3(4.38,1.65,-6.70)));
 vec3 ambient=mix(vec3(.89,.95,1.0),vec3(1.14,1.10,.95),day);
 if(crypt>7.5&&crypt<8.5)ambient=vec3(.93,1.06,1.02);
 vec3 rgb=color*pale*(ambient+warm*vec3(.52,.27,.03));
 if(e.z>1.5&&e.z<2.5)rgb=color*(1.1+fi*.3);
 if(e.z>6.5&&e.z<7.5)rgb=color*1.08;
 gl_FragColor=vec4(mix(rgb,mix(vec3(.065,.088,.090),vec3(.46,.57,.49),day),fog),1.);
}
`;
function compile(gl,type,src){
 const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
 if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s
}
function build(gl){
 const p=gl.createProgram();gl.attachShader(p,compile(gl,gl.VERTEX_SHADER,vertex));gl.attachShader(p,compile(gl,gl.FRAGMENT_SHADER,fragment));gl.linkProgram(p);
 if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return p
}
const sides=[
 [[1,0,0],[[1,-1,-1],[1,-1,1],[1,1,1],[1,1,-1]]],
 [[-1,0,0],[[-1,-1,1],[-1,-1,-1],[-1,1,-1],[-1,1,1]]],
 [[0,1,0],[[-1,1,-1],[1,1,-1],[1,1,1],[-1,1,1]]],
 [[0,-1,0],[[-1,-1,1],[1,-1,1],[1,-1,-1],[-1,-1,-1]]],
 [[0,0,1],[[1,-1,1],[-1,-1,1],[-1,1,1],[1,1,1]]],
 [[0,0,-1],[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1]]]
];
const idx=[0,1,2,0,2,3];
function cube(a,xyz,size,c,material=0,parent=null,roll=0,pitch=0){
 const cy=Math.cos(roll),sy=Math.sin(roll),cs=Math.cos(parent?.yaw||0),ss=Math.sin(parent?.yaw||0);
 function rot([x,y,z]){const X=x*cy-y*sy,Y=x*sy+y*cy;const Z=z*cp+Y*sp, H=Y*cp-z*sp;return [X*cs-Z*ss,H,X*ss+Z*cs]}
 const cp=Math.cos(pitch),sp=Math.sin(pitch);
 const ctr=parent?[
 parent.x+xyz[0]*cs-xyz[2]*ss,parent.y+xyz[1],parent.z+xyz[0]*ss+xyz[2]*cs
 ]:xyz;
 for(const [n,pts] of sides)for(const i of idx){
  const q=rot(pts[i].map((t,j)=>t*size[j]*.5));
  a.push(...q.map((x,j)=>x+ctr[j]),...rot(n),...c,0,0,material);
 }
}
function box(a,x,y,z,w,h,d,c,m=0){cube(a,[x,y,z],[w,h,d],c,m)}
function hub(){
 const a=[];
 box(a,0,-.14,0,14,.28,16,S);
 box(a,0,6.92,0,14,.32,16,D);
 box(a,-6.88,3.4,0,.3,7.0,16.5,S);
 box(a,6.88,3.4,0,.3,7.0,16.5,S);
 box(a,0,3.4,-7.85,14,7.0,.3,S);
 box(a,0,3.4,7.85,14,7.0,.3,S);
 box(a,0,UPPER-.16,(JOIN-7.67)/2,13.8,.32,7.67+JOIN,R);
 box(a,0,UPPER-.16,JOIN-.065,13.6,.34,.15,R,1);
 box(a,0,UPPER-.35,JOIN-.11,13.65,.12,.18,D,1);
 for(let i=0;i<STEP_COUNT;i++){
  const d=(FRONT-JOIN)/STEP_COUNT, z=FRONT-(i+.5)*d, y=UPPER*(i+1)/STEP_COUNT;
  box(a,(STAIR_MIN+STAIR_MAX)/2,y/2,z,STAIR_MAX-STAIR_MIN,y,d+.003,R);
  box(a,(STAIR_MIN+STAIR_MAX)/2,y-.027,z+d/2-.035,STAIR_MAX-STAIR_MIN,.055,.07,[.54,.45,.31],1);
 }
 for(let k=0;k<2;k++){
  const [x0,x1,z0,z1]=COLLIDERS[k],x=(x0+x1)/2,z=(z0+z1)/2;
  box(a,x,1.47,z,.53,2.94,.53,D);
  for(const y of [.12,2.77,2.97])box(a,x,y,z,.70,.20,.70,R);
 }
 function post(x,z,y){box(a,x,y+.39,z,.10,.79,.10,[.24,.21,.15],1);box(a,x,y+.77,z,.14,.12,.14,GOLD,1)}
 for(const [x0,x1] of [[-6.65,STAIR_MIN],[STAIR_MAX,6.65]]){
  box(a,(x0+x1)/2,UPPER+.74,JOIN,x1-x0,.12,.12,GOLD,1);
  box(a,(x0+x1)/2,UPPER+.25,JOIN,x1-x0,.06,.07,[.29,.26,.21],1);
  for(let x=x0+.06;x<x1;x+=.55)post(x,JOIN,UPPER);
 }
 for(const x of [STAIR_MIN-.09,STAIR_MAX+.09]){
  for(let i=0;i<=6;i++){const t=i/6;post(x,FRONT+(JOIN-FRONT)*t,UPPER*t);}
  cube(a,[x,.75+UPPER*.5,(FRONT+JOIN)*.5],[.13,.13,Math.hypot(UPPER,FRONT-JOIN)],GOLD,1,null,0,Math.atan2(UPPER,FRONT-JOIN));
 }
 for(const x of [-6.70,6.70]){
  for(const y of [.66,3.37,5.93])box(a,x,y,0,.12,.14,15.1,R);
 }
 for(const x of [-2.17,2.17]){
  box(a,x,5.50,-7.64,1.03,1.62,.055,B,1);
  box(a,x,6.30,-7.58,1.24,.10,.09,GOLD,1);
  box(a,x,5.22,-7.60,.11,.82,.06,[.57,.57,.34],1);
  box(a,x,4.76,-7.59,1.03,.09,.065,GOLD,1);
 }
 // Distinct landmarks seen from above and below the gallery.
 box(a,0,.19,-6.08,1.88,.37,1.12,D);box(a,0,.407,-6.08,2,.08,1.21,R);
 box(a,0,UPPER+.17,-7.32,1.88,.34,.54,D);
 for(const [x,y,z] of [[-5.8,2.5,4.2],[5.75,2.7,3.7],[-5.8,4.8,-5.4],[5.75,4.8,-5.4],[0,1.95,-7.15]]){
  box(a,x,y-.35,z,.10,.60,.10,[.30,.23,.15],1);
  box(a,x,y-.02,z,.29,.12,.26,GOLD,1);
  box(a,x,y+.14,z,.15,.22,.15,FIRE,2);
  box(a,x,y+.19,z,.08,.25,.08,[1,.79,.36],2);
 }
 return new Float32Array(a);
}
function drawSpriteFrame(wind,down,walking){
 const cv=document.createElement('canvas');cv.width=48;cv.height=64;const g=cv.getContext('2d');
 const fill=(color,x,y,w,h)=>{g.fillStyle=color;g.fillRect(x,y,w,h)};
 const poly=(color,p)=>{g.fillStyle=color;g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill()};
 if(down){poly('#4b574d',[[2,59],[7,54],[29,54],[39,58],[45,59],[45,64],[3,64]]);fill('#b9a06b',27,55,8,4);return cv;}
 poly('#222d2b',[[13,17],[36,17],[41,42],[36,53],[36,63],[26,63],[23,49],[20,63],[10,63],[10,50],[6,43]]);
 poly('#47665c',[[13,20],[34,18],[37,42],[31,47],[15,46],[9,42]]);
 poly('#778e7b',[[15,20],[33,19],[30,26],[22,32],[15,30]]);
 poly('#29413b',[[18,29],[27,28],[32,40],[24,46],[15,43]]);
 fill('#af8b50',12,39,23,3);fill('#dec28c',21,39,6,4);
 fill('#263631',11,46,9,15-(walking?3:0));fill('#435c51',27,46,8,15-(walking?0:3));
 poly('#293a34',[[15,17],[16,8],[21,4],[30,4],[35,12],[32,21],[24,24],[17,21]]);
 poly('#648176',[[19,12],[30,10],[33,15],[30,20],[24,21],[18,17]]);
 poly('#988a63',[[18,10],[12,9],[9,3],[15,4],[21,9]]);poly('#988a63',[[29,10],[35,5],[40,3],[37,9],[32,13]]);
 fill(wind?'#fff3a1':'#e4b777',21,14,3,2);fill(wind?'#fff3a1':'#e4b777',27,14,3,2);
 if(wind){poly('#778e7b',[[31,23],[35,19],[37,5],[43,5],[44,22],[37,31]]);fill('#c4974b',40,3,3,13);poly('#c7cdba',[[36,2],[46,0],[48,5],[40,9]]);}
 else{poly('#6c8679',[[32,21],[40,26],[42,40],[35,42],[30,32]]);fill('#c4974b',39,36,3,22);poly('#c7cdba',[[37,36],[46,33],[48,38],[41,43]]);}
 poly('#4e695e',[[12,21],[5,28],[3,43],[10,45],[16,32]]);
 return cv
}
function crypt(open){
 const a=[],moss=[.21,.29,.25],dark=[.22,.26,.25],rock=[.31,.38,.33],tone=[.39,.42,.30];
 box(a,0,-.15,0,2*(W+.25),.30,2*(Z+.25),moss);
 box(a,0,4.36,0,2*(W+.25),.20,2*(Z+.25),dark);
 for(const x of [-W-.09,W+.09])box(a,x,2.18,0,.18,4.36,2*(Z+.24),rock);
 for(const z of [-Z-.09,Z+.09])box(a,0,2.18,z,2*(W+.24),4.36,.18,rock);
 for(const w of ZONES.crypt.walls){
  const x=(w.x0+w.x1)/2,z=(w.z0+w.z1)/2,y=(w.y0+w.y1)/2;
  if(w.kind==='gate'){
   box(a,x,3.32,z,w.x1-w.x0,.24,.4,tone);
   if(!open){
    for(let i=0;i<8;i++)box(a,w.x0+.13+i*.245,1.57,z,.065,3.16,.08,GOLD,1);
    for(const h of [.40,1.61,2.75])box(a,x,h,z,w.x1-w.x0,.10,.11,[.40,.31,.21],1);
   }
  }else{
   box(a,x,y,z,w.x1-w.x0,w.y1-w.y0,w.z1-w.z0,w.kind==='plinth'?R:rock);
   if(w.kind==='plinth')box(a,x,w.y1+.025,z,w.x1-w.x0+.09,.08,w.z1-w.z0+.09,tone);
  }
 }
 for(const [x,z] of [[-4.60,3.65],[2.25,1.0],[2.40,-5.55],[-5.20,-5.40]]){
  box(a,x,.90,z,.32,1.80,.30,dark);
  box(a,x,1.78,z,.48,.12,.44,GOLD,1);
  box(a,x,1.94,z,.20,.26,.19,FIRE,2);
  box(a,x,2.09,z,.10,.19,.11,[1,.75,.34],2);
 }
 for(const x of [-1.58,1.58]){
  box(a,x,1.73,-.37,.23,3.46,.42,tone);
  box(a,x,3.35,-.42,.36,.25,.50,GOLD,1);
 }
 box(a,0,3.40,-.32,3.40,.27,.54,tone);
 return new Float32Array(a)
}
function sump(){
 const a=[],stone=[.29,.35,.32],dark=[.22,.28,.27], wet=[.16,.33,.31],edge=[.34,.42,.36];
 box(a,0,-.18,0,2*(W+.25),.36,2*(Z+.25),stone);
 box(a,0,3.64,0,2*(W+.25),.22,2*(Z+.25),dark);
 for(const x of [-W-.09,W+.09])box(a,x,1.86,0,.18,3.72,2*(Z+.24),stone);
 for(const z of [-Z-.09,Z+.09])box(a,0,1.86,z,2*(W+.24),3.72,.18,stone);
 const b=BASIN;
 box(a,(b.x0+b.x1)/2,.012,(b.z0+b.z1)/2,b.x1-b.x0,.024,b.z1-b.z0,wet,4);
 for(const x of [b.x0-.105,b.x1+.105]){
  box(a,x,.019,(b.z0+b.z1)/2,.18,.037,b.z1-b.z0+.18,edge,1);
  for(let i=0;i<4;i++)box(a,x+(x<0?-.8:.8),3.20,b.z0+1.0+2.1*i,1.25,.30,.18,edge);
 }
 for(const w of ZONES.sump.walls){
  const x=(w.x0+w.x1)/2,z=(w.z0+w.z1)/2;
  box(a,x,w.y1/2,z,w.x1-w.x0,w.y1,w.z1-w.z0,w.kind==='pillar'?edge:dark);
  box(a,x,w.y1,z,w.x1-w.x0+.16,.13,w.z1-w.z0+.12,edge);
 }
 for(const [x,z] of [[-5.48,2.86],[5.73,-1.74],[-.48,-6.20],[-5.53,-5.17]]){
  box(a,x,1.03,z,.20,2.06,.20,dark);
  box(a,x,2.10,z,.38,.16,.34,GOLD,1);
  box(a,x,2.23,z,.17,.24,.16,FIRE,2);
  box(a,x,2.33,z,.10,.18,.11,[1,.75,.40],2);
 }
 // Low pipe runs and hand-laid brick paving distinguish the annex from the vault.
 for(const x of [-6.55,6.55])for(const y of [.34,2.90])box(a,x,y,0,.19,.17,15.14,[.30,.33,.28],1);
 return new Float32Array(a);
}
function peakedRoof(a,x,z,base,wide,deep,pitch,c){
 const x0=x-wide/2,x1=x+wide/2,z0=z-deep/2,z1=z+deep/2,H=base+pitch;
 function face(points,n){for(const i of (points.length===4?idx:[0,1,2]))a.push(...points[i],...norm(n),...c,0,0,1);}
 face([[x0,base,z0],[x, H,z0],[x,H,z1],[x0,base,z1]],[-pitch,wide/2,0]);
 face([[x,H,z0],[x1,base,z0],[x1,base,z1],[x,H,z1]],[pitch,wide/2,0]);
 face([[x0,base,z1],[x1,base,z1],[x,H,z1]],[0,0,1]);
 face([[x1,base,z0],[x0,base,z0],[x,H,z0]],[0,0,-1]);
}
function tree(a,x,z,scale){
 box(a,x,.85*scale,z,.18*scale,1.7*scale,.20*scale,[.37,.28,.16],1);
 peakedRoof(a,x,z,1.10*scale,1.11*scale,1.05*scale,1.65*scale,[.22,.33,.22]);
 peakedRoof(a,x,z,1.45*scale,.85*scale,.82*scale,1.75*scale,[.29,.42,.27]);
}
function arrivalCourt(){
 const a=[],stone=[.52,.48,.38],dirt=[.45,.43,.30],timber=[.48,.30,.17];
 box(a,0,-.135,0,31,.22,32,[.34,.41,.28],5);
 box(a,0,-.027,-.05,3.06,.044,15.6,dirt,5);
 box(a,-3.62,-.022,-2.13,4.32,.048,4.3,[.44,.37,.28],5);
 box(a,3.77,-.026,.92,3.93,.043,4.45,[.43,.44,.29],5);
 for(const w of ZONES.arrival.walls){
  const wdt=w.x1-w.x0,d=w.z1-w.z0,x=(w.x0+w.x1)/2,z=(w.z0+w.z1)/2;
  box(a,x,w.y1/2,z,wdt,w.y1,d,w.kind==='bench'?timber:stone,w.kind==='bench'?6:0);
  if(w.kind==='stone')box(a,x,w.y1+.045,z,wdt+.12,.10,d+.12,[.59,.55,.43]);
  if(w.kind==='ledge')box(a,x,w.y1-.045,z,wdt+.09,.085,d+.08,[.64,.53,.34]);
 }
 for(const side of [-1,1]){
  box(a,side*1.02,1.32,-6.86,.35,2.64,.48,stone);
  box(a,side*2.24,1.31,-6.55,.47,.80,.072,[.44,.23,.16],1);
  for(let i=0;i<4;i++)tree(a,side*(7.1+i*.68),5.8-i*3.45,1.16+.13*(i%2));
 }
 box(a,0,2.65,-6.86,2.45,.28,.49,stone);
 for(let z=-5;z<=6;z+=1.17)box(a,0,-.008,z,1.67,.014,.66,[.56,.51,.39],5);
 return a;
}
function ridgeTrail(){
 const a=[];
 box(a,0,-.135,0,34,.22,35,[.35,.42,.29],5);
 const trail=[[0,6.8],[.7,5.26],[1.85,3.78],[2.54,2.01],[3.15,.16],[3.36,-2.91],[3.4,-5.34],[4.72,-6.12],[6.20,-6.96],[8.28,-8.18]];
 layTrail(a,trail,1.42,[.52,.46,.33]);
 if(ZONES.ridge.things.some(o=>o.id==='ridgeQuarry')){
  // Worn wheel ruts branch behind the watch arch, leaving its overlook trail intact.
  const quarrySpur=[[3.4,-5.34],[3.7,-5.60],[2.88,-6.46],[-.55,-6.45],[-4.99,-6.51],[-5.25,-7.18],[-7.65,-7.18],[-7.72,-8.30]];
  layTrail(a,quarrySpur,1.04,[.48,.43,.33]);
  for(const dx of [-.31,.31])layTrail(a,quarrySpur.map(([x,z])=>[x,z+dx]),.12,[.43,.39,.29],-.011);
 }
 box(a,2.33,-.020,-4.42,3.34,.041,4.03,[.48,.44,.34],5);
 // The rim is traced by low rocks while land and treelines continue beyond it.
 for(const [x,z,w,d,h] of [[-16,-15,18,14,3.23],[17,-15,23,14,3.6],[-16,-25,28,14,5.5],[12,-28,30,15,5.8]]){
  peakedRoof(a,x,z,-.3,w,d,h,[.41,.49,.41]);
 }
 for(const w of ZONES.ridge?.walls??[]){
  const wd=w.x1-w.x0,d=w.z1-w.z0,x=(w.x0+w.x1)/2,z=(w.z0+w.z1)/2;
  const base=w.y0??0, h=w.y1-base;
  box(a,x,base+h*.5,z,wd,h,d,w.kind==='ledge'?[.48,.45,.34]:[.43,.46,.39],w.kind==='stone'?0:8);
  if(w.kind==='stone')box(a,x,w.y1+.05,z,wd+.11,.10,d+.05,[.58,.56,.44]);
 }
 for(const [x,z,scale] of [[-7,6,1.3],[11.7,3.5,1.64],[-10.8,-3,1.54],[11.1,-5,1.91],[-4.4,-11.2,1.7],[3.5,-12.1,1.54],[-10.8,-6,1.65]])tree(a,x,z,scale);
 return a;
}
function layTrail(a,points,width,tint,level=-.018){
 for(let i=1;i<points.length;i++){
  const [x,z]=points[i-1],[xx,zz]=points[i],dx=xx-x,dz=zz-z;
  cube(a,[0,0,0],[width,.035,Math.hypot(dx,dz)+width*.34],tint,5,
   {x:(x+xx)/2,y:level+(i%3)*.002,z:(z+zz)/2,yaw:Math.atan2(-dx,dz)});
 }
}
function quarryYard(){
 const a=[], earth=[.44,.39,.32],dust=[.57,.50,.40],timber=[.35,.27,.20], face=[.54,.49,.43];
 // A worn bowl of stone and ochre dust, with narrow screen-side shortcuts.
 box(a,0,-.135,0,36,.22,36,earth,5);
 for(const [x,z,w,d,h] of [[-13.6,-1,10.6,21,4.8],[13.55,-3.4,11,20,5.9],[-9.1,-14,13.6,10,5.8],[6.3,-15.5,18.1,12,7.2]]){
  peakedRoof(a,x,z,-.30,w,d,h,[.44,.44,.40]);
 }
 layTrail(a,[[0,6.95],[0,4.36],[-3.02,2.02],[-4.59,.55],[-4.65,-3.37],[-2.40,-5.25],[.53,-6.43]],1.87,dust);
 layTrail(a,[[0,4.36],[2.98,2.28],[4.55,.29],[4.95,-3.51],[3.32,-5.17],[.53,-6.43]],1.16,[.50,.44,.35]);
 const z=ZONES.quarry;
 for(const w of z.walls){
  const wd=w.x1-w.x0,dp=w.z1-w.z0,x=(w.x0+w.x1)/2,z=(w.z0+w.z1)/2,base=w.y0??0,h=w.y1-base;
  const wood=['timber','screen','bench'].includes(w.kind), natural=['rock','ledge','rubble','spoil'].includes(w.kind);
  box(a,x,base+h*.5,z,wd,h,dp,wood?timber:natural?[.62,.59,.54]:face,wood?6:natural?9:0);
  if(natural)box(a,x,w.y1+.022,z,wd*.95,.065,dp*.89,[.55,.50,.44],8);
  if(w.kind==='screen')for(let i=0;i<4;i++){
   const along=wd>dp, n=-.45+.30*i;
   box(a,x+(along?n*wd:0),base+h*.5,z+(along?0:n*dp),along?.09:wd+.055,h+.07,along?dp+.055:.09,timber,6);
  }
  if(w.kind==='stone')box(a,x,w.y1+.036,z,wd+.08,.084,dp+.08,[.58,.53,.46],0);
 }
 const bench=z.things.find(o=>o.id==='quarrySurvey');
 if(bench){
  const {x,z}=bench;
  box(a,x,-.010,z+1.00,3.70,.036,3.57,[.59,.53,.44],0);
  // Three-sided roof marks the survey desk without gating either approach.
  for(const dx of [-1.52,1.52])for(const dz of [-1.39,.71])box(a,x+dx,1.27,z+dz,.13,2.54,.14,timber,6);
  box(a,x,2.51,z-.36,3.20,.20,2.24,timber,6);
  peakedRoof(a,x,z-.36,2.62,3.69,2.65,.44,[.41,.29,.21]);
  for(const dx of [-1.15,1.15])box(a,x+dx,.31,z-.35,.52,.60,.54,[.48,.38,.30],6);
 }
 for(const [x,z,k] of [[-11,-5,1.5],[10.28,-7.4,1.65],[11.2,2.86,1.39],[-10.4,6.4,1.65],[-6.46,-10.9,1.45]])tree(a,x,z,k);
 return new Float32Array(a);
}
function liftworks(){
 const a=[],stone=[.40,.38,.32],cut=[.53,.52,.46], timber=[.32,.25,.20], iron=[.33,.34,.30];
 box(a,0,-.135,-.55,15.40,.27,15.62,stone,0);
 box(a,0,3.50,-.55,15.40,.25,15.62,[.27,.28,.25],0);
 for(const w of ZONES.works.walls){
  const width=w.x1-w.x0,depth=w.z1-w.z0,x=(w.x0+w.x1)/2,z=(w.z0+w.z1)/2;
  const material=w.kind==='screen'?6:w.kind==='rock'?9:0;
  box(a,x,w.y1*.5,z,width,w.y1,depth,w.kind==='screen'?timber:w.kind==='rock'?cut:stone,material);
  if(w.kind==='stone'||w.kind==='rock')box(a,x,w.y1+.015,z,width+.042,.06,depth+.042,[.46,.44,.37],0);
 }
 for(const z of [5.50,3.12,.74,-1.65,-3.98,-6.35]){
  box(a,0,3.25,z,14.94,.26,.33,timber,6);
  for(const x of [-7.21,7.21])box(a,x,1.62,z,.20,3.23,.23,timber,6);
 }
 // The iron cart road runs to the old drum house; the east service walkway
 // is made readable by lighter planks and a separate chain of lanterns.
 const rails=[[0,6.38],[-.45,4.71],[-2.86,3.14],[-2.97,1.24],[-2.22,.09],[-1.56,-1.03],[-1.01,-2.28],[-.83,-3.89],[-.29,-4.91]];
 for(let i=1;i<rails.length;i++){
  const [x,z]=rails[i-1],[xx,zz]=rails[i],dx=xx-x,dz=zz-z,length=Math.hypot(dx,dz),yaw=Math.atan2(-dx,dz);
  const at={x:(x+xx)/2,y:0,z:(z+zz)/2,yaw};
  for(const side of [-1,1])cube(a,[side*.44,.048,0],[.062,.067,length+.08],iron,1,at);
  for(let t=-length/2+.19;t<length/2;t+=.39)cube(a,[0,.017,t],[1.14,.034,.12],timber,6,at);
 }
 for(const [x,z,wd,dp] of [[3.95,2.69,1.55,5.95],[4.48,-3.07,1.55,5.70],[4.76,-6.47,1.68,1.82]]){
  box(a,x,.014,z,wd,.03,dp,[.48,.36,.24],6);
  for(const side of [-1,1])box(a,x+side*wd*.48,.04,z,.05,.047,dp,[.48,.41,.28],1);
 }
 for(const x of [-1.06,.05,1.14]){
  box(a,x,3.02,-5.20,.033,.33,.033,iron,1);
  box(a,x,2.53,-5.20,.06,.67,.045,iron,1);
 }
 return new Float32Array(a);
}
function reeds(a,x,z,n=3){
 for(let i=0;i<n;i++){
  const dx=(i-(n-1)*.5)*.13,h=.34+(i%3)*.13;
  cube(a,[x+dx,h*.49,z+(i%2)*.07],[.035,h,.05],[.34+(i%2)*.06,.43,.27],1,null,dx*.97);
  cube(a,[x+dx*.98,h-.035,z+(i%2)*.07],[.068,.18,.057],[.43,.34,.24],1,null,dx*.96);
 }
}
function wheel(a,x,y,z,r,time=0){
 const oak=[.40,.29,.19],iron=[.53,.48,.35];
 box(a,x,y,z,.32,.32,.34,iron,1);
 for(let i=0;i<10;i++){
  const f=i*Math.PI*.2+time,u=Math.cos(f),v=Math.sin(f);
  cube(a,[x+u*r*.46,y+v*r*.46,z],[r*.94,.084,.10],oak,6,null,f);
  cube(a,[x+u*r,y+v*r,z],[r*.63,.16,.20],oak,6,null,f+Math.PI/2);
 }
}
function waterlineScene(zone){
 const a=[],outdoor=zone!=='sluice',settled=zone==='reedbank',area=ZONES[zone],terrain=[.35,.43,.34];
 if(outdoor){
  box(a,0,-.135,-.4,36,.24,36,terrain,5);
  for(const [x,z,w,d,h] of [[-16,-15,12,12,4.1],[17,-14,16,12,4.6],[-18,7,12,18,3.5],[14,-21,21,16,5.6],[-17,-22,19,18,6.0]])peakedRoof(a,x,z,-.1,w,d,h,[.43,.52,.46]);
  for(const [x,z,k] of [[-9.8,7.7,1.67],[10.44,5.6,1.55],[-10.44,-1,1.74],[11.05,-1,1.57],[-10.3,-8.7,1.38],[11.62,-9.15,1.69],[-4.32,-12.1,1.43],[4.07,-13.3,1.41]])tree(a,x,z,k);
  if(settled){
   layTrail(a,[[0,9.49],[0,6.40],[-.15,3.0],[.15,-1.9],[.06,-5.5],[0,-8.85]],2.34,[.49,.48,.36]);
   layTrail(a,[[.14,-2.9],[3.0,-3.53],[5.25,-5.59],[8.66,-6.75]],1.57,[.47,.45,.34]);
   box(a,0,-.004,2.20,9.1,.036,5.12,[.54,.52,.43],0);
   for(const x of [-8.38,-7.58,-6.62,-5.60]){
    box(a,x,-.003,-5.18,.65,.038,4.15,[.43,.37,.27],5);
    for(const z of [-6.97,-5.84,-4.81,-3.69])reeds(a,x,z,3);
   }
   box(a,6.16,2.15,1.55,2.25,.065,1.28,[.30,.43,.38],6);
   for(const x of [5.16,7.14])box(a,x,1.04,1.03,.105,2.10,.10,[.42,.35,.26],6);
  }else {
   layTrail(a,[[0,9.18],[1.42,7.42],[4.18,5.1],[5.48,2.71],[5.56,-1.52],[5.69,-5.81],[4.60,-8.54],[1.03,-10.91],[0,-11.4]],1.18,[.51,.50,.39]);
   layTrail(a,[[0,8.02],[-3.80,6.18],[-6.7,3.08],[-6.9,-1.8],[-5.11,-6.47],[-3,-9.1],[.7,-10.9]],1.05,[.42,.42,.34]);
   for(const [x,z] of [[-4.55,3.52],[-2.40,3.53],[-.93,3.32],[1.78,3.52],[3.74,3.16],[-3.8,-3.07],[-4.48,-5.1],[2.83,-8.39],[.83,-8.78],[-2.29,-8.6],[7.39,-3.1],[7.51,3.8],[9.6,3.68],[11.79,-2.83],[-7.42,-.6],[-8.58,-7.7]])reeds(a,x,z,4);
   for(const x of [-2.9,-1.76,-.64,.53,1.64,2.79])box(a,x,.043,-3.14,1.10,.09,.49,[.46,.36,.25],6);
  }
 }else{
  box(a,0,-.13,-.71,17.4,.25,18.40,[.37,.42,.39],0);
  box(a,0,3.52,-.71,17.4,.25,18.40,[.22,.28,.28],0);
  // Dark-hued flagstone, timber crossbracing, and a green copper pipe run
  // are visible even before the player's decision changes the water level.
  for(const z of [6.68,3.2,-.27,-3.67,-7.29])box(a,0,3.21,z,16.6,.29,.37,[.34,.28,.21],6);
  for(const x of [-6.92,6.92])for(const y of [.43,2.41])box(a,x,y,-.77,.22,.24,17.2,[.24,.38,.37],1);
  for(const z of [4.7,3.14,1.78,-.37,-1.55,-2.64,-3.98,-5.63,-6.81])box(a,2.60,.075,z,.23,.15,1.08,[.48,.49,.39],0);
  for(const [x,z,w,d] of [[-.3,4.7,5.9,1.69],[-4.71,-2.5,1.28,6.64],[.30,-7.99,4.71,1.10]])box(a,x,.012,z,w,.024,d,[.52,.50,.43],0);
 }
 for(const w of area.walls){
  const x=(w.x0+w.x1)/2,z=(w.z0+w.z1)/2,wd=w.x1-w.x0,dp=w.z1-w.z0;
  if(w.kind==='house'||w.kind==='mill'){
   box(a,x,w.y1/2,z,wd,w.y1,dp,[.48,.45,.34],6);
   for(const u of [w.x0+.08,w.x1-.08])box(a,u,w.y1*.49,w.z1+.045,.105,w.y1,.18,[.31,.25,.19],6);
   for(const y of [.28,w.y1-.18])box(a,x,y,z,wd+.1,.16,dp+.09,[.31,.28,.22],6);
   peakedRoof(a,x,z,w.y1,wd+.42,dp+.37,w.kind==='mill'?1.08:.77,w.kind==='mill'?[.26,.40,.39]:[.46,.32,.25]);
   box(a,x,.84,w.z1+.053,.77,1.60,.085,[.29,.33,.28],6);
   for(const u of [-.93,.93])box(a,x+u,1.62,w.z1+.065,.50,.51,.069,[.26,.41,.41],1);
  }else{
   const wood=['screen','bench'].includes(w.kind);
   box(a,x,w.y1/2,z,wd,w.y1,dp,wood?[.41,.33,.24]:w.kind==='rock'?[.58,.58,.53]:[.47,.48,.42],wood?6:w.kind==='rock'?9:0);
  }
 }
 return new Float32Array(a);
}
function outside(zone){
 const a=[],town=zone==='town',soil=town?[.42,.45,.32]:[.34,.44,.31],path=[.55,.49,.36];
 box(a,0,-.135,0,33,.22,34,soil,5);
 box(a,0,-.03,0,town?3.15:2.3,.045,15.55,path,5);
 if(town){
  box(a,0,-.01,-1.5,7.45,.039,3.0,[.54,.48,.36]);
  for(const w of ZONES.town.walls){
   const x=(w.x0+w.x1)/2,z=(w.z0+w.z1)/2,wd=w.x1-w.x0,dep=w.z1-w.z0;
   if(w.kind==='house'){
    box(a,x,w.y1/2,z,wd,w.y1,dep,[.57,.52,.40]);
    peakedRoof(a,x,z,w.y1,wd+.38,dep+.37,.91,[.48,.26,.16]);
    for(const h of [.21,w.y1-.17])box(a,x,h,z,wd+.11,.15,dep+.09,[.37,.26,.16],1);
    for(const zz of [w.z0+.17,w.z1-.17]){
     box(a,x-.20,1.24,zz+Math.sign(zz-z)*.19,.57,.77,.045,[.19,.24,.21],1);
     box(a,x-.20,1.24,zz+Math.sign(zz-z)*.23,.07,.82,.04,[.63,.47,.27],1);
    }
    box(a,x+(x<0?1:-1)*(wd/2+.03),.81,z+.58,.07,1.62,.86,[.33,.25,.17],1);
   }else if(w.kind==='stall'){
    box(a,x,.42,z,wd,.84,dep,[.43,.29,.16],1);
    box(a,x,.88,z,wd+.18,.10,dep+.15,[.66,.49,.28],1);
    for(const dx of [-.63,.63])for(const dz of [-.27,.27])box(a,x+dx,1.42,z+dz,.075,1.30,.075,[.51,.36,.19],1);
    peakedRoof(a,x,z,2.06,wd+.34,dep+.36,.28,[.61,.48,.28]);
    box(a,x-.32,1.03,z,.28,.20,.21,[.70,.38,.24],1);box(a,x+.35,1.06,z,.24,.26,.22,[.44,.58,.33],1);
   }else box(a,x,w.y1/2,z,wd,w.y1,dep,w.kind==='bench'?[.40,.31,.21]:[.45,.43,.34],w.kind==='bench'?1:0);
  }
  for(const x of [-1.08,1.08])box(a,x,1.51,-7.07,.49,3.02,.62,[.49,.44,.32]);
  box(a,0,2.93,-7.07,2.47,.28,.58,[.51,.45,.32]);
  // The inn awning is a distinct silhouette over its usable door.
  box(a,5.17,2.22,-.77,1.55,.12,.72,[.27,.24,.17],6);
  for(const x of [4.50,5.81])box(a,x,1.88,-.61,.11,.73,.11,[.40,.29,.16],6);
  box(a,5.17,2.62,-.80,1.25,.33,.13,[.34,.25,.16],6);
  for(const x of [-3.52,3.50])box(a,x,.17,-2.30,.68,.33,1.08,[.39,.32,.23],1);
 }else{
  for(const x of [-4.70,4.78]){
   box(a,x/2,-.004,-2.6,Math.abs(x)+1.05,.031,2.1,path);
   box(a,x,-.006,-3.58,2.2,.034,2.65,path);
  }
  for(const [x,z] of [[.78,-1.55],[1.16,-3.1],[1.56,-4.65],[2.34,-5.45]]){
   box(a,x,.105,z,.33,.21,.30,[.47,.46,.37]);box(a,x-.024,.235,z,.22,.13,.23,[.49,.46,.35]);box(a,x+.035,.33,z,.12,.09,.14,[.59,.54,.40]);
  }
  for(const x of [2.22,4.22])for(const z of [-7.02,-6.01])box(a,x,1.03,z,.10,2.06,.10,[.41,.30,.17],6);
  for(let i=0;i<8;i++){
   const x=2.10+(i+.5)*.28,cloth=i%2?[.53,.44,.25]:[.49,.28,.20];
   cube(a,[x,2.02,-6.51],[.284,.072,1.39],cloth,5,null,0,.15);
  }
  box(a,3.22,-.011,-6.62,2.16,.032,1.71,[.40,.34,.24],5);
  for(const w of ZONES.road.walls){
   const x=(w.x0+w.x1)/2,z=(w.z0+w.z1)/2;
   if(w.kind==='ledge'){
    box(a,x,w.y1*.48,z,w.x1-w.x0,w.y1*.96,w.z1-w.z0,[.45,.43,.35]);
    for(let i=0;i<5;i++)box(a,w.x0+.272+i*.543,w.y1-.039,z,.54,.102,w.z1-w.z0+.04,[.49-(i%3)*.025,.48,.39]);
    box(a,w.x0-.24,.22,z,.36,.44,.72,[.42,.45,.35]);
   }else box(a,x,w.y1*.44,z,w.x1-w.x0,w.y1*.88,w.z1-w.z0,[.41,.46,.37]);
  }
  for(const [x,z] of [[-5.45,-4.61],[5.49,-3.91]]){
   for(const dx of [-.72,.72])box(a,x+dx,1.11,z,.38,2.22,.64,[.44,.43,.35]);
   box(a,x,2.27,z,1.78,.30,.61,[.44,.43,.35]);
  }
 }
 for(let i=0;i<25;i++){
  const side=i%2?-1:1,z=(i*2.83)%23-11.3,x=side*(7.35+(i*1.931)%5);
  tree(a,x,z,.68+(i*.41)%1.03);
 }
 for(let i=0;i<11;i++)tree(a,-12+i*2.4,-10.3-(i%3)*1.06,.74+(i*.23)%1.01);
 // Static trail detail, away from the middle of traversal lanes.
 for(let i=0;i<98;i++){
  const z=(i*1.793)%14.3-7.15,side=i%2?1:-1,x=side*(1.7+(i*1.481)%5.1);
  if(town&&Math.abs(z+1.50)<1.72&&Math.abs(x)<3.8)continue;
  if(!town&&z<-1.52&&z>-4.99)continue;
  const tall=.09+(i%7)*.022;
  for(let k=0;k<3;k++)cube(a,[x+(k-1)*.05,tall*.46,z+(k-1)*.03],[.031,tall,.03],[.30+(i%3)*.045,.39+(i%5)*.027,.22],1,null,(k-1)*.32);
  if(i%8===0)box(a,x+.08,.05,z+.12,.15,.09,.13,[.52,.51,.36]);
 }
 if(town){
  for(const [x,z,dye] of [[-1.07,-6.68,[.26,.38,.44]],[1.07,-6.68,[.26,.38,.44]],[-5.70,2.82,[.47,.27,.19]],[3.45,.63,[.43,.39,.22]]]){
   box(a,x,2.35,z,.55,.07,.10,[.62,.49,.26],1);
   box(a,x,2.04,z,.42,.62,.034,dye,1);
   box(a,x,1.78,z-.022,.41,.062,.025,[.62,.49,.26],1);
  }
  for(const [x,z] of [[-4.95,3.05],[-5.26,3.11],[3.89,1.02],[3.25,1.00]]){
   box(a,x,1.04,z,.22,.25,.22,[.54,.33,.18],1);
   for(const y of [.955,1.125])box(a,x,y,z,.235,.032,.235,[.33,.29,.20],1);
  }
 }
 return new Float32Array(a);
}
function barrow(){
 const a=[],stone=[.38,.35,.28],dark=[.24,.25,.21],bone=[.48,.44,.33];
 box(a,0,-.15,0,14,.30,16,stone);box(a,0,3.68,0,14,.23,16,dark);
 for(const x of [-W-.09,W+.09])box(a,x,1.86,0,.20,3.72,16,stone);
 for(const z of [-Z-.09,Z+.09])box(a,0,1.86,z,14,3.72,.20,stone);
 for(const w of ZONES.barrow.walls){
  const x=(w.x0+w.x1)/2,z=(w.z0+w.z1)/2;
  box(a,x,w.y1/2,z,w.x1-w.x0,w.y1,w.z1-w.z0,w.kind==='bench'?bone:stone);
  if(w.kind==='pillar')for(const h of [.17,w.y1-.09])box(a,x,h,z,w.x1-w.x0+.14,.15,w.z1-w.z0+.13,bone);
 }
 for(const [x,z] of [[-3.05,2.8],[3.05,2.0],[-2.55,-5.62],[2.46,-5.81]]){
  box(a,x,.83,z,.23,1.66,.22,[.37,.32,.23],1);
  box(a,x,1.64,z,.41,.15,.39,GOLD,1);
  box(a,x,1.85,z,.17,.26,.17,FIRE,2);
 }
 for(let i=0;i<4;i++)box(a,0,3.48,-5.8+i*3.1,13.5,.22,.22,bone);
 return new Float32Array(a);
}
function inn(){
 const a=[],plaster=[.51,.43,.33],oak=[.43,.30,.18],dark=[.29,.22,.14],brick=[.46,.34,.27];
 box(a,0,-.13,0,8.50,.26,10.84,oak,6);
 box(a,0,3.34,0,8.60,.24,11.1,dark,6);
 for(let z=-4.55;z<5;z+=1.85)box(a,0,3.13,z,8.30,.30,.27,dark,6);
 for(const w of ZONES.inn.walls){
  const x=(w.x0+w.x1)/2,z=(w.z0+w.z1)/2,wide=w.x1-w.x0,deep=w.z1-w.z0;
  if(w.kind==='plaster'){
   box(a,x,w.y1*.5,z,wide,w.y1,deep,plaster,5);
   box(a,x,.51,z,wide+.04,1.02,deep+.04,oak,6);
   box(a,x,1.02,z,wide+.082,.11,deep+.08,dark,6);
  }else if(w.kind==='counter'){
   box(a,x,.50,z,wide,.99,deep,dark,6);
   box(a,x,1.02,z,wide+.16,.14,deep+.14,oak,6);
   for(const dx of [-.68,.12,.69]){
    box(a,x+dx,1.14,z,.18,.22,.16,[.57,.43,.29],5);
    box(a,x+dx,1.25,z,.21,.04,.18,[.39,.33,.24],6);
   }
  }else if(w.kind==='table'){
   for(const dx of [-1,1])for(const dz of [-1,1])box(a,x+dx*(wide*.37),.40,z+dz*(deep*.37),.10,.80,.10,dark,6);
   box(a,x,.80,z,wide,.12,deep,oak,6);
   box(a,x-.22,.90,z-.28,.13,.14,.13,[.60,.56,.43],5);
   box(a,x+.20,.87,z+.15,.29,.05,.23,[.62,.52,.35],5);
   for(const q of [-1,1]){
    const dz=z+q*(deep*.5+.31);box(a,x,.44,dz,wide*.70,.12,.26,oak,6);
    for(const dx of [-.30,.30])box(a,x+dx,.22,dz,.095,.44,.11,dark,6);
   }
  }else if(w.kind==='bed'){
   box(a,x,.20,z,wide,.40,deep,dark,6);box(a,x,.44,z,wide,.24,deep-.08,[.30,.36,.40],5);
   box(a,x,.57,w.z0+.24,wide*.8,.13,.34,[.63,.58,.47],5);
  }else if(w.kind==='screen'){
   for(const xx of [w.x0,w.x1])box(a,xx,1.08,z,.11,2.16,.13,dark,6);
   box(a,x,1.40,z,wide,1.46,.08,[.42,.27,.20],5);
  }else if(w.kind==='hearth'){
   for(const q of [-1,1])box(a,x+q*.82,.92,z,.53,1.84,deep+.04,brick);
   box(a,x,1.83,z,wide+.16,.29,deep+.11,brick);
   box(a,x,2.54,z,1.73,1.32,deep-.02,brick);
   box(a,x,.09,z+.22,wide,.17,deep+.79,[.42,.37,.32]);
   box(a,x,.70,z-.26,1.19,1.34,.08,[.125,.10,.08],1);
   box(a,x,.24,z+.10,1.05,.16,.27,dark,6);
  }
 }
 for(const [x,z] of [[1.73,2.0],[-1.54,3.54],[-.02,-.76]])box(a,x,.008,z,1.27,.018,1.84,[.48,.31,.25],5);
 box(a,-2.67,1.72,-3.85,1.95,.11,.34,oak,6);
 for(let i=0;i<6;i++)box(a,-3.49+i*.29,1.88,-3.84,.13,.24+(i%3)*.07,.14,[.47,.37+(i%3)*.05,.27],5);
 return new Float32Array(a);
}
function scenery(s){
 const out=[];
 for(const r of chapterWater(s.zone,s.flow)){
  box(out,(r.x0+r.x1)/2,.025,(r.z0+r.z1)/2,r.x1-r.x0,.021,r.z1-r.z0,s.zone==='sluice'?[.23,.40,.39]:[.30,.48,.44],4);
 }
 if(s.zone==='reedbank'){
  wheel(out,7.03,1.56,-1.48,1.14,supportsMill(s.flow)?s.time*.74:0);
  if(supportsGarden(s.flow))for(const x of [-8.38,-7.58,-6.62,-5.60])for(const z of [-6.25,-5.29,-4.30]){
   box(out,x,.062,z,.35,.10,.16,[.30,.60,.36],1);
  }
 }
 for(const o of ZONES[s.zone].things){
  const {x,y,z}=o;
  if(o.kind==='hearth'){
   const flick=.5+.5*Math.sin(s.time*12);
   box(out,0,.57,-5.02,.48,.67+flick*.15,.23,FIRE,2);
   box(out,.34,.45,-5.01,.23,.43+(1-flick)*.18,.19,[.91,.38,.13],2);
  }
  if(o.kind==='portal'){
   if(o.gate==='lift-arch'||o.gate==='lift-grate'){
    const blocked=o.gate==='lift-grate'&&(['reedMillCut','roadReedCut'].includes(o.id)?!supportsMill(s.flow):!s.taken.worksBrake);
    const border=[.50,.47,.41],metal=[.51,.47,.34];
    box(out,x,y+1.37,z-.17,1.01,2.58,.06,[.14,.17,.15],1);
    for(const sign of [-1,1]){
     box(out,x+sign*.65,y+1.30,z,.30,2.66,.60,border);
     box(out,x+sign*.48,y+1.26,z+.20,.08,2.40,.09,metal,1);
    }
    box(out,x,y+2.70,z,1.70,.22,.62,border);
    box(out,x,y+.042,z,1.29,.08,.99,border);
    const gate=blocked?0:1.97;
    for(const d of [-.40,-.20,0,.20,.40])box(out,x+d,y+1.19+gate,z+.18,.043,2.35,.06,metal,1);
    for(const h of [.22,1.16,2.07])box(out,x,y+h+gate,z+.181,1.04,.067,.049,metal,1);
    continue;
   }
   if(o.gate==='quarry-arch'){
    const edge=[.55,.51,.44],wood=[.34,.27,.20];
    for(const side of [-1,1]){
     for(let i=0;i<4;i++)box(out,x+side*.78,y+.29+i*.54,z,.48-.05*(i%2),.54,.70,edge,0);
     box(out,x+side*.66,y+2.31,z,.55,.23,.74,edge,0);
     box(out,x+side*.57,y+1.36,z+.39,.10,2.26,.11,wood,6);
    }
    box(out,x,y+2.51,z,2.12,.30,.77,edge,0);
    box(out,x-.15,y+2.11,z+.405,1.09,.28,.045,[.46,.29,.19],6);
    box(out,x,y+.023,z,1.16,.044,1.14,[.49,.44,.38],0);
    continue;
   }
   if(o.gate==='trail'){
    for(const side of [-1,1]){
     cube(out,[x+side*.69,y+.42,z],[.54,.84,.48],[.52,.49,.35],0,null,side*.1);
     cube(out,[x+side*.70,y+1.0,z],[.40,.38,.36],[.62,.56,.41],0,null,side*.17);
    }
    continue;
   }
   box(out,x,y+1.20,z,.91,2.34,.05,o.gate==='inn-door'?[.30,.23,.16]:[.11,.17,.15],o.gate==='inn-door'?6:1);
   for(const side of [-1,1])box(out,x+side*.57,y+1.32,z,.24,2.63,.29,R);
   box(out,x,y+2.65,z,1.38,.19,.31,R);
   box(out,x,y+.08,z,1.28,.16,.54,GOLD,1);
   // A luminous vertical inlay reads as a door at ordinary gameplay zoom.
   if(o.gate!=='inn-door'){box(out,x-.17,y+1.22,z+.048,.035,1.75,.035,[.35,.71,.56],2);
   box(out,x+.17,y+1.22,z-.048,.035,1.75,.035,[.35,.71,.56],2);}
   else box(out,x+.29,y+1.03,z+.042,.09,.15,.12,GOLD,1);
  }
  if(o.kind==='herb'&&!s.taken[o.id]&&(!o.gardenOnly||supportsGarden(s.flow))){
   if(o.herb==='glasscap')for(const [dx,dz,h] of [[-.13,-.08,.19],[.09,-.07,.24],[.15,.10,.13]]){
    box(out,x+dx,y+h*.48,z+dz,.043,h,.045,[.59,.59,.39],1);
    box(out,x+dx,y+h,z+dz,h*.83,.079,h*.75,[.52,.70,.62],1);
   }else reeds(out,x,z,o.herb==='riverleaf'?4:2);
  }
  if(o.id==='flowWheel'){
   box(out,x,y+.68,z,.78,1.35,.62,[.31,.42,.37],1);
   wheel(out,x,y+1.42,z+.37,.49,s.flow?Math.PI/5:0);
   box(out,x,y+1.92,z-.12,.16,.79,.16,[.31,.43,.39],1);
  }
  if(o.id==='reedBench'){
   for(const dx of [-.45,.45])box(out,x+dx,.40,z,.12,.80,.47,[.35,.28,.20],6);
   box(out,x,.83,z,1.19,.17,.65,[.51,.40,.32],6);
   box(out,x-.24,1.01,z,.19,.22,.22,[.28,.47,.43],1);
   box(out,x+.20,.99,z,.29,.17,.23,[.47,.35,.26],1);
  }
  if(o.kind==='practice'){
   box(out,x,.095,z,.77,.19,.57,[.33,.25,.15],1);
   box(out,x,.73,z,.19,1.45,.17,[.51,.33,.19],1);
   box(out,x,1.23,z,.64,.70,.17,[.61,.44,.27],1);
   box(out,x,1.24,z+.098,.34,.34,.025,[.46,.23,.17],1);
   box(out,x,1.24,z+.117,.15,.15,.018,[.75,.60,.39],1);
  }
  if(['quarrySign','worksSign','flatsPost','flowGauge','reedTrailBoard'].includes(o.id)){
   for(const dx of [-.38,.38])box(out,x+dx,.63,z,.096,1.26,.12,[.44,.30,.20],6);
   box(out,x,1.20,z,1.19,.48,.11,[.36,.27,.19],6);
  }else if(o.kind==='marker'&&o.id!=='reedBench'){
   cube(out,[x,y+.34,z],[.38,.69,.28],[.57,.52,.40],0,null,-.07);
   box(out,x,y+.67,z,.43,.11,.34,[.65,.59,.46]);
  }
  if(o.kind==='sign'){
   box(out,x,.79,z,.12,1.58,.12,[.42,.30,.16],1);
   box(out,x,1.40,z,1.40,.49,.12,[.42,.30,.17],1);
  }
  if(o.kind==='seal'){
   box(out,x,y+.41,z,.75,.82,.69,R);box(out,x,y+.85,z,.98,.11,.88,GOLD,1);
   if(!s.taken.seal)cube(out,[x,y+1.01,z],[.38,.22,.32],[.88,.68,.35],2,null,.13);
  }
  if(o.kind==='quartermaster'){
   box(out,x,y+.44,z-1.03,1.46,.87,.49,[.34,.27,.14],1);
   box(out,x,y+.92,z-1.03,1.62,.14,.65,[.55,.42,.24],1);
   box(out,x-.44,y+1.02,z-1.04,.25,.11,.30,[.49,.38,.24],1);
   box(out,x+.20,y+1.07,z-1.05,.37,.19,.31,[.35,.46,.31],1);
  }
  if(o.kind==='ledger'){
   box(out,x,y+.37,z,.86,.74,.72,R);
   box(out,x,y+.78,z,1.06,.09,.85,[.47,.48,.35],1);
   if(!s.taken[o.id]){
    cube(out,[x,y+.91,z],[.40,.13,.30],[.65,.36,.18],1,null,-.08);
    box(out,x,y+.98,z,.43,.035,.32,[.85,.58,.32],1);
    box(out,x-.08,y+.997,z,.045,.024,.32,GOLD,1);
   }
  }
  if(o.kind==='rest'){
   box(out,x,y+.12,z,1.40,.19,.79,[.24,.21,.15],1);
   box(out,x,y+.27,z,1.29,.17,.72,[.32,.46,.36],1);
   box(out,x+.46,y+.38,z,.35,.14,.64,[.49,.55,.42],1);
  }
  if(o.kind==='relic'){
   box(out,x,y+.38,z,.64,.76,.64,R);
   box(out,x,y+.80,z,.91,.11,.88,GOLD,1);
   if(!s.taken[o.id]){
    cube(out,[x,y+1.12+Math.sin(s.time*2.4)*.055,z],[.24,.35,.24],[.56,1,.71],2,null,.55);
    box(out,x,y+.93,z,.37,.06,.31,[.65,.52,.25],1);
   }
  }
  if(o.kind==='chest'||o.kind==='parcel'){
   box(out,x,y+.25,z,.87,.50,.56,[.35,.26,.15],1);
   if(s.taken[o.id]){box(out,x,y+.72,z-.25,.87,.45,.11,[.27,.20,.13],1);box(out,x,y+.505,z,.66,.02,.39,[.10,.10,.07],1);}
   else{
    box(out,x,y+.50,z,.91,.17,.60,[.47,.37,.23],1);
    for(const i of [-.28,.28])box(out,x+i,y+.51,z,.07,.18,.61,GOLD,1);
    box(out,x,y+.43,z+.291,.13,.14,.05,GOLD,1);
   }
  }
  if(o.kind==='lever'){
   box(out,x,y+.52,z,.33,1.04,.31,R);
   cube(out,[x-.04,y+1.05,z],[.065,.39,.07],GOLD,1,null,(o.id==='worksBrake'?s.taken[o.id]:s.open)?-.70:.60);
  }
 }
 for(const o of ZONES[s.zone].scenery??[]){
  const {x,y=0,z}=o, wood=[.56,.42,.28],rock=[.48,.45,.35];
  if(o.kind==='cairn')for(const [i,size] of [.54,.43,.26].entries()){
   cube(out,[x+i*.016,y+.15+i*.21,z],[size,.25-i*.049,size*.87],rock,0,null,.08-i*.057);
  }
  if(o.kind==='banner'||o.kind==='lantern')box(out,x,y+.94,z,.106,1.90,.11,wood,6);
  if(o.kind==='barrel'){
   box(out,x,y+.42,z,.55,.84,.52,wood,6);
   for(const h of [.15,.63])box(out,x,y+h,z,.58,.095,.55,[.36,.36,.33],1);
   box(out,x,y+.83,z,.57,.06,.54,wood,6);
  }
  if(o.kind==='sack'){
   cube(out,[x,y+.15,z],[.43,.3,.35],[.59,.51,.36],1,null,.12,.08);
   cube(out,[x-.16,y+.21,z-.04],[.18,.13,.16],[.66,.59,.40],1,null,-.19);
  }
  if(o.kind==='cart'){
   box(out,x,y+.45,z,1.02,.24,1.43,wood,6);
   for(const side of [-1,1]){
    box(out,x+side*.48,y+.67,z,.09,.29,1.43,wood,6);
    box(out,x+side*.43,y+.32,z+.91,.095,.095,.98,wood,6);
    box(out,x+side*.61,y+.35,z-.12,.14,.56,.56,[.35,.29,.21],6);
   }
  }
  if(o.kind==='rubble'||o.kind==='orepile'){
   for(const [dx,dz,w,h] of [[-.23,.15,.39,.24],[.15,-.08,.48,.39],[.46,.18,.29,.20],[-.06,-.24,.28,.16]]){
    cube(out,[x+dx,y+h*.52,z+dz],[w,h,w*.82],rock,8,null,dz*.8,dx*.6);
   }
  }
  if(o.kind==='hoist'){
   const dark=[.34,.27,.21],metal=[.45,.39,.32];
   for(const side of [-1,1]){
    box(out,x+side*.75,y+1.39,z,.19,2.78,.20,dark,6);
    cube(out,[x+side*.57,y+2.15,z],[.16,1.00,.19],wood,6,null,-side*.44);
    box(out,x+side*.75,y+.12,z,.36,.24,.45,rock,0);
   }
   box(out,x,y+2.72,z,1.97,.22,.24,wood,6);
   box(out,x+.14,y+1.84,z-.03,.034,1.52,.034,[.66,.55,.37],1);
   box(out,x+.14,y+1.05,z-.09,.15,.18,.12,metal,1);
   box(out,x+.14,y+.42,z-.14,.46,.62,.42,dark,6);
   for(const h of [.22,.59])box(out,x+.14,y+h,z-.14,.49,.06,.44,metal,1);
  }
  if(o.kind==='planter'){
   box(out,x,y+.19,z,.73,.38,.55,wood,6);
   box(out,x,y+.40,z,.51,.075,.39,[.27,.37,.21],5);
   for(const n of [-.15,.03,.17])cube(out,[x+n,y+.49,z],[.09,.24,.10],[.41,.49,.26],1,null,n*.85);
  }
 }
 return new Float32Array(out)
}
function flightGeometry(effect,zone){
 const pose=effectMotion(effect,zone);
 if(!pose)return null;
 const a=[],{head,tail,t,impact}=pose;
 if(effect.kind==='mend'){
  // Small beads spiral from waist level, never a full-screen flash.
  for(let i=0;i<8;i++){
   const angle=i*Math.PI/4+t*2.0,d=.64+t*.34,r=.04*(1-t*.65);
   cube(a,[head.x+Math.sin(angle)*d,head.y+.62+t*1.18+(i%3)*.09,head.z+Math.cos(angle)*d],[r,r,r],[.39,.83,.59],2,null,.7,.4);
  }
  return new Float32Array(a);
 }
 const arrow=effect.kind==='arrow';
 const v=[head.x-tail.x,head.y-tail.y,head.z-tail.z],l=Math.hypot(...v);
 if(l>.025&&!(impact&&t>.90)){
  const yaw=Math.atan2(-v[0],v[2]),pitch=Math.atan2(-v[1],Math.hypot(v[0],v[2]));
  const shaft=[(head.x+tail.x)*.5,(head.y+tail.y)*.5,(head.z+tail.z)*.5];
  cube(a,[0,0,0],[arrow?.027:.065,arrow?.027:.065,l],arrow?[.63,.47,.27]:[1,.34,.11],arrow?1:2,{x:shaft[0],y:shaft[1],z:shaft[2],yaw},0,pitch);
 }
 if(!impact){
  const r=arrow?.039:.13;
  cube(a,[head.x,head.y,head.z],[r,r,r],arrow?[.82,.78,.58]:[1,.68,.25],2,null,.7,.43);
 }
 if(impact&&effect.hit){
  const fade=(1-t)*3.5;
  for(let i=0;i<5;i++){
   const angle=i*2.4+t*1.1,spread=.08+(t-.78)*.55,r=(arrow?.028:.052)*fade;
   cube(a,[head.x+Math.cos(angle)*spread,head.y+(i-2)*.045+(t-.78)*.34,head.z+Math.sin(angle)*spread],[r,r,r],arrow?[.92,.73,.47]:[1,.54,.18],2,null,.74,.4);
  }
 }
 return a.length?new Float32Array(a):null;
}
function keeperArt(role='keeper'){
 const colors={keeper:['#42635b','#6b8475','#445b51'],merchant:['#765b39','#ac8b56','#604a31'],guard:['#465761','#8d9690','#394648'],quest:['#625343','#9f8263','#4e4638'],civilian:['#5b536e','#8a7d98','#51485d']};
 const [robe,light,hood]=colors[role]??colors.keeper;
 const c=document.createElement('canvas');c.width=48;c.height=64;const g=c.getContext('2d');
 function shape(color,pts){g.fillStyle=color;g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill();}
 shape('#222f2d',[[13,22],[35,22],[41,48],[37,63],[9,63],[7,48]]);
 shape(robe,[[14,22],[32,22],[34,37],[29,44],[35,59],[13,59],[15,45],[9,40]]);
 shape(light,[[15,23],[30,22],[31,28],[25,36],[13,34]]);
 shape('#c3a27b',[[18,11],[30,11],[32,21],[25,27],[17,21]]);
 shape(hood,[[16,18],[13,12],[18,5],[26,3],[34,8],[36,16],[30,12],[24,11],[20,13]]);
 g.fillStyle='#a77e5a';g.fillRect(17,18,3,4);g.fillRect(29,17,3,5);g.fillRect(24,21,4,1);
 g.fillStyle='#6f5341';g.fillRect(20,16,3,1);g.fillRect(27,16,3,1);
 g.fillStyle='#d2b58b';g.fillRect(24,17,2,3);
 g.fillStyle='#8f7449';g.fillRect(12,39,22,3);if(role==='guard'||role==='keeper')g.fillRect(37,28,3,31);
 if(role==='guard'){
  shape('#56646a',[[14,15],[14,9],[20,5],[30,5],[35,12],[33,17],[28,14],[19,14]]);
  g.fillStyle='#a5ad9a';g.fillRect(18,9,13,3);g.fillRect(16,14,18,2);
  g.fillRect(18,23,12,2);g.fillRect(13,30,23,3);g.fillRect(13,36,23,2);
 }
 if(role==='merchant'){
  shape('#8f7545',[[19,31],[29,30],[34,52],[31,59],[16,58],[14,47]]);
  g.fillStyle='#ba9d69';g.fillRect(17,44,15,2);g.fillRect(21,48,7,6);
 }
 if(role==='civilian'){
  shape('#7e6650',[[27,41],[42,42],[44,52],[39,58],[29,56],[25,50]]);
  g.fillStyle='#bca16a';g.fillRect(27,43,15,3);
 }
 if(role==='quest'){
  shape('#c3ab79',[[28,38],[39,34],[42,37],[32,45],[28,44]]);
  g.fillStyle='#8b4635';g.fillRect(33,39,3,2);
 }
 return c;
}
export function createRenderer(canvas){
 const gl=canvas.getContext('webgl',{antialias:true,alpha:false});
 if(!gl)throw Error('WebGL is unavailable.');
 const program=build(gl);gl.useProgram(program);gl.enable(gl.DEPTH_TEST);gl.clearColor(.068,.091,.09,1);
 const loc=['pos','normal','tint','extra'].map(k=>gl.getAttribLocation(program,k));
 const u=['transform','eye','tex','t','crypt','materialTex','materialsReady'].map(k=>gl.getUniformLocation(program,k));gl.uniform1i(u[2],0);gl.uniform1i(u[5],1);
 const dynamic=gl.createBuffer(),rooms={},motion=createSpriteMotion();
 function buffer(b){const mesh=b instanceof Float32Array?b:new Float32Array(b),id=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,id);gl.bufferData(gl.ARRAY_BUFFER,mesh,gl.STATIC_DRAW);return{id,count:mesh.length/12}}
 rooms.hub=buffer(hub());rooms.closed=buffer(crypt(false));rooms.open=buffer(crypt(true));rooms.sump=buffer(sump());rooms.town=buffer(outside('town'));rooms.road=buffer(outside('road'));rooms.barrow=buffer(barrow());rooms.inn=buffer(inn());rooms.arrival=buffer(arrivalCourt());rooms.ridge=buffer(ridgeTrail());if(ZONES.quarry)rooms.quarry=buffer(quarryYard());if(ZONES.works)rooms.works=buffer(liftworks());
 for(const zone of ['reedbank','flats','sluice'])rooms[zone]=buffer(waterlineScene(zone));
 function setImage(tx,img){
  gl.bindTexture(gl.TEXTURE_2D,tx);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
  for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
 }
 function texture(img,src){
  const tx=gl.createTexture();setImage(tx,img);
  if(src){const im=new Image();im.onload=()=>{setImage(tx,im);tx.isAtlasReady=true;};im.src=new URL(src,import.meta.url).href;}
  return tx
 }
 const materials=texture(nullPixel(),'./assets/art/materials.png'),schoolAtlas=texture(nullPixel(),'./assets/art/spellcraft.png');
 const campProps=texture(nullPixel(),'./assets/art/camp-props.png');
 function nullPixel(){
  const c=document.createElement('canvas');c.width=1;c.height=1;return c;
 }
 const poses=[[false,false,false],[false,false,true],[true,false,false],[false,true,false]];
 const sprites=poses.map(args=>texture(drawSpriteFrame(...args)));
 const ready=['idle','recover','windup','down'].map((n,i)=>texture(drawSpriteFrame(...poses[i]),'./assets/sentinel-'+n+'.png'));
 const crawler=['idle','recover','windup','down'].map((n,i)=>texture(drawSpriteFrame(...poses[i]),'./assets/crawler-'+n+'.png'));
 const innkeeper=texture(keeperArt('merchant'),INNKEEPER);
 const castAtlas=texture(keeperArt(),PERSON_ATLAS);
 const walkAtlas=texture(keeperArt(),PERSON_WALK_ATLAS);
 const foesAtlas=texture(drawSpriteFrame(false,false,false),FOE_ATLAS);
 const guardianWalk=texture(nullPixel(),GUARDIAN_WALK_ATLAS);
 const sentryAtlas=texture(drawSpriteFrame(false,false,false),'./assets/sentries-motion.webp');
 function signArt(){
  const c=document.createElement('canvas');c.width=160;c.height=56;
  const g=c.getContext('2d');g.fillStyle='#493726';g.fillRect(0,0,160,56);
  g.fillStyle='#705437';g.fillRect(3,3,154,50);
  g.fillStyle='#59412a';g.fillRect(3,27,154,2);
  g.fillStyle='#e0c38d';g.textAlign='center';g.font='bold 14px Georgia';
  g.fillText('‹  BARROW',55,20);g.fillText('WAYSTATION  ›',92,46);return c;
 }
 const trailSign=texture(signArt());
 function board(lines,base,ink,h=56,w=196){
  const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');
  g.fillStyle='#5e4830';g.fillRect(0,0,w,h);g.fillStyle=base;g.fillRect(3,3,w-6,h-6);
  g.fillStyle=ink;g.textAlign='center';g.font='bold '+(lines.length===1?21:16)+'px Georgia';
  lines.forEach((x,i)=>g.fillText(x,w/2,lines.length===1?h*.65:22+i*22));return c;
 }
 const innSign=texture(board(['WAYFARER INN'],'#382d22','#e4c38d'));
 const reedGateNotice=texture(board(['SOUTH GATE','REEDBANK · FLATS'],'#3c4b3e','#eee1ae',64,214));
 const crossingNotice=texture(board(['REED FLATS','SLUICE · NORTH BANK'],'#3c4b3a','#ecd9a2',64,214));
 const gaugeNotice=texture(board(['SLUICE GAUGE','WEST · MAINTENANCE'],'#374d43','#e1ce9d',64,214));
 const liftNotice=texture(board(['OLD LIFTWORKS','‹ HAUL ROAD · FOOTWAY ›'],'#3b382d','#dec48c',64,216));
 const quarryNotice=texture(board(['WORK YARD','‹ CART ROAD · FOOTWAY ›'],'#42382a','#e5cf99',64,213));
 const chalk=texture(board(['ROOMS: 3 GOLD','BOOTS BY THE HEARTH'],'#30342e','#e0dbc4'));

 const people=Object.fromEntries(['keeper','merchant','guard','quest','civilian'].map(role=>[role,texture(keeperArt(role))]));
 function bind(b){
  gl.bindBuffer(gl.ARRAY_BUFFER,b);
  loc.forEach((at,i)=>{gl.enableVertexAttribArray(at);gl.vertexAttribPointer(at,3,gl.FLOAT,false,48,i*12)});
 }
 function payload(data){bind(dynamic);gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW);gl.drawArrays(gl.TRIANGLES,0,data.length/12)}
 function draw(s){
  const w=Math.max(320,Math.min(1152,Math.round(canvas.clientWidth*(window.devicePixelRatio||1)))),h=Math.max(210,Math.round(w*canvas.clientHeight/Math.max(1,canvas.clientWidth)));
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
  const pl=s.player,{m,s:right}=matrix(pl,w/h),staticRoom=s.zone==='crypt'?rooms[s.open?'open':'closed']:rooms[s.zone];
  const region={hub:0,crypt:1,sump:2,town:3,road:4,barrow:5,inn:6,arrival:3,ridge:4,quarry:4,works:7,reedbank:8,flats:8,sluice:9}[s.zone];
  if(region===8)gl.clearColor(.58,.70,.69,1);else if(s.zone==='quarry')gl.clearColor(.68,.70,.67,1);else if(region===3||region===4)gl.clearColor(.56,.70,.73,1);else gl.clearColor(.068,.091,.09,1);
  gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.uniformMatrix4fv(u[0],false,m);gl.uniform3f(u[1],pl.x,pl.viewY??pl.y+1.61,pl.z);gl.uniform1f(u[3],s.time);gl.uniform1f(u[4],region);
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,materials);gl.activeTexture(gl.TEXTURE0);gl.uniform1f(u[6],materials.isAtlasReady?1:0);
  bind(staticRoom.id);gl.drawArrays(gl.TRIANGLES,0,staticRoom.count);payload(scenery(s));
  motion.beginFrame(s);
  const sideAxis=[right[0],right[2]],reduced=s.player.reduceMotion;
  function quad(tx,at,width,height,axis,rect=[0,0,1,1],color=[1,1,1],mirror=false,shear=0,person=null,material=3){
   const [u0,v0,u1,v1]=rect,b=[];
   function strip(x0,y0,x1,y1){
    const points=[[x0,y1],[x1,y1],[x1,y0],[x0,y0]];
    for(const j of idx){
     const [u,v]=points[j],deform=person?personVertex(u,v,person):{x:(1-v)*shear,y:0};
     const side=(u-.5)*width+deform.x,h=mirror?1-u:u;
     b.push(at.x+axis[0]*side,at.y+(1-v)*height+deform.y,at.z+axis[1]*side,0,.75,.66,...color,u0+h*(u1-u0),v0+v*(v1-v0),material);
    }
   }
   if(person){
    const rows=[0,.43,.69,.84,1],cols=[0,.25,.5,.75,1];
    for(let y=0;y<rows.length-1;y++)for(let x=0;x<cols.length-1;x++)strip(cols[x],rows[y],cols[x+1],rows[y+1]);
   }else strip(0,0,1,1);
   gl.bindTexture(gl.TEXTURE_2D,tx);payload(new Float32Array(b));
  }
  const rect=(x,y,w,h)=>[x/w,y/h,(x+1)/w,(y+1)/h];
  const actor=(a,tx,width,height,uv,color,pose)=>quad(tx,{...a,y:a.y+.012+(pose.hover??0)},width*(pose.width??1),height*pose.height,sideAxis,uv,color,pose.mirror,pose.shear,pose.flex===undefined?null:pose);
  if(campProps.isAtlasReady) for(const prop of ZONES[s.zone].scenery??[]){
   const yaw=prop.yaw??0,axis=[Math.cos(yaw),Math.sin(yaw)];
   if(prop.kind==='banner')quad(campProps,{...prop,y:(prop.y??0)+1.1},1.17,1.35,axis,rect(0,0,2,1));
   if(prop.kind==='lantern'){
    const offset=norm([pl.x-prop.x,0,pl.z-prop.z]);
    quad(campProps,{...prop,x:prop.x+offset[0]*.10,y:(prop.y??0)+1.13,z:prop.z+offset[2]*.10},.41,.48,sideAxis,rect(1,0,2,1));
   }
  }
  if(s.zone==='town')quad(innSign,{x:5.17,y:2.48,z:-.729},1.22,.29,[1,0]);
  const localBoard={town:['reedTrailBoard',reedGateNotice],quarry:['quarrySign',quarryNotice],works:['worksSign',liftNotice],flats:['flatsPost',crossingNotice],sluice:['flowGauge',gaugeNotice]}[s.zone];
  if(localBoard){const [id,tex]=localBoard,sign=ZONES[s.zone].things.find(o=>o.id===id);
   if(sign)quad(tex,{x:sign.x,y:.96,z:sign.z+.063},1.09,.45,[1,0]);
  }
  if(s.zone==='inn')quad(chalk,{x:-1.84,y:1.28,z:-5.290},1.32,.41,[1,0]);
  const sign=ZONES[s.zone].things.find(o=>o.kind==='sign');
  if(sign){
   quad(trailSign,{x:sign.x,y:1.17,z:sign.z+.063},1.35,.46,[1,0]);
   quad(trailSign,{x:sign.x,y:1.17,z:sign.z-.063},1.35,.46,[-1,0]);
  }
  for(const original of ZONES[s.zone].things.filter(x=>['keeper','quartermaster','resident'].includes(x.kind))){
   const a=residentPose(original,s.time),who=a.kind==='resident'?a.role:a.kind==='quartermaster'?'merchant':'keeper',slot=CAST[a.spriteId??({'arrival-guide':'north-guard','arrival-trainer':'square-guard','arrival-runner':'resident-traveler'})[a.id]??a.id];
   const pose=personMotion(a,motion.sample(a,s.time),s.time,sideAxis,reduced);
   if(a.id==='innkeeper')actor(a,innkeeper,1.30,1.96,undefined,undefined,pose);
   else if(walkAtlas.isAtlasReady&&Number.isInteger(pose.walkFrame)&&Number.isInteger(PERSON_WALK_ROWS[a.id]))actor(a,walkAtlas,1.44,1.97,rect(pose.walkFrame,PERSON_WALK_ROWS[a.id],4,4),undefined,{height:1,shear:0,mirror:pose.walkMirror});
   else if(castAtlas.isAtlasReady&&Number.isInteger(slot))actor(a,castAtlas,1.44,1.97,rect(slot%5,Math.floor(slot/5),5,2),undefined,pose);
   else actor(a,people[who],1.38,2.20,undefined,undefined,pose);
  }
  for(const e of s.enemies.filter(e=>e.zone===s.zone)){
   const pose=enemyMotion(e,motion.sample(e,s.time),s.time,sideAxis,reduced,ENEMY_TYPES[e.type].windup),i=pose.index;
   const hit=e.hit>0?[1.32,.68,.63]:undefined,row=FOE_ROWS[e.type];
   const sentryRow=SENTRY_ROWS[e.type];
   if(e.type==='brute'&&guardianWalk.isAtlasReady&&Number.isInteger(pose.walkFrame)){
    actor(e,guardianWalk,1.83,2.20,rect(pose.walkFrame,0,4,1),hit,pose);
   }else if(sentryAtlas.isAtlasReady&&Number.isInteger(sentryRow)){
    actor(e,sentryAtlas,1.31,1.83,rect(i,sentryRow,4,2),hit,pose);
   }else if(foesAtlas.isAtlasReady&&Number.isInteger(row)){
    const sizes=[[1.90,1.90],[2.18,2.18],[2.08,2.08]];
    const [width,height]=sizes[row];
    actor(e,foesAtlas,width,height,rect(i,row,4,3),hit,pose);
   }else {
    const small=e.type==='scout'||e.type==='lookout',type=e.type;
    actor(e,(type==='brute'||type==='husk'?ready:type==='crawler'||type==='jackal'||type==='moth'?crawler:sprites)[i],small?1.27:type==='crawler'?1.72:1.83,small?1.72:type==='crawler'?1.42:2.20,undefined,hit??(type==='scout'?[1.0,.90,.72]:type==='lookout'?[.78,1.03,1.04]:undefined),pose);
   }
  }
  const fx=effectMotion(s.effect,s.zone);
  if(fx&&schoolAtlas.isAtlasReady){
   const {head,tail,t,impact}=fx,arrow=s.effect.kind==='arrow';
   if(s.effect.kind==='mend'){
    for(let i=0;i<7;i++){
     const a=i*Math.PI*2/7+t*2.2,r=.68+t*.43,h=.13*(1-t*.55);
     // Keep healing motes in the lower part of first-person view.
     const at={x:head.x+Math.cos(a)*r,y:head.y-.99+t*.82+(i%3)*.06,z:head.z+Math.sin(a)*r};
     quad(schoolAtlas,at,h,h,sideAxis,rect(0,1,4,2),[.9,1,.93],false,0,null,7);
    }
   }else if(impact){
    const scale=(arrow?.21:.59)*(1.12-t*.34);
    if(s.effect.hit)quad(schoolAtlas,{...head,y:head.y-scale*.51},scale,scale,sideAxis,rect(arrow?1:2,1,4,2),undefined,false,0,null,7);
   }else{
    const width=arrow?.64:.52,height=arrow?.16:.31;
    let axis=sideAxis,mirror=false;
    if(!arrow){
     const dx=head.x-tail.x,dz=head.z-tail.z;mirror=dx*sideAxis[0]+dz*sideAxis[1]<0;
     quad(schoolAtlas,{...head,y:head.y-height*.5},width,height,axis,rect(1+Math.floor(t*11)%3,0,4,2),undefined,mirror,0,null,7);
    }else{
     // An arrow follows its 3D trajectory, with the sprite plane rolled toward the camera.
     const f=norm([head.x-tail.x,head.y-tail.y,head.z-tail.z]);
     const v=norm([pl.x-head.x,(pl.viewY??pl.y+1.61)-head.y,pl.z-head.z]);
     const w=cross(f,v), up=Math.hypot(...w)>.015?norm(w):norm(cross(f,[1,0,0])),verts=[];
     if(Math.hypot(...f)>.2)for(const j of idx){
      const [u,vv]=[[0,1],[1,1],[1,0],[0,0]][j],d=(u-1)*width,off=(vv-.5)*height;
      const pos=[head.x,head.y,head.z].map((q,i)=>q+f[i]*d+up[i]*off);
      verts.push(...pos,0,.75,.66,1,1,1,u*.25,vv*.5,7);
     }
     if(verts.length){gl.bindTexture(gl.TEXTURE_2D,schoolAtlas);payload(new Float32Array(verts));}
    }
   }
  }else if(fx){
   const flight=flightGeometry(s.effect,s.zone);if(flight)payload(flight);
  }
 }
 return {draw};
}
