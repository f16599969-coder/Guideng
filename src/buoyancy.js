import {TAU,clamp,angle,lerp,ease} from './mechanism.js'
// One set of gravity components drives the GPU and hull pressure samples.
// Model units are ~.07 m per division; time and gravity are scaled together.
export const modes=[
 [.38,.925,.867,.0092,1.7],[.752,.663,.558,.0078,5.32],
 [-.48,.877,.463,.0041,3.93],[-.913,-.405,.271,.0024,.2],
 [.014,.999,.202,.0019,1.72],[.661,.752,.146,.0017,4.2]
]
const modesPrepared=modes.map(([x,z,l,h,a])=>[x*TAU/l,z*TAU/l,Math.sqrt(.67*TAU/l),h,a])
export const waves=modes.map(([x,z,p,h,o])=>'wave(p,vec2('+x+','+z+'),'+p+','+h+','+o+',w);').join('\n')
export function seaLevel(x,z,t){
 let sum=0
 for(let i=0;i<modesPrepared.length;i++){
  const a=modesPrepared[i]
  sum+=a[3]*Math.sin(a[0]*x+a[1]*z-t*a[2]+a[4])
 }
 return sum
}
export function suspension(width,length){
 const y=[0,0,0],v=[0,0,0],target=[0,0,0]
 const omega=width>.15?[7.22,5.28,7.23]:[9.81,8.87,7.29]
 let active=false
 function tick(dt,t,x,z,yaw,speed=0,turn=0,moor=0){
  const u=Math.cos(yaw),a=Math.sin(yaw)
  const port=seaLevel(x-u*width/2,z+a*width/2,t)
  const starboard=seaLevel(x+u*width/2,z-a*width/2,t)
  const bow=seaLevel(x-a*length/2,z-u*length/2,t)
  const stern=seaLevel(x+a*length/2,z+u*length/2,t)
  const f=1-.72*moor
  target[0]=((port+starboard+bow+stern)*.21+.16*seaLevel(x,z,t))*f
  target[1]=clamp((bow-stern)/length*.816+speed*.014,-.151,.151)*f
  target[2]=clamp(.64*(starboard-port)/width-turn*.019,-.18,.18)*f
  const n=Math.max(1,Math.ceil(dt*120)),h=dt/n
  for(let i=0;i<3;i++){
    if(!active){y[i]=target[i];v[i]=0}
    const k=omega[i]
    for(let sub=0;sub<n;sub++){
      v[i]+=h*(k*k*(target[i]-y[i])-1.246*k*v[i])
      y[i]+=h*v[i]
    }
  }
  active=true
  return y
 }
 return {tick,reset(){active=false},impulse(strength,tilt){v[0]=clamp(v[0]+strength,-.513,.513);v[2]=clamp(v[2]+tilt,-2.37,2.37)}}
}
