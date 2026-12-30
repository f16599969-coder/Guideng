import {ease,clamp,voyageT} from './mechanism.js'

// Integrate heading over distance, not time. The helmsman can reduce
// thrust without the bow jumping to the next turn. Input changes the clock,
// with each variant sharing the two endpoints of the measured channel.
const originX=-10.7,originZ=-13.25
const start=-101,finishZ=45.6,arc=.05,first=Math.round(-start/arc)
const speed0=4.33,speed1=1.56
const round=(a,w=5)=>a<=-w?0:a>=w?a:(a+w)**2/(4*w)
function theta(s){
 const portBend=1.191,starboardBend=.622,R=39,S=37
 return -portBend+round(s+R*portBend)/R-(1/R+1/S)*round(s-R*starboardBend)+round(s-(R+S)*starboardBend)/S
}
const east=[],north=[]
east[first]=originX;north[first]=originZ
for(let i=first;i>0;i--){
 const a=theta((i-first-.5)*arc)
 east[i-1]=east[i]-arc*Math.sin(a)
 north[i-1]=north[i]-arc*Math.cos(a)
}
for(let i=first;north[i]<=finishZ+.2;i++){
 const a=theta((i-first+.5)*arc)
 east[i+1]=east[i]+arc*Math.sin(a)
 north[i+1]=north[i]+arc*Math.cos(a)
}
export const length=(north.length-1)*arc-(north.at(-1)-finishZ)
// Compact C² sideways pulses, in metres, as a function of distance on
// the central course. Position, tangent and curvature all meet at both
// junctions. A phantom world-space lerp would slide the hull sideways.
function bend(s,begin,end,depth){
 if(!depth||s<=begin||s>=end)return [0,0,0]
 const l=end-begin,u=(s-begin)/l,b=u*(1-u),d=1-2*u
 return [64*depth*b**3,192*depth*b*b*d/l,384*depth*(b*d*d-b*b)/(l*l)]
}
const routes=new Map()
function curve(distance,lane=0){
 const s=start+distance,k=(theta(s+.005)-theta(s-.005))/.01
 const p=distance/arc,i=Math.floor(p),w=p-i
 let x=east[i]*(1-w)+east[i+1]*w,z=north[i]*(1-w)+north[i+1]*w
 const yaw=theta(s)
 if(!lane)return {x,z,yaw:Math.PI+yaw,k,scale:1}
 const [f,j,q]=bend(distance,0,74,lane<0?-7.66:5.64)
 const [g,m,r]=bend(distance,65.4,134,lane<0?-3.942:2.124)
 x+=f*.370736+g;z+=f*.92874
 const a=Math.sin(yaw),b=Math.cos(yaw)
 const dx=a+j*.370736+m,dz=b+j*.92874
 const ddx=k*b+q*.370736+r,ddz=-k*a+q*.92874
 const scale=Math.hypot(dx,dz)
 return {x,z,yaw:Math.PI+Math.atan2(dx,dz),k:(dz*ddx-dx*ddz)/(scale**3),scale}
}
export function reach(lane=0){
 if(!lane)return {length,at:distance=>distance}
 const existing=routes.get(lane)
 if(existing)return existing
 const n=966,ds=length/n,d=new Float64Array(n+1)
 for(let i=1;i<=n;i++)d[i]=d[i-1]+curve((i-.5)*ds,lane).scale*ds
 function at(s){
   const p=clamp(s/ds,0,n),j=Math.min(Math.floor(p),n-1)
   return d[j]+(p-j)*(d[j+1]-d[j])
 }
 const info={length:d[n],at}
 routes.set(lane,info)
 return info
}
// The survey is the ground track. A following current acts along its tangent;
// a positive cross current acts towards increasing chart bearing. Ebb and
// flood reverse at the long pier, with a weaker lee in the western cove.
// These are gameplay coefficients in m/s, not measured local tide records.
const fairing=(s,a,b)=>ease((s-a)/(b-a))
export function tidalSet(distance,lane=0,current=0){
 const shoal=lane>0,bay=lane<0
 const exposure=bay?.67:shoal?1.19:.94
 const tide=current>0?-.91:current<0?.68:1
 const reach=fairing(distance,0,19)*(1-fairing(distance,117,143))
 const gate=fairing(distance,47,82),sill=fairing(distance,101,128)
 const eddy=.302-.559*gate+.503*sill
 const cross=tide*exposure*reach*eddy
 const along=bay?(current<0?.19:.032):shoal?(current>0?.307:current<0?-.302:.072):-.095*tide
 return {cross,along:reach*along}
}

// The course of the water-relative velocity follows from Vg - Vstream.
// A forward pivot makes the hull lead a turn, sweeping the stern outwards.
// Use steering authority from prop wash at low speed; the boat can hold a
// station against a stream without trying to turn through 90 degrees.
export const turnPivot=1.82 // metres ahead of the centre for this 23 m hull
export const maxDrift=.122 // seven degrees, including the turn lead
function demand(at,speed,stream){
 const headway=Math.max(0,speed-stream.along)
 const wash=Math.hypot(headway,1.44)
 const correction=Math.atan2(-stream.cross,wash)
 const turn=Math.atan2(turnPivot*at.k*speed,wash)
 return maxDrift*Math.tanh((correction+turn)/maxDrift)
}
// Ground motion and water set are sampled independently of the angular
// response. An interactive substep needs only one survey lookup.
export function helmDemand(t,throttle,lane,current){
 const x=clamp(t/voyageT),speed=(speed0+(speed1-speed0)*ease(x))*throttle
 const distance=2*length*(speed0*x+(speed1-speed0)*x**3*(1-x*.5))/(speed0+speed1)
 const at=curve(distance,lane),velocity=speed*at.scale
 const stream=tidalSet(distance,lane,current)
 return {x:at.x,z:at.z,course:at.yaw,drift:demand(at,velocity,stream),speed:velocity,
   cross:stream.cross,along:stream.along,courseRate:at.k*velocity,
   distance:lane?reach(lane).at(distance):distance}
}
export function hullPose(frame,drift,swing,acceleration=0){
 const {speed,along,cross,courseRate}=frame
 const c=Math.cos(drift),s=Math.sin(drift)
 const waterForward=(speed-along)*c-cross*s,waterSide=-(speed-along)*s-cross*c
 // Project the horizontal acceleration across the actual waterline.
 const lat=speed*courseRate*c-acceleration*s
 return {...frame,yaw:frame.course+drift,drift,rate:courseRate+swing,lat,
   waterForward,waterSide,waterSpeed:Math.hypot(waterForward,waterSide)}
}
export function channelAt(t,throttle=1,lane=0,current=0){
 const frame=helmDemand(t,throttle,lane,current)
 // A static preview has no angular history. Differentiate its steady
 // command at a constant throttle; live frames use the actual swing.
 if(!throttle)return hullPose(frame,frame.drift,0)
 const dt=.003
 const next=helmDemand(t+dt*throttle,throttle,lane,current)
 const prev=helmDemand(t-dt*throttle,throttle,lane,current)
 return hullPose(frame,frame.drift,(next.drift-prev.drift)/(2*dt),(next.speed-prev.speed)/(2*dt))
}
