import {Vector3,Vector4} from 'three'
import {clamp,lerp} from './mechanism.js'

// Each array is directly usable as a WebGL vec4 array. Slot zero follows
// the renderer. The rest are at fixed physical times, independent of the
// rendering rate. Interpolating the oldest test point uses the spare slot.
export function trail(count,period,widths){
 const arrays=widths.map(n=>new Float32Array(count*n))
 const values=widths.map(n=>new Float32Array(n))
 const step={value:period},age={value:0}
 let fixed=NaN,previous=NaN
 function reset(){fixed=previous=NaN;age.value=0}
 function push(t){
   const dt=t-previous
   if(!(dt>=0&&dt<.39)){
    fixed=t
    for(let j=0;j<arrays.length;j++){
     const a=arrays[j],now=values[j]
     for(let p=0;p<a.length;p+=now.length)a.set(now,p)
    }
   }else{
    while(fixed+period<=t+1e-8){
     fixed+=period
     const u=clamp((fixed-previous)/Math.max(1e-8,dt))
     for(let j=0;j<arrays.length;j++){
      const a=arrays[j],now=values[j],n=now.length
      a.copyWithin(2*n,n,a.length-n)
      for(let k=0;k<n;k++)a[n+k]=lerp(a[k],now[k],u)
     }
    }
    for(let j=0;j<arrays.length;j++)arrays[j].set(values[j],0)
   }
   previous=t
   age.value=Math.max(0,t-fixed)
 }
 return {arrays,values,step,age,push,reset}
}

const stackCount=54
export const timeSlot=`
// Slot 0 is at t, slot 1 is at t-gap. The remaining slots are equally spaced.
float slot(float u,float gap,float period){
 return u<gap?u/max(gap,1.e-7):1.+(u-gap)/period;
}`
export const stackShader=`
uniform vec4 stackBorn[${stackCount}],stackVelocity[${stackCount}];
uniform float stackStep,stackAge;
// Integrate linear drag in the same time-varying wind as the pennant.
// V = L(t) + [V_birth-L(t_birth)] exp(-age/tau), for L + tau L' = wind.
// The two terms below are L and its definite integral over the particle life.
const float tau=.468;
const vec3 freq=vec3(.501,.741,.43);
const vec3 wt=freq*tau;
const vec3 harmonic=vec3(4.5*.193,4.5*.061,.764)/(1.+wt*wt);
vec2 smokeDrift(float t,float u,vec2 initial){
 vec3 w=freq*t,b=freq*(t-u);
 vec3 so=sin(b),co=cos(b),ds=sin(w)-so,dc=cos(w)-co;
 vec3 L=vec3(so.x-wt.x*co.x,co.y+wt.y*so.y,so.z-wt.z*co.z)*harmonic;
 vec3 I=vec3(-dc.x-wt.x*ds.x,ds.y-wt.y*dc.y,-dc.z-wt.z*ds.z)*harmonic/freq;
 vec2 base=vec2(4.5,1.742);
 vec2 flow=base+vec2(L.x+L.y,L.z);
 return u*base+vec2(I.x+I.y,I.z)+(initial-flow)*(tau*(1.-exp(-u/tau)));
}
vec3 plume(float t,float u,out float load,out float pulse){
 float f=slot(u,stackAge,stackStep);
 int i=min(int(f),${stackCount-2});
 float h=fract(f);
 vec4 mouth=mix(stackBorn[i],stackBorn[i+1],h);
 vec4 vel=mix(stackVelocity[i],stackVelocity[i+1],h);
 load=mouth.w;
 pulse=sin(vel.w);
 vec3 p=mouth.xyz;
 p.xz+=smokeDrift(t,u,vel.xz);
 p.y+=.42*(1.-exp(-u/.42))*vel.y;
 return p;
}`

export function smokeHistory(shared){
 const log=trail(stackCount,.1,[4,4])
 const previous=new Vector3(),axis=new Vector3(),vel=new Vector4()
 // Coordinates of the raked lip; keep in step with ironwork in eider.js.
 const tilt=.071,lip=4.706+.018*.5
 const mouthLocal=new Vector3(0,4.879+lip*Math.cos(tilt),lip*Math.sin(tilt))
 let last=NaN,phase=0
 Object.assign(shared,{
   stackBorn:{value:log.arrays[0]},stackVelocity:{value:log.arrays[1]},
   stackAge:log.age,stackStep:log.step
 })
 function update(t,ship){
  const w=shared.wind.value
  w.set(4.5*(1+.193*Math.sin(.501*t)+.061*Math.cos(.741*t)),0,1.742+.764*Math.sin(.43*t))
  const mouth=shared.exhaust.value.copy(mouthLocal).applyMatrix4(ship.g.matrixWorld)
  axis.set(0,Math.cos(tilt),Math.sin(tilt)).transformDirection(ship.g.matrixWorld)
  const dt=t-last,speed=shared.vessel.value.w
  const power=clamp(speed/4.33)
  if(!(dt>=0&&dt<.39)||mouth.distanceToSquared(previous)>25){
    log.reset();vel.set(0,0,0,0);phase=0
  }else if(dt>1e-6){
    const rate=1/dt,jet=6.376+1.159*power
    phase+=dt*(3.88+4.37*power)
    // The rise law already contains the vertical jet. Add the transverse
    // component and the small vertical loss from pitch, list and rake.
    vel.set((mouth.x-previous.x)*rate+jet*axis.x,
      (mouth.y-previous.y)*rate+jet*(axis.y-1),
      (mouth.z-previous.z)*rate+jet*axis.z,phase)
  }
  const birth=log.values[0]
  mouth.toArray(birth,0);birth[3]=power
  vel.toArray(log.values[1])
  log.push(t)
  previous.copy(mouth);last=t
 }
 return {update,reset(){last=NaN;log.reset()}}
}
