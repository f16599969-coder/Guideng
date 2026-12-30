import * as T from 'three'
import {clamp,lerp,ease} from './mechanism.js'
import {level} from './swell.js'
import {animal,flipperPoint,profile,height,mid,step,segments,joint,branch,flexWeight} from './rorqual-form.js'
import {drawWater} from './rorqual-water.js'

// A complete travelling stroke. Values are skeletal depth (m) and tangent
// angles at six stations (rad). The tail is still accelerating after the
// head has slipped below the surface. Arc length is held, not scaled.
const poses=[
 [0,-3.19,-.24,-.2,-.14,.1,.18,.24],
 [1.25,-2.01,-.17,-.164,-.117,-.25,-.328,-.26],
 [2.3,-1.1,-.102,-.124,-.154,-.3,-.317,-.227],
 [3.05,-.75,-.039,-.057,-.19,-.33,-.247,-.15],
 [3.62,-.66,.027,-.023,-.19,-.25,-.19,-.01],
 [4.32,-.47,.136,.021,-.13,-.21,-.17,-.04],
 [5.14,-.42,.29,.072,-.2,-.31,-.215,-.012],
 [6,-.45,.53,.149,-.084,-.27,-.28,-.154],
 [7,-.877,.68,.447,.023,-.223,-.307,-.181],
 [7.9,-1.66,.92,.671,.247,.081,-.235,-.42],
 [8.65,-2.41,1.04,.833,.548,.347,.146,-.073],
 [9.41,-3.225,1.27,1.097,.861,.666,.526,.318],
 [10.24,-4.166,1.34,1.229,1.184,1.05,.952,1.039],
 [10.76,-4.896,1.407,1.366,1.317,1.199,1.25,1.49],
 [11.45,-6.077,1.49,1.447,1.416,1.363,1.488,1.624],
 [12.7,-8.25,1.47,1.513,1.539,1.476,1.521,1.718],
 [14.12,-10.93,1.37,1.42,1.49,1.44,1.2,1.11],
 [16,-14.13,1.16,1.29,1.39,1.21,.925,.85]
]
const vector=()=>new T.Vector3()
export function humpback(scene,U,lite=false){
 const group=new T.Group()
 group.name='鲸影'
 scene.add(group)
 const {body,bones,moisten}=animal(U,lite)
 group.add(body)
 const href=vector()
 const lens={duration:16,focus:href,blow:vector(),tail:vector(),nose:vector(),back:vector(),left:vector(),right:vector(),
  breath:0,splash:0,show:0,arch:0,fluke:0}
 const shape=[-4,0,3,5,6.45,8.4].map(s=>[s,0])
 const a=vector(),b=vector(),c=vector(),d=vector(),edge=vector()
 const sheetA=vector(),sheetB=vector(),rail=new T.Euler(),fold=new T.Quaternion()
 const camber=new T.Quaternion(),chord=new T.Euler()
 const tip=(out,i,s,x,y,k=i)=>out.set(x,y,(i-mid)*step-s).applyQuaternion(bones[k].quaternion).add(bones[k].position)
 // Exact same blend weights as the vertex shader, for the lens and droplets.
 function anchor(out,s,x=0,y=0){
  const k=clamp(mid+s/step,0,segments-1),i=Math.floor(k)
  return tip(out,i,s,x,y).lerp(tip(b,i+1,s,x,y),k-i).applyQuaternion(body.quaternion).add(body.position)
 }
 function wing(out,sign,u,v){
  flipperPoint(sign,u,v,edge)
  const {x,y,z:s}=edge
  const k=mid+s/step,i=Math.floor(k),j=branch(sign)+i
  tip(sheetA,i,s,x,y,j).lerp(tip(sheetB,i+1,s,x,y,j+1),k-i)
  sheetA.applyQuaternion(body.quaternion).add(body.position)
  return anchor(out,s,x,y).lerp(sheetA,flexWeight(u))
 }
 const water=drawWater(group,U,lite,lens,wing,anchor,moisten)
 body.material.userData.waterline=water.collar
 body.material.userData.dive=water.phase
 function reset(){
  group.visible=false
  lens.breath=lens.splash=lens.show=lens.arch=lens.fluke=0
  water.reset()
 }
 reset()
 function pose(t,x,z,yaw,p,weather){
  const s=Math.sin(yaw),cs=Math.cos(yaw)
  const swell=level(x,z,t,weather)
  const head=level(x+s*2.48,z+cs*2.48,t,weather)
  const aft=level(x-s*3.61,z-cs*3.61,t,weather)
  const roll=.064*Math.sin(1.146*p+.315)-.037*Math.cos(.51*p)
  const breakWater=ease((p-1.07)/1.476)*(1-ease((p-3.92)/1.816))
  const slope=Math.atan((aft-head)/6.09)*.706*(1-ease((p-7.26)/1.79))
  const immersion=profile(poses,p)
  const follows=lerp(.58*swell+.14*(head+aft),.77*head+.23*swell,breakWater)
  body.position.set(x,immersion+follows,z)
  body.rotation.y=yaw
  body.visible=p>.065&&p<13.85
  for(let j=0;j<shape.length;j++)shape[j][1]=profile(poses,p,j+2)
  for(let i=0;i<=segments;i++){
   const station=(i-mid)*step
   const tilt=profile(shape,station)+slope
   const bend=.043*Math.sin(p*1.142-station*.268)+.061*Math.sin(station*.446+.827*p)*ease(station/5.1)
   const bank=roll+.061*Math.sin(.691*p-.47*station)+.045*Math.sin(1.072*p-1.568)*ease((station-3.51)/2.86)
   bones[i].rotation.set(tilt,bend,bank,'YXZ')
  }
  // Midpoint integration in the moving frame avoids elongating the flukes.
  bones[mid].position.set(0,0,0)
  for(let dir=-1;dir<=1;dir+=2){
   a.set(0,0,-dir*step*.5).applyQuaternion(bones[mid].quaternion)
   for(let i=mid+dir;i>=0&&i<=segments;i+=dir){
    c.set(0,0,-dir*step*.5).applyQuaternion(bones[i].quaternion)
    bones[i].position.copy(bones[i-dir].position).add(a).add(c)
    a.copy(c)
   }
  }
  for(let side=-1;side<=1;side+=2){
   const t=p-.092*side
   const curl=-.213*Math.exp(-((t-8.67)**2)/.682)+.103*Math.exp(-((t-10.56)**2)/.618)-.091*Math.exp(-((t-12.151)**2)/.437)
   const lift=.128*Math.sin(2.106*(t-9.691))*ease((t-7.061)/1.82)*(1-ease((t-11.83)/1.692))
   fold.setFromEuler(rail.set(.226*curl,-side*lift,side*curl,'YXZ'))
   // The loaded leading margin bows slightly under the mass of seawater,
   // then unloads once. The two blades enter the surface out of phase.
   const load=t-8.687
   const release=-.068*Math.exp(-7.731*load*load)+.037*Math.exp(-11.41*(load-.522)**2)
   const sink=.056*Math.exp(-7.318*(t-11.917)**2)-.027*Math.exp(-8.193*(t-12.554)**2)
   for(let i=joint;i<=segments;i++){
    const bone=bones[branch(side)+i]
    bone.position.copy(bones[i].position)
    bone.quaternion.copy(bones[i].quaternion).multiply(fold)
    if(i>joint&&i<45){
     const strain=(release+sink)*Math.sin((i-joint)*Math.PI/(45-joint))**2
     camber.setFromEuler(chord.set(.19*strain,side*.47*strain,side*strain,'YXZ'))
     bone.quaternion.multiply(camber)
    }
   }
  }
  anchor(lens.blow,-2.443,0,1.212)
  // Keep the paired blowholes physically clear of a small crest before exhaling.
  const delta=breakWater*(level(lens.blow.x,lens.blow.z,t,weather)+.293-lens.blow.y)
  if(delta>0){
    body.position.y+=delta
    lens.blow.y+=delta
  }
 }
 function tick(t,dt,opt={}){
  const {x=0,z=0,yaw=0,phase:p=0,weather=U.weather.value}=opt
  if(p<0||p>16){reset();return lens}
  group.visible=true
  // The station's photographic subject changes forward speed at the dive.
  // Integrate its travelled arc on both sides of the speed change rather
  // than extrapolating today's velocity into yesterday's spray.
  const fixedMotion=opt.speed!==undefined&&
   Math.abs(opt.speed-(1.467-.903*ease((p-9.29)/1.54)))<.00001
  const distanceAt=age=>fixedMotion?1.467*age-.903*(Math.max(0,p-10.06)-Math.max(0,p-age-10.06)):
    age*(opt.speed??lerp(1.42,.586,ease((p-.5*age-9.462)/1.402)))
  const windAt=age=>fixedMotion?weather+.041*(Math.sin((t-age)*.728)-Math.sin(t*.728)):weather
  // Short, evenly spaced subposes cover the ballistic flight time. Rebuild
  // on demand so a still frame, seek and live playback have matching spray.
  if(p>3.049&&p<6.114){
    for(let j=0;j<3;j++){
      const time=3.049+.327*j,age=p-time
      const distance=distanceAt(age)
      pose(t-age,x-distance*Math.sin(yaw),z-distance*Math.cos(yaw),yaw,time,windAt(age))
      water.breathAt(j)
    }
  }
  if(p>8.026&&p<15.961){
    for(let j=0;j<water.events.length;j++){
      const time=water.events[j],age=p-time
      if(age<-.614||age>4.417)continue
      const distance=distanceAt(age)
      pose(t-age,x-distance*Math.sin(yaw),z-distance*Math.cos(yaw),yaw,time,windAt(age))
      water.footprint(j)
    }
  }
  if(p>8.03&&p<13.44){
    for(let j=water.steps;j>=1;j--){
      const age=j*water.step
      const distance=distanceAt(age),w=windAt(age)
      pose(t-age,x-distance*Math.sin(yaw),z-distance*Math.cos(yaw),yaw,p-age,w)
      water.sample(j,t-age,w)
    }
  }
  pose(t,x,z,yaw,p,weather)
  if(p>8.03&&p<13.44)water.sample(0,t,weather)
  anchor(lens.nose,-5.764,0,.183)
  anchor(lens.back,3.39,-.061,1.435)
  anchor(lens.tail,7.179,0,-.073)
  wing(lens.left,-1,.982,.59);wing(lens.right,1,.982,.59)
  lens.breath=ease((p-3.049)/.116)*(1-ease((p-3.296)/.491))
  lens.arch=ease((p-4.18)/1.541)*(1-ease((p-7.576)/1.503))
  lens.fluke=ease((p-8.39)/1.412)*(1-ease((p-11.28)/1.41))
  lens.splash=.56*ease((p-8.16)/.761)*(1-ease((p-9.056)/1.231))+
    ease((p-11.116)/.848)*(1-ease((p-12.587)/1.032))
  lens.show=ease((p-1.15)/1.002)*(1-ease((p-12.072)/.813))
  // Keep the focus on the moving waterline through the transition to a dive.
  const crown=lerp(-2.43,3.23,ease((p-3.177)/4.692))
  anchor(href,crown,0,height(crown))
  href.lerp(lens.back,.62*lens.arch)
  anchor(d,5.342,0,.342)
  href.lerp(d,ease((p-7.143)/1.61))
  href.lerp(lens.tail,ease((p-8.369)/1.419))
  href.y=Math.max(level(href.x,href.z,t,weather)+.263,href.y)+.73*ease((p-3.054)/.448)*(1-ease((p-3.695)/1.547))
  water.tick(t,p,weather,body)
  return lens
 }
 return {group,tick,reset,href,lens}
}
