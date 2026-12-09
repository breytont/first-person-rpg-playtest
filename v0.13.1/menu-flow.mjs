// Browser Escape may dispatch keydown, pointerlockchange, or both. A release
// caused by opening a menu is never itself a request to open Pause.
export function pointerFlow(){
 let held=false,requested=false,swallowEscapeUntil=-Infinity;
 return {
  releaseRequested(){requested=true;},
  lockChanged(now,locked,playing,openPanel){
   if(locked){held=true;requested=false;return false;}
   const wasLocked=held,wasRequested=requested;
   held=false;requested=false;
   if(!wasLocked||wasRequested||!playing||openPanel)return false;
   swallowEscapeUntil=now+120;return true;
  },
  escape(now,openPanel){
   if(now<swallowEscapeUntil){swallowEscapeUntil=-Infinity;return 'ignore';}
   return openPanel?'close':'pause';
  }
 }
}

// Absolute mouse deltas are used only over the active game canvas when
// capture is unavailable. Reset after menu/focus changes to discard warps.
export function canvasLook(maxDelta=90){
 let last=null;
 return {
  reset(){last=null;},
  move(x,y){
   if(!Number.isFinite(x)||!Number.isFinite(y))return null;
   const old=last;last=[x,y];if(!old)return null;
   const dx=x-old[0],dy=y-old[1];
   return Math.max(Math.abs(dx),Math.abs(dy))<=maxDelta?[dx,dy]:null;
  }
 };
}
