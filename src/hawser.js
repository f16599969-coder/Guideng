import * as T from 'three'
import {mesh,v,dynamic,material,group,cylinder,rod,loop,wire} from './workshop.js'
import {TAU,lerp,ease,clamp,prng} from './mechanism.js'
import {weld} from './batch.js'

// Each line is continuous. It runs from its own moving fairlead to the
// throat of an eye splice, around the bollard, and back to that splice.
// r and d are true distances in the miniature's local coordinate system.
export const eyeTime=.697
const length=16,cheek=6,arc=34,rings=length+2*cheek+arc+1,sides=9
const size=rings*(sides+1)
const postZ=-1.593,postY=.149

let fibreMap
export function laidLine(){
 if(fibreMap)return fibreMap
 // Three laid strands, each with a different bundle of smaller fibres.
 // Periodic twill so the seam closes even at the relatively large eye.
 const w=96,h=96,data=new Uint8Array(w*h*4),r=prng(770)
 const fibre=Array.from({length:96},()=>r())
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const a=i/w,b=j/h,k=(3*a-2*b)*TAU
   const fasces=.857+.092*Math.sin(k)-.125*Math.pow(.5-.5*Math.sin(k),7)
   const lay=.907+.09*fibre[(i+2*(h-j))%w]+.046*Math.cos(11*k+TAU*b)
   const shade=fasces*lay*(.975+.05*r())
   const n=(j*w+i)*4
   data[n]=Math.min(255,270*shade)
   data[n+1]=Math.min(255,225*shade)
   data[n+2]=Math.min(255,157*shade)
   data[n+3]=255
 }
 const map=new T.DataTexture(data,w,h)
 map.colorSpace=T.SRGBColorSpace
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipMapLinearFilter
 map.generateMipmaps=true;map.needsUpdate=true
 return fibreMap=material(0xffffff,.815,.035,{map,vertexColors:true})
}

// The ship's rail is too high for a straight run from its deck bitt.
// A short pair of cheeks carries the line over the rail. These stay
// with the hull even when the ship is away from the loading stage.
function fairleads(ship,M){
 const local=group(ship),ports=[]
 for(const side of [-1,1]){
  const z=-.297*side
  const exit=v(-.116,.168,z)
  ports.push(exit)
  const y=.154
  cylinder(local,M.iron,.009,.052,-.096,.129,z,9)
  cylinder(local,M.old,.014,.01,-.096,y,z,12)
  for(const s of [-1,1]){
   rod(local,M.old,[-.094,y,z+s*.009],[-.115,.166,z+s*.013],.004,7)
   cylinder(local,M.old,.005,.024,-.114,.164,z+s*.012,8)
   cylinder(local,M.pale,.006,.005,-.114,.177,z+s*.012,8)
  }
  rod(local,M.steel,[-.113,.158,z+.013],[-.113,.158,z-.013],.006,9)
  wire(local,M.bone,[[-.055,.119,-side*.259],[-.068,.131,-side*.259],[-.088,.162,z],exit.toArray()],.006,10,6)
  loop(local,M.bone,.016,.005,.116,-.061,-side*.274,13)
 }
 weld(local)
 return ports
}

function ribbon(parent){
 const g=new T.BufferGeometry(),n=2*size
 const attribute=d=>new T.BufferAttribute(new Float32Array(n*d),d)
 const pos=attribute(3),normal=attribute(3),color=attribute(3),uv=attribute(2)
 pos.setUsage(T.DynamicDrawUsage);normal.setUsage(T.DynamicDrawUsage)
 const ix=[]
 for(let l=0;l<2;l++){
  // Assemble indices into two independently revealable strips within one
  // draw. When only line 1 is playing we start at the second index range.
  for(let i=0;i<rings;i++){
   const eye=i>=length,tag=i>=length-5&&i<=length-2
   const hue=tag?i===length-4?0xffefd6:l?0x4a8588:0xe2683b:eye?0xfff9f2:0xffffff
   const tint=new T.Color(hue)
   for(let j=0;j<=sides;j++){
    const k=l*size+i*(sides+1)+j
    uv.setXY(k,j/sides,i<=length?i/11:length/11+(i-length)/6.83)
    color.setXYZ(k,tint.r,tint.g,tint.b)
    if(i<rings-1&&j<sides)ix.push(k,k+1,k+sides+1,k+1,k+sides+2,k+sides+1)
   }
  }
 }
 g.setAttribute('position',pos);g.setAttribute('normal',normal)
 g.setAttribute('uv',uv);g.setAttribute('color',color);g.setIndex(ix)
 const ropes=dynamic(mesh(parent,g,laidLine()))
 ropes.frustumCulled=false;ropes.visible=false
 const points=Array.from({length:2},()=>Array.from({length:rings},()=>v()))
 const t=v(),n0=v(),n1=v(),across=v()
 const sn=Array.from({length:sides+1},(_,j)=>Math.sin(TAU*j/sides))
 const cs=Array.from({length:sides+1},(_,j)=>Math.cos(TAU*j/sides))
 function skin(l,radius){
  const p=points[l]
  for(let i=0;i<rings;i++){
   t.subVectors(p[Math.min(rings-1,i+1)],p[Math.max(i-1,0)])
   if(t.lengthSq()<1e-10)t.set(0,0,-1)
   t.normalize()
   // Parallel transport prevents the twist from reversing as the rope
   // passes vertical at the beginning of the throw.
   if(!i)n0.set(Math.abs(t.x)<.81?1:0,0,Math.abs(t.x)<.81?0:1)
   n1.crossVectors(t,n0)
   if(n1.lengthSq()<.0001)n1.crossVectors(t,Math.abs(t.y)<.62?n0.set(0,1,0):n0.set(1,0,0))
   n1.normalize()
   n0.crossVectors(n1,t).normalize()
   const rad=radius*(i>=length-5&&i<=length-2?1.23:i>=length?.949:1)
   for(let j=0;j<=sides;j++){
    const k=l*size+i*(sides+1)+j
    across.copy(n0).multiplyScalar(cs[j]).addScaledVector(n1,sn[j])
    normal.setXYZ(k,across.x,across.y,across.z)
    pos.setXYZ(k,p[i].x+rad*across.x,p[i].y+rad*across.y,p[i].z+rad*across.z)
   }
  }
 }
 function show(a,b){
   ropes.visible=a||b
   if(!ropes.visible)return
   pos.needsUpdate=true;normal.needsUpdate=true
   g.setDrawRange(a?0:ix.length/2,(a&&b?1:.5)*ix.length)
 }
 return {points,skin,show,ropes}
}

