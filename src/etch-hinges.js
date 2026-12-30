// The cover, relay board and case share one spindle. Sleeves, spacers
// and thrust washers occupy disjoint intervals along the X axis.
import {group,cylinder,box,lathe,rod,bezel,screw} from './workshop.js'
import {weld} from './batch.js'
const half=Math.PI/2
function sleeve(parent,M,x,length,r,alloy){
 const q=group(parent,x),w=length*.5
 q.rotation.z=-half
 const f=[[.098,-w],[r-.021,-w],[r,-w+.011],[r,-w+.02],[r-.008,-w+.024],[r-.008,-w+.031],[r,-w+.036]]
 lathe(q,alloy,[...f,...f.slice().reverse().map(([r,k])=>[r,-k])],0,22)
 return q
}
function oiler(q,M,side=0){
 // Cup-head oil port and a silver witness cut. Every slot follows its own
 // bearing, making sleeve motion legible even in the middle of a lift.
 const t=group(q,0,0,-.168);t.rotation.x=-half
 cylinder(t,M.dark,.039,.021,0,0,0,16)
 bezel(t,M.pale,.032,.012,.013,0,0,.003,16)
 box(t,M.black,.047,.003,.008,0,.021,0,0).rotation.y=.316+side*.56
}
// Machine a narrow flat along the back of the three turned blanks. It
// gives the spindle its own land instead of letting it protrude through
// both the veneer and the checkering when viewed from behind.
export function rebate(o){
 const p=o.geometry.getAttribute('position')
 for(let i=0;i<p.count;i++){
   const x=Math.abs(p.getX(i))
   if(x>1.276)continue
   const y=p.getY(i)+o.position.y+.016
   const z=p.getZ(i)
   const floor=-2.512+Math.sqrt(Math.max(0,.175*.175-y*y))
   if(z<floor)p.setZ(i,floor)
 }
 return o
}
export function spindle(base,M){
 const hinge=group(base,0,1.588,-2.512)
 const pin=cylinder(hinge,M.iron,.112,2.63,0,0,0,26)
 pin.rotation.z=half
 for(const side of [-1,1]){
   for(const [x,w] of [[1.126,.228],[.61,.234]]){
     const q=sleeve(hinge,M,x*side,w,.17,M.old)
     oiler(q,M,side)
     // The stationary leaves wrap over the rear vertical rail.
     const h=group(hinge,x*side,-.17,0)
     const dz=Math.sqrt(2.715*2.715-x*x)-2.512
     box(h,M.dark,.19,.247,.136,0,-.022,-.049,.013)
     rod(h,M.old,[0,-.004,-.122],[0,-.213,-dz],.063,8)
     box(h,M.old,.184,.268,.059,0,-.252,-dz-.012,.023).rotation.y=-side*Math.asin(x/2.715)
     const f=group(h,0,-.255,-dz-.041)
     f.rotation.x=-half
     screw(f,M,0,0,0,.036)
   }
   const end=group(hinge,side*1.248)
   end.rotation.z=-side*half
   cylinder(end,M.dark,.146,.009,0,.002,0,24)
   bezel(end,M.brass,.158,.032,.027,0,0,.009,26)
   bezel(end,M.steel,.133,.027,.054,0,0,.009,12)
   bezel(end,M.old,.103,.027,.071,0,0,.006,26)
   box(end,M.black,.152,.005,.024,0,.085,0,0).rotation.y=side*.531
   // The relay is hidden while shut. The bronze bush remains on the pin.
   const bush=cylinder(hinge,M.copper,.164,.211,side*.362,0,0,22)
   bush.rotation.z=half
   for(const x of [.226,.486,.736,.993]){
     const washer=cylinder(hinge,M.steel,.157,.012,side*x,0,0,24)
     washer.rotation.z=half
   }
 }
}
export function lidSleeves(hinge,M){
 const frame=group(hinge)
 const centre=sleeve(frame,M,0,.421,.173,M.brass)
 oiler(centre,M)
 for(const s of [-1,1]){
   const q=sleeve(frame,M,.861*s,.223,.173,M.brass)
   oiler(q,M,s*.72)
   const f=group(frame,.861*s,.032,.116)
   f.rotation.y=-s*.327
   box(f,M.old,.171,.067,.302,0,.021,.09,.02)
   box(f,M.pale,.125,.05,.233,0,.044,.101,.017)
   box(f,M.dark,.023,.006,.156,0,.073,.109,.003)
 }
 weld(frame)
}
export function relaySleeve(strap,M,s){
 const q=sleeve(strap,M,0,.216,.171,M.copper)
 oiler(q,M,-s)
 bezel(strap,M.pale,.031,.05,-.117,0,.124,.006,12)
}
// Opening pressure is released at the latch. Near the far end a felt stop
// takes up the last fraction of a degree, then settles to the old exact pose.
export function pad(t){
 const s=Math.max(0,Math.min(1,(t-.823)/.177))
 return s===0||s===1?0:.038*Math.sin(Math.PI*s)**2
}
