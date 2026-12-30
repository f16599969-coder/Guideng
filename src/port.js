import * as T from 'three'
import {group,mesh,box,cylinder,ball,bezel,band,loop,flat,ring,rod,wire,glow,material,basic,canvasMap,polar,screw,bolts,reeded,knob,cog,fuse,dynamic} from './workshop.js'
import {plate,emblem,ivory} from './engrave.js'
import {PILOT,QUAY,END,TAU,prng,mod,lerp,approach,angle,clamp,ease} from './mechanism.js'
import {sailing,bearings,buoys,buoySigils,pierAzimuth} from './sailing.js'
export {bearings,buoys,buoySigils} from './sailing.js'
import {estuary} from './estuary.js'
import {pocketTower} from './telescopic.js'
import {ferry} from './ferry.js'
import {jetty,lashSeconds} from './jetty.js'
import {suspension} from './buoyancy.js'
export function port(scene,M,m,hit,renderer){
 const g=group(scene),water=estuary(g,M,renderer),lamp=pocketTower(g,M),boat=ferry(g,M)
 const pier=jetty(g,M,boat.g)
 for(const [i,x] of [-.29,.29].entries()){
   hit(cylinder(pier.base,M.hit,.109,.168,x,.143,-1.593,12),'cleat',i,[0,1.55,0])
 }
 const hydro=suspension(.191,.57)
 const floats=buoys.map(([x,z],i)=>{
  const b=group(g,x,0,z)
  cylinder(b,M.red,.168,.103,0,.046,0,28,.219)
  loop(b,M.pale,.149,.017,.107,0,0,36)
  const map=canvasMap(152,152,(c,w,h)=>{c.fillStyle='#133132';c.fillRect(0,0,w,h);emblem(c,buoySigils[i],76,76,123,ivory)})
  ring(b,material(0xffffff,.41,.23,{map}),0,.145,.118,36)
  const bulb=dynamic(ball(b,M.dim,.047,0,.174,-.158))
  const sp=glow(b,0,.179,-.157,.316,0xffac46,.1)
  hit(cylinder(b,M.hit,.279,.316,0,.145,0,16),'buoy',i,[x,1.57,z])
  fuse(b)
  return {b,bulb,sp,body:suspension(.149,.149)}
 })
 const pad=group(g,0,0,1.736),buttons=[]
 for(const k of [0,1]){
  const a=group(pad,(k-.5)*.538,.105,0)
  cylinder(a,M.black,.241,.095);cylinder(a,M.pale,.216,.037,0,.065)
  cylinder(a,M.enamel,.195,.021,0,.091)
  if(k)box(a,M.cream,.207,.017,.049,0,.106,0,.007)
  else cylinder(a,M.cream,.051,.018,0,.106)
  hit(cylinder(a,M.hit,.266,.326,0,.128,0,16),'send',k,[(k-.5)*.538,1.55,1.736])
  buttons.push(a);fuse(a)
 }
 box(pad,M.dark,1.199,.186,.619,0,.014,0,.047)
 bezel(g,M.iron,2.216,.032,-.166)
 band(g,M.brass,2.236,.234,.028,-.069,112)
 const photometry=group(scene)
 photometry.add(lamp.light,lamp.spot,lamp.spot.target)
 let trip=sailing(m)
 boat.g.scale.setScalar(.836)
 let incoming=null
 function receive(H,t){
   const wind=H.atmosphere.shared.wind.value,ship=H.vessel.g
   const speed=H.U.vessel.value.w,yaw=ship.rotation.y
   incoming={phase:H.U.tempo.value,born:t,pitch:ship.rotation.x,bank:ship.rotation.z,heave:(ship.position.y-.138)*.03,
     relative:Math.atan2(wind.x+speed*Math.sin(yaw),wind.z+speed*Math.cos(yaw))-yaw}
 }
 let rise=0,rot=0,moor=0,sealA=0,sealB=0
 function init(s,recipe=m){
  incoming=null
  if(m!==recipe){m=recipe;trip=sailing(m)}
  rise=s.part>=3?1:0;rot=s.heading
  trip.reset(s.part>=END||s.part===QUAY&&(s.ropes||s.berthed)?4:s.leg);water.reset()
  sealA=s.ropes&1?1:0;sealB=s.ropes&2?1:0
  moor=s.part>=END?1:0;hydro.reset();for(const f of floats)f.body.reset()
 }
 function tick(s,t,dt,lower,flash,press,steering){
  rise=ease((lower-.409)/.293)
  g.visible=s.part>=3
  if(!g.visible){lamp.light.intensity=lamp.spot.intensity=0;return}
  g.position.y=lerp(.619,1.414,rise)
  const lift=clamp((lower-.54)/.46),lightHeight=lamp.deploy(lift)
  pad.visible=s.part===3
  for(let k=0;k<2;k++)buttons[k].position.y=approach(buttons[k].position.y,press===k?.043:.105,34,dt)
  rot+=angle((s.part===3?t*.33:s.part>=QUAY?t*.637:steering??s.heading)-rot)*(1-Math.exp(-dt*6))
  lamp.beam.rotation.y=-rot
  photometry.position.y=g.position.y+lightHeight;photometry.rotation.y=-rot
  const call=s.part===3&&flash&&press<0
  const val=s.part===3?flash&&!call?1:.049*ease((lift-.86)/.134):1
  lamp.light.intensity=.499*val;lamp.spot.intensity=6.831*val;lamp.bulb.material=val<.1?M.dim:M.light
  lamp.haze.material.opacity=.583*val
  lamp.train.power.value=val
  lamp.cone.material.uniforms.a.value=.93*val
  lamp.cone.material.uniforms.t.value=t
  const target=s.part>=QUAY?4:s.leg
  const {x,z,yaw,velocity,dir}=trip.at(target,dt)
  if(trip.passage===4){
    sealA=clamp(sealA+dt*(s.ropes&1?1.29:0));sealB=clamp(sealB+dt*(s.ropes&2?1.29:0))
    const brake=(sealA+sealB)*.146
    moor=s.part===END?1:lerp(brake,.411,s.tension)+.589*ease((s.tension-.906)/.094)
  }
  const [heave,pitch,bank]=hydro.tick(dt,t,x,z,yaw,dir*velocity,velocity*velocity*dir,moor)
  const k=incoming?1-ease((t-incoming.born-.126)/.937):0
  boat.g.position.set(x,.012+lerp(heave*rise,incoming?.heave||0,k),z)
  boat.g.rotation.set(lerp(pitch*rise,incoming?.pitch||0,k),yaw,lerp(bank*rise,incoming?.bank||0,k),'YXZ')
  boat.tick(t,dt,velocity,call,moor,dir,incoming)
  if(incoming&&t>incoming.born+2.51)incoming=null
  pier.tick(moor,bank,t,lift,sealA,sealB,s.tension,s.slips||0)
  floats.forEach(({b,bulb,sp,body},i)=>{
    const [h,u,a]=body.tick(dt,t,b.position.x,b.position.z,0)
    b.position.y=h*rise+.004;b.rotation.set(u*rise,0,a*rise,'YXZ')
    const lit=m.course.slice(0,s.leg).includes(i)
    const active=s.part>3&&Math.abs(angle(rot-bearings[i]))<.154
    bulb.material=lit?M.mint:active?M.light:M.dim
    sp.material.opacity=lit||active?.62:0
  })
  water.update(dt,t,x,z,dir<0?yaw+Math.PI:yaw,velocity,rot,val,s.part===END?1:0,floats)
 }
 return {g,tick,init,receive,water,lamp,boat,floats,pier,get moored(){return moor},get trip(){return trip},get moved(){return trip.passage},get rot(){return rot}}
}
