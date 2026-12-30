import * as T from 'three'
import {clamp,lerp,ease,angle} from './mechanism.js'

// Both cameras use a single optical centre. Unit conversion happens at the
// lamp, not at the table's origin or the ground plane below the lighthouse.
const roomLens=1.414+1.445
const scaled=13.13,near=.93,bank=.041
const yaw=.103,pitch=-.038
const ramp=(x,a=0,b=1)=>ease((x-a)/(b-a))
const smooth=x=>x*x*x*(10+x*(-15+6*x))
const lensRatio=a=>Math.max(1,Math.min(2.15,1.19/a))
export const approachLength=2.831,departure=3.561
function mix(C,k,to,f){C[k]=lerp(C[k],to,f)}
export function pushIn(C,a,delta){
 const end=clamp(1+delta/approachLength),f=smooth(end)
 const val=k=>Math.log(Math.max(.01,k))
 C.d=Math.exp(lerp(val(C.d),val(near*lensRatio(a)),f))
 mix(C,'tx',0,ramp(end,0,.74))
 mix(C,'z',0,ramp(end,0,.74))
 mix(C,'b',pitch,ramp(end,.071,.94))
 mix(C,'y',roomLens,ramp(end,.09,.923))
 mix(C,'a',yaw,ramp(end,.0,.961))
 mix(C,'h',bank,ramp(end,.02,.768));mix(C,'x',.0,ramp(end,.0,.806))
 return C
}
function xyz(a,b,d){return [Math.sin(a)*Math.cos(b)*d,Math.sin(b)*d,Math.cos(a)*Math.cos(b)*d]}
export function pullAway(view,o,a,clock){
 const w=clamp(clock/departure),f=smooth(w)
 const to=o.toArray()
 const dest=view.from,aim=view.to
 const far=Math.hypot(...dest.map((x,i)=>x-to[i]))
 const len=Math.exp(lerp(Math.log(near*scaled*lensRatio(a)),Math.log(far),f))
 const finalYaw=Math.atan2(dest[0]-to[0],dest[2]-to[2])
 const finalPitch=Math.asin((dest[1]-to[1])/far)
 const v=xyz(lerp(yaw,finalYaw,f),lerp(pitch,finalPitch,ramp(w,0,.92)),len)
 view.from=v.map((x,i)=>x+to[i])
 view.fov=lerp(35.4,view.fov,ramp(w,.19,.968))
 // As the tower recedes, dolly back in real space. Scale the offset of
 // the view target by the remaining camera distance to avoid overshooting.
 const head=ramp(w,.17,1.)
 view.to=to.map((x,i)=>x+(aim[i]-x)*(len/far)*head)
 view.to[1]+=len*(2*Math.tan(view.fov*Math.PI/360))*bank*(1-head)
 view.roll*=f
 return view
}
export function fromBridge(C,a,boat,age,duration,bearing){
 const u=clamp(age/duration),f=smooth(u)
 const keep=ramp(u,.562,1)
 C.a=lerp(bearing,C.a,ramp(u,.029,.959))
 C.b=lerp(.136,C.b,ramp(u,.026,.956))+.122*Math.sin(u*Math.PI)
 const start=.891*Math.max(1,Math.min(2.43,1.46/a))
 C.d=Math.exp(lerp(Math.log(start),Math.log(C.d),f))
 C.tx=lerp(boat.x,C.tx,keep)
 C.z=lerp(boat.z,C.z,keep)
 C.y=lerp(1.414+.166,C.y,f)
 C.x=lerp(-.01,C.x,f)
 C.h=lerp(.006,C.h,f)-.079*Math.sin(Math.PI*ramp(u,.015,.612))
 return C
}
const reg=new T.Vector3()
export function wheelhouse(world){
  return new T.Vector3(0,6.396,-5.98).applyMatrix4(world.vessel.g.matrixWorld).project(world.camera)
}
export function registerBridge(camera,boat,landmark,elapsed){
  if(!landmark||elapsed>1.173||!camera.view?.enabled)return
  const k=1-ramp(elapsed,.136,1.173)
  boat.updateWorldMatrix(true,false)
  reg.set(0,.267,-.217).applyMatrix4(boat.matrixWorld).project(camera)
  const view=camera.view
  view.offsetX+=(reg.x-landmark.x)*.5*view.width*k
  view.offsetY+=(landmark.y-reg.y)*.5*view.height*k
  camera.updateProjectionMatrix()
}
// For six to eleven frames the two real views are registered on a common
// moving optical axis. Keep just one, display-referred, no readback. No
// artificial flash, opaque transition, blur or postprocessed frames.
export function dissolve(renderer){
 const scene=new T.Scene(),camera=new T.Camera()
 const mat=new T.ShaderMaterial({
  depthTest:false,depthWrite:false,transparent:true,
  uniforms:{past:{value:null},blend:{value:0}},
  vertexShader:'varying vec2 at; void main(){at=uv; gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:'uniform sampler2D past; uniform float blend; varying vec2 at;void main(){gl_FragColor=vec4(texture2D(past,at).rgb,blend);}'
 })
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),mat)
 quad.frustumCulled=false;scene.add(quad)
 const size=new T.Vector2()
 let tex=null,start=-1,life=.282
 function reset(){
  if(tex){tex.dispose();tex=null}
  mat.uniforms.past.value=null;start=-1
 }
 function take(){
   if(tex)return
   renderer.getDrawingBufferSize(size)
   tex=new T.FramebufferTexture(size.x,size.y)
   tex.minFilter=tex.magFilter=T.LinearFilter
   renderer.copyFramebufferToTexture(tex)
   mat.uniforms.past.value=tex
 }
 function begin(t,d=.28){if(tex){start=t;life=d}}
 function finish(t){
   if(!tex||start<0)return
   const f=clamp((t-start)/life)
   if(f===1){reset();return}
   const auto=renderer.autoClear
   mat.uniforms.blend.value=1-ease(f)
   renderer.autoClear=false;renderer.render(scene,camera);renderer.autoClear=auto
 }
 return {take,begin,finish,reset,compile:()=>renderer.compileAsync(scene,camera),get armed(){return !!tex&&start<0}}
}