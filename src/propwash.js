import {clamp,lerp,approach,ease} from './mechanism.js'

// Steerage leaves a trace through the moving water. Accumulate shed foam in
// the chart coordinate system at about one sample per half metre. Project
// that ribbon onto three planes astern for the fragment shader. No readback
// and no height-map allocation. At rest the old trail drifts away and dies.
export function propwash(U){
 const samples=Array.from({length:128},()=>({x:0,z:0,u:0,v:0,born:0,drive:0}))
 let head=0,size=0,when=-999,last=-999,wash=0
 const shape=U.curved.value
 function reset(){head=size=0;wash=0;last=when=-999;shape.set(0,0,0,0)}
 function tick(t,dt,o){
   if(!Number.isFinite(o.course)){
     if(size)reset()
     shape.w=(o.speed??4.2)*.247
     return
   }
   if(t<last||t-last>.5)reset()
   last=t
   const {yaw,x,z,course,speed}=o
   const a=Math.sin(yaw),b=Math.cos(yaw),c=Math.cos(course),d=Math.sin(course)
   const desired=clamp(speed*.247)
   wash=approach(wash,desired,desired>wash?2.4:.516,dt)
   shape.w=wash
   if(t-when>.128&&speed>.123){
     const point=samples[head]
     point.x=x+8.46*a;point.z=z+8.46*b;point.born=t;point.drive=desired
     point.u=-c*o.cross-d*o.along;point.v=d*o.cross-c*o.along
     when=t;head=(head+1)%samples.length;size=Math.min(samples.length,size+1)
   }
   let dist=8.46,lateral=0,plane=15.46,k=0
   for(let j=1;j<=size&&k<3;j++){
     const p=samples[(head+samples.length-j)%samples.length]
     const age=t-p.born
     if(age>=15.52)break
     const u=p.x-x+age*p.u,v=p.z-z+age*p.v
     const aft=u*a+v*b
     if(aft<=dist)continue
     const delta=u*b-v*a
     while(k<3&&aft>=plane){
       const displacement=lerp(lateral,delta,(plane-dist)/(aft-dist))
       const cap=3.54+4.93*k
       shape.setComponent(k,approach(shape.getComponent(k),cap*Math.tanh(displacement/cap),11,dt))
       k++;plane+=7
     }
     lateral=delta;dist=aft
   }
   for(;k<3;k++){
     // A skipper may lose the light and stop before an aged, advected
     // sample reaches this station. Join at the same bound as the exact
     // crossing. An unbounded last sample used to pull the whole tail
     // sideways in a single frame as the oldest patch expired.
     const cap=3.54+4.93*k,fraction=clamp((dist-plane+7)/7)
     const near=k?shape.getComponent(k-1):0
     const beyond=lerp(near*.84,cap*Math.tanh(lateral/cap),ease(fraction))
     shape.setComponent(k,approach(shape.getComponent(k),beyond,3+4*fraction,dt))
     plane+=7
   }
 }
 return {tick,reset}
}