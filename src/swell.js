import {TAU,clamp,ease} from './mechanism.js'
// Deep-water gravity waves. Each component holds direction X/Z, wavelength,
// amplitude, phase and the horizontal (choppiness) factor. In metres / seconds.
const systems=[
 [-.361,.932,37.76,.487,1.793,.79],
 [.154,.988,24.27,.331,4.916,.937],
 [-.617,.786,19.76,.29,3.177,.911],
 [.481,.877,15.47,.182,4.92,.717],
 [.833,.553,10.77,.156,.37,.84],
 [-.161,.987,7.32,.128,5.03,.742],
 [.091,.996,5.17,.094,4.02,.711],
 [-.813,.582,3.71,.063,1.227,.764],
 [-.315,.949,2.44,.044,3.06,.74],
 [.495,.869,1.42,.026,1.674,.774],
 [-.148,-.989,1.92,.018,1.832,.224]
]
const spectral=systems.map(([x,z,l,h,p,a])=>{
 const k=TAU/l,inv=1/Math.hypot(x,z)
 return [x*inv,z*inv,k,Math.sqrt(9.80665*k),h,p,a]
})
export const swellShader=spectral.map(([x,z,k,w,h,p,a])=>'sea(vec2('+x.toFixed(5)+','+z.toFixed(5)+'),vec4('+[k,w,h,p].map(f=>f.toFixed(6)).join(',')+'),'+a.toFixed(5)+',x,q,disp,gradient,fold);').join('\n')
export function level(x,z,t,strength=1){
 // Invert horizontal displacement to find the crest under a fixed point.
 let ax=x,az=z,y=0
 for(let pass=0;pass<2;pass++){
   let dx=0,dz=0;y=0
   for(let i=0;i<spectral.length;i++){
    const a=spectral[i],phase=a[2]*(ax*a[0]+az*a[1])-t*a[3]+a[5]
    const height=Math.sin(phase)*a[4]
    y+=height
    if(!pass){
     const s=a[6]*a[4]*Math.cos(phase)
     dx+=s*a[0];dz+=s*a[1]
    }
   }
   ax=x-dx*strength;az=z-dz*strength
 }
 return y*strength
}
// Buoyancy samples are tied to the mesh waterline rather than a shared timer.
export function waveBody(beam,len,response,scale=.75){
 const a=new Float64Array(3),v=new Float64Array(3),aim=new Float64Array(3)
 let set=false
 const frequency=[response,response*.882,response*1.19]
 function tick(dt,x,z,yaw,t,strength,bank=0){
  const c=Math.cos(yaw),s=Math.sin(yaw)
  const left=level(x-c*beam*.5,z+s*beam*.5,t,strength)
  const right=level(x+c*beam*.5,z-s*beam*.5,t,strength)
  const stern=level(x+s*len*.5,z+c*len*.5,t,strength)
  const bow=level(x-s*len*.5,z-c*len*.5,t,strength)
  aim[0]=.24*(stern+bow)+.26*(left+right)
  aim[1]=scale*Math.atan2(bow-stern,len)
  aim[2]=scale*Math.atan2(right-left,beam)-bank
  const n=Math.max(1,Math.ceil(dt*90)),h=dt/n
  for(let i=0;i<3;i++){
   if(!set){a[i]=aim[i];v[i]=0}
   const k=frequency[i]
   for(let j=0;j<n;j++){
    v[i]+=h*((aim[i]-a[i])*k*k-v[i]*k*1.43)
    a[i]+=h*v[i]
   }
  }
  set=true
  return a
 }
 return {tick,reset(){set=false}}
}