export function rigLines(base,M,ship){
 const ports=fairleads(ship,M),cord=ribbon(base)
 const neck=v(),eye=v(),f=v(),dir=v(),cross=v(),a=v(),b=v(),tip=v()
 const transform=new T.Matrix4(),pull=[0,0],height=[0,0]
 const short=.0335
 function place(i,k,t,taut,roll){
  const p=cord.points[i],side=i?1:-1
  if(k<=0){pull[i]=height[i]=0;return}
  f.copy(ports[i]).applyMatrix4(transform)
  // Let the eye turn over in air, flatten and clear the crown of the
  // bollard, hit the foot, bounce, then tighten around the stem.
  const flight=clamp(k/eyeTime),apex=4*flight*(1-flight)
  const after=clamp((k-eyeTime)/(1-eyeTime))
  const relax=ease(after)
  const settle=Math.abs(Math.sin(after*7.84))*Math.pow(1-after,2)*.0193
  const spread=ease((flight-.06)/.336)
  const r=lerp(lerp(.009,.051,spread),short-.0039*taut,relax)
  const lead=ease((flight-.046)/.825)
  const postX=.29*side
  const bob=Math.sin(t*3.97+side*1.27)
  const fan=apex*ease(flight/.345)*(1-ease((flight-.509)/.346))
  eye.set(lerp(f.x+side*.004,postX,lead)+side*.083*fan,
    lerp(f.y+.013,postY,flight)+apex*(.181+.0067*side)+settle,
    lerp(f.z-.009,postZ,lead)-.017*fan)
  height[i]=eye.y
  // Derive direction from the actual fairlead. The two ends therefore
  // respond differently to pitch and roll instead of sharing a sine.
  dir.subVectors(f,eye);dir.y=0
  const d=Math.max(dir.length(),.001)
  dir.multiplyScalar(1/d)
  const angle=side*(.24*taut*relax+.157*apex-.16*settle/.0193)
  const s=Math.sin(angle),c=Math.cos(angle),xx=dir.x
  dir.x=xx*c-dir.z*s;dir.z=xx*s+dir.z*c
  const tilt=(.72-.47*flight)*(1-lead)+.294*apex
  cross.set(-dir.z*Math.cos(tilt),-side*Math.sin(tilt),dir.x*Math.cos(tilt))
  const half=.843-.162*apex
  const throat=r/Math.cos(half)
  const range=Math.hypot(f.x-eye.x,f.z-eye.z,f.y-eye.y)
  const stretch=clamp(.51+.5*(range-.082)/.012+side*roll*1.016)
  const tautness=clamp(taut*(.948+.094*stretch)+.163*stretch*(1-taut))*relax
  pull[i]=tautness
  neck.copy(eye).addScaledVector(dir,throat)
  neck.y+=.0034*apex
  const sag=Math.min(.0315,.487*Math.max(.003,d-throat))*(1-.91*tautness)
  const sway=.0031*bob*(1-tautness)+.012*side*apex
  for(let j=0;j<=length;j++){
   const u=j/length,h=4*u*(1-u)
   const q=p[j].lerpVectors(f,neck,u)
   q.y+=h*(-sag+.0071*Math.sin(5.21*t+side+u)*sag/.032+apex*.031)
   q.addScaledVector(cross,h*sway)
  }
  // The two tangents and arc form a real eye, not a scaled torus with a
  // detached cable. The winding changes the throat angle as it cinches.
  for(let j=0;j<=arc;j++){
    const theta=lerp(half,TAU-half,j/arc)
    p[length+cheek+j].copy(eye)
     .addScaledVector(dir,r*Math.cos(theta))
     .addScaledVector(cross,r*Math.sin(theta))
  }
  a.copy(p[length+cheek]);b.copy(p[length+cheek+arc])
  tip.copy(neck).addScaledVector(cross,-.0021)
  for(let j=1;j<=cheek;j++){
    p[length+j].lerpVectors(neck,a,j/cheek)
    p[length+cheek+arc+j].lerpVectors(b,tip,j/cheek)
  }
  cord.skin(i,(.00577-.0007*tautness)*(.35+.65*ease(k/.09)))
 }
 function tick(t,roll,k1,k2,taut){
  if(k1>0||k2>0){
   base.updateWorldMatrix(true,false);ship.updateWorldMatrix(true,false)
   transform.copy(base.matrixWorld).invert().multiply(ship.matrixWorld)
  }
  place(0,k1,t,taut,roll);place(1,k2,t,taut,roll)
  cord.show(k1>0,k2>0)
 }
 return {tick,pull,height,points:cord.points,ports,mesh:cord.ropes}
}
