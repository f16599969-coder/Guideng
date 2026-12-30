import {ease,clamp} from './mechanism.js'
import {v} from './workshop.js'
// The whale occupies the eastern pool, separated from the westward
// pilot track by a submerged reef. It keeps swimming if the ship stops.
export function encounter(H,s,W,audio,save){
 const u=H.U,point=v()
 let previous=null,pool=0,released=false
 const {ripples}=u
 const east=s.lane>0
 function glass(){
   if(east)return .738*(.511+.489*ease((s.pilot-3.8)/11))*(1-.59*ease((s.pilot-29)/14))
   if(s.lane<0)return .179
   return 0
 }
 function disturb(pos,gain){
   if(!s.lane)return
   ripples.value[pool++%ripples.value.length].set(pos.x,pos.z,u.tempo.value,gain)
 }
 function wave(name,pos){
   point.copy(pos).applyMatrix4(H.camera.matrixWorldInverse)
   audio.spot(name,point.x,point.y,point.z)
   disturb(pos,1.83)
 }
 function tick(t,dt,weather){
   if(!W||s.lane>=0||released)return
   if(s.breach==null){
     if(s.pilot<16.72)return
     s.breach=s.seconds;save()
   }
   const phase=Math.max(0,s.seconds-s.breach)
   if(phase>16.02){
     released=true
     W.reset();u.cetacean.value.w=0
     return
   }
   const yaw=-2.67,speed=1.327-.697*ease((phase-9.34)/1.37)
   const travel=1.327*phase-.697*Math.max(0,phase-10.025)
   const x=13.175+Math.sin(yaw)*travel,z=9.11+Math.cos(yaw)*travel
   const pose=W.tick(t,dt,{x,z,yaw,phase,speed,weather})
   u.cetacean.value.set(x,z,yaw,pose.show*.773+pose.splash*.62)
   if(previous!=null&&dt>0){
     if(previous<3.057&&phase>=3.057)wave('spray',pose.blow)
     if(previous<8.797&&phase>=8.797)wave('wash',pose.back)
     if(previous<9.637&&phase>=9.637)wave('drain',pose.tail)
     if(previous<10.064&&phase>=10.064){
       s.flukes=true;s.sighting=[+pose.tail.x.toFixed(2),+pose.tail.z.toFixed(2)];save()
     }
     if(previous<11.688&&phase>=11.688)wave('dive',pose.tail)
   }
   previous=phase
 }
 W?.reset()
 return {tick,glass,disturb,get animal(){return W},get phase(){return previous}}
}
