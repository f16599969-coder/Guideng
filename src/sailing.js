// A double-ended launch reverses its screws at the marks. The hull stays
// aligned to the channel, so a reversal never spins it around its own centre.
import {angle,clamp,mod,TAU,lerp,ease} from './mechanism.js'
export const bearings=[-1.32,-.5,.441,1.31]
export const buoySigils=[4,2,3,0]
export const buoys=bearings.map((a,i)=>polar([1.796,1.82,1.813,1.792][i],a))
export const pierAzimuth=2.48,berth=1.428,pierFace=1.556
function polar(r,a){return [Math.sin(a)*r,-Math.cos(a)*r]}
export function duration(delta){return 1.48+Math.abs(delta)*.623}
export function channel(m){
 const angles=[-2.5,...m.course.map(i=>bearings[i]),pierAzimuth]
 return angles.slice(1).map((b,i)=>{
  const a=angles[i],dir=Math.sign(b-a),final=i===3
  const d=b-a,seconds=duration(d)+(final?1.287:0)
  return {a,b,dir,d,seconds,final}
 })
}
export function position(segment,p){
 const {final,dir,seconds}=segment
 const begin=.056,span=final?.797:.944
 const k=clamp((p-begin)/span),u=ease(k),a=lerp(segment.a,segment.b,u)
 const moor=final?clamp((p-.599)/.401):0
 const swing=ease(moor)
 const r0=1.153+.028*Math.sin(5*a+.7)
 const r=lerp(r0,berth,swing)
 const dr=.14*Math.cos(5*a+.7)*(1-swing)
 const [x,z]=polar(r,a)
 const yaw=-a-Math.PI/2+Math.atan2(dr,r)
 const da=6*k*(1-k)*segment.d/(span*seconds)
 const approach=6*moor*(1-moor)*(berth-r0)/(.401*seconds)
 const velocity=Math.hypot(r*da,dr*da+approach)
 return {x,z,yaw,velocity,azimuth:a,dir,sideways:approach,moor}
}
export function sailing(m){
 const legs=channel(m)
 let leg=0,f=0,actual
 function reset(i){
  leg=clamp(i,0,4);f=0
  actual=position(legs[Math.max(leg-1,0)],leg?1:0)
 }
 reset(0)
 function at(target,dt){
  if(leg>=target)return actual
  const seg=legs[leg]
  f=Math.min(1,f+dt/seg.seconds)
  const a=position(seg,f)
  if(f>=1){leg++;f=0}
  actual=a
  return a
 }
 return {at,reset,legs,get passage(){return leg+f},get current(){return actual}}
}
